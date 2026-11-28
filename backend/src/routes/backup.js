import { Router } from 'express';
import pool from '../config/db.js';
import { auth, role } from '../middleware/auth.js';
import { uploadBackup } from '../middleware/upload.js';
import { createSnapshot, packBackup, restoreFrom, unpackBackup } from '../utils/backup.js';

const r = Router();
r.use(auth, role('admin'));

const stamp = () => new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
const sendGz = (res, buf, name) => {
  res.setHeader('Content-Type', 'application/gzip');
  res.setHeader('Content-Disposition', `attachment; filename=${name}`);
  res.send(buf);
};
const needConfirm = (req) => {
  if (req.body?.confirm !== 'RESTORE') { const e = new Error('Type RESTORE to confirm'); e.status = 400; throw e; }
};

r.get('/', async (req, res) => {
  const [rows] = await pool.query(
    `SELECT b.id, b.kind, b.label, b.size, b.created_at, u.full_name AS created_by_name
     FROM backups b LEFT JOIN users u ON u.id = b.created_by ORDER BY b.id DESC LIMIT 50`);
  res.json(rows);
});

// create snapshot saved on the server
r.post('/', async (req, res) => {
  const id = await createSnapshot({ kind: 'manual', label: req.body?.label || 'Manual backup', userId: req.user.id });
  res.status(201).json({ id });
});

// download a fresh full backup file right now (keep it on your computer / flash / Google Drive)
r.get('/download', async (req, res) => {
  const buf = await packBackup(req.query.files !== '0');
  sendGz(res, buf, `upms-backup-${stamp()}.json.gz`);
});

r.get('/:id/download', async (req, res) => {
  const [rows] = await pool.query('SELECT data FROM backups WHERE id = ?', [req.params.id]);
  if (!rows[0]) return res.status(404).json({ message: 'Backup not found' });
  sendGz(res, rows[0].data, `upms-snapshot-${req.params.id}.json.gz`);
});

// restore from an uploaded file
r.post('/restore-file', uploadBackup, async (req, res) => {
  needConfirm(req);
  if (!req.file) return res.status(400).json({ message: 'Backup file required' });
  const obj = await unpackBackup(req.file.buffer);
  await createSnapshot({ kind: 'pre-restore', label: 'Before restore (automatic)', userId: req.user.id });
  await restoreFrom(obj);
  res.json({ message: 'Data restored. Please login again.' });
});

// restore from a snapshot stored on the server
r.post('/:id/restore', async (req, res) => {
  needConfirm(req);
  const [rows] = await pool.query('SELECT data FROM backups WHERE id = ?', [req.params.id]);
  if (!rows[0]) return res.status(404).json({ message: 'Backup not found' });
  const obj = await unpackBackup(rows[0].data);
  await createSnapshot({ kind: 'pre-restore', label: 'Before restore (automatic)', userId: req.user.id });
  await restoreFrom(obj);
  res.json({ message: 'Data restored. Please login again.' });
});

r.delete('/:id', async (req, res) => {
  await pool.query('DELETE FROM backups WHERE id = ?', [req.params.id]);
  res.json({ message: 'Deleted' });
});

export default r;
