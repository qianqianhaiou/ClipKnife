'use strict';
const fs = require('node:fs');
const path = require('node:path');

function readFacts(root = path.resolve(__dirname, '..')) {
  const facts = JSON.parse(fs.readFileSync(path.join(root, 'manual/site-facts.json'), 'utf8'));
  if (!/^\d+\.\d+\.\d+$/.test(facts.version)) throw new Error('Invalid public version');
  for (const key of ['releaseDate', 'reviewedAt']) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(facts[key]) || !Number.isFinite(Date.parse(facts[key])) || new Date(facts[key]).toISOString().slice(0, 10) !== facts[key]) throw new Error(`Invalid ${key}`);
  }
  if (facts.siteUrl !== 'https://clipknife.cn') throw new Error('Unexpected canonical origin');
  const download = new URL(facts.downloadUrl);
  if (download.protocol !== 'https:' || download.username || download.password || !decodeURIComponent(download.pathname).endsWith(`_${facts.version}_x64-setup.exe`)) throw new Error('Download must identify the public version over HTTPS');
  for (const [pricing, currency] of [[facts.pricing, 'CNY'], [facts.globalPricing, 'USD']]) {
    if (!pricing || pricing.currency !== currency || pricing.billing !== 'one-time' || pricing.stage !== 'trial-and-purchase' || pricing.trialDays !== 7 || !Number.isFinite(pricing.regularPrice) || !Number.isFinite(pricing.currentPrice) || pricing.currentPrice <= 0 || pricing.currentPrice > pricing.regularPrice) throw new Error('Review the public pricing contract before changing the offer');
  }
  if (!Number.isInteger(facts.minimumMemoryGB) || facts.minimumMemoryGB < 1 || typeof facts.description !== 'string' || !facts.description.trim()) throw new Error('Invalid public requirements or description');
  return facts;
}

function applicationSchema(facts, offerPrice = facts.pricing.currentPrice) {
  return {
    '@context': 'https://schema.org', '@type': 'SoftwareApplication',
    '@id': `${facts.siteUrl}/#software`, name: facts.name, alternateName: 'ClipKnife',
    url: `${facts.siteUrl}/`, description: facts.description,
    applicationCategory: 'MultimediaApplication', operatingSystem: facts.operatingSystem,
    memoryRequirements: `${facts.minimumMemoryGB} GB RAM or more`,
    softwareVersion: facts.version, downloadUrl: facts.downloadUrl,
    offers: { '@type': 'Offer', price: offerPrice.toFixed(2), priceCurrency: facts.pricing.currency, url: `${facts.siteUrl}/purchase/` },
    author: { '@type': 'Person', '@id': `${facts.siteUrl}/#author`, name: facts.author, url: facts.authorUrl },
  };
}

function pricingForEdition(facts, edition) {
  if (!['cn', 'global'].includes(edition)) throw new Error('Unknown pricing edition');
  return edition === 'global' ? facts.globalPricing : facts.pricing;
}

module.exports = { readFacts, applicationSchema, pricingForEdition };
