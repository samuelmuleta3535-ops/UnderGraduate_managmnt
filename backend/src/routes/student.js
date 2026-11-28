import { Router } from 'express';
import pool from '../config/db.js';
import { auth, role } from '../middleware/auth.js';
import { uploadFiles } from '../middleware/upload.js';
import { PROJECT_SQL, gradeOf, notify, saveFiles, withAttachments } from '../utils/helpers.js';

const r = Router();
r.use(auth, role('student'));

async function mine(studentId) {
  const [rows] = await pool.query(`${PROJECT_SQL} WHERE p.student_id = ?`, [studentId]);
  return rows[0];
}
const isClosed = (p) => p.status === 'released';

r.get('/project', async (req, res) => {
  const project = await mine(req.user.id);
  if (!project) return res.json({ project: null });
  const closed = isClosed(project);
  // after the result is released, deadlines disappear automatically
  const [deadlines] = closed ? [[]] : await pool.query("SELECT * FROM deadlines WHERE audience IN ('all','student') ORDER BY due_date");
  const [questions] = await pool.query('SELECT id, question, answer, answered_at, created_at FROM defense_questions WHERE project_id = ? ORDER BY created_at ASC, id ASC', [project.id]);
  // result: scores + decision + grade only (no comments), visible after the coordinator released it
  const [ev] = await pool.query(
    `SELECT score_document, score_implementation, score_defense, total, decision, released_at
     FROM evaluations WHERE project_id = ? AND released = 1`, [project.id]);
  const result = ev[0] ? { ...ev[0], grade: gradeOf(ev[0].total) } : null;
  delete project.examiner_id; delete project.examiner_name; delete project.examiner_code;
  res.json({ project, closed, deadlines, questions, result });
});

// Discussion with the advisor (disappears automatically after the result is released)
r.get('/discussion', async (req, res) => {
  const project = await mine(req.user.id);
  if (!project) return res.json({ project: null });
  if (isClosed(project)) return res.json({ project: { id: project.id, advisor_name: project.advisor_name }, closed: true, progress: [] });
  const [progress] = await pool.query('SELECT * FROM progress WHERE project_id = ? ORDER BY created_at ASC, id ASC', [project.id]);
  res.json({ project: { id: project.id, advisor_name: project.advisor_name }, closed: false, progress: await withAttachments(progress, 'progress_id') });
});

r.post('/progress', uploadFiles, async (req, res) => {
  const project = await mine(req.user.id);
  if (!project) return res.status(400).json({ message: 'No project assigned yet' });
  if (isClosed(project)) return res.status(400).json({ message: 'Discussion is closed' });
  if (!project.advisor_id) return res.status(400).json({ message: 'No advisor assigned yet' });
  const content = String(req.body?.content || '').trim();
  const percent = req.body?.percent === '' || req.body?.percent == null ? null : Number(req.body.percent);
  if (!content && !req.files?.length) return res.status(400).json({ message: 'Write a message or attach a file' });
  if (percent !== null && (Number.isNaN(percent) || percent < 0 || percent > 100)) return res.status(400).json({ message: 'Percent must be 0-100' });
  const [ins] = await pool.query("INSERT INTO progress (project_id, author_id, author_name, kind, content, percent) VALUES (?,?,?,'report',?,?)",
    [project.id, req.user.id, req.user.full_name, content, percent]);
  await saveFiles(req.files, { progress_id: ins.insertId });
  await notify(project.advisor_id, 'New message from student', `${req.user.full_name}: ${content.slice(0, 80) || 'sent a file'}`, `/advisor/students/${project.id}`);
  res.status(201).json({ message: 'Sent' });
});

r.put('/final', async (req, res) => {
  const project = await mine(req.user.id);
  if (!project) return res.status(400).json({ message: 'No project assigned yet' });
  if (['evaluated', 'released'].includes(project.status)) return res.status(400).json({ message: 'Project already evaluated' });
  const link = String(req.body?.final_link || '').trim();
  if (!/^https?:\/\//i.test(link)) return res.status(400).json({ message: 'Provide a valid link (https://...) to your final project (GitHub / Drive)' });
  await pool.query('UPDATE projects SET final_link = ?, final_note = ?, submitted_at = NOW() WHERE id = ?',
    [link, req.body?.final_note || null, project.id]);
  await notify([project.examiner_id], 'Final project submitted', `${req.user.full_name} submitted the final project "${project.title}"`, `/examiner/projects/${project.id}`);
  await notify([project.advisor_id], 'Final project submitted', `${req.user.full_name} submitted the final project`, `/advisor/students/${project.id}`);
  res.json({ message: 'Final project submitted' });
});

// answer a defense question
r.put('/questions/:qid', async (req, res) => {
  const project = await mine(req.user.id);
  if (!project) return res.status(400).json({ message: 'No project assigned yet' });
  if (['evaluated', 'released'].includes(project.status)) return res.status(400).json({ message: 'Project already evaluated' });
  const answer = String(req.body?.answer || '').trim();
  if (!answer) return res.status(400).json({ message: 'Write your answer' });
  const [u] = await pool.query('UPDATE defense_questions SET answer = ?, answered_at = NOW() WHERE id = ? AND project_id = ?', [answer, req.params.qid, project.id]);
  if (!u.affectedRows) return res.status(404).json({ message: 'Question not found' });
  await notify(project.examiner_id, 'Defense question answered', `${req.user.full_name} answered a defense question`, `/examiner/projects/${project.id}`);
  res.json({ message: 'Answer sent to examiner' });
});

export default r;
