import jwt from 'jsonwebtoken';
import pool from '../config/db.js';
import { isDemoCode } from '../utils/demo.js';

export async function auth(req, res, next) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Please login first' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    // make sure the user still exists (deleted/archived users are locked out immediately)
    const [rows] = await pool.query('SELECT id, user_code, full_name, role FROM users WHERE id = ?', [payload.id]);
    if (!rows.length) return res.status(401).json({ message: 'Account no longer exists' });
    req.user = rows[0];
    // demo accounts are VIEW-ONLY: they can look around but can not change anything
    if (isDemoCode(rows[0].user_code)) {
      const url = req.originalUrl.split('?')[0];
      const harmless = url.startsWith('/api/common/notifications'); // mark notifications as read
      const blocked = (!harmless && req.method !== 'GET') || url.startsWith('/api/admin/backup');
      if (blocked) return res.status(403).json({ message: 'The demo is view-only: changes are disabled' });
    }
    next();
  } catch {
    res.status(401).json({ message: 'Session expired, login again' });
  }
}

export const role = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ message: 'Access denied' });
