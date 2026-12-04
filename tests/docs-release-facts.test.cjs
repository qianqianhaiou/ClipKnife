'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const read = name => fs.readFileSync(path.join(__dirname, '..', 'docs', name), 'utf8');

test('published content and assets omit the creative assistant and its dedicated setup', () => {
  const docs = path.join(__dirname, '..', 'docs');
  const removed = /创作助手|智能口播|通用专家|专家与技能|创作模型|creative[- ]assistant|creative models|OpenAI Compatible|deepseek-help|jianying-setting/i;
  const files = fs.readdirSync(docs, { recursive: true });
  for (const name of files) {
    assert.doesNotMatch(name, removed, `Retired public asset: ${name}`);
    if (!/\.(?:html|md|js|json|xml|txt)$/i.test(name)) continue;
    // Avoid dumping entire generated pages if this regression guard fails.
    const match = read(name).match(removed);
    assert.equal(match?.[0], undefined, `Retired public copy in ${name}`);
  }
});

test('screenshots with assistant navigation or descriptions are no longer published', () => {
  const retired = [
    'manual/07-settings-diagnostics.png', 'manual/08-diagnostics.png',
    'manual/09-system-update.png', 'manual/12-toolbox.png',
    'manual/13-toolbox-tts.png', 'manual/14-toolbox-image-enhance.png',
    'manual/audio-search.png', 'manual/smart-search.png', 'manual/smart-search2.png',
    'manual/jianying.png', 'screenshots/creative-tools.webp', 'screenshots/en/creative-tools.webp',
  ];
  for (const name of retired) {
    assert.equal(fs.existsSync(path.join(__dirname, '..', 'docs/assets', name)), false, name);
  }
  const manifest = require('../scripts/home-screenshots/manifest.json');
  for (const image of manifest.images) {
    assert.ok(fs.existsSync(path.join(__dirname, '..', image.file)), image.file);
  }
});

test('current guides retain independent creative tools and direct editor integration', () => {
  for (const name of ['content/faq.md', 'content/manual.md']) {
    const text = read(name);
    for (const feature of ['文本转语音', '图片清晰化', '视频增强', '批量视频拆分镜', 'Premiere']) {
      assert.ok(text.includes(feature), `${name}: ${feature}`);
    }
    assert.match(text, /WAV/);
  }
  const manual = read('content/manual.md');
  assert.match(manual, /视频理解与高光/);
  assert.match(manual, /MCP 与外部 Agent/);
  const chapters = [...manual.matchAll(/^## (\d+)\./gm)].map(match => Number(match[1]));
  assert.deepEqual(chapters, Array.from({ length: 18 }, (_, i) => i + 1));
});

test('video-detail editing is limited to tags and remains distinct from clip export', () => {
  const faq = read('content/faq.md').split('## 分镜编辑会修改原始视频吗？')[1].split('\n## ')[0];
  const manual = read('content/manual.md').split('## 8. 视频详情与分镜')[1].split('\n## 9.')[0];
  for (const text of [faq, manual]) {
    assert.ok(text.includes('仅限分镜标签'), 'Current UI editing must be scoped to tags');
    assert.ok(text.includes('不提供备注、起止时间调整、合并、拆分或删除分镜操作'));
    assert.ok(text.includes('导出'));
  }
  assert.ok(read('content/manual.md').includes('### 批量视频拆分镜'));
});

test('functional FAQ schema answers match their complete source sections', () => {
  const html = read('faq/index.html');
  const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const data = graph['@graph'].find(item => item['@type'] === 'FAQPage');
  const source = read('content/faq.md').replace(/\r\n/g, '\n');
  for (const title of ['支持哪些素材类型？', '视频搜索是搜索整个视频吗？', '素刀的本地 AI 需要什么样的硬件？']) {
    const question = data.mainEntity.find(q => q.name === title);
    assert.ok(question, `Missing functional FAQ ${title}`);
    const heading = `## ${title}\n`;
    assert.ok(source.includes(heading));
    const answer = source.split(heading)[1].split('\n## ')[0].trim().replace(/`/g, '').replace(/\s+/g, '');
    assert.equal(question.acceptedAnswer.text.replace(/\s+/g, ''), answer);
  }
});

test('search scene provides reproducible steps and labels query examples without invented measurements', () => {
  const html = read('scenes/search-video-content/index.html');
  assert.ok(html.includes(`适用版本：v${require('../manual/site-facts.json').version}`));
  assert.ok(html.includes('描述方式示例，不是检索成功率测试'));
  assert.ok(html.includes('<ol>'));
  assert.ok(html.includes('先用一个素材目录走完搜索流程'));
  assert.ok(html.includes('只读素材共享'));
  assert.ok(!html.includes('单人工具，不做多人协作'));
  assert.ok(!html.includes('找出本地所有相似画面'));
  const example = html.match(/<section id="blue-truck">([\s\S]*?)<\/section>/)?.[1];
  assert.ok(example, 'The selection guide links directly to the documented query');
  for (const evidence of ['蓝色卡车', '镜头 945 · 00:32:27–00:32:29', '镜头 946 · 00:32:29–00:32:31',
    '../../assets/manual/04-smart-search.png', '../../assets/manual/05-video-scenes.png', 'href="#search-to-edit"']) {
    assert.ok(example.includes(evidence), evidence);
  }
});
