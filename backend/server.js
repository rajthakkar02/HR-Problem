const express  = require("express");
const cors     = require("cors");
const multer   = require("multer");
const path     = require("path");
const fs       = require("fs");
const { v4: uuidv4 } = require("uuid");
const db       = require("./db");
const { parseResumeText } = require("./utils/resumeParser");

const app  = express();
const PORT = process.env.PORT || 5000;
app.use(cors());
app.use(express.json());

/* ── Uploads ─────────────────────────────────────────────────────── */
const UPLOAD_DIR = path.join(__dirname, "uploads");
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
const storage = multer.diskStorage({
  destination: (_q,_f,cb) => cb(null, UPLOAD_DIR),
  filename:    (_q, f,cb) => cb(null, `${uuidv4()}${path.extname(f.originalname)}`),
});
const upload = multer({ storage, limits:{ fileSize:5*1024*1024 } });
app.use("/uploads", express.static(UPLOAD_DIR));

/* ── Auth (in-memory sessions) ───────────────────────────────────── */
const SESSIONS = new Map();

function createSession(user) {
  const token = uuidv4();
  SESSIONS.set(token, { userId:user.id, role:user.role, email:user.email, name:user.name, company_id:user.company_id });
  return token;
}

function auth(req, res, next) {
  const token = req.headers.authorization?.replace("Bearer ","");
  if (!token || !SESSIONS.has(token)) return res.status(401).json({ error:"Unauthorized" });
  req.user = SESSIONS.get(token);
  next();
}

function role(...roles) {
  return (req,res,next) => roles.includes(req.user.role) ? next() : res.status(403).json({ error:"Forbidden" });
}

/* ── Auto-comm helper ────────────────────────────────────────────── */
const STAGE_MSGS = {
  Screened:  { subj:"Your profile has been shortlisted", body:"Great news! Your profile has been shortlisted for the next round. We will share further details shortly." },
  Interview: { subj:"Interview invitation — check your schedule", body:"You have been invited for an interview. Please check the details in your student dashboard." },
  Technical: { subj:"Technical assessment scheduled", body:"Your technical assessment has been scheduled. Please prepare thoroughly and review the job requirements." },
  Offer:     { subj:"Congratulations — an offer is coming your way!", body:"We are delighted to inform you that an offer letter will be issued to you. Our HR team will reach out with the details." },
  Selected:  { subj:"Welcome to the team!", body:"Congratulations! You have been selected. Please check your email for onboarding details." },
  Rejected:  { subj:"Update on your application", body:"Thank you for participating in the recruitment process. We appreciate your time and wish you the very best in your future endeavors." },
};
function autoComm(candidateId, stage, driveId=null, sentBy="System") {
  const m = STAGE_MSGS[stage];
  if (!m) return;
  db.prepare(`INSERT INTO communications (candidate_id,drive_id,type,subject,body,status,sent_by) VALUES (?,?,'Email',?,?,'Delivered',?)`)
    .run(candidateId, driveId, m.subj, m.body, sentBy);
}

// ═══════════════════════════════════════════════════════════════════
// AUTH
// ═══════════════════════════════════════════════════════════════════

app.post("/api/auth/login", (req,res) => {
  const { email, password } = req.body;
  if (!email||!password) return res.status(400).json({ error:"email and password required" });
  const user = db.prepare("SELECT * FROM users WHERE email=?").get(email.toLowerCase().trim());
  if (!user||user.password!==password) return res.status(401).json({ error:"Invalid credentials" });
  // For student: find their candidate record and active drives
  let candidateId=null, activeDrives=[];
  if (user.role==="student") {
    const cand = db.prepare("SELECT id FROM candidates WHERE user_id=?").get(user.id);
    if (cand) {
      candidateId = cand.id;
      activeDrives = db.prepare("SELECT drive_id FROM drive_candidates WHERE candidate_id=?").all(cand.id).map(r=>r.drive_id);
    }
  }
  const token = createSession(user);
  res.json({ data:{ token, role:user.role, name:user.name, email:user.email, userId:user.id, candidateId, activeDrives, company_id:user.company_id } });
});

app.post("/api/auth/register", (req,res) => {
  const { name, email, password } = req.body;
  if (!name||!email||!password) return res.status(400).json({ error:"All fields required" });
  try {
    const info = db.prepare(`INSERT INTO users (name,email,password,role) VALUES (?,?,?,'student')`).run(name, email.toLowerCase(), password);
    const user = db.prepare("SELECT * FROM users WHERE id=?").get(info.lastInsertRowid);
    const token = createSession(user);
    res.status(201).json({ data:{ token, role:"student", name:user.name, email:user.email, userId:user.id, candidateId:null, activeDrives:[] } });
  } catch(e) {
    if (e.message.includes("UNIQUE")) return res.status(409).json({ error:"Email already registered" });
    res.status(500).json({ error:e.message });
  }
});

app.post("/api/auth/logout", auth, (req,res) => {
  SESSIONS.delete(req.headers.authorization?.replace("Bearer ",""));
  res.json({ message:"Logged out" });
});

