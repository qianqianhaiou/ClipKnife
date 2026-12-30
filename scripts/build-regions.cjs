'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { readFacts, pricingForEdition } = require('./site-facts.cjs');
const { renderEnglish } = require('./render-language.cjs');
const { readEnglishMarkdown } = require('./document-language.cjs');
const { template, normalizeAssets } = require('./build-site.cjs');
const { renderDocument } = require('./prerender-docs.cjs');

const root = path.resolve(__dirname, '..');
const profiles = Object.freeze({
  cn: { origin: 'https://clipknife.cn', language: 'zh-CN', label: '中国大陆版', other: 'global', payments: 'alipay' },
  global: { origin: 'https://clipknife.net', language: 'en', label: 'International', other: 'cn', payments: 'creem' },
});
const escape = value => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

function validateGlobalDownload(value, version) {
  if (!value) return null;
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash
    || ![`/ClipKnife Global_${version}_x64-setup.exe`, `/ClipKnife.Global_${version}_x64-setup.exe`].some(name => decodeURIComponent(url.pathname).endsWith(name))) {
    throw new Error('Global download must be an HTTPS URL for the independently built ClipKnife Global installer at the current version');
  }
  return url.href;
}

function siteSwitch(edition, attributes = '') {
  const global = edition === 'global';
  const other = profiles[profiles[edition].other];
  return `<a${attributes} data-site-switch href="${other.origin}/?edition=${profiles[edition].other}" hreflang="${other.language}" aria-label="${global ? 'Go to the 国内站' : '前往国际站'}">${global ? '国内站' : '国际站'}</a>`;
}

function regionNavigation(edition) {
  if (edition === 'global') return '';
  return `<aside class="region-notice" aria-label="发行地区"><span>中国大陆版 · 订单及授权与国际版分别管理。</span><nav aria-label="站点跳转">${siteSwitch(edition)}</nav></aside>`;
}

function noticePage(edition, route, title, content, redirectTo = null) {
  const policies = [['privacy', '隐私政策', 'Privacy Policy'], ['terms', '服务条款', 'Terms of Service'], ['refund', '退款说明', 'Refund Policy'], ['acceptable-use', '可接受使用政策', 'Acceptable Use Policy']]
    .map(([path, cn, en]) => `<a href="/${path}/${edition === 'global' ? 'en/' : ''}">${edition === 'global' ? en : cn}</a>`).join('');
  return `<!doctype html>
<html lang="${profiles[edition].language}" data-edition="${edition}" data-default-language="${profiles[edition].language}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="no-referrer"><meta name="description" content="${title} · ${profiles[edition].label} · ClipKnife"><title>${title} · ClipKnife</title><link rel="canonical" href="${profiles[edition].origin}${redirectTo || `/${route}/`}">${redirectTo ? `<meta http-equiv="refresh" content="0;url=${redirectTo}">` : ''}<link rel="stylesheet" href="/assets/purchase.css"><link rel="stylesheet" href="/assets/regions.css"></head>
<body>${regionNavigation(edition)}<header class="purchase-header"><a class="purchase-brand" href="/">ClipKnife</a><nav>${edition === 'global' ? siteSwitch(edition) : ''}<a href="/manual/">${edition === 'global' ? 'Manual' : '使用手册'}</a><a href="/">${edition === 'global' ? 'Home' : '首页'}</a></nav></header><main id="main-content" class="purchase-layout"><section><h1>${title}</h1>${content}</section></main><footer class="purchase-footer">${policies}<a href="mailto:support@clipknife.vip">support@clipknife.vip</a></footer></body></html>\n`;
}

