(() => {
  'use strict';
  const ORIGIN = 'https://studio.youtube.com';
  const rowSelector = 'ytcp-video-row,ytcd-video-row,[role="row"],tr';
  const listSelector = 'ytcp-video-list,ytcd-video-list,ytcp-video-list-cell-list';
  const scheduled = /\b(scheduled|programad[oa]|agendad[oa])\b/i;
  const visibleTips = 'ytcp-paper-tooltip,ytcp-tooltip,tp-yt-paper-tooltip,[role="tooltip"],#tooltip';
  const other = /\b(published|uploaded|public|private|unlisted|draft|premiered|publicad[oa]|enviado|público|privado|não listado|rascunho|estreou)\b/i;

  function context() {
    // Production runs only in the isolated extension world on Studio.
    const href = location.protocol === 'file:' ? globalThis.TubeFixtureURL : location.href;
    if (!href) return null;
    const url = new URL(href);
    const route = url.pathname.match(/^\/channel\/([^/]+)\/videos\/(upload|short)\/?$/);
    if (url.origin !== ORIGIN || !route) return null;
    const [, channel, tab] = route;
    const filter = url.searchParams.get('filter') || '[]';
    const key = JSON.stringify([channel, tab, filter, url.searchParams.get('sort')]);
    return { key, tab, filtered: filter !== '[]', label: tab === 'short' ? 'Shorts' : 'Videos' };
  }

  function findList() {
    const lists = document.querySelectorAll(listSelector);
    for (const list of lists) {
      if (list.getClientRects().length && !list.closest('[hidden],[aria-hidden="true"]')) return list;
    }
    const anchor = document.querySelector('a#video-title[href*="/edit"]');
    return anchor?.closest('ytcp-video-section,[role="table"],table') || null;
  }

  function editor(href) {
    if (!href) return null;
    let url;
    try { url = new URL(href, ORIGIN); } catch { return null; }
    const match = url.pathname.match(/^\/video\/([\w-]{11})\/edit\/?$/);
    if (url.origin !== ORIGIN || !match) return null;
    return { id: match[1], url: ORIGIN + '/video/' + match[1] + '/edit' };
  }

  // Studio can reuse a row while its previous image is still loaded.
  // Keep the original signed URL only when it belongs to this video.
  function thumbnailURL(src, id) {
    if (!src) return null;
    let url;
    try { url = new URL(src, ORIGIN); } catch { return null; }
    if (url.protocol !== 'https:' || url.username || url.password || url.port ||
        !/^i\d*\.ytimg\.com$/.test(url.hostname)) return null;
    const match = url.pathname.match(/^\/vi(?:_webp)?\/([\w-]{11})\/[^/]+$/);
    return match && match[1] === id ? url.href : null;
  }

  function thumbnail(row, id) {
    for (const image of row.querySelectorAll('img')) {
      const sources = [image.currentSrc, image.getAttribute('src'), image.dataset.src, image.dataset.thumb];
      // Lazy images may not have a currentSrc while the Studio list is hidden.
      for (const candidate of (image.srcset || image.dataset.srcset || '').split(',')) {
        sources.push(candidate.trim().split(/\s/)[0]);
      }
      for (const src of sources) {
        const url = thumbnailURL(src, id);
        if (url) return url;
      }
    }
    return null;
  }

  // Separate status and date text even when Studio nests them in adjacent divs.
  function words(element) {
    if (!element) return '';
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const chunks = [];
    while (walker.nextNode()) chunks.push(walker.currentNode.data);
    return chunks.join(' ').replace(/\s+/g, ' ').trim();
  }

  function labels(cell) {
    if (!cell) return [];
    const parts = [cell, ...cell.querySelectorAll('[title],[aria-label],time[datetime]')];
    return parts.flatMap(node => ['datetime','title','aria-label'].map(attr => node.getAttribute(attr))).filter(Boolean);
  }

  function readRow(row, anchor, locale, tab) {
    const cells = [...row.querySelectorAll('[role="cell"],[role="gridcell"],td')]
      .filter(cell => !cell.contains(anchor) && !cell.querySelector('a[href*="/edit"]'));
    const date = row.querySelector('.tablecell-date,.cell-date,#date-cell,[data-column="date"]')
      || cells.find(c => TubeSchedule.parseDate(words(c), locale));
    const visibility = row.querySelector('.tablecell-visibility,.cell-visibility,#visibility-cell,[data-column="visibility"]')
      || cells.find(c => scheduled.test(words(c)) || other.test(words(c)));
    const dateText = words(date);
    const label = words(visibility);
    const status = [label, dateText, visibility?.getAttribute('aria-label')].join(' ');
    const link = editor(anchor?.getAttribute('href'));
    const title = () => words(anchor) || anchor.getAttribute('title') || anchor.getAttribute('aria-label');
    const day = TubeSchedule.parseDate(dateText, locale);
    if (!scheduled.test(status)) {
      // Drafts occupy a Studio row even when the title has no editor link.
      // Keep a known ID so a formerly scheduled upload leaves the calendar.
      if (/^(draft|rascunho)$/i.test(label)) {
        return {...link, removed:true, draft:true, title:title() || 'Untitled draft'};
      }
      // Published and private rows also tell us when we've left the month.
      return other.test(status) && link ? {id: link.id, removed: true, date: day?.date} : null;
    }
    if (!link) return null;
    const name = title();
    if (!name) return null;
    const hints = [...labels(date), ...labels(visibility), words(visibility),
      ...[...row.querySelectorAll(visibleTips)].map(words).filter(value=>scheduled.test(value))];
    const stamps = hints.map(text => TubeSchedule.parseDate(text, locale)).filter(Boolean);
    const dateValue = day || stamps[0];
    if (!dateValue) return null;
    const timed = stamps.find(stamp => stamp.date === dateValue.date && stamp.time);
    const format = row.getAttribute('data-video-type')?.toLowerCase();
    return { ...link, title:name, thumbnail: thumbnail(row, link.id), date: dateValue.date, time: timed?.time || dateValue.time,
      uncertain: !!format && !(tab === 'short' ? ['short','shorts'] : ['video','upload']).includes(format) };
  }

  // Studio puts times in a floating tooltip. Only associate newly shown
  // schedule text with the row the creator is actually hovering or focusing.
  function watchTimes(list, save) {
    let stop = () => {};
    function start(event) {
      stop();
      const row = event.target.closest(rowSelector);
      const cell = event.target.closest('.tablecell-visibility,.cell-visibility,[role="cell"],td');
      if (!row || !cell || !scheduled.test(words(cell)) || cell.querySelector('a')) return;
      const link = editor(row.querySelector('a#video-title')?.getAttribute('href'));
      if (!link) return;
      const check = node => {
        if (!node || node === document.body || node === list || node.contains?.(list)) return;
        if (!cell.matches(':hover') && !cell.contains(document.activeElement)) return;
        const text = node.textContent;
        if (!text || text.length > 600 || !scheduled.test(text)) return;
        const stamp = TubeSchedule.parseDate(words(node),document.documentElement.lang);
        if (stamp?.time && row.querySelector('a#video-title')?.href.includes('/video/'+link.id+'/')) {
          save(link.id,stamp);
          stop();
        }
      };
      const observer = new MutationObserver(changes => {
        for (const change of changes) {
          const element = change.target.nodeType === 1 ? change.target : change.target.parentElement;
          if (element?.closest('#tube-agenda')) continue;
          const tip = element?.closest(visibleTips);
          if (tip) check(tip);
          for (const node of change.addedNodes) {
            if (node.nodeType === 1 && node.getClientRects().length) check(node);
          }
        }
      });
      observer.observe(document.body,{subtree:true,childList:true,characterData:true});
      const timeout = setTimeout(() => {
        for (const tip of document.querySelectorAll(visibleTips)) {
          if (tip.getClientRects().length && getComputedStyle(tip).visibility === 'visible') check(tip);
        }
        stop();
      },900);
      stop = () => { clearTimeout(timeout); observer.disconnect(); };
    }
    list.addEventListener('pointerover',start);
    list.addEventListener('focusin',start);
    return () => {
      stop();
      list.removeEventListener('pointerover',start);
      list.removeEventListener('focusin',start);
    };
  }

  function navigation(list) {
    const control = id => {
      const outer = list.querySelector(id) || list.parentElement?.querySelector(id);
      if (!outer || outer.closest('[disabled],[aria-disabled="true"]')) return null;
      const button = outer.querySelector('button') || outer;
      return button.disabled || button.getAttribute('aria-disabled') === 'true' ? null : button;
    };
    return {previous:control('#navigate-before'),next:control('#navigate-after')};
  }

  // Only request a tooltip for the exact upload selected in day details.
  // Never click a visibility control or open the schedule editor here.
  async function publishingTime(list, item, signal) {
    const anchor = [...list.querySelectorAll('a#video-title')]
      .find(a => editor(a.getAttribute('href'))?.id === item.id);
    const row = anchor?.closest(rowSelector);
    if (!row) return null;
    const cell = row.querySelector('.tablecell-visibility,.cell-visibility,#visibility-cell,[data-column="visibility"]')
      || [...row.querySelectorAll('[role=cell],td')].find(c => !c.contains(anchor) && scheduled.test(words(c)));
    if (!cell || !scheduled.test(words(cell))) return null;
    const leaf = [...cell.querySelectorAll('*')].reverse().find(n => scheduled.test(n.textContent) && !n.closest(visibleTips)) || cell;
    const chain = [];
    for (let n = leaf; n && n !== row; n = n.parentElement) chain.push(n);
    const emit = (node, type, bubbles) => {
      const EventClass = type.startsWith('pointer') ? PointerEvent : MouseEvent;
      node.dispatchEvent(new EventClass(type, {bubbles,composed:true,view:window,pointerType:'mouse'}));
    };
    return new Promise(resolve => {
      let done = false;
      function finish(time) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        observer.disconnect();
        signal.removeEventListener('abort',abort);
        emit(leaf,'pointerout',true);
        emit(leaf,'mouseout',true);
        for (const node of chain) {
          emit(node,'pointerleave',false);
          emit(node,'mouseleave',false);
        }
        resolve(time);
      }
      const abort = () => finish(null);
      function check(node) {
        if (done || !node || node === document.body || node.contains(list) || node.closest('#tube-agenda')) return;
        if (!row.isConnected || editor(anchor.getAttribute('href'))?.id !== item.id) return abort();
        if (node.textContent.length > 600 || !scheduled.test(node.textContent)) return;
        const stamp = TubeSchedule.parseDate(words(node),document.documentElement.lang);
        if (stamp?.date === item.date && stamp.time) finish(stamp.time);
      }
      const observer = new MutationObserver(changes => {
        for (const change of changes) {
          const element = change.target.nodeType === 1 ? change.target : change.target.parentElement;
          check(element?.closest(visibleTips));
          if (change.type === 'characterData') check(element);
          for (const child of change.addedNodes) {
            check(child.nodeType === 1 ? child : child.parentElement);
          }
        }
      });
      const timer = setTimeout(abort,1200);
      if (signal.aborted) return abort();
      signal.addEventListener('abort',abort,{once:true});
      observer.observe(document.body,{subtree:true,childList:true,characterData:true});
      emit(leaf,'pointerover',true);
      emit(leaf,'mouseover',true);
      for (const node of [...chain].reverse()) {
        emit(node,'pointerenter',false);
        emit(node,'mouseenter',false);
      }
    });
  }

  function read(list, current, times) {
    const rows = new Map();
    for (const anchor of list.querySelectorAll('a#video-title, a[href*="/video/"][href*="/edit"]')) {
      const row = anchor.closest(rowSelector);
      if (row && (!rows.has(row) || anchor.id === 'video-title')) rows.set(row, anchor);
    }
    if (!rows.size) return {error: 'No readable uploads. Check the Studio list and try again.'};
    const items = [];
    let skipped = 0;
    for (const [row, anchor] of rows) {
      const item = readRow(row, anchor, document.documentElement.lang, current.tab);
      if (item && !item.removed && !item.time && times?.get(item.id)?.date === item.date) {
        item.time = times.get(item.id).time;
      }
      if (item) items.push(item);
      else skipped++;
    }
    if (!items.length) return {error: 'Studio’s dates or visibility labels could not be read.'};
    let footer = list.querySelector('ytcp-table-footer,ytcp-pagination,#pagination')
      || list.parentElement.querySelector('ytcp-table-footer,ytcp-pagination,#pagination')
      || list.parentElement.querySelector('#navigate-before,#navigate-after')?.parentElement;
    let range;
    for (let i=0; i<3 && footer && footer !== list && !footer.contains(list); i++) {
      range = words(footer).match(/(\d+)\s*[–—-]\s*(\d+)\s*(?:of|de)\s*(?:(about|cerca de|aproximadamente)\s*)?(\d+)\b/i);
      if (range) break;
      footer = footer.parentElement;
    }
    const exact = range && !range[3] && +range[1] === 1 && +range[2] === +range[4] && rows.size === +range[4];
    const ids = items.map(item => item.id).sort().join(',');
    const page = range ? range[1] + ':' + range[2] : 'rows:' + ids;
    const mismatch = range && +range[2] - +range[1] + 1 !== rows.size;
    const start = range ? +range[1] : null;
    const end = range ? +range[2] : null;
    const total = range ? +range[4] : null;
    const pageSize = Number(words(footer?.querySelector('#page-size'))) || null;
    const order = list.querySelector('.tablecell-date[aria-sort],[data-column="date"][aria-sort]')?.getAttribute('aria-sort');
    for (const item of items) {
      item.start = start;
      if (item.draft && start && pageSize) item.pageNumber = Math.ceil(start / pageSize);
    }
    return {page, start, end, total, pageSize, order, approximate:!!range?.[3], ids, items, skipped,
      mismatch: !!mismatch, complete: !!exact && !skipped && !current.filtered};
  }

  globalThis.TubeStudio = { context, findList, read, editor, thumbnailURL, navigation, publishingTime, watchTimes };
})();
