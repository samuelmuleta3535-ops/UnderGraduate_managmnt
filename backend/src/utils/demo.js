import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import pool from '../config/db.js';

/**
 * DEMO MODE (for portfolio visitors)
 * - enabled with DEMO_MODE=true
 * - demo accounts have the prefix "demo_" and are logged in with one click (no password)
 * - all demo data is recreated automatically every 24 hours (or with: npm run db:demo)
 * - only rows that belong to demo accounts are touched
 */
export const demoEnabled = () => process.env.DEMO_MODE === 'true';
export const isDemoCode = (c) => String(c || '').startsWith('demo_');

export const DEMO_LOGINS = {
  admin: 'demo_admin',
  coordinator: 'demo_coordinator',
  advisor: 'demo_advisor',
  examiner: 'demo_examiner',
  student: 'demo_student',
  student_result: 'demo_student3',
};

let running = null;

/** the admin demo is hidden unless DEMO_SHOW_ADMIN=true (then it is view-only) */
export const demoAdminAllowed = () => process.env.DEMO_SHOW_ADMIN === 'true';

async function wipe() {
  const [du] = await pool.query("SELECT id FROM users WHERE user_code LIKE 'demo\\_%'");
  const ids = du.map((x) => x.id);
  if (!ids.length) return;
  await pool.query('DELETE FROM projects WHERE student_id IN (?) OR advisor_id IN (?) OR examiner_id IN (?) OR created_by IN (?)', [ids, ids, ids, ids]);
  await pool.query('DELETE FROM deadlines WHERE created_by IN (?)', [ids]);
  await pool.query('DELETE FROM instructions WHERE created_by IN (?)', [ids]);
  await pool.query('DELETE FROM users WHERE id IN (?)', [ids]);
}

