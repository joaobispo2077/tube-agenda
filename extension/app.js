(() => {
  'use strict';

  // A new data use requires a new disclosure and a fresh affirmative choice.
  const consentVersion = 1;
  const byId = id => document.getElementById(id);
  let allowed = false;
  let revoking = false;
  let thumbnails = false;
  let current, calendar;
  const videos = {tab:'upload',label:'Videos',pages:TubePages.create()};
  const shorts = {tab:'short',label:'Shorts',pages:TubePages.create()};

  function reset(list) {
    list.pages.images().forEach(url=>URL.revokeObjectURL(url));
    list.pages.clear();
    list.month = null;
  }

  function clearSession() {
    allowed = false;
    closeImport();
    byId('confirm').close();
    calendar?.destroy();
    current = calendar = null;
    reset(videos);
    reset(shorts);
    for (const id of ['sources','settings','help']) byId(id).hidden = true;
  }

  function showConsent(granted) {
    byId('disabled').hidden = true;
    byId('welcome').hidden = granted;
    if (!granted) {
      clearSession();
    } else if (!allowed) {
      allowed = true;
      for (const id of ['sources','settings','help']) byId(id).hidden = false;
      select(videos);
    }
  }

  function storageError() {
    showConsent(false);
    byId('problem').textContent = 'Your preference could not be verified. Imports are off. Check extension storage and try again.';
    byId('problem').hidden = false;
  }

  byId('allow').onclick = async ()=>{
    byId('allow').disabled = byId('decline').disabled = true;
    try {
      byId('problem').hidden = true;
      await chrome.storage.local.set({consentVersion});
      // onChanged also enables other open TubeAgenda tabs.
      await loadPreferences();
    } catch {
      storageError();
    } finally {
      byId('allow').disabled = byId('decline').disabled = false;
    }
  };
  byId('decline').onclick = ()=>{
    byId('welcome').hidden = true;
    byId('disabled').hidden = false;
    byId('review').focus();
  };
  byId('review').onclick = ()=>showConsent(false);

  byId('videos').onclick = ()=>select(videos);
  byId('shorts').onclick = ()=>select(shorts);
  byId('off').onclick = ()=>confirmClear(true);
  byId('clear').onclick = ()=>confirmClear(false);
  byId('keep').onclick = ()=>byId('confirm').close();

  function confirmClear(revoke,number) {
    if (!allowed) return;
    const action = number ? 'Remove page ' + number : 'Clear pages';
    byId('question').textContent = revoke ? 'Turn off TubeAgenda?' :
      number ? action + ' from ' + current.label + '?' : 'Clear all ' + current.label + ' pages?';
    byId('consequence').textContent = revoke
      ? 'Revoke consent and clear Videos, Shorts and thumbnails in every open calendar. You can enable TubeAgenda again later.'
      : number ? 'Only this page and its images will be removed. You can paste it again.'
        : 'This removes the pages and local images in this list. You can paste the pages again.';
    byId('proceed').textContent = revoke ? 'Turn off' : action;
    byId('proceed').onclick = async ()=>{
      byId('confirm').close();
      if (!allowed) return;
      if (revoke) {
        revoking = true;
        revision++;
        byId('allow').disabled = byId('decline').disabled = true;
        showConsent(false);
        try {
          await chrome.storage.local.remove('consentVersion');
        } catch {
          byId('problem').textContent = 'This tab was cleared, but we could not save your withdrawal. Other tabs may still be enabled.';
          byId('problem').hidden = false;
        } finally {
          revoking = false;
          byId('allow').disabled = byId('decline').disabled = false;
        }
      } else if (number) {
        closeImport();
        const images = current.pages.images();
        current.pages.remove(number);
        revokeUnused(images);
        render();
      } else {
        reset(current);
        render();
      }
    };
    byId('confirm').showModal();
  }

  function select(list) {
    if (!allowed || current === list) return;
    if (current) {
      current.month = calendar.monthKey();
      calendar.destroy();
    }
    current = list;
    byId('videos').setAttribute('aria-pressed',String(list === videos));
    byId('shorts').setAttribute('aria-pressed',String(list === shorts));
    calendar = TubeCalendar.create(list,{
      thumbnails,addPage:openImport,
      changePreviews(value) {
        chrome.storage.local.set({thumbnails:value}).catch(storageError);
      },
      thumbnail(id,image) {
        if (!allowed || current !== list) return;
        const previous = list.pages.images();
        const url = URL.createObjectURL(image);
        list.pages.thumbnail(id,url);
        revokeUnused([...previous,url]);
        calendar.drawPreviews();
      }
    });
    byId('calendar').append(calendar.root);
    render(list.month);
  }

  function render(month) {
    const pages = current.pages;
    byId('clear').disabled = !pages.numbers().length;
    calendar.render({days:pages.days(),drafts:pages.drafts(),pages:pages.numbers(),
      next:pages.next(),skipped:pages.skipped(),month});
  }

  function revokeUnused(previous) {
    const used = new Set(current.pages.images());
    for (const url of previous) if (!used.has(url)) URL.revokeObjectURL(url);
  }

  function closeImport() {
    const dialog = byId('paste');
    if (!dialog) return;
    byId('text').value = '';
    byId('preview').replaceChildren();
    dialog.close();
    dialog.remove();
  }

  // The browser's native textarea handles plain-text paste. No clipboard API,
  // HTML parsing, page access or external image requests are involved.
  function openImport() {
    if (!allowed || byId('paste')) return;
    document.body.append(byId('importer').content.cloneNode(true));
    const dialog = byId('paste');
    const input = byId('text');
    const number = byId('number');
    const save = byId('save');
    const pages = current.pages;
    let parsed, duplicate;
    let manualNumber = false;
    byId('paste-title').textContent = 'Add a page · ' + current.label;
    number.value = pages.next();
    byId('cancel').onclick = closeImport;
    byId('remove').onclick = ()=>confirmClear(false,number.valueAsNumber);
    dialog.oncancel = closeImport;
    number.oninput = ()=>{
      manualNumber = true;
      update();
    };
    function update() {
      const page = number.valueAsNumber;
      const replace = pages.has(page);
      byId('remove').hidden = !replace;
      const conflict = duplicate && duplicate !== page;
      save.textContent = replace ? 'Replace page' : 'Add page';
      save.disabled = !number.validity.valid || !parsed?.rows.length || !!conflict;
      byId('detected').textContent = !manualNumber && parsed?.pageNumber ? 'From copied footer' : '';
      const result = byId('result');
      if (!input.value.trim()) result.textContent = 'Use the same page number to replace an earlier copy.';
      else if (!parsed) result.textContent = 'Paste one page at a time, up to 500,000 characters.';
      else if (!parsed.rows.length) result.textContent = 'No recognized uploads. Include titles, visibility and dates, or enter a schedule by hand.';
      else if (conflict) result.textContent = 'Already imported as page ' + duplicate + '. Check the page number.';
      else {
        const count = parsed.rows.filter(item=>!item.removed).length;
        const drafts = parsed.rows.filter(item=>item.draft).length;
        result.textContent = count + ' scheduled · ' + drafts + (drafts === 1 ? ' draft' : ' drafts')
          + (parsed.skipped ? ' · ' + parsed.skipped + ' unrecognized' : '')
          + (replace ? ' · Replaces all of page ' + page : '');
      }
    }
    input.oninput = ()=>{
      const text = input.value;
      parsed = text.length > 500000 ? null : TubeImport.parse(text,navigator.language);
      if (!manualNumber) number.value = parsed?.pageNumber || pages.next();
      duplicate = parsed?.rows.length ? pages.duplicate(parsed.rows) : null;
      const preview = byId('preview');
      preview.replaceChildren();
      for (const row of parsed?.rows || []) {
        const li = document.createElement('li');
        const date = document.createElement('span');
        date.textContent = row.draft ? 'Draft' : row.removed ? 'Unscheduled' : [row.date,row.time].filter(Boolean).join(' ');
        li.append(date,row.title || row.id);
        preview.append(li);
      }
      update();
    };
    save.onclick = ()=>{
      if (!allowed || save.disabled || !dialog.isConnected) return;
      const first = !pages.days().size;
      const previous = pages.images();
      pages.put(number.valueAsNumber,parsed.rows,parsed.skipped);
      revokeUnused(previous);
      const dates = [...pages.days().keys()].sort();
      const target = dates.find(day=>day.startsWith(calendar.monthKey())) || dates[0];
      closeImport();
      render(first && target ? target.slice(0,7) : null);
    };
    update();
    dialog.showModal();
    input.focus();
  }

  let revision = 0;
  async function loadPreferences() {
    if (revoking) return;
    const read = ++revision;
    const prefs = await chrome.storage.local.get(['consentVersion','thumbnails']);
    if (read !== revision) return;
    thumbnails = prefs.thumbnails === true;
    showConsent(prefs.consentVersion === consentVersion);
    calendar?.setThumbnails(thumbnails);
  }

  chrome.storage.onChanged.addListener((changes,area)=>{
    if (area !== 'local') return;
    if (changes.consentVersion && changes.consentVersion.newValue !== consentVersion) {
      revision++;
      showConsent(false);
    } else if (changes.consentVersion || changes.thumbnails) {
      loadPreferences().catch(storageError);
    }
  });
  window.addEventListener('pagehide',()=>{ revision++; clearSession(); });
  window.addEventListener('pageshow',event=>{ if (event.persisted) loadPreferences().catch(storageError); });
  loadPreferences().catch(storageError);
})();
