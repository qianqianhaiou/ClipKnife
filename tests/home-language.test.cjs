const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { fixture, html, root } = require('./helpers/home-language-fixture.cjs');
const key = 'clipknife-home-language';

for (const [host, language, target, label] of [
  ['clipknife.cn', 'zh-CN', 'https://clipknife.net/?edition=global', '国际站'],
  ['www.clipknife.cn', 'zh-CN', 'https://clipknife.net/?edition=global', '国际站'],
  ['clipknife.net', 'en', 'https://clipknife.cn/?edition=cn', '国内站'],
  ['www.clipknife.net', 'en', 'https://clipknife.cn/?edition=cn', '国内站'],
]) {
  test(host + ' fixes the language and links both navigation layouts to the other site', () => {
    const opposite = language === 'en' ? 'zh-CN' : 'en';
    const storage = new Map([[key, opposite]]);
    const f = fixture({ url: 'https://' + host + '/?lang=' + opposite + '&token=private#pricing', storage });
    assert.equal(f.document.documentElement.lang, language);
    assert.equal(storage.get(key), opposite, 'legacy preferences are ignored, not rewritten');
    assert.equal(f.document.querySelectorAll('[data-home-language]').length, 0);
    const links = f.document.querySelectorAll('[data-site-switch]');
    assert.equal(links.length, 2);
    for (const link of links) {
      assert.equal(link.tagName, 'a');
      assert.equal(link.getAttribute('href'), target);
      assert.equal(link.textContent, label);
      assert.equal(link.getAttribute('hreflang'), opposite);
      assert.ok(link.getAttribute('aria-label'));
      assert.equal(link.hidden, false);
      assert.equal(link.getAttribute('aria-pressed'), null);
    }
    const before = f.texts.map(node => node.nodeValue);
    f.dispatchWindow('storage', { key });
    f.dispatchWindow('storage', { key: null });
    f.dispatchWindow('pageshow', { persisted: true });
    assert.equal(f.document.documentElement.lang, language);
    assert.deepEqual(f.texts.map(node => node.nodeValue), before);
    assert.ok(f.document.querySelectorAll('[data-policy-link]').every(node =>
      language === 'en' ? /\/(terms|refund|privacy|acceptable-use)\/en\/$/.test(new URL(node.getAttribute('href'), f.window.location).pathname) : /\/(terms|refund|privacy|acceptable-use)\/$/.test(new URL(node.getAttribute('href'), f.window.location).pathname)));
  });
}

