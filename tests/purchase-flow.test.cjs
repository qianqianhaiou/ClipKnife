const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { webcrypto } = require('node:crypto');
const core = require('../docs/assets/purchase-core.js');
const { fixture: languageFixture } = require('./helpers/home-language-fixture.cjs');

// Exercises the actual page script with a small DOM/network double; no browser instance or visual claims.
function fixture({ available = true, badRedirect = false, restored = false, language = 'zh-CN', readError = false, writeError = false, serverError = null, networkError = false, edition = null, serverEdition, downloadsReady = true, mode = 'sandbox', catalogStatus = 200, catalogJson = true, provider = 'creem', orderAmountFen = 4900, originalAmountFen = 9900 } = {}) {
  const original = fs.readFileSync('docs/purchase/index.html', 'utf8');
  const html = edition ? original.replace('<html ', `<html data-edition="${edition}" data-purchases-ready="${downloadsReady}" `) : original;
  const order = { id: (provider === 'alipay' ? 'CK' : 'CR') + 'a'.repeat(32), provider, mode, state: 'pending', ...(provider === 'alipay' ? { amountFen: orderAmountFen, currency: 'CNY' } : { amountMinor: 1490, currency: 'USD' }), expiresAt: null };
  const storage = new Map(), redirects = [], calls = [];
  storage.set('clipknife-home-language', language);
  if (restored) storage.set(edition === 'global' || language === 'en' ? 'clipknife-payment-global-v1' : 'clipknife-payment-v1', JSON.stringify({ orderId: order.id, token: 'A'.repeat(43) }));
  const url = edition === 'global' || language === 'en' ? 'https://clipknife.net/purchase/?order=private&token=private' : 'https://clipknife.cn/purchase/';
  const dom = languageFixture({ htmlSource: html, scriptSource: fs.readFileSync('docs/assets/purchase-i18n.js', 'utf8'), url, storage, readError, writeError });
  const nodes = new Map(dom.elements.filter(node => node.attributes.id).map(node => [node.attributes.id, node]));
  dom.window.ClipKnifePurchase = core;
  dom.window.location = { assign: (url) => redirects.push(url) };
  dom.window.localStorage.removeItem = key => storage.delete(key);
  dom.run(fs.readFileSync('docs/assets/purchase.js', 'utf8'), {
    Error, AbortController, AbortSignal, URL, Uint8Array, crypto: webcrypto, btoa, setTimeout: () => 1, clearTimeout() {},
    navigator: { clipboard: { writeText: async () => {} } },
    fetch: async (path, options) => {
      calls.push({ path, options });
      const responseEdition = serverEdition === undefined ? dom.window.ClipKnifeSite.edition : serverEdition;
      if (networkError) throw new TypeError('Failed to fetch');
      if (path.endsWith('/catalog') && (catalogStatus !== 200 || !catalogJson)) return new Response(catalogJson ? JSON.stringify({ code: 'INTERNAL_ERROR' }) : '<html>404 Not Found</html>', { status: catalogStatus, headers: { 'content-type': catalogJson ? 'application/json' : 'text/html' } });
      if (serverError && path.endsWith('/orders')) return Response.json({ code: serverError, message: '服务端原始错误不应直接展示' }, { status: 503, headers: responseEdition ? { 'X-ClipKnife-Edition': responseEdition } : {} });
      let data;
      if (path.endsWith('/catalog')) data = { provider, mode, available,
        product: { id: 'clipknife-perpetual', ...(provider === 'alipay' ? { amountFen: 4900, amountMinor: 4900, originalAmountFen, originalAmountMinor: originalAmountFen, currency: 'CNY' } : { amountMinor: 1490, currency: 'USD', taxMode: 'exclusive' }), deviceLimit: 2 } };
      else if (path.endsWith('/pay')) data = { provider: 'creem', kind: 'redirect', orderId: order.id, mode: order.mode,
        checkoutId: 'ch_Test', checkoutUrl: badRedirect ? 'https://evil.invalid/ch_Test' : 'https://creem.io/test/checkout/prod_Test/ch_Test' };
      else data = order;
      return Response.json({ code: 'OK', data }, { headers: responseEdition ? { 'X-ClipKnife-Edition': responseEdition } : {} });
    },
  });
  const settle = async () => { for (let index = 0; index < 5; index++) await new Promise(resolve => setImmediate(resolve)); };
  const fire = async (id, event) => { for (const handler of nodes.get(id).listeners.get(event) || []) await handler({ preventDefault() {} }); await settle(); };
  return { ...dom, nodes, storage, redirects, calls, order, settle,
    available: (value) => { available = value; },
    catalogResponse: (status, json = true) => { catalogStatus = status; catalogJson = json; },
    click: id => fire(id, 'click'), submit: id => fire(id, 'submit'),
    confirmReceipt: () => { nodes.get('receipt-saved').checked = true; for (const handler of nodes.get('receipt-saved').listeners.get('change') || []) handler(); },
  };
}

