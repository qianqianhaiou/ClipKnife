'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { renderMarkdown } = require('../docs/assets/docs.js');
const { renderDocument } = require('./prerender-docs.cjs');
const { faqEntities } = require('./build-site.cjs');
const root = path.resolve(__dirname, '..');
const isDocumentPage = name => /^(?:(?:manual|faq|features|limitations|requirements|about)\/index|(?:blog|guide)\/[a-z0-9-]+\/index|compare\/(?:(?:eagle|seek|focus|clipseek|clipcatalog)\/)?index|scenes\/(?:[a-z0-9-]+\/)?index|changelog\/(?:v\d+\.\d+\.\d+\/)?index)\.html$/.test(name);
const isDocumentSource = name => /^content\/(?:(?:manual|faq|features|limitations|requirements|about)|(?:blog|guide|scenes)\/[a-z0-9-]+|compare\/index|changelog\/v\d+\.\d+\.\d+)\.md$/.test(name);
const hash = text => createHash('sha256').update(text.replace(/\r\n/g, '\n')).digest('hex');
const escape = value => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function readEnglishMarkdown(relative, projectRoot = root) {
  if (!isDocumentSource(relative)) return null;
  const directory = path.join(projectRoot, 'locales/en');
  const source = fs.readFileSync(path.join(projectRoot, 'docs', relative), 'utf8');
  const reviewed = JSON.parse(fs.readFileSync(path.join(directory, 'sources.json'), 'utf8'));
  if (reviewed[relative] !== hash(source)) throw new Error(`English translation needs review: ${relative}`);
  return fs.readFileSync(path.join(directory, relative), 'utf8');
}

function prepareEnglishDocument(html, relative, projectRoot = root) {
  if (!isDocumentPage(relative)) return html;
  const src = html.match(/\bdata-doc-src="([^"]+)"/)?.[1];
  if (!src) return html;
  const source = path.posix.normalize(path.posix.join(path.posix.dirname(relative), src));
  const markdown = readEnglishMarkdown(source, projectRoot);
  if (markdown === null) throw new Error(`Missing English document mapping: ${relative}`);
  const original = renderMarkdown(fs.readFileSync(path.join(projectRoot, 'docs', source), 'utf8'));
  const translated = renderMarkdown(markdown, { language: 'en' });
  if (original.toc.length !== translated.toc.length || original.toc.some((heading, index) => heading.level !== translated.toc[index].level)) {
    throw new Error(`English document sections differ from source: ${source}`);
  }
  // Keep existing shared links working, including when the Markdown fallback loads.
  const headingIds = original.toc.map(heading => heading.id);
  html = html.replace(/(<div\b[^>]*\bdata-doc-src="[^"]+")([^>]*>)/, (_, start, end) =>
    start + end.replace(/\s+data-doc-heading-ids="[^"]*"/g, '').replace(/>$/, ` data-doc-heading-ids="${escape(JSON.stringify(headingIds))}">`));
  const url = html.match(/<link\b[^>]*rel="canonical"[^>]*href="([^"]+)"/)?.[1];
  html = renderDocument(html, markdown, url, { language: 'en', headingIds });
  // Schema content must describe the translated, visible document, not its Chinese source.
  return html.replace(/(<script\b[^>]*type="application\/ld\+json"[^>]*>)([\s\S]*?)(<\/script>)/g, (_, open, json, close) => {
    const data = JSON.parse(json);
    for (const entity of data['@graph'] || [data]) {
      if (entity.mainEntityOfPage) {
        entity.name = translated.toc[0].text;
        if (entity.headline) entity.headline = translated.toc[0].text;
      }
      if (entity['@type'] === 'FAQPage') {
        entity.mainEntity = faqEntities(markdown, { sectionOnly: !entity.mainEntityOfPage });
      }
    }
    return open + JSON.stringify(data, null, 2).replace(/</g, '\\u003c') + close;
  });
}

module.exports = { isDocumentPage, isDocumentSource, readEnglishMarkdown, prepareEnglishDocument };
