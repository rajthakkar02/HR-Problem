const BASE = "/api";
const tok = () => localStorage.getItem("hf_token");

async function req(path, opts = {}) {
  const t = tok();
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(t ? { Authorization: `Bearer ${t}` } : {}), ...opts.headers },
    ...opts,
    body: opts.body !== undefined ? (typeof opts.body === "string" ? opts.body : JSON.stringify(opts.body)) : undefined,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Request failed");
  return json;
}

async function upload(path, formData) {
  const t = tok();
  const res = await fetch(`${BASE}${path}`, { method: "POST", headers: t ? { Authorization: `Bearer ${t}` } : {}, body: formData });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Upload failed");
  return json;
}

function qs(params) {
  const s = new URLSearchParams(Object.fromEntries(Object.entries(params).filter(([,v]) => v != null && v !== ""))).toString();
  return s ? `?${s}` : "";
}

export const api = {
  // Auth
  login:    b => req("/auth/login",    { method:"POST", body:b }),
  register: b => req("/auth/register", { method:"POST", body:b }),
  logout:   () => req("/auth/logout",  { method:"POST" }),

  // Resume
  uploadResume:    file => { const fd=new FormData(); fd.append("resume",file); return upload("/resume/upload",fd); },
  uploadOwnResume: file => { const fd=new FormData(); fd.append("resume",file); return upload("/resume/upload-own",fd); },

  // Drives
  getDrives:    p => req(`/drives${qs(p||{})}`),
  getDrive:     id => req(`/drives/${id}`),
  createDrive:  b => req("/drives",           { method:"POST", body:b }),
  updateDrive:  (id,b) => req(`/drives/${id}/status`, { method:"PATCH", body:b }),
  joinDrive:    b => req("/drives/join",       { method:"POST", body:b }),

  // Drive candidates (HR)
  getDriveCandidates: (driveId, p) => req(`/drives/${driveId}/candidates${qs(p||{})}`),
  moveDriveStage:     (driveId, candidateId, stage) => req(`/drives/${driveId}/candidates/${candidateId}/stage`, { method:"PATCH", body:{stage} }),
  addToDrive:         (driveId, b) => req(`/drives/${driveId}/add-candidate`, { method:"POST", body:b }),

  // Candidates
  createCandidate: b => req("/candidates",      { method:"POST", body:b }),
  getCandidate:    id => req(`/candidates/${id}`),
  updateCandidate: (id,b) => req(`/candidates/${id}`, { method:"PATCH", body:b }),

  // Jobs
  getJobs:  p => req(`/jobs${qs(p||{})}`),
  createJob: b => req("/jobs", { method:"POST", body:b }),

  // Interviews
  getInterviews:    p => req(`/interviews${qs(p||{})}`),
  scheduleInterview:b => req("/interviews",    { method:"POST", body:b }),
  cancelInterview:  id => req(`/interviews/${id}`, { method:"DELETE" }),

  // Communications
  getComms: p => req(`/communications${qs(p||{})}`),
  sendComm: b => req("/communications",        { method:"POST", body:b }),
  suggest:  b => req("/communications/suggest",{ method:"POST", body:b }),

  // Feedback
  getFeedback: p => req(`/feedback${qs(p||{})}`),
  addFeedback: b => req("/feedback",           { method:"POST", body:b }),

  // Offers
  getOffers:   p => req(`/offers${qs(p||{})}`),
  createOffer: b => req("/offers",             { method:"POST", body:b }),
  updateOffer: (id,status) => req(`/offers/${id}/status`, { method:"PATCH", body:{status} }),

  // Stats
  getStats: () => req("/stats"),

  // Student
  myProfile:     () => req("/my/profile"),
  createProfile: b  => req("/my/create-profile", { method:"POST", body:b }),
};
