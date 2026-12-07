/** Generate comprehensive /offers/<slug>.html detail pages.
 *  Content sources: services.html card data (real scope) + real pricing from
 *  jetdigitalpro.com / ThriveCart. NO invented promises, NO turnaround claims.
 */
const fs = require('fs');
const path = require('path');

const root = 'D:/Claude Cowork/Project VA site';
const html = fs.readFileSync(path.join(root, 'services.html'), 'utf8');
const CONTENT = require('./offer-content.js');

// Real testimonials from proof.html — verbatim quote + correct name + correct role.
const TESTIMONIALS = [
  { quote: 'Exceptional Content — Full Turnkey Process', name: 'Michael Hodgdon', role: 'SEO Agency Founder, EliteSEOConsulting.com' },
  { quote: '40% Lower Cost Per Acquisition!', name: 'Jose Jimenez', role: 'SaaS & Ecom Director, Colorwee.com' },
  { quote: '65% Traffic Increase in 4 Months!', name: 'Roger Yin', role: 'Business Owner' },
  { quote: 'Streamlined My Workflow Completely!', name: 'Jake L', role: 'Agency Owner, JoliDigital.com' },
  { quote: 'Exceeded All My Expectations!', name: 'Nirav Shah', role: 'Relationship Mentor, danieledwardcraig.com' },
  { quote: 'Outstanding Customer Service', name: 'Omar', role: 'EdTech Founder, BestFullyFundedScholarships.com' },
  { quote: 'Reliable VA — Worth Every Penny!', name: 'Daniele Craig', role: 'Founder, McKayn.com' },
  { quote: "Best Content Writer I've Ever Found!", name: 'Aman Dwivedi', role: 'Growth Hacker, DaluoSeo.com' },
  { quote: 'Outstanding Customer Service!', name: 'AnnieLu', role: 'Founder, ScaleRankings.com' },
];

// Published case studies from proof.html — labels and figures verbatim.
const RANKING_CASES = [
  ['PR Agency Client (DR 35)', '86.95%', 'keyword coverage in 7.5 weeks'],
  ['Medical Finance (YMYL)', '46.15%', 'keywords ranked in 6.5 weeks'],
  ['Home Security (DR 0)', '38.88%', 'keywords ranked in 5 weeks'],
  ['Telecom Operator', '62.11%', 'targeted terms in top 100, 12 weeks'],
];

const SEO_SLUGS = new Set([
  'technical-seo-audit', 'core-web-vitals-fix', 'schema-implementation', 'seo-blog-article',
  'on-page-seo', 'wordpress-publishing', 'guest-post-placement', 'niche-edits',
  'broken-link-sweep', 'local-citations', 'gbp-optimization', 'foundations-citations',
  'seo-super-team-va', 'press-release-distribution', 'brand-entity-stacking',
  'youtube-listicle-mentions', 'geo-multimedia-refresh', 'handsoff-writing-subscription',
]);

// Deterministic 3-testimonial rotation per slug so pages differ but stay stable.
function pickTestimonials(slug) {
  let h = 0;
  for (let i = 0; i < slug.length; i++) h = (h * 31 + slug.charCodeAt(i)) % 9973;
  const out = [];
  for (let i = 0; i < 3; i++) out.push(TESTIMONIALS[(h + i * 3) % TESTIMONIALS.length]);
  return out;
}

