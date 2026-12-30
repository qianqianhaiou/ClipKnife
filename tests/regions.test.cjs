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
  for (const bad of [facts.downloadUrl, 'javascript:alert(1)', `https://user:password@example.test/ClipKnife Global_${facts.version}_x64-setup.exe`, `http://example.test/ClipKnife Global_${facts.version}_x64-setup.exe`, 'https://example.test/ClipKnife Global_0.0.1_x64-setup.exe']) {
    assert.throws(() => validateGlobalDownload(bad, facts.version));
  }
  assert.match(validateGlobalDownload(`https://downloads.example.test/ClipKnife Global_${facts.version}_x64-setup.exe`, facts.version), /ClipKnife%20Global/);
  assert.equal(validateGlobalDownload(facts.globalDownloadUrl, facts.version), facts.globalDownloadUrl);
  const dottedDownload = `https://downloads.example.test/ClipKnife.Global_${facts.version}_x64-setup.exe`;
  assert.ok(new URL(validateGlobalDownload(dottedDownload, facts.version)).pathname.endsWith(`/ClipKnife.Global_${facts.version}_x64-setup.exe`));
});

test('canonical origin and executable links are regional; manual links only contain an edition', () => {
  for (const edition of ['cn', 'global']) {
    const result = transformText(html, 'index.html', edition, facts, null);
    assert.ok(result.includes(`rel="canonical" href="${profiles[edition].origin}/"`));
    if (edition === 'global') {
      assert.ok(!result.includes(facts.downloadUrl));
      assert.ok(!result.includes('"downloadUrl"'));
    } else {
      assert.ok(result.includes(`<p class="home-pricing-price">${facts.pricing.currentPrice} 元</p>`));
      assert.ok(result.includes(`<strong>${facts.pricing.promotionalPrice} 元开通永久授权</strong>`));
    }
    const other = profiles[edition].other;
    assert.ok(result.includes(`${profiles[other].origin}/?edition=${other}`));
    assert.ok(!result.includes(`${profiles[edition].origin}/?edition=${edition}`));
    assert.doesNotMatch(result, /data-home-language/);
    for (const schema of result.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) assert.doesNotThrow(() => JSON.parse(schema[1]));
    const dom = fixture({ htmlSource: result });
    assert.equal(dom.document.documentElement.lang, profiles[edition].language);
    assert.equal(JSON.parse(dom.document.querySelector('script[type="application/ld+json"]').textContent).offers.priceCurrency, edition === 'global' ? 'USD' : 'CNY');
  }
});

test('both editions retain checkout controls; only the missing global release blocks live purchases', () => {
  const source = fs.readFileSync('docs/purchase/index.html', 'utf8');
  for (const edition of ['cn', 'global']) {
    const result = transformText(source, 'purchase/index.html', edition, facts, null);
    assert.match(result, /id="create-order"/);
    assert.match(result, /id="restore-form"/);
    assert.match(result, /assets\/purchase\.js/);
    assert.match(result, edition === 'global' ? /Creem/ : /支付宝/);
    assert.ok(result.includes(edition === 'global' ? facts.globalPricing.currentPrice.toFixed(2) : String(facts.pricing.currentPrice)));
    assert.equal(result.includes('data-purchases-ready="false"'), edition === 'global');
    assert.doesNotMatch(result, /暂无人民币正式售价|国内购买暂未开放/);
  }
});

test('regional product facts keep the domestic offer out of international pricing and schema', () => {
  const domestic = transformText(html, 'index.html', 'cn', facts, facts.globalDownloadUrl);
  const global = transformText(html, 'index.html', 'global', facts, facts.globalDownloadUrl);
  const domesticPricing = fixture({ htmlSource: domestic, runScripts: false }).document.getElementById('pricing');
  assert.equal(domesticPricing.querySelector('[class="home-pricing-price"]').textContent, '88 元');
  assert.equal(domesticPricing.querySelector('s'), null);
  assert.match(domesticPricing.querySelector('[data-cn-offer]').textContent, /66 元开通永久授权/);
  assert.match(domestic, /data-wechat-widget/);
  assert.match(domestic, /"price": "66\.00"/);
  assert.match(domestic, /"priceCurrency": "CNY"/);
  const globalPricing = fixture({ htmlSource: global, runScripts: false }).document.getElementById('pricing');
  assert.equal(globalPricing.querySelector('[class="home-pricing-price"]').textContent, 'USD 20.00');
  assert.equal(globalPricing.querySelector('s'), null);
  assert.match(global, /"price": "20\.00"/);
  assert.match(global, /"priceCurrency": "USD"/);
  assert.doesNotMatch(global, /data-cn-offer|data-wechat-widget|66 元|88 元|CNY|原价|优惠价|限时优惠|limited-time offer/i);
  assert.equal(profiles.cn.payments, 'alipay');
  assert.equal(profiles.global.payments, 'creem');
  const checkout = fs.readFileSync('docs/purchase/index.html', 'utf8');
  const cnCheckout = transformText(checkout, 'purchase/index.html', 'cn', facts, null);
  const globalCheckout = transformText(checkout, 'purchase/index.html', 'global', facts, null);
  assert.match(cnCheckout, /<strong id="price">88<\/strong>/);
  assert.match(cnCheckout, /id="exclusive-price"[^>]*hidden>活动价格/);
  assert.match(cnCheckout, /id="order-exclusive-price"[^>]*hidden>活动价格/);
  assert.doesNotMatch(cnCheckout, /分销|代理|佣金/);
  assert.doesNotMatch(globalCheckout, /活动价格|Promotional price|exclusive-price|alipay-limit-notice|data-open-wechat/);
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
    assert.equal((config.match(/include \/etc\/nginx\/clipknife\/payment-locations\.conf;/g) || []).length, 2,
      'website and API host must share payment protections');
    assert.doesNotMatch(config, /location[^\n]*\/api\/payments\/[^\n]*return 503/);
  }
  const geo = fs.readFileSync(path.join(dir, 'geoip2-country.conf'), 'utf8');
  assert.match(geo, /source=\$remote_addr/);
  assert.doesNotMatch(geo, /source=\$http_/);
  const payments = fs.readFileSync(path.join(dir, 'payment-locations.conf'), 'utf8');
  assert.match(payments, /location \^~ \/api\/payments\/ \{/);
  assert.match(payments, /location = \/api\/payments\/notify \{/);
  assert.match(payments, /location = \/api\/payments\/creem\/notify \{/);
  assert.doesNotMatch(payments, /ck_region_redirect|return 30[1278]/);
});
