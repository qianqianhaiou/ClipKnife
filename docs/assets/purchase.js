(function () {
  'use strict';
  const core = window.ClipKnifePurchase;
  const $ = (id) => document.getElementById(id);
  const storageKey = 'clipknife-payment-v1';
  let controller = new AbortController();
  let receipt = null, order = null, catalog = null, busy = false, timer = null, polls = 0, stopped = false;
  function message(text, error = false) { $('checkout-message').textContent = text; $('checkout-message').dataset.error = String(error); }
  function persist(value) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(value));
      if (localStorage.getItem(storageKey) !== JSON.stringify(value)) throw new Error();
    } catch { throw new Error('浏览器无法保存订单凭证。请允许本站本地存储后再购买。'); }
    receipt = value;
  }
  function loadReceipt() {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) || 'null');
      if (stored && /^[A-Za-z0-9_-]{43}$/.test(stored.token || '') && (!stored.orderId || /^CK[a-f0-9]{32}$/.test(stored.orderId))) receipt = stored;
    } catch { message('浏览器未能读取订单凭证，可在下方恢复订单。', true); }
  }
  async function request(path, options = {}) {
    const response = await fetch('/api/payments' + path, {
      ...options, cache: 'no-store', credentials: 'omit',
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]),
      headers: { 'content-type': 'application/json', ...(receipt ? { authorization: 'Bearer ' + receipt.token } : {}) },
    });
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) throw new Error('购买入口暂未开放，请先免费下载体验。');
    const body = await response.json();
    if (!response.ok || body.code !== 'OK') throw new Error(body.message || '暂时无法处理请求，请稍后再试。');
    return body.data;
  }
  function controls() {
    $('create-order').disabled = busy || !catalog?.available;
    $('pay-order').disabled = busy || !catalog?.available || !$('receipt-saved').checked || order?.state !== 'pending' || Date.parse(order.expiresAt) <= Date.now();
    $('refresh-order').disabled = busy;
    $('new-order').disabled = busy;
    $('restore-form').querySelector('button').disabled = busy;
  }
  function render(current) {
    order = current;
    $('create-order').hidden = true;
    $('order-panel').hidden = false;
    $('order-id').textContent = current.id;
    $('order-state').textContent = core.stateLabel(current);
    $('order-amount').textContent = '¥' + (current.amountFen / 100).toFixed(2);
    $('receipt-panel').hidden = current.state !== 'pending';
    $('new-order').hidden = !['paid', 'closed', 'refunded'].includes(current.state);
    $('delivery-panel').hidden = current.state !== 'paid';
    $('activation-code').hidden = !current.activationCode;
    $('copy-code').hidden = !current.activationCode;
    $('activation-code').textContent = current.activationCode || '';
    $('delivery-title').textContent = current.mode === 'sandbox' ? '沙箱测试完成' : '你的激活码';
    $('delivery-help').textContent = current.mode === 'sandbox' ? '此订单仅用于沙箱测试，不发放真实授权。' : '在素刀的授权页面兑换。请保留订单凭证，方便以后查询。';
    if (current.state === 'pending' && Date.parse(current.expiresAt) <= Date.now()) message('订单已超过付款时间，正在核对最终状态。若已扣款，请勿重复付款。');
    else if (current.state === 'pending' && current.confirmationPending) message('付款结果尚未确认，服务端会继续核对。若已扣款，请勿重复付款。');
    else message(current.state === 'paid' ? '付款已确认，请保存订单凭证与激活码。' : '');
    controls();
    schedule();
  }
  function schedule() {
    clearTimeout(timer);
    if (!stopped && !document.hidden && order?.state === 'pending' && polls < 24) timer = setTimeout(() => { polls++; void refresh(); }, 5000);
  }
  async function task(action) {
    if (busy || stopped) return;
    busy = true; controls();
    try { await action(); } catch (error) { if (!stopped) {
      if (!catalog) $('availability').textContent = '暂时无法确认购买入口，请稍后重试或先免费下载体验。';
      message(error instanceof Error ? error.message : '请求未完成，请稍后重试。', true);
    } }
    finally { busy = false; if (!stopped) controls(); }
  }
  async function refresh() {
    if (!receipt?.orderId || busy) { schedule(); return; }
    await task(async () => render(await request('/orders/' + receipt.orderId)));
    schedule();
  }
  $('create-order').addEventListener('click', () => task(async () => {
    if (!receipt) {
      const bytes = crypto.getRandomValues(new Uint8Array(32));
      const token = btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
      persist({ token });
    }
    const created = await request('/orders', { method: 'POST', body: JSON.stringify({ productId: catalog.product.id }) });
    persist({ token: receipt.token, orderId: created.id });
    render(created);
  }));
  $('save-receipt').addEventListener('click', () => {
    if (!receipt?.orderId) return;
    const link = document.createElement('a');
    const url = URL.createObjectURL(new Blob([core.serializeReceipt(receipt)], { type: 'text/plain;charset=utf-8' }));
    link.href = url; link.download = '素刀订单-' + receipt.orderId + '.txt'; document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    message('请确认订单凭证文件已保存，再勾选下方选项。');
  });
  $('receipt-saved').addEventListener('change', controls);
  $('pay-order').addEventListener('click', () => task(async () => {
    if (!$('receipt-saved').checked || !order || !receipt) return;
    const response = await request('/orders/' + order.id + '/pay', { method: 'POST', body: '{}' });
    const documentCopy = new DOMParser().parseFromString(response.form, 'text/html');
    const source = documentCopy.querySelector('form');
    if (!source || documentCopy.querySelectorAll('form').length !== 1) throw new Error('付款表单不可用。');
    const fields = [...source.querySelectorAll('input')].map((input) => {
      if (input.type !== 'hidden') throw new Error('付款表单格式无效。');
      return { name: input.name, value: input.value };
    });
    const checked = core.validatePaymentForm(source.getAttribute('action'), source.getAttribute('method') || '', fields, order);
    // 只重建已校验的隐藏字段，绝不执行响应 HTML 中的脚本或事件属性。
    const form = document.createElement('form'); form.id = 'alipay-submit-form'; form.method = 'POST'; form.action = checked.action;
    for (const field of checked.fields) { const input = document.createElement('input'); input.type = 'hidden'; input.name = field.name; input.value = field.value; form.append(input); }
    document.body.append(form); HTMLFormElement.prototype.submit.call(form);
  }));
  $('refresh-order').addEventListener('click', () => { polls = 0; void refresh(); });
  $('copy-code').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('activation-code').textContent); message('激活码已复制。'); }
    catch { message('请选中激活码手动复制。'); $('activation-code').focus(); }
  });
  $('new-order').addEventListener('click', () => {
    if (!order || !['paid', 'closed', 'refunded'].includes(order.state)) return;
    try { localStorage.removeItem(storageKey); } catch { message('无法清理当前订单凭证，请稍后重试。', true); return; }
    receipt = null; order = null; polls = 0; clearTimeout(timer);
    $('order-panel').hidden = true; $('create-order').hidden = false; $('receipt-saved').checked = false;
    message('请先保留上一份订单凭证，再创建新订单。'); controls();
  });
  $('restore-form').addEventListener('submit', (event) => {
    event.preventDefault();
    void task(async () => {
      const restored = core.parseReceipt($('restore-receipt').value);
      const previous = receipt; receipt = restored;
      try { const current = await request('/orders/' + restored.orderId); persist(restored); render(current); $('restore-receipt').value = ''; polls = 0; }
      catch (error) { receipt = previous; throw error; }
    });
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { polls = 0; void refresh(); } else clearTimeout(timer); });
  window.addEventListener('pagehide', () => { stopped = true; clearTimeout(timer); controller.abort(); });
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    controller = new AbortController(); stopped = false; busy = false; polls = 0;
    $('alipay-submit-form')?.remove(); loadReceipt(); controls(); void refresh();
  });
  loadReceipt();
  void task(async () => {
    catalog = await request('/catalog');
    $('availability').textContent = catalog.available ? (catalog.mode === 'sandbox' ? '当前为沙箱测试，不产生真实付款或授权。' : '使用支付宝付款，确认到账后领取激活码。') : '购买入口暂未开放，请先免费下载体验。';
    $('environment').hidden = catalog.mode !== 'sandbox';
    $('price').textContent = String(catalog.product.amountFen / 100);
    $('device-limit').textContent = String(catalog.product.deviceLimit);
    if (receipt?.orderId) render(await request('/orders/' + receipt.orderId));
  });
})();
