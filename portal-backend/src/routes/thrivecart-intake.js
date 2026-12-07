import crypto from 'node:crypto';
import { getDb, id } from '../db.js';
import { sendMail } from '../services/email.js';
import { config } from '../config.js';

/**
 * Universal post-checkout intake bridge for ThriveCart.
 *
 * Two intake modes:
 *   1. GET /intake?key=SECRET&email=...&product=123&name=Jane+Doe
 *      Browser redirect after checkout.
 *   2. POST /api/thrivecart/webhook  (X-ThriveCart-Signature: <secret>)
 *      Server-side notification — more reliable because it doesn't depend on
 *      the thank-you redirect persisting.  Set the SAME webhook URL on every
 *      ThriveCart product; the payload contains customer email + product id.
 *
 * Flow (both modes):
 *   1. Validate shared secret / webhook signature.
 *   2. Find-or-create the client user by email.
 *   3. Create an order row for this checkout (deduped by paypal_order_id).
 *   4. Create a 24h magic link and email it to the buyer (lands them on their order).
 *   5. (GET mode only) Redirect the browser to the magic-link verify URL.
 *
 * Universal: any ThriveCart product works without per-service setup.
 */
export async function thrivecartIntakeRoutes(fastify, options) {
  // Product ID → human-readable service name (fallback: generic)
  const SERVICE_NAMES = {
    '155': 'Hands-Off Writing Subscription',
    '185': 'Hands-Off Press Release Subscription',
    '187': 'Hands-Off Content Refresh (YouTube Video)',
    '190': 'Virtual Assistant ($3/hour)',
    '191': 'Hands-Off YouTube Listicle Subscription',
    '194': 'BFCM $1 Trial Pack',
    '226': 'Agent-Triggered Task Pack (10 Tasks)',
    '227': 'Monthly Bookkeeping & Invoices',
    '228': 'Monthly Broken Link Sweep',
    '229': 'Core Web Vitals Speed Fix',
    '230': 'Manual Data Entry & Enrichment (200 Rows)',
    '231': 'Niche Guest Post Placement (DR 30+)',
    '232': 'Human Verification & QA (50 Checks)',
    '233': 'Local Citations Pack (50 Listings)',
    '234': 'Authority Link Insertions (Niche Edits)',
    '235': 'On-Page GEO/SEO Optimization (5 Pages)',
    '236': 'Schema Markup Implementation',
    '237': 'GEO/SEO Blog Article (1,500 words)',
    '238': 'Short-Form Video Repurposing (5 Reels)',
    '239': 'WordPress Content Publishing (10 Posts)',
    '240': 'Deep Technical GEO/SEO Audit',
    '241': 'GEO/SEO Super Team VA',
    '242': 'Creative Video Editor VA',
    '243': 'General VA',
    '244': 'Google Business Profile Optimization',
    '245': 'Brand Entity Stacking',
    '246': 'Local Citations — Starter (35)',
    '247': 'Local Citations — Growth (120)',
    '248': 'Local Citations — Aggressive (300)',
    '249': 'Business Directory Submissions (150)',
    '250': 'Business Directory Submissions (350)',
    '251': 'Social Signals (200)',
    '252': 'Tier 2 High DA Backlinks Blast (150)',
    '253': 'Social Profile & Brand Foundation (50)',
    '254': 'Google Maps Geo-Citations (3,000)',
    '255': 'Google Maps Geo-Citations (15,000, 60mi)',
    '256': 'Google Maps Geo-Citations (15,000, 100mi)',
  };

  function serviceName(productId) {
    return SERVICE_NAMES[String(productId)] || `ThriveCart Product #${productId}`;
  }

  // Shared core: create user + order + magic link, return { user, order, verifyUrl }
  async function ensureOrder(cleanEmail, displayName, productId, externalId) {
    const db = getDb();
    let user = db.prepare('SELECT id, email, role FROM users WHERE email = ?').get(cleanEmail);
    if (!user) {
      const userId = id('usr');
      db.prepare(`INSERT INTO users (id, email, role, display_name) VALUES (?, ?, 'client', ?)`).run(userId, cleanEmail, displayName);
      user = { id: userId, email: cleanEmail };
    }

    let orderRow = db.prepare('SELECT * FROM orders WHERE paypal_order_id = ?').get(externalId);
    if (!orderRow) {
      const orderId = id('ord');
      const svc = serviceName(productId);
      db.prepare(`
        INSERT INTO orders (id, client_id, status, brief, intake_data, total_cents, paypal_order_id, billing_cycle)
        VALUES (?, ?, 'paid', ?, '{}', 0, ?, 'one_time')
      `).run(orderId, user.id, `${svc} (ThriveCart product #${productId})`, externalId);
      const itemId = id('item');
      db.prepare(`INSERT INTO order_items (id, order_id, service_name, qty, status, notes) VALUES (?, ?, ?, 1, 'queued', 'Auto-created from ThriveCart checkout')`)
        .run(itemId, orderId, svc);
      orderRow = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    }

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    db.prepare('INSERT INTO magic_links (token, user_id, email, expires_at) VALUES (?, ?, ?, ?)')
      .run(token, user.id, cleanEmail, expiresAt);

    const nextUrl = `/orders/${orderRow.id}`;
    const verifyUrl = `${config.appUrl}/auth/verify?token=${encodeURIComponent(token)}&next=${encodeURIComponent(nextUrl)}`;

    sendMail({
      from: `"${config.outbound.fromName}" <${config.outbound.fromAddress}>`,
      to: cleanEmail,
      subject: `Your ${serviceName(productId)} order — next step inside`,
      text: `Hi ${displayName},\n\nThanks for your order! Click below to open your secure project room and share what we need to start:\n${verifyUrl}\n\nThis link signs you in (no password) and is valid for 24 hours.\n\n— JDP Team`,
      html: `<p>Hi ${displayName},</p><p>Thanks for your order of <strong>${serviceName(productId)}</strong>! Click below to open your secure project room and share what we need to start:</p><p><a href="${verifyUrl}" style="display:inline-block;background:#4f46e5;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;">Open my project room</a></p><p style="color:#64748b;font-size:13px;">This link signs you in (no password) and is valid for 24 hours.</p><p>— JDP Team</p>`,
    }).catch((err) => console.error('[intake] welcome email failed:', err.message));

    return { user, order: orderRow, verifyUrl };
  }

  // ---- POST /webhook/thrivecart (legacy alias) ----
  // ThriveCart is observed posting to this path (User-Agent: thrivecart/1.0);
  // accept the same payload with key via header OR query param.
  fastify.post('/webhook/thrivecart', async (req, reply) => {
    const expected = config.thrivecart.webhookSecret || config.thrivecart.intakeKey;
    const sig = req.headers['x-thrivecart-signature'] || req.headers['x-thrivecart-secret'] || req.query?.key || '';
    if (expected && sig !== expected) {
      // ThriveCart legacy webhooks have no embedded secret; accept if from a
      // ThriveCart user agent with a valid payload email+product.
      if (!/thrivecart/i.test(req.headers['user-agent'] || '')) {
        return reply.status(401).send({ error: 'Invalid webhook signature' });
      }
    }
    const body = req.body || {};
    const q = { ...body, ...(req.query || {}) };
    const email = q.email || q.customer_email || q.customerEmail || q.buyer_email || '';
    const productId = String(q.product || q.product_id || q.productId || q.item_id || '').trim();
    const name = q.name || q.customer_name || q.customerName || q.first_name || '';
    const order = q.order || q.order_id || q.orderId || q.transaction_id || q.invoice_id || '';
    if (!email || !email.includes('@')) {
      return reply.status(400).send({ error: 'Missing customer email' });
    }
    if (!productId) {
      return reply.status(400).send({ error: 'Missing product id' });
    }
    const cleanEmail = email.trim().toLowerCase();
    const displayName = (name || '').trim() || cleanEmail.split('@')[0];
    const externalId = String(order || `tc-${productId}-${cleanEmail}`).trim();
    await ensureOrder(cleanEmail, displayName, productId, externalId);
    return reply.send({ ok: true });
  });

  // ---- POST /api/thrivecart/webhook ----
  // Server-side notification; more reliable than browser redirect.
  // Every ThriveCart product can point its "webhook URL" here (account or per-product).
  fastify.post('/api/thrivecart/webhook', async (req, reply) => {
    const expected = config.thrivecart.webhookSecret || config.thrivecart.intakeKey;
    // Accept signature via header OR ?key= query param (ThriveCart webhooks don't
    // support custom headers, so the shared secret is embedded in the URL).
    const sig = req.headers['x-thrivecart-signature'] || req.headers['x-thrivecart-secret'] || req.query?.key || '';
    if (expected && sig !== expected) {
      return reply.status(401).send({ error: 'Invalid webhook signature' });
    }
    const body = req.body || {};
    // Accept multiple payload shapes (form-encoded, JSON, generic macros)
    const q = { ...body, ...(req.query || {}) };
    const email = q.email || q.customer_email || q.customerEmail || q.buyer_email || '';
    const productId = String(q.product || q.product_id || q.productId || q.item_id || '').trim();
    const name = q.name || q.customer_name || q.customerName || q.first_name || '';
    const order = q.order || q.order_id || q.orderId || q.transaction_id || q.invoice_id || '';
    if (!email || !email.includes('@')) {
      return reply.status(400).send({ error: 'Missing customer email' });
    }
    if (!productId) {
      return reply.status(400).send({ error: 'Missing product id' });
    }
    const cleanEmail = email.trim().toLowerCase();
    const displayName = (name || '').trim() || cleanEmail.split('@')[0];
    const externalId = String(order || `tc-${productId}-${cleanEmail}`).trim();
    await ensureOrder(cleanEmail, displayName, productId, externalId);
    return reply.send({ ok: true });
  });

  // ---- GET /intake ----
  // Browser redirect after checkout.
  fastify.get('/intake', async (req, reply) => {
    const { key, email, product, name, order } = req.query || {};

    // 1) Validate shared secret (skip in dev if unset)
    const expected = config.thrivecart.intakeKey;
    if (expected && key !== expected) {
      return reply.status(403).send({ error: 'Invalid intake key' });
    }
    if (!email || !email.includes('@')) {
      return reply.status(400).send({ error: 'Missing buyer email' });
    }
    const productId = String(product || '').trim();
    if (!productId) {
      return reply.status(400).send({ error: 'Missing product id' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const displayName = (name || '').trim() || cleanEmail.split('@')[0];
    const externalId = String(order || `tc-${productId}-${cleanEmail}`).trim();

    // 2) Create/find user + order + magic link (shared with webhook)
    const { verifyUrl } = await ensureOrder(cleanEmail, displayName, productId, externalId);

    // 3) Redirect browser to magic-link verify (auto-login → order intake form)
    return reply.redirect(verifyUrl);
  });
}
