import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import pool from '../config/db.js';
import { auth } from '../middleware/auth.js';
import { notifyRoles } from '../utils/helpers.js';

const r = Router();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, message: { message: 'Too many attempts, try later' } });
const forgotLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, message: { message: 'Too many requests, try later' } });

const publicUser = (u) => ({
  id: u.id, user_code: u.user_code, full_name: u.full_name, role: u.role, email: u.email,
  avatar: u.avatar || null, must_change_password: !!u.must_change_password,
});

r.post('/login', limiter, async (req, res) => {
  const { user_code, password } = req.body || {};
  if (!user_code || !password) return res.status(400).json({ message: 'User code and password required' });
  const [rows] = await pool.query('SELECT * FROM users WHERE user_code = ?', [String(user_code).trim()]);
  const u = rows[0];
  if (!u || !(await bcrypt.compare(String(password), u.password_hash)))
    return res.status(401).json({ message: 'Invalid user code or password' });
  const token = jwt.sign({ id: u.id, role: u.role }, process.env.JWT_SECRET, { expiresIn: '12h' });
  res.json({ token, user: publicUser(u) });
});

r.get('/me', auth, async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.user.id]);
  res.json(publicUser(rows[0]));
});

r.post('/change-password', auth, async (req, res) => {
  const { old_password, new_password } = req.body || {};
  if (!new_password || String(new_password).length < 4) return res.status(400).json({ message: 'New password must be at least 4 characters' });
  const [rows] = await pool.query('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
  if (!(await bcrypt.compare(String(old_password || ''), rows[0].password_hash)))
    return res.status(400).json({ message: 'Old password is wrong' });
  await pool.query('UPDATE users SET password_hash = ?, must_change_password = 0 WHERE id = ?', [await bcrypt.hash(String(new_password), 10), req.user.id]);
  res.json({ message: 'Password changed' });
});

// profile picture (small image sent as data URL, resized in the browser)
r.put('/avatar', auth, async (req, res) => {
  const { avatar } = req.body || {};
  if (avatar !== null && (typeof avatar !== 'string' || !/^data:image\/(png|jpe?g|webp);base64,/.test(avatar) || avatar.length > 300000))
    return res.status(400).json({ message: 'Invalid or too large image' });
  await pool.query('UPDATE users SET avatar = ? WHERE id = ?', [avatar, req.user.id]);
  res.json({ avatar });
});

// "Forgot password": notifies the admin who generates a new 4-digit password
r.post('/forgot', forgotLimiter, async (req, res) => {
  const code = String(req.body?.user_code || '').trim();
  if (!code) return res.status(400).json({ message: 'Enter your user code' });
  const [rows] = await pool.query('SELECT id, full_name FROM users WHERE user_code = ?', [code]);
  if (rows[0]) {
    const [pend] = await pool.query("SELECT id FROM password_requests WHERE user_id = ? AND status = 'pending'", [rows[0].id]);
    if (!pend.length) {
      await pool.query('INSERT INTO password_requests (user_id, user_code) VALUES (?,?)', [rows[0].id, code]);
      await notifyRoles(['admin'], 'Password reset request', `${rows[0].full_name} (${code}) asked for a password reset`, '/admin/users');
    }
  }
  res.json({ message: 'If this user code exists, the administrator has been notified and will give you a new password.' });
});

export default r;
