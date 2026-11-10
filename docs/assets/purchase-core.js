(function (root) {
  'use strict';
  const gateways = { sandbox: 'https://openapi-sandbox.dl.alipaydev.com', production: 'https://openapi.alipay.com' };
  function parseReceipt(value) {
    if (typeof value !== 'string') throw new Error('请粘贴完整的订单凭证。');
    const match = value.trim().match(/^(CK[a-f0-9]{32}):([A-Za-z0-9_-]{43})$/);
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
  function stateLabel(order) {
    return ({ pending: '待确认付款', paid: order.mode === 'sandbox' ? '沙箱付款已确认' : '已付款', closed: '已关闭', refunded: '已全额退款' })[order.state] || '状态待核对';
  }
  const api = { parseReceipt, serializeReceipt, validatePaymentForm, stateLabel };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ClipKnifePurchase = api;
})(typeof globalThis === 'object' ? globalThis : this);