test('domestic Alipay shows the server-authoritative sale and keeps historical order amounts', async () => {
  for (const amount of [4900, 9900]) {
    const f = fixture({ provider: 'alipay', edition: 'cn', restored: true, orderAmountFen: amount });
    await f.settle();
    assert.equal(f.nodes.get('price').textContent, '49');
    assert.equal(f.nodes.get('currency').textContent, 'CNY');
    assert.equal(f.nodes.get('original-price').hidden, false);
    assert.equal(f.nodes.get('original-price').textContent, '原价 CNY 99.00 · 当前优惠');
    assert.equal(f.nodes.get('order-amount').textContent, `CNY ${(amount / 100).toFixed(2)}`);
    assert.equal(f.nodes.get('pay-order').textContent, '前往 支付宝 付款');
    assert.equal(f.nodes.get('pay-order').disabled, true);
    f.confirmReceipt();
    assert.equal(f.nodes.get('pay-order').disabled, false);
    assert.equal(f.calls.filter(call => call.path.endsWith('/orders')).length, 0);
    f.catalogResponse(404, false); await f.click('reload-catalog');
    assert.equal(f.nodes.get('original-price').hidden, true);
    assert.equal(f.nodes.get('pay-order').disabled, true);
  }
});

test('discount is never invented for invalid prices or international Creem orders', async () => {
  for (const originalAmountFen of [null, 1000, 4900, 99.5, '9900']) {
    const f = fixture({ provider: 'alipay', originalAmountFen }); await f.settle();
    assert.equal(f.nodes.get('original-price').hidden, true);
  }
  const global = fixture({ edition: 'global', restored: true }); await global.settle();
  assert.equal(global.nodes.get('price').textContent, '14.90');
  assert.equal(global.nodes.get('currency').textContent, 'USD');
  assert.equal(global.nodes.get('original-price').hidden, true);
  assert.equal(global.nodes.get('order-amount').textContent, 'USD 14.90');
});

test('international checkout requires a matching backend edition and never follows redirects', async () => {
  for (const serverEdition of [null, 'cn', 'global']) {
    const f = fixture({ edition: 'global', serverEdition }); await f.settle();
    assert.equal(f.calls[0].options.headers['X-ClipKnife-Edition'], 'global');
    assert.equal(f.calls[0].options.redirect, 'error');
    assert.equal(f.nodes.get('create-order').disabled, serverEdition !== 'global');
    assert.equal(f.calls.some(call => call.path.endsWith('/orders')), false);
  }
});

test('a known international host enforces regional API and receipt isolation even on shared source HTML', async () => {
  const f = fixture({ language: 'en' }); await f.settle();
  assert.equal(f.calls[0].options.headers['X-ClipKnife-Edition'], 'global');
  await f.click('create-order');
  assert.ok(f.storage.has('clipknife-payment-global-v1'));
  assert.equal(f.storage.has('clipknife-payment-v1'), false);
  const wrong = fixture({ language: 'en', serverEdition: 'cn' }); await wrong.settle();
  assert.equal(wrong.nodes.get('create-order').disabled, true);
});

