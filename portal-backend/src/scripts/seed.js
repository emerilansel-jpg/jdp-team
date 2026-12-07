import bcrypt from 'bcryptjs';
import { getDb, id } from '../db.js';
import { config } from '../config.js';

console.log('--- Seeding Demo Data for JDP Team Portal ---');

const db = getDb();

function seedStaff(email, role, name, password) {
  const salt = bcrypt.genSaltSync(10);
  const hash = bcrypt.hashSync(password, salt);
  let user = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (!user) {
    const userId = id('usr');
    db.prepare(`
      INSERT INTO users (id, email, role, display_name, password_hash)
      VALUES (?, ?, ?, ?, ?)
    `).run(userId, email, role, name, hash);
    console.log(`Created ${role}: ${email} (Password: ${password})`);
    return userId;
  } else {
    db.prepare(`
      UPDATE users SET password_hash = ?, role = ?, display_name = ? WHERE id = ?
    `).run(hash, role, name, user.id);
    console.log(`Updated ${role}: ${email} (Password: ${password})`);
    return user.id;
  }
}

const adminId = seedStaff(config.admin.email, 'admin', 'JDP Admin', config.admin.password || 'jdp123');
const managerId = seedStaff('manager@jdp.team', 'manager', 'Alex Rivera (PM)', 'jdp123');
const crewId = seedStaff('specialist@jdp.team', 'crew', 'David Chen (SEO Specialist)', 'jdp123');

console.log('Seeding completed successfully! Clean staff accounts ready (no dummy orders or fake clients).');
