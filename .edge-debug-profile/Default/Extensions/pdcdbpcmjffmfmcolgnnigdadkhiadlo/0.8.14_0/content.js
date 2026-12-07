import { c as config } from './chunks/index-c79ee7bc.js';

var _a;
class RecordingContentTabService {
    static initialize() {
        window.addEventListener('message', async (event) => {
            if (event.data.eventName === 'berrycast:focus-recording-tab' ||
                event.data.eventName === 'berrycast:focus-last-tab' ||
                event.data.eventName === 'berrycast:hide-record-ui' ||
                event.data.eventName === 'berrycast:uploaded') {
                await chrome.runtime.sendMessage(event.data);
            }
            else if (this.recordUiIFrame && event.data.eventName === 'berrycast:iframe-mouse-on') {
                this.recordUiIFrame.style.pointerEvents = '';
            }
            else if (this.recordUiIFrame && event.data.eventName === 'berrycast:iframe-mouse-out') {
                this.recordUiIFrame.style.pointerEvents = 'none';
            }
        });
        chrome.runtime.onMessage.addListener(async (request, sender, sendResponse) => {
            if (request.eventName === 'berrycast:show-record-ui') {
                this.createRecordUiIframe();
            }
            else if (request.eventName === 'berrycast:hide-record-ui') {
                this.deleteRecordUiIframe();
            }
        });
        chrome.runtime.sendMessage({
            eventName: 'berrycast:check-if-recording',
        });
    }
    static createRecordUiIframe() {
        if (this.recordUiIFrame) {
            return;
        }
        this.recordUiIFrame = document.createElement('iframe');
        this.recordUiIFrame.id = 'berrycast-record-ui';
        this.recordUiIFrame.allow = 'camera; microphone; display-capture;';
        this.recordUiIFrame.setAttribute('scrolling', 'no');
        this.recordUiIFrame.setAttribute('frameborder', 'none');
        this.recordUiIFrame.setAttribute('style', `
    position: fixed;
    width: 100%;
    height: 100%;
    bottom: 0;
    top: 0;
    right: 0;
    left: 0;
    border: none;
    z-index: 2147483647;
    pointer-events: none;
    color-scheme: none;
  `);
        this.recordUiIFrame.src = config.webapp.url + '/record/ui';
        document.body.prepend(this.recordUiIFrame);
        this.recordUiIFrame.addEventListener('load', () => document.addEventListener('mousemove', this.onMouseMoveHandler, true));
    }
    static deleteRecordUiIframe() {
        var _b;
        document.removeEventListener('mousemove', this.onMouseMoveHandler);
        (_b = this.recordUiIFrame) === null || _b === void 0 ? void 0 : _b.remove();
        this.recordUiIFrame = undefined;
    }
    static onMouseMove(event) {
        var _b;
        if (!this.recordUiIFrame || !((_b = this.recordUiIFrame) === null || _b === void 0 ? void 0 : _b.parentNode)) {
            document.removeEventListener('mousemove', this.onMouseMoveHandler);
            return;
        }
        this.postMessageOnIframe({
            eventName: 'berrycast:mouse-move',
            data: { x: event.clientX, y: event.clientY },
        });
    }
    static async postMessageOnIframe(event) {
        var _b, _c;
        (_c = (_b = this.recordUiIFrame) === null || _b === void 0 ? void 0 : _b.contentWindow) === null || _c === void 0 ? void 0 : _c.postMessage(event, '*');
    }
}
_a = RecordingContentTabService;
RecordingContentTabService.onMouseMoveHandler = _a.onMouseMove.bind(_a);

class SettingsService {
    static initialize() {
        window.addEventListener('message', async (event) => {
            if (event.data.eventName === 'berrycast:settings:ask') {
                window.postMessage({
                    eventName: 'berrycast:settings',
                    data: await SettingsService.getSettings(),
                }, '*');
            }
            else if (event.data.eventName === 'berrycast:settings:save') {
                await chrome.storage.sync.set({ settings: event.data.data });
            }
        });
    }
    static async getSettings() {
        return (await chrome.storage.sync.get(['settings'])).settings;
    }
}

