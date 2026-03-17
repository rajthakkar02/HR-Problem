# 🎓 HireFlow v2.0 — Campus Recruitment Platform

A full-stack campus placement system with **role-based dashboards** for CEO, HR, and Students — plus AI-powered resume parsing that auto-builds candidate profiles from uploaded PDFs.

---

## 🚀 Quick Start

```bash
# 1. Install dependencies
cd backend  && npm install
cd ../frontend && npm install

# 2. Start backend (Terminal 1)
cd backend && npm run dev      # → http://localhost:5000

# 3. Start frontend (Terminal 2)
cd frontend && npm run dev     # → http://localhost:3000
```

On first start, the backend auto-creates `hireflow.db` with 12 seeded candidates, 7 companies, 7 job postings, interviews, offers, and feedback.

---

## 🔐 Demo Login Credentials

| Role | Email | Password |
|------|-------|----------|
| **CEO / Director** | ceo@hireflow.com | ceo123 |
| **HR / Placement Officer** | hr@hireflow.com | hr123 |
| **Student (Arjun Mehta)** | arjun.m@gmail.com | student123 |
| **Student (Vikram Singh)** | vikram.s@gmail.com | student123 |
| **Student (Aditya Kumar)** | aditya.k@gmail.com | student123 |

---

## 👥 Role-Based Dashboards

### 🟡 CEO / Director
- Company-wide placement KPIs (total placed, avg CTC, acceptance rate)
- Visual pipeline funnel across all stages
- Company-wise hiring breakdown with avg packages
- Top colleges and branch distribution charts
- Top AI-ranked candidates
- Active hiring drives calendar

### 🔵 HR / Placement Officer
- **Pipeline Board** — Kanban across Applied → Screened → Interview → Technical → Offer → Selected
- **Resume Screener** — AI-ranked list with skill filters, CGPA, score range sliders
- **Upload Resume** — Drag-and-drop PDF upload → auto-parse → review → create profile
- **Interviews** — Schedule with time slots, interviewer, location; auto Email + SMS sent
- **Communications** — Full message log; manual send Email/SMS
- Candidate detail drawer with feedback, stage control, skills

### 🟢 Student / Candidate
- Personal placement journey timeline (Applied → Selected)
- Profile completeness ring indicator
- Upcoming interview cards with location/round details
- HR feedback from interview rounds
- Offer letter accept/decline workflow
- Active Drives browser — skill match highlighting, eligibility check
- My Applications tracker with per-company status

---

## 📄 Resume Parser — What Gets Extracted

Upload any PDF resume and the system extracts:

| Field | Method |
|-------|--------|
| Name | Top lines, regex pattern matching |
| Email / Phone | Regex |
| CGPA | Multiple patterns (X/10, X/4, percentage) |
| College | Keyword matching (IIT, NIT, VIT, BITS…) |
| Degree | B.Tech, B.E, M.Tech, MBA, BCA… |
| Branch | CSE, IT, ECE, Mechanical, Data Science… |
| Graduation Year | Date range detection |
| Skills | 120+ skills across 8 categories |
| AI Score | Weighted: CGPA (30%) + Skills (35%) + Experience (15%) + Projects (12%) + Achievements (8%) |
| Experience | Internship/work mention detection |
| Projects | Bullet/section detection |
| Achievements | Awards, ranks, scholarships |

---

## 🗃️ API Endpoints

