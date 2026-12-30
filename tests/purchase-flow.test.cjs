const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { webcrypto } = require('node:crypto');
const core = require('../docs/assets/purchase-core.js');
const { fixture: languageFixture } = require('./helpers/home-language-fixture.cjs');

function alipayForm(order) {
  const action = new URL(order.mode === 'sandbox' ? 'https://openapi-sandbox.dl.alipaydev.com/gateway.do' : 'https://openapi.alipay.com/gateway.do');
  action.search = new URLSearchParams({ method: 'alipay.trade.page.pay', sign_type: 'RSA2', sign: 'fixture-signature' }).toString();
  const biz = JSON.stringify({ out_trade_no: order.id, product_code: 'FAST_INSTANT_TRADE_PAY', total_amount: (order.amountFen / 100).toFixed(2), subject: '素刀买断授权' });
  // Match the installed official SDK: public query parameters, one hidden business field and an inert auto-submit script.
  return `<form action="${action}" method="post"><input type="hidden" name="biz_content" value="${biz.replaceAll('"', '&quot;')}" /></form><script>document.forms[0].submit();</script>`;
}

// Exercises the actual page script with a small DOM/network double; no browser instance or visual claims.
function fixture({ available = true, badRedirect = false, restored = false, language = 'zh-CN', readError = false, writeError = false, serverError = null, serverFields = null, networkError = false, edition = null, serverEdition, downloadsReady = true, mode = 'sandbox', catalogStatus = 200, catalogJson = true, provider = 'creem', orderAmountMinor = provider === 'alipay' ? 8800 : 2000, originalAmountFen = 8800, paymentForm = null, deferPay = false, email = 'creator@example.com', buyerEmailRequired = true, returnedEmail, orderEmail = 'creator@example.com', deferCreate = false, respond = null, sharedStorage = new Map(), tabStorage = new Map(), orderId, sessionReadError = false, sessionWriteError = false, failLocalWrite = () => false, pageUrl } = {}) {
  const original = fs.readFileSync('docs/purchase/index.html', 'utf8');
  const html = edition ? original.replace('<html ', `<html data-edition="${edition}" data-purchases-ready="${downloadsReady}" `) : original;
  const order = { id: orderId ?? (provider === 'alipay' ? 'CK' : 'CR') + 'a'.repeat(32), provider, mode, state: 'pending', buyerEmail: orderEmail, ...(provider === 'alipay' ? { amountFen: orderAmountMinor, currency: 'CNY' } : { amountMinor: orderAmountMinor, currency: 'USD' }), expiresAt: null };
  const storage = sharedStorage, redirects = [], calls = [], submissions = [], downloads = [], timers = new Map();
  let now = 0, timerId = 0, releasePay, releaseCreate;
  const clockOrigin = Date.UTC(2026, 10, 16, 0, 0);
  class ClockDate extends Date { static now() { return clockOrigin + now; } }
  const payReady = new Promise(resolve => { releasePay = resolve; });
  const createReady = new Promise(resolve => { releaseCreate = resolve; });
  storage.set('clipknife-home-language', language);
  if (restored) storage.set(edition === 'global' || language === 'en' ? 'clipknife-payment-global-v1' : 'clipknife-payment-v1', JSON.stringify({ orderId: order.id, token: 'A'.repeat(43) }));
  const url = pageUrl ?? (edition === 'global' || language === 'en' ? 'https://clipknife.net/purchase/?order=private&token=private' : 'https://clipknife.cn/purchase/');
  const dom = languageFixture({ htmlSource: html, scriptSource: fs.readFileSync('docs/assets/purchase-i18n.js', 'utf8'), url, storage, readError, writeError });
  const nodes = new Map(dom.elements.filter(node => node.attributes.id).map(node => [node.attributes.id, node]));
  if (nodes.has('buyer-email')) nodes.get('buyer-email').value = email;
  for (const node of dom.elements) node.removeAttribute = name => { delete node.attributes[name]; };
  if (nodes.has('create-order-form')) nodes.get('create-order-form').reset = () => { nodes.get('buyer-email').value = ''; };
  dom.window.ClipKnifePurchase = { ...core,
    stateLabel: order => core.stateLabel(order, ClockDate.now()),
    canPay: (order, catalog) => core.canPay(order, catalog, ClockDate.now()),
    retryAfterSeconds: (header, body) => core.retryAfterSeconds(header, body, ClockDate.now()),
  };
  dom.window.location.assign = url => redirects.push(url);
  dom.window.history = { replaceState(_state, _unused, url) {
    dom.window.location.href = new URL(url, dom.window.location).href;
  } };
  dom.window.localStorage.removeItem = key => storage.delete(key);
  dom.window.localStorage.key = index => [...storage.keys()][index] ?? null;
  Object.defineProperty(dom.window.localStorage, 'length', { get: () => storage.size });
  const writeLocal = dom.window.localStorage.setItem;
  dom.window.localStorage.setItem = (key, value) => {
    if (failLocalWrite(key, value)) throw new Error('Fixture storage write failed');
    writeLocal(key, value);
  };
  dom.window.sessionStorage = {
    getItem(key) { if (sessionReadError) throw new Error('Session storage denied'); return tabStorage.get(key) ?? null; },
    setItem(key, value) { if (sessionWriteError) throw new Error('Session storage full'); tabStorage.set(key, String(value)); },
    removeItem(key) { if (sessionWriteError) throw new Error('Session storage full'); tabStorage.delete(key); },
    key(index) { return [...tabStorage.keys()][index] ?? null; },
    get length() { return tabStorage.size; },
  };
  function appendChildren(parent, children) {
    for (const child of children) {
      child.parentElement = parent; parent.childNodes.push(child);
      if (!dom.elements.includes(child)) dom.elements.push(child);
    }
  }
  for (const node of dom.elements) {
    node.append = (...children) => appendChildren(node, children);
    node.replaceChildren = (...children) => {
      const discard = child => { for (const descendant of child.childNodes || []) discard(descendant); const index = dom.elements.indexOf(child); if (index !== -1) dom.elements.splice(index, 1); child.parentElement = null; };
      for (const child of node.childNodes) discard(child);
      node.childNodes = []; appendChildren(node, children);
    };
  }
  const body = dom.document.querySelector('body');
  body.append = (...children) => { for (const child of children) { child.parentElement = body; body.childNodes.push(child); dom.elements.push(child); } };
  dom.document.body = body;
  dom.document.createElement = tagName => {
    const attributes = {}, listeners = new Map(), node = { tagName, attributes, listeners, childNodes: [], parentElement: null,
      dataset: {}, hidden: false, textContent: '',
      getAttribute(name) { return attributes[name] ?? null; },
      setAttribute(name, value) { attributes[name] = String(value); },
      addEventListener(name, handler) { if (!listeners.has(name)) listeners.set(name, []); listeners.get(name).push(handler); },
      click() {
        if (this.disabled) return;
        if (tagName === 'a') downloads.push({ href: this.href, filename: this.download });
        for (const handler of listeners.get('click') || []) handler({ preventDefault() {} });
      },
      focus() {},
      append(...children) { for (const child of children) { child.parentElement = this; this.childNodes.push(child); } },
      remove() {
        if (this.parentElement) this.parentElement.childNodes = this.parentElement.childNodes.filter(child => child !== this);
        this.parentElement = null;
        const index = dom.elements.indexOf(this); if (index !== -1) dom.elements.splice(index, 1);
      },
    };
    for (const name of ['id', 'method', 'action', 'type', 'name', 'value']) Object.defineProperty(node, name, {
      get: () => attributes[name] || '', set: value => { attributes[name] = String(value); },
    });
    return node;
  };
  class DOMParser {
    parseFromString(source, contentType) {
      assert.equal(contentType, 'text/html');
      // Reuse the existing HTML DOM double; this tests page control flow, not a browser parser or CSP engine.
      const parsed = languageFixture({ htmlSource: String(source), runScripts: false });
      for (const node of parsed.elements) {
        if (node.tagName === 'input') { node.type = (node.attributes.type || 'text').toLowerCase(); node.name = node.attributes.name || ''; }
        node.querySelectorAll = selector => {
          assert.equal(selector, 'input');
          return parsed.elements.filter(candidate => {
            if (candidate.tagName !== 'input') return false;
            for (let parent = candidate.parentElement; parent; parent = parent.parentElement) if (parent === node) return true;
            return false;
          });
        };
      }
      return parsed.document;
    }
  }
  class HTMLFormElement {
    submit() {
      assert.equal(this.tagName, 'form'); assert.equal(this.parentElement, body);
      submissions.push({ action: this.action, method: this.method, fields: this.childNodes.map(input => ({ name: input.name, type: input.type, value: input.value })) });
    }
  }
  dom.run(fs.readFileSync('docs/assets/purchase.js', 'utf8'), {
    Error, AbortController, AbortSignal, URL, Blob, Uint8Array, crypto: webcrypto, btoa, DOMParser, HTMLFormElement, Date: ClockDate,
    sessionStorage: dom.window.sessionStorage,
    setTimeout: (callback, delay) => { const id = ++timerId; timers.set(id, { callback, at: now + delay }); return id; },
    clearTimeout: id => timers.delete(id),
    navigator: { clipboard: { writeText: async () => {} } },
    fetch: async (path, options) => {
      calls.push({ path, options });
      const override = respond ? await respond(path, options) : null;
      if (override) return override;
      const responseEdition = serverEdition === undefined ? dom.window.ClipKnifeSite.edition : serverEdition;
      if (networkError) throw new TypeError('Failed to fetch');
      if (path.endsWith('/catalog') && (catalogStatus !== 200 || !catalogJson)) return new Response(catalogJson ? JSON.stringify({ code: 'INTERNAL_ERROR' }) : '<html>404 Not Found</html>', { status: catalogStatus, headers: { 'content-type': catalogJson ? 'application/json' : 'text/html' } });
      if (serverError && path.endsWith('/orders')) return Response.json({ code: serverError, message: '服务端原始错误不应直接展示', ...(serverFields ? { data: { fields: serverFields } } : {}) }, { status: 503, headers: responseEdition ? { 'X-ClipKnife-Edition': responseEdition } : {} });
      let data;
      if (path.endsWith('/catalog')) data = { provider, mode, available, buyerEmailRequired,
        product: { id: 'clipknife-perpetual', ...(provider === 'alipay' ? { amountFen: 8800, amountMinor: 8800, originalAmountFen, originalAmountMinor: originalAmountFen, currency: 'CNY' } : { amountMinor: 2000, currency: 'USD', taxMode: 'exclusive' }), deviceLimit: 2 } };
      else if (path.endsWith('/pay')) {
        if (deferPay) await payReady;
        data = provider === 'alipay' ? { form: paymentForm ? paymentForm(alipayForm(order), order) : alipayForm(order) }
          : { provider: 'creem', kind: 'redirect', orderId: order.id, mode: order.mode,
            checkoutId: 'ch_Test', checkoutUrl: badRedirect ? 'https://evil.invalid/ch_Test' : 'https://creem.io/test/checkout/prod_Test/ch_Test' };
      }
      else {
        if (path.endsWith('/orders') && options.method === 'POST') {
          if (deferCreate) await createReady;
          const submitted = JSON.parse(options.body);
          order.buyerEmail = returnedEmail === undefined ? submitted.buyerEmail : returnedEmail;
        }
        data = order;
      }
      return Response.json({ code: 'OK', data }, { headers: responseEdition ? { 'X-ClipKnife-Edition': responseEdition } : {} });
    },
  });
  const settle = async () => { for (let index = 0; index < 5; index++) await new Promise(resolve => setImmediate(resolve)); };
  const fire = async (id, event, respectDisabled = true) => {
    if (event === 'click' && respectDisabled && nodes.get(id).disabled) return;
    for (const handler of nodes.get(id).listeners.get(event) || []) handler({ preventDefault() {} });
    if (event === 'click' && id === 'create-order' && nodes.has('create-order-form')) {
      for (const handler of nodes.get('create-order-form').listeners.get('submit') || []) handler({ preventDefault() {} });
    }
    await settle();
  };
  const advance = async milliseconds => {
    const target = now + milliseconds;
    for (let count = 0; count < 100; count++) {
      const next = [...timers].filter(([, timer]) => timer.at <= target).sort((a, b) => a[1].at - b[1].at)[0];
      if (!next) { now = target; return; }
      const [id, timer] = next; now = timer.at; timers.delete(id); timer.callback(); await settle();
    }
    throw new Error('Fixture timer loop exceeded its limit');
  };
  return { ...dom, nodes, storage, tabStorage, redirects, submissions, downloads, calls, order, settle, advance, releasePay, releaseCreate, timers,
    sessionFailure: ({ read = false, write = false } = {}) => { sessionReadError = read; sessionWriteError = write; },
    localWriteFailure: predicate => { failLocalWrite = predicate; },
    respond: value => { respond = value; },
    available: (value) => { available = value; },
    catalogResponse: (status, json = true) => { catalogStatus = status; catalogJson = json; },
    serverError: value => { serverError = value; },
    networkError: value => { networkError = value; },
    inputEmail: async value => { nodes.get('buyer-email').value = value; await fire('buyer-email', 'input'); },
    click: id => fire(id, 'click'), dispatchClick: id => fire(id, 'click', false), submit: id => fire(id, 'submit'),
    cspViolation: (event = {}) => dom.document.dispatchEvent({ type: 'securitypolicyviolation', effectiveDirective: 'form-action', violatedDirective: 'form-action', disposition: 'enforce', ...event }),
  };
}

function limited(scope, seconds, header) {
  return Response.json({ code: 'PAYMENT_RATE_LIMITED', message: 'private server detail', data: { scope, retryAfterSeconds: seconds } },
    { status: 429, headers: header === undefined ? {} : { 'Retry-After': header } });
}

