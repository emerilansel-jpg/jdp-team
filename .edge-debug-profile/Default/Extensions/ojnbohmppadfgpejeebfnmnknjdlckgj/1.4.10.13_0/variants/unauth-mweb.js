/**
 * @typedef {Object} PromptState
 * @property {string} originalPrompt
 * @property {string} preparedPrompt
 * @property {string} [conversationID]
 * @property {string} [parentMessageID]
 * @property {boolean} [isAIPRMPrompt] Sent with a template or continue action (AIPRM send quota)
 * @property {boolean} [blocked] Rejected by the send quota, prepared again on Retry
 */

// Only the observed form-urlencoded bodies - anything else passes through untouched
const toURLSearchParams = (rawBody) => {
  if (rawBody instanceof URLSearchParams) {
    // Copy - the caller's params belong to the host app
    return new URLSearchParams(rawBody.toString());
  }

  return typeof rawBody === 'string' ? new URLSearchParams(rawBody) : null;
};

/** @param {Object} runtime Remote config PageVariants entry Runtime */
export const createPageVariant = (runtime) => {
  const requiredFields = [
    'ShellSelector',
    'EndpointConversation',
    'PromptField',
    'UserMessageIDField',
    'ConversationStateField',
    'ConversationIDProperty',
    'ParentMessageIDProperty',
    'TranscriptSelector',
    'ConversationTurnSelector',
    'MessageRoleAttribute',
    'UserRole',
    'AssistantRole',
    'PartialUpdatesGlobal',
    'CommitReceiptsMethod',
    'ReadySelector',
    // Without it AIPRM's form fields would reach OpenAI
    'StripFieldPattern',
  ];

  const textSelectors = (runtime.UserMessageTextSelectors || []).filter(
    Boolean
  );

  // Without text selectors prepared prompts would stay visible - fail closed instead
  if (
    requiredFields.some((field) => !runtime[field]) ||
    textSelectors.length === 0
  ) {
    throw new Error('unauth-mweb: incomplete runtime configuration');
  }

  const textSelector = textSelectors.join(', ');

  // Throw on an invalid selector or pattern, so activation fails closed
  document.querySelector(textSelector);
  document.querySelector(runtime.ReadySelector);
  const endpointPattern = new RegExp(runtime.EndpointConversation);
  const stripFieldPattern = new RegExp(runtime.StripFieldPattern);

  // Controls that reset the prompt placeholder (optional, e.g. Web search)
  const placeholderControls =
    runtime.PlaceholderControlSelector &&
    Number.isFinite(runtime.PlaceholderRestoreMs) &&
    runtime.PlaceholderRestoreMs > 0
      ? runtime.PlaceholderControlSelector
      : null;

  // Marker attribute -> shell selector, for the variant stylesheet (optional, it falls back to the current shell selectors)
  const markers = Object.entries(runtime.Markers || {});

  markers.forEach(([name, selector]) => {
    document.createElement('div').setAttribute(name, '');
    document.querySelector(`[${name}], ${selector}`);
  });

  // Move markers to the elements matching now (the shell re-renders and replaces elements)
  const applyMarkers = () => {
    markers.forEach(([name, selector]) => {
      document.querySelectorAll(`[${name}]`).forEach((element) => {
        if (!element.matches(selector)) {
          element.removeAttribute(name);
        }
      });

      document.querySelectorAll(selector).forEach((element) => {
        if (!element.hasAttribute(name)) {
          element.setAttribute(name, '');
        }
      });
    });
  };

  /** @type {Map<string, PromptState>} */
  const promptStateByMessageID = new Map();
  /** @type {PromptState|null} */
  let pendingRetry = null;

  // Put the user's original prompt back into a rendered turn (the turn id is the userMessageId)
  const restoreTurn = (turn, state) => {
    turn.querySelectorAll(textSelector).forEach((node) => {
      // Write the innermost match only, so an outer match keeps its inner element
      if (
        node.textContent !== state.originalPrompt &&
        !node.querySelector(textSelector)
      ) {
        node.textContent = state.originalPrompt;
      }
    });
  };

  // Restore every tracked turn, or only those inside/around the given re-rendered roots
  const restore = (roots = null) => {
    promptStateByMessageID.forEach((state, messageID) => {
      if (state.originalPrompt === state.preparedPrompt) {
        return;
      }

      const turn = document.getElementById(messageID);

      if (
        turn &&
        (!roots ||
          roots.some(
            (root) =>
              root instanceof Node &&
              (turn.contains(root) || root.contains(turn))
          ))
      ) {
        restoreTurn(turn, state);
      }
    });
  };

  // Remember the prepared prompt for a message and show the original one
  const track = (messageID, state) => {
    promptStateByMessageID.set(messageID, state);

    const turn = document.getElementById(messageID);

    if (turn && state.originalPrompt !== state.preparedPrompt) {
      restoreTurn(turn, state);
    }
  };

  // Mirror the shell's theme attribute onto the class AIPRM's dark styles key off
  let darkClassAdded = false;
  const theme = runtime.Theme || {};
  const themeAttributes = theme.Attributes || [];
  const darkScheme = window.matchMedia?.('(prefers-color-scheme: dark)');

  const syncTheme = () => {
    if (!themeAttributes.length || !theme.DarkClass) {
      return;
    }

    const root = document.documentElement;
    const value = themeAttributes
      .map((attribute) => root.getAttribute(attribute))
      .find((value) => value !== null);

    // Absent or system follows the OS
    const wantsDark =
      value === theme.DarkValue ||
      (value !== theme.LightValue && darkScheme?.matches === true);

    const hasDark = root.classList.contains(theme.DarkClass);

    if (wantsDark && !hasDark) {
      root.classList.add(theme.DarkClass);
      darkClassAdded = true;
    } else if (!wantsDark && hasDark && darkClassAdded) {
      // Only ever remove what we added
      root.classList.remove(theme.DarkClass);
      darkClassAdded = false;
    }
  };

  // Adapts the shell's form request to the JSON shape the shared prompt preparation handles
  const transport = {
    /** @returns {Object|null} null when this is not a prompt submission */
    parse(rawBody) {
      const params = toURLSearchParams(rawBody);
      const prompt = params?.get(runtime.PromptField);

      // prepare/upgrade requests share the endpoint prefix, tool replies send an empty prompt
      if (typeof prompt !== 'string' || !prompt) {
        return null;
      }

      let conversationState = {};

      try {
        conversationState = JSON.parse(
          params.get(runtime.ConversationStateField) || '{}'
        );
      } catch {
        // Stays opaque - serialize() only overwrites the prompt field
      }

      return {
        conversation_id: conversationState?.[runtime.ConversationIDProperty],
        parent_message_id: conversationState?.[runtime.ParentMessageIDProperty],
        messages: [
          {
            id: params.get(runtime.UserMessageIDField),
            author: { role: runtime.UserRole },
            content: { parts: [prompt] },
          },
        ],
      };
    },

    /**
     * Write the prepared prompt back, keeping every other field the shell sent
     *
     * @returns {URLSearchParams|null}
     */
    serialize(body, rawBody, originalPrompt, isAIPRMPrompt = false) {
      const params = toURLSearchParams(rawBody);
      const message = body?.messages?.[0];
      const preparedPrompt = message?.content?.parts?.[0];

      // Unknown body type - the caller keeps the untouched body
      if (!params || typeof preparedPrompt !== 'string') {
        return null;
      }

      params.set(runtime.PromptField, preparedPrompt);

      if (message.id && typeof originalPrompt === 'string') {
        track(message.id, {
          originalPrompt,
          preparedPrompt,
          conversationID: body.conversation_id,
          parentMessageID: body.parent_message_id,
          isAIPRMPrompt,
        });
      }

      return params;
    },

    // Drop AIPRM's own form fields (prompt variables, profile checkbox), keeping the body's type
    strip(rawBody) {
      const params = toURLSearchParams(rawBody);
      const keys = params
        ? [...params.keys()].filter((key) => stripFieldPattern.test(key))
        : [];

      // Nothing of AIPRM's in it - keep the shell's body as it is
      if (!keys.length) {
        return rawBody;
      }

      keys.forEach((key) => params.delete(key));

      return typeof rawBody === 'string' ? params.toString() : params;
    },

    // Submissions sent unchanged or blocked by the send quota - their Retry is checked like them, whatever is selected by then
    trackUnchanged(body, isAIPRMPrompt, blocked = false) {
      const message = body?.messages?.[0];
      const prompt = message?.content?.parts?.[0];

      // A blocked Retry keeps the state of its earlier send
      if (!message?.id || (blocked && promptStateByMessageID.has(message.id))) {
        return;
      }

      promptStateByMessageID.set(message.id, {
        originalPrompt: prompt,
        preparedPrompt: prompt,
        conversationID: body.conversation_id,
        parentMessageID: body.parent_message_id,
        isAIPRMPrompt,
        blocked,
      });
    },

    /**
     * Native Retry and automatic re-sends repeat the original prompt of a tracked message
     *
     * @returns {PromptState|null}
     */
    findRetry(body) {
      const retry =
        pendingRetry ??
        promptStateByMessageID.get(body?.messages?.[0]?.id) ??
        null;
      pendingRetry = null;

      const prompt = body?.messages?.[0]?.content?.parts?.[0];

      if (
        !retry ||
        ![retry.originalPrompt, retry.preparedPrompt].includes(prompt) ||
        retry.parentMessageID !== body.parent_message_id ||
        (retry.conversationID && retry.conversationID !== body.conversation_id)
      ) {
        return null;
      }

      // A Retry with a new message ID keeps the state, also when it is blocked
      const messageID = body.messages[0].id;

      if (messageID && !promptStateByMessageID.has(messageID)) {
        promptStateByMessageID.set(messageID, retry);
      }

      return retry;
    },

    // Replay the prepared prompt instead (same text and position)
    replayRetry(retry, body, rawBody) {
      body.messages[0].content.parts[0] = retry.preparedPrompt;

      return transport.serialize(
        body,
        rawBody,
        retry.originalPrompt,
        retry.isAIPRMPrompt
      );
    },
  };

  // Arm a replay with the state of the user turn the clicked Retry belongs to
  const onRetryClick = (event) => {
    const button =
      runtime.RetryButtonSelector &&
      event.target?.closest?.(runtime.RetryButtonSelector);

    if (!button) {
      return;
    }

    const transcript = document.querySelector(runtime.TranscriptSelector);

    if (!transcript?.contains(button)) {
      return;
    }

    pendingRetry = null;

    transcript
      .querySelectorAll(runtime.ConversationTurnSelector)
      .forEach((turn) => {
        if (
          turn.getAttribute(runtime.MessageRoleAttribute) ===
            runtime.UserRole &&
          turn.compareDocumentPosition(button) &
            Node.DOCUMENT_POSITION_FOLLOWING
        ) {
          pendingRetry = promptStateByMessageID.get(turn.id) || null;
        }
      });
  };

  // The user message menu stays in the top layer above AIPRM's modals - close it when its AIPRM item is used
  const closeMenuOnAIPRMItem = (event) => {
    event.target
      ?.closest?.('.save-prompt-button')
      ?.closest('[popover]:popover-open')
      ?.hidePopover();
  };

  // The shell resets the placeholder after these controls, at different times - keep AIPRM's current hint
  const keepPlaceholder = (event) => {
    if (!placeholderControls || !event.target?.closest?.(placeholderControls)) {
      return;
    }

    // The prompt with AIPRM's hint (set in updatePromptTextareaPlaceholder)
    const prompt = document.querySelector('textarea[data-aiprm-placeholder]');

    if (!prompt) {
      return;
    }

    const observer = new MutationObserver(() => {
      const hint = prompt.dataset.aiprmPlaceholder;

      if (hint && prompt.placeholder !== hint) {
        prompt.placeholder = hint;
      }
    });

    observer.observe(prompt, {
      attributes: true,
      attributeFilter: ['placeholder'],
    });

    setTimeout(() => observer.disconnect(), runtime.PlaceholderRestoreMs);
  };

  // Headings, lists and code keep their Markdown shape - everything else is plain text
  const toMarkdown = (element) => {
    const blocks = [];

    element.childNodes.forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        blocks.push(child.textContent.trim());
        return;
      }

      if (child.nodeType !== Node.ELEMENT_NODE) {
        return;
      }

      const tag = child.tagName;

      if (/^H[1-6]$/.test(tag)) {
        blocks.push(`${'#'.repeat(Number(tag[1]))} ${child.innerText.trim()}`);
      } else if (tag === 'OL' || tag === 'UL') {
        blocks.push(
          [...child.children]
            .map(
              (item, index) =>
                `${tag === 'OL' ? `${index + 1}.` : '-'} ${item.innerText.trim()}`
            )
            .join('\n')
        );
      } else if (tag === 'PRE') {
        // The code element only, keeping its indentation (no header or copy button text)
        const code = (child.querySelector('code') ?? child).textContent;
        blocks.push(`\`\`\`\n${code.replace(/\n+$/, '')}\n\`\`\``);
      } else if (
        child.querySelector('p, h1, h2, h3, h4, h5, h6, ol, ul, pre')
      ) {
        blocks.push(toMarkdown(child));
      } else {
        blocks.push(child.innerText?.trim());
      }
    });

    return blocks.filter(Boolean).join('\n\n');
  };

  return {
    // The shell passes URL objects and relative paths - null keeps the shared fetch path as it is
    matchTransport(request) {
      const url =
        typeof request === 'string' ? request : request?.url || request?.href;

      if (!url) {
        return null;
      }

      try {
        return endpointPattern.test(new URL(url, location.href).href)
          ? transport
          : null;
      } catch {
        return null;
      }
    },

    // Throws only before anything is registered (selectors and markers were validated on creation) - nothing to undo
    async init() {
      // The partial updates script loads async - give it until the page load event
      if (
        typeof window[runtime.PartialUpdatesGlobal]?.[
          runtime.CommitReceiptsMethod
        ] !== 'function' &&
        document.readyState !== 'complete'
      ) {
        await new Promise((resolve) =>
          window.addEventListener('load', resolve, { once: true })
        );
      }

      // AIPRM's composer changes before the shell's hydration would drop its textarea
      if (!document.querySelector(runtime.ReadySelector)) {
        await new Promise((resolve) => {
          const observer = new MutationObserver(() => {
            if (document.querySelector(runtime.ReadySelector)) {
              observer.disconnect();
              resolve();
            }
          });

          observer.observe(document.documentElement, { attributes: true });
        });
      }

      const dpu = window[runtime.PartialUpdatesGlobal];
      const subscribe = dpu?.[runtime.CommitReceiptsMethod];

      // Partial update receipts drive the restore - without them prepared prompts would stay visible
      if (
        !document.querySelector(runtime.ShellSelector) ||
        typeof subscribe !== 'function'
      ) {
        throw new Error(
          'unauth-mweb: shell or partial update receipts not found'
        );
      }

      syncTheme();

      subscribe.call(dpu, (receipt) => {
        if (promptStateByMessageID.size) {
          restore(
            Array.isArray(receipt?.addedRoots) ? receipt.addedRoots : null
          );
        }
      });

      if (themeAttributes.length) {
        new MutationObserver(syncTheme).observe(document.documentElement, {
          attributes: true,
          attributeFilter: themeAttributes,
        });

        darkScheme?.addEventListener?.('change', syncTheme);
      }

      document.addEventListener(
        'click',
        (event) => {
          onRetryClick(event);
          closeMenuOnAIPRMItem(event);
          keepPlaceholder(event);
        },
        true
      );

      applyMarkers();
    },

    // Runs with AIPRM's layout changes
    applyMarkers,

    // The shell has no authenticated DOM/React structure - read its transcript directly
    /** @returns {Array<{isUserTurn: boolean, text: string}>} */
    getTranscript() {
      const transcript = document.querySelector(runtime.TranscriptSelector);

      // The dashboard keeps the previous transcript in the DOM - nothing to export there
      if (!transcript) {
        return [];
      }

      return [...transcript.querySelectorAll(runtime.ConversationTurnSelector)]
        .map((turn) => {
          const role = turn.getAttribute(runtime.MessageRoleAttribute);

          if (role === runtime.UserRole) {
            return {
              isUserTurn: true,
              // First configured selector that matches
              text: textSelectors
                .map((selector) => turn.querySelector(selector))
                .find(Boolean)
                ?.innerText?.trim(),
            };
          }

          const message =
            role === runtime.AssistantRole &&
            turn.querySelector(runtime.AssistantMessageSelector);

          return {
            isUserTurn: false,
            text: message ? toMarkdown(message) : '',
          };
        })
        .filter((entry) => entry.text);
    },
  };
};
