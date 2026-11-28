import { useRef, useState } from 'react';
import api, { errMsg } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import Avatar from '../components/Avatar.jsx';
import { Alert, Field } from '../components/ui.jsx';

// resize picture in the browser to 160x160 (small => stored in database, no file storage needed)
function resizeImage(file, size = 160) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = size; c.height = size;
      const m = Math.min(img.width, img.height);
      c.getContext('2d').drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, size, size);
      resolve(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => reject(new Error('Could not read image'));
    img.src = URL.createObjectURL(file);
  });
}

export default function Account() {
  const { user, markPasswordChanged, updateUser } = useAuth();
  const [f, setF] = useState({ old_password: '', new_password: '', confirm: '' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [show, setShow] = useState(false);
  const fileRef = useRef(null);

  const pickPhoto = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setErr(''); setMsg('');
    try {
      const avatar = await resizeImage(file);
      await api.put('/auth/avatar', { avatar });
      updateUser({ avatar }); setMsg('Profile picture updated');
    } catch (x) { setErr(errMsg(x)); }
    e.target.value = '';
  };
  const removePhoto = async () => {
    try { await api.put('/auth/avatar', { avatar: null }); updateUser({ avatar: null }); setMsg('Profile picture removed'); } catch (x) { setErr(errMsg(x)); }
  };

  const submit = async (e) => {
    e.preventDefault(); setMsg(''); setErr('');
    if (f.new_password !== f.confirm) return setErr('Passwords do not match');
    try {
      await api.post('/auth/change-password', { old_password: f.old_password, new_password: f.new_password });
      setMsg('Password changed successfully'); markPasswordChanged();
      setF({ old_password: '', new_password: '', confirm: '' });
    } catch (x) { setErr(errMsg(x)); }
  };

  return (
    <div>
      <h2>My Account</h2>
      <Alert type="success" onClose={() => setMsg('')}>{msg}</Alert>
      <Alert type="error" onClose={() => setErr('')}>{err}</Alert>
      <div className="card row gap wrap">
        <Avatar user={user} size={84} />
        <div style={{ flex: 1 }}>
          <p style={{ margin: 0 }}><b>{user.full_name}</b></p>
          <p className="muted" style={{ margin: '2px 0 10px' }}>{user.role} · {user.user_code}</p>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={pickPhoto} />
          <div className="row gap">
            <button className="btn small" onClick={() => fileRef.current.click()}>Upload profile picture</button>
            {user.avatar && <button className="btn small ghost" onClick={removePhoto}>Remove</button>}
          </div>
        </div>
      </div>
      {user.must_change_password && <Alert type="warn">You are using a system generated password. Please change it.</Alert>}
      <form className="card narrow" onSubmit={submit}>
        <h4>Change password</h4>
        <Field label="Current password"><input type={show ? 'text' : 'password'} value={f.old_password} onChange={(e) => setF({ ...f, old_password: e.target.value })} required /></Field>
        <Field label="New password (min 4, longer is safer)"><input type={show ? 'text' : 'password'} value={f.new_password} onChange={(e) => setF({ ...f, new_password: e.target.value })} required /></Field>
        <Field label="Confirm new password"><input type={show ? 'text' : 'password'} value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} required /></Field>
        <label className="row gap small-text" style={{ marginBottom: 12 }}><input type="checkbox" style={{ width: 'auto' }} checked={show} onChange={(e) => setShow(e.target.checked)} /> Show passwords</label>
        <button className="btn">Save</button>
      </form>
    </div>
  );
}