class LinkObserverService {
    static async observe(params) {
        try {
            if (await this.isBlackList()) {
                return;
            }
        }
        catch (_a) {
            // Do nothing
        }
        setInterval(async () => {
            const links = document.querySelectorAll(`a[href*="/conversations/"]`);
            links.forEach(node => {
                var _a, _b, _c, _d, _e;
                if (node.closest('[contenteditable]') ||
                    node.closest('textarea') ||
                    ((params === null || params === void 0 ? void 0 : params.source) === 'asana' && node.closest('.LinkOverlayUnfurlStructure')) ||
                    ((params === null || params === void 0 ? void 0 : params.source) === 'linkedin' && node.closest('.share-creation-state__preview-container')) ||
                    node.closest('[role=textbox]') ||
                    node.hasAttribute('data-berrycast')) {
                    return;
                }
                node.setAttribute('data-berrycast', '1');
                const regex = new RegExp(`https:\\/\\/[0-9a-z]*\\.[0-9a-z]*\\.[0-9a-z]*\\/conversations\\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(.*)`, 'gi');
                const href = (_a = node.getAttribute('href')) !== null && _a !== void 0 ? _a : '';
                const regexResult = regex.exec(href);
                const conversationUuid = regexResult === null || regexResult === void 0 ? void 0 : regexResult[1];
                if (!conversationUuid) {
                    return;
                }
                const hasAlreadyAnIframe = document.querySelectorAll(`iframe[src^="${config.webapp.url}/conversations/${conversationUuid}"]`);
                if (hasAlreadyAnIframe.length > 0) {
                    return;
                }
                let queryParams = href.split('?')[1];
                queryParams = queryParams ? `&${queryParams}` : '';
                const iframe = document.createElement('iframe');
                iframe.setAttribute('style', 'border: 0; max-width: 100%; width: 600px; min-width: 25%; max-height: 100%; height: 338px; min-height: 25%;');
                iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-forms');
                iframe.setAttribute('allowfullscreen', 'true');
                iframe.setAttribute('src', `${config.webapp.url}/conversations/${conversationUuid}/video-player?hide-intercom=true&show-external-link=true&${queryParams}`);
                (_b = node.parentNode) === null || _b === void 0 ? void 0 : _b.insertBefore(document.createElement('br'), node);
                (_c = node.parentNode) === null || _c === void 0 ? void 0 : _c.insertBefore(iframe, node);
                (_d = node.parentNode) === null || _d === void 0 ? void 0 : _d.insertBefore(document.createElement('br'), node);
                (_e = node.parentNode) === null || _e === void 0 ? void 0 : _e.removeChild(node);
            });
        }, 1000);
    }
    static async isBlackList() {
        const { embeddedPlayerSitesBlacklist } = await SettingsService.getSettings();
        return (embeddedPlayerSitesBlacklist !== null && embeddedPlayerSitesBlacklist !== void 0 ? embeddedPlayerSitesBlacklist : []).some(({ regex }) => {
            const regexp = new RegExp(regex.replace(/\*/g, '.*'));
            return regexp.test(window.location.href);
        });
    }
}

document.body.setAttribute('data-berrycast-extension', config.app.version);
RecordingContentTabService.initialize();
SettingsService.initialize();
if (window.location.href.startsWith('https://outlook.office.com/mail/') ||
    window.location.href.startsWith('https://outlook.office365.com/mail/')) {
    import('./chunks/outlook-16c8160f.js');
    LinkObserverService.observe();
}
else if (window.location.href.startsWith('https://mail.google.com/mail/')) {
    import('./chunks/gmail-0af4bb24.js');
    LinkObserverService.observe();
}
else if (window.location.href.startsWith('https://app.asana.com/')) {
    import('./chunks/asana-d1a669b1.js');
    LinkObserverService.observe({ source: 'asana' });
}
else if (window.location.href.startsWith('https://www.linkedin.com/')) {
    LinkObserverService.observe({ source: 'linkedin' });
}
else if (window.location.href.startsWith('https://www.berrycast.com/') ||
    window.location.href.startsWith(config.webapp.url)) ;
else {
    LinkObserverService.observe();
}
