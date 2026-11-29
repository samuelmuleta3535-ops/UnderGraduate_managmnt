import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import authRoutes from './routes/auth.js';
import adminRoutes from './routes/admin.js';
import coordinatorRoutes from './routes/coordinator.js';
import advisorRoutes from './routes/advisor.js';
import examinerRoutes from './routes/examiner.js';
import studentRoutes from './routes/student.js';
import commonRoutes from './routes/common.js';
import backupRoutes from './routes/backup.js';
import { autoBackupTick, createSnapshot } from './utils/backup.js';

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing in .env');
  process.exit(1);
}

const app = express();
app.set('trust proxy', 1);
app.use(helmet());
const origins = (process.env.CORS_ORIGIN || '*').split(',').map((s) => s.trim());
app.use(cors({ origin: origins.includes('*') ? true : origins }));
app.use(express.json({ limit: '1mb' }));

app.get('/', (req, res) => res.json({ name: 'UPMS API', ok: true }));
app.get('/api/health', (req, res) => res.json({ ok: true }));

// daily backup trigger for Vercel Cron (set CRON_SECRET in the environment)
app.get('/api/cron/backup', async (req, res) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) return res.status(401).json({ message: 'Unauthorized' });
  await createSnapshot({ kind: 'auto', label: 'Automatic daily backup' });
  res.json({ ok: true });
});

app.use('/api/auth', authRoutes);
app.use('/api/common', commonRoutes);
app.use('/api/admin/backup', backupRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/coordinator', coordinatorRoutes);
app.use('/api/advisor', advisorRoutes);
app.use('/api/examiner', examinerRoutes);
app.use('/api/student', studentRoutes);

app.use((req, res) => res.status(404).json({ message: 'Not found' }));
app.use((err, req, res, next) => {
  if (err.name === 'MulterError') return res.status(400).json({ message: err.code === 'LIMIT_FILE_SIZE' ? 'File too large (max 4 MB per file)' : `Upload error: ${err.message}` });
  if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Duplicate entry (already exists)' });
  if (err.status) return res.status(err.status).json({ message: err.message });
  console.error(err);
  res.status(500).json({ message: 'Server error' });
});

const port = process.env.PORT || 5001;
if (!process.env.VERCEL) {
  app.listen(port, () => console.log(`UPMS API running on port ${port}`));
  // automatic daily backup snapshot (kept in the database, last 7)
  setTimeout(autoBackupTick, 60 * 1000);
  setInterval(autoBackupTick, 60 * 60 * 1000);
}

export default app;
