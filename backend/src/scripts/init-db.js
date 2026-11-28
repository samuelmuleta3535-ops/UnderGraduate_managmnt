import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import { dbConfig } from '../config/db.js';
import { genPin } from '../utils/helpers.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sql = fs.readFileSync(path.join(__dirname, '..', 'schema.sql'), 'utf8');

// 1) try to create the database (may be not allowed on cloud MySQL -> ignored)
try {
  const c = await mysql.createConnection({ ...dbConfig, database: undefined });
  await c.query(`CREATE DATABASE IF NOT EXISTS \`${dbConfig.database}\` CHARACTER SET utf8mb4`);
  await c.end();
} catch (e) {
  console.log('(info) could not auto-create database, assuming it already exists:', e.message);
}

// 2) create tables
const conn = await mysql.createConnection({ ...dbConfig, multipleStatements: true });
await conn.query(sql);
console.log('✔ Tables are ready');

// migrations for databases created with the first version (safe to run many times)
for (const q of [
  'ALTER TABLE users ADD COLUMN avatar MEDIUMTEXT NULL',
  'ALTER TABLE instructions MODIFY title VARCHAR(255) NULL',
]) {
  try { await conn.query(q); } catch (e) { if (e.code !== 'ER_DUP_FIELDNAME') console.log('(migration)', e.message); }
}
console.log('✔ Migrations applied');

// 3) first admin
const [admins] = await conn.query("SELECT id FROM users WHERE role = 'admin' LIMIT 1");
if (!admins.length) {
  const code = process.env.ADMIN_CODE || 'admin';
  const pin = process.env.ADMIN_PASSWORD || genPin();
  const hash = await bcrypt.hash(pin, 10);
  await conn.query(
    "INSERT INTO users (user_code, full_name, role, password_hash, must_change_password) VALUES (?,?, 'admin', ?, 1)",
    [code, process.env.ADMIN_NAME || 'System Administrator', hash]
  );
  console.log('\n=========================================');
  console.log(' FIRST ADMIN CREATED');
  console.log(` user code : ${code}`);
  console.log(` password  : ${pin}`);
  console.log(' (save it now, change it after first login)');
  console.log('=========================================\n');
} else {
  console.log('✔ Admin already exists');
}
await conn.end();