// ═══════════════════════════════════════════════════════════════════
// DRIVES
// ═══════════════════════════════════════════════════════════════════

// List all drives (HR/CEO see company drives)
app.get("/api/drives", auth, (req,res) => {
  const { type, status } = req.query;
  let q = `
    SELECT d.*,
      COUNT(DISTINCT dc.candidate_id) total_candidates,
      COUNT(DISTINCT CASE WHEN dc.stage='Selected' THEN dc.candidate_id END) placed,
      COUNT(DISTINCT j.id) job_count
    FROM drives d
    LEFT JOIN drive_candidates dc ON dc.drive_id=d.id
    LEFT JOIN job_postings j ON j.drive_id=d.id
    WHERE d.company_id=?
  `;
  const params = [req.user.company_id||1];
  if (type)   { q+=" AND d.type=?";   params.push(type); }
  if (status) { q+=" AND d.status=?"; params.push(status); }
  q += " GROUP BY d.id ORDER BY d.drive_date DESC";
  res.json({ data: db.prepare(q).all(...params) });
});

// Single drive detail with full stats
app.get("/api/drives/:id", auth, (req,res) => {
  const d = db.prepare("SELECT * FROM drives WHERE id=?").get(req.params.id);
  if (!d) return res.status(404).json({ error:"Drive not found" });

  const jobs        = db.prepare("SELECT j.*,(SELECT COUNT(*) FROM drive_candidates WHERE job_id=j.id AND drive_id=j.drive_id) applicants FROM job_postings j WHERE j.drive_id=?").all(d.id).map(j=>({...j,required_skills:JSON.parse(j.required_skills||"[]")}));
  const byStage     = db.prepare("SELECT stage,COUNT(*) count FROM drive_candidates WHERE drive_id=? GROUP BY stage").all(d.id);
  const byBranch    = db.prepare("SELECT c.branch,COUNT(*) count FROM drive_candidates dc JOIN candidates c ON c.id=dc.candidate_id WHERE dc.drive_id=? AND c.branch!='' GROUP BY c.branch ORDER BY count DESC").all(d.id);
  const byRole      = db.prepare("SELECT c.role,COUNT(*) count,MAX(c.score) top_score,ROUND(AVG(c.score),1) avg_score FROM drive_candidates dc JOIN candidates c ON c.id=dc.candidate_id WHERE dc.drive_id=? GROUP BY c.role ORDER BY count DESC").all(d.id);
  const avgScore    = db.prepare("SELECT ROUND(AVG(c.score),1) n FROM drive_candidates dc JOIN candidates c ON c.id=dc.candidate_id WHERE dc.drive_id=?").get(d.id).n;
  const avgCgpa     = db.prepare("SELECT ROUND(AVG(c.cgpa),2) n FROM drive_candidates dc JOIN candidates c ON c.id=dc.candidate_id WHERE dc.drive_id=? AND c.cgpa IS NOT NULL").get(d.id).n;
  const offers      = db.prepare("SELECT COUNT(*) n FROM offers WHERE drive_id=?").get(d.id).n;
  const accepted    = db.prepare("SELECT COUNT(*) n FROM offers WHERE drive_id=? AND status='Accepted'").get(d.id).n;
  const avgPkg      = db.prepare("SELECT ROUND(AVG(package_lpa),1) n FROM offers WHERE drive_id=? AND status='Accepted'").get(d.id).n;
  const topByRole   = db.prepare(`
    SELECT c.*,dc.stage dc_stage,dc.job_id dc_job_id,j.title job_title
    FROM drive_candidates dc
    JOIN candidates c ON c.id=dc.candidate_id
    LEFT JOIN job_postings j ON j.id=dc.job_id
    WHERE dc.drive_id=?
    ORDER BY c.score DESC LIMIT 10
  `).all(d.id).map(c=>({...c,skills:JSON.parse(c.skills||"[]")}));

  res.json({ data:{ ...d, jobs, byStage, byBranch, byRole, avgScore, avgCgpa, offers, accepted, avgPkg, topByRole } });
});

// Create drive
app.post("/api/drives", auth, role("hr","ceo"), (req,res) => {
  const { name, type, college, drive_date, deadline, description } = req.body;
  const code = Math.random().toString(36).slice(2,8).toUpperCase();
  const info = db.prepare(`INSERT INTO drives (company_id,name,type,college,drive_date,deadline,description,invite_code) VALUES (?,?,?,?,?,?,?,?)`)
    .run(req.user.company_id||1, name, type||"campus", college||null, drive_date||"", deadline||"", description||"", code);
  const drive = db.prepare("SELECT * FROM drives WHERE id=?").get(info.lastInsertRowid);
  res.status(201).json({ data:drive });
});

// Update drive status
app.patch("/api/drives/:id/status", auth, role("hr","ceo"), (req,res) => {
  db.prepare("UPDATE drives SET status=? WHERE id=?").run(req.body.status, req.params.id);
  res.json({ data: db.prepare("SELECT * FROM drives WHERE id=?").get(req.params.id) });
});

