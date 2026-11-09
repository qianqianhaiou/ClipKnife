(function () {
  'use strict';
  const host = document.querySelector('[data-demo-host]');
  const live = document.querySelector('[data-demo-live]');
  const start = document.querySelector('[data-demo-start]');
  const message = document.querySelector('[data-demo-message]');
  if (!host || !live || !start || !message) return;
  const wide = window.matchMedia('(min-width: 1024px)');
  let frame = null;
  let timeout = null;
  let ready = false;
  let inView = false;
  let observer;
  let failed = false;
  const translate = source => window.ClipKnifeHomeI18n ? window.ClipKnifeHomeI18n.translate(source) : source;
  const language = () => document.documentElement.lang === 'en' ? 'en' : 'zh-CN';

  function syncLanguage() {
    if (!frame) return;
    const target = window.location.protocol === 'file:' ? '*' : window.location.origin;
    frame.contentWindow?.postMessage({ type: 'clipknife-demo-language', language: language() }, target);
  }

  function updateLabels() {
    start.textContent = translate(failed ? '重新加载演示 →' : '开始体验 →');
    message.textContent = translate(failed ? '演示暂未加载成功，请重试，或展开独立体验页。'
      : frame && !ready ? '正在准备示例素材…' : '示例素材已准备好，点击即可操作');
    if (frame) frame.title = translate('素刀可交互示例：素材浏览、智能搜索与分组');
    document.querySelectorAll('a[href]').forEach(link => {
      const href = link.getAttribute('href');
      if (!href || !href.startsWith('demo/')) return;
      const url = new URL(href, window.location.href);
      url.searchParams.set('lang', language());
      link.setAttribute('href', 'demo/' + url.pathname.split('/demo/').pop() + url.search + url.hash);
    });
  }
  document.addEventListener('clipknife:languagechange', () => { updateLabels(); syncLanguage(); });
  updateLabels();

  function fail() {
    if (ready) return;
    if (frame) frame.remove();
    frame = null;
    start.disabled = false;
    failed = true;
    updateLabels();
    if (timeout) window.clearTimeout(timeout);
    timeout = null;
  }
  function load() {
    if (!wide.matches || frame) return;
    ready = false;
    failed = false;
    start.disabled = true;
    frame = document.createElement('iframe');
    updateLabels();
    frame.src = 'demo/index.html?embed=1&lang=' + language();
    frame.setAttribute('referrerpolicy', 'same-origin');
    frame.addEventListener('error', fail, { once: true });
    live.appendChild(frame);
    timeout = window.setTimeout(fail, 20000);
  }
  window.addEventListener('message', function (event) {
    const expectedOrigin = window.location.protocol === 'file:' ? 'null' : window.location.origin;
    if (!frame || event.origin !== expectedOrigin || event.source !== frame.contentWindow
      || !event.data || event.data.type !== 'clipknife-demo-ready') return;
    ready = true;
    syncLanguage();
    updateLabels();
    host.setAttribute('data-ready', 'true');
    start.disabled = false;
    if (timeout) window.clearTimeout(timeout);
    timeout = null;
  });
  start.addEventListener('click', load);
  wide.addEventListener('change', function () {
    if (wide.matches && inView) load();
    else if (!wide.matches) {
      if (timeout) window.clearTimeout(timeout);
      timeout = null;
      if (frame) frame.remove();
      frame = null;
      ready = false;
      failed = false;
      host.removeAttribute('data-ready');
      start.disabled = false;
      updateLabels();
    }
  });
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(function (entries) {
      inView = entries.some(function (entry) { return entry.isIntersecting; });
      if (inView) load();
    }, { rootMargin: '240px 0px' });
    observer.observe(host);
  }
  window.addEventListener('pagehide', function () {
    if (timeout) window.clearTimeout(timeout);
    timeout = null;
    if (observer) observer.disconnect();
  });
  window.addEventListener('pageshow', function (event) {
    if (!event.persisted) return;
    if (observer) observer.observe(host);
    if (frame && !ready) timeout = window.setTimeout(fail, 20000);
    syncLanguage();
    if (inView) load();
  });
})();
