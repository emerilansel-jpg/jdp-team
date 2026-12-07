/**
 * Generates sitemap.xml for jdp.team.
 * Run after generate-service-pages.js so every /offers/ page is included.
 */
const fs = require('fs');
const path = require('path');

const root = 'D:/Claude Cowork/Project VA site';
const BASE = 'https://jdp.team';

const staticPages = [
  ['/', '1.0', 'weekly'],
  ['/services', '0.9', 'weekly'],
  ['/proof.html', '0.7', 'monthly'],
  ['/contact.html', '0.6', 'monthly'],
  ['/bfcm.html', '0.7', 'weekly'],
  ['/calculator.html', '0.5', 'monthly'],
];

const offerDir = path.join(root, 'offers');
const offers = fs.readdirSync(offerDir)
  .filter((f) => f.endsWith('.html'))
  .map((f) => f.replace(/\.html$/, ''))
  .sort();

const today = new Date().toISOString().slice(0, 10);

const url = (loc, priority, freq) => `  <url>
    <loc>${BASE}${loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${freq}</changefreq>
    <priority>${priority}</priority>
  </url>`;

const body = [
  ...staticPages.map(([loc, p, f]) => url(loc, p, f)),
  ...offers.map((slug) => url(`/offers/${slug}.html`, '0.8', 'monthly')),
].join('\n');

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;

fs.writeFileSync(path.join(root, 'sitemap.xml'), xml);

const robots = `User-agent: *
Allow: /
Disallow: /portal-backend/
Disallow: /debug/

Sitemap: ${BASE}/sitemap.xml
`;
fs.writeFileSync(path.join(root, 'robots.txt'), robots);

console.log('sitemap.xml written:', staticPages.length + offers.length, 'URLs');
console.log('robots.txt written');
