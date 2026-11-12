'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { readFacts } = require('./site-facts.cjs');
const { renderEnglish } = require('./render-language.cjs');

const root = path.resolve(__dirname, '..');
const profiles = Object.freeze({
  cn: { origin: 'https://clipknife.cn', language: 'zh-CN', label: '中国大陆版', other: 'global' },
  global: { origin: 'https://clipknife.net', language: 'en', label: 'International', other: 'cn' },
});
const escape = value => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

function validateGlobalDownload(value, version) {
  if (!value) return null;
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash
    || !decodeURIComponent(url.pathname).endsWith(`/ClipKnife Global_${version}_x64-setup.exe`)) {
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
  const note = edition === 'cn'
    ? '中国大陆版 · 授权与国际版分别管理。国内购买暂未开放。'
    : 'International edition · Licenses and purchases are separate from the China edition. Some documentation is currently in Chinese.';
  return `<aside class="region-notice" aria-label="${edition === 'global' ? 'Edition' : '发行地区'}"><span>${note}</span><nav aria-label="${edition === 'global' ? 'Switch site' : '站点跳转'}">${siteSwitch(edition)}</nav></aside>`;
}

function noticePage(edition, route, title, content, redirectTo = null) {
  return `<!doctype html>
<html lang="${profiles[edition].language}" data-edition="${edition}" data-default-language="${profiles[edition].language}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="no-referrer"><meta name="description" content="${title} · ${profiles[edition].label} · ClipKnife"><title>${title} · ClipKnife</title><link rel="canonical" href="${profiles[edition].origin}${redirectTo || `/${route}/`}">${redirectTo ? `<meta http-equiv="refresh" content="0;url=${redirectTo}">` : ''}<link rel="stylesheet" href="/assets/purchase.css"><link rel="stylesheet" href="/assets/regions.css"></head>
<body>${regionNavigation(edition)}<header class="purchase-header"><a class="purchase-brand" href="/">ClipKnife</a><nav><a href="/manual/">${edition === 'global' ? 'Manual' : '使用手册'}</a><a href="/">${edition === 'global' ? 'Home' : '首页'}</a></nav></header><main id="main-content" class="purchase-layout"><section><h1>${title}</h1>${content}</section></main><footer class="purchase-footer"><a href="mailto:support@clipknife.vip">support@clipknife.vip</a></footer></body></html>\n`;
}

