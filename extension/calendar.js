(() => {
  'use strict';
  const icons = {
    prev: 'm15 6-6 6 6 6', next: 'm9 6 6 6-6 6',
    add: 'M5 12h14M12 5v14',
    titles: 'M3 5h18M3 12h18M3 19h12',
    thumbnails: 'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM3 17l5-5 4 4 5-7 4 5M9 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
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
    const nav = el('div','nav');
    const heading = el('h2','heading');
    heading.setAttribute('aria-live','polite');
    const prev = button('prev','Previous month',()=>move(-1),'prev',false);
    const next = button('next','Next month',()=>move(1),'next',false);
    const today = button('today','Today',()=>move(0));
    const monthKey = () => key(month).slice(0,7);
    const add = button('add','Add page',actions.addPage,'add');
    const modes = el('div','controls');
    modes.classList.add('ta-modes');
    modes.setAttribute('role','group');
    modes.setAttribute('aria-label','Calendar previews');
    const titles = button('titles','Titles',()=>actions.changePreviews(false),'titles');
    const images = button('thumbnails','Thumbnails',()=>actions.changePreviews(true),'thumbnails');
    modes.append(titles,images);
    nav.append(heading,prev,next,today);
    strip.append(nav,modes,add);
    const body = el('div','body');
    const meta = el('div','meta');
    const status = el('div','status');
    status.setAttribute('role','status');
    const zone = el('span','zone');
    meta.append(status,zone);
    const grid = el('div','grid');
    grid.classList.toggle('ta-shorts', current.tab === 'short');
    const drafts = el('details','drafts');
    const summary = el('summary','draft-summary');
    const details = el('dialog','details');
    details.setAttribute('aria-labelledby','ta-dialog-title');
    details.addEventListener('click',event=>{ if (event.target === details) closeDay(); });
    details.addEventListener('close',()=>{
      if (details.open) return;
      details.replaceChildren();
      grid.querySelector(`button[data-date="${selectedDay}"]`)?.focus({preventScroll:true});
      selectedDay = null;
    });
    body.append(meta,grid);
    root.append(strip,body,details);
    const now = new Date();
    let month = new Date(now.getFullYear(),now.getMonth(),1);
    let state, selectedDay;
    let thumbnails, previewLimit;
    const resize = new ResizeObserver(() => {
      if (state && thumbnails && capacity() !== previewLimit) drawPreviews();
    });
    setThumbnails(!!actions.thumbnails);

    function setThumbnails(value) {
      if (thumbnails === value) return;
      thumbnails = value;
      titles.setAttribute('aria-pressed',String(!value));
      images.setAttribute('aria-pressed',String(value));
      grid.classList.toggle('ta-images',value);
      if (state) drawPreviews();
    }

    function capacity() {
      if (!thumbnails) return 2;
      const width = grid.querySelector('.ta-date-head')?.clientWidth || 0;
      const minWidth = current.tab === 'short' ? 46 : 76;
      return Math.min(3,Math.max(1,Math.floor((width + 6) / (minWidth + 6))));
    }

    function preview(item) {
      const node = el('span','preview');
      node.title = (item.time || 'Time unavailable') + ' · ' + item.title;
      const title = () => el('span','title',item.title);
      if (thumbnails && item.thumbnail) {
        const img = el('img','thumbnail');
        img.alt = item.title;
        img.loading = 'lazy';
        img.decoding = 'async';
        img.referrerPolicy = 'no-referrer';
        img.addEventListener('error',()=>img.replaceWith(title()),{once:true});
        img.src = item.thumbnail;
        node.append(img);
      } else node.append(title());
      if (item.time) {
        const time = el('span','time',item.time);
        if (thumbnails) node.append(time);
        else node.prepend(time);
      }
      return node;
    }

    // Update only the previews, keeping the focused date and month in place.
    function drawPreviews() {
      previewLimit = capacity();
      for (const cell of grid.querySelectorAll('button.ta-day')) {
        const {items} = state.days.get(cell.dataset.date);
        if (!items.length) continue;
        const previews = el('span','previews');
        previews.append(...items.slice(0,previewLimit).map(preview));
        cell.replaceChildren(cell.firstElementChild,previews);
        if (items.length > previewLimit) cell.append(el('span','more','+'+(items.length-previewLimit)+' more'));
      }
    }

    function move(offset) {
      const target = offset ? new Date(month.getFullYear(),month.getMonth()+offset,1) : new Date();
      month = new Date(target.getFullYear(),target.getMonth(),1);
      draw();
      body.scrollTop = 0;
    }

    function renderDrafts() {
      if (!state.drafts?.length) {
        drafts.remove();
        drafts.replaceChildren();
        return;
      }
      summary.textContent = 'Drafts (' + state.drafts.length + ')';
      summary.append(el('span','draft-source','From imported pages'));
      const rows = el('ul','draft-list');
      let needsList = false;
      for (const draft of state.drafts) {
        const linked = editorUrl(draft);
        const row = el('li','draft-row');
        const title = el(linked ? 'a' : 'span','draft-title',draft.title);
        if (linked) {
          title.href = linked;
          title.target = '_blank';
          title.rel = 'noopener noreferrer';
          title.title = 'Open in YouTube Studio';
          title.append(icon('link'));
        } else needsList = true;
        row.append(title);
        if (draft.pageNumber) row.append(el('span','draft-page','Page ' + draft.pageNumber));
        rows.append(row);
      }
      // Reuse the disclosure so refreshing keeps the creator's expanded state.
      drafts.replaceChildren(summary,rows);
      if (needsList) drafts.append(el('p','draft-help','To edit an unlinked draft, find it in YouTube Studio.'));
      if (!drafts.parentNode) body.append(drafts);
    }

    function editorUrl(item) {
      if (!/^[\w-]{11}$/.test(item.id)) return null;
      const url = 'https://studio.youtube.com/video/' + item.id + '/edit';
      return item.url === url ? url : null;
    }

    function closeDay() {
      if (details.open) details.close();
    }

    function showDay(date,day) {
      selectedDay = key(date);
      const box = el('div','box');
      const header = el('div','dialog-head');
      const title = el('h3','dialog-title',longDate(date));
      title.id = 'ta-dialog-title';
      header.append(title,button('close','Close',closeDay,'close',false));
      box.append(header,el('div','sub',current.label + ' · ' + day.items.length + ' scheduled'));
      if (status.classList.contains('ta-caution')) box.append(el('p','notice',status.textContent));
      for (const item of day.items) {
        const row = el('div','item');
        const url = editorUrl(item);
        const title = el(url ? 'a' : 'span','full-title',item.title);
        if (url) {
          title.href = url;
          title.target = '_blank';
          title.rel = 'noopener noreferrer';
          title.title = 'Open in YouTube Studio';
          title.append(icon('link'));
        }
        const file = el('input','file');
        file.hidden = true;
        file.type = 'file';
        file.accept = 'image/jpeg,image/png,image/webp';
        const choose = button('choose',item.thumbnail ? 'Change image' : 'Add image',()=>file.click());
        choose.setAttribute('aria-label','Choose thumbnail for ' + item.title);
        const note = el('p','notice');
        note.setAttribute('role','alert');
        file.onchange = ()=>{
          const image = file.files[0];
          if (!image || !root.isConnected || !file.isConnected) return;
          file.value = '';
          if (!['image/jpeg','image/png','image/webp'].includes(image.type) || image.size > 5*1024*1024) {
            note.textContent = 'Choose a PNG, JPEG or WebP up to 5 MB.';
            return;
          }
          note.textContent = '';
          actions.thumbnail(item.id,image);
          choose.textContent = 'Change image';
        };
        row.append(el('span','time',item.time || 'Time unavailable'),title,choose,file);
        box.append(row,note);
      }
      box.append(el('p','help','Images stay in this tab. To update a time, paste the edited page again.'));
      details.replaceChildren(box);
      details.showModal();
    }

    function draw() {
      heading.textContent = pretty(month,{month:'long',year:'numeric'});
      updateStatus();
      grid.replaceChildren();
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
        grid.append(cell);
      }
      drawPreviews();
    }

    function render(view) {
      state = view;
      closeDay();
      if (view.month) {
        const [year,m] = view.month.split('-').map(Number);
        month = new Date(year,m-1,1);
      }
      renderDrafts();
      resize.observe(grid);
      draw();
    }

    function updateStatus() {
      const pages = state.pages;
      const total = [...state.days].reduce((sum,[day,group])=>
        sum + (day.startsWith(monthKey()) ? group.items.length : 0),0);
      const notes = pages.length
        ? [total + ' scheduled this month','Imported pages only · ' + pages.join(', ')]
        : ['Add your first ' + current.label + ' page to see your schedule.'];
      if (state.skipped) notes.push(state.skipped + ' unrecognized · Check your copy');
      status.textContent = notes.join(' · ');
      status.classList.toggle('ta-caution',!!state.skipped);
      if (state.skipped) status.prepend(icon('warn'));
      zone.textContent = pages.length ? 'Suggested page · ' + state.next : 'No automatic sync';
    }

    function destroy() {
      resize.disconnect();
      closeDay();
      root.remove();
      state = null;
    }

    return {root,render,destroy,setThumbnails,monthKey,drawPreviews};
  }
  globalThis.TubeCalendar = {create};
})();
