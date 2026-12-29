const test = require('node:test');
const assert = require('node:assert/strict');
const { parse } = require('../extension/import.js');

const id = 'abc-DEF_123';
const url = 'https://studio.youtube.com/video/' + id + '/edit';

test('Studio Shorts copy ignores the header, stats and public rows, and never uses duration as time', () => {
  const input = [
    'Channel content', 'Short', 'Notices', 'Visibility', 'Date', 'Views', 'Comments',
    '0:46', 'Title A', 'Description with a clock 12:30', 'Scheduled', 'None',
    'Jan 12, 2027', 'Scheduled', '0', '0', '–',
    '1:27', 'Title B', 'Add description', '—', 'Scheduled', 'Jan 11, 2027, 8:30 PM',
    'Scheduled', '1,043', '3', '100.0%', '22 likes',
    '1:03', 'Previously visible', 'Public', 'None', 'Jan 2, 2027', 'Published', '2', '0',
    'Rows per page:', '50', '101–150 of about 205'
  ].join('\r\n');
  assert.deepEqual(parse(input, 'en-US'), {
    pageNumber: 3, skipped: 0,
    rows: [
      { title: 'Title A', date: '2027-01-12', time: null },
      { title: 'Title B', date: '2027-01-11', time: '20:30' }
    ]
  });
});

test('Portuguese Videos, drafts and the shorter last page', () => {
  const input = [
    '1:45:01', 'Uma estreia', 'Programado', 'Nenhuma', '5 de março de 2027 às 19h10',
    'Programado', '0', '0', '2:07', 'Rascunho 1', 'Rascunho', 'Editar rascunho',
    '9:51', 'Outra', 'Agendado', '06/03/2027', 'Agendado', '0',
    '8:50', 'Removido', 'Não listado', '3 de fev. de 2027', 'Enviado',
    'Linhas por página: 30', '61–64 de 64'
  ].join('\n');
  assert.deepEqual(parse(input, 'pt-BR'), {
    pageNumber: 3, skipped: 0,
    rows: [
      { title: 'Uma estreia', date: '2027-03-05', time: '19:10' },
      { title: 'Rascunho 1', draft: true, removed: true },
      { title: 'Outra', date: '2027-03-06', time: null }
    ]
  });
});

test('Studio tab-separated rows with or without duration and a visibility label after the date', () => {
  const input = [
    '0:10\tQuick tour\tScheduled\tNone\tJan 1, 2027\tScheduled\t0\t0',
    'Quick tour\tScheduled\tJan 2, 2027',
    'Private post\tPrivate\tJan 1, 2027\tUploaded',
    'Draft post\tDraft\tEdit draft',
    '51–100 of 220'
  ].join('\n');
  assert.deepEqual(parse(input), {
    pageNumber: 2, skipped: 0,
    rows: [
      { title: 'Quick tour', date: '2027-01-01', time: null },
      { title: 'Quick tour', date: '2027-01-02', time: null },
      { title: 'Draft post', draft: true, removed: true }
    ]
  });
});

test('compact lines preserve duplicate titles and retain only canonical Studio links', () => {
  const input = [
    '2027-01-03 07:05\tSame title\t' + url + '?tracking=secret#ignored',
    '2027-01-03 07:05\tSame title',
    '2027-01-03\tSame title',
    'Draft\tRough cut\t' + id
  ].join('\n');
  assert.deepEqual(parse(input), {
    pageNumber: null, skipped: 0,
    rows: [
      { title: 'Same title', date: '2027-01-03', time: '07:05', id, url },
      { title: 'Same title', date: '2027-01-03', time: '07:05' },
      { title: 'Same title', date: '2027-01-03', time: null },
      { title: 'Rough cut', draft: true, removed: true, id, url }
    ]
  });
});

test('a spaced pipe is a compact separator only, never a split inside a Studio title', () => {
  const input = [
    '2027-04-18 09:00 | Weekend recap | ' + id,
    '2027-04-19 | New video',
    'Draft | First cut',
    '2027-04-20\tTitle | subtitle',
    '0:59', '2027-04-21 | A title with a date', 'Scheduled', 'Apr 22, 2027', 'Scheduled'
  ].join('\n');
  assert.deepEqual(parse(input), {
    pageNumber: null, skipped: 0,
    rows: [
      { title: 'Weekend recap', date: '2027-04-18', time: '09:00', id, url },
      { title: 'New video', date: '2027-04-19', time: null },
      { title: 'First cut', draft: true, removed: true },
      { title: 'Title | subtitle', date: '2027-04-20', time: null },
      { title: '2027-04-21 | A title with a date', date: '2027-04-22', time: null }
    ]
  });
});

