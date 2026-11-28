# 🎓 UPMS – Undergraduate Project Management System

**Stack:** Node.js + Express (backend) · React + Vite (frontend) · MySQL · JWT auth · GitHub · Vercel / Render

```
upms/
├── backend/                 # REST API (Node.js, Express)
│   ├── src/
│   │   ├── config/db.js         # MySQL pool
│   │   ├── middleware/auth.js   # JWT + role guard
│   │   ├── routes/              # auth, admin, coordinator, advisor, examiner, student, common
│   │   ├── utils/helpers.js     # 4-digit password, Excel import, grading, SQL helpers
│   │   ├── scripts/init-db.js   # creates tables + first admin
│   │   ├── schema.sql           # database schema (also usable in MySQL Workbench)
│   │   └── server.js
│   ├── .env.example
│   └── vercel.json
├── frontend/                # React app (Vite)
│   ├── src/{pages,components,context,api.js,App.jsx,index.css}
│   ├── vercel.json
│   └── .env.example
├── render.yaml              # optional backend deploy blueprint
└── README.md
```

## 1. Qophii (Requirements)
- Node.js 18+ (https://nodejs.org)  ·  VS Code  ·  Git
- MySQL Server + **MySQL Workbench** (XAMPP hin barbaachisu)

## 2. Computer keessatti oofuu (Local run)

### a) Database
1. MySQL Workbench banii connection keessan seenaa.
2. (Filannoo) Workbench keessatti `CREATE DATABASE upms CHARACTER SET utf8mb4;` fiigi. (Script `db:init` ofumaan illee kan uumu dha.)

### b) Backend
```bash
cd backend
npm install
cp .env.example .env        # Windows: copy .env.example .env
```
`.env` banii `DB_USER`, `DB_PASSWORD`, `JWT_SECRET` sirreessi. Itti aansee:
```bash
npm run db:init             # table hunda + Admin jalqabaa uuma (password terminal irratti agarsiisa!)
npm run dev                 # http://localhost:5000
```

### c) Frontend (terminal haaraa)
```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173
```
Browser irratti `http://localhost:5173` bani → Admin code (`admin`) fi password terminal irratti argatte fayyadamii seeni.

## 2b. Version haaraatti ceesisuu (database durii qabda yoo ta'e)
Yoo database duraan uumte jiraate, `backend` keessatti `npm run db:init` irra deebi'ii fiigi. Data kee hin balleessu; table haaraa fi column haaraa qofa dabala (notification, defense question, profile picture, forgot password).

**Logo Ambo:** `frontend/public/ambo-logo.png` jira (screenshot irraa kan cuttame, qulqullina xiqqaa). Logo qulqulluu qabaatte, maqaa wal-fakkaatuun bakka sana bu'isi.

## 3. Akkaataa itti hojjetu
1. **Admin** → Users keessatti Coordinator, Advisor, Examiner, Student (Add yookaan Excel Import) uuma. Password 4-digit ofumaan uumama; CSV download godhee ni raabsa. User hiikkuu (Delete) → **Archive** keessa ol-kaa'ama; booda Restore gochuun ni danda'ama.
2. **Coordinator** → Students import, Project title uumuu/Excel import, Student↔Advisor↔Examiner ramaduu, Deadline fi Instruction maxxansuu; examiner'n bu'aa erge sana ilaalee **Release** gochuun barataaf ni kenna (yookaan Examiner'tti deebisa).
3. **Advisor** → barattoota isaaf ramadaman ilaala, progress dubbisa, feedback kenna, guideline fi reference ni ergaa.
4. **Student** → project isaa ilaala, progress report advisor'f erga, xumura irratti link (GitHub/Drive) examiner'f submit godha, bu'aan erga release ta'e booda ni argata.
5. **Examiner** → project xumurame ilaala, **defense question barataaf ergee deebii isaa arga**, qabxii (Documentation 30 + Implementation 40 + Defense 30 = 100), approve/reject kenna, Coordinator'f submit godha. Defense question malee barataa wajjin hin walqunnamu. Result Coordinator'f erga booda deebi'ee hin argu (Coordinator deebisee yoo kenneef malee).

Grade: 90+ A+, 85 A, 80 A-, 75 B+, 70 B, 65 B-, 60 C+, 50 C, 45 D, <45 F. (`backend/src/utils/helpers.js` → `gradeOf` keessatti jijjiiruu dandeessa.)

### Excel template
Sirna keessatti "Download template" tuquun fayyada. Columns:
- Users: `user_code, full_name, email, role`
- Students: `user_code, full_name, email`
- Projects: `title, description, student_code, advisor_code, examiner_code`

## 4. GitHub'tti ol-kaa'uu
```bash
cd upms
git init
git add .
git commit -m "UPMS first version"
git branch -M main
git remote add origin https://github.com/<username>/upms.git
git push -u origin main
```
(`.env` ol hin kaa'amu – `.gitignore` keessa jira.)

## 5. Hosting (bilisaan, yeroo dheeraaf)
Free tier'oonni yeroo yeroon jijjiiramu; amma mirkaneessaa.

**Database (cloud MySQL):** TiDB Cloud Serverless yookaan Aiven free MySQL fayyadami (MySQL-compatible). Host, port, user, password, DB name fudhadhu, `DB_SSL=true` godhi. Computer kee irraa `backend/.env` keessatti kana galchiitii `npm run db:init` fiigi → table fi admin cloud DB irratti uumama.

**Backend – Render (filannoo 1):**
1. render.com → New → Web Service → GitHub repo kee filadhu. Root Directory: `backend`, Build: `npm install`, Start: `npm start`.
2. Environment variables: `JWT_SECRET`, `CORS_ORIGIN` (URL Vercel keessan), `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL=true`.
3. Free plan'n daqiiqaa 15 booda boqonnaa ni fudhata (gaafa jalqabaa ni suuta). Kana hambisuuf https://uptimerobot.com irratti `https://<your>.onrender.com/api/health` daqiiqaa 5 5n ping godhi.

**Backend – Vercel (filannoo 2):** Vercel keessatti project haaraa → Root Directory `backend` → env variables armaan olii. (`backend/vercel.json` qophaa'eera. Import Excel guddaan yeroo 10s ol ta'e Render filadhu.)

**Frontend – Vercel:**
1. vercel.com → Add New → Project → repo kee → Root Directory: `frontend` (Framework: Vite).
2. Environment variable: `VITE_API_URL = https://<backend-url>/api`
3. Deploy. Booda `CORS_ORIGIN` backend irratti URL Vercel kana ta'uu isaa mirkaneessi.

## 6. Nageenya
- Password 4-digit salphaa waan ta'eef: ba'uu jalqabaa booda **My Account** keessatti jijjiiruu; login attempts daangeffameera (rate-limit); password hash (bcrypt) taasifamee kuufama.
- `JWT_SECRET` dheeraa fi icciitii godhi. Admin jalqabaa password isaa jijjiiri.

## 7. Dhimma beekamu
- File upload hin jiru: barataan GitHub/Drive link submit godha (hosting bilisaa irratti file kuusuun hin mijaa'u).
- Barataan tokko project tokko qofa qaba.

## 8. Amaloota dabalataa
- Login page Ambo University bifaan, password show/hide (ikoonii ija), **Forgot password** (Admin'f request erga, Admin password haaraa 4-digit uuma).
- Top-right: Dark/Light mode, Notification (bell), suuraa profile + maqaa guutuu + Logout. Profile picture "My Account" keessatti ol-fe'ama.
- Notification: project ramadame, progress/feedback, final submit, defense question/deebii, result submit/release, deadline/instruction haaraa.
- Instruction title filannoodha.

## 9. Version 3: jijjiirama
- **Student:** menu `My Project` (Title, Advisor, Deadline + defense question + final submission), `Discussion` (Progress & feedback, text/link/file), `Result` (grade, total, decision; comment hin jiru). Result release erga ta'ee booda deadline, guideline fi discussion student irraa ofumaan dhokata.
- **Advisor:** Student name, Title, Deadline, Progress & feedback (file waliin), history dhuma irratti balleessuu (optional), Final submission (grade kennamutti qofa; achi booda hin mul'atu). Guideline advisor irraa kaafameera (Coordinator hojii isaati).
- **Coordinator:** Project uumuu irratti description fi examiner optional. `Guidelines` = text/link/file barattootaaf erguu + `+ New deadline` button.
- **Admin:** Archive irraa restore ta'an ni dhokatu. **Backup & Restore**: file backup download, snapshot server irratti (guyyaa guyyaan ofumaan, 7 dhumaa), file irraa restore.
- File (4 MB, 3 hanga) database keessa kuufama. Vercel serverless irratti body 4.5 MB waan ta'eef backend Render irratti fayyadami.

### Backup akka tasaa fail ta'e
1. `Backup & Restore` → **Download backup now** → file `.json.gz` computer/Drive keessa kaa'i (torbaan tokko + deadline dura).
2. Website/DB haaraa ta'e: `npm run db:init` fiigi (table + admin haaraa), Admin'iin seenii **Restore from a backup file** → file filadhu → `RESTORE` barreessi.
3. Admin password hin yaadanne yoo ta'e: `.env` keessatti `ADMIN_PASSWORD` kaa'ii `npm run db:init` DB haaraa irratti fiigi.
