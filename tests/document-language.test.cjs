const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { createHash } = require('node:crypto');
const { readEnglishMarkdown, prepareEnglishDocument } = require('../scripts/document-language.cjs');
const { renderMarkdown } = require('../docs/assets/docs.js');
const root = path.resolve(__dirname, '..');

test('missing or stale translations stop publishing instead of falling back to Chinese', t => {
  const project = fs.mkdtempSync(path.join(os.tmpdir(), 'clipknife-document-language-'));
  t.after(() => fs.rmSync(project, { recursive: true, force: true }));
  const source = '# 手册\n\n## 开始\n\n操作说明\n';
  for (const directory of ['docs/content', 'locales/en/content']) fs.mkdirSync(path.join(project, directory), { recursive: true });
  fs.writeFileSync(path.join(project, 'docs/content/manual.md'), source);
  fs.writeFileSync(path.join(project, 'locales/en/sources.json'), JSON.stringify({
    'content/manual.md': createHash('sha256').update(source).digest('hex'),
  }));
  assert.throws(() => readEnglishMarkdown('content/manual.md', project), /ENOENT/);
  const translated = '# Manual\n\n## Getting started\n\nInstructions\n';
  fs.writeFileSync(path.join(project, 'locales/en/content/manual.md'), translated);
  assert.equal(readEnglishMarkdown('content/manual.md', project), translated);
  const template = '<html><head><link rel="canonical" href="https://clipknife.net/manual/" /></head><body><nav id="docToc"></nav><div data-doc-src="../content/manual.md"></div></body></html>';
  assert.match(prepareEnglishDocument(template, 'manual/index.html', project), /<h2 id="getting-started">Getting started<\/h2>/);
  fs.writeFileSync(path.join(project, 'locales/en/content/manual.md'), translated + '\n## An extra section\n');
  assert.throws(() => prepareEnglishDocument(template, 'manual/index.html', project), /sections differ from source/);
  fs.writeFileSync(path.join(project, 'docs/content/manual.md'), source + '\n新功能\n');
  assert.throws(() => readEnglishMarkdown('content/manual.md', project), /translation needs review/);
});

test('English rendering retains headings and legacy links for every translated document', () => {
  const sources = JSON.parse(fs.readFileSync(path.join(root, 'locales/en/sources.json'), 'utf8'));
  for (const source of Object.keys(sources)) {
    const original = fs.readFileSync(path.join(root, 'docs', source), 'utf8');
    const translated = readEnglishMarkdown(source);
    const chinese = renderMarkdown(original);
    const english = renderMarkdown(translated, { language: 'en', headingIds: chinese.toc.map(heading => heading.id) });
    const oldIds = [...chinese.html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
    const newIds = [...english.html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
    assert.equal(new Set(newIds).size, newIds.length, source + ': unique anchors');
    assert.deepEqual(english.toc.map(heading => heading.level), chinese.toc.map(heading => heading.level), source);
    for (const id of oldIds) assert.ok(newIds.includes(id), source + ': preserve ' + id);
    // Release dates are historical facts, not translation review dates.
    for (const date of original.match(/\b20\d{2}-\d{2}-\d{2}\b/g) || []) assert.ok(translated.includes(date), source + ': date ' + date);
  }
});

test('English renderer localizes table accessibility and missing image captions', () => {
  const markdown = '# Manual\n\n| Feature | Status |\n| --- | --- |\n| Search | Ready |\n\n![](example.png)';
  const html = renderMarkdown(markdown, { language: 'en' }).html;
  assert.match(html, /aria-label="Content table; scroll horizontally"/);
  assert.match(html, /alt="Documentation image"/);
  assert.doesNotMatch(html, /[\u3400-\u9fff]/u);
  assert.match(renderMarkdown(markdown).html, /内容表格，可横向滚动/);
});

test('public FAQs and checkout translations keep the sales channel out of customer copy', () => {
  const faq = fs.readFileSync(path.join(root, 'docs/faq/index.html'), 'utf8');
  const englishFaq = prepareEnglishDocument(faq, 'faq/index.html');
  const checkoutText = require('../docs/assets/purchase-i18n.js');
  const channelCopy = /分销|代理商|通过代理|联系代理|(?:专属|推广)链接|此链接立减|\b(?:affiliates?|distributors?|referrals?)\b|contact your agent|link discount|save[^.\n]*with this link/i;
  for (const text of [faq, englishFaq, ...Object.keys(checkoutText), ...Object.values(checkoutText)]) {
    assert.equal(channelCopy.exec(text)?.[0], undefined);
  }
});

test('the English pricing answer retains previously linked Chinese and English questions', () => {
  const html = prepareEnglishDocument(fs.readFileSync(path.join(root, 'docs/faq/index.html'), 'utf8'), 'faq/index.html');
  const maybeHeading = html.match(/((?:<span class="anchor-alias"[^>]*><\/span>\s*)+)<h2 id="is-clipknife-free-is-it-a-one-time-purchase-or-a-subscription"/);
  assert.ok(maybeHeading);
  for (const id of ['素刀如何收费需要手动获取激活码吗', 'how-much-does-clipknife-cost-do-i-need-to-obtain-an-activation-code-manually']) {
    assert.ok(maybeHeading[1].includes('id="' + id + '"'), id);
  }
});

test('a failed image in an English prerendered document shows an English recovery message', () => {
  let fail;
  let placeholder;
  const figure = { firstChild: null, querySelector: () => null, insertBefore: node => { placeholder = node; } };
  const img = { hidden: false, closest: () => figure, addEventListener: (event, callback) => { if (event === 'error') fail = callback; } };
  const mount = {
    getAttribute: name => name === 'data-doc-prerendered' ? 'true' : '../content/manual.md',
    querySelector: () => ({ textContent: 'Manual' }),
    querySelectorAll: selector => selector === 'img[data-placeholder]' ? [img] : [],
  };
  const document = {
    documentElement: { lang: 'en' }, title: 'Manual',
    querySelector: () => mount, getElementById: () => null,
    createElement: () => ({}),
  };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'docs/assets/docs.js'), 'utf8'), { document, window: { location: { hash: '' } } });
  fail();
  assert.equal(img.hidden, true);
  assert.match(placeholder.textContent, /This image could not be loaded/);
  assert.doesNotMatch(placeholder.textContent, /[\u3400-\u9fff]/u);
});
