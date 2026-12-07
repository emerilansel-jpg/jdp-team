/**
 * Audits scripts/offer-content.js against ground truth.
 */
const fs = require('fs');

const C = require('./offer-content.js');

const gen = fs.readFileSync('scripts/generate-service-pages.js', 'utf8');
const svc = fs.readFileSync('services.html', 'utf8');
const proof = fs.readFileSync('proof.html', 'utf8');

const pricingBlock = (gen.match(/const PRICING = \{[\s\S]*?\n\};/) || [''])[0];
const sources = pricingBlock + '\n' + svc;

const moneyIn = (s) => new Set((s.match(/\$[0-9][0-9,.]*/g) || []).map((m) => m.replace(/[.,]$/, '')));
const allowed = moneyIn(sources);

console.log('=== ALLOWED $ FIGURES (services.html + PRICING) ===');
console.log([...allowed].sort().join('  '));
console.log('');

let problems = 0;
for (const slug of Object.keys(C)) {
  const blob = JSON.stringify(C[slug]);
  const figures = [...new Set((blob.match(/\$[0-9][0-9,.]*/g) || []).map((m) => m.replace(/[.,]$/, '')))];
  const bad = figures.filter((f) => !allowed.has(f));
  if (bad.length) {
    problems++;
    console.log('MONEY MISMATCH  ' + slug + ' -> ' + bad.join(', ') + '  (not in sources)');
  }
}

const T = (gen.match(/const TESTIMONIALS = \[([\s\S]*?)\n\];/) || [])[1] || '';
const names = [...T.matchAll(/name: '([^']+)'/g)].map((m) => m[1]);

console.log('');
console.log('=== TESTIMONIAL NAME CHECK (must exist in proof.html) ===');
for (const n of names) {
  const ok = proof.includes(n);
  if (!ok) problems++;
  console.log((ok ? 'OK   ' : 'MISS ') + n);
}

const quotes = [...T.matchAll(/quote:\s*(?:'([^']+)'|"([^"]+)")/g)].map((m) => m[1] || m[2]);
console.log('');
console.log('=== TESTIMONIAL QUOTE CHECK ===');
for (const q of quotes) {
  const core = q.replace(/^["\u201c]|["\u201d]$/g, '').replace(/\s+/g, ' ');
  const ok = proof.includes(core) || proof.includes(core.replace(/!$/, ''));
  if (!ok) problems++;
  console.log((ok ? 'OK   ' : 'MISS ') + core);
}

const caseBlock = (gen.match(/const RANKING_CASES = \[([\s\S]*?)\n\];/) || ['', ''])[1];
const cases = [...caseBlock.matchAll(/\['([^']+)', '([^']+)', '([^']+)'\]/g)];
console.log('');
console.log('=== CASE STUDY FIGURE CHECK ===');
for (const c of cases) {
  const label = c[1];
  const fig = c[2];
  const ok = proof.includes(fig) || svc.includes(fig) || gen.includes(fig);
  if (!ok) problems++;
  console.log((ok ? 'OK   ' : 'MISS ') + fig + '  (' + label + ')');
}

console.log('');
console.log(problems ? '*** ' + problems + ' PROBLEM(S) FOUND ***' : '*** NO PROBLEMS FOUND ***');

// ---- numeric volume claims: every "N units" must appear in a source ----
console.log('');
console.log('=== NUMERIC CLAIM CHECK ===');
const claims = [];
for (const slug of Object.keys(C)) {
  const blob = JSON.stringify(C[slug]);
  for (const m of blob.matchAll(/\b(\d[\d,]{0,5})\s*(?:\+|–|-)?\s*(?:to\s*\d[\d,]*\s*)?(news sites?|news outlets?|outlets?|videos?|placements?|podcasts?|PDFs?|PDF submissions|backlinks?|listings?|checks?|rows?|pages?|posts?|records?|clips?|reels?|articles?|hours?|hrs?)\b/gi)) {
    claims.push([slug, m[1], m[2]]);
  }
}
const numSources = sources + '\n' + gen;
let numProblems = 0;
const seenClaim = new Set();
for (const [slug, num, unit] of claims) {
  const key = num + '|' + unit.toLowerCase();
  if (seenClaim.has(key)) continue;
  seenClaim.add(key);
  const ok = numSources.includes(num);
  if (!ok) {
    numProblems++;
    console.log('UNVERIFIED  ' + num + ' ' + unit + '   (' + slug + ')');
  }
}
if (!numProblems) console.log('all numeric volume claims appear in sources');

console.log('');
console.log(numProblems ? '*** ' + numProblems + ' NUMERIC CLAIM(S) UNVERIFIED ***' : '*** NUMERIC CLAIMS OK ***');
