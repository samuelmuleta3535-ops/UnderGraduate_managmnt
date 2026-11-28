import { useState } from 'react';
import api, { errMsg, fmt, useFetch } from '../../api.js';
import { Alert, Badge, Loading, Modal, Table } from '../../components/ui.jsx';

export default function Results() {
  const { data, loading, error, reload } = useFetch('/coordinator/results');
  const [sel, setSel] = useState(null);
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  const act = async (kind) => {
    setErr('');
    try {
      const { data: r } = await api.put(`/coordinator/results/${sel.project_id}/${kind}`, { coordinator_note: note });
      setMsg(r.message); setSel(null); setNote(''); reload();
    } catch (x) { setErr(errMsg(x)); }
  };

  return (
    <div>
      <h2>Results from examiners</h2>
      <p className="muted">Review the results sent by examiners, then release them to students (or return to the examiner for correction).</p>
      <Alert type="error" onClose={() => setErr('')}>{err}</Alert>
      <Alert type="success" onClose={() => setMsg('')}>{msg}</Alert>
      <div className="card">
        {loading ? <Loading /> : error ? <Alert type="error">{error}</Alert> : (
          <Table rows={data} empty="No results submitted yet" cols={[
            { h: 'Student', r: (e) => `${e.student_name || '—'} (${e.student_code || ''})` },
            { h: 'Project', r: (e) => e.title },
            { h: 'Examiner', r: (e) => e.examiner_name || '—' },
            { h: 'Total', r: (e) => <b>{e.total}/100</b> },
            { h: 'Grade', r: (e) => <Badge tone="blue">{e.grade}</Badge> },
            { h: 'Decision', r: (e) => <Badge tone={e.decision === 'approve' ? 'green' : 'red'}>{e.decision}</Badge> },
            { h: 'Status', r: (e) => (e.released ? <Badge tone="green">released</Badge> : <Badge tone="amber">waiting review</Badge>) },
            { h: '', r: (e) => <button className="btn small ghost" onClick={() => { setSel(e); setNote(e.coordinator_note || ''); }}>Open</button> },
          ]} />
        )}
      </div>

      {sel && (
        <Modal title={`Result – ${sel.student_name}`} onClose={() => setSel(null)} wide>
          <p><b>{sel.title}</b></p>
          <p className="muted small-text">Advisor: {sel.advisor_name || '—'} · Examiner: {sel.examiner_name || '—'} · Submitted: {fmt(sel.submitted_at)}</p>
          <div className="stats">
            <div className="stat"><div className="n">{sel.score_document}/30</div><div className="muted">Documentation</div></div>
            <div className="stat"><div className="n">{sel.score_implementation}/40</div><div className="muted">Implementation</div></div>
            <div className="stat"><div className="n">{sel.score_defense}/30</div><div className="muted">Defense</div></div>
            <div className="stat"><div className="n">{sel.total} ({sel.grade})</div><div className="muted">Total</div></div>
          </div>
          {sel.questions?.length > 0 && (
            <>
              <h4>Defense questions & answers</h4>
              {sel.questions.map((q) => (
                <div className="qa" key={q.id}>
                  <div className="q">Q: {q.question}</div>
                  <div className="a pre">{q.answer ? `A: ${q.answer}` : <span className="muted">No answer from student</span>}</div>
                </div>
              ))}
            </>
          )}
          {sel.comments && <><h4>Examiner comments</h4><div className="pre">{sel.comments}</div></>}
          {!sel.released ? (
            <>
              <h4>Coordinator note (optional, visible to student)</h4>
              <textarea rows="2" value={note} onChange={(e) => setNote(e.target.value)} />
              <div className="row gap mt">
                <button className="btn" onClick={() => act('release')}>Release to student</button>
                <button className="btn danger" onClick={() => act('return')}>Return to examiner</button>
              </div>
            </>
          ) : <Alert type="success">Released on {fmt(sel.released_at)}</Alert>}
        </Modal>
      )}
    </div>
  );
}
