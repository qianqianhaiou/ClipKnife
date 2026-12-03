'use strict';
const home = require('../docs/assets/home-i18n.js');
const purchase = require('../docs/assets/purchase-i18n.js');
const demo = Object.fromEntries(Object.values(require('../demo/src/fallback-copy.json')));
demo['../assets/demo/preview.webp'] = '../assets/demo/preview-en.webp';
const documents = require('../locales/en/site-copy.json');
const { isDocumentPage, prepareEnglishDocument } = require('./document-language.cjs');
const dictionaries = { 'index.html': home, 'purchase/index.html': purchase, 'demo/index.html': demo };
const names = new Set(['alt', 'aria-label', 'title', 'placeholder', 'data-description', 'data-title', 'content']);
const entities = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', copy: '©', nbsp: '\u00a0' };
const decode = value => value.replace(/&(#x[\da-f]+|#\d+|amp|quot|apos|lt|gt|copy|nbsp);/gi, (entity, name) => {
  if (!name.startsWith('#')) return entities[name.toLowerCase()];
  const point = name[1].toLowerCase() === 'x' ? parseInt(name.slice(2), 16) : Number(name.slice(1));
  return point > 0 && point <= 0x10ffff && !(point >= 0xd800 && point <= 0xdfff) ? String.fromCodePoint(point) : entity;
});
const escape = value => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

// Tokenize the authored static pages, leaving comments, scripts, styles and site links intact.
// Quoted angle brackets are part of attributes, not tag boundaries.
function renderEnglish(html, relative, projectRoot) {
  const english = dictionaries[relative] || (isDocumentPage(relative) ? documents : null);
  if (!english) return html;
  html = prepareEnglishDocument(html, relative, projectRoot);
  function translate(value) {
    const key = value.replace(/\s+/g, ' ').trim();
    if (Object.hasOwn(english, key)) return value.replace(/\S[\s\S]*\S|\S/, () => english[key]);
    if (/[\u3400-\u9fff]/u.test(value)) throw new Error(`Missing English copy in ${relative}: ${key}`);
    return value;
  }
  function translatedHtml(value) {
    const result = translate(decode(value));
    return result === decode(value) ? value : escape(result);
  }
  function schemaValue(value, key) {
    if (key === 'inLanguage') return 'en';
    if (typeof value === 'string') return translate(value);
    if (Array.isArray(value)) return value.map(item => schemaValue(item));
    if (value && typeof value === 'object') {
      const result = Object.fromEntries(Object.entries(value).map(([name, item]) => [name, schemaValue(item, name)]));
      if (value['@type'] === 'SoftwareApplication' || value['@type'] === 'WebSite') result.inLanguage = 'en';
      return result;
    }
    return value;
  }
  return html.replace(/<!--[\s\S]*?-->|<(script|style)\b(?:[^>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/\1\s*>|<a\b(?=[^>]*\bdata-site-switch\b)(?:[^>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/a\s*>|<![^>]*>|<\/?[a-z][\w:-]*(?:[^>"']|"[^"]*"|'[^']*')*>|[^<]+|</gi, (token, rawTag) => {
    if (rawTag) {
      if (rawTag.toLowerCase() !== 'script' || !/^<script\b[^>]*\btype="application\/ld\+json"/.test(token)) return token;
      return token.replace(/(>)([\s\S]*)(<\/script\s*>)$/i, (_, open, json, close) => open + JSON.stringify(schemaValue(JSON.parse(json)), null, 2).replace(/</g, '\\u003c') + close);
    }
    if (token.startsWith('<!') || /^<a\b[^>]*\bdata-site-switch\b/.test(token)) return token;
    if (!token.startsWith('<')) return translatedHtml(token);
    return token.replace(/(\s)([\w:-]+)(\s*=\s*)(["'])([\s\S]*?)\4/g, (attribute, space, name, equals, quote, value) => {
      let replacement = value;
      if (name === 'lang' && /^<html\b/.test(token)) replacement = 'en';
      else if ((name === 'src' || name === 'href') && Object.hasOwn(english, value)) replacement = english[value];
      else if (name === 'href' && /\bdata-policy-link\b/.test(token)) replacement = value.replace(/\/(?:en\/)?$/, '/en/');
      else if (name === 'content' && /\bproperty="og:locale"/.test(token)) replacement = 'en_US';
      else if (names.has(name) || name === 'value' && /\bdata-compare-query\b/.test(token)) replacement = translatedHtml(value);
      return space + name + equals + quote + replacement + quote;
    });
  });
}

module.exports = { renderEnglish };