// Real pricing tables (from jetdigitalpro.com rate card / ThriveCart checkouts)
const PRICING = {
  'virtual-assistant': { type: 'hourly', note: 'Billed monthly per dedicated VA.', tiers: [
    ['General VA', '$3/hour', 'Admin, inbox, research, CRM, data entry'],
  ] },
  'handsoff-writing-subscription': { type: 'tiers', note: 'Cancel anytime.', tiers: [
    ['Essential — 1 article/mo', '$32/mo', '$31.75 per article'],
    ['Essential Plus — 4 articles/mo', '$127/mo', '$26.42 per article'],
    ['Pro — 12 articles/mo', '$317/mo', '$23.35 per article'],
    ['Pro Plus — 20 articles/mo', '$467/mo', '$23.35 per article'],
    ['Elite — 30 articles/mo', '$587/mo', '$19.57 per article'],
    ['Authority — 90 articles/mo', '$1,297/mo', '$14.41 per article'],
  ] },
  'press-release-distribution': { type: 'tiers', note: 'Writing, editorial review and distribution handled end-to-end.', tiers: [
    ['Pro — 1 PR/mo', '$80/mo', 'Major news site placements, Google News inclusion, placement report'],
    ['Elite — 2 PRs/mo', '$140/mo', 'Major news site placements, Google News inclusion, placement report'],
    ['Authority — 4 PRs/mo', '$260/mo', 'Major news + financial networks, Google News inclusion, placement report'],
    ['Authority Plus — 8 PRs/mo', '$480/mo', 'News + financial networks, priority editorial handling, placement report'],
  ] },
  'youtube-listicle-mentions': { type: 'tiers', tiers: [
    ['Pro — 10 videos/mo', '$127/mo', 'Placement in ranking niche listicle videos'],
    ['Elite — 20 videos/mo', '$197/mo', 'Placement + video SEO optimization'],
    ['Authority — 50 videos/mo', '$397/mo', 'Higher volume + priority queue'],
    ['Authority Plus — 100 videos/mo', '$647/mo', 'Maximum volume + dedicated queue'],
  ] },
  'brand-entity-stacking': { type: 'tiers', note: 'Month-to-month, no contracts. Core production & distribution each cycle; amplification and indexing checks continue through the cycle.', tiers: [
    ['Pro', '$207/mo', '10 videos, 1 press release, 24 podcasts, 84 PDF submissions, 100+ secondary links, indexing, white-label report'],
    ['Elite', '$337/mo', '20 videos, 2 press releases, 48 podcasts, 168 PDFs, 200+ secondary links, indexing, white-label report'],
    ['Authority', '$657/mo', '50 videos, 4 press releases, 96 podcasts, 336 PDFs, 400+ secondary links, indexing, white-label report'],
    ['Authority Plus', '$1,127/mo', '100 videos, 8 press releases, 192 podcasts, 672 PDFs, 800+ secondary links, priority indexing, dedicated account lead'],
  ] },
  'indonesian-va-ai-conductor': { type: 'hourly', tiers: [
    ['20 hrs/month', '$60/mo', '$3/hr — part-time support'],
    ['40 hrs/month', '$120/mo', '$3/hr — half-time'],
    ['80 hrs/month', '$240/mo', '$3/hr — most popular'],
    ['160 hrs/month', '$480/mo', '$3/hr — full-time dedicated'],
  ] },
  'creative-video-editor-va': { type: 'hourly', tiers: [
    ['20 hrs/month', '$100/mo', '$5/hr — part-time'],
    ['40 hrs/month', '$200/mo', '$5/hr — half-time'],
    ['80 hrs/month', '$400/mo', '$5/hr — most popular'],
    ['160 hrs/month', '$800/mo', '$5/hr — full-time dedicated'],
  ] },
  'seo-super-team-va': { type: 'hourly', tiers: [
    ['20 hrs/month', '$140/mo', '$7/hr managed — senior QC + junior exec'],
    ['40 hrs/month', '$280/mo', '$7/hr managed — half-time'],
    ['80 hrs/month', '$560/mo', '$7/hr managed — most popular'],
    ['160 hrs/month', '$1,120/mo', '$7/hr managed — full-time pod'],
    ['20 hrs/month', '$200/mo', '$10/hr senior — expert-only execution'],
    ['40 hrs/month', '$400/mo', '$10/hr senior — half-time'],
    ['80 hrs/month', '$800/mo', '$10/hr senior — most popular'],
    ['160 hrs/month', '$1,600/mo', '$10/hr senior — full-time expert'],
  ] },
  'geo-multimedia-refresh': { type: 'tiers', tiers: [
    ['Per refresh', 'From $37/mo', 'One article → video, podcast, infographic + schema'],
  ] },
  'technical-seo-audit': { type: 'single', price: '$398', unit: 'per site audit' },
  'core-web-vitals-fix': { type: 'single', price: '$498', unit: 'per site' },
  'schema-implementation': { type: 'single', price: '$198', unit: 'up to 10 pages' },
  'seo-blog-article': { type: 'single', price: '$30', unit: 'per article' },
  'on-page-seo': { type: 'single', price: '$178', unit: 'per 5 pages' },
  'wordpress-publishing': { type: 'single', price: '$138', unit: 'per 10 posts' },
  'guest-post-placement': { type: 'single', price: '$240', unit: 'per placement' },
  'niche-edits': { type: 'single', price: '$180', unit: 'per link insertion' },
  'gbp-optimization': { type: 'single-monthly', price: '$129/mo', unit: 'per location, per month (posts, Q&A, review responses)' },
  'local-citations': { type: 'single', price: '$158', unit: 'per 50 listings' },
  'agent-task-pack': { type: 'single', price: '$198', unit: 'per 10 task credits' },
  'human-verification': { type: 'single', price: '$238', unit: 'per 50 checks' },
  'data-entry-enrichment': { type: 'single', price: '$298', unit: 'per 200 rows' },
  'bookkeeping': { type: 'single-monthly', price: '$79/mo', unit: 'per business, per month' },
  'broken-link-sweep': { type: 'single-monthly', price: '$39/mo', unit: 'per site, per month' },
  'video-repurposing': { type: 'single', price: '$118', unit: 'per 5-reel pack' },
  'foundations-citations': { type: 'tiers', note: 'A la carte — order any pack individually. No subscription required.', tiers: [
    ['Local Citations — Starter', '$7.80', '35 manual USA local citations, NAP-consistent, with live-link report'],
    ['Local Citations — Growth', '$23.40', '120 manual USA local citations, NAP-consistent, with live-link report'],
    ['Local Citations — Aggressive', '$62.40', '300 manual USA local citations, NAP-consistent, with live-link report'],
    ['Business Directory Submissions — 150', '$31.20', '150 high-authority USA directories with local IP, logo, images &amp; keywords'],
    ['Business Directory Submissions — 350', '$54.60', '350 high-authority USA directories with local IP, logo, images &amp; keywords'],
    ['Social Signals — 200', '$12.48', '200 signals: 50% Pinterest, 30% X (Twitter), 20% Facebook'],
    ['Tier 2 High DA Backlinks Blast', '$78.00', '150 dofollow white-hat backlinks pointing at your existing links'],
    ['Social Profile &amp; Brand Foundation', '$7.80', '50 foundation profile links, dofollow/nofollow mix'],
    ['Google Maps Geo-Citations — 20mi', '$23.40', '3,000 map points, 5 keywords, 30 Web 2.0 backlinks'],
    ['Google Maps Geo-Citations — 60mi', '$78.00', '15,000 map points, 150 local backlinks, 20 keywords'],
    ['Google Maps Geo-Citations — 100mi', '$156.00', '15,000 map points, 300 local backlinks, 50 keywords'],
  ] },
};

const articleRe = /<article class="service-card[\s\S]*?<\/article>/g;
const articles = html.match(articleRe) || [];

function attr(block, name) {
  const m = block.match(new RegExp(name.replace(/[-]/g, '\\-') + '="([^"]*)"'));
  return m ? m[1] : '';
}
function field(block, name) {
  const m = block.match(new RegExp('data-field="' + name + '">([\\s\\S]*?)<\\/p>'));
  return m ? m[1].trim() : '';
}
function text(h) { return h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim(); }
function decode(s) { return s.replace(/&amp;/g, '&'); }

