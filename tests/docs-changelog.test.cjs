const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const docsRoot = path.join(__dirname, '..', 'docs');
const publishedVersions = ['v2.12.12', 'v2.12.10', 'v2.12.8', 'v2.12.6', 'v2.12.4', 'v2.12.2', 'v2.12.0', 'v2.11.0', 'v2.10.2', 'v2.10.0', 'v2.9.0', 'v2.8.10', 'v2.8.8', 'v2.8.6', 'v2.7.0', 'v2.6.0', 'v2.5.0', 'v2.4.4', 'v2.4.0', 'v2.3.0', 'v2.2.1', 'v2.2.0', 'v2.1.0', 'v2.0.1'];
const releaseIndex = fs.readFileSync(path.join(docsRoot, 'changelog', 'index.html'), 'utf8');
const sitemap = fs.readFileSync(path.join(docsRoot, 'sitemap.xml'), 'utf8');
const releaseItems = [...releaseIndex.matchAll(/<a class="release-item" href="([^"]+)">([\s\S]*?)<\/a>/g)];

for (const version of publishedVersions) {
  test(`${version} has a published Markdown document and a matching page`, () => {
    const page = fs.readFileSync(path.join(docsRoot, 'changelog', version, 'index.html'), 'utf8');
    const source = page.match(/data-doc-src="([^"]+)"/);
    assert.ok(source, 'The page must load a Markdown document');
    const markdownPath = path.resolve(docsRoot, 'changelog', version, source[1]);
    assert.equal(markdownPath, path.join(docsRoot, 'content', 'changelog', `${version}.md`));
    const markdown = fs.readFileSync(markdownPath, 'utf8');

    assert.equal(markdown.split(/\r?\n/)[0], `# ${version}`);
    assert.doesNotMatch(markdown, /发布通道：|发布状态：|对比版本：/);
    assert.doesNotMatch(markdown, /待发布|尚未发布|将在正式发布时|发布计划/);
    assert.ok(page.includes(`<title>素刀 ClipKnife ${version} 更新日志</title>`));
    assert.ok(page.includes(`rel="canonical" href="https://clipknife.cn/changelog/${version}/"`));
    assert.ok(page.includes('src="../../assets/docs.js"'));
    assert.ok(page.includes('id="docToc"'));
    const versionReview = page.match(/<p class="doc-review">适用版本 ([\d.]+)/);
    if (versionReview) assert.equal(versionReview[1], version.slice(1), 'Historical release labels must retain their own version');
    assert.doesNotMatch(page, /home-particle-scroll\.js|http-equiv="origin-trial"/);

    const date = markdown.match(/发布时间：(\d{4}-\d{2}-\d{2})/);
    assert.ok(date, 'Published releases must include a release date');
    const items = releaseItems.filter((item) => item[1] === `${version}/`);
    assert.equal(items.length, 1, 'Each version must appear exactly once in the release index');
    assert.ok(items[0][2].includes(`<span class="release-date">${date[1]}</span>`));
    assert.ok(items[0][2].includes('<strong>正式版本</strong>'));

    const sitemapEntries = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)];
    assert.equal(sitemapEntries.filter((item) => item[1] === `https://clipknife.cn/changelog/${version}/`).length, 1);
  });

  test(`${version} resolves local navigation, assets, Markdown and download links`, () => {
    const pagePath = path.join(docsRoot, 'changelog', version, 'index.html');
    const page = fs.readFileSync(pagePath, 'utf8');
    const markdown = fs.readFileSync(path.join(docsRoot, 'content', 'changelog', `${version}.md`), 'utf8');
    const links = [
      ...[...page.matchAll(/(?:href|src|data-doc-src)="([^"]+)"/g)].map((match) => match[1]),
      ...[...markdown.matchAll(/\]\(([^)]+)\)/g)].map((match) => match[1]),
    ];

    for (const link of links) {
      const url = new URL(link, `https://clipknife.cn/changelog/${version}/`);
      if (url.origin !== 'https://clipknife.cn') continue;
      const target = path.join(docsRoot, decodeURIComponent(url.pathname));
      const file = url.pathname.endsWith('/') ? path.join(target, 'index.html') : target;
      assert.ok(fs.statSync(file).isFile(), `Missing local destination: ${link}`);
      if (url.hash) {
        const content = fs.readFileSync(file, 'utf8');
        assert.ok(content.includes(`id="${decodeURIComponent(url.hash.slice(1))}"`), `Missing anchor: ${link}`);
      }
    }
  });
}

