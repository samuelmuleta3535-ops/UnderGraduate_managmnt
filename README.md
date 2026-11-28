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
npm run dev

# 2. Frontend (new terminal)
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 and sign in with the admin account printed by `db:init`.

## Deployment

Frontend on Vercel, backend on Render, database on any MySQL-compatible service (for example TiDB Cloud). Set `VITE_API_URL` on the frontend and the `DB_*`, `JWT_SECRET` and `CORS_ORIGIN` variables on the backend.

## Live demo

_Coming soon._
