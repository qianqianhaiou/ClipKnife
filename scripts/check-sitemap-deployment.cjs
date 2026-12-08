'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const { profiles } = require('./build-regions.cjs');
const { validateOrigin } = require('./check-deployment.cjs');

const site = profiles.global.origin;
const artifact = path.resolve(__dirname, '../docs-global');
const locations = xml => new Set(Array.from(xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g), match => match[1]));
const heading = html => html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const language = html => html.match(/<html\b[^>]*\slang="([^"]+)"/i)?.[1];
const normalizeText = text => text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
function documentSource(html, page) {
  const ref = html.match(/\sdata-doc-src="([^"]+)"/)?.[1];
  return ref && new URL(ref, page).href;
}

async function checkSitemap({ docs = artifact, origin = site, routes = [], fetchImpl = fetch } = {}) {
  const target = validateOrigin(origin);
  async function readUrl(route, type) {
    const response = await fetchImpl(target + route, {
      method: 'GET', redirect: 'manual', credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(15000),
    });
    if (response.status !== 200) throw new Error(route + ' returned HTTP ' + response.status);
    if (type && !type.test(response.headers.get('content-type') || '')) throw new Error(route + ' returned an unexpected content type');
    return response.text();
  }

  const expected = locations(fs.readFileSync(path.join(docs, 'sitemap.xml'), 'utf8'));
  if (!expected.size) throw new Error('The local sitemap is empty');
  const published = locations(await readUrl('/sitemap.xml', /xml/i));
  const selected = routes.length ? new Set(routes.map(route => site + route)) : new Set([...expected, ...published]);
  const results = [];
  for (const url of selected) {
    try {
      if (!expected.has(url)) throw new Error('Absent from the local sitemap');
      if (!published.has(url)) throw new Error('Absent from the published sitemap');
      const route = new URL(url).pathname;
      if (url !== site + route || !route.endsWith('/')) throw new Error('Expected an international directory URL');
      const local = fs.readFileSync(path.join(docs, route, 'index.html'), 'utf8');
      const title = heading(local);
      const lang = language(local);
      const source = documentSource(local, url);
      if (!title || !lang) throw new Error('Missing heading or language in the local HTML');
      const responses = await Promise.allSettled([route, route + 'index.html'].map(async requestPath => {
        const html = await readUrl(requestPath, /^text\/html\b/i);
        const canonical = html.match(/<link\b[^>]*\srel="canonical"[^>]*\shref="([^"]+)"/i)?.[1];
        if (canonical !== url || language(html) !== lang || heading(html) !== title) {
          throw new Error(requestPath + ' has the wrong canonical, language or H1');
        }
        if (documentSource(html, url) !== source) throw new Error(requestPath + ' references a different Markdown source');
      }));
      const errors = responses.filter(result => result.status === 'rejected').map(result => result.reason.message);
      if (errors.length) throw new Error(errors.join(' | '));
      if (source) {
        const markdown = new URL(source);
        if (markdown.origin !== site || !markdown.pathname.startsWith('/content/')) throw new Error('Unexpected Markdown source');
        const localText = fs.readFileSync(path.join(docs, markdown.pathname), 'utf8');
        if (normalizeText(await readUrl(markdown.pathname)) !== normalizeText(localText)) throw new Error(markdown.pathname + ' differs from the build');
      }
      results.push({ url, ok: true });
    } catch (error) {
      results.push({ url, ok: false, message: error.message });
    }
  }
  return results;
}

if (require.main === module) {
  (async () => {
    const { values, positionals } = parseArgs({ options: { origin: { type: 'string' } }, allowPositionals: true });
    const results = await checkSitemap({ origin: values.origin, routes: positionals });
    for (const result of results) console.log(result.ok ? 'PASS ' + result.url : 'FAIL ' + result.url + '  ' + result.message);
    if (results.some(result => !result.ok)) process.exitCode = 1;
  })().catch(error => { console.error(error.message); process.exitCode = 1; });
}

module.exports = { checkSitemap };
