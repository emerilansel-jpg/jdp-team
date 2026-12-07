/** Fix services.html: no turnaround promises, GEO/SEO renames, correct prices, BOGO badges on all cards, clearer descriptions. */
const fs = require('fs');
const path = 'D:/Claude Cowork/Project VA site/services.html';
let s = fs.readFileSync(path, 'utf8');
const orig = s;

// ---------- 1) Remove turnaround promises (SLA pills) ----------
// Map pill text -> neutral replacement (kept as scope/positioning badge, not a time promise)
const pillReplacements = {
  'Immediate': 'Dedicated VA',
  'Overnight': 'Dedicated Editor',
  'Managed Pair': '2-Person Team',
  '5-7 days': 'Full Site Audit',
  '3-5 days': 'Site-Wide Fix',
  '72h': 'Up to 10 Pages', // schema card; on-page card replaced separately below
  '48h': 'Rank-Ready', // blog article card; video card handled below
  '24h': 'Done-For-You',
  '14 days': 'Real Outreach',
  '7 days': 'Verified Links',
  '5 days': 'Map Pack Ready',
  '24h SLA': 'Site-Wide Sweep',
  '48h SLA': '5 Reels Per Pack',
};
// Apply per-card to avoid wrong replacements where the same pill text appears twice with different meaning
function replaceInCard(title, from, to) {
  const marker = `data-title="${title}"`;
  const idx = s.indexOf(marker);
  if (idx === -1) { console.log('CARD NOT FOUND:', title); return; }
  const start = s.lastIndexOf('<article', idx);
  const end = s.indexOf('</article>', idx);
  let block = s.slice(start, end);
  if (!block.includes(from)) { console.log('TEXT NOT IN CARD', title, ':', from); return; }
  block = block.replace(from, to);
  s = s.slice(0, start) + block + s.slice(end);
}
replaceInCard('Indonesian VA (AI Conductor)', 'Immediate', 'Dedicated VA');
replaceInCard('Creative Video Editor VA', 'Overnight', 'Dedicated Editor');
replaceInCard('SEO Super Team VA', 'Managed Pair', '2-Person Team');
replaceInCard('Deep Technical SEO Audit', '5-7 days', 'Full Site Audit');
replaceInCard('Core Web Vitals Speed Fix', '3-5 days', 'Site-Wide Fix');
replaceInCard('Schema Markup Implementation', '72h', 'Up to 10 Pages');
replaceInCard('SEO Blog Article (1,500 words)', '48h', 'Rank-Ready');
replaceInCard('On-Page SEO Optimization (5 Pages)', '72h', '5 Pages Optimized');
replaceInCard('WordPress Content Publishing (10 Posts)', '24h', 'Done-For-You');
replaceInCard('Niche Guest Post Placement (DR 30+)', '14 days', 'Real Outreach');
replaceInCard('Authority Link Insertions (Niche Edits)', '7 days', 'Verified Links');
replaceInCard('Google Business Profile Optimization', '5 days', 'Map Pack Ready');
replaceInCard('Local Citations Pack (50 Listings)', '7 days', '50 Live Listings');
replaceInCard('Agent-Triggered Task Pack (10 Tasks)', '24h', '10 Task Credits');
replaceInCard('Human Verification &amp; QA (50 Checks)', '48h', '50 Checks');
replaceInCard('Manual Data Entry &amp; Enrichment (200 Rows)', '3-5 days', '200 Rows');
replaceInCard('Monthly Broken Link &amp; 404 Redirect Sweep', '24h SLA', 'Site-Wide Sweep');
replaceInCard('Short-Form Video Repurposing (5 Reels)', '48h SLA', '5 Reels Per Pack');

