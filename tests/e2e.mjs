import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';

const extension = resolve('dist/unpacked');
const studio = 'https://studio.youtube.com/channel/UCexample/videos/short';
const editor = 'https://studio.youtube.com/video/Fixture0001/edit';
const title = 'Dawn <img src="https://example.invalid/pixel">';
const first = [
  '2099-04-05 08:30\tSpring',
  '2099-03-20 09:45\t' + title + '\t' + editor + '?secret=ignored#anchor',
  '2099-03-20 12:00\tLunch',
  '2099-03-20\tUnsafe\thttps://example.invalid/video/Fixture0001/edit',
  'Draft\tNext edit\tDraft000001'
].join('\n');
// An offline selection from a second Studio page, including its footer.
const second = [
  '0:43', 'Late cut', 'Scheduled', 'Mar 20, 2099, 7:30 PM', 'Scheduled',
  '0:18', 'Early draft', 'Draft', 'Edit draft',
  '0:38', 'Old cut', 'Public', 'Mar 17, 2099', 'Published',
  'Rows per page: 3', '4–6 of about 10'
].join('\n');

async function paste(page, text, number) {
  await page.click('.ta-add');
  await page.fill('#text', text);
  if (number) await page.fill('#number', String(number));
}

async function chooseImage(page, file) {
  const chooser = page.waitForEvent('filechooser');
  await page.locator('.ta-choose').first().click();
  await (await chooser).setFiles(file);
}

async function checkConsent(page) {
  await page.waitForSelector('#welcome');
  assert.match(await page.textContent('#welcome'), /pasted text/i);
  assert.match(await page.textContent('#welcome'), /thumbnail/i);
  assert.equal(await page.isVisible('#sources'), false);
  assert.equal(await page.locator('#tube-agenda, #text, input[type=file]').count(), 0);
}

async function checkPages(page) {
  await paste(page, second);
  assert.equal(await page.inputValue('#number'), '2');
  assert.match(await page.textContent('#result'), /1 scheduled · 1 draft/);
  await page.click('#save');
  assert.equal(await page.textContent('.ta-heading'), 'March 2099');
  assert.match(await page.textContent('.ta-zone'), /Suggested page · 3/);

  await paste(page, first);
  assert.equal(await page.inputValue('#number'), '3');
  await page.fill('#number', '1');
  assert.match(await page.textContent('#result'), /1 unrecognized/);
  assert.equal(await page.locator('#preview img, #preview a').count(), 0);
  await page.click('#save');
  assert.match(await page.textContent('.ta-status'), /3 scheduled this month.*Imported pages only · 1, 2.*1 unrecognized/);
  assert.equal(await page.textContent('[data-date="2099-03-20"] .ta-count'), '3');
  assert.equal(await page.locator('.ta-grid button').count(), 1);
  await page.click('.ta-draft-summary');
  assert.deepEqual(await page.locator('.ta-draft-title').allTextContents(), ['Next edit', 'Early draft']);
  assert.equal(await page.getAttribute('a.ta-draft-title', 'href'), 'https://studio.youtube.com/video/Draft000001/edit');

  await paste(page, first);
  assert.equal(await page.inputValue('#number'), '3');
  assert.equal(await page.isDisabled('#save'), true);
  assert.match(await page.textContent('#result'), /Already imported as page 1/);
  await page.click('#cancel');
  assert.equal(await page.locator('#text').count(), 0);

  await paste(page, '2099-03-20 21:30\tRescheduled', 2);
  assert.match(await page.textContent('#save'), /Replace page/);
  await page.click('#save');
  assert.equal(await page.locator('.ta-draft-row').count(), 1);
  await page.click('.ta-next');
  assert.equal(await page.textContent('.ta-heading'), 'April 2099');
  assert.match(await page.textContent('.ta-status'), /1 scheduled this month/);
  await page.click('.ta-prev');
}

async function checkDetails(page, file) {
  await page.click('[data-date="2099-03-20"]');
  assert.deepEqual(await page.locator('.ta-item .ta-time').allTextContents(), ['09:45', '12:00', '21:30']);
  assert.deepEqual(await page.locator('.ta-full-title').allTextContents(), [title, 'Lunch', 'Rescheduled']);
  assert.equal(await page.locator('.ta-details img').count(), 0);
  const link = page.locator('a.ta-full-title');
  assert.equal(await link.count(), 1);
  assert.equal(await link.getAttribute('href'), editor);
  assert.equal(await link.getAttribute('rel'), 'noopener noreferrer');
  const popup = page.waitForEvent('popup');
  await link.click();
  const opened = await popup;
  await opened.waitForURL(editor);
  assert.equal(await opened.evaluate(() => window.opener === null && !document.referrer), true);
  await opened.close();

  await chooseImage(page, {name:'test.svg', mimeType:'image/svg+xml', buffer:Buffer.from('<svg/>')});
  assert.match(await page.locator('.ta-details [role=alert]').first().textContent(), /PNG/);
  await chooseImage(page, file);
  await page.click('.ta-close');
  assert.equal(await page.locator('.ta-grid img').count(), 0);
  await page.click('.ta-thumbnails');
  const image = page.locator('.ta-grid img').first();
  await image.scrollIntoViewIfNeeded();
  await image.evaluate(img => img.decode());
  assert.match(await image.getAttribute('src'), /^blob:chrome-extension:/);
  assert.equal(await image.getAttribute('alt'), title);
}