test('404 and static HTML catalog responses keep checkout closed with a translated retry message', async () => {
  for (const [catalogStatus, catalogJson] of [[404, false], [404, true], [200, false]]) {
    const f = fixture({ language: 'en', catalogStatus, catalogJson }); await f.settle();
    assert.equal(f.nodes.get('create-order').disabled, true);
    assert.equal(f.nodes.get('pay-order').disabled, true);
    assert.match(f.nodes.get('checkout-message').textContent, /Checkout is temporarily unavailable/);
    assert.match(f.nodes.get('price-note').textContent, /could not be verified/);
    assert.equal(f.nodes.get('environment').hidden, true);
    assert.equal(f.calls.some(call => call.path.endsWith('/orders')), false);
  }
});

test('a failed catalog refresh revokes stale payment availability and a successful retry preserves the order', async () => {
  const f = fixture({ language: 'en', restored: true }); await f.settle(); f.confirmReceipt();
  const saved = f.storage.get('clipknife-payment-global-v1');
  assert.equal(f.nodes.get('pay-order').disabled, false);
  f.catalogResponse(404, false); await f.click('reload-catalog');
  assert.equal(f.nodes.get('create-order').disabled, true);
  assert.equal(f.nodes.get('pay-order').disabled, true);
  assert.equal(f.nodes.get('order-id').textContent, f.order.id);
  f.catalogResponse(200); await f.click('reload-catalog');
  assert.equal(f.nodes.get('pay-order').disabled, false);
  assert.equal(f.storage.get('clipknife-payment-global-v1'), saved);
  assert.equal(f.calls.filter(call => call.path.endsWith('/orders')).length, 0);
});

test('domestic Creem checkout uses the domestic backend and receipt store and rejects the international backend', async () => {
  for (const serverEdition of [null, 'cn', 'global']) {
    const f = fixture({ edition: 'cn', serverEdition, mode: 'production' }); await f.settle();
    assert.equal(f.calls[0].options.headers['X-ClipKnife-Edition'], 'cn');
    assert.equal(f.calls[0].options.redirect, 'error');
    assert.equal(f.nodes.get('create-order').disabled, serverEdition === 'global');
    if (serverEdition === 'global') continue;
    assert.equal(f.nodes.get('price').textContent, '14.90');
    assert.equal(f.nodes.get('currency').textContent, 'USD');
    await f.click('create-order');
    assert.equal(JSON.parse(f.storage.get('clipknife-payment-v1')).orderId, f.order.id);
    assert.equal(f.storage.has('clipknife-payment-global-v1'), false);
  }
});

test('missing international installer blocks live orders but permits sandbox testing and paid-order recovery', async () => {
  const f = fixture({ edition: 'global', downloadsReady: false, mode: 'production', restored: true });
  await f.settle();
  assert.equal(f.nodes.get('create-order').disabled, true);
  assert.match(f.nodes.get('availability').textContent, /international installer is being prepared/);
  assert.ok(f.calls.some(call => call.path.includes('/orders/')));
  const sandbox = fixture({ edition: 'global', downloadsReady: false }); await sandbox.settle();
  assert.equal(sandbox.nodes.get('create-order').disabled, false);
});

test('Creem purchase displays currency, saves an opaque receipt, and redirects only after receipt confirmation', async () => {
  const f = fixture(); await f.settle();
  assert.equal(f.nodes.get('currency').textContent, 'USD');
  assert.equal(f.nodes.get('price').textContent, '14.90');
  assert.match(f.nodes.get('price-note').textContent, /未含适用税费/);
  assert.equal(f.nodes.get('create-order').disabled, false);
  await f.click('create-order');
  const saved = JSON.parse(f.storage.get('clipknife-payment-v1'));
  assert.equal(saved.orderId, f.order.id);
  assert.match(saved.token, /^[A-Za-z0-9_-]{43}$/);
  assert.equal(f.nodes.get('order-amount').textContent, 'USD 14.90');
  assert.equal(f.nodes.get('pay-order').disabled, true);
  f.confirmReceipt();
  assert.equal(f.nodes.get('pay-order').disabled, false);
  await f.click('pay-order');
  assert.deepEqual(f.redirects, ['https://creem.io/test/checkout/prod_Test/ch_Test']);
  const payment = f.calls.find(call => call.path.endsWith('/pay'));
  assert.equal(payment.options.headers.authorization, 'Bearer ' + saved.token);
  assert.equal(payment.options.credentials, 'omit');
});

