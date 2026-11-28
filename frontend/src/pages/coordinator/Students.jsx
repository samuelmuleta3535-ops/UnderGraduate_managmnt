import { useState } from 'react';
import api, { errMsg, useFetch } from '../../api.js';
import { Alert, Badge, Credentials, Field, ImportPanel, Loading, Modal, Table } from '../../components/ui.jsx';

export default function Students() {
  const { data, loading, error, reload } = useFetch('/coordinator/people');
  const [show, setShow] = useState(false);
  const [f, setF] = useState({ user_code: '', full_name: '', email: '' });
  const [created, setCreated] = useState([]);
  const [err, setErr] = useState('');

  const add = async (e) => {
    e.preventDefault(); setErr('');
    try {
      const { data: u } = await api.post('/coordinator/students', f);
      setCreated([{ user_code: u.user_code, full_name: u.full_name, role: 'student', password: u.password }]);
      setShow(false); setF({ user_code: '', full_name: '', email: '' }); reload();
    } catch (x) { setErr(errMsg(x)); }
  };

  return (
    <div>
      <div className="row between wrap">
        <h2>Students</h2>
        <button className="btn" onClick={() => setShow(true)}>+ Add student</button>
      </div>
      <Alert type="error" onClose={() => setErr('')}>{err}</Alert>
      <Credentials items={created} onClose={() => setCreated([])} />
      <ImportPanel endpoint="/coordinator/students/import" template="students" hint="Import new students. Columns: user_code, full_name, email. A 4-digit password is generated for each student." onDone={(d) => { reload(); if (d.created.length) setCreated(d.created); }} />
      <div className="card">
        {loading ? <Loading /> : error ? <Alert type="error">{error}</Alert> : (
          <Table rows={data.students} cols={[
            { h: 'Code', r: (u) => <span className="mono">{u.user_code}</span> },
            { h: 'Name', r: (u) => u.full_name },
            { h: 'Email', r: (u) => u.email || '—' },
            { h: 'Project', r: (u) => (u.has_project ? <Badge tone="green">assigned</Badge> : <Badge tone="amber">no project</Badge>) },
          ]} />
        )}
      </div>
      {show && (
        <Modal title="Add student" onClose={() => setShow(false)}>
          <form onSubmit={add}>
            <Field label="Student ID (user code)"><input value={f.user_code} onChange={(e) => setF({ ...f, user_code: e.target.value })} required /></Field>
            <Field label="Full name"><input value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} required /></Field>
            <Field label="Email (optional)"><input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
            <button className="btn">Create</button>
          </form>
        </Modal>
      )}
    </div>
  );
}