const pages = [];
for (const block of articles) {
  const slug = attr(block, 'data-slug');
  const title = decode(attr(block, 'data-title'));
  if (!slug || !title) continue;
  const cat = text((block.match(/<span class="inline-flex[^>]*>([\s\S]*?)<\/span>/) || [])[1] || 'Service');
  const pitchMatch = block.match(/<p class="text-xs text-slate-500[^"]*"[^>]*>([\s\S]*?)<\/p>/) || block.match(/<p class="text-sm text-slate-500[^"]*"[^>]*>([\s\S]*?)<\/p>/);
  const pitch = pitchMatch ? text(pitchMatch[1]) : '';
  const cardPart = block.split('<div class="scope-data')[0];
  const bullets = [...cardPart.matchAll(/<li class="flex[^"]*">[\s\S]*?<span[^>]*>✓<\/span>([\s\S]*?)<\/li>/g)].map(m => text(m[1]));
  const desc = field(block, 'desc') || pitch;
  const deliverablesRaw = field(block, 'deliverables');
  const requirementsRaw = field(block, 'requirements');
  const deliverables = deliverablesRaw ? deliverablesRaw.split('|').map(text) : bullets;
  const requirements = requirementsRaw ? requirementsRaw.split('|').map(text) : [];
  const ctaMatch = block.match(/<a href="(https:\/\/sales\.jetdigitalpro\.com\/[^"]*|\/contact\.html[^"]*)"/);
  const cta = ctaMatch ? ctaMatch[1] : '/contact.html';
  const isCheckout = /sales\.jetdigitalpro\.com/.test(cta);
  pages.push({ slug, title, cat, pitch, desc, deliverables, requirements, cta, isCheckout });
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function pricingSection(p) {
  const pr = PRICING[p.slug];
  if (!pr) return '';
  if (pr.type === 'single') {
    return `
      <h2 class="text-sm font-black uppercase tracking-widest text-slate-400 mb-3">Pricing</h2>
      <div class="rounded-xl border border-brand-100 bg-brand-50/50 p-4 mb-2 flex items-baseline justify-between gap-3">
        <span class="text-sm font-bold text-slate-800">${esc(pr.unit)}</span>
        <span class="text-xl font-black text-slate-950">${esc(pr.price)}</span>
      </div>
      <div class="mb-6"></div>`;
  }
  if (pr.type === 'single-monthly') {
    return `
      <h2 class="text-sm font-black uppercase tracking-widest text-slate-400 mb-3">Pricing</h2>
      <div class="rounded-xl border border-brand-100 bg-brand-50/50 p-4 mb-2 flex items-baseline justify-between gap-3">
        <span class="text-sm font-bold text-slate-800">${esc(pr.unit)}</span>
        <span class="text-xl font-black text-slate-950">${esc(pr.price)}</span>
      </div>
      <div class="mb-6"></div>`;
  }
  const rows = pr.tiers.map(([name, price, what]) => `
        <tr class="border-b border-slate-100 last:border-0">
          <td class="py-2.5 pr-3 text-sm font-bold text-slate-800">${esc(name)}</td>
          <td class="py-2.5 pr-3 text-sm font-black text-slate-950 whitespace-nowrap">${esc(price)}</td>
          <td class="py-2.5 text-xs text-slate-600">${esc(what)}</td>
        </tr>`).join('');
  return `
      <h2 class="text-sm font-black uppercase tracking-widest text-slate-400 mb-3">Pricing &amp; plans</h2>
      <div class="overflow-x-auto mb-2">
        <table class="w-full text-left border border-slate-200 rounded-xl overflow-hidden">
          <tbody>${rows}
          </tbody>
        </table>
      </div>
      ${pr.note ? `<p class="text-xs text-amber-700 font-bold mb-6">🔥 ${esc(pr.note)}</p>` : '<div class="mb-6"></div>'}`;
}

// ---------- section builders for the long-form landing layout ----------

const H2 = (t) => `<h2 class="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 mb-4">${esc(t)}</h2>`;
const EYEBROW = (t) => `<div class="text-[11px] font-black uppercase tracking-[0.18em] text-brand-600 mb-2">${esc(t)}</div>`;

function heroStats(c) {
  if (!c || !c.stats) return '';
  return `
    <div class="grid grid-cols-3 gap-2 sm:gap-3 mb-8">
      ${c.stats.map(([v, l]) => `
      <div class="rounded-xl border border-slate-200 bg-white px-3 py-3 text-center">
        <div class="text-lg sm:text-2xl font-black text-slate-950 leading-none mb-1">${esc(v)}</div>
        <div class="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400 leading-tight">${esc(l)}</div>
      </div>`).join('')}
    </div>`;
}

function problemSection(c) {
  if (!c || !c.problem) return '';
  return `
  <section class="py-14 sm:py-20 border-t border-slate-200">
    <div class="max-w-4xl mx-auto px-4 sm:px-6">
      ${EYEBROW('The problem')}
      ${H2(c.problem.title)}
      <p class="text-base text-slate-600 leading-relaxed mb-8 max-w-3xl">${esc(c.problem.intro)}</p>
      <div class="grid sm:grid-cols-2 gap-4">
        ${c.problem.points.map(pt => `
        <div class="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
          <div class="flex gap-3">
            <span class="text-rose-500 font-black shrink-0 leading-none mt-0.5">✕</span>
            <p class="text-sm text-slate-700 leading-relaxed">${esc(pt)}</p>
          </div>
        </div>`).join('')}
      </div>
    </div>
  </section>`;
}

function outcomesSection(c) {
  if (!c || !c.outcomes) return '';
  return `
  <section class="py-14 sm:py-20 bg-surface-subtle border-t border-slate-200">
    <div class="max-w-4xl mx-auto px-4 sm:px-6">
      ${EYEBROW('What changes')}
      ${H2('What you actually get out of it')}
      <div class="grid sm:grid-cols-2 gap-4 mt-8">
        ${c.outcomes.map(o => `
        <div class="flex gap-3 rounded-xl bg-white border border-slate-200 p-4 sm:p-5">
          <span class="text-brand-600 font-black shrink-0 leading-none mt-0.5">✓</span>
          <p class="text-sm text-slate-700 leading-relaxed">${esc(o)}</p>
        </div>`).join('')}
      </div>
    </div>
  </section>`;
}

function stepsSection(c, p) {
  const steps = (c && c.steps) || [
    ['Checkout', 'PayPal accepted, no account needed.'],
    ['Brief', 'Your dedicated English PM contacts you to collect requirements and confirm scope.'],
    ['Delivery', 'We deliver 100% white-label under your brand.'],
  ];
  return `
  <section class="py-14 sm:py-20 border-t border-slate-200">
    <div class="max-w-4xl mx-auto px-4 sm:px-6">
      ${EYEBROW('Process')}
      ${H2('How it works, step by step')}
      <ol class="mt-8 space-y-0">
        ${steps.map(([t, b], i) => `
        <li class="flex gap-4 sm:gap-5 pb-8 relative">
          ${i < steps.length - 1 ? '<span class="absolute left-[15px] sm:left-[19px] top-9 bottom-0 w-px bg-slate-200"></span>' : ''}
          <span class="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-brand-600 text-white text-xs sm:text-sm font-black flex items-center justify-center shrink-0 relative z-10">${i + 1}</span>
          <div class="pt-0.5">
            <div class="font-extrabold text-slate-950 mb-1 text-sm sm:text-base">${esc(t)}</div>
            <p class="text-sm text-slate-600 leading-relaxed">${esc(b)}</p>
          </div>
        </li>`).join('')}
      </ol>
    </div>
  </section>`;
}

function detailSection(c) {
  if (!c || !c.detail) return '';
  return `
  <section class="py-14 sm:py-20 bg-surface-subtle border-t border-slate-200">
    <div class="max-w-4xl mx-auto px-4 sm:px-6">
      ${EYEBROW('Scope')}
      ${H2('What is included, in detail')}
      <div class="mt-8 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white overflow-hidden">
        ${c.detail.map(([t, b]) => `
        <div class="p-5 sm:p-6">
          <div class="font-extrabold text-slate-950 text-sm sm:text-base mb-1.5">${esc(t)}</div>
          <p class="text-sm text-slate-600 leading-relaxed">${esc(b)}</p>
        </div>`).join('')}
      </div>
    </div>
  </section>`;
}

function compareSection(c) {
  if (!c || !c.compare) return '';
  return `
  <section class="py-14 sm:py-20 border-t border-slate-200">
    <div class="max-w-4xl mx-auto px-4 sm:px-6">
      ${EYEBROW('Comparison')}
      ${H2('Why this beats the alternatives')}
      <div class="grid md:grid-cols-2 gap-4 mt-8">
        <div class="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div class="text-[11px] font-black uppercase tracking-[0.16em] text-slate-400 mb-4">The usual way</div>
          <ul class="space-y-3">
            ${c.compare.them.map(t => `<li class="flex gap-2.5 text-sm text-slate-600 leading-relaxed"><span class="text-slate-300 font-black shrink-0">—</span><span>${esc(t)}</span></li>`).join('')}
          </ul>
        </div>
        <div class="rounded-2xl border-2 border-brand-600 bg-brand-50/40 p-5 sm:p-6">
          <div class="text-[11px] font-black uppercase tracking-[0.16em] text-brand-700 mb-4">With JDP.team</div>
          <ul class="space-y-3">
            ${c.compare.us.map(t => `<li class="flex gap-2.5 text-sm text-slate-800 leading-relaxed"><span class="text-brand-600 font-black shrink-0">✓</span><span>${esc(t)}</span></li>`).join('')}
          </ul>
        </div>
      </div>
    </div>
  </section>`;
}

function proofSection(slug) {
  const quotes = pickTestimonials(slug);
  const isSeo = SEO_SLUGS.has(slug);
  return `
  <section class="py-14 sm:py-20 bg-surface-subtle border-t border-slate-200">
    <div class="max-w-4xl mx-auto px-4 sm:px-6">
      ${EYEBROW('Proof')}
      ${H2('What clients say')}
      <div class="flex items-center gap-3 mb-8">
        <span class="text-amber-500 text-lg tracking-tight">★★★★★</span>
        <span class="text-sm font-bold text-slate-700">4.2 / 5.0 on Trustpilot</span>
      </div>
      <div class="grid sm:grid-cols-3 gap-4">
        ${quotes.map(q => `
        <figure class="rounded-xl border border-slate-200 bg-white p-5 flex flex-col">
          <div class="text-amber-500 text-sm mb-3">★★★★★</div>
          <blockquote class="text-sm font-bold text-slate-900 leading-snug mb-3 flex-1">"${esc(q.quote)}"</blockquote>
          <figcaption class="text-[11px] text-slate-500 leading-tight">
            <span class="font-bold text-slate-700">${esc(q.name)}</span><br>${esc(q.role)}
          </figcaption>
        </figure>`).join('')}
      </div>
      ${isSeo ? `
      <div class="mt-10 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div class="text-[11px] font-black uppercase tracking-[0.16em] text-slate-400 mb-4">Published ranking results</div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
          ${RANKING_CASES.map(([n, v, d]) => `
          <div>
            <div class="text-xl sm:text-2xl font-black text-slate-950 leading-none mb-1">${esc(v)}</div>
            <div class="text-[11px] text-slate-500 leading-tight">${esc(d)}<br><span class="font-bold text-slate-700">${esc(n)}</span></div>
          </div>`).join('')}
        </div>
      </div>` : ''}
    </div>
  </section>`;
}

function faqSection(c) {
  if (!c || !c.faq) return '';
  return `
  <section class="py-14 sm:py-20 border-t border-slate-200">
    <div class="max-w-4xl mx-auto px-4 sm:px-6">
      ${EYEBROW('FAQ')}
      ${H2('Questions clients ask before buying')}
      <div class="mt-8 divide-y divide-slate-200 border-y border-slate-200">
        ${c.faq.map(([q, a]) => `
        <details class="group py-4">
          <summary class="flex items-start justify-between gap-4 cursor-pointer list-none">
            <span class="font-bold text-slate-900 text-sm sm:text-base leading-snug">${esc(q)}</span>
            <span class="text-slate-400 group-open:rotate-45 transition-transform text-xl leading-none shrink-0">+</span>
          </summary>
          <p class="text-sm text-slate-600 leading-relaxed mt-3 pr-8">${esc(a)}</p>
        </details>`).join('')}
      </div>
    </div>
  </section>`;
}

function guaranteeSection(c) {
  if (!c || !c.guarantee) return '';
  return `
  <section class="py-14 sm:py-20 bg-surface-subtle border-t border-slate-200">
    <div class="max-w-4xl mx-auto px-4 sm:px-6">
      <div class="rounded-2xl border-2 border-slate-950 bg-white p-6 sm:p-8">
        ${EYEBROW('Our commitment')}
        <div class="text-xl sm:text-2xl font-extrabold text-slate-950 mb-3 leading-snug">The guarantee</div>
        <p class="text-sm sm:text-base text-slate-700 leading-relaxed">${esc(c.guarantee)}</p>
      </div>
    </div>
  </section>`;
}

// --- youtube-listicle-mentions only: video facade + expert note + worked example ---

function videoSection(c, p) {
  if (!p || p.slug !== 'youtube-listicle-mentions') return '';
  if (!c || !c.video) return '';
  const v = c.video;
  const ex = c.expert || null;
  const watchUrl = 'https://www.youtube.com/watch?v=' + v.videoId;
  const embedUrl = 'https://www.youtube-nocookie.com/embed/' + v.videoId + '?autoplay=1&amp;rel=0';
  return `
  <section class="py-14 sm:py-20 border-t border-slate-200">
    <div class="max-w-4xl mx-auto px-4 sm:px-6">
      ${EYEBROW(v.eyebrow)}
      ${H2(v.title)}
      <p class="text-sm text-slate-600 leading-relaxed mb-8 max-w-3xl">${esc(v.intro)}</p>
      <div class="rounded-2xl overflow-hidden border border-slate-200 shadow-sm relative group bg-slate-950">
        <button type="button" aria-label="Play video: ${esc(v.videoTitle)}" data-src="${embedUrl}" data-title="${esc(v.videoTitle)}" onclick="var p=this.parentNode,s=this.getAttribute('data-src'),t=this.getAttribute('data-title');p.innerHTML='';var f=document.createElement('iframe');f.src=s;f.title=t;f.setAttribute('allow','accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share');f.setAttribute('allowfullscreen','');f.className='w-full aspect-video';p.appendChild(f);" class="block w-full cursor-pointer">
          <img src="${esc(v.thumb)}" alt="Video thumbnail: ${esc(v.videoTitle)} by ${esc(v.channelName)}" loading="lazy" decoding="async" class="w-full aspect-video object-cover">
          <span class="absolute inset-0 flex items-center justify-center bg-slate-950/10 group-hover:bg-slate-950/25 transition-colors">
            <span class="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white/95 shadow-lg flex items-center justify-center group-hover:scale-105 transition-transform">
              <svg class="w-7 h-7 sm:w-8 sm:h-8 text-brand-600 translate-x-[1px]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>
            </span>
          </span>
        </button>
        <noscript><a href="${watchUrl}" target="_blank" rel="noopener" class="absolute bottom-3 left-3 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950/85 text-white text-[11px] font-bold">Watch on YouTube ↗</a></noscript>
      </div>
      <p class="text-xs text-slate-500 mt-3 leading-relaxed">${esc(v.videoTitle)} — <a href="${esc(v.channelUrl)}" target="_blank" rel="noopener" class="font-bold text-slate-700 hover:text-brand-600 transition-colors">${esc(v.channelName)}</a></p>
      ${ex ? `
      <div class="mt-10 pt-8 border-t border-slate-200">
        ${EYEBROW(ex.eyebrow)}
        ${H2(ex.title)}
        ${ex.body.map(par => `<p class="text-sm text-slate-600 leading-relaxed mb-3">${esc(par)}</p>`).join('')}
        <a href="${esc(v.channelUrl)}" target="_blank" rel="noopener" class="inline-flex items-center gap-2 mt-2 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:border-slate-400 text-slate-800 text-xs font-extrabold transition-colors">${esc(ex.subscribeLabel)} ↗</a>
        <p class="text-xs text-slate-500 mt-2 leading-relaxed">${esc(ex.subscribeNote)}</p>
      </div>` : ''}
    </div>
  </section>`;
}

function combinedSection(c, p) {
  if (!p || p.slug !== 'youtube-listicle-mentions') return '';
  if (!c || !c.combined) return '';
  const cb = c.combined;
  return `
  <section class="py-14 sm:py-20 bg-surface-subtle border-t border-slate-200">
    <div class="max-w-4xl mx-auto px-4 sm:px-6">
      ${EYEBROW(cb.eyebrow)}
      ${H2(cb.title)}
      <p class="text-sm text-slate-600 leading-relaxed mb-8 max-w-3xl">${esc(cb.intro)}</p>
      <div class="grid sm:grid-cols-2 gap-4">
        ${cb.steps.map(([t, b], i) => `
        <div class="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div class="flex items-center gap-3 mb-3">
            <span class="w-7 h-7 rounded-lg bg-slate-950 text-white text-[11px] font-black flex items-center justify-center shrink-0">${i + 1}</span>
            <div class="font-extrabold text-slate-950 text-sm sm:text-base leading-snug">${esc(t)}</div>
          </div>
          <p class="text-sm text-slate-600 leading-relaxed">${esc(b)}</p>
        </div>`).join('')}
      </div>
      <div class="mt-6 rounded-2xl border-2 border-brand-600 bg-brand-50/40 p-5 sm:p-6">
        ${EYEBROW(cb.caseEyebrow)}
        <div class="text-base sm:text-lg font-extrabold text-slate-950 mb-2 leading-snug">${esc(cb.caseTitle)}</div>
        <p class="text-sm text-slate-700 leading-relaxed">${esc(cb.caseBody)}</p>
      </div>
      <p class="mt-6 text-sm font-bold text-slate-800 leading-relaxed">${esc(cb.bridge)}</p>
    </div>
  </section>`;
}

function trustStrip() {
  const items = [
    ['100% White-Label', 'Your logo, your byline, no JDP credit anywhere.'],
    ['Strict NDA', 'On request, signed before work starts.'],
    ['English PM', 'One point of contact, briefed in English.'],
    ['PayPal Checkout', 'No account needed, cancel any time.'],
  ];
  return `
  <section class="py-12 border-t border-slate-200">
    <div class="max-w-4xl mx-auto px-4 sm:px-6">
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
        ${items.map(([t, b]) => `
        <div>
          <div class="text-[11px] font-black uppercase tracking-wider text-slate-900 mb-1">${esc(t)}</div>
          <p class="text-[11px] text-slate-500 leading-relaxed">${esc(b)}</p>
        </div>`).join('')}
      </div>
    </div>
  </section>`;
}

function relatedSection(p) {
  const related = pages.filter(x => x.slug !== p.slug && x.cat === p.cat).slice(0, 3);
  const fallback = pages.filter(x => x.slug !== p.slug).slice(0, 3);
  const list = related.length ? related : fallback;
  return `
  <section class="py-14 sm:py-20 bg-surface-subtle border-t border-slate-200">
    <div class="max-w-4xl mx-auto px-4 sm:px-6">
      ${EYEBROW('Keep going')}
      ${H2('Services that pair with this')}
      <div class="grid sm:grid-cols-3 gap-4 mt-8">
        ${list.map(r => `
        <a href="/offers/${esc(r.slug)}.html" class="group rounded-xl border border-slate-200 bg-white p-5 hover:border-brand-600 transition">
          <div class="text-[10px] font-black uppercase tracking-wider text-brand-600 mb-2">${esc(r.cat)}</div>
          <div class="font-extrabold text-slate-950 text-sm leading-snug mb-2 group-hover:text-brand-700 transition">${esc(r.title)}</div>
          <p class="text-xs text-slate-500 leading-relaxed line-clamp-2">${esc(r.pitch)}</p>
        </a>`).join('')}
      </div>
      <div class="mt-8">
        <a href="/services" class="inline-flex items-center gap-2 text-sm font-bold text-brand-700 hover:text-brand-600 transition">Browse all 26 services →</a>
      </div>
    </div>
  </section>`;
}

function jsonLd(p) {
  const c = CONTENT[p.slug];
  if (!c) return '';
  const service = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: p.title,
    description: c.headline,
    provider: { '@type': 'Organization', name: 'JDP.team', url: 'https://jdp.team' },
    areaServed: 'Worldwide',
    url: `https://jdp.team/offers/${p.slug}.html`,
  };
  const blocks = [service];
  if (c.faq && c.faq.length) {
    blocks.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: c.faq.map(([q, a]) => ({
        '@type': 'Question',
        name: q,
        acceptedAnswer: { '@type': 'Answer', text: a },
      })),
    });
  }
  return blocks
    .map((b) => `<script type="application/ld+json">${JSON.stringify(b)}</script>`)
    .join('\n  ');
}

const template = (p) => `<!DOCTYPE html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(p.title)} — White-Label ${esc(p.cat)} | JDP.team</title>
  <meta name="description" content="${esc((p.pitch || p.desc).slice(0, 155))}">
  <link rel="canonical" href="https://jdp.team/offers/${p.slug}.html">
  <link rel="icon" href="https://jdp.team/assets/img/favicon.png" type="image/png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800;900&display=swap" rel="stylesheet">
  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = { theme: { extend: { colors: { brand: {50:'#eef5ff',100:'#d9e8ff',400:'#4f8ef7',500:'#2f6fe4',600:'#1f56c7',700:'#1a44a3'}, accent: {500:'#10b981',600:'#059669'}, surface: {subtle:'#f8fafc'} } } } };
  </script>
  <style>body{font-family:'Inter',system-ui,sans-serif}</style>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/motion.css?v=20260924">
  <style>header,footer{font-family:'Plus Jakarta Sans',sans-serif}.min-touch{min-width:44px;min-height:44px}</style>
  ${jsonLd(p)}
</head>
<body class="bg-slate-50 text-slate-900 antialiased">
  <header class="sticky top-0 z-50 w-full border-b border-slate-200 bg-white/95 backdrop-blur-md">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between">
      <a href="/" class="flex items-center gap-3 group py-1 min-touch select-none" aria-label="JDP.team Home">
        <div class="relative flex items-center justify-center w-9 h-9 rounded-xl bg-slate-950 text-white shadow-md shadow-slate-950/20 group-hover:scale-105 transition-all overflow-hidden border border-slate-800">
          <div class="absolute inset-0 bg-gradient-to-tr from-brand-600/40 via-transparent to-cyan-400/30 opacity-70 group-hover:opacity-100 transition-opacity"></div>
          <svg class="w-5 h-5 relative z-10 text-white" viewBox="0 0 24 24" fill="none">
            <path d="M5 6H19V8H5V6Z" fill="white" />
            <path d="M11 8H13V15C13 16.6569 11.6569 18 10 18H7V16H10C10.5523 16 11 15.5523 11 15V8Z" fill="#38bdf8" />
            <circle cx="17" cy="16.5" r="2.2" fill="#2563eb" />
          </svg>
        </div>
        <div class="flex flex-col">
          <div class="flex items-baseline gap-1">
            <span class="text-xl sm:text-[1.45rem] font-black tracking-[-0.055em] text-slate-950 font-sans leading-none">
              jdp<span class="text-brand-600 font-black">.team</span>
            </span>
          </div>
          <span class="text-[9px] font-extrabold uppercase tracking-[0.2em] text-slate-400 group-hover:text-brand-600 transition-colors mt-0.5 leading-none">
            Wholesale Engine
          </span>
        </div>
      </a>
      <nav id="desktop-nav" class="nav-pill-wrapper hidden md:inline-flex items-center">
        <div id="nav-pill-indicator"></div>
        <a href="/" class="nav-pill-link">Home</a>
        <a href="/services" class="nav-pill-link is-active">Services</a>
        <a href="/calculator.html" class="nav-pill-link">Calculator</a>
        <a href="/proof.html" class="nav-pill-link">Proof &amp; Reviews</a>
        <a href="/contact.html" class="nav-pill-link">Contact</a>
      </nav>
      <div class="hidden sm:flex items-center gap-3">
        <a href="/services" class="px-5 py-2.5 rounded-xl text-xs font-black bg-brand-600 hover:bg-brand-500 text-white btn-motion shadow-md shadow-brand-600/20 flex items-center gap-2 transition hover:scale-105 active:scale-95">
          <span>🛒 Browse Storefront &amp; Rates</span>
          <span>→</span>
        </a>
      </div>
      <button id="mobileMenuBtn" aria-label="Toggle Navigation" aria-expanded="false" aria-controls="mobileMenu" class="md:hidden p-2.5 min-touch rounded-xl text-slate-700 hover:text-slate-950 hover:bg-slate-100 border border-slate-200 transition flex items-center justify-center">
        <svg id="mobileMenuIcon" class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"/></svg>
      </button>
    </div>
    <div id="mobileMenu" class="hidden md:hidden border-b border-slate-200 bg-white/98 backdrop-blur-lg px-4 pt-3 pb-6 space-y-1 text-sm font-medium shadow-xl transition">
      <a href="/" class="flex items-center min-touch px-3 py-2 rounded-lg font-bold text-brand-600 bg-brand-50/80">Home</a>
      <a href="/services" class="flex items-center min-touch px-3 py-2 rounded-lg text-slate-700 hover:text-brand-600 hover:bg-slate-50 transition">Services</a>
      <a href="/calculator.html" class="flex items-center min-touch px-3 py-2 rounded-lg text-slate-700 hover:text-brand-600 hover:bg-slate-50 transition">Calculator</a>
      <a href="/proof.html" class="flex items-center min-touch px-3 py-2 rounded-lg text-slate-700 hover:text-brand-600 hover:bg-slate-50 transition">Proof &amp; Reviews</a>
      <a href="/contact.html" class="flex items-center min-touch px-3 py-2 rounded-lg text-slate-700 hover:text-brand-600 hover:bg-slate-50 transition">Contact</a>
      <div class="pt-3 mt-2 border-t border-slate-100 flex flex-col gap-2">
        <a href="/services" class="w-full py-3.5 min-touch rounded-xl text-sm font-black bg-brand-600 hover:bg-brand-700 text-white text-center flex items-center justify-center gap-2 shadow-md">
          <span>🛒 Browse 40+ Services &amp; Rates</span>
          <span>→</span>
        </a>
      </div>
    </div>
  </header>

  <main>
    <section class="max-w-4xl mx-auto px-4 sm:px-6 pt-10 pb-4">
      <nav class="text-xs text-slate-500 mb-4"><a href="/services" class="hover:text-brand-600">Services</a> <span class="mx-1">/</span> <span class="text-slate-700 font-bold">${esc(p.title)}</span></nav>

      <div class="flex flex-wrap items-center gap-2 mb-3">
        <span class="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-brand-50 text-brand-700 border border-brand-100">${esc(p.cat)}</span>
        <span class="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">🏷️ 100% White-Label</span>
        <span class="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">🔒 NDA On Request</span>
        <span class="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">🇬🇧 English PM</span>
      </div>

      <h1 class="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-950 mb-4">${esc(p.title)}</h1>
      <p class="text-base sm:text-lg text-slate-600 leading-relaxed mb-8">${esc(CONTENT[p.slug] && CONTENT[p.slug].headline ? CONTENT[p.slug].headline : p.pitch)}</p>

      ${heroStats(CONTENT[p.slug])}

      <div class="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
        ${pricingSection(p)}
      </div>

      <div class="mt-6 flex flex-col sm:flex-row gap-3">
        <a href="${p.cta}" ${p.isCheckout ? 'target="_blank" rel="noopener noreferrer"' : ''} class="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-extrabold text-sm transition shadow-md shadow-brand-600/20">Order ${esc(p.title.split('(')[0].trim())} →</a>
        <a href="/contact.html" class="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl border border-slate-300 bg-white hover:border-slate-400 text-slate-800 font-extrabold text-sm transition">Ask a question first</a>
      </div>
    </section>

    ${problemSection(CONTENT[p.slug])}${videoSection(CONTENT[p.slug], p)}
    ${outcomesSection(CONTENT[p.slug])}
    ${detailSection(CONTENT[p.slug])}
    ${stepsSection(CONTENT[p.slug], p)}${combinedSection(CONTENT[p.slug], p)}
    ${compareSection(CONTENT[p.slug])}
    ${proofSection(p.slug)}
    ${faqSection(CONTENT[p.slug])}
    ${guaranteeSection(CONTENT[p.slug])}

    <section class="py-14 sm:py-20 border-t border-slate-200">
      <div class="max-w-4xl mx-auto px-4 sm:px-6">
        ${EYEBROW('Also included')}
        ${H2('What you get on every order')}
        <ul class="grid sm:grid-cols-2 gap-2.5 mt-8 mb-8">
          ${p.deliverables.map(d => `<li class="flex gap-2 text-sm text-slate-700"><span class="text-brand-600 font-bold shrink-0">✓</span><span>${esc(d)}</span></li>`).join('\n          ')}
        </ul>
        ${p.requirements.length ? `
        <div class="rounded-xl border border-slate-200 bg-surface-subtle p-5">
          <div class="text-[11px] font-black uppercase tracking-[0.16em] text-slate-400 mb-3">What we need from you</div>
          <ul class="space-y-2">
            ${p.requirements.map(r => `<li class="flex gap-2 text-sm text-slate-700"><span class="text-slate-400 font-bold shrink-0">→</span><span>${esc(r)}</span></li>`).join('\n            ')}
          </ul>
        </div>` : ''}
      </div>
    </section>

    ${trustStrip()}
    ${relatedSection(p)}

    <section class="py-14 sm:py-20 border-t border-slate-200">
      <div class="max-w-4xl mx-auto px-4 sm:px-6">
        <div class="rounded-2xl bg-slate-950 text-white p-6 sm:p-10">
          <h2 class="text-2xl sm:text-3xl font-extrabold mb-2">Ready when you are.</h2>
          <p class="text-sm sm:text-base text-slate-400 leading-relaxed mb-6 max-w-2xl">White-label delivery, English PM, NDA on request. We do the work — you take the credit.</p>
          <div class="flex flex-col sm:flex-row gap-3">
            <a href="${p.cta}" ${p.isCheckout ? 'target="_blank" rel="noopener noreferrer"' : ''} class="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-extrabold text-sm transition">Order ${esc(p.title.split('(')[0].trim())} →</a>
            <a href="/services" class="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl border border-slate-700 hover:border-slate-500 text-white font-extrabold text-sm transition">See all services</a>
          </div>
        </div>
      </div>
    </section>
  </main>

  <footer class="border-t border-slate-200 bg-surface-subtle py-14 text-slate-600 text-xs sm:text-sm">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
        <div class="space-y-3">
          <div class="flex items-center gap-2">
            <div class="flex items-baseline">
              <span class="text-xl font-black tracking-[-0.065em] text-slate-950">jdp<span class="text-brand-600 font-extrabold">.team</span></span>
              <span class="inline-block w-1.5 h-1.5 rounded-full bg-accent-500 ml-1"></span>
            </div>
            <span class="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-950 text-white shadow-xs">White-Label</span>
          </div>
          <p class="text-xs text-slate-500 leading-relaxed">
            Your secret remote team — white-label pod by JetDigitalPro.
          </p>
          <div class="text-xs text-slate-400 pt-2">
            Nell VH • Legiit Certified
          </div>
        </div>
        <div>
          <div class="font-bold text-slate-900 mb-3 text-xs uppercase tracking-wider">Platform</div>
          <ul class="space-y-2 text-xs">
            <li><a href="/" class="hover:text-brand-600 transition">Home</a></li>
            <li><a href="/services" class="hover:text-brand-600 transition">Services</a></li>
            <li><a href="/calculator.html" class="hover:text-brand-600 transition">Calculator</a></li>
            <li><a href="/proof.html" class="hover:text-brand-600 transition">Proof</a></li>
            <li><a href="/contact.html" class="hover:text-brand-600 transition">Contact</a></li>
          </ul>
        </div>
        <div>
          <div class="font-bold text-slate-900 mb-3 text-xs uppercase tracking-wider">Rates</div>
          <ul class="space-y-2 text-xs text-slate-500">
            <li>Junior: from <strong class="text-slate-700">$3.00/hr</strong></li>
            <li>Senior: from <strong class="text-slate-700">$5.00/hr</strong></li>
            <li>Video: <strong class="text-slate-700">$5.00/hr</strong></li>
            <li>SEO Spec: <strong class="text-slate-700">$7.00/hr</strong></li>
            <li>SEO Content: <strong class="text-slate-700">from $15.00/art</strong></li>
          </ul>
        </div>
        <div>
          <div class="font-bold text-slate-900 mb-3 text-xs uppercase tracking-wider">Contact</div>
          <ul class="space-y-2 text-xs">
            <li><a href="mailto:team@jdp.team" class="text-brand-600 hover:underline">team@jdp.team</a></li>
            <li><a href="mailto:info@jetdigitalpro.com" class="text-brand-600 hover:underline">info@jetdigitalpro.com</a></li>
            <li>Trustpilot: <span class="font-semibold text-slate-900">4.2 / 5.0</span></li>
            <li><a href="https://jetdigitalpro.com" target="_blank" rel="noopener noreferrer" class="hover:text-brand-600">JetDigitalPro.com ↗</a></li>
          </ul>
        </div>
      </div>
      <div class="pt-8 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
        <div>
          &copy; 2026 JDP.team. A JetDigitalPro brand. All rights reserved.
        </div>
        <div class="flex flex-wrap items-center justify-center gap-4">
          <span>Strict NDA</span>
          <span>•</span>
          <span>100% White-Label Delivery</span>
        </div>
        <button type="button" onclick="window.scrollTo({top: 0, behavior: 'smooth'})" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 text-slate-700 hover:text-slate-950 hover:bg-slate-100 transition text-xs font-semibold min-touch" aria-label="Back to top">
          <span>↑ Back to top</span>
        </button>
      </div>
    </div>
  </footer>

  <script>
    (function () {
      try {
        var params = new URLSearchParams(window.location.search);
        var ref = params.get('ref') || params.get('referral_code') || localStorage.getItem('jdp_ref') || '';
        if (!ref) return;
        localStorage.setItem('jdp_ref', ref);
        var affiliateMap = { james: 'jdelacey', will: 'wil123', william: 'williamjdp', joshua: 'xtechnologies', jose: 'joli123', stuart: 'tus123', jim: 'jl123', george: 'g123', jeff: 'jpr', paul: 'pae' };
        var affId = affiliateMap[ref.toLowerCase()];
        if (!affId) return;
        document.querySelectorAll('a[href*="sales.jetdigitalpro.com"]').forEach(function (a) {
          var href = a.getAttribute('href');
          if (href.indexOf('aff_id=') === -1) {
            a.setAttribute('href', href + (href.indexOf('?') === -1 ? '?' : '&') + 'aff_id=' + encodeURIComponent(affId));
          }
          var h2 = a.getAttribute('href');
          if (h2.indexOf('ref=') === -1) {
            a.setAttribute('href', h2 + (h2.indexOf('?') === -1 ? '?' : '&') + 'ref=' + encodeURIComponent(ref.toLowerCase()));
          }
        });
      } catch (e) {}
    })();
  </script>
  <script>
    (function () {
      const btn = document.getElementById('mobileMenuBtn');
      const menu = document.getElementById('mobileMenu');
      const icon = document.getElementById('mobileMenuIcon');
      if (!btn || !menu) return;
      function close() {
        if (menu.classList.contains('hidden')) return;
        menu.classList.add('hidden');
        btn.setAttribute('aria-expanded', 'false');
        if (icon) icon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"/>';
      }
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (menu.classList.contains('hidden')) {
          menu.classList.remove('hidden');
          btn.setAttribute('aria-expanded', 'true');
          if (icon) icon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>';
        } else close();
      });
      document.addEventListener('click', (e) => { if (!menu.contains(e.target) && !btn.contains(e.target)) close(); });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    })();
  </script>
</body>
</html>
`;

const outDir = path.join(root, 'offers');
fs.mkdirSync(outDir, { recursive: true });
for (const p of pages) {
  fs.writeFileSync(path.join(outDir, p.slug + '.html'), template(p));
}
console.log('generated', pages.length, 'comprehensive pages in offers/');
const missingPricing = pages.filter((p) => !PRICING[p.slug]).map((p) => p.slug);
if (missingPricing.length) console.log('WARN no pricing table for:', missingPricing);
