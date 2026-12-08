'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { checkSitemap } = require('../scripts/check-sitemap-deployment.cjs');

function fixture(t) {
  const docs = fs.mkdtempSync(path.join(os.tmpdir(), 'clipknife-sitemap-'));
  t.after(() => fs.rmSync(docs, { recursive: true, force: true }));
  const route = '/scenes/aerial-footage/';
  const url = 'https://clipknife.net' + route;
  const source = '/content/scenes/aerial-footage.md';
  const html = '<html lang="en"><head><link rel="canonical" href="' + url + '"></head>' +
    '<body><main data-doc-src="../../content/scenes/aerial-footage.md"><h1>Finding aerial footage</h1></main></body></html>';
  const files = {
    '/sitemap.xml': '<urlset><url><loc>' + url + '</loc></url></urlset>',
    [route + 'index.html']: html,
    [source]: '# Finding aerial footage\n',
  };
  for (const [name, contents] of Object.entries(files)) {
    const file = path.join(docs, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, contents);
  }
  const calls = [];
  const live = { ...files, [route]: html };
  const fetchImpl = async (address, options) => {
    assert.equal(options.redirect, 'manual');
    assert.equal(options.method, 'GET');
    const request = new URL(address);
    assert.equal(request.origin, 'http://127.0.0.1:8000');
    calls.push(request.pathname);
    const body = live[request.pathname] ?? 404;
    if (typeof body === 'number') return new Response(null, { status: body });
    const type = request.pathname.endsWith('.xml') ? 'application/xml' : request.pathname.endsWith('.md') ? 'text/plain' : 'text/html';
    return new Response(body, { headers: { 'content-type': type } });
  };
  return { docs, route, url, source, html, calls, live, check: (routes = []) => checkSitemap({ docs, origin: 'http://127.0.0.1:8000', routes, fetchImpl }) };
}

test('compares a published sitemap route, its index and Markdown with the upload directory', async t => {
  const f = fixture(t);
  assert.deepEqual(await f.check(), [{ url: f.url, ok: true }]);
  assert.deepEqual(f.calls, ['/sitemap.xml', f.route, f.route + 'index.html', f.source]);
});

test('fails for a directory 404, missing index, redirect, soft 404 or missing English source', async t => {
  const f = fixture(t);
  for (const [route, content, reason] of [
    [f.route, 404, /HTTP 404/], [f.route + 'index.html', 404, /index\.html returned HTTP 404/], [f.route, 301, /HTTP 301/],
    [f.route, f.html.replace(f.url, 'https://clipknife.net/'), /canonical/],
    [f.route, f.html.replace('Finding aerial footage', 'Page not found'), /H1/],
    [f.route, f.html.replace('lang="en"', 'lang="zh-CN"'), /language/],
    [f.route, f.html.replace('footage.md', 'missing.md'), /references a different Markdown source/],
    [f.source, 404, /HTTP 404/], [f.source, '<h1>Page not found</h1>', /differs from the build/],
  ]) {
    const original = f.live[route];
    f.live[route] = content;
    const [result] = await f.check([f.route]);
    assert.equal(result.ok, false);
    assert.match(result.message, reason);
    f.live[route] = original;
  }
});

test('checks both server paths even when the directory fails, and requires a local index.html', async t => {
  const f = fixture(t);
  f.live[f.route] = 403;
  f.live[f.route + 'index.html'] = 404;
  const [remote] = await f.check();
  assert.match(remote.message, /HTTP 403.*index\.html returned HTTP 404/);
  fs.renameSync(path.join(f.docs, f.route, 'index.html'), path.join(f.docs, f.route.slice(0, -1) + '.html'));
  const [local] = await f.check();
  assert.equal(local.ok, false);
  assert.match(local.message, /ENOENT.*index\.html/);
});

test('a sitemap alias or a foreign URL cannot replace the explicit trailing-slash URL', async t => {
  const f = fixture(t);
  const xml = f.live['/sitemap.xml'];
  for (const other of [f.url.slice(0, -1) + '.html', f.url.replace('.net', '.cn')]) {
    f.live['/sitemap.xml'] = xml.replace(f.url, other);
    const results = await f.check();
    assert.deepEqual(results.map(result => [result.url, result.ok]), [[f.url, false], [other, false]]);
    assert.match(results[0].message, /Absent from the published sitemap/);
    assert.match(results[1].message, /Absent from the local sitemap/);
  }
  assert.deepEqual(f.calls, ['/sitemap.xml', '/sitemap.xml']);
});
