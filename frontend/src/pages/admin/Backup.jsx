import { useRef, useState } from 'react';
import api, { downloadBlobFrom, errMsg, fmt, useFetch } from '../../api.js';
import { Alert, Badge, Loading, Table } from '../../components/ui.jsx';

const stamp = () => new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
const size = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

export default function Backup() {
  const { data, loading, error, reload } = useFetch('/admin/backup');
  const [withFiles, setWithFiles] = useState(true);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState(null);
  const [confirmText, setConfirmText] = useState('');
  const fileRef = useRef(null);

  const run = async (fn) => {
    setErr(''); setMsg(''); setBusy(true);
    try { await fn(); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  };

  const downloadNow = () => run(() => downloadBlobFrom(`/admin/backup/download?files=${withFiles ? 1 : 0}`, `upms-backup-${stamp()}.json.gz`));
  const snapshot = () => run(async () => { await api.post('/admin/backup', { label: 'Manual backup' }); setMsg('Backup saved on the server'); reload(); });
  const del = (b) => run(async () => { if (confirm('Delete this backup?')) { await api.delete(`/admin/backup/${b.id}`); reload(); } });

  const afterRestore = () => {
    setMsg('Data restored successfully. You will be logged out…');
    setTimeout(() => { localStorage.clear(); window.location.href = '/login'; }, 2000);
  };
  const restoreSnapshot = (b) => run(async () => {
    const t = prompt(`Restore backup #${b.id} (${fmt(b.created_at)})?\nALL current data will be replaced.\nType RESTORE to confirm:`);
    if (t !== 'RESTORE') return;
    await api.post(`/admin/backup/${b.id}/restore`, { confirm: 'RESTORE' });
    afterRestore();
  });
  const restoreFile = () => run(async () => {
    const fd = new FormData();
    fd.append('file', file); fd.append('confirm', confirmText);
    await api.post('/admin/backup/restore-file', fd);
    afterRestore();
  });

  return (
    <div>
      <h2>Backup & Restore</h2>
      <p className="muted">If the website fails or data is lost, you can bring everything back (users, projects, messages, files, results, deadlines, guidelines).</p>
      <Alert type="success" onClose={() => setMsg('')}>{msg}</Alert>
      <Alert type="error" onClose={() => setErr('')}>{err}</Alert>

      <div className="grid2">
        <section className="card">
          <h4>1. Download a full backup file</h4>
          <p className="muted small-text">Save the file on your computer / flash / Google Drive. <b>This is the safest backup</b>, because it is outside the server. Do it regularly (e.g. every week and before each important deadline).</p>
          <label className="row gap small-text" style={{ marginBottom: 12 }}><input type="checkbox" style={{ width: 'auto' }} checked={withFiles} onChange={(e) => setWithFiles(e.target.checked)} /> Include uploaded files</label>
          <button className="btn" disabled={busy} onClick={downloadNow}>⬇ Download backup now</button>
          <p className="muted small-text mt">The file contains private data (password hashes). Keep it safe.</p>
        </section>

        <section className="card">
          <h4>2. Restore from a backup file</h4>
          <p className="muted small-text">⚠ This replaces ALL current data with the data in the file. A safety copy of the current data is saved first.</p>
          <input ref={fileRef} type="file" accept=".gz,.json" onChange={(e) => setFile(e.target.files[0] || null)} />
          <div className="field mt"><span>Type RESTORE to confirm</span><input value={confirmText} onChange={(e) => setConfirmText(e.target.value)} placeholder="RESTORE" /></div>
          <button className="btn danger" disabled={busy || !file || confirmText !== 'RESTORE'} onClick={restoreFile}>{busy ? 'Working…' : 'Restore data'}</button>
        </section>
      </div>

      <div className="card">
        <div className="row between wrap">
          <h4>Backups saved on the server</h4>
          <button className="btn small" disabled={busy} onClick={snapshot}>+ Create backup now</button>
        </div>
        <p className="muted small-text">An automatic backup is created every day (last 7 are kept). These are stored in the same database, so also download the file (step 1) to be fully safe.</p>
        {loading ? <Loading /> : error ? <Alert type="error">{error}</Alert> : (
          <Table rows={data} empty="No backups yet" cols={[
            { h: 'Date', r: (b) => fmt(b.created_at) },
            { h: 'Type', r: (b) => <Badge tone={b.kind === 'auto' ? 'blue' : b.kind === 'manual' ? 'green' : 'amber'}>{b.kind}</Badge> },
            { h: 'Size', r: (b) => size(b.size) },
            { h: 'By', r: (b) => b.created_by_name || 'system' },
            { h: '', r: (b) => (
              <div className="row gap">
                <button className="btn small ghost" onClick={() => downloadBlobFrom(`/admin/backup/${b.id}/download`, `upms-snapshot-${b.id}.json.gz`)}>Download</button>
                <button className="btn small" disabled={busy} onClick={() => restoreSnapshot(b)}>Restore</button>
                <button className="btn small danger" disabled={busy} onClick={() => del(b)}>×</button>
              </div>) },
          ]} />
        )}
      </div>
    </div>
  );
}
