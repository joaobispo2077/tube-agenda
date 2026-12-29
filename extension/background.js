'use strict';

async function openCalendar() {
  const url = chrome.runtime.getURL('calendar.html');
  // Only inspect this extension's own pages. A second click should keep imports.
  if (chrome.runtime.getContexts) {
    const [page] = await chrome.runtime.getContexts({contextTypes:['TAB'],documentUrls:[url]});
    if (page && page.tabId >= 0) {
      try {
        await chrome.tabs.update(page.tabId,{active:true});
        await chrome.windows.update(page.windowId,{focused:true});
        return;
      } catch {
        // The calendar tab or its window may have closed in the meantime.
      }
    }
  }
  await chrome.tabs.create({url});
}

let pending = Promise.resolve();
chrome.action.onClicked.addListener(()=>{
  pending = pending.then(openCalendar).catch(()=>console.error('Could not open TubeAgenda'));
  return pending;
});

// An older toolbar toggle is not consent for the new import flow.
chrome.runtime.onInstalled.addListener(()=>chrome.storage.local.remove('enabled'));
