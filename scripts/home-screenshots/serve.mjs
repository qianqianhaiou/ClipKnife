// Isolated native screenshot fixture. Uses the sibling desktop app's components
// and dev dependencies; nothing here is shipped in the public website.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const desktop = path.resolve(root, '../clip-knife');
const mode = process.argv[2];
const configurations = { library: 'material-library-visual', search: 'search-visual', tools: 'settings-visual' };
if (!Object.hasOwn(configurations, mode)) throw new Error('Usage: node scripts/home-screenshots/serve.mjs library|search|tools');
const { loadConfigFromFile, createServer } = await import(pathToFileURL(path.join(desktop, 'node_modules/vite/dist/node/index.js')));
const loaded = await loadConfigFromFile({ command: 'serve', mode: 'development' }, path.join(desktop, 'scripts', configurations[mode], 'vite.config.ts'));
if (!loaded) throw new Error('Desktop preview configuration was not loaded');
const translations = Object.entries(JSON.parse(await fs.readFile(new URL('fixtures.en.json', import.meta.url), 'utf8')))
  .sort(([a], [b]) => b.length - a.length);
const photos = ['sunset', 'street', 'architecture', 'ceramic', 'forest', 'city', 'coast', 'dog', 'coffee', 'maple', 'coast', 'mountain'];
const main = path.join(desktop, 'scripts', configurations[mode], 'main.tsx').replaceAll('\\', '/');
const plugin = {
  name: 'english-homepage-screenshots', enforce: 'pre',
  configureServer(server) {
    server.middlewares.use((request, response, next) => {
      const url = new URL(request.url, 'http://fixture.invalid');
      let file;
      if (url.pathname === '/__reference-thumbnail.svg') file = photos[Number(url.searchParams.get('index'))];
      if (url.pathname === '/__search-photo.svg') file = ['traveler', 'sunset', 'coast'][Number(url.searchParams.get('i')) % 3];
      if (!file) return next();
      fs.readFile(path.join(root, 'docs/assets/demo', file + '.webp')).then(bytes => {
        response.setHeader('Content-Type', 'image/webp');
        response.end(bytes);
      }).catch(error => { response.statusCode = 500; response.end(String(error)); });
    });
  },
  transform(source, id) {
    const file = id.split('?')[0].replaceAll('\\', '/');
    if (!file.startsWith(desktop.replaceAll('\\', '/') + '/scripts/') || !/\.tsx?$/.test(file)) return;
    // Only sample data is translated here. Application controls use the actual
    // English runtime below, including text marked translate=no in sample files.
    for (const [chinese, english] of translations) source = source.replaceAll(chinese, english);
    // The homepage search illustration focuses on matching images and video shots.
    if (file.endsWith('/search-visual/main.tsx')) source = source.replace(': results;', ': results.filter(result => result.type !== "audio");');
    if (file === main) {
      source = 'import { setRuntimeLanguage as setWebsiteLanguage } from "../../src/i18n";\n' + source;
      source = source.replaceAll('window.ipc.postMessage(', 'sendWebsiteReport(');
      source = `
const sendNativeReport = window.ipc.postMessage.bind(window.ipc);
const sendWebsiteReport = (message: string) => {
  void (async () => {
    const report = JSON.parse(message);
    setWebsiteLanguage('en-US');
    await new Promise(resolve => setTimeout(resolve, 700));
    await Promise.all([...document.images].map(image => image.decode().catch(() => undefined)));
    const visibleChinese = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!/\\p{Script=Han}/u.test(node.textContent || '') || node.parentElement.closest('script,style')) continue;
      const range = document.createRange(); range.selectNodeContents(node);
      if ([...range.getClientRects()].some(box => box.width && box.height && box.bottom > 0 && box.top < innerHeight)) visibleChinese.push(node.textContent);
    }
    for (const input of document.querySelectorAll('input')) if (/\\p{Script=Han}/u.test(input.value)) visibleChinese.push(input.value);
    report.screenshot = { language: document.documentElement.lang, visibleChinese,
      images: [...document.images].filter(image => image.getClientRects().length).map(image => ({ loaded: image.complete && image.naturalWidth > 0 })) };
    if (report.screenshot.language !== 'en-US') report.errors.push('Screenshot language must be en-US');
    if (report.screenshot.images.some(image => !image.loaded)) report.errors.push('A screenshot image failed to load');
    if (visibleChinese.length) report.errors.push('Chinese text remains in the English screenshot: ' + visibleChinese.join(' | '));
    sendNativeReport(JSON.stringify(report));
  })().catch(error => sendNativeReport(JSON.stringify({ width: innerWidth, height: innerHeight, dpr: devicePixelRatio, errors: [String(error)] })));
};
` + source;
    }
    return { code: source, map: null };
  },
};
const server = await createServer({ ...loaded.config, configFile: false,
  plugins: [plugin, ...loaded.config.plugins],
  cacheDir: path.join(root, '.cache/home-screenshots/vite-' + mode),
  server: { ...loaded.config.server, port: 41387, strictPort: true },
});
await server.listen();
server.printUrls();
