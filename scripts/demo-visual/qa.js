(function () {
  'use strict';
  const scenario = new URLSearchParams(location.search).get('qa');
  if (scenario.endsWith('-en') || scenario.startsWith('language-') || scenario === 'home-demo-language') document.documentElement.dataset.edition = 'global';
  else if (scenario === 'site-switch-cn') document.documentElement.dataset.edition = 'cn';
  if (scenario === 'home-demo-language') Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Local QA language storage denial', 'SecurityError'); } });
  const errors = [];
  const interactions = [];
  const layoutMetrics = {};
  if (scenario === 'storage-denied') {
    Object.defineProperty(window, 'sessionStorage', { get() { throw new DOMException('Local QA storage denial', 'SecurityError'); } });
  }
  if (scenario === 'corrupt-session') sessionStorage.setItem('clipknife:website-demo:v1', '{broken');
  window.addEventListener('error', event => { if (event.message) errors.push(event.message); });
  window.addEventListener('unhandledrejection', event => errors.push(String(event.reason)));
  const originalError = console.error;
  console.error = function (...args) { errors.push(args.map(String).join(' ')); originalError.apply(console, args); };
  const pause = (ms = 100) => new Promise(resolve => setTimeout(resolve, ms));
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  // The WeChat dialog assigns its QR image source when the visitor opens it.
  const imagesToCheck = () => $$('img').filter(img =>
    img.hasAttribute('src') || img.hasAttribute('srcset') || !img.closest('dialog:not([open])'));
  const check = (name, passed) => { interactions.push({ name, passed: Boolean(passed) }); if (!passed) throw new Error(name); };
  async function until(test, description, timeout = 12000) {
    const end = Date.now() + timeout;
    while (Date.now() < end) { if (test()) return; await pause(50); }
    throw new Error('Timeout: ' + description);
  }
  async function click(selector, root = document) {
    const node = $(selector, root);
    if (!node) throw new Error('Missing control: ' + selector);
    node.focus(); node.click(); await pause(); return node;
  }
  async function textInput(selector, value, root = document) {
    const node = $(selector, root);
    if (!node) throw new Error('Missing input: ' + selector);
    node.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(node, value);
    node.dispatchEvent(new Event('input', { bubbles: true })); await pause();
  }
  async function key(key, target = document.activeElement, extra = {}) {
    target.dispatchEvent(new KeyboardEvent('keydown', { key, code: key, bubbles: true, cancelable: true, ...extra }));
    await pause(220);
  }
  async function search(query) {
    if (!$('.search-command')) await click('.desktop-nav-link:nth-child(2)');
    await textInput('.search-command input', query);
    await click('.search-submit');
    await until(() => $('.gallery-scroll[aria-busy="false"]'), 'search settled');
  }
  const state = () => JSON.parse(sessionStorage.getItem('clipknife:website-demo:v1'));

  async function run() {
    if (scenario.startsWith('site-switch-')) {
      await until(() => window.ClipKnifeSite && $$('link[rel="stylesheet"]').every(link => link.sheet), 'site navigation ready');
      await document.fonts.ready;
      const english = scenario.endsWith('-en');
      const expected = english ? 'https://clipknife.cn/?edition=cn' : 'https://clipknife.net/?edition=global';
      const links = $$('[data-site-switch]');
      check('site language matches the region', document.documentElement.lang === (english ? 'en' : 'zh-CN'));
      check('desktop and mobile use real cross-site anchors', links.length === 2 && links.every(link => link.tagName === 'A' && link.href === expected));
      check('language buttons are removed', !document.querySelector('[data-home-language], [data-purchase-language]'));
      const visible = links.filter(link => link.getClientRects().length);
      check('one site link is visible at this viewport', visible.length === 1);
      const link = visible[0], box = link.getBoundingClientRect();
      check('site label fits its target', link.scrollWidth <= link.clientWidth + 1 && box.height >= 44 && box.left >= 0 && box.right <= innerWidth);
      check('site link has no toggle semantics', !link.hasAttribute('aria-pressed') && Boolean(link.getAttribute('aria-label')));
      link.focus(); check('site link accepts keyboard focus', document.activeElement === link); link.blur();
      const children = [...$('.site-header > nav').children].filter(node => node.getClientRects().length).map(node => node.getBoundingClientRect());
      check('header groups do not overlap', children.every((rect, index) => index === 0 || rect.left >= children[index - 1].right - 1));
      window.dispatchEvent(new StorageEvent('storage', { key: 'clipknife-home-language', newValue: english ? 'zh-CN' : 'en' }));
      check('old preferences cannot change the site language', document.documentElement.lang === (english ? 'en' : 'zh-CN'));
      check('page has no horizontal overflow', document.documentElement.scrollWidth <= innerWidth + 1);
      await pause(350);
      return;
    }
    if (scenario.startsWith('layout-')) {
      document.documentElement.style.scrollBehavior = 'auto';
      await until(() => $$('link[rel="stylesheet"]').every(link => link.sheet) && window.ClipKnifeHomeI18n, 'homepage styles and language controls');
      const language = scenario.endsWith('-en') ? 'en' : 'zh-CN';
      check('requested site language is active', document.documentElement.lang === language);
      await document.fonts.ready;
      await pause(1000);
      const viewport = document.documentElement.clientWidth;
      const expectedWidth = Math.min(1440, viewport - (innerWidth <= 767 ? 40 : 48));
      const shells = $$('.home-shell, .home-section > .max-w-7xl, .site-header > nav, footer > div');
      layoutMetrics.shells = shells.map(node => {
        const box = node.getBoundingClientRect(), style = getComputedStyle(node);
        return { tag: node.tagName, width: box.width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight), left: box.left + parseFloat(style.paddingLeft) };
      });
      const guides = $('.hero-guide-links'), actions = $('.hero-actions');
      layoutMetrics.expectedWidth = expectedWidth;
      layoutMetrics.guideActionGap = actions.getBoundingClientRect().top - guides.getBoundingClientRect().bottom;
      layoutMetrics.linkHeights = $$('a', guides).map(node => node.getBoundingClientRect().height);
      check('homepage sections share the requested content width', layoutMetrics.shells.length >= 10 && layoutMetrics.shells.every(box => Math.abs(box.width - expectedWidth) <= 1));
      check('header, hero, sections and footer share the same alignment', layoutMetrics.shells.every(box => Math.abs(box.left - (viewport - expectedWidth) / 2) <= 1));
      check('helper links have space before the primary actions', layoutMetrics.guideActionGap >= 20);
      check('helper links have usable targets and uncut labels', $$('a', guides).every(node => node.getBoundingClientRect().height >= 32 && node.scrollWidth <= node.clientWidth + 1));
      check('primary actions stay visible in the first viewport', actions.getBoundingClientRect().bottom < innerHeight);
      for (const link of $$('a', guides)) { link.focus({ preventScroll: true }); check('helper link accepts keyboard focus', document.activeElement === link); }
      document.activeElement.blur();
      const images = $$('.hero-visual img');
      await until(() => images.every(img => img.complete && img.naturalWidth > 0), 'hero images ready');
      check('header controls fit without overlapping', (() => {
        const nav = $('.site-header > nav');
        const children = [...nav.children].filter(node => node.getClientRects().length).map(node => node.getBoundingClientRect());
        return children.every((box, index) => index === 0 || box.left >= children[index - 1].right - 1);
      })());
      window.scrollTo({ top: scenario.includes('footer') ? document.documentElement.scrollHeight - innerHeight : 0, behavior: 'instant' });
      await pause(250);
      return;
    }
    if (scenario.startsWith('geo-')) {
      document.documentElement.style.scrollBehavior = 'auto';
      await until(() => $$('link[rel="stylesheet"]').every(link => link.sheet), 'local stylesheets loaded');
      check('exactly one visible main heading', $$('h1').length === 1 && $('h1').getBoundingClientRect().height > 0);
      if ($('[data-doc-src]')) {
        check('document is already statically rendered', $('[data-doc-src]').dataset.docPrerendered === 'true');
        check('descriptive SEO title survives enhancement', document.title === $('meta[property="og:title"]').content);
        const link = $('#docToc a');
        if (link) {
          link.click(); await pause(150);
          check('directory anchor reaches its section', Boolean(document.getElementById(decodeURIComponent(location.hash.slice(1)))));
          history.replaceState(null, '', location.pathname + location.search);
        }
      }
      if (scenario === 'geo-home-en') {
        await until(() => window.ClipKnifeHomeI18n, 'language module');
        check('international site uses English', document.documentElement.lang === 'en');
        check('international hero shows its USD price', $('.hero-pricing').innerText.includes('USD 20.00'));
        check('international offer uses USD', JSON.parse($('script[type="application/ld+json"]').textContent).offers.priceCurrency === 'USD');
      }
      const images = imagesToCheck().filter(img => !img.closest('[hidden], .hidden'));
      images.forEach(img => { img.loading = 'eager'; });
      await until(() => images.every(img => img.complete), 'visible document images settle');
      check('visible document images load', images.every(img => img.naturalWidth > 0));
      check('images reserve layout space', images.every(img => img.hasAttribute('width') && img.hasAttribute('height')));
      check('all runtime rendering resources are local', performance.getEntriesByType('resource').filter(entry => /\.(?:js|css)(?:\?|$)/.test(entry.name)).every(entry => new URL(entry.name).origin === location.origin));
      const focus = $('.skip-link') || $('main a');
      if (focus) { focus.focus(); check('keyboard target accepts focus', document.activeElement === focus); focus.blur(); }
      const lastScroll = Math.max(0, document.documentElement.scrollHeight - innerHeight);
      let captureTop = scenario === 'geo-bottom' ? lastScroll : 0;
      if (scenario.startsWith('geo-toolbox')) {
        const list = $('#creation .home-toolbox-details');
        const links = $$('dt a', list);
        check('tool names and descriptions fit their columns', links.length > 0 &&
          $$('dt, dd', list).every(node => node.scrollWidth <= node.clientWidth + 1));
        check('tool guide links accept keyboard focus', links.every(link => {
          link.focus({ preventScroll: true });
          return document.activeElement === link;
        }));
        document.activeElement.blur();
        const bounds = $('#creation').getBoundingClientRect();
        const offset = scenario.includes('-end') ? bounds.bottom - innerHeight : bounds.top - 80;
        captureTop = Math.max(0, Math.min(lastScroll, Math.round(scrollY + offset)));
      }
      if (scenario === 'geo-index-entry') {
        const links = $('.comparison-footnotes .comparison-links');
        check('homepage links to the in-place indexing article', Boolean($('a[href="blog/index-without-moving-files/"]', links)));
        links.scrollIntoView({ block: 'center', behavior: 'instant' });
        captureTop = scrollY;
        check('all comparison links fit the viewport', $$('a', links).every(link => {
          const bounds = link.getBoundingClientRect();
          return bounds.left >= 0 && bounds.right <= document.documentElement.clientWidth + 1;
        }));
      }
      const tableSelector = { 'geo-selection': '.doc-content table', 'geo-indexing': '.doc-content table:nth-of-type(2)' }[scenario];
      if (tableSelector || scenario === 'geo-shot') {
        const target = $(tableSelector || '#blue-truck');
        check('requested guide section exists', Boolean(target));
        check('page fits the viewport', document.documentElement.scrollWidth <= innerWidth + 1);
        if (tableSelector) {
          target.focus();
          check('comparison table can be focused and scrolled independently', document.activeElement === target &&
            (target.scrollWidth <= target.clientWidth || getComputedStyle(target).overflowX === 'auto'));
          if (innerWidth <= 640 && target.scrollWidth > target.clientWidth) {
            const name = target.querySelector('tbody td');
            const start = name.getBoundingClientRect().left;
            target.scrollLeft = target.scrollWidth;
            check('tool names stay visible beside the last column', target.scrollLeft > 0 &&
              Math.abs(name.getBoundingClientRect().left - start) <= 2);
            target.scrollLeft = 0;
          }
          target.blur();
          captureTop = Math.max(0, Math.min(lastScroll, Math.round(scrollY + target.getBoundingClientRect().top - 80)));
        } else {
          target.scrollIntoView({ block: 'start', behavior: 'instant' });
          check('linked shot heading clears the document header',
            target.getBoundingClientRect().top >= $('.doc-header').getBoundingClientRect().bottom);
          captureTop = scrollY;
        }
      }
      window.scrollTo({ top: captureTop, behavior: 'instant' });
      await until(() => Math.abs(scrollY - captureTop) <= 1, 'capture scroll position settles');
      await pause(350);
      return;
    }
    if (scenario === 'purchase-button' || scenario === 'purchase-button-en') {
      await until(() => window.ClipKnifeHomeI18n && $$('link[rel="stylesheet"]').every(link => link.sheet), 'homepage styles ready');
      await document.fonts.ready;
      const button = $('.home-pricing-actions a[href="purchase/"]');
      const download = $('.home-pricing-actions a[href="#download"]');
      const domestic = scenario === 'purchase-button';
      check('purchase link has the expected destination and label', button?.origin === location.origin && button.pathname === '/purchase/' && button.textContent.trim() === (domestic ? '购买买断授权' : 'Buy a perpetual license'));
      const style = getComputedStyle(button);
      check('purchase button has a transparent fill', style.backgroundColor === 'rgba(0, 0, 0, 0)');
      check('only the domestic purchase button has a visible border', style.borderTopStyle === 'solid' && style.borderTopWidth === '1px' && style.borderTopColor === (domestic ? 'rgb(249, 81, 6)' : 'rgba(0, 0, 0, 0)'));
      const height = button.getBoundingClientRect().height;
      check('purchase and download targets have the same accessible height', height >= 44 && height === download.getBoundingClientRect().height);
      button.focus({ preventScroll: true });
      check('purchase button has a visible keyboard focus ring', document.activeElement === button && style.outlineStyle === 'solid' && parseFloat(style.outlineWidth) >= 2);
      button.blur();
      $('#pricing').scrollIntoView({ block: 'start', behavior: 'instant' });
      await pause(300);
      return;
    }
    if (scenario.startsWith('pricing-')) {
      await until(() => window.ClipKnifeHomeI18n, 'homepage language controls');
      const english = scenario.endsWith('-en');
      const language = english ? 'en' : 'zh-CN';
      check('requested site language is active', document.documentElement.lang === language);
      await pause();
      const amount = english ? 'USD 20.00' : '49 元';
      const sections = ['.hero-pricing', '.home-pricing-cost', '.home-release-note'].map(selector => $(selector));
      check('all purchase prices are visible for this edition', sections.every(section => section.innerText.includes(amount)));
      for (const section of sections) {
        if (english) {
          check('international price has no domestic promotion', !/limited-time offer|CNY 99/i.test(section.innerText));
        } else {
          check('domestic offer is labeled and shows both prices', /限时优惠/.test(section.innerText) && /原价\s*99 元/.test(section.innerText));
          const original = $('.offer-original s', section);
          check('only the regular amount is crossed out', original?.textContent === '99 元' && getComputedStyle(original).textDecorationLine.includes('line-through'));
        }
      }
      const schema = JSON.parse($('script[type="application/ld+json"]').textContent);
      check('published offer matches the displayed price', schema.offers.price === (english ? '20.00' : '49.00') && schema.offers.priceCurrency === (english ? 'USD' : 'CNY'));
      await click('.hero-pricing a[href="#pricing"]');
      await until(() => {
        const pricingTop = $('#pricing').getBoundingClientRect().top;
        const headerBottom = $('.site-header').getBoundingClientRect().bottom;
        return pricingTop >= headerBottom && pricingTop <= headerBottom + 32;
      }, 'hero pricing link reaches its section below the fixed header');
      await click('#pricing a[href="#download"]');
      await until(() => {
        const downloadTop = $('#download').getBoundingClientRect().top;
        return downloadTop >= 60 && downloadTop < innerHeight;
      }, 'pricing download link reaches existing downloads');
      await click('#faq details:first-child summary');
      check('pricing FAQ expands with the matching price', $('#faq details:first-child').open && $('#faq details:first-child').textContent.includes(amount));
      const cost = $('.home-pricing-cost').getBoundingClientRect();
      const trial = $('.home-pricing-trial').getBoundingClientRect();
      check('pricing columns adapt to the viewport', innerWidth <= 767 ? trial.top >= cost.bottom : trial.left >= cost.right);
      check('pricing text fits its containers', $$('.hero-pricing, .home-pricing-panel, .home-pricing-price, .home-pricing-description, .home-pricing-actions, .home-release-note').every(node => node.scrollWidth <= node.clientWidth + 1));
      document.activeElement.blur();
      const target = scenario.includes('-download-') ? $('#download') : $('#pricing');
      const top = scenario.includes('-hero-') ? 0 : target.getBoundingClientRect().top + scrollY - 84;
      scrollTo({ top, behavior: 'instant' });
      await pause(300);
      return;
    }

    if (scenario === 'home-demo-language') {
      check('international homepage uses English', document.documentElement.lang === 'en');
      $('#demo').scrollIntoView({ block: 'start' });
      await until(() => $('[data-demo-host][data-ready="true"]'), 'English embedded ready');
      const frame = $('[data-demo-live] iframe'), inside = frame.contentDocument;
      const saved = () => frame.contentWindow.sessionStorage.getItem('clipknife:website-demo:v1');
      check('English parent initializes the demo without localStorage', inside.documentElement.lang === 'en' && $('.desktop-nav', inside).textContent.includes('Smart search'));
      check('standalone link carries language', $$('a[href^="demo/"]').every(link => new URL(link.href).searchParams.get('lang') === 'en'));
      await click('[data-asset="coast-film"] .preview-button', inside);
      await until(() => $('.video-preview', inside)?.dataset.playing === 'true', 'English embedded playback');
      await click('.playback-toggle', inside);
      const progress = $('.video-progress', inside), position = progress.value, session = saved();
      window.dispatchEvent(new StorageEvent('storage', { key: 'clipknife-home-language', newValue: 'zh-CN' }));
      frame.contentWindow.dispatchEvent(new frame.contentWindow.StorageEvent('storage', { key: 'clipknife-home-language', newValue: 'zh-CN' }));
      await pause();
      check('old preference events cannot switch the embedded language', inside.documentElement.lang === 'en');
      check('old preference events retain iframe, document, player and playhead', $('[data-demo-live] iframe') === frame && frame.contentDocument === inside && $('.video-progress', inside) === progress && progress.value === position);
      check('old preference events preserve session and pause state', saved() === session && $('.video-preview', inside).dataset.playing === 'false');
      check('English player has no untranslated visible copy', !/\p{Script=Han}/u.test(inside.body.innerText));
      check('embedded English footer stays reachable', $('.preview-footer', inside).getBoundingClientRect().bottom <= frame.clientHeight + 1);
      check('embedded page does not overflow horizontally', inside.documentElement.scrollWidth <= frame.clientWidth + 1);
      return;
    }
    if (scenario === 'language-mobile') {
      await pause(500);
      check('English mobile fallback remains lightweight', !$('.demo-app') && !performance.getEntriesByType('resource').some(entry => /\/main\.js/.test(entry.name)));
      check('mobile title, copy and alternative text are English', document.documentElement.lang === 'en' && !/\p{Script=Han}/u.test(document.title + document.body.innerText + $('.fallback-visual img').alt));
      return;
    }
    if (scenario === 'language-error') {
      await until(() => document.documentElement.dataset.demoError === 'true', 'English module failure');
      check('English failure is actionable', $('.fallback-loading').textContent.includes('could not load') && !$('.fallback-retry').hidden && $('.fallback-retry').textContent === 'Reload demo');
      check('English retry stays in viewport', $('.fallback-retry').getBoundingClientRect().bottom <= innerHeight);
      const expected = errors.filter(error => error.includes('Demo module failed to load'));
      check('English failure path observed', expected.length === 1);
      errors.splice(errors.indexOf(expected[0]), 1);
      return;
    }
    if (scenario.startsWith('compare-') || scenario.startsWith('home-compare')) {
      const isHome = scenario.startsWith('home-compare');
      await until(() => $('.compare-table-scroll'), 'comparison content');
      await document.fonts.ready;
      const region = $('.compare-table-scroll');
      const table = $('table', region);
      const section = isHome ? $('#compare') : $('#capabilities');
      check('comparison table exposes a caption and scoped headers', Boolean($('caption', table)) && $$('th', table).every(th => th.hasAttribute('scope')));
      check('comparison is keyboard focusable', region.tabIndex === 0 && region.getAttribute('role') === 'region');
      check('complete comparison rows are present', $$('tbody tr', table).length === (isHome ? 3 : 9));
      check('table region fits the viewport', region.getBoundingClientRect().width <= innerWidth);
      if (innerWidth < 600) check('first product is readable beside the fixed label', $('tbody tr', table).children[1].getBoundingClientRect().right <= region.getBoundingClientRect().right + 2);
      check('local references resolve', $$('a[href^="#source-"]').every(link => document.getElementById(link.hash.slice(1))));
      if (scenario.endsWith('-long')) {
        $('tbody td', table).append(' 这是一段用于检查窄窗口换行的较长中文补充说明，原文件与索引的使用条件应始终完整可读。'.repeat(6));
        await pause();
        check('long text remains inside its cell', $('tbody td', table).scrollWidth <= $('tbody td', table).clientWidth + 1);
      }
      region.focus({ preventScroll:true });
      check('table focus has a visible outline', document.activeElement === region && getComputedStyle(region).outlineStyle !== 'none');
      if (region.scrollWidth > region.clientWidth) {
        const first = $('tbody th', table);
        const initialLeft = first.getBoundingClientRect().left;
        region.scrollLeft = region.scrollWidth;
        await pause();
        check('wide table can scroll independently', region.scrollLeft > 0);
        check('dimension column stays in place', Math.abs(first.getBoundingClientRect().left - initialLeft) < 2);
        check('last product column is reachable', $('tbody tr', table).lastElementChild.getBoundingClientRect().right <= region.getBoundingClientRect().right + 2);
        region.scrollLeft = 0;
      }
      region.blur();
      if (isHome) {
        await until(() => $('[data-comparison-scene][data-enhanced="true"]'), 'comparison scene controls');
        const scene = $('[data-comparison-scene]');
        const cards = $$('[data-compare-result]', scene);
        await Promise.all($$('img', scene).map(async img => { img.loading = 'eager'; await img.decode(); }));
        check('five advantages follow the selected design', $$('.comparison-benefits li').length === 5);
        check('product rows compare all five capabilities', $$('tbody tr', table).every(row => $$('td', row).length === 5));
        check('competition labels use the approved wording', !/未确认|待确认/.test(section.textContent) && section.textContent.includes('官网未提及'));
        if (innerWidth >= 1200) {
          const list = $('.comparison-benefits').getBoundingClientRect();
          const panel = scene.getBoundingClientRect();
          check('scene and benefits share the same row and height', Math.abs(list.top - panel.top) < 2 && Math.abs(list.height - panel.height) < 2 && list.left > panel.right);
          check('scene keeps the approved visual proportion', panel.width / list.width > 1.7 && panel.width / list.width < 1.85);
        }
        if (scenario === 'home-compare-interactions') {
          await textInput('[data-compare-query]', '海浪');
          await click('.comparison-search-submit');
          check('sample search filters to the matching picture', cards[0].hidden && !cards[1].hidden);
          await textInput('[data-compare-query]', '不存在的示例');
          await click('.comparison-search-submit');
          check('unknown sample search shows an honest empty state', !$('[data-compare-empty]').hidden && $('[data-compare-selection]').hidden);
          await click('[data-compare-clear]');
          check('clearing restores both sample pictures', cards.every(card => !card.hidden) && !$('[data-compare-selection]').hidden);
          await click('[data-compare-result="traveler"]');
          check('picture selection updates the clip range', $('[data-compare-range]').textContent === '00:10 — 00:18');
          await key('ArrowRight', cards[0]);
          check('keyboard selection moves focus and range together', document.activeElement === cards[1] && $('[data-compare-range]').textContent === '00:18 — 00:26');
          const audio = $('[data-compare-audio]');
          audio.muted = true;
          await click('[data-compare-play]');
          await until(() => $('[data-compare-player]').dataset.state === 'playing', 'local sample audio playback');
          check('sample audio starts only after a play action', !audio.paused);
          await click('[data-compare-play]');
          check('sample audio can be paused', audio.paused && $('[data-compare-play]').getAttribute('aria-pressed') === 'false');
          await textInput('[data-compare-query]', '海边日落，人物沿着海岸行走');
          await click('.comparison-search-submit');
        }
        check('homepage offers content search and detailed comparisons', Boolean($('a[href="demo/"]', section)) && Boolean($('a[href="compare/eagle/"]', section)) && Boolean($('a[href="compare/billfish/"]', section)));
        const menuVisible = getComputedStyle($('#menuBtn')).display !== 'none';
        if (menuVisible) {
          await click('#menuBtn');
          check('compact navigation exposes comparison link', !$('#mobileMenu').classList.contains('hidden') && Boolean($('#mobileMenu a[href="#compare"]')));
          await click('#mobileMenu a[href="#compare"]');
          check('choosing comparison closes the compact menu', $('#mobileMenu').classList.contains('hidden'));
        } else {
          const header = $('.site-header nav');
          const children = [...header.children].filter(el => getComputedStyle(el).display !== 'none');
          check('desktop navigation items do not overlap', children.every((el, i) => i === 0 || children[i - 1].getBoundingClientRect().right <= el.getBoundingClientRect().left + 1));
          check('desktop navigation fits with breathing room', children.every((el, i) => el.getBoundingClientRect().right <= innerWidth - 16 && (i === 0 || el.getBoundingClientRect().left - children[i - 1].getBoundingClientRect().right >= 16)));
        }
      } else {
        check('article is present without a runtime renderer', !$$('script').some(script => script.type !== 'application/ld+json' && !script.src.endsWith('/__demo-qa.js')));
        check('both conversion links are available', Boolean($('a[href="../../demo/"]')) && Boolean($('a[href="../../#download"]')));
        const figure = $('.compare-hero figure');
        const img = $('img', figure);
        await until(() => img.complete && img.naturalWidth > 0, 'real product screenshot');
        check('product image preserves its aspect ratio', Math.abs(img.width / img.height - 1440 / 900) < 0.02);
        if (scenario === 'compare-faq') {
          const summary = $('.compare-faq summary');
          summary.focus(); summary.click(); await pause();
          check('native FAQ disclosure opens', summary.parentElement.open);
          summary.click(); await pause();
          check('native FAQ disclosure closes', !summary.parentElement.open);
          check('closed FAQ answers are hidden', $$('.compare-faq details').every(detail => $('p', detail).getClientRects().length === 0));
          check('closed FAQ summaries stay inside their rows', $$('.compare-faq details').every(detail => $('summary', detail).getBoundingClientRect().bottom <= detail.getBoundingClientRect().bottom + 1));
          summary.click(); await pause();
          check('open FAQ answer follows its summary', $('p', summary.parentElement).getBoundingClientRect().top >= summary.getBoundingClientRect().bottom);
        }
        if (scenario === 'compare-sources') {
          const sourceLink = $('a[href^="#source-"]');
          sourceLink.click(); await pause();
          check('source link navigates to the intended note', location.hash === sourceLink.hash && Boolean(document.getElementById(location.hash.slice(1))));
        }
      }
      if (scenario.endsWith('-reduced')) {
        check('reduced motion preference is honored', matchMedia('(prefers-reduced-motion: reduce)').matches);
        check('comparison content is not animated', getComputedStyle(table).animationName === 'none');
      }
      let target = section;
      if (scenario === 'home-compare-end') target = $('.comparison-footnotes', section);
      if (scenario === 'home-compare-matrix') target = region;
      if (scenario === 'home-compare-benefits') target = $('.comparison-benefits', section);
      if (scenario === 'compare-overview' || scenario === 'compare-reduced') target = $('.compare-hero');
      if (scenario === 'compare-faq') target = $('.compare-faq');
      if (scenario === 'compare-workflow') target = $('#scenarios');
      if (scenario === 'compare-conditions') target = $('#conditions');
      if (scenario === 'compare-sources') target = $('#sources');
      const scrollToTarget = () => window.scrollTo({ top: scenario === 'compare-overview' || scenario === 'compare-reduced' ? 0 : target.getBoundingClientRect().top + scrollY - (isHome ? (target === section ? 64 : 84) : 24), behavior:'instant' });
      scrollToTarget();
      document.activeElement?.blur();
      await pause(700);
      // Earlier lazy images can settle while the compact navigation scrolls.
      scrollToTarget();
      await pause(150);
      if (isHome && target !== section) check('capture target clears the fixed header', target.getBoundingClientRect().top >= 64);
      if (isHome) {
        const icons = $$('.comparison-icon', section).filter(icon => icon.getClientRects().length > 0 && getComputedStyle(icon).display !== 'none');
        check('comparison icons have rendered geometry', icons.length >= 20 && icons.every(icon => {
          const bounds = icon.getBBox();
          return bounds.width > 0 && bounds.height > 0;
        }));
      }
      return;
    }
    if (scenario === 'homepage-scroll') {
      document.documentElement.style.scrollBehavior = 'auto';
      await document.fonts.ready;
      const reveals = $$('.home-section .reveal');
      const previous = new Map();
      const drops = new Set();
      const replayed = new Set();
      const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
      function sample(repeat) {
        reveals.forEach(node => {
          const bounds = node.getBoundingClientRect();
          const visible = bounds.top < innerHeight && bounds.bottom > 64;
          const opacity = Number(getComputedStyle(node).opacity);
          const last = previous.get(node);
          if (visible && last?.visible && opacity < last.opacity - .02) drops.add(node);
          if (repeat && visible && opacity < .99) replayed.add(node);
          previous.set(node, { visible, opacity });
        });
      }
      async function scrollThrough(repeat) {
        const end = document.documentElement.scrollHeight - innerHeight;
        for (let top = 0; top < end + 80; top += 80) {
          window.scrollTo({ top, behavior: 'instant' });
          await frame(); sample(repeat);
          await frame(); sample(repeat);
        }
        await pause(550);
      }
      await scrollThrough(false);
      check('visible sections never fade back out while scrolling (' + drops.size + ' regressions)', drops.size === 0);
      check('every section remains readable after its first entrance', reveals.every(node => getComputedStyle(node).opacity === '1'));
      await scrollThrough(true);
      check('scrolling back and down does not replay entrances', replayed.size === 0);
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        check('reduced motion keeps sections static', reveals.every(node => getComputedStyle(node).transform === 'none' && getComputedStyle(node).transitionDuration === '0s'));
      }
      $('#features').scrollIntoView({ block: 'start', behavior: 'instant' });
      await pause(200);
      return;
    }
    if (scenario === 'home-demo-transition') {
      const host = $('[data-demo-host]');
      const poster = $('.site-demo-poster');
      const live = $('[data-demo-live]');
      const coverage = [];
      const deadline = performance.now() + 12000;
      do {
        await new Promise(resolve => requestAnimationFrame(resolve));
        const posterStyle = getComputedStyle(poster);
        const liveOpacity = Number(getComputedStyle(live).opacity);
        const posterOpacity = posterStyle.display === 'none' || posterStyle.visibility === 'hidden' ? 0 : Number(posterStyle.opacity);
        coverage.push(liveOpacity + (1 - liveOpacity) * posterOpacity);
        if (host.dataset.ready === 'true' && liveOpacity === 1) break;
      } while (performance.now() < deadline);
      check('demo becomes ready during the handoff', host.dataset.ready === 'true' && getComputedStyle(live).opacity === '1');
      check('poster or live demo covers every handoff frame (minimum ' + Math.min(...coverage).toFixed(2) + ')', coverage.every(value => value >= .99));
      await pause(300);
      check('completed handoff hides the inactive poster', getComputedStyle(poster).visibility === 'hidden');
      $('#demo').scrollIntoView({ block: 'start', behavior: 'instant' });
      return;
    }
    if (scenario.startsWith('homepage-')) {
      await until(() => $('.home-page'), 'homepage content');
      // Capture a stable section after exercising focus, independently of smooth scrolling.
      document.documentElement.style.scrollBehavior = 'auto';
      check('creative assistant section is removed', !$('#assistantTitle') && !$('#creationTitle'));
      const screenshots = $$('img[src^="assets/screenshots/"]');
      check('four current interface screenshots', screenshots.length === 4);
      await Promise.all(screenshots.map(async image => { image.loading = 'eager'; await image.decode(); }));
      check('screenshots have full source dimensions', screenshots.every(image => image.naturalWidth === Number(image.getAttribute('width')) && image.naturalHeight === Number(image.getAttribute('height'))));
      check('homepage anchors resolve', $$('a[href^="#"]').every(link => link.hash === '' || link.hash === '#' || document.getElementById(link.hash.slice(1))));
      check('original-image links resolve to the displayed images', $$('.screenshot-link').every(link => link.href === $('img', link).src));
      if (getComputedStyle($('#menuBtn')).display !== 'none') {
        await click('#menuBtn');
        check('mobile navigation opens', $('#menuBtn').getAttribute('aria-expanded') === 'true' && getComputedStyle($('#mobileMenu')).display !== 'none');
        await key('Escape', $('#menuBtn'));
        check('mobile navigation closes on Escape', $('#menuBtn').getAttribute('aria-expanded') === 'false');
      }
      await until(() => $('[data-hero-reel][data-enhanced]'), 'hero scene controls');
      await Promise.all($$('[data-hero-photo] img').map(image => image.decode()));
      check('hero uses three local sample images', $$('[data-hero-photo] img').length === 3 && $$('[data-hero-photo] img').every(image => image.naturalWidth === 1280 && image.naturalHeight === 720));
      await click('[data-hero-scene][aria-controls="heroStreet"]');
      check('scene selection brings the matching photo forward', $('#heroStreet').dataset.position === 'front' && $('[data-hero-description]').textContent.includes('雨后'));
      await key('ArrowRight');
      check('scene arrow navigation changes photo and focus', document.activeElement.getAttribute('aria-controls') === 'heroForest' && $('#heroForest').dataset.position === 'front');
      await key('Home');
      check('scene Home key restores the first sample', $('#heroSunset').dataset.position === 'front' && $$('[data-hero-scene][aria-pressed="true"]').length === 1);
      await until(() => $('[data-home-showcase][data-enhanced]'), 'screenshot tabs');
      check('search panel is the initial selection', !$('#searchPanel').hidden && $('#storyboardPanel').hidden && $('#searchTab').getAttribute('aria-selected') === 'true');
      await click('#storyboardTab');
      check('click selects the storyboard panel', $('#searchPanel').hidden && !$('#storyboardPanel').hidden && $('#storyboardTab').tabIndex === 0);
      await key('ArrowLeft', $('#storyboardTab'));
      check('arrow key selects search and moves focus', document.activeElement === $('#searchTab') && !$('#searchPanel').hidden && $('#storyboardPanel').hidden);
      await key('End', $('#searchTab'));
      check('End selects the last screenshot', document.activeElement === $('#storyboardTab') && !$('#storyboardPanel').hidden);
      await key('Home', $('#storyboardTab'));
      check('Home restores the first screenshot', document.activeElement === $('#searchTab') && !$('#searchPanel').hidden);
      if (scenario === 'homepage-scene') await click('[data-hero-scene][aria-controls="heroStreet"]');
      if (scenario === 'homepage-video') await click('#storyboardTab');
      if (scenario === 'homepage-reduced') {
        check('reduced-motion preference applied', matchMedia('(prefers-reduced-motion: reduce)').matches);
        check('hero and screenshot animations are disabled', ['.hero-copy', '.hero-visual', '.site-demo', '#searchPanel'].every(selector => getComputedStyle($(selector)).animationName === 'none'));
      }
      if (scenario === 'homepage-download' || scenario === 'homepage-modal') {
        await click('#otherDownloadBtn');
        check('offline download dialog opens', !$('#downloadModal').classList.contains('hidden') && document.body.style.overflow === 'hidden');
        await key('Escape');
        await pause(250);
        check('Escape closes the dialog and restores scrolling', $('#downloadModal').classList.contains('hidden') && document.body.style.overflow === '');
      }
      if (scenario === 'homepage-faq') {
        await click('.faq-item summary');
        check('FAQ answer can be expanded', $('.faq-item').open);
      }
      const target = {
        'homepage-top': '.home-hero',
        'homepage-scene': '.home-hero',
        'homepage-reduced': '.home-hero',
        'homepage-faq': '#faq',
        'homepage-values': '.home-values',
        'homepage-workflow': '#workflow',
        'homepage-search': '.home-showcase',
        'homepage-video': '.home-showcase',
        'homepage-tools': '#creation',
        'homepage-download': '#download',
        'homepage-modal': '#download'
      }[scenario];
      if (!target) throw new Error('Unknown homepage screenshot scenario: ' + scenario);
      const top = ['homepage-top', 'homepage-reduced', 'homepage-scene'].includes(scenario) ? 0 : $(target).getBoundingClientRect().top + scrollY - 84;
      window.scrollTo({ top, behavior: 'instant' });
      document.activeElement?.blur();
      await pause(650);
      if (!['homepage-top', 'homepage-reduced', 'homepage-scene'].includes(scenario)) {
        window.scrollTo({ top: $(target).getBoundingClientRect().top + scrollY - 84, behavior: 'instant' });
        await pause(200);
        check('captured section begins below the fixed header', Math.abs($(target).getBoundingClientRect().top - 84) < 3 || scrollY + innerHeight >= document.documentElement.scrollHeight - 2);
      }
      check('screenshot sections fit the viewport width', screenshots.every(image => image.getBoundingClientRect().right <= innerWidth + 1));
      check('hero actions fit inside the first viewport', $('.hero-actions').getBoundingClientRect().bottom + scrollY < innerHeight);
      check('hero frames remain inside the viewport', $$('[data-hero-photo]').every(photo => { const bounds = photo.getBoundingClientRect(); return bounds.left >= 0 && bounds.right <= innerWidth; }));
      check('scene controls do not overlap the front photo', $('.hero-scene-controls').getBoundingClientRect().top >= $('[data-hero-photo][data-position="front"]').getBoundingClientRect().bottom);
      check('page uses a compact vertical rhythm', $$('.home-section').every(section => parseFloat(getComputedStyle(section).paddingTop) <= 56));
      if (scenario === 'homepage-modal') {
        await click('#otherDownloadBtn');
        await pause(300);
        const panel = $('#downloadModal [data-modal-panel]').getBoundingClientRect();
        check('download dialog fits the viewport', panel.left >= 0 && panel.right <= innerWidth && panel.top >= 0 && panel.bottom <= innerHeight);
      }
      return;
    }

    if (scenario === 'document') {
      await until(() => !$('.doc-content') || $('.doc-content').textContent.length > 200, 'document markdown');
      await pause(600);
      check('document loaded over HTTP', document.body.textContent.length > 500);
      return;
    }
    if (scenario === 'home' || scenario === 'home-mobile' || scenario === 'home-video' || scenario === 'home-empty') {
      await until(() => $('[data-demo-host]'), 'homepage');
      $('#demo').scrollIntoView({ block: 'start' });
      const caption = $('.site-demo-caption');
      check('homepage shows the AI boundary at this width', caption?.textContent.includes('网页版不提供 AI 功能') && caption.getBoundingClientRect().height > 0);
      if (innerWidth < 1200) {
        check('narrow homepage uses compact navigation', getComputedStyle($('.site-header nav>ul')).display === 'none');
        await click('#menuBtn');
        check('compact menu opens', $('#menuBtn').getAttribute('aria-expanded') === 'true' && getComputedStyle($('#mobileMenu')).display !== 'none');
        await click('#menuBtn');
        check('compact menu closes', $('#menuBtn').getAttribute('aria-expanded') === 'false');
      }
      if (scenario === 'home-mobile') { await pause(600); check('mobile has no iframe', !$('[data-demo-live] iframe')); return; }
      await until(() => $('[data-demo-host][data-ready="true"]'), 'embedded ready');
      const frame = $('[data-demo-live] iframe');
      if (location.protocol === 'file:') {
        // Chromium isolates local documents; never bypass origin protections.
        // App sends readiness only after React commits; its interactions run in
        // the separate file:// workflow scenario, within that document's origin.
        check('local iframe targets an explicit HTML document', /\/demo\/index\.html\?embed=1&lang=(?:zh-CN|en)$/.test(frame.src));
        await until(() => getComputedStyle($('[data-demo-live]')).opacity === '1', 'embedded fade-in complete');
        check('local iframe is visible after readiness', getComputedStyle($('[data-demo-live]')).opacity === '1');
        await pause(400); return;
      }
      check('embedded demo mounted', $('.demo-app', frame.contentDocument));
      if (scenario === 'home-video') {
        const inside = frame.contentDocument;
        await click('[data-asset="coast-film"] .preview-button', inside);
        await until(() => $('.video-preview', inside)?.dataset.playing === 'true', 'embedded playback');
        const before = Number($('.video-progress', inside).value);
        await until(() => Number($('.video-progress', inside).value) > before, 'embedded timeline advances', 3000);
        check('embedded player advances', Number($('.video-progress', inside).value) > before);
        check('embedded player keeps footer reachable', $('.preview-footer', inside).getBoundingClientRect().bottom <= frame.clientHeight);
        await click('.playback-toggle', inside);
        check('embedded player pauses', $('.video-preview', inside).dataset.playing === 'false');
        return;
      }
      await click('.desktop-nav-link:nth-child(2)', frame.contentDocument);
      check('embedded search responds', $('.search-intro', frame.contentDocument));
      if (scenario === 'home-empty') {
        const inside = frame.contentDocument;
        await textInput('.search-command input', 'unmatched-9837', inside);
        await click('.search-submit', inside);
        await until(() => $('.empty-state #search-demo-notice', inside), 'embedded trial invitation');
        const download = $('.empty-state a', inside);
        check('embedded invitation links to the top-level download section', download.target === '_top' && download.href === new URL('index.html#download', location.href).href && $('#download'));
        const gallery = $('.gallery-scroll', inside);
        const bounds = gallery.getBoundingClientRect();
        const action = download.getBoundingClientRect();
        check('embedded download action fits above the status bar without scrolling', action.top >= bounds.top && action.bottom <= bounds.bottom && gallery.scrollHeight <= gallery.clientHeight + 1);
        return;
      }
      await click('.desktop-nav-link:first-child', frame.contentDocument);
      await pause(400); return;
    }
    if (scenario === 'mobile') {
      await pause(500);
      check('static mobile preview', $('.demo-fallback') && !$('.demo-app'));
      check('React chunk not fetched on mobile', !performance.getEntriesByType('resource').some(entry => /\/main\.js/.test(entry.name)));
      return;
    }
    if (scenario === 'module-error') {
      await until(() => document.documentElement.dataset.demoError === 'true', 'module failure');
      check('module error offers retry', !$('.fallback-retry').hidden);
      check('retry is visible without scrolling', $('.fallback-retry').getBoundingClientRect().bottom < innerHeight);
      check('module error keeps preview', $('.fallback-visual img').complete);
      const expected = errors.filter(error => error.includes('Demo module failed to load'));
      check('module failure was observed', expected.length === 1);
      errors.splice(errors.indexOf(expected[0]), 1);
      return;
    }
    await until(() => $('.demo-app') && document.documentElement.dataset.demoReady, 'React app');
    if (scenario === 'session' && new URLSearchParams(location.search).get('restored')) {
      check('import survives a real reload', state().imported);
      check('custom group survives a real reload', state().groups.some(group => group.name === '跨刷新分组'));
      check('selected group restored', $('.group-header h1')?.textContent === '跨刷新分组');
      return;
    }
    await until(() => $$('.media-card img').slice(0, 4).every(image => image.complete), 'visible images');
    check('initial library has 24 fixtures', $$('.media-card').length === 24);
    check('type labels stay on one line', $$('.type-grid button>span').every(node => node.getBoundingClientRect().height < 25));
    check('summary has no conditional zero', !$('.library-summary') || !/0\s*共/.test($('.library-summary').textContent));
    check('folder lookup is the only library text field', $$('.workspace input').length === 1 && $('.folder-query input'));
    check('overview actions share a toolbar', $('.library-toolbar .organize-trigger') && $('.library-toolbar .import-trigger') && !$('.library-tabs'));
    check('date groups follow the sample dates', $$('.library-day time').map(time => time.dateTime).join(',') === '2026-10-23,2026-10-21');
    if (scenario === 'library-filters') {
      const type = index => '.type-grid button:nth-child(' + index + ')';
      const card = $('[data-asset="coast-film"]');
      const menu = await click('summary', card);
      check('more actions opens for the selected item', $('details', card).open);
      await key('Escape', menu);
      check('Escape closes more actions and restores focus', !$('details', card).open && document.activeElement === menu);
      await click('summary', card); await click('.card-menu-actions button:last-child', card);
      check('more actions opens the group picker', $('.group-picker'));
      await key('Escape'); check('group picker returns to its menu trigger', document.activeElement === menu);
      await click(type(3)); await click('.tree-row .folder-row');
      check('folder and media type intersect', $$('.media-card').length > 0 && $$('.media-card').length < 12 && state().library.kind === 'image');
      await click('.classification-heading h2 button'); await click('.classification-list button:nth-child(2)');
      check('classification intersects the other filters', $$('.media-card').length === 2);
      await click('.sidebar-section-title button'); check('collapsed sidebar restores toggle focus', document.activeElement === $('.sidebar-expand'));
      await click('.sidebar-expand'); check('expanded sidebar retains folder and classification', $('.classification-list button:nth-child(2)').getAttribute('aria-pressed') === 'true' && state().library.folder === 'travel');
      await click('.clear-filter'); check('clear restores the entire timeline', $$('.media-card').length === 24);
      await click(type(4)); await click('.toolbar-actions button:nth-last-child(2)');
      check('roaming accepts only visual media and includes shots', $(type(4)).disabled && $('[data-ref="coast-film:coast-film-shot-1"]'));
      await click('.roaming-toolbar .text-button'); check('leaving explore restores the audio filter', state().library.kind === 'audio' && $$('.media-card').length === 2);
      await click('.organize-trigger'); await click('.back-overview'); check('return to overview works', $('.library-summary'));
      await textInput('.folder-query input', 'missing-folder');
      await click('.experience-bar button'); await click('.dialog-actions .primary');
      check('reset clears the folder lookup and restores the whole library', $('.folder-query input').value === '' && $$('.media-card').length === 24);
      return;
    }
    if (scenario.startsWith('search-boundary')) {
      const english = document.documentElement.lang === 'en';
      const notice = english ? 'The web version does not run AI.' : '网页版不提供 AI 功能';
      const visibleNotice = (selector, text = notice) => {
        const el = $(selector);
        return el?.getBoundingClientRect().height > 0 && el.textContent.includes(text);
      };
      const invitation = english ? 'Download the desktop app to try its AI features.' : '欢迎下载桌面版试用';
      await click('.desktop-nav-link:nth-child(2)');
      check('search landing explains desktop-only AI', visibleNotice('#search-demo-notice'));
      await click('.image-search-button');
      check('image picker explains desktop-only AI', visibleNotice('.dialog-header p'));
      await click('.sample-picker button'); await until(() => $('.gallery-scroll[aria-busy="false"]'), 'similar samples');
      check('image results retain the notice', $$('.media-card').length && visibleNotice('#search-demo-notice'));
      await click('.type-pills button:last-child');
      check('filtered image search shows the desktop invitation', visibleNotice('.empty-state #search-demo-notice', invitation));
      await click('.type-pills button:first-child');
      await click('.advanced-button'); check('advanced filters explain desktop-only AI', visibleNotice('.advanced-dialog .inline-note'));
      await key('Escape'); await search(english ? 'Coastal sunset' : '海边日落');
      check('text results retain the notice', $$('.media-card').length && visibleNotice('#search-demo-notice'));
      await click('.media-card .preview-button'); check('result preview explains desktop-only AI', visibleNotice('.preview-dialog .dialog-header p'));
      await key('Escape'); await search('unmatched-86429');
      check('empty text search shows the desktop invitation without a zero count', visibleNotice('.empty-state #search-demo-notice', invitation) && !$('.result-count').textContent);
      const download = $('.empty-state a');
      check('empty search links to the homepage download section', download?.target === '_top' && download.getAttribute('href') === '../index.html#download');
      await click('.empty-state button'); await until(() => $('.gallery-scroll[aria-busy="false"]'), 'example recovery');
      check('empty results recover to sample results', $$('.media-card').length > 0);
      return;
    }
    if (scenario === 'storage-denied' || scenario === 'corrupt-session') {
      await search('海边日落');
      check('search survives unavailable or corrupt storage', $$('.media-card').length > 0);
      return;
    }
    if (scenario === 'reduced-motion') {
      check('system reduced motion is enabled', matchMedia('(prefers-reduced-motion: reduce)').matches);
      check('card animation disabled', getComputedStyle($('.media-card')).animationName === 'none');
      await click('[data-asset="coast-film"] .preview-button');
      check('dialog animation disabled', getComputedStyle($('.preview-dialog')).animationName === 'none');
      return;
    }


    if (scenario.startsWith('language-')) {
      const language = async value => {
        localStorage.setItem('clipknife-home-language', value);
        window.dispatchEvent(new StorageEvent('storage', { key: 'clipknife-home-language', newValue: value, storageArea: localStorage }));
        await pause();
      };
      const englishPage = () => check('visible built-in UI and controls are translated', !/\p{Script=Han}/u.test(document.body.innerText + $$('[aria-label],img').map(node => node.getAttribute('aria-label') || node.alt).join(' ')));
      englishPage();
      if (scenario === 'language-library') return;
      if (scenario === 'language-search') { await click('.desktop-nav-link:nth-child(2)'); englishPage(); return; }
      if (scenario === 'language-detail') { await click('[data-asset="coast-film"] .tile-hit'); englishPage(); return; }
      if (scenario === 'language-video') { await click('[data-asset="coast-film"] .preview-button'); await until(() => $('.video-preview')?.dataset.playing === 'true', 'English video'); await click('.playback-toggle'); englishPage(); return; }
      if (scenario === 'language-image-error') {
        await click('[data-asset="coast-film"] .preview-button');
        await until(() => $('.video-preview')?.dataset.playing === 'true', 'image loaded');
        $('.preview-stage img').dispatchEvent(new Event('error')); await pause();
        check('English image error and retry are translated', $('.photo-error').textContent.includes('Image not loaded') && $('.photo-error button').getAttribute('aria-label').startsWith('Reload '));
        check('failed frame pauses playback', $('.video-preview').dataset.playing === 'false');
        await click('.photo-error button'); await until(() => !$('.photo-error'), 'English image retry');
        englishPage(); return;
      }
      if (scenario === 'language-groups') { await click('.organize-trigger'); englishPage(); return; }
      await search('Rainy city streets');
      check('English sample search finds city video', $('[data-asset="street-film"]'));
      if (scenario === 'language-advanced') {
        await click('.advanced-button'); await key('ArrowDown', $('[aria-label="Orientation"]'));
        await until(() => $('[role="option"]'), 'English Radix options'); englishPage(); return;
      }
      await click('.advanced-button');
      await key('ArrowDown', $('[aria-label="Orientation"]'));
      await until(() => $('[role="option"]'), 'English filter choices');
      const portrait = $$('[role="option"]').find(node => node.textContent === 'Portrait');
      portrait.focus(); await key('Enter', portrait);
      check('English dropdown retains canonical filter values', state().search.orientation === 'portrait');
      await click('.advanced-dialog .primary');
      await click('.active-filters button:last-child');
      await click('.desktop-nav-link:first-child');
      await textInput('.folder-query input', 'coast');
      check('English folder search narrows the tree only', $$('.tree-row').length === 1 && $$('.media-card').length === 24);
      await click('.tree-row .folder-row');
      check('selected English folder filters the library', $$('.media-card').length > 0 && $$('.media-card').length < 24);
      const before = sessionStorage.getItem('clipknife:website-demo:v1'), input = $('.folder-query input');
      await language('zh-CN'); await language('en');
      check('old language preferences preserve the folder input and filter', document.documentElement.lang === 'en' && $('.folder-query input') === input && input.value === 'coast' && sessionStorage.getItem('clipknife:website-demo:v1') === before);
      await click('.folder-query button'); await click('.library-summary .clear-filter');
      await click('[data-asset="coast-film"] .preview-button');
      await until(() => $('.video-preview')?.dataset.playing === 'true', 'English preview loaded');
      await click('.playback-toggle');
      await click('[aria-label="Next shot"]');
      const progress = $('.video-progress'), position = progress.value;
      await click('.preview-footer .primary');
      await click('.group-picker button:first-child');
      check('English feedback is translated', $('.toast').textContent.includes('Added to the group'));
      const current = sessionStorage.getItem('clipknife:website-demo:v1');
      await language('zh-CN'); await language('en');
      check('nested dialogs preserve groups and paused playhead', $('.group-picker') && $('.video-progress') === progress && progress.value === position && sessionStorage.getItem('clipknife:website-demo:v1') === current);
      englishPage();
      await key('Escape'); check('Escape restores focus inside the English preview', document.activeElement === $('.preview-footer .primary'));
      await key('Escape');
      await click('.organize-trigger');
      await click('.new-group-link'); await textInput('.group-form input', '我的旅行 Travel');
      await click('.group-form button');
      await language('zh-CN'); await language('en');
      check('user group names survive both languages unchanged', $('.group-header h1').textContent === '我的旅行 Travel');
      await click('.experience-bar button'); await click('.dialog-actions .primary');
      check('reset keeps language choice', document.documentElement.lang === 'en' && $$('.media-card').length === 24);
      englishPage();
      return;
    }
    if (scenario === 'library') return;
    if (scenario === 'session') {
      await click('.import-trigger'); await click('.dialog-actions .primary');
      await click('.organize-trigger'); await click('.new-group-link');
      await textInput('.group-form input', '跨刷新分组'); await click('.group-form button');
      const url = new URL(location.href); url.searchParams.set('restored', '1');
      location.replace(url.href);
      await new Promise(() => {});
    }
    if (scenario === 'search-landing') { await click('.desktop-nav-link:nth-child(2)'); return; }
    if (scenario === 'search') { await search('海边日落'); return; }
    if (scenario === 'empty' || scenario === 'empty-en') { await search('unmatched-9837'); check('empty search invitation visible', $('.empty-state #search-demo-notice')); return; }
    if (scenario === 'groups') { await click('.organize-trigger'); return; }
    if (scenario === 'advanced') { await search('海边日落'); await click('.advanced-button'); await key('ArrowDown', $('[aria-label="素材来源"]')); return; }
    if (scenario === 'detail') { await click('[data-asset="coast-film"] .tile-hit'); return; }
    if (scenario === 'image-preview') {
      await click('[data-asset="mountain"] .preview-button');
      check('image preview stays separate from video controls', !$('.video-preview') && $('.preview-stage img'));
      await click('.preview-controls .text-button');
      check('image zoom still works', $('.preview-stage.zoomed'));
      await key('Escape');
      await click('[data-asset="voice"] .preview-button');
      check('audio stays metadata-only', $('.audio-dialog') && !$('.video-preview'));
      return;
    }
    if (['video-playback', 'video-reduced', 'video-portrait', 'video-snapshot'].includes(scenario)) {
      const portrait = scenario === 'video-portrait';
      await click(`[data-asset="${portrait ? 'coast-walk' : 'coast-film'}"] .preview-button`);
      await until(() => $('.playback-toggle') && !$('.playback-toggle').disabled, 'video frame ready');
      const head = () => Number($('.video-progress').value);
      const moving = () => $('.video-preview').dataset.playing === 'true';
      const transform = () => getComputedStyle($('.video-frame')).transform;
      if (portrait) {
        check('portrait video keeps a portrait canvas', $('.video-canvas').clientHeight > $('.video-canvas').clientWidth);
        check('portrait video plays', moving());
        return;
      }
      if (scenario === 'video-reduced') {
        check('reduced motion starts paused', matchMedia('(prefers-reduced-motion: reduce)').matches && !moving());
        check('reduced motion disables camera transforms', transform() === 'none');
        await click('.playback-toggle'); const before = head(); await pause(350);
        check('explicit play still advances time', head() > before);
        check('explicit play keeps camera still', transform() === 'none');
        check('reduced motion removes shot fade', getComputedStyle($('.video-frame')).animationName === 'none');
        return;
      }
      if (scenario === 'video-snapshot') {
        await click('.playback-toggle'); await textInput('.video-progress', '8'); return;
      }
      check('video opens playing after the frame loads', moving());
      const before = head(), firstTransform = transform(); await pause(450);
      check('play advances the timeline', head() > before);
      check('play moves the still image', transform() !== firstTransform);
      await click('.playback-toggle'); const paused = head(), pausedTransform = transform(); await pause(300);
      check('pause freezes time and camera', head() === paused && transform() === pausedTransform && !moving());
      await textInput('.video-progress', '11.8'); await click('.playback-toggle');
      await until(() => $('.preview-shots>button:nth-of-type(2)').getAttribute('aria-pressed') === 'true', 'automatic shot cut');
      check('play automatically advances the shot', head() >= 12);
      await until(moving, 'next frame ready');
      const panStart = transform(); await pause(250);
      check('second shot pans across the image', transform() !== panStart);
      await click('.preview-footer .primary'); const nestedTime = head(); await pause(220);
      check('group dialog pauses playback', !moving() && head() === nestedTime);
      await click('.group-picker button:first-child');
      check('group receives the visible shot', state().groups[0].members.some(ref => ref.assetId === 'coast-film' && ref.shotId === 'coast-film-shot-2'));
      await key('Escape');
      check('closing nested dialog restores focus and stays paused', document.activeElement === $('.preview-footer .primary') && !moving());
      await click('.playback-toggle');
      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      document.dispatchEvent(new Event('visibilitychange')); await pause();
      check('hidden page pauses the player', !moving());
      delete document.hidden;
      document.dispatchEvent(new Event('visibilitychange'));
      await textInput('.video-progress', '47.8');
      await until(() => !$('.playback-toggle').disabled, 'last frame ready'); await click('.playback-toggle');
      await until(() => $('.playback-toggle').getAttribute('aria-label') === '重播演示', 'playback end');
      check('end stops exactly at duration', head() === 48 && !moving());
      await click('.playback-toggle');
      await until(moving, 'replay ready'); check('replay starts at the first shot', head() < 2);
      await key('Escape'); check('close removes the playback surface', !$('.video-preview'));
      await click('[data-asset="coast-film"] .preview-button');
      await until(() => !$('.playback-toggle').disabled, 'reopened frame ready');
      check('reopening starts a fresh preview', head() < 2);
      return;
    }
    if (scenario === 'preview' || scenario === 'nested' || scenario === 'image-error') {
      await click('[data-asset="coast-film"] .preview-button');
      await click('[aria-label="下一分镜"]');
      check('second shot selected', $('.preview-controls').textContent.includes('分镜 2 / 4'));
      if (scenario === 'nested') {
        await click('.preview-footer .primary');
        check('nested group picker opens', $('.group-picker'));
        await key('Escape');
        check('Escape closes top dialog only', !$('.group-picker') && $('.preview-dialog'));
        check('focus restored inside preview', document.activeElement === $('.preview-footer .primary'));
        await click('.preview-footer .primary');
      }
      if (scenario === 'image-error') {
        $('.preview-stage img').dispatchEvent(new Event('error')); await pause();
        check('image failure shows fallback', $('.preview-stage .photo-error'));
        check('failed video frame pauses playback', $('.video-preview').dataset.playing === 'false');
        await click('.preview-stage .photo-error button');
        await until(() => $('.preview-stage img')?.complete, 'image retry');
        check('image retry recovers', !$('.preview-stage .photo-error'));
      }
      return;
    }
    if (scenario !== 'workflow') throw new Error('Unknown scenario: ' + scenario);

    // Drive DOM controls, not React internals. Includes cancellation, invalid input,
    // idempotency, nested dialogs, Radix selection and session persistence.
    const opener = await click('[data-asset="coast-film"] .tile-hit');
    check('detail opens', $('.inspector') || $('.compact-inspector-dialog'));
    await key('Escape');
    check('Escape closes detail', !$('.inspector') && !$('.compact-inspector-dialog'));
    check('detail restores focus', document.activeElement === opener);
    await click('[data-asset="coast-film"] .preview-button');
    await click('[aria-label="下一分镜"]');
    check('preview advances still frame', $('.preview-controls').textContent.includes('分镜 2 / 4'));
    await click('.preview-footer .primary');
    const pickerLast = $('.new-group-picker');
    pickerLast.focus(); await key('Tab', pickerLast);
    check('dialog traps forward Tab', document.activeElement === $$('.dialog [aria-label="关闭弹窗"]').at(-1));
    const initialCount = state().groups[0].members.length;
    await click('.group-picker button:first-child');
    await click('.group-picker button:first-child');
    check('repeated add is idempotent', state().groups[0].members.length === initialCount + 1);
    await key('Escape');
    check('nested focus restoration', document.activeElement === $('.preview-footer .primary'));
    await key('Escape');
    check('preview closed', !$('.preview-dialog'));

    await search('海边日落');
    check('relevant results', $$('.media-card').length > 0 && $('[data-asset="coast-film"]'));
    await click('.advanced-button');
    await key('ArrowDown', $('[aria-label="画面方向"]'));
    await until(() => $('[role="option"]'), 'Radix options');
    const portrait = $$('[role="option"]').find(option => option.textContent.includes('竖屏'));
    portrait.focus(); await key('Enter', portrait);
    check('Radix select updates state', state().search.orientation === 'portrait');
    await click('.advanced-dialog .dialog-actions .primary');
    check('portrait filter intersects query', $$('.media-card').length === 1 && $('[data-asset="coast-walk"]'));
    await click('.active-filters button:last-child');
    await search('深空飞船9837');
    check('unmatched query is recoverable', $('.empty-state'));
    await click('.empty-state button');
    await until(() => $('.gallery-scroll[aria-busy="false"]'), 'recovered search');
    check('empty state recovery', $$('.media-card').length > 0);

    await click('.desktop-nav-link:first-child');
    await click('.organize-trigger');
    await click('.new-group-link');
    check('blank group cannot submit', $('.group-form button').disabled);
    await textInput('.group-form input', '长名称分组'.repeat(10));
    await click('.group-form button');
    check('new group is selected and empty', $('.group-header h1').textContent.length === 50 && $('.empty-state'));
    await click('.empty-state button');
    await click('.import-trigger');
    await click('.dialog-actions .primary');
    check('sample import adds exactly three', state().imported && $$('.media-card').length === 3);
    await click('.import-trigger');
    check('repeat import disabled', $('.dialog-actions .primary').disabled);
    await key('Escape');
    await click('.experience-bar button');
    await click('.dialog-actions .primary');
    check('reset restores fixture data', !state().imported && state().groups.length === 2 && $$('.media-card').length === 24);
  }

  window.addEventListener('DOMContentLoaded', async () => {
    try { await run(); }
    catch (error) { errors.push(String(error)); }
    await pause(500);
    const overflow = document.documentElement.scrollWidth > innerWidth + 1;
    interactions.push({ name: 'no horizontal page overflow', passed: !overflow });
    const report = { ...(scenario.startsWith('layout-') ? { layout: layoutMetrics } : {}), scenario, width: innerWidth, height: innerHeight, dpr: devicePixelRatio, errors, interactions,
      reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
      imageCount: $$('img').length, imageFailures: imagesToCheck().filter(img => img.complete && !img.naturalWidth).map(img => img.getAttribute('src')) };
    // Wry 0.55's IPC URI parser rejects file URLs. The isolated file host reads
    // the title instead; this does not change the page's origin or security flags.
    if (location.protocol === 'file:') document.title = 'demo-qa:' + JSON.stringify(report);
    else if (window.ipc) window.ipc.postMessage(JSON.stringify(report));
  });
})();
