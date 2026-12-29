const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync, readdirSync} = require('node:fs');
const vm = require('node:vm');
const manifest = require('../extension/manifest.json');
const source = name => readFileSync(require.resolve('../extension/' + name), 'utf8');

test('storage is the only permission and imports have no website or network access', () => {
  assert.equal(manifest.manifest_version,3);
  assert.deepEqual(manifest.permissions,['storage']);
  for (const key of ['content_scripts','host_permissions','optional_permissions',
    'optional_host_permissions','web_accessible_resources','externally_connectable']) {
    assert.equal(manifest[key],undefined);
  }
  const policy = manifest.content_security_policy.extension_pages;
  for (const rule of ["default-src 'none'", "connect-src 'none'", "script-src 'self'", "img-src 'self' blob:", "frame-src 'none'"]) {
    assert.ok(policy.split('; ').includes(rule));
  }
  const scripts = readdirSync(require('node:path').join(__dirname,'../extension')).filter(file=>file.endsWith('.js'));
  for (const file of scripts) {
    assert.doesNotMatch(source(file),/\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon|innerHTML|clipboardData|execCommand)\b|navigator\.clipboard|chrome\.(?:scripting|webRequest)/);
    if (file !== manifest.background.service_worker) assert.ok(source('calendar.html').includes('src="'+file+'"'));
  }
});

function launch() {
  const url = 'chrome-extension://test/calendar.html';
  const calls = [];
  const listeners = {};
  const record = key => (...args)=>{ calls.push([key,...args]); };
  const chrome = {
    tabs:{create:record('create'),update:record('activate')},
    windows:{update:record('focus')},
    storage:{local:{remove:record('remove')}},
    runtime:{
      getURL:path=>'chrome-extension://test/'+path,
      getContexts:async filter=>{ record('contexts')(filter); return []; },
      onInstalled:{addListener:fn=>{ listeners.install=fn; }}
    },
    action:{onClicked:{addListener:fn=>{ listeners.click=fn; }}}
  };
  vm.runInNewContext(source('background.js'), {chrome,console});
  return {chrome,calls,listeners,url};
}

test('installation does not open a tab or treat the legacy toggle as consent', async () => {
  const {calls,listeners} = launch();
  await listeners.install();
  assert.deepEqual(calls,[['remove','enabled']]);
});

test('toolbar focuses only the extension calendar or opens a new local tab', async () => {
  const {calls,listeners,chrome,url} = launch();
  await listeners.click();
  assert.deepEqual(JSON.parse(JSON.stringify(calls)),[
    ['contexts',{contextTypes:['TAB'],documentUrls:[url]}],['create',{url}]
  ]);
  calls.length = 0;
  chrome.runtime.getContexts = async ()=>[{tabId:5,windowId:7}];
  await listeners.click();
  assert.deepEqual(JSON.parse(JSON.stringify(calls)),[['activate',5,{active:true}],['focus',7,{focused:true}]]);
  delete chrome.runtime.getContexts;
  await listeners.click();
  assert.equal(calls.at(-1)[1].url,url);
});
