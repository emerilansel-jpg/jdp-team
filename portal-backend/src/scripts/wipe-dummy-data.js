import Database from 'better-sqlite3';
import { config } from '../config.js';
import bcrypt from 'bcryptjs';
import { id } from '../db.js';

console.log('--- Wiping All Dummy & Test Data from JDP Portal Database ---');
console.log('Database path:', config.dbPath);

const db = new Database(config.dbPath);
db.pragma('foreign_keys = OFF');

// Clear transactional dummy data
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
  let user = db.prepare('SELECT id FROM users WHERE email = ? COLLATE NOCASE').get(email);
  if (!user) {
    const userId = id('usr');
    db.prepare(`
      INSERT INTO users (id, email, role, display_name, password_hash)
      VALUES (?, ?, ?, ?, ?)
    `).run(userId, email, role, name, hash);
    console.log(`[Staff Created] ${role}: ${email}`);
  } else {
    db.prepare(`
      UPDATE users SET password_hash = ?, role = ?, display_name = ? WHERE id = ?
    `).run(hash, role, name, user.id);
    console.log(`[Staff Updated] ${role}: ${email}`);
  }
}

ensureStaff(config.admin.email, 'admin', 'JDP Admin', config.admin.password || 'jdp123');
ensureStaff('manager@jdp.team', 'manager', 'Alex Rivera (PM)', 'jdp123');
ensureStaff('specialist@jdp.team', 'crew', 'David Chen (SEO Specialist)', 'jdp123');

// Ensure default partner affiliate James De Lacey remains
db.prepare(`
  INSERT OR IGNORE INTO affiliates (id, code, name, email, paypal_email, commission_rate, status)
  VALUES ('aff_james', 'james', 'James De Lacey', 'james@jdp.team', 'james@jdp.team', 0.20, 'active')
`).run();

db.exec('VACUUM;');

const stats = {
  users: db.prepare('SELECT id, email, role FROM users').all(),
  ordersCount: db.prepare('SELECT COUNT(*) as c FROM orders').get().c,
  messagesCount: db.prepare('SELECT COUNT(*) as c FROM messages').get().c,
  deliverablesCount: db.prepare('SELECT COUNT(*) as c FROM deliverables').get().c,
  orderItemsCount: db.prepare('SELECT COUNT(*) as c FROM order_items').get().c
};

console.log('Database wiped clean. Active accounts:', stats.users);
console.log('Orders remaining:', stats.ordersCount);
console.log('Messages remaining:', stats.messagesCount);
console.log('Deliverables remaining:', stats.deliverablesCount);
console.log('Order items remaining:', stats.orderItemsCount);
console.log('Wipe completed successfully.');
