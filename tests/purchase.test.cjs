const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const core = require('../docs/assets/purchase-core.js');

test('rate-limit delay uses the longer valid hint and safely bounds invalid values and HTTP dates', () => {
  const now = Date.UTC(2026, 10, 16, 0, 0);
  for (const [header, body, expected] of [
    [null, undefined, 60], ['bad header', -1, 60], ['-5', 0, 60], ['1.5', '20', 60],
    ['20', 3, 20], ['3', 20, 20], [' 20 ', 4, 20], ['0', undefined, 1],
    ['999999999999999999999999', undefined, 3600], [null, 9999, 3600],
    [null, Infinity, 60], ['1', 1.5, 1], ['NaN', {}, 60],
    [new Date(now + 11000).toUTCString(), 3, 11], [new Date(now + 11000).toUTCString(), 20, 20],
    [new Date(now - 11000).toUTCString(), undefined, 1], ['2026-11-16', undefined, 60],
  ]) assert.equal(core.retryAfterSeconds(header, body, now), expected, JSON.stringify([header, body]));
});

test('buyer email normalization preserves the local part and validates transport-safe lengths and labels', () => {
  assert.equal(core.normalizeBuyerEmail('  Creator+license@EXAMPLE.COM  '), 'Creator+license@example.com');
  assert.equal(core.normalizeBuyerEmail('owner@xn--bcher-kva.example'), 'owner@xn--bcher-kva.example');
  assert.equal(core.normalizeBuyerEmail('name.tag+trial@sub-domain.example'), 'name.tag+trial@sub-domain.example');
  const maxEmail = 'a'.repeat(64) + '@' + 'b'.repeat(63) + '.' + 'c'.repeat(63) + '.' + 'd'.repeat(61);
  assert.equal(maxEmail.length, 254);
  assert.equal(core.normalizeBuyerEmail(maxEmail), maxEmail);
  for (const email of [null, 12, {}, '', ' ', 'missing-at', 'user@localhost', 'user@@example.com',
    '.user@example.com', 'user.@example.com', 'us..er@example.com', 'user name@example.com',
    'user@-example.com', 'user@example-.com', 'user@example..com', 'user@exa_mple.com',
    'user@example.com.', 'user@' + 'a'.repeat(64) + '.com', 'a'.repeat(65) + '@example.com',
    'a' + maxEmail, 'user@example.com\r\n', '\tuser@example.com', 'user\u0000@example.com', 'user\u007f@example.com',
    '用户@example.com', 'user@例子.example', '"user"@example.com']) {
    assert.throws(() => core.normalizeBuyerEmail(email), /邮箱/, String(email));
  }
});

test('receipt is opaque, recoverable and rejects URL/query injection', () => {
  const receipt = { orderId: 'CK' + 'a'.repeat(32), token: 'b'.repeat(43) };
  assert.deepEqual(core.parseReceipt(core.serializeReceipt(receipt)), receipt);
  const creemReceipt = { ...receipt, orderId: 'CR' + 'f'.repeat(32) };
  assert.deepEqual(core.parseReceipt(core.serializeReceipt(creemReceipt)), creemReceipt);
  for (const input of ['', 'https://example.com/', 'CKwrong:secret', core.serializeReceipt(receipt) + '?x=1']) assert.throws(() => core.parseReceipt(input));
});

