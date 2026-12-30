const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { createHash } = require('node:crypto');
const { buildRegion, transformText, profiles } = require('../scripts/build-regions.cjs');
const { renderEnglish } = require('../scripts/render-language.cjs');
const { isDocumentPage, isDocumentSource } = require('../scripts/document-language.cjs');
const { renderMarkdown } = require('../docs/assets/docs.js');
const { readFacts } = require('../scripts/site-facts.cjs');
const { fixture, root } = require('./helpers/home-language-fixture.cjs');
const facts = readFacts();
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const documentRoutes = fs.readdirSync(path.join(root, 'docs'), { recursive: true }).map(name => name.replace(/\\/g, '/')).filter(isDocumentPage);
const documentSources = fs.readdirSync(path.join(root, 'docs/content'), { recursive: true }).map(name => 'content/' + name.replace(/\\/g, '/')).filter(isDocumentSource);
const routes = ['index.html', 'purchase/index.html', 'demo/index.html', ...documentRoutes];

for (const [edition, profile] of Object.entries(profiles)) {
  test(`${edition}: llms.txt uses the regional language, price and page links`, () => {
    const summary = read(edition === 'global' ? 'locales/en/llms.txt' : 'docs/llms.txt');
    if (edition === 'global') {
      assert.doesNotMatch(summary, /[\u3400-\u9fff]/u, 'The international summary must be in English');
      assert.ok(summary.includes(`USD ${facts.globalPricing.currentPrice.toFixed(2)}`));
    } else {
      assert.ok(summary.includes(`${facts.pricing.promotionalPrice} 元买断`));
    }
    const links = new Set(Array.from(summary.matchAll(/^- \[[^\]\r\n]+\]\((https:\/\/[^\s)]+)\)/gm), match => match[1]));
    for (const route of ['', 'scenes/', 'changelog/', 'faq/', 'guide/video-asset-management/', 'blog/index-without-moving-files/', 'features/', 'about/']) {
      assert.ok(links.has(`${profile.origin}/${route}`), `Missing Markdown link to /${route}`);
    }
  });

  test(`${edition}: every tool in the manual has a homepage description and a direct guide link`, () => {
    const html = transformText(read('docs/index.html'), 'index.html', edition, facts, facts.globalDownloadUrl);
    const home = fixture({ htmlSource: html, runScripts: false }).document;
    const manual = read(edition === 'global' ? 'locales/en/content/manual.md' : 'docs/content/manual.md');
    const toolbox = manual.split(/^## /m).find(section => /^\d+\. (?:工具箱|Toolbox)\r?\n/.test(section));
    assert.ok(toolbox, 'Missing toolbox chapter in the manual');
    const topics = renderMarkdown(toolbox, { language: profile.language }).toc.filter(heading => heading.level === 3);
    const terms = home.querySelectorAll('dt').filter(term => term.closest('[id="creation"]'));
    assert.deepEqual(terms.map(term => term.textContent.trim()).sort(), topics.map(topic => topic.text).sort());
    for (const term of terms) {
      const name = term.textContent.trim();
      const topic = topics.find(heading => heading.text === name);
      const link = term.childNodes.find(node => node.tagName === 'a');
      assert.equal(link?.getAttribute('href'), `manual/#${topic.id}`);
      const description = term.parentElement.childNodes.find(node => node.tagName === 'dd');
      assert.ok(description?.textContent.trim(), `Missing homepage description for ${name}`);
    }
  });

  test(`${edition}: feature definitions, limitations and both comparisons have crawlable language pairs`, () => {
    const regional = file => transformText(read('docs/' + file), file, edition, facts, facts.globalDownloadUrl);
    const home = fixture({ htmlSource: regional('index.html'), runScripts: false }).document;
    const sitemap = regional('sitemap.xml');
    const repository = edition === 'global' ? 'ClipKnifeGlobal' : 'ClipKnife';
    assert.ok(home.querySelector(`a[href="https://github.com/qianqianhaiou/${repository}"]`));
    for (const route of ['features/', 'limitations/', 'compare/eagle/', 'compare/clipcatalog/']) {
      assert.ok(home.querySelector(`a[href="${route}"]`), 'Missing homepage link: ' + route);
      const doc = fixture({ htmlSource: regional(route + 'index.html'), runScripts: false }).document;
      const url = profile.origin + '/' + route;
      assert.equal(doc.documentElement.getAttribute('lang'), profile.language);
      assert.equal(doc.querySelector('link[rel="canonical"]').getAttribute('href'), url);
      assert.equal(doc.querySelector('meta[property="og:url"]').getAttribute('content'), url);
      assert.ok(sitemap.includes('<loc>' + url + '</loc>'));
      for (const paired of Object.values(profiles)) {
        assert.equal(doc.querySelector(`link[hreflang="${paired.language}"]`).getAttribute('href'), paired.origin + '/' + route);
      }
      const article = JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent)['@graph'][0];
      assert.equal(article.mainEntityOfPage, url);
      assert.equal(article.inLanguage, profile.language);
      if (edition === 'global') {
        assert.doesNotMatch(doc.querySelector('article').textContent, /[\u3400-\u9fff]/u, route);
      }
    }
  });

  test(`${edition}: the four vendor comparisons cite each table cell and publish the visible answers as FAQ data`, () => {
    const page = route => fixture({
      htmlSource: transformText(read('docs/' + route + 'index.html'), route + 'index.html', edition, facts, facts.globalDownloadUrl),
      runScripts: false,
    }).document;
    const home = page('');
    const hub = page('compare/');
    for (const slug of ['framequery', 'fast-video-cataloger', 'kyno', 'daminion']) {
      const route = 'compare/' + slug + '/';
      assert.ok(home.querySelector(`a[href="${route}"]`), route);
      assert.ok(hub.querySelector(`a[href="${slug}/"]`), route);
      const doc = page(route);
      const url = profile.origin + '/' + route;
      assert.equal(doc.querySelector('link[rel="canonical"]').getAttribute('href'), url);
      assert.match(doc.querySelector('title').textContent, /2026/);
      assert.equal(doc.querySelectorAll('table').length, 1);
      assert.equal(doc.querySelectorAll('th[scope="row"]').length, 6);
      const cells = doc.querySelectorAll('td');
      assert.equal(cells.length, 12);
      for (const cell of cells) {
        const reference = cell.childNodes.find(node => node.tagName === 'a').getAttribute('href');
        assert.match(reference, /^#source-\d+$/);
        assert.ok(doc.getElementById(reference.slice(1)).querySelector('a').getAttribute('href'));
      }
      const questions = doc.querySelectorAll('details').map(detail => ['summary', 'p'].map(tag =>
        detail.childNodes.find(node => node.tagName === tag).textContent));
      const graph = JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent)['@graph'];
      const faq = graph.find(item => item['@type'] === 'FAQPage');
      assert.equal(faq['@id'], url + '#faq');
      assert.equal(questions.length, 3);
      assert.deepEqual(faq.mainEntity.map(item => [item.name, item.acceptedAnswer.text]), questions);
    }
  });
}

