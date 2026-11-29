# 🎓 UPMS: Undergraduate Project Management System

A web platform that manages final-year undergraduate projects from start to finish: title assignment, advisor guidance, final submission, examiner defense and grading, and result release.

## Roles

| Role | What they do |
|---|---|
| **Admin** | Creates users (single or Excel import, auto-generated 4-digit passwords), archives deleted users, backup & restore |
| **Coordinator** | Creates project titles, assigns student, advisor and examiner, publishes guidelines and deadlines, releases results |
| **Advisor** | Guides assigned students through a progress & feedback discussion (text, links, files) |
| **Examiner** | Sends defense questions, scores the project, approves or rejects, submits the result to the coordinator |
| **Student** | Works on the assigned title, reports progress, submits the final project, views the result |

## Key features

- Role-based access with JWT authentication
- Excel import for users, students and project titles
- Deleted users are moved to an archive and can be restored
- Discussion between student and advisor with file sharing
- Defense questions from the examiner, with student answers
- Coordinator reviews results before releasing them to students
- In-app notifications, dark/light mode, profile pictures
- Full database backup, automatic daily snapshots and restore

## Tech stack

**Frontend:** React, Vite, React Router, Axios  
**Backend:** Node.js, Express, JWT, bcrypt, multer  
**Database:** MySQL

## Run locally

```bash
# 1. Backend
cd backend
npm install
cp .env.example .env      # set DB_USER, DB_PASSWORD, JWT_SECRET
npm run db:init           # creates tables and the first admin (password is printed)
npm run dev               # API on http://localhost:5001

# 2. Frontend (new terminal)
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 and sign in with the admin account printed by `db:init`.

## Deployment (free: Vercel + TiDB Cloud)

The frontend and the API run together as **one Vercel project**; the database is a free MySQL-compatible **TiDB Cloud** instance.

1. Create the TiDB database, then from your PC run `npm run db:init` and `npm run db:demo` in `backend/` with the TiDB connection details in the environment.
2. Push the repository to GitHub and import it in Vercel (root directory = repository root).
3. Add the environment variables: `JWT_SECRET`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL=true`, `DEMO_MODE=true`, `CRON_SECRET`.

Public visitors use the **view-only demo** (no changes possible). The real admin account is private and protected by a strong password.

## Live demo

_Add your live link here._ The login page has a **Try the demo** section: pick a role and explore the system with sample data (no account needed).

The demo is **view-only**. Enable it with `DEMO_MODE=true` and run `npm run db:demo` once; demo data is recreated automatically every 24 hours.
