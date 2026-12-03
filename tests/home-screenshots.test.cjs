const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transformText } = require('../scripts/build-regions.cjs');
const { readFacts } = require('../scripts/site-facts.cjs');
const { dimensions } = require('../scripts/image-metadata.cjs');
const { fixture, html, root } = require('./helpers/home-language-fixture.cjs');

const screenshots = ['smart-search', 'video-storyboard'];
const isPreview = value => /^assets\/demo\/preview(?:-en)?\.webp$/.test(value);
const facts = readFacts();
function references(f) {
  return f.elements.flatMap(node => ['src', 'href'].map(name => node.getAttribute(name)))
    .filter(value => value?.startsWith('assets/screenshots/') || isPreview(value));
}
function expected(english) {
  return [`assets/demo/preview${english ? '-en' : ''}.webp`, ...screenshots.flatMap(name => Array(3)
    .fill(`assets/screenshots/${english ? 'en/' : ''}${name}.webp`))];
}

for (const edition of ['global', 'cn']) {
  test(`${edition} homepage uses matching screenshots and original-image links before and after scripts`, () => {
    const source = transformText(html, 'index.html', edition, facts, null);
    const options = { htmlSource: source, url: `https://clipknife.${edition === 'global' ? 'net' : 'cn'}/` };
    for (const runScripts of [false, true]) {
      const f = fixture({ ...options, runScripts });
      assert.deepEqual(references(f), expected(edition === 'global'));
      if (edition === 'global') assert.doesNotMatch(f.texts.map(node => node.nodeValue).join(' '), /interface in Chinese/);
    }
  });
}

test('shared-source homepage localizes screenshots on the international host and keeps other media intact', () => {
  const f = fixture({ url: 'https://clipknife.net/' });
  assert.deepEqual(references(f), expected(true));
  const shared = fixture();
  for (const attribute of ['src', 'href']) {
    const media = page => page.elements.map(node => node.getAttribute(attribute))
      .filter(value => value?.startsWith('assets/') && !value.startsWith('assets/screenshots/') && !isPreview(value));
    assert.deepEqual(media(f), media(shared));
  }
});

test('English screenshots are distinct local images with the same declared dimensions', () => {
  for (const name of ['material-library', ...screenshots]) {
    const chinese = fs.readFileSync(path.join(root, `docs/assets/screenshots/${name}.webp`));
    const english = fs.readFileSync(path.join(root, `docs/assets/screenshots/en/${name}.webp`));
    assert.notDeepEqual(english, chinese, `${name} must not reuse Chinese pixels`);
    assert.deepEqual(dimensions(english), dimensions(chinese), name);
    assert.ok(english.length < 800 * 1024, `${name} should remain suitable for the homepage`);
  }
});

test('the homepage and standalone fallback show the same localized demo and AI notice before scripts run', () => {
  const demoHtml = fs.readFileSync(path.join(root, 'docs/demo/index.html'), 'utf8');
  const { note } = require('../demo/src/fallback-copy.json');
  for (const [edition, preview, notice] of [['cn', 'preview.webp', note[0]], ['global', 'preview-en.webp', note[1]]]) {
    const homepage = transformText(html, 'index.html', edition, facts, null);
    const demo = transformText(demoHtml, 'demo/index.html', edition, facts, null);
    assert.ok(homepage.includes(`src="assets/demo/${preview}"`));
    assert.ok(demo.includes(`src="../assets/demo/${preview}"`));
    assert.ok(homepage.includes(notice) && demo.includes(notice));
    const image = fs.readFileSync(path.join(root, 'docs/assets/demo', preview));
    assert.deepEqual(dimensions(image), [1440, 900]);
    assert.ok(image.length < 250000);
  }
  assert.notDeepEqual(fs.readFileSync(path.join(root, 'docs/assets/demo/preview.webp')),
    fs.readFileSync(path.join(root, 'docs/assets/demo/preview-en.webp')));
});
