'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');
const { createRequire } = require('node:module');
const { renderMarkdown } = require('../docs/assets/docs.js');
const { run } = require('../scripts/build-site.cjs');
const { check } = require('../scripts/check-site.cjs');
const { collect } = require('../scripts/image-metadata.cjs');
const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('all 65 canonical pages, including bilingual policies, are reachable and their local links, anchors and schema resolve', () => {
  const result = check();
  assert.equal(result.pages, 65);
  assert.equal(result.reachable, 65);
  assert.ok(result.references > 1000);
  assert.deepEqual(run('--check'), { pages: 65, changed: 0 });
  assert.deepEqual(collect(root), JSON.parse(read('docs/assets/image-dimensions.json')));
});

test('visible download links, guide versions and public pricing agree with the reviewed facts', () => {
  const facts = JSON.parse(read('manual/site-facts.json'));
  for (const file of ['docs/index.html', 'docs/download/index.html']) {
    const html = read(file);
    const downloads = [...html.matchAll(/<a\b[^>]*href="([^"]+_x64-setup\.exe)"/g)].map(match => match[1]);
    assert.ok(downloads.length > 0, `Visible installer link required: ${file}`);
    assert.ok(downloads.every(url => url === facts.downloadUrl), file);
  }
  for (const file of ['manual', 'faq']) {
    const source = read(`docs/content/${file}.md`);
    const page = JSON.parse(read('manual/site-pages.json')).find(page => page.route === file);
    assert.ok(source.includes(`Windows x64，v${facts.version}`));
    assert.ok(source.includes(`更新时间：${page.reviewedAt}`));
  }
  assert.match(read('docs/content/download.md'), /USD 20\.00（美元）/);
  assert.match(read('docs/content/download.md'), /每台设备一次 7 天免费试用/);
  for (const page of ['download', 'faq', 'terms']) {
    const copy = read(`docs/content/${page}.md`);
    assert.match(copy, /原价为? \*\*99 元人民币\*\*/);
    assert.match(copy, /限时优惠价为? \*\*49 元人民币\*\*/);
  }
  assert.equal(facts.globalPricing.currentPrice, 20);
  assert.equal(facts.globalPricing.regularPrice, 20);
  assert.equal(facts.globalPricing.currency, 'USD');
  assert.equal(facts.pricing.regularPrice, 99);
  assert.equal(facts.pricing.currency, 'CNY');
  assert.equal(facts.pricing.currentPrice, 49);
  assert.equal(facts.pricing.trialDays, 7);
});

test('legacy migration preserves nested paths, queries and fragments without redirecting the primary site', () => {
  const { destination } = require('../scripts/legacy-redirects.cjs');
  assert.equal(destination('qianqianhaiou.github.io', '/ClipKnife/manual/', '?source=old', '#章节'), 'https://clipknife.cn/manual/?source=old#章节');
  assert.equal(destination('qianqianhaiou.github.io', '/ClipKnife'), 'https://clipknife.cn/');
  assert.equal(destination('clipknife.netlify.app', '/faq/', '?q=a%26b', '#help'), 'https://clipknife.cn/faq/?q=a%26b#help');
  assert.equal(destination('www.clipknife.cn', '/download/'), 'https://clipknife.cn/download/');
  for (const host of ['clipknife.cn', 'localhost', 'example.com']) assert.equal(destination(host, '/faq/'), null);
  assert.throws(() => destination('www.clipknife.cn', '//evil.test'), /Invalid legacy path/);
});

test('measurement kit includes category questions and preserves the original prompt groups', () => {
  const data = JSON.parse(read('ops/geo/prompts.json'));
  assert.equal(data.prompts.length, 42);
  assert.equal(new Set(data.prompts.map(item => item.prompt)).size, 42);
  assert.equal(new Set(data.prompts.map(item => item.id)).size, 42);
  assert.deepEqual(data.prompts.filter(item => item.topic === 'comparison').map(item => item.expectedLanding),
    ['/compare/seek/', '/compare/focus/']);
  assert.equal(data.prompts.filter(item => item.topic === 'selection' && item.expectedLanding === '/guide/video-asset-management/').length, 4);
  assert.equal(data.prompts.filter(item => item.topic === 'brand').length, 8);
  for (const item of data.prompts) assert.ok(fs.existsSync(path.join(root, 'docs', item.expectedLanding, 'index.html')));
  assert.equal(read('ops/geo/observations.csv').trim().split('\n').length, 1);
});