function assertArchived(storage, key, receipt) {
  const { savedAt, ...stored } = JSON.parse(storage.get(key));
  assert.deepEqual(stored, receipt, 'The archive contains only the original order ID and token');
  if (savedAt !== undefined) assert.ok(Number.isSafeInteger(savedAt) && savedAt >= Date.UTC(2026, 10, 16), 'The archive timestamp uses the fixture clock in milliseconds');
}

function assertOrderUrl(f, orderId) {
  const url = new URL(f.window.location.href);
  assert.deepEqual([...url.searchParams], orderId ? [['order_id', orderId]] : [], 'Only the selected public order ID may remain in the address');
  assert.equal(url.hash, '');
}

const recoveryEditions = [
  { provider: 'alipay', edition: 'cn', language: 'zh-CN', prefix: 'CK', host: 'clipknife.cn', key: 'clipknife-payment-v1' },
  { provider: 'creem', edition: 'global', language: 'en', prefix: 'CR', host: 'clipknife.net', key: 'clipknife-payment-global-v1' },
];

function assertRecoveryEntry(f, orderId) {
  assert.equal(f.nodes.get('recovery-entry').hidden, false);
  assert.equal(f.nodes.get('create-order-form').hidden, true);
  assert.equal(f.nodes.get('order-panel').hidden, true);
  assert.equal(f.nodes.get('create-order').disabled, true);
  assert.equal(f.nodes.get('recovery-order-id').textContent, orderId);
  assert.notEqual(f.nodes.get('recovery-message').dataset.error, 'true');
  assert.notEqual(f.nodes.get('checkout-message').dataset.error, 'true');
  assert.equal(f.calls.filter(call => call.options.method === 'POST').length, 0);
  assert.equal(f.redirects.length + f.submissions.length, 0);
}

test('a clean purchase URL opens a clean purchase form without an order recovery warning', async () => {
  for (const config of recoveryEditions) {
    const f = fixture({ ...config, pageUrl: 'https://' + config.host + '/purchase/' }); await f.settle();
    assert.equal(f.nodes.get('recovery-entry').hidden, true);
    assert.equal(f.nodes.get('create-order-form').hidden, false);
    assert.equal(f.nodes.get('create-order').disabled, false);
    assert.equal(f.nodes.get('order-panel').hidden, true);
    assert.notEqual(f.nodes.get('checkout-message').dataset.error, 'true');
    assert.equal(f.calls.filter(call => call.path.includes('/orders')).length, 0);
    assertOrderUrl(f, null);
  }
});

test('an order URL without a receipt uses a neutral recovery entry until the visitor explicitly starts a new purchase', async () => {
  for (const config of recoveryEditions) {
    const orderId = config.prefix + 'a'.repeat(32);
    const f = fixture({ ...config, pageUrl: 'https://' + config.host + '/purchase/?order_id=' + orderId + '&token=untrusted' }); await f.settle();
    assertRecoveryEntry(f, orderId);
    assert.match(f.nodes.get('recovery-message').textContent, config.language === 'en' ? /receipt/i : /凭证/);
    assert.equal(f.nodes.get('save-recovery-receipt').hidden, true);
    assert.equal(f.calls.filter(call => call.path.includes('/orders')).length, 0);
    await f.submit('create-order-form'); await f.dispatchClick('create-order');
    assertRecoveryEntry(f, orderId);
    assertOrderUrl(f, orderId);
    await f.click('start-new-purchase');
    assert.equal(f.nodes.get('recovery-entry').hidden, true);
    assert.equal(f.nodes.get('create-order-form').hidden, false);
    assert.equal(f.nodes.get('create-order').disabled, false);
    assert.notEqual(f.nodes.get('checkout-message').dataset.error, 'true');
    assert.match(f.nodes.get('checkout-message').textContent, config.language === 'en' ? /email|purchase/i : /邮箱|购买/);
    assert.equal(f.tabStorage.get(config.key + '-tab'), 'null');
    assert.equal(f.calls.filter(call => call.path.includes('/orders')).length, 0);
    assertOrderUrl(f, null);
  }
});

test('automatic recovery hides purchasing while loading and after NOT_FOUND without discarding the saved receipt', async () => {
  for (const config of recoveryEditions) {
    const receipt = { orderId: config.prefix + 'a'.repeat(32), token: 'A'.repeat(43) };
    const sharedStorage = new Map([[config.key, JSON.stringify(receipt)]]);
    let release;
    const pending = new Promise(resolve => { release = resolve; });
    const f = fixture({ ...config, sharedStorage, respond: path => path.endsWith('/' + receipt.orderId) ? pending : null });
    await f.settle();
    assertRecoveryEntry(f, receipt.orderId);
    await f.submit('create-order-form');
    assert.equal(f.calls.filter(call => call.options.method === 'POST').length, 0);
    release(Response.json({ code: 'NOT_FOUND', message: 'internal fixture detail' }, { status: 404, headers: { 'X-ClipKnife-Edition': config.edition } }));
    await f.settle();
    assertRecoveryEntry(f, receipt.orderId);
    assert.match(f.nodes.get('recovery-message').textContent, config.language === 'en' ? /restor|recover/i : /恢复/);
    assert.doesNotMatch(f.nodes.get('recovery-message').textContent, /internal fixture detail|NOT_FOUND/);
    assert.deepEqual(JSON.parse(f.tabStorage.get(config.key + '-tab')), receipt);
    assert.deepEqual(JSON.parse(sharedStorage.get(config.key)), receipt);
    assertArchived(sharedStorage, config.key + '-order-' + receipt.orderId, receipt);
    assertOrderUrl(f, receipt.orderId);
    await f.submit('create-order-form'); await f.dispatchClick('create-order');
    assert.equal(f.calls.filter(call => call.options.method === 'POST').length, 0);
    await f.click('save-recovery-receipt');
    assert.equal(f.downloads.length, 1);
    assert.equal(await (await fetch(f.downloads[0].href)).text(), core.serializeReceipt(receipt));
    await f.advance(1000);
    f.respond(null); f.order.state = 'paid'; f.order.activationCode = 'fixture-recovered-after-not-found';
    await f.click('retry-recovery');
    assert.equal(f.nodes.get('recovery-entry').hidden, true);
    assert.equal(f.nodes.get('order-panel').hidden, false);
    assert.equal(f.nodes.get('order-id').textContent, receipt.orderId);
    assert.equal(f.nodes.get('activation-code').textContent, 'fixture-recovered-after-not-found');
    assert.equal(f.calls.filter(call => call.options.method === 'POST').length, 0);
    assert.deepEqual(JSON.parse(f.tabStorage.get(config.key + '-tab')), receipt);
  }
});

test('automatic recovery survives network, unavailable-source and JSON or HTML throttling errors and can recover the paid order', async () => {
  for (const config of recoveryEditions) {
    for (const failure of ['network', 'unavailable', 'json429', 'html429']) {
      const receipt = { orderId: config.prefix + 'a'.repeat(32), token: 'A'.repeat(43) };
      const sharedStorage = new Map([[config.key, JSON.stringify(receipt)]]);
      const f = fixture({ ...config, sharedStorage, mode: 'production', respond: path => {
        if (!path.endsWith('/' + receipt.orderId)) return null;
        if (failure === 'network') throw new TypeError('Failed to fetch');
        if (failure === 'unavailable') return Response.json({ code: 'PAYMENT_CLIENT_IP_UNAVAILABLE' }, { status: 503, headers: { 'X-ClipKnife-Edition': config.edition } });
        return failure === 'json429' ? limited('query', 3) : new Response('<html>Too Many Requests</html>', { status: 429, headers: { 'Retry-After': '3' } });
      } }); await f.settle();
      assertRecoveryEntry(f, receipt.orderId);
      assert.deepEqual(JSON.parse(f.tabStorage.get(config.key + '-tab')), receipt);
      assertArchived(sharedStorage, config.key + '-order-' + receipt.orderId, receipt);
      assertOrderUrl(f, receipt.orderId);
      const before = f.calls.length;
      if (failure.endsWith('429')) {
        assert.equal(f.nodes.get('retry-recovery').disabled, true);
        await f.dispatchClick('retry-recovery'); await f.submit('create-order-form');
        assert.equal(f.calls.length, before, 'Local cooldown must not issue repeated recovery or create requests');
      }
      f.order.state = 'paid'; f.order.activationCode = 'fixture-recovery-license'; f.respond(null);
      if (failure.endsWith('429')) await f.advance(3000);
      else await f.click('retry-recovery');
      assert.equal(f.nodes.get('recovery-entry').hidden, true, failure);
      assert.equal(f.nodes.get('order-panel').hidden, false, failure);
      assert.equal(f.nodes.get('create-order-form').hidden, true, failure);
      assert.equal(f.nodes.get('order-id').textContent, receipt.orderId, failure);
      assert.equal(f.nodes.get('activation-code').textContent, 'fixture-recovery-license', failure);
      assert.equal(f.calls.filter(call => call.options.method === 'POST').length, 0, failure);
      assert.ok(f.calls.filter(call => call.path.endsWith('/' + receipt.orderId)).every(call => call.options.headers.authorization === 'Bearer ' + receipt.token));
      assert.deepEqual(JSON.parse(f.tabStorage.get(config.key + '-tab')), receipt);
    }
  }
});

test('starting a new purchase after failed recovery preserves older receipts and uses a fresh token only after explicit purchase', async () => {
  for (const config of recoveryEditions) {
    const old = { orderId: config.prefix + 'a'.repeat(32), token: 'A'.repeat(43) };
    const sibling = { orderId: config.prefix + 'c'.repeat(32), token: 'C'.repeat(43) };
    const sharedStorage = new Map([[config.key, JSON.stringify(old)], [config.key + '-order-' + sibling.orderId, JSON.stringify(sibling)]]);
    const f = fixture({ ...config, sharedStorage, orderId: config.prefix + 'b'.repeat(32), respond: path => path.endsWith('/' + old.orderId)
      ? Response.json({ code: 'NOT_FOUND' }, { status: 404, headers: { 'X-ClipKnife-Edition': config.edition } }) : null }); await f.settle();
    assertRecoveryEntry(f, old.orderId);
    await f.click('start-new-purchase');
    assert.equal(f.nodes.get('recovery-entry').hidden, true);
    assert.equal(f.nodes.get('create-order-form').hidden, false);
    assert.equal(f.tabStorage.get(config.key + '-tab'), 'null');
    assert.deepEqual(JSON.parse(sharedStorage.get(config.key)), old);
    assertArchived(sharedStorage, config.key + '-order-' + old.orderId, old);
    assertArchived(sharedStorage, config.key + '-order-' + sibling.orderId, sibling);
    assertOrderUrl(f, null);
    assert.equal(f.calls.filter(call => call.options.method === 'POST').length, 0);
    await f.inputEmail('new-buyer@example.com'); await f.click('create-order');
    const created = f.calls.filter(call => call.path.endsWith('/orders') && call.options.method === 'POST');
    assert.equal(created.length, 1);
    const current = JSON.parse(f.tabStorage.get(config.key + '-tab'));
    assert.notEqual(current.token, old.token); assert.notEqual(current.token, sibling.token);
    assert.equal(created[0].options.headers.authorization, 'Bearer ' + current.token);
    assert.equal(JSON.parse(created[0].options.body).buyerEmail, 'new-buyer@example.com');
    assert.equal(f.nodes.get('order-id').textContent, f.order.id);
    assert.equal(f.nodes.get('recovery-entry').hidden, true);
    assertArchived(sharedStorage, config.key + '-order-' + old.orderId, old);
    assertArchived(sharedStorage, config.key + '-order-' + sibling.orderId, sibling);
    assertOrderUrl(f, f.order.id);
  }
});

test('a failed manual or history restore keeps the current paid order and uses its existing explicit error feedback', async () => {
  for (const config of recoveryEditions) {
    const f = fixture({ ...config, restored: true, mode: 'production' }); await f.settle();
    f.order.state = 'paid'; f.order.activationCode = 'fixture-existing-paid-license'; await f.click('refresh-order');
    const own = JSON.parse(f.tabStorage.get(config.key + '-tab'));
    const other = { orderId: config.prefix + 'b'.repeat(32), token: 'B'.repeat(43) };
    f.storage.set(config.key + '-order-' + other.orderId, JSON.stringify(other));
    f.dispatchWindow('storage', { key: config.key + '-order-' + other.orderId });
    f.respond((path, request) => {
      assert.equal(path, '/api/payments/orders/' + other.orderId);
      assert.equal(request.headers.authorization, 'Bearer ' + other.token);
      return Response.json({ code: 'NOT_FOUND' }, { status: 404, headers: { 'X-ClipKnife-Edition': config.edition } });
    });
    for (const method of ['manual', 'history']) {
      if (method === 'manual') { f.nodes.get('restore-receipt').value = core.serializeReceipt(other); await f.submit('restore-form'); }
      else { f.nodes.get('local-order-list').childNodes.find(node => node.textContent === other.orderId).click(); await f.settle(); }
      assert.equal(f.nodes.get('recovery-entry').hidden, true, method);
      assert.equal(f.nodes.get('order-panel').hidden, false, method);
      assert.equal(f.nodes.get('create-order-form').hidden, true, method);
      assert.equal(f.nodes.get('order-id').textContent, own.orderId, method);
      assert.equal(f.nodes.get('activation-code').textContent, 'fixture-existing-paid-license', method);
      assert.equal(f.nodes.get('checkout-message').dataset.error, 'true', method);
      assert.match(f.nodes.get('checkout-message').textContent, config.language === 'en' ? /order.*not.*found|receipt.*invalid/i : /订单不存在|凭证无效/);
      assert.deepEqual(JSON.parse(f.tabStorage.get(config.key + '-tab')), own);
      assertOrderUrl(f, own.orderId);
    }
    assert.equal(f.calls.filter(call => call.options.method === 'POST').length, 0);
  }
});

