import { useRef, useState } from 'react';
import { downloadAttachment, errMsg, fmt } from '../api.js';
import { Alert, Badge } from './ui.jsx';

export function Linkified({ text = '' }) {
  return text.split(/(https?:\/\/[^\s]+)/g).map((p, i) =>
    /^https?:\/\//.test(p) ? <a key={i} href={p} target="_blank" rel="noreferrer">{p}</a> : p
  );
}

const kb = (n) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

export function Attachments({ items }) {
  if (!items?.length) return null;
  return (
    <div className="files">
      {items.map((a) => (
        <button key={a.id} type="button" className="file" onClick={() => downloadAttachment(a.id, a.filename)}>
          📎 {a.filename} <span className="muted">({kb(a.size)})</span>
        </button>
      ))}
    </div>
  );
}

export function Thread({ progress, empty = 'No messages yet.' }) {
  if (!progress?.length) return <p className="muted">{empty}</p>;
  return (
    <div className="thread">
      {progress.map((m) => (
        <div key={m.id} className={`msg ${m.kind}`}>
          <div className="row between wrap">
            <b>{m.author_name} <Badge tone={m.kind === 'report' ? 'amber' : 'blue'}>{m.kind === 'report' ? 'student' : 'advisor'}</Badge></b>
            <span className="muted small-text">{fmt(m.created_at)}</span>
          </div>
          {m.content && <div className="pre"><Linkified text={m.content} /></div>}
          <Attachments items={m.attachments} />
          {m.percent != null && <div className="bar"><div style={{ width: `${m.percent}%` }} /><span>{m.percent}%</span></div>}
        </div>
      ))}
    </div>
  );
}

/** message box: text (links allowed) + up to 3 files (4 MB each) */
export function Composer({ onSend, placeholder = 'Write a message… (you can paste links)', showPercent = false, button = 'Send' }) {
  const [text, setText] = useState('');
  const [percent, setPercent] = useState('');
  const [files, setFiles] = useState([]);
  const [key, setKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const ref = useRef(null);

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim() && !files.length) return;
    setBusy(true); setErr('');
    try {
      const fd = new FormData();
      fd.append('content', text);
      if (showPercent && percent !== '') fd.append('percent', percent);
      files.forEach((f) => fd.append('files', f));
      await onSend(fd);
      setText(''); setPercent(''); setFiles([]); setKey((k) => k + 1);
    } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  };

  return (
    <form onSubmit={send} className="composer">
      <Alert type="error" onClose={() => setErr('')}>{err}</Alert>
      <textarea rows="3" placeholder={placeholder} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="row between wrap gap mt">
        <div className="row gap wrap">
          <input key={key} ref={ref} type="file" multiple hidden onChange={(e) => setFiles(Array.from(e.target.files).slice(0, 3))} />
          <button type="button" className="btn small ghost" onClick={() => ref.current.click()}>📎 Attach files</button>
          {files.map((f) => <span key={f.name} className="badge">{f.name}</span>)}
          {showPercent && <input type="number" min="0" max="100" placeholder="% done" style={{ width: 90 }} value={percent} onChange={(e) => setPercent(e.target.value)} />}
        </div>
        <button className="btn" disabled={busy || (!text.trim() && !files.length)}>{busy ? 'Sending…' : button}</button>
      </div>
      <div className="muted small-text">Up to 3 files, 4 MB each.</div>
    </form>
  );
}
