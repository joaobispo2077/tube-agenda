(() => {
  'use strict';
  const delay = ms => new Promise(resolve => setTimeout(resolve,ms));
  const maxPages = 40;

  // Use only the current Studio list and its own pagination buttons.
  // Rows and the footer can arrive in separate renders, in either order.
  function session(list,context,signal) {
    function check() {
      if (signal.aborted || !list.isConnected || TubeStudio.context()?.key !== context.key) {
        throw new DOMException('Calendar closed','AbortError');
      }
    }
    function read() {
      check();
      return TubeStudio.read(list,context);
    }
    let page = read();
    const origin = page.start;
    async function step(direction) {
      check();
      const button = TubeStudio.navigation(list)[direction];
      if (!button) throw Error('Page control unavailable');
      const before = page;
      button.click();
      let stable;
      const deadline = performance.now()+8500;
      while (performance.now()<deadline) {
        await delay(110);
        const next = read();
        const adjacent = direction === 'next' ? next.start === before.end+1 : next.end === before.start-1;
        if (!adjacent || !next.start || next.mismatch || next.ids === before.ids ||
            list.querySelector('[aria-busy="true"]')) {
          stable = null;
          continue;
        }
        const signature = next.page + next.ids;
        if (signature === stable) {
          page = next;
          return;
        }
        stable = signature;
      }
      throw Error('Studio did not finish changing pages');
    }

    async function goTo(start) {
      if (!start || !page.start) return;
      for (let i=0; page.start !== start; i++) {
        if (i>=maxPages) throw Error('Page limit reached');
        const direction = start < page.start ? 'previous' : 'next';
        await step(direction);
        if (start >= page.start && start <= page.end) return;
      }
    }

    async function scan(progress) {
      const pages = new Map();
      let full = false;
      if (page.error) return {pages,error:page.error};
      const remember = () => {
        if (page.mismatch) throw Error('Studio is still loading');
        pages.set(page.page,page);
        progress('Checking Studio · ' + pages.size + (pages.size===1 ? ' page' : ' pages'));
      };
      try {
        remember();
        // Include both sides of a month boundary even if started in the middle.
        while (page.start > 1 && pages.size < maxPages) {
          await step('previous');
          remember();
        }
        const fromFirst = page.start === 1;
        await goTo(origin);
        while (page.start && pages.size < maxPages && TubeStudio.navigation(list).next) {
          await step('next');
          remember();
        }
        const nav = TubeStudio.navigation(list);
        const atEnd = !nav.next && (page.complete ||
          (page.start && list.parentElement.querySelector('#navigate-after') &&
           (page.approximate || page.end === page.total)));
        full = Boolean(fromFirst && atEnd && !context.filtered && [...pages.values()].every(p=>!p.skipped));
      } catch (err) {
        if (err.name === 'AbortError') throw err;
        full = false;
      } finally {
        if (!signal.aborted && page.start !== origin) {
          progress('Returning to your Studio page…');
          await goTo(origin);
        }
      }
      return {pages,full};
    }

    async function resolve(items,dialogSignal) {
      const found = new Map();
      const groups = new Map();
      for (const item of items) {
        if (item.time) continue;
        const start = item.start || origin;
        if (!groups.has(start)) groups.set(start,[]);
        groups.get(start).push(item);
      }
      const stop = AbortSignal.any([dialogSignal,signal]);
      try {
        for (const [start,group] of groups) {
          if (stop.aborted) break;
          await goTo(start);
          for (const item of group) {
            if (stop.aborted) break;
            check();
            const match = page.items?.find(row=>row.id === item.id && row.date === item.date);
            if (!match) continue;
            const time = match.time || await TubeStudio.publishingTime(list,item,stop);
            if (time) found.set(item.id,time);
            if (!stop.aborted) await delay(100);
          }
        }
      } finally {
        if (!signal.aborted) await goTo(origin);
      }
      return found;
    }
    return {scan,resolve};
  }
  globalThis.TubePages = {session};
})();