test('international homepage translates content, accessibility labels and metadata', () => {
  const f = fixture({ url: 'https://clipknife.net/' });
  assert.equal(f.document.getElementById('heroTitle').textContent,
    'Describe it in one sentence.Rediscover the inspiration on your drives.');
  for (const node of f.texts) {
    if (node.parentElement.closest('script, style, noscript, [data-site-switch]')) continue;
    assert.doesNotMatch(node.nodeValue, /[\u3400-\u9fff]/u, 'Untranslated homepage text: ' + node.nodeValue.trim());
  }
  for (const node of f.elements) {
    if (node.closest('[data-site-switch]')) continue;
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

test('local previews use edition metadata, and known domains take precedence', () => {
  const globalHtml = html.replace('<html ', '<html data-edition="global" ');
  assert.equal(fixture({ htmlSource: globalHtml }).document.documentElement.lang, 'en');
  assert.equal(fixture({ htmlSource: globalHtml, url: 'https://clipknife.cn/' }).document.documentElement.lang, 'zh-CN');
  const cnHtml = html.replace('<html ', '<html data-edition="cn" ');
  assert.equal(fixture({ htmlSource: cnHtml, url: 'https://CLIPKNIFE.NET./' }).document.documentElement.lang, 'en');
  for (const url of ['http://localhost/', 'https://clipknife.net.evil.test/', 'https://notclipknife.net/']) {
    assert.equal(fixture({ url }).document.documentElement.lang, 'zh-CN');
  }
});

test('blocked storage and old preferences cannot override the site language', () => {
  for (const url of ['https://clipknife.cn/', 'https://clipknife.net/']) {
    const expected = url.includes('.net') ? 'en' : 'zh-CN';
    for (const options of [{ readError: true, writeError: true }, { storage: new Map([[key, 'fr']]) }]) {
      const f = fixture({ ...options, url });
      assert.equal(f.document.documentElement.lang, expected);
      assert.equal(f.document.querySelectorAll('[data-site-switch]').length, 2);
    }
  }
});

test('each edition keeps its listed price, advertised offer and seven-day trial', () => {
  for (const [url, listedPrice, offerPrice, freeLabel] of [
    ['https://clipknife.cn/', '88 元', '66 元', '7 天免费试用'],
    ['https://clipknife.net/', 'USD 20.00', 'USD 20.00', '7-day free trial'],
  ]) {
    const f = fixture({ url });
    const domestic = url.includes('.cn');
    const pricing = f.document.getElementById('pricing');
    assert.equal(pricing.querySelector('[class="home-pricing-price"]').textContent, listedPrice);
    assert.ok(f.document.querySelector('[class="hero-description"]').textContent.includes(offerPrice));
    assert.ok(f.document.getElementById('faq').textContent.includes(offerPrice));
    for (const selector of ['[class="hero-pricing"]', '[id="pricing"]', '[class="home-release-note"]']) {
      const summary = f.document.querySelector(selector).textContent.replace(/\s+/g, ' ');
      assert.ok(summary.includes(freeLabel), `Missing trial in ${selector}`);
    }
    assert.ok(f.document.querySelectorAll('a[href="#pricing"]').some(link => link.closest('[class="hero-pricing"]')));
    assert.ok(pricing.querySelector('a[href="purchase/"]'));
    assert.equal(pricing.querySelector('s'), null);
    const support = pricing.querySelector('[data-cn-offer]');
    assert.equal(support.hidden, !domestic);
    if (domestic) assert.match(support.textContent, /联系右下角作者，交个朋友，66 元开通永久授权/);
    assert.equal(pricing.querySelector('[data-open-wechat]').getAttribute('href'), 'assets/wechat.jpg');
    const schema = JSON.parse(f.document.querySelector('script[type="application/ld+json"]').textContent);
    assert.equal(schema.offers.price, url.includes('.net') ? '20.00' : '66.00');
    assert.match(schema.offers.url, /\/purchase\/$/);
    assert.equal(schema.offers.priceCurrency, url.includes('.net') ? 'USD' : 'CNY');
    for (const selector of ['meta[name="description"]', 'meta[property="og:description"]', 'meta[name="twitter:description"]']) {
      const description = f.document.querySelector(selector).getAttribute('content');
      assert.equal(description, schema.description);
      assert.ok(description.replace(/\s+/g, '').includes(offerPrice.replace(/\s+/g, '')));
    }
  }
});

test('the site initializes the sample query but preserves visitor input on storage and history events', () => {
  const f = fixture({ url: 'https://clipknife.net/' });
  const query = f.document.querySelector('[data-compare-query]');
  assert.equal(query.value, 'Coastal sunset, a person walking along the shore');
  for (const custom of ['waves at night', '', '<img src=x onerror=alert(1)>']) {
    query.value = custom;
    f.storage.set(key, 'zh-CN');
    f.dispatchWindow('storage', { key });
    f.dispatchWindow('pageshow', { persisted: true });
    assert.equal(query.value, custom);
  }
  const cards = f.document.querySelectorAll('[data-compare-result]');
  assert.ok(cards[0].dataset.keywords.split(' ').includes('person'));
  assert.ok(cards[1].dataset.keywords.split(' ').includes('wave'));
});

test('dynamic translation interpolates plain text and preserves unknown source messages', () => {
  const t = fixture({ url: 'https://clipknife.net/' }).window.ClipKnifeHomeI18n.translate;
  assert.equal(t('示例匹配 {count} 项。', { count: 2 }), '2 sample result(s). ');
  assert.equal(t('已选择：{title}，{range}', { title: '<b>shot</b>', range: '00:10' }), 'Selected: <b>shot</b>, 00:10');
  assert.equal(t('Unlisted {message}'), 'Unlisted {message}');
  assert.equal(t('toString'), 'toString');
});

test('site links work without JavaScript and localization precedes interaction scripts', () => {
  assert.match(html, /<html lang="zh-CN">/);
  assert.match(html, /<h1 id="heroTitle">用一句话，/);
  assert.equal((html.match(/data-site-switch href="https:\/\/clipknife.net\/\?edition=global"/g) || []).length, 2);
  assert.doesNotMatch(html, /data-home-language/);
  assert.equal((html.match(/assets\/home-i18n\.js/g) || []).length, 1);
  assert.ok(html.indexOf('src="assets/site-region.js"') < html.indexOf('src="assets/home-i18n.js"'));
  assert.ok(html.indexOf('src="assets/home-i18n.js"') < html.indexOf('src="assets/app.js"'));
  for (const page of ['manual', 'faq', 'changelog', 'demo', 'compare/eagle', 'compare/billfish']) {
    assert.doesNotMatch(fs.readFileSync(path.join(root, 'docs', page, 'index.html'), 'utf8'), /home-i18n\.js/);
  }
  const css = fs.readFileSync(path.join(root, 'docs/assets/home.css'), 'utf8');
  assert.match(css, /\.home-site-switch\s*\{/);
  assert.doesNotMatch(css, /home-language-switch/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /max-height:calc\(100dvh - 64px\)/);
  assert.match(css, /prefers-reduced-motion:reduce/);
});
