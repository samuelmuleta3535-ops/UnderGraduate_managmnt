import { Link } from 'react-router-dom';
import { useFetch } from '../../api.js';
import { Alert, Badge, Loading, StatusBadge, Table } from '../../components/ui.jsx';

export default function ExaminerProjects() {
  const { data, loading, error } = useFetch('/examiner/projects');
  return (
    <div>
      <h2>Projects to Evaluate</h2>
      <div className="card">
        {loading ? <Loading /> : error ? <Alert type="error">{error}</Alert> : (
          <>
            <Table rows={data.projects} empty="No open projects assigned to you" cols={[
              { h: 'Student', r: (p) => (p.student_name ? `${p.student_name} (${p.student_code})` : '—') },
              { h: 'Project title', r: (p) => <b>{p.title}</b> },
              { h: 'Final submitted', r: (p) => (p.submitted_at ? <Badge tone="green">yes</Badge> : <Badge tone="gray">not yet</Badge>) },
              { h: 'Status', r: (p) => <StatusBadge s={p.status} /> },
              { h: '', r: (p) => <Link className="btn small" to={`/examiner/projects/${p.id}`}>Open</Link> },
            ]} />
            {data.submitted_count > 0 && <p className="muted small-text mt">{data.submitted_count} result(s) already submitted to the coordinator are no longer shown here.</p>}
          </>
        )}
      </div>
    </div>
  );
}