test('two checkout tabs keep distinct receipts through payment, reload and history return', async () => {
  for (const [provider, edition, language, prefix] of [['alipay', 'cn', 'zh-CN', 'CK'], ['creem', 'global', 'en', 'CR']]) {
    const sharedStorage = new Map(), tabA = new Map(), tabB = new Map();
    const options = { provider, edition, language, sharedStorage };
    const key = edition === 'global' ? 'clipknife-payment-global-v1' : 'clipknife-payment-v1';
    const a = fixture({ ...options, tabStorage: tabA, orderId: prefix + 'a'.repeat(32) });
    const b = fixture({ ...options, tabStorage: tabB, orderId: prefix + 'b'.repeat(32) });
    await a.settle(); await b.settle();
    await Promise.all([a.click('create-order'), b.click('create-order')]);
    const receiptA = JSON.parse(tabA.get(key + '-tab'));
    const receiptB = JSON.parse(tabB.get(key + '-tab'));
    assert.equal(receiptA.orderId, a.order.id);
    assert.equal(receiptB.orderId, b.order.id);
    assertOrderUrl(a, a.order.id);
    assertOrderUrl(b, b.order.id);
    assert.notEqual(receiptA.token, receiptB.token);
    assertArchived(sharedStorage, key + '-order-' + a.order.id, receiptA);
    assertArchived(sharedStorage, key + '-order-' + b.order.id, receiptB);
    // A second tab becoming the most recent purchase must not change A's bearer.
    sharedStorage.set(key, JSON.stringify(receiptB));
    a.dispatchWindow('storage', { key, newValue: JSON.stringify(receiptB) });
    await a.click('pay-order');
    const pay = a.calls.find(call => call.path.endsWith('/pay'));
    assert.equal(pay.path, '/api/payments/orders/' + a.order.id + '/pay');
    assert.equal(pay.options.headers.authorization, 'Bearer ' + receiptA.token);
    assert.equal(a.redirects.length + a.submissions.length, 1);
    a.order.state = 'paid'; a.order.activationCode = 'fixture-A-activation';
    const respond = (path, request) => {
      const current = path === '/api/payments/orders/' + a.order.id ? a.order : path === '/api/payments/orders/' + b.order.id ? b.order : null;
      if (!current) return null;
      const receipt = current === a.order ? receiptA : receiptB;
      assert.equal(request.headers.authorization, 'Bearer ' + receipt.token);
      return Response.json({ code: 'OK', data: current }, { headers: { 'X-ClipKnife-Edition': edition } });
    };
    // A full navigation in the same tab retains sessionStorage across provider checkout.
    const returned = fixture({ ...options, tabStorage: tabA, orderId: a.order.id, respond }); await returned.settle();
    assert.equal(returned.nodes.get('order-id').textContent, a.order.id);
    assert.equal(returned.nodes.get('activation-code').textContent, 'fixture-A-activation');
    assert.equal(returned.calls.filter(call => call.options.method === 'POST').length, 0);
    a.respond(respond); a.dispatchWindow('pagehide', { persisted: true });
    a.dispatchWindow('pageshow', { persisted: true }); await a.settle();
    assert.equal(a.nodes.get('order-id').textContent, a.order.id);
    assert.equal(a.nodes.get('activation-code').textContent, 'fixture-A-activation');
    assert.equal(JSON.parse(tabA.get(key + '-tab')).token, receiptA.token);
  }
});

test('legacy receipts migrate into the current tab once and remain isolated between regional editions', async () => {
  const domesticKey = 'clipknife-payment-v1', globalKey = 'clipknife-payment-global-v1';
  const domestic = { orderId: 'CK' + 'a'.repeat(32), token: 'A'.repeat(43) };
  const international = { orderId: 'CR' + 'b'.repeat(32), token: 'B'.repeat(43) };
  const sharedStorage = new Map([[domesticKey, JSON.stringify(domestic)], [globalKey, JSON.stringify(international)]]);
  for (const [provider, edition, language, key, own] of [['alipay', 'cn', 'zh-CN', domesticKey, domestic], ['creem', 'global', 'en', globalKey, international]]) {
    const tabStorage = new Map();
    const f = fixture({ provider, edition, language, sharedStorage, tabStorage, orderId: own.orderId }); await f.settle();
    assert.deepEqual(JSON.parse(tabStorage.get(key + '-tab')), own);
    assertArchived(sharedStorage, key + '-order-' + own.orderId, own);
    assert.equal(f.nodes.get('order-id').textContent, own.orderId);
    assertOrderUrl(f, own.orderId);
    assert.ok(f.calls.filter(call => call.path.includes('/orders/')).every(call => call.options.headers.authorization === 'Bearer ' + own.token));
    const replacement = { orderId: (edition === 'cn' ? 'CK' : 'CR') + 'c'.repeat(32), token: 'C'.repeat(43) };
    sharedStorage.set(key, JSON.stringify(replacement));
    f.dispatchWindow('pagehide', { persisted: true }); f.dispatchWindow('pageshow', { persisted: true }); await f.settle();
    assert.equal(f.nodes.get('order-id').textContent, own.orderId);
    assert.deepEqual(JSON.parse(tabStorage.get(key + '-tab')), own);
  }
});

test('starting another purchase clears only this tab and preserves other tabs and durable order receipts', async () => {
  for (const [provider, edition, language, prefix] of [['alipay', 'cn', 'zh-CN', 'CK'], ['creem', 'global', 'en', 'CR']]) {
    const key = edition === 'global' ? 'clipknife-payment-global-v1' : 'clipknife-payment-v1';
    const own = { orderId: prefix + 'a'.repeat(32), token: 'A'.repeat(43) };
    const other = { orderId: prefix + 'b'.repeat(32), token: 'B'.repeat(43) };
    const sharedStorage = new Map([[key, JSON.stringify(other)], [key + '-order-' + own.orderId, JSON.stringify(own)], [key + '-order-' + other.orderId, JSON.stringify(other)]]);
    const tabStorage = new Map([[key + '-tab', JSON.stringify(own)]]);
    const f = fixture({ provider, edition, language, sharedStorage, tabStorage, orderId: own.orderId }); await f.settle();
    f.order.state = 'paid'; await f.click('refresh-order');
    sharedStorage.set(key, JSON.stringify(other));
    await f.click('new-order');
    assert.equal(tabStorage.get(key + '-tab'), 'null');
    assertOrderUrl(f, null);
    assert.deepEqual(JSON.parse(sharedStorage.get(key)), other);
    assertArchived(sharedStorage, key + '-order-' + own.orderId, own);
    assertArchived(sharedStorage, key + '-order-' + other.orderId, other);
    assert.equal(f.nodes.get('create-order-form').hidden, false);
    const reload = fixture({ provider, edition, language, sharedStorage, tabStorage, orderId: prefix + 'c'.repeat(32), pageUrl: f.window.location.href }); await reload.settle();
    assert.equal(reload.nodes.get('order-panel').hidden, true, 'Explicit empty-tab state must not fall back to a different purchase');
    assert.equal(reload.calls.filter(call => call.path.includes('/orders/')).length, 0);
    assert.equal(reload.nodes.get('create-order').disabled, false);
  }
});

test('receipt storage failures stop creation and payment before an unrecoverable handoff', async () => {
  for (const [provider, edition, language] of [['alipay', 'cn', 'zh-CN'], ['creem', 'global', 'en']]) {
    const key = edition === 'global' ? 'clipknife-payment-global-v1' : 'clipknife-payment-v1';
    const denied = fixture({ provider, edition, language, sessionWriteError: true }); await denied.settle(); await denied.click('create-order');
    assert.equal(denied.calls.filter(call => call.options.method === 'POST').length, 0);
    assert.equal(denied.redirects.length + denied.submissions.length, 0);
    for (const target of ['session', 'archive', 'legacy']) {
      const f = fixture({ provider, edition, language }); await f.settle(); await f.click('create-order');
      const receipt = JSON.parse(f.tabStorage.get(key + '-tab'));
      if (target === 'session') f.sessionFailure({ write: true });
      else f.localWriteFailure(storageKey => target === 'archive' ? storageKey.startsWith(key + '-order-') : storageKey === key);
      await f.click('pay-order');
      assert.equal(f.calls.filter(call => call.path.endsWith('/pay')).length, 0, target);
      assert.equal(f.submissions.length + f.redirects.length, 0, target);
      assert.equal(f.nodes.get('order-id').textContent, receipt.orderId, target);
      assert.deepEqual(JSON.parse(f.tabStorage.get(key + '-tab')), receipt, target);
      assertArchived(f.storage, key + '-order-' + receipt.orderId, receipt);
      assert.equal(f.nodes.get('checkout-message').dataset.error, 'true', target);
      f.sessionFailure(); f.localWriteFailure(() => false); await f.click('pay-order');
      assert.equal(f.calls.filter(call => call.path.endsWith('/pay')).length, 1, target);
      assert.equal(f.submissions.length + f.redirects.length, 1, target);
    }
  }
});

test('a lost create response retries the same tab token after another tab purchases and after reload', async () => {
  for (const [provider, edition, language, prefix] of [['alipay', 'cn', 'zh-CN', 'CK'], ['creem', 'global', 'en', 'CR']]) {
    const key = edition === 'global' ? 'clipknife-payment-global-v1' : 'clipknife-payment-v1';
    const sharedStorage = new Map(), tabStorage = new Map();
    const a = fixture({ provider, edition, language, sharedStorage, tabStorage, orderId: prefix + 'a'.repeat(32) });
    const b = fixture({ provider, edition, language, sharedStorage, orderId: prefix + 'b'.repeat(32) });
    await a.settle(); await b.settle();
    a.respond(path => { if (path.endsWith('/orders')) throw new TypeError('Fixture response lost after server commit'); return null; });
    await a.click('create-order');
    const first = a.calls.find(call => call.path.endsWith('/orders'));
    const draft = JSON.parse(tabStorage.get(key + '-tab'));
    assert.equal(first.options.headers.authorization, 'Bearer ' + draft.token);
    assert.equal(draft.orderId, undefined);
    await b.click('create-order');
    assert.notEqual(JSON.parse(sharedStorage.get(key)).token, draft.token);
    const retry = fixture({ provider, edition, language, sharedStorage, tabStorage, orderId: a.order.id }); await retry.settle();
    assert.equal(retry.nodes.get('order-panel').hidden, true);
    await retry.click('create-order');
    const repeated = retry.calls.find(call => call.path.endsWith('/orders'));
    assert.equal(repeated.options.headers.authorization, first.options.headers.authorization);
    assert.equal(retry.nodes.get('order-id').textContent, a.order.id);
    assert.equal(JSON.parse(sharedStorage.get(key + '-order-' + a.order.id)).token, draft.token);
  }
});

test('archive failure after server creation retains the draft token for an explicit idempotent retry', async () => {
  const key = 'clipknife-payment-global-v1';
  const f = fixture({ provider: 'creem', edition: 'global', language: 'en', failLocalWrite: storageKey => storageKey.startsWith(key + '-order-') });
  await f.settle(); await f.click('create-order');
  const first = f.calls.find(call => call.path.endsWith('/orders'));
  assert.ok(first);
  assert.equal(f.redirects.length, 0);
  assert.equal(f.nodes.get('checkout-message').dataset.error, 'true');
  f.localWriteFailure(() => false);
  await f.click('create-order');
  const posts = f.calls.filter(call => call.path.endsWith('/orders'));
  assert.equal(posts.length, 2);
  assert.equal(posts[1].options.headers.authorization, first.options.headers.authorization);
  assert.equal(f.nodes.get('order-id').textContent, f.order.id);
  assert.equal(JSON.parse(f.storage.get(key + '-order-' + f.order.id)).orderId, f.order.id);
});

test('local order history exposes only order IDs and switches orders only after an explicit verified GET', async () => {
  for (const [provider, edition, language, prefix] of [['alipay', 'cn', 'zh-CN', 'CK'], ['creem', 'global', 'en', 'CR']]) {
    const key = edition === 'global' ? 'clipknife-payment-global-v1' : 'clipknife-payment-v1';
    const own = { orderId: prefix + 'a'.repeat(32), token: 'A'.repeat(43) };
    const other = { orderId: prefix + 'b'.repeat(32), token: 'B'.repeat(43) };
    const sharedStorage = new Map([[key, JSON.stringify(own)], [key + '-order-' + other.orderId, JSON.stringify(other)]]);
    const f = fixture({ provider, edition, language, sharedStorage, orderId: own.orderId }); await f.settle();
    const history = () => f.nodes.get('local-order-list').childNodes.filter(node => node.tagName === 'button');
    assert.equal(f.nodes.get('local-orders').hidden, false);
    assert.deepEqual(history().map(button => button.textContent).sort(), [own.orderId, other.orderId].sort());
    for (const button of history()) {
      assert.equal(button.type, 'button');
      assert.equal(button.className, 'button-secondary local-order-button');
      assert.doesNotMatch(JSON.stringify(button.attributes) + button.textContent + JSON.stringify(button.dataset), /A{43}|B{43}|@/);
    }
    const before = f.calls.length;
    f.respond((path, request) => {
      assert.equal(path, '/api/payments/orders/' + other.orderId);
      assert.equal(request.headers.authorization, 'Bearer ' + other.token);
      return Response.json({ code: 'NOT_FOUND', message: 'fixture not found' }, { status: 404, headers: { 'X-ClipKnife-Edition': edition } });
    });
    history().find(button => button.textContent === other.orderId).click(); await f.settle();
    assert.equal(f.calls.length, before + 1);
    assert.equal(f.nodes.get('order-id').textContent, own.orderId);
    assertOrderUrl(f, own.orderId);
    assert.deepEqual(JSON.parse(f.tabStorage.get(key + '-tab')), own);
    assert.deepEqual(JSON.parse(sharedStorage.get(key)), own);
    f.respond(() => Response.json({ code: 'OK', data: { ...f.order, id: own.orderId } }, { headers: { 'X-ClipKnife-Edition': edition } }));
    history().find(button => button.textContent === other.orderId).click(); await f.settle();
    assert.equal(f.nodes.get('order-id').textContent, own.orderId, 'A mismatched response cannot switch the selected order');
    assert.deepEqual(JSON.parse(f.tabStorage.get(key + '-tab')), own);
    f.respond(() => Response.json({ code: 'OK', data: { ...f.order, id: other.orderId, state: 'paid', activationCode: 'fixture-history-license' } }, { headers: { 'X-ClipKnife-Edition': edition } }));
    history().find(button => button.textContent === other.orderId).click(); await f.settle();
    assert.equal(f.nodes.get('order-id').textContent, other.orderId);
    assertOrderUrl(f, other.orderId);
    assert.equal(f.nodes.get('activation-code').textContent, 'fixture-history-license');
    assert.deepEqual(JSON.parse(f.tabStorage.get(key + '-tab')), other);
    assert.equal(f.calls.filter(call => call.options.method === 'POST').length, 0);
    assert.equal(f.redirects.length + f.submissions.length, 0);
    assert.ok([...sharedStorage.values()].every(value => !String(value).includes('fixture-history-license')));
  }
});

