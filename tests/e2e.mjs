import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';

const extension = resolve('dist/unpacked');
const studio = 'https://studio.youtube.com';
const channel = '/channel/UCexample/videos/';

// This function runs in the page's main world. The packaged extension supplies
// all calendar code, storage and styles in its normal Chromium environment.
function renderStudio() {
  const list = document.querySelector('ytcp-video-list');
  const pages = [
    [['May 1', 'Future']],
    [['Apr 5', 'Next month'], ['Mar 20', 'Dawn'], [null, 'Unfinished']],
    [['Mar 20', 'Dusk', '19:30'], ['Mar 20', 'Lunch', '12:15'], ['Mar 16', 'Published']],
    [['Mar 13', 'No image'], ['Mar 12', 'Broken image'], ['Feb 27', 'Last month']],
    [['Jan 1', 'Archive']],
  ];
  window.visits = [];
  function show(index) {
    window.visits.push(index);
    const videos = location.pathname.endsWith('/upload');
    const rows = videos ? [['Mar 9', 'Long video', '14:05'], [null, 'Long draft']] : pages[index];
    const start = index * 4 + 1;
    list.innerHTML = '<div class="tablecell-date" aria-sort="descending">Date</div>';
    rows.forEach(([date, title, time = '08:15'], i) => {
      const row = document.createElement('ytcp-video-row');
      if (date === null) {
        const href = videos ? ' href="/video/Draft000001/edit"' : '';
        row.innerHTML = '<a id="video-title"' + href + '>' + title + '</a>' +
          '<div class="tablecell-visibility"><span>' + (videos ? 'Rascunho' : 'Draft') +
          '</span></div><div class="tablecell-date"></div>';
        list.append(row);
        return;
      }
      const n = index * 3 + i + 1;
      const id = 'Fixture' + String(n).padStart(4, '0');
      const path = n % 2 ? 'vi/' + id + '/hqdefault.jpg' : 'vi_webp/' + id + '/mqdefault.webp';
      const image = n === 10 ? '' : '<img data-src="https://i.ytimg.com/' + path + '?token=sample">';
      const state = title === 'Published' ? 'Published' : 'Scheduled';
      row.innerHTML = image + '<a id="video-title" href="/video/' + id + '/edit">' + title + '</a>' +
        '<div class="tablecell-visibility">' + state + '</div>' +
        '<div class="tablecell-date"><div>' + date + ', 2099</div>' + state + '</div>';
      const cell = row.querySelector('.tablecell-visibility');
      if (title === 'Dawn') {
        const tip = document.createElement('div');
        tip.setAttribute('role', 'tooltip');
        tip.textContent = 'Scheduled to become public on Mar 20, 2099 at 6:05 AM';
        cell.onmouseenter = () => document.body.append(tip);
        cell.onmouseleave = () => tip.remove();
      } else if (state === 'Scheduled') cell.title = 'Scheduled for ' + date + ', 2099, ' + time;
      list.append(row);
    });
    // Studio sometimes shows a short page (5–7) and resumes at 9, not 8.
    const footer = document.createElement('ytcp-table-footer');
    footer.innerHTML = 'Rows per page: <span id="page-size">4</span> ' +
      start + '–' + (start + rows.length - 1) + ' of ' + (videos ? '2' : 'about 17');
    for (const step of [-1, 1]) {
      const button = document.createElement('button');
      button.id = step < 0 ? 'navigate-before' : 'navigate-after';
      button.textContent = step < 0 ? 'Previous' : 'Next';
      button.disabled = videos || !pages[index + step];
      button.onclick = () => setTimeout(() => show(index + step), 30);
      footer.append(button);
    }
    list.append(footer);
  }
  document.querySelector('#videos').onclick = () => {
    history.pushState(null, '', 'upload');
    show(0);
  };
  show(2);
}

const html = `<!doctype html><html lang="en"><meta charset="utf-8"><style>
  body { margin:24px; font:14px Arial,sans-serif; }
  ytcp-video-list, ytcp-video-section, ytcp-table-footer { display:block; }
  ytcp-video-row { display:flex; gap:24px; padding:12px; }
</style><button id="videos">Videos</button>
<ytcp-video-section><ytcp-video-list></ytcp-video-list></ytcp-video-section>
<script>(${renderStudio})()</script></html>`;

