'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { readFacts, applicationSchema } = require('./site-facts.cjs');
const { renderDocument, renderPage } = require('./prerender-docs.cjs');
const { renderMarkdown } = require('../docs/assets/docs.js');
const escape = (value) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const plain = (value) => value.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&');
const json = (value) => JSON.stringify(value, null, 2).replace(/</g, '\\u003c');
const hash = (bytes) => crypto.createHash('sha256').update(bytes).digest('hex');
const validDate = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
function files(root, directory) {
  return fs.readdirSync(path.join(root, directory), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, 'en')).flatMap((entry) => {
    const file = `${directory}/${entry.name}`;
    return entry.isDirectory() ? files(root, file) : [file];
  });
}
function faqEntities(markdown, { sectionOnly = false } = {}) {
  const html = renderMarkdown(markdown).html;
  const content = sectionOnly ? html.match(/<h2 id="faq">FAQ<\/h2>([\s\S]*?)(?=<h2\b|$)/)?.[1] ?? '' : html;
  const headings = sectionOnly
    ? /<h3\b[^>]*>([\s\S]*?)<\/h3>([\s\S]*?)(?=<h3\b|$)/g
    : /<h2\b[^>]*>([\s\S]*?)<\/h2>([\s\S]*?)(?=<h2\b|$)/g;
  return [...content.matchAll(headings)]
    .filter((match) => /[？?]/.test(plain(match[1])))
    .map((match) => ({ '@type': 'Question', name: plain(match[1]), acceptedAnswer: {
      '@type': 'Answer', text: plain(match[2]).replace(/\s+/g, ' ').trim(),
    } }));
}
function template(page, facts, markdown, { english = false } = {}) {
  const prefix = '../'.repeat(page.route.split('/').length);
  const url = `${facts.siteUrl}/${page.route}/`;
  const policy = page.route.match(/^(terms|refund|privacy|acceptable-use)(?:\/en)?$/)?.[1];
  const englishAlternate = policy ? `${facts.siteUrl}/${policy}/en/` : page.englishUrl;
  const en = english || Boolean(policy && page.route.endsWith('/en'));
  const language = en ? 'en' : 'zh-CN';
  const labels = { '首页': 'Home', '使用场景': 'Use cases', '使用手册': 'User manual', '常见问题': 'FAQ', '更新日志': 'Changelog', '下载': 'Download' };
  const label = (text) => en ? labels[text] : text;
  const title = renderMarkdown(markdown).toc.find((entry) => entry.level === 1)?.text;
  if (!title) throw new Error(`Missing title: ${page.source}`);
  const isScene = page.route.startsWith('scenes/') || page.route.startsWith('use-cases/');
  const isBlog = page.route.startsWith('blog/');
  const isComparisonIndex = page.route === 'compare';
  const isGuide = isBlog || isComparisonIndex || page.route.startsWith('guide/') || page.section === 'guide';
  const articleQuestions = isScene || isGuide ? faqEntities(markdown, { sectionOnly: true }) : [];
  const applicableVersion = page.route.match(/^changelog\/v(\d+\.\d+\.\d+)$/)?.[1] ?? facts.version;
  const reviewLabel = isGuide || isScene || page.route === 'scenes' ? (en ? 'Updated' : '更新于')
    : policy ? (en ? 'Updated' : '更新日期') : `适用版本 ${applicableVersion} · 核对日期`;
  const type = page.route === 'about' ? 'AboutPage' : page.route === 'faq' ? 'FAQPage' : isScene || isGuide || page.route.startsWith('changelog/') ? 'Article' : 'WebPage';
  const schema = {
    '@context': 'https://schema.org', '@graph': [
      { '@type': type, '@id': `${url}#page`, url, name: title, ...(type === 'Article' ? { headline: title } : {}),
        description: page.description, inLanguage: language, dateModified: page.reviewedAt,
        author: { '@type': 'Person', '@id': `${facts.siteUrl}/#author`, name: facts.author, url: facts.authorUrl },
        isPartOf: { '@id': `${facts.siteUrl}/#website` }, mainEntityOfPage: url,
        ...(page.route === 'faq' ? { mainEntity: faqEntities(markdown) } : {}),
        ...(articleQuestions.length ? { hasPart: { '@id': `${url}#faq` } } : {}),
        ...(page.route === 'download' ? { mainEntity: { '@id': `${facts.siteUrl}/#software` } } : {}),
      },
      ...(articleQuestions.length ? [{ '@type': 'FAQPage', '@id': `${url}#faq`, inLanguage: language, mainEntity: articleQuestions }] : []),
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: label('首页'), item: `${facts.siteUrl}/` },
        ...(isScene ? [{ '@type': 'ListItem', position: 2, name: label('使用场景'), item: `${facts.siteUrl}/scenes/` }] : []),
        { '@type': 'ListItem', position: isScene ? 3 : 2, name: page.label, item: url },
      ] },
      ...(page.route === 'download' ? [applicationSchema(facts)] : []),
    ],
  };
  const nav = [['scenes', '使用场景'], ['manual', '使用手册'], ['faq', '常见问题'], ['changelog', '更新日志'], ['download', '下载']]
    .map(([route, text]) => `<a href="${prefix}${route}/"${page.route === route ? ' aria-current="page"' : ''}>${label(text)}</a>`).join('\n');
  return `<!DOCTYPE html>
<html lang="${language}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escape(page.title)}</title>
  <meta name="description" content="${escape(page.description)}" />
  <meta name="theme-color" content="#000000" />
  <link rel="canonical" href="${url}" />
${englishAlternate ? `  <link rel="alternate" hreflang="zh-CN" href="${escape(page.chineseUrl ?? `${facts.siteUrl}/${policy || page.route}/`)}" />\n  <link rel="alternate" hreflang="en" href="${escape(englishAlternate)}" />\n` : ''}\
  <link rel="icon" type="image/png" href="${prefix}assets/icon.png" />
  <link rel="stylesheet" href="${prefix}assets/utilities.css" />
  <link rel="stylesheet" href="${prefix}assets/styles.css" />
  <meta property="og:type" content="${type === 'Article' ? 'article' : 'website'}" />
  <meta property="og:title" content="${escape(page.title)}" />
  <meta property="og:description" content="${escape(page.description)}" />
  <meta property="og:url" content="${url}" />
  <meta property="og:image" content="${facts.siteUrl}/assets/icon.png" />
  <script type="application/ld+json">${json(schema)}</script>
</head>
<body class="guide-page${isGuide ? ' selection-guide' : ''}${isComparisonIndex ? ' comparison-index' : ''}">
<a class="skip-link" href="#main-content">${en ? 'Skip to content' : '跳转到正文'}</a>
  <header class="doc-header">
    <a href="${prefix}" class="doc-brand" aria-label="${en ? 'ClipKnife home' : '返回素刀首页'}"><img src="${prefix}assets/icon.png" alt="" /><span>${en ? 'ClipKnife' : '素刀 · ClipKnife'}</span></a>
    <nav class="doc-nav" aria-label="${en ? 'Website navigation' : '官网导航'}">${nav}</nav>
  </header>
  <main id="main-content" class="doc-shell">
    <aside class="doc-sidebar" aria-label="${en ? 'Page contents' : '页面目录'}"><p class="doc-sidebar-title">${en ? 'Contents' : '目录'}</p><nav id="docToc"></nav></aside>
    <article class="doc-article">
      <p class="doc-kicker"><a href="${prefix}">${label('首页')}</a> / ${isScene ? `<a href="${prefix}scenes/">${label('使用场景')}</a> / ` : ''}${escape(page.label)}</p>
      <p class="doc-review">${reviewLabel} <time datetime="${page.reviewedAt}">${page.reviewedAt}</time> · <a href="${prefix}about/">${escape(facts.author)}</a></p>
${policy ? `      <nav class="doc-nav" aria-label="${en ? 'Switch site' : '站点跳转'}"><a data-site-switch href="https://clipknife.${en ? 'cn/?edition=cn' : 'net/?edition=global'}" hreflang="${en ? 'zh-CN' : 'en'}" aria-label="${en ? 'Go to the 国内站' : '前往国际站'}">${en ? '国内站' : '国际站'}</a></nav>\n` : ''}\
      <div id="docStatus" class="doc-status" hidden>${en ? 'Loading document' : '正在加载文档'}</div>
      <div class="doc-content" data-doc-src="${prefix}${page.source.slice('docs/'.length)}"></div>
    </article>
  </main>
  <footer class="geo-footer" aria-label="${en ? 'Product information' : '产品资料'}">
    <a href="${prefix}download/">${en ? 'Download and pricing' : '下载与价格'}</a><a href="${prefix}requirements/">${en ? 'System requirements' : '系统要求'}</a><a href="${prefix}privacy/${en ? 'en/' : ''}">${en ? 'Privacy Policy' : '隐私政策'}</a><a href="${prefix}about/">${en ? 'About ClipKnife' : '关于素刀'}</a>
    <a href="${prefix}terms/${en ? 'en/' : ''}">${en ? 'Terms of Service' : '服务条款'}</a><a href="${prefix}refund/${en ? 'en/' : ''}">${en ? 'Refund Policy' : '退款说明'}</a><a href="${prefix}acceptable-use/${en ? 'en/' : ''}">${en ? 'Acceptable Use Policy' : '可接受使用政策'}</a><a href="mailto:support@clipknife.vip">support@clipknife.vip</a>
    <a href="${facts.repositoryUrl}/issues">${en ? 'Report an issue' : '反馈问题'}</a>
  </footer>
  <script src="${prefix}assets/docs.js"></script>
${policy ? `  <script src="${prefix}assets/site-region.js"></script>\n` : ''}\
</body>
</html>
`;
}
function normalizeAssets(html, file, dimensions) {
  const directory = path.posix.dirname(file.slice('docs/'.length));
  const prefix = directory === '.' ? '' : '../'.repeat(directory.split('/').length);
  html = html.replace(/\s*<link\b[^>]*(?:fonts\.googleapis\.com|fonts\.gstatic\.com)[^>]*>/g, '');
  html = html.replace(/<script src="https:\/\/cdn\.tailwindcss\.com"><\/script>/g, `<link rel="stylesheet" href="${prefix}assets/utilities.css" />`);
  return html.replace(/<img\b[^>]*>/g, (tag) => {
    const src = tag.match(/\bsrc="([^"]+)"/)?.[1];
    if (!src || /^(?:[a-z]+:|\/\/)/i.test(src)) return tag;
    const key = path.posix.normalize(path.posix.join(directory, src));
    const size = dimensions[key];
    if (!size) throw new Error(`Missing image metadata: ${file}: ${src}`);
    if (Number(tag.match(/\bwidth="(\d+)"/)?.[1]) === size.width && Number(tag.match(/\bheight="(\d+)"/)?.[1]) === size.height) return tag;
    return tag.replace(/\s+(?:width|height)="[^"]*"/g, '').replace(/\s*\/?>(?=$)/, ` width="${size.width}" height="${size.height}" />`);
  });
}
function run(mode, root = path.resolve(__dirname, '..')) {
  if (!['--write', '--check'].includes(mode)) throw new Error('Use --write or --check');
  const inputs = new Map();
  const read = (file) => { const bytes = fs.readFileSync(path.join(root, file)); inputs.set(file, bytes); return bytes.toString('utf8'); };
  read('manual/site-facts.json');
  const facts = readFacts(root);
  const pages = JSON.parse(read('manual/site-pages.json'));
  const audit = JSON.parse(read('manual/content-review.json'));
  const reviewedAt = audit.reviewed_at ?? facts.reviewedAt;
  if (!validDate(reviewedAt) || reviewedAt < facts.reviewedAt) throw new Error('Invalid content review date');
  const dimensions = JSON.parse(read('docs/assets/image-dimensions.json'));
  if (audit.approved_version !== facts.version || !audit.sources || typeof audit.sources !== 'object') throw new Error('Content review must match the public version');
  const source = (file) => {
    if (!/^docs\/content\/(?:[a-z0-9.-]+\/)*[a-z0-9.-]+\.md$/.test(file)) throw new Error(`Invalid source path: ${file}`);
    const content = read(file);
    if (content.includes('\r')) throw new Error(`Reviewed source must use LF line endings: ${file}`);
    if (audit.sources[file] !== hash(inputs.get(file))) throw new Error(`Unreviewed or changed source: ${file}`);
    return content;
  };
  const output = new Map();
  const contentChanges = new Set(['docs/index.html', 'docs/changelog/index.html', 'docs/scenes/search-video-content/index.html']);
  const pageDates = new Map();
  for (const page of pages) {
    const file = `docs/${page.route}/index.html`;
    if (!/^[a-z0-9.-]+(?:\/[a-z0-9.-]+)*$/.test(page.route) || page.route.includes('..') || pageDates.has(file)) throw new Error('Invalid or duplicate page route');
    if (!validDate(page.reviewedAt) || page.reviewedAt < facts.reviewedAt || page.reviewedAt > reviewedAt) throw new Error('Page review date must be within the reviewed content period');
    pageDates.set(file, page.reviewedAt);
    const markdown = source(page.source);
    output.set(file, renderDocument(template(page, facts, markdown), markdown, `${facts.siteUrl}/${page.route}/`));
    contentChanges.add(file);
  }
  for (const file of files(root, 'docs').filter((file) => file.endsWith('.html'))) {
    const original = read(file);
    if (output.has(file)) continue;
    const version = file.match(/^docs\/changelog\/(v\d+\.\d+\.\d+)\/index.html$/)?.[1];
    const rendered = version ? renderPage(original, source(`docs/content/changelog/${version}.md`), `${facts.siteUrl}/changelog/${version}/`) : original;
    if (version && original.match(/data-doc-source-sha256="([^"]+)"/)?.[1] !== rendered.match(/data-doc-source-sha256="([^"]+)"/)?.[1]) contentChanges.add(file);
    output.set(file, rendered);
  }
  let home = output.get('docs/index.html');
  home = home.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, `<script type="application/ld+json">${json(applicationSchema(facts, facts.pricing.promotionalPrice))}</script>`);
  home = home.replace(/(<meta\s+(?:name="description"|property="og:description"|name="twitter:description")\s+content=")[^"]*/g, `$1${escape(facts.description)}`);
  output.set('docs/index.html', home);
  for (const [file, html] of output) output.set(file, normalizeAssets(html, file, dimensions));
  let sitemap = read('docs/sitemap.xml');
  const locations = new Set();
  sitemap = sitemap.replace(/<url>([\s\S]*?)<\/url>/g, (entry, body) => {
    const url = body.match(/<loc>([^<]+)<\/loc>/)?.[1];
    if (!url || locations.has(url) || !url.startsWith(`${facts.siteUrl}/`)) throw new Error('Invalid sitemap entry');
    locations.add(url);
    const file = 'docs' + new URL(url).pathname + 'index.html';
    if (!output.has(file)) throw new Error(`Sitemap page missing: ${url}`);
    const original = inputs.get(file)?.toString('utf8');
    return contentChanges.has(file) && output.get(file) !== original ? entry.replace(/<lastmod>[^<]+<\/lastmod>/, `<lastmod>${pageDates.get(file) ?? reviewedAt}</lastmod>`) : entry;
  });
  for (const [file] of output) {
    const url = facts.siteUrl + '/' + file.slice('docs/'.length).replace(/index\.html$/, '');
    if (!locations.has(url)) sitemap = sitemap.replace('</urlset>', `  <url><loc>${url}</loc><lastmod>${pageDates.get(file) ?? reviewedAt}</lastmod></url>\n</urlset>`);
  }
  output.set('docs/sitemap.xml', sitemap);
  const changed = [...output].filter(([file, content]) => inputs.get(file)?.toString('utf8') !== content);
  if (mode === '--check' && changed.length) throw new Error(`Stale site output: ${changed.map(([file]) => file).join(', ')}`);
  // No output is written until all reviewed sources and existing pages have been rechecked.
  for (const [file, bytes] of inputs) if (!fs.readFileSync(path.join(root, file)).equals(bytes)) throw new Error(`Input changed during generation: ${file}`);
  if (mode === '--write') for (const [file, content] of changed) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), content);
  }
  return { pages: output.size - 1, changed: changed.length };
}
module.exports = { run, template, faqEntities, normalizeAssets };
if (require.main === module) {
  try {
    if (process.argv.length !== 3) throw new Error('Use --write or --check');
    console.log(JSON.stringify(run(process.argv[2])));
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
