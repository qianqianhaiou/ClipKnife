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
    const link = cn.match(/<a data-open-wechat href="([^"]+)">([\s\S]*?)<\/a>/);
    assert.ok(link);
    assert.equal(new URL(link[1], 'https://clipknife.cn/' + relative).pathname, '/assets/wechat.jpg');
    assert.equal(link[2].replace(/<[^>]+>/g, ''), '加客服微信，66 元开通永久授权');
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
    assert.equal(link.textContent, '微信客服');
    assert.equal(link.getAttribute('aria-label'), '打开微信客服二维码');
    assert.equal(new URL(link.getAttribute('href'), 'https://clipknife.cn/' + relative).pathname, '/assets/wechat.jpg');
    assert.doesNotMatch(cn, /data-wechat-widget/);
    assert.doesNotMatch(transformText(source, relative, 'global', facts, null), /data-wechat-direct|微信客服/);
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
    querySelector: () => ({ rel: 'stylesheet' }),
    createElement: tag => ({ tag, setAttribute(name, value) { this[name] = value; } }),
  };
  const window = { location: new URL('https://clipknife.cn/purchase/') };
  vm.runInNewContext(original, { document, window, URL });
  assert.equal(links.length, 1);
  assert.equal(links[0].textContent, '微信客服');
  assert.equal(links[0]['aria-label'], '打开微信客服二维码');
  assert.equal(links[0]['aria-haspopup'], undefined);
  assert.equal(links[0].href, 'https://clipknife.cn/assets/wechat.jpg');
  document.documentElement.dataset.edition = 'global';
  vm.runInNewContext(original, { document, window, URL });
  assert.equal(links.length, 1);
});
