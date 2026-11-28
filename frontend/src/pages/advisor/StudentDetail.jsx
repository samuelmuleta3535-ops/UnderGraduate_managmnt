import { Link, useParams } from 'react-router-dom';
import api, { errMsg, fmt, useFetch } from '../../api.js';
import { Alert, Loading, StatusBadge } from '../../components/ui.jsx';
import { Composer, Linkified, Thread } from '../../components/Thread.jsx';
import { useState } from 'react';

export default function StudentDetail() {
  const { id } = useParams();
  const { data, loading, error, reload } = useFetch(`/advisor/projects/${id}`);
  const [err, setErr] = useState('');
  if (loading && !data) return <Loading />;
  if (error) return <Alert type="error">{error}</Alert>;
  const { project, closed, progress, deadlines } = data;
  const next = deadlines.find((d) => new Date(d.due_date.replace(' ', 'T')) >= new Date());

  const clear = async () => {
    if (!confirm('Delete the whole progress & feedback history of this student? This cannot be undone.')) return;
    try { await api.delete(`/advisor/projects/${id}/history`); reload(); } catch (x) { setErr(errMsg(x)); }
  };

  return (
    <div>
      <Link to="/advisor/students">← My students</Link>
      <h2>{project.student_name} <span className="muted" style={{ fontSize: 14 }}>({project.student_code})</span></h2>
      <div className="card">
        <dl className="kv">
          <dt>Student name</dt><dd><b>{project.student_name}</b></dd>
          <dt>Title</dt><dd>{project.title}</dd>
          <dt>Deadline</dt><dd>{closed ? <span className="muted">—</span> : next ? <>{next.title} — <b>{fmt(next.due_date)}</b></> : <span className="muted">No upcoming deadline</span>}</dd>
          <dt>Status</dt><dd><StatusBadge s={project.status} /></dd>
        </dl>
        {project.description && <p className="pre muted">{project.description}</p>}
      </div>
      <Alert type="error" onClose={() => setErr('')}>{err}</Alert>

      <div className="card">
        <h4>Progress & feedback</h4>
        {closed && <Alert type="info">The student received the result. The discussion is closed.</Alert>}
        <Thread progress={progress} />
        {!closed && (
          <Composer button="Send" placeholder="Feedback, direction, guideline or reference link for the student…"
            onSend={async (fd) => { await api.post(`/advisor/projects/${id}/feedback`, fd); reload(); }} />
        )}
      </div>

      {closed && progress.length > 0 && (
        <div className="card">
          <h4>History</h4>
          <p className="muted small-text">Optional: you may delete this history now that the project is finished, or keep it.</p>
          <button className="btn danger small" onClick={clear}>Delete progress & feedback history</button>
        </div>
      )}

      {!closed && (
        <div className="card">
          <h4>Final submission</h4>
          {project.final_link ? (
            <>
              <p><a href={project.final_link} target="_blank" rel="noreferrer">{project.final_link}</a></p>
              <p className="muted small-text">Submitted {fmt(project.submitted_at)}</p>
              {project.final_note && <div className="pre"><Linkified text={project.final_note} /></div>}
            </>
          ) : <p className="muted">The student has not submitted the final project yet.</p>}
        </div>
      )}
    </div>
  );
}
