(function () {
  'use strict';
  const core = window.ClipKnifePurchase;
  const i18n = window.ClipKnifePurchaseI18n;
  const t = i18n.translate;
  const $ = (id) => document.getElementById(id);
  const edition = window.ClipKnifeSite.edition;
  const storageKey = edition === 'global' ? 'clipknife-payment-global-v1' : 'clipknife-payment-v1';
  const tabKey = storageKey + '-tab', archivePrefix = storageKey + '-order-';
  const historyButtons = [];
  let selectedOrderId = selectedUrlOrder();
  let referral = selectedOrderId === null && edition === 'cn' ? new URL(window.location.href).searchParams.get('ref') : null;
  pinOrderUrl(selectedOrderId);
  let controller = new AbortController();
  let receipt = null, order = null, catalog = null, busy = false, timer = null, polls = 0, stopped = false;
  let recovery = null;
  let currentMessage = { text: '', error: false };
  let catalogFailed = false;
  let handoffPending = false, handoffTimer = null;
  const cooldowns = new Map();
  let cooldownTimer = null, retryCatalog = false, retryQuery = false;
  const cooldownText = {
    create: '下单操作过于频繁，请在 {seconds} 秒后重试。',
    pay: '付款操作过于频繁，请在 {seconds} 秒后重试。仍可查询订单状态。',
    query: '订单查询过于频繁，将在 {seconds} 秒后恢复查询。',
    catalog: '购买入口查询过于频繁，将在 {seconds} 秒后重试。',
    all: '操作过于频繁，请在 {seconds} 秒后重试。订单和凭证已保留。',
  };
  function remaining(scope) {
    return Math.max(0, Math.ceil((Math.max(cooldowns.get(scope) || 0, cooldowns.get('all') || 0) - Date.now()) / 1000));
  }
  function requestScope(path, options = {}) {
    if (path === '/catalog' || path.startsWith('/catalog?')) return 'catalog';
    if (path === '/orders' && options.method === 'POST') return 'create';
    if (path.endsWith('/pay')) return 'pay';
    return 'query';
  }
  function rateLimitError() {
    const error = new Error('操作过于频繁，请稍后重试。');
    error.rateLimited = true;
    return error;
  }
  function renderCooldown() {
    for (const [scope, deadline] of cooldowns) if (deadline <= Date.now()) cooldowns.delete(scope);
    const scopes = remaining('all') ? ['all'] : [...cooldowns.keys()];
    $('checkout-cooldown').textContent = scopes.map(scope => t(cooldownText[scope], { seconds: remaining(scope) })).join(' ');
    $('checkout-cooldown').hidden = scopes.length === 0;
  }
  function scheduleCooldown() {
    clearTimeout(cooldownTimer); cooldownTimer = null;
    if (stopped || document.hidden) return;
    renderCooldown(); controls();
    if (cooldowns.size || (!busy && !handoffPending && (retryCatalog || (retryQuery && receipt?.orderId)))) {
      cooldownTimer = setTimeout(() => {
        renderCooldown(); controls();
        const catalogReady = retryCatalog && !remaining('catalog');
        const queryReady = retryQuery && receipt?.orderId && !remaining('query');
        if (!busy && !handoffPending && (catalogReady || queryReady)) void task(async () => {
          if (catalogReady) { retryCatalog = false; await loadCatalog(); }
          if (receipt?.orderId && !remaining('query') && (queryReady || catalogReady)) {
            retryQuery = false; polls = 0;
            await queryCurrentOrder();
          }
        });
        scheduleCooldown();
      }, 1000);
    }
  }
  function message(text, error = false) {
    currentMessage = { text, error };
    $('checkout-message').textContent = t(text); $('checkout-message').dataset.error = String(error);
  }
  function emailError(text = '') {
    $('buyer-email-error').textContent = t(text);
    $('buyer-email-error').hidden = !text;
    $('buyer-email').setAttribute('aria-invalid', String(Boolean(text)));
  }
  function providerName(value) { return value === 'creem' ? 'Creem' : t('支付宝'); }
  function displayAmount(minor) { return (minor / 100).toFixed(2).replace(/\.00$/, ''); }
  function renderProvider(provider, mode) {
    const values = { provider: providerName(provider) };
    $('payment-provider').textContent = t('{provider} 付款', values);
    $('pay-order').textContent = t('前往 {provider} 付款', values);
    $('payment-note').textContent = t('支付由 {provider} 处理。若已扣款但结果未更新，请稍后刷新，请勿重复付款。', values);
    $('environment').hidden = mode !== 'sandbox';
  }
  function archiveReceipt(value) {
    const key = archivePrefix + value.orderId;
    localStorage.setItem(key, JSON.stringify({ ...value, savedAt: Date.now() }));
    const verified = storedReceipt(localStorage.getItem(key));
    if (verified?.orderId !== value.orderId || verified.token !== value.token) throw new Error();
  }
  function persist(value) {
    try {
      const serialized = JSON.stringify(value);
      // Independent keys avoid two tabs racing to rewrite one receipt history.
      if (value.orderId) archiveReceipt(value);
      else if (referral !== null) {
        // Older checkouts may have stored their only receipt in the compatibility pointer.
        for (const raw of [window.sessionStorage.getItem(tabKey), localStorage.getItem(storageKey)]) {
          const previous = storedReceipt(raw);
          if (previous?.orderId && !storedReceipt(localStorage.getItem(archivePrefix + previous.orderId))) archiveReceipt(previous);
        }
      }
      window.sessionStorage.setItem(tabKey, serialized);
      if (window.sessionStorage.getItem(tabKey) !== serialized) throw new Error();
      localStorage.setItem(storageKey, serialized);
      // The compatibility pointer may already belong to another tab; only the
      // per-tab and per-order records are authoritative for this purchase.
    } catch { throw new Error('浏览器无法保存订单凭证。请允许本站本地存储后再购买。'); }
    receipt = value;
    pinOrderUrl(value.orderId);
    renderHistory();
  }
  function selectedUrlOrder() {
    return new URL(window.location.href || 'https://clipknife.invalid/purchase/').searchParams.get('order_id');
  }
  function pinOrderUrl(orderId) {
    // Only a public order ID or the current promotion belongs in history.
    const query = /^(?:CK|CR)[a-f0-9]{32}$/.test(orderId || '') ? '?order_id=' + orderId : referral === null ? '' : '?ref=' + encodeURIComponent(referral);
    try { window.history?.replaceState(null, '', window.location.pathname + query); }
    catch { /* Receipt storage remains authoritative when history is unavailable. */ }
  }
  function storedReceipt(raw) {
    if (!raw || raw.length > 512) return null;
    try {
      const value = JSON.parse(raw);
      if (value && /^[A-Za-z0-9_-]{43}$/.test(value.token || '') &&
          (value.orderId === undefined || /^(?:CK|CR)[a-f0-9]{32}$/.test(value.orderId))) {
        return { token: value.token, ...(value.orderId ? { orderId: value.orderId } : {}),
          ...(!value.orderId && typeof value.pendingRef === 'string' ? { pendingRef: value.pendingRef } : {}) };
      }
    } catch { /* Ignore corrupt local records without exposing their contents. */ }
    return null;
  }
  function loadReceipt() {
    const requestedId = selectedOrderId;
    try {
      let tab = null, tabUnavailable = false;
      try { tab = window.sessionStorage.getItem(tabKey); } catch { tabUnavailable = true; }
      if (selectedOrderId !== null) {
        const id = selectedOrderId; selectedOrderId = null;
        const matching = value => value?.orderId === id ? value : null;
        receipt = /^(?:CK|CR)[a-f0-9]{32}$/.test(id) ? matching(storedReceipt(tab)) : null;
        if (!receipt && /^(?:CK|CR)[a-f0-9]{32}$/.test(id)) {
          for (const key of [archivePrefix + id, storageKey]) {
            try { receipt = matching(storedReceipt(localStorage.getItem(key))); } catch { /* Try another local copy. */ }
            if (receipt) break;
          }
        }
      } else if (referral !== null) {
        // A new promotion must not adopt the latest ordinary order or another agent's provisional token.
        const pending = storedReceipt(tab);
        receipt = pending && !pending.orderId && pending.pendingRef === referral ? pending : null;
      } else {
        // A present "null" is an intentionally empty tab, not permission to
        // load a different tab's latest order after reload/history navigation.
        receipt = tabUnavailable && receipt ? receipt : storedReceipt(tab === null ? localStorage.getItem(storageKey) : tab);
        if (receipt?.pendingRef) receipt = null;
      }
      if (receipt) {
        pinOrderUrl(receipt.orderId);
        try { persist(receipt); }
        catch { message('订单凭证尚未保存到浏览器，请保存恢复文件。仍可查询付款结果。', true); }
      }
      else if (referral === null) window.sessionStorage.setItem(tabKey, 'null');
    } catch { message('浏览器未能读取订单凭证，可在下方恢复订单。', true); }
    if (order && order.id !== receipt?.orderId) {
      order = null;
      $('order-panel').hidden = true;
      $('create-order-form').hidden = Boolean(receipt?.orderId);
      $('activation-code').textContent = ''; $('activation-code').hidden = true;
      $('copy-code').hidden = true; $('delivery-panel').hidden = true;
      $('checkout-title').textContent = t(receipt?.orderId ? '正在查询订单…' : '购买买断授权');
    }
    if (!order) {
      recovery = receipt?.orderId ? { id: receipt.orderId, reason: 'checking' }
        : requestedId !== null ? { id: /^(?:CK|CR)[a-f0-9]{32}$/.test(requestedId) ? requestedId : '', reason: 'missing' } : null;
      renderRecovery();
    }
    renderHistory();
  }
  function renderRecovery() {
    $('recovery-entry').hidden = !recovery;
    if (!recovery) {
      if (!order) { $('create-order-form').hidden = false; $('checkout-title').textContent = t('购买买断授权'); }
      return;
    }
    $('create-order-form').hidden = true;
    $('order-panel').hidden = true;
    $('checkout-title').textContent = t('恢复已有订单');
    $('recovery-order-id').textContent = recovery.id || t('未提供有效订单号');
    const descriptions = {
      checking: '正在恢复之前的订单，请稍候。',
      missing: '此链接指向一笔已有订单，但当前浏览器没有对应凭证。请回到原购买浏览器，或在下方使用已保存的凭证恢复。',
      unavailable: '暂时无法恢复之前的订单。请重新查询，或在下方使用订单凭证恢复、联系客服核对。此提示不代表付款失败。',
    };
    $('recovery-message').textContent = t(descriptions[recovery.reason]);
    $('retry-recovery').hidden = !receipt?.orderId;
    $('save-recovery-receipt').hidden = !receipt?.orderId;
  }
  async function queryCurrentOrder() {
    if (!receipt?.orderId) return;
    const querying = receipt;
    try {
      const current = await request('/orders/' + querying.orderId, {}, querying);
      if (current.id !== querying.orderId) throw new Error('订单不存在或凭证无效，请检查订单凭证和支付环境。');
      if (!stopped && receipt === querying) render(current);
    } catch (error) {
      if (!stopped && !order && receipt === querying && recovery) {
        recovery.reason = 'unavailable'; renderRecovery();
        message('');
        return;
      }
      throw error;
    }
  }
  function renderHistory() {
    const list = $('local-order-list');
    for (const button of historyButtons) button.remove();
    historyButtons.length = 0;
    try {
      const entries = [];
      for (let index = 0; index < localStorage.length; index++) {
        const key = localStorage.key(index);
        if (!key?.startsWith(archivePrefix)) continue;
        const raw = localStorage.getItem(key), saved = storedReceipt(raw);
        if (!saved?.orderId || key !== archivePrefix + saved.orderId) continue;
        const at = JSON.parse(raw).savedAt;
        entries.push({ saved, at: Number.isFinite(at) ? at : 0 });
      }
      for (const { saved } of entries.sort((a, b) => b.at - a.at).slice(0, 20)) {
        const button = document.createElement('button');
        button.type = 'button'; button.className = 'button-secondary local-order-button';
        button.textContent = saved.orderId;
        button.addEventListener('click', () => task(() => restoreReceipt(saved), 'query'));
        list.append(button); historyButtons.push(button);
      }
      $('local-orders').hidden = entries.length === 0;
      controls();
    } catch { $('local-orders').hidden = true; }
  }
  async function restoreReceipt(restored) {
    const current = await request('/orders/' + restored.orderId, {}, restored);
    if (current.id !== restored.orderId) throw new Error('订单不存在或凭证无效，请检查订单凭证和支付环境。');
    // A verified receipt can still retrieve an already paid order when browser
    // storage is unavailable. Creation/checkout continue to require persistence.
    receipt = restored;
    pinOrderUrl(restored.orderId);
    let saved = true;
    try { persist(restored); } catch { saved = false; }
    const wasReferral = referral !== null;
    referral = null;
    render(current); polls = 0;
    if (wasReferral) await loadCatalog();
    if (!saved) message('订单凭证尚未保存到浏览器，请保存恢复文件。仍可查询付款结果。', true);
  }
  async function request(path, options = {}, requestReceipt = receipt) {
    const operation = requestScope(path, options);
    if (remaining(operation)) throw rateLimitError();
    const response = await fetch('/api/payments' + path, {
      ...options, cache: 'no-store', credentials: 'omit', redirect: 'error',
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(25000)]),
      headers: { 'content-type': 'application/json', ...(edition ? { 'X-ClipKnife-Edition': edition } : {}), ...(requestReceipt ? { authorization: 'Bearer ' + requestReceipt.token } : {}) },
    });
    // The reverse proxy may return HTML and omit edition headers. Never treat a
    // 429 payload as a catalog/order, even when it contains a success-shaped body.
    if (response.status === 429) {
      let body = null;
      try { body = await response.json(); } catch { /* Proxy error pages are not JSON. */ }
      const claimedScope = body?.code === 'PAYMENT_RATE_LIMITED' ? body.data?.scope : null;
      const scope = claimedScope === operation ? operation : 'all';
      const seconds = core.retryAfterSeconds(response.headers.get('Retry-After'), body?.data?.retryAfterSeconds);
      cooldowns.set(scope, Math.max(cooldowns.get(scope) || 0, Date.now() + seconds * 1000));
      if (operation === 'catalog') retryCatalog = true;
      if (operation === 'query' || (scope === 'all' && receipt?.orderId)) retryQuery = true;
      if (remaining('query')) clearTimeout(timer);
      renderCooldown(); scheduleCooldown();
      throw rateLimitError();
    }
    const contentType = response.headers.get('content-type') || '';
    if (operation === 'catalog' && (response.status === 404 || !contentType.includes('application/json'))) {
      throw new Error('购买服务暂时不可用，请稍后重试或联系客服。');
    }
    if (!contentType.includes('application/json')) throw new Error('购买入口暂未开放，请先免费下载体验。');
    const body = await response.json();
    if (response.status === 503 && body?.code === 'PAYMENT_CLIENT_IP_UNAVAILABLE') {
      throw new Error('购买服务暂时不可用，请稍后重试或联系客服。订单和凭证已保留。');
    }
    const responseEdition = response.headers.get('X-ClipKnife-Edition');
    if ((edition === 'global' && responseEdition !== 'global') || (edition === 'cn' && responseEdition && responseEdition !== 'cn')) {
      throw new Error('购买入口暂未开放，请先免费下载体验。');
    }
    if (!response.ok || body.code !== 'OK') {
      if (path === '/orders' && Object.hasOwn(body.data?.fields || {}, 'buyerEmail') &&
          ['VALIDATION_ERROR', 'PAYMENT_CONFLICT'].includes(body.code)) {
        const error = new Error(body.code === 'PAYMENT_CONFLICT'
          ? '此订单的购买邮箱与当前输入不同，请恢复原订单或使用原邮箱重试。' : '请输入有效的邮箱地址。');
        error.field = 'buyerEmail';
        throw error;
      }
      const errors = {
        PAYMENT_QUOTE_CHANGED: '分销价已更新，请核对新价格后再次创建订单。',
        PAYMENT_REFERRAL_UNAVAILABLE: '此分销链接暂不可用，请联系代理获取有效链接。',
        PAYMENT_UNAVAILABLE: '购买入口暂未开放，请先免费下载体验。',
        PAYMENT_CLIENT_IP_UNAVAILABLE: '购买服务暂时不可用，请稍后重试或联系客服。订单和凭证已保留。',
        NOT_FOUND: '订单不存在或凭证无效，请检查订单凭证和支付环境。',
        FORBIDDEN: '付款来源不受信任，请从官网重新打开购买页。',
        PAYMENT_CONFLICT: '订单状态或商品配置已变化，请刷新订单或联系支持。',
        VALIDATION_ERROR: '请求参数无效，请检查订单凭证后重试。',
        PAYMENT_PENDING: '付款暂未就绪，请刷新订单；若已扣款，请勿重复付款。',
      };
      const error = new Error(Object.hasOwn(errors, body.code) ? errors[body.code] : '暂时无法处理请求，请稍后再试。');
      error.code = body.code;
      throw error;
    }
    if (operation === 'query') retryQuery = false;
    return body.data;
  }
  function controls() {
    const locked = busy || handoffPending;
    $('create-order').disabled = locked || Boolean(recovery) || Boolean(remaining('create')) || !catalog?.available || catalog.buyerEmailRequired !== true;
    $('buyer-email').disabled = locked;
    $('reload-catalog').disabled = locked || Boolean(remaining('catalog'));
    $('pay-order').disabled = locked || Boolean(remaining('pay')) || !core.canPay(order, catalog);
    $('pay-order').setAttribute('aria-busy', String(locked));
    $('refresh-order').disabled = locked || Boolean(remaining('query'));
    $('new-order').disabled = locked || Boolean(remaining('create'));
    $('restore-form').querySelector('button').disabled = locked || Boolean(remaining('query'));
    $('retry-recovery').disabled = locked || !receipt?.orderId || Boolean(remaining('query'));
    $('start-new-purchase').disabled = locked || Boolean(remaining('create'));
    for (const button of historyButtons) button.disabled = locked || Boolean(remaining('query'));
  }
  function clearHandoff() {
    clearTimeout(handoffTimer); handoffTimer = null; handoffPending = false;
    $('alipay-submit-form')?.remove();
  }
  function failHandoff(text) {
    clearHandoff(); message(text, true); controls(); schedule();
  }
  function beginHandoff() {
    handoffPending = true; clearTimeout(timer);
    message('正在前往付款页面，请稍候…'); controls();
    handoffTimer = setTimeout(() => {
      if (!stopped && handoffPending) failHandoff('付款页面未能打开，请重试或联系客服。若已扣款，请勿重复付款。');
    }, 10000);
  }
  function render(current) {
    if (order?.id !== current.id) currentMessage = { text: '', error: false };
    order = current;
    recovery = null; renderRecovery();
    renderAvailability();
    $('create-order-form').hidden = true;
    $('checkout-title').textContent = t(current.state === 'closed' ? '订单已关闭' : '订单已创建');
    $('order-panel').hidden = false;
    $('order-email-row').hidden = !current.buyerEmail;
    $('order-email').textContent = typeof current.buyerEmail === 'string' ? current.buyerEmail : '';
    $('order-id').textContent = current.id;
    $('order-state').textContent = t(core.stateLabel(current));
    $('order-amount').textContent = core.money(current.chargedMinor ?? current.amountMinor ?? current.amountFen, current.currency || 'CNY');
    renderProvider(current.provider, current.mode);
    $('receipt-panel').hidden = current.state !== 'pending';
    $('new-order').hidden = !['paid', 'closed', 'refunded'].includes(current.state);
    $('new-order').textContent = t(current.state === 'closed' ? '重新购买' : '购买另一份授权');
    $('delivery-panel').hidden = current.state !== 'paid';
    $('activation-code').hidden = !current.activationCode;
    $('copy-code').hidden = !current.activationCode;
    $('activation-code').textContent = current.activationCode || '';
    $('delivery-title').textContent = t(current.mode === 'sandbox' ? '沙箱测试完成' : '你的激活码');
    $('delivery-help').textContent = t(current.mode === 'sandbox' ? '此订单仅用于沙箱测试，不发放真实授权。' : '在素刀的授权页面兑换。请保留订单凭证，方便以后查询。');
    if (current.state === 'pending' && current.checkoutRecoveryRequired) message('付款创建结果待确认，请联系支持并提供订单号，勿重复付款。');
    else if (current.state === 'disputed') message('订单存在付款争议，授权已暂停。请联系支持核对。');
    else if (current.state === 'pending' && current.expiresAt && Date.parse(current.expiresAt) <= Date.now()) message('订单已超过付款时间，正在核对最终状态。若已扣款，请勿重复付款。');
    // Background status polling must not erase a failed checkout or a pending navigation.
    else if (current.state === 'pending' && (currentMessage.error || handoffPending)) { /* retain feedback */ }
    else if (current.state === 'pending' && current.confirmationPending) message('付款结果尚未确认，请稍后刷新。若已扣款，请勿重复付款。');
    else message(current.state === 'paid' ? '付款已确认，请保存订单凭证与激活码。' : current.state === 'closed' ? '订单已关闭，可以重新购买。' : '');
    controls();
    schedule();
  }
  function schedule() {
    clearTimeout(timer);
    if (!stopped && !handoffPending && !document.hidden && !remaining('query') && order?.state === 'pending' && polls < 24) timer = setTimeout(() => { polls++; void refresh(); }, 5000);
  }
  async function task(action, scope) {
    if (busy || stopped || handoffPending || (scope && remaining(scope))) return;
    busy = true; controls();
    try { await action(); } catch (error) { if (!stopped) {
      clearHandoff();
      if (!catalog) {
        catalogFailed = true; renderCatalog();
        if (recovery) { recovery.reason = 'unavailable'; renderRecovery(); }
      }
      if (error?.field === 'buyerEmail') emailError(i18n.errorSource(error));
      if (error?.rateLimited) {
        if (currentMessage.text === '正在准备付款，请稍候…') message('');
      } else message(i18n.errorSource(error), true);
    } }
    finally { busy = false; if (!stopped) {
      controls(); schedule(); scheduleCooldown();
      if (!$('create-order-form').hidden && !$('buyer-email-error').hidden) $('buyer-email').focus();
    } }
  }
  async function refresh() {
    if (!receipt?.orderId || busy || remaining('query')) { schedule(); return; }
    await task(queryCurrentOrder);
    schedule();
  }
  $('buyer-email').addEventListener('input', () => emailError());
  $('create-order-form').addEventListener('submit', (event) => {
    event.preventDefault();
    if (busy || stopped || handoffPending || remaining('create') || recovery || order || !catalog?.available || catalog.buyerEmailRequired !== true) return;
    let buyerEmail;
    try { buyerEmail = core.normalizeBuyerEmail($('buyer-email').value); }
    catch (error) { emailError(i18n.errorSource(error)); $('buyer-email').focus(); return; }
    emailError(); $('buyer-email').value = buyerEmail;
    void task(async () => {
      if (!receipt) {
        const bytes = crypto.getRandomValues(new Uint8Array(32));
        const token = btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
        persist({ token, ...(referral !== null ? { pendingRef: referral } : {}) });
      }
      // Re-check this tab's durable receipt before any operation can create debt.
      persist(receipt);
      const input = { productId: catalog.product.id, buyerEmail };
      if (referral !== null) Object.assign(input, { ref: referral, quoteVersion: catalog.referral.version });
      let created;
      try { created = await request('/orders', { method: 'POST', body: JSON.stringify(input) }); }
      catch (error) {
        if (error.code === 'PAYMENT_QUOTE_CHANGED' || error.code === 'PAYMENT_REFERRAL_UNAVAILABLE') await loadCatalog();
        throw error;
      }
      persist({ token: receipt.token, orderId: created.id });
      if (typeof created.buyerEmail !== 'string' || core.normalizeBuyerEmail(created.buyerEmail) !== buyerEmail) {
        throw new Error('购买邮箱尚未确认，请刷新页面或联系客服。');
      }
      render(created);
    });
  });
  function saveReceiptFile() {
    if (!receipt?.orderId) return;
    const link = document.createElement('a');
    const url = URL.createObjectURL(new Blob([core.serializeReceipt(receipt)], { type: 'text/plain;charset=utf-8' }));
    link.href = url; link.download = t('素刀订单-') + receipt.orderId + '.txt'; document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    message('订单凭证已准备下载，请确认文件已保存。');
  }
  $('save-receipt').addEventListener('click', saveReceiptFile);
  $('save-paid-receipt').addEventListener('click', saveReceiptFile);
  $('save-recovery-receipt').addEventListener('click', saveReceiptFile);
  $('retry-recovery').addEventListener('click', () => task(queryCurrentOrder, 'query'));
  $('start-new-purchase').addEventListener('click', () => {
    if (!recovery || busy || stopped || handoffPending || remaining('create')) return;
    try {
      if (receipt?.orderId) persist(receipt);
      window.sessionStorage.setItem(tabKey, 'null');
      if (window.sessionStorage.getItem(tabKey) !== 'null') throw new Error();
    } catch { message('无法保留原订单凭证，请先保存凭证文件并允许本站存储，再开始新购买。', true); return; }
    recovery = null; receipt = null; order = null; polls = 0; retryQuery = false;
    clearTimeout(timer); pinOrderUrl(null); renderRecovery();
    $('order-panel').hidden = true; $('create-order-form').hidden = false;
    $('checkout-title').textContent = t('购买买断授权');
    $('buyer-email').value = ''; emailError();
    message('请填写购买邮箱，开始新的购买。'); renderAvailability(); controls();
    $('buyer-email').focus();
  });
  $('pay-order').addEventListener('click', () => task(async () => {
    if (!receipt || !core.canPay(order, catalog)) return;
    persist(receipt);
    message('正在准备付款，请稍候…'); clearTimeout(timer);
    const response = await request('/orders/' + order.id + '/pay', { method: 'POST', body: '{}' });
    if (order.provider === 'creem') {
      const target = core.validateCheckoutRedirect(response, order);
      beginHandoff(); window.location.assign(target);
      return;
    }
    const documentCopy = new DOMParser().parseFromString(response.form, 'text/html');
    const source = documentCopy.querySelector('form');
    if (!source || documentCopy.querySelectorAll('form').length !== 1) throw new Error('付款表单不可用。');
    const fields = [...source.querySelectorAll('input')].map((input) => {
      if (input.type !== 'hidden') throw new Error('付款表单格式无效。');
      return { name: input.name, value: input.value };
    });
    const checked = core.validatePaymentForm(source.getAttribute('action'), source.getAttribute('method') || '', fields, order);
    // 只重建已校验的隐藏字段，绝不执行响应 HTML 中的脚本或事件属性。
    $('alipay-submit-form')?.remove();
    const form = document.createElement('form'); form.id = 'alipay-submit-form'; form.method = 'POST'; form.action = checked.action;
    for (const field of checked.fields) { const input = document.createElement('input'); input.type = 'hidden'; input.name = field.name; input.value = field.value; form.append(input); }
    document.body.append(form); beginHandoff(); HTMLFormElement.prototype.submit.call(form);
  }, 'pay'));
  document.addEventListener('securitypolicyviolation', (event) => {
    if (handoffPending && event.effectiveDirective === 'form-action' && event.disposition === 'enforce') {
      // Never expose blockedURI: the signed gateway URL can contain payment parameters.
      failHandoff('浏览器安全策略阻止了付款跳转，请联系支持。若已扣款，请勿重复付款。');
    }
  });
  $('refresh-order').addEventListener('click', () => { if (remaining('query')) return; currentMessage = { text: '', error: false }; polls = 0; void refresh(); });
  $('copy-code').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('activation-code').textContent); message('激活码已复制。'); }
    catch { message('请选中激活码手动复制。'); $('activation-code').focus(); }
  });
  $('new-order').addEventListener('click', () => {
    if (busy || stopped || handoffPending || remaining('create') || !order || !['paid', 'closed', 'refunded'].includes(order.state)) return;
    const wasClosed = order.state === 'closed';
    try {
      // Keep every archived receipt and never remove another tab's latest pointer.
      window.sessionStorage.setItem(tabKey, 'null');
      if (window.sessionStorage.getItem(tabKey) !== 'null') throw new Error();
    } catch { message('无法清理当前订单凭证，请稍后重试。', true); return; }
    receipt = null; order = null; polls = 0; clearTimeout(timer);
    if (referral !== null) { referral = null; void task(loadCatalog); }
    pinOrderUrl(null);
    $('order-panel').hidden = true; $('create-order-form').hidden = false;
    $('buyer-email').value = ''; emailError();
    $('checkout-title').textContent = t('购买买断授权');
    renderAvailability();
    message(wasClosed ? '请填写购买邮箱，重新购买授权。' : '请先保留上一份订单凭证，再创建新订单。'); controls();
    $('buyer-email').focus();
  });
  $('restore-form').addEventListener('submit', (event) => {
    event.preventDefault();
    void task(async () => {
      const restored = core.parseReceipt($('restore-receipt').value);
      await restoreReceipt(restored); $('restore-receipt').value = '';
    }, 'query');
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { polls = 0; scheduleCooldown(); void refresh(); }
    else { clearTimeout(timer); clearTimeout(cooldownTimer); }
  });
  window.addEventListener('storage', (event) => {
    if (event.key === null || event.key?.startsWith(archivePrefix)) renderHistory();
  });
  window.addEventListener('pagehide', () => { stopped = true; clearTimeout(timer); clearTimeout(cooldownTimer); clearHandoff(); controller.abort(); });
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    controller = new AbortController(); stopped = false; busy = false; polls = 0;
    selectedOrderId = selectedUrlOrder();
    clearHandoff(); currentMessage = { text: '', error: false }; loadReceipt(); scheduleCooldown(); void refresh();
  });
  async function recoverPendingReferral() {
    if (referral === null || receipt?.pendingRef !== referral || receipt.orderId) return;
    let recovered;
    try { recovered = await request('/orders/current'); }
    catch (error) { if (error.code === 'NOT_FOUND') return; throw error; }
    if (recovered?.provider !== 'alipay' || !/^CK[a-f0-9]{32}$/.test(recovered.id)) throw new Error('订单不存在或凭证无效，请检查订单凭证和支付环境。');
    const saved = { token: receipt.token, orderId: recovered.id };
    referral = null;
    receipt = saved; pinOrderUrl(saved.orderId);
    render(recovered);
    persist(saved);
  }
  async function loadCatalog() {
    catalog = null;
    catalogFailed = false;
    renderCatalog();
    controls();
    if (referral !== null && !/^[a-f0-9]{24}$/.test(referral)) throw new Error('此分销链接暂不可用，请联系代理获取有效链接。');
    const response = await request(referral === null ? '/catalog' : '/catalog?ref=' + encodeURIComponent(referral), {}, null);
    if (referral !== null && (response?.provider !== 'alipay' || response.referral?.code !== referral ||
        !Number.isSafeInteger(response.referral.version) || response.referral.version < 1 ||
        !Number.isSafeInteger(response.referral.regularFen) || !Number.isSafeInteger(response.product?.amountMinor) ||
        response.product.amountMinor <= 0 || response.product.amountMinor >= response.referral.regularFen || response.product.currency !== 'CNY')) {
      throw new Error('此分销链接暂不可用，请联系代理获取有效链接。');
    }
    catalog = response;
    if (edition === 'global' && document.documentElement.getAttribute('data-purchases-ready') === 'false' && catalog.mode !== 'sandbox') {
      catalog = { ...catalog, available: false };
    }
    catalogFailed = false;
    renderCatalog();
  }
  function renderAvailability() {
    if (!catalog) return;
    $('availability').textContent = t(catalog.available ? (catalog.mode === 'sandbox' ? '当前为沙箱测试，不产生真实付款或授权。' : '使用 {provider} 付款，确认到账后领取激活码。') : '购买入口暂未开放，请先免费下载体验。', { provider: providerName(catalog.provider) });
    if (edition === 'global' && document.documentElement.getAttribute('data-purchases-ready') === 'false' && catalog.mode !== 'sandbox') {
      $('availability').textContent = t('国际版安装包准备中，暂未开放购买。');
    } else if (catalog.available && catalog.buyerEmailRequired !== true && !order) {
      $('availability').textContent = t('购买页面已更新，请稍后重试或联系客服。');
    }
  }
  function renderCatalog() {
    if (!catalog) {
      $('offer-label').hidden = true;
      $('original-price').hidden = true;
      $('original-price-amount').textContent = '';
      if (referral !== null) { $('currency').textContent = ''; $('price').textContent = '—'; }
      $('checkout-product-amount').textContent = t('正在确认价格…');
      $('availability').textContent = t(catalogFailed ? '暂时无法确认购买入口，请稍后重试或先免费下载体验。' : '正在确认购买入口…');
      $('environment').hidden = true;
      $('price-note').textContent = t(catalogFailed ? '暂时无法核对付款价格，请重试或联系客服。' : '正在确认付款币种与价格。');
      return;
    }
    renderAvailability();
    renderProvider(catalog.provider, catalog.mode);
    const amount = catalog.product.amountMinor ?? catalog.product.amountFen;
    const originalAmount = catalog.product.originalAmountMinor ?? catalog.product.originalAmountFen;
    const currency = catalog.product.currency || 'CNY';
    $('checkout-product-amount').textContent = Number.isSafeInteger(amount) ? core.money(amount, currency) : t('待开放');
    const discounted = edition === 'cn' && (catalog.provider || 'alipay') === 'alipay' && currency === 'CNY' &&
      Number.isSafeInteger(amount) && amount > 0 && Number.isSafeInteger(originalAmount) && originalAmount > amount;
    $('offer-label').textContent = t(catalog.referral ? '分销优惠价' : '限时优惠');
    $('offer-label').hidden = !discounted && !catalog.referral;
    $('original-price').hidden = !discounted;
    $('original-price-amount').textContent = discounted ? '¥' + displayAmount(originalAmount) : '';
    const currencyLabel = edition === 'cn' && currency === 'CNY' ? '¥' : currency;
    $('currency').textContent = Number.isSafeInteger(amount) ? currencyLabel : '';
    $('price').textContent = Number.isSafeInteger(amount) ? displayAmount(amount) : t('待开放');
    $('price-note').textContent = t(catalog.product.taxMode === 'exclusive' ? '商品价格未含适用税费；税费和应付总额将在 Creem 结账页显示。' : catalog.product.taxMode === 'inclusive' ? '商品价格已含适用税费，结账时请核对币种与应付总额。' : (catalog.provider || 'alipay') === 'alipay' && catalog.available ? '一次付费买断，请在支付宝核对订单金额。' : '正式开放后会在此显示付款币种与价格。');
    if (catalog.referral) {
      $('original-price').hidden = true;
      $('price-note').textContent = t('官网现售价 ¥{regular}，此链接立减 ¥{saving}。', {
        regular: displayAmount(catalog.referral.regularFen), saving: displayAmount(catalog.referral.regularFen - amount),
      });
    }
    $('device-limit').textContent = String(catalog.product.deviceLimit);
  }
  $('reload-catalog').addEventListener('click', () => task(async () => { currentMessage = { text: '', error: false }; retryCatalog = false; await recoverPendingReferral(); await loadCatalog(); if (receipt?.orderId && !remaining('query')) await queryCurrentOrder(); }, 'catalog'));
  document.addEventListener('clipknife:languagechange', () => {
    const previousMessage = currentMessage;
    renderCatalog();
    if (order) render(order);
    renderRecovery();
    message(previousMessage.text, previousMessage.error);
    renderCooldown();
  });
  loadReceipt();
  void task(async () => {
    await recoverPendingReferral();
    await loadCatalog();
    if (receipt?.orderId) await queryCurrentOrder();
  });
})();