for (const route of routes) {
  test(`${route} is English before any JavaScript loads, including the no-script fallback`, () => {
    const html = transformText(read('docs/' + route), route, 'global', facts, null);
    const f = fixture({ htmlSource: html, runScripts: false });
    assert.equal(f.document.documentElement.getAttribute('lang'), 'en');
    assert.equal(f.document.documentElement.getAttribute('data-edition'), 'global');
    assert.match(f.document.querySelector('title').textContent, /ClipKnife/);
    for (const node of f.texts) {
      if (node.parentElement.closest('script, style, [data-site-switch]')) continue;
      assert.doesNotMatch(node.nodeValue, /[\u3400-\u9fff]/u, 'Initial text: ' + node.nodeValue.trim());
    }
    for (const node of f.elements) {
      if (node.closest('[data-site-switch]')) continue;
      for (const name of ['alt', 'aria-label', 'title', 'placeholder', 'data-title', 'data-description', 'content']) {
        assert.doesNotMatch(node.getAttribute(name) || '', /[\u3400-\u9fff]/u, 'Initial ' + name);
      }
    }
    assert.ok(f.document.querySelectorAll('[data-site-switch]').every(link => link.getAttribute('href') === 'https://clipknife.cn/?edition=cn'));
    assert.ok(f.document.querySelectorAll('[data-policy-link]').every(link => link.getAttribute('href').endsWith('/en/')));
    for (const node of f.document.querySelectorAll('script[type="application/ld+json"]')) {
      const schema = JSON.parse(node.textContent);
      for (const entity of schema['@graph'] || [schema]) {
        if (['SoftwareApplication', 'WebSite'].includes(entity['@type'])) assert.equal(entity.inLanguage, 'en');
      }
    }
    assert.equal(renderEnglish(html, route), html, 'rendering is idempotent');
  });
}