function transformText(text, relative, edition, facts, download) {
  const profile = profiles[edition];
  text = text.replaceAll('https://clipknife.cn', profile.origin);
  if (edition === 'cn' && !relative.includes('changelog/')) {
    text = text.replaceAll('素刀的 Creem 买断价为', '国际版的 Creem 买断价为')
      .replaceAll('买断标价为 USD 19.90。', '国际版买断标价为 USD 19.90。国内购买暂未开放，暂无人民币正式售价。')
      .replaceAll('"priceCurrency": "USD"', '"priceCurrency": "CNY"');
  }
  if (edition === 'global') {
    // Historical pages must not accidentally deliver a domestic executable either.
    text = text.replace(/https:\/\/[^\s"'<>\])]+\.exe/gi, url => url === facts.downloadUrl && download ? download : `${profile.origin}/download/`);
  }
  if (!relative.endsWith('.html')) return text;
  // Restore the fixed external destination after origin rewriting, including no-JS navigation.
  text = text.replace(/<a\b([^>]*?)\bdata-site-switch\b[^>]*>[\s\S]*?<\/a>/g,
    (_, attributes) => siteSwitch(edition, attributes.trim() ? ` ${attributes.trim()}` : ''));
  text = text.replace(/<link rel="alternate" hreflang="(zh-CN|en)" href="[^"]*\/(terms|refund)(?:\/en)?\/" \/>/g,
    (_, language, policy) => `<link rel="alternate" hreflang="${language}" href="${language === 'en' ? profiles.global.origin : profiles.cn.origin}/${policy}/${language === 'en' ? 'en/' : ''}" />`);
  text = text.replace(/<html\b/, `<html data-edition="${edition}" data-default-language="${profile.language}"`)
    .replace('</head>', '<link rel="stylesheet" href="/assets/regions.css">\n</head>')
    .replace(/(<body\b[^>]*>)/, `$1\n${regionNavigation(edition)}`);
  if (relative === 'index.html' && edition === 'cn') {
    text = text.replaceAll('买断价19.90美元，', '国内购买暂未开放，')
      .replaceAll('素刀采用 19.90 美元买断制。', '国内购买暂未开放。')
      .replaceAll('19.90 美元', '国内购买暂未开放')
      .replaceAll("'国内购买暂未开放': 'USD 19.90'", "'国内购买暂未开放': 'Purchases for the China edition are not available yet'")
      .replaceAll('"priceCurrency": "USD"', '"priceCurrency": "CNY"');
  }
  if (edition === 'global' && !download) {
    text = text.replace(/"downloadUrl"\s*:\s*"[^"]*",?/g, '');
    if (relative === 'purchase/index.html') text = text.replace('<html ', '<html data-purchases-ready="false" ');
  }
  return edition === 'global' ? renderEnglish(text, relative) : text;
}

function buildRegion(edition, { projectRoot = root, globalDownloadUrl = null } = {}) {
  if (!Object.hasOwn(profiles, edition)) throw new Error('Edition must be cn or global');
  const facts = readFacts(projectRoot);
  const download = validateGlobalDownload(globalDownloadUrl, facts.version);
  const source = path.join(projectRoot, 'docs');
  const buildRoot = path.resolve(projectRoot, '.cache', 'regions');
  const output = path.resolve(buildRoot, edition);
  // Refuse junctions/symlinks before recursive cleanup, including parent directories.
  for (const candidate of [projectRoot, path.join(projectRoot, '.cache'), buildRoot, output]) {
    if (fs.existsSync(candidate) && fs.lstatSync(candidate).isSymbolicLink()) throw new Error('Regional output cannot contain symlink directories');
  }
  if (path.dirname(output) !== buildRoot || !['cn', 'global'].includes(path.basename(output))) throw new Error('Unsafe regional output path');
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
        if (/\.(html|md|xml|txt|json)$/.test(name)) fs.writeFileSync(target, transformText(fs.readFileSync(input, 'utf8'), name, edition, facts, download));
        else fs.copyFileSync(input, target);
      }
    }
  }
  copy(source);
  // Keep old policy URLs usable while serving only the site's reviewed language.
  const aliases = [];
  for (const policy of ['terms', 'refund']) {
    const route = edition === 'global' ? policy : `${policy}/en`;
    const target = `/${policy}/${edition === 'global' ? 'en/' : ''}`;
    const name = policy === 'terms' ? (edition === 'global' ? 'Terms of Service' : '服务条款') : (edition === 'global' ? 'Refund Policy' : '退款说明');
    const title = edition === 'global' ? `Continue to ${name}` : `前往${name}`;
    const content = `<p><a href="${target}">${edition === 'global' ? 'Continue to the English policy' : '继续阅读中文政策'}</a></p>`;
    fs.writeFileSync(path.join(output, route, 'index.html'), noticePage(edition, route, title, content, target));
    aliases.push(`${profiles[edition].origin}/${route}/`);
  }
  const sitemap = path.join(output, 'sitemap.xml');
  fs.writeFileSync(sitemap, fs.readFileSync(sitemap, 'utf8').replace(/\s*<url>\s*<loc>([^<]+)<\/loc>[\s\S]*?<\/url>/g,
    (entry, url) => aliases.includes(url) ? '' : entry));
  if (edition === 'cn') {
    const file = path.join(output, 'assets/home-i18n.js');
    fs.writeFileSync(file, fs.readFileSync(file, 'utf8')
      .replaceAll('买断价19.90美元，', '国内购买暂未开放，')
      .replaceAll('素刀采用 19.90 美元买断制。', '国内购买暂未开放。')
      .replaceAll('19.90 美元', '国内购买暂未开放')
      .replaceAll('ClipKnife costs USD 19.90 as a one-time purchase.', 'Purchases for the China edition are not available yet.')
      .replaceAll('The one-time purchase price is USD 19.90.', 'Purchases for the China edition are not available yet.'));
  }
  if (edition === 'cn') {
    fs.writeFileSync(path.join(output, 'purchase/index.html'), noticePage('cn', 'purchase', '国内购买暂未开放', '<p>国内版目前可下载公测体验。付费通道开放后，会在本页公布人民币价格和购买方式。</p><p>国际版 USD 19.90 的 Creem 订单及激活码仅适用于国际版。</p><a class="button-primary" href="/download/">下载国内版</a>'));
  } else {
    const content = download
      ? `<p>Windows x64 · Version ${facts.version}</p><p>Use this edition with licenses purchased on clipknife.net.</p><a class="button-primary" href="${escape(download)}">Download ClipKnife Global</a>`
      : '<p>The international installer is being prepared. No download is available yet.</p><p>The China edition installer cannot redeem international licenses. Please wait for the international release.</p>';
    fs.writeFileSync(path.join(output, 'download/index.html'), noticePage('global', 'download', 'International download', content));
  }
  fs.writeFileSync(path.join(output, 'edition.json'), JSON.stringify({ edition, origin: profiles[edition].origin, defaultLanguage: profiles[edition].language, version: facts.version, downloadReady: edition === 'cn' || Boolean(download), payments: edition === 'global' ? 'creem' : 'disabled' }, null, 2) + '\n');
  // Cached language scripts must agree with the HTML shipped in the same release.
  const versions = new Map();
  for (const name of fs.readdirSync(output, { recursive: true }).filter(name => name.endsWith('.html'))) {
    const file = path.join(output, name);
    const html = fs.readFileSync(file, 'utf8').replace(/(<script\b[^>]*\bsrc=")((?:\.\.\/)*\/?assets\/(?:site-region|home-i18n|purchase-i18n|demo\/entry)\.js)(?:\?v=[a-f0-9]+)?("[^>]*>)/g, (_, start, src, end) => {
      const asset = src.slice(src.indexOf('assets/'));
      if (!versions.has(asset)) versions.set(asset, createHash('sha256').update(fs.readFileSync(path.join(output, asset))).digest('hex').slice(0,16));
      return `${start}${src}?v=${versions.get(asset)}${end}`;
    });
    fs.writeFileSync(file, html);
  }
  return output;
}

if (require.main === module) {
  const edition = process.argv[2];
  const download = process.env.CLIPKNIFE_GLOBAL_DOWNLOAD_URL;
  for (const value of edition === 'all' ? ['cn', 'global'] : [edition]) console.log(buildRegion(value, { globalDownloadUrl: download }));
}
module.exports = { buildRegion, profiles, validateGlobalDownload, transformText };
