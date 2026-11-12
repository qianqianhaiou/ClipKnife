const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { fixture, html, root } = require('./helpers/home-language-fixture.cjs');
const key = 'clipknife-home-language';

test('homepage picks up checkout language changes across tabs and back navigation', () => {
  const f = fixture();
  f.storage.set(key, 'en'); f.dispatchWindow('storage', { key });
  assert.equal(f.document.documentElement.lang, 'en');
  const policyLinks = f.document.querySelectorAll('[data-policy-link]');
  assert.equal(policyLinks.length, 2);
  assert.ok(policyLinks.every(node => /\/(terms|refund)\/en\/$/.test(new URL(node.getAttribute('href'), 'https://clipknife.cn/').pathname)));
  f.storage.set(key, 'zh-CN'); f.dispatchWindow('pageshow', { persisted: true });
  assert.equal(f.document.documentElement.lang, 'zh-CN');
  assert.ok(policyLinks.every(node => /\/(terms|refund)\/$/.test(new URL(node.getAttribute('href'), 'https://clipknife.cn/').pathname)));
  f.selectLanguage('en'); f.selectLanguage('en');
  assert.ok(policyLinks.every(node => /\/(terms|refund)\/en\/$/.test(new URL(node.getAttribute('href'), 'https://clipknife.cn/').pathname)));
});

test('homepage defaults to Chinese and exposes synchronized, native language buttons', () => {
  const f = fixture();
  assert.equal(f.document.documentElement.lang, 'zh-CN');
  assert.equal(f.document.querySelector('title').textContent, '素刀 — 本地素材管理与自然语言检索工具');
  assert.equal(f.storage.size, 0, 'default display must not write a preference');
  const controls = f.document.querySelectorAll('[data-home-language-switch]');
  assert.equal(controls.length, 2);
  assert.ok(controls.every(control => !control.hidden && control.getAttribute('role') === 'group'));
  for (const button of f.document.querySelectorAll('[data-home-language]')) {
    assert.equal(button.tagName, 'button');
    assert.equal(button.getAttribute('type'), 'button');
    assert.ok(button.getAttribute('aria-label'));
    assert.equal(button.getAttribute('aria-pressed'), String(button.dataset.homeLanguage === 'zh-CN'));
  }
});

test('switching translates every homepage text and accessibility label and updates metadata', () => {
  const f = fixture();
  f.selectLanguage('en');
  assert.equal(f.document.documentElement.lang, 'en');
  assert.match(f.document.getElementById('heroTitle').textContent, /Describe it\. Find the shot\./);
  for (const node of f.texts) {
    if (node.parentElement.closest('script, style, noscript, [data-home-language-switch]')) continue;
    assert.doesNotMatch(node.nodeValue, /[\u3400-\u9fff]/u, 'Untranslated homepage text: ' + node.nodeValue.trim());
  }
  for (const node of f.elements) {
    if (node.closest('[data-home-language-switch]')) continue;
    for (const name of ['alt', 'aria-label', 'title', 'data-title', 'data-description', 'content']) {
      assert.doesNotMatch(node.getAttribute(name) || '', /[\u3400-\u9fff]/u, 'Untranslated ' + name + ': ' + node.getAttribute(name));
    }
  }
  assert.match(f.document.getElementById('downloadModalTitle').textContent, /offline package/);
  assert.match(f.document.querySelector('title').textContent, /^ClipKnife/);
  assert.equal(f.document.querySelector('meta[property="og:locale"]').getAttribute('content'), 'en_US');
  assert.equal(f.document.querySelector('meta[property="og:title"]').getAttribute('content'), f.document.querySelector('title').textContent);
  const schema = JSON.parse(f.document.querySelector('script[type="application/ld+json"]').textContent);
  assert.equal(schema.inLanguage, 'en');
  assert.equal(schema.name, 'ClipKnife');
  assert.equal(schema.description, f.document.querySelector('meta[name="description"]').getAttribute('content'));
  assert.match(schema.description, /speech search requires transcription/);
  assert.match(f.document.getElementById('faq').textContent, /unencrypted HTTP/);
  assert.match(f.document.getElementById('faq').textContent, /license remains valid/);
});

test('purchase pricing follows the selected language while the current beta offer remains free', () => {
  const f = fixture();
  const assertPricing = (page, amount, currency, otherAmount) => {
    for (const selector of ['[class="hero-pricing"]', '[id="pricing"]', '[id="faq"]', '[class="home-release-note"]']) {
      const content = page.document.querySelector(selector).textContent;
      assert.ok(content.includes(amount), `Missing ${currency} price in ${selector}`);
      assert.ok(!content.includes(otherAmount), `Wrong currency price in ${selector}`);
    }
    assert.equal(page.document.querySelector('[class="home-pricing-price"]').textContent, amount === 'USD 19.90' ? 'Free for 7 days' : '7 天免费');
    const originalPrice = page.elements.find(node => node.tagName === 's' && node.closest('[id="pricing"]'));
    assert.equal(originalPrice.textContent, amount, 'The regular purchase price is struck through next to the current offer');
    const schema = JSON.parse(page.document.querySelector('script[type="application/ld+json"]').textContent);
    assert.equal(schema.offers.price, '0', 'The beta offer must stay free in both languages');
    assert.equal(schema.offers.priceCurrency, currency);
    for (const selector of ['meta[name="description"]', 'meta[property="og:description"]', 'meta[name="twitter:description"]']) {
      const description = page.document.querySelector(selector).getAttribute('content');
      assert.equal(description, schema.description);
      assert.ok(description.replace(/\s+/g, '').includes(amount.replace(/\s+/g, '')));
      assert.ok(!description.includes(otherAmount));
    }
  };
  assertPricing(f, '19.90 美元', 'USD', 'CNY 99');
  f.selectLanguage('en');
  assertPricing(f, 'USD 19.90', 'USD', 'CNY 99');
  assertPricing(fixture({ storage: f.storage }), 'USD 19.90', 'USD', 'CNY 99');
  f.selectLanguage('zh-CN', 1);
  assertPricing(f, '19.90 美元', 'USD', 'CNY 99');
});