// Student joins a drive by invite code
app.post("/api/drives/join", auth, role("student"), (req,res) => {
  const { invite_code, job_id } = req.body;
  const drive = db.prepare("SELECT * FROM drives WHERE invite_code=?").get(invite_code?.toUpperCase());
  if (!drive) return res.status(404).json({ error:"Invalid invite code" });
  if (drive.status!=="Active") return res.status(400).json({ error:"This drive is no longer active" });
  const cand = db.prepare("SELECT id FROM candidates WHERE user_id=?").get(req.user.userId);
  if (!cand) return res.status(400).json({ error:"Complete your profile first" });
  try {
    db.prepare("INSERT INTO drive_candidates (drive_id,candidate_id,job_id,stage,source) VALUES (?,?,?,?,'applied')").run(drive.id, cand.id, job_id||null, "Applied");
    autoComm(cand.id, "Applied", drive.id);
    res.status(201).json({ message:"Joined drive successfully", drive });
  } catch(e) {
    if (e.message.includes("UNIQUE")) return res.status(409).json({ error:"Already registered for this drive" });
    res.status(500).json({ error:e.message });
  }
});

// ═══════════════════════════════════════════════════════════════════
// CANDIDATES IN A DRIVE (HR pipeline)
// ═══════════════════════════════════════════════════════════════════

app.get("/api/drives/:id/candidates", auth, (req,res) => {
  const { stage, search, minScore, job_id, skills } = req.query;
  let q = `
    SELECT c.*,dc.stage dc_stage,dc.source,dc.job_id dc_job_id,dc.applied_at dc_applied,
      j.title job_title, j.package job_package
    FROM drive_candidates dc
    JOIN candidates c ON c.id=dc.candidate_id
    LEFT JOIN job_postings j ON j.id=dc.job_id
    WHERE dc.drive_id=?
  `;
  const p = [req.params.id];
  if (stage)    { q+=" AND dc.stage=?";     p.push(stage); }
  if (minScore) { q+=" AND c.score>=?";     p.push(+minScore); }
  if (job_id)   { q+=" AND dc.job_id=?";   p.push(+job_id); }
  if (search)   { q+=" AND (c.name LIKE ? OR c.role LIKE ? OR c.college LIKE ?)"; p.push(`%${search}%`,`%${search}%`,`%${search}%`); }
  q += " ORDER BY c.score DESC";

  let rows = db.prepare(q).all(...p).map(r=>({...r,skills:JSON.parse(r.skills||"[]")}));
  if (skills) {
    const rs = skills.split(",").map(s=>s.trim().toLowerCase());
    rows = rows.filter(r=>rs.every(sk=>r.skills.map(x=>x.toLowerCase()).includes(sk)));
  }

  // attach feedback count & avg
  const getFbAvg = db.prepare("SELECT ROUND(AVG(rating),1) avg, COUNT(*) cnt FROM feedback WHERE candidate_id=? AND drive_id=?");
  rows = rows.map(r => {
    const fb = getFbAvg.get(r.id, req.params.id);
    return { ...r, feedback_avg:fb?.avg, feedback_count:fb?.cnt||0 };
  });

  res.json({ data:rows, total:rows.length });
});

// Move stage WITHIN a drive
app.patch("/api/drives/:driveId/candidates/:candidateId/stage", auth, role("hr","ceo"), (req,res) => {
  const { stage } = req.body;
  const VALID = ["Applied","Screened","Interview","Technical","Offer","Selected","Rejected"];
  if (!VALID.includes(stage)) return res.status(400).json({ error:"Invalid stage" });
  db.prepare("UPDATE drive_candidates SET stage=? WHERE drive_id=? AND candidate_id=?").run(stage, req.params.driveId, req.params.candidateId);
  db.prepare("UPDATE candidates SET stage=? WHERE id=?").run(stage, req.params.candidateId);
  autoComm(+req.params.candidateId, stage, +req.params.driveId, req.user.name||"HR");
  res.json({ message:"Stage updated" });
});

// HR: add candidate to a drive manually (after uploading resume)
app.post("/api/drives/:id/add-candidate", auth, role("hr","ceo"), (req,res) => {
  const { candidate_id, job_id } = req.body;
  try {
    db.prepare("INSERT OR IGNORE INTO drive_candidates (drive_id,candidate_id,job_id,stage,source) VALUES (?,?,?,?,'uploaded')").run(req.params.id, candidate_id, job_id||null, "Applied");
    autoComm(candidate_id, "Applied", req.params.id, "HR");
    res.status(201).json({ message:"Candidate added to drive" });
  } catch(e) { res.status(500).json({ error:e.message }); }
});

// ═══════════════════════════════════════════════════════════════════
// RESUME UPLOAD
// ═══════════════════════════════════════════════════════════════════