test('an explicit return order ID selects its archived receipt instead of the current tab or latest purchase', async () => {
  for (const [provider, edition, language, prefix, host] of [['alipay', 'cn', 'zh-CN', 'CK', 'clipknife.cn'], ['creem', 'global', 'en', 'CR', 'clipknife.net']]) {
    const key = edition === 'global' ? 'clipknife-payment-global-v1' : 'clipknife-payment-v1';
    const a = { orderId: prefix + 'a'.repeat(32), token: 'A'.repeat(43) }, b = { orderId: prefix + 'b'.repeat(32), token: 'B'.repeat(43) };
    const sharedStorage = new Map([[key, JSON.stringify(b)], [key + '-order-' + a.orderId, JSON.stringify(a)]]);
    const tabStorage = new Map([[key + '-tab', JSON.stringify(b)]]);
    const f = fixture({ provider, edition, language, sharedStorage, tabStorage, orderId: a.orderId,
      pageUrl: 'https://' + host + '/purchase/?order_id=' + a.orderId + '&token=untrusted&paid=1#token=untrusted' }); await f.settle();
    const queries = f.calls.filter(call => call.path.includes('/orders/'));
    assert.equal(queries.length, 1);
    assert.equal(queries[0].path, '/api/payments/orders/' + a.orderId);
    assert.equal(queries[0].options.headers.authorization, 'Bearer ' + a.token);
    assert.deepEqual(JSON.parse(tabStorage.get(key + '-tab')), a);
    assert.equal(f.nodes.get('order-id').textContent, a.orderId);
    assertOrderUrl(f, a.orderId);
    tabStorage.set(key + '-tab', JSON.stringify(b));
    sharedStorage.set(key, JSON.stringify(b));
    const refreshed = fixture({ provider, edition, language, sharedStorage, tabStorage, orderId: a.orderId, pageUrl: f.window.location.href }); await refreshed.settle();
    assert.equal(refreshed.nodes.get('order-id').textContent, a.orderId);
    assert.equal(refreshed.calls.find(call => call.path.includes('/orders/')).options.headers.authorization, 'Bearer ' + a.token);
    assertOrderUrl(refreshed, a.orderId);
    for (const id of [prefix + 'f'.repeat(32), 'invalid', prefix + 'a'.repeat(32) + ':injected']) {
      const missing = fixture({ provider, edition, language, sharedStorage: new Map([[key, JSON.stringify(b)]]), tabStorage: new Map([[key + '-tab', JSON.stringify(b)]]), pageUrl: 'https://' + host + '/purchase/?order_id=' + encodeURIComponent(id) });
      await missing.settle();
      assert.equal(missing.calls.filter(call => call.path.includes('/orders/')).length, 0, id);
      assert.equal(missing.nodes.get('order-panel').hidden, true, id);
      assert.equal(missing.tabStorage.get(key + '-tab'), 'null', id);
      assert.notEqual(missing.nodes.get('checkout-message').dataset.error, 'true', id);
      assert.equal(missing.nodes.get('recovery-entry').hidden, false, id);
      assert.equal(missing.nodes.get('create-order-form').hidden, true, id);
      assert.equal(missing.nodes.get('create-order').disabled, true, id);
      assertOrderUrl(missing, /^(?:CK|CR)[a-f0-9]{32}$/.test(id) ? id : null);
    }
  }
});

test('history discovery ignores corrupted records, cross-region keys and injected contents', async () => {
  const key = 'clipknife-payment-v1';
  const own = { orderId: 'CK' + 'a'.repeat(32), token: 'A'.repeat(43) };
  const global = { orderId: 'CR' + 'b'.repeat(32), token: 'B'.repeat(43) };
  const sharedStorage = new Map([
    [key + '-order-' + own.orderId, JSON.stringify(own)],
    ['clipknife-payment-global-v1-order-' + global.orderId, JSON.stringify(global)],
    [key + '-order-malformed', '{not-json'],
    [key + '-order-' + 'CK' + 'c'.repeat(32), JSON.stringify(own)],
    [key + '-order-' + 'CK' + 'd'.repeat(32), JSON.stringify({ orderId: '<img src=x onerror=alert(1)>', token: 'D'.repeat(43) })],
  ]);
  const f = fixture({ provider: 'alipay', edition: 'cn', sharedStorage, tabStorage: new Map([[key + '-tab', 'null']]) }); await f.settle();
  const buttons = f.nodes.get('local-order-list').childNodes.filter(node => node.tagName === 'button');
  assert.deepEqual(buttons.map(button => button.textContent), [own.orderId]);
  assert.equal(f.calls.filter(call => call.path.includes('/orders/')).length, 0);
  assert.equal(f.nodes.get('order-panel').hidden, true);
});

test('another tab updating the shared latest pointer or the same receipt timestamp cannot cancel a safe purchase', async () => {
  const key = 'clipknife-payment-global-v1';
  const other = { orderId: 'CR' + 'b'.repeat(32), token: 'B'.repeat(43) };
  const f = fixture({ provider: 'creem', edition: 'global', language: 'en' }); await f.settle();
  const write = f.window.localStorage.setItem;
  f.window.localStorage.setItem = (storageKey, value) => {
    write(storageKey, value);
    if (storageKey === key) f.storage.set(storageKey, JSON.stringify(other));
    if (storageKey.startsWith(key + '-order-')) f.storage.set(storageKey, JSON.stringify({ ...JSON.parse(value), savedAt: Date.UTC(2026, 10, 16) + 1000 }));
  };
  await f.click('create-order');
  const own = JSON.parse(f.tabStorage.get(key + '-tab'));
  assert.equal(own.orderId, f.order.id);
  assert.notEqual(own.token, other.token);
  assert.equal(f.nodes.get('order-id').textContent, own.orderId);
  assertArchived(f.storage, key + '-order-' + own.orderId, own);
  await f.click('pay-order');
  const pay = f.calls.find(call => call.path.endsWith('/pay'));
  assert.equal(pay.options.headers.authorization, 'Bearer ' + own.token);
  assert.equal(f.redirects.length, 1);
  assert.deepEqual(JSON.parse(f.storage.get(key)), other);
});

test('a legacy history entry without an order selector cannot display or pay its old order after the tab selects another', async () => {
  const key = 'clipknife-payment-global-v1';
  for (const state of ['pending', 'paid']) {
    const f = fixture({ provider: 'creem', edition: 'global', language: 'en', mode: 'production', restored: true }); await f.settle();
    if (state === 'paid') { f.order.state = 'paid'; f.order.activationCode = 'old-order-activation'; await f.click('refresh-order'); }
    const other = { orderId: 'CR' + 'b'.repeat(32), token: 'B'.repeat(43) };
    f.window.history.replaceState(null, '', '/purchase/');
    f.dispatchWindow('pagehide', { persisted: true });
    f.tabStorage.set(key + '-tab', JSON.stringify(other));
    f.respond(path => path === '/api/payments/orders/' + other.orderId ? limited('query', 3) : null);
    f.dispatchWindow('pageshow', { persisted: true }); await f.settle();
    assert.equal(f.nodes.get('order-panel').hidden, true, state);
    assert.equal(f.nodes.get('pay-order').disabled, true, state);
    assert.ok(f.nodes.get('activation-code').hidden || !f.nodes.get('activation-code').textContent, state);
    await f.dispatchClick('pay-order');
    assert.equal(f.calls.filter(call => call.path.endsWith('/pay')).length, 0, state);
    f.respond(() => Response.json({ code: 'OK', data: { ...f.order, id: other.orderId, state: 'pending', activationCode: null } }, { headers: { 'X-ClipKnife-Edition': 'global' } }));
    await f.advance(3000);
    assert.equal(f.nodes.get('order-id').textContent, other.orderId);
    assert.equal(f.nodes.get('activation-code').textContent, '');
    assert.deepEqual(JSON.parse(f.tabStorage.get(key + '-tab')), other);
  }
});

test('an intentionally empty tab resets an older cached order when navigating back', async () => {
  const key = 'clipknife-payment-v1';
  const f = fixture({ provider: 'alipay', edition: 'cn', restored: true }); await f.settle();
  f.window.history.replaceState(null, '', '/purchase/');
  f.dispatchWindow('pagehide', { persisted: true });
  f.tabStorage.set(key + '-tab', 'null');
  const before = f.calls.length;
  f.dispatchWindow('pageshow', { persisted: true }); await f.settle();
  assert.equal(f.calls.length, before);
  assert.equal(f.nodes.get('order-panel').hidden, true);
  assert.equal(f.nodes.get('create-order-form').hidden, false);
  assert.equal(f.nodes.get('pay-order').disabled, true);
  assert.equal(f.nodes.get('create-order').disabled, false);
});

test('back and forward history entries keep their own explicit order IDs despite the latest tab receipt', async () => {
  for (const [provider, edition, language, prefix] of [['alipay', 'cn', 'zh-CN', 'CK'], ['creem', 'global', 'en', 'CR']]) {
    const key = edition === 'global' ? 'clipknife-payment-global-v1' : 'clipknife-payment-v1';
    const a = { orderId: prefix + 'a'.repeat(32), token: 'A'.repeat(43) };
    const b = { orderId: prefix + 'b'.repeat(32), token: 'B'.repeat(43) };
    const f = fixture({ provider, edition, language, restored: true, mode: 'production' }); await f.settle();
    f.storage.set(key + '-order-' + b.orderId, JSON.stringify(b));
    const respond = (path, request) => {
      const selected = path === '/api/payments/orders/' + a.orderId ? a : b;
      assert.equal(path, '/api/payments/orders/' + selected.orderId);
      assert.equal(request.headers.authorization, 'Bearer ' + selected.token);
      return Response.json({ code: 'OK', data: { ...f.order, id: selected.orderId, state: selected === b ? 'paid' : 'pending', activationCode: selected === b ? 'fixture-B-license' : null } }, { headers: { 'X-ClipKnife-Edition': edition } });
    };
    f.respond(respond);
    const navigateHistory = async selected => {
      f.dispatchWindow('pagehide', { persisted: true });
      f.window.history.replaceState(null, '', '/purchase/?order_id=' + selected.orderId);
      f.dispatchWindow('pageshow', { persisted: true }); await f.settle();
    };
    await navigateHistory(b);
    assert.equal(f.nodes.get('order-id').textContent, b.orderId);
    assert.equal(f.nodes.get('activation-code').textContent, 'fixture-B-license');
    assert.deepEqual(JSON.parse(f.tabStorage.get(key + '-tab')), b);
    assertOrderUrl(f, b.orderId);
    await navigateHistory(a);
    assert.equal(f.nodes.get('order-id').textContent, a.orderId);
    assert.equal(f.nodes.get('activation-code').textContent, '');
    assert.deepEqual(JSON.parse(f.tabStorage.get(key + '-tab')), a);
    assertOrderUrl(f, a.orderId);
    f.respond(() => limited('query', 3));
    await navigateHistory(b);
    assert.equal(f.nodes.get('order-panel').hidden, true, 'An unavailable selected order must not display the previous history entry');
    assertOrderUrl(f, b.orderId);
    f.respond(respond); await f.advance(3000);
    assert.equal(f.nodes.get('order-id').textContent, b.orderId);
    assert.equal(f.nodes.get('activation-code').textContent, 'fixture-B-license');
    assert.equal(f.calls.filter(call => call.options.method === 'POST').length, 0);
  }
});

test('manual receipt recovery remains readable with storage disabled while checkout still requires safe persistence', async () => {
  for (const [provider, edition, language, prefix] of [['alipay', 'cn', 'zh-CN', 'CK'], ['creem', 'global', 'en', 'CR']]) {
    for (const state of ['pending', 'paid']) {
      const f = fixture({ provider, edition, language, mode: 'production', writeError: true, sessionWriteError: true }); await f.settle();
      const restored = { orderId: prefix + 'b'.repeat(32), token: 'B'.repeat(43) };
      f.respond((path, request) => {
        assert.equal(path, '/api/payments/orders/' + restored.orderId);
        assert.equal(request.headers.authorization, 'Bearer ' + restored.token);
        return Response.json({ code: 'OK', data: { ...f.order, id: restored.orderId, state, activationCode: state === 'paid' ? 'fixture-restored-license' : null } }, { headers: { 'X-ClipKnife-Edition': edition } });
      });
      f.nodes.get('restore-receipt').value = core.serializeReceipt(restored);
      await f.submit('restore-form');
      assert.equal(f.nodes.get('order-id').textContent, restored.orderId);
      assertOrderUrl(f, restored.orderId);
      assert.equal(f.nodes.get('order-panel').hidden, false);
      assert.equal(f.nodes.get('checkout-message').dataset.error, 'true');
      assert.equal(f.calls.filter(call => call.options.method === 'POST').length, 0);
      if (state === 'paid') {
        assert.equal(f.nodes.get('activation-code').textContent, 'fixture-restored-license');
        assert.equal(f.nodes.get('copy-code').hidden, false);
        await f.click('save-paid-receipt');
        assert.equal(f.downloads.length, 1);
        assert.ok(f.downloads[0].filename.endsWith(restored.orderId + '.txt'));
        assert.equal(await (await fetch(f.downloads[0].href)).text(), core.serializeReceipt(restored));
        await f.advance(1000);
      } else {
        await f.click('pay-order');
        assert.equal(f.calls.filter(call => call.path.endsWith('/pay')).length, 0);
        assert.equal(f.redirects.length + f.submissions.length, 0);
      }
    }
  }
});

