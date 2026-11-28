import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg } from '../api.js';
import { AmboPage } from './Login.jsx';
import { BigUser, UserIcon } from '../components/icons.jsx';

export default function Forgot() {
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr(''); setMsg('');
    try { const { data } = await api.post('/auth/forgot', { user_code: code }); setMsg(data.message); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  };

  return (
    <AmboPage>
      <form className="amb-form" onSubmit={submit}>
        <div className="amb-avatar"><BigUser /></div>
        <div className="amb-fields">
          <h2 className="amb-sub">Reset password</h2>
          <p className="amb-note">Enter your user name. The administrator will receive your request and give you a new password.</p>
          {err && <div className="amb-error">{err}</div>}
          {msg && <div className="amb-ok">{msg}</div>}
          <div className="amb-input">
            <input placeholder="Enter your user name" value={code} onChange={(e) => setCode(e.target.value)} required autoFocus />
            <span className="amb-ico"><UserIcon width={18} height={18} /></span>
          </div>
          <div className="amb-actions">
            <button className="amb-btn" disabled={busy}>{busy ? 'Sending…' : 'Send request'}</button>
            <Link to="/login" className="amb-link">Back to<br />login</Link>
          </div>
        </div>
      </form>
    </AmboPage>
  );
}
