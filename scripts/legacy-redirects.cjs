'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { readFacts } = require('./site-facts.cjs');
function destination(hostname, pathname, search = '', fragment = '') {
  if (!['qianqianhaiou.github.io', 'clipknife.netlify.app', 'www.clipknife.cn'].includes(hostname.toLowerCase())) return null;
  if (!pathname.startsWith('/') || pathname.startsWith('//') || pathname.includes('\\')) throw new Error('Invalid legacy path');
  if (hostname.toLowerCase() === 'qianqianhaiou.github.io') pathname = pathname.replace(/^\/ClipKnife(?:\/|$)/i, '/');
  return 'https://clipknife.cn' + pathname + search + fragment;
}
function build(root = path.resolve(__dirname, '..')) {
  const facts = readFacts(root);
  const routes = [...fs.readFileSync(path.join(root, 'docs/sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => {
    const url = new URL(match[1]);
    if (url.origin !== facts.siteUrl || !/^\/(?:[a-z0-9.-]+\/)*$/.test(url.pathname) || url.pathname.includes('..')) throw new Error('Invalid migration route');
    return url.pathname;
  });
  // Prepared artifacts only. This directory is never a deployment target by itself.
  const output = path.resolve(root, '.cache/legacy-redirects/github-pages');
  const expected = path.resolve(root, '.cache') + path.sep;
  if (!output.startsWith(expected)) throw new Error('Output must remain in the task cache');
  const script = `(${destination.toString()});`;
  for (const route of [...routes, '/404.html']) {
    const file = path.join(output, route.slice(1), route.endsWith('/') ? 'index.html' : '');
    const target = facts.siteUrl + (route === '/404.html' ? '/' : route);
    const html = `<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>素刀官网已迁移</title><link rel="canonical" href="${target}"><script>const destination = ${script}\nconst target = destination(location.hostname, location.pathname, location.search, location.hash); if (target) location.replace(target);</script></head><body><h1>素刀官网已迁移</h1><p><a href="${target}">继续访问素刀官网对应页面</a></p><p>请更新收藏地址；此页面是静态迁移提示。</p></body></html>\n`;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, html);
  }
  return { pages: routes.length + 1, directory: '.cache/legacy-redirects/github-pages', deployed: false };
}
module.exports = { destination, build };
if (require.main === module) {
  try {
    if (process.argv.length !== 3 || process.argv[2] !== '--build') throw new Error('Use --build');
    console.log(JSON.stringify(build()));
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
