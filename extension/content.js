(() => {
  'use strict';
  const model = TubeSchedule.create();
  const times = new Map();
  let stopTimes;
  let operation, notice = '';
  const incomplete = new Set();
  const checkedMonths = new Map();
  let view, list, context, enabled = false, active = false, opened = false;
  let thumbnails = false;
  // A different image signature doesn't mean the upload schedule changed.
  const snapshot = page => JSON.stringify(page,(key,value)=>key === 'thumbnail' ? undefined : value);
  let stale = false, error = '', complete = false, timer, lastSnapshot, lastPage, lastIDs;
  function syncTheme() {
    for (let node = list.parentElement; node; node = node.parentElement) {
      const rgb = getComputedStyle(node).backgroundColor.match(/^rgb\((\d+), (\d+), (\d+)\)$/);
      if (!rgb) continue;
      view.root.classList.toggle('ta-dark', (+rgb[1]+ +rgb[2]+ +rgb[3]) < 384);
      break;
    }
  }
  // Body changes only signal a possible Studio route or list replacement.
  // Observe row text separately, only during an active visited-pages session.
  const changed = new MutationObserver(() => {
    if (list?.isConnected && view?.root.isConnected && TubeStudio.context()?.key === context.key) return;
    queueSync();
  });
  const rowsChanged = new MutationObserver(() => {
    // Studio may change the footer before it replaces the rows.
    clearTimeout(timer);
    timer = null;
    queueSync();
  });
  function watchRows() {
    rowsChanged.disconnect();
    if (opened && !active) {
      rowsChanged.observe(list,{childList:true,characterData:true,subtree:true,
        attributes:true,attributeFilter:['href','title','aria-label','datetime','src','data-src','srcset','data-srcset','data-thumb']});
    }
  }
  function resetData() {
    model.clear();
    times.clear();
    incomplete.clear();
    checkedMonths.clear();
    lastSnapshot = undefined;
    lastPage = lastIDs = null;
    stale = complete = false;
    error = '';
    notice = '';
  }
  function cancel() {
    operation?.abort();
    operation = null;
    list?.removeAttribute('data-ta-reading');
  }
  function unmount() {
    cancel();
    view?.render({open:false});
    stopTimes?.();
    stopTimes = null;
    rowsChanged.disconnect();
    list?.removeAttribute('data-ta-hidden');
    view?.root.remove();
    view = list = null;
  }
  function clear() {
    unmount();
    resetData();
    context = null;
    active = opened = false;
  }
  function render() {
    watchRows();
    list.toggleAttribute('data-ta-hidden',active);
    view.render({open:active,days:active ? model.days() : null,drafts:active ? model.drafts() : [],
      partial:!complete,checkedMonths,
      skipped:incomplete.size > 0,stale,error,notice});
  }
  function capture(force = false) {
    if (!opened || !list || !list.isConnected || TubeStudio.context()?.key !== context.key) return;
    const result = TubeStudio.read(list,context,times);
    if (!force && (result.mismatch || (lastIDs && result.ids === lastIDs && lastPage !== result.page))) return;
    const fingerprint = snapshot(result);
    if (!force && fingerprint === lastSnapshot) {
      // A lazy thumbnail can arrive after its title. Preserve it before paging away.
      if (!result.error) model.put(result.page,result.items);
      return;
    }
    if (fingerprint !== lastSnapshot) checkedMonths.clear();
    complete = result.complete === true || (complete && fingerprint === lastSnapshot && !result.error);
    lastSnapshot = fingerprint;
    error = result.error || '';
    if (!error) {
      if (result.complete) {
        model.clear();
        incomplete.clear();
      }
      lastPage = result.page;
      lastIDs = result.ids;
      model.put(result.page,result.items);
      if (result.skipped) incomplete.add(result.page);
      else incomplete.delete(result.page);
    }
    render();
  }

  async function refresh(month) {
    cancel();
    checkedMonths.delete(month);
    const job = operation = new AbortController();
    view.progress('Checking Studio pages…');
    try {
      const pager = TubePages.session(list,context,job.signal);
      const result = await pager.scan(view.progress,month);
      if (job.signal.aborted) return;
      if (result.error) {
        error = result.error;
        complete = false;
      } else {
        if (result.full || stale) resetData();
        // Drafts have no month and often no stable ID. Replace the snapshot
        // with the current scan instead of duplicating rows after page shifts.
        if (result.pages.size) model.clearDrafts();
        model.clearMonths(result.months);
        for (const key of result.months) checkedMonths.set(key,result.pages.size);
        for (const page of result.pages.values()) {
          model.put(page.page,page.items);
          if (page.skipped) incomplete.add(page.page);
          else incomplete.delete(page.page);
        }
        error = '';
        stale = false;
        complete = result.full;
        notice = context.filtered ? 'Studio filters are active.' : '';
        const current = TubeStudio.read(list,context);
        lastSnapshot = snapshot(current);
        lastIDs = current.ids;
        lastPage = current.page;
      }
    } catch {
      if (!job.signal.aborted) {
        complete = false;
        notice = 'Studio did not finish loading. Try Refresh again.';
      }
    } finally {
      if (operation === job) {
        operation = null;
        render();
      }
    }
  }

  async function resolveTimes(items,signal) {
    if (operation) return;
    const job = operation = new AbortController();
    const source = list;
    source.setAttribute('data-ta-reading','');
    try {
      const pager = TubePages.session(source,context,job.signal);
      const found = await pager.resolve(items,signal);
      if (job.signal.aborted) return;
      for (const item of items) {
        if (found.has(item.id)) times.set(item.id,{date:item.date,time:found.get(item.id)});
      }
      return found;
    } finally {
      if (operation === job) {
        source.removeAttribute('data-ta-reading');
        operation = null;
      }
    }
  }

  function mount(nextList) {
    unmount();
    list = nextList;
    stopTimes = TubeStudio.watchTimes(list,(id,stamp)=>{
      if (!active && context.key === TubeStudio.context()?.key) times.set(id,stamp);
    });
    view = TubeCalendar.create(context,{
      thumbnails,
      changePreviews(value) {
        thumbnails = value;
        view.setThumbnails(value);
        chrome.storage.local.set({thumbnails});
      },
      toggle(value) {
        if (active === value) return;
        active = value;
        if (value) {
          opened = true;
          capture(true);
        } else {
          cancel();
          render();
        }
      },
      refresh,resolveTimes,
      edit() {
        stale = true;
        checkedMonths.clear();
        render();
      }
    });
    list.before(view.root);
    syncTheme();
    if (opened) capture(true);
    else render();
  }
  function sync() {
    if (!enabled) return;
    const next = TubeStudio.context();
    if (!next) { clear(); return; }
    if (context?.key !== next.key) {
      clear();
      context = next;
    }
    const candidate = active && list?.isConnected && list.hasAttribute('data-ta-hidden')
      ? list : TubeStudio.findList();
    if (!candidate) {
      if (view && !list.isConnected) unmount();
      return;
    }
    if (candidate !== list || !view?.root.isConnected) mount(candidate);
    else {
      syncTheme();
      if (opened && !active) capture();
    }
  }
  function queueSync() {
    if (!enabled || timer) return;
    timer = setTimeout(() => { timer = null; sync(); },140);
  }
  function power(on) {
    if (enabled === on) return;
    enabled = on;
    if (enabled) {
      changed.observe(document.body,{childList:true,subtree:true});
      window.addEventListener('popstate',queueSync);
      window.navigation?.addEventListener('currententrychange',queueSync);
      sync();
    } else {
      changed.disconnect();
      window.removeEventListener('popstate',queueSync);
      window.navigation?.removeEventListener('currententrychange',queueSync);
      clearTimeout(timer);
      timer = null;
      clear();
    }
  }
  let updated = false, previewsUpdated = false;
  chrome.storage.onChanged.addListener((changes,area)=>{
    if (area !== 'local') return;
    if (changes.thumbnails) {
      previewsUpdated = true;
      thumbnails = changes.thumbnails.newValue === true;
      view?.setThumbnails(thumbnails);
    }
    if (changes.enabled) {
      updated = true;
      power(changes.enabled.newValue !== false);
    }
  });
  chrome.storage.local.get({enabled:true,thumbnails:false}).then(({enabled,thumbnails: saved})=>{
    if (!previewsUpdated) {
      thumbnails = saved === true;
      view?.setThumbnails(thumbnails);
    }
    if (!updated) power(enabled);
  });
})();