async function checkShorts(page, file) {
  await page.click('#shorts');
  assert.match(await page.textContent('.ta-status'), /first Shorts page/);
  await paste(page, '2099-01-31\tShort finale\nDraft\tStoryboard');
  await page.click('#save');
  assert.equal(await page.textContent('.ta-heading'), 'January 2099');
  await page.click('[data-date="2099-01-31"]');
  assert.equal(await page.textContent('.ta-item .ta-time'), 'Time unavailable');
  await chooseImage(page, file);
  await page.keyboard.press('Escape');
  await page.waitForSelector('.ta-shorts img');
  await page.click('#clear');
  await page.click('#keep');
  assert.equal(await page.locator('.ta-draft-row').count(), 1);
  await page.click('#clear');
  await page.click('#proceed');
  assert.equal(await page.locator('.ta-grid button, .ta-draft-row, .ta-grid img').count(), 0);
  await page.click('#videos');
  assert.equal(await page.textContent('.ta-heading'), 'March 2099');
  assert.equal(await page.locator('.ta-grid img').count(), 1);
}

test('packaged calendar keeps user-provided pages local until reload or revocation', {timeout:60_000}, async t => {
  const manifest = JSON.parse(await readFile(join(extension, 'manifest.json'), 'utf8'));
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium', headless: true, offline: true, viewport: {width: 1600, height: 1000},
    args: ['--disable-extensions-except=' + extension, '--load-extension=' + extension],
  });
  t.after(() => context.close());
  context.setDefaultTimeout(8_000);
  const errors = [];
  context.on('weberror', event => errors.push(event.error().message));
  const requests = [];
  await context.route(/^https?:/, route => {
    const url = route.request().url();
    requests.push(url);
    if (url === studio) return route.fulfill({contentType:'text/html',
      body:'<ytcp-video-list><ytcp-video-row>Uncopied upload</ytcp-video-row></ytcp-video-list>'});
    if (url === editor) return route.fulfill({contentType:'text/html',body:'<h1>Mock editor</h1>'});
    return route.abort();
  });
  const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker');
  assert.equal(await worker.evaluate(() => chrome.runtime.getManifest().version), manifest.version);
  const permissions = await worker.evaluate(() => chrome.permissions.getAll());
  assert.deepEqual(permissions.origins, []);
  assert.deepEqual(permissions.permissions, ['storage']);
  const url = await worker.evaluate(() => chrome.runtime.getURL('calendar.html'));
  const site = context.pages()[0];
  await site.goto(studio);
  const page = await context.newPage();
  const storage = () => page.evaluate(() => chrome.storage.local.get(null));

  // Neither the old toolbar toggle nor an outdated disclosure grants consent.
  await worker.evaluate(() => chrome.storage.local.set({enabled:true, consentVersion:0}));
  await page.goto(url);
  await checkConsent(page);
  await page.click('#decline');
  await page.waitForSelector('#disabled');
  assert.equal(await page.locator('#tube-agenda, #text').count(), 0);
  assert.equal((await storage()).consentVersion, 0);
  await page.evaluate(() => chrome.storage.local.clear());
  await page.reload();
  await checkConsent(page);
  await page.click('#decline');
  await page.click('#review');
  await page.click('#allow');
  await page.waitForSelector('.ta-add');
  assert.deepEqual(await storage(), {consentVersion:1});
  assert.equal(await page.getAttribute('.ta-titles', 'aria-pressed'), 'true');
  assert.equal(await page.locator('.ta-grid button').count(), 0);
  await paste(page, 'No dates here');
  assert.equal(await page.isDisabled('#save'), true);
  await page.keyboard.press('Escape');
  await checkPages(page);
  assert.deepEqual(requests, [studio]);
  const file = {name:'sample.png', mimeType:'image/png', buffer:await readFile(join(extension, 'icons/48.png'))};
  await checkDetails(page, file);
  await checkShorts(page, file);
  await page.click('#videos');
  await paste(page, 'A published page without a schedule', 2);
  assert.ok(await page.isDisabled('#save'));
  await page.click('#remove');
  await page.click('#proceed');
  assert.equal(await page.locator('#paste').count(), 0);
  assert.equal(await page.textContent('[data-date="2099-03-20"] .ta-count'), '2');
  assert.deepEqual(await storage(), {consentVersion:1, thumbnails:true});

  const other = await context.newPage();
  await other.goto(url);
  await other.waitForSelector('.ta-add');
  assert.equal(await other.locator('.ta-grid button').count(), 0);
  await paste(other, '2099-01-01\tTransient');
  await other.click('#save');
  await other.waitForSelector('.ta-grid button');
  await other.reload();
  await other.waitForSelector('.ta-add');
  assert.equal(await other.getAttribute('.ta-thumbnails', 'aria-pressed'), 'true');
  assert.equal(await other.locator('.ta-grid button').count(), 0);

  await paste(other, '2099-02-01\tTemporary');
  await other.click('#save');
  await paste(other, '2099-02-02\tUnsubmitted');
  await page.click('#off');
  await page.click('#proceed');
  for (const tab of [page, other]) {
    await checkConsent(tab);
    assert.equal(await tab.locator('#paste, #preview, .ta-grid img').count(), 0);
  }
  assert.deepEqual(await storage(), {thumbnails:true});
  await other.click('#allow');
  for (const tab of [page, other]) {
    await tab.waitForSelector('.ta-add');
    assert.equal(await tab.locator('.ta-grid button, .ta-draft-row, .ta-grid img').count(), 0);
    await tab.click('#shorts');
    assert.equal(await tab.locator('.ta-grid button, .ta-draft-row, .ta-grid img').count(), 0);
  }
  assert.equal(await site.locator('#tube-agenda').count(), 0);
  assert.equal(await site.textContent('body'), 'Uncopied upload');
  assert.deepEqual(requests, [studio, editor]);
  assert.deepEqual(errors, []);
});