test('mobile and desktop choices persist on reload, and Chinese copy restores exactly', () => {
  const f = fixture();
  const originals = f.texts.map(node => node.nodeValue);
  const linkDestinations = f.document.querySelectorAll('[href]').map(node => node.getAttribute('href'));
  const hero = f.document.getElementById('heroTitle');
  const originalChildren = [...hero.childNodes];
  f.selectLanguage('en', 1);
  assert.equal(f.storage.get(key), 'en');
  assert.equal(fixture({ storage: f.storage }).document.documentElement.lang, 'en');
  assert.ok(f.document.querySelectorAll('[data-home-language="en"]').every(button => button.getAttribute('aria-pressed') === 'true'));
  assert.deepEqual(hero.childNodes, originalChildren, 'translation preserves existing nodes and listeners');
  f.selectLanguage('zh-CN');
  assert.equal(f.storage.get(key), 'zh-CN');
  assert.deepEqual(f.texts.map(node => node.nodeValue), originals);
  assert.deepEqual(f.document.querySelectorAll('[href]').map(node => node.getAttribute('href')), linkDestinations);
  assert.equal(f.document.querySelector('meta[property="og:locale"]').getAttribute('content'), 'zh_CN');
  assert.equal(f.events.at(-1).detail.language, 'zh-CN');
  f.selectLanguage('en'); f.selectLanguage('en'); f.selectLanguage('zh-CN');
  assert.deepEqual(f.texts.map(node => node.nodeValue), originals, 'repeated switching must not accumulate markup or whitespace');
});

test('unavailable storage and invalid preferences never prevent a local language switch', () => {
  for (const options of [{ readError: true, writeError: true }, { writeError: true }, { storage: new Map([[key, 'fr']]) }]) {
    const f = fixture(options);
    assert.equal(f.document.documentElement.lang, 'zh-CN');
    f.selectLanguage('en');
    assert.equal(f.document.documentElement.lang, 'en');
    f.selectLanguage('zh-CN');
    assert.equal(f.document.documentElement.lang, 'zh-CN');
  }
});

test('sample query follows language until edited, and an empty or custom query is preserved', () => {
  const f = fixture();
  const query = f.document.querySelector('[data-compare-query]');
  const initial = query.value;
  f.selectLanguage('en');
  assert.equal(query.value, 'Coastal sunset, a person walking along the shore');
  f.selectLanguage('zh-CN');
  assert.equal(query.value, initial);
  for (const custom of ['waves at night', '', '<img src=x onerror=alert(1)>']) {
    query.value = custom;
    f.selectLanguage('en'); f.selectLanguage('zh-CN');
    assert.equal(query.value, custom);
  }
  const cards = f.document.querySelectorAll('[data-compare-result]');
  assert.ok(cards[0].dataset.keywords.split(' ').includes('person'));
  assert.ok(cards[1].dataset.keywords.split(' ').includes('wave'));
});

test('dynamic translation interpolates plain text and preserves unknown source messages', () => {
  const f = fixture();
  f.selectLanguage('en');
  const t = f.window.ClipKnifeHomeI18n.translate;
  assert.equal(t('示例匹配 {count} 项。', { count: 2 }), '2 sample result(s). ');
  assert.equal(t('已选择：{title}，{range}', { title: '<b>shot</b>', range: '00:10' }), 'Selected: <b>shot</b>, 00:10');
  assert.equal(t('Unlisted {message}'), 'Unlisted {message}');
  assert.equal(t('toString'), 'toString');
});

test('localization loads only on the homepage, before other interaction scripts, with a static Chinese fallback', () => {
  assert.match(html, /<html lang="zh-CN">/);
  assert.match(html, /<h1 id="heroTitle">用一句话，/);
  assert.equal((html.match(/assets\/home-i18n\.js/g) || []).length, 1);
  assert.ok(html.indexOf('src="assets/home-i18n.js"') < html.indexOf('src="assets/app.js"'));
  for (const page of ['manual', 'faq', 'changelog', 'demo', 'compare/eagle', 'compare/billfish']) {
    assert.doesNotMatch(fs.readFileSync(path.join(root, 'docs', page, 'index.html'), 'utf8'), /home-i18n\.js/);
  }
  const css = fs.readFileSync(path.join(root, 'docs/assets/home.css'), 'utf8');
  assert.match(css, /home-language-switch button\[aria-pressed="true"\]/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /max-height:calc\(100dvh - 64px\)/);
  assert.match(css, /prefers-reduced-motion:reduce/);
});
