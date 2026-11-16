(function (root) {
  'use strict';
  const gateways = { sandbox: 'https://openapi-sandbox.dl.alipaydev.com', production: 'https://openapi.alipay.com' };
  function normalizeBuyerEmail(value) {
    if (typeof value !== 'string' || !value.trim()) throw new Error('请输入购买邮箱。');
    const invalid = () => { throw new Error('请输入有效的邮箱地址。'); };
    if (/[\u0000-\u001f\u007f]/.test(value)) invalid();
    const email = value.trim();
    if (email.length > 254 || !/^[\x21-\x7e]+$/.test(email)) invalid();
    const parts = email.split('@');
    if (parts.length !== 2) invalid();
    const [local, domain] = parts;
    if (!local || local.length > 64 || !/^[A-Za-z0-9!#$%&'*+\/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+\/=?^_`{|}~-]+)*$/.test(local)) invalid();
    const labels = domain.split('.');
    if (labels.length < 2 || labels.some(label => !/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/.test(label)) ||
        !/^(?:[A-Za-z]{2,63}|xn--[A-Za-z0-9-]{1,59})$/i.test(labels.at(-1))) invalid();
    return local + '@' + domain.toLowerCase();
  }
  function parseReceipt(value) {
    if (typeof value !== 'string') throw new Error('请粘贴完整的订单凭证。');
    const match = value.trim().match(/^((?:CK|CR)[a-f0-9]{32}):([A-Za-z0-9_-]{43})$/);
    if (!match) throw new Error('订单凭证格式不正确，请从已保存的文件完整复制。');
    return { orderId: match[1], token: match[2] };
  }
  function serializeReceipt(receipt) { return `${receipt.orderId}:${receipt.token}`; }
  function validatePaymentForm(action, method, fields, order) {
    const url = new URL(action);
    if (!gateways[order.mode] || url.origin !== gateways[order.mode] || url.pathname !== '/gateway.do' || url.username || url.password || url.hash || method.toLowerCase() !== 'post') throw new Error('付款地址校验失败，请稍后重试。');
    const values = Object.create(null);
    // 官方 SDK 将公共参数放在 action 查询串；合并校验并拒绝跨位置重名，提交时保留原位置。
    const queryFields = Array.from(url.searchParams, ([name, value]) => ({ name, value }));
    for (const field of [...queryFields, ...fields]) {
      if (!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(field.name) || Object.hasOwn(values, field.name) || typeof field.value !== 'string') throw new Error('付款表单无效。');
      values[field.name] = field.value;
    }
    const biz = JSON.parse(values.biz_content || 'null');
    if (values.method !== 'alipay.trade.page.pay' || values.sign_type !== 'RSA2' || !values.sign ||
        !biz || biz.out_trade_no !== order.id || biz.product_code !== 'FAST_INSTANT_TRADE_PAY' ||
        biz.total_amount !== (order.amountFen / 100).toFixed(2)) throw new Error('付款订单校验失败。');
    return { action: url.href, fields };
  }
  function stateLabel(order, now = Date.now()) {
    if (order.state === 'pending' && order.expiresAt && Date.parse(order.expiresAt) <= now) return '已超时，待核对';
    return ({ pending: '待确认付款', paid: order.mode === 'sandbox' ? '沙箱付款已确认' : '已付款', closed: '已关闭', refunded: '已全额退款', disputed: '订单争议处理中' })[order.state] || '状态待核对';
  }
  function validateCheckoutRedirect(response, order) {
    if (order.provider !== 'creem' || response.provider !== 'creem' || response.kind !== 'redirect' ||
        response.orderId !== order.id || response.mode !== order.mode || !['sandbox', 'production'].includes(order.mode) ||
        typeof response.checkoutId !== 'string' || !/^ch_[A-Za-z0-9_]{1,96}$/.test(response.checkoutId) ||
        typeof response.checkoutUrl !== 'string' || response.checkoutUrl.length > 2048) throw new Error('付款订单校验失败。');
    const url = new URL(response.checkoutUrl);
    const mainHost = url.hostname === 'creem.io' || url.hostname === 'www.creem.io';
    const paths = order.mode === 'sandbox' ? ['/test/payment/', '/test/checkout/'] : ['/payment/', '/checkout/'];
    if (url.protocol !== 'https:' || url.port || url.username || url.password || url.hash ||
        !(mainHost ? paths.some(path => url.pathname.startsWith(path)) : url.hostname === 'checkout.creem.io') ||
        url.pathname.split('/').at(-1) !== response.checkoutId || /%|\\/.test(url.pathname)) throw new Error('付款地址校验失败。');
    return url.href;
  }
  function money(amountMinor, currency) {
    if (!Number.isSafeInteger(amountMinor) || amountMinor < 0 || !/^[A-Z]{3}$/.test(currency)) throw new Error('订单金额尚未确认。');
    return currency + ' ' + (amountMinor / 100).toFixed(2);
  }
  function canPay(order, catalog, now = Date.now()) {
    return Boolean(order && catalog?.available && order.state === 'pending' && !order.checkoutRecoveryRequired &&
      (order.provider || 'alipay') === (catalog.provider || 'alipay') && order.mode === catalog.mode &&
      (!order.expiresAt || Date.parse(order.expiresAt) > now));
  }
  function retryAfterSeconds(header, bodyValue, now = Date.now()) {
    const values = [];
    if (Number.isSafeInteger(bodyValue) && bodyValue > 0) values.push(bodyValue);
    if (typeof header === 'string') {
      const value = header.trim();
      if (/^\d+$/.test(value)) {
        const seconds = Number(value);
        if (Number.isFinite(seconds)) values.push(Math.max(1, seconds));
      } else if (/^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{2} [A-Z][a-z]{2} \d{4} \d{2}:\d{2}:\d{2} GMT$/.test(value)) {
        const time = Date.parse(value);
        if (Number.isFinite(time)) values.push(Math.max(1, Math.ceil((time - now) / 1000)));
      }
    }
    return Math.min(3600, Math.max(1, values.length ? Math.max(...values) : 60));
  }
  const api = { normalizeBuyerEmail, parseReceipt, serializeReceipt, validatePaymentForm, validateCheckoutRedirect, money, canPay, stateLabel, retryAfterSeconds };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ClipKnifePurchase = api;
})(typeof globalThis === 'object' ? globalThis : this);
