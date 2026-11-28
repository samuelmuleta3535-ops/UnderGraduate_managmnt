import { useState } from 'react';
import api, { errMsg, useFetch } from '../../api.js';
import { Alert, Badge, Credentials, Field, ImportPanel, Loading, Modal, Table } from '../../components/ui.jsx';

const ROLES = ['admin', 'coordinator', 'advisor', 'examiner', 'student'];

export default function Users() {
  const [role, setRole] = useState('');
  const [q, setQ] = useState('');
  const { data, loading, error, reload } = useFetch(`/admin/users?role=${role}&q=${encodeURIComponent(q)}`);
  const reqs = useFetch('/admin/password-requests');
  const [showAdd, setShowAdd] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [form, setForm] = useState({ user_code: '', full_name: '', email: '', role: 'student' });
  const [created, setCreated] = useState([]);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  const add = async (e) => {
    e.preventDefault(); setErr('');
    try {
      const { data: u } = await api.post('/admin/users', form);
      setCreated([{ user_code: u.user_code, full_name: u.full_name, role: u.role, password: u.password }]);
      setShowAdd(false); setForm({ user_code: '', full_name: '', email: '', role: 'student' }); reload();
    } catch (x) { setErr(errMsg(x)); }
  };

  const del = async (u) => {
    if (!confirm(`Delete ${u.full_name}? The account will be moved to the Archive (backup).`)) return;
    try { await api.delete(`/admin/users/${u.id}`); setMsg(`${u.full_name} moved to archive`); reload(); } catch (x) { setErr(errMsg(x)); }
  };

  const reset = async (u) => {
    if (!confirm(`Generate a new 4-digit password for ${u.full_name}?`)) return;
    try {
      const { data: r } = await api.post(`/admin/users/${u.id}/reset-password`);
      setCreated([{ user_code: u.user_code, full_name: u.full_name, role: u.role, password: r.password }]);
      reqs.reload();
    } catch (x) { setErr(errMsg(x)); }
  };

  return (
    <div>
      <div className="row between wrap">
        <h2>Users</h2>
        <div className="row gap">
          <button className="btn" onClick={() => setShowAdd(true)}>+ Add user</button>
          <button className="btn ghost" onClick={() => setShowImport(!showImport)}>Import Excel</button>
        </div>
      </div>
      <Alert type="error" onClose={() => setErr('')}>{err}</Alert>
      <Alert type="success" onClose={() => setMsg('')}>{msg}</Alert>
      <Credentials items={created} onClose={() => setCreated([])} />
      {reqs.data?.length > 0 && (
        <div className="card highlight">
          <h4>🔑 Password reset requests ({reqs.data.length})</h4>
          {reqs.data.map((r) => (
            <div className="item row between wrap" key={r.id}>
              <div><b>{r.full_name}</b> <span className="muted">({r.user_code} · {r.role})</span></div>
              <button className="btn small" onClick={() => reset({ id: r.user_id, user_code: r.user_code, full_name: r.full_name, role: r.role })}>Generate new password</button>
            </div>
          ))}
        </div>
      )}
      {showImport && <ImportPanel endpoint="/admin/users/import" template="users" hint="Columns: user_code, full_name, email, role (admin / coordinator / advisor / examiner / student). A 4-digit password is generated automatically for every new user." onDone={(d) => { reload(); if (d.created.length) setCreated(d.created); }} />}

      <div className="card">
        <div className="row gap wrap">
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="">All roles</option>
            {ROLES.map((r) => <option key={r}>{r}</option>)}
          </select>
          <input placeholder="Search name or code…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        {loading ? <Loading /> : error ? <Alert type="error">{error}</Alert> : (
          <Table rows={data} cols={[
            { h: 'Code', r: (u) => <span className="mono">{u.user_code}</span> },
            { h: 'Name', r: (u) => u.full_name },
            { h: 'Email', r: (u) => u.email || '—' },
            { h: 'Role', r: (u) => <Badge tone="blue">{u.role}</Badge> },
            { h: 'Actions', r: (u) => (
              <div className="row gap">
                <button className="btn small ghost" onClick={() => reset(u)}>Reset password</button>
                <button className="btn small danger" onClick={() => del(u)}>Delete</button>
              </div>) },
          ]} />
        )}
      </div>

      {showAdd && (
        <Modal title="Add user" onClose={() => setShowAdd(false)}>
          <form onSubmit={add}>
            <Field label="User code (login ID)"><input value={form.user_code} onChange={(e) => setForm({ ...form, user_code: e.target.value })} required /></Field>
            <Field label="Full name"><input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required /></Field>
            <Field label="Email (optional)"><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
            <Field label="Role"><select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select></Field>
            <p className="muted small-text">A 4-digit password will be generated automatically.</p>
            <button className="btn">Create</button>
          </form>
        </Modal>
      )}
    </div>
  );
}
