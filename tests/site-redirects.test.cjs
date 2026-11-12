const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { check } = require('../scripts/check-site.cjs');

function fixture(t, { refresh = '/terms/', canonical = '/terms/', fallback = true, indexAlias = false, chain = false } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'clipknife-site-redirect-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const origin = 'https://clipknife.test';
  const page = (route, body, extra = '', canonicalRoute = route) =>
    '<html><head><link rel="canonical" href="' + origin + canonicalRoute + '"><meta name="description" content="Page ' + route + '">' + extra + '</head><body><h1>Page ' + route + '</h1>' + body + '</body></html>';
  const write = (route, html) => {
    const file = path.join(root, '.' + route, 'index.html');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, html);
  };
  write('/', page('/', '<a href="/terms/">Policy</a>'));
  write('/terms/', page('/terms/', chain ? '<a href="/final/">Final</a>' : '', chain ? '<meta http-equiv="refresh" content="0;url=/final/">' : '', chain ? '/final/' : '/terms/'));
  write('/terms/en/', page('/terms/en/', fallback ? '<a href="/terms/">Continue</a>' : '', '<meta http-equiv="refresh" content="0;url=' + refresh + '">', canonical));
  if (chain) write('/final/', page('/final/', ''));
  const routes = ['/', '/terms/', ...(indexAlias ? ['/terms/en/'] : []), ...(chain ? ['/final/'] : [])];
  fs.writeFileSync(path.join(root, 'sitemap.xml'), '<urlset>' + routes.map(route => '<url><loc>' + origin + route + '</loc></url>').join('') + '</urlset>');
  fs.writeFileSync(path.join(root, 'robots.txt'), 'Allow: /\nSitemap: ' + origin + '/sitemap.xml\n');
  return () => check(root, { docs: root, facts: { siteUrl: origin } });
}

test('static policy aliases use a same-site canonical, visible fallback and no duplicate sitemap entry', t => {
  assert.doesNotThrow(fixture(t));
});

for (const refresh of ['https://evil.invalid/', '//evil.invalid/', '/missing/', '/terms/en/', 'javascript:alert(1)']) {
  test('rejects invalid static redirect target ' + refresh, t => {
    assert.throws(fixture(t, { refresh }), /invalid static redirect/);
  });
}
test('redirect canonical must match the actual target', t => {
  assert.throws(fixture(t, { canonical: '/terms/en/' }), /canonical must match/);
});
test('static redirect needs an accessible fallback link', t => {
  assert.throws(fixture(t, { fallback: false }), /visible fallback link/);
});
test('redirect aliases must not be indexed as separate canonical pages', t => {
  assert.throws(fixture(t, { indexAlias: true }), /Sitemap must contain/);
});
test('static redirects cannot form chains or loops', t => {
  assert.throws(fixture(t, { chain: true }), /redirect chains/);
});