// Body copy time promises
s = s.replace('24-48h SLA, unlimited revisions', 'Unlimited revisions');
replaceInCard('Creative Video Editor VA', 'Overnight delivery in GMT+7', 'Indonesia-based, works your off-hours');
s = s.replace('SLA-guaranteed turnaround.', 'fixed scope, no hidden fees.');
s = s.replace("transparent 'From $X' pricing, SLA-guaranteed turnaround.", "transparent 'From $X' pricing, fixed scope.");
s = s.replace('Zero hallucinations, full SLA.', 'Every task comes with screenshot proof.');
s = s.replace('Live dashboard with SLA timers', 'Live dashboard with task tracking');
s = s.replace('SLA tracking and proof-of-work', 'human proof-of-work');
s = s.replace('SLA timers, dashboard tracking and proof-of-work payloads', 'dashboard tracking and proof-of-work payloads');

// Modal JS: don't append " turnaround"
s = s.replace("slaEl.textContent + ' turnaround'", 'slaEl.textContent');

// ---------- 2) GEO/SEO renames ----------
replaceInCard('SEO Blog Article (1,500 words)', 'data-title="SEO Blog Article (1,500 words)"', 'data-title="GEO/SEO Blog Article (1,500 words)"');
replaceInCard('GEO/SEO Blog Article (1,500 words)', '>SEO Blog Article (1,500 words)<', '>GEO/SEO Blog Article (1,500 words)<');
replaceInCard('On-Page SEO Optimization (5 Pages)', 'data-title="On-Page SEO Optimization (5 Pages)"', 'data-title="On-Page GEO/SEO Optimization (5 Pages)"');
replaceInCard('On-Page GEO/SEO Optimization (5 Pages)', '>On-Page SEO Optimization (5 Pages)<', '>On-Page GEO/SEO Optimization (5 Pages)<');
replaceInCard('Deep Technical SEO Audit', 'data-title="Deep Technical SEO Audit"', 'data-title="Deep Technical GEO/SEO Audit"');
replaceInCard('Deep Technical GEO/SEO Audit', '>Deep Technical SEO Audit<', '>Deep Technical GEO/SEO Audit<');

// ---------- 3) Fix prices on cards ----------
replaceInCard('SEO Super Team VA', 'As low as $7/hr (managed)', '$7/hr (managed) — from $140/mo');
replaceInCard('Creative Video Editor VA', 'As low as $5/hr', '$5/hr — from $100/mo');
replaceInCard('Indonesian VA (AI Conductor)', 'As low as $3/hr', '$3/hr — from $60/mo');

// ---------- 4) Add BOGO badge to the 3 agent cards that lack it ----------
['Agent-Triggered Task Pack (10 Tasks)', 'Human Verification &amp; QA (50 Checks)', 'Manual Data Entry &amp; Enrichment (200 Rows)'].forEach((title) => {
  const marker = `data-title="${title}"`;
  const idx = s.indexOf(marker);
  if (idx === -1) { console.log('badge card missing', title); return; }
  const start = s.lastIndexOf('<article', idx);
  const openTagEnd = s.indexOf('>', idx);
  const nextPart = s.slice(openTagEnd, openTagEnd + 200);
  if (nextPart.includes('BOGO Deal')) return; // already badged
  const badge = '\n          <div class="absolute -top-3 right-4 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-amber-500 text-white shadow-xs">\n            🔥 BOGO Deal\n          </div>';
  s = s.slice(0, openTagEnd + 1) + badge + s.slice(openTagEnd + 1);
  // recompute boundaries AFTER mutation
  const idx2 = s.indexOf(marker);
  const start2 = s.lastIndexOf('<article', idx2);
  const end2 = s.indexOf('</article>', idx2);
  let block = s.slice(start2, end2);
  block = block.replace('rounded-2xl border-2 border-indigo-300', 'rounded-2xl border-2 border-amber-500 relative');
  block = block.replace('>Order Service</a>', '>Order BOGO</a>');
  s = s.slice(0, start2) + block + s.slice(end2);
});

fs.writeFileSync(path, s);
console.log('services.html updated, delta bytes:', s.length - orig.length);
