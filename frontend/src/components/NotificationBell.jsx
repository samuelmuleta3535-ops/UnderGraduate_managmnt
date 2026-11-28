import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { fmt } from '../api.js';
import { BellIcon } from './icons.jsx';

export default function NotificationBell() {
  const [data, setData] = useState({ items: [], unread: 0 });
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const nav = useNavigate();

  const load = async () => {
    try { const r = await api.get('/common/notifications'); setData(r.data); } catch { /* ignore */ }
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 45000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const openItem = async (n) => {
    if (!n.is_read) { await api.post(`/common/notifications/${n.id}/read`); load(); }
    setOpen(false);
    if (n.link) nav(n.link);
  };
  const readAll = async () => { await api.post('/common/notifications/read-all'); load(); };

  return (
    <div className="notif" ref={ref}>
      <button className="icon-btn" title="Notifications" onClick={() => { setOpen(!open); if (!open) load(); }}>
        <BellIcon />
        {data.unread > 0 && <span className="dot">{data.unread > 9 ? '9+' : data.unread}</span>}
      </button>
      {open && (
        <div className="notif-panel">
          <div className="row between notif-head">
            <b>Notifications</b>
            {data.unread > 0 && <button className="link-btn" onClick={readAll}>Mark all read</button>}
          </div>
          {!data.items.length && <div className="muted pad">No notifications yet.</div>}
          {data.items.map((n) => (
            <div key={n.id} className={`notif-item ${n.is_read ? '' : 'unread'}`} onClick={() => openItem(n)}>
              <div><b>{n.title}</b></div>
              {n.body && <div className="small-text">{n.body}</div>}
              <div className="muted small-text">{fmt(n.created_at)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
