const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const { fixture: languageFixture } = require('./helpers/home-language-fixture.cjs');
const script = fs.readFileSync(path.join(__dirname, '../docs/assets/demo-host.js'), 'utf8');

function fixture({ wide = true, observer = true, local = false, i18n, documentElement = { lang: "zh-CN" } } = {}) {
  const timers = new Map();
  let timerId = 0;
  const events = new Map();
  const documentEvents = new Map();
  function element() {
    const listeners = new Map();
    const attributes = new Map();
    return { listeners, attributes, disabled: false, textContent: '',
      addEventListener: (name, callback) => listeners.set(name, callback),
      setAttribute: (name, value) => attributes.set(name, value),
      removeAttribute: name => attributes.delete(name) };
  }
  const host = element(), live = element(), start = element(), message = element();
  const frames = [];
  const sent = [];
  const link = element(); link.getAttribute = name => link.attributes.get(name); link.setAttribute("href", "demo/index.html#start");
  live.appendChild = frame => frames.push(frame);
  const media = { matches: wide, addEventListener: (_, callback) => { media.change = callback; } };
  const intersection = { active: false };
  class IntersectionObserver {
    constructor(callback) { intersection.emit = callback; }
    observe() { intersection.active = true; }
    disconnect() { intersection.active = false; }
  }
  const window = { location: { href: local ? 'file:///site/index.html' : 'https://clipknife.test/project/', origin: local ? 'null' : 'https://clipknife.test', protocol: local ? 'file:' : 'https:' }, matchMedia: () => media,
    ClipKnifeHomeI18n: i18n,
    addEventListener: (name, callback) => events.set(name, callback),
    setTimeout: callback => { timers.set(++timerId, callback); return timerId; },
    clearTimeout: id => timers.delete(id), ...(observer ? { IntersectionObserver } : {}) };
  const document = {
    documentElement, querySelectorAll: () => [link],
    addEventListener: (name, callback) => documentEvents.set(name, callback),
    querySelector: selector => ({ '[data-demo-host]': host, '[data-demo-live]': live, '[data-demo-start]': start, '[data-demo-message]': message })[selector],
    createElement: () => {
      const frame = { ...element(), contentWindow: { postMessage: (data, target) => sent.push({ data, target }) }, remove() { frames.splice(frames.indexOf(frame), 1); } };
      return frame;
    },
  };
  vm.runInNewContext(script, { window, document, IntersectionObserver, URL });
  return { host, start, message, frames, sent, link, documentElement, media, intersection, timers,
    languageChanged: () => documentEvents.get('clipknife:languagechange')(),
    enter: () => intersection.emit([{ isIntersecting: true }]),
    click: () => start.listeners.get('click')(),
    emit: (name, event) => events.get(name)(event),
    ready: overrides => events.get('message')({ origin: window.location.origin, source: frames[0]?.contentWindow, data: { type: 'clipknife-demo-ready' }, ...overrides }) };
}

test('demo iframe loads lazily once and accepts only its own ready message', () => {
  const f = fixture();
  assert.equal(f.frames.length, 0);
  f.enter(); f.enter(); f.click();
  assert.equal(f.frames.length, 1);
  assert.equal(f.frames[0].src, 'demo/index.html?embed=1&lang=zh-CN');
  f.ready({ origin: 'https://foreign.test' });
  f.ready({ origin: 'null' });
  f.ready({ source: {} });
  f.ready({ data: { type: 'unrelated' } });
  assert.equal(f.host.attributes.has('data-ready'), false);
  f.ready();
  assert.equal(f.host.attributes.get('data-ready'), 'true');
  assert.equal(f.timers.size, 0);
});

