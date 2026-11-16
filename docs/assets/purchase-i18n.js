(function () {
  'use strict';
  const english = {
    '购买邮箱尚未确认，请刷新页面或联系客服。': 'Your purchase email could not be confirmed. Refresh the page or contact support.',
    '正在准备付款，请稍候…': 'Preparing checkout. Please wait…',
    '正在前往付款页面，请稍候…': 'Opening the payment page. Please wait…',
    '付款页面未能打开，请重试或联系客服。若已扣款，请勿重复付款。': 'The payment page did not open. Retry or contact support. If charged, do not pay again.',
    '浏览器安全策略阻止了付款跳转，请联系支持。若已扣款，请勿重复付款。': 'The browser security policy blocked checkout. Contact support. If charged, do not pay again.',
    '原价 {amount} · 当前优惠': 'Regular price {amount} · Current offer',
    '一次付费买断，请在支付宝核对订单金额。': 'One-time purchase. Check the order total in Alipay.',
    '购买素刀买断授权，通过 支付宝 结账并查看付款结果与激活码。购买入口开放状态以页面提示为准，每台设备可免费试用 7 天。': 'Buy a perpetual ClipKnife license and retrieve your activation code after payment. Check this page for availability. Each device can claim one free 7-day trial.',
    '支付宝 付款': 'Alipay checkout',
    '前往 支付宝 付款': 'Continue to Alipay',
    '支付由 支付宝 处理。若已扣款但结果未更新，请稍后刷新，请勿重复付款。': 'Payment is processed by Alipay. If you have been charged, please refresh later and do not pay again.',
    '隐私政策': 'Privacy Policy',
    '购买服务暂时不可用，请稍后重试或联系客服。': 'Checkout is temporarily unavailable. Please retry later or contact support.',
    '暂时无法核对付款价格，请重试或联系客服。': 'The payment price could not be verified. Retry or contact support.',
    '素刀': 'ClipKnife',
    '购买和查单需要启用 JavaScript。仍可通过上方链接免费下载体验。': 'Enable JavaScript to purchase or look up orders. You can still download the free trial using the links above.',
    '国际版安装包准备中，暂未开放购买。': 'The international installer is being prepared. Purchases are not open yet.',
    '购买素刀 · 买断授权': 'Buy ClipKnife · Perpetual license',
    '购买素刀买断授权，通过 Creem 结账并查看付款结果与激活码。购买入口开放状态以页面提示为准，每台设备可免费试用 7 天。': 'Buy a perpetual ClipKnife license with Creem and retrieve your activation code after payment. Check this page for availability. Each device can claim one free 7-day trial.',
    '跳转到购买内容': 'Skip to checkout',
    '素刀首页': 'ClipKnife home',
    '官网导航': 'Website navigation',
    '使用手册': 'User manual',
    '免费下载体验': 'Download free trial',
    '为你的素材，留一把好用的刀。': 'A sharper tool for your media library.',
    '一次购买，': 'Buy once.',
    '专注创作。': 'Keep creating.',
    '素刀买断授权。整理本地素材，用一句话找到需要的画面。': 'A perpetual ClipKnife license. Organize your local media and find the shot you need with a simple description.',
    '一次付费': 'One-time payment',
    '正在确认付款币种与价格。': 'Checking currency and price…',
    '授权方式': 'License',
    '买断授权，无订阅扣款': 'Perpetual license, no subscription',
    '设备范围': 'Devices',
    '每份授权最多': 'Up to',
    '台设备': 'devices per license',
    '交付方式': 'Delivery',
    '确认到账后，在本页领取激活码': 'Retrieve your activation code here after payment is verified',
    '适用平台': 'Platform',
    '查看系统要求': 'System requirements',
    '每台设备可免费试用 7 天': 'One free 7-day trial per device',
    '每台设备可自动领取一次 7 天试用，首次成功后连续计时 168 小时。重装或解绑不恢复资格，无需先购买。': 'Each device can automatically claim one 7-day trial: 168 consecutive hours after activation. Reinstalling or unbinding does not restore eligibility. No purchase is required.',
    '先免费试用': 'Try it for free',
    'Creem 付款': 'Creem checkout',
    '沙箱测试': 'Test mode',
    '购买买断授权': 'Buy a perpetual license',
    '素刀买断授权': 'ClipKnife perpetual license',
    '正在确认价格…': 'Checking price…',
    '邮箱（必填）': 'Email (required)',
    '用于核对订单和找回激活码，请填写常用邮箱。': 'Use an email you can access. It will help support verify your order and recover your activation code.',
    '购买授权': 'Buy license',
    '订单已创建': 'Order created',
    '订单已关闭': 'Order closed',
    '订单已关闭，可以重新购买。': 'This order is closed. You can start a new purchase.',
    '重新购买': 'Start a new purchase',
    '请填写购买邮箱，重新购买授权。': 'Enter your purchase email to start a new purchase.',
    '购买邮箱': 'Purchase email',
    '请输入购买邮箱。': 'Enter your purchase email.',
    '请输入有效的邮箱地址。': 'Enter a valid email address.',
    '此订单未记录邮箱，可使用订单凭证查询或联系客服。': 'This order has no email on record. Use your receipt to look it up or contact support.',
    '建议保存订单凭证': 'We recommend saving your receipt',
    '暂不保存也可继续付款。': 'You can continue to payment without saving it.',
    '订单凭证已准备下载，请确认文件已保存。': 'Your receipt is ready to download. Check that the file has been saved.',
    '购买页面已更新，请稍后重试或联系客服。': 'Checkout has been updated. Try again later or contact support.',
    '此订单的购买邮箱与当前输入不同，请恢复原订单或使用原邮箱重试。': 'This order uses a different email. Restore the original order or retry with its purchase email.',
    '找回激活码': 'Recover your activation code',
    '使用订单凭证恢复': 'Restore with an order receipt',
    '请使用购买邮箱联系': 'Email support from your purchase address at ',
    '，并提供订单号或付款记录。客服核对后协助找回，请勿发送激活码或完整订单凭证。': '. Include your order ID or payment record. Support will verify the purchase before helping you recover your code. Do not send your activation code or full order receipt.',
    '正在确认购买入口…': 'Checking checkout availability…',
    '创建订单': 'Create order',
    '重新检查购买入口': 'Check availability again',
    '订单号': 'Order ID',
    '订单状态': 'Status',
    '订单金额': 'Amount',
    '先保存订单凭证': 'Save your order receipt first',
    '凭证用于恢复订单和领取激活码，请妥善保管，不要发到公开反馈区。': 'Use this receipt to restore your order and retrieve your activation code. Keep it private; do not post it publicly.',
    '保存订单凭证': 'Save order receipt',
    '我已保存凭证': 'I have saved my receipt',
    '前往 Creem 付款': 'Continue to Creem',
    '你的激活码': 'Your activation code',
    '复制激活码': 'Copy activation code',
    '在素刀的授权页面兑换。请保留订单凭证，方便以后查询。': 'Redeem this code on the licensing page in ClipKnife. Keep your receipt to look up this order later.',
    '刷新付款结果': 'Refresh payment status',
    '购买另一份授权': 'Buy another license',
    '支付由 Creem 处理。若已扣款但结果未更新，请稍后刷新，请勿重复付款。': 'Payment is processed by Creem. If you have been charged, please refresh later and do not pay again.',
    '已有订单，恢复查询': 'Restore an existing order',
    '订单凭证': 'Order receipt',
    '粘贴已保存文件中的订单凭证': 'Paste the receipt from your saved file',
    '恢复订单': 'Restore order',
    '购买前了解': 'Before you buy',
    '购买后如何使用？': 'How do I activate my license?',
    '付款确认后，本页显示激活码。在素刀的授权页面兑换即可；首次激活与许可验证需要联网。': 'After payment is verified, your activation code appears here. Redeem it on the licensing page in ClipKnife. Initial activation and license verification require internet access.',
    '付款中断了怎么办？': 'What if checkout is interrupted?',
    '保留当前订单，刷新付款结果。换浏览器时，可粘贴已保存的订单凭证恢复查询。': 'Keep this order and refresh its payment status. In another browser, paste your saved receipt to restore the order.',
    '需要退款或帮助？': 'Need a refund or help?',
    '付款后 7 天内且未激活可申请退款。购买前请阅读': 'Refunds are available within seven days of payment for unactivated orders. Before buying, read the ',
    '可接受使用政策': 'Acceptable Use Policy',
    '语音生成和媒体编辑或生成不得用于色情、露骨性内容或 NSFW 内容。': 'Voice generation and media editing or generation must not be used for pornographic, sexually explicit or NSFW content.',
    '服务条款': 'Terms of Service',
    '退款说明': 'Refund Policy',
    '隐私说明': 'Privacy Notice',
    '、': ', ',
    '和': ' and ',
    '。': '.',
    '付款后 7 天内且未激活可申请退款；已激活订单不适用自愿退款，法定权利除外。': 'Refunds are available within seven days of payment for unactivated orders. Activated orders are excluded from voluntary refunds; statutory rights remain. ',
    '查看退款说明': 'Read the Refund Policy',
    '联系客服：': 'Contact support: ',
    '。请提供订单号，不要发送激活码或完整订单凭证。': '. Include your order ID, not your activation code or full order receipt.',
    '请从': 'Contact support through the',
    '关于素刀': 'About ClipKnife',
    '页面联系支持。提供订单号即可，不要公开激活码或订单凭证。退款结果以支付服务的处理状态及本站核对结果为准。': 'page. Share only your order ID, never your activation code or receipt. Refund status is confirmed with the payment provider.',
    '素刀 · 本地素材管理与自然语言检索': 'ClipKnife · Local media management and natural-language search',
    '联网与隐私': 'Privacy and connectivity',
    '常见问题': 'FAQ',
    '返回首页': 'Back to home',
    '支付宝': 'Alipay',
    '{provider} 付款': '{provider} checkout',
    '前往 {provider} 付款': 'Continue to {provider}',
    '支付由 {provider} 处理。若已扣款但结果未更新，请稍后刷新，请勿重复付款。': 'Payment is processed by {provider}. If you have been charged, please refresh later and do not pay again.',
    '使用 {provider} 付款，确认到账后领取激活码。': 'Pay with {provider} and retrieve your activation code after payment is verified.',
    '当前为沙箱测试，不产生真实付款或授权。': 'Test mode: no real charges or licenses.',
    '购买入口暂未开放，请先免费下载体验。': 'Checkout is not available yet. You can download the free trial.',
    '暂时无法确认购买入口，请稍后重试或先免费下载体验。': 'Could not check checkout availability. Try again later or download the free trial.',
    '待开放': 'Coming soon',
    '商品价格未含适用税费；税费和应付总额将在 Creem 结账页显示。': 'Applicable taxes are extra. Creem will show the tax and total at checkout.',
    '商品价格已含适用税费，结账时请核对币种与应付总额。': 'Applicable taxes are included. Check the currency and total at checkout.',
    '正式开放后会在此显示付款币种与价格。': 'Payment currency and price will be confirmed here when checkout opens.',
    '待确认付款': 'Awaiting payment',
    '已超时，待核对': 'Expired, awaiting confirmation',
    '沙箱付款已确认': 'Test payment confirmed',
    '已付款': 'Paid',
    '已关闭': 'Closed',
    '已全额退款': 'Fully refunded',
    '订单争议处理中': 'Payment disputed',
    '状态待核对': 'Status awaiting verification',
    '沙箱测试完成': 'Test payment complete',
    '此订单仅用于沙箱测试，不发放真实授权。': 'This is a test order. No real license is issued.',
    '付款创建结果待确认，请联系支持并提供订单号，勿重复付款。': 'Checkout creation is awaiting confirmation. Contact support with your order ID. Do not pay again.',
    '订单存在付款争议，授权已暂停。请联系支持核对。': 'This payment is disputed and the license is suspended. Contact support for help.',
    '订单已超过付款时间，正在核对最终状态。若已扣款，请勿重复付款。': 'The payment window has expired. We are checking the final status. If charged, do not pay again.',
    '付款结果尚未确认，请稍后刷新。若已扣款，请勿重复付款。': 'Payment is not yet confirmed. Please refresh later. If charged, do not pay again.',
    '付款已确认，请保存订单凭证与激活码。': 'Payment confirmed. Save your order receipt and activation code.',
    '浏览器无法保存订单凭证。请允许本站本地存储后再购买。': 'Your browser cannot save the receipt. Allow local storage for this site before purchasing.',
    '浏览器未能读取订单凭证，可在下方恢复订单。': 'Your browser could not read the receipt. Restore your order below.',
    '暂时无法处理请求，请稍后再试。': 'The request could not be processed. Please try again later.',
    '请求未完成，请稍后重试。': 'The request did not complete. Please try again.',
    '创建订单过于频繁，请稍后再试。': 'Too many order requests. Please try again later.',
    '订单不存在或凭证无效，请检查订单凭证和支付环境。': 'Order not found or receipt invalid. Check your receipt and payment environment.',
    '付款来源不受信任，请从官网重新打开购买页。': 'This payment request is not allowed. Open checkout from the official website.',
    '订单状态或商品配置已变化，请刷新订单或联系支持。': 'The order or product configuration has changed. Refresh the order or contact support.',
    '请求参数无效，请检查订单凭证后重试。': 'Invalid request. Check your order receipt and try again.',
    '付款暂未就绪，请刷新订单；若已扣款，请勿重复付款。': 'Checkout is not ready. Refresh the order. If charged, do not pay again.',
    '请确认订单凭证文件已保存，再勾选下方选项。': 'Confirm the receipt file was saved, then select the checkbox below.',
    '素刀订单-': 'ClipKnife-order-',
    '激活码已复制。': 'Activation code copied.',
    '请选中激活码手动复制。': 'Select and copy the activation code manually.',
    '无法清理当前订单凭证，请稍后重试。': 'Could not clear the current receipt. Please try again later.',
    '请先保留上一份订单凭证，再创建新订单。': 'Keep your previous receipt before creating a new order.',
    '请粘贴完整的订单凭证。': 'Paste your complete order receipt.',
    '订单凭证格式不正确，请从已保存的文件完整复制。': 'Invalid receipt format. Copy the complete receipt from your saved file.',
    '付款订单校验失败。': 'Payment order verification failed.',
    '付款地址校验失败。': 'Payment URL verification failed.',
    '订单金额尚未确认。': 'The order amount is not confirmed.',
    '付款表单不可用。': 'The payment form is unavailable.',
    '付款地址校验失败，请稍后重试。': 'Payment URL verification failed. Please try again later.',
    '付款表单无效。': 'Invalid payment form.',
    '付款表单格式无效。': 'Invalid payment form.',
    '付款表单校验失败。': 'Payment form verification failed.',
  };
  // Export the same dictionary for static regional rendering without a DOM dependency.
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = english;
    return;
  }
  const language = window.ClipKnifeSite.language;
  function translate(source, values = {}) {
    const key = source.replace(/\s+/g, ' ').trim();
    const template = language === 'en' && Object.hasOwn(english, key) ? english[key] : source;
    return template.replace(/\{(\w+)\}/g, (match, name) => Object.hasOwn(values, name) ? String(values[name]) : match);
  }
  const texts = [], attributes = [];
  const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (node.parentElement.closest('script, style, noscript, [data-site-switch]')) continue;
    const source = node.nodeValue;
    if (Object.hasOwn(english, source.replace(/\s+/g, ' ').trim())) texts.push({ node, source });
  }
  const names = ['aria-label', 'title', 'placeholder', 'content'];
  document.querySelectorAll(names.map(name => '[' + name + ']').join(',')).forEach(node => {
    if (node.closest('[data-site-switch]')) return;
    names.forEach(name => {
      const source = node.getAttribute(name);
      if (source && Object.hasOwn(english, source.replace(/\s+/g, ' ').trim())) attributes.push({ node, name, source });
    });
  });
  const policyLinks = [...document.querySelectorAll('[data-policy-link]')].map(node => ({ node, href: node.getAttribute('href') }));
  function applyLanguage() {
    document.documentElement.lang = language;
    texts.forEach(({ node, source }) => { node.nodeValue = language === 'zh-CN' ? source : source.replace(/\S[\s\S]*\S|\S/, () => translate(source)); });
    attributes.forEach(({ node, name, source }) => node.setAttribute(name, translate(source)));
    policyLinks.forEach(({ node, href }) => node.setAttribute('href', href.replace(/\/(?:en\/)?$/, language === 'en' ? '/en/' : '/')));
    document.dispatchEvent(new CustomEvent('clipknife:languagechange', { detail: { language } }));
  }
  window.ClipKnifePurchaseI18n = {
    translate,
    errorSource: error => error instanceof Error && Object.hasOwn(english, error.message) ? error.message : '请求未完成，请稍后重试。',
  };
  applyLanguage();
})();
