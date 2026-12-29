const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const vm = require('node:vm');
const manifest = require('../extension/manifest.json');
const source = name => readFileSync(require.resolve('../extension/' + name), 'utf8');

test('the extension is confined to Studio and uses only local storage', () => {
  assert.equal(manifest.manifest_version,3);
  assert.deepEqual(manifest.permissions,['storage']);
  assert.equal(manifest.host_permissions,undefined);
  assert.equal(manifest.action.default_popup,undefined);
  assert.equal(manifest.content_scripts.length,1);
  const [script] = manifest.content_scripts;
  assert.deepEqual(script.matches,['https://studio.youtube.com/*']);
  assert.equal(script.all_frames,false);
  for (const file of [...script.js,...script.css,...Object.values(manifest.icons)]) {
    assert.ok(source(file).length);
  }
});

test('repeated toolbar clicks serialize and restore the saved preference', async () => {
  const value = {};
  let badge, start, click;
  const chrome = {
    storage: {local:{
      get: async defaults => ({...defaults,...value}),
      set: async data => Object.assign(value,data)
    }},
    action: {
      onClicked: {addListener: fn => click = fn},
      setTitle() {}, setBadgeBackgroundColor() {},
      setBadgeText: ({text}) => badge = text
    },
    runtime: {onStartup:{addListener: fn => start = fn},onInstalled:{addListener() {}}}
  };
  vm.runInNewContext(source('background.js'),{chrome});
  await start();
  assert.equal(badge,'');
  await click();
  assert.deepEqual(value,{enabled:false});
  await Promise.all([click(),click()]);
  await start();
  assert.equal(badge,'OFF');
  await click();
  assert.deepEqual(value,{enabled:true});
});

const origin = 'https://studio.youtube.com';
const ctx = {URL,location:new URL(origin + '/channel/UCexample/videos/short?filter=%5B%5D')};
vm.runInNewContext(source('studio.js'),ctx);
test('limit routes to supported lists, keeping channel and filters distinct', () => {
  const first = ctx.TubeStudio.context();
  assert.equal(first.label,'Shorts');
  assert.equal(first.filtered,false);
  ctx.location.search = '?filter=scheduled';
  assert.notEqual(ctx.TubeStudio.context().key,first.key);
  assert.equal(ctx.TubeStudio.context().filtered,true);
  ctx.location.pathname = '/channel/UCexample/videos/upload';
  assert.equal(ctx.TubeStudio.context().label,'Videos');
  for (const path of ['/channel/UCexample/videos/live','/video/abcdefgh123/edit','/channel/UCexample']) {
    ctx.location.pathname = path;
    assert.equal(ctx.TubeStudio.context(),null);
  }
});
test('only canonical Studio editor destinations can be opened', () => {
  const path = '/video/abc-DEF_123/edit';
  const {editor} = ctx.TubeStudio;
  assert.equal(editor(path + '?feature=studio').url,origin + path);
  for (const href of ['javascript:alert(1)','https://example.com' + path,'//example.com' + path,
    'https://studio.youtube.com.example.com' + path,'/video/no/edit',path + '/other']) {
    assert.equal(editor(href),null);
  }
});

test('thumbnails retain signed Studio URLs and reject stale or unrelated images', () => {
  const {thumbnailURL} = ctx.TubeStudio;
  const id = 'abc-DEF_123';
  const path = '/vi/' + id + '/mqdefault.jpg?example=one%2Btwo&v=2';
  for (const url of ['https://i9.ytimg.com' + path, 'https://i.ytimg.com/vi_webp/' + id + '/mqdefault.webp']) {
    assert.equal(thumbnailURL(url,id),url);
    assert.equal(thumbnailURL(url,'otherVid123'),null);
  }
  for (const src of [null,'data:image/png;base64,AA==','https://i.ytimg.com/avatar.jpg',
    'http://i.ytimg.com' + path,'https://i.ytimg.com.example.com' + path,
    'https://example.com@i.ytimg.com' + path,'https://i.ytimg.com:8080' + path]) {
    assert.equal(thumbnailURL(src,id),null);
  }
});
