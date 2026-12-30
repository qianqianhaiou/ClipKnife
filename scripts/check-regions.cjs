'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { check } = require('./check-site.cjs');
const { readFacts, pricingForEdition } = require('./site-facts.cjs');
const { profiles, transformText } = require('./build-regions.cjs');
const { renderEnglish } = require('./render-language.cjs');
const { isDocumentSource } = require('./document-language.cjs');
const root = path.resolve(__dirname, '..');
const englishPages = require('../locales/en/pages.json');
const args = process.argv.slice(2);
if (args.length > 1 || (args.length && args[0] !== '--upload')) throw new Error('Usage: node scripts/check-regions.cjs [--upload]');
const targets = args[0] === '--upload'
  ? [['global', 'docs-global']]
  : [['cn', '.cache/regions/cn'], ['global', '.cache/regions/global']];
for (const [edition, directory] of targets) {
  const docs = path.join(root, directory);
  const metadata = JSON.parse(fs.readFileSync(path.join(docs, 'edition.json'), 'utf8'));
  if (metadata.edition !== edition || metadata.origin !== profiles[edition].origin) throw new Error('Regional artifact identity mismatch');
  if (metadata.payments !== profiles[edition].payments) throw new Error('Regional payment provider mismatch');
  const sourceFacts = readFacts();
  const facts = { ...sourceFacts, siteUrl: profiles[edition].origin, pricing: pricingForEdition(sourceFacts, edition) };
  console.log(directory, check(root, { docs, facts }));
  if (edition === 'global') {
    for (const page of englishPages) {
      const markdown = fs.readFileSync(path.join(root, 'locales/en', page.source), 'utf8');
      const html = fs.readFileSync(path.join(docs, page.route, 'index.html'), 'utf8');
      if (fs.readFileSync(path.join(docs, page.source), 'utf8') !== markdown || !html.includes(`<title>${page.title}</title>`)) throw new Error(`Stale international page: ${page.route}`);
    }
    for (const name of fs.readdirSync(path.join(root, 'docs/content'), { recursive: true })
      .map(name => 'content/' + name.replace(/\\/g, '/')).filter(isDocumentSource)) {
      const expected = transformText(fs.readFileSync(path.join(root, 'docs', name), 'utf8'), name, edition, facts, facts.globalDownloadUrl);
      if (fs.readFileSync(path.join(docs, name), 'utf8') !== expected) throw new Error(`Stale English Markdown: ${name}`);
    }
  }
  for (const name of fs.readdirSync(docs, { recursive: true }).filter(name => name.endsWith('.html'))) {
    const html = fs.readFileSync(path.join(docs, name), 'utf8');
    if (edition === 'global' && renderEnglish(html, name.replace(/\\/g, '/')) !== html) throw new Error(`English must be present before scripts run: ${name}`);
    if (!html.includes(`data-edition="${edition}"`)) throw new Error(`Missing regional identity: ${name}`);
    if (name.replace(/\\/g, '/') === 'purchase/index.html') {
      if (!html.includes('id="create-order"') || !html.includes('id="restore-form"') || !html.includes('assets/purchase.js')) {
        throw new Error(`Regional checkout controls are missing: ${edition}`);
      }
    }
    if (/data-(?:home|purchase)-language|aria-label="Language \/ 语言"/.test(html)) throw new Error(`Retired language switch: ${name}`);
    const other = profiles[edition].other;
    const switches = [...html.matchAll(/<a\b[^>]*\bdata-site-switch\b[^>]*>/g)];
    const nativeEnglish = edition === 'global' && englishPages.some(page => `${page.route}/index.html` === name.replace(/\\/g, '/'));
    const sourceHasSwitch = !nativeEnglish && fs.readFileSync(path.join(root, 'docs', name), 'utf8').includes('data-site-switch');
    const requiresSwitch = edition === 'cn' || sourceHasSwitch;
    if ((requiresSwitch && !switches.length) || switches.some(([tag]) => !tag.includes(`href="${profiles[other].origin}/?edition=${other}"`))) throw new Error(`Incorrect site destination: ${name}`);
    if (edition === 'global' && html.includes('class="region-notice"')) throw new Error(`International notice banner must not be rendered: ${name}`);
    if (/^(terms|refund|privacy|acceptable-use)[/\\]/.test(name) && html.match(/<html\b[^>]*\slang="([^"]+)"/)?.[1] !== profiles[edition].language) throw new Error(`Incorrect policy language: ${name}`);
    for (const script of html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) JSON.parse(script[1]);
    if (edition === 'global' && /https:\/\/[^\s"'<>]+(?:%E7%B4%A0%E5%88%80|素刀)_[^\s"'<>]+\.exe/i.test(html)) throw new Error(`Domestic installer leaked into international site: ${name}`);
  }
}