test('a tabular Studio header can precede wrapped title, description, status, date and stats cells', () => {
  const input = [
    'Channel content', 'Short\tNotices\tVisibility\tDate\tViews\tComments\tLikes',
    '0:51', 'Quick review', 'Line one', 'Line two\t—\tScheduled\tApr 1, 2027',
    'Scheduled\t0\t0\t—',
    '1:09\tFollow up', 'A description\tNone', 'Scheduled', 'Apr 2, 2027\tScheduled\t0\t0',
    '3:29', 'More to come', 'Draft\tEdit draft',
    'Rows per page:\t50\t1–3 of 3'
  ].join('\n');
  assert.deepEqual(parse(input), {
    pageNumber: 1, skipped: 0,
    rows: [
      { title: 'Quick review', date: '2027-04-01', time: null },
      { title: 'Follow up', date: '2027-04-02', time: null },
      { title: 'More to come', draft: true, removed: true }
    ]
  });
});

test('tabular headers preserve empty cells, regional dates and explicit status', () => {
  const input = [
    'Data\tHora\tTítulo\tVisibilidade\tURL',
    '03/04/2027\t11:55\tMeu vídeo\tProgramado\t/video/' + id + '/edit',
    '03/04/2027\t\tPrivado\tPrivado\t',
    '\t\tNovo\tRascunho\t',
    '03/04/2027\t\tNão confirmado\t\t'
  ].join('\n');
  assert.deepEqual(parse(input, 'pt-BR'), {
    pageNumber: null, skipped: 1,
    rows: [
      { title: 'Meu vídeo', date: '2027-04-03', time: '11:55', id, url },
      { title: 'Novo', draft: true, removed: true }
    ]
  });
  assert.deepEqual(parse('Title\tDate\tTime\nLaunch\t2028-02-29\t00:00').rows,
    [{ title: 'Launch', date: '2028-02-29', time: '00:00' }]);
});

test('ambiguous, malformed and conflicting fields do not become calendar entries', () => {
  const input = [
    '2027-02-29\tWrong day',
    '2027-01-01 25:10\tWrong time',
    '2027-01-01\t\t' + id,
    '04/07/2027\tAmbiguous',
    'Conflicting\tPrivate\tJan 1, 2027\tScheduled',
    'Unknown\tScheduled\tComing soon\tScheduled'
  ].join('\n');
  assert.deepEqual(parse(input), { rows: [], skipped: 6, pageNumber: null });
  assert.deepEqual(parse(null), { rows: [], skipped: 0, pageNumber: null });
});

test('arbitrary editor destinations and invalid IDs are rejected', () => {
  for (const source of [
    'javascript:alert(1)', 'abc', url.replace('https:', 'http:'),
    url.replace('.com', '.com.example'), url.replace('studio', 'user@studio'),
    url + '/more', '<a href="' + url + '">link</a>'
  ]) {
    assert.deepEqual(parse('2027-01-01\tTitle\t' + source), { rows: [], skipped: 1, pageNumber: null });
  }
});

test('unreliable or absent pagination metadata leaves the page number unset', () => {
  assert.equal(parse('201–205 of about 205').pageNumber, null);
  assert.equal(parse('Rows per page: 30\n52–81 of 200').pageNumber, null);
  assert.equal(parse('1–5 de 5').pageNumber, 1);
  assert.equal(parse('Linhas por página:\n50\n1.001–1.050 de cerca de 2.000').pageNumber, 21);
});

test('dates in descriptions and malformed rows cannot override a following valid upload', () => {
  const input = [
    '0:18', 'A look back', 'Jan 2, 2015', 'Scheduled', 'None', 'Apr 1, 2027', 'Scheduled',
    '9:12', 'Missing date', 'Jan 2, 2015', 'Scheduled', 'None', 'To be determined', 'Scheduled',
    '0:21', 'No visibility', 'Apr 1, 2027',
    '5:17', '2027', 'Scheduled', 'Apr 2, 2027', 'Scheduled',
    'Title only\tApr 3, 2027\tScheduled\t0\t0',
    '2027-01-01 1:2\tMissing minute digit',
    '2027-01-01 noon\tUnrecognized time',
    '2027-01-01\tNo ID\tabc\tExtra columns'
  ].join('\n');
  assert.deepEqual(parse(input), {
    pageNumber: null, skipped: 5,
    rows: [
      { title: 'A look back', date: '2027-04-01', time: null },
      { title: '2027', date: '2027-04-02', time: null },
      { title: 'Title only', date: '2027-04-03', time: null }
    ]
  });
});