test('installed ZIP works against offline Studio pages', { timeout: 60_000 }, async t => {
  const manifest = JSON.parse(await readFile(join(extension, 'manifest.json'), 'utf8'));
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium', headless: true, viewport: { width: 1600, height: 1000 },
    args: ['--disable-extensions-except=' + extension, '--load-extension=' + extension],
  });
  t.after(() => context.close());
  context.setDefaultTimeout(10_000);
  const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker');
  assert.equal(await worker.evaluate(() => chrome.runtime.getManifest().version), manifest.version);

  const requests = new Set();
  const errors = [];
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === studio && url.pathname === channel + 'short')
      return route.fulfill({ contentType: 'text/html', body: html });
    if (url.origin === studio && url.pathname.startsWith('/video/'))
      return route.fulfill({ contentType: 'text/html', body: '<h1>Editor</h1>' });
    if (url.origin === 'https://i.ytimg.com') {
      requests.add(url.pathname);
      return url.pathname.includes('Fixture0011') ? route.fulfill({ status: 404 })
        : route.fulfill({ contentType: 'image/svg+xml',
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="90" height="160"><rect width="90" height="160" fill="teal"/></svg>' });
    }
    if (url.pathname !== '/favicon.ico') errors.push('Unexpected request ' + url.href);
    return route.abort();
  });
  const page = context.pages()[0];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(studio + channel + 'short');
  const $ = selector => page.locator(selector);
  const day = $('[data-date="2099-03-20"]');
  const visits = () => page.evaluate(() => window.visits);
  const prefs = () => worker.evaluate(() => chrome.storage.local.get(null));
  const setEnabled = enabled => worker.evaluate(value => chrome.storage.local.set({ enabled: value }), enabled);

  await $('.ta-open').click();
  assert.equal(await day.locator('.ta-count').textContent(), '2');
  assert.deepEqual(await day.locator('.ta-title').allTextContents(), ['Lunch', 'Dusk']);
  assert.match(await $('.ta-status').textContent(), /Partial schedule/);
  assert.equal(await $('.ta-drafts').count(), 0, 'hide the section until a draft is found');
  assert.deepEqual(await visits(), [2]);
  await $('.ta-refresh').click();
  await $('.ta-refresh:not([disabled])').waitFor();
  assert.match(await $('.ta-status').textContent(), /Month checked/, 'Pages visited: ' + (await visits()).join(','));
  assert.deepEqual(await visits(), [2, 1, 2, 3, 2], 'stop across both month boundaries and restore the starting page');
  assert.equal(await day.locator('.ta-count').textContent(), '3');
  assert.equal(await $('[data-date="2099-03-16"] .ta-count').count(), 0, 'ignore published rows');
  assert.deepEqual(await $('.ta-count').allTextContents(), ['1', '1', '3'],
    'an undated draft on a short page must not count as a scheduled upload');
  const drafts = $('.ta-drafts');
  assert.equal(await drafts.getAttribute('open'), null);
  await drafts.locator('summary').click();
  assert.deepEqual(await $('.ta-draft-title').allTextContents(), ['Unfinished']);
  assert.equal(await $('.ta-draft-page').textContent(), 'Page 2');
  assert.equal(await drafts.locator('a').count(), 0, 'do not invent draft links');
  assert.deepEqual(await visits(), [2, 1, 2, 3, 2], 'opening drafts must not navigate');
  await $('.ta-refresh').click();
  await $('.ta-refresh:not([disabled])').waitFor();
  assert.equal(await $('.ta-draft-title').isVisible(), true, 'keep the disclosure open across Refresh');
  assert.equal(await $('.ta-draft-title').count(), 1);
  await day.click();
  await $('.ta-time-status').waitFor({ state: 'detached' });
  assert.deepEqual(await $('.ta-details .ta-time').allTextContents(), ['06:05', '12:15', '19:30']);
  assert.deepEqual(await $('.ta-full-title').allTextContents(), ['Dawn', 'Lunch', 'Dusk']);
  assert.deepEqual((await visits()).slice(-2), [1, 2], 'time lookup restores the starting page');
  await $('.ta-close').click();

  await $('.ta-thumbnails').click();
  await page.waitForFunction(() => {
    const imgs = document.querySelectorAll('[data-date="2099-03-20"] img.ta-thumbnail');
    return imgs.length === 3 && [...imgs].every(img => img.naturalWidth > 0);
  });
  assert.deepEqual(await day.locator('img').evaluateAll(imgs => imgs.map(img => img.src.split('/')[4])),
    ['Fixture0005', 'Fixture0008', 'Fixture0007']);
  assert.equal(await $('[data-date="2099-03-13"] .ta-title').textContent(), 'No image');
  assert.equal(await $('[data-date="2099-03-12"] .ta-title').textContent(), 'Broken image');
  assert.ok(requests.has('/vi/Fixture0011/hqdefault.jpg'), 'a real image load failed');
  assert.deepEqual(await prefs(), { thumbnails: true });

  await day.click();
  const [editor] = await Promise.all([context.waitForEvent('page'), $('.ta-details a').first().click()]);
  await editor.waitForURL(studio + '/video/Fixture0005/edit');
  await editor.close();
  assert.match(await $('.ta-status').textContent(), /may have changed/i);
  await page.reload();
  await $('.ta-open').click();
  assert.equal(await $('.ta-thumbnails').getAttribute('aria-pressed'), 'true');
  await $('#videos').click();
  await $('#tube-agenda[aria-label="TubeAgenda Videos"] .ta-open').click();
  assert.equal(await day.locator('.ta-count').count(), 0);
  await $('[data-date="2099-03-09"] .ta-thumbnail').waitFor();
  assert.equal(await drafts.getAttribute('open'), null, 'new tab starts collapsed');
  await drafts.locator('summary').click();
  assert.deepEqual(await $('.ta-draft-title').allTextContents(), ['Long draft']);
  assert.equal(await drafts.locator('a').getAttribute('href'), studio + '/video/Draft000001/edit');
  assert.equal(await $('.ta-count').count(), 1);
  await setEnabled(false);
  await $('#tube-agenda').waitFor({ state: 'detached' });
  await $('ytcp-video-list').waitFor({ state: 'visible' });
  await setEnabled(true);
  await $('.ta-open').click();
  assert.equal(await $('#tube-agenda').count(), 1);
  assert.deepEqual(await prefs(), { thumbnails: true, enabled: true });
  assert.deepEqual(errors, []);
});
