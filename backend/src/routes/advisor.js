import { Router } from 'express';
import pool from '../config/db.js';
import { auth, role } from '../middleware/auth.js';
import { uploadFiles } from '../middleware/upload.js';
import { PROJECT_SQL, notify, saveFiles, withAttachments } from '../utils/helpers.js';

const r = Router();
r.use(auth, role('advisor'));

async function myProject(id, advisorId) {
  const [rows] = await pool.query(`${PROJECT_SQL} WHERE p.id = ? AND p.advisor_id = ?`, [id, advisorId]);
  return rows[0];
}

r.get('/projects', async (req, res) => {
  const [rows] = await pool.query(`${PROJECT_SQL} WHERE p.advisor_id = ? ORDER BY p.created_at DESC`, [req.user.id]);
  res.json(rows);
});

r.get('/projects/:id', async (req, res) => {
  const project = await myProject(req.params.id, req.user.id);
  if (!project) return res.status(404).json({ message: 'Project not found' });
  const closed = project.status === 'released'; // grade already given to the student
  if (closed) { project.final_link = null; project.final_note = null; project.submitted_at = null; } // final submission only until grade is given
  const [progress] = await pool.query('SELECT * FROM progress WHERE project_id = ? ORDER BY created_at ASC, id ASC', [project.id]);
  const [deadlines] = await pool.query("SELECT * FROM deadlines WHERE audience IN ('all','advisor') ORDER BY due_date");
  res.json({ project, closed, progress: await withAttachments(progress, 'progress_id'), deadlines });
});

// Progress & feedback message (text and/or files / links)
r.post('/projects/:id/feedback', uploadFiles, async (req, res) => {
  const project = await myProject(req.params.id, req.user.id);
  if (!project) return res.status(404).json({ message: 'Project not found' });
  if (project.status === 'released') return res.status(400).json({ message: 'Discussion is closed: the student already received the result' });
  const content = String(req.body?.content || '').trim();
  if (!content && !req.files?.length) return res.status(400).json({ message: 'Write a message or attach a file' });
  const [ins] = await pool.query("INSERT INTO progress (project_id, author_id, author_name, kind, content) VALUES (?,?,?,'feedback',?)",
    [project.id, req.user.id, req.user.full_name, content]);
  await saveFiles(req.files, { progress_id: ins.insertId });
  await notify(project.student_id, 'New message from advisor', `${req.user.full_name}: ${content.slice(0, 80) || 'sent a file'}`, '/student/discussion');
  res.status(201).json({ message: 'Sent' });
});

// optional: delete the whole history once the project is finished
r.delete('/projects/:id/history', async (req, res) => {
  const project = await myProject(req.params.id, req.user.id);
  if (!project) return res.status(404).json({ message: 'Project not found' });
  if (project.status !== 'released') return res.status(400).json({ message: 'History can be deleted only after the student received the result' });
  await pool.query('DELETE FROM progress WHERE project_id = ?', [project.id]);
  res.json({ message: 'History deleted' });
});

export default r;