### Auth
| Method | Path | Access |
|--------|------|--------|
| POST | `/api/auth/login` | Public |
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/logout` | Auth |

### Resume
| Method | Path | Access |
|--------|------|--------|
| POST | `/api/resume/upload` | HR, CEO |

### Candidates
| Method | Path | Access |
|--------|------|--------|
| GET | `/api/candidates` | HR, CEO |
| GET | `/api/candidates/:id` | HR, CEO, own Student |
| POST | `/api/candidates` | HR, CEO |
| PATCH | `/api/candidates/:id/stage` | HR, CEO |
| DELETE | `/api/candidates/:id` | HR, CEO |

### Jobs / Companies
| GET | `/api/jobs` | All |
| POST | `/api/jobs` | HR, CEO |
| GET | `/api/companies` | All |

### Interviews / Comms / Feedback / Offers
All standard CRUD — see `backend/server.js` for full details.

### Student
| GET | `/api/my/profile` | Student |
| POST | `/api/my/apply` | Student |

### Stats
| GET | `/api/stats` | All (role-filtered in frontend) |

---

## 🏗️ Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                    REACT FRONTEND  ·  Vite  ·  :3000                │
│                                                                     │
│  ┌──────────────┐   ┌──────────────────┐   ┌───────────────────┐   │
│  │  🟡 CEO       │   │  🔵 HR Officer   │   │  🟢 Student       │   │
│  │  Dashboard   │   │  Dashboard       │   │  Dashboard        │   │
│  │              │   │                  │   │                   │   │
│  │ • KPIs       │   │ • Kanban Board   │   │ • Journey         │   │
│  │ • Analytics  │   │ • Screener       │   │ • My Drives       │   │
│  │ • Drive view │   │ • Upload Resume  │   │ • Interviews      │   │
│  │ • Top cands  │   │ • Interviews     │   │ • Feedback        │   │
│  │ • Suggest HR │   │ • Comms log      │   │ • Offers          │   │
│  │              │   │ • Create Drive ✨│   │ • Join by code    │   │
│  └──────────────┘   └──────────────────┘   └───────────────────┘   │
│                                                                     │
│         AuthContext.jsx · api.js · ui.jsx (design system)          │
└───────────────────────────────┬─────────────────────────────────────┘
                                │  HTTP  /api/*
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│                  EXPRESS BACKEND  ·  Node.js  ·  :5000              │
│                          server.js                                  │
│                                                                     │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────────┐   │
│  │  /auth   │  │ /drives  │  │ /resume  │  │  /candidates     │   │
│  │ login    │  │ list     │  │ upload   │  │  list / detail   │   │
│  │ register │  │ create   │  │ parse    │  │  create / stage  │   │
│  │ logout   │  │ pipeline │  │ own-pdf  │  │  feedback        │   │
│  └──────────┘  └──────────┘  └──────┬───┘  └──────────────────┘   │
│                                     │                               │
│  ┌──────────┐  ┌──────────┐         │      ┌──────────────────┐   │
│  │  /jobs   │  │ /comms   │         │      │  autoComm()      │   │
│  │ list     │  │ send     │         ▼      │  stage change    │   │
│  │ create   │  │ suggest  │  resumeParser  │  → Email + SMS   │   │
│  └──────────┘  └──────────┘  (pdf-parse +  └──────────────────┘   │
│                               AI scoring)                          │
│  ┌──────────┐  ┌──────────┐                                        │
│  │ /interviews│ │  /stats  │   Multer → uploads/  (PDF files)      │
│  │ schedule │  │  CEO view│                                        │
│  └──────────┘  └──────────┘                                        │
└───────────────────────────────┬─────────────────────────────────────┘
                                │  SQL queries  (better-sqlite3)
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│                        SQLite  ·  hireflow.db                       │
│                                                                     │
│   users          companies       drives ◄─── central entity        │
│   candidates     job_postings    drive_candidates  (bridge)         │
│   interviews     feedback        communications    offers           │
│                                                                     │
│   Key relationships:                                                │
│   drives ──< drive_candidates >── candidates                        │
│   drives ──< job_postings                                           │
│   candidates ──< interviews, feedback, offers, communications       │
└─────────────────────────────────────────────────────────────────────┘
```

### AI Score Formula

```
AI Score = CGPA (30%) + Skills (35%) + Experience (15%) + Projects (12%) + Achievements (8%)
           └─────────────────────────────── clamped 45 – 99 ──────────────────────────────┘
```

### Candidate Pipeline Stages

```
Applied ──► Screened ──► Interview ──► Technical ──► Offer ──► Selected
                                                         └──► Rejected
```

### File Structure

```
recruitment-v2/
├── backend/
│   ├── server.js              ← Express REST API — all routes, auth, auto-comms
│   ├── db.js                  ← SQLite schema + seed data (4 drives, 12 candidates)
│   ├── utils/
│   │   └── resumeParser.js    ← PDF text extraction + AI scoring weights
│   └── uploads/               ← Uploaded resume PDFs stored here
└── frontend/
    └── src/
        ├── App.jsx            ← Role-based routing + sidebar
        ├── api.js             ← All fetch helpers
        ├── index.css          ← Dark theme CSS variables
        ├── contexts/
        │   └── AuthContext.jsx
        ├── components/
        │   └── ui.jsx         ← Design system (Av, Modal, Card, Btn, StageBadge…)
        └── pages/
            ├── Login.jsx      ← 3-role card selector + invite code field
            ├── ceo/
            │   └── Dashboard.jsx   ← Overview, Drive Analytics, Top Candidates
            ├── hr/
            │   ├── Dashboard.jsx   ← Pipeline, Screener, Interviews, Comms
            │   └── ResumeUpload.jsx
            └── student/
                └── Dashboard.jsx   ← Journey, My Drives, Interviews, Feedback
```

---

## 🔧 Extending

- **Real email**: add Nodemailer to `sendAutoComm()` in `server.js`
- **Real SMS**: add Twilio to `sendAutoComm()` in `server.js`
- **Better AI scoring**: replace weight formula in `resumeParser.js` with an NLP/LLM call
- **PostgreSQL**: swap `better-sqlite3` for `pg` — SQL is compatible
- **More stages**: edit `STAGES` in `server.js` and `STAGE_CFG` in `ui.jsx`
