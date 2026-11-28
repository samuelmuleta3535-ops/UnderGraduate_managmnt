import { useState } from 'react';
import api, { errMsg, useFetch } from '../../api.js';
import { Alert, Field, ImportPanel, Loading, Modal, StatusBadge, Table } from '../../components/ui.jsx';

const empty = { id: null, title: '', description: '', student_id: '', advisor_id: '', examiner_id: '' };

export default function Projects() {
  const projects = useFetch('/coordinator/projects');
  const people = useFetch('/coordinator/people');
  const [form, setForm] = useState(null);
  const [showImport, setShowImport] = useState(false);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  const save = async (e) => {
    e.preventDefault(); setErr('');
    const body = { ...form };
    try {
      if (form.id) await api.put(`/coordinator/projects/${form.id}`, body);
      else await api.post('/coordinator/projects', body);
      setMsg('Saved'); setForm(null); projects.reload(); people.reload();
    } catch (x) { setErr(errMsg(x)); }
  };

  const del = async (p) => {
    if (!confirm(`Delete project "${p.title}" with all its progress?`)) return;
    try { await api.delete(`/coordinator/projects/${p.id}`); projects.reload(); people.reload(); } catch (x) { setErr(errMsg(x)); }
  };

  const edit = (p) => setForm({ id: p.id, title: p.title, description: p.description || '', student_id: p.student_id || '', advisor_id: p.advisor_id || '', examiner_id: p.examiner_id || '' });
  const P = people.data || { students: [], advisors: [], examiners: [] };

  return (
    <div>
      <div className="row between wrap">
        <h2>Projects</h2>
        <div className="row gap">
          <button className="btn" onClick={() => setForm({ ...empty })}>+ New project</button>
          <button className="btn ghost" onClick={() => setShowImport(!showImport)}>Import titles (Excel)</button>
        </div>
      </div>
      <Alert type="error" onClose={() => setErr('')}>{err}</Alert>
      <Alert type="success" onClose={() => setMsg('')}>{msg}</Alert>
      {showImport && <ImportPanel endpoint="/coordinator/projects/import" template="projects" hint="Columns: title, description, student_code, advisor_code, examiner_code. The last three are optional – you can assign later." onDone={() => { projects.reload(); people.reload(); }} />}

      <div className="card">
        {projects.loading ? <Loading /> : projects.error ? <Alert type="error">{projects.error}</Alert> : (
          <Table rows={projects.data} empty="No projects yet" cols={[
            { h: 'Title', r: (p) => <b>{p.title}</b> },
            { h: 'Student', r: (p) => (p.student_name ? `${p.student_name} (${p.student_code})` : '—') },
            { h: 'Advisor', r: (p) => p.advisor_name || '—' },
            { h: 'Examiner', r: (p) => p.examiner_name || '—' },
            { h: 'Progress', r: (p) => (p.percent != null ? `${p.percent}%` : '—') },
            { h: 'Status', r: (p) => <StatusBadge s={p.status} /> },
            { h: '', r: (p) => (
              <div className="row gap">
                <button className="btn small ghost" onClick={() => edit(p)}>Edit / Assign</button>
                <button className="btn small danger" onClick={() => del(p)}>Delete</button>
              </div>) },
          ]} />
        )}
      </div>

      {form && (
        <Modal title={form.id ? 'Edit / assign project' : 'New project'} onClose={() => setForm(null)}>
          <form onSubmit={save}>
            <Field label="Project title"><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></Field>
            <Field label="Description (optional)"><textarea rows="3" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
            <Field label="Student (optional)">
              <select value={form.student_id} onChange={(e) => setForm({ ...form, student_id: e.target.value })}>
                <option value="">— not assigned —</option>
                {P.students.filter((s) => !s.has_project || Number(s.id) === Number(form.student_id)).map((s) => <option key={s.id} value={s.id}>{s.full_name} ({s.user_code})</option>)}
              </select>
            </Field>
            <Field label="Advisor (optional)">
              <select value={form.advisor_id} onChange={(e) => setForm({ ...form, advisor_id: e.target.value })}>
                <option value="">— not assigned —</option>
                {P.advisors.map((s) => <option key={s.id} value={s.id}>{s.full_name} ({s.user_code})</option>)}
              </select>
            </Field>
            <Field label="Examiner (optional – can be assigned later)">
              <select value={form.examiner_id} onChange={(e) => setForm({ ...form, examiner_id: e.target.value })}>
                <option value="">— not assigned —</option>
                {P.examiners.map((s) => <option key={s.id} value={s.id}>{s.full_name} ({s.user_code})</option>)}
              </select>
            </Field>
            <button className="btn">Save</button>
          </form>
        </Modal>
      )}
    </div>
  );
}
