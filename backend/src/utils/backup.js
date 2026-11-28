import zlib from 'zlib';
import { promisify } from 'util';
import pool from '../config/db.js';

const gzip = promisify(zlib.gzip);
const gunzip = promisify(zlib.gunzip);

// parents first (insert order); reversed for delete
export const TABLES = ['users', 'archived_users', 'projects', 'progress', 'resources', 'deadlines', 'instructions',
  'evaluations', 'defense_questions', 'notifications', 'password_requests', 'attachments'];

export async function dumpAll(includeFiles = true) {
  const tables = {};
  for (const t of TABLES) {
    if (t === 'attachments' && !includeFiles) { tables[t] = []; continue; }
    const [rows] = await pool.query(`SELECT * FROM \`${t}\``);
    tables[t] = t === 'attachments' ? rows.map((r) => ({ ...r, data: Buffer.from(r.data).toString('base64') })) : rows;
  }
  return { app: 'UPMS', version: 2, created_at: new Date().toISOString(), include_files: includeFiles, tables };
}

export const packBackup = async (includeFiles = true) => gzip(Buffer.from(JSON.stringify(await dumpAll(includeFiles))));

/** accepts .json or .json.gz buffer */
export async function unpackBackup(buf) {
  const raw = buf[0] === 0x1f && buf[1] === 0x8b ? await gunzip(buf) : buf;
  let obj;
  try { obj = JSON.parse(raw.toString('utf8')); } catch { const e = new Error('Backup file is not valid'); e.status = 400; throw e; }
  return obj;
}

export async function createSnapshot({ kind = 'manual', label = null, userId = null }) {
  const buf = await packBackup(true);
  const [r] = await pool.query('INSERT INTO backups (kind, label, size, data, created_by) VALUES (?,?,?,?,?)', [kind, label, buf.length, buf, userId]);
  const keep = { auto: 7, 'pre-restore': 3 }[kind];
  if (keep) {
    await pool.query(
      `DELETE FROM backups WHERE kind = ? AND id NOT IN (SELECT id FROM (SELECT id FROM backups WHERE kind = ? ORDER BY id DESC LIMIT ${keep}) x)`,
      [kind, kind]
    );
  }
  return r.insertId;
}

export async function restoreFrom(obj) {
  const bad = (m) => { const e = new Error(m); e.status = 400; return e; };
  if (!obj || obj.app !== 'UPMS' || typeof obj.tables !== 'object') throw bad('This is not a UPMS backup file');
  if (!Array.isArray(obj.tables.users) || !obj.tables.users.some((u) => u.role === 'admin')) throw bad('Backup has no admin user');

  const conn = await pool.getConnection();
  try {
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    await conn.beginTransaction();
    for (const t of [...TABLES].reverse()) await conn.query(`DELETE FROM \`${t}\``);
    for (const t of TABLES) {
      const rows = obj.tables[t] || [];
      if (!rows.length) continue;
      const cols = Object.keys(rows[0]);
      if (!cols.every((c) => /^[a-z_]+$/i.test(c))) throw bad('Invalid column names in backup');
      const size = t === 'attachments' ? 3 : 100;
      for (let i = 0; i < rows.length; i += size) {
        const values = rows.slice(i, i + size).map((r) => cols.map((c) => (t === 'attachments' && c === 'data' ? Buffer.from(r[c] || '', 'base64') : r[c] ?? null)));
        await conn.query(`INSERT INTO \`${t}\` (${cols.map((c) => `\`${c}\``).join(',')}) VALUES ?`, [values]);
      }
    }
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    await conn.query('SET FOREIGN_KEY_CHECKS = 1').catch(() => {});
    conn.release();
  }
}

/** called every hour: creates a snapshot if the last automatic one is older than 24h */
export async function autoBackupTick() {
  try {
    const [[r]] = await pool.query("SELECT TIMESTAMPDIFF(HOUR, MAX(created_at), NOW()) AS h FROM backups WHERE kind = 'auto'");
    if (r.h === null || r.h >= 24) {
      await createSnapshot({ kind: 'auto', label: 'Automatic daily backup' });
      console.log('✔ automatic backup created');
    }
  } catch (e) {
    console.error('auto backup failed:', e.message);
  }
}
