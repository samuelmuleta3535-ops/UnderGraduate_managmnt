import { Router } from 'express';
import multer from 'multer';
import pool from '../config/db.js';
import { auth, role } from '../middleware/auth.js';
import { isDemoCode } from '../utils/demo.js';
import { ROLES, addUser, importUsers, readSheet, genPin } from '../utils/helpers.js';
import bcrypt from 'bcryptjs';

const r = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });
r.use(auth, role('admin'));

r.get('/stats', async (req, res) => {
  const [roles] = await pool.query('SELECT role, COUNT(*) AS n FROM users GROUP BY role');
  const [[arch]] = await pool.query('SELECT COUNT(*) AS n FROM archived_users WHERE restored = 0');
  const [[proj]] = await pool.query('SELECT COUNT(*) AS n FROM projects');
  res.json({ roles: Object.fromEntries(roles.map((x) => [x.role, x.n])), archived: arch.n, projects: proj.n });
});

r.get('/users', async (req, res) => {
  const { role: rl, q } = req.query;
  const where = [];
  const args = [];
  if (isDemoCode(req.user.user_code)) where.push("user_code LIKE 'demo\\_%'");
  if (rl && ROLES.includes(rl)) { where.push('role = ?'); args.push(rl); }
  if (q) { where.push('(user_code LIKE ? OR full_name LIKE ?)'); args.push(`%${q}%`, `%${q}%`); }
  const [rows] = await pool.query(
    `SELECT id, user_code, full_name, email, role, created_at FROM users ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY role, full_name LIMIT 1000`,
    args
  );
  res.json(rows);
});

r.post('/users', async (req, res) => {
  const { user_code, full_name, email, role: rl } = req.body || {};
  if (!user_code || !full_name || !ROLES.includes(rl)) return res.status(400).json({ message: 'user_code, full_name and valid role required' });
  const [ex] = await pool.query('SELECT id FROM users WHERE user_code = ?', [user_code.trim()]);
  if (ex.length) return res.status(409).json({ message: 'User code already exists' });
  const { id, pin } = await addUser(pool, { user_code: user_code.trim(), full_name: full_name.trim(), email, role: rl });
  res.status(201).json({ id, user_code, full_name, role: rl, password: pin });
});

r.post('/users/import', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Excel file required' });
  const rows = readSheet(req.file.buffer);
  if (!rows.length) return res.status(400).json({ message: 'File is empty' });
  res.json(await importUsers(rows, { allowedRoles: ROLES }));
});

r.post('/users/:id/reset-password', async (req, res) => {
  const pin = genPin();
  const [x] = await pool.query('UPDATE users SET password_hash = ?, must_change_password = 1 WHERE id = ?', [await bcrypt.hash(pin, 8), req.params.id]);
  if (!x.affectedRows) return res.status(404).json({ message: 'User not found' });
  await pool.query("UPDATE password_requests SET status = 'done', resolved_at = NOW() WHERE user_id = ? AND status = 'pending'", [req.params.id]);
  res.json({ password: pin });
});

// users who pressed "Forgot password" on the login page
r.get('/password-requests', async (req, res) => {
  if (isDemoCode(req.user.user_code)) return res.json([]);
  const [rows] = await pool.query(
    `SELECT pr.id, pr.user_id, pr.created_at, u.user_code, u.full_name, u.role
     FROM password_requests pr JOIN users u ON u.id = pr.user_id WHERE pr.status = 'pending' ORDER BY pr.created_at`);
  res.json(rows);
});

// "delete" = move to archive (backup)
r.delete('/users/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (id === req.user.id) return res.status(400).json({ message: 'You cannot delete yourself' });
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query('SELECT * FROM users WHERE id = ? FOR UPDATE', [id]);
    const u = rows[0];
    if (!u) { await conn.rollback(); return res.status(404).json({ message: 'User not found' }); }
    if (u.role === 'admin') {
      const [[c]] = await conn.query("SELECT COUNT(*) AS n FROM users WHERE role = 'admin'");
      if (c.n <= 1) { await conn.rollback(); return res.status(400).json({ message: 'Cannot delete the last admin' }); }
    }
    await conn.query(
      'INSERT INTO archived_users (original_id, user_code, full_name, email, role, password_hash, original_created_at, deleted_by) VALUES (?,?,?,?,?,?,?,?)',
      [u.id, u.user_code, u.full_name, u.email, u.role, u.password_hash, u.created_at, req.user.id]
    );
    await conn.query('DELETE FROM users WHERE id = ?', [id]);
    await conn.commit();
    res.json({ message: 'User moved to archive' });
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
});

r.get('/archive', async (req, res) => {
  if (isDemoCode(req.user.user_code)) return res.json([]);
  const [rows] = await pool.query(
    `SELECT a.id, a.user_code, a.full_name, a.email, a.role, a.deleted_at, a.restored, d.full_name AS deleted_by_name
     FROM archived_users a LEFT JOIN users d ON d.id = a.deleted_by WHERE a.restored = 0 ORDER BY a.deleted_at DESC LIMIT 1000`
  );
  res.json(rows);
});

r.post('/archive/:id/restore', async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM archived_users WHERE id = ? AND restored = 0', [req.params.id]);
  const a = rows[0];
  if (!a) return res.status(404).json({ message: 'Archived user not found' });
  const [ex] = await pool.query('SELECT id FROM users WHERE user_code = ?', [a.user_code]);
  if (ex.length) return res.status(409).json({ message: 'A user with this code already exists' });
  const pin = genPin();
  await pool.query(
    'INSERT INTO users (user_code, full_name, email, role, password_hash, must_change_password) VALUES (?,?,?,?,?,1)',
    [a.user_code, a.full_name, a.email, a.role, await bcrypt.hash(pin, 8)]
  );
  await pool.query('UPDATE archived_users SET restored = 1 WHERE id = ?', [a.id]);
  res.json({ user_code: a.user_code, full_name: a.full_name, password: pin });
});

export default r;