for (const [host, english] of [['clipknife.net', true], ['clipknife.cn', false]]) {
  test(host + ' keeps demo loading and retry messages in its fixed language', () => {
    const language = languageFixture({ url: 'https://' + host + '/' });
    const locale = english ? 'en' : 'zh-CN';
    const f = fixture({ i18n: language.window.ClipKnifeHomeI18n, documentElement: language.document.documentElement });
    f.click();
    const frame = f.frames[0];
    const timeout = [...f.timers.keys()][0];
    assert.match(f.message.textContent, english ? /Preparing/ : /正在准备/);
    assert.match(frame.title, english ? /Interactive ClipKnife demo:/ : /素刀可交互示例/);
    assert.equal(frame.src, 'demo/index.html?embed=1&lang=' + locale);
    assert.equal(f.link.getAttribute('href'), 'demo/index.html?lang=' + locale + '#start');
    language.storage.set('clipknife-home-language', english ? 'zh-CN' : 'en');
    language.dispatchWindow('storage', { key: 'clipknife-home-language' });
    f.languageChanged();
    assert.match(f.message.textContent, english ? /Preparing/ : /正在准备/);
    assert.equal(f.frames[0], frame);
    assert.equal(f.sent.at(-1).data.language, locale);
    assert.equal(f.sent.at(-1).target, 'https://clipknife.test');
    assert.equal([...f.timers.keys()][0], timeout);
    [...f.timers.values()][0]();
    f.languageChanged();
    assert.match(f.start.textContent, english ? /Reload demo/ : /重新加载/);
    assert.match(f.message.textContent, english ? /could not load/ : /暂未加载成功/);
    f.click();
    assert.match(f.message.textContent, english ? /Preparing/ : /正在准备/);
    assert.match(f.start.textContent, english ? /Start demo/ : /开始体验/);
    f.ready();
    f.languageChanged();
    assert.equal(f.host.attributes.get('data-ready'), 'true');
    assert.equal(f.frames.length, 1);
    assert.equal(f.timers.size, 0);
  });
}

test('file preview accepts opaque origin only from the current demo frame', () => {
  const f = fixture({ local: true }); f.enter();
  f.ready({ origin: 'https://foreign.test' });
  f.ready({ origin: 'null', source: {} });
  assert.equal(f.host.attributes.has('data-ready'), false);
  const oldFrame = f.frames[0].contentWindow;
  [...f.timers.values()][0](); f.click();
  f.ready({ source: oldFrame });
  assert.equal(f.host.attributes.has('data-ready'), false);
  f.ready();
  assert.equal(f.host.attributes.get('data-ready'), 'true');
  assert.equal(f.timers.size, 0);
});

test('mobile never creates a runtime iframe, including clicks and visibility changes', () => {
  const f = fixture({ wide: false });
  f.enter(); f.click();
  assert.equal(f.frames.length, 0);
  f.media.matches = true; f.media.change();
  assert.equal(f.frames.length, 1);
  f.ready();
  f.media.matches = false; f.media.change();
  assert.equal(f.frames.length, 0);
  assert.equal(f.timers.size, 0);
  assert.equal(f.host.attributes.has('data-ready'), false);
  f.media.matches = true; f.media.change();
  assert.equal(f.frames.length, 1);
});

test('timeout removes the failed iframe and provides a working retry', () => {
  const f = fixture(); f.enter();
  [...f.timers.values()][0]();
  assert.equal(f.frames.length, 0);
  assert.equal(f.start.disabled, false);
  assert.match(f.message.textContent, /重试/);
  f.click(); f.ready();
  assert.equal(f.host.attributes.get('data-ready'), 'true');
});

test('iframe error follows the same recoverable path', () => {
  const f = fixture(); f.click();
  f.frames[0].listeners.get('error')();
  assert.equal(f.frames.length, 0);
  assert.equal(f.timers.size, 0);
  f.click(); assert.equal(f.frames.length, 1);
});

test('manual start works without IntersectionObserver', () => {
  const f = fixture({ observer: false });
  f.click(); f.ready();
  assert.equal(f.host.attributes.get('data-ready'), 'true');
});

test('history restoration resumes observation and the unfinished load timeout', () => {
  const f = fixture(); f.enter();
  f.emit('pagehide', {});
  assert.equal(f.intersection.active, false);
  assert.equal(f.timers.size, 0);
  f.emit('pageshow', { persisted: true });
  assert.equal(f.intersection.active, true);
  assert.equal(f.timers.size, 1);
  f.ready();
  f.emit('pagehide', {}); f.emit('pageshow', { persisted: true });
  assert.equal(f.timers.size, 0);
  assert.equal(f.frames.length, 1);
});

test("readiness sends the latest language, including local-file and bfcache previews", () => {
  const f = fixture({ local: true }); f.click();
  f.documentElement.lang = "en"; f.languageChanged(); f.ready();
  assert.equal(f.sent.at(-1).data.language, "en");
  assert.equal(f.sent.at(-1).data.type, "clipknife-demo-language");
  assert.equal(f.sent.at(-1).target, "*");
  const frame = f.frames[0];
  f.documentElement.lang = "zh-CN"; f.emit("pageshow", { persisted: true });
  assert.equal(f.sent.at(-1).data.language, "zh-CN");
  assert.equal(f.frames[0], frame);
});
