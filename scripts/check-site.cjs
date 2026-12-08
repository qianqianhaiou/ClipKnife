'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { readFacts } = require('./site-facts.cjs');
const decode = (value) => value.replace(/&(?:amp|quot|lt|gt|apos|#39);/g, entity => ({ '&amp;': '&', '&quot;': '"', '&lt;': '<', '&gt;': '>', '&apos;': "'", '&#39;': "'" })[entity]);
function check(root = path.resolve(__dirname, '..'), options = {}) {
  const facts = options.facts ?? readFacts(root);
  const docs = options.docs ?? path.join(root, 'docs');
  const files = fs.readdirSync(docs, { recursive: true }).filter((file) => file.endsWith('.html')).map((file) => file.replace(/\\/g, '/'));
  const pages = new Map(files.map((file) => ['/' + file.replace(/index\.html$/, ''), fs.readFileSync(path.join(docs, file), 'utf8')]));
  const errors = [];
  const redirects = new Map();
  for (const [route, html] of pages) {
    const refresh = html.match(/<meta\b[^>]*http-equiv="refresh"[^>]*content="([^"]+)"/i)?.[1];
    if (!refresh) continue;
    const target = refresh.match(/^0;url=(\/[a-z0-9/-]+\/)$/)?.[1];
    if (!target || target === route || !pages.has(target)) errors.push(`${route}: invalid static redirect`);
    else redirects.set(route, target);
  }
  for (const [route, target] of redirects) if (redirects.has(target)) errors.push(`${route}: redirect chains are not allowed`);
  const edges = new Map();
  const guideSources = new Map([
    '/compare/', '/blog/multi-drive-video-library/', '/blog/find-person-in-videos/',
    '/scenes/aerial-footage/', '/scenes/search-broll-footage/',
  ].filter(route => pages.has(route)).map(route => [route, new Set()]));
  const descriptions = new Set();
  let references = 0;
  for (const [route, html] of pages) {
    const canonical = [...html.matchAll(/<link\b[^>]*rel="canonical"[^>]*href="([^"]+)"[^>]*>/g)];
    if (canonical.length !== 1 || canonical[0][1] !== facts.siteUrl + (redirects.get(route) || route)) errors.push(`${route}: canonical must match route or redirect target`);
    if ([...html.matchAll(/<h1\b/g)].length !== 1) errors.push(`${route}: expected exactly one static H1`);
    const description = html.match(/<meta\b[^>]*name="description"[^>]*content="([^"]+)"/)?.[1];
    if (!description || descriptions.has(description)) errors.push(`${route}: missing or duplicate description`);
    descriptions.add(description);
    if (/cdn\.tailwindcss\.com|fonts\.googleapis\.com|fonts\.gstatic\.com/.test(html)) errors.push(`${route}: remote rendering dependency`);
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => decode(match[1]));
    if (ids.length !== new Set(ids).size) errors.push(`${route}: duplicate IDs`);
    for (const image of html.matchAll(/<img\b[^>]*>/g)) {
      if (!/\balt="[^"]*"/.test(image[0]) || !/\bwidth="[1-9]\d*"/.test(image[0]) || !/\bheight="[1-9]\d*"/.test(image[0])) errors.push(`${route}: missing image alt/dimensions: ${image[0]}`);
    }
    const links = [];
    const countsAsSource = route !== '/' && route !== '/faq/' && !redirects.has(route);
    for (const tag of html.matchAll(/<(?:a|link|script|img|iframe|source)\b[^>]*>/g)) {
      const raw = tag[0].match(/\b(?:href|src)="([^"]+)"/)?.[1];
      if (!raw || /^(?:mailto:|tel:|data:|blob:)/i.test(raw)) continue;
      let url;
      try { url = new URL(decode(raw), facts.siteUrl + route); } catch { errors.push(`${route}: invalid URL ${raw}`); continue; }
      if (url.origin !== facts.siteUrl) continue;
      references++;
      const pathname = decodeURIComponent(url.pathname);
      const file = path.resolve(docs, '.' + pathname);
      if (!file.startsWith(docs + path.sep) && file !== docs) { errors.push(`${route}: escaping path ${raw}`); continue; }
      const target = path.join(file, pathname.endsWith('/') ? 'index.html' : '');
      if (!fs.existsSync(target)) { errors.push(`${route}: missing ${raw}`); continue; }
      const targetRoute = url.pathname.replace(/index\.html$/, '');
      if (pages.has(targetRoute)) {
        if (/^<a\b/.test(tag[0])) {
          links.push(targetRoute);
          if (countsAsSource && targetRoute !== route) guideSources.get(targetRoute)?.add(route);
        } else if (/^<link\b[^>]*rel="alternate"[^>]*hreflang=/.test(tag[0])) {
          links.push(targetRoute);
        }
        if (url.hash) {
          const id = decodeURIComponent(url.hash.slice(1));
          const targetIds = [...pages.get(targetRoute).matchAll(/\bid="([^"]+)"/g)].map((match) => decode(match[1]));
          if (!targetIds.includes(id)) errors.push(`${route}: missing anchor ${raw}`);
        }
      }
    }
    edges.set(route, links);
    if (redirects.has(route) && !links.includes(redirects.get(route))) errors.push(`${route}: redirect needs a visible fallback link`);
    const visible = decode(html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/)?.[1] || '').replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '').replace(/<[^>]*>/g, '').replace(/\s+/g, '');
    for (const match of html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
      let data;
      try { data = JSON.parse(match[1]); } catch { errors.push(`${route}: invalid JSON-LD`); continue; }
      for (const entity of data['@graph'] || [data]) if (entity['@type'] === 'FAQPage') {
        for (const question of entity.mainEntity || []) for (const value of [question.name, question.acceptedAnswer?.text]) {
          if (!value || !visible.includes(value.replace(/\s+/g, ''))) errors.push(`${route}: schema text absent from body: ${question.name}`);
        }
      }
    }
  }
  const reached = new Set();
  for (const [route, sources] of guideSources) {
    if (sources.size < 2) errors.push(`${route}: expected links from at least two distinct pages outside the homepage and FAQ, found ${sources.size}`);
  }
  const queue = ['/'];
  while (queue.length) {
    const route = queue.shift();
    if (reached.has(route)) continue;
    reached.add(route);
    queue.push(...(edges.get(route) || []));
  }
  for (const route of pages.keys()) if (!reached.has(route) && !redirects.has(route)) errors.push(`${route}: no crawlable link path from homepage`);
  const sitemap = fs.readFileSync(path.join(docs, 'sitemap.xml'), 'utf8');
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  if (urls.length !== pages.size - redirects.size || new Set(urls).size !== urls.length || urls.some((url) => !pages.has(new URL(url).pathname) || redirects.has(new URL(url).pathname))) errors.push('Sitemap must contain each canonical page exactly once');
  const robots = fs.readFileSync(path.join(docs, 'robots.txt'), 'utf8');
  if (!/^Allow: \/$/m.test(robots) || /^Disallow: \/assets/m.test(robots) || !robots.includes(`Sitemap: ${facts.siteUrl}/sitemap.xml`)) errors.push('Public documents and their render resources must remain crawlable');
  if (errors.length) throw new Error(errors.join('\n'));
  return { pages: pages.size, references, reachable: reached.size };
}
module.exports = { check };
if (require.main === module) {
  try { console.log(JSON.stringify(check())); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
