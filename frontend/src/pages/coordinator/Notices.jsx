import { useRef, useState } from 'react';
import api, { errMsg, fmt, useFetch } from '../../api.js';
import { Alert, Badge, Field, Modal } from '../../components/ui.jsx';
import { Attachments, Linkified } from '../../components/Thread.jsx';

const AUD = ['all', 'student', 'advisor', 'examiner'];

export default function Notices() {
  const dl = useFetch('/common/deadlines');
  const gl = useFetch('/common/instructions');
  const [modal, setModal] = useState(null); // 'guideline' | 'deadline'
  const [g, setG] = useState({ title: '', body: '', audience: 'all' });
  const [files, setFiles] = useState([]);
  const [fkey, setFkey] = useState(0);
  const [d, setD] = useState({ title: '', description: '', due_date: '', audience: 'all' });
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const fileRef = useRef(null);

  const addG = async (e) => {
    e.preventDefault(); setErr('');
    try {
      const fd = new FormData();
      fd.append('title', g.title); fd.append('body', g.body); fd.append('audience', g.audience);
      files.forEach((f) => fd.append('files', f));
      await api.post('/coordinator/instructions', fd);
      setG({ title: '', body: '', audience: 'all' }); setFiles([]); setFkey((k) => k + 1); setModal(null); setMsg('Guideline published'); gl.reload();
    } catch (x) { setErr(errMsg(x)); }
  };
  const addD = async (e) => {
    e.preventDefault(); setErr('');
    try { await api.post('/coordinator/deadlines', d); setD({ title: '', description: '', due_date: '', audience: 'all' }); setModal(null); setMsg('Deadline added'); dl.reload(); } catch (x) { setErr(errMsg(x)); }
  };
  const delG = async (id) => { if (confirm('Delete this guideline?')) { await api.delete(`/coordinator/instructions/${id}`); gl.reload(); } };
  const delD = async (id) => { if (confirm('Delete this deadline?')) { await api.delete(`/coordinator/deadlines/${id}`); dl.reload(); } };

  return (
    <div>
      <div className="row between wrap">
        <h2>Guidelines</h2>
        <div className="row gap">
          <button className="btn" onClick={() => setModal('guideline')}>+ New guideline</button>
          <button className="btn ghost" onClick={() => setModal('deadline')}>+ New deadline</button>
        </div>
      </div>
      <Alert type="success" onClose={() => setMsg('')}>{msg}</Alert>
      <Alert type="error" onClose={() => setErr('')}>{err}</Alert>

      <div className="grid2">
        <section className="card">
          <h4>📌 Guidelines</h4>
          {(gl.data || []).map((x) => (
            <div className="item row between" key={x.id}>
              <div>
                {x.title && <b>{x.title} </b>}<Badge>{x.audience}</Badge>
                {x.body && <div className="pre small-text"><Linkified text={x.body} /></div>}
                <Attachments items={x.attachments} />
                <div className="muted small-text">{fmt(x.created_at)}</div>
              </div>
              <button className="btn small danger" onClick={() => delG(x.id)}>Delete</button>
            </div>
          ))}
          {!gl.data?.length && <p className="muted">No guidelines yet.</p>}
        </section>
        <section className="card">
          <h4>📅 Deadlines</h4>
          {(dl.data || []).map((x) => (
            <div className="item row between" key={x.id}>
              <div><b>{x.title}</b> <Badge>{x.audience}</Badge><div className="muted small-text">{fmt(x.due_date)}</div>{x.description && <div className="small-text">{x.description}</div>}</div>
              <button className="btn small danger" onClick={() => delD(x.id)}>Delete</button>
            </div>
          ))}
          {!dl.data?.length && <p className="muted">No deadlines yet.</p>}
        </section>
      </div>

      {modal === 'guideline' && (
        <Modal title="New guideline" onClose={() => setModal(null)}>
          <form onSubmit={addG}>
            <Field label="Title (optional)"><input value={g.title} onChange={(e) => setG({ ...g, title: e.target.value })} /></Field>
            <Field label="Message / guideline (links allowed)"><textarea rows="4" value={g.body} onChange={(e) => setG({ ...g, body: e.target.value })} /></Field>
            <div className="field">
              <span>Files (optional, up to 3, 4 MB each)</span>
              <input key={fkey} ref={fileRef} type="file" multiple onChange={(e) => setFiles(Array.from(e.target.files).slice(0, 3))} />
            </div>
            <Field label="For"><select value={g.audience} onChange={(e) => setG({ ...g, audience: e.target.value })}>{AUD.map((a) => <option key={a}>{a}</option>)}</select></Field>
            <button className="btn" disabled={!g.body.trim() && !files.length}>Publish</button>
          </form>
        </Modal>
      )}
      {modal === 'deadline' && (
        <Modal title="New deadline" onClose={() => setModal(null)}>
          <form onSubmit={addD}>
            <Field label="Title"><input value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} required /></Field>
            <Field label="Description (optional)"><textarea rows="2" value={d.description} onChange={(e) => setD({ ...d, description: e.target.value })} /></Field>
            <Field label="Due date"><input type="datetime-local" value={d.due_date} onChange={(e) => setD({ ...d, due_date: e.target.value })} required /></Field>
            <Field label="For"><select value={d.audience} onChange={(e) => setD({ ...d, audience: e.target.value })}>{AUD.map((a) => <option key={a}>{a}</option>)}</select></Field>
            <button className="btn">Add deadline</button>
          </form>
        </Modal>
      )}
    </div>
  );
}
