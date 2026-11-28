import { useState } from 'react';
import api, { downloadCSV, downloadTemplate, errMsg } from '../api.js';

export const Alert = ({ type = 'info', children, onClose }) =>
  children ? (
    <div className={`alert ${type}`}>
      <span>{children}</span>
      {onClose && <button className="x" onClick={onClose}>×</button>}
    </div>
  ) : null;

export const Loading = () => <div className="muted pad">Loading…</div>;

export function Modal({ title, onClose, children, wide }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className={`modal ${wide ? 'wide' : ''}`} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="x" onClick={onClose}>×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export const Badge = ({ children, tone = 'gray' }) => <span className={`badge ${tone}`}>{children}</span>;

const STATUS_TONE = { unassigned: 'gray', assigned: 'blue', in_progress: 'amber', submitted: 'purple', evaluated: 'teal', released: 'green' };
export const StatusBadge = ({ s }) => <Badge tone={STATUS_TONE[s] || 'gray'}>{String(s).replace('_', ' ')}</Badge>;

export const Field = ({ label, children }) => (
  <label className="field">
    <span>{label}</span>
    {children}
  </label>
);

export function Table({ cols, rows, empty = 'No data' }) {
  if (!rows?.length) return <div className="muted pad">{empty}</div>;
  return (
    <div className="table-wrap">
      <table>
        <thead><tr>{cols.map((c) => <th key={c.h}>{c.h}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id ?? i}>{cols.map((c) => <td key={c.h}>{c.r(r)}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** shows newly generated accounts with their 4 digit passwords + CSV download */
export function Credentials({ items, onClose }) {
  if (!items?.length) return null;
  return (
    <div className="card highlight">
      <div className="row between">
        <h4>New accounts – give these passwords to the users (shown only once!)</h4>
        <div className="row gap">
          <button className="btn small" onClick={() => downloadCSV('new_accounts.csv', items)}>Download CSV</button>
          <button className="btn small ghost" onClick={onClose}>Hide</button>
        </div>
      </div>
      <Table cols={[{ h: 'User code', r: (x) => x.user_code }, { h: 'Name', r: (x) => x.full_name }, { h: 'Role', r: (x) => x.role || '—' }, { h: 'Password', r: (x) => <b className="mono">{x.password}</b> }]} rows={items} />
    </div>
  );
}

/** Excel import box: endpoint receives multipart "file" */
export function ImportPanel({ endpoint, template, hint, onDone }) {
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [result, setResult] = useState(null);

  const upload = async () => {
    if (!file) return;
    setBusy(true); setErr(''); setResult(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const { data } = await api.post(endpoint, fd);
      setResult(data);
      setFile(null);
      onDone?.(data);
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card">
      <h4>Import from Excel</h4>
      <p className="muted small-text">{hint}</p>
      <div className="row gap wrap">
        <input type="file" accept=".xlsx,.xls,.csv" onChange={(e) => setFile(e.target.files[0] || null)} />
        <button className="btn" disabled={!file || busy} onClick={upload}>{busy ? 'Importing…' : 'Import'}</button>
        <button className="btn ghost" onClick={() => downloadTemplate(template)}>Download template</button>
      </div>
      <Alert type="error" onClose={() => setErr('')}>{err}</Alert>
      {result && (
        <div className="mt">
          <Alert type="success">Imported: {result.created.length} • Skipped: {result.skipped.length}</Alert>
          {result.skipped.length > 0 && (
            <ul className="small-text">
              {result.skipped.slice(0, 20).map((s, i) => <li key={i}>Line {s.line}{s.user_code ? ` (${s.user_code})` : s.title ? ` (${s.title})` : ''}: {s.reason}</li>)}
            </ul>
          )}
          {result.created[0]?.password && <Credentials items={result.created} onClose={() => setResult(null)} />}
        </div>
      )}
    </div>
  );
}
