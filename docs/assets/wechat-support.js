(function () {
  'use strict';
  if (window.ClipKnifeSite?.edition === 'global' || document.documentElement.dataset.edition === 'global' ||
      /^(?:www\.)?clipknife\.net\.?$/i.test(window.location.hostname)) return;
  const assetUrl = document.currentScript.src;
  const qr = new URL('wechat.jpg', assetUrl).href;
  if (!document.querySelector('link[href$="/pricing.css"], link[href*="/pricing.css?"]')) {
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = new URL('pricing.css', assetUrl).href;
    document.head.append(stylesheet);
  }
  const launcher = document.createElement('a');
  launcher.className = 'wechat-launcher';
  launcher.href = qr;
  launcher.textContent = '微信客服';
  launcher.setAttribute('aria-label', '打开微信客服二维码');
  launcher.setAttribute('data-open-wechat', '');
  document.body.append(launcher);

  const dialog = document.createElement('dialog');
  if (typeof dialog.showModal !== 'function') return;
  dialog.className = 'wechat-dialog';
  dialog.setAttribute('aria-labelledby', 'wechat-support-title');
  dialog.innerHTML = '<div class="wechat-heading"><h2 id="wechat-support-title">添加官方客服微信</h2><button type="button" autofocus>关闭</button></div>' +
    '<p>用微信扫一扫，或保存二维码后在微信中识别。</p><a><img width="999" height="1272" alt="官网客服微信二维码"></a>';
  const image = dialog.querySelector('img');
  const fullImage = dialog.querySelector('a');
  fullImage.href = qr;
  fullImage.setAttribute('aria-label', '打开客服微信二维码原图');
  document.body.append(dialog);
  let opener;
  document.querySelectorAll('[data-open-wechat]').forEach(link => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      if (!image.hasAttribute('src')) image.src = qr;
      if (!dialog.open) dialog.showModal();
    });
  });
  dialog.querySelector('button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => opener?.focus({ preventScroll: true }));
})();