app.post("/api/resume/upload", auth, role("hr","ceo"), upload.single("resume"), async (req,res) => {
  if (!req.file) return res.status(400).json({ error:"No file uploaded" });
  try {
    let text = "";
    const ext = path.extname(req.file.originalname).toLowerCase();
    if (ext===".pdf") {
      const pdfParse = require("pdf-parse");
      const buf = fs.readFileSync(req.file.path);
      text = (await pdfParse(buf)).text;
    } else {
      text = fs.readFileSync(req.file.path,"utf8").replace(/[^\x20-\x7E\n]/g," ");
    }
    if (!text||text.trim().length<20) return res.status(422).json({ error:"Could not extract text from resume. Please upload a PDF or TXT." });
    const parsed = parseResumeText(text);
    res.json({ data:{ ...parsed, resume_path:`/uploads/${req.file.filename}`, resume_text:text.slice(0,3000) } });
  } catch(e) {
    res.status(500).json({ error:"Failed to parse resume: "+e.message });
  }
});

// Student uploads own resume
app.post("/api/resume/upload-own", auth, role("student"), upload.single("resume"), async (req,res) => {
  if (!req.file) return res.status(400).json({ error:"No file uploaded" });
  try {
    let text = "";
    const ext = path.extname(req.file.originalname).toLowerCase();
    if (ext===".pdf") {
      const pdfParse = require("pdf-parse");
      text = (await pdfParse(fs.readFileSync(req.file.path))).text;
    } else {
      text = fs.readFileSync(req.file.path,"utf8").replace(/[^\x20-\x7E\n]/g," ");
    }
    const parsed = parseResumeText(text);
    res.json({ data:{ ...parsed, resume_path:`/uploads/${req.file.filename}`, resume_text:text.slice(0,3000) } });
  } catch(e) {
    res.status(500).json({ error:e.message });
  }
});

// ═══════════════════════════════════════════════════════════════════
// CANDIDATES (global CRUD)
// ═══════════════════════════════════════════════════════════════════

app.post("/api/candidates", auth, role("hr","ceo"), (req,res) => {
  const { name,email,phone,role:r,experience,skills,score,cgpa,college,degree,branch,grad_year,resume_path,resume_text } = req.body;
  if (!name||!email||!r) return res.status(400).json({ error:"name, email, role required" });
  try {
    const info = db.prepare(`
      INSERT INTO candidates (name,email,phone,role,experience,skills,score,cgpa,college,degree,branch,grad_year,resume_path,resume_text,stage,applied_at)
      VALUES (@name,@email,@phone,@role,@experience,@skills,@score,@cgpa,@college,@degree,@branch,@grad_year,@resume_path,@resume_text,'Applied',date('now'))
    `).run({ name,email,phone:phone||"",role:r,experience:+experience||0,skills:JSON.stringify(Array.isArray(skills)?skills:[]),score:+score||70,cgpa:cgpa||null,college:college||"",degree:degree||"",branch:branch||"",grad_year:grad_year||"",resume_path:resume_path||"",resume_text:resume_text||"" });
    const newC = db.prepare("SELECT * FROM candidates WHERE id=?").get(info.lastInsertRowid);
    res.status(201).json({ data:{ ...newC, skills:JSON.parse(newC.skills||"[]") } });
  } catch(e) {
    if (e.message.includes("UNIQUE")) return res.status(409).json({ error:"Email already exists" });
    res.status(500).json({ error:e.message });
  }
});

app.get("/api/candidates/:id", auth, (req,res) => {
  const c = db.prepare("SELECT * FROM candidates WHERE id=?").get(req.params.id);
  if (!c) return res.status(404).json({ error:"Not found" });
  if (req.user.role==="student") {
    const uc = db.prepare("SELECT id FROM candidates WHERE user_id=?").get(req.user.userId);
    if (!uc||uc.id!==c.id) return res.status(403).json({ error:"Forbidden" });
  }
  const ivs   = db.prepare("SELECT i.*,j.title job_title,d.name drive_name,d.type drive_type FROM interviews i LEFT JOIN job_postings j ON j.id=i.job_id LEFT JOIN drives d ON d.id=i.drive_id WHERE i.candidate_id=? ORDER BY i.created_at DESC").all(c.id);
  const fbs   = db.prepare("SELECT f.*,d.name drive_name FROM feedback f LEFT JOIN drives d ON d.id=f.drive_id WHERE f.candidate_id=? ORDER BY f.created_at ASC").all(c.id);
  const comms = db.prepare("SELECT * FROM communications WHERE candidate_id=? ORDER BY sent_at DESC").all(c.id);
  const drives= db.prepare("SELECT dc.*,d.name drive_name,d.type drive_type,d.college,d.drive_date,j.title job_title FROM drive_candidates dc JOIN drives d ON d.id=dc.drive_id LEFT JOIN job_postings j ON j.id=dc.job_id WHERE dc.candidate_id=?").all(c.id);
  const offers= db.prepare("SELECT o.*,j.title job_title FROM offers o LEFT JOIN job_postings j ON j.id=o.job_id WHERE o.candidate_id=?").all(c.id);
  res.json({ data:{ ...c, skills:JSON.parse(c.skills||"[]"), interviews:ivs, feedback:fbs, communications:comms, drives, offers } });
});

