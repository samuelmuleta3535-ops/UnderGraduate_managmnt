import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { errMsg, fmt, useFetch } from '../../api.js';
import { Alert, Badge, Field, Loading, StatusBadge } from '../../components/ui.jsx';
import { Thread } from '../../components/Thread.jsx';

export default function Evaluate() {
  const { id } = useParams();
  const nav = useNavigate();
  const { data, loading, error, reload } = useFetch(`/examiner/projects/${id}`);
  const [f, setF] = useState({ score_document: 0, score_implementation: 0, score_defense: 0, decision: 'pending', comments: '' });
  const [question, setQuestion] = useState('');
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    const e = data?.evaluation;
    if (e) setF({ score_document: e.score_document, score_implementation: e.score_implementation, score_defense: e.score_defense, decision: e.decision, comments: e.comments || '' });
  }, [data]);

  if (loading && !data) return <Loading />;
  if (error) return <div><Link to="/examiner/projects">← Projects</Link><Alert type="error">{error}</Alert></div>;
  const { project, progress, questions } = data;
  const total = Number(f.score_document || 0) + Number(f.score_implementation || 0) + Number(f.score_defense || 0);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const save = async (submit) => {
    setErr(''); setMsg('');
    if (submit && !confirm('Submit the result to the coordinator? You will not be able to see or edit it again.')) return;
    try {
      const { data: r } = await api.put(`/examiner/projects/${id}/evaluation`, { ...f, submit });
      if (r.submitted) { nav('/examiner/projects'); return; }
      setMsg(`${r.message} (total ${r.total}, grade ${r.grade})`); reload();
    } catch (x) { setErr(errMsg(x)); }
  };

  const ask = async (e) => {
    e.preventDefault(); setErr(''); setMsg('');
    try { const { data: r } = await api.post(`/examiner/projects/${id}/questions`, { question }); setMsg(r.message); setQuestion(''); reload(); } catch (x) { setErr(errMsg(x)); }
  };
  const delQ = async (qid) => { if (confirm('Delete this question?')) { await api.delete(`/examiner/questions/${qid}`); reload(); } };

  return (
    <div>
      <Link to="/examiner/projects">← Projects</Link>
      <h2>{project.title}</h2>
      <div className="card">
        <div className="row between wrap"><div><b>{project.student_name}</b> ({project.student_code}) · Advisor: {project.advisor_name || '—'}</div><StatusBadge s={project.status} /></div>
        {project.description && <p className="pre">{project.description}</p>}
        {project.final_link
          ? <p>Final project: <a href={project.final_link} target="_blank" rel="noreferrer">{project.final_link}</a> <span className="muted small-text">({fmt(project.submitted_at)})</span>{project.final_note && <span className="pre"><br />Note: {project.final_note}</span>}</p>
          : <Alert type="warn">The student has not submitted the final project yet.</Alert>}
      </div>
      <Alert type="success" onClose={() => setMsg('')}>{msg}</Alert>
      <Alert type="error" onClose={() => setErr('')}>{err}</Alert>

      <div className="grid2">
        <section>
          <div className="card">
            <h4>❓ Defense questions for the student</h4>
            {!questions.length && <p className="muted">No questions sent yet.</p>}
            {questions.map((q) => (
              <div className="qa" key={q.id}>
                <div className="row between"><div className="q">Q: {q.question}</div><button className="btn small danger" onClick={() => delQ(q.id)}>×</button></div>
                <div className="muted small-text">Sent {fmt(q.created_at)}</div>
                {q.answer
                  ? <div className="a pre"><b>Answer</b> <span className="muted small-text">({fmt(q.answered_at)})</span><br />{q.answer}</div>
                  : <Badge tone="amber">waiting for answer</Badge>}
              </div>
            ))}
            <form onSubmit={ask} className="mt">
              <Field label="New defense question (based on this project)"><textarea rows="3" value={question} onChange={(e) => setQuestion(e.target.value)} required /></Field>
              <button className="btn">Send to student</button>
            </form>
          </div>
          <div className="card">
            <h4>Progress history (read only)</h4>
            <Thread progress={progress} />
          </div>
        </section>

        <section className="card">
          <h4>Evaluation</h4>
          <div className="grid3">
            <Field label="Documentation (0-30)"><input type="number" min="0" max="30" step="0.5" value={f.score_document} onChange={set('score_document')} /></Field>
            <Field label="Implementation (0-40)"><input type="number" min="0" max="40" step="0.5" value={f.score_implementation} onChange={set('score_implementation')} /></Field>
            <Field label="Defense (0-30)"><input type="number" min="0" max="30" step="0.5" value={f.score_defense} onChange={set('score_defense')} /></Field>
          </div>
          <p>Total: <b>{total}/100</b></p>
          <Field label="Decision">
            <select value={f.decision} onChange={set('decision')}>
              <option value="pending">— select —</option><option value="approve">Approve</option><option value="reject">Reject</option>
            </select>
          </Field>
          <Field label="Comments (goes to coordinator)"><textarea rows="3" value={f.comments} onChange={set('comments')} /></Field>
          <div className="row gap">
            <button className="btn ghost" onClick={() => save(false)}>Save draft</button>
            <button className="btn" onClick={() => save(true)}>Submit to coordinator</button>
          </div>
          <p className="muted small-text mt">After submitting, the result is sent to the coordinator and is no longer visible to you.</p>
        </section>
      </div>
    </div>
  );
}
