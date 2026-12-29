(() => {
  'use strict';

  const TubeSchedule = globalThis.TubeSchedule || require('./schedule.js');

  // Compare the submitted rows in order. Local artwork and page assignment
  // aren't part of the paste, and property insertion order isn't meaningful.
  function rowKey(row) {
    const keys = Object.keys(row).filter(key => key !== 'thumbnail' && key !== 'pageNumber').sort();
    return JSON.stringify(row, keys);
  }

  function create() {
    const schedule = TubeSchedule.create();
    const pages = new Map();
    let visible = new Map();
    let sequence = 0;

    function put(number, rows, skipped = 0) {
      if (!Number.isSafeInteger(number) || number < 1) throw new RangeError('Invalid page number');
      if (!Number.isSafeInteger(skipped) || skipped < 0) throw new RangeError('Invalid skipped count');

      // Only a real video ID establishes identity across pages. For an edit
      // of the same page, match anonymous rows by their content and occurrence.
      const previous = pages.get(number)?.anonymous;
      const anonymous = new Map();
      const keys = rows.map(rowKey);
      const records = rows.map((row, index) => {
        const item = { ...row, pageNumber: number };
        delete item.thumbnail;
        if (item.draft) item.removed = true;
        if (!item.id) {
          const key = keys[index];
          if (!anonymous.has(key)) anonymous.set(key, []);
          const ids = anonymous.get(key);
          item.id = previous?.get(key)?.[ids.length] || 'local:' + number + ':' + ++sequence;
          ids.push(item.id);
        }
        return item;
      });

      schedule.put(number, records);
      pages.set(number, { keys, anonymous, skipped });
      // Index only surviving records. An updated upload can move between
      // pages, months or drafts without leaving its old thumbnail behind.
      const current = new Map();
      function remember(item) {
        const thumbnail = visible.get(item.id)?.thumbnail;
        if (thumbnail) item.thumbnail = thumbnail;
        current.set(item.id, item);
      }
      for (const day of schedule.days().values()) day.items.forEach(remember);
      schedule.drafts().forEach(remember);
      visible = current;
    }

    return {
      put,
      clear() {
        pages.clear();
        visible.clear();
        schedule.clear();
      },
      remove(number) {
        if (!pages.has(number)) return;
        put(number, []);
        pages.delete(number);
      },
      days: schedule.days,
      drafts: schedule.drafts,
      numbers: () => [...pages.keys()].sort((a, b) => a - b),
      has: number => pages.has(number),
      next() {
        // A creator can start partway through Studio. Fill interior gaps first.
        let number = pages.size ? Math.min(...pages.keys()) : 1;
        while (pages.has(number)) number++;
        return number;
      },
      skipped() {
        let total = 0;
        for (const page of pages.values()) total += page.skipped;
        return total;
      },
      duplicate(rows) {
        const keys = rows.map(rowKey);
        for (const [number, page] of pages) {
          if (page.keys.length === keys.length && keys.every((key, i) => key === page.keys[i])) return number;
        }
        return null;
      },
      thumbnail(id, url) {
        const item = visible.get(id);
        if (!item) return false;
        if (url === null) delete item.thumbnail;
        else if (typeof url === 'string' && url.startsWith('blob:')) item.thumbnail = url;
        else return false;
        return true;
      },
      images() {
        const urls = new Set();
        for (const item of visible.values()) {
          if (item.thumbnail) urls.add(item.thumbnail);
        }
        return [...urls];
      }
    };
  }

  globalThis.TubePages = { create };
  if (typeof module !== 'undefined' && module.exports) module.exports = globalThis.TubePages;
})();
