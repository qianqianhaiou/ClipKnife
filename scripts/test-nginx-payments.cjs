'use strict';
// Real, isolated HTTP checks of the shipped payment proxy templates; no browser.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { spawn, spawnSync } = require('node:child_process');
const { once } = require('node:events');
const { randomUUID } = require('node:crypto');
const { setTimeout: delay } = require('node:timers/promises');
const root = path.resolve(__dirname, '..');
const slash = value => value.replace(/\\/g, '/');

async function listen(server) {
  server.listen(0, '127.0.0.1'); await once(server, 'listening'); return server.address().port;
}
async function reservePort() {
  const server = http.createServer(); const port = await listen(server);
  await new Promise(resolve => server.close(resolve)); return port;
}
function request(port, host, route, { method = 'GET', headers = {}, body = '', chunked = false } = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({ hostname: '127.0.0.1', port, path: route, method, agent: false,
      headers: { host, ...(body && !chunked ? { 'content-length': Buffer.byteLength(body) } : {}), ...headers } }, res => {
      const chunks = []; res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString() }));
    });
    req.setTimeout(15000, () => req.destroy(new Error('HTTP fixture timed out')));
    req.on('error', reject);
    if (chunked) { req.write(body); req.end(); } else req.end(body);
  });
}
async function slowBody(port) {
  return new Promise((resolve, reject) => {
    const started = performance.now();
    const req = http.request({ hostname: '127.0.0.1', port, path: '/api/payments/orders', method: 'POST', agent: false,
      headers: { host: 'clipknife.cn', 'content-length': 100, 'content-type': 'application/json' } }, res => {
      res.resume(); res.on('end', () => { req.destroy(); resolve({ status: res.statusCode, elapsed: performance.now() - started }); });
    });
    req.on('error', error => {
      // Windows Nginx closes an incomplete upload at the deadline without an
      // HTTP response. A reset counts only when the body timeout actually ran.
      if (error.code === 'ECONNRESET') resolve({ status: 'closed', elapsed: performance.now() - started });
      else reject(error);
    });
    req.setTimeout(14000, () => req.destroy(new Error('Slow-body deadline was not enforced')));
    req.flushHeaders(); req.write('{');
  });
}