function transformText(text, relative, edition, facts, download, projectRoot) {
  if (edition === 'global' && relative === 'llms.txt') {
    return fs.readFileSync(path.join(projectRoot ?? root, 'locales/en/llms.txt'), 'utf8');
  }
  if (edition === 'global' && relative.endsWith('.md')) text = readEnglishMarkdown(relative, projectRoot) ?? text;
  const profile = profiles[edition];
  text = text.replaceAll('https://clipknife.cn', profile.origin);
  if (edition === 'global') {
    // Historical pages must not accidentally deliver a domestic executable either.
    text = text.replace(/https:\/\/[^\s"'<>\])]+\.exe/gi, url => url === facts.downloadUrl && download ? download : `${profile.origin}/download/`);
  }
  if (!relative.endsWith('.html')) return text;
  if (edition === 'cn' && !relative.startsWith('demo/') && !text.includes('data-wechat-widget') && !text.includes('data-wechat-direct')) {
    const style = text.includes('assets/pricing.css') ? '' : '<link rel="stylesheet" href="/assets/pricing.css">\n';
    text = text.replace('</head>', style + '<script src="/assets/wechat-support.js" data-wechat-widget defer></script>\n</head>');
  }
  if (edition === 'global') {
    text = text.replace(/<script\b[^>]*\bdata-wechat-widget\b[^>]*><\/script>/g, '');
    const pricing = pricingForEdition(facts, edition);
    // Price and provider belong to the edition, independently of translation.
    text = text.replace(/<(p|span)\b[^>]*\bdata-cn-offer\b[^>]*>[\s\S]*?<\/\1>/g, '');
    text = text.replace(/(<script\b[^>]*type="application\/ld\+json"[^>]*>)([\s\S]*?)(<\/script>)/g, (_, open, json, close) => {
      const replaceOffer = value => {
        if (Array.isArray(value)) return value.map(replaceOffer);
        if (!value || typeof value !== 'object') return value;
        const result = Object.fromEntries(Object.entries(value).map(([key, item]) => [key, replaceOffer(item)]));
        if (value['@type'] === 'SoftwareApplication' && value.offers) result.offers = { ...result.offers, price: pricing.currentPrice.toFixed(2), priceCurrency: pricing.currency };
        return result;
      };
      return open + JSON.stringify(replaceOffer(JSON.parse(json)), null, 2).replace(/</g, '\\u003c') + close;
    });
    if (relative === 'purchase/index.html') text = text
      .replace(/(<span id="currency">)[^<]*(<\/span>)/, (_, open, close) => open + pricing.currency + close)
      .replace(/(<strong id="price">)[^<]*(<\/strong>)/, (_, open, close) => open + pricing.currentPrice.toFixed(2) + close)
      .replaceAll('支付宝', 'Creem');
  }
  // Ship only this edition's contact block so the correct links also work without JavaScript.
  if (relative === 'index.html') {
    text = text.replace(/<aside\b[^>]*\bdata-home-contact="(cn|global)"[^>]*>[\s\S]*?<\/aside>/g,
      (block, contactEdition) => contactEdition === edition ? block.replace(/\s+hidden(?=[\s>])/, '') : '');
  }
  // Restore the fixed external destination after origin rewriting, including no-JS navigation.
  text = text.replace(/<a\b([^>]*?)\bdata-site-switch\b[^>]*>[\s\S]*?<\/a>/g,
    (_, attributes) => siteSwitch(edition, attributes.trim() ? ` ${attributes.trim()}` : ''));
  text = text.replace(/(<link rel="alternate" hreflang="(zh-CN|en)" href=")https:\/\/clipknife\.(?:cn|net)\//g,
    (_, start, language) => start + (language === 'en' ? profiles.global.origin : profiles.cn.origin) + '/');
  // Every page links directly to this edition's legal pages.
  text = text.replace(/(<a\b[^>]*\bhref=")((?:\.\.\/)*\/?)(terms|refund|privacy|acceptable-use)\/(?:en\/)?("[^>]*>)/g,
    (_, start, prefix, policy, end) => `${start}${prefix}${policy}/${edition === 'global' ? 'en/' : ''}${end}`);
  text = text.replace(/<html\b/, `<html data-edition="${edition}" data-default-language="${profile.language}"`)
    .replace('</head>', '<link rel="stylesheet" href="/assets/regions.css">\n</head>')
    .replace(/(<body\b[^>]*>)/, `$1\n${regionNavigation(edition)}`);
  if (edition === 'global' && !download) {
    text = text.replace(/"downloadUrl"\s*:\s*"[^"]*",?/g, '');
    if (relative === 'purchase/index.html') text = text.replace('<html ', '<html data-purchases-ready="false" ');
  }
  return edition === 'global' ? renderEnglish(text, relative, projectRoot) : text;
}

function writeEnglishPages(projectRoot, output, facts, download, aliases) {
  const locale = path.join(projectRoot, 'locales/en');
  const pages = JSON.parse(fs.readFileSync(path.join(locale, 'pages.json'), 'utf8'));
  const dimensions = JSON.parse(fs.readFileSync(path.join(output, 'assets/image-dimensions.json'), 'utf8'));
  const origin = profiles.global.origin;
  const globalFacts = { ...facts, siteUrl: origin, repositoryUrl: 'https://github.com/qianqianhaiou/ClipKnifeGlobal' };
  const entries = [];
  const validRoute = /^[a-z0-9-]+(?:\/[a-z0-9-]+)*$/;
  for (const page of pages) {
    if (!validRoute.test(page.route) || !/^content\/(?:guide|use-cases)\/[a-z0-9-]+\.md$/.test(page.source)
      || (page.domesticRoute && !validRoute.test(page.domesticRoute))) throw new Error('Invalid international page path');
    const file = `${page.route}/index.html`;
    const target = path.join(output, file);
    if (fs.existsSync(target)) throw new Error(`Duplicate international route: ${page.route}`);
    const url = `${origin}/${page.route}/`;
    const document = { ...page, source: 'docs/' + page.source };
    if (page.domesticRoute) {
      document.chineseUrl = `${profiles.cn.origin}/${page.domesticRoute}/`;
      document.englishUrl = url;
      const mirror = path.join(output, page.domesticRoute, 'index.html');
      const destination = `/${page.route}/`;
      fs.writeFileSync(mirror, noticePage('global', page.domesticRoute, page.label, `<p><a href="${destination}">${escape(page.label)}</a></p>`, destination));
      aliases.push(`${origin}/${page.domesticRoute}/`);
    }
    const markdown = fs.readFileSync(path.join(locale, page.source), 'utf8');
    fs.mkdirSync(path.dirname(path.join(output, page.source)), { recursive: true });
    fs.writeFileSync(path.join(output, page.source), markdown);
    const shell = template(document, globalFacts, markdown, { english: true });
    const rendered = renderDocument(shell, markdown, url, { language: 'en' });
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, transformText(normalizeAssets(rendered, 'docs/' + file, dimensions), file, 'global', facts, download, projectRoot));
    entries.push(`  <url><loc>${url}</loc><lastmod>${page.reviewedAt}</lastmod></url>`);
  }
  return entries.join('\n') + '\n';
}

function buildRegion(edition, { projectRoot = root, globalDownloadUrl, upload = false } = {}) {
  if (!Object.hasOwn(profiles, edition)) throw new Error('Edition must be cn or global');
  if (upload && edition !== 'global') throw new Error('Upload output is only available for the global edition');
  const facts = readFacts(projectRoot);
  const download = validateGlobalDownload(globalDownloadUrl === undefined ? facts.globalDownloadUrl : globalDownloadUrl, facts.version);
  const source = path.join(projectRoot, 'docs');
  const buildRoot = upload ? path.resolve(projectRoot) : path.resolve(projectRoot, '.cache', 'regions');
  const outputName = upload ? 'docs-global' : edition;
  const output = path.resolve(buildRoot, outputName);
  // Refuse junctions/symlinks before recursive cleanup, including parent directories.
  const parents = upload ? [projectRoot] : [projectRoot, path.join(projectRoot, '.cache'), buildRoot];
  for (const candidate of [...parents, output]) {
    if (fs.existsSync(candidate) && fs.lstatSync(candidate).isSymbolicLink()) throw new Error('Regional output cannot contain symlink directories');
  }
  if (path.dirname(output) !== buildRoot || path.basename(output) !== outputName) throw new Error('Unsafe regional output path');
  fs.mkdirSync(buildRoot, { recursive: true });
  if (fs.existsSync(output)) fs.rmSync(output, { recursive: true });
  function copy(directory, relative = '') {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const name = path.posix.join(relative, entry.name);
      const input = path.join(directory, entry.name), target = path.join(output, name);
      if (entry.isSymbolicLink()) throw new Error('Website source cannot contain symlinks');
      if (entry.isDirectory()) { fs.mkdirSync(target, { recursive: true }); copy(input, name); }
      else {
        fs.mkdirSync(path.dirname(target), { recursive: true });
        if (/\.(html|md|xml|txt|json)$/.test(name)) fs.writeFileSync(target, transformText(fs.readFileSync(input, 'utf8'), name, edition, facts, download, projectRoot));
        else fs.copyFileSync(input, target);
      }
    }
  }
  copy(source);
  // Keep old policy URLs usable while serving only the site's reviewed language.
  const aliases = [];
  const policyNames = { terms: ['服务条款', 'Terms of Service'], refund: ['退款说明', 'Refund Policy'], privacy: ['隐私政策', 'Privacy Policy'], 'acceptable-use': ['可接受使用政策', 'Acceptable Use Policy'] };
  for (const policy of Object.keys(policyNames)) {
    const route = edition === 'global' ? policy : `${policy}/en`;
    const target = `/${policy}/${edition === 'global' ? 'en/' : ''}`;
    const name = policyNames[policy][edition === 'global' ? 1 : 0];
    const title = edition === 'global' ? `Continue to ${name}` : `前往${name}`;
    const content = `<p><a href="${target}">${edition === 'global' ? 'Continue to the English policy' : '继续阅读中文政策'}</a></p>`;
    fs.writeFileSync(path.join(output, route, 'index.html'), noticePage(edition, route, title, content, target));
    aliases.push(`${profiles[edition].origin}/${route}/`);
  }
  const sitemap = path.join(output, 'sitemap.xml');
  const englishEntries = edition === 'global' ? writeEnglishPages(projectRoot, output, facts, download, aliases) : '';
  fs.writeFileSync(sitemap, fs.readFileSync(sitemap, 'utf8').replace(/\s*<url>\s*<loc>([^<]+)<\/loc>[\s\S]*?<\/url>/g,
    (entry, url) => aliases.includes(url) ? '' : entry).replace('</urlset>', englishEntries + '</urlset>'));
  if (edition === 'global') {
    const content = download
      ? `<p>Windows x64 · Version ${facts.version}</p><p>Use this edition with licenses purchased on clipknife.net.</p><a class="button-primary" href="${escape(download)}">Download ClipKnife Global</a>`
      : '<p>The international installer is being prepared. No download is available yet.</p><p>The China edition installer cannot redeem international licenses. Please wait for the international release.</p>';
    fs.writeFileSync(path.join(output, 'download/index.html'), noticePage('global', 'download', 'International download', content));
  }
  // The provider identifies the integration; actual availability comes from the server catalog.
  fs.writeFileSync(path.join(output, 'edition.json'), JSON.stringify({ edition, origin: profiles[edition].origin, defaultLanguage: profiles[edition].language, version: facts.version, downloadReady: edition === 'cn' || Boolean(download), payments: profiles[edition].payments }, null, 2) + '\n');
  // Cached scripts and styles must agree with the HTML shipped in the same release.
  const versions = new Map();
  const versionAsset = (_, start, src, end) => {
    const asset = src.slice(src.indexOf('assets/'));
    if (!versions.has(asset)) versions.set(asset, createHash('sha256').update(fs.readFileSync(path.join(output, asset))).digest('hex').slice(0,16));
    return `${start}${src}?v=${versions.get(asset)}${end}`;
  };
  for (const name of fs.readdirSync(output, { recursive: true }).filter(name => name.endsWith('.html'))) {
    const file = path.join(output, name);
    const html = fs.readFileSync(file, 'utf8')
      .replace(/(<script\b[^>]*\bsrc=")((?:\.\.\/)*\/?assets\/(?:docs|site-region|home-i18n|purchase|purchase-core|purchase-i18n|demo\/entry)\.js)(?:\?v=[a-f0-9]+)?("[^>]*>)/g, versionAsset)
      .replace(/(<link\b(?=[^>]*\brel="stylesheet")[^>]*\bhref=")((?:\.\.\/)*\/?assets\/[^"?#]+\.css)(?:\?v=[a-f0-9]+)?("[^>]*>)/g, versionAsset);
    fs.writeFileSync(file, html);
  }
  return output;
}

if (require.main === module) {
  const [edition, option, ...extra] = process.argv.slice(2);
  if (!['cn', 'global', 'all'].includes(edition) || extra.length || (option !== undefined && option !== '--upload') || (option === '--upload' && edition !== 'global')) {
    throw new Error('Usage: node scripts/build-regions.cjs cn|global|all [--upload (global only)]');
  }
  const download = process.env.CLIPKNIFE_GLOBAL_DOWNLOAD_URL;
  for (const value of edition === 'all' ? ['cn', 'global'] : [edition]) console.log(buildRegion(value, { globalDownloadUrl: download, upload: option === '--upload' }));
}
module.exports = { buildRegion, profiles, validateGlobalDownload, transformText };
