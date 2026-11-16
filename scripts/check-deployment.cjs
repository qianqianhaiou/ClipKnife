'use strict';
const { readFacts, pricingForEdition } = require('./site-facts.cjs');
const { profiles, validateGlobalDownload } = require('./build-regions.cjs');

function validateOrigin(value) {
  const url = new URL(value);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if ((url.protocol !== 'https:' && !(local && url.protocol === 'http:')) || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('Origin must be an HTTPS origin without credentials, path or query; loopback HTTP is allowed for local tests');
  }
  return url.origin;
}

async function checkDeployment({ edition, origin, review = false, fetchImpl = fetch, facts = readFacts() }) {
  if (!Object.hasOwn(profiles, edition)) throw new Error('Edition must be cn or global');
  const profile = profiles[edition];
  const pricing = pricingForEdition(facts, edition);
  const target = validateOrigin(origin || profile.origin);
  const suffix = edition === 'global' ? 'en/' : '';
  const legal = ['privacy', 'terms', 'refund', 'acceptable-use'].map(route => `/${route}/${suffix}`);
  const routes = ['/edition.json', `/?edition=${edition}`, '/purchase/', ...legal, '/download/', '/api/payments/catalog'];
  const results = await Promise.allSettled(routes.map(async route => {
    const response = await fetchImpl(target + route, {
      method: 'GET', credentials: 'omit', redirect: 'manual', cache: 'no-store',
      headers: { 'X-ClipKnife-Edition': edition }, signal: AbortSignal.timeout(15000),
    });
    if (response.status !== 200) throw new Error(`HTTP ${response.status}${route.startsWith('/api/') ? ': check the same-region /api/payments/ reverse proxy and backend' : ''}`);
    const text = await response.text();
    if (text.length > 1024 * 1024) throw new Error('Unexpectedly large response');
    if (route === '/edition.json' || route.startsWith('/api/')) {
      if (!(response.headers.get('content-type') || '').includes('application/json')) throw new Error('Expected JSON, received a static/error page');
      const body = JSON.parse(text);
      if (route === '/edition.json') {
        if (body.edition !== edition || body.origin !== profile.origin || body.defaultLanguage !== profile.language || body.version !== facts.version || body.payments !== profile.payments) {
          throw new Error('Wrong or outdated regional artifact; publish the complete regional build');
        }
        if (typeof body.downloadReady !== 'boolean') throw new Error('Missing installer readiness status');
        if (review && !body.downloadReady) throw new Error('Installer is not ready for product review');
      } else {
        if (response.headers.get('X-ClipKnife-Edition') !== edition) throw new Error('Missing or mismatched backend edition');
        const catalog = body.data;
        if (body.code !== 'OK' || catalog?.provider !== profile.payments || typeof catalog.available !== 'boolean' || !['disabled', 'sandbox', 'production'].includes(catalog.mode)) {
          throw new Error('Invalid regional payment catalog response');
        }
        if (catalog.buyerEmailRequired !== true) throw new Error('Backend does not support required purchase emails; deploy the matching server first');
        const product = catalog.product;
        if (!product || (product.amountMinor ?? product.amountFen) !== Math.round(pricing.currentPrice * 100) || product.currency !== pricing.currency || product.deviceLimit !== 2 || (pricing.currentPrice < pricing.regularPrice && (product.originalAmountMinor ?? product.originalAmountFen) !== Math.round(pricing.regularPrice * 100))) {
          throw new Error('Catalog price, currency or device limit differs from the published offer');
        }
        if (catalog.available && catalog.mode === 'disabled') throw new Error('Disabled catalog cannot accept orders');
        if (review && (!catalog.available || catalog.mode === 'disabled')) throw new Error('Checkout is disabled; validate an available Test Mode or Live flow before review');
        return { route, ok: true, message: `${profile.payments} ${catalog.mode}; checkout ${catalog.available ? 'available' : 'closed'}` };
      }
    } else {
      const canonical = profile.origin + new URL(target + route).pathname;
      if (!new RegExp(`<html\\b[^>]*\\blang="${profile.language}"`).test(text)) {
        throw new Error('Initial HTML has the wrong language; do not publish shared docs/ as the regional site');
      }
      if (!text.includes(`data-edition="${edition}"`) || !text.includes(`rel="canonical" href="${canonical}"`)) throw new Error('Regional identity or canonical origin is incorrect');
      if (!text.includes('mailto:support@clipknife.vip')) throw new Error('Support email is missing');
      for (const policy of legal) {
        const linked = [...text.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].some(([, href]) => new URL(href, canonical).href === profile.origin + policy);
        if (!linked) throw new Error(`Missing direct legal link: ${policy}`);
      }
      if (legal.includes(route) && !text.includes('data-doc-prerendered="true"')) throw new Error('Legal policy body is missing from the HTML response');
      if (route === '/purchase/' && (!text.includes('id="create-order"') || !text.includes('id="restore-form"'))) throw new Error('Purchase or order recovery controls are missing');
      if (route === '/purchase/' && (!text.includes('id="buyer-email"') || !text.includes('id="email-recovery-details"') || text.includes('id="receipt-saved"'))) {
        throw new Error('Purchase page is outdated; deploy the email form and optional receipt flow together');
      }
      if (route === '/download/' && edition === 'global') {
        const download = validateGlobalDownload(facts.globalDownloadUrl, facts.version);
        if (download && !text.includes(`href="${download}"`)) throw new Error('Published international installer link is missing or outdated');
        if (review && !download) throw new Error('International download is not configured');
      }
    }
    return { route, ok: true, message: 'OK' };
  }));
  return results.map((result, index) => result.status === 'fulfilled' ? result.value : {
    route: routes[index], ok: false,
    // Do not print response bodies, cookies, order credentials or redirect URLs.
    message: result.reason instanceof SyntaxError ? 'Invalid JSON response' : result.reason instanceof Error ? result.reason.message : 'Request failed',
  });
}

if (require.main === module) {
  (async () => {
    const options = {};
    const args = process.argv.slice(2);
    for (let i = 0; i < args.length; i++) {
      if (args[i] === '--review') options.review = true;
      else if (['--edition', '--origin'].includes(args[i]) && args[i + 1] && !args[i + 1].startsWith('--')) options[args[i].slice(2)] = args[++i];
      else throw new Error('Usage: node scripts/check-deployment.cjs --edition cn|global [--origin https://host] [--review]');
    }
    const results = await checkDeployment(options);
    for (const result of results) console.log(`${result.ok ? 'PASS' : 'FAIL'} ${result.route}: ${result.message}`);
    if (results.some(result => !result.ok)) process.exitCode = 1;
  })().catch(error => { console.error(error.message); process.exitCode = 1; });
}

module.exports = { checkDeployment, validateOrigin };
