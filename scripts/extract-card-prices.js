/**
 * Extract slug -> displayed price from services.html cards.
 * Prints JSON so the plan-rebuild script can consume it.
 */
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.resolve(__dirname, '..', 'services.html'), 'utf8');
const cards = html.split('<article class="service-card').slice(1);
const out = {};

for (const card of cards) {
  const slugMatch = card.match(/data-slug="([^"]+)"/);
  if (!slugMatch) continue;
  const slug = slugMatch[1];
  const hrefMatch = card.match(/href="(https:\/\/sales\.jetdigitalpro\.com\/([^"/]+)\/?)"/);
  const checkoutSlug = hrefMatch ? hrefMatch[2] : null;
  const priceMatches = [...card.matchAll(/\$[\d,]+(?:\.\d+)?(?:\/mo|\/hr)?/g)].map((m) => m[0]);
  const asLow = card.match(/As low as\s*(\$[\d,]+(?:\.\d+)?(?:\/mo)?)/i);
  const from = card.match(/From\s*(\$[\d,]+(?:\.\d+)?)/i);
  out[slug] = {
    checkoutSlug,
    asLow: asLow ? asLow[1] : null,
    from: from ? from[1] : null,
    allPrices: [...new Set(priceMatches)].slice(0, 6),
  };
}

console.log(JSON.stringify(out, null, 1));
