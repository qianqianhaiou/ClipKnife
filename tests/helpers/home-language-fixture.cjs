const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '../..');
const html = fs.readFileSync(path.join(root, 'docs/index.html'), 'utf8');
const script = fs.readFileSync(path.join(root, 'docs/assets/home-i18n.js'), 'utf8');
const decode = value => value.replace(/&(?:amp|quot|apos|#39|lt|gt|copy|nbsp);/g, entity => ({
  '&amp;': '&', '&quot;': '"', '&apos;': "'", '&#39;': "'", '&lt;': '<', '&gt;': '>', '&copy;': '©', '&nbsp;': '\u00a0',
})[entity]);

// A small DOM double for the APIs used by home-i18n, populated from the actual HTML.
// It does not render CSS or substitute for browser/visual verification.
function fixture({ storage = new Map(), readError = false, writeError = false, htmlSource = html, scriptSource = script, url = 'http://localhost/', globals = {}, runScripts = true } = {}) {
  const elements = [], texts = [], stack = [], events = [];
  function matches(node, selector) {
    const match = selector.trim().match(/^([\w-]+)?(?:\[([\w:-]+)(?:="([^"]*)")?\])?$/);
    if (!match) throw new Error('Unsupported fixture selector: ' + selector);
    return (!match[1] || node.tagName === match[1]) && (!match[2] ||
      Object.hasOwn(node.attributes, match[2]) && (match[3] === undefined || node.attributes[match[2]] === match[3]));
  }
  function element(tagName, attributes, parentElement) {
    const listeners = new Map();
    const node = {
      tagName, attributes, parentElement, childNodes: [], listeners,
      hidden: Object.hasOwn(attributes, 'hidden'), value: attributes.value || '',
      dataset: new Proxy({}, {
        get: (_, key) => attributes['data-' + key.replace(/[A-Z]/g, char => '-' + char.toLowerCase())],
        set: (_, key, value) => { attributes['data-' + key.replace(/[A-Z]/g, char => '-' + char.toLowerCase())] = String(value); return true; },
      }),
      getAttribute: name => attributes[name] ?? null,
      setAttribute: (name, value) => { attributes[name] = String(value); },
      addEventListener(name, callback) {
        if (!listeners.has(name)) listeners.set(name, []);
        listeners.get(name).push(callback);
      },
      click() { for (const callback of listeners.get('click') || []) callback(); },
      querySelector(selector) { return elements.find(candidate => candidate !== this && matches(candidate, selector) && candidate.closest('[id="' + attributes.id + '"]') === this) || null; },
      focus() {},
      closest(selectors) {
        for (let current = this; current; current = current.parentElement) {
          if (selectors.split(',').some(selector => matches(current, selector))) return current;
        }
        return null;
      },
      get textContent() { return this.childNodes.map(child => child.nodeValue ?? child.textContent).join(''); },
      set textContent(value) { this.childNodes = [{ nodeValue: String(value), parentElement: this }]; },
    };
    elements.push(node);
    if (parentElement) parentElement.childNodes.push(node);
    return node;
  }
  function text(value, parentElement) {
    if (!parentElement) return;
    const node = { nodeValue: decode(value), parentElement };
    parentElement.childNodes.push(node);
    texts.push(node);
  }
  const voidTags = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'wbr']);
  for (const token of htmlSource.matchAll(/<!--[\s\S]*?-->|<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>|<![^>]*>|<\/?[^>]+>|[^<]+/gi)) {
    const value = token[0];
    if (value.startsWith('<!')) continue;
    if (value.startsWith('</')) { stack.pop(); continue; }
    if (!value.startsWith('<')) { text(value, stack.at(-1)); continue; }
    const open = value.match(/^<([\w-]+)\b([^>]*?)\/?>/);
    const attributes = {};
    for (const attr of open[2].matchAll(/([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
      attributes[attr[1]] = decode(attr[2] ?? attr[3] ?? attr[4] ?? '');
    }
    const node = element(open[1], attributes, stack.at(-1));
    if (token[1]) {
      text(value.slice(open[0].length).replace(/<\/[^>]+>$/, ''), node);
    } else if (!voidTags.has(open[1]) && !open[0].endsWith('/>')) {
      stack.push(node);
    }
  }
  const listeners = new Map();
  const document = {
    documentElement: elements.find(node => node.tagName === 'html'),
    querySelectorAll: selectors => elements.filter(node => selectors.split(',').some(selector => matches(node, selector))),
    querySelector: selector => document.querySelectorAll(selector)[0] || null,
    getElementById: id => elements.find(node => node.attributes.id === id),
    createTreeWalker() {
      let index = -1;
      return { currentNode: null, nextNode() { this.currentNode = texts[++index]; return this.currentNode || null; } };
    },
    addEventListener(name, callback) {
      if (!listeners.has(name)) listeners.set(name, []);
      listeners.get(name).push(callback);
    },
    dispatchEvent(event) {
      events.push(event);
      for (const callback of listeners.get(event.type) || []) callback(event);
    },
  };
  const windowListeners = new Map();
  const window = { location: new URL(url), addEventListener(name, callback) {
    if (!windowListeners.has(name)) windowListeners.set(name, []);
    windowListeners.get(name).push(callback);
  }, localStorage: {
    getItem(key) { if (readError) throw new Error('Storage denied'); return storage.get(key) ?? null; },
    setItem(key, value) { if (writeError) throw new Error('Storage full'); storage.set(key, value); },
  } };
  class CustomEvent { constructor(type, options) { this.type = type; this.detail = options.detail; } }
  const context = vm.createContext({ window, document, localStorage: window.localStorage, Error, NodeFilter: { SHOW_TEXT: 4 }, CustomEvent, ...globals });
  if (runScripts) {
    vm.runInContext(fs.readFileSync(path.join(root, 'docs/assets/site-region.js'), 'utf8'), context);
    vm.runInContext(scriptSource, context);
  }
  return { document, window, texts, elements, storage, events,
    run(source, extraGlobals = {}) { Object.assign(context, extraGlobals); vm.runInContext(source, context); },
    dispatchWindow(name, event = {}) { for (const callback of windowListeners.get(name) || []) callback(event); },
  };
}

module.exports = { fixture, html, root };