test('create cooldown preserves the email and idempotency token, blocks repeated submits and never auto-creates', async () => {
  for (const [provider, edition, language] of [['alipay', 'cn', 'zh-CN'], ['creem', 'global', 'en']]) {
    const f = fixture({ provider, edition, language }); await f.settle();
    f.respond(path => path === '/api/payments/orders' ? limited('create', 3, '10') : null);
    await f.submit('create-order-form');
    const key = edition === 'global' ? 'clipknife-payment-global-v1' : 'clipknife-payment-v1';
    const receipt = f.storage.get(key), calls = f.calls.length;
    assert.equal(f.nodes.get('buyer-email').value, 'creator@example.com');
    assert.equal(f.nodes.get('buyer-email').disabled, false);
    assert.equal(f.nodes.get('create-order').disabled, true);
    assert.equal(f.nodes.get('reload-catalog').disabled, false);
    assert.equal(f.nodes.get('refresh-order').disabled, false);
    assert.equal(f.nodes.get('order-panel').hidden, true);
    assert.match(f.nodes.get('checkout-cooldown').textContent, language === 'en' ? /purchase requests.*10 seconds/ : /下单.*10 秒/);
    assert.equal(f.nodes.get('checkout-cooldown').getAttribute('aria-live'), 'off');
    await f.advance(4000);
    for (let index = 0; index < 4; index++) { await f.submit('create-order-form'); await f.dispatchClick('create-order'); }
    assert.equal(f.calls.length, calls);
    assert.match(f.nodes.get('checkout-cooldown').textContent, /6/);
    f.respond(null); await f.advance(6000);
    assert.equal(f.calls.length, calls, 'A cooldown must never retry an order-creation POST');
    assert.equal(f.storage.get(key), receipt);
    assert.equal(f.nodes.get('checkout-cooldown').hidden, true);
    assert.equal(f.nodes.get('create-order').disabled, false);
    await f.submit('create-order-form');
    assert.equal(JSON.parse(f.storage.get(key)).token, JSON.parse(receipt).token);
    assert.equal(f.nodes.get('order-email').textContent, 'creator@example.com');
  }
});

test('payment cooldown leaves order checks available and does not reset its deadline or auto-submit', async () => {
  for (const [provider, edition, language] of [['alipay', 'cn', 'zh-CN'], ['creem', 'global', 'en']]) {
    const f = fixture({ provider, edition, language, restored: true }); await f.settle();
    const key = edition === 'global' ? 'clipknife-payment-global-v1' : 'clipknife-payment-v1';
    const receipt = f.storage.get(key);
    f.respond(path => path.endsWith('/pay') ? limited('pay', 12, '8') : null);
    await f.click('pay-order');
    assert.equal(f.nodes.get('pay-order').disabled, true);
    assert.equal(f.nodes.get('refresh-order').disabled, false);
    assert.equal(f.nodes.get('restore-form').querySelector('button').disabled, false);
    assert.equal(f.nodes.get('save-receipt').disabled, undefined);
    assert.match(f.nodes.get('checkout-cooldown').textContent, language === 'en' ? /checkout requests.*12 seconds.*check your order/ : /付款.*12 秒.*查询订单/);
    await f.click('refresh-order');
    await f.advance(5000);
    assert.ok(f.calls.filter(call => call.path === '/api/payments/orders/' + f.order.id).length >= 3, 'Polling continues during a pay-only cooldown');
    for (let index = 0; index < 3; index++) await f.dispatchClick('pay-order');
    assert.match(f.nodes.get('checkout-cooldown').textContent, /7/);
    assert.equal(f.calls.filter(call => call.path.endsWith('/pay')).length, 1);
    assert.equal(f.storage.get(key), receipt);
    assert.equal(f.nodes.get('order-id').textContent, f.order.id);
    assert.equal(f.nodes.get('order-email').textContent, 'creator@example.com');
    f.respond(null); await f.advance(7000);
    assert.equal(f.nodes.get('pay-order').disabled, false);
    assert.equal(f.calls.filter(call => call.path.endsWith('/pay')).length, 1);
    await f.click('pay-order');
    assert.equal(f.submissions.length + f.redirects.length, 1);
  }
});

test('query cooldown pauses polling, manual checks and restore without blocking payment or erasing delivery', async () => {
  const f = fixture({ provider: 'alipay', edition: 'cn', restored: true }); await f.settle();
  const receipt = f.storage.get('clipknife-payment-v1');
  f.respond(path => path === '/api/payments/orders/' + f.order.id ? limited('query', 12) : null);
  await f.click('refresh-order');
  const calls = f.calls.length;
  assert.equal(f.nodes.get('refresh-order').disabled, true);
  assert.equal(f.nodes.get('restore-form').querySelector('button').disabled, true);
  assert.equal(f.nodes.get('pay-order').disabled, false);
  assert.equal(f.nodes.get('reload-catalog').disabled, false);
  f.nodes.get('restore-receipt').value = 'CK' + 'b'.repeat(32) + ':' + 'B'.repeat(43);
  await f.submit('restore-form'); await f.dispatchClick('refresh-order'); await f.advance(11000);
  assert.equal(f.calls.length, calls);
  assert.equal(f.storage.get('clipknife-payment-v1'), receipt);
  assert.match(f.nodes.get('checkout-cooldown').textContent, /1 秒/);
  f.order.state = 'paid'; f.order.activationCode = 'fixture-activation-code';
  f.respond(null); await f.advance(1000);
  assert.equal(f.calls.length, calls + 1);
  assert.equal(f.nodes.get('activation-code').textContent, 'fixture-activation-code');
  assert.equal(f.nodes.get('checkout-cooldown').hidden, true);
  f.respond(path => path === '/api/payments/orders/' + f.order.id ? limited('query', 5) : null);
  await f.click('refresh-order');
  assert.equal(f.nodes.get('activation-code').textContent, 'fixture-activation-code');
  assert.equal(f.nodes.get('copy-code').hidden, false);
  assert.equal(f.storage.get('clipknife-payment-v1'), receipt);
});

test('a proxy HTML 429 with an HTTP-date blocks all submissions before edition checks and keeps the order', async () => {
  const f = fixture({ provider: 'creem', edition: 'global', language: 'en', restored: true }); await f.settle();
  const receipt = f.storage.get('clipknife-payment-global-v1');
  f.respond(path => path.endsWith('/pay') ? new Response('<html>Too many requests</html>', {
    status: 429, headers: { 'content-type': 'text/html', 'Retry-After': new Date(Date.UTC(2026, 10, 16, 0, 0, 5)).toUTCString() },
  }) : null);
  await f.click('pay-order');
  assert.match(f.nodes.get('checkout-cooldown').textContent, /5 seconds/);
  assert.equal(f.nodes.get('refresh-order').disabled, true);
  assert.equal(f.nodes.get('reload-catalog').disabled, true);
  assert.equal(f.nodes.get('new-order').disabled, true);
  assert.equal(f.nodes.get('pay-order').disabled, true);
  const calls = f.calls.length;
  await f.dispatchClick('pay-order'); await f.dispatchClick('refresh-order'); await f.dispatchClick('reload-catalog');
  await f.advance(4000); assert.equal(f.calls.length, calls);
  assert.equal(f.storage.get('clipknife-payment-global-v1'), receipt);
  assert.doesNotMatch(f.nodes.get('checkout-message').textContent, /not open/i);
  f.respond(null); await f.advance(1000);
  assert.equal(f.nodes.get('pay-order').disabled, false);
  assert.equal(f.calls.filter(call => call.path.endsWith('/pay')).length, 1);
});

test('initial proxy rate limiting retries catalog after the default cooldown and restores the saved order', async () => {
  const f = fixture({ provider: 'creem', edition: 'global', language: 'en', restored: true,
    respond: () => new Response('not JSON', { status: 429, headers: { 'content-type': 'text/html' } }) });
  await f.settle();
  const receipt = f.storage.get('clipknife-payment-global-v1');
  assert.match(f.nodes.get('checkout-cooldown').textContent, /60 seconds/);
  await f.dispatchClick('reload-catalog'); await f.advance(59000);
  assert.equal(f.calls.length, 1);
  assert.equal(f.nodes.get('create-order').disabled, true);
  f.respond(null); await f.advance(1000);
  assert.equal(f.calls.length, 3, 'Catalog then saved order must recover without a POST');
  assert.equal(f.nodes.get('order-id').textContent, f.order.id);
  assert.equal(f.nodes.get('pay-order').disabled, false);
  assert.equal(f.storage.get('clipknife-payment-global-v1'), receipt);
  assert.ok(f.calls.every(call => !call.options.method || call.options.method === 'GET'));
});

test('catalog-specific rate limiting recovers availability and unknown or success-shaped 429s cannot become orders', async () => {
  const f = fixture({ respond: () => limited('catalog', 2) }); await f.settle();
  assert.match(f.nodes.get('checkout-cooldown').textContent, /购买入口.*2 秒/);
  assert.equal(f.nodes.get('refresh-order').disabled, false);
  f.respond(null); await f.advance(2000);
  assert.equal(f.nodes.get('create-order').disabled, false);
  for (const body of [
    { code: 'OK', data: { id: f.order.id, state: 'paid', activationCode: 'untrusted' } },
    { code: 'PAYMENT_RATE_LIMITED', data: { scope: 'unexpected', retryAfterSeconds: -1 } },
    { code: 'PAYMENT_RATE_LIMITED', data: { scope: 'query', retryAfterSeconds: 0 } },
  ]) {
    const g = fixture({ edition: 'global', language: 'en' }); await g.settle();
    g.respond(path => path.endsWith('/orders') ? Response.json(body, { status: 429 }) : null);
    await g.click('create-order');
    assert.match(g.nodes.get('checkout-cooldown').textContent, /60 seconds/);
    assert.equal(g.nodes.get('reload-catalog').disabled, true);
    assert.equal(g.nodes.get('order-panel').hidden, true);
    assert.equal(g.nodes.get('activation-code').textContent, '');
    assert.equal(JSON.parse(g.storage.get('clipknife-payment-global-v1')).orderId, undefined);
  }
});

test('cooldown timers stop while hidden and on pagehide, then resume without duplicate requests', async () => {
  const f = fixture({ restored: true }); await f.settle();
  f.respond(path => path === '/api/payments/orders/' + f.order.id ? limited('query', 10) : null);
  await f.click('refresh-order'); await f.advance(2000);
  f.document.hidden = true; f.document.dispatchEvent({ type: 'visibilitychange' });
  const calls = f.calls.length;
  assert.equal(f.timers.size, 0);
  f.respond(null); await f.advance(12000);
  assert.equal(f.calls.length, calls);
  f.document.hidden = false; f.document.dispatchEvent({ type: 'visibilitychange' }); await f.settle();
  assert.equal(f.calls.length, calls + 1);
  await f.advance(1000); assert.equal(f.calls.length, calls + 1);
  f.respond(path => path === '/api/payments/orders/' + f.order.id ? limited('query', 10) : null);
  await f.click('refresh-order');
  const beforeHide = f.calls.length;
  f.dispatchWindow('pagehide', { persisted: true });
  assert.equal(f.timers.size, 0);
  f.respond(null); await f.advance(12000);
  assert.equal(f.calls.length, beforeHide);
  f.dispatchWindow('pageshow', { persisted: true }); await f.settle();
  assert.equal(f.calls.length, beforeHide + 1);
  assert.equal(f.nodes.get('checkout-cooldown').hidden, true);
});

test('IP-unavailable errors are localized and preserve the receipt, order and entered email', async () => {
  for (const [edition, language] of [['cn', 'zh-CN'], ['global', 'en']]) {
    const f = fixture({ edition, language, restored: true }); await f.settle();
    const key = edition === 'cn' ? 'clipknife-payment-v1' : 'clipknife-payment-global-v1';
    const receipt = f.storage.get(key);
    f.respond(path => path.endsWith('/pay') ? Response.json({ code: 'PAYMENT_CLIENT_IP_UNAVAILABLE', message: 'private detail' }, { status: 503 }) : null);
    await f.click('pay-order');
    assert.match(f.nodes.get('checkout-message').textContent, language === 'en' ? /temporarily unavailable.*preserved/ : /暂时不可用.*已保留/);
    assert.equal(f.storage.get(key), receipt);
    assert.equal(f.nodes.get('order-id').textContent, f.order.id);
    assert.equal(f.nodes.get('buyer-email').value, 'creator@example.com');
    assert.equal(f.redirects.length + f.submissions.length, 0);
    assert.equal(f.nodes.get('checkout-cooldown').hidden, true);
  }
});

test('independent payment and query cooldowns expire separately and keep both messages through rendering', async () => {
  const f = fixture({ restored: true, language: 'en' }); await f.settle();
  f.respond(path => path.endsWith('/pay') ? limited('pay', 10) : path === '/api/payments/orders/' + f.order.id ? limited('query', 3) : null);
  await f.click('pay-order'); await f.click('refresh-order');
  assert.match(f.nodes.get('checkout-cooldown').textContent, /checkout requests.*10 seconds.*order checks.*3 seconds/);
  f.document.dispatchEvent({ type: 'clipknife:languagechange' });
  assert.match(f.nodes.get('checkout-cooldown').textContent, /checkout requests.*order checks/);
  const before = f.calls.length;
  f.respond(null); await f.advance(3000);
  assert.equal(f.calls.length, before + 1);
  assert.equal(f.nodes.get('refresh-order').disabled, false);
  assert.equal(f.nodes.get('pay-order').disabled, true);
  assert.match(f.nodes.get('checkout-cooldown').textContent, /checkout requests.*7 seconds/);
  assert.doesNotMatch(f.nodes.get('checkout-cooldown').textContent, /order checks/);
  await f.advance(7000);
  assert.equal(f.nodes.get('pay-order').disabled, false);
  assert.equal(f.calls.filter(call => call.path.endsWith('/pay')).length, 1);
});

