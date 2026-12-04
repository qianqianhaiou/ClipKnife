'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const { renderMarkdown } = require('../docs/assets/docs.js');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('current guides contain user instructions, without unpublished notes or implementation narratives', () => {
  const files = [
    'manual', 'faq', 'about', 'download', 'requirements',
    ...fs.readdirSync(path.join(root, 'docs/content/scenes')).map(name => 'scenes/' + name.slice(0, -3)),
  ];
  for (const name of files) {
    const text = read(`docs/content/${name}.md`);
    assert.doesNotMatch(text, /待发布|尚未发布|开发版|旧版流程|旧项目迁移|状态还不是 ready|ASR\s*→|VBS|底层重构|默认阈值（当前为 0\.5）/, name);
    assert.doesNotMatch(text, /v2\.6\.0 (?:将|简化|的)|不代表当前公开安装包|同时将视频添加到素材库/, name);
  }
  const home = read('docs/index.html');
  assert.doesNotMatch(home, /TransNetV2|ffmpeg|首次启动自动解压|后续版本会持续扩展/);
  assert.match(home, /短暂出现的细节可能遗漏/);
});

test('editing keeps operational prerequisites and original-file boundaries in both guides', () => {
  for (const name of ['manual', 'faq']) {
    const text = read(`docs/content/${name}.md`);
    for (const fact of ['HTTP 明文', '默认关闭', '系统文件管理器', '原文件', '词级时间戳', '近似模式', '6～8 GB', '8 GB', '16 GB', '批量视频拆分镜']) {
      assert.ok(text.includes(fact), `${name}: ${fact}`);
    }
    assert.match(text, /没有过期日/);
    assert.match(text, /无需联网复验或定期续期/);
    assert.match(text, /从官方签发时起算/);
    assert.match(text, /不覆盖(?:已有文件|原视频或已有结果)/);
  }
});

test('release copy preserves every historical publication date and essential upgrade constraints', () => {
  const dates = require('./fixtures/release-dates.json');
  const files = fs.readdirSync(path.join(root, 'docs/content/changelog')).sort();
  assert.deepEqual(files, Object.keys(dates).map(version => `${version}.md`).sort());
  for (const [version, date] of Object.entries(dates)) {
    const text = read(`docs/content/changelog/${version}.md`);
    assert.equal(text.split('\n')[0], '# ' + version);
    assert.equal(text.match(/20\d{2}-\d{2}-\d{2}/)?.[0], date, version);
    assert.doesNotMatch(text, /发布通道：|发布状态：|对比版本：|底层重构|虚拟列表缓存/);
  }
  assert.match(read('docs/content/changelog/v1.1.0.md'), /全量安装包[\s\S]*卸载[\s\S]*删除应用数据/);
  assert.match(read('docs/content/changelog/v2.4.0.md'), /580\.88/);
  const oldPrice = read('docs/content/changelog/v2.8.2.md');
  assert.match(oldPrice, /本版本发布时采用人民币 99 元买断制/);
  assert.match(oldPrice, /限时免费体验/);
  assert.match(oldPrice, /现行价格与试用规则[\s\S]*download/);
});

test('maintenance instructions and unpublished batch import notes stay outside the published root', () => {
  for (const file of ['docs/assets/manual/README.md', 'docs/assets/faq/README.md']) {
    assert.equal(fs.existsSync(path.join(root, file)), false, file);
  }
  assert.match(read('manual/website-assets.md'), /docs\/assets\/manual\//);
  const notes = read('manual/development-notes.md');
  assert.match(notes, /待发布[\s\S]*同时将视频添加到素材库/);
  assert.match(notes, /默认关闭/);
  assert.match(notes, /清空历史保留素材库记录/);
});

test('bilingual privacy copy distinguishes public identifiers from secrets and online license checks', () => {
  const cn = read('docs/content/privacy.md'), en = read('docs/content/privacy.en.md');
  assert.match(cn, /设备码、安装公钥标识及硬件摘要/);
  assert.match(cn, /原始系统安装标识、主板序列号和设备私钥不上传/);
  assert.match(en, /installation public-key identifier and hardware digests/);
  assert.match(en, /motherboard serial numbers and device private keys are not uploaded/);
  assert.match(cn, /在线激活、在线许可验证/);
  assert.match(en, /Online activation, online license verification/);
});

test('renamed sections retain old fragments in static and runtime Markdown output', () => {
  const sections = [
    ['manual', '10.-分组管理与旧项目迁移', '10.-分组管理'],
    ['manual', '13.-工具箱', '11.-工具箱'],
    ['manual', '14.-任务中心', '12.-任务中心'],
    ['manual', '15.-系统设置', '13.-系统设置'],
    ['manual', '16.-诊断与修复', '14.-诊断与修复'],
    ['manual', '17.-更新通知和关于', '15.-更新通知和关于'],
    ['manual', '18.-隐私与本地文件边界', '16.-隐私与本地文件边界'],
    ['manual', '19.-已知限制', '17.-已知限制'],
    ['manual', '20.-建议的日常使用方式', '18.-建议的日常使用方式'],
    ['manual', '高级初始化与旧版流程', '高级初始化'],
    ['manual', 'clipknife-使用手册', '素刀使用手册'],
    ['faq', '可以用-vbs-加载-pr-插件吗', '素刀连接pr-插件如何安装双击-ccx-没有反应怎么办'],
    ['faq', 'v2.6.0-把项目改为分组后旧数据怎么办', '怎样创建和使用分组'],
    ['faq', '离线永久许可需要定期联网或续期吗（待发布）', '离线永久许可需要定期联网或续期吗'],
    ['faq', '素刀如何收费需要手动获取激活码吗', '素刀免费吗是买断还是订阅'],
    ['about', '资料如何维护', '官方渠道与作者'],
    ['scenes/send-shots-to-editors', '资料与下一步', '继续了解'],
    ['changelog/v2.8.2', '价格说明', '本版本发布时的价格说明'],
    ['changelog/v1.1.3', '组件版本', '下载与升级'],
  ];
  const context = { window: {}, document: { querySelector: () => null } };
  vm.runInNewContext(read('docs/assets/docs.js'), context);
  for (const [route, old, current] of sections) {
    const md = read(`docs/content/${route}.md`);
    const staticHtml = read(`docs/${route}/index.html`);
    const rendered = renderMarkdown(md).html;
    const runtimeHtml = context.window.renderMarkdown(md).html;
    for (const html of [staticHtml, rendered, runtimeHtml]) {
      const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
      assert.equal(new Set(ids).size, ids.length, `${route}: duplicate IDs`);
      const oldIndex = html.indexOf(`id="${old}"`), currentIndex = html.indexOf(`id="${current}"`);
      assert.ok(oldIndex >= 0 && currentIndex > oldIndex && currentIndex - oldIndex < 250, `${route}: ${old}`);
    }
  }
});