async function runNginxPaymentChecks({ executable = process.env.CLIPKNIFE_NGINX } = {}) {
  if (!executable || !fs.existsSync(executable)) throw new Error('Set CLIPKNIFE_NGINX to an isolated local nginx executable');
  const work = path.join(root, '.cache', 'nginx-payments', randomUUID());
  fs.mkdirSync(path.join(work, 'logs'), { recursive: true });
  fs.mkdirSync(path.join(work, 'temp')); fs.mkdirSync(path.join(work, 'html'));
  fs.writeFileSync(path.join(work, 'html/index.html'), 'static fixture');
  let received = 0, child;
  const backend = http.createServer(async (req, res) => {
    received++;
    const chunks = []; for await (const chunk of req) chunks.push(chunk);
    if (req.url === '/api/payments/upstream-limit') {
      res.writeHead(429, { 'content-type': 'application/json', 'retry-after': '123', 'cache-control': 'private, no-store' });
      res.end(JSON.stringify({ code: 'PAYMENT_RATE_LIMITED', data: { retryAfterSeconds: 123, scope: 'create' } })); return;
    }
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ path: req.url, method: req.method, body: Buffer.concat(chunks).toString(),
      forwarded: req.headers['x-forwarded-for'], realIp: req.headers['x-real-ip'],
      authorization: req.headers.authorization, signature: req.headers['creem-signature'] }));
  });
  const backendPort = await listen(backend), port = await reservePort(), plainPort = await reservePort();
  const source = path.join(root, 'deploy/nginx');
  const includes = ['region-maps.conf', 'home-location.conf', 'proxy-api.conf', 'payment-limits.conf',
    'payment-protection.conf', 'payment-locations.conf', 'cn.conf', 'global.conf'];
  for (const file of includes) {
    let config = fs.readFileSync(path.join(source, file), 'utf8')
      .replaceAll('/etc/nginx/clipknife/', slash(work) + '/')
      .replaceAll('http://127.0.0.1:3000', `http://127.0.0.1:${backendPort}`);
    // Windows has no /dev/null. stderr is discarded by the isolated child below.
    if (process.platform === 'win32') config = config.replaceAll('error_log /dev/null crit;', 'error_log stderr crit;');
    if (file === 'cn.conf' || file === 'global.conf') {
      config = config.replaceAll('listen 80;', `listen 127.0.0.1:${plainPort};`)
        .replaceAll('listen 443 ssl;', `listen 127.0.0.1:${port};\n    add_header X-Test-Inherited "retained" always;`)
        .replace(/^\s*ssl_certificate(?:_key)? [^;]+;\r?\n/gm, '')
        .replace(/root \/var\/www\/clipknife-(?:cn|global);/g, `root "${slash(path.join(work, 'html'))}";`);
    }
    fs.writeFileSync(path.join(work, file), config);
  }
  const config = `daemon off; master_process off; error_log logs/error.log; pid logs/nginx.pid;
events { worker_connections 1024; }
http {
  access_log logs/access.log;
  client_body_temp_path temp/body; proxy_temp_path temp/proxy;
  map $http_x_test_country $clipknife_country { default $http_x_test_country; }
  include "${slash(path.join(work, 'region-maps.conf'))}";
  include "${slash(path.join(work, 'payment-limits.conf'))}";
  include "${slash(path.join(work, 'cn.conf'))}";
  include "${slash(path.join(work, 'global.conf'))}";
}`;
  fs.writeFileSync(path.join(work, 'nginx.conf'), config);
  const args = ['-p', slash(work) + '/', '-c', 'nginx.conf'];
  const pay = (host, route, options) => request(port, host, route, options);
  const secret = 'fixture-private-query-must-not-be-logged';
  let checks = 0;
  try {
    const syntax = spawnSync(executable, [...args, '-t'], { windowsHide: true, encoding: 'utf8', timeout: 10000 });
    assert.equal(syntax.status, 0, syntax.stderr || syntax.error?.message);
    child = spawn(executable, args, { windowsHide: true, stdio: 'ignore' });
    let startError; child.on('error', error => { startError = error; });
    let ready = false;
    for (let attempt = 0; attempt < 50; attempt++) {
      try { await pay('api.clipknife.cn', '/api/health'); ready = true; break; } catch { await delay(100); }
    }
    assert.ok(ready, startError?.message || 'Nginx did not start');

    const originalBody = '{"buyerEmail":"fixture@example.test","productId":"fixture"}';
    const normal = await pay('clipknife.cn', `/api/payments/orders?probe=${secret}`, { method: 'POST', body: originalBody,
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '198.51.100.90, 203.0.113.40',
        'x-real-ip': '203.0.113.10', authorization: 'Bearer fixture-token' } });
    assert.equal(normal.status, 200); assert.equal(normal.headers['x-test-inherited'], 'retained');
    assert.deepEqual(JSON.parse(normal.body), { path: `/api/payments/orders?probe=${secret}`, method: 'POST', body: originalBody,
      forwarded: '127.0.0.1', realIp: '127.0.0.1', authorization: 'Bearer fixture-token' }); checks++;
    const upstream = await pay('api.clipknife.net', '/api/payments/upstream-limit');
    assert.equal(upstream.status, 429); assert.equal(upstream.headers['retry-after'], '123');
    assert.equal(JSON.parse(upstream.body).data.scope, 'create'); checks++;
    for (const [route, size] of [['/api/payments/orders', 8192], ['/api/payments/notify', 32768], ['/api/payments/creem/notify', 131072]]) {
      const accepted = await pay('clipknife.cn', route, { method: 'POST', body: 'x'.repeat(size) });
      assert.equal(accepted.status, 200, `${route} boundary`); assert.equal(JSON.parse(accepted.body).body.length, size);
      const rejected = await pay('api.clipknife.net', `${route}?probe=${secret}`, { method: 'POST', body: 'x'.repeat(size + 1) });
      assert.equal(rejected.status, 413, `${route} oversize`); checks += 2;
    }
    assert.equal((await pay('clipknife.cn', '/api/payments/orders', { method: 'POST', body: 'x'.repeat(8193), chunked: true })).status, 413); checks++;

    const beforeBurst = received;
    const hosts = ['clipknife.cn', 'api.clipknife.cn', 'clipknife.net', 'api.clipknife.net'];
    const routes = ['/api/payments/catalog', '/api/payments/orders/CKfixture', '/api/payments/unknown', '/api/payments'];
    const burst = await Promise.all(Array.from({ length: 80 }, (_, i) => pay(hosts[i % 4], `${routes[i % 4]}?probe=${secret}&n=${i}`,
      { headers: { 'x-forwarded-for': `198.51.100.${i + 1}`, 'x-real-ip': `203.0.113.${i + 1}` } })));
    assert.ok(burst.some(result => result.status === 200));
    for (let i = 0; i < 4; i++) assert.ok(burst.filter((_, n) => n % 4 === i).some(result => result.status === 429), hosts[i]);
    assert.equal(received - beforeBurst, burst.filter(result => result.status === 200).length, 'edge rejects must not reach Bun');
    const rejected = burst.find(result => result.status === 429);
    assert.equal(rejected.headers['retry-after'], '60'); assert.match(rejected.headers['cache-control'], /no-store/);
    assert.equal(rejected.headers['x-content-type-options'], 'nosniff');
    assert.equal(JSON.parse(rejected.body).code, 'PAYMENT_RATE_LIMITED'); checks++;

    for (const [route, method, body] of [['/api/payments/notify?fixture=1', 'POST', 'sign=fixture%2Bsignature&amount=49.00'],
      ['/api/payments/creem/notify?fixture=1', 'POST', '{"event":"fixture"}'], ['/api/payments/return?sign=private', 'GET', ''],
      ['/api/admin/payments/alipay/orders', 'GET', ''], ['/api/client/config', 'GET', ''], ['/updates/tauri/windows/x86_64/2.0.0', 'GET', '']]) {
      const result = await pay('api.clipknife.cn', route, { method, body, headers: { 'creem-signature': 'fixture-signature' } });
      assert.equal(result.status, 200, `${method} ${route}`); assert.equal(result.headers.location, undefined);
      assert.equal(JSON.parse(result.body).body, body); assert.equal(JSON.parse(result.body).signature, 'fixture-signature'); checks++;
    }
    const invalidRoutes = [['GET', '/api/payments/notify'], ['GET', '/api/payments/creem/notify'],
      ['GET', '/api/payments/RETURN'], ['POST', '/api/payments/return'],
      ['POST', '/api/payments//notify'], ['POST', '/api/payments/%6eotify'], ['GET', '/api/payments//return']];
    const invalidMethods = await Promise.all(Array.from({ length: 70 }, (_, i) => {
      const [method, route] = invalidRoutes[i % invalidRoutes.length];
      return pay(hosts[i % 4], route, { method });
    }));
    for (let i = 0; i < invalidRoutes.length; i++) assert.ok(invalidMethods.filter((_, n) => n % invalidRoutes.length === i)
      .some(result => result.status === 429), invalidRoutes[i].join(' ')); checks++;
    const callbacks = await Promise.all(Array.from({ length: 160 }, (_, i) => pay(hosts[i % 4],
      i % 2 ? '/api/payments/notify' : '/api/payments/creem/notify', { method: 'POST', body: '{}' })));
    assert.ok(callbacks.some(result => result.status === 200)); assert.ok(callbacks.some(result => result.status === 429)); checks++;

    await delay(2300); // refill the 20-request buyer burst at 10 requests/second
    assert.equal((await pay('clipknife.cn', '/api/payments/catalog')).status, 200); checks++;
    const beforeSlowBody = received;
    const stalled = await slowBody(port);
    assert.ok(stalled.status === 408 || stalled.status === 'closed');
    assert.ok(stalled.elapsed >= 9500 && stalled.elapsed < 14000, `unexpected slow-body deadline: ${stalled.elapsed}ms`);
    assert.equal(received, beforeSlowBody, 'incomplete body must not reach Bun'); checks++;
    const homepage = await pay('clipknife.cn', '/', { headers: { 'x-test-country': 'US' } });
    assert.equal(homepage.status, 302); assert.equal(homepage.headers.location, 'https://clipknife.net/?edition=global'); checks++;
    return { checks, executableVersion: spawnSync(executable, ['-v'], { windowsHide: true, encoding: 'utf8' }).stderr.trim() };
  } catch (error) {
    error.message = `After ${checks} completed checks: ${error.message}`;
    throw error;
  } finally {
    if (child && child.exitCode === null) {
      spawnSync(executable, [...args, '-s', 'quit'], { windowsHide: true, timeout: 5000, stdio: 'ignore' });
      await Promise.race([once(child, 'exit'), delay(5000)]);
      if (child.exitCode === null) { child.kill(); await once(child, 'exit'); }
    }
    backend.closeAllConnections(); await new Promise(resolve => backend.close(resolve));
    try {
      for (const filename of ['logs/access.log', 'logs/error.log']) {
        if (fs.existsSync(path.join(work, filename))) assert.ok(!fs.readFileSync(path.join(work, filename), 'utf8').includes(secret), 'payment query leaked into Nginx log');
      }
    } finally {
      if (path.dirname(work) !== path.join(root, '.cache', 'nginx-payments') || fs.lstatSync(work).isSymbolicLink()) throw new Error('Unsafe test cleanup');
      fs.rmSync(work, { recursive: true, force: true });
    }
  }
}
module.exports = { runNginxPaymentChecks };
if (require.main === module) runNginxPaymentChecks().then(result => console.log(JSON.stringify(result)))
  .catch(error => { console.error(error); process.exitCode = 1; });