test('an expiring query cooldown waits for an existing payment request and never defeats the busy lock', async () => {
  const f = fixture({ restored: true, deferPay: true, badRedirect: true }); await f.settle();
  f.respond(path => path === '/api/payments/orders/' + f.order.id ? limited('query', 2) : null);
  await f.click('refresh-order');
  f.respond(null); await f.click('pay-order');
  const calls = f.calls.length;
  await f.advance(4000);
  assert.equal(f.calls.length, calls);
  assert.equal(f.nodes.get('refresh-order').disabled, true, 'An in-flight checkout still owns the busy lock');
  await f.dispatchClick('pay-order'); await f.dispatchClick('refresh-order');
  assert.equal(f.calls.length, calls);
  f.releasePay(); await f.settle(); await f.advance(1000);
  assert.equal(f.calls.length, calls + 1, 'Deferred query resumes after the pending request settles');
  assert.equal(f.calls.filter(call => call.path.endsWith('/pay')).length, 1);
  assert.equal(f.nodes.get('checkout-cooldown').hidden, true);
});

test('both storefronts bind the required email to the server order without storing it in receipts or URLs', async () => {
  for (const [provider, edition, language] of [['alipay', 'cn', 'zh-CN'], ['creem', 'global', 'en']]) {
    const f = fixture({ provider, edition, language, email: '  Creator+license@EXAMPLE.COM  ' });
    await f.settle();
    assert.equal(f.nodes.get('create-order').textContent, language === 'en' ? 'Buy license' : '购买授权');
    assert.equal(f.nodes.has('receipt-saved'), false);
    assert.equal(f.nodes.get('buyer-email').getAttribute('type'), 'email');
    assert.notEqual(f.nodes.get('buyer-email').getAttribute('required'), null);
    assert.equal(f.nodes.get('buyer-email').getAttribute('maxlength'), '254');
    await f.submit('create-order-form');
    const creates = f.calls.filter(call => call.path === '/api/payments/orders');
    assert.equal(creates.length, 1);
    assert.deepEqual(JSON.parse(creates[0].options.body), { productId: 'clipknife-perpetual', buyerEmail: 'Creator+license@example.com' });
    assert.equal(f.nodes.get('create-order-form').hidden, true);
    assert.equal(f.nodes.get('order-email-row').hidden, false);
    assert.equal(f.nodes.get('order-email').textContent, 'Creator+license@example.com');
    assert.equal(f.nodes.get('pay-order').disabled, false, 'No receipt download or checkbox is required');
    const key = edition === 'global' ? 'clipknife-payment-global-v1' : 'clipknife-payment-v1';
    assert.deepEqual(Object.keys(JSON.parse(f.storage.get(key))).sort(), ['orderId', 'token']);
    assert.ok([...f.storage.values()].every(value => !String(value).includes('@')));
    assert.ok(f.calls.every(call => !call.path.includes('@') && !call.path.includes('Creator')));
    assert.equal(f.document.querySelector('[href="mailto:support@clipknife.vip"]').getAttribute('href'), 'mailto:support@clipknife.vip');
    await f.click('pay-order');
    assert.equal(f.calls.filter(call => call.path.endsWith('/pay')).length, 1);
    assert.equal(f.calls.filter(call => call.path === '/api/payments/orders').length, 1);
    if (provider === 'alipay') assert.equal(f.submissions.length, 1);
    else assert.equal(f.redirects.length, 1);
  }
});

test('empty and malformed emails stop both storefronts before persistence or order creation', async () => {
  const invalid = ['', '   ', 'missing-at', 'user@localhost', 'user@@example.com', 'user@example..com',
    'user@example.com\r\nBcc:evil@example.com', 'a'.repeat(65) + '@example.com', 'a@' + 'b'.repeat(251) + '.com'];
  for (const [provider, edition, language] of [['alipay', 'cn', 'zh-CN'], ['creem', 'global', 'en']]) {
    for (const email of invalid) {
      const f = fixture({ provider, edition, language, email }); await f.settle(); await f.submit('create-order-form');
      assert.equal(f.calls.filter(call => call.path === '/api/payments/orders').length, 0, email);
      assert.equal(f.nodes.get('buyer-email-error').hidden, false, email);
      assert.equal(f.nodes.get('buyer-email').getAttribute('aria-invalid'), 'true', email);
      assert.match(f.nodes.get('buyer-email-error').textContent, language === 'en' ? /email/i : /邮箱/, email);
      assert.equal(f.storage.has('clipknife-payment-v1'), false);
      assert.equal(f.storage.has('clipknife-payment-global-v1'), false);
      assert.equal(f.submissions.length + f.redirects.length, 0);
      await f.inputEmail('correct@example.com'); await f.submit('create-order-form');
      assert.equal(f.calls.filter(call => call.path === '/api/payments/orders').length, 1);
      assert.equal(f.nodes.get('buyer-email-error').hidden, true);
      assert.notEqual(f.nodes.get('buyer-email').getAttribute('aria-invalid'), 'true');
    }
  }
});

test('a pending email order cannot be duplicated by repeat submits or an edited input', async () => {
  for (const [provider, edition] of [['alipay', 'cn'], ['creem', 'global']]) {
    const f = fixture({ provider, edition, deferCreate: true }); await f.settle(); await f.submit('create-order-form');
    assert.equal(f.nodes.get('create-order').disabled, true);
    assert.equal(f.nodes.get('buyer-email').disabled, true);
    await f.inputEmail('changed@example.com'); await f.submit('create-order-form');
    assert.equal(f.calls.filter(call => call.path === '/api/payments/orders').length, 1);
    f.releaseCreate(); await f.settle();
    assert.equal(f.nodes.get('order-email').textContent, 'creator@example.com');
    assert.equal(f.nodes.get('pay-order').disabled, false);
    await f.submit('create-order-form');
    assert.equal(f.calls.filter(call => call.path === '/api/payments/orders').length, 1);
  }
});

test('a new order with a missing or mismatched email cannot silently advance to payment', async () => {
  for (const [provider, edition] of [['alipay', 'cn'], ['creem', 'global']]) {
    for (const returnedEmail of [null, 'different@example.com', 'invalid-email']) {
      const f = fixture({ provider, edition, returnedEmail }); await f.settle(); await f.submit('create-order-form');
      assert.equal(f.calls.filter(call => call.path === '/api/payments/orders').length, 1);
      assert.equal(f.nodes.get('pay-order').disabled, true);
      assert.equal(f.nodes.get('order-panel').hidden, true);
      assert.equal(f.nodes.get('checkout-message').dataset.error, 'true');
      const key = edition === 'global' ? 'clipknife-payment-global-v1' : 'clipknife-payment-v1';
      const saved = JSON.parse(f.storage.get(key));
      assert.equal(saved.orderId, f.order.id, 'Keep the opaque receipt so the created order is recoverable');
      assert.deepEqual(Object.keys(saved).sort(), ['orderId', 'token']);
      await f.click('pay-order');
      assert.equal(f.calls.filter(call => call.path.endsWith('/pay')).length, 0);
      assert.equal(f.submissions.length + f.redirects.length, 0);
    }
  }
});

test('server email validation and binding conflicts remain localized field errors and retries retain the receipt', async () => {
  for (const [provider, edition, language] of [['alipay', 'cn', 'zh-CN'], ['creem', 'global', 'en']]) {
    for (const serverError of ['VALIDATION_ERROR', 'PAYMENT_CONFLICT']) {
      const f = fixture({ provider, edition, language, serverError, serverFields: { buyerEmail: 'Untrusted server detail: private@example.invalid' } });
      await f.settle(); await f.submit('create-order-form');
      assert.equal(f.nodes.get('buyer-email-error').hidden, false);
      assert.equal(f.nodes.get('buyer-email').getAttribute('aria-invalid'), 'true');
      assert.match(f.nodes.get('buyer-email-error').textContent, language === 'en' ? /email/i : /邮箱/);
      assert.doesNotMatch(f.nodes.get('checkout-message').textContent + f.nodes.get('buyer-email-error').textContent, /private@example\.invalid|Untrusted server detail/);
      const first = f.calls.find(call => call.path === '/api/payments/orders');
      f.serverError(null); await f.submit('create-order-form');
      const creates = f.calls.filter(call => call.path === '/api/payments/orders');
      assert.equal(creates.length, 2);
      assert.equal(creates[1].options.headers.authorization, first.options.headers.authorization, 'Retry must preserve server idempotency');
      assert.equal(f.nodes.get('order-email').textContent, 'creator@example.com');
      assert.equal(f.nodes.get('pay-order').disabled, false);
    }
  }
});

test('an older backend blocks only new email orders while existing orders remain recoverable and payable', async () => {
  for (const buyerEmailRequired of [false, null]) {
    for (const [provider, edition] of [['alipay', 'cn'], ['creem', 'global']]) {
      const fresh = fixture({ provider, edition, buyerEmailRequired }); await fresh.settle();
      assert.equal(fresh.nodes.get('create-order').disabled, true);
      await fresh.submit('create-order-form');
      assert.equal(fresh.calls.filter(call => call.path === '/api/payments/orders').length, 0);
      const restored = fixture({ provider, edition, buyerEmailRequired, restored: true }); await restored.settle();
      assert.equal(restored.nodes.get('order-id').textContent, restored.order.id);
      assert.equal(restored.nodes.get('order-email').textContent, 'creator@example.com');
      assert.equal(restored.nodes.get('pay-order').disabled, false);
      assert.doesNotMatch(restored.nodes.get('availability').textContent, /购买页面已更新|Checkout has been updated/);
      await restored.click('pay-order');
      assert.equal(restored.calls.filter(call => call.path.endsWith('/pay')).length, 1);
      assert.equal(restored.calls.filter(call => call.path === '/api/payments/orders').length, 0);
      restored.dispatchWindow('pagehide', { persisted: true });
      restored.order.state = 'paid';
      restored.dispatchWindow('pageshow', { persisted: true }); await restored.settle();
      await restored.click('new-order');
      assert.equal(restored.nodes.get('create-order-form').hidden, false);
      assert.equal(restored.nodes.get('create-order').disabled, true);
      assert.match(restored.nodes.get('availability').textContent, /购买页面已更新|Checkout has been updated/);
    }
  }
});

test('restored orders show only their recorded email and another purchase requires a new email entry', async () => {
  for (const [provider, edition] of [['alipay', 'cn'], ['creem', 'global']]) {
    const f = fixture({ provider, edition, restored: true, email: 'unsaved@example.com', orderEmail: 'recorded@example.com' });
    await f.settle();
    assert.equal(f.nodes.get('order-email').textContent, 'recorded@example.com');
    f.order.state = 'paid'; await f.click('refresh-order'); await f.click('new-order');
    assert.equal(f.nodes.get('create-order-form').hidden, false);
    assert.equal(f.nodes.get('buyer-email').value, '');
    await f.submit('create-order-form');
    assert.equal(f.calls.filter(call => call.path === '/api/payments/orders').length, 0);
    const legacy = fixture({ provider, edition, restored: true, orderEmail: null, email: 'unrelated@example.com' });
    await legacy.settle();
    assert.doesNotMatch(legacy.nodes.get('order-email').textContent, /unrelated@example\.com/);
    assert.equal(legacy.nodes.get('pay-order').disabled, false);
  }
});

test('expired pending orders retain their receipt until the server confirms closure, then allow a fresh purchase', async () => {
  for (const [provider, edition, language] of [['alipay', 'cn', 'zh-CN'], ['creem', 'global', 'en']]) {
    const f = fixture({ provider, edition, language, restored: true });
    await f.settle();
    const key = edition === 'global' ? 'clipknife-payment-global-v1' : 'clipknife-payment-v1';
    const previousReceipt = f.storage.get(key), previousOrderId = f.order.id;
    f.order.expiresAt = '2026-11-16T00:00:00.000Z';
    await f.click('refresh-order');
    assert.equal(f.nodes.get('order-state').textContent, language === 'en' ? 'Expired, awaiting confirmation' : '已超时，待核对');
    assert.equal(f.nodes.get('pay-order').disabled, true);
    assert.equal(f.nodes.get('new-order').hidden, true);
    await f.dispatchClick('new-order');
    assert.equal(f.storage.get(key), previousReceipt);
    assert.equal(f.nodes.get('create-order-form').hidden, true);
    f.networkError(true); await f.click('refresh-order');
    assert.equal(f.nodes.get('checkout-message').dataset.error, 'true');
    assert.equal(f.storage.get(key), previousReceipt);
    assert.equal(f.nodes.get('new-order').hidden, true);
    f.networkError(false); f.order.state = 'closed'; await f.click('refresh-order');
    assert.equal(f.nodes.get('checkout-title').textContent, language === 'en' ? 'Order closed' : '订单已关闭');
    assert.equal(f.nodes.get('checkout-message').textContent, language === 'en' ? 'This order is closed. You can start a new purchase.' : '订单已关闭，可以重新购买。');
    assert.equal(f.nodes.get('checkout-message').dataset.error, 'false');
    assert.equal(f.nodes.get('pay-order').disabled, true);
    assert.equal(f.nodes.get('new-order').hidden, false);
    assert.equal(f.nodes.get('new-order').textContent, language === 'en' ? 'Start a new purchase' : '重新购买');
    assert.equal(f.storage.get(key), previousReceipt, 'Confirmed closure alone must not discard the recoverable receipt');
    await f.click('new-order');
    assert.equal(f.tabStorage.get(key + '-tab'), 'null');
    assert.equal(f.storage.get(key), previousReceipt, 'Starting another purchase must not remove the shared compatibility pointer');
    assert.equal(f.nodes.get('order-panel').hidden, true);
    assert.equal(f.nodes.get('create-order-form').hidden, false);
    assert.equal(f.nodes.get('buyer-email').value, '');
    assert.equal(f.nodes.get('checkout-message').textContent, language === 'en' ? 'Enter your purchase email to start a new purchase.' : '请填写购买邮箱，重新购买授权。');
    await f.submit('create-order-form');
    assert.equal(f.calls.filter(call => call.path === '/api/payments/orders').length, 0);
    f.order.id = (provider === 'alipay' ? 'CK' : 'CR') + 'b'.repeat(32);
    f.order.state = 'pending'; f.order.expiresAt = '2026-11-16T00:30:00.000Z';
    await f.inputEmail('retry@example.com'); await f.submit('create-order-form');
    const created = f.calls.find(call => call.path === '/api/payments/orders');
    assert.equal(JSON.parse(created.options.body).buyerEmail, 'retry@example.com');
    assert.notEqual(created.options.headers.authorization, 'Bearer ' + JSON.parse(previousReceipt).token);
    const nextReceipt = JSON.parse(f.storage.get(key));
    assert.notEqual(nextReceipt.orderId, previousOrderId);
    assert.equal(nextReceipt.orderId, f.order.id);
    assert.equal(f.nodes.get('order-email').textContent, 'retry@example.com');
    assert.equal(f.nodes.get('pay-order').disabled, false);
  }
});

