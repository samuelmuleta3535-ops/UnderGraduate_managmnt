import { Router } from 'express';
import pool from '../config/db.js';
import { auth, role } from '../middleware/auth.js';
import { PROJECT_SQL, gradeOf, clean, notify, notifyRoles, withAttachments } from '../utils/helpers.js';

const r = Router();
r.use(auth, role('examiner'));

const withGrade = (e) => (e ? { ...e, grade: gradeOf(e.total) } : null);
const notFound = () => { const e = new Error('Project not found'); e.status = 404; return e; };

/** project of this examiner that is still open (once the result is submitted the examiner can not see it again) */
async function openProject(id, examinerId) {
  const [rows] = await pool.query(
    `${PROJECT_SQL} WHERE p.id = ? AND p.examiner_id = ? AND COALESCE(e.submitted_to_coordinator, 0) = 0`, [id, examinerId]);
  if (!rows[0]) throw notFound();
  return rows[0];
}

r.get('/projects', async (req, res) => {
  const [rows] = await pool.query(
    `SELECT t.*, ev.total, ev.decision FROM (${PROJECT_SQL} WHERE p.examiner_id = ? AND COALESCE(e.submitted_to_coordinator, 0) = 0) t
     LEFT JOIN evaluations ev ON ev.project_id = t.id ORDER BY t.created_at DESC`,
    [req.user.id]
  );
  const [[c]] = await pool.query(
    'SELECT COUNT(*) AS n FROM evaluations WHERE examiner_id = ? AND submitted_to_coordinator = 1', [req.user.id]);
  res.json({ projects: rows, submitted_count: c.n });
});

r.get('/projects/:id', async (req, res) => {
  const project = await openProject(req.params.id, req.user.id);
  const [progress] = await pool.query('SELECT * FROM progress WHERE project_id = ? ORDER BY created_at ASC, id ASC', [project.id]);
  const [ev] = await pool.query('SELECT * FROM evaluations WHERE project_id = ?', [project.id]);
  const [questions] = await pool.query('SELECT * FROM defense_questions WHERE project_id = ? ORDER BY created_at ASC, id ASC', [project.id]);
  res.json({ project, progress: await withAttachments(progress, 'progress_id'), questions, evaluation: withGrade(ev[0]) });
});

/* ---- defense questions sent to the student ---- */
r.post('/projects/:id/questions', async (req, res) => {
  const project = await openProject(req.params.id, req.user.id);
  const question = String(req.body?.question || '').trim();
  if (!question) return res.status(400).json({ message: 'Write the question' });
  if (!project.student_id) return res.status(400).json({ message: 'No student assigned to this project' });
  await pool.query('INSERT INTO defense_questions (project_id, examiner_id, question) VALUES (?,?,?)', [project.id, req.user.id, question]);
  await notify(project.student_id, 'New defense question', `Examiner sent you a defense question about "${project.title}"`, '/student/project');
  res.status(201).json({ message: 'Question sent to student' });
});

r.delete('/questions/:qid', async (req, res) => {
  await pool.query(
    `DELETE q FROM defense_questions q JOIN projects p ON p.id = q.project_id
     LEFT JOIN evaluations e ON e.project_id = p.id
     WHERE q.id = ? AND p.examiner_id = ? AND COALESCE(e.submitted_to_coordinator, 0) = 0`, [req.params.qid, req.user.id]);
  res.json({ message: 'Deleted' });
});

// scores / decision
r.put('/projects/:id/evaluation', async (req, res) => {
  const p = await openProject(req.params.id, req.user.id);
  const b = req.body || {};
  const num = (v, max) => {
    const n = Number(v || 0);
    if (Number.isNaN(n) || n < 0 || n > max) { const e = new Error(`Score must be between 0 and ${max}`); e.status = 400; throw e; }
    return n;
  };
  const sd = num(b.score_document, 30);
  const si = num(b.score_implementation, 40);
  const sf = num(b.score_defense, 30);
  const total = sd + si + sf;
  const decision = ['approve', 'reject'].includes(b.decision) ? b.decision : 'pending';
  const submit = !!b.submit;
  if (submit) {
    if (!p.submitted_at) return res.status(400).json({ message: 'Student has not submitted the final project yet' });
    if (decision === 'pending') return res.status(400).json({ message: 'Select approve or reject before submitting' });
  }
  await pool.query(
    `INSERT INTO evaluations (project_id, examiner_id, score_document, score_implementation, score_defense, total, decision, comments, submitted_to_coordinator, submitted_at)
     VALUES (?,?,?,?,?,?,?,?,?, ${submit ? 'NOW()' : 'NULL'})
     ON DUPLICATE KEY UPDATE examiner_id=VALUES(examiner_id), score_document=VALUES(score_document),
       score_implementation=VALUES(score_implementation), score_defense=VALUES(score_defense), total=VALUES(total), decision=VALUES(decision),
       comments=VALUES(comments), submitted_to_coordinator=VALUES(submitted_to_coordinator), submitted_at=VALUES(submitted_at)`,
    [p.id, req.user.id, sd, si, sf, total, decision, clean(b.comments), submit ? 1 : 0]
  );
  if (submit) await notifyRoles(['coordinator'], 'Result submitted', `Examiner submitted the result of "${p.title}" (${p.student_name || ''})`, '/coordinator/results');
  res.json({ message: submit ? 'Result submitted to coordinator' : 'Draft saved', total, grade: gradeOf(total), submitted: submit });
});

export default r;
