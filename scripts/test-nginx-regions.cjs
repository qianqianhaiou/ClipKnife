'use strict';
// Real HTTP requests against Nginx. The country header exists only in this isolated test config.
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
async function listen(server) { server.listen(0, '127.0.0.1'); await once(server, 'listening'); return server.address().port; }
function request(port, host, route, headers = {}, method = 'GET', body = '') {
  return new Promise((resolve, reject) => {
    const req = http.request({ hostname: '127.0.0.1', port, path: route, method, headers: { host, ...headers } }, response => {
      const chunks = []; response.on('data', chunk => chunks.push(chunk));
      response.on('end', () => resolve({ status: response.statusCode, headers: response.headers, body: Buffer.concat(chunks).toString() }));
    });
    req.on('error', reject); req.end(body);
  });
}
async function main() {
  const executable = process.env.CLIPKNIFE_NGINX;
  if (!executable || !fs.existsSync(executable)) throw new Error('Set CLIPKNIFE_NGINX to a local nginx executable');
  const work = path.join(root, '.cache', 'nginx-test', randomUUID());
  fs.mkdirSync(path.join(work, 'logs'), { recursive: true });
  fs.mkdirSync(path.join(work, 'temp'), { recursive: true });
  const backend = http.createServer(async (req, res) => {
    const chunks = []; for await (const chunk of req) chunks.push(chunk);
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ path: req.url, method: req.method, body: Buffer.concat(chunks).toString(), signature: req.headers['creem-signature'] }));
  });
  const backendPort = await listen(backend);
  const reservation = http.createServer(); const port = await listen(reservation);
  await new Promise(resolve => reservation.close(resolve));
  const include = file => slash(path.join(root, 'deploy/nginx', file));
  const proxy = fs.readFileSync(include('proxy-api.conf'), 'utf8').replace('127.0.0.1:3000', `127.0.0.1:${backendPort}`);
  fs.writeFileSync(path.join(work, 'proxy.conf'), proxy);
  const config = `daemon off; master_process off; error_log logs/error.log; pid logs/nginx.pid;
events { worker_connections 64; }
http {
  access_log off;
  map $http_x_test_country $clipknife_country { default $http_x_test_country; }
  include "${include('region-maps.conf')}";
  ${['cn', 'global'].map(edition => `server {
    listen 127.0.0.1:${port}; server_name clipknife.${edition === 'cn' ? 'cn' : 'net'};
    root "${slash(path.join(root, '.cache/regions', edition))}"; index index.html;
    include "${include('home-location.conf')}";
    location /api/ { include "${slash(path.join(work, 'proxy.conf'))}"; }
    location / { try_files $uri $uri/ =404; }
  }`).join('\n')}
}`;
  fs.writeFileSync(path.join(work, 'nginx.conf'), config);
  const args = ['-p', slash(work) + '/', '-c', 'nginx.conf'];
  let child;
  try {
    const syntax = spawnSync(executable, [...args, '-t'], { windowsHide: true, encoding: 'utf8', timeout: 10000 });
    assert.equal(syntax.status, 0, syntax.stderr || syntax.error?.message);
    child = spawn(executable, args, { windowsHide: true, stdio: 'ignore' });
    child.on('error', error => { console.error(error.message); });
    let ready = false;
    for (let attempt = 0; attempt < 50; attempt++) {
      try { await request(port, 'clipknife.cn', '/edition.json'); ready = true; break; }
      catch { await delay(100); }
    }
    assert.ok(ready, 'Nginx did not start');
    let assertions = 0;
    for (const [host, country, route, cookie, expected] of [
      ['clipknife.cn', 'US', '/', '', 'https://clipknife.net/?edition=global'],
      ['clipknife.net', 'CN', '/', '', 'https://clipknife.cn/?edition=cn'],
      ['clipknife.cn', 'CN', '/', '', null], ['clipknife.net', 'US', '/', '', null],
      ['clipknife.cn', 'ZZ', '/', '', null], ['clipknife.net', '', '/', '', null],
      ['clipknife.cn', 'US', '/', 'clipknife_region=cn', null],
      ['clipknife.net', 'CN', '/', 'clipknife_region=global', null],
      ['clipknife.net', 'CN', '/?edition=global', 'clipknife_region=cn', null],
      ['clipknife.cn', 'US', '/?edition=cn', 'clipknife_region=global', null],
      ['clipknife.cn', 'US', '/?edition=https://evil.invalid', '', null],
      ['clipknife.cn', 'US', '/?token=private-order-value', '', null],
      ['clipknife.cn', 'US', '/?edition=global&token=private-order-value', '', null],
      ['clipknife.cn', 'US', '/manual/', '', null],
      ['clipknife.net', 'CN', '/purchase/?request_id=private-order-value', '', null],
    ]) {
      const response = await request(port, host, route, { 'x-test-country': country, cookie });
      assert.equal(response.status, expected ? 302 : 200, `${host}${route}`);
      assert.equal(response.headers.location, expected ?? undefined);
      if (route === '/' || route.startsWith('/?')) assert.equal(response.headers['cache-control'], 'private, no-store');
      if (route === '/?edition=global' || route === '/?edition=cn') assert.match(response.headers['set-cookie'][0], /Secure; HttpOnly; SameSite=Lax/);
      assertions++;
    }
    for (const route of ['/api/payments/creem/notify', '/api/payments/creem/return?request_id=kept', '/api/client/config']) {
      const response = await request(port, 'clipknife.net', route, { 'x-test-country': 'CN', 'creem-signature': 'fixture-signature' }, 'POST', '{"fixture":true}');
      assert.equal(response.status, 200); assert.equal(response.headers.location, undefined);
      assert.deepEqual(JSON.parse(response.body), { path: route, method: 'POST', body: '{"fixture":true}', signature: 'fixture-signature' });
      assertions++;
    }
    const post = await request(port, 'clipknife.cn', '/', { 'x-test-country': 'US' }, 'POST');
    assert.notEqual(post.status, 302);
    const head = await request(port, 'clipknife.cn', '/', { 'x-test-country': 'US' }, 'HEAD');
    assert.equal(head.status, 302);
    console.log(`Nginx syntax and ${assertions + 2} HTTP routing scenarios passed; GeoIP database lookup is not simulated as a live lookup.`);
  } finally {
    if (child && child.exitCode === null) {
      spawnSync(executable, [...args, '-s', 'quit'], { windowsHide: true, timeout: 5000, stdio: 'ignore' });
      await Promise.race([once(child, 'exit'), delay(5000)]);
      if (child.exitCode === null) { child.kill(); await once(child, 'exit'); }
    }
    await new Promise(resolve => backend.close(resolve));
    if (path.dirname(work) !== path.join(root, '.cache', 'nginx-test') || fs.lstatSync(work).isSymbolicLink()) throw new Error('Unsafe test cleanup');
    fs.rmSync(work, { recursive: true, force: true });
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