test('unconfirmed or malformed expiry never unlocks a new order, and later confirmed payment remains recoverable', async () => {
  for (const [provider, edition] of [['alipay', 'cn'], ['creem', 'global']]) {
    const f = fixture({ provider, edition, restored: true, mode: 'production' });
    await f.settle();
    const key = edition === 'global' ? 'clipknife-payment-global-v1' : 'clipknife-payment-v1';
    const previousReceipt = f.storage.get(key);
    for (const expiresAt of ['not-a-date', '2026-11-16T00:00:00.000Z']) {
      f.order.expiresAt = expiresAt; f.order.confirmationPending = true;
      await f.click('refresh-order');
      assert.equal(f.nodes.get('pay-order').disabled, true);
      assert.equal(f.nodes.get('new-order').hidden, true);
      await f.dispatchClick('new-order');
      assert.equal(f.storage.get(key), previousReceipt);
      assert.equal(f.nodes.get('create-order-form').hidden, true);
    }
    f.order.state = 'closed'; await f.click('refresh-order');
    f.order.state = 'paid'; f.order.activationCode = 'TEST-ACTIVATION'; await f.click('refresh-order');
    assert.equal(f.nodes.get('delivery-panel').hidden, false);
    assert.equal(f.nodes.get('activation-code').textContent, 'TEST-ACTIVATION');
    assert.equal(f.nodes.get('order-state').textContent, edition === 'global' ? 'Paid' : '已付款');
    assert.equal(f.nodes.get('new-order').textContent, edition === 'global' ? 'Buy another license' : '购买另一份授权');
    assert.equal(f.storage.get(key), previousReceipt);
    assert.equal(f.calls.filter(call => call.path === '/api/payments/orders' || call.path.endsWith('/pay')).length, 0);
  }
});

test('Alipay prepares and submits the validated CNY 88 form exactly once while navigation is pending', async () => {
  for (const mode of ['sandbox', 'production']) {
    const f = fixture({ provider: 'alipay', edition: 'cn', mode, deferPay: true });
    await f.settle(); await f.click('create-order');
    assert.equal(f.nodes.has('receipt-saved'), false);
    assert.equal(f.nodes.get('pay-order').disabled, false, 'Saving the receipt is advisory, not a payment gate');
    await f.click('pay-order');
    assert.equal(f.nodes.get('checkout-message').textContent, '正在准备付款，请稍候…');
    assert.equal(f.nodes.get('pay-order').disabled, true);
    assert.equal(f.nodes.get('pay-order').getAttribute('aria-busy'), 'true');
    await f.dispatchClick('pay-order');
    assert.equal(f.calls.filter(call => call.path.endsWith('/pay')).length, 1);
    f.releasePay(); await f.settle();
    assert.equal(f.submissions.length, 1);
    assert.equal(f.nodes.get('checkout-message').textContent, '正在前往付款页面，请稍候…');
    const submitted = f.submissions[0];
    assert.equal(submitted.method, 'POST');
    assert.equal(new URL(submitted.action).origin, mode === 'sandbox' ? 'https://openapi-sandbox.dl.alipaydev.com' : 'https://openapi.alipay.com');
    assert.deepEqual(submitted.fields.map(field => [field.name, field.type]), [['biz_content', 'hidden']]);
    assert.equal(JSON.parse(submitted.fields[0].value).total_amount, '88.00');
    assert.equal(JSON.parse(submitted.fields[0].value).out_trade_no, f.order.id);
    assert.equal(f.nodes.get('pay-order').disabled, true);
    await f.click('pay-order'); await f.dispatchClick('pay-order'); await f.advance(5000);
    assert.equal(f.calls.filter(call => call.path.endsWith('/pay')).length, 1);
    assert.equal(f.submissions.length, 1, 'Neither another event nor polling may submit another form');
    assert.equal(f.nodes.get('checkout-message').textContent, '正在前往付款页面，请稍候…');
  }
});

test('Alipay rejects invalid forms and keeps the actionable error through order polling', async () => {
  const malformed = [
    ['wrong amount', html => html.replace('88.00', '99.00'), '付款订单校验失败。'],
    ['wrong order', html => html.replace('CK' + 'a'.repeat(32), 'CK' + 'b'.repeat(32)), '付款订单校验失败。'],
    ['untrusted gateway', html => html.replace('https://openapi.alipay.com', 'https://evil.invalid'), '付款地址校验失败，请稍后重试。'],
    ['multiple forms', html => html + '<form></form>', '付款表单不可用。'],
    ['visible input', html => html.replace('type="hidden"', 'type="text"'), '付款表单格式无效。'],
    ['duplicate parameter', html => html.replace('</form>', '<input type="hidden" name="sign_type" value="RSA2" /></form>'), '付款表单无效。'],
  ];
  for (const [label, paymentForm, expected] of malformed) {
    const f = fixture({ provider: 'alipay', edition: 'cn', mode: 'production', restored: true, paymentForm });
    await f.settle(); await f.click('pay-order');
    assert.equal(f.submissions.length, 0, label);
    assert.equal(f.nodes.get('checkout-message').textContent, expected, label);
    assert.equal(f.nodes.get('checkout-message').dataset.error, 'true', label);
    assert.equal(f.nodes.get('pay-order').disabled, false, label);
    const reads = f.calls.filter(call => call.path.endsWith('/' + f.order.id)).length;
    await f.advance(5000);
    assert.ok(f.calls.filter(call => call.path.endsWith('/' + f.order.id)).length > reads, 'A real scheduled refresh must run: ' + label);
    assert.equal(f.nodes.get('checkout-message').textContent, expected, label);
    assert.equal(f.nodes.get('checkout-message').dataset.error, 'true', label);
    assert.equal(f.submissions.length, 0, label);
  }
});

test('an enforced form-action violation shows a persistent safe payment error and permits an explicit retry', async () => {
  const f = fixture({ provider: 'alipay', edition: 'cn', mode: 'production', restored: true });
  await f.settle(); await f.click('pay-order');
  const blockedURI = 'https://example.invalid/private?sign=do-not-expose&token=do-not-expose';
  f.cspViolation({ effectiveDirective: 'img-src', violatedDirective: 'img-src', blockedURI });
  f.cspViolation({ disposition: 'report', blockedURI });
  assert.equal(f.nodes.get('checkout-message').textContent, '正在前往付款页面，请稍候…');
  f.cspViolation({ blockedURI }); await f.settle();
  const expected = '浏览器安全策略阻止了付款跳转，请联系支持。若已扣款，请勿重复付款。';
  assert.equal(f.nodes.get('checkout-message').textContent, expected);
  assert.equal(f.nodes.get('checkout-message').dataset.error, 'true');
  assert.doesNotMatch(f.document.body.textContent, /example\.invalid|do-not-expose/);
  assert.equal(f.document.getElementById('alipay-submit-form'), undefined);
  assert.equal(f.nodes.get('pay-order').disabled, false);
  await f.advance(11000);
  assert.equal(f.nodes.get('checkout-message').textContent, expected, 'Polling and the stale handoff timeout must not replace the CSP error');
  assert.equal(f.submissions.length, 1);
  await f.click('pay-order');
  assert.equal(f.nodes.get('checkout-message').textContent, '正在前往付款页面，请稍候…');
  assert.equal(f.submissions.length, 2);
});

test('a payment handoff that never leaves the page times out visibly without a second payment request', async () => {
  const f = fixture({ provider: 'alipay', edition: 'cn', mode: 'production', restored: true });
  await f.settle(); await f.click('pay-order');
  await f.advance(9999);
  assert.equal(f.nodes.get('checkout-message').textContent, '正在前往付款页面，请稍候…');
  assert.equal(f.nodes.get('pay-order').disabled, true);
  await f.advance(1);
  const expected = '付款页面未能打开，请重试或联系客服。若已扣款，请勿重复付款。';
  assert.equal(f.nodes.get('checkout-message').textContent, expected);
  assert.equal(f.nodes.get('checkout-message').dataset.error, 'true');
  assert.equal(f.nodes.get('pay-order').disabled, false);
  assert.equal(f.nodes.get('pay-order').getAttribute('aria-busy'), 'false');
  assert.equal(f.document.getElementById('alipay-submit-form'), undefined);
  await f.advance(5000);
  assert.equal(f.nodes.get('checkout-message').textContent, expected);
  assert.equal(f.calls.filter(call => call.path.endsWith('/pay')).length, 1);
  assert.equal(f.submissions.length, 1);
  f.order.state = 'paid'; await f.advance(5000);
  assert.equal(f.nodes.get('checkout-message').textContent, '付款已确认，请保存订单凭证与激活码。');
  assert.equal(f.nodes.get('checkout-message').dataset.error, 'false');
  assert.equal(f.nodes.get('pay-order').disabled, true);
});

test('pagehide stops payment timers and a persisted pageshow restores the order with a fresh request signal', async () => {
  const f = fixture({ provider: 'alipay', edition: 'cn', mode: 'production', restored: true });
  await f.settle(); await f.click('pay-order');
  const saved = f.storage.get('clipknife-payment-v1');
  const oldSignal = f.calls.find(call => call.path.endsWith('/pay')).options.signal;
  f.dispatchWindow('pagehide', { persisted: true });
  assert.equal(oldSignal.aborted, true);
  const requestsAtHide = f.calls.length;
  await f.advance(11000);
  assert.equal(f.calls.length, requestsAtHide);
  assert.doesNotMatch(f.nodes.get('checkout-message').textContent, /未能打开|阻止了付款跳转/);
  f.dispatchWindow('pageshow', { persisted: true }); await f.settle();
  assert.equal(f.document.getElementById('alipay-submit-form'), undefined);
  assert.equal(f.nodes.get('order-id').textContent, f.order.id);
  assert.equal(f.storage.get('clipknife-payment-v1'), saved);
  assert.equal(f.nodes.get('pay-order').disabled, false);
  assert.notEqual(f.calls.at(-1).options.signal, oldSignal);
  assert.equal(f.calls.at(-1).options.signal.aborted, false);
  assert.equal(f.submissions.length, 1);
  await f.click('pay-order');
  assert.equal(f.submissions.length, 2);
  assert.equal(f.calls.filter(call => call.path === '/api/payments/orders').length, 0);
});

test('domestic Alipay shows the CNY 88 direct price and keeps historical order amounts', async () => {
  for (const amount of [4900, 8800, 9900]) {
    const f = fixture({ provider: 'alipay', edition: 'cn', restored: true, orderAmountMinor: amount });
    await f.settle();
    assert.equal(f.nodes.get('price').textContent, '88');
    assert.equal(f.nodes.get('currency').textContent, '¥');
    assert.equal(f.nodes.has('offer-label'), false);
    assert.equal(f.nodes.has('original-price'), false);
    assert.match(f.nodes.get('author-price').textContent, /66 元开通永久授权/);
    assert.equal(f.nodes.get('exclusive-price').hidden, true);
    assert.equal(f.nodes.get('order-exclusive-price').hidden, true);
    assert.equal(f.nodes.get('order-amount').textContent, `CNY ${(amount / 100).toFixed(2)}`);
    assert.equal(f.nodes.get('pay-order').textContent, '前往 支付宝 付款');
    assert.equal(f.nodes.get('pay-order').disabled, false);
    assert.equal(f.calls.filter(call => call.path.endsWith('/orders')).length, 0);
    f.catalogResponse(404, false); await f.click('reload-catalog');
    assert.equal(f.nodes.has('offer-label'), false);
    assert.equal(f.nodes.has('original-price'), false);
    assert.equal(f.nodes.get('pay-order').disabled, true);
  }
});

