// Master's report-viewer.js body, kept verbatim for epoch-less report URLs.
async function renderLegacyReport() {
  const REPORT_STORAGE_KEY = 'automation_report';
  const iframe = document.getElementById('report-frame');

  const params = new URLSearchParams(window.location.search);
  const anchor = params.get('anchor');
  const shouldPrint = params.get('print') === '1';

  const result = await chrome.storage.local.get(REPORT_STORAGE_KEY);
  const report = result[REPORT_STORAGE_KEY];
  if (report == null || typeof report.html !== 'string') {
    document.body.innerHTML = '<p style="font-family:sans-serif;padding:24px;">No report available.</p>';
    return;
  }

  document.title =
    typeof report.automationName === 'string' && report.automationName !== ''
      ? report.automationName + ' — Report'
      : 'Automation Report';

  function postPayload() {
    iframe.contentWindow.postMessage(
      { type: 'sbe-report-html', html: report.html, anchor: anchor, print: shouldPrint },
      '*',
    );
  }

  // Selection-based fallback for when the async Clipboard API is unavailable or denied.
  function copyViaSelection(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '0';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch {
      copied = false;
    }
    document.body.removeChild(textarea);
    return copied;
  }

  // The report frame is sandboxed, so its opaque origin can never satisfy the Clipboard API's
  // `self` permissions-policy allowlist. It delegates the write here, to the real extension origin.
  function handleCopyRequest(text, requestId) {
    function reply(ok) {
      iframe.contentWindow.postMessage({ type: 'sbe-copy-to-clipboard-result', requestId: requestId, ok: ok }, '*');
    }
    if (navigator.clipboard != null && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(
        function () {
          reply(true);
        },
        function () {
          reply(copyViaSelection(text));
        },
      );
      return;
    }
    reply(copyViaSelection(text));
  }

  window.addEventListener('message', function (event) {
    if (event.source !== iframe.contentWindow) return;
    if (event.data != null && event.data.type === 'sbe-report-frame-ready') {
      postPayload();
    }
    if (
      event.data != null &&
      event.data.type === 'sbe-open-external-url' &&
      typeof event.data.url === 'string' &&
      /^https?:\/\//.test(event.data.url)
    ) {
      window.open(event.data.url, '_blank', 'noopener,noreferrer');
    }
    if (event.data != null && event.data.type === 'sbe-copy-to-clipboard' && typeof event.data.text === 'string') {
      handleCopyRequest(event.data.text, event.data.requestId);
    }
  });
}

(async function () {
  if (!new URLSearchParams(window.location.search).has('epoch')) {
    await renderLegacyReport();
    return;
  }

  const REPORT_STORAGE_PREFIX = 'automation_report:';
  const REPORT_REGISTRY_STORAGE_KEY = 'automation_report_registry';
  const REPORT_HTML_MAX_BYTES = 4 * 1024 * 1024;
  const iframe = document.getElementById('report-frame');
  let frameReady = false;
  let reportForDisplay = null;
  let payloadPosted = false;

  function showNoReport() {
    document.body.innerHTML = '<p style="font-family:sans-serif;padding:24px;">No report available.</p>';
  }

  function isInvalidIdentityParam(value) {
    return value == null || value === '' || value.length > 256;
  }

  const params = new URLSearchParams(window.location.search);
  const anchor = params.get('anchor');
  const shouldPrint = params.get('print') === '1';
  const automationId = params.get('automationId');
  const epoch = params.get('epoch');

  if (isInvalidIdentityParam(automationId) || isInvalidIdentityParam(epoch)) {
    showNoReport();
    return;
  }

  function postPayload() {
    if (payloadPosted || !frameReady || reportForDisplay == null) return;
    payloadPosted = true;
    iframe.contentWindow.postMessage(
      { type: 'sbe-report-html', html: reportForDisplay.html, anchor: anchor, print: shouldPrint },
      '*',
    );
  }

  function requestFrameReady() {
    iframe.contentWindow.postMessage({ type: 'sbe-report-viewer-ready' }, '*');
  }

  window.addEventListener('message', function (event) {
    if (event.source !== iframe.contentWindow) return;
    if (event.data != null && event.data.type === 'sbe-report-frame-ready') {
      frameReady = true;
      postPayload();
      return;
    }
    if (reportForDisplay == null) return;
    if (
      event.data != null &&
      event.data.type === 'sbe-open-external-url' &&
      typeof event.data.url === 'string' &&
      /^https?:\/\//.test(event.data.url)
    ) {
      window.open(event.data.url, '_blank', 'noopener,noreferrer');
    }
    if (event.data != null && event.data.type === 'sbe-copy-to-clipboard' && typeof event.data.text === 'string') {
      handleCopyRequest(event.data.text, event.data.requestId);
    }
  });
  iframe.addEventListener('load', requestFrameReady);
  requestFrameReady();

  const reportStorageKey = REPORT_STORAGE_PREFIX + encodeURIComponent(automationId) + ':' + encodeURIComponent(epoch);
  const result = await chrome.storage.local.get([reportStorageKey, REPORT_REGISTRY_STORAGE_KEY]);
  const report = result[reportStorageKey];
  const registry = result[REPORT_REGISTRY_STORAGE_KEY];
  const registryEntry =
    registry != null && registry.version === 1 && Array.isArray(registry.entries)
      ? registry.entries.find(
          entry =>
            entry != null &&
            entry.kind === 'report' &&
            entry.automationId === automationId &&
            entry.epoch === epoch,
        )
      : null;
  const reportHtmlBytes =
    report != null && typeof report.html === 'string' && report.html.length <= REPORT_HTML_MAX_BYTES
      ? new TextEncoder().encode(report.html).byteLength
      : null;
  if (
    report == null ||
    registryEntry == null ||
    report.automationId !== automationId ||
    report.epoch !== epoch ||
    typeof report.createdAtMs !== 'number' ||
    !Number.isFinite(report.createdAtMs) ||
    typeof report.expiresAtMs !== 'number' ||
    !Number.isFinite(report.expiresAtMs) ||
    report.expiresAtMs <= Date.now() ||
    typeof report.finalHtmlBytes !== 'number' ||
    !Number.isFinite(report.finalHtmlBytes) ||
    reportHtmlBytes == null ||
    reportHtmlBytes > REPORT_HTML_MAX_BYTES ||
    reportHtmlBytes !== report.finalHtmlBytes ||
    registryEntry.createdAtMs !== report.createdAtMs ||
    registryEntry.expiresAtMs !== report.expiresAtMs ||
    registryEntry.bytes !== report.finalHtmlBytes
  ) {
    showNoReport();
    return;
  }
  reportForDisplay = report;

  document.title =
    typeof report.automationName === 'string' && report.automationName !== ''
      ? report.automationName + ' — Report'
      : 'Automation Report';

  // Selection-based fallback for when the async Clipboard API is unavailable or denied.
  function copyViaSelection(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '0';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch {
      copied = false;
    }
    document.body.removeChild(textarea);
    return copied;
  }

  // The report frame is sandboxed, so its opaque origin can never satisfy the Clipboard API's
  // `self` permissions-policy allowlist. It delegates the write here, to the real extension origin.
  function handleCopyRequest(text, requestId) {
    function reply(ok) {
      iframe.contentWindow.postMessage({ type: 'sbe-copy-to-clipboard-result', requestId: requestId, ok: ok }, '*');
    }
    if (navigator.clipboard != null && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(
        function () {
          reply(true);
        },
        function () {
          reply(copyViaSelection(text));
        },
      );
      return;
    }
    reply(copyViaSelection(text));
  }

  postPayload();
})();