async function seed() {
  const hash = await bcrypt.hash(crypto.randomBytes(16).toString('hex'), 8); // nobody knows it: demo users sign in only via the demo buttons
  const mk = async (code, name, role) =>
    (await pool.query('INSERT INTO users (user_code, full_name, email, role, password_hash, must_change_password) VALUES (?,?,?,?,?,0)',
      [code, name, `${code}@demo.local`, role, hash]))[0].insertId;

  const admin = await mk('demo_admin', 'Demo Administrator', 'admin');
  const coord = await mk('demo_coordinator', 'Daniel Worku', 'coordinator');
  const adv = await mk('demo_advisor', 'Dr. Tigist Mekonnen', 'advisor');
  const exa = await mk('demo_examiner', 'Dr. Samuel Haile', 'examiner');
  const s1 = await mk('demo_student', 'Abebe Kebede', 'student');
  const s2 = await mk('demo_student2', 'Selam Tesfaye', 'student');
  const s3 = await mk('demo_student3', 'Dawit Alemu', 'student');
  const s4 = await mk('demo_student4', 'Hana Bekele', 'student');
  await mk('demo_student5', 'Yonas Girma', 'student');

  const proj = async (title, desc, sid, final) =>
    (await pool.query(
      `INSERT INTO projects (title, description, student_id, advisor_id, examiner_id, final_link, final_note, submitted_at, created_by)
       VALUES (?,?,?,?,?,?,?, ${final ? 'DATE_SUB(NOW(), INTERVAL 2 DAY)' : 'NULL'}, ?)`,
      [title, desc, sid, sid ? adv : null, sid ? exa : null, final || null, final ? 'Source code and documentation are in the repository.' : null, coord]))[0].insertId;

  const p1 = await proj('Online Examination System', 'A web based platform where teachers create exams and students take them with a timer and automatic marking.', s1);
  const p2 = await proj('Hospital Appointment Booking App', 'Patients book appointments with doctors online; doctors manage their schedule.', s2, 'https://github.com/example/hospital-appointment');
  const p3 = await proj('Library Management System', 'Manages books, members, borrowing and fines for a university library.', s3, 'https://github.com/example/library-system');
  const p4 = await proj('E-Commerce Web Portal', 'An online shop with product catalog, cart, orders and an admin dashboard.', s4, 'https://github.com/example/ecommerce-portal');
  await proj('Smart Attendance System', 'Unassigned title: waiting for the coordinator to assign a student, an advisor and an examiner.', null);

  const msg = (pid, uid, name, kind, content, percent, hoursAgo) =>
    pool.query('INSERT INTO progress (project_id, author_id, author_name, kind, content, percent, created_at) VALUES (?,?,?,?,?,?, DATE_SUB(NOW(), INTERVAL ? HOUR))',
      [pid, uid, name, kind, content, percent, hoursAgo]);

  await msg(p1, s1, 'Abebe Kebede', 'report', 'Good morning Doctor. I finished the requirement analysis and the database design (ERD). Next I will start the login and exam creation modules.', 25, 120);
  await msg(p1, adv, 'Dr. Tigist Mekonnen', 'feedback', 'Well done. Please add a use-case diagram to your documentation and think about how you will prevent cheating during an exam. A useful reference: https://developer.mozilla.org/', null, 100);
  await msg(p1, s1, 'Abebe Kebede', 'report', 'Login, roles and exam creation are working. I am now building the timer and the automatic submit.', 60, 48);
  await msg(p1, adv, 'Dr. Tigist Mekonnen', 'feedback', 'Good progress. Please test with at least 20 users and write the test cases for chapter 5.', null, 24);
  await msg(p2, s2, 'Selam Tesfaye', 'report', 'The booking module is complete and tested. I uploaded the final version.', 95, 80);
  await msg(p2, adv, 'Dr. Tigist Mekonnen', 'feedback', 'Excellent. Check your final report once more for references, then submit.', null, 70);
  await msg(p3, s3, 'Dawit Alemu', 'report', 'Borrowing, returns and fine calculation are finished.', 90, 300);
  await msg(p3, adv, 'Dr. Tigist Mekonnen', 'feedback', 'Great work Dawit. You can submit the final project.', null, 290);
  await msg(p4, s4, 'Hana Bekele', 'report', 'The cart and order modules are done; the admin dashboard is finished.', 92, 200);
  await msg(p4, adv, 'Dr. Tigist Mekonnen', 'feedback', 'Looks good. Please add input validation to the checkout form before submitting.', null, 190);

  const q = (pid, question, answer) =>
    pool.query(`INSERT INTO defense_questions (project_id, examiner_id, question, answer, answered_at) VALUES (?,?,?,?, ${answer ? 'NOW()' : 'NULL'})`, [pid, exa, question, answer]);
  await q(p2, 'Explain how your system prevents two patients from booking the same appointment slot.', 'I use a unique constraint on doctor and time slot, and the booking runs inside a database transaction, so the second request fails safely.');
  await q(p2, 'How do you protect patient data in the system?', null);
  await q(p3, 'Why did you choose a relational database for this system?', 'Books, members and loans are strongly related and need consistency, so SQL with foreign keys fits best.');
  await q(p4, 'How do you secure user passwords?', 'Passwords are hashed with bcrypt and never stored in plain text.');

  const ev = (pid, sd, si, sf, decision, comments, released) =>
    pool.query(
      `INSERT INTO evaluations (project_id, examiner_id, score_document, score_implementation, score_defense, total, decision, comments,
         submitted_to_coordinator, submitted_at, released, released_at)
       VALUES (?,?,?,?,?,?,?,?,1, DATE_SUB(NOW(), INTERVAL 1 DAY), ?, ${released ? 'NOW()' : 'NULL'})`,
      [pid, exa, sd, si, sf, sd + si + sf, decision, comments, released ? 1 : 0]);
  await ev(p3, 26, 35, 26, 'approve', 'Well structured system and a confident defense.', true);
  await ev(p4, 24, 31, 22, 'approve', 'Good implementation; documentation can be improved.', false);

  await pool.query("INSERT INTO deadlines (title, description, due_date, audience, created_by) VALUES (?,?, DATE_ADD(NOW(), INTERVAL 10 DAY), 'all', ?)", ['Final project submission', 'Submit the link to your final project.', coord]);
  await pool.query("INSERT INTO deadlines (title, description, due_date, audience, created_by) VALUES (?,?, DATE_ADD(NOW(), INTERVAL 3 DAY), 'student', ?)", ['Progress report 2', 'Send your second progress report to your advisor.', coord]);
  await pool.query("INSERT INTO deadlines (title, description, due_date, audience, created_by) VALUES (?,?, DATE_ADD(NOW(), INTERVAL 20 DAY), 'examiner', ?)", ['Defense evaluation', 'Finish evaluating all submitted projects.', coord]);
  await pool.query("INSERT INTO instructions (title, body, audience, created_by) VALUES (?,?, 'all', ?)", ['Documentation format',
    'Follow the department template:\n1. Introduction\n2. Requirement analysis\n3. Design\n4. Implementation\n5. Testing\n6. Conclusion and references', coord]);
  await pool.query("INSERT INTO instructions (title, body, audience, created_by) VALUES (?,?, 'student', ?)", ['Final submission', 'Upload your source code and report to GitHub or Google Drive and submit the link in "My Project".', coord]);

  const note = (uid, title, body, link) => pool.query('INSERT INTO notifications (user_id, title, body, link) VALUES (?,?,?,?)', [uid, title, body, link]);
  await note(s1, 'New message from advisor', 'Dr. Tigist Mekonnen: Good progress. Please test with at least 20 users…', '/student/discussion');
  await note(s2, 'New defense question', 'Examiner sent you a defense question', '/student/project');
  await note(adv, 'New message from student', 'Abebe Kebede sent a progress report', `/advisor/students/${p1}`);
  await note(exa, 'Final project submitted', 'Selam Tesfaye submitted the final project', `/examiner/projects/${p2}`);
  await note(coord, 'Result submitted', 'Examiner submitted the result of "E-Commerce Web Portal"', '/coordinator/results');
  await note(admin, 'Welcome', 'This is the demo administrator account.', '/');
}

export async function resetDemo() {
  if (running) return running;
  running = (async () => {
    try {
      await wipe();
      await seed();
      console.log('✔ demo data created');
    } finally {
      running = null;
    }
  })();
  return running;
}

/**
 * Makes sure demo data exists and is fresh (older than 24h => recreated).
 * The timer lives in the database (created_at of demo_admin), so it also works on serverless hosting.
 * Only one request wins the update, so two visitors can not reset at the same time.
 */
export async function ensureDemo() {
  const [r] = await pool.query("SELECT id, TIMESTAMPDIFF(HOUR, created_at, NOW()) AS h FROM users WHERE user_code = 'demo_admin'");
  try {
    if (!r.length) { await resetDemo(); return; }
    if (r[0].h >= 24) {
      const [u] = await pool.query('UPDATE users SET created_at = NOW() WHERE id = ? AND TIMESTAMPDIFF(HOUR, created_at, NOW()) >= 24', [r[0].id]);
      if (u.affectedRows === 1) await resetDemo();
    }
  } catch (e) {
    console.error('ensureDemo:', e.message);
  }
}
