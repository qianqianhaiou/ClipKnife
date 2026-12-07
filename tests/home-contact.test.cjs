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