test('table rendering keeps header semantics and escapes unsafe cells and URLs', () => {
  const result = renderMarkdown('# Requirements\n\n| Feature | Requirement |\n| --- | --- |\n| <script>alert(1)</script> | [bad](javascript:alert) |\n| **CPU** | `16GB` |\n\n## Next\n\nStill readable.').html;
  assert.match(result, /<thead><tr><th scope="col">Feature<\/th>/);
  assert.match(result, /<table tabindex="0"/);
  assert.match(result, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.doesNotMatch(result, /<script>|href="javascript:/);
  assert.match(result, /<td><strong>CPU<\/strong><\/td>/);
  assert.match(result, /<h2 id="next">Next<\/h2>\n<p>Still readable\.<\/p>/);
  const malformed = renderMarkdown('| a | b |\n| --- | wrong |\n| c | d |').html;
  assert.doesNotMatch(malformed, /<table\b/, 'Malformed separators stay readable as text');
});

test('old guide anchors remain at the corresponding new section, and static titles survive enhancement', () => {
  for (const [file, oldId, nextId] of [
    ['manual', '一次性导入与单个素材移除（v2.6.0）', '一次性导入与单个素材移除'],
    ['faq', '从素材库移除与永久删除原文件有什么区别', '从素材库移除会删除原文件吗还能在软件中删除原始素材吗'],
  ]) {
    const html = read(`docs/${file}/index.html`);
    const alias = html.indexOf(`id="${oldId}"`);
    const heading = html.indexOf(`id="${nextId}"`, alias);
    assert.ok(alias > 0 && heading > alias && heading - alias < 100);
  }
  assert.match(read('docs/assets/docs.js'), /title && !document.title/);
});

function fixture(t) {
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'clipknife-geo-'));
  t.after(() => fs.rmSync(temporary, { recursive: true, force: true }));
  const facts = JSON.parse(read('manual/site-facts.json'));
  const markdown = '# FAQ\n\n## Does it need internet?\n\nActivation does; local processing uses installed components.\n';
  const source = 'docs/content/faq.md';
  const data = {
    'manual/site-facts.json': JSON.stringify(facts),
    'manual/site-pages.json': JSON.stringify([{ route: 'faq', label: 'FAQ', title: 'FAQ — ClipKnife', description: 'Product requirements', source, reviewedAt: facts.reviewedAt }]),
    'manual/content-review.json': JSON.stringify({ approved_version: facts.version, sources: { [source]: crypto.createHash('sha256').update(markdown).digest('hex') } }),
    'docs/assets/image-dimensions.json': JSON.stringify({ 'assets/icon.png': { width: 256, height: 256 } }),
    [source]: markdown,
    'docs/index.html': '<html><head><script type="application/ld+json">{}</script></head><body><h1>Home</h1></body></html>',
    'docs/sitemap.xml': '<urlset><url><loc>https://clipknife.cn/</loc><lastmod>2020-01-01</lastmod></url></urlset>',
  };
  for (const [file, text] of Object.entries(data)) {
    fs.mkdirSync(path.dirname(path.join(temporary, file)), { recursive: true });
    fs.writeFileSync(path.join(temporary, file), text);
  }
  return { root: temporary, source: path.join(temporary, source), data, assertNoOutput() {
    assert.equal(fs.existsSync(path.join(temporary, 'docs/faq/index.html')), false);
    for (const file of ['docs/index.html', 'docs/sitemap.xml']) assert.equal(fs.readFileSync(path.join(temporary, file), 'utf8'), data[file]);
  } };
}
test('reviewed sources generate readable answers and output is idempotent', (t) => {
  const f = fixture(t);
  assert.equal(run('--write', f.root).pages, 2);
  assert.equal(run('--check', f.root).changed, 0);
  const html = fs.readFileSync(path.join(f.root, 'docs/faq/index.html'), 'utf8');
  assert.match(html, /Activation does; local processing uses installed components\./);
  assert.match(html, /"@type": "FAQPage"/);
  assert.match(html, /data-doc-prerendered="true"/);
});

test('review rejects CRLF source bytes before Git can normalize their approved hash on checkout', (t) => {
  const f = fixture(t);
  const markdown = fs.readFileSync(f.source, 'utf8').replace(/\n/g, '\r\n');
  fs.writeFileSync(f.source, markdown);
  const reviewFile = path.join(f.root, 'manual/content-review.json');
  const review = JSON.parse(fs.readFileSync(reviewFile, 'utf8'));
  review.sources['docs/content/faq.md'] = crypto.createHash('sha256').update(markdown).digest('hex');
  fs.writeFileSync(reviewFile, JSON.stringify(review));
  assert.throws(() => run('--write', f.root), /Reviewed source must use LF line endings/);
  f.assertNoOutput();
});

