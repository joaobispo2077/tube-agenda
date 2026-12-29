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
        // Studio can show 91–119 and then 121–150 with a page size of 30.
        // Verify the starting offset in both directions, even for short pages.
        const adjacent = before.pageSize && before.pageSize === next.pageSize
          ? next.start === before.start + (direction === 'next' ? before.pageSize : -before.pageSize)
          : direction === 'next' ? next.start === before.end+1 : next.end === before.start-1;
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

    async function scan(progress, month) {
      const pages = new Map();
      let full = false;
      const months = new Set();
      if (page.error) return {pages,error:page.error};
      let order = month && ['ascending','descending'].includes(page.order) ? page.order : null;
      // Only confirmed drafts may lack a date without invalidating the scan.
      const dateRows = p => p.items.filter(item => !item.draft);
      const remember = (previousDate) => {
        if (page.mismatch) throw Error('Studio is still loading');
        if (page.skipped || page.order !== order) order = null;
        if (order) {
          const rows = dateRows(page);
          if (!rows.length) order = null;
          for (const {date} of rows) {
            if (!date || (previousDate && (order === 'ascending' ? date < previousDate : date > previousDate))) {
              order = null;
              break;
            }
            previousDate = date;
          }
        }
        pages.set(page.page,page);
        progress('Checking Studio · ' + pages.size + (pages.size===1 ? ' page' : ' pages'));
      };
      // Stop only after crossing the boundary. The last day in the month
      // might have more uploads on the following page.
      async function walk(direction) {
        const forward = direction === 'next';
        while (true) {
          if (page.complete || (!forward && page.start === 1)) return true;
          if (!page.start) throw Error('Page range unavailable');
          if (forward && !TubeStudio.navigation(list).next) {
            if (list.parentElement.querySelector('#navigate-after') &&
                (page.approximate || page.end === page.total)) return true;
            throw Error('Cannot confirm final page');
          }
          const edge = order ? dateRows(page).at(forward ? -1 : 0).date : null;
          if (order) {
            const newer = forward === (order === 'ascending');
            const edgeMonth = edge.slice(0,7);
            if (newer ? edgeMonth > month : edgeMonth < month) return false;
          }
          if (pages.size >= maxPages) throw Error('Page limit reached');
          await step(direction);
          if (!forward && order) {
            const tail = dateRows(page).at(-1)?.date;
            if (order === 'ascending' ? tail > edge : tail < edge) order = null;
          }
          remember(forward ? edge : null);
        }
      }
      try {
        remember();
        let first = await walk('previous');
        await goTo(origin);
        const last = await walk('next');
        // If a later page invalidates date ordering, revisit the skipped side.
        if (!order && !first) {
          await goTo(origin);
          first = await walk('previous');
        }
        if (!context.filtered && [...pages.values()].every(p=>!p.skipped)) {
          full = first && last;
          if (!full && order) {
            // The scan also verifies every intervening month. Only months
            // touching an unvisited page may still have uploads missing.
            const sorted = [...pages.values()].sort((a,b)=>a.start-b.start).flatMap(dateRows);
            for (const item of sorted) months.add(item.date.slice(0,7));
            if (!first) months.delete(sorted[0].date.slice(0,7));
            if (!last) months.delete(sorted.at(-1).date.slice(0,7));
            months.add(month); // A verified empty month has no rows.
          }
        }
      } catch (err) {
        if (err.name === 'AbortError') throw err;
      } finally {
        if (!signal.aborted && page.start !== origin) {
          progress('Returning to your Studio page…');
          await goTo(origin);
        }
      }
      return {pages,full,months};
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
