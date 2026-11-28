import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { errMsg } from '../api.js';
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

export default function Login() {
  const { login } = useAuth();
  const [code, setCode] = useState('');
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try { await login(code, pw); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  };

  return (
    <AmboPage>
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
    </AmboPage>
  );
}
