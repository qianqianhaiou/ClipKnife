'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { runNginxPaymentChecks } = require('../scripts/test-nginx-payments.cjs');

test('real Nginx protects both payment hosts and isolates callbacks, upstream limits and body boundaries', {
  skip: !process.env.CLIPKNIFE_NGINX && 'Set CLIPKNIFE_NGINX to run the isolated native proxy test', timeout: 45000,
}, async () => {
  const result = await runNginxPaymentChecks();
  assert.ok(result.checks >= 20);
});
