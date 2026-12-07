/** Rewrite card descriptions in services.html for clarity (plain English, buyer-focused). */
const fs = require('fs');
const path = 'D:/Claude Cowork/Project VA site/services.html';
let html = fs.readFileSync(path, 'utf8');

// Map data-title -> new card pitch (one sentence, plain English, outcome-focused)
const pitches = {
  'Virtual Assistant': 'A dedicated English-speaking VA who handles your outreach, CRM, research and admin — your full-time remote teammate without the hiring hassle.',
  'Handsoff Writing Subscription': 'Your client blog, fully managed: we pick the keywords, write rank-ready articles, design the graphics and publish straight to WordPress.',
  'Press Release Writing + Distribution': 'We write your press release and syndicate it to 200+ news outlets — with a placement report under your brand.',
  'YouTube Listicle & Video Mentions (GEO)': 'Get your brand featured in ranking YouTube listicles, so buyers and AI search engines see you as the recommended option.',
  'Brand Entity Stacking': 'A monthly system that turns one research story into articles, press releases, videos and podcasts — so Google AI Overviews and ChatGPT cite your brand.',
  'Indonesian VA (AI Conductor)': 'A vetted Indonesian VA who runs your AI tools (Manus, OpenClaws, Cowork) every day — prompting, checking output and catching mistakes.',
  'GEO Multimedia Refresh': 'We turn one article into a YouTube video, podcast audio, infographic and schema — so AI engines like ChatGPT and Perplexity cite your site.',
  'Creative Video Editor VA': 'A dedicated Indonesian video editor who cuts your TikToks, Reels and Shorts overnight — you wake up to finished videos.',
  'SEO Super Team VA': 'A managed two-person SEO team (senior checker + junior doer) for audits, on-page fixes and CMS uploads — quality-controlled for you.',
  'Deep Technical SEO Audit': 'A full crawl of your site with a prioritized, developer-ready fix list — plus a video walkthrough you can send your client.',
  'Core Web Vitals Speed Fix': 'We fix your slow pages ourselves — images, scripts, caching — and prove it with before/after PageSpeed scores.',
  'Schema Markup Implementation': 'We add and validate structured data on up to 10 pages so Google can show rich results (stars, FAQs, sitelinks).',
  'SEO Blog Article (1,500 words)': 'One human-written, SERP-researched 1,500-word article with meta tags — ready to publish, or we publish it for you.',
  'On-Page SEO Optimization (5 Pages)': 'We log into your CMS and fully optimize 5 pages — titles, metas, headings, internal links — with a change log.',
  'WordPress Content Publishing (10 Posts)': 'Send us your drafts — we format, add images, fill the SEO fields and schedule 10 posts in WordPress.',
  'Niche Guest Post Placement (DR 30+)': 'A real guest post on a real-traffic niche site (DR 30+), written and placed by us — no PBNs, ever.',
  'Authority Link Insertions (Niche Edits)': 'Your link added inside an existing, already-ranking article on a niche site — faster than a guest post.',
  'Google Business Profile Optimization': 'A complete Google Business Profile overhaul plus 25 local citations, so you show up in the map pack.',
  'Local Citations Pack (50 Listings)': '50 hand-built directory listings with consistent name-address-phone data and a full login report.',
  'Agent-Triggered Task Pack (10 Tasks)': 'Your AI tool calls us via API or webhook, and a human completes the task with proof — 10 task credits.',
  'Human Verification & QA (50 Checks)': 'Humans manually check your links, forms and AI output against your checklist — 50 pass/fail checks with screenshots.',
  'Manual Data Entry & Enrichment (200 Rows)': 'Humans research and fill 200 rows in your sheet or CRM — double-checked for accuracy, with source notes.',
  'Monthly Bookkeeping &amp; Invoice Reconciliation': 'We reconcile your Stripe, PayPal and bank accounts in QuickBooks or Xero every month — clean books, zero late nights.',
  'Monthly Broken Link &amp; 404 Redirect Sweep': 'We crawl your site for 404s and broken links, then set up 301 redirects for you — with a client-ready report.',
  'Short-Form Video Repurposing (5 Reels)': 'Send one long video — we cut it into 5 ready-to-post vertical clips with captions and hooks.',
};

let replaced = 0, missed = [];
for (const [title, pitch] of Object.entries(pitches)) {
  // find the article block by data-title
  const marker = `data-title="${title}"`;
  const idx = html.indexOf(marker);
  if (idx === -1) { missed.push(title); continue; }
  // find enclosing article start
  const artStart = html.lastIndexOf('<article', idx);
  const artEnd = html.indexOf('</article>', idx);
  let block = html.slice(artStart, artEnd);
  // replace the first pitch paragraph (<p class="text-xs text-slate-500 ..."> or text-sm)
  const pRe = /(<p class="text-(?:xs|sm) text-slate-500[^"]*"[^>]*>)([\s\S]*?)(<\/p>)/;
  if (!pRe.test(block)) { missed.push(title + ' (no pitch <p>)'); continue; }
  block = block.replace(pRe, `$1${pitch}$3`);
  html = html.slice(0, artStart) + block + html.slice(artEnd);
  replaced++;
}

console.log('rewritten:', replaced);
if (missed.length) console.log('missed:', missed);
fs.writeFileSync(path, html);