test('Creem redirect binds the session to the order and payment environment', () => {
  const order = { id: 'CR' + 'a'.repeat(32), provider: 'creem', mode: 'sandbox' };
  const response = { provider: 'creem', kind: 'redirect', orderId: order.id, mode: order.mode, checkoutId: 'ch_Test', checkoutUrl: 'https://www.creem.io/test/payment/prod_Test/ch_Test' };
  assert.equal(core.validateCheckoutRedirect(response, order), response.checkoutUrl);
  for (const change of [{ orderId: 'CR' + 'b'.repeat(32) }, { mode: 'production' }, { provider: 'alipay' }, { checkoutId: 'ch_Other' },
    { checkoutUrl: 'https://www.creem.io.evil.invalid/test/payment/prod_Test/ch_Test' }, { checkoutUrl: 'https://www.creem.io/payment/prod_Test/ch_Test' },
    { checkoutUrl: 'https://user@www.creem.io/test/payment/prod_Test/ch_Test' }, { checkoutUrl: 'javascript:alert(1)' }]) {
    assert.throws(() => core.validateCheckoutRedirect({ ...response, ...change }, order));
  }
  const live = { ...order, mode: 'production' };
  assert.equal(core.validateCheckoutRedirect({ ...response, mode: 'production', checkoutUrl: 'https://www.creem.io/payment/prod_Test/ch_Test' }, live), 'https://www.creem.io/payment/prod_Test/ch_Test');
  for (const host of ['creem.io', 'www.creem.io']) for (const route of ['payment', 'checkout']) {
    const sandboxUrl = `https://${host}/test/${route}/prod_Test/ch_Test`, liveUrl = `https://${host}/${route}/prod_Test/ch_Test`;
    assert.equal(core.validateCheckoutRedirect({ ...response, checkoutUrl: sandboxUrl }, order), sandboxUrl);
    assert.equal(core.validateCheckoutRedirect({ ...response, mode: 'production', checkoutUrl: liveUrl }, live), liveUrl);
    assert.throws(() => core.validateCheckoutRedirect({ ...response, checkoutUrl: liveUrl }, order));
    assert.throws(() => core.validateCheckoutRedirect({ ...response, mode: 'production', checkoutUrl: sandboxUrl }, live));
  }
});

test('currency is explicit and pending recovery or environment mismatch cannot start another payment', () => {
  assert.equal(core.money(1490, 'USD'), 'USD 14.90');
  assert.equal(core.money(9900, 'CNY'), 'CNY 99.00');
  assert.throws(() => core.money(null, 'USD'));
  assert.throws(() => core.money(1490, ''));
  const order = { provider: 'creem', mode: 'sandbox', state: 'pending', expiresAt: null };
  const catalog = { provider: 'creem', mode: 'sandbox', available: true };
  assert.equal(core.canPay(order, catalog), true);
  assert.equal(core.canPay({ ...order, checkoutRecoveryRequired: true }, catalog), false);
  assert.equal(core.canPay({ ...order, state: 'refunded' }, catalog), false);
  assert.equal(core.canPay(order, { ...catalog, mode: 'production' }), false);
  assert.equal(core.canPay(order, { ...catalog, provider: 'alipay' }), false);
  assert.equal(core.canPay(order, { ...catalog, available: false }), false);
  assert.equal(core.stateLabel({ state: 'disputed' }), '订单争议处理中');
});

