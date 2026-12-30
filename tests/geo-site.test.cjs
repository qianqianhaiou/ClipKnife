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

test('all canonical pages, including bilingual policies, are reachable and their local links, anchors and schema resolve', () => {
  const result = check();
  const nonReleasePages = 49;
  const publishedReleases = Object.keys(require('./fixtures/release-dates.json'));
  assert.equal(result.pages, nonReleasePages + publishedReleases.length);
  assert.equal(result.reachable, result.pages);
  assert.ok(result.references > 1000);
  assert.deepEqual(run('--check'), { pages: result.pages, changed: 0 });
  assert.deepEqual(collect(root), JSON.parse(read('docs/assets/image-dimensions.json')));
});

test('each footage FAQ has a working contextual link, and the description guide is linked from five distinct pages', () => {
  const { transformText, profiles } = require('../scripts/build-regions.cjs');
  const facts = require('../scripts/site-facts.cjs').readFacts();
  const guide = 'scenes/search-video-by-description/';
  const questions = [
    ['', '素刀是免费软件吗？收费多少？', 'Is ClipKnife free software and how much does it cost?'],
    [guide, '有哪些支持自然语言搜本地视频画面的 Windows 软件？', 'Which Windows apps can search local video footage by natural language description?'],
    ['scenes/search-broll-footage/', '混剪辑师怎么快速找 B-roll 和转场素材？', 'How do editors quickly find B-roll and transition shots for a montage?'],
    ['scenes/search-video-dialogue/', '怎么搜视频里说过的台词？', 'How can I search for a line spoken in a video?'],
    ['scenes/find-similar-images/', '用截图找视频里的相似画面用什么工具？', 'Which tool can find similar video frames from a screenshot?'],
    ['scenes/', '几年前的老视频素材怎么找回某一段？', 'How can I find one shot in footage I archived years ago?'],
    ['scenes/', '视频整理归档用什么软件辅助？', 'What software can help organize a video archive?'],
    ['scenes/', '自媒体博主管理素材库用什么工具？', 'What tools help video creators manage a footage library?'],
  ];
  for (const [edition, profile] of Object.entries(profiles)) {
    const pages = new Map();
    function page(route) {
      if (!pages.has(route)) {
        const file = route + 'index.html';
        pages.set(route, transformText(read('docs/' + file), file, edition, facts, facts.globalDownloadUrl));
      }
      return pages.get(route);
    }
    function linksTo(from, target) {
      return [...page(from).matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].some(([, href]) =>
        decodeURI(new URL(href, profile.origin + '/' + from).href) === profile.origin + '/' + target);
    }
    const faq = page('faq/');
    const graph = JSON.parse(faq.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
    const entities = graph.find(item => item['@type'] === 'FAQPage').mainEntity;
    const body = faq.match(/<div class="doc-content"[^>]*>([\s\S]*?)<\/div>/)[1];
    const sections = [...body.matchAll(/<h2 id="([^"]+)">([^<]+)<\/h2>\s*<p>([\s\S]*?)<\/p>/g)];
    for (const [from, zh, en] of questions) {
      const title = edition === 'cn' ? zh : en;
      const matches = sections.filter(([, , name]) => name === title);
      assert.equal(matches.length, 1, title);
      const [, id, , answer] = matches[0];
      assert.ok(linksTo(from, 'faq/#' + id), `${edition} /${from} must link to ${title}`);
      assert.deepEqual(entities.filter(item => item.name === title).map(item => item.acceptedAnswer.text), [answer.replace(/<[^>]+>/g, '')]);
    }
    for (const from of ['', 'faq/', 'scenes/', 'scenes/search-broll-footage/', 'scenes/find-similar-images/']) {
      assert.ok(linksTo(from, guide), `${edition} /${from} must link to /${guide}`);
    }
    assert.ok(page(guide).includes('href="' + profile.origin + '/' + guide + '"'));
  }
});

test('dialogue and person guides expose the interview workflows in the reviewed page content', () => {
  const dialogue = read('docs/content/scenes/search-video-dialogue.md');
  assert.ok((dialogue.match(/台词/g) || []).length >= 8);
  assert.ok((dialogue.match(/搜台词/g) || []).length >= 3);
  for (const heading of ['台词检索的典型场景', '素刀和其他台词搜索方式的区别']) {
    assert.ok(dialogue.includes('## ' + heading));
    assert.ok(dialogue.indexOf('## ' + heading) < dialogue.indexOf('## 如何准备语音索引'));
  }
  const people = read('docs/content/scenes/organize-media-by-person.md');
  assert.match(people, /按人找素材的典型用法/);
  assert.match(people, /分镜.*起止时间码/);
  for (const prefix of ['docs', 'locales/en']) {
    for (const slug of ['search-video-dialogue', 'organize-media-by-person']) {
      assert.ok(read(prefix + '/content/scenes/' + slug + '.md').includes('(../../compare/clipcatalog/)'));
    }
  }
});

test('the subtitle answer leads the dialogue page and both editions publish the archive guide and its FAQ', () => {
  const { profiles, transformText } = require('../scripts/build-regions.cjs');
  const { faqEntities } = require('../scripts/build-site.cjs');
  const facts = require('../scripts/site-facts.cjs').readFacts();
  const guideRoute = 'guide/organize-video-archive/';
  for (const [edition, profile] of Object.entries(profiles)) {
    const cn = edition === 'cn';
    const page = route => {
      const file = route + 'index.html';
      return transformText(read('docs/' + file), file, edition, facts, facts.globalDownloadUrl);
    };
    const graph = html => JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
    const subtitle = cn ? '没有字幕的视频能搜台词吗？' : 'Can I search dialogue in a video without subtitles?';
    const face = cn ? '用人脸找视频片段用什么软件？' : 'Which software can find video clips by face?';
    const dialogue = page('scenes/search-video-dialogue/');
    const firstLink = dialogue.match(/<nav id="docToc">\s*<a[^>]*href="#([^"]+)"[^>]*>([^<]+)<\/a>/);
    assert.equal(firstLink[2], subtitle);
    assert.ok(dialogue.includes(`<h2 id="${decodeURIComponent(firstLink[1])}">${subtitle}</h2>`));

    const questions = graph(page('faq/')).find(item => item['@type'] === 'FAQPage').mainEntity;
    for (const name of [subtitle, face]) assert.equal(questions.filter(item => item.name === name).length, 1, name);
    const article = graph(page(guideRoute));
    const section = article.find(item => item['@type'] === 'FAQPage');
    assert.equal(section['@id'], profile.origin + '/' + guideRoute + '#faq');
    assert.equal(article.find(item => item['@type'] === 'Article').hasPart['@id'], section['@id']);
    const markdown = read((cn ? 'docs' : 'locales/en') + '/content/guide/organize-video-archive.md');
    assert.equal(section.mainEntity.length, 3);
    assert.deepEqual(section.mainEntity, faqEntities(markdown, { sectionOnly: true }));
    assert.ok(page('').includes(`href="${guideRoute}"`));
    assert.ok(page('guide/video-asset-management/').includes('href="../organize-video-archive/"'));
  }
});

