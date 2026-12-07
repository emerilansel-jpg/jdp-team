import { ExportFilePrefix, ExportHeaderPrefix } from './config.js';

import { getReactFiberKey, getUserOpenAI } from './utils.js';

// markdown separator between exported message sections
const ExportSectionSeparator = '\n\n---\n\n';

/**
 * The Exporter class provides functionality to export the current chat as a markdown file.
 *
 * It includes methods to generate markdown content, process chat blocks, and handle different types of messages and additional content.
 */
export class Exporter {
  /** @type {import('./config.js').ExportConfig['Config']} */
  ExportConfig = null;

  /**
   * True when the API-based export was applicable (persisted conversation,
   * access token available) but failed - the export fell back to the
   * DOM-based export, which may only contain the currently loaded messages.
   *
   * @type {boolean}
   */
  APIExportFailed = false;

  /** @type {boolean} */
  ExportCancelled = false;

  /**
   * @param {import('./config.js').Config} config
   * @param {?Object} client - The AIPRM client (provides the ChatGPT access token for API-based export). Nil is acceptable - API-based export stays disabled.
   * @param {?Object} [variant] Page variant that exports its own transcript
   */
  constructor(config, client = null, variant = null) {
    this.Config = config;
    this.Client = client;
    this.Variant = variant;
    this.ExportConfig = config.getExportConfig();
    this.VirtualizedExport = this.initVirtualizedExport();
    this.APIExport = this.initAPIExport();
  }

  /**
   * Prepares the virtualized conversation export feature - fails closed to
   * null (feature disabled) unless the remote config defines all of its
   * selectors and message display rules.
   *
   * @returns {?{wrapperSelector: string, turnCache: WeakMap<HTMLElement, ?Object>}} Feature context or null when disabled.
   */
  initVirtualizedExport() {
    const selectorConfig = this.Config.getSelectorConfig();
    const {
      EnableVirtualizedConversationExport,
      MaxRenderedPropsDepth,
      MaxTurnStateDepth,
      AuthorRoleUser,
      DisplayMessageAuthorRoles,
      DisplayMessageContentTypes,
      DisplayMessageChannels,
      HiddenMessageMetadataFlags,
    } = this.ExportConfig;

    // not remote-configured - virtualized conversation export is disabled
    if (
      EnableVirtualizedConversationExport !== true ||
      this.Config.getPromptTemplatesConfig().EnableExportChatV2 !== true ||
      !Number.isInteger(MaxRenderedPropsDepth) ||
      MaxRenderedPropsDepth <= 0 ||
      !MaxTurnStateDepth ||
      !selectorConfig.ConversationTurnContainer ||
      !selectorConfig.ConversationTurnPlaceholder ||
      !selectorConfig.ConversationTurnIDAttribute ||
      !AuthorRoleUser ||
      !Array.isArray(DisplayMessageAuthorRoles) ||
      !Array.isArray(DisplayMessageContentTypes) ||
      !Array.isArray(DisplayMessageChannels) ||
      !Array.isArray(HiddenMessageMetadataFlags) ||
      !HiddenMessageMetadataFlags.length
    ) {
      return null;
    }

    // an invalid remote-configured selector must disable the feature
    // (fall back to plain rendered export), not break the whole export
    try {
      document.querySelector(selectorConfig.ConversationTurnPlaceholder);
      document.querySelector(selectorConfig.ConversationTurnContainer);
    } catch (error) {
      console.error('Invalid virtualized conversation selector:', error);
      return null;
    }

    return {
      // rendered message wrappers plus virtualized turn placeholders,
      // combined so querySelectorAll yields them in conversation order
      wrapperSelector:
        selectorConfig.ConversationResponseWrapper +
        ', ' +
        selectorConfig.ConversationTurnPlaceholder,
      // recovered turns cached per turn container for one export run
      turnCache: new WeakMap(),
    };
  }

  /**
   * Prepares the API-based conversation export feature - fails closed to
   * null (feature disabled) unless the remote config defines its endpoint,
   * path pattern and message display rules, and a client with a ChatGPT
   * access token is available.
   *
   * The conversation is server-paginated (only the last turns are loaded
   * initially, older turns are fetched while scrolling up), so the DOM and
   * the React state no longer hold the full conversation - the API is the
   * only complete source.
   *
   * @returns {?{endpoint: string, pathPattern: RegExp}} Feature context or null when disabled.
   */
  initAPIExport() {
    const {
      EnableAPIConversationExport,
      ConversationEndpoint,
      ConversationPathPattern,
      AuthorRoleUser,
      DisplayMessageAuthorRoles,
      DisplayMessageContentTypes,
      DisplayMessageChannels,
      HiddenMessageMetadataFlags,
    } = this.ExportConfig;

    // not remote-configured (or no client) - API-based export is disabled
    if (
      EnableAPIConversationExport !== true ||
      !ConversationEndpoint ||
      !ConversationPathPattern ||
      !this.Client ||
      !AuthorRoleUser ||
      !Array.isArray(DisplayMessageAuthorRoles) ||
      !Array.isArray(DisplayMessageContentTypes) ||
      !Array.isArray(DisplayMessageChannels) ||
      !Array.isArray(HiddenMessageMetadataFlags) ||
      !HiddenMessageMetadataFlags.length
    ) {
      return null;
    }

    return {
      endpoint: ConversationEndpoint,
      pathPattern: new RegExp(ConversationPathPattern),
    };
  }