for (const [route, script] of [['index.html', 'home-i18n.js'], ['purchase/index.html', 'purchase-i18n.js']]) {
  test(`${route} stays English when delayed scripts run, even with an old Chinese preference`, () => {
    const html = transformText(read('docs/' + route), route, 'global', facts, null);
    const f = fixture({ htmlSource: html, runScripts: false, url: 'https://clipknife.net/?lang=zh-CN', storage: new Map([['clipknife-home-language', 'zh-CN']]) });
    const texts = f.texts.filter(node => !node.parentElement.closest('script, style, [data-site-switch]')).map(node => node.nodeValue);
    for (let i = 0; i < 2; i++) {
      f.run(read('docs/assets/site-region.js'));
      f.run(read('docs/assets/' + script));
      assert.equal(f.document.documentElement.lang, 'en');
      assert.deepEqual(f.texts.filter(node => !node.parentElement.closest('script, style, [data-site-switch]')).map(node => node.nodeValue), texts);
      assert.ok(f.document.querySelectorAll('[data-policy-link]').every(link => /\/(terms|refund|privacy|acceptable-use)\/en\/$/.test(new URL(link.getAttribute('href'), f.window.location).pathname)));
    }
    if (route === 'index.html') assert.equal(f.document.querySelector('[data-compare-query]').value, 'Coastal sunset, a person walking along the shore');
  });
}

test('regional rendering preserves markup, script data, attributes and entity semantics', () => {
  const source = '<html lang="zh-CN"><!-- 素刀 --><style>.x:before{content:"素刀"}</style><script>const label="素刀";</script><h1 title="素刀 &amp; ClipKnife >"> 素刀 </h1><a data-policy-link href="terms/">服务条款</a></html>';
  // A new untranslated phrase cannot silently ship in an English initial page.
  assert.throws(() => renderEnglish(source, 'index.html'), /Missing English copy/);
  const result = renderEnglish(source.replace('素刀 &amp; ClipKnife >', 'Windows &amp; macOS >'), 'index.html');
  assert.match(result, /<html lang="en">/);
  assert.ok(result.includes('<h1 title="Windows &amp; macOS >"> ClipKnife </h1>'));
  assert.ok(result.includes('<script>const label="素刀";</script>'));
  assert.ok(result.includes('<style>.x:before{content:"素刀"}</style>'));
  assert.ok(result.includes('<!-- 素刀 -->'));
  assert.ok(result.includes('href="terms/en/">Terms of Service</a>'));
  assert.equal(renderEnglish('<p>&#32032;&#20992;</p>', 'index.html'), '<p>ClipKnife</p>');
  assert.throws(() => renderEnglish('<p>手册正文留待翻译</p>', 'manual/index.html'), /Missing English copy/);
});