app.patch("/api/candidates/:id", auth, role("student"), (req,res) => {
  // Students can update their own profile
  const uc = db.prepare("SELECT id FROM candidates WHERE user_id=?").get(req.user.userId);
  if (!uc||uc.id!==+req.params.id) return res.status(403).json({ error:"Forbidden" });
  const { phone,skills,cgpa,college,degree,branch,grad_year,resume_path } = req.body;
  db.prepare(`UPDATE candidates SET phone=COALESCE(?,phone),skills=COALESCE(?,skills),cgpa=COALESCE(?,cgpa),college=COALESCE(?,college),degree=COALESCE(?,degree),branch=COALESCE(?,branch),grad_year=COALESCE(?,grad_year),resume_path=COALESCE(?,resume_path) WHERE id=?`)
    .run(phone||null,skills?JSON.stringify(skills):null,cgpa||null,college||null,degree||null,branch||null,grad_year||null,resume_path||null,req.params.id);
  const updated = db.prepare("SELECT * FROM candidates WHERE id=?").get(req.params.id);
  res.json({ data:{ ...updated, skills:JSON.parse(updated.skills||"[]") } });
});

// ═══════════════════════════════════════════════════════════════════
// JOB POSTINGS
// ═══════════════════════════════════════════════════════════════════

app.get("/api/jobs", auth, (req,res) => {
  const { drive_id } = req.query;
  let q = `SELECT j.*,d.name drive_name,d.type drive_type,d.college,(SELECT COUNT(*) FROM drive_candidates WHERE job_id=j.id AND drive_id=j.drive_id) applicants FROM job_postings j JOIN drives d ON d.id=j.drive_id WHERE j.company_id=?`;
  const p = [req.user.company_id||1];
  if (drive_id) { q+=" AND j.drive_id=?"; p.push(+drive_id); }
  q += " ORDER BY j.created_at DESC";
  res.json({ data: db.prepare(q).all(...p).map(j=>({...j,required_skills:JSON.parse(j.required_skills||"[]")})) });
});

app.post("/api/jobs", auth, role("hr","ceo"), (req,res) => {
  const { drive_id,title,required_skills,min_cgpa,package:pkg,type,openings,description } = req.body;
  if (!drive_id||!title) return res.status(400).json({ error:"drive_id and title required" });
  const drive = db.prepare("SELECT company_id FROM drives WHERE id=?").get(drive_id);
  const info = db.prepare(`INSERT INTO job_postings (company_id,drive_id,title,description,required_skills,min_cgpa,package,type,openings) VALUES (?,?,?,?,?,?,?,?,?)`)
    .run(drive?.company_id||1, drive_id, title, description||"", JSON.stringify(required_skills||[]), min_cgpa||0, pkg||"", type||"Full-time", openings||1);
  const j = db.prepare("SELECT j.*,d.name drive_name FROM job_postings j JOIN drives d ON d.id=j.drive_id WHERE j.id=?").get(info.lastInsertRowid);
  res.status(201).json({ data:{ ...j, required_skills:JSON.parse(j.required_skills||"[]") } });
});

// ═══════════════════════════════════════════════════════════════════
// INTERVIEWS
// ═══════════════════════════════════════════════════════════════════

app.get("/api/interviews", auth, (req,res) => {
  const { drive_id } = req.query;
  let q = `SELECT i.*,c.name cname,c.role crole,c.score cscore,j.title jtitle,d.name dname,d.type dtype FROM interviews i JOIN candidates c ON c.id=i.candidate_id LEFT JOIN job_postings j ON j.id=i.job_id LEFT JOIN drives d ON d.id=i.drive_id WHERE 1=1`;
  const p=[];
  if (drive_id) { q+=" AND i.drive_id=?"; p.push(+drive_id); }
  q += " ORDER BY i.created_at DESC";
  res.json({ data: db.prepare(q).all(...p) });
});

app.post("/api/interviews", auth, role("hr","ceo"), (req,res) => {
  const { candidate_id,drive_id,job_id,slot,interviewer,location,round,notes } = req.body;
  if (!candidate_id||!slot||!interviewer) return res.status(400).json({ error:"candidate_id, slot, interviewer required" });
  const info = db.prepare(`INSERT INTO interviews (candidate_id,drive_id,job_id,slot,interviewer,location,round,notes) VALUES (?,?,?,?,?,?,?,?)`)
    .run(candidate_id,drive_id||null,job_id||null,slot,interviewer,location||"Zoom",round||"Technical",notes||null);
  db.prepare(`INSERT INTO communications (candidate_id,drive_id,type,subject,body,status,sent_by) VALUES (?,?,'Email',?,?,?,'System')`)
    .run(candidate_id,drive_id,`Interview confirmed: ${slot} with ${interviewer}`,`Your interview is scheduled on ${slot} with ${interviewer} via ${location||"Zoom"}. Round: ${round||"Technical"}. Best of luck!`,"Delivered");
  db.prepare(`INSERT INTO communications (candidate_id,drive_id,type,subject,status,sent_by) VALUES (?,?,'SMS',?,?,'System')`)
    .run(candidate_id,drive_id,`Reminder: interview on ${slot}. Link emailed.`,"Delivered");
  res.status(201).json({ data: db.prepare("SELECT * FROM interviews WHERE id=?").get(info.lastInsertRowid) });
});

