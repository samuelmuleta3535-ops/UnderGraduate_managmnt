import { fmt, useFetch } from '../../api.js';
import { Alert, Badge, Loading } from '../../components/ui.jsx';

export default function Result() {
  const { data, loading, error } = useFetch('/student/project');
  if (loading && !data) return <Loading />;
  if (error) return <Alert type="error">{error}</Alert>;
  if (!data.project) return <div><h2>Result</h2><Alert type="info">No project assigned yet.</Alert></div>;
  const r = data.result;

  return (
    <div>
      <h2>Result</h2>
      {!r ? (
        <Alert type="info">Your result is not released yet. You will get a notification when it is ready.</Alert>
      ) : (
        <>
          <div className="card result-card">
            <div className="muted">{data.project.title}</div>
            <div className="grade">{r.grade}</div>
            <h3 style={{ margin: '10px 0' }}>{r.total} / 100</h3>
            <Badge tone={r.decision === 'approve' ? 'green' : 'red'}>{r.decision === 'approve' ? 'Accepted' : 'Rejected'}</Badge>
            <p className="muted small-text">Released: {fmt(r.released_at)}</p>
          </div>
          <div className="stats">
            <div className="stat"><div className="n">{r.score_document}/30</div><div className="muted">Documentation</div></div>
            <div className="stat"><div className="n">{r.score_implementation}/40</div><div className="muted">Implementation</div></div>
            <div className="stat"><div className="n">{r.score_defense}/30</div><div className="muted">Defense</div></div>
          </div>
        </>
      )}
    </div>
  );
}
