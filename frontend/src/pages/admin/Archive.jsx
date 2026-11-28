import { useState } from 'react';
import api, { errMsg, fmt, useFetch } from '../../api.js';
import { Alert, Badge, Credentials, Loading, Table } from '../../components/ui.jsx';

export default function Archive() {
  const { data, loading, error, reload } = useFetch('/admin/archive');
  const [err, setErr] = useState('');
  const [created, setCreated] = useState([]);

  const restore = async (u) => {
    if (!confirm(`Restore ${u.full_name}? A new 4-digit password will be generated.`)) return;
    try {
      const { data: r } = await api.post(`/admin/archive/${u.id}/restore`);
      setCreated([{ user_code: r.user_code, full_name: r.full_name, role: u.role, password: r.password }]);
      reload();
    } catch (x) { setErr(errMsg(x)); }
  };

  return (
    <div>
      <h2>Archive (deleted users backup)</h2>
      <p className="muted">Deleted users are never lost. They are stored here and can be restored.</p>
      <Alert type="error" onClose={() => setErr('')}>{err}</Alert>
      <Credentials items={created} onClose={() => setCreated([])} />
      <div className="card">
        {loading ? <Loading /> : error ? <Alert type="error">{error}</Alert> : (
          <Table rows={data} empty="Archive is empty" cols={[
            { h: 'Code', r: (u) => <span className="mono">{u.user_code}</span> },
            { h: 'Name', r: (u) => u.full_name },
            { h: 'Role', r: (u) => <Badge tone="blue">{u.role}</Badge> },
            { h: 'Deleted at', r: (u) => fmt(u.deleted_at) },
            { h: 'Deleted by', r: (u) => u.deleted_by_name || '—' },
            { h: 'Status', r: (u) => (u.restored ? <Badge tone="green">restored</Badge> : <Badge tone="red">archived</Badge>) },
            { h: '', r: (u) => !u.restored && <button className="btn small" onClick={() => restore(u)}>Restore</button> },
          ]} />
        )}
      </div>
    </div>
  );
}
