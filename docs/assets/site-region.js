(function () {
  'use strict';

  // Published domains are authoritative; build metadata supports local previews.
  const hostname = (window.location.hostname || '').toLowerCase().replace(/\.$/, '');
  const configured = document.documentElement.getAttribute('data-edition');
  const international = hostname === 'clipknife.net' || hostname === 'www.clipknife.net';
  const domestic = hostname === 'clipknife.cn' || hostname === 'www.clipknife.cn';
  const edition = international ? 'global' : domestic ? 'cn' : configured === 'global' ? 'global' : 'cn';
  const language = edition === 'global' ? 'en' : 'zh-CN';
  const destination = edition === 'global'
    ? { href: 'https://clipknife.cn/?edition=cn', language: 'zh-CN', label: '国内站', title: 'Go to the 国内站' }
    : { href: 'https://clipknife.net/?edition=global', language: 'en', label: '国际站', title: '前往国际站' };

  window.ClipKnifeSite = Object.freeze({ edition, language });
  document.querySelectorAll('[data-cn-offer]').forEach(node => { node.hidden = edition !== 'cn'; });
  document.querySelectorAll('[data-site-switch]').forEach(link => {
    link.setAttribute('href', destination.href);
    link.setAttribute('hreflang', destination.language);
    link.setAttribute('aria-label', destination.title);
    link.textContent = destination.label;
  });
})();
