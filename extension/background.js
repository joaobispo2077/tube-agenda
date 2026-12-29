// Serialize clicks so two quick toggles never read the same saved value.
let pending = Promise.resolve();

function updateAction(toggle = false) {
  pending = pending.then(async () => {
    let { enabled } = await chrome.storage.local.get({ enabled: true });
    if (toggle) {
      enabled = !enabled;
      await chrome.storage.local.set({ enabled });
    }
    const title = enabled
      ? "TubeAgenda is on. Click to turn off."
      : "TubeAgenda is off. Click to turn on.";
    await Promise.all([
      chrome.action.setTitle({ title }),
      chrome.action.setBadgeBackgroundColor({ color: "#53555C" }),
      chrome.action.setBadgeText({ text: enabled ? "" : "OFF" }),
    ]);
  }).catch(error => console.error("Could not update TubeAgenda", error));
  return pending;
}

chrome.action.onClicked.addListener(() => updateAction(true));
chrome.runtime.onInstalled.addListener(() => updateAction());
chrome.runtime.onStartup.addListener(() => updateAction());
