// Inventory of portal DB contents (read-only). Runs inside container via stdin.
const D = require('better-sqlite3');
const path = require('path');
const dbPath = path.join(process.env.DATA_DIR || '/app/data', 'portal.db');
const db = new D(dbPath, { readonly: true });
const all = (s) => { try { return db.prepare(s).all(); } catch (e) { return [{ err: e.message }]; } };
const one = (s) => { try { return db.prepare(s).get(); } catch (e) { return { err: e.message }; } };
console.log(JSON.stringify({
  dbPath,
  counts: {
    orders: one('SELECT COUNT(*) c FROM orders').c,
    users: one('SELECT COUNT(*) c FROM users').c,
    client_users: one("SELECT COUNT(*) c FROM users WHERE role='client'").c,
    messages: one('SELECT COUNT(*) c FROM messages').c,
    order_items: one('SELECT COUNT(*) c FROM order_items').c,
    magic_links: one('SELECT COUNT(*) c FROM magic_links').c,
    sessions: one('SELECT COUNT(*) c FROM sessions').c,
    deliverables: one('SELECT COUNT(*) c FROM deliverables').c
  },
  orders: all('SELECT id, status, substr(brief,1,50) brief, paypal_order_id, created_at FROM orders ORDER BY created_at'),
  users: all('SELECT id, email, role FROM users ORDER BY role, email')
}, null, 1));
