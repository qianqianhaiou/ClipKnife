const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transformText } = require('../scripts/build-regions.cjs');
const { readFacts } = require('../scripts/site-facts.cjs');
const { fixture, html, root } = require('./helpers/home-language-fixture.cjs');

const facts = readFacts();

function assertContact(f, edition) {
  const active = f.document.querySelectorAll('[data-home-contact]').filter(node => !node.hidden);
  assert.equal(active.length, 1, 'Exactly one contact block is visible');
  assert.equal(active[0].getAttribute('data-home-contact'), edition);
  const children = f.elements.filter(node => node.closest(`[data-home-contact="${edition}"]`) === active[0]);
  const links = children.filter(node => node.tagName === 'a');
  const destinations = links.map(link => link.getAttribute('href'));
  for (const link of links) {
    assert.equal(link.getAttribute('target'), '_blank');
    assert.match(link.getAttribute('rel'), /\bnoopener\b/);
    assert.match(link.getAttribute('rel'), /\bnoreferrer\b/);
    assert.ok(link.textContent.trim());
  }
  if (edition === 'global') {
    assert.deepEqual(destinations, ['https://discord.gg/wFZtnv9sY', 'https://x.com/qianqianhaiou']);
    assert.equal(children.filter(node => node.tagName === 'img').length, 0);
    assert.doesNotMatch(active[0].textContent, /WeChat|微信|二维码/);
    assert.match(active[0].textContent, /Discord/);
    assert.match(active[0].textContent, /@qianqianhaiou/);
  } else {
    assert.equal(links.length, 2);
    assert.equal(destinations[0], 'assets/wechat.jpg');
    assert.match(destinations[1], /^assets\/wechatgroup\d+\.jpg$/);
    const images = children.filter(node => node.tagName === 'img');
    assert.deepEqual(images.map(image => image.getAttribute('src')), destinations);
    const linkedGroup = fs.readFileSync(path.join(root, 'docs', destinations[1]));
    const currentGroup = fs.readFileSync(path.join(root, 'docs/assets/wechatgroup.jpg'));
    assert.ok(linkedGroup.equals(currentGroup), 'The dated group link must open the current QR image');
  }
}

for (const edition of ['global', 'cn']) {
  test(`${edition} build includes only its contact links, with or without JavaScript`, () => {
    const built = transformText(html, 'index.html', edition, facts, null);
    for (const runScripts of [false, true]) {
      const f = fixture({ htmlSource: built, runScripts });
      assert.equal(f.document.querySelectorAll('[data-home-contact]').length, 1);
      assertContact(f, edition);
    }
    assert.doesNotMatch(built, edition === 'global' ? /wechat|微信/ : /discord\.gg|x\.com\/qianqianhaiou/);
  });

  test(`${edition} shared-source preview selects contacts by domain, ignoring old preferences`, () => {
    const domain = edition === 'global' ? 'clipknife.net' : 'clipknife.cn';
    for (const host of [domain, 'www.' + domain]) {
      const f = fixture({ url: `https://${host}/`, readError: true, writeError: true });
      assertContact(f, edition);
      f.dispatchWindow('storage', { key: 'clipknife-home-language', newValue: edition === 'global' ? 'zh-CN' : 'en' });
      f.dispatchWindow('pageshow', { persisted: true });
      assertContact(f, edition);
    }
  });
}

test('shared-source no-script preview keeps domestic contact links usable', () => {
  assertContact(fixture({ runScripts: false }), 'cn');
});

test('domestic checkout offers the same existing WeChat QR as the homepage, including before scripts load', () => {
  const purchase = fs.readFileSync(path.join(root, 'docs/purchase/index.html'), 'utf8');
  for (const [relative, source] of [['index.html', html], ['purchase/index.html', purchase]]) {
    const cn = transformText(source, relative, 'cn', facts, null);
    const view = fixture({ htmlSource: cn, runScripts: false }).document;
    const offer = view.querySelectorAll('a[data-open-wechat]').find(link => link.closest('[class="contact-price"]'));
    assert.ok(offer, relative);
    const qr = offer.getAttribute('href');
    assert.equal(new URL(qr, 'https://clipknife.cn/' + relative).pathname, '/assets/wechat.jpg');
    assert.equal(offer.textContent, '联系右下角作者，交个朋友，66 元开通永久授权');
    const launchers = view.querySelectorAll('[class="wechat-launcher"]');
    assert.equal(launchers.length, 1, relative);
    assert.equal(launchers[0].textContent, '联系作者');
    assert.equal(launchers[0].getAttribute('aria-label'), '联系作者，查看微信二维码');
    assert.equal(launchers[0].getAttribute('href'), qr);
    assert.equal(launchers[0].getAttribute('data-open-wechat'), '');
    assert.equal((cn.match(/<script\b[^>]*data-wechat-widget/g) || []).length, 1);
    const global = transformText(source, relative, 'global', facts, null);
    assert.doesNotMatch(global, /data-open-wechat|data-wechat-widget|66 元开通永久授权/);
  }
});

