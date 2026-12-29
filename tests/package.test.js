const test = require('node:test');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync} = require('node:fs');
const {tmpdir} = require('node:os');
const {join} = require('node:path');
const {unzipSync, zipSync} = require('fflate');
const {packageExtension} = require('../scripts/package.mjs');

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(),'tube-agenda-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  cpSync(join(__dirname,'../extension'),join(root,'extension'),{recursive:true});
  return root;
}

test('packaged version is deterministic, leaves source intact and verifies without rebuilding', t=>{
  const root = fixture(t);
  const dist = join(root,'dist');
  const source = join(root,'extension','manifest.json');
  const original = readFileSync(source,'utf8');
  const version = '42.9.11';
  assert.equal(packageExtension({root}),`tube-agenda-${JSON.parse(original).version}.zip`);
  const name = packageExtension({root,version});
  assert.equal(name,`tube-agenda-${version}.zip`);
  const path = join(dist,name);
  const zip = readFileSync(path);
  packageExtension({root,version});
  assert.deepEqual(readFileSync(path),zip);
  assert.equal(readFileSync(source,'utf8'),original);
  writeFileSync(join(dist,'unpacked','manifest.json'),'stale');
  packageExtension({root,version,verify:true});
  assert.equal(JSON.parse(readFileSync(join(dist,'unpacked','manifest.json'),'utf8')).version,version);
  writeFileSync(path,'damaged archive');
  assert.throws(()=>packageExtension({root,version,verify:true}),/SHA256SUMS mismatch/);
  assert.equal(readFileSync(path,'utf8'),'damaged archive');
});

test('reject unexpected files, secrets, expanded permissions and invalid versions', t=>{
  const root = fixture(t);
  const extra = join(root,'extension','.env');
  const build = () => packageExtension({root});
  assert.throws(()=>packageExtension({root,version:'../bad'}),/plain extension version/);
  writeFileSync(extra,'test');
  assert.throws(build,/Unexpected or missing/);
  rmSync(extra);
  const path = join(root,'extension','manifest.json');
  const manifest = JSON.parse(readFileSync(path,'utf8'));
  manifest.permissions.push('tabs');
  writeFileSync(path,JSON.stringify(manifest));
  assert.throws(build,/Unexpected manifest/);
  writeFileSync(join(root,'extension','background.js'),'-----BEGIN PRIVATE KEY-----');
  assert.throws(build,/Possible secret/);
});

test('a matching checksum cannot hide archive drift, wrong versions or extra entries', t=>{
  const root = fixture(t);
  const version = '42.9.11';
  const name = packageExtension({root,version});
  const path = join(root,'dist',name);
  const bytes = readFileSync(path);
  for (const file of ['manifest.json','content.js','extra.js']) {
    const data = unzipSync(bytes);
    data[file] = file === 'manifest.json'
      ? Buffer.from(Buffer.from(data[file]).toString().replace(version,'42.9.12'))
      : Buffer.from('changed');
    const zip = zipSync(data);
    writeFileSync(path,zip);
    const hash = createHash('sha256').update(zip).digest('hex');
    writeFileSync(join(root,'dist','SHA256SUMS'),hash + '  ' + name + '\n');
    assert.throws(()=>packageExtension({root,version,verify:true}),/Archive .* mismatch|Unexpected or duplicate/);
  }
});