for (const [slug, relatedScenes] of [
  ['search-broll-footage', ['search-video-content', 'send-shots-to-editors']],
  ['aerial-footage', ['search-video-content', 'manage-multiple-drives']],
]) test(slug + ' links lead both ways and both editions publish the three visible FAQ answers', () => {
  const route = 'scenes/' + slug + '/';
  const file = route + 'index.html';
  const source = read('docs/' + file);
  for (const [referrer, href] of [
    ['index.html', route],
    ['scenes/index.html', slug + '/'],
    ...relatedScenes.map(scene => ['scenes/' + scene + '/index.html', '../' + slug + '/']),
  ]) {
    assert.ok(read('docs/' + referrer).includes('href="' + href + '"'), referrer);
  }
  const { transformText, profiles } = require('../scripts/build-regions.cjs');
  const facts = require('../scripts/site-facts.cjs').readFacts();
  for (const [edition, profile] of Object.entries(profiles)) {
    const html = transformText(source, file, edition, facts, facts.globalDownloadUrl);
    const entities = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
    const article = entities.find(entity => entity['@type'] === 'Article');
    const faq = entities.find(entity => entity['@type'] === 'FAQPage');
    assert.equal(article.mainEntityOfPage, profile.origin + '/' + route);
    assert.equal(article.hasPart['@id'], article.mainEntityOfPage + '#faq');
    assert.equal(faq['@id'], article.hasPart['@id']);
    assert.equal(faq.inLanguage, profile.language);
    const section = html.match(/<h2 id="faq">FAQ<\/h2>([\s\S]*?)(?:<h2\b|<\/div>)/)[1];
    const visible = [...section.matchAll(/<h3\b[^>]*>([^<]+)<\/h3>\s*<p>([^<]+)<\/p>/g)]
      .map(([, question, answer]) => [question, answer]);
    assert.equal(visible.length, 3);
    assert.deepEqual(faq.mainEntity.map(item => [item.name, item.acceptedAnswer.text]), visible);
    for (const target of relatedScenes.map(scene => '../' + scene + '/')) {
      assert.ok(html.includes('href="' + target + '"'), target);
    }
  }
});

