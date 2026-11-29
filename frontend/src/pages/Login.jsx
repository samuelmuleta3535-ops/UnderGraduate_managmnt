import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import api, { errMsg } from '../api.js';
import { BigUser, EyeIcon, EyeOffIcon, UserIcon } from '../components/icons.jsx';

export function AmboPage({ children }) {
  return (
    <div className="amb-page">
      <header className="amb-head"><img src="/ambo-logo.png" alt="Ambo University" /></header>
      <main className="amb-main">
        <h1>Undergraduate Project Management System</h1>
        {children}
      </main>
    </div>
  );
}

const DEMOS = [
  ['admin', 'Admin', 'Users, archive, backup (view only)'],
  ['coordinator', 'Coordinator', 'Projects, guidelines, results'],
  ['advisor', 'Advisor', 'Guide students'],
  ['examiner', 'Examiner', 'Defense & grading'],
  ['student', 'Student', 'Work on a project'],
  ['student_result', 'Student (graded)', 'See a released result'],
];

export default function Login() {
  const { login, demoLogin } = useAuth();
  const [code, setCode] = useState('');
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [cfg, setCfg] = useState(null);
  const [waking, setWaking] = useState(false);
  const [demoBusy, setDemoBusy] = useState('');

  // also wakes up a sleeping free-plan server
  useEffect(() => {
    let done = false;
    const t = setTimeout(() => { if (!done) setWaking(true); }, 2500);
    api.get('/auth/config').then((r) => setCfg(r.data)).catch(() => setCfg({ demo: false }))
      .finally(() => { done = true; clearTimeout(t); setWaking(false); });
    return () => clearTimeout(t);
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try { await login(code, pw); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  };

  const tryDemo = async (role) => {
    setDemoBusy(role); setErr('');
    try { await demoLogin(role); } catch (x) { setErr(errMsg(x)); setDemoBusy(''); }
  };

  return (
    <AmboPage>
      {waking && <div className="amb-wake">⏳ The server is waking up. This can take up to a minute on the first visit, please wait…</div>}
      <form className="amb-form" onSubmit={submit}>
        <div className="amb-avatar"><BigUser /></div>
        <div className="amb-fields">
          {err && <div className="amb-error">{err}</div>}
          <div className="amb-input">
            <input placeholder="Enter your user name" value={code} onChange={(e) => setCode(e.target.value)} autoFocus required autoComplete="username" />
            <span className="amb-ico"><UserIcon width={18} height={18} /></span>
          </div>
          <div className="amb-input">
            <input type={show ? 'text' : 'password'} placeholder="password" value={pw} onChange={(e) => setPw(e.target.value)} required autoComplete="current-password" />
            <button type="button" className="amb-ico amb-eye" title={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)}>
              {show ? <EyeOffIcon width={18} height={18} /> : <EyeIcon width={18} height={18} />}
            </button>
          </div>
          <div className="amb-actions">
            <button className="amb-btn" disabled={busy}>{busy ? 'Please wait…' : 'Log in'}</button>
            <Link to="/forgot" className="amb-link">Forgot your<br />password?</Link>
          </div>
        </div>
      </form>

      {cfg?.demo && (
        <section className="demo-box">
          <h3>👀 Just visiting? Try the live demo</h3>
          <p>No account needed. Pick a role and explore the system with sample data. The demo is <b>view-only</b>: nothing can be changed.</p>
          <div className="demo-grid">
            {DEMOS.filter(([role]) => role !== 'admin' || cfg.demo_admin).map(([role, label, hint]) => (
              <button key={role} className="demo-btn" disabled={!!demoBusy} onClick={() => tryDemo(role)}>
                <b>{demoBusy === role ? 'Opening…' : label}</b>
                <span>{hint}</span>
              </button>
            ))}
          </div>
        </section>
      )}
      <p className="amb-about"><Link to="/about" className="amb-link">What is this system? →</Link></p>
    </AmboPage>
  );
}