test('the release index lists the newest published versions first', () => {
  const expected = Object.keys(require('./fixtures/release-dates.json')).reverse();
  assert.deepEqual(releaseItems.map((item) => item[1]), expected.map((version) => version + '/'));
  const latest = 'v' + require('../manual/site-facts.json').version;
  assert.equal(expected[0], latest);
  assert.ok(releaseIndex.match(/<meta name="description" content="([^"]+)"/)?.[1].includes(latest));
  assert.ok(releaseIndex.match(/<meta property="og:description" content="([^"]+)"/)?.[1].includes(latest));
});

test('v2.10.0 describes broader search and episode trimming in both languages', () => {
  const file = 'content/changelog/v2.10.0.md';
  const chinese = fs.readFileSync(path.join(docsRoot, file), 'utf8');
  const english = fs.readFileSync(path.join(docsRoot, '../locales/en', file), 'utf8');
  assert.match(chinese, /扩大语义范围检索/);
  assert.match(chinese, /去除连续剧片段的片尾/);
  assert.match(english, /Broaden search/);
  assert.match(english, /trim the closing credits from TV episodes/);
});

test('v2.10.2 lists the reference-image search fix in both languages', () => {
  const file = 'content/changelog/v2.10.2.md';
  assert.ok(fs.readFileSync(path.join(docsRoot, file), 'utf8').includes('修复以图搜图异常问题'));
  assert.ok(fs.readFileSync(path.join(docsRoot, '../locales/en', file), 'utf8').includes('Fixed an issue when searching with a reference image.'));
});

test('v2.11.0 lists the Subtitle Eraser tool in both languages', () => {
  const file = 'content/changelog/v2.11.0.md';
  assert.ok(fs.readFileSync(path.join(docsRoot, file), 'utf8').includes('新增字幕擦除工具'));
  assert.ok(fs.readFileSync(path.join(docsRoot, '../locales/en', file), 'utf8').includes('Added the Subtitle Eraser tool.'));
});

test('v2.12.0 describes joining dialogue clips into a video in both languages', () => {
  const file = 'content/changelog/v2.12.0.md';
  const chinese = fs.readFileSync(path.join(docsRoot, file), 'utf8');
  const english = fs.readFileSync(path.join(docsRoot, '../locales/en', file), 'utf8');
  assert.match(chinese, /台词串烧.*拼接台词生成视频/);
  assert.match(english, /Dialogue Montage.*join the clips into a single video/);
});

test('v2.12.2 covers indexing, search results, shot browsing and individual task retries in both languages', () => {
  const file = 'content/changelog/v2.12.2.md';
  const chinese = fs.readFileSync(path.join(docsRoot, file), 'utf8');
  const english = fs.readFileSync(path.join(docsRoot, '../locales/en', file), 'utf8');
  for (const change of [/人物索引性能/, /智能搜索.*更多匹配结果/, /灵感漫游.*分镜展示视频/, /单独重试失败任务/]) {
    assert.match(chinese, change);
  }
  for (const change of [/person indexing performance/i, /Smart Search.*more matches/, /Inspiration.*individual video shots/, /retry an individual failed task/]) {
    assert.match(english, change);
  }
});

test('v2.12.10 describes local search and exporting clips of people together in both languages', () => {
  const file = 'content/changelog/v2.12.10.md';
  const chinese = fs.readFileSync(path.join(docsRoot, file), 'utf8');
  const english = fs.readFileSync(path.join(docsRoot, '../locales/en', file), 'utf8');
  assert.deepEqual(chinese.match(/^\d+\. .+$/gm), [
    '1. 新增本地人物找片和同框片段导出。',
    '2. 优化部分已知问题。',
  ]);
  assert.match(english, /find people.*on your device.*export clips.*appear together/);
  assert.match(english, /known issues/);
  const item = releaseItems.find((entry) => entry[1] === 'v2.12.10/');
  assert.match(item[2], /本地人物找片和同框片段导出.*优化部分已知问题/);
});

test('v2.12.12 covers online media search, component downloads and installation, and video indexing', () => {
  const file = 'content/changelog/v2.12.12.md';
  const chinese = fs.readFileSync(path.join(docsRoot, file), 'utf8');
  const english = fs.readFileSync(path.join(docsRoot, '../locales/en', file), 'utf8');
  const item = releaseItems.find((entry) => entry[1] === 'v2.12.12/');
  for (const change of [/全网素材搜索/, /组件下载.*备用通道/, /Windows.*组件安装/, /视频索引.*分批异步处理/]) {
    assert.match(chinese, change);
    assert.match(item[2], change);
  }
  for (const change of [/Online media search/, /backup source for component downloads/, /component installation on Windows/, /indexes videos.*batches asynchronously/]) {
    assert.match(english, change);
  }
});
