const test = require('node:test');
const assert = require('node:assert/strict');
const { create } = require('../extension/pages.js');

const jan = '2027-01-31';
const feb = '2027-02-01';
const upload = { title: 'Preview', date: jan, time: '18:00' };
const draft = { title: 'Storyboard', draft: true };
const video = { ...upload, id: 'aBcDE012345' };

test('the next page is the first gap, even after importing pages out of order', () => {
  const pages = create();
  assert.equal(pages.next(), 1);
  pages.put(10, [video], 1);
  assert.equal(pages.next(), 11);
  pages.put(2, [upload], 2);
  assert.equal(pages.has(1), false);
  assert.equal(pages.next(), 3);
  pages.put(1, [draft], 3);
  assert.deepEqual(pages.numbers(), [1, 2, 10]);
  assert.equal(pages.skipped(), 6);
  assert.equal(pages.next(), 3);
  pages.put(2, [{ ...upload, date: feb }]);
  assert.equal(pages.skipped(), 4);
  assert.equal(pages.days().get(jan).items.length, 1);
  assert.equal(pages.has(2), true);
});

test('invalid page numbers and skipped counts cannot replace valid data', () => {
  const pages = create();
  pages.put(1, [video]);
  for (const bad of [-1, 1.5, NaN, '1', Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => pages.put(bad, []), RangeError);
    assert.throws(() => pages.put(1, [], bad), RangeError);
  }
  assert.throws(() => pages.put(0, []), RangeError);
  assert.equal(pages.days().get(jan).items.length, 1);
});

test('a month or a day may span multiple pasted pages and contain uncertain rows', () => {
  const pages = create();
  pages.put(1, [{ ...upload, date: feb }, upload, draft]);
  pages.put(2, [{ ...upload, time: '07:00' }, { ...upload, uncertain: true }, draft]);
  const day = pages.days().get(jan);
  assert.deepEqual(day.items.map(item => item.time), ['07:00', '18:00']);
  assert.equal(day.unknown, 1);
  assert.equal(pages.days().get(feb).items.length, 1);
  assert.deepEqual(pages.drafts().map(item => item.pageNumber), [1, 2]);
});

test('anonymous uploads and drafts stay distinct across pages and stable after reordering', () => {
  const pages = create();
  const rows = [upload, draft, upload, draft];
  pages.put(1, rows);
  pages.put(2, rows);
  const ids = () => [...pages.days().get(jan).items, ...pages.drafts()].map(item => item.id).sort();
  const before = ids();
  assert.equal(new Set(before).size, 8);
  assert.ok(before.every(id => id && !/^[\w-]{11}$/.test(id)));
  pages.put(1, [...rows].reverse());
  assert.deepEqual(ids(), before);
  assert.equal(upload.id, undefined);
  assert.equal(draft.id, undefined);
});

test('newest real ID wins through moves, draft transitions and page replacements', () => {
  const pages = create();
  pages.put(1, [video, video]);
  assert.equal(pages.days().get(jan).items.length, 1);
  pages.put(2, [{ ...video, date: feb }]);
  assert.equal(pages.days().has(jan), false);
  pages.put(3, [{ ...draft, id: video.id }]);
  assert.equal(pages.days().size, 0);
  assert.equal(pages.drafts().length, 1);
  pages.put(4, [video]);
  assert.equal(pages.drafts().length, 0);
  pages.put(4, []);
  assert.equal(pages.days().size, 0);
  assert.equal(pages.drafts().length, 0);
  pages.put(1, [video]);
  pages.put(3, [{ id: video.id, removed: true }]);
  assert.equal(pages.days().size, 0);
});

test('duplicate detection compares all submitted rows in order, excluding local artwork', () => {
  const pages = create();
  pages.put(3, [video, upload, draft]);
  pages.thumbnail(video.id, 'blob:preview');
  const reorderedKeys = { time: upload.time, date: jan, title: upload.title, thumbnail: 'blob:other' };
  assert.equal(pages.duplicate([video, reorderedKeys, draft]), 3);
  assert.equal(pages.duplicate([video, draft, upload]), null);
  assert.equal(pages.duplicate([video, upload]), null);
  assert.equal(pages.duplicate([video, { ...upload, time: '18:01' }, draft]), null);
  pages.put(3, [draft]);
  assert.equal(pages.duplicate([video, upload, draft]), null);
});

test('only explicit blob attachments persist and follow an identified upload', () => {
  const pages = create();
  pages.put(1, [{ ...video, thumbnail: 'https://example.invalid/photo' }]);
  assert.equal(pages.days().get(jan).items[0].thumbnail, undefined);
  assert.equal(pages.thumbnail(video.id, 'https://example.invalid/photo'), false);
  assert.equal(pages.thumbnail('missing', 'blob:preview'), false);
  assert.deepEqual(pages.images(), []);
  pages.thumbnail(video.id, 'blob:original');
  pages.put(2, [{ ...video, date: feb }]);
  assert.equal(pages.days().get(feb).items[0].thumbnail, 'blob:original');
  pages.thumbnail(video.id, 'blob:updated');
  assert.deepEqual(pages.images(), ['blob:updated']);
  pages.put(1, [{ ...draft, id: video.id }]);
  assert.equal(pages.drafts()[0].thumbnail, 'blob:updated');
  pages.thumbnail(video.id, null);
  assert.deepEqual(pages.images(), []);
});

test('replacing anonymous rows keeps artwork only on unchanged rows', () => {
  const pages = create();
  pages.put(2, [upload, draft]);
  const id = pages.days().get(jan).items[0].id;
  pages.thumbnail(id, 'blob:art');
  pages.thumbnail(pages.drafts()[0].id, 'blob:art');
  assert.deepEqual(pages.images(), ['blob:art']);
  pages.put(2, [upload]);
  assert.equal(pages.days().get(jan).items[0].thumbnail, 'blob:art');
  pages.put(2, [{ ...upload, title: 'Different' }]);
  assert.notEqual(pages.days().get(jan).items[0].id, id);
  assert.deepEqual(pages.images(), []);
});

test('Videos and Shorts are isolated and clearing one releases all its state', () => {
  const videos = create();
  const shorts = create();
  for (const pages of [videos, shorts]) pages.put(1, [video, draft], 2);
  videos.thumbnail(video.id, 'blob:art');
  videos.clear();
  assert.deepEqual(videos.numbers(), []);
  assert.equal(videos.next(), 1);
  assert.equal(videos.skipped(), 0);
  assert.equal(videos.duplicate([video, draft]), null);
  assert.equal(videos.days().size, 0);
  assert.deepEqual(videos.drafts(), []);
  assert.deepEqual(videos.images(), []);
  assert.equal(shorts.days().get(jan).items.length, 1);
  assert.equal(shorts.drafts().length, 1);
  assert.deepEqual(shorts.images(), []);
});

test('removing one stale page releases its images, warnings and drafts only', () => {
  const pages = create();
  pages.put(4, [video,draft], 1);
  pages.put(5, [{...upload,date:feb}]);
  pages.thumbnail(video.id, 'blob:art');
  pages.remove(4);
  assert.deepEqual(pages.images(), []);
  assert.equal(pages.skipped(), 0);
  assert.deepEqual(pages.drafts(), []);
  assert.deepEqual(pages.numbers(), [5]);
  assert.equal(pages.next(), 6);
  assert.deepEqual([...pages.days().keys()], [feb]);
});