test('actual regional builds deliver fixed-language HTML with content-versioned scripts and styles', t => {
  const project = fs.mkdtempSync(path.join(os.tmpdir(), 'clipknife-static-language-'));
  t.after(() => fs.rmSync(project, { recursive: true, force: true }));
  const files = ['manual/site-facts.json', 'docs/sitemap.xml', 'docs/llms.txt', 'locales/en/llms.txt', ...routes.map(route => 'docs/' + route),
    'locales/en/pages.json', ...require('../locales/en/pages.json').map(page => 'locales/en/' + page.source),
    ...documentSources.flatMap(source => ['docs/' + source, 'locales/en/' + source]), 'locales/en/sources.json',
    'docs/assets/docs.js', 'docs/assets/image-dimensions.json',
    'docs/assets/site-region.js', 'docs/assets/home-i18n.js', 'docs/assets/purchase-i18n.js', 'docs/assets/purchase.js', 'docs/assets/purchase-core.js', 'docs/assets/demo/entry.js',
    ...fs.readdirSync(path.join(root, 'docs/assets'), { recursive: true }).filter(name => name.endsWith('.css')).map(name => 'docs/assets/' + name),
    ...['material-library', 'smart-search', 'video-storyboard'].flatMap(name =>
      [`docs/assets/screenshots/${name}.webp`, `docs/assets/screenshots/en/${name}.webp`]),
    ...['terms', 'refund', 'privacy', 'acceptable-use', 'download'].flatMap(route => route === 'download' ? ['docs/download/index.html'] : [`docs/${route}/index.html`, `docs/${route}/en/index.html`])];
  for (const file of files) {
    fs.mkdirSync(path.dirname(path.join(project, file)), { recursive: true });
    fs.copyFileSync(path.join(root, file), path.join(project, file));
  }
  const availableFacts = { ...facts, globalDownloadUrl: `https://downloads.example.test/ClipKnife.Global_${facts.version}_x64-setup.exe` };
  fs.writeFileSync(path.join(project, 'manual/site-facts.json'), JSON.stringify(availableFacts));
  function languageVersion(html) { return html.match(/home-i18n\.js\?v=([a-f0-9]{16})/)?.[1]; }
  function purchaseStyleVersion(html) { return html.match(/purchase\.css\?v=([a-f0-9]{16})/)?.[1]; }
  for (const edition of ['global', 'cn']) {
    const output = buildRegion(edition, { projectRoot: project });
    const summary = fs.readFileSync(path.join(output, 'llms.txt'), 'utf8');
    assert.equal(summary, read(edition === 'global' ? 'locales/en/llms.txt' : 'docs/llms.txt'));
    assert.ok(summary.includes(profiles[edition].origin + '/'));
    assert.ok(!summary.includes(profiles[profiles[edition].other].origin));
    for (const route of routes) {
      const html = fs.readFileSync(path.join(output, route), 'utf8');
      assert.match(html, edition === 'global' ? /<html\b[^>]* lang="en"/ : /<html\b[^>]* lang="zh-CN"/);
      assert.equal(html.includes('class="region-notice"'), edition === 'cn');
      for (const [, src, version] of html.matchAll(/src="([^"]*assets\/(?:docs|site-region|home-i18n|purchase|purchase-core|purchase-i18n|demo\/entry)\.js)\?v=([a-f0-9]{16})"/g)) {
        const bytes = fs.readFileSync(path.join(output, src.slice(src.indexOf('assets/'))));
        assert.equal(version, createHash('sha256').update(bytes).digest('hex').slice(0,16));
      }
      for (const [tag] of html.matchAll(/<link\b[^>]*\brel="stylesheet"[^>]*>/g)) {
        const href = tag.match(/\bhref="([^"]+)"/)[1];
        const url = new URL(href, profiles[edition].origin + '/' + route);
        if (url.origin !== profiles[edition].origin || !url.pathname.startsWith('/assets/')) continue;
        const bytes = fs.readFileSync(path.join(output, url.pathname.slice(1)));
        assert.equal(url.searchParams.get('v'), createHash('sha256').update(bytes).digest('hex').slice(0,16), `${edition}/${route}: ${href}`);
      }
    }
    for (const source of documentSources) {
      const markdown = fs.readFileSync(path.join(output, source), 'utf8');
      if (edition === 'global') {
        assert.equal(markdown, read('locales/en/' + source), 'Published Markdown must match its English source');
        const text = fixture({ htmlSource: '<html lang="en"><body>' + renderMarkdown(markdown, { language: 'en' }).html + '</body></html>', runScripts: false }).document.querySelector('body').textContent;
        assert.doesNotMatch(text, /[\u3400-\u9fff]/u, source);
      } else assert.equal(markdown, read('docs/' + source), 'Domestic content remains unchanged');
    }
    const home = fs.readFileSync(path.join(output, 'index.html'), 'utf8');
    const sitemap = fs.readFileSync(path.join(output, 'sitemap.xml'), 'utf8');
    const guideRoute = 'guide/best-local-video-search-software-2026/';
    const rankedRoute = 'best-local-video-search-software/';
    const nativeRoutes = [rankedRoute, 'use-cases/search-videos-by-spoken-words/', 'use-cases/organize-footage-across-drives/'];
    const profileUrl = route => profiles[edition].origin + '/' + route;
    for (const route of nativeRoutes) {
      const file = path.join(output, route, 'index.html');
      assert.equal(fs.existsSync(file), edition === 'global', route);
      const url = profileUrl(route);
      assert.equal(sitemap.includes('<loc>' + url + '</loc>'), edition === 'global', route);
      if (edition === 'cn') continue;
      const doc = fixture({ htmlSource: fs.readFileSync(file, 'utf8'), runScripts: false }).document;
      assert.equal(doc.querySelector('link[rel="canonical"]').getAttribute('href'), url);
      const graph = JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent)['@graph'];
      const faq = graph.find(item => item['@type'] === 'FAQPage');
      assert.equal(faq['@id'], url + '#faq');
      assert.equal(faq.mainEntity.length, 3);
      assert.equal(faq.inLanguage, 'en');
    }
    assert.equal(sitemap.includes('<loc>' + profileUrl(guideRoute) + '</loc>'), edition === 'cn');
    const guide = fs.readFileSync(path.join(output, guideRoute, 'index.html'), 'utf8');
    if (edition === 'global') {
      assert.ok(guide.includes(`content="0;url=/${rankedRoute}"`));
      assert.ok(home.includes(`href="/${rankedRoute}"`));
    } else {
      assert.ok(guide.includes(`hreflang="en" href="${profiles.global.origin}/${rankedRoute}"`));
      assert.ok(home.includes(`href="${guideRoute}"`));
    }
    assert.match(home, new RegExp(`data-home-contact="${edition}"`));
    assert.doesNotMatch(home, edition === 'global' ? /wechat|微信/ : /discord\.gg|x\.com\/qianqianhaiou/);
    for (const [, asset] of home.matchAll(/(?:src|href)="(assets\/screenshots\/[^"\s]+)"/g)) {
      assert.equal(asset.startsWith('assets/screenshots/en/'), edition === 'global');
      assert.deepEqual(fs.readFileSync(path.join(output, asset)), fs.readFileSync(path.join(root, 'docs', asset)));
    }
    assert.ok(languageVersion(home));
    assert.equal(fixture({ htmlSource: home, runScripts: false }).document.getElementById('heroTitle').textContent,
      edition === 'cn' ? '用一句话，找回你散落在硬盘里的每一帧灵感' : 'Describe it in one sentence.Rediscover the inspiration on your drives.');
    const privacy = fs.readFileSync(path.join(output, edition === 'global' ? 'privacy/en/index.html' : 'privacy/index.html'), 'utf8');
    assert.match(privacy, edition === 'global' ? /ClipKnife Privacy Policy and Connectivity Notice/ : /素刀隐私政策与联网说明/);
    assert.ok(privacy.includes(`rel="canonical" href="${profiles[edition].origin}/privacy/${edition === 'global' ? 'en/' : ''}"`));
    const alias = fs.readFileSync(path.join(output, edition === 'global' ? 'privacy/index.html' : 'privacy/en/index.html'), 'utf8');
    assert.ok(alias.includes(`content="0;url=/privacy/${edition === 'global' ? 'en/' : ''}"`));
    const metadata = JSON.parse(fs.readFileSync(path.join(output, 'edition.json'), 'utf8'));
    assert.equal(metadata.downloadReady, true);
    assert.equal(metadata.payments, edition === 'cn' ? 'alipay' : 'creem');
    const purchaseHtml = fs.readFileSync(path.join(output, 'purchase/index.html'), 'utf8');
    assert.match(purchaseHtml, /purchase\.js\?v=[a-f0-9]{16}/);
    assert.match(purchaseHtml, /purchase-core\.js\?v=[a-f0-9]{16}/);
    assert.ok(purchaseStyleVersion(purchaseHtml), 'Checkout CSS must not reuse an unversioned cached URL');
    assert.deepEqual(fs.readFileSync(path.join(output, 'assets/purchase.css')), fs.readFileSync(path.join(project, 'docs/assets/purchase.css')));
    if (edition === 'global') {
      assert.ok(fs.readFileSync(path.join(output, 'download/index.html'), 'utf8').includes(availableFacts.globalDownloadUrl));
      assert.doesNotMatch(fs.readFileSync(path.join(output, 'purchase/index.html'), 'utf8'), /data-purchases-ready="false"/);
      for (const route of ['download/index.html', 'privacy/index.html', 'privacy/en/index.html']) {
        assert.doesNotMatch(fs.readFileSync(path.join(output, route), 'utf8'), /class="region-notice"|International edition · Licenses and purchases/);
      }
    }
  }
  const globalRoot = path.join(project, '.cache/regions/global');
  const previous = languageVersion(fs.readFileSync(path.join(globalRoot, 'index.html'), 'utf8'));
  fs.appendFileSync(path.join(project, 'docs/assets/home-i18n.js'), '\n// next release\n');
  buildRegion('global', { projectRoot: project });
  assert.notEqual(languageVersion(fs.readFileSync(path.join(globalRoot, 'index.html'), 'utf8')), previous);

  const previousStyle = purchaseStyleVersion(fs.readFileSync(path.join(globalRoot, 'purchase/index.html'), 'utf8'));
  const sourcePurchase = path.join(project, 'docs/purchase/index.html');
  fs.writeFileSync(sourcePurchase, fs.readFileSync(sourcePurchase, 'utf8').replace('assets/purchase.css"', `assets/purchase.css?v=${previousStyle}"`));
  fs.appendFileSync(path.join(project, 'docs/assets/purchase.css'), '\n.email-field input { min-height: 50px; }\n');
  for (const edition of ['global', 'cn']) {
    const output = buildRegion(edition, { projectRoot: project });
    const changed = fs.readFileSync(path.join(output, 'purchase/index.html'), 'utf8');
    const expected = createHash('sha256').update(fs.readFileSync(path.join(output, 'assets/purchase.css'))).digest('hex').slice(0,16);
    assert.equal(purchaseStyleVersion(changed), expected);
    assert.notEqual(expected, previousStyle, 'Changing checkout styles must invalidate the cached CSS URL');
    buildRegion(edition, { projectRoot: project });
    assert.equal(fs.readFileSync(path.join(output, 'purchase/index.html'), 'utf8'), changed, 'Unchanged styles must keep a stable URL');
  }

  const sourceHome = fs.readFileSync(path.join(project, 'docs/index.html'));
  const upload = buildRegion('global', { projectRoot: project, upload: true });
  assert.equal(upload, path.join(project, 'docs-global'));
  const generatedFiles = fs.readdirSync(globalRoot, { recursive: true }).filter(name => fs.statSync(path.join(globalRoot, name)).isFile());
  for (const file of generatedFiles) {
    assert.deepEqual(fs.readFileSync(path.join(upload, file)), fs.readFileSync(path.join(globalRoot, file)), `Upload copy: ${file}`);
  }
  fs.writeFileSync(path.join(upload, 'retired-page.html'), 'old release');
  buildRegion('global', { projectRoot: project, upload: true });
  assert.equal(fs.existsSync(path.join(upload, 'retired-page.html')), false);
  assert.deepEqual(fs.readFileSync(path.join(project, 'docs/index.html')), sourceHome);
  assert.throws(() => buildRegion('cn', { projectRoot: project, upload: true }), /only available for the global/);

  const pending = buildRegion('global', { projectRoot: project, globalDownloadUrl: null });
  assert.equal(JSON.parse(fs.readFileSync(path.join(pending, 'edition.json'), 'utf8')).downloadReady, false);
  const pendingDownload = fs.readFileSync(path.join(pending, 'download/index.html'), 'utf8');
  assert.match(pendingDownload, /international installer is being prepared/);
  assert.doesNotMatch(pendingDownload, /href="[^"]+\.exe"/);
  assert.match(fs.readFileSync(path.join(pending, 'purchase/index.html'), 'utf8'), /data-purchases-ready="false"/);

  const saved = path.join(project, 'saved-global');
  assert.equal(path.dirname(saved), project);
  fs.renameSync(upload, saved);
  fs.symlinkSync(saved, upload, 'junction');
  assert.throws(() => buildRegion('global', { projectRoot: project, upload: true }), /symlink directories/);
  assert.ok(fs.existsSync(path.join(saved, 'index.html')), 'Refusing an output junction must preserve its target');
});
