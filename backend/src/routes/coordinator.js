import { Router } from 'express';
import multer from 'multer';
import pool from '../config/db.js';
import { auth, role } from '../middleware/auth.js';
import { uploadFiles } from '../middleware/upload.js';
import { addUser, importUsers, readSheet, PROJECT_SQL, clean, checkUser, gradeOf, notify, notifyRoles, audienceRoles, saveFiles } from '../utils/helpers.js';

const r = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });
r.use(auth, role('coordinator'));

const AUD = ['all', 'student', 'advisor', 'examiner'];

/* ---------- people ---------- */
r.get('/people', async (req, res) => {
  const [rows] = await pool.query(
    `SELECT u.id, u.user_code, u.full_name, u.email, u.role, (p.id IS NOT NULL) AS has_project
     FROM users u LEFT JOIN projects p ON p.student_id = u.id
     WHERE u.role IN ('student','advisor','examiner') ORDER BY u.full_name`
  );
  res.json({
    students: rows.filter((x) => x.role === 'student'),
    advisors: rows.filter((x) => x.role === 'advisor'),
    examiners: rows.filter((x) => x.role === 'examiner'),
  });
});

r.post('/students', async (req, res) => {
  const { user_code, full_name, email } = req.body || {};
  if (!user_code || !full_name) return res.status(400).json({ message: 'user_code and full_name required' });
  const [ex] = await pool.query('SELECT id FROM users WHERE user_code = ?', [user_code.trim()]);
  if (ex.length) return res.status(409).json({ message: 'User code already exists' });
  const { id, pin } = await addUser(pool, { user_code: user_code.trim(), full_name: full_name.trim(), email, role: 'student' });
  res.status(201).json({ id, user_code, full_name, password: pin });
});

r.post('/students/import', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Excel file required' });
  const rows = readSheet(req.file.buffer);
  if (!rows.length) return res.status(400).json({ message: 'File is empty' });
  res.json(await importUsers(rows, { forcedRole: 'student', allowedRoles: ['student'] }));
});

/* ---------- projects ---------- */
r.get('/projects', async (req, res) => {
  const [rows] = await pool.query(`${PROJECT_SQL} ORDER BY p.created_at DESC`);
  res.json(rows);
});

r.post('/projects', async (req, res) => {
  const { title, description, student_id, advisor_id, examiner_id } = req.body || {};
  if (!title || !title.trim()) return res.status(400).json({ message: 'Title required' });
  const s = await checkUser(clean(student_id), 'student');
  const a = await checkUser(clean(advisor_id), 'advisor');
  const x = await checkUser(clean(examiner_id), 'examiner');
  const [ins] = await pool.query(
    'INSERT INTO projects (title, description, student_id, advisor_id, examiner_id, created_by) VALUES (?,?,?,?,?,?)',
    [title.trim(), clean(description), s, a, x, req.user.id]
  );
  await notify(s, 'Project assigned', `Your project: ${title.trim()}`, '/student/project');
  await notify(a, 'New student assigned', `Project: ${title.trim()}`, `/advisor/students/${ins.insertId}`);
  await notify(x, 'New project to evaluate', `Project: ${title.trim()}`, `/examiner/projects/${ins.insertId}`);
  res.status(201).json({ id: ins.insertId });
});

r.put('/projects/:id', async (req, res) => {
  const { title, description, student_id, advisor_id, examiner_id } = req.body || {};
  if (!title || !title.trim()) return res.status(400).json({ message: 'Title required' });
  const s = await checkUser(clean(student_id), 'student');
  const a = await checkUser(clean(advisor_id), 'advisor');
  const x = await checkUser(clean(examiner_id), 'examiner');
  const [oldRows] = await pool.query('SELECT student_id, advisor_id, examiner_id FROM projects WHERE id = ?', [req.params.id]);
  const old = oldRows[0] || {};
  const [u] = await pool.query(
    'UPDATE projects SET title=?, description=?, student_id=?, advisor_id=?, examiner_id=? WHERE id=?',
    [title.trim(), clean(description), s, a, x, req.params.id]
  );
  if (!u.affectedRows) return res.status(404).json({ message: 'Project not found' });
  if (s && s !== old.student_id) await notify(s, 'Project assigned', `Your project: ${title.trim()}`, '/student/project');
  if (a && a !== old.advisor_id) await notify(a, 'New student assigned', `Project: ${title.trim()}`, `/advisor/students/${req.params.id}`);
  if (x && x !== old.examiner_id) await notify(x, 'New project to evaluate', `Project: ${title.trim()}`, `/examiner/projects/${req.params.id}`);
  res.json({ message: 'Updated' });
});

r.delete('/projects/:id', async (req, res) => {
  await pool.query('DELETE FROM projects WHERE id = ?', [req.params.id]);
  res.json({ message: 'Deleted' });
});

