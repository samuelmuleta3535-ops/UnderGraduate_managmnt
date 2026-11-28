import { Router } from 'express';
import xlsx from 'xlsx';
import pool from '../config/db.js';
import { auth } from '../middleware/auth.js';
import { studentClosed, withAttachments } from '../utils/helpers.js';

const r = Router();
r.use(auth);

const staff = (role) => role === 'admin' || role === 'coordinator';

r.get('/deadlines', async (req, res) => {
  if (req.user.role === 'student' && (await studentClosed(req.user.id))) return res.json([]); // disappears after result
  const [rows] = staff(req.user.role)
    ? await pool.query('SELECT * FROM deadlines ORDER BY due_date')
    : await pool.query("SELECT * FROM deadlines WHERE audience IN ('all', ?) ORDER BY due_date", [req.user.role]);
  res.json(rows);
});

r.get('/instructions', async (req, res) => {
  if (req.user.role === 'student' && (await studentClosed(req.user.id))) return res.json([]); // disappears after result
  const [rows] = staff(req.user.role)
    ? await pool.query('SELECT * FROM instructions ORDER BY created_at DESC')
    : await pool.query("SELECT * FROM instructions WHERE audience IN ('all', ?) ORDER BY created_at DESC", [req.user.role]);
  res.json(await withAttachments(rows, 'instruction_id'));
});

/* ---------- file download (permission checked) ---------- */
r.get('/attachments/:id', async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM attachments WHERE id = ?', [req.params.id]);
  const a = rows[0];
  if (!a) return res.status(404).json({ message: 'File not found' });
  const { id, role } = req.user;
  let ok = staff(role);
  if (!ok && a.instruction_id) {
    const [ins] = await pool.query('SELECT audience FROM instructions WHERE id = ?', [a.instruction_id]);
    ok = !!ins[0] && (ins[0].audience === 'all' || ins[0].audience === role);
    if (ok && role === 'student' && (await studentClosed(id))) ok = false;
  }
  if (!ok && a.progress_id) {
    const [pr] = await pool.query('SELECT p.student_id, p.advisor_id, p.examiner_id FROM progress g JOIN projects p ON p.id = g.project_id WHERE g.id = ?', [a.progress_id]);
    const p = pr[0];
    ok = !!p && (p.advisor_id === id || p.examiner_id === id || (p.student_id === id && !(await studentClosed(id))));
  }
  if (!ok) return res.status(403).json({ message: 'Access denied' });
  res.setHeader('Content-Type', a.mime || 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(a.filename)}`);
  res.send(a.data);
});

/* ---------- notifications ---------- */
r.get('/notifications', async (req, res) => {
  const [items] = await pool.query('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 30', [req.user.id]);
  const [[c]] = await pool.query('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND is_read = 0', [req.user.id]);
  res.json({ items, unread: c.n });
});
r.post('/notifications/read-all', async (req, res) => {
  await pool.query('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [req.user.id]);
  res.json({ ok: true });
});
r.post('/notifications/:id/read', async (req, res) => {
  await pool.query('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
  res.json({ ok: true });
});

const TEMPLATES = {
  users: [['user_code', 'full_name', 'email', 'role'], ['ETS0001', 'Abebe Kebede', 'abebe@example.com', 'student']],
  students: [['user_code', 'full_name', 'email'], ['ETS0001', 'Abebe Kebede', 'abebe@example.com']],
  projects: [
    ['title', 'description', 'student_code', 'advisor_code', 'examiner_code'],
    ['Online Exam System', 'Web based exam platform', 'ETS0001', '', ''],
  ],
};

r.get('/templates/:name', (req, res) => {
  const t = TEMPLATES[req.params.name];
  if (!t) return res.status(404).json({ message: 'Unknown template' });
  const wb = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(wb, xlsx.utils.aoa_to_sheet(t), 'Sheet1');
  const buf = xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' });
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename=${req.params.name}_template.xlsx`);
  res.send(buf);
});

export default r;
