import { c as config } from './chunks/index-c79ee7bc.js';
import { B as BrowserHelper } from './chunks/BrowserHelper-3c6134fd.js';

class RecordingBackgroundTabService {
    static initialize() {
        chrome.runtime.setUninstallURL('https://forms.gle/uHpJN2Sv7Zmhjkxt7');
        chrome.runtime.onInstalled.addListener(details => {
            if (details.reason === 'install') {
                this.injectContentScripts();
                chrome.tabs.create({
                    url: `${config.webapp.url}/extension/get-started?source=extension_${BrowserHelper.getCurrentBrowser()}`,
                    active: true,
                });
            }
        });
        chrome.action.onClicked.addListener(tab => this.createOrFocusRecordingTab({
            originTab: tab,
        }));
        chrome.tabs.onCreated.addListener(() => this.refreshRecordingTab());
        chrome.tabs.onActivated.addListener(activeInfo => this.showRecordUi(activeInfo.tabId));
        chrome.tabs.onRemoved.addListener(tabId => {
            var _a;
            if (((_a = this.recordingTab) === null || _a === void 0 ? void 0 : _a.id) === tabId) {
                this.refreshRecordingTab();
            }
        });
        chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
            if (changeInfo.url) {
                this.refreshRecordingTab();
            }
        });
        chrome.runtime.onMessage.addListener(async (request, sender, sendResponse) => {
            var _a, _b, _c, _d;
            if (request.eventName === 'berrycast:focus-recording-tab') {
                const activeTab = (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
                this.lastFocusedTab = activeTab.id === ((_a = this.recordingTab) === null || _a === void 0 ? void 0 : _a.id) ? this.lastFocusedTab : activeTab;
                chrome.tabs.update((_b = this.recordingTab) === null || _b === void 0 ? void 0 : _b.id, {
                    active: true,
                });
            }
            else if (this.lastFocusedTab && request.eventName === 'berrycast:focus-last-tab') {
                chrome.tabs.update(this.lastFocusedTab.id, {
                    active: true,
                });
            }
            else if (request.eventName === 'berrycast:check-if-recording' && sender.tab) {
                this.showRecordUi(sender.tab.id);
            }
            else if (request.eventName === 'berrycast:start-recording' && sender.tab) {
                this.createOrFocusRecordingTab();
            }
            else if (request.eventName === 'berrycast:hide-record-ui') {
                if ((_c = this.recordingTab) === null || _c === void 0 ? void 0 : _c.id) {
                    this.blackListTabIds.push((_d = this.recordingTab) === null || _d === void 0 ? void 0 : _d.id);
                    this.refreshRecordingTab();
                }
            }
        });
        this.refreshRecordingTab();
    }
    static async refreshRecordingTab() {
        const recordingTabs = await chrome.tabs.query({ url: `${this.RECORD_TAB_URL}*` });
        if (recordingTabs.length > 1) {
            recordingTabs.filter(tab => { var _a; return tab.id !== ((_a = this.recordingTab) === null || _a === void 0 ? void 0 : _a.id); }).forEach(tab => chrome.tabs.remove(tab.id));
            return this.refreshRecordingTab();
        }
        const oldRecordingTabValue = this.recordingTab;
        const inBlackList = recordingTabs[0] ? this.blackListTabIds.includes(recordingTabs[0].id) : false;
        this.recordingTab = inBlackList ? undefined : recordingTabs[0];
        if (this.recordingTab && !oldRecordingTabValue) {
            (await chrome.tabs.query({ active: true })).forEach(tab => this.showRecordUi(tab));
        }
        else if (!this.recordingTab && oldRecordingTabValue) {
            (await chrome.tabs.query({})).forEach(tab => this.hideRecordUi(tab));
        }
    }
    static async createOrFocusRecordingTab(params) {
        this.lastFocusedTab = params === null || params === void 0 ? void 0 : params.originTab;
        if (this.recordingTab) {
            chrome.tabs.update(this.recordingTab.id, {
                active: true,
            });
        }
        else {
            await chrome.tabs.create({
                url: `${this.RECORD_TAB_URL}?source=extension_${BrowserHelper.getCurrentBrowser()}`,
                active: true,
            });
            this.refreshRecordingTab();
        }
    }
    static showRecordUi(tabId) {
        if (!this.recordingTab) {
            return undefined;
        }
        return this.sendEvent(tabId, {
            eventName: 'berrycast:show-record-ui',
        });
    }
    static hideRecordUi(tabId) {
        return this.sendEvent(tabId, {
            eventName: 'berrycast:hide-record-ui',
        });
    }
    static async sendEvent(tabId, event) {
        var _a;
        if (!tabId) {
            return;
        }
        try {
            const tab = typeof tabId === 'number' ? await chrome.tabs.get(tabId) : tabId;
            if (!this.isInternalTab(tab) && !((_a = tab.url) === null || _a === void 0 ? void 0 : _a.startsWith(this.RECORD_TAB_URL))) {
                await chrome.tabs.sendMessage(tab.id, event);
            }
        }
        catch (error) {
            console.error(error);
        }
    }
    static async injectContentScripts() {
        for (const cs of chrome.runtime.getManifest().content_scripts) {
            for (const tab of await chrome.tabs.query({ url: cs.matches })) {
                chrome.scripting.executeScript({
                    target: { tabId: tab.id },
                    files: cs.js,
                });
            }
        }
    }
    static isInternalTab(tab) {
        return !tab.url || tab.url.startsWith('chrome://') || tab.url === '';
    }
}
RecordingBackgroundTabService.RECORD_TAB_URL = config.webapp.url + '/record/advanced';
RecordingBackgroundTabService.blackListTabIds = [];

RecordingBackgroundTabService.initialize();
chrome.contextMenus.create({
    id: 'berrycast_settings',
    title: 'Settings',
    contexts: ['launcher'],
});
chrome.contextMenus.onClicked.addListener(function (info, tab) {
    if (info.menuItemId == 'berrycast_settings') {
        chrome.tabs.create({
            url: `${config.webapp.url}/user/settings/extension`,
            active: true,
        });
    }
});