// import titles (and optional assignment by user codes)
r.post('/projects/import', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Excel file required' });
  const rows = readSheet(req.file.buffer);
  if (!rows.length) return res.status(400).json({ message: 'File is empty' });
  const find = async (code, rl) => {
    if (!code) return null;
    const [x] = await pool.query('SELECT id FROM users WHERE user_code = ? AND role = ?', [String(code).trim(), rl]);
    return x[0]?.id ?? false;
  };
  const created = [];
  const skipped = [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const line = i + 2;
    const title = String(row.title ?? '').trim();
    if (!title) { skipped.push({ line, reason: 'title missing' }); continue; }
    const s = await find(row.student_code, 'student');
    const a = await find(row.advisor_code, 'advisor');
    const x = await find(row.examiner_code, 'examiner');
    if (s === false || a === false || x === false) { skipped.push({ line, title, reason: 'student/advisor/examiner code not found' }); continue; }
    try {
      await pool.query('INSERT INTO projects (title, description, student_id, advisor_id, examiner_id, created_by) VALUES (?,?,?,?,?,?)',
        [title, clean(row.description ? String(row.description) : null), s, a, x, req.user.id]);
      created.push({ title });
    } catch (e) {
      skipped.push({ line, title, reason: e.code === 'ER_DUP_ENTRY' ? 'student already has a project' : e.message });
    }
  }
  res.json({ created, skipped });
});

/* ---------- deadlines & instructions ---------- */
r.post('/deadlines', async (req, res) => {
  const { title, description, due_date, audience } = req.body || {};
  if (!title || !due_date) return res.status(400).json({ message: 'Title and due date required' });
  const aud = AUD.includes(audience) ? audience : 'all';
  await pool.query('INSERT INTO deadlines (title, description, due_date, audience, created_by) VALUES (?,?,?,?,?)',
    [title, clean(description), String(due_date).replace('T', ' '), aud, req.user.id]);
  await notifyRoles(audienceRoles(aud), 'New deadline', `${title} – ${String(due_date).replace('T', ' ')}`, '/');
  res.status(201).json({ message: 'Created' });
});
r.delete('/deadlines/:id', async (req, res) => {
  await pool.query('DELETE FROM deadlines WHERE id = ?', [req.params.id]);
  res.json({ message: 'Deleted' });
});

// "Guideline": text message and/or files for students / advisors / examiners
r.post('/instructions', uploadFiles, async (req, res) => {
  const { title, body, audience } = req.body || {};
  const text = String(body || '').trim();
  if (!text && !req.files?.length) return res.status(400).json({ message: 'Write the guideline or attach a file' });
  const aud = AUD.includes(audience) ? audience : 'all';
  const [ins] = await pool.query('INSERT INTO instructions (title, body, audience, created_by) VALUES (?,?,?,?)',
    [clean(title && title.trim()), text, aud, req.user.id]);
  await saveFiles(req.files, { instruction_id: ins.insertId });
  await notifyRoles(audienceRoles(aud), 'New guideline', String(title || text || 'File attached').slice(0, 120), '/');
  res.status(201).json({ message: 'Published' });
});
r.delete('/instructions/:id', async (req, res) => {
  await pool.query('DELETE FROM instructions WHERE id = ?', [req.params.id]);
  res.json({ message: 'Deleted' });
});

/* ---------- results from examiners ---------- */
r.get('/results', async (req, res) => {
  const [rows] = await pool.query(
    `SELECT e.*, p.title, s.full_name AS student_name, s.user_code AS student_code, x.full_name AS examiner_name, a.full_name AS advisor_name
     FROM evaluations e
     JOIN projects p ON p.id = e.project_id
     LEFT JOIN users s ON s.id = p.student_id
     LEFT JOIN users x ON x.id = e.examiner_id
     LEFT JOIN users a ON a.id = p.advisor_id
     WHERE e.submitted_to_coordinator = 1 ORDER BY e.released, e.submitted_at DESC`
  );
  const ids = rows.map((e) => e.project_id);
  const [qs] = ids.length ? await pool.query('SELECT * FROM defense_questions WHERE project_id IN (?) ORDER BY id', [ids]) : [[]];
  res.json(rows.map((e) => ({ ...e, grade: gradeOf(e.total), questions: qs.filter((q) => q.project_id === e.project_id) })));
});

// coordinator reviews, then releases the result to the student
r.put('/results/:projectId/release', async (req, res) => {
  const [u] = await pool.query(
    'UPDATE evaluations SET released = 1, released_at = NOW(), coordinator_note = ? WHERE project_id = ? AND submitted_to_coordinator = 1',
    [clean(req.body?.coordinator_note), req.params.projectId]
  );
  if (!u.affectedRows) return res.status(404).json({ message: 'Result not found' });
  const [pr] = await pool.query('SELECT student_id, title FROM projects WHERE id = ?', [req.params.projectId]);
  await notify(pr[0]?.student_id, 'Your result is released', `Result of "${pr[0]?.title}" is available`, '/student/project');
  res.json({ message: 'Result released to student' });
});

// send back to the examiner for correction
r.put('/results/:projectId/return', async (req, res) => {
  const [u] = await pool.query(
    'UPDATE evaluations SET submitted_to_coordinator = 0, released = 0, coordinator_note = ? WHERE project_id = ? AND released = 0',
    [clean(req.body?.coordinator_note), req.params.projectId]
  );
  if (!u.affectedRows) return res.status(400).json({ message: 'Cannot return (already released or not found)' });
  const [pr] = await pool.query('SELECT examiner_id, title FROM projects WHERE id = ?', [req.params.projectId]);
  await notify(pr[0]?.examiner_id, 'Result returned', `Coordinator returned "${pr[0]?.title}" for correction`, `/examiner/projects/${req.params.projectId}`);
  res.json({ message: 'Returned to examiner' });
});

export default r;