test('an untrusted checkout URL is shown as an error and never navigated to', async () => {
  const f = fixture({ badRedirect: true }); await f.settle(); await f.click('create-order'); f.confirmReceipt(); await f.click('pay-order');
  assert.equal(f.redirects.length, 0);
  assert.match(f.nodes.get('checkout-message').textContent, /付款地址校验失败/);
  assert.equal(f.nodes.get('checkout-message').dataset.error, 'true');
});

test('unavailable catalog can be retried and an existing Creem receipt is restored without creating a new order', async () => {
  const f = fixture({ available: false, restored: true }); await f.settle();
  assert.equal(f.nodes.get('pay-order').disabled, true);
  assert.equal(f.nodes.get('order-id').textContent, f.order.id);
  assert.match(f.nodes.get('availability').textContent, /暂未开放/);
  f.available(true); await f.click('reload-catalog'); f.confirmReceipt();
  assert.equal(f.nodes.get('pay-order').disabled, false);
  assert.equal(f.calls.filter(call => call.path === '/api/payments/orders').length, 0);
  f.order.state = 'refunded'; await f.click('refresh-order');
  assert.equal(f.nodes.get('delivery-panel').hidden, true);
  assert.equal(f.nodes.get('activation-code').textContent, '');
  assert.equal(f.nodes.get('pay-order').disabled, true);
});

test('international checkout translates static text and ignores stale preferences without losing the order, receipt or input', async () => {
  const f = fixture({ language: 'en' }); await f.settle();
  assert.equal(f.document.documentElement.lang, 'en');
  assert.match(f.document.querySelector('title').textContent, /Buy ClipKnife/);
  assert.match(f.document.querySelector('meta[name="description"]').getAttribute('content'), /perpetual ClipKnife license/);
  assert.match(f.nodes.get('purchase-title').textContent, /Buy once/);
  assert.match(f.nodes.get('restore-receipt').getAttribute('placeholder'), /Paste/);
  assert.match(f.nodes.get('purchase-policy').textContent, /seven days.*unactivated/);
  assert.match(f.nodes.get('purchase-policy').textContent, /Acceptable Use Policy/);
  assert.match(f.nodes.get('acceptable-use-summary').textContent, /sexually explicit or NSFW content/);
  assert.ok(f.document.querySelectorAll('[data-policy-link]').every(node => /\/(terms|refund|privacy|acceptable-use)\/en\/$/.test(node.getAttribute('href'))));
  for (const node of f.texts) {
    if (node.parentElement.closest('script, style, noscript, [data-site-switch], [class="purchase-brand"]')) continue;
    assert.doesNotMatch(node.nodeValue, /[\u3400-\u9fff]/, 'Untranslated checkout text: ' + node.nodeValue);
  }
  await f.click('create-order'); f.confirmReceipt();
  const receipt = f.storage.get('clipknife-payment-global-v1'), calls = f.calls.length;
  f.nodes.get('restore-receipt').value = 'unfinished receipt input';
  assert.equal(f.nodes.get('order-state').textContent, 'Awaiting payment');
  assert.equal(f.nodes.get('pay-order').textContent, 'Continue to Creem');
  f.storage.set('clipknife-home-language', 'zh-CN');
  f.dispatchWindow('storage', { key: 'clipknife-home-language' });
  assert.equal(f.nodes.get('order-state').textContent, 'Awaiting payment');
  assert.ok(f.document.querySelectorAll('[data-policy-link]').every(node => /\/(terms|refund|privacy|acceptable-use)\/en\/$/.test(node.getAttribute('href'))));
  const switchLink = f.document.querySelector('[data-site-switch]');
  assert.equal(switchLink.tagName, 'a');
  assert.equal(switchLink.getAttribute('href'), 'https://clipknife.cn/?edition=cn');
  assert.equal(switchLink.textContent, '国内站');
  assert.equal(f.document.querySelector('[data-purchase-language]'), null);
  assert.equal(f.nodes.get('order-amount').textContent, 'USD 14.90');
  assert.equal(f.nodes.get('pay-order').disabled, false);
  assert.equal(f.nodes.get('receipt-saved').checked, true);
  assert.equal(f.nodes.get('restore-receipt').value, 'unfinished receipt input');
  assert.equal(f.storage.get('clipknife-payment-global-v1'), receipt);
  assert.equal(f.calls.length, calls, 'Legacy language events must not create or query payments');
  f.order.state = 'paid'; await f.click('refresh-order');
  assert.equal(f.nodes.get('order-state').textContent, 'Test payment confirmed');
  assert.match(f.nodes.get('delivery-help').textContent, /No real license/);
  f.order.state = 'disputed'; await f.click('refresh-order');
  assert.equal(f.nodes.get('order-state').textContent, 'Payment disputed');
  assert.match(f.nodes.get('checkout-message').textContent, /license is suspended/);
});

