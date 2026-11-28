<div align="center">

# 🎓 UPMS: Undergraduate Project Management System

**A role-based web platform that manages the full life cycle of final-year undergraduate projects:
title assignment → advisor guidance → final submission → examiner defense & grading → result release.**

`Node.js` · `Express` · `React` · `MySQL` · `JWT` · `Vite`

[Live demo](#live-demo) · [Features](#features) · [Getting started](#getting-started) · [Deployment](#deployment) · [Backup & restore](#backup--restore)

</div>

---

## Table of contents
- [🎓 UPMS: Undergraduate Project Management System](#-upms-undergraduate-project-management-system)
  - [Table of contents](#table-of-contents)
  - [Overview](#overview)
  - [Live demo](#live-demo)
  - [Screenshots](#screenshots)
  - [Features](#features)
    - [👤 Admin](#-admin)
    - [🧭 Coordinator](#-coordinator)
    - [🧑‍🏫 Advisor](#-advisor)
    - [📝 Examiner](#-examiner)
    - [🎓 Student](#-student)
    - [✨ For everyone](#-for-everyone)
  - [Tech stack](#tech-stack)
  - [Project structure](#project-structure)
  - [Getting started](#getting-started)
    - [Requirements](#requirements)
    - [1. Get the code](#1-get-the-code)
    - [2. Backend](#2-backend)
    - [3. Frontend (new terminal)](#3-frontend-new-terminal)
    - [Scripts](#scripts)
  - [Environment variables](#environment-variables)
    - [`backend/.env`](#backendenv)
    - [`frontend/.env`](#frontendenv)
  - [Using the system](#using-the-system)
  - [Excel import templates](#excel-import-templates)
  - [Grading](#grading)
  - [Database](#database)
  - [API overview](#api-overview)
  - [Deployment](#deployment)
    - [1. Database](#1-database)
    - [2. Backend on Render](#2-backend-on-render)
    - [3. Frontend on Vercel](#3-frontend-on-vercel)
    - [Alternative: backend on Vercel](#alternative-backend-on-vercel)
  - [Backup \& restore](#backup--restore)
  - [Security notes](#security-notes)
  - [Known limitations](#known-limitations)
  - [Roadmap](#roadmap)
  - [Troubleshooting](#troubleshooting)

---

## Overview

In many universities, final-year projects are tracked with spreadsheets, chat groups and paper forms. Titles get lost, advisors
cannot see progress, deadlines are missed and results are delivered late.

**UPMS** puts everyone in one system:

| Role | Responsibility |
|---|---|
| **Admin** | Creates and manages user accounts, archive, backup & restore |
| **Coordinator** | Creates project titles, assigns student ↔ advisor ↔ examiner, publishes guidelines and deadlines, reviews and releases results |
| **Advisor** | Guides assigned students and follows their progress until the project is finished |
| **Examiner** | Asks defense questions, evaluates the final project, gives a score and a decision |
| **Student** | Works on the assigned title, reports progress, submits the final project, receives the result |

## Live demo

> 🔗 **Live:** _add your Vercel URL here_  
> The backend runs on a free plan and can need about a minute to wake up on the first visit.
> A demo login for each role will be listed here: `_coming soon_`.

## Screenshots

| Login | Admin: users | Coordinator: projects |
|---|---|---|
| ![](docs/screenshots/login.png) | ![](docs/screenshots/admin-users.png) | ![](docs/screenshots/coordinator-projects.png) |

| Advisor: discussion | Examiner: evaluation | Student: result |
|---|---|---|
| ![](docs/screenshots/advisor-discussion.png) | ![](docs/screenshots/examiner-evaluate.png) | ![](docs/screenshots/student-result.png) |

_(Add your own images in `docs/screenshots/`.)_

## Features

### 👤 Admin
- Create users one by one **or import from Excel** (`.xlsx`, `.xls`, `.csv`).
- A **simple 4-digit password is generated automatically**; new credentials can be downloaded as CSV.
- Reset passwords; handle **"Forgot password"** requests from the login page.
- **Delete = archive.** Deleted users move to an Archive table and can be restored (restored users disappear from the archive list).
- **Backup & Restore:** download a full backup file, automatic daily snapshots, restore from a file or snapshot.

### 🧭 Coordinator
- Import new students (Excel) or add them manually.
- Create project titles (description, student, advisor and examiner are **optional**), or **import titles from Excel**.
- Assign student ↔ advisor ↔ examiner at any time (the examiner can be assigned later).
- Publish **Guidelines** (text, links and files) and **Deadlines** for students, advisors, examiners or everyone.
- Review results submitted by examiners → **Release to student** or **Return to examiner**.

### 🧑‍🏫 Advisor
- See assigned students and their project titles.
- Per student: name, title, next deadline, a **Progress & feedback** conversation (text, links, files) and the **final submission**.
- The final submission is visible only until the grade is released.
- After the result is released, the conversation closes; the advisor may optionally delete the history.

### 📝 Examiner
- Sees only the projects assigned to them.
- Reads the final project link and the progress history (read-only).
- Sends **defense questions** to the student and reads the answers.
- Scores the project (documentation, implementation, defense), selects **approve / reject**, adds comments for the coordinator.
- After submitting to the coordinator, the project **disappears from the examiner's list** (it cannot be viewed again unless the coordinator returns it).

### 🎓 Student
- **My Project:** title, advisor, deadline, defense questions, final submission (link to GitHub / Drive).
- **Discussion:** one place to talk with the advisor, share progress, links and files.
- **Result:** grade, total, decision and score breakdown (without comments) after the coordinator releases it.
- Once the result is released, deadlines, guidelines and the discussion are hidden automatically.

### ✨ For everyone
- In-app **notifications** (bell) for assignments, messages, deadlines, defense questions and results.
- **Dark / light mode**, profile picture, change password, show/hide password.
- Login page styled after the Ambo University portal.
- Responsive layout for desktop and mobile.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite 5, React Router 6, Axios, plain CSS (themes with CSS variables) |
| Backend | Node.js 18+, Express 5, mysql2, JSON Web Tokens, bcryptjs, helmet, express-rate-limit, multer, SheetJS (`xlsx`) |
| Database | MySQL 8 (also works with TiDB Cloud / other MySQL-compatible services) |
| Tools | VS Code, MySQL Workbench, Git & GitHub |
| Hosting | Vercel (frontend), Render (backend), TiDB Cloud / any MySQL (database) |

No PHP and no XAMPP are needed.

## Project structure

```text
upms/
├── backend/
│   ├── src/
│   │   ├── config/db.js              # MySQL connection pool
│   │   ├── middleware/
│   │   │   ├── auth.js               # JWT check + role guard
│   │   │   └── upload.js             # file upload limits (3 files, 4 MB each)
│   │   ├── routes/
│   │   │   ├── auth.js               # login, me, change password, avatar, forgot password
│   │   │   ├── admin.js              # users, archive, password requests, stats
│   │   │   ├── backup.js             # backup / restore
│   │   │   ├── coordinator.js        # students, projects, guidelines, deadlines, results
│   │   │   ├── advisor.js            # my students, discussion, history
│   │   │   ├── examiner.js           # projects, defense questions, evaluation
│   │   │   ├── student.js            # my project, discussion, final submission, answers
│   │   │   └── common.js             # deadlines, guidelines, notifications, file download, templates
│   │   ├── utils/
│   │   │   ├── helpers.js            # PIN generator, Excel import, grade scale, SQL helpers, notifications
│   │   │   └── backup.js             # dump / restore / automatic backups
│   │   ├── scripts/init-db.js        # creates tables + first admin (safe to re-run)
│   │   ├── schema.sql                # database schema
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/ambo-logo.png
│   ├── src/
│   │   ├── api.js                    # axios instance + helpers
│   │   ├── App.jsx                   # routes
│   │   ├── context/AuthContext.jsx
│   │   ├── components/               # Layout, ui, Thread (chat), NotificationBell, Avatar, icons
│   │   └── pages/                    # Login, Forgot, Dashboard, Account + admin/ coordinator/ advisor/ examiner/ student/
│   ├── .env.example
│   └── vite.config.js
├── docs/screenshots/
├── render.yaml                       # optional Render blueprint
└── README.md
```

## Getting started

### Requirements
- [Node.js](https://nodejs.org) **18 or newer**
- MySQL Server + MySQL Workbench (or any MySQL 8 server)
- Git (optional) and VS Code

### 1. Get the code
```bash
git clone https://github.com/<your-username>/upms.git
cd upms
```

### 2. Backend
```bash
cd backend
npm install
```
Create the environment file:
```bash
# Windows (PowerShell)
copy .env.example .env
# macOS / Linux
cp .env.example .env
```
Open `backend/.env` and set at least `DB_USER`, `DB_PASSWORD` and `JWT_SECRET` (see [Environment variables](#environment-variables)).

Generate a strong secret:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Create the tables and the first admin:
```bash
npm run db:init
```
The terminal prints the admin **user code** and a **4-digit password**. Save it.

Start the API:
```bash
npm run dev
```
You should see `UPMS API running on port 5000`.

### 3. Frontend (new terminal)
```bash
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173** and sign in with the admin credentials.

> If you change the backend `PORT`, update the proxy in `frontend/vite.config.js`
> (`proxy: { '/api': 'http://127.0.0.1:<PORT>' }`) and restart the frontend.

### Scripts

| Where | Command | Purpose |
|---|---|---|
| backend | `npm run dev` | API with auto restart |
| backend | `npm start` | API (production) |
| backend | `npm run db:init` | Create/upgrade tables, create first admin (safe to run again; data is kept) |
| frontend | `npm run dev` | Dev server |
| frontend | `npm run build` | Production build (`dist/`) |

## Environment variables

### `backend/.env`

| Variable | Example | Description |
|---|---|---|
| `PORT` | `5000` | API port |
| `JWT_SECRET` | _(long random string)_ | Signs login tokens. **Keep it secret.** |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed frontend URL(s), comma separated |
| `DB_HOST` | `localhost` | MySQL host |
| `DB_PORT` | `3306` | MySQL port |
| `DB_USER` | `root` | MySQL user |
| `DB_PASSWORD` | `…` | MySQL password |
| `DB_NAME` | `upms` | Database name |
| `DB_SSL` | `false` | `true` for most cloud MySQL services |
| `ADMIN_CODE` | `admin` | First admin user code |
| `ADMIN_PASSWORD` | _(empty)_ | Empty = random 4-digit password is generated and printed |
| `ADMIN_NAME` | `System Administrator` | First admin display name |

### `frontend/.env`

| Variable | Example | Description |
|---|---|---|
| `VITE_API_URL` | `https://your-api.onrender.com/api` | Backend URL. Leave empty locally (the Vite proxy is used). |

## Using the system

1. **Admin** signs in → **Users** → creates the Coordinator, Advisors, Examiners (and Students). Passwords are generated automatically; download the CSV and hand the credentials to users.
2. **Coordinator** → **Students** (import) → **Projects** (create/import titles, assign student, advisor, examiner) → **Guidelines** (publish guidelines and deadlines).
3. **Student** → **My Project**, **Discussion** (send progress, links, files).
4. **Advisor** → **My Students** → **Open** → reply in **Progress & feedback**.
5. Student submits the **final project link**.
6. **Examiner** → opens the project, sends **defense questions**, scores the project and **submits to the coordinator**.
7. **Coordinator** → **Results** → reviews and **releases** the result.
8. **Student** → **Result** shows grade and decision. Deadlines, guidelines and the discussion are then hidden.

Users should change the generated 4-digit password in **My Account** after the first login.

## Excel import templates

Download ready-made templates inside the app (**Download template** button), or use these columns (first row = header):

| Import | Columns |
|---|---|
| Users (Admin) | `user_code`, `full_name`, `email`, `role` (`admin` / `coordinator` / `advisor` / `examiner` / `student`) |
| Students (Coordinator) | `user_code`, `full_name`, `email` |
| Projects (Coordinator) | `title`, `description`, `student_code`, `advisor_code`, `examiner_code` (last three optional) |

Rows that fail (duplicates, unknown codes, missing values) are skipped and listed after the import.

## Grading

| Criterion | Max |
|---|---|
| Documentation | 30 |
| Implementation | 40 |
| Defense | 30 |
| **Total** | **100** |

| Total | Grade | Total | Grade |
|---|---|---|---|
| 90–100 | A+ | 65–69 | B- |
| 85–89 | A | 60–64 | C+ |
| 80–84 | A- | 50–59 | C |
| 75–79 | B+ | 45–49 | D |
| 70–74 | B | < 45 | F |

The scale can be changed in `backend/src/utils/helpers.js` (`gradeOf`).

## Database

Tables (see `backend/src/schema.sql`):

`users` · `archived_users` · `projects` · `progress` · `attachments` · `deadlines` · `instructions` (guidelines) ·
`defense_questions` · `evaluations` · `notifications` · `password_requests` · `backups` · `resources` (reserved)

- Project status (`unassigned → assigned → in_progress → submitted → evaluated → released`) is **computed** from the data, not stored.
- Uploaded files are stored **inside the database** so the system works on hosts without a persistent disk.

## API overview

All endpoints are under `/api` and (except login/forgot) require `Authorization: Bearer <token>`.

| Prefix | Role | Examples |
|---|---|---|
| `/auth` | public / any | `POST /login`, `POST /forgot`, `POST /change-password`, `PUT /avatar` |
| `/common` | any | `GET /deadlines`, `GET /instructions`, `GET /notifications`, `GET /attachments/:id` |
| `/admin` | admin | `GET/POST /users`, `POST /users/import`, `DELETE /users/:id` (archive), `GET /archive`, `POST /archive/:id/restore` |
| `/admin/backup` | admin | `GET /download`, `POST /`, `POST /restore-file`, `POST /:id/restore` |
| `/coordinator` | coordinator | `/people`, `/projects`, `/projects/import`, `/instructions`, `/deadlines`, `/results` |
| `/advisor` | advisor | `/projects`, `/projects/:id`, `/projects/:id/feedback` |
| `/examiner` | examiner | `/projects`, `/projects/:id/questions`, `/projects/:id/evaluation` |
| `/student` | student | `/project`, `/discussion`, `/progress`, `/final`, `/questions/:id` |

Health check: `GET /api/health`.

## Deployment

A free setup that works well for a portfolio:

| Part | Service | Notes |
|---|---|---|
| Database | **TiDB Cloud Starter** (MySQL-compatible) or any MySQL | Create an instance and note host, port, user, password. Use `DB_SSL=true`. |
| Backend | **Render** (Web Service) | Root directory `backend` |
| Frontend | **Vercel** | Root directory `frontend` |

### 1. Database
Create the cloud database, put its connection details in your local `backend/.env`, then run once:
```bash
cd backend
npm run db:init
```

### 2. Backend on Render
1. Push the project to GitHub (`.env` is git-ignored).
2. Render → **New → Web Service** → select the repo.
3. **Root Directory:** `backend` · **Build:** `npm install` · **Start:** `npm start` · **Health check path:** `/api/health`
4. Add environment variables: `JWT_SECRET`, `CORS_ORIGIN` (your Vercel URL), `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL=true`.

> Free Render web services go to sleep after about 15 minutes without traffic and need around a minute to wake up.
> A free uptime pinger on `/api/health` can reduce this but is not guaranteed.

### 3. Frontend on Vercel
1. Vercel → **Add New → Project** → select the repo.
2. **Root Directory:** `frontend` (Framework: Vite).
3. Environment variable: `VITE_API_URL = https://<your-backend>.onrender.com/api`
4. Deploy, then put the Vercel URL into the backend `CORS_ORIGIN` and redeploy the backend.

`frontend/vercel.json` already contains the rewrite needed for React Router.

### Alternative: backend on Vercel
`backend/vercel.json` is included. Serverless functions have a request-size limit (about 4.5 MB), which affects file uploads, and long Excel imports can time out, so Render is recommended.

> Free tiers change over time. Check the current limits of each provider before relying on them.

## Backup & restore

Open **Admin → Backup & Restore**.

1. **Download backup now** saves a `.json.gz` file with users, projects, messages, files, results, deadlines and guidelines. Keep it **outside** the server (your computer, flash disk, Google Drive). Do this regularly, e.g. weekly and before important deadlines.
2. **Automatic snapshots** are created daily (last 7 kept) and stored in the same database.
3. **Restore:** choose a backup file (or a server snapshot), type `RESTORE` and confirm. A safety snapshot of the current data is created first.

If the website or database is lost completely:
```text
new database → npm run db:init → sign in as admin → Backup & Restore → restore from file
```

> Backup files contain password hashes and personal data. Store them securely.

## Security notes

- Passwords are hashed with **bcrypt**; sessions use **JWT** (12 hours).
- Every route is protected by a **role guard**; deleted users are locked out immediately.
- Login and "forgot password" are **rate limited**; HTTP headers are hardened with **helmet**.
- Generated 4-digit passwords are intentionally simple for easy distribution: **users must change them** after the first login.
- Never commit `.env`; use a long random `JWT_SECRET` in production.

## Known limitations

- One student per project; one advisor and one examiner per project.
- Final submission is a link (GitHub / Drive); uploaded files are limited to 3 files × 4 MB in the discussion and guidelines.
- No email notifications (in-app only). "Forgot password" notifies the admin, who generates a new password.
- A rejected result also closes the project (same behavior as an accepted one).
- Server snapshots live in the same database as the data; keep downloaded backups as well.

## Roadmap

- [ ] Demo mode with one-click role logins and sample data
- [ ] About / landing page
- [ ] PDF export of results and reports
- [ ] Group projects
- [ ] Email notifications
- [ ] Automated tests and CI

## Troubleshooting

| Problem | Fix |
|---|---|
| `Access denied for user` on `db:init` | Check `DB_USER` / `DB_PASSWORD` in `backend/.env` and that MySQL is running |
| Login shows `403` or `Network Error` | Backend not running, or the port differs from `frontend/vite.config.js`; check `http://localhost:<PORT>/api/health` |
| `vite is not recognized` | Run `npm install` inside `frontend` first |
| Old page after update | Hard refresh (`Ctrl + F5`) and restart the frontend |
| CORS error in production | Set `CORS_ORIGIN` to the exact Vercel URL and redeploy the backend |
| First request is very slow on Render | Free plan is waking up; wait about a minute |

---

<div align="center">

Built by **<your name>** · [Portfolio](https://) · [GitHub](https://github.com/)

</div>