app.delete("/api/interviews/:id", auth, role("hr","ceo"), (req,res) => {
  db.prepare("DELETE FROM interviews WHERE id=?").run(req.params.id);
  res.json({ message:"Cancelled" });
});

// ═══════════════════════════════════════════════════════════════════
// COMMUNICATIONS
// ═══════════════════════════════════════════════════════════════════

app.get("/api/communications", auth, (req,res) => {
  const { drive_id, candidate_id, type } = req.query;
  let q = `SELECT cm.*,c.name cname,c.role crole FROM communications cm JOIN candidates c ON c.id=cm.candidate_id WHERE 1=1`;
  const p=[];
  if (drive_id)     { q+=" AND cm.drive_id=?";     p.push(+drive_id); }
  if (candidate_id) { q+=" AND cm.candidate_id=?"; p.push(+candidate_id); }
  if (type)         { q+=" AND cm.type=?";          p.push(type); }
  q += " ORDER BY cm.sent_at DESC";
  res.json({ data: db.prepare(q).all(...p) });
});

app.post("/api/communications", auth, (req,res) => {
  const { candidate_id,drive_id,type,subject,body } = req.body;
  if (!candidate_id||!type||!subject) return res.status(400).json({ error:"candidate_id, type, subject required" });
  const info = db.prepare(`INSERT INTO communications (candidate_id,drive_id,type,subject,body,status,sent_by) VALUES (?,?,?,?,?,'Delivered',?)`)
    .run(candidate_id,drive_id||null,type,subject,body||null,req.user.name||"HR");
  res.status(201).json({ data: db.prepare("SELECT * FROM communications WHERE id=?").get(info.lastInsertRowid) });
});

// CEO suggests candidate → auto sends email+SMS
app.post("/api/communications/suggest", auth, role("ceo"), (req,res) => {
  const { candidate_id, drive_id, message } = req.body;
  const cand = db.prepare("SELECT name,email FROM candidates WHERE id=?").get(candidate_id);
  if (!cand) return res.status(404).json({ error:"Candidate not found" });
  const emailInfo = db.prepare(`INSERT INTO communications (candidate_id,drive_id,type,subject,body,status,sent_by) VALUES (?,?,'Email','You have been recommended by our leadership team',?,'Delivered','CEO')`)
    .run(candidate_id,drive_id||null,message||`Dear ${cand.name}, based on your exceptional profile, our leadership team has recommended you for priority consideration. Our HR team will reach out to you shortly.`);
  db.prepare(`INSERT INTO communications (candidate_id,drive_id,type,subject,status,sent_by) VALUES (?,?,'SMS','CEO recommendation — check your email','Delivered','CEO')`)
    .run(candidate_id,drive_id||null);
  res.json({ message:"Recommendation sent via Email & SMS", email:cand.email });
});

// ═══════════════════════════════════════════════════════════════════
// FEEDBACK
// ═══════════════════════════════════════════════════════════════════

app.get("/api/feedback", auth, (req,res) => {
  const { drive_id,candidate_id } = req.query;
  let q = `SELECT f.*,c.name cname FROM feedback f JOIN candidates c ON c.id=f.candidate_id WHERE 1=1`;
  const p=[];
  if (drive_id)     { q+=" AND f.drive_id=?";     p.push(+drive_id); }
  if (candidate_id) { q+=" AND f.candidate_id=?"; p.push(+candidate_id); }
  q += " ORDER BY f.created_at ASC";
  res.json({ data: db.prepare(q).all(...p) });
});

app.post("/api/feedback", auth, (req,res) => {
  const { candidate_id,drive_id,reviewer,rating,comment,round } = req.body;
  if (!candidate_id||!reviewer||!rating||!comment) return res.status(400).json({ error:"All fields required" });
  const info = db.prepare(`INSERT INTO feedback (candidate_id,drive_id,reviewer,rating,comment,round) VALUES (?,?,?,?,?,?)`)
    .run(candidate_id,drive_id||null,reviewer,+rating,comment,round||"General");
  res.status(201).json({ data: db.prepare("SELECT * FROM feedback WHERE id=?").get(info.lastInsertRowid) });
});

// ═══════════════════════════════════════════════════════════════════
// OFFERS
// ═══════════════════════════════════════════════════════════════════

app.get("/api/offers", auth, (req,res) => {
  const { drive_id } = req.query;
  let q = `SELECT o.*,c.name cname,c.email cemail,c.college,j.title jtitle FROM offers o JOIN candidates c ON c.id=o.candidate_id LEFT JOIN job_postings j ON j.id=o.job_id WHERE 1=1`;
  const p=[];
  if (drive_id) { q+=" AND o.drive_id=?"; p.push(+drive_id); }
  q += " ORDER BY o.issued_at DESC";
  res.json({ data: db.prepare(q).all(...p) });
});

