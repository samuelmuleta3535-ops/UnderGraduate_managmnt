import { Link } from 'react-router-dom';
import { useFetch } from '../../api.js';
import { Alert, Loading, StatusBadge, Table } from '../../components/ui.jsx';

export default function MyStudents() {
  const { data, loading, error } = useFetch('/advisor/projects');
  return (
    <div>
      <h2>My Students</h2>
      <div className="card">
        {loading ? <Loading /> : error ? <Alert type="error">{error}</Alert> : (
          <Table rows={data} empty="No students assigned to you yet" cols={[
            { h: 'Student', r: (p) => (p.student_name ? `${p.student_name} (${p.student_code})` : '—') },
            { h: 'Project title', r: (p) => <b>{p.title}</b> },
            { h: 'Reports', r: (p) => p.report_count },
            { h: 'Progress', r: (p) => (p.percent != null ? <div className="bar"><div style={{ width: `${p.percent}%` }} /><span>{p.percent}%</span></div> : '—') },
            { h: 'Status', r: (p) => <StatusBadge s={p.status} /> },
            { h: '', r: (p) => <Link className="btn small" to={`/advisor/students/${p.id}`}>Open</Link> },
          ]} />
        )}
      </div>
    </div>
  );
}
