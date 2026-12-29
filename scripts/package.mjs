import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {unzipSync, zipSync} from 'fflate';

const scripts = ['schedule.js', 'pages.js', 'import.js', 'calendar.js', 'app.js'];
const icons = Object.fromEntries([16, 32, 48, 128].map(size => [size, `icons/${size}.png`]));
const files = ['manifest.json', 'background.js', ...scripts, 'calendar.html', 'calendar.css', ...Object.values(icons)].sort();
const secret = /-----BEGIN [\w ]*PRIVATE KEY-----|\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[\w]{40,}|AIza[\w-]{35})\b/;

function checkVersion(version) {
  assert(typeof version === 'string' && /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/.test(version)
    && version !== '0.0.0' && version.split('.').every(n => Number(n) <= 65535),
  'Expected a plain extension version such as 0.3.0');
}

function sourceFiles(dir, requested) {
  // Do not silently distribute new files, hidden files, or symlink targets.
  assert(lstatSync(dir).isDirectory(), 'Expected an extension directory');
  const iconsDir = join(dir,'icons');
  assert(lstatSync(iconsDir).isDirectory(), 'Expected an icons directory');
  const entries = [...readdirSync(dir), ...readdirSync(iconsDir).map(name=>'icons/'+name)];
  assert(isDeepStrictEqual(entries.sort(), [...files, 'icons'].sort()), 'Unexpected or missing extension files');
  const data = {};
  for (const name of files) {
    const path = join(dir,name);
    assert(lstatSync(path).isFile(), `Expected a regular file: ${name}`);
    const bytes = readFileSync(path);
    assert(bytes.length, `Empty extension file: ${name}`);
    if (!name.endsWith('.png')) assert(!secret.test(bytes.toString()), `Possible secret in ${name}`);
    data[name] = bytes;
  }
  const manifest = JSON.parse(data['manifest.json'].toString());
  checkVersion(manifest.version);
  assert(isDeepStrictEqual(manifest, {
    manifest_version:3, name:'TubeAgenda', version:manifest.version, description:manifest.description,
    permissions:['storage'], icons, background:{service_worker:'background.js'},
    action:{default_title:manifest.action?.default_title,default_icon:icons},
    content_security_policy:{extension_pages:"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob:; object-src 'none'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'; frame-ancestors 'none'"}
  }), 'Unexpected manifest permissions or extension configuration');
  const version = requested ?? manifest.version;
  checkVersion(version);
  if (version !== manifest.version) {
    data['manifest.json'] = Buffer.from(JSON.stringify({...manifest,version},null,2) + '\n');
  }
  return {version,data};
}

const checksum = (bytes,name) => createHash('sha256').update(bytes).digest('hex') + '  ' + name + '\n';

export function packageExtension({root = resolve(import.meta.dirname,'..'), version:requested, verify = false} = {}) {
  const {version,data} = sourceFiles(join(root,'extension'), requested);
  const dist = join(root,'dist');
  const name = `tube-agenda-${version}.zip`;
  const path = join(dist,name);
  const sums = join(dist,'SHA256SUMS');
  if (!verify) mkdirSync(dist,{recursive:true});
  assert(lstatSync(dist).isDirectory(), 'Expected a dist directory');
  for (const file of [path,sums]) {
    const stat = lstatSync(file,{throwIfNoEntry:false});
    assert(!stat || stat.isFile(), 'Expected regular package artifacts');
  }
  if (!verify) {
    // ZIP timestamps are local wall-clock values. Use sorted paths and a fixed date.
    const archive = zipSync(data,{level:9,mtime:new Date(2000,0,1)});
    writeFileSync(path,archive);
    writeFileSync(sums,checksum(archive,name));
  }

  // Always verify the bytes on disk. Never recreate the archive in verification mode.
  const archive = readFileSync(path);
  assert.equal(readFileSync(sums,'utf8'),checksum(archive,name),'SHA256SUMS mismatch');
  const seen = new Set();
  const unpacked = unzipSync(archive, {filter(entry) {
    assert(files.includes(entry.name) && !seen.has(entry.name),'Unexpected or duplicate archive entry');
    seen.add(entry.name);
    assert.equal(entry.originalSize,data[entry.name].length,`Archive size mismatch: ${entry.name}`);
    return true;
  }});
  for (const name of files) {
    assert(seen.has(name) && data[name].equals(unpacked[name]),`Archive content mismatch: ${name}`);
  }
  const target = join(dist,'unpacked');
  rmSync(target,{recursive:true,force:true});
  mkdirSync(join(target,'icons'),{recursive:true});
  for (const name of files) writeFileSync(join(target,name),unpacked[name]);
  return name;
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const verify = args[0] === '--verify';
  assert(verify ? args.length === 2 : args.length <= 1,
    'Usage: node scripts/package.mjs [version] or node scripts/package.mjs --verify <version>');
  const name = packageExtension({verify,version:args.at(-1)});
  console.log(`Verified dist/${name} and extracted dist/unpacked/`);
}
