const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { profiles, validateGlobalDownload, transformText } = require('../scripts/build-regions.cjs');
const { readFacts } = require('../scripts/site-facts.cjs');
const { fixture, html } = require('./helpers/home-language-fixture.cjs');
const facts = readFacts();

test('international edition fixes English regardless of legacy language preferences', () => {
  const source = transformText(html, 'index.html', 'global', facts, null);
  const global = fixture({ htmlSource: source });
  assert.equal(global.document.documentElement.lang, 'en');
  assert.equal(global.document.documentElement.getAttribute('data-edition'), 'global');
  const saved = fixture({ htmlSource: source, storage: new Map([['clipknife-home-language', 'zh-CN']]) });
  assert.equal(saved.document.documentElement.lang, 'en');
  const blocked = fixture({ htmlSource: source, readError: true, writeError: true });
  assert.equal(blocked.document.documentElement.lang, 'en');
  assert.ok(blocked.document.querySelectorAll('[data-site-switch]').every(link => link.getAttribute('href') === 'https://clipknife.cn/?edition=cn'));
});

test('global purchase fixes English and exposes a link to the domestic site', () => {
  const source = transformText(fs.readFileSync('docs/purchase/index.html', 'utf8'), 'purchase/index.html', 'global', facts, null);
  const f = fixture({ htmlSource: source, scriptSource: fs.readFileSync('docs/assets/purchase-i18n.js', 'utf8') });
  assert.equal(f.document.documentElement.lang, 'en');
  assert.equal(f.document.querySelector('[data-purchase-language]'), null);
  assert.ok(f.document.querySelectorAll('[data-site-switch]').every(link => link.getAttribute('href') === 'https://clipknife.cn/?edition=cn'));
  assert.equal(f.document.documentElement.getAttribute('data-edition'), 'global');
});

test('global downloads must identify the separate product and exact version', () => {
  assert.equal(validateGlobalDownload(null, facts.version), null);
  for (const bad of [facts.downloadUrl, 'javascript:alert(1)', 'https://user:password@example.test/ClipKnife Global_2.8.2_x64-setup.exe', 'http://example.test/ClipKnife Global_2.8.2_x64-setup.exe', 'https://example.test/ClipKnife Global_0.0.1_x64-setup.exe']) {
    assert.throws(() => validateGlobalDownload(bad, facts.version));
  }
  assert.match(validateGlobalDownload(`https://downloads.example.test/ClipKnife Global_${facts.version}_x64-setup.exe`, facts.version), /ClipKnife%20Global/);
});

test('canonical origin and executable links are regional; manual links only contain an edition', () => {
  for (const edition of ['cn', 'global']) {
    const result = transformText(html, 'index.html', edition, facts, null);
    assert.ok(result.includes(`rel="canonical" href="${profiles[edition].origin}/"`));
    if (edition === 'global') {
      assert.ok(!result.includes(facts.downloadUrl));
      assert.ok(!result.includes('"downloadUrl"'));
    } else assert.ok(!result.includes('<s>19.90 美元</s>'));
    const other = profiles[edition].other;
    assert.ok(result.includes(`${profiles[other].origin}/?edition=${other}`));
    assert.ok(!result.includes(`${profiles[edition].origin}/?edition=${edition}`));
    assert.doesNotMatch(result, /data-home-language/);
    for (const schema of result.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) assert.doesNotThrow(() => JSON.parse(schema[1]));
    const dom = fixture({ htmlSource: result });
    assert.equal(dom.document.documentElement.lang, profiles[edition].language);
    assert.equal(JSON.parse(dom.document.querySelector('script[type="application/ld+json"]').textContent).offers.priceCurrency, edition === 'cn' ? 'CNY' : 'USD');
  }
});

test('Nginx geography is confined to an uncached exact homepage location', () => {
  const dir = path.join(__dirname, '../deploy/nginx');
  const home = fs.readFileSync(path.join(dir, 'home-location.conf'), 'utf8');
  assert.match(home, /location = \/ \{/);
  assert.match(home, /private, no-store/);
  assert.match(home, /return 302 \$ck_region_redirect/);
  for (const edition of ['cn', 'global']) {
    const config = fs.readFileSync(path.join(dir, edition + '.conf'), 'utf8');
    assert.equal((config.match(/home-location.conf/g) || []).length, 1);
    assert.match(config, /location \/api\//);
  }
  const geo = fs.readFileSync(path.join(dir, 'geoip2-country.conf'), 'utf8');
  assert.match(geo, /source=\$remote_addr/);
  assert.doesNotMatch(geo, /source=\$http_/);
});
