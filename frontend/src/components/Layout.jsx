import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Avatar from './Avatar.jsx';
import NotificationBell from './NotificationBell.jsx';
import { MoonIcon, SunIcon } from './icons.jsx';

const NAV = {
  admin: [['/', 'Dashboard'], ['/admin/users', 'Users'], ['/admin/archive', 'Archive (deleted)'], ['/admin/backup', 'Backup & Restore']],
  coordinator: [['/', 'Dashboard'], ['/coordinator/projects', 'Projects'], ['/coordinator/students', 'Students'], ['/coordinator/notices', 'Guidelines'], ['/coordinator/results', 'Results']],
  advisor: [['/', 'Dashboard'], ['/advisor/students', 'My Students']],
  examiner: [['/', 'Dashboard'], ['/examiner/projects', 'Projects to Evaluate']],
  student: [['/', 'Dashboard'], ['/student/project', 'My Project'], ['/student/discussion', 'Discussion'], ['/student/result', 'Result']],
};

export default function Layout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light');

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('upms_theme', theme);
  }, [theme]);

  return (
    <div className="shell">
      <aside className="sidebar">
        <Link to="/" className="brand">
          <img src="/ambo-logo.png" alt="Ambo University" />
          <span>UPMS</span>
        </Link>
        <nav>
          {NAV[user.role].map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => (isActive ? 'active' : '')}>{label}</NavLink>
          ))}
          <NavLink to="/account" className={({ isActive }) => (isActive ? 'active' : '')}>My Account</NavLink>
        </nav>
      </aside>
      <div className="main">
        {user.user_code.startsWith('demo_') && (
          <div className="demo-banner">🧪 View-only demo with sample data. You can explore every page, but changes are disabled. <Link to="/about">About this system</Link></div>
        )}
        <header className="topbar">
          <div className="top-title">Undergraduate Project Management System</div>
          <div className="top-right">
            <button className="icon-btn" title="Switch mode" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
              {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>
            <NotificationBell />
            <Link to="/account" className="user-chip" title="My account">
              <Avatar user={user} size={38} />
              <div className="user-text">
                <b>{user.full_name}</b>
                <span>{user.role} · {user.user_code}</span>
              </div>
            </Link>
            <button className="btn small ghost" onClick={() => { logout(); nav('/login'); }}>Logout</button>
          </div>
        </header>
        <main className="content"><Outlet /></main>
      </div>
    </div>
  );
}
