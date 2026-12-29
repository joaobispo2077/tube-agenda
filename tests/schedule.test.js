const test = require('node:test');
const assert = require('node:assert/strict');
const { create, parseDate } = require('../extension/schedule.js');

test('English and Brazilian Studio dates keep the displayed calendar day', () => {
  for (const date of [
    'Mar 4, 2027 Scheduled', 'March 4, 2027', '4 March 2027',
    '4 de mar. de 2027', 'Programado para 4 de março de 2027', '2027-03-04'
  ]) assert.deepEqual(parseDate(date), { date: '2027-03-04', time: null }, date);
  assert.deepEqual(parseDate('29 de fevereiro de 2028'), { date: '2028-02-29', time: null });
});

test('publishing times distinguish noon, midnight and absent times', () => {
  for (const [display, time] of [
    ['Scheduled for Mar 4, 2027 at 12:05 AM', '00:05'],
    ['Mar 4, 2027, 12:25 PM', '12:25'],
    ['Mar 4, 2027 at 9:30\u202fp.m.', '21:30'],
    ['5 PM March 4, 2027', '17:00'],
    ['4 de mar. de 2027 às 19h10', '19:10'],
    ['4 de março de 2027 às 08:41', '08:41'],
    ['2027-03-04T21:29:00', '21:29']
  ]) assert.deepEqual(parseDate(display), { date: '2027-03-04', time }, display);
});

test('numeric month and day require evidence for their order', () => {
  assert.equal(parseDate('4/7/2027'), null);
  assert.equal(parseDate('4/7/2027', 'en'), null);
  assert.equal(parseDate('4/7/2027', 'en-US').date, '2027-04-07');
  assert.equal(parseDate('4/7/2027', 'pt-BR').date, '2027-07-04');
  assert.equal(parseDate('17/02/2028').date, '2028-02-17');
  assert.equal(parseDate('Feb 17, 2028 · Feb 18, 2028'), null);
  assert.equal(parseDate('2/17/2028 8:00 AM to 9:00 AM'), null);
});

test('ISO instants convert across local date and year boundaries', () => {
  const original = process.env.TZ;
  try {
    process.env.TZ = 'Etc/GMT+3';
    const local = { date: '2026-12-31', time: '22:30' };
    assert.deepEqual(parseDate('2027-01-01T01:30:00Z'), local);
    assert.deepEqual(parseDate('2027-01-01T03:30:01.123+02:00'), local);
    process.env.TZ = 'Etc/GMT-9';
    assert.deepEqual(parseDate('2027-12-31T22:00Z'), { date: '2028-01-01', time: '07:00' });
  } finally {
    if (original === undefined) delete process.env.TZ;
    else process.env.TZ = original;
  }
});

test('invalid dates and times are never rolled forward or guessed', () => {
  for (const value of [
    '', undefined, 'today', 'Feb 29, 2027', '2027-02-29T05:00Z', 'Feb 30, 2028',
    '31 de abril de 2027', '2027-13-01', '2027-03-04T25:30:00Z',
    'Mar 7, 2027 at 13:30 PM', 'Mar 7, 2027 24:00', 'Mar 7, 2027 02:61'
  ]) assert.equal(parseDate(value), null, String(value));
});

const day = '2027-01-15';
const upload = (id, time, extra = {}) => ({ id, title: id, date: day, time, ...extra });

test('merge pages once per upload, sort by time and leave missing times last', () => {
  const model = create();
  const first = [upload('a', null), upload('b', '17:30')];
  const second = [upload('b', '17:30'), upload('c', '08:00')];
  model.put(1, first);
  model.put(2, second);
  model.put(1, first);
  assert.equal(model.pages, 2);
  assert.deepEqual(model.days().get(day).items.map(item => item.id), ['c', 'b', 'a']);
  model.clear();
  assert.equal(model.pages, 0);
  assert.equal(model.days().size, 0);
});

test('a refreshed page replaces old items, including removed and moved uploads', () => {
  const model = create();
  const tomorrow = '2027-01-16';
  model.put(1, [upload('a', '10:00'), upload('b', '11:00')]);
  model.put(2, [upload('a', '12:00', { date: tomorrow }), { id: 'b', removed: true }]);
  assert.equal(model.days().has(day), false);
  assert.equal(model.days().get(tomorrow).items[0].time, '12:00');
  model.put(2, []);
  assert.equal(model.days().size, 0);
});

test('uncertain uploads warn without entering previews, including unknown-only days', () => {
  const model = create();
  model.put(1, [upload('a', null, { uncertain: true }), upload('x', null, { date: '2027-02-29' })]);
  assert.deepEqual(model.days().get(day), { items: [], unknown: 1 });
  assert.equal(model.days().size, 1);
  model.put(2, [upload('b', '09:00'), upload('c', '11:00')]);
  assert.equal(model.days().get(day).items.length, 2);
  assert.equal(model.days().get(day).unknown, 1);
});

test('a fresh month replaces old entries even when the page ranges changed', () => {
  const model = create();
  model.put('1:2', [upload('old', null), upload('later', null, { date: '2027-02-01' })]);
  model.clearMonths(new Set(['2027-01']));
  model.put('3:4', [upload('new', '08:00')]);
  assert.deepEqual(model.days().get(day).items.map(item => item.id), ['new']);
  assert.equal(model.days().get('2027-02-01').items[0].id, 'later');
});

test('draft snapshots preserve identical titles without IDs and replace revisited pages', () => {
  const model = create();
  const row = { draft: true, removed: true, title: 'Part one' };
  const page = [row, { ...row }, { ...row, title: ' ' }, { ...row, draft: false }];
  model.put('1:4', page);
  model.put('1:4', page);
  assert.deepEqual(model.drafts(), [{ title: 'Part one' }, { title: 'Part one' }]);
  assert.equal(model.days().size, 0);
  model.put('5:5', [{ ...row, title: 'Part two' }]);
  model.put('1:4', []);
  model.clearMonths(new Set(['2027-01']));
  assert.deepEqual(model.drafts(), [{ title: 'Part two' }]);
  model.clearDrafts();
  assert.deepEqual(model.drafts(), []);
  model.put('1:4', page);
  model.clear();
  assert.deepEqual(model.drafts(), []);
});

test('one ID moves between scheduled, draft and other statuses across pages', () => {
  const model = create();
  const link = { id: 'abc-DEF_123', url: 'https://studio.youtube.com/video/abc-DEF_123/edit' };
  const draft = { ...link, title: 'First cut', draft: true, removed: true };
  model.put(1, [upload(link.id, '09:00')]);
  model.put(2, [draft]);
  assert.equal(model.days().size, 0);
  model.put(3, [{ ...draft, title: 'New cut' }]);
  assert.deepEqual(model.drafts(), [{ ...link, title: 'New cut' }]);
  model.put(4, [upload(link.id, '11:30')]);
  assert.deepEqual(model.drafts(), []);
  assert.equal(model.days().get(day).items[0].time, '11:30');
  model.put(1, [draft]);
  model.put(2, [{ id: link.id, removed: true }]);
  assert.deepEqual(model.drafts(), []);
  assert.equal(model.days().size, 0);
});
