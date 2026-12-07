// POST /api/leads  — public contact-form intake.
// Validates, rate-limits per IP, and stores one row in D1.
// No authentication: this is the public funnel. Abuse is contained by a
// per-IP sliding window plus hard field limits.
import { json, newId } from '../shared/auth-helpers.js';

const MAX_NAME = 120;
const MAX_EMAIL = 254;
const MAX_COMPANY = 160;
const MAX_PLAN = 80;
const MAX_SCOPE = 4000;
const RATE_LIMIT_PER_HOUR = 5;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

function str(value, max) {
  if (typeof value !== 'string') return '';
  // Strip control characters and any HTML angle brackets; the field is stored
  // as plain text and only ever rendered escaped.
  return value
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, max);
}

async function hashIp(ip) {
  const data = new TextEncoder().encode('jdp-lead-salt::' + ip);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

export async function onRequestPost(context) {
  const { request, env } = context;

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid request body' }, 400);
  }
  if (!body || typeof body !== 'object') return json({ error: 'Invalid request body' }, 400);

  // Honeypot: bots fill hidden fields. Pretend success, store nothing.
  if (typeof body.website === 'string' && body.website.trim() !== '') {
    return json({ ok: true }, 200);
  }

  const name = str(body.name, MAX_NAME);
  const email = str(body.email, MAX_EMAIL);
  const company = str(body.company, MAX_COMPANY);
  const plan = str(body.plan, MAX_PLAN);
  const scope = str(body.scope, MAX_SCOPE);

  if (name.length < 2) return json({ error: 'Please enter your name.' }, 400);
  if (!EMAIL_RE.test(email)) return json({ error: 'Please enter a valid email address.' }, 400);
  if (scope.length < 10) return json({ error: 'Please describe the work you need (at least 10 characters).' }, 400);

  const ip = request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || 'unknown';
  const ipHash = await hashIp(ip);

  try {
    const recent = await env.DB.prepare(
      `SELECT COUNT(*) AS n FROM leads WHERE ip_hash = ? AND created_at > datetime('now','-1 hour')`
    ).bind(ipHash).first();
    if (recent && recent.n >= RATE_LIMIT_PER_HOUR) {
      return json({ error: 'Too many requests. Please try again later or email team@jdp.team.' }, 429);
    }

    const id = newId('lead');
    const source = str(body.source, 40) || 'contact';
    await env.DB.prepare(
      `INSERT INTO leads (id, name, email, company, plan, scope, source, ip_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(id, name, email, company || null, plan || null, scope, source, ipHash).run();

    return json({ ok: true, id }, 200);
  } catch (err) {
    return json({ error: 'Could not save your request. Please email team@jdp.team.' }, 500);
  }
}

export async function onRequestGet() {
  return json({ error: 'Method not allowed' }, 405);
}
