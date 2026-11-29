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

 
## Deployment (free: Vercel + TiDB Cloud)

The frontend and the API run together as **one Vercel project**; the database is a free MySQL-compatible **TiDB Cloud** instance.


## Live demo

https://upms-eta.vercel.app/ 
The login page has a **Try the demo** section: pick a role and explore the system with sample data (no account needed).

The demo is **view-only**.  
## Portfolio Link:  
https://samuel-muleta-portfolio.vercel.app/