test('API, network, receipt and redirect errors follow the site language and remain errors after stale preference events', async () => {
  const f = fixture({ language: 'en', serverError: 'PAYMENT_PENDING' }); await f.settle(); await f.click('create-order');
  assert.match(f.nodes.get('checkout-message').textContent, /If charged, do not pay again/);
  f.storage.set('clipknife-home-language', 'zh-CN');
  f.dispatchWindow('storage', { key: 'clipknife-home-language' });
  assert.match(f.nodes.get('checkout-message').textContent, /If charged, do not pay again/);
  assert.equal(f.nodes.get('checkout-message').dataset.error, 'true');
  const domestic = fixture({ serverError: 'PAYMENT_PENDING' }); await domestic.settle(); await domestic.click('create-order');
  assert.match(domestic.nodes.get('checkout-message').textContent, /若已扣款/);
  const invalid = fixture({ language: 'en', badRedirect: true }); await invalid.settle();
  invalid.nodes.get('restore-receipt').value = 'invalid'; await invalid.submit('restore-form');
  assert.match(invalid.nodes.get('checkout-message').textContent, /Invalid receipt format/);
  await invalid.click('create-order'); invalid.confirmReceipt(); await invalid.click('pay-order');
  assert.match(invalid.nodes.get('checkout-message').textContent, /Payment URL verification failed/);
  const network = fixture({ language: 'en', networkError: true }); await network.settle();
  assert.match(network.nodes.get('availability').textContent, /Could not check checkout/);
  assert.match(network.nodes.get('checkout-message').textContent, /request did not complete/);
});

test('blocked storage preserves the site language and keeps receipt failures visible', async () => {
  const f = fixture({ language: 'en', readError: true, writeError: true }); await f.settle();
  assert.equal(f.document.documentElement.lang, 'en');
  await f.click('create-order');
  assert.match(f.nodes.get('checkout-message').textContent, /browser cannot save/);
  assert.equal(f.calls.filter(call => call.path.endsWith('/orders')).length, 0);
});

test('domestic checkout ignores language changes from another tab and after history navigation', async () => {
  const f = fixture({ restored: true }); await f.settle();
  f.storage.set('clipknife-home-language', 'en'); f.dispatchWindow('storage', { key: 'clipknife-home-language' });
  assert.equal(f.nodes.get('order-state').textContent, '待确认付款');
  f.storage.set('clipknife-home-language', 'zh-CN'); f.dispatchWindow('pageshow', { persisted: true }); await f.settle();
  assert.equal(f.nodes.get('order-state').textContent, '待确认付款');
  assert.equal(f.nodes.get('order-id').textContent, f.order.id);
});
