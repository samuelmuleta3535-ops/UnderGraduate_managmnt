import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import About from './pages/About.jsx';
import Forgot from './pages/Forgot.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Account from './pages/Account.jsx';
import Users from './pages/admin/Users.jsx';
import Archive from './pages/admin/Archive.jsx';
import Projects from './pages/coordinator/Projects.jsx';
import Students from './pages/coordinator/Students.jsx';
import Notices from './pages/coordinator/Notices.jsx';
import Results from './pages/coordinator/Results.jsx';
import MyStudents from './pages/advisor/MyStudents.jsx';
import StudentDetail from './pages/advisor/StudentDetail.jsx';
import ExaminerProjects from './pages/examiner/ExaminerProjects.jsx';
import Evaluate from './pages/examiner/Evaluate.jsx';
import MyProject from './pages/student/MyProject.jsx';
import Discussion from './pages/student/Discussion.jsx';
import Result from './pages/student/Result.jsx';
import Backup from './pages/admin/Backup.jsx';

function Guard({ roles, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/about" element={<About />} />
      <Route path="/forgot" element={user ? <Navigate to="/" replace /> : <Forgot />} />
      <Route element={<Guard><Layout /></Guard>}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/account" element={<Account />} />
        <Route path="/admin/users" element={<Guard roles={['admin']}><Users /></Guard>} />
        <Route path="/admin/archive" element={<Guard roles={['admin']}><Archive /></Guard>} />
        <Route path="/coordinator/projects" element={<Guard roles={['coordinator']}><Projects /></Guard>} />
        <Route path="/coordinator/students" element={<Guard roles={['coordinator']}><Students /></Guard>} />
        <Route path="/coordinator/notices" element={<Guard roles={['coordinator']}><Notices /></Guard>} />
        <Route path="/coordinator/results" element={<Guard roles={['coordinator']}><Results /></Guard>} />
        <Route path="/advisor/students" element={<Guard roles={['advisor']}><MyStudents /></Guard>} />
        <Route path="/advisor/students/:id" element={<Guard roles={['advisor']}><StudentDetail /></Guard>} />
        <Route path="/examiner/projects" element={<Guard roles={['examiner']}><ExaminerProjects /></Guard>} />
        <Route path="/examiner/projects/:id" element={<Guard roles={['examiner']}><Evaluate /></Guard>} />
        <Route path="/admin/backup" element={<Guard roles={['admin']}><Backup /></Guard>} />
        <Route path="/student/discussion" element={<Guard roles={['student']}><Discussion /></Guard>} />
        <Route path="/student/result" element={<Guard roles={['student']}><Result /></Guard>} />
        <Route path="/student/project" element={<Guard roles={['student']}><MyProject /></Guard>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
