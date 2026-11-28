import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg, fmt, useFetch } from '../../api.js';
import { Alert, Field, Loading, StatusBadge } from '../../components/ui.jsx';

function QuestionItem({ q, onSaved, setErr, setMsg }) {
  const [a, setA] = useState(q.answer || '');
  const send = async () => {
    setErr(''); setMsg('');
    try { const { data } = await api.put(`/student/questions/${q.id}`, { answer: a }); setMsg(data.message); onSaved(); } catch (x) { setErr(errMsg(x)); }
  };
  return (
    <div className="qa">
      <div className="q">❓ {q.question}</div>
      <div className="muted small-text">Asked {fmt(q.created_at)}</div>
      <textarea rows="3" className="mt" placeholder="Write your answer…" value={a} onChange={(e) => setA(e.target.value)} />
      <div className="row between mt">
        <span className="muted small-text">{q.answered_at ? `Answered ${fmt(q.answered_at)}` : 'Not answered yet'}</span>
        <button className="btn small" disabled={!a.trim()} onClick={send}>{q.answered_at ? 'Update answer' : 'Send answer'}</button>
      </div>
    </div>
  );
}

export default function MyProject() {
  const { data, loading, error, reload } = useFetch('/student/project');
  const [fin, setFin] = useState({ final_link: '', final_note: '' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  if (loading && !data) return <Loading />;
  if (error) return <Alert type="error">{error}</Alert>;
  if (!data.project) return <div><h2>My Project</h2><Alert type="info">No project has been assigned to you yet. Please wait for your coordinator.</Alert></div>;
  const { project, closed, deadlines, questions } = data;
  const now = new Date();
  const upcoming = deadlines.filter((d) => new Date(d.due_date.replace(' ', 'T')) >= now);

  const submitFinal = async (e) => {
    e.preventDefault(); setErr(''); setMsg('');
    if (!confirm('Submit your final project?')) return;
    try { const { data: r } = await api.put('/student/final', fin); setMsg(r.message); reload(); } catch (x) { setErr(errMsg(x)); }
  };

  return (
    <div>
      <h2>My Project</h2>
      <div className="card">
        <dl className="kv">
          <dt>Title</dt><dd><b>{project.title}</b></dd>
          <dt>Advisor</dt><dd>{project.advisor_name || <span className="muted">not assigned yet</span>}</dd>
          {!closed && (
            <>
              <dt>Deadline</dt>
              <dd>
                {upcoming.length
                  ? upcoming.map((d) => <div key={d.id}>{d.title} — <b>{fmt(d.due_date)}</b></div>)
                  : <span className="muted">No upcoming deadline</span>}
              </dd>
            </>
          )}
          <dt>Status</dt><dd><StatusBadge s={project.status} /></dd>
        </dl>
        {closed && <Alert type="success">Your project is completed. See your <Link to="/student/result">Result</Link>.</Alert>}
      </div>
      <Alert type="success" onClose={() => setMsg('')}>{msg}</Alert>
      <Alert type="error" onClose={() => setErr('')}>{err}</Alert>

      {!closed && questions.length > 0 && (
        <div className="card">
          <h4>Defense questions from your examiner</h4>
          {questions.map((q) => <QuestionItem key={q.id} q={q} onSaved={reload} setErr={setErr} setMsg={setMsg} />)}
        </div>
      )}

      {!closed && !['evaluated'].includes(project.status) && (
        <form className="card narrow" onSubmit={submitFinal}>
          <h4>Final submission</h4>
          {project.submitted_at && <Alert type="info">Submitted on {fmt(project.submitted_at)}. You may resubmit before evaluation.</Alert>}
          <Field label="Link to final project (GitHub / Google Drive …)"><input type="url" placeholder="https://" value={fin.final_link} onChange={(e) => setFin({ ...fin, final_link: e.target.value })} required /></Field>
          <Field label="Note (optional)"><textarea rows="2" value={fin.final_note} onChange={(e) => setFin({ ...fin, final_note: e.target.value })} /></Field>
          <button className="btn">Submit final project</button>
        </form>
      )}
    </div>
  );
}
