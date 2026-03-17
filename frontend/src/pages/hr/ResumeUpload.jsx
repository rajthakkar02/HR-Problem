import React, { useState, useRef, useEffect } from "react";
import { api } from "../../api.js";
import { Btn, Card, ScoreBadge, CgpaBadge, FF, useToast, Toasts } from "../../components/ui.jsx";

export default function ResumeUpload({ onCreated }) {
  const [dragging, setDragging] = useState(false);
  const [file,     setFile]     = useState(null);
  const [parsed,   setParsed]   = useState(null);
  const [parsing,  setParsing]  = useState(false);
  const [saving,   setSaving]   = useState(false);
  const [form,     setForm]     = useState({});
  const [step,     setStep]     = useState(1);
  const [drives,   setDrives]   = useState([]);
  const [selDrive, setSelDrive] = useState("");
  const [selJob,   setSelJob]   = useState("");
  const [driveJobs,setDriveJobs]= useState([]);
  const fileRef = useRef();
  const { toasts, add:toast } = useToast();

  useEffect(()=>{ api.getDrives().then(r=>setDrives(r.data)).catch(()=>{}); },[]);

  async function onDriveChange(id) {
    setSelDrive(id); setSelJob("");
    if (id) {
      const r = await api.getJobs({ drive_id:id }).catch(()=>({ data:[] }));
      setDriveJobs(r.data||[]);
    } else setDriveJobs([]);
  }

  function setF(k,v) { setForm(p=>({...p,[k]:v})); }

  async function parseFile() {
    if (!file) return; setParsing(true);
    try {
      const { data } = await api.uploadResume(file);
      setParsed(data);
      setForm({ name:data.name||"", email:data.email||"", phone:data.phone||"", role:data.role||"", experience:String(data.experience??0), skills:(data.skills||[]).join(", "), cgpa:data.cgpa?String(data.cgpa):"", college:data.college||"", degree:data.degree||"", branch:data.branch||"", grad_year:data.grad_year||"", score:String(data.score||70), resume_path:data.resume_path||"" });
      setStep(2);
    } catch(e) { toast(e.message,"error"); }
    finally { setParsing(false); }
  }

  async function save() {
    setSaving(true);
    try {
      const skills = form.skills.split(",").map(s=>s.trim()).filter(Boolean);
      const candRes = await api.createCandidate({ name:form.name, email:form.email, phone:form.phone, role:form.role, experience:+form.experience, skills, cgpa:form.cgpa?+form.cgpa:null, college:form.college, degree:form.degree, branch:form.branch, grad_year:form.grad_year, score:+form.score, resume_path:form.resume_path, resume_text:parsed?.resume_text||"" });
      const candId = candRes.data.id;
      if (selDrive) {
        await api.addToDrive(selDrive, { candidate_id:candId, job_id:selJob?+selJob:null });
      }
      toast("Candidate profile created" + (selDrive?" and added to drive":"") + " ✓");
      setStep(3); onCreated?.();
    } catch(e) { toast(e.message,"error"); }
    finally { setSaving(false); }
  }

  function reset() { setFile(null); setParsed(null); setForm({}); setStep(1); }

  if (step===1) return (
    <div>
      <Toasts toasts={toasts}/>
      <div style={{ maxWidth:640,margin:"0 auto" }}>
        <div style={{ marginBottom:20 }}>
          <h2 style={{ fontSize:19,fontWeight:700,fontFamily:"var(--font-display)",marginBottom:5 }}>Upload Resume</h2>
          <p style={{ fontSize:13,color:"var(--tx3)" }}>Upload a PDF and our AI parser automatically builds the candidate profile — name, email, CGPA, skills, college, and AI match score.</p>
        </div>
        <div onDragOver={e=>{e.preventDefault();setDragging(true);}} onDragLeave={()=>setDragging(false)} onDrop={e=>{e.preventDefault();setDragging(false);const f=e.dataTransfer.files[0];if(f)setFile(f);}} onClick={()=>fileRef.current?.click()} style={{ border:`2px dashed ${dragging||file?"var(--blue)":"var(--br)"}`,borderRadius:14,padding:"44px 28px",textAlign:"center",cursor:"pointer",background:dragging||file?"var(--blue-bg)":"var(--bg-c)",transition:"all .2s" }}>
          <input ref={fileRef} type="file" accept=".pdf,.txt,.doc,.docx" style={{ display:"none" }} onChange={e=>setFile(e.target.files[0])}/>
          <div style={{ fontSize:38,marginBottom:10,opacity:.6 }}>📄</div>
          {file ? (
            <><div style={{ fontSize:14,fontWeight:600,color:"var(--blue)",marginBottom:3 }}>{file.name}</div><div style={{ fontSize:12,color:"var(--tx3)" }}>{(file.size/1024).toFixed(1)} KB · ready to parse</div></>
          ) : (
            <><div style={{ fontSize:14,fontWeight:600,marginBottom:5 }}>Drop resume here or click to browse</div><div style={{ fontSize:12,color:"var(--tx3)" }}>PDF, TXT, DOC, DOCX · max 5 MB</div></>
          )}
        </div>
        {file&&(
          <div style={{ marginTop:14,display:"flex",gap:10 }}>
            <Btn variant="primary" onClick={parseFile} disabled={parsing} fullWidth>{parsing?"Parsing resume…":"⚡ Parse & Build Profile"}</Btn>
            <Btn onClick={reset}>Clear</Btn>
          </div>
        )}
        <div style={{ marginTop:22,background:"var(--blue-bg)",border:"1px solid var(--blue-br)",borderRadius:10,padding:"12px 14px" }}>
          <div style={{ fontSize:12,fontWeight:600,color:"var(--blue)",marginBottom:6 }}>Auto-extracted fields</div>
          <div style={{ display:"flex",flexWrap:"wrap",gap:5 }}>
            {["Name","Email","Phone","CGPA","College","Degree","Branch","Grad Year","120+ Skills","AI Match Score","Experience","Projects","Achievements"].map(i=>(
              <span key={i} style={{ fontSize:11,background:"var(--bg-c)",border:"1px solid var(--blue-br)",borderRadius:20,padding:"2px 9px",color:"var(--tx2)" }}>✓ {i}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  if (step===2) return (
    <div>
      <Toasts toasts={toasts}/>
      <div style={{ maxWidth:720,margin:"0 auto" }}>
        <div style={{ display:"flex",alignItems:"center",gap:12,marginBottom:18 }}>
          <button onClick={reset} style={{ background:"none",border:"none",color:"var(--tx3)",fontSize:12,cursor:"pointer",fontFamily:"var(--font)" }}>← Re-upload</button>
          <h2 style={{ fontSize:17,fontWeight:700,fontFamily:"var(--font-display)" }}>Review Extracted Profile</h2>
          <div style={{ marginLeft:"auto",display:"flex",gap:7 }}><ScoreBadge score={+form.score||0}/>{form.cgpa&&<CgpaBadge cgpa={+form.cgpa}/>}</div>
        </div>
        <div style={{ background:"var(--green-bg)",border:"1px solid var(--green-br)",borderRadius:9,padding:"9px 14px",marginBottom:16,display:"flex",gap:10 }}>
          <span style={{ fontSize:16 }}>✅</span>
          <div><div style={{ fontSize:12,fontWeight:600,color:"var(--green)" }}>Resume parsed successfully</div><div style={{ fontSize:11,color:"var(--tx3)" }}>{(parsed?.skills||[]).length} skills · {parsed?.projects_count||0} projects · {parsed?.achievements_count||0} achievements</div></div>
        </div>

        {/* Assign to drive */}
        <Card style={{ marginBottom:16 }}>
          <div style={{ fontSize:11,fontWeight:700,color:"var(--tx3)",textTransform:"uppercase",letterSpacing:".07em",marginBottom:12 }}>Assign to Drive (optional)</div>
          <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:10 }}>
            <FF label="Drive">
              <select value={selDrive} onChange={e=>onDriveChange(e.target.value)}>
                <option value="">No drive (add to pool)</option>
                {drives.map(d=><option key={d.id} value={d.id}>{d.type==="campus"?"🎓":"🌐"} {d.name}</option>)}
              </select>
            </FF>
            {selDrive&&(
              <FF label="Job Role">
                <select value={selJob} onChange={e=>setSelJob(e.target.value)}>
                  <option value="">Any role</option>
                  {driveJobs.map(j=><option key={j.id} value={j.id}>{j.title}</option>)}
                </select>
              </FF>
            )}
          </div>
        </Card>

        <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:12 }}>
          <FF label="Full Name"><input value={form.name} onChange={e=>setF("name",e.target.value)}/></FF>
          <FF label="Email"><input value={form.email} onChange={e=>setF("email",e.target.value)}/></FF>
          <FF label="Phone"><input value={form.phone} onChange={e=>setF("phone",e.target.value)}/></FF>
          <FF label="Role"><input value={form.role} onChange={e=>setF("role",e.target.value)}/></FF>
          <FF label="College"><input value={form.college} onChange={e=>setF("college",e.target.value)}/></FF>
          <FF label="Degree">
            <select value={form.degree} onChange={e=>setF("degree",e.target.value)}>
              {["B.Tech","B.E","M.Tech","MBA","BCA","MCA","B.Sc","M.Sc","Ph.D","Other"].map(d=><option key={d}>{d}</option>)}
            </select>
          </FF>
          <FF label="Branch"><input value={form.branch} onChange={e=>setF("branch",e.target.value)}/></FF>
          <FF label="Grad Year"><input value={form.grad_year} onChange={e=>setF("grad_year",e.target.value)}/></FF>
          <FF label="CGPA"><input type="number" min={0} max={10} step={0.1} value={form.cgpa} onChange={e=>setF("cgpa",e.target.value)}/></FF>
          <FF label="Experience (yrs)"><input type="number" min={0} max={20} value={form.experience} onChange={e=>setF("experience",e.target.value)}/></FF>
          <FF label="AI Score (1-100)"><input type="number" min={1} max={100} value={form.score} onChange={e=>setF("score",e.target.value)}/></FF>
        </div>
        <FF label="Skills (comma-separated)"><textarea value={form.skills} onChange={e=>setF("skills",e.target.value)} rows={3}/></FF>
        {form.skills&&(
          <div style={{ display:"flex",flexWrap:"wrap",gap:5,marginBottom:14 }}>
            {form.skills.split(",").map(s=>s.trim()).filter(Boolean).map(s=><span key={s} style={{ background:"var(--bg-s)",border:"1px solid var(--br)",borderRadius:20,padding:"2px 9px",fontSize:10,color:"var(--tx2)" }}>{s}</span>)}
          </div>
        )}
        <div style={{ display:"flex",gap:10 }}><Btn variant="primary" onClick={save} disabled={saving} fullWidth>{saving?"Creating profile…":"✓ Create Candidate Profile"}</Btn></div>
      </div>
    </div>
  );

  return (
    <div style={{ maxWidth:480,margin:"0 auto",textAlign:"center",padding:"48px 0" }}>
      <div style={{ fontSize:48,marginBottom:16 }}>🎉</div>
      <h2 style={{ fontSize:19,fontWeight:700,fontFamily:"var(--font-display)",marginBottom:7 }}>Profile Created!</h2>
      <p style={{ fontSize:13,color:"var(--tx3)",marginBottom:22 }}>Candidate added to the system{selDrive?" and assigned to the selected drive":""}. A welcome email has been triggered.</p>
      <div style={{ display:"flex",gap:10,justifyContent:"center" }}>
        <Btn variant="primary" onClick={reset}>Upload Another Resume</Btn>
        <Btn onClick={()=>onCreated?.()}>View Pipeline</Btn>
      </div>
    </div>
  );
}