  /**
   * Exports the current chat as a markdown file.
   *
   * Prefers the API-based export (complete conversation regardless of the
   * server-side pagination state) and falls back to the DOM-based export.
   */
  async exportCurrentChat() {
    const pathname = window.location.pathname;
    const apiMarkdown = await this.generateMarkdownFromAPI();

    // Do not mix the requested chat with another chat's DOM, title or header.
    if (window.location.pathname !== pathname) {
      this.ExportCancelled = true;
      return;
    }

    const markdown = apiMarkdown ?? this.generateMarkdown();

    if (!markdown || !markdown.length) {
      return;
    }

    const header = this.createHeader();

    this.downloadMarkdown(
      header + '\n\n\n' + markdown.join(ExportSectionSeparator)
    );
  }

  /**
   * Generates markdown for the whole conversation from the ChatGPT
   * conversation API - the only complete source since conversations are
   * server-paginated. Fails closed to null (caller falls back to the
   * DOM-based export).
   *
   * @returns {Promise<?Array<string>>} Markdown sections or null when unavailable.
   */
  async generateMarkdownFromAPI() {
    if (!this.APIExport) {
      return null;
    }

    try {
      const conversationID = window.location.pathname.match(
        this.APIExport.pathPattern
      )?.[1];

      // no conversation ID in the URL (e.g. temporary chat) or no access
      // token (e.g. anonymous user) - fall back to the DOM-based export
      if (!conversationID || !this.Client.AccessToken) {
        return null;
      }

      // the API-based export is applicable from here on - any failure below
      // means the fallback DOM-based export may be incomplete
      this.APIExportFailed = true;

      const response = await fetch(this.APIExport.endpoint + conversationID, {
        headers: {
          Authorization: `Bearer ${this.Client.AccessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const turns = this.buildTurnsFromMapping(await response.json());

      if (!turns.length) {
        return null;
      }

      const markdown = turns
        .map((turn) => this.composeTurnSections(turn))
        .filter((section) => section);

      if (!markdown.length) {
        return null;
      }

      this.APIExportFailed = false;

      return markdown;
    } catch (error) {
      console.error(
        'API conversation export failed, falling back to DOM export:',
        error
      );
      return null;
    }
  }

  /**
   * Builds conversation turns from the conversation API response - walks the
   * active branch of the message mapping from the current node up to the
   * root, then groups the messages into turns (each user message starts a
   * new turn, like the conversation view).
   *
   * @param {Object} conversation - The conversation API response ({mapping, current_node, ...}).
   * @returns {Array<{messages: Array<Object>, messageGroups: Array<Object>}>} The conversation turns in display order.
   */
  buildTurnsFromMapping(conversation) {
    const mapping = conversation?.mapping;

    if (!mapping || !conversation?.current_node) {
      return [];
    }

    const { AuthorRoleUser, HiddenMessageMetadataFlags = [] } =
      this.ExportConfig;

    // walk the active branch from the current node up to the root - bounded
    // by the mapping size to stay safe against malformed parent cycles;
    // hidden messages (system context, memory) are excluded from the whole
    // export - main sections and grouped extras alike
    const messages = [];
    const maxNodes = Object.keys(mapping).length;

    for (
      let nodeID = conversation.current_node, hops = 0;
      nodeID && mapping[nodeID] && hops <= maxNodes;
      nodeID = mapping[nodeID].parent, hops++
    ) {
      const message = mapping[nodeID].message;

      if (
        message &&
        !HiddenMessageMetadataFlags.some((flag) => message.metadata?.[flag])
      ) {
        messages.push(message);
      }
    }

    messages.reverse();
    const turns = [];

    for (const msg of messages) {
      if (!turns.length || msg.author?.role === AuthorRoleUser) {
        turns.push({ messages: [], messageGroups: [] });
      }

      turns[turns.length - 1].messages.push(msg);
    }

    // one message group per turn feeds processMessageGroups with the turn's
    // tool/reasoning messages (thoughts, sources, queries, analyses)
    turns.forEach((turn) => {
      turn.messageGroups = [{ messages: turn.messages }];
    });

    return turns;
  }

  /**
   * Generates markdown from chat blocks.
   *
   * @returns {Array<string>} An array of markdown strings generated from chat blocks.
   */
  generateMarkdown() {
    // A page variant reads its own transcript (no React state to export from)
    if (this.Variant) {
      return this.Variant.getTranscript()
        .map((turn) => this.formatMessage(turn, turn.text))
        .filter(Boolean);
    }

    const enableExportChatV2 =
      this.Config.getPromptTemplatesConfig().EnableExportChatV2;

    const selectorConfig = this.Config.getSelectorConfig();

    const turnEntriesMarkdown =
      this.generateMarkdownFromTurnEntries(selectorConfig);

    if (turnEntriesMarkdown) {
      return turnEntriesMarkdown;
    }

    const blocks = this.getChatBlocks(selectorConfig.ChatLogContainer);

    let markdown = blocks.map((block) =>
      this.processBlock(block, selectorConfig, enableExportChatV2)
    );

    return markdown.filter((b) => b);
  }

  /**
   * Generates markdown from the turn entries of the merged web thread - all
   * loaded turns, also the ones the virtualized thread does not render. Fails
   * closed to null (caller falls back to the rendered blocks).
   *
   * @param {import('./config.js').SelectorConfig} selectorConfig - The configuration object containing selector strings.
   * @returns {?Array<string>} Markdown sections or null when unavailable.
   */
  generateMarkdownFromTurnEntries(selectorConfig) {
    const {
      MaxTurnEntriesDepth,
      TurnItemUserType,
      TurnItemTextFields,
      ContentTypeText,
    } = this.ExportConfig;

    // not remote-configured - turn entries export is disabled
    if (
      !selectorConfig.ConversationTurnEntryAnchor ||
      !Number.isInteger(MaxTurnEntriesDepth) ||
      !TurnItemUserType ||
      !TurnItemTextFields
    ) {
      return null;
    }

    try {
      // any rendered turn - the thread list with the entries is a few fibers above
      const anchor = document.querySelector(
        selectorConfig.ConversationTurnEntryAnchor
      );
      const reactFiberKey = anchor && getReactFiberKey(anchor, selectorConfig);
      let entries = null;

      for (
        let fiber = reactFiberKey && anchor[reactFiberKey], depth = 0;
        fiber && depth < MaxTurnEntriesDepth && !entries;
        fiber = fiber.return, depth++
      ) {
        const candidate = fiber.memoizedProps?.entries;

        if (
          Array.isArray(candidate) &&
          candidate.some((entry) => Array.isArray(entry?.turn?.items))
        ) {
          entries = candidate;
        }
      }

      // user and assistant messages only (no reasoning or tool items)
      const markdown = (entries ?? [])
        .flatMap((entry) => entry?.turn?.items ?? [])
        .map((item) => {
          const text = item?.[TurnItemTextFields[item?.type]];

          return typeof text === 'string'
            ? this.composeMessage({
                isUserTurn: item.type === TurnItemUserType,
                displayParts: [{ type: ContentTypeText, text }],
                contentReferences: item.contentReferences ?? [],
              })
            : '';
        })
        .filter((section) => section);

      return markdown.length ? markdown : null;
    } catch (error) {
      console.error('Turn entries export failed:', error);
      return null;
    }
  }

  /**
   * Retrieves all child elements (chat blocks) from containers matching the specified selector.
   *
   * @param {string} containerSelector - The CSS selector for the containers.
   * @returns {HTMLElement[]} An array of child elements from the matched containers.
   */
  getChatBlocks(containerSelector) {
    return [
      ...[...document.querySelectorAll(containerSelector)].reduce(
        (acc, container) => {
          acc.push(...container.children);
          return acc;
        },
        []
      ),
    ];
  }

  /**
   * Processes a block element based on the provided selector configuration and export version.
   *
   * @param {HTMLElement} block - The block element to process.
   * @param {import('./config.js').SelectorConfig} selectorConfig - The configuration object containing selector strings.
   * @param {boolean} enableExportChatV2 - Flag to determine whether to use the new export version (V2) or the old export version.
   * @returns {string} The processed block content as a string.
   */
  processBlock(block, selectorConfig, enableExportChatV2) {
    const wrapper = block.querySelector(this.getWrapperSelector(selectorConfig));

    // no wrapper found - return empty string
    if (!wrapper) {
      return '';
    }

    // new export
    if (enableExportChatV2) {
      return this.processV2Block(block, selectorConfig);
    }

    // old export
    return this.processOldBlock(wrapper, selectorConfig);
  }

  /**
   * Processes a V2 block by selecting all response parts based on the provided selector configuration.
   *
   * @param {HTMLElement} block - The block element containing the responses to be processed.
   * @param {import('./config.js').SelectorConfig} selectorConfig - The configuration object containing the selectors for extracting responses.
   * @returns {string} A string containing the extracted messages, joined by a delimiter.
   */
  processV2Block(block, selectorConfig) {
    // select all response parts for V2
    const wrappers = [
      ...block.querySelectorAll(this.getWrapperSelector(selectorConfig)),
    ];

    return wrappers
      .map((wrp) => this.extractMessage(wrp, selectorConfig))
      .filter((msg) => msg)
      .join(ExportSectionSeparator);
  }

  /**
   * Selector for the exportable elements of a block - rendered message
   * wrappers, extended with virtualized turn placeholders when enabled.
   *
   * @param {import('./config.js').SelectorConfig} selectorConfig - The configuration object containing selector strings.
   * @returns {string} The wrapper CSS selector.
   */
  getWrapperSelector(selectorConfig) {
    return (
      this.VirtualizedExport?.wrapperSelector ??
      selectorConfig.ConversationResponseWrapper
    );
  }

  /**
   * Extracts the message text from a React component wrapper based on the provided selector configuration.
   *
   * @param {HTMLElement} wrapper - The React component wrapper containing the message.
   * @param {import('./config.js').SelectorConfig} selectorConfig - Configuration object containing the React Fiber property key.
   * @returns {string} The extracted and formatted message text. Returns an empty string if the React Fiber property or props are not found.
   */
  extractMessage(wrapper, selectorConfig) {
    // find React props
    const reactFiberKey = getReactFiberKey(wrapper, selectorConfig);

    // no React Fiber property found in the message - return empty string (we can't extract the message)
    if (!reactFiberKey) {
      console.error('Failed to find React Fiber property in the message');
      return '';
    }

    // rendered message props may sit a few fiber ancestors above the wrapper
    const maxRenderedPropsDepth = this.ExportConfig.MaxRenderedPropsDepth;
    let props = null;

    if (
      Number.isInteger(maxRenderedPropsDepth) &&
      maxRenderedPropsDepth > 0
    ) {
      for (
        let fiber = wrapper[reactFiberKey]?.return, depth = 0;
        fiber && depth < maxRenderedPropsDepth;
        fiber = fiber.return, depth++
      ) {
        const candidate = fiber.memoizedProps;

        if (candidate?.displayParts || Array.isArray(candidate?.messages)) {
          props = candidate;
          break;
        }
      }
    } else {
      // older remote configs use the original immediate-fiber extraction
      props = wrapper[reactFiberKey]?.return?.memoizedProps ?? null;
    }

    // virtualized turn placeholder - message props are not rendered, recover
    // the whole turn from the turn component's hook state instead
    if (!props) {
      if (
        this.VirtualizedExport &&
        wrapper.matches(selectorConfig.ConversationTurnPlaceholder)
      ) {
        return this.extractVirtualizedTurn(wrapper, selectorConfig);
      }

      // no props found in the message - return empty string (we can't extract the message)
      console.error('Failed to find props in the message');
      return '';
    }

    // rendered turn without messageGroups/chunks props - recover the turn-level
    // groups (thoughts, sources, analyses) from the enclosing turn component,
    // attached only once per turn (to its last wrapper)
    if (this.VirtualizedExport && !props.messageGroups && !props.chunks) {
      const turnContainer = wrapper.closest(
        selectorConfig.ConversationTurnContainer
      );
      const turnWrappers = turnContainer
        ? turnContainer.querySelectorAll(
            selectorConfig.ConversationResponseWrapper
          )
        : [];

      if (wrapper === turnWrappers[turnWrappers.length - 1]) {
        const turn = this.getTurnFromElement(turnContainer, selectorConfig);

        if (turn) {
          props = {
            ...props,
            messageGroups: this.flattenMessageGroups(turn.messageGroups),
          };
        }
      }
    }

    return this.composeMessage(props);
  }

  /**
   * Composes a single export section from message props (extract, enrich and format).
   *
   * @param {Object} props - The message props (rendered or recovered).
   * @returns {string} The formatted message section or an empty string.
   */
  composeMessage(props) {
    // find message text
    let text = this.getMessageText(props);

    // add additional content, content references, sources and grouped
    // subsections (thoughts, sources, queries, analyses) - one malformed
    // optional extra must only skip its enrichment step, never discard the
    // message text or the whole export
    for (const enrich of [
      // add additional content, content references, and sources
      this.addAdditionalContent,
      this.addContentReferences,
      this.addSources,
      // process messageGroups & chunks with grouped subsections (thoughts, sources, queries, analyses)
      this.processMessageGroups,
    ]) {
      try {
        text = enrich.call(this, props, text);
      } catch (error) {
        console.error('Skipping malformed export enrichment:', error);
      }
    }

    // format message text
    return this.formatMessage(props, text);
  }

  /**
   * Extracts and formats all visible messages of a virtualized (unmounted)
   * conversation turn from the turn component's hook state - one export
   * section per visible message, like the rendered conversation.
   *
   * @param {HTMLElement} wrapper - The turn container placeholder element.
   * @param {import('./config.js').SelectorConfig} selectorConfig - Configuration object containing selector strings.
   * @returns {string} The formatted turn sections or an empty string.
   */
  extractVirtualizedTurn(wrapper, selectorConfig) {
    const turn = this.getTurnFromElement(wrapper, selectorConfig);

    if (!turn) {
      return '';
    }

    return this.composeTurnSections(turn);
  }

  /**
   * Composes the export sections of a raw conversation turn (recovered from
   * the turn component's hook state or built from the conversation API) -
   * one export section per visible message, like the rendered conversation.
   *
   * @param {{messages: Array<Object>, messageGroups: Array<Object>}} turn - The raw conversation turn.
   * @returns {string} The formatted turn sections or an empty string.
   */
  composeTurnSections(turn) {
    const {
      AuthorRoleUser,
      DisplayMessageAuthorRoles,
      DisplayMessageContentTypes,
      DisplayMessageChannels,
      DisplayPartTypeMap = {},
      HiddenMessageMetadataFlags = [],
      DataAnalysisContentTypes,
      ContentTypeText,
      FallbackMarkdownMetadataPath,
    } = this.ExportConfig;

    // Markdown of answers rendered as interactive UI (their parts hold the UI source)
    const getFallbackMarkdown = (msg) =>
      Array.isArray(FallbackMarkdownMetadataPath)
        ? FallbackMarkdownMetadataPath.reduce(
            (value, key) => value?.[key],
            msg.metadata
          )
        : undefined;

    const displayable = turn.messages.filter(
      (msg) =>
        DisplayMessageAuthorRoles.includes(msg.author?.role) &&
        DisplayMessageContentTypes.includes(msg.content?.content_type) &&
        DisplayMessageChannels.includes(msg.channel ?? null) &&
        !HiddenMessageMetadataFlags.some((flag) => msg.metadata?.[flag])
    );

    if (!displayable.length) {
      return '';
    }

    // turn-level content is attached once - to the turn's last assistant
    // message (or the last visible message in a turn without one)
    const lastAssistantIndex = displayable.findLastIndex(
      (msg) => msg.author?.role !== AuthorRoleUser
    );
    const turnExtrasIndex =
      lastAssistantIndex === -1 ? displayable.length - 1 : lastAssistantIndex;

    // flatten nested reasoning groups so processMessageGroups sees their thoughts
    const messageGroups = this.flattenMessageGroups(turn.messageGroups);

    // tool-directed messages (canvas, research kickoff) for addAdditionalContent;
    // execution outputs excluded - processMessageGroups already exports those
    const prevGroupedMessages = turn.messages.filter(
      (msg) =>
        msg.recipient &&
        !DataAnalysisContentTypes.includes(msg.content?.content_type)
    );

    return displayable
      .map((msg, index) => {
        const fallbackMarkdown = getFallbackMarkdown(msg);

        return this.composeMessage({
          isUserTurn: msg.author?.role === AuthorRoleUser,
          messages: [msg],
          messageGroups: index === turnExtrasIndex ? messageGroups : [],
          prevGroupedMessages:
            index === turnExtrasIndex ? prevGroupedMessages : [],
          displayParts:
            typeof fallbackMarkdown === 'string' && fallbackMarkdown
              ? [{ type: ContentTypeText, text: fallbackMarkdown }]
              : (msg.content.parts || []).map((part) =>
                  typeof part === 'string'
                    ? { type: ContentTypeText, text: part }
                    : // object parts (transcriptions, images) may carry their own text
                      {
                        type:
                          DisplayPartTypeMap[part.content_type] ??
                          part.content_type,
                        text: part.text ?? '',
                      }
                ),
          contentReferences: msg.metadata?.content_references ?? [],
        });
      })
      .filter((section) => section)
      .join(ExportSectionSeparator);
  }

  /**
   * Recovers the raw conversation turn of a turn container element from the
   * turn component's hook state, bound to the element's turn ID (fails closed
   * without one). Cached per element for the exporter's lifetime.
   *
   * @param {HTMLElement} turnContainer - The turn container element.
   * @param {import('./config.js').SelectorConfig} selectorConfig - Configuration object containing selector strings.
   * @returns {Object|null} The raw turn ({messages, messageGroups, ...}) or null.
   */
  getTurnFromElement(turnContainer, selectorConfig) {
    const cache = this.VirtualizedExport.turnCache;

    if (cache.has(turnContainer)) {
      return cache.get(turnContainer);
    }

    const reactFiberKey = getReactFiberKey(turnContainer, selectorConfig);
    const turnID = turnContainer.getAttribute(
      selectorConfig.ConversationTurnIDAttribute
    );
    let turn = null;

    // the turn component sits a few fiber ancestors above the container
    // (depth differs between the virtualized and the SPA section layout) -
    // matching by turn ID keeps the walk safe
    if (reactFiberKey && turnID) {
      for (
        let fiber = turnContainer[reactFiberKey]?.return, depth = 0;
        fiber && depth < this.ExportConfig.MaxTurnStateDepth && !turn;
        fiber = fiber.return, depth++
      ) {
        turn = this.getVirtualizedTurn(fiber, turnID);
      }
    }

    cache.set(turnContainer, turn);

    return turn;
  }

  /**
   * Recovers the raw conversation turn from the turn component's hook state.
   *
   * @param {Object} fiber - The React Fiber node of the turn component.
   * @param {string} turnID - The expected turn ID (from the turn container element).
   * @returns {Object|null} The raw turn ({messages, messageGroups, ...}) or null.
   */
  getVirtualizedTurn(fiber, turnID) {
    for (let hook = fiber?.memoizedState; hook; hook = hook.next) {
      const state = hook.memoizedState;
      const value =
        state?.value !== undefined && state?.getSnapshot ? state.value : state;
      const turn = Array.isArray(value) ? value[0] : value;

      // identify the selected turn by shape, then bind it to the expected turn ID
      if (
        !turn ||
        typeof turn !== 'object' ||
        !Array.isArray(turn.messages) ||
        !Array.isArray(turn.messageGroups)
      ) {
        continue;
      }

      if (turn.id !== turnID) {
        continue;
      }

      return turn;
    }

    return null;
  }

  /**
   * Flattens nested reasoning groups ({type, groups: [...]}) so their
   * thoughts/recap messages are visible to processMessageGroups.
   *
   * @param {Array<Object>} messageGroups - The raw turn message groups.
   * @returns {Array<Object>} Flat list of message groups.
   */
  flattenMessageGroups(messageGroups) {
    return messageGroups.flatMap((group) =>
      Array.isArray(group.groups)
        ? this.flattenMessageGroups(group.groups)
        : [group]
    );
  }

  /**
   * Processes message groups and adds additional content to the text
   *
   * @param {Object} props - The properties object containing message groups.
   * @param {string} text - The initial text to which additional content will be added.
   * @returns {string} - The text with additional content appended.
   */
  processMessageGroups(props, text) {
    if (props?.chunks?.length > 0) {
      // no message groups - try to process chunks instead as a fallback
      return this.processChunks(props, text);
    }

    props.messageGroups?.forEach((group) => {
      const thoughts = [];
      const sources = [];
      const queries = [];
      const analyses = [];

      // each message group can have multiple messages
      (group.messages || []).forEach((msg) => {
        // thoughts
        if (
          msg.content?.content_type === this.ExportConfig.ContentTypeThoughts
        ) {
          msg.content.thoughts?.forEach((thought) => {
            const contentLines = thought.content
              .split('\n')
              .map((line) => '  ' + line)
              .join('\n');
            thoughts.push(`- **${thought.summary}**\n${contentLines}`);
          });
        }

        // sources
        if (
          msg.author?.name === this.ExportConfig.AuthorNameWebRun &&
          msg.metadata?.search_result_groups
        ) {
          msg.metadata.search_result_groups.forEach((resultGroup) =>
            resultGroup.entries?.forEach((entry) => {
              sources.push(`- [${entry.title}](${entry.url})`);
            })
          );
        }

        // search queries
        if (msg.metadata?.search_queries) {
          msg.metadata.search_queries.forEach((query) => {
            if (query.type === this.ExportConfig.SearchQueryType && query.q) {
              queries.push(`- ${query.q}`);
            }
          });
        }

        // python analysis - code and output
        if (
          msg.author?.name === this.ExportConfig.AuthorNamePython &&
          msg.content?.content_type ===
            this.ExportConfig.ContentTypeExecutionOutput
        ) {
          const code = msg.metadata?.aggregate_result?.code;

          if (code) {
            analyses.push('```python\n' + code.trim() + '\n```');
          }

          const output = msg.content?.text?.trim();

          if (output) {
            analyses.push('```\n' + output + '\n```');
          }
        }
      });

      if (thoughts.length) {
        text += '\n\n**Thoughts:**\n' + thoughts.join('\n');
      }

      if (queries.length) {
        text += '\n\n**Search Queries:**\n' + queries.join('\n');
      }

      if (sources.length) {
        text += '\n\n**Sources:**\n' + sources.join('\n');
      }

      if (analyses.length) {
        text += '\n\n**Analysis:**\n' + analyses.join('\n\n');
      }
    });

    return text;
  }

  /**
   * Processes message chunks and adds additional content to the text (alternative to message groups).
   *
   * @param {Object} props - The properties object containing message chunks.
   * @param {string} text - The initial text to which additional content will be added.
   * @returns {string} - The text with additional content appended.
   */
  processChunks(props, text) {
    if (!props.chunks) {
      return text;
    }

    props.chunks.forEach((group) => {
      // per-chunk collectors
      const thoughts = [];
      const queries = [];
      const sources = [];
      const analyses = [];
      const browsing = [];

      // thought
      if (group.type === this.ExportConfig.ChunkTypeThought && group.thought) {
        const { summary, content } = group.thought;

        const lines = content
          .split('\n')
          .map((l) => '  ' + l)
          .join('\n');

        thoughts.push(`- **${summary}**\n${lines}`);
      }

      // recap
      else if (
        group.type === this.ExportConfig.ChunkTypeRecap &&
        typeof group.content === 'string'
      ) {
        thoughts.push(`- ${group.content}`);
      }

      // search
      else if (group.type === this.ExportConfig.ChunkTypeSearch) {
        // queries
        Array.isArray(group.queries) &&
          group.queries.forEach((query) => {
            if (query.type === this.ExportConfig.SearchQueryType && query.q) {
              queries.push(`- ${query.q}`);
            }
          });

        // sources (array of search_result_group)
        Array.isArray(group.sources) &&
          group.sources.forEach((resultGroup) => {
            resultGroup.entries?.forEach((entry) => {
              sources.push(`- [${entry.title}](${entry.url})`);
            });
          });
      }

      // browsing/reading documents
      else if (
        group.type === this.ExportConfig.ChunkTypeBrowsing &&
        group.isRetrieval
      ) {
        browsing.push('- Reading documents');

        // Add any available sources (array of strings)
        Array.isArray(group.sources) &&
          group.sources.forEach((source) => {
            browsing.push(`  - ${source}`);
          });
      }

      // code or image analysis
      else if (
        [
          this.ExportConfig.ChunkTypeCodeAnalysis,
          this.ExportConfig.ChunkTypeImageAnalysis,
        ].includes(group.type) &&
        Array.isArray(group.messages)
      ) {
        group.messages.forEach((msg) => {
          // python analysis
          if (
            msg.author?.name === this.ExportConfig.AuthorNamePython &&
            msg.content?.content_type ===
              this.ExportConfig.ContentTypeExecutionOutput
          ) {
            const code = msg.metadata?.aggregate_result?.code;

            if (code) {
              analyses.push('```python\n' + code.trim() + '\n```');
            }

            const output = msg.content.text?.trim();

            if (output) {
              analyses.push('```\n' + output + '\n```');
            }
          }
        });
      }

      // emit each non-empty section exactly once per chunk
      if (thoughts.length) {
        text += '\n\n**Thoughts:**\n' + thoughts.join('\n');
      }
      if (queries.length) {
        text += '\n\n**Search Queries:**\n' + queries.join('\n');
      }
      if (sources.length) {
        text += '\n\n**Sources:**\n' + sources.join('\n');
      }
      if (browsing.length) {
        text += '\n\n**Browsing:**\n' + browsing.join('\n');
      }
      if (analyses.length) {
        text += '\n\n**Analysis:**\n' + analyses.join('\n\n');
      }
    });

    return text;
  }

  /**
   * Processes the message text by removing citation placeholders and formatting the text parts.
   *
   * @param {Object} props - The properties object containing display parts.
   * @returns {string} - The processed message text with citations removed and parts formatted.
   */
  getMessageText(props) {
    // 1) Unwrap product_entity, capturing only the product name
    const productsPattern = new RegExp(this.ExportConfig.ProductsPattern, 'g');

    // 2) Citations pattern (other than product_entity)
    const citationsPattern = new RegExp(
      this.ExportConfig.CitationsPattern,
      'g'
    );

    return (
      props?.displayParts
        ?.map((part) => {
          // prefix any non-text parts
          const prefix =
            part.type && part.type !== this.ExportConfig.ContentTypeText
              ? `[${part.type}]\n`
              : '';

          // do the two-step replace on the text
          const cleaned = (part.text ?? '')
            // step 1: unwrap product_entity - leaves only the name in group $1
            .replace(productsPattern, '$1')
            // step 2: strip all remaining citations
            .replace(citationsPattern, '');

          return prefix + cleaned;
        })
        .join('\n') ?? ''
    );
  }

  /**
   * Adds additional content to the provided text based on the previous grouped messages in the props.
   *
   * @param {Object} props - The properties object containing previous grouped messages.
   * @param {string} text - The initial text to which additional content will be added.
   * @returns {string} - The text with additional content appended.
   */
  addAdditionalContent(props, text) {
    // user canvas content
    if (
      props.isUserTurn &&
      props.messages?.[0]?.metadata?.canvas?.user_created_textdocs?.[0]
        ?.content &&
      props.messages?.[0]?.metadata?.canvas?.user_created_textdocs?.[0]?.title
    ) {
      const content =
        props.messages[0].metadata.canvas.user_created_textdocs[0].content;
      const title =
        props.messages[0].metadata.canvas.user_created_textdocs[0].title;

      text += `\n\n\`\`\`\n# ${title}\n\n${content}\n\`\`\``;

      return text;
    }

    // no previous grouped messages - return the text as is
    if (!props.prevGroupedMessages) {
      return text;
    }

    props.prevGroupedMessages.forEach((group) => {
      const msg = group?.message ?? group;

      // research_kickoff_tool.start_research_task
      if (
        msg.recipient &&
        msg.recipient === this.ExportConfig.RecipientResearchKickoffTool
      ) {
        // skip - duplicated content in export
        return;
      }

      // canvas content
      if (
        msg.recipient &&
        this.ExportConfig.CanvasRecipients.includes(msg.recipient) &&
        (msg.content?.parts?.[0] || msg.content?.text)
      ) {
        let content;

        // a malformed canvas payload must only skip this entry
        try {
          content = JSON.parse(msg.content?.parts?.[0] || msg.content?.text);
        } catch (error) {
          console.error('Skipping malformed canvas payload:', error);
          return;
        }

        // check if content has name and content - if not, skip
        if (!content?.name || !content?.content) {
          return;
        }

        text += `\n\n\`\`\`\n# ${content.name}\n\n${content.content}\n\`\`\``;
        return;
      }

      // data analysis
      if (
        msg.content?.content_type &&
        this.ExportConfig.DataAnalysisContentTypes.includes(
          msg.content?.content_type
        ) &&
        msg.content?.text
      ) {
        text += `\n\n\`\`\`\n${msg.content.text}\n\`\`\``;
        return;
      }

      // chain-of-thought summary
      if (
        msg.author?.name &&
        this.ExportConfig.ChainOfThoughtAuthorNames.includes(
          msg.author?.name
        ) &&
        msg.content?.content_type === this.ExportConfig.ContentTypeText &&
        msg.content?.parts?.[0]
      ) {
        const part = msg.content.parts[0];
        text += `\n\n\`\`\`\n${part}\n\`\`\``;
      }
    });

    return text;
  }

  /**
   * Adds content references to the provided text.
   *
   * @param {Object} props - The properties object containing content references.
   * @param {string} text - The initial text to which content references will be added.
   * @returns {string} The text with added content references.
   */
  addContentReferences(props, text) {
    props.contentReferences?.forEach((ref) => {
      // check if reference has a prompt text - if so, add it to the text
      if (ref.prompt_text) {
        text += '\n\n' + ref.prompt_text;
        return;
      }

      // otherwise, check if reference is a video - if so, add video thumbnail and URL
      if (ref.type === this.ExportConfig.ContentTypeVideo) {
        text += `\n\n[![${ref.title}](${ref.thumbnail_url})](${ref.url})`;
      }

      // replace citation placeholders with the reference URL
      if (
        ref.type === this.ExportConfig.ContentTypeWebpageExtended &&
        ref.matched_text &&
        ref.url &&
        ref.attribution
      ) {
        text = text.replace(
          ref.matched_text,
          ` ([${ref.attribution}](${ref.url}))`
        );
      }

      // remove ref.type=hidden
      if (ref.type === this.ExportConfig.ContentTypeHidden) {
        text = text.replace(ref.matched_text, '');
      }

      // include inline images
      if (
        ref.type === this.ExportConfig.ContentTypeImageInline &&
        ref.asset_pointer_links?.length
      ) {
        let inlineImages = '';

        ref.asset_pointer_links.forEach((asset) => {
          try {
            const imageURL = new URL(asset)?.searchParams?.get('url');

            if (imageURL) {
              inlineImages += `\n![](${imageURL})\n`;
            }
          } catch (error) {
            console.error('Failed to parse image URL:', error);
          }
        });

        // replace matched text with inline images
        text = text.replace(ref.matched_text, inlineImages);
      }
    });

    return text;
  }

  /**
   * Adds sources to the provided text based on the metadata in the props object.
   *
   * @param {Object} props - The properties object containing messages and metadata.
   * @param {string} text - The text to which sources will be added.
   * @returns {string} The text with added sources if available.
   */
  addSources(props, text) {
    const searchResultGroups =
      props.messages?.[0]?.message?.metadata?.search_result_groups ||
      props.messages?.[0]?.metadata?.search_result_groups;

    // require actual entries - search_result_groups can be an empty array,
    // which would emit a bare Sources header
    if (!searchResultGroups?.some((group) => group.entries?.length)) {
      return text;
    }

    text += '\n\n**Sources:**\n';

    searchResultGroups.forEach((group) => {
      group.entries?.forEach((entry) => {
        text += `\n\n- [${entry.title}](${entry.url})\n\n  ${entry.snippet}`;
      });
    });

    return text;
  }

  /**
   * Formats a message with author and timestamp.
   *
   * @param {Object} props - The properties object.
   * @param {string} text - The text of the message to format.
   * @returns {string} The formatted message string.
   */
  formatMessage(props, text) {
    // empty message
    if (!text) {
      return '';
    }

    const author = props?.isUserTurn ? 'User' : 'ChatGPT';

    let createTimeValue =
      props?.messages?.[0]?.message?.create_time ??
      props?.messages?.[0]?.create_time;

    // fallback for props.messageGroups
    if (!createTimeValue && props?.messageGroups?.[0]?.messages?.[0]) {
      createTimeValue = props?.messageGroups?.[0]?.messages?.[0]?.create_time;
    }

    const createTime = createTimeValue
      ? ` (${new Date(createTimeValue * 1000).toISOString()})`
      : '';

    // formatted message as "Author (Timestamp): Message"
    return `**${author}${createTime}:**\n` + text;
  }

  /**
   * Processes an old message block and formats it based on whether it is a user's message or an assistant's message.
   *
   * @param {HTMLElement} wrapper - The HTML element containing the message block.
   * @param {import('./config.js').SelectorConfig} selectorConfig - Configuration object containing CSS selectors.
   * @returns {string} - Formatted message string indicating whether it is from the user or the assistant.
   */
  processOldBlock(wrapper, selectorConfig) {
    // wrapper doesn't match conversation response selector - it's user's message
    if (!wrapper.querySelector(selectorConfig.ConversationResponse)) {
      return '**User:**\n' + wrapper.innerText;
    }

    // pass this point is assistant's message
    const assistantWrapper = wrapper.firstChild;

    return (
      '**ChatGPT:**\n' +
      [...assistantWrapper.children]
        .map((node) => this.formatOldMessage(node))
        .join('\n')
    );
  }

  /**
   * Formats the content of a given DOM node into a string.
   *
   * If the node is a <pre> element, it extracts the programming language from the
   * class of the <code> element inside it and formats the content as a code block.
   * Otherwise, it returns the inner HTML of the node.
   *
   * @param {HTMLElement} node - The DOM node to format.
   * @returns {string} The formatted content of the node.
   */
  formatOldMessage(node) {
    let language;

    if (node.nodeName === 'PRE') {
      language =
        node.getElementsByTagName('code')[0]?.classList[2]?.split('-')[1] || '';

      return `\`\`\`${language}\n${node.innerText
        .replace(/^.*\n?Copy code/g, '')
        .trim()}\n\`\`\``;
    }

    return `${node.innerHTML}`;
  }

  /**
   * Creates a header string containing user information and the current date and time.
   *
   * @returns {string} The constructed header string.
   */
  createHeader() {
    let header = '';

    try {
      header =
        ExportHeaderPrefix +
        (getUserOpenAI()?.name || getUserOpenAI()?.email || '') +
        ' on ' +
        new Date().toLocaleString() +
        '\n```\n\n---';
    } catch {
      console.error(
        'Failed to get user name from getUserOpenAI(). Using default header instead.'
      );
    }

    return header;
  }

  /**
   * Gets the conversation title from the DOM
   *
   * @returns {string} Conversation title or empty string if not found
   */
  getConversationTitle() {
    try {
      return (
        document
          .querySelector(this.Config.getSelectorConfig().ConversationTitle)
          ?.textContent?.trim() || ''
      );
    } catch (error) {
      console.error('Error getting conversation title:', error);
      return '';
    }
  }

  /**
   * Sanitizes a filename to remove characters that are invalid in filenames
   *
   * @param {string} filename The filename to sanitize
   * @returns {string} Sanitized filename
   */
  sanitizeFilename(filename) {
    if (!filename) {
      return '';
    }

    // Convert any non-alphanumeric character to a hyphen
    let sanitized = filename
      .replace(/[^a-z0-9]/gi, '-') // Convert non-alphanumeric to hyphens
      .replace(/-+/g, '-') // Collapse multiple hyphens
      .replace(/^-+|-+$/g, ''); // Remove leading/trailing hyphens

    // Default for empty names
    if (!sanitized) {
      sanitized = '';
    }

    return sanitized.substring(0, this.ExportConfig.MaxFilenameLength);
  }

  /**
   * Downloads the given content as a Markdown (.md) file.
   *
   * @param {string} content - The content to be downloaded as a Markdown file.
   */
  downloadMarkdown(content) {
    const blob = new Blob([content], { type: 'text/plain' });

    const a = document.createElement('a');

    // Get conversation title
    const sanitizedTitle = this.sanitizeFilename(this.getConversationTitle());

    // Create filename with conversation title if available
    const filename =
      ExportFilePrefix +
      (sanitizedTitle ? sanitizedTitle + '_' : '') +
      new Date().toISOString() +
      '.md';

    a.href = URL.createObjectURL(blob);
    a.download = filename;

    document.body.appendChild(a);

    a.click();
  }
}