test('discount is never invented for invalid prices or international Creem orders', async () => {
  for (const originalAmountFen of [null, 1000, 4900, 99.5, '9900']) {
    const f = fixture({ provider: 'alipay', originalAmountFen }); await f.settle();
    assert.equal(f.nodes.has('offer-label'), false);
    assert.equal(f.nodes.has('original-price'), false);
  }
  const global = fixture({ edition: 'global', restored: true, orderAmountMinor: 1490 }); await global.settle();
  assert.equal(global.nodes.get('price').textContent, '20');
  assert.equal(global.nodes.get('currency').textContent, 'USD');
  assert.equal(global.nodes.has('offer-label'), false);
  assert.equal(global.nodes.has('original-price'), false);
  assert.equal(global.nodes.get('checkout-product-amount').textContent, 'USD 20.00');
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
  const f = fixture({ language: 'en', restored: true }); await f.settle();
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
    assert.equal(f.nodes.get('price').textContent, '20');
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

test('Creem purchase displays currency, saves an opaque receipt, and permits checkout without downloading a receipt', async () => {
  const f = fixture(); await f.settle();
  assert.equal(f.nodes.get('currency').textContent, 'USD');
  assert.equal(f.nodes.get('price').textContent, '20');
  assert.match(f.nodes.get('price-note').textContent, /未含适用税费/);
  assert.equal(f.nodes.get('create-order').disabled, false);
  await f.click('create-order');
  const saved = JSON.parse(f.storage.get('clipknife-payment-v1'));
  assert.equal(saved.orderId, f.order.id);
  assert.match(saved.token, /^[A-Za-z0-9_-]{43}$/);
  assert.equal(f.nodes.get('order-amount').textContent, 'USD 20.00');
  assert.equal(f.nodes.get('pay-order').disabled, false);
  await f.click('pay-order');
  assert.deepEqual(f.redirects, ['https://creem.io/test/checkout/prod_Test/ch_Test']);
  const payment = f.calls.find(call => call.path.endsWith('/pay'));
  assert.equal(payment.options.headers.authorization, 'Bearer ' + saved.token);
  assert.equal(payment.options.credentials, 'omit');
});

test('an untrusted checkout URL is shown as an error and never navigated to', async () => {
  const f = fixture({ badRedirect: true }); await f.settle(); await f.click('create-order'); await f.click('pay-order');
  assert.equal(f.redirects.length, 0);
  assert.match(f.nodes.get('checkout-message').textContent, /付款地址校验失败/);
  assert.equal(f.nodes.get('checkout-message').dataset.error, 'true');
});

test('unavailable catalog can be retried and an existing Creem receipt is restored without creating a new order', async () => {
  const f = fixture({ available: false, restored: true }); await f.settle();
  assert.equal(f.nodes.get('pay-order').disabled, true);
  assert.equal(f.nodes.get('order-id').textContent, f.order.id);
  assert.match(f.nodes.get('availability').textContent, /暂未开放/);
  f.available(true); await f.click('reload-catalog');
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
  await f.click('create-order');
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
  assert.equal(f.nodes.get('order-amount').textContent, 'USD 20.00');
  assert.equal(f.nodes.get('pay-order').disabled, false);
  assert.equal(f.nodes.has('receipt-saved'), false);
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
  await invalid.click('create-order'); await invalid.click('pay-order');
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

const refCode = 'a1'.repeat(12);
const promoUrl = 'https://clipknife.cn/purchase/?ref=' + refCode;
function referralCatalog(version = 1, amount = 3900) {
  return { provider: 'alipay', mode: 'sandbox', available: true, buyerEmailRequired: true,
    referral: { code: refCode, version, regularFen: 8800 },
    product: { id: 'clipknife-perpetual', currency: 'CNY', amountFen: amount, amountMinor: amount, originalAmountMinor: 8800, deviceLimit: 2 } };
}
const promoResponse = data => Response.json({ code: 'OK', data }, { headers: { 'X-ClipKnife-Edition': 'cn' } });

test('production checkout shows author help above the Alipay limit and keeps it accessible when payment fails', async () => {
  const direct = fixture({ provider: 'alipay', mode: 'production', respond: path =>
    path.endsWith('/pay') ? Response.json({ code: 'PAYMENT_UNAVAILABLE' }, { status: 503, headers: { 'X-ClipKnife-Edition': 'cn' } }) : null });
  await direct.settle();
  const notice = direct.nodes.get('alipay-limit-notice');
  const help = direct.document.querySelectorAll('a[data-open-wechat]').find(link => link.parentElement === notice.parentElement);
  assert.equal(direct.nodes.get('price').textContent, '88');
  assert.equal(notice.hidden, false);
  assert.equal(notice.textContent, '如购买时遇到问题，请联系作者。');
  assert.equal(help.getAttribute('href'), '../assets/wechat.jpg');
  assert.equal(help.textContent, '联系作者处理付款问题');
  await direct.click('create-order');
  assert.equal(direct.nodes.get('order-amount').textContent, 'CNY 88.00');
  assert.equal(direct.nodes.get('pay-order').disabled, false);
  await direct.click('pay-order');
  assert.equal(notice.hidden, false);
  assert.equal(direct.nodes.get('checkout-message').getAttribute('data-error'), 'true');
  assert.equal(direct.nodes.get('delivery-panel').hidden, true);

  for (const [amountFen, hidden] of [[5000, true], [5001, false]]) {
    const boundary = fixture({ provider: 'alipay', mode: 'production', respond: path =>
      path.endsWith('/catalog') ? promoResponse({
        provider: 'alipay', mode: 'production', available: true, buyerEmailRequired: true,
        product: { id: 'clipknife-perpetual', currency: 'CNY', amountFen, amountMinor: amountFen, deviceLimit: 2 },
      }) : null });
    await boundary.settle();
    assert.equal(boundary.nodes.get('alipay-limit-notice').hidden, hidden, `catalog amount ${amountFen}`);
  }

  const capped = fixture({ provider: 'alipay', mode: 'production', pageUrl: promoUrl, orderAmountMinor: 5000,
    respond: path => path.includes('/catalog?ref=') ? promoResponse({ ...referralCatalog(1, 5000), mode: 'production' }) : null });
  capped.order.exclusivePrice = true;
  await capped.settle();
  assert.equal(capped.nodes.get('alipay-limit-notice').hidden, true);
  assert.equal(capped.nodes.get('exclusive-price').hidden, false);
  await capped.click('create-order'); await capped.click('pay-order');
  assert.equal(capped.nodes.get('order-amount').textContent, 'CNY 50.00');
  assert.equal(JSON.parse(capped.submissions[0].fields.find(field => field.name === 'biz_content').value).total_amount, '50.00');
});

test('a referral displays only the payable price and pays the server-owned discounted order', async () => {
  const sharedStorage = new Map();
  const old = fixture({ provider: 'alipay', sharedStorage, orderId: 'CK' + 'b'.repeat(32) });
  await old.settle(); await old.click('create-order');
  const f = fixture({ provider: 'alipay', sharedStorage, pageUrl: promoUrl, orderAmountMinor: 3900,
    respond: path => path.includes('/catalog?ref=') ? promoResponse(referralCatalog()) : null });
  f.order.exclusivePrice = true;
  await f.settle();
  assert.equal(f.nodes.get('price').textContent, '39');
  assert.equal(f.nodes.get('exclusive-price').hidden, false);
  assert.equal(f.nodes.get('exclusive-price').textContent, '活动价格');
  assert.equal(f.nodes.get('author-price').hidden, true);
  assert.equal(f.nodes.get('checkout-product-amount').textContent, 'CNY 39.00');
  assert.doesNotMatch(f.nodes.get('price-note').textContent, /优惠|代理|分销/);
  assert.equal(f.nodes.has('offer-label'), false);
  assert.equal(f.calls.some(c => c.path.includes(old.order.id)), false);
  assert.equal(f.window.location.href, promoUrl);
  await f.click('create-order');
  assert.equal(f.nodes.get('order-exclusive-price').hidden, false);
  assert.equal(f.nodes.get('order-exclusive-price').textContent, '活动价格');
  const creation = f.calls.find(c => c.path.endsWith('/orders'));
  assert.deepEqual(JSON.parse(creation.options.body), { productId: 'clipknife-perpetual', buyerEmail: 'creator@example.com', ref: refCode, quoteVersion: 1 });
  assert.notEqual(creation.options.headers.authorization, old.calls.find(c => c.path.endsWith('/orders')).options.headers.authorization);
  assert.equal(f.window.location.href, 'https://clipknife.cn/purchase/?order_id=' + f.order.id);
  await f.click('pay-order');
  assert.equal(f.submissions.length, 1);
  const biz = f.submissions[0].fields.find(v => v.name === 'biz_content');
  assert.equal(JSON.parse(biz.value).total_amount, '39.00');
  const restored = fixture({ provider: 'alipay', sharedStorage, orderAmountMinor: 3900,
    pageUrl: promoUrl + '&order_id=' + f.order.id });
  restored.order.exclusivePrice = true;
  await restored.settle();
  assert.equal(restored.calls.some(c => c.path.includes('?ref=')), false);
  assert.equal(restored.nodes.get('order-amount').textContent, 'CNY 39.00');
  assert.equal(restored.nodes.get('price').textContent, '39');
  assert.equal(restored.nodes.get('exclusive-price').hidden, false);
  assert.equal(restored.nodes.get('order-exclusive-price').hidden, false);
  assert.equal(restored.nodes.get('order-exclusive-price').textContent, '活动价格');
  restored.order.state = 'closed';
  await restored.click('refresh-order');
  await restored.click('new-order');
  assert.equal(restored.nodes.get('price').textContent, '88');
  assert.equal(restored.nodes.get('exclusive-price').hidden, true);
  assert.equal(restored.nodes.get('author-price').hidden, false);
  assert.ok(sharedStorage.has('clipknife-payment-v1-order-' + old.order.id));
});

test('changed referral pricing refreshes the displayed offer and requires another explicit submission; ordinary and global purchases omit it', async () => {
  let version = 1;
  const f = fixture({ provider: 'alipay', pageUrl: promoUrl, orderAmountMinor: 3700, respond: path => {
    if (path.includes('/catalog?ref=')) return promoResponse(referralCatalog(version, version === 1 ? 3900 : 3700));
    if (path.endsWith('/orders') && version === 1) {
      version++; return Response.json({ code: 'PAYMENT_QUOTE_CHANGED', message: '分销报价已更新' }, { status: 409 });
    }
  } });
  await f.settle(); await f.click('create-order');
  assert.equal(f.nodes.get('price').textContent, '37');
  assert.equal(f.nodes.get('checkout-message').textContent, '价格已更新，请确认新价格后重新下单。');
  assert.equal(f.calls.filter(c => c.path.endsWith('/orders')).length, 1);
  await f.click('create-order');
  const attempts = f.calls.filter(c => c.path.endsWith('/orders'));
  assert.deepEqual(attempts.map(c => JSON.parse(c.options.body).quoteVersion), [1, 2]);
  assert.equal(attempts[0].options.headers.authorization, attempts[1].options.headers.authorization);
  for (const options of [{ provider: 'alipay' }, { edition: 'global', pageUrl: 'https://clipknife.net/purchase/?ref=' + refCode }]) {
    const direct = fixture(options); await direct.settle(); await direct.click('create-order');
    assert.equal(direct.calls.some(c => c.path.includes('?ref=')), false);
    assert.equal('ref' in JSON.parse(direct.calls.find(c => c.path.endsWith('/orders')).options.body), false);
  }
});

test('invalid, disabled and unsupported referral links cannot create an order at the ordinary price', async () => {
  for (const [url, respond] of [
    [promoUrl + '!', () => null],
    [promoUrl, () => Response.json({ code: 'PAYMENT_REFERRAL_UNAVAILABLE', message: '请联系代理获取有效链接' }, { status: 409 })],
    [promoUrl, () => promoResponse({ ...referralCatalog(), referral: undefined })],
    [promoUrl, () => promoResponse(referralCatalog(1, 5001))],
  ]) {
    const f = fixture({ provider: 'alipay', pageUrl: url, respond }); await f.settle();
    assert.equal(f.nodes.get('create-order').disabled, true);
    assert.equal(f.nodes.get('exclusive-price').hidden, true);
    assert.equal(f.nodes.get('price').textContent, '—');
    assert.equal(f.nodes.get('checkout-message').textContent, '当前报价不可用，请稍后重试或联系客服。');
    await f.dispatchClick('create-order');
    assert.equal(f.calls.some(c => c.path.endsWith('/orders')), false);
  }
});

test('a lost referral creation response can recover the original order after deactivation without creating another', async () => {
  const token = 'A'.repeat(43), id = 'CK' + 'c'.repeat(32);
  const draft = JSON.stringify({ token, pendingRef: refCode });
  const tabStorage = new Map([['clipknife-payment-v1-tab', draft]]);
  const sharedStorage = new Map([['clipknife-payment-v1', draft]]);
  const f = fixture({ provider: 'alipay', orderId: id, orderAmountMinor: 3900, pageUrl: promoUrl, sharedStorage, tabStorage, respond: path => {
    if (path.includes('/catalog?ref=')) return Response.json({ code: 'PAYMENT_REFERRAL_UNAVAILABLE' }, { status: 409 });
  } });
  await f.settle();
  assert.equal(f.calls[0].path, '/api/payments/orders/current');
  assert.equal(f.calls[0].options.headers.authorization, 'Bearer ' + token);
  assert.equal(f.calls.some(c => c.path.includes('?ref=') || c.options.method === 'POST'), false);
  assert.equal(f.window.location.href, 'https://clipknife.cn/purchase/?order_id=' + id);
  assert.equal(f.nodes.get('order-amount').textContent, 'CNY 39.00');
  assert.equal(f.nodes.get('pay-order').disabled, false);
});

test('starting a referral purchase archives an older receipt that predates the per-order archive', async () => {
  const old = { orderId: 'CK' + 'd'.repeat(32), token: 'B'.repeat(43) };
  const sharedStorage = new Map([['clipknife-payment-v1', JSON.stringify(old)]]);
  const tabStorage = new Map([['clipknife-payment-v1-tab', JSON.stringify(old)]]);
  const f = fixture({ provider: 'alipay', pageUrl: promoUrl, sharedStorage, tabStorage, orderAmountMinor: 3900,
    respond: path => path.includes('/catalog?ref=') ? promoResponse(referralCatalog()) : null });
  await f.settle(); await f.click('create-order');
  assert.equal(JSON.parse(sharedStorage.get('clipknife-payment-v1-order-' + old.orderId)).token, old.token);
});