app.post("/api/offers", auth, role("hr","ceo"), (req,res) => {
  const { candidate_id,job_id,drive_id,package_lpa,joining_date } = req.body;
  const info = db.prepare(`INSERT INTO offers (candidate_id,job_id,drive_id,package_lpa,joining_date,status) VALUES (?,?,?,?,?,'Pending')`)
    .run(candidate_id,job_id||null,drive_id||null,package_lpa,joining_date||"");
  db.prepare("UPDATE drive_candidates SET stage='Offer' WHERE candidate_id=? AND drive_id=?").run(candidate_id,drive_id);
  db.prepare("UPDATE candidates SET stage='Offer' WHERE id=?").run(candidate_id);
  autoComm(candidate_id,"Offer",drive_id||null,"HR");
  res.status(201).json({ data: db.prepare("SELECT * FROM offers WHERE id=?").get(info.lastInsertRowid) });
});

app.patch("/api/offers/:id/status", auth, (req,res) => {
  const { status } = req.body;
  if (!["Accepted","Declined","Pending"].includes(status)) return res.status(400).json({ error:"Invalid" });
  db.prepare("UPDATE offers SET status=? WHERE id=?").run(status, req.params.id);
  if (status==="Accepted") {
    const offer = db.prepare("SELECT * FROM offers WHERE id=?").get(req.params.id);
    db.prepare("UPDATE candidates SET stage='Selected' WHERE id=?").run(offer.candidate_id);
    db.prepare("UPDATE drive_candidates SET stage='Selected' WHERE candidate_id=? AND drive_id=?").run(offer.candidate_id,offer.drive_id);
  }
  res.json({ data: db.prepare("SELECT * FROM offers WHERE id=?").get(req.params.id) });
});

// ═══════════════════════════════════════════════════════════════════
// GLOBAL STATS (CEO admin panel)
// ═══════════════════════════════════════════════════════════════════

app.get("/api/stats", auth, (req,res) => {
  const coId = req.user.company_id||1;
  // overall
  const total      = db.prepare("SELECT COUNT(*) n FROM drive_candidates dc JOIN drives d ON d.id=dc.drive_id WHERE d.company_id=?").get(coId).n;
  const placed     = db.prepare("SELECT COUNT(*) n FROM drive_candidates dc JOIN drives d ON d.id=dc.drive_id WHERE d.company_id=? AND dc.stage='Selected'").get(coId).n;
  const offered    = db.prepare("SELECT COUNT(*) n FROM offers o JOIN drives d ON d.id=o.drive_id WHERE d.company_id=?").get(coId).n;
  const accepted   = db.prepare("SELECT COUNT(*) n FROM offers o JOIN drives d ON d.id=o.drive_id WHERE d.company_id=? AND o.status='Accepted'").get(coId).n;
  const avgScore   = db.prepare("SELECT ROUND(AVG(c.score),1) n FROM drive_candidates dc JOIN drives d ON d.id=dc.drive_id JOIN candidates c ON c.id=dc.candidate_id WHERE d.company_id=?").get(coId).n;
  const avgCgpa    = db.prepare("SELECT ROUND(AVG(c.cgpa),2) n FROM drive_candidates dc JOIN drives d ON d.id=dc.drive_id JOIN candidates c ON c.id=dc.candidate_id WHERE d.company_id=? AND c.cgpa IS NOT NULL").get(coId).n;
  const avgPkg     = db.prepare("SELECT ROUND(AVG(o.package_lpa),1) n FROM offers o JOIN drives d ON d.id=o.drive_id WHERE d.company_id=? AND o.status='Accepted'").get(coId).n;
  // by drive type
  const byCampus   = db.prepare("SELECT COUNT(*) n FROM drive_candidates dc JOIN drives d ON d.id=dc.drive_id WHERE d.company_id=? AND d.type='campus'").get(coId).n;
  const byOffcampus= db.prepare("SELECT COUNT(*) n FROM drive_candidates dc JOIN drives d ON d.id=dc.drive_id WHERE d.company_id=? AND d.type='offcampus'").get(coId).n;
  // per drive
  const driveStats = db.prepare(`
    SELECT d.*,
      COUNT(DISTINCT dc.candidate_id) total,
      COUNT(DISTINCT CASE WHEN dc.stage='Selected' THEN dc.candidate_id END) placed,
      COUNT(DISTINCT CASE WHEN dc.stage='Offer' THEN dc.candidate_id END) offered,
      ROUND(AVG(c.score),1) avg_score,
      ROUND(AVG(c.cgpa),2) avg_cgpa,
      COUNT(DISTINCT CASE WHEN dc.source='applied' THEN dc.candidate_id END) self_applied,
      COUNT(DISTINCT CASE WHEN dc.source='uploaded' THEN dc.candidate_id END) hr_uploaded
    FROM drives d
    LEFT JOIN drive_candidates dc ON dc.drive_id=d.id
    LEFT JOIN candidates c ON c.id=dc.candidate_id
    WHERE d.company_id=?
    GROUP BY d.id ORDER BY d.drive_date DESC
  `).all(coId);
  // per role (global)
  const byRole = db.prepare(`
    SELECT c.role, COUNT(*) total, MAX(c.score) top_score, ROUND(AVG(c.score),1) avg_score, ROUND(AVG(c.cgpa),2) avg_cgpa
    FROM drive_candidates dc JOIN drives d ON d.id=dc.drive_id JOIN candidates c ON c.id=dc.candidate_id
    WHERE d.company_id=?
    GROUP BY c.role ORDER BY total DESC
  `).all(coId);
  // per branch
  const byBranch = db.prepare(`
    SELECT c.branch, COUNT(*) total, ROUND(AVG(c.score),1) avg_score
    FROM drive_candidates dc JOIN drives d ON d.id=dc.drive_id JOIN candidates c ON c.id=dc.candidate_id
    WHERE d.company_id=? AND c.branch!=''
    GROUP BY c.branch ORDER BY total DESC LIMIT 8
  `).all(coId);
  // top candidates globally
  const topCandidates = db.prepare(`
    SELECT c.*,dc.stage dc_stage,d.name drive_name,d.type drive_type
    FROM drive_candidates dc JOIN drives d ON d.id=dc.drive_id JOIN candidates c ON c.id=dc.candidate_id
    WHERE d.company_id=?
    GROUP BY c.id ORDER BY c.score DESC LIMIT 10
  `).all(coId).map(c=>({...c,skills:JSON.parse(c.skills||"[]")}));

  res.json({ data:{ total,placed,offered,accepted,avgScore,avgCgpa,avgPkg,byCampus,byOffcampus,driveStats,byRole,byBranch,topCandidates,acceptanceRate:offered?Math.round(accepted/offered*100):0 } });
});