test('policy translations are prerendered with matching metadata and cross-site navigation', () => {
  for (const route of ['terms', 'refund', 'privacy', 'acceptable-use']) for (const language of ['zh-CN', 'en']) {
    const en = language === 'en';
    const html = read(`docs/${route}/${en ? 'en/' : ''}index.html`);
    assert.match(html, new RegExp(`<html lang="${language}">`));
    assert.ok(html.includes(`rel="canonical" href="https://clipknife.cn/${route}/${en ? 'en/' : ''}"`));
    assert.ok(html.includes(`hreflang="zh-CN" href="https://clipknife.cn/${route}/"`));
    assert.ok(html.includes(`hreflang="en" href="https://clipknife.cn/${route}/en/"`));
    const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    assert.equal(schema['@graph'][0].inLanguage, language);
    const page = require('../manual/site-pages.json').find(page => page.route === `${route}${en ? '/en' : ''}`);
    assert.equal(schema['@graph'][0].dateModified, page.reviewedAt);
    const visibleDate = en ? new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })
      .format(new Date(page.reviewedAt + 'T00:00:00Z')) : page.reviewedAt;
    assert.ok(html.includes(visibleDate), 'Visible policy date matches this page review');
    assert.match(html, /data-doc-prerendered="true"/);
    assert.match(html, /mailto:support@clipknife\.vip/);
    if (route === 'privacy') {
      assert.match(html, en ? /Shanghai, China/ : /中国上海/);
      assert.match(html, en ? /Retention and deletion/ : /信息保存与删除/);
      assert.match(html, en ? /Your choices and information rights/ : /你的选择与信息权利/);
    } else if (route === 'acceptable-use') {
      assert.match(html, en ? /Prohibited content and uses/ : /禁止的内容与用途/);
      assert.doesNotMatch(html, /creative assistant|创作助手/i);
      assert.match(html, en ? /Voice generation and text-to-speech rules/ : /语音生成与文本转语音规则/);
      assert.match(html, en ? /Media editing, enhancement and generation rules/ : /媒体编辑、增强与生成规则/);
      assert.match(html, en ? /Reporting and enforcement/ : /举报与违规处理/);
    } else assert.match(html, en ? /168 hours/ : /168 小时/);
    if (['terms', 'acceptable-use'].includes(route)) {
      assert.match(html, /NSFW/);
      assert.match(html, en ? /sexually explicit/i : /露骨性内容/);
      assert.match(html, en ? /harmful/i : /有害/);
      assert.match(html, en ? /impersonation/i : /冒充/);
    }
    assert.doesNotMatch(html, /aria-label="Language \/ 语言"/);
    assert.ok(html.includes(`data-site-switch href="https://clipknife.${en ? 'cn/?edition=cn' : 'net/?edition=global'}"`));
    assert.ok(html.includes(en ? '>国内站</a>' : '>国际站</a>'));
  }
});

test('newly reviewed pages keep their own date while malformed or unreviewed dates cannot generate output', async (t) => {
  for (const date of ['2026-11-11', '2026-11-12', '2026-02-30', '2026-11-08']) await t.test(date, t => {
    const f = fixture(t);
    const reviewFile = path.join(f.root, 'manual/content-review.json');
    const review = JSON.parse(fs.readFileSync(reviewFile, 'utf8'));
    review.reviewed_at = '2026-11-11'; fs.writeFileSync(reviewFile, JSON.stringify(review));
    const pagesFile = path.join(f.root, 'manual/site-pages.json');
    const pages = JSON.parse(fs.readFileSync(pagesFile, 'utf8'));
    pages[0].reviewedAt = date; fs.writeFileSync(pagesFile, JSON.stringify(pages));
    if (date === '2026-11-11') {
      run('--write', f.root);
      assert.match(fs.readFileSync(path.join(f.root, 'docs/faq/index.html'), 'utf8'), /datetime="2026-11-11"/);
      assert.equal(run('--check', f.root).changed, 0);
    } else {
      assert.throws(() => run('--write', f.root), /Page review date/);
      f.assertNoOutput();
    }
  });
});
test('changed sources, wrong review versions and unsafe routes are rejected before output', async (t) => {
  for (const variant of ['source', 'version', 'route']) await t.test(variant, (t) => {
    const f = fixture(t);
    if (variant === 'source') fs.appendFileSync(f.source, '\nUnreviewed claim');
    if (variant === 'version') {
      const file = path.join(f.root, 'manual/content-review.json');
      const data = JSON.parse(fs.readFileSync(file, 'utf8'));
      data.approved_version = '0.0.0'; fs.writeFileSync(file, JSON.stringify(data));
    }
    if (variant === 'route') {
      const file = path.join(f.root, 'manual/site-pages.json');
      const data = JSON.parse(fs.readFileSync(file, 'utf8'));
      data[0].route = '../outside'; fs.writeFileSync(file, JSON.stringify(data));
    }
    assert.throws(() => run('--write', f.root), /Unreviewed|review must match|Invalid or duplicate/);
    f.assertNoOutput();
  });
});
test('concurrent Markdown changes are rejected after planning but before the first write', (t) => {
  const f = fixture(t);
  const file = path.join(root, 'scripts/build-site.cjs');
  const baseRequire = createRequire(file);
  let mutated = false;
  const interceptedFs = { ...fs, readFileSync(target, ...args) {
    const value = fs.readFileSync(target, ...args);
    if (!mutated && path.resolve(target) === path.join(f.root, 'docs/index.html')) {
      mutated = true;
      fs.appendFileSync(f.source, '\nConcurrent change');
    }
    return value;
  } };
  const context = { URL, module: { exports: {} }, __dirname: path.dirname(file), require: (name) => name === 'node:fs' ? interceptedFs : baseRequire(name) };
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), context);
  assert.throws(() => context.module.exports.run('--write', f.root), /Input changed during generation/);
  assert.equal(mutated, true);
  f.assertNoOutput();
});