test('local expiry only marks pending orders as awaiting confirmation and never closes them', () => {
  const expiresAt = '2026-11-16T00:30:00.000Z', expiry = Date.parse(expiresAt);
  const catalog = { provider: 'alipay', mode: 'production', available: true };
  const order = { provider: 'alipay', state: 'pending', mode: 'production', expiresAt };
  assert.equal(core.stateLabel(order, expiry - 1), '待确认付款');
  assert.equal(core.canPay(order, catalog, expiry - 1), true);
  for (const now of [expiry, expiry + 30 * 60_000]) {
    assert.equal(core.stateLabel(order, now), '已超时，待核对');
    assert.equal(core.canPay(order, catalog, now), false);
    assert.equal(order.state, 'pending');
    assert.equal(core.stateLabel({ ...order, state: 'closed' }, now), '已关闭');
    assert.equal(core.stateLabel({ ...order, state: 'paid' }, now), '已付款');
  }
  assert.equal(core.canPay({ ...order, expiresAt: 'not-a-date' }, catalog, expiry), false);
  assert.equal(core.stateLabel({ ...order, expiresAt: 'not-a-date' }, expiry), '待确认付款');
});
test('payment form is POST-only, environment-pinned and bound to the exact order amount', () => {
  const order = { id: 'CK' + 'a'.repeat(32), mode: 'sandbox', amountFen: 9900 };
  const fields = [
    { name: 'method', value: 'alipay.trade.page.pay' }, { name: 'sign_type', value: 'RSA2' }, { name: 'sign', value: 'test-signature' },
    { name: 'biz_content', value: JSON.stringify({ out_trade_no: order.id, product_code: 'FAST_INSTANT_TRADE_PAY', total_amount: '99.00' }) },
  ];
  const gateway = 'https://openapi-sandbox.dl.alipaydev.com/gateway.do?charset=utf-8';
  assert.equal(core.validatePaymentForm(gateway, 'POST', fields, order).action, gateway);
  for (const action of ['javascript:alert(1)', 'https://evil.invalid/gateway.do', 'https://openapi.alipay.com/gateway.do', 'https://openapi-sandbox.dl.alipaydev.com/other']) assert.throws(() => core.validatePaymentForm(action, 'post', fields, order));
  assert.throws(() => core.validatePaymentForm(gateway, 'GET', fields, order));
  assert.throws(() => core.validatePaymentForm(gateway, 'post', [...fields, fields[0]], order));
  assert.throws(() => core.validatePaymentForm(gateway, 'post', fields, { ...order, amountFen: 1 }));
});
function sdkPostFormFixture() {
  const order = { id: 'CK' + 'a'.repeat(32), mode: 'sandbox', amountFen: 9900 };
  // Official alipay-sdk pageExec POST shape: common parameters in the action URL.
  const query = new URLSearchParams({
    method: 'alipay.trade.page.pay', app_id: '2021000000000000', charset: 'utf-8',
    version: '1.0', sign_type: 'RSA2', timestamp: '2026-11-10 12:00:00',
    return_url: 'http://127.0.0.1:8000/api/payments/return', sign: 'test-signature+/=',
  });
  const action = 'https://openapi-sandbox.dl.alipaydev.com/gateway.do?' + query;
  const fields = [
    { name: 'alipay_sdk', value: 'alipay-sdk-nodejs-test' },
    { name: 'biz_content', value: JSON.stringify({ out_trade_no: order.id, product_code: 'FAST_INSTANT_TRADE_PAY', total_amount: '99.00' }) },
  ];
  return { order, action, fields };
}

test('accepts official SDK POST forms with signed common parameters in the action URL', () => {
  const { order, action, fields } = sdkPostFormFixture();
  const validated = core.validatePaymentForm(action, 'post', fields, order);
  assert.equal(validated.action, action);
  assert.deepEqual(validated.fields, fields);
});

test('sale and historical Alipay forms are bound to their own recorded amounts', () => {
  const { order, action, fields } = sdkPostFormFixture();
  for (const amountFen of [4900, 9900]) {
    const current = { ...order, amountFen, state: 'pending' };
    const catalog = { provider: 'alipay', available: true, mode: current.mode, product: { amountFen: 4900 } };
    const amount = (amountFen / 100).toFixed(2);
    const signedFields = fields.map(field => field.name === 'biz_content' ? { ...field, value: JSON.stringify({ ...JSON.parse(field.value), total_amount: amount }) } : field);
    assert.equal(core.canPay(current, catalog), true);
    assert.equal(core.validatePaymentForm(action, 'post', signedFields, current).action, action);
    assert.throws(() => core.validatePaymentForm(action, 'post', signedFields, { ...current, amountFen: amountFen === 4900 ? 9900 : 4900 }));
  }
});

