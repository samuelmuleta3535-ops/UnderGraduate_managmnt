import { useAuth } from '../context/AuthContext.jsx';
import { useFetch, fmt } from '../api.js';
import { Attachments, Linkified } from '../components/Thread.jsx';
import { Alert, Badge, Loading } from '../components/ui.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const dl = useFetch('/common/deadlines');
  const ins = useFetch('/common/instructions');
  const stats = useFetch(user.role === 'admin' ? '/admin/stats' : null);

  return (
    <div>
      <h2>Welcome, {user.full_name}</h2>
      {user.must_change_password && <Alert type="warn">Please change your system generated password in “My Account”.</Alert>}

      {user.role === 'admin' && stats.data?.roles && (
        <div className="stats">
          {['coordinator', 'advisor', 'examiner', 'student'].map((r) => (
            <div className="stat" key={r}><div className="n">{stats.data.roles[r] || 0}</div><div className="muted">{r}s</div></div>
          ))}
          <div className="stat"><div className="n">{stats.data.projects}</div><div className="muted">projects</div></div>
          <div className="stat"><div className="n">{stats.data.archived}</div><div className="muted">archived users</div></div>
        </div>
      )}

      <div className="grid2">
        <section className="card">
          <h4>📅 Deadlines</h4>
          {dl.loading ? <Loading /> : !dl.data?.length ? <p className="muted">No deadlines yet.</p> : dl.data.map((d) => {
            const late = new Date(d.due_date.replace(' ', 'T')) < new Date();
            return (
              <div className="item" key={d.id}>
                <div className="row between"><b>{d.title}</b><Badge tone={late ? 'red' : 'green'}>{late ? 'passed' : 'upcoming'}</Badge></div>
                <div className="muted small-text">Due: {fmt(d.due_date)} · for {d.audience}</div>
                {d.description && <div>{d.description}</div>}
              </div>
            );
          })}
        </section>
        <section className="card">
          <h4>📌 Guidelines</h4>
          {ins.loading ? <Loading /> : !ins.data?.length ? <p className="muted">No guidelines yet.</p> : ins.data.map((d) => (
            <div className="item" key={d.id}>
              {d.title && <b>{d.title} </b>}<span className="muted small-text">· for {d.audience} · {fmt(d.created_at)}</span>
              <div className="pre"><Linkified text={d.body} /></div>
              <Attachments items={d.attachments} />
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
