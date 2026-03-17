const Database = require("better-sqlite3");
const path = require("path");

const db = new Database(path.join(__dirname, "hireflow.db"));
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// ═══════════════════════════════════════════════════════════════════
// SCHEMA
// ═══════════════════════════════════════════════════════════════════
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL,
    email       TEXT NOT NULL UNIQUE,
    password    TEXT NOT NULL,
    role        TEXT NOT NULL CHECK(role IN ('ceo','hr','student')),
    company_id  INTEGER,
    avatar_idx  INTEGER DEFAULT 0,
    created_at  DATETIME DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS companies (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    name         TEXT NOT NULL,
    industry     TEXT,
    logo_color   TEXT DEFAULT '#4f86f7',
    description  TEXT,
    website      TEXT,
    package_min  REAL DEFAULT 3.0,
    package_max  REAL DEFAULT 20.0,
    created_at   DATETIME DEFAULT (datetime('now'))
  );

  -- A "drive" = one campus or off-campus recruitment event
  CREATE TABLE IF NOT EXISTS drives (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    company_id   INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    name         TEXT NOT NULL,
    type         TEXT NOT NULL CHECK(type IN ('campus','offcampus')),
    college      TEXT,            -- for campus drives
    drive_date   TEXT,
    deadline     TEXT,
    status       TEXT DEFAULT 'Active' CHECK(status IN ('Active','Completed','Cancelled')),
    description  TEXT,
    invite_code  TEXT UNIQUE,     -- students use this to join
    created_at   DATETIME DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS job_postings (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    company_id     INTEGER REFERENCES companies(id) ON DELETE CASCADE,
    drive_id       INTEGER REFERENCES drives(id) ON DELETE CASCADE,
    title          TEXT NOT NULL,
    description    TEXT,
    required_skills TEXT DEFAULT '[]',
    min_cgpa       REAL DEFAULT 6.0,
    package        TEXT,
    type           TEXT DEFAULT 'Full-time',
    openings       INTEGER DEFAULT 1,
    status         TEXT DEFAULT 'Open',
    created_at     DATETIME DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS candidates (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id        INTEGER REFERENCES users(id) ON DELETE SET NULL,
    name           TEXT NOT NULL,
    email          TEXT NOT NULL UNIQUE,
    phone          TEXT,
    role           TEXT NOT NULL,
    experience     INTEGER DEFAULT 0,
    skills         TEXT DEFAULT '[]',
    stage          TEXT DEFAULT 'Applied',
    score          INTEGER DEFAULT 0,
    cgpa           REAL,
    college        TEXT,
    degree         TEXT,
    branch         TEXT,
    grad_year      TEXT,
    resume_path    TEXT,
    resume_text    TEXT,
    applied_at     TEXT DEFAULT (date('now')),
    created_at     DATETIME DEFAULT (datetime('now'))
  );

  -- Links a candidate to a specific drive with their stage in that drive
  CREATE TABLE IF NOT EXISTS drive_candidates (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    drive_id     INTEGER NOT NULL REFERENCES drives(id) ON DELETE CASCADE,
    candidate_id INTEGER NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    job_id       INTEGER REFERENCES job_postings(id),
    stage        TEXT DEFAULT 'Applied',
    source       TEXT DEFAULT 'applied' CHECK(source IN ('applied','uploaded','invited')),
    applied_at   DATETIME DEFAULT (datetime('now')),
    UNIQUE(drive_id, candidate_id)
  );

  CREATE TABLE IF NOT EXISTS interviews (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    candidate_id INTEGER NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    drive_id     INTEGER REFERENCES drives(id),
    job_id       INTEGER REFERENCES job_postings(id),
    slot         TEXT NOT NULL,
    interviewer  TEXT NOT NULL,
    location     TEXT DEFAULT 'Zoom',
    round        TEXT DEFAULT 'Technical',
    status       TEXT DEFAULT 'Scheduled',
    notes        TEXT,
    created_at   DATETIME DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS communications (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    candidate_id INTEGER NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    drive_id     INTEGER REFERENCES drives(id),
    type         TEXT NOT NULL CHECK(type IN ('Email','SMS')),
    subject      TEXT NOT NULL,
    body         TEXT,
    status       TEXT DEFAULT 'Delivered',
    sent_by      TEXT DEFAULT 'System',
    sent_at      DATETIME DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS feedback (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    candidate_id INTEGER NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    drive_id     INTEGER REFERENCES drives(id),
    reviewer     TEXT NOT NULL,
    rating       INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
    comment      TEXT NOT NULL,
    round        TEXT DEFAULT 'Technical',
    created_at   DATETIME DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS offers (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    candidate_id INTEGER NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    job_id       INTEGER REFERENCES job_postings(id),
    drive_id     INTEGER REFERENCES drives(id),
    package_lpa  REAL,
    joining_date TEXT,
    status       TEXT DEFAULT 'Pending',
    issued_at    DATETIME DEFAULT (datetime('now'))
  );
`);

// ═══════════════════════════════════════════════════════════════════
// SEED
// ═══════════════════════════════════════════════════════════════════
const existing = db.prepare("SELECT COUNT(*) as n FROM users").get();
if (existing.n === 0) {

  /* ── Company ── */
  const insCo = db.prepare(`INSERT INTO companies (name,industry,logo_color,package_min,package_max) VALUES (?,?,?,?,?)`);
  const co = insCo.run("TechCorp Solutions", "Technology", "#4f86f7", 5, 40);
  const coId = co.lastInsertRowid;

  /* ── Users ── */
  const insU = db.prepare(`INSERT INTO users (name,email,password,role,company_id,avatar_idx) VALUES (?,?,?,?,?,?)`);
  insU.run("Alex Director",    "ceo@hireflow.com",       "ceo123",       "ceo",     coId, 0);
  insU.run("Priya Sharma HR",  "hr@hireflow.com",        "hr123",        "hr",      coId, 1);
  insU.run("Rahul Placement",  "placement@hireflow.com", "hr123",        "hr",      coId, 2);

  const s1 = insU.run("Arjun Mehta",     "arjun.m@gmail.com",   "student123", "student", null, 3);
  const s2 = insU.run("Sneha Patel",     "sneha.p@gmail.com",   "student123", "student", null, 4);
  const s3 = insU.run("Vikram Singh",    "vikram.s@gmail.com",  "student123", "student", null, 5);
  const s4 = insU.run("Meera Joshi",     "meera.j@gmail.com",   "student123", "student", null, 0);
  const s5 = insU.run("Kavya Nair",      "kavya.n@gmail.com",   "student123", "student", null, 1);
  const s6 = insU.run("Rohan Das",       "rohan.d@gmail.com",   "student123", "student", null, 2);
  const s7 = insU.run("Aditya Kumar",    "aditya.k@gmail.com",  "student123", "student", null, 3);
  const s8 = insU.run("Divya Reddy",     "divya.r@gmail.com",   "student123", "student", null, 4);
  const s9 = insU.run("Pooja Iyer",      "pooja.i@gmail.com",   "student123", "student", null, 5);

  /* ── Drives ── */
  const insDr = db.prepare(`INSERT INTO drives (company_id,name,type,college,drive_date,deadline,status,invite_code) VALUES (?,?,?,?,?,?,?,?)`);
  const d1 = insDr.run(coId, "NIT Surat Campus Drive 2025",        "campus",    "NIT Surat",          "Apr 10, 2025","Apr 5, 2025",  "Active",    "NITSRT25");
  const d2 = insDr.run(coId, "IIT Gandhinagar Campus Drive 2025",  "campus",    "IIT Gandhinagar",    "Apr 15, 2025","Apr 10, 2025", "Active",    "IITGN25");
  const d3 = insDr.run(coId, "Off-Campus Drive — Spring 2025",     "offcampus", null,                 "Apr 20, 2025","Apr 18, 2025", "Active",    "OFFSPR25");
  const d4 = insDr.run(coId, "BITS Pilani Campus Drive 2024",      "campus",    "BITS Pilani",        "Dec 10, 2024","Dec 5, 2024",  "Completed", "BITSPL24");

  const d1id=d1.lastInsertRowid, d2id=d2.lastInsertRowid, d3id=d3.lastInsertRowid, d4id=d4.lastInsertRowid;

  /* ── Job Postings per drive ── */
  const insJ = db.prepare(`INSERT INTO job_postings (company_id,drive_id,title,required_skills,min_cgpa,package,type,openings) VALUES (?,?,?,?,?,?,?,?)`);
  const j1  = insJ.run(coId, d1id, "Software Engineer",         JSON.stringify(["Java","Python","Data Structures"]),          7.0, "₹8–14 LPA",  "Full-time",   8);
  const j2  = insJ.run(coId, d1id, "Data Analyst",              JSON.stringify(["Python","SQL","Tableau","Statistics"]),       7.5, "₹6–10 LPA",  "Full-time",   5);
  const j3  = insJ.run(coId, d2id, "ML Engineer",               JSON.stringify(["Python","TensorFlow","Deep Learning"]),       8.0, "₹15–22 LPA", "Full-time",   4);
  const j4  = insJ.run(coId, d2id, "Backend Developer",         JSON.stringify(["Node.js","PostgreSQL","Docker"]),             7.5, "₹12–18 LPA", "Full-time",   6);
  const j5  = insJ.run(coId, d3id, "Frontend Developer",        JSON.stringify(["React","TypeScript","CSS"]),                  0,   "₹10–16 LPA", "Full-time",   10);
  const j6  = insJ.run(coId, d3id, "DevOps Engineer",           JSON.stringify(["Docker","Kubernetes","AWS","CI/CD"]),         0,   "₹12–20 LPA", "Full-time",   5);
  const j7  = insJ.run(coId, d4id, "Full Stack Developer",      JSON.stringify(["React","Node.js","PostgreSQL"]),              8.0, "₹14–20 LPA", "Full-time",   6);

  /* ── Candidates ── */
  const insC = db.prepare(`
    INSERT INTO candidates (user_id,name,email,phone,role,experience,skills,stage,score,cgpa,college,degree,branch,grad_year,applied_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
  `);
  const cdata = [
    [s1.lastInsertRowid,"Arjun Mehta",    "arjun.m@gmail.com",  "+91 9876543210","Software Engineer",  1,["Python","Java","React","Node.js","SQL","Git","Algorithms","Data Structures"],       "Interview", 85,8.2,"NIT Surat",      "B.Tech","Computer Science Engineering","2025","2025-03-08"],
    [s2.lastInsertRowid,"Sneha Patel",    "sneha.p@gmail.com",  "+91 9876543211","Frontend Developer", 0,["React","Figma","CSS","JavaScript","HTML","TypeScript","Vue"],                       "Screened",  78,7.8,"NIT Surat",      "B.Tech","Information Technology",        "2025","2025-03-14"],
    [s3.lastInsertRowid,"Vikram Singh",   "vikram.s@gmail.com", "+91 9876543212","ML Engineer",        1,["Python","TensorFlow","Scikit-learn","Deep Learning","Data Science","SQL","Pandas"], "Technical", 93,9.1,"IIT Gandhinagar","B.Tech","Computer Science Engineering","2025","2025-03-05"],
    [s4.lastInsertRowid,"Meera Joshi",    "meera.j@gmail.com",  "+91 9876543213","Data Analyst",       2,["Excel","SQL","Tableau","Analytics","Python","Statistics","Power BI"],               "Offer",     88,8.5,"NIT Surat",      "MBA",  "Finance",                        "2025","2025-03-01"],
    [s5.lastInsertRowid,"Kavya Nair",     "kavya.n@gmail.com",  "+91 9876543214","Frontend Developer", 0,["React","Flutter","CSS","TypeScript","Firebase"],                                    "Applied",   74,7.4,"NIT Surat",      "B.Tech","Computer Science Engineering","2025","2025-03-15"],
    [s6.lastInsertRowid,"Rohan Das",      "rohan.d@gmail.com",  "+91 9876543215","DevOps Engineer",    1,["Docker","Kubernetes","AWS","CI/CD","Linux","Python","Bash"],                        "Screened",  82,8.0,"IIT Gandhinagar","B.E",  "Computer Science Engineering","2025","2025-03-11"],
    [s7.lastInsertRowid,"Aditya Kumar",   "aditya.k@gmail.com", "+91 9876543216","Full Stack Dev",     2,["React","Node.js","PostgreSQL","Docker","TypeScript","GraphQL","AWS"],               "Selected",  95,9.3,"BITS Pilani",    "B.Tech","Computer Science Engineering","2025","2025-02-28"],
    [s8.lastInsertRowid,"Divya Reddy",    "divya.r@gmail.com",  "+91 9876543217","Data Analyst",       0,["Python","SQL","Tableau","Statistics","Power BI","Excel"],                           "Applied",   76,7.6,"NIT Surat",      "B.Tech","Information Technology",        "2025","2025-03-15"],
    [s9.lastInsertRowid,"Pooja Iyer",     "pooja.i@gmail.com",  "+91 9876543218","ML Engineer",        1,["Python","PyTorch","NLP","Transformers","Deep Learning"],                            "Interview", 91,9.0,"IIT Gandhinagar","B.Tech","AI & Machine Learning",          "2025","2025-03-10"],
    [null, "Sanjay Gupta","sanjay.g@gmail.com","+91 9876543219","Backend Developer",2,["Java","Spring Boot","MySQL","Redis","Microservices","Docker"],              "Screened",  89,8.7,"NIT Trichy",     "B.Tech","Computer Science Engineering","2025","2025-03-07"],
    [null, "Ananya Krishna","ananya.k@gmail.com","+91 9876543220","Data Analyst",   0,["Python","SQL","Tableau","Power BI","Statistics"],                           "Applied",   80,8.1,"NIT Surat",      "B.Sc", "Data Science",                   "2025","2025-03-16"],
    [null, "Raj Patel",  "raj.p@gmail.com",     "+91 9876543221","Software Engineer",1,["Java","Python","MySQL","REST API","Spring Boot"],                          "Applied",   77,7.7,"DDIT Nadiad",    "B.E",  "Information Technology",          "2025","2025-03-16"],
  ];
  const tx = db.transaction(rows => {
    const ids=[];
    for(const r of rows){
      const x=insC.run(r[0],r[1],r[2],r[3],r[4],r[5],JSON.stringify(r[6]),r[7],r[8],r[9],r[10],r[11],r[12],r[13],r[14]);
      ids.push(x.lastInsertRowid);
    }
    return ids;
  });
  const cids = tx(cdata);
  // cids: 0=Arjun,1=Sneha,2=Vikram,3=Meera,4=Kavya,5=Rohan,6=Aditya,7=Divya,8=Pooja,9=Sanjay,10=Ananya,11=Raj

  /* ── Drive-Candidates (who applied to which drive) ── */
  const insDC = db.prepare(`INSERT INTO drive_candidates (drive_id,candidate_id,job_id,stage,source) VALUES (?,?,?,?,?)`);
  // NIT Surat Drive
  insDC.run(d1id,cids[0],j1.lastInsertRowid,"Interview","applied");
  insDC.run(d1id,cids[1],j5.lastInsertRowid,"Screened","applied");
  insDC.run(d1id,cids[3],j2.lastInsertRowid,"Offer","applied");
  insDC.run(d1id,cids[4],j5.lastInsertRowid,"Applied","applied");
  insDC.run(d1id,cids[7],j2.lastInsertRowid,"Applied","applied");
  insDC.run(d1id,cids[10],j2.lastInsertRowid,"Applied","uploaded");
  insDC.run(d1id,cids[11],j1.lastInsertRowid,"Applied","applied");
  // IIT Gandhinagar Drive
  insDC.run(d2id,cids[2],j3.lastInsertRowid,"Technical","applied");
  insDC.run(d2id,cids[5],j4.lastInsertRowid,"Screened","applied");
  insDC.run(d2id,cids[8],j3.lastInsertRowid,"Interview","applied");
  insDC.run(d2id,cids[9],j4.lastInsertRowid,"Screened","uploaded");
  // Off-campus Drive
  insDC.run(d3id,cids[0],j5.lastInsertRowid,"Screened","applied");
  insDC.run(d3id,cids[5],j6.lastInsertRowid,"Applied","applied");
  insDC.run(d3id,cids[9],j6.lastInsertRowid,"Screened","applied");
  insDC.run(d3id,cids[11],j5.lastInsertRowid,"Applied","applied");
  // BITS (completed)
  insDC.run(d4id,cids[6],j7.lastInsertRowid,"Selected","applied");

  /* ── Interviews ── */
  const insIv = db.prepare(`INSERT INTO interviews (candidate_id,drive_id,job_id,slot,interviewer,location,round) VALUES (?,?,?,?,?,?,?)`);
  insIv.run(cids[0],d1id,j1.lastInsertRowid,"Apr 10, 10:00 AM","Priya Sharma",  "Google Meet",   "Technical Round 1");
  insIv.run(cids[2],d2id,j3.lastInsertRowid,"Apr 12, 2:00 PM", "Rahul Kumar",   "Zoom",          "Technical Round 2");
  insIv.run(cids[8],d2id,j3.lastInsertRowid,"Apr 12, 4:00 PM", "Ankit Gupta",   "Microsoft Teams","HR Round");

  /* ── Feedback ── */
  const insFb = db.prepare(`INSERT INTO feedback (candidate_id,drive_id,reviewer,rating,comment,round) VALUES (?,?,?,?,?,?)`);
  insFb.run(cids[0],d1id,"Priya Sharma", 5,"Outstanding DSA skills. Nailed every question.",  "Technical Round 1");
  insFb.run(cids[0],d1id,"Dev R.",       4,"Good comms, minor system design gaps.",            "HR Round");
  insFb.run(cids[2],d2id,"Tech Lead",    5,"Best ML candidate this season. Hire immediately.", "Technical Round 2");
  insFb.run(cids[6],d4id,"HR Team",      5,"Cleared all rounds. Exceptional full-stack depth.","Final Round");
  insFb.run(cids[3],d1id,"CEO",          5,"Perfect BA fit. Strategic thinker.",               "Final Round");

  /* ── Offers ── */
  const insOf = db.prepare(`INSERT INTO offers (candidate_id,job_id,drive_id,package_lpa,joining_date,status) VALUES (?,?,?,?,?,?)`);
  insOf.run(cids[6],j7.lastInsertRowid,d4id,18.0,"Jun 1, 2025", "Accepted");
  insOf.run(cids[3],j2.lastInsertRowid,d1id,8.5, "Jul 1, 2025", "Pending");

  /* ── Communications ── */
  const insCm = db.prepare(`INSERT INTO communications (candidate_id,drive_id,type,subject,status,sent_by) VALUES (?,?,?,?,?,?)`);
  insCm.run(cids[0],d1id,"Email","Welcome to NIT Surat Campus Drive — Application received", "Delivered","System");
  insCm.run(cids[0],d1id,"Email","Interview confirmed: Apr 10, 10:00 AM",                   "Delivered","System");
  insCm.run(cids[2],d2id,"SMS",  "Technical round reminder for tomorrow",                    "Delivered","System");
  insCm.run(cids[3],d1id,"Email","Congratulations! Offer letter from TechCorp",              "Delivered","HR");
  insCm.run(cids[6],d4id,"Email","Welcome aboard — onboarding details enclosed",             "Delivered","HR");

  console.log("✅ HireFlow v3 database seeded successfully");
}

module.exports = db;
