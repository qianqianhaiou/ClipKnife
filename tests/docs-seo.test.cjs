const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { fixture } = require('./helpers/home-language-fixture.cjs');

const docsRoot = path.join(__dirname, '..', 'docs');
const read = (file) => fs.readFileSync(path.join(docsRoot, file), 'utf8');
const jsonLd = (html) => [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
  .flatMap((match) => {
    const data = JSON.parse(match[1]);
    return data['@graph'] || [data];
  });

test('homepage structured version matches its actual Windows installer', () => {
  const home = read('index.html');
  const installer = home.match(/_([0-9]+\.[0-9]+\.[0-9]+)_x64-setup\.exe/);
  assert.ok(installer, 'The homepage must link a versioned Windows installer');
  const app = jsonLd(home).find((item) => item['@type'] === 'SoftwareApplication');
  assert.ok(app);
  assert.equal(app.softwareVersion, installer[1]);
});

test('homepage has exactly one self-referencing canonical link', () => {
  const canonicals = [...read('index.html').matchAll(/<link\b[^>]*rel="canonical"[^>]*>/g)];
  assert.equal(canonicals.length, 1);
  assert.match(canonicals[0][0], /href="https:\/\/clipknife\.cn\/"/);
});

test('the homepage and guide introduce video search by text description', () => {
  const { document } = fixture({ runScripts: false });
  const hero = document.querySelector('[class="hero-description"]').textContent;
  assert.match(hero, /用文字描述检索视频画面（画面语义搜索）.*66 元买断/);
  const guide = read('guide/video-asset-management/index.html');
  assert.match(guide, /<\/h1>\s*<p>[^<]*根据文字描述检索视频/);
});

test('the local video search FAQ gives readers and crawlers the same example, timecodes and offer', () => {
  const html = read('faq/index.html');
  const question = '怎么用文字描述检索本地视频里的画面？';
  const sections = [...html.matchAll(/<h2\b[^>]*>([^<]+)<\/h2>([\s\S]*?)(?=<h2\b|<\/div>)/g)];
  const matches = sections.filter(([, title]) => title === question);
  assert.equal(matches.length, 1);
  const answer = matches[0][2].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  assert.match(answer, /海边 日落 有人散步.*起止时间码.*66 元买断.*7 天/);
  const faq = jsonLd(html).find(item => item['@type'] === 'FAQPage');
  assert.deepEqual(faq.mainEntity.filter(item => item.name === question).map(item => item.acceptedAnswer.text), [answer]);
});

for (const file of ['index.html', 'manual/index.html', 'faq/index.html', 'changelog/index.html']) {
  test(`${file} has a descriptive summary synchronized with Open Graph`, () => {
    const html = read(file);
    const description = html.match(/<meta\s+name="description"\s+content="([^"]+)"/);
    const social = html.match(/<meta\s+property="og:description"\s+content="([^"]+)"/);
    assert.ok(description);
    assert.ok(social);
    const length = Array.from(description[1]).length;
    assert.ok(length >= 50 && length <= 180, `Expected a concise, informative 50–180 character Chinese summary, got ${length}`);
    assert.equal(social[1], description[1]);
  });
}

test('homepage contact QR images have meaningful alternative text', () => {
  const { document } = fixture({ runScripts: false });
  const images = document.querySelectorAll('img').filter(image => image.closest('[data-home-contact="cn"]'));
  assert.equal(images.length, 2);
  assert.match(images[0].getAttribute('alt') || '', /作者.*二维码/);
  assert.match(images[1].getAttribute('alt') || '', /交流群.*二维码/);
});

test('scene structured content is present in the static article for readers', () => {
  const html = read('scenes/search-video-content/index.html');
  const article = html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/);
  assert.ok(article, 'The scene needs a static article');
  const normalize = (value) => value.replace(/\s+/g, '');
  const text = normalize(article[1].replace(/<[^>]+>/g, ''));
  const faq = jsonLd(html).find((item) => item['@type'] === 'FAQPage');
  assert.ok(faq);
  assert.equal(faq.mainEntity.length, 4);
  for (const question of faq.mainEntity) {
    assert.ok(text.includes(normalize(question.name)), `Readers must see ${question.name}`);
    assert.ok(text.includes(normalize(question.acceptedAnswer.text)), `Readers must see the complete answer to ${question.name}`);
  }
  const headline = jsonLd(html).find((item) => item['@type'] === 'Article').headline;
  assert.ok(article[1].includes(`<h1>${headline}</h1>`), 'The article heading belongs inside the article');
  assert.equal([...html.matchAll(/<h1\b/g)].length, 1);
});

test('robots permits public documents and rendering resources', () => {
  const rules = read('robots.txt').split(/\r?\n/)
    .map((line) => line.split('#')[0].trim()).filter(Boolean);
  for (const resource of ['/assets/app.js', '/assets/docs.js', '/assets/styles.css']) {
    assert.ok(rules.includes('Allow: /'), `Public resource remains crawlable: ${resource}`);
  }
  assert.ok(!rules.includes('Disallow: /assets/'));
  assert.ok(rules.includes('Sitemap: https://clipknife.cn/sitemap.xml'));
});

