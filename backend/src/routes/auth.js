import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import pool from '../config/db.js';
import { auth } from '../middleware/auth.js';
import { notifyRoles } from '../utils/helpers.js';
import { DEMO_LOGINS, demoAdminAllowed, demoEnabled, ensureDemo, isDemoCode } from '../utils/demo.js';

const r = Router();
const demoLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 60, message: { message: 'Too many attempts, try later' } });
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, message: { message: 'Too many attempts, try later' } });
const forgotLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, message: { message: 'Too many requests, try later' } });

// extra protection: too many wrong passwords for the same user code => locked for 15 minutes (best effort)
const fails = new Map();
const locked = (code) => { const f = fails.get(code); return !!f && f.until > Date.now(); };
const addFail = (code) => {
  const f = fails.get(code) || { n: 0, until: 0 };
  f.n += 1;
  if (f.n >= 8) { f.until = Date.now() + 15 * 60 * 1000; f.n = 0; }
  fails.set(code, f);
};

const publicUser = (u) => ({
  id: u.id, user_code: u.user_code, full_name: u.full_name, role: u.role, email: u.email,
  avatar: u.avatar || null, must_change_password: !!u.must_change_password,
});

r.post('/login', limiter, async (req, res) => {
  const { user_code, password } = req.body || {};
  if (!user_code || !password) return res.status(400).json({ message: 'User code and password required' });
  const code = String(user_code).trim();
  if (locked(code)) return res.status(429).json({ message: 'Too many wrong attempts. Try again in 15 minutes.' });
  const [rows] = await pool.query('SELECT * FROM users WHERE user_code = ?', [code]);
  const u = rows[0];
  if (!u || isDemoCode(u.user_code) || !(await bcrypt.compare(String(password), u.password_hash))) {
    addFail(code);
    return res.status(401).json({ message: 'Invalid user code or password' });
  }
  fails.delete(code);
  const token = jwt.sign({ id: u.id, role: u.role }, process.env.JWT_SECRET, { expiresIn: '12h' });
  res.json({ token, user: publicUser(u) });
});

// tells the login page if demo buttons should be shown (also used to wake the server up)
r.get('/config', (req, res) => res.json({ demo: demoEnabled(), demo_admin: demoEnabled() && demoAdminAllowed() }));

// one-click demo login (only when DEMO_MODE=true)
r.post('/demo', demoLimiter, async (req, res) => {
  if (!demoEnabled()) return res.status(404).json({ message: 'Demo mode is not enabled' });
  const code = DEMO_LOGINS[req.body?.role];
  if (!code || (req.body.role === 'admin' && !demoAdminAllowed())) return res.status(400).json({ message: 'Unknown demo role' });
  await ensureDemo();
  let [rows] = await pool.query('SELECT * FROM users WHERE user_code = ?', [code]);
  if (!rows[0]) { // another visitor is just recreating the demo data
    await new Promise((ok) => setTimeout(ok, 2500));
    [rows] = await pool.query('SELECT * FROM users WHERE user_code = ?', [code]);
  }
  const u = rows[0];
  if (!u) return res.status(503).json({ message: 'Demo data is being prepared, please try again in a few seconds' });
  const token = jwt.sign({ id: u.id, role: u.role }, process.env.JWT_SECRET, { expiresIn: '3h' });
  res.json({ token, user: publicUser(u) });
});

r.get('/me', auth, async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.user.id]);
  res.json(publicUser(rows[0]));
});

r.post('/change-password', auth, async (req, res) => {
  const { old_password, new_password } = req.body || {};
  const minLen = req.user.role === 'admin' ? 10 : 4;
  if (!new_password || String(new_password).length < minLen) return res.status(400).json({ message: `New password must be at least ${minLen} characters${minLen > 4 ? ' for the admin account' : ''}` });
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
  if (rows[0] && !isDemoCode(code)) {
    const [pend] = await pool.query("SELECT id FROM password_requests WHERE user_id = ? AND status = 'pending'", [rows[0].id]);
    if (!pend.length) {
      await pool.query('INSERT INTO password_requests (user_id, user_code) VALUES (?,?)', [rows[0].id, code]);
      await notifyRoles(['admin'], 'Password reset request', `${rows[0].full_name} (${code}) asked for a password reset`, '/admin/users');
    }
  }
  res.json({ message: 'If this user code exists, the administrator has been notified and will give you a new password.' });
});

export default r;