test('static changelog and comparison pages offer the same labelled QR link without a script', () => {
  for (const route of ['changelog', 'compare/clipcatalog', 'compare/clipseek', 'compare/eagle', 'compare/focus', 'compare/seek']) {
    const relative = route + '/index.html';
    const source = fs.readFileSync(path.join(root, 'docs', relative), 'utf8');
    const cn = transformText(source, relative, 'cn', facts, null);
    const link = fixture({ htmlSource: cn, runScripts: false }).document.querySelector('[data-wechat-direct]');
    assert.ok(link, route);
    assert.equal(link.textContent, '联系作者');
    assert.equal(link.getAttribute('aria-label'), '联系作者，查看微信二维码');
    assert.equal(new URL(link.getAttribute('href'), 'https://clipknife.cn/' + relative).pathname, '/assets/wechat.jpg');
    assert.doesNotMatch(cn, /data-wechat-widget/);
    assert.doesNotMatch(transformText(source, relative, 'global', facts, null), /data-wechat-direct|联系作者/);
  }
});

test('the support launcher falls back to its QR image when modal dialogs are unavailable', () => {
  const vm = require('node:vm');
  const original = fs.readFileSync(path.join(root, 'docs/assets/wechat-support.js'), 'utf8');
  const links = [];
  const document = {
    currentScript: { src: 'https://clipknife.cn/assets/wechat-support.js?v=1' },
    documentElement: { dataset: { edition: 'cn' } },
    body: { append: element => links.push(element) },
    querySelector: selector => selector === '.wechat-launcher' ? links[0] : { rel: 'stylesheet' },
    createElement: tag => ({ tag, setAttribute(name, value) { this[name] = value; } }),
  };
  const window = { location: new URL('https://clipknife.cn/purchase/') };
  vm.runInNewContext(original, { document, window, URL });
  assert.equal(links.length, 1);
  assert.equal(links[0].textContent, '联系作者');
  assert.equal(links[0]['aria-label'], '联系作者，查看微信二维码');
  assert.equal(links[0]['aria-haspopup'], undefined);
  assert.equal(links[0].href, 'https://clipknife.cn/assets/wechat.jpg');
  // Pages that already provide the launcher in HTML enhance that same link.
  vm.runInNewContext(original, { document, window, URL });
  assert.equal(links.length, 1);
  document.documentElement.dataset.edition = 'global';
  vm.runInNewContext(original, { document, window, URL });
  assert.equal(links.length, 1);
});

test('the price link and author card each supply their own focus return target to the native dialog', () => {
  const { document } = fixture({ runScripts: false });
  const links = document.querySelectorAll('a[data-open-wechat]');
  assert.equal(links.length, 2);
  let focused, openedFrom;
  for (const link of links) link.focus = () => { focused = link; };

  const controls = { img: { hasAttribute: () => false }, a: { setAttribute() {} }, button: new EventTarget() };
  const dialog = Object.assign(new EventTarget(), {
    setAttribute() {},
    querySelector: tag => controls[tag],
    showModal() { this.open = true; openedFrom = focused; },
  });
  const window = { location: new URL('https://clipknife.cn/') };
  const widgetDocument = {
    ...document,
    body: { append: element => assert.equal(element, dialog) },
    currentScript: { src: 'https://clipknife.cn/assets/wechat-support.js' },
    querySelector: selector => selector === '.wechat-launcher' ? links[1] : { rel: 'stylesheet' },
    createElement: tag => { assert.equal(tag, 'dialog'); return dialog; },
  };
  const script = fs.readFileSync(path.join(root, 'docs/assets/wechat-support.js'), 'utf8');
  require('node:vm').runInNewContext(script, { document: widgetDocument, window, URL });
  for (const link of links) {
    focused = null;
    dialog.open = false;
    const click = new Event('click', { cancelable: true });
    for (const handle of link.listeners.get('click')) handle(click);
    assert.ok(click.defaultPrevented);
    assert.equal(openedFrom, link);
  }
});
