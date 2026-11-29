import { Link } from 'react-router-dom';

const ROLES = [
  ['🛠️ Admin', 'Creates user accounts (single or Excel import) with auto-generated 4-digit passwords, archives deleted users, manages backup & restore.'],
  ['🧭 Coordinator', 'Creates project titles, assigns student, advisor and examiner, publishes guidelines and deadlines, reviews and releases results.'],
  ['🧑‍🏫 Advisor', 'Guides assigned students in a progress & feedback discussion with links and files, and follows the final submission.'],
  ['📝 Examiner', 'Sends defense questions, scores documentation, implementation and defense, approves or rejects and submits the result.'],
  ['🎓 Student', 'Works on the assigned title, reports progress, submits the final project and receives the grade.'],
];

const STEPS = [
  'Admin creates the accounts (coordinator, advisors, examiners, students).',
  'Coordinator creates project titles and assigns student ↔ advisor ↔ examiner.',
  'Student and advisor work together in the discussion until the project is ready.',
  'Student submits the final project link.',
  'Examiner sends defense questions, evaluates the project and submits the score to the coordinator.',
  'Coordinator reviews the result and releases it to the student.',
  'Student sees the grade; deadlines, guidelines and the discussion close automatically.',
];

const FEATURES = [
  'Role-based access (JWT)', 'Excel import for users, students and titles', 'Archive and restore of deleted users',
  'Discussion with file sharing', 'Defense questions and answers', 'Result review before release',
  'In-app notifications', 'Dark / light mode', 'Full backup and restore',
];

export default function About() {
  return (
    <div className="amb-page">
      <header className="amb-head"><Link to="/login"><img src="/ambo-logo.png" alt="Ambo University" /></Link></header>
      <div className="about">
        <section className="about-hero">
          <h1>Undergraduate Project Management System</h1>
          <p>One place to manage final-year projects: title assignment, advisor guidance, final submission, examiner defense and grading, and result release.</p>
          <p><Link to="/login" className="amb-btn about-cta">Open the system / Try the demo</Link></p>
        </section>

        <h2>Who uses it</h2>
        <div className="about-grid">
          {ROLES.map(([t, d]) => <div className="about-card" key={t}><h3>{t}</h3><p>{d}</p></div>)}
        </div>

        <h2>How a project moves</h2>
        <ol className="steps">{STEPS.map((s) => <li key={s}>{s}</li>)}</ol>

        <h2>Key features</h2>
        <div className="chips">{FEATURES.map((f) => <span key={f} className="chip">{f}</span>)}</div>

        <h2>Built with</h2>
        <p>React, Vite, Node.js, Express, MySQL, JWT. Hosted on Vercel and Render.</p>
        <p>
          <a className="amb-link" href="https://github.com/samuelmuleta3535-ops/UnderGraduate_managmnt" target="_blank" rel="noreferrer">View the source code on GitHub →</a>
        </p>
      </div>
    </div>
  );
}