test('the category guide is a static article with sources for each comparison and a link to the documented search', () => {
  const route = 'guide/video-asset-management/';
  const html = read(route + 'index.html');
  const article = jsonLd(html).find(item => item['@type'] === 'Article');
  assert.equal(article?.mainEntityOfPage, 'https://clipknife.cn/' + route);
  assert.ok(html.includes('<h1 id=') && html.includes(article.headline));
  assert.match(read('index.html'), /href="guide\/video-asset-management\/"/);
  assert.match(read('scenes/index.html'), /href="\.\.\/guide\/video-asset-management\/"/);
  const table = html.match(/<tbody>([\s\S]*?)<\/tbody>/)?.[1];
  assert.ok(table);
  const rows = [...table.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map(match => match[1]);
  for (const [name, source] of [['剪映', 'www.jianying.com'], ['Premiere', 'helpx.adobe.com'],
    ['ClipKnife', '../../scenes/search-video-content/#blue-truck'], ['Eagle', 'cn.eagle.cool'],
    ['Serpent', 'github.com/dolag233/Serpent'], ['Seek', 'www.fnnas.net']]) {
    assert.ok(rows.some(row => row.includes(name) && row.includes(source)), name + ' needs its source in the table');
  }
});

test('the in-place indexing article has sourced comparisons and three visible FAQ answers in each edition', () => {
  const { transformText } = require('../scripts/build-regions.cjs');
  const { readFacts } = require('../scripts/site-facts.cjs');
  const facts = readFacts();
  const route = 'blog/index-without-moving-files/';
  const file = route + 'index.html';
  const chinese = read(file);
  const english = transformText(chinese, file, 'global', facts, facts.globalDownloadUrl);
  assert.ok(read('index.html').includes('href="' + route + '"'));
  for (const referrer of ['scenes/manage-multiple-drives/', 'guide/video-asset-management/']) {
    assert.ok(read(referrer + 'index.html').includes('href="../../' + route));
  }
  for (const [html, origin, lang] of [[chinese, 'https://clipknife.cn/', 'zh-CN'], [english, 'https://clipknife.net/', 'en']]) {
    const entities = jsonLd(html);
    const article = entities.find(entity => entity['@type'] === 'Article');
    const faq = entities.find(entity => entity['@type'] === 'FAQPage');
    assert.equal(article.mainEntityOfPage, origin + route);
    assert.equal(article.inLanguage, lang);
    assert.ok(html.includes('<time datetime="' + article.dateModified + '">'));
    assert.equal(faq['@id'], article.hasPart['@id']);
    assert.equal(faq.inLanguage, lang);
    const body = html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/)[1];
    assert.equal([...body.matchAll(/<table\b/g)].length, 2);
    const toolsTable = [...body.matchAll(/<tbody>([\s\S]*?)<\/tbody>/g)][1][1];
    const rows = [...toolsTable.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map(match => match[1]);
    for (const name of ['ClipKnife', 'Eagle', 'Billfish', 'Focus', 'ClipCatalog', 'Daminion', 'NeoFinder', 'digiKam']) {
      assert.ok(rows.some(row => row.includes(name) && row.includes('<a href=')), name);
    }
    const answers = [...body.split('<h2 id="faq">FAQ</h2>')[1].matchAll(/<h3\b[^>]*>([^<]+)<\/h3>\s*<p>([\s\S]*?)<\/p>/g)];
    assert.equal(answers.length, 3);
    assert.deepEqual(faq.mainEntity.map(q => [q.name, q.acceptedAnswer.text]), answers.map(([, question, answer]) => [question, answer.replace(/<[^>]*>/g, '')]));
  }
});

test('SEO-edited pages retain the optimization date in sitemap and scene metadata', () => {
  const entries = new Map([...read('sitemap.xml').matchAll(/<url>([\s\S]*?)<\/url>/g)]
    .map((match) => [match[1].match(/<loc>([^<]+)<\/loc>/)[1], match[1].match(/<lastmod>([^<]+)<\/lastmod>/)[1]]));
  for (const url of [
    'https://clipknife.cn/',
    'https://clipknife.cn/manual/',
    'https://clipknife.cn/faq/',
    'https://clipknife.cn/changelog/',
    'https://clipknife.cn/scenes/search-video-content/',
  ]) {
    const lastmod = entries.get(url);
    assert.match(lastmod, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(lastmod >= '2026-10-09', `Do not regress the lastmod of ${url} to before this optimization`);
  }
  const article = jsonLd(read('scenes/search-video-content/index.html')).find((item) => item['@type'] === 'Article');
  assert.equal(article.datePublished, '2026-10-03');
  assert.equal(article.dateModified, entries.get('https://clipknife.cn/scenes/search-video-content/'));
});

test('scene FAQ answers remain verbatim excerpts from the product FAQ source', () => {
  const normalize = (value) => value.replace(/\s+/g, '');
  const source = normalize(read('content/faq.md'));
  const faq = jsonLd(read('scenes/search-video-content/index.html')).find((item) => item['@type'] === 'FAQPage');
  for (const question of faq.mainEntity) {
    assert.ok(source.includes(normalize(question.acceptedAnswer.text)), `FAQ answer drifted from its source: ${question.name}`);
  }
});