test('both audience workflows keep the product in one section and the guide compares seven identified tools', () => {
  const { faqEntities } = require('../scripts/build-site.cjs');
  const tools = ['ClipKnife', 'ClipCatalog', 'FrameQuery', 'Fast Video Cataloger', 'Frame-Find', 'ClipSeek', 'VideoSeek'];
  for (const prefix of ['docs/content/', 'locales/en/content/']) {
    const price = prefix.startsWith('docs/') ? '66 元' : 'USD 20.00';
    for (const slug of ['for-self-media', 'for-video-editors']) {
      const markdown = read(prefix + 'scenes/' + slug + '.md');
      const branded = markdown.split(/^## /m).filter(section => section.includes('ClipKnife'));
      assert.equal(branded.length, 1, slug);
      assert.ok(branded[0].includes(price), slug);
      assert.equal(faqEntities(markdown, { sectionOnly: true }).length, 3);
      assert.match(renderMarkdown(markdown).html, /<table\b/);
    }
    const guide = read(prefix + 'guide/best-local-video-search-software-2026.md');
    const sections = guide.split(/^## FAQ$/m)[0].split(/^### /m).slice(1);
    assert.equal(sections.length, tools.length);
    for (const name of tools) {
      const section = sections.find(body => body.split('\n', 1)[0].includes(name));
      assert.ok(section, name);
      if (name === 'ClipKnife') assert.ok(section.includes(price));
      else assert.match(section, /\]\(https:\/\//);
    }
    assert.equal(faqEntities(guide, { sectionOnly: true }).length, 3);
  }
});

test('image and face search are listed with B-roll in the desktop menu, mobile menu and footer', () => {
  const { transformText, profiles } = require('../scripts/build-regions.cjs');
  const facts = require('../scripts/site-facts.cjs').readFacts();
  for (const edition of Object.keys(profiles)) {
    const html = transformText(read('docs/index.html'), 'index.html', edition, facts, facts.globalDownloadUrl);
    const menus = [
      html.match(/<header\b[\s\S]*?<nav\b[\s\S]*?<ul\b[^>]*>([\s\S]*?)<\/ul>/)[1],
      html.match(/<div id="mobileMenu"[^>]*>\s*<ul\b[^>]*>([\s\S]*?)<\/ul>/)[1],
      html.match(/<footer\b[\s\S]*?<nav\b[\s\S]*?<ul\b[^>]*>([\s\S]*?)<\/ul>/)[1],
    ];
    for (const menu of menus) {
      for (const slug of ['search-broll-footage', 'find-similar-images', 'organize-media-by-person']) {
        assert.equal(menu.split('href="scenes/' + slug + '/"').length - 1, 1, slug);
      }
    }
  }
});

test('licensing and workflow questions publish visible answers, links and matching FAQ entries in both languages', () => {
  const { transformText, profiles } = require('../scripts/build-regions.cjs');
  const facts = require('../scripts/site-facts.cjs').readFacts();
  const routes = [
    ['scenes/search-broll-footage'],
    ['scenes/search-video-dialogue'],
    ['scenes/organize-media-by-person', 'blog/find-person-in-videos'],
    ['compare/clipseek', 'compare/clipcatalog', 'compare'],
    ['scenes/manage-multiple-drives', 'blog/multi-drive-video-library'],
  ];
  const file = 'faq/index.html';
  for (const [edition, profile] of Object.entries(profiles)) {
    const html = transformText(read('docs/' + file), file, edition, facts, facts.globalDownloadUrl);
    const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
    const faq = graph.find(entry => entry['@type'] === 'FAQPage');
    assert.equal(faq.inLanguage, profile.language);
    const body = html.match(/<div class="doc-content"[^>]*>([\s\S]*?)<\/div>/)[1];
    const headings = [...body.matchAll(/<h2\b[^>]*>([^<]+)<\/h2>\s*<p>([\s\S]*?)<\/p>/g)];
    const cn = edition === 'cn';
    const priceQuestion = cn ? '素刀收费吗？多少钱？' : 'How much does ClipKnife cost?';
    const priceHeadings = headings.filter(([, name]) => name === priceQuestion);
    assert.equal(priceHeadings.length, 1);
    const priceAnswer = priceHeadings[0][2];
    assert.match(priceAnswer, cn ? /66 元开通永久授权（限时价，无订阅）.*2 台设备.*7 天/ : /USD 20\.00.*perpetual license.*no subscription.*two devices.*seven-day free trial/);
    assert.ok(priceAnswer.includes('href="../purchase/"'));
    assert.deepEqual(faq.mainEntity.filter(item => item.name === priceQuestion).map(item => item.acceptedAnswer.text), [priceAnswer.replace(/<[^>]+>/g, '')]);
    const names = new Set();
    for (const links of routes) {
      const matches = headings.filter(([, , answer]) => links.every(route => answer.includes('href="../' + route + '/"')));
      assert.equal(matches.length, 1, links.join(', '));
      const [, name, answer] = matches[0];
      if (links[0] !== 'scenes/search-video-dialogue') {
        const lastLink = [...answer.matchAll(/<a href="([^"]+)">([^<]+)<\/a>/g)].at(-1);
        assert.equal(lastLink[1], '../' + links.at(-1) + '/');
        assert.match(lastLink[2], edition === 'cn' ? /^详见/ : /^See /);
      }
      const items = faq.mainEntity.filter(item => item.name === name);
      assert.equal(items.length, 1, name);
      assert.equal(items[0]['@type'], 'Question');
      assert.deepEqual(items[0].acceptedAnswer, { '@type': 'Answer', text: answer.replace(/<[^>]+>/g, '') });
      names.add(name);
    }
    assert.equal(names.size, routes.length);
    const reading = body.match(/<h2\b[^>]*>(延伸阅读|Further reading)<\/h2>\s*<ul>([\s\S]*?)<\/ul>/);
    assert.ok(reading, 'Further reading belongs below the final FAQ answer');
    assert.ok(body.indexOf(reading[0]) > body.lastIndexOf(headings.at(-1)[0]));
    assert.ok(!faq.mainEntity.some(question => question.name === reading[1]));
    assert.deepEqual([...reading[2].matchAll(/<a href="([^"]+)"/g)].map(match => match[1]), [
      '../scenes/aerial-footage/', '../blog/multi-drive-video-library/', '../blog/find-person-in-videos/', '../compare/',
    ]);
  }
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
    const price = page === 'faq' ? facts.pricing.promotionalPrice : facts.pricing.currentPrice;
    assert.ok(copy.includes(`**${price} 元人民币**`));
    assert.doesNotMatch(copy, /限时优惠价|原价为? \*\*99 元/);
  }
  assert.equal(facts.globalPricing.currentPrice, 20);
  assert.equal(facts.globalPricing.regularPrice, 20);
  assert.equal(facts.globalPricing.currency, 'USD');
  assert.equal(facts.pricing.regularPrice, 88);
  assert.equal(facts.pricing.currency, 'CNY');
  assert.equal(facts.pricing.currentPrice, 88);
  assert.equal(facts.pricing.promotionalPrice, 66);
  assert.equal(facts.pricing.trialDays, 7);
});

test('GitHub Pages uploads the generated redirect site with working deep links and a 404 fallback', t => {
  const { build } = require('../scripts/legacy-redirects.cjs');
  const input = fs.mkdtempSync(path.join(os.tmpdir(), 'clipknife-pages-'));
  t.after(() => fs.rmSync(input, { recursive: true, force: true }));
  for (const file of ['manual/site-facts.json', 'docs/sitemap.xml']) {
    const target = path.join(input, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join(root, file), target);
  }

  const { directory } = build(input);
  const workflow = read('.github/workflows/docs-check.yml');
  const upload = workflow.indexOf('uses: actions/upload-pages-artifact@');
  const deploy = workflow.indexOf('uses: actions/deploy-pages@');
  assert.match(workflow, /^  workflow_dispatch:/m);
  assert.ok(upload >= 0 && deploy > upload, 'Upload the Pages artifact before deploying it');
  assert.ok(workflow.slice(upload, deploy).includes(`path: ${directory}`), 'The Pages upload must use the generated directory');
  for (const [file, route] of [['index.html', '/'], ['manual/index.html', '/manual/'], ['404.html', '/old-link/']]) {
    const html = fs.readFileSync(path.join(input, directory, file), 'utf8');
    const fallback = file === '404.html' ? '/' : route;
    assert.ok(html.includes(`<a href="https://clipknife.cn${fallback}">`), file);
    let redirectedTo;
    const location = {
      hostname: 'qianqianhaiou.github.io', pathname: '/ClipKnife' + route, search: '?from=old', hash: '#section',
      replace(url) { redirectedTo = url; },
    };
    vm.runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1], { location });
    assert.equal(redirectedTo, `https://clipknife.cn${route}?from=old#section`, file);
  }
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

test('new and existing sitemap entries use the document review date in a batch with a later date', (t) => {
  const f = fixture(t);
  const audit = path.join(f.root, 'manual/content-review.json');
  const pages = path.join(f.root, 'manual/site-pages.json');
  const review = JSON.parse(fs.readFileSync(audit, 'utf8'));
  const entries = JSON.parse(fs.readFileSync(pages, 'utf8'));
  review.reviewed_at = '2026-12-07';
  fs.writeFileSync(audit, JSON.stringify(review));
  for (const date of ['2026-12-05', '2026-12-06']) {
    entries[0].reviewedAt = date;
    fs.writeFileSync(pages, JSON.stringify(entries));
    run('--write', f.root);
    const xml = fs.readFileSync(path.join(f.root, 'docs/sitemap.xml'), 'utf8');
    assert.ok(xml.includes('<loc>https://clipknife.cn/faq/</loc><lastmod>' + date + '</lastmod>'));
    assert.equal(run('--check', f.root).changed, 0);
  }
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
