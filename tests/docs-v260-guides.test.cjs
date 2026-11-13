'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { renderMarkdown } = require('../docs/assets/docs.js');
const { version } = require('../manual/site-facts.json');
const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
const entry = '系统设置 → 诊断与修复 → 进入创作助手（临时入口）';
const publicAssets = [
  '/assets/home.css', '/assets/home.js', '/assets/compare.css', '/assets/compare.js',
  '/assets/screenshots/material-library.webp', '/assets/screenshots/smart-search.webp',
  '/assets/screenshots/video-storyboard.webp', '/assets/screenshots/creative-tools.webp',
  '/assets/compare/jianying.ico', '/assets/compare/eagle.png', '/assets/compare/billfish.ico',
];

test('robots keeps published resources crawlable, including guide images and language scripts', () => {
  const robots = read('docs/robots.txt');
  assert.match(robots, /^User-agent: \*$/m);
  assert.match(robots, /^Allow: \/$/m);
  assert.doesNotMatch(robots, /^Disallow: \/assets/m);
  for (const asset of [...publicAssets, '/assets/home-i18n.js', '/assets/manual/01-first-launch.png']) {
    assert.ok(fs.existsSync(path.join(root, 'docs', asset)), asset);
  }
});

for (const name of ['manual', 'faq']) {
  test(`${name}: current published operational guidance replaces development labels`, () => {
    const md = read(`docs/content/${name}.md`);
    assert.match(md, new RegExp(`适用(?:版本|范围)：Windows x64，v${version.replaceAll('.', '\\.')}；`));
    const page = require('../manual/site-pages.json').find(page => page.route === name);
    assert.ok(md.includes(`更新时间：${page.reviewedAt}`));
    if (name === 'faq') assert.ok(md.includes('从分组中移出素材也只影响分组成员关系'));
    assert.ok(md.includes(entry));
    for (const term of ['我的分组', '添加到分组', '一次性导入', '单独添加的文件', '高级初始化', '从素材库移除', '原文件']) assert.ok(md.includes(term), term);
    const publishedStart = md.indexOf('更新时间：');
    assert.ok(publishedStart > 0, 'Published guidance keeps its version and review boundary');
    const preview = md.slice(0, publishedStart);
    assert.match(preview, /待发布/);
    assert.match(preview, /不代表当前公开安装包/);
    assert.match(preview, /没有过期日/);
    assert.match(preview, /无需联网复验或定期续期/);
    assert.match(preview, /1／3／7／30 天/);
    assert.match(preview, /官方签发时起算/);
    assert.match(preview, /到期停止使用/);
    assert.doesNotMatch(md.slice(publishedStart), /待发布|尚未发布|开发版/);
    assert.match(md, /保留原文件|不会删除.*原始素材/);
    assert.match(md, /系统文件管理器/);
    assert.doesNotMatch(md, /项目用于|使用项目的一般流程|以下说明适用于已发布的 v2\.5\.0 项目管理/);
    assert.match(md, /不再自动.*项目片段|取消项目专用的自动片段准备/);
    assert.match(md, /旧项目导出文件|已有导出文件保留/);
    assert.match(md, /重启不会|重启后.*不会|重启不会自动/);
    assert.ok(md.includes('../changelog/v2.6.0/'));
  });
}

test('both static guides contain the exact Markdown render, with current sitemap dates', () => {
  for (const name of ['faq', 'manual']) {
    const md = read(`docs/content/${name}.md`);
    const html = read(`docs/${name}/index.html`);
    assert.ok(html.includes(renderMarkdown(md).html), `${name} has stale body`);
    assert.ok(html.includes(entry));
    assert.match(html, /data-doc-prerendered="true"/);
    const xml = read('docs/sitemap.xml');
    const row = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].find((m) => m[1].includes(`<loc>https://clipknife.cn/${name}/</loc>`));
    assert.ok(row);
    assert.ok(row[1].includes(`<lastmod>${require('../manual/content-review.json').reviewed_at}</lastmod>`), 'Guide content and shared policy links must carry the latest review date');
  }
});

test('existing FAQ schema does not silently claim changed operational questions', () => {
  const html = read('docs/faq/index.html');
  const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const schema = graph['@graph'].find(item => item['@type'] === 'FAQPage');
  const md = read('docs/content/faq.md');
  const strip = (text) => text.replace(/<[^>]+>/g, '').replace(/\s/g, '');
  for (const question of schema.mainEntity) {
    if (!/项目|分组|初始化|单个文件|永久删除|从素材库移除|创作助手/.test(question.name)) continue;
    const sections = md.split(/^#{2,3} /m);
    const section = sections.find((s) => s.split('\n')[0] === question.name);
    assert.ok(section, question.name);
    assert.equal(strip(renderMarkdown(section.slice(section.indexOf('\n') + 1)).html), strip(question.acceptedAnswer.text));
  }
});
