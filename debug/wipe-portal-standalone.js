// Standalone wipe of dummy/test data in the live portal DB. Runs inside container via stdin.
// Mirrors portal-backend/src/scripts/wipe-dummy-data.js but with no relative imports.
const D = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');
const dbPath = path.join(process.env.DATA_DIR || '/app/data', 'portal.db');
console.log('--- Wiping dummy & test data from:', dbPath);
const db = new D(dbPath);
db.pragma('foreign_keys = OFF');
db.exec(`
  DELETE FROM order_items;
  DELETE FROM deliverables;
  DELETE FROM messages;
  DELETE FROM affiliate_commissions;
  DELETE FROM orders;
  DELETE FROM magic_links;
  DELETE FROM sessions;
  DELETE FROM users WHERE role = 'client';
`);
db.pragma('foreign_keys = ON');

function ensureStaff(email, role, name, password) {
  const salt = bcrypt.genSaltSync(10);
  const hash = bcrypt.hashSync(password, salt);
  const user = db.prepare('SELECT id FROM users WHERE email = ? COLLATE NOCASE').get(email);
  if (!user) {
    const userId = 'usr_' + require('crypto').randomBytes(8).toString('hex');
    db.prepare('INSERT INTO users (id, email, role, display_name, password_hash) VALUES (?, ?, ?, ?, ?)')
      .run(userId, email, role, name, hash);
    console.log('[Staff Created]', role, email);
  } else {
    db.prepare('UPDATE users SET password_hash = ?, role = ?, display_name = ? WHERE id = ?')
      .run(hash, role, name, user.id);
    console.log('[Staff Updated]', role, email);
  }
}
ensureStaff('admin@jdp.team', 'admin', 'JDP Admin', process.env.ADMIN_PASSWORD || 'jdp123');
ensureStaff('manager@jdp.team', 'manager', 'Alex Rivera (PM)', 'jdp123');
ensureStaff('specialist@jdp.team', 'crew', 'David Chen (SEO Specialist)', 'jdp123');

db.prepare(`INSERT OR IGNORE INTO affiliates (id, code, name, email, paypal_email, commission_rate, status)
  VALUES ('aff_james', 'james', 'James De Lacey', 'james@jdp.team', 'james@jdp.team', 0.20, 'active')`).run();

db.exec('VACUUM;');
console.log(JSON.stringify({
  orders: db.prepare('SELECT COUNT(*) c FROM orders').get().c,
  users: db.prepare('SELECT id, email, role FROM users').all(),
  messages: db.prepare('SELECT COUNT(*) c FROM messages').get().c,
  sessions: db.prepare('SELECT COUNT(*) c FROM sessions').get().c
}, null, 1));
console.log('WIPE_DONE');
