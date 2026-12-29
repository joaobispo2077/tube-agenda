(() => {
  'use strict';
  const icons = {
    list: 'M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1',
    calendar: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4M17 3v4M3 10h18M8 15h2M14 15h2',
    prev: 'm15 6-6 6 6 6', next: 'm9 6 6 6-6 6',
    refresh: 'M20 10a8 8 0 1 0-.5 6M20 4v6h-6',
    close: 'M6 6l12 12M6 18 18 6', link: 'M6 18 18 6M7 6h11v11',
    warn: 'M12 3 2 21h20L12 3ZM12 10v4M12 17v.2'
  };
  function el(tag, cls, text) {
    const node = document.createElement(tag);
    node.className = 'ta-' + cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function icon(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('aria-hidden','true');
    const path = document.createElementNS(svg.namespaceURI, 'path');
    path.setAttribute('d', icons[name]);
    svg.append(path);
    return svg;
  }
  function button(cls, label, click, symbol, showLabel = true) {
    const b = el('button', cls);
    b.type = 'button';
    b.setAttribute('aria-label',label);
    if (symbol) b.append(icon(symbol));
    if (showLabel) b.append(label);
    else b.title = label;
    b.addEventListener('click',click);
    return b;
  }
  const key = date => [date.getFullYear(),date.getMonth()+1,date.getDate()]
    .map(n => String(n).padStart(2,'0')).join('-');
  const pretty = (date, options) => date.toLocaleDateString('en-US',options);
  const longDate = date => pretty(date,{weekday:'long',month:'long',day:'numeric',year:'numeric'});

  function create(current, actions) {
    const root = el('section','root');
    root.id = 'tube-agenda';
    root.setAttribute('aria-label','TubeAgenda ' + current.label);
    const strip = el('div','strip');
    const controls = el('div','controls');
    const list = button('list','List',()=>actions.toggle(false),'list');
    const open = button('open','Calendar',()=>actions.toggle(true),'calendar');
    controls.append(list,open);
    const nav = el('div','nav');
    const heading = el('h2','heading');
    heading.setAttribute('aria-live','polite');
    const prev = button('prev','Previous month',()=>move(-1),'prev',false);
    const next = button('next','Next month',()=>move(1),'next',false);
    const today = button('today','Today',()=>move(0));
    const refresh = button('refresh','Refresh',actions.refresh,'refresh');
    nav.append(heading,prev,next,today);
    const hint = el('span','hint','Use Refresh in Calendar to check all pages.');
    strip.append(hint,nav,refresh,controls);
    const body = el('div','body');
    const meta = el('div','meta');
    const status = el('div','status');
    status.setAttribute('role','status');
    const zone = el('span','zone','Studio dates · Browser zone: ' + Intl.DateTimeFormat().resolvedOptions().timeZone.replaceAll('_',' '));
    meta.append(status,zone);
    const grid = el('div','grid');
    const details = el('dialog','details');
    details.setAttribute('aria-labelledby','ta-dialog-title');
    details.addEventListener('click',event=>{ if (event.target === details) closeDay(); });
    details.addEventListener('cancel',cancelTimes);
    details.addEventListener('close',()=>{
      if (details.open) return;
      cancelTimes();
      // Loading times redraws the grid, replacing the original opener.
      grid.querySelector(`button[data-date="${selectedDay}"]`)?.focus({preventScroll:true});
      selectedDay = null;
    });
    body.append(meta,grid);
    root.append(strip,body,details);
    const now = new Date();
    let month = new Date(now.getFullYear(),now.getMonth(),1);
    let initial = true;
    let state, selectedDay, timeRequest;

    function move(offset) {
      const target = offset ? new Date(month.getFullYear(),month.getMonth()+offset,1) : new Date();
      month = new Date(target.getFullYear(),target.getMonth(),1);
      draw();
      body.scrollTop = 0;
    }

    function cancelTimes() {
      timeRequest?.abort();
      timeRequest = null;
    }

    function closeDay() {
      cancelTimes();
      if (details.open) details.close();
    }

    async function showDay(date,day) {
      if (refresh.disabled) return;
      selectedDay = key(date);
      const box = el('div','box');
      const header = el('div','dialog-head');
      const title = el('h3','dialog-title',longDate(date));
      title.id = 'ta-dialog-title';
      header.append(title,button('close','Close',closeDay,'close',false));
      box.append(header,el('div','sub',current.label + ' · ' + day.items.length + ' scheduled'));
      if (state.partial || state.stale || state.notice) box.append(el('p','notice',status.textContent));
      if (day.unknown) box.append(el('p','notice','Some upload formats could not be confirmed. The count may be incomplete.'));
      const loading = day.items.some(item=>!item.time) && !!actions.resolveTimes;
      const message = el('p','time-status','Checking publishing times…');
      if (loading) {
        message.setAttribute('role','status');
        message.prepend(icon('refresh'));
        box.append(message);
      }
      const links = new Map();
      for (const item of day.items) {
        const link = el('a','item');
        link.href = item.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.title = 'Open in YouTube Studio';
        link.append(el('span','time',item.time || (loading ? 'Checking…' : 'Time unavailable')),el('span','full-title',item.title),icon('link'));
        link.addEventListener('click',()=>{ closeDay(); actions.edit(); });
        links.set(item.id,link);
        box.append(link);
      }
      details.replaceChildren(box);
      details.showModal();
      if (!loading) return;
      timeRequest = new AbortController();
      const {signal} = timeRequest;
      let times;
      try {
        times = await actions.resolveTimes(day.items,signal);
      } catch {
        // Keep all known times and editor links available on lookup failure.
      }
      if (signal.aborted || !details.open || !root.isConnected) return;
      timeRequest = null;
      const focused = document.activeElement;
      for (const item of day.items) {
        const time = times?.get(item.id);
        if (!item.time && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) item.time = time;
      }
      day.items.sort((a,b)=>(a.time || '99:99').localeCompare(b.time || '99:99'));
      for (const item of day.items) {
        const link = links.get(item.id);
        link.firstChild.textContent = item.time || 'Time unavailable';
        box.append(link);
      }
      if (day.items.some(item=>!item.time)) {
        message.className = 'ta-notice';
        message.textContent = 'Some times are unavailable. Open an upload in Studio to check its schedule.';
      } else message.remove();
      if (box.contains(focused)) focused.focus({preventScroll:true});
      draw();
    }

    function draw() {
      if (initial && state.days.size) {
        const first = [...state.days.keys()].sort().find(day => day >= key(now));
        if (first) month = new Date(Number(first.slice(0,4)),Number(first.slice(5,7))-1,1);
        initial = false;
      }
      heading.textContent = pretty(month,{month:'long',year:'numeric'});
      grid.replaceChildren();
      if (state.error) {
        const message = el('div','error',state.error);
        const retry = button('retry','Retry',actions.refresh,'refresh');
        retry.disabled = refresh.disabled;
        message.append(retry);
        grid.append(message);
        return;
      }
      for (const name of ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']) grid.append(el('div','weekday',name));
      const first = (month.getDay()+6)%7;
      const length = new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
      const count = Math.ceil((first+length)/7)*7;
      for (let i=0;i<count;i++) {
        const date = new Date(month.getFullYear(),month.getMonth(),i-first+1);
        if (i < first || i >= first+length) {
          grid.append(el('div','outside',date.getDate()));
          continue;
        }
        const id = key(date);
        const day = state.days.get(id);
        const n = day?.items.length || 0;
        const cell = day ? button('day',longDate(date)+', '+n+' scheduled'+(day.unknown?', incomplete count':''),
          ()=>showDay(date,day),null,false) : el('div','day');
        cell.dataset.date = id;
        if (day) cell.disabled = refresh.disabled;
        if (id === key(now)) cell.setAttribute('aria-current','date');
        const row = el('span','date-head');
        row.append(el('span','number',date.getDate()));
        if (day?.unknown) {
          const warning = el('span','warning');
          warning.title = 'Unconfirmed upload format. The count may be incomplete.';
          warning.append(icon('warn'));
          row.append(warning);
        }
        if (n) row.append(el('span','count',n));
        cell.append(row);
        for (const item of day?.items.slice(0,2) || []) {
          const preview = el('span','preview');
          preview.title = (item.time || 'Time unavailable') + ' · ' + item.title;
          if (item.time) preview.append(el('span','time',item.time));
          preview.append(el('span','title',item.title));
          cell.append(preview);
        }
        if (n>2) cell.append(el('span','more','+'+(n-2)+' more'));
        grid.append(cell);
      }
    }

    function progress(text) {
      if (!refresh.disabled) {
        refresh.disabled = true;
        refresh.setAttribute('aria-busy','true');
        for (const control of grid.querySelectorAll('button')) control.disabled = true;
      }
      status.classList.remove('ta-caution');
      status.title = '';
      status.textContent = text;
    }

    function render(view) {
      state = view;
      closeDay();
      refresh.disabled = false;
      refresh.removeAttribute('aria-busy');
      root.classList.toggle('ta-active',state.open);
      list.setAttribute('aria-pressed',String(!state.open));
      open.setAttribute('aria-pressed',String(state.open));
      if (!state.open) { grid.replaceChildren(); return; }
      const notes = [];
      if (state.stale === 'reload') notes.push('List unchanged. Reload Studio to check for edits.');
      else if (state.stale) notes.push('Schedule may have changed. Refresh after editing.');
      if (state.error) notes.push('Schedule unavailable');
      else if (state.partial) notes.push('Partial schedule · Visited pages only. Use Refresh to check all pages.');
      else notes.push(current.label + ' · All scheduled uploads');
      if (!state.error && !state.days.size) notes.push('No scheduled uploads found here');
      if (state.notice) notes.push(state.notice);
      status.title = state.partial ? 'Use Refresh to check all pages.' : '';
      if (state.skipped) notes.push('Some rows could not be read');
      status.textContent = notes.join(' · ');
      const caution = !!(state.stale || state.partial || state.error || state.notice);
      status.classList.toggle('ta-caution',caution);
      if (caution) status.prepend(icon('warn'));
      draw();
    }
    return {root,render,progress};
  }
  globalThis.TubeCalendar = {create};
})();
