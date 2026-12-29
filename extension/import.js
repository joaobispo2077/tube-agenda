(() => {
  'use strict';

  const { parseDate } = globalThis.TubeSchedule || require('./schedule.js');
  const duration = /^(?:\d+:)?\d{1,3}:[0-5]\d$/;
  const dateStart = /^(?:\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[/.-]\d{1,2}[/.-]\d{4}|\p{L}+\.? \d{1,2},? \d{4}|\d{1,2} (?:de )?\p{L}+\.? (?:de )?\d{4})/iu;
  const scheduled = /^(scheduled|programad[oa]|agendad[oa])$/i;
  const draft = /^(draft|rascunho)$/i;
  const other = /^(published|uploaded|public|private|unlisted|premiered|publicad[oa]|enviad[oa]|p[uú]blic[oa]|privad[oa]|n[aã]o listad[oa]|estreou)$/i;
  const status = value => scheduled.test(value) || draft.test(value) || other.test(value);
  const statistic = /^(?:[-–—]|[\d.,\s%]+(?:likes?|marcações "gostei")?)$/i;

  function timestamp(value, locale) {
    const date = dateStart.exec(value)?.[0];
    if (!date) return null;
    const suffix = value.slice(date.length);
    // parseDate also accepts dates embedded in prose. A malformed time
    // in a pasted field must not silently turn into a date-only entry.
    if (suffix && !/^(?:T|,? (?:(?:at|às) )?)\d{1,2}(?:[:h]\d{2}(?::\d{2}(?:\.\d+)?)?(?: ?[ap]\.?m\.?|z|[+-]\d{2}:?\d{2})?| ?[ap]\.?m\.?)$/i.test(suffix)) return null;
    return parseDate(value, locale);
  }

  // Return a newly constructed editor URL. Never retain pasted query strings,
  // fragments, alternate origins or arbitrary links from descriptions.
  function editor(value) {
    const path = /^(?:https:\/\/studio\.youtube\.com)?\/video\/([\w-]{11})\/edit\/?(?:[?#].*)?$/.exec(value);
    const id = path?.[1] || (/^[\w-]{11}$/.test(value) && value);
    return id ? { id, url: 'https://studio.youtube.com/video/' + id + '/edit' } : null;
  }

  function footer(text) {
    const range = /(?:^|\n)(?:(?:rows per page|(?:linhas|itens) por p[aá]gina):?\s*(\d+)\s+)?([\d.,]+)\s*[–—-]\s*([\d.,]+)\s+(?:of|de)\s+(?:(?:about|cerca de|aproximadamente)\s+)?([\d.,]+)\s*$/i.exec(text);
    if (!range) return { text, pageNumber: null };
    const [size, first, last, total] = range.slice(1).map(value => Number(value?.replace(/[.,]/g, '')));
    // The final page can be shorter, so its row count isn't the page size.
    const step = size || (last < total ? last - first + 1 : 0);
    const valid = first > 0 && last >= first && (!size || last - first < size);
    const page = first === 1 ? 1 : (first - 1) / step + 1;
    return { text: text.slice(0, range.index), pageNumber: valid && Number.isSafeInteger(page) ? page : null };
  }

  function columns(cells) {
    const column = pattern => cells.findIndex(value => pattern.test(value));
    const title = column(/^(title|t[ií]tulo|video|v[ií]deo|short)$/i);
    const date = column(/^(date|data|publish date|scheduled date)$/i);
    if (title < 0 || date < 0) return null;
    return {
      title, date, time: column(/^(time|hora|hor[aá]rio)$/i),
      visibility: column(/^(visibility|visibilidade|status)$/i),
      link: column(/^(url|link|id|video id|editor url)$/i)
    };
  }

  function parse(value, locale) {
    const input = typeof value === 'string' ? value.replace(/\r\n?/g, '\n').replace(/[\u00a0\u202f]/g, ' ') : '';
    const { text, pageNumber } = footer(input);
    const rows = [];
    let skipped = 0;

    function add(title, date, label, link) {
      if (other.test(label)) return;
      const identity = link && editor(link);
      if (!title || (link && !identity)) {
        skipped++;
      } else if (draft.test(label)) {
        rows.push({ ...identity, title, draft: true, removed: true });
      } else {
        const stamp = scheduled.test(label) && timestamp(date, locale);
        if (stamp) rows.push({ ...identity, title, ...stamp });
        else skipped++;
      }
    }

    // A Studio selection usually has one line per cell, beginning with
    // duration, title and an optional description. Only the date column
    // following visibility (or directly before its status) is a date source.
    let block = [];
    let started = false;
    function flush() {
      const [title, ...fields] = block;
      block = [];
      started = false;
      if (!title) return;
      const labels = fields.filter(status);
      const label = labels[0];
      if (labels.some(value => scheduled.test(value) !== scheduled.test(label) || draft.test(value) !== draft.test(label))) {
        skipped++;
        return;
      }
      const visibility = fields.findIndex(status);
      const tail = fields.slice(visibility + 1);
      const dates = tail.filter(field => dateStart.test(field));
      // A selection can omit the visibility column and retain only the
      // date and its "Scheduled" subheading.
      const date = tail.every(field => statistic.test(field)) ? fields[visibility - 1] : dates[0];
      if (dates.length > 1 && scheduled.test(label)) {
        skipped++;
        return;
      }
      add(title, date, label);
    }

    let header;
    const lines = text.split('\n').filter(line => line.trim());
    for (const [i, line] of lines.entries()) {
      const cells = line.split('\t').map(cell => cell.trim());
      if (cells.length > 1) {
        const names = columns(cells);
        if (names) {
          header = names;
          block = [];
          started = false;
          continue;
        }
        // Studio may copy the headings as a table but wrap the contents
        // across several lines. Never address fragments as complete rows.
        if (header && !started && !block.length && !duration.test(cells[0]) &&
            cells.length > Math.max(header.title, header.date, header.visibility)) {
          const { title, date, time, visibility, link } = header;
          const when = [cells[date], cells[time]].filter(Boolean).join(' ');
          add(cells[title], when, visibility < 0 ? 'Scheduled' : cells[visibility], cells[link]);
          continue;
        }
      }
      if (!started && !block.length) {
        // A spaced pipe is easier to type than a tab inside a textarea.
        const compact = cells.length === 1 ? cells[0].split(' | ').map(cell => cell.trim()) : cells;
        if (compact.length >= 2 && compact.length <= 3 &&
            (dateStart.test(compact[0]) || draft.test(compact[0]))) {
          add(compact[1], compact[0], draft.test(compact[0]) ? 'Draft' : 'Scheduled', compact[2]);
          continue;
        }
      }
      for (const cell of cells.filter(Boolean)) {
        if (duration.test(cell)) {
          if (started || block.some(status)) flush();
          block = [];
          started = true;
          continue;
        }
        if (!started && !block.length && statistic.test(cell)) continue;
        const previous = block.at(-1);
        const end = status(cell) && previous && dateStart.test(previous) && block.some(status);
        block.push(cell);
        if (end || /^(edit draft|editar rascunho)$/i.test(cell)) flush();
      }
      if (cells.length > 1) {
        const next = lines[i + 1]?.split('\t', 1)[0].trim();
        if (!started || (block.some(status) && block.some(field => dateStart.test(field)) && !status(next))) flush();
      }
    }
    flush();
    return { rows, skipped, pageNumber };
  }

  globalThis.TubeImport = { parse };
  if (typeof module !== 'undefined' && module.exports) module.exports = globalThis.TubeImport;
})();