test('SDK query parameters cannot bypass duplicate, signature, order or amount checks', () => {
  const { order, action, fields } = sdkPostFormFixture();
  for (const name of ['method', 'sign_type', 'sign', 'app_id']) {
    const value = new URL(action).searchParams.get(name);
    assert.throws(() => core.validatePaymentForm(action + '&' + name + '=' + encodeURIComponent(value), 'post', fields, order));
    assert.throws(() => core.validatePaymentForm(action, 'post', [...fields, { name, value }], order));
  }
  const duplicatedBusiness = new URL(action);
  duplicatedBusiness.searchParams.set('biz_content', fields[1].value);
  assert.throws(() => core.validatePaymentForm(duplicatedBusiness.href, 'post', fields, order));
  for (const [name, value] of [['method', 'alipay.trade.refund'], ['sign_type', 'MD5'], ['sign', '']]) {
    const changed = new URL(action);
    changed.searchParams.set(name, value);
    assert.throws(() => core.validatePaymentForm(changed.href, 'post', fields, order));
  }
  assert.throws(() => core.validatePaymentForm(action, 'post', fields, { ...order, id: 'CK' + 'b'.repeat(32) }));
  assert.throws(() => core.validatePaymentForm(action, 'post', fields, { ...order, amountFen: 1 }));
});

test('purchase page retains free access, accessible errors, recovery and safe SDK form rendering', () => {
  const html = fs.readFileSync('docs/purchase/index.html', 'utf8');
  const script = fs.readFileSync('docs/assets/purchase.js', 'utf8');
  assert.match(html, /每台设备可免费试用 7 天/);
  assert.match(html, /role="status" aria-live="polite"/);
  assert.match(html, /id="create-order"[^>]+disabled/);
  assert.match(html, /id="restore-form"/);
  for (const id of ['create-order-form', 'restore-form']) {
    const form = html.match(new RegExp('<form\\b[^>]*id="' + id + '"[^>]*>'))?.[0];
    assert.ok(form, id);
    assert.match(form, /method="post"/i, 'Native submission must never put email or receipt credentials in the URL');
  }
  assert.match(script, /HTMLFormElement\.prototype\.submit\.call\(form\)/);
  assert.doesNotMatch(script, /\.innerHTML\s*=|document\.write|location\.href\s*=.*form/);
  assert.match(script, /controller\.abort\(\)/);
  assert.equal(core.stateLabel({ state: 'pending', mode: 'production' }), '待确认付款');
  assert.equal(core.stateLabel({ state: 'paid', mode: 'sandbox' }), '沙箱付款已确认');
});

test('CSP permits Alipay cashier redirects while initial POSTs stay pinned to the gateway', () => {
  const html = fs.readFileSync('docs/purchase/index.html', 'utf8');
  const policy = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  const directives = Object.fromEntries(policy.split(';').map(value => value.trim().split(/\s+/))
    .filter(parts => parts[0]).map(([name, ...sources]) => [name, sources]));
  assert.deepEqual(directives['form-action'], [
    'https://*.alipay.com',
    'https://openapi-sandbox.dl.alipaydev.com',
    'https://unitradeprod-sandbox.dl.alipaydev.com',
    'https://excashier-sandbox.dl.alipaydev.com',
  ]);
  for (const name of ['default-src', 'script-src', 'style-src', 'img-src', 'connect-src']) {
    assert.deepEqual(directives[name], ["'self'"]);
  }
  for (const name of ['base-uri', 'object-src']) assert.deepEqual(directives[name], ["'none'"]);
  const { order, fields } = sdkPostFormFixture();
  for (const host of ['unitradeprod.alipay.com', 'excashier.alipay.com',
    'unitradeprod-sandbox.dl.alipaydev.com', 'excashier-sandbox.dl.alipaydev.com',
    'openapi.alipay.com.evil.invalid']) {
    for (const mode of ['sandbox', 'production']) {
      assert.throws(() => core.validatePaymentForm(`https://${host}/gateway.do`, 'POST', fields, { ...order, mode }));
    }
  }
});