// ═══════════════════════════════════════════════════════════════════
// STUDENT — MY DATA
// ═══════════════════════════════════════════════════════════════════

app.get("/api/my/profile", auth, role("student"), (req,res) => {
  const cand = db.prepare("SELECT * FROM candidates WHERE user_id=?").get(req.user.userId);
  if (!cand) return res.json({ data:null });
  const ivs   = db.prepare("SELECT i.*,j.title jtitle,d.name dname,d.type dtype FROM interviews i LEFT JOIN job_postings j ON j.id=i.job_id LEFT JOIN drives d ON d.id=i.drive_id WHERE i.candidate_id=? ORDER BY i.created_at DESC").all(cand.id);
  const fbs   = db.prepare("SELECT f.*,d.name dname FROM feedback f LEFT JOIN drives d ON d.id=f.drive_id WHERE f.candidate_id=? ORDER BY f.created_at ASC").all(cand.id);
  const drives= db.prepare("SELECT dc.*,d.name dname,d.type dtype,d.college,d.drive_date,d.status dstatus,d.invite_code,j.title jtitle,j.package jpkg FROM drive_candidates dc JOIN drives d ON d.id=dc.drive_id LEFT JOIN job_postings j ON j.id=dc.job_id WHERE dc.candidate_id=? ORDER BY dc.applied_at DESC").all(cand.id);
  const offers= db.prepare("SELECT o.*,j.title jtitle,d.name dname FROM offers o LEFT JOIN job_postings j ON j.id=o.job_id LEFT JOIN drives d ON d.id=o.drive_id WHERE o.candidate_id=?").all(cand.id);
  const comms = db.prepare("SELECT * FROM communications WHERE candidate_id=? ORDER BY sent_at DESC LIMIT 20").all(cand.id);
  res.json({ data:{ ...cand, skills:JSON.parse(cand.skills||"[]"), interviews:ivs, feedback:fbs, drives, offers, communications:comms } });
});

// Student: create/link own candidate record
app.post("/api/my/create-profile", auth, role("student"), (req,res) => {
  const { name,email,phone,role:r,cgpa,college,degree,branch,grad_year,skills,resume_path,score } = req.body;
  try {
    const info = db.prepare(`INSERT INTO candidates (user_id,name,email,phone,role,cgpa,college,degree,branch,grad_year,skills,score,resume_path,stage,applied_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,'Applied',date('now'))`)
      .run(req.user.userId,name||req.user.name,email||req.user.email,phone||"",r||"Software Engineer",cgpa||null,college||"",degree||"",branch||"",grad_year||"",JSON.stringify(skills||[]),score||70,resume_path||"");
    // Update user record
    const created = db.prepare("SELECT * FROM candidates WHERE id=?").get(info.lastInsertRowid);
    res.status(201).json({ data:{ ...created, skills:JSON.parse(created.skills||"[]") } });
  } catch(e) {
    if (e.message.includes("UNIQUE")) {
      // Link existing
      const existing = db.prepare("SELECT * FROM candidates WHERE email=?").get(email||req.user.email);
      if (existing) { db.prepare("UPDATE candidates SET user_id=? WHERE id=?").run(req.user.userId,existing.id); return res.json({ data:{ ...existing, skills:JSON.parse(existing.skills||"[]") } }); }
    }
    res.status(500).json({ error:e.message });
  }
});

// ═══════════════════════════════════════════════════════════════════
app.get("/api/health", (_,res) => res.json({ status:"ok", version:"3.0" }));
app.listen(PORT, () => console.log(`\n🚀 HireFlow API v3.0 → http://localhost:${PORT}`));
module.exports = app;
