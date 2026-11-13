'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { checkDeployment, validateOrigin } = require('../scripts/check-deployment.cjs');
const { readFacts } = require('../scripts/site-facts.cjs');
const facts = readFacts();

function fixture(overrides = {}) {
  const calls = [];
  const metadata = { edition: 'global', origin: 'https://clipknife.net', defaultLanguage: 'en', version: facts.version, payments: 'creem', downloadReady: true, ...overrides.metadata };
  const catalog = { provider: 'creem', mode: 'sandbox', available: true, product: { amountMinor: Math.round(facts.pricing.currentPrice * 100), currency: 'USD', deviceLimit: 2 }, ...overrides.catalog };
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    const path = new URL(url).pathname;
    if (overrides.fail === path) return new Response('<html>Unavailable</html>', { status: overrides.status || 404, headers: { 'content-type': 'text/html' } });
    if (path === '/edition.json') return Response.json(metadata);
    if (path === '/api/payments/catalog') return Response.json({ code: 'OK', data: catalog }, { headers: { 'X-ClipKnife-Edition': overrides.serverEdition || 'global' } });
    const legal = ['privacy', 'terms', 'refund', 'acceptable-use'].filter(name => name !== overrides.omitPolicy).map(name => `<a href="/${name}/en/">${name}</a>`).join('');
    const html = `<html lang="${overrides.language || 'en'}" data-edition="global"><head><link rel="canonical" href="${overrides.canonicalOrigin || 'https://clipknife.net'}${path}"></head><body><main data-doc-prerendered="true">Reviewed policy</main><button id="create-order"></button><form id="restore-form"></form>${legal}<a href="mailto:support@clipknife.vip">Support</a><a href="${facts.globalDownloadUrl}">Download</a></body></html>`;
    return new Response(html, { headers: { 'content-type': 'text/html' } });
  };
  return { fetchImpl, calls };
}

test('deployment verification reads all public review pages and catalog without creating an order', async () => {
  const f = fixture();
  const results = await checkDeployment({ edition: 'global', review: true, fetchImpl: f.fetchImpl });
  assert.ok(results.every(result => result.ok), JSON.stringify(results));
  assert.equal(results.length, 9);
  assert.ok(f.calls.some(call => call.url === 'https://clipknife.net/acceptable-use/en/'));
  assert.ok(f.calls.some(call => call.url === 'https://clipknife.net/privacy/en/'));
  assert.ok(f.calls.every(call => call.options.method === 'GET' && call.options.credentials === 'omit' && call.options.redirect === 'manual'));
  assert.ok(f.calls.every(call => !call.url.includes('/orders')));
});

test('missing proxy, English policy and unexpected redirects cannot pass deployment checks', async () => {
  for (const [fail, status] of [['/api/payments/catalog', 404], ['/privacy/en/', 404], ['/acceptable-use/en/', 404], ['/', 302]]) {
    const results = await checkDeployment({ edition: 'global', fetchImpl: fixture({ fail, status }).fetchImpl });
    const problem = results.find(result => result.route.split('?')[0] === fail);
    assert.equal(problem.ok, false);
    assert.match(problem.message, new RegExp(`HTTP ${status}`));
  }
});

test('a policy page without a visible AUP link cannot pass review checks', async () => {
  const results = await checkDeployment({ edition: 'global', review: true, fetchImpl: fixture({ omitPolicy: 'acceptable-use' }).fetchImpl });
  const home = results.find(result => result.route === '/?edition=global');
  assert.equal(home.ok, false);
  assert.match(home.message, /Missing direct legal link: \/acceptable-use\/en\//);
});

test('a shared-source deployment, wrong region and price mismatch are rejected', async () => {
  for (const changes of [
    { language: 'zh-CN' }, { canonicalOrigin: 'https://clipknife.cn' }, { serverEdition: 'cn' },
    { metadata: { edition: 'cn' } }, { catalog: { product: { amountMinor: 1990, currency: 'USD', deviceLimit: 2 } } },
  ]) {
    const results = await checkDeployment({ edition: 'global', fetchImpl: fixture(changes).fetchImpl });
    assert.ok(results.some(result => !result.ok), JSON.stringify(changes));
  }
});

test('review readiness requires an installer and available checkout but never forces Live mode', async () => {
  for (const changes of [{ metadata: { downloadReady: false } }, { catalog: { available: false, mode: 'disabled' } }]) {
    const basic = await checkDeployment({ edition: 'global', fetchImpl: fixture(changes).fetchImpl });
    assert.ok(basic.every(result => result.ok));
    const review = await checkDeployment({ edition: 'global', review: true, fetchImpl: fixture(changes).fetchImpl });
    assert.ok(review.some(result => !result.ok));
  }
});

test('deployment targets reject credentials and non-HTTPS remote origins', () => {
  for (const input of ['http://example.com', 'https://user:pass@example.com', 'https://example.com/path', 'https://example.com/?token=value', 'https://example.com/#fragment']) assert.throws(() => validateOrigin(input));
  assert.equal(validateOrigin('http://127.0.0.1:8000'), 'http://127.0.0.1:8000');
  assert.equal(validateOrigin('https://clipknife.net/'), 'https://clipknife.net');
});
