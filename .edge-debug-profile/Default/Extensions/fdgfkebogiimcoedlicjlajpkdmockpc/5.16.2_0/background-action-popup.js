const GET_STATE = 'GET_BACKGROUND_ACTION_POPUP_STATE';
const CLOSE = 'BACKGROUND_ACTION_POPUP_CLOSE';
const ATTENTION_COLOR = '#9a4a00';
const INITIALIZATION_TIMEOUT_MS = 5_000;

const brandNameElement = document.getElementById('brand-name');
const statusElement = document.getElementById('status');
const statusDot = document.getElementById('status-dot');
const titleElement = document.getElementById('title');
const bodyElement = document.getElementById('body');
const errorElement = document.getElementById('error');
const primaryButton = document.getElementById('primary');
const secondaryButton = document.getElementById('secondary');

let state = { kind: 'idle' };

document.documentElement.lang = chrome.i18n.getUILanguage() || 'en';
document.documentElement.dir = chrome.i18n.getMessage('@@bidi_dir') || 'ltr';

function message(key) {
  return chrome.i18n.getMessage(key);
}

async function getState() {
  const {id: windowId} = await chrome.windows.getCurrent();
  return chrome.runtime.sendMessage({type: GET_STATE, payload: {windowId}});
}

function openSidePanel() {
  if (state.kind !== 'attention' || primaryButton.disabled === true) {
    return;
  }
  primaryButton.disabled = true;
  errorElement.hidden = true;
  // Must be the first call so it stays inside the click's user gesture.
  chrome.sidePanel.open({windowId: state.targetWindowId}).then(
    () => window.close(),
    () => {
      errorElement.textContent = message('backgroundPopupActionFailed');
      errorElement.hidden = false;
      errorElement.focus?.();
      primaryButton.disabled = false;
    },
  );
}

function nonEmptyString(value, fallback) {
  return typeof value === 'string' && value !== '' ? value : fallback;
}

function render(nextState) {
  state = nextState;
  if (state?.kind !== 'attention') {
    window.close();
    return;
  }
  document.title = message('extensionName');
  statusElement.textContent = message('backgroundPopupNeedsInput');
  statusDot.hidden = false;
  statusDot.style.background = ATTENTION_COLOR;
  titleElement.textContent = nonEmptyString(state.displayName, message('extensionName'));
  bodyElement.textContent = nonEmptyString(
    state.instruction,
    message('backgroundPopupInputBody'),
  );
  errorElement.hidden = true;
  primaryButton.textContent = message('backgroundPopupGoToAutomation');
  primaryButton.hidden = false;
  primaryButton.disabled = false;
  secondaryButton.textContent = message('backgroundPopupNotNow');
  secondaryButton.hidden = false;
  secondaryButton.disabled = false;
  document.body.setAttribute('aria-busy', 'false');
  primaryButton.focus?.();
}

function renderLoading() {
  document.title = message('extensionName');
  statusElement.textContent = '';
  statusDot.hidden = true;
  titleElement.textContent = message('loadingText');
  bodyElement.textContent = '';
  errorElement.hidden = true;
  document.body.setAttribute('aria-busy', 'true');
}

function withInitializationTimeout(promise) {
  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(
      () => reject(new Error('Popup initialization timed out')),
      INITIALIZATION_TIMEOUT_MS,
    );
    promise.then(
      value => {
        window.clearTimeout(timeout);
        resolve(value);
      },
      error => {
        window.clearTimeout(timeout);
        reject(error);
      },
    );
  });
}

async function initialize() {
  renderLoading();
  try {
    render(await withInitializationTimeout(getState()));
  } catch {
    window.close();
  }
}

brandNameElement.textContent = message('extensionName');
primaryButton.addEventListener('click', openSidePanel);
secondaryButton.addEventListener('click', () => window.close());
chrome.runtime.onMessage.addListener(incoming => {
  if (incoming?.type === CLOSE) {
    window.close();
  }
});

void initialize();
