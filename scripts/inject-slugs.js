const fs = require('fs');
const path = 'D:/Claude Cowork/Project VA site/services.html';
let html = fs.readFileSync(path, 'utf8');

// Map data-title -> slug for dedicated pages
const slugMap = {
  'Virtual Assistant': 'virtual-assistant',
  'Handsoff Writing Subscription': 'handsoff-writing-subscription',
  'Press Release Writing + Distribution': 'press-release-distribution',
  'YouTube Listicle & Video Mentions (GEO)': 'youtube-listicle-mentions',
  'Brand Entity Stacking': 'brand-entity-stacking',
  'Indonesian VA (AI Conductor)': 'indonesian-va-ai-conductor',
  'GEO Multimedia Refresh': 'geo-multimedia-refresh',
  'Creative Video Editor VA': 'creative-video-editor-va',
  'SEO Super Team VA': 'seo-super-team-va',
  'Deep Technical SEO Audit': 'technical-seo-audit',
  'Core Web Vitals Speed Fix': 'core-web-vitals-fix',
  'Schema Markup Implementation': 'schema-implementation',
  'SEO Blog Article (1,500 words)': 'seo-blog-article',
  'On-Page SEO Optimization (5 Pages)': 'on-page-seo',
  'WordPress Content Publishing (10 Posts)': 'wordpress-publishing',
  'Niche Guest Post Placement (DR 30+)': 'guest-post-placement',
  'Authority Link Insertions (Niche Edits)': 'niche-edits',
  'Google Business Profile Optimization': 'gbp-optimization',
  'Local Citations Pack (50 Listings)': 'local-citations',
  'Agent-Triggered Task Pack (10 Tasks)': 'agent-task-pack',
  'Human Verification & QA (50 Checks)': 'human-verification',
  'Manual Data Entry & Enrichment (200 Rows)': 'data-entry-enrichment',
  'Monthly Bookkeeping &amp; Invoices': 'bookkeeping',
  'Monthly Broken Link &amp; 404 Redirect Sweep': 'broken-link-sweep',
  'Short-Form Video Repurposing (5 Reels)': 'video-repurposing',
};

let count = 0;
// inject data-slug after data-title="X"
html = html.replace(/data-title="([^"]+)"/g, (m, title) => {
  const slug = slugMap[title];
  if (slug) { count++; return `data-title="${title}" data-slug="${slug}"`; }
  console.warn('NO SLUG FOR:', title);
  return m;
});

console.log('Injected slugs:', count);
fs.writeFileSync(path, html);
