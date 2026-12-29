(() => {
  'use strict';

  const pad = value => String(value).padStart(2, '0');
  const months = [
    'jan january janeiro', 'feb february fev fevereiro', 'mar march marco',
    'apr april abr abril', 'may mai maio', 'jun june junho', 'jul july julho',
    'aug august ago agosto', 'sep sept september set setembro', 'oct october out outubro',
    'nov november novembro', 'dec december dez dezembro'
  ].map(names => names.split(' '));

  function dayKey(year, month, day) {
    if (year < 1000 || month < 1 || month > 12 || day < 1 ||
        day > new Date(Date.UTC(year, month, 0)).getUTCDate()) return null;
    return `${year}-${pad(month)}-${pad(day)}`;
  }

  // A calendar date is not a UTC instant. Only convert timestamps with an offset.
  function isoTimestamp(text) {
    const parts = text.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::([0-5]\d)(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/i);
    if (!parts) return null;
    const [, y, m, d, hh, mm, , zone] = parts;
    const date = dayKey(+y, +m, +d);
    if (!date || +hh > 23 || +mm > 59) return null;
    if (!zone) return { date, time: hh + ':' + mm };
    const instant = new Date(text.replace(' ', 'T'));
    if (Number.isNaN(instant.getTime())) return null;
    return {
      date: dayKey(instant.getFullYear(), instant.getMonth() + 1, instant.getDate()),
      time: pad(instant.getHours()) + ':' + pad(instant.getMinutes())
    };
  }

  function numericDay(a, b, year, locale) {
    if (a > 12 || a === b) return dayKey(year, b, a);
    if (b > 12) return dayKey(year, a, b);
    // "04/07" needs an explicit regional format, not the host's implicit default.
    if (!locale) return null;
    try {
      if (!new Intl.Locale(locale).region) return null;
      const order = new Intl.DateTimeFormat(locale).formatToParts(0);
      const first = order.find(part => part.type === 'month' || part.type === 'day');
      return first?.type === 'month' ? dayKey(year, a, b) : dayKey(year, b, a);
    } catch {
      return null;
    }
  }

  function displayedDay(text, locale) {
    const dates = [];
    for (const [, y, m, d] of text.matchAll(/\b(\d{4})[-/](\d{1,2})[-/](\d{1,2})\b/g)) {
      dates.push(dayKey(+y, +m, +d));
    }
    for (const [, a, , b, y] of text.matchAll(/\b(\d{1,2})([/.-])(\d{1,2})\2(\d{4})\b/g)) {
      dates.push(numericDay(+a, +b, +y, locale));
    }
    // Studio may append a status or wrap the date in a schedule tooltip.
    const named = /\b(?:([a-z]+) (\d{1,2})|(\d{1,2}) (?:de )?([a-z]+)) (?:de )?(\d{4})\b/g;
    for (const [, before, d1, d2, after, year] of text.replace(/[.,º]/g, '').matchAll(named)) {
      const month = months.findIndex(names => names.includes(before || after)) + 1;
      dates.push(dayKey(+year, month, +(d1 || d2)));
    }
    return dates.length === 1 ? dates[0] : null;
  }

  function parseDate(value, locale) {
    if (typeof value !== 'string') return null;
    const text = value.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/\s+/g, ' ');
    if (/^\d{4}-\d{2}-\d{2}(?:t| \d{2}:\d{2}.*[+\-z])/.test(text)) return isoTimestamp(text);
    const date = displayedDay(text, locale);
    if (!date) return null;
    const clocks = [...text.replace(/([ap])\.m\./g, '$1m').matchAll(/\b(\d{1,2})(?:[:h](\d{2})(?::(\d{2}))?(?: ?([ap]m))?| ?([ap]m))\b/g)];
    if (!clocks.length) return /\d[:h]\d/.test(text) ? null : { date, time: null };
    if (clocks.length > 1) return null;
    const [, h, minute = '00', second = '00', suffix, hourSuffix] = clocks[0];
    const period = suffix || hourSuffix;
    let hour = +h;
    if (+minute > 59 || +second > 59 || hour > 23) return null;
    if (period) {
      if (hour < 1 || hour > 12) return null;
      hour = hour % 12 + (period === 'pm' ? 12 : 0);
    }
    return { date, time: pad(hour) + ':' + minute };
  }

  function create() {
    const pages = new Set();
    const byId = new Map();
    const draftRows = new Map();
    return {
      get pages() { return pages.size; },
      clear() {
        pages.clear();
        byId.clear();
        draftRows.clear();
      },
      drafts() {
        return Array.from(draftRows.values(), row => row.draft)
          .sort((a,b) => (a.pageNumber || 0) - (b.pageNumber || 0));
      },
      clearDrafts() { draftRows.clear(); },
      clearMonths(months) {
        // A moved upload can disappear from the pages that now cover this month.
        for (const [id, entry] of byId) {
          if (months.has(entry.item.date.slice(0,7))) byId.delete(id);
        }
      },
      put(pageKey, records) {
        pages.add(pageKey);
        // Keep only the newest location for each ID. An obsolete copy on a
        // previous page must not reappear after the new page is refreshed.
        for (const rows of [byId, draftRows]) {
          for (const [id, entry] of rows) {
            if (entry.pageKey === pageKey) rows.delete(id);
          }
        }
        for (const item of records) {
          if (item.id) draftRows.delete(item.id);
          if (item.removed) {
            if (item.id) byId.delete(item.id);
            if (item.draft && item.title?.trim()) {
              const draft = { title: item.title.trim() };
              if (item.id) draft.id = item.id;
              if (item.url) draft.url = item.url;
              if (item.pageNumber) draft.pageNumber = item.pageNumber;
              // Studio can show multiple drafts with the same title and no ID.
              draftRows.set(item.id || Symbol(), { pageKey, draft });
            }
            continue;
          }
          if (!item.id) continue;
          const date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(item.date);
          if (!date || !dayKey(+date[1], +date[2], +date[3])) continue;
          const time = /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(item.time) ? item.time : null;
          byId.set(item.id, { pageKey, item: { ...item, time } });
        }
      },
      days() {
        const days = new Map();
        for (const { item } of byId.values()) {
          if (!days.has(item.date)) days.set(item.date, { items: [], unknown: 0 });
          const day = days.get(item.date);
          if (item.uncertain) day.unknown++;
          else day.items.push(item);
        }
        for (const { items } of days.values()) {
          items.sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));
        }
        return days;
      }
    };
  }

  globalThis.TubeSchedule = { create, parseDate };
  if (typeof module !== 'undefined' && module.exports) module.exports = globalThis.TubeSchedule;
})();
