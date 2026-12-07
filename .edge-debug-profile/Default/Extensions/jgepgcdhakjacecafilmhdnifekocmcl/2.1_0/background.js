// Service worker. Its only job: open the exit page when the extension is
// removed. Called at top level so it is (re)registered on every service-worker
// start, which also covers users updating from 2.0, which had no background.
// No permission needed for setUninstallURL.
chrome.runtime.setUninstallURL(
  "https://scanwp.net/uninstalled?v=" + chrome.runtime.getManifest().version
);
