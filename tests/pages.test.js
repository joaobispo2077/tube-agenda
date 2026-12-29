const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const vm = require('node:vm');
const source = readFileSync(require.resolve('../extension/pages.js'), 'utf8');

// Both Jan 31 and Jan 1 straddle pages. Dates before January are published.
const dates = [
  ['2027-03-22', '2027-03-10', '2027-03-01'],
  ['2027-02-25', '2027-02-14', '2027-02-01'],
  ['2027-02-01', '2027-01-31', '2027-01-31'],
  ['2027-01-31', '2027-01-15', '2027-01-01'],
  ['2027-01-01', '2026-12-31', '2026-12-25'],
  ['2026-12-20', '2026-12-03', '2026-12-01'],
  ['2026-11-30', '2026-11-20', '2026-11-16']
];

async function scan({rows = dates, origin = 3, order = 'descending', month = '2027-01', covered}, first, last) {
  let index = origin, now = 0;
  const path = [origin];
  const context = {key:'short',filtered:false};
  const list = {isConnected:true,querySelector:()=>null,
    parentElement:{querySelector:selector=>selector === '#navigate-after' ? {} : null}};
  const control = offset => rows[index + offset] ? {click() {
    index += offset;
    path.push(index);
  }} : null;
  const env = {
    AbortSignal, DOMException, performance:{now:()=>now},
    setTimeout(fn,ms) { now += ms; fn(); },
    TubeStudio:{
      context:()=>context,
      navigation:()=>({previous:control(-1),next:control(1)}),
      read() {
        const start = index * 3 + 1, end = start + 2;
        const items = rows[index].map((date,i) => date === 'draft' ? {removed:true,draft:true} : ({
          id:'video' + (start+i),date,removed:!!date && date < '2027-01-01'
        }));
        return {page:start+':'+end,start,end,pageSize:3,total:rows.length*3,
          ids:items.map(item=>item.id).join(','),items,order,skipped:0,
          approximate:false,mismatch:false,complete:false};
      }
    }
  };
  vm.runInNewContext(source,env);
  const pager = env.TubePages.session(list,context,new AbortController().signal);
  const result = await pager.scan(()=>{},month);
  const full = first === 0 && last === rows.length-1;
  assert.equal(index,origin,'restore the creator’s starting page');
  assert.deepEqual([Math.min(...path), Math.max(...path)], [first,last], 'avoid unrelated pages');
  assert.equal(path.length-1,2*(last-first),'one round trip without redundant page turns');
  assert.equal(result.full,full);
  assert.equal(result.months.has(month),!full);
  if (covered) assert.deepEqual([...result.months].sort(),covered);
  return [...result.pages.values()].flatMap(page=>page.items)
    .filter(item=>!item.removed && item.date?.startsWith(month+'-'));
}

test('descending scan includes split dates in both directions and stops at published rows', async () => {
  const items = await scan({},2,4);
  assert.deepEqual(items.map(item=>item.date).sort(), [
    '2027-01-01','2027-01-01','2027-01-15','2027-01-31','2027-01-31','2027-01-31'
  ]);
});

test('an earlier or later month needs only one direction from the starting page', async () => {
  assert.equal((await scan({origin:1},1,4)).length,6);
  assert.equal((await scan({origin:5},2,5)).length,6);
});

test('a scan also verifies intervening months but excludes the unfinished edge', async () => {
  await scan({origin:0, covered:['2027-01','2027-02','2027-03']},0,4);
});

test('empty months stop at a date gap or at the relevant end of the list', async () => {
  const rows = [dates[0],dates[1],['2027-02-01','2026-12-31','2026-12-25'],dates[5],dates[6]];
  assert.equal((await scan({rows,origin:2},2,2)).length,0);
  assert.equal((await scan({month:'2027-04'},0,3)).length,0);
  assert.equal((await scan({month:'2026-10'},3,6)).length,0);
});

test('ascending list honors the same inclusive month boundaries', async () => {
  const rows = dates.map(page=>page.slice().reverse()).reverse();
  assert.equal((await scan({rows,order:'ascending'},2,4)).length,6);
});

test('unknown order or unreadable dates require a full scan', async () => {
  assert.equal((await scan({order:null},0,6)).length,6);
  const rows = dates.slice();
  rows[3] = ['2027-01-31',null,'2027-01-01'];
  assert.equal((await scan({rows},0,6)).length,5);
});

test('undated drafts do not hide month boundaries or add calendar entries', async () => {
  const rows = dates.slice();
  rows[2] = ['draft','2027-02-01','2027-01-31'];
  rows[3] = ['2027-01-31','draft','2027-01-01'];
  rows[4] = ['2027-01-01','2026-12-31','draft'];
  const items = await scan({rows,covered:['2027-01']},2,4);
  assert.equal(items.length,4);
  const ascending = rows.map(page=>page.slice().reverse()).reverse();
  assert.equal((await scan({rows:ascending,order:'ascending',covered:['2027-01']},2,4)).length,4);
});

test('a page of only drafts cannot establish a date boundary', async () => {
  const rows = dates.slice();
  rows[3] = ['draft','draft','draft'];
  assert.equal((await scan({rows},0,6)).length,3);
});

test('a later date out of order reopens the side previously considered complete', async () => {
  const rows = dates.slice();
  rows[3] = ['2027-02-10','2027-01-15','2027-01-01'];
  assert.equal((await scan({rows,origin:2},0,6)).length,5);
});
