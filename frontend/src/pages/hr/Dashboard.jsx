import React, { useEffect, useState, useCallback, useMemo } from "react";
import { api } from "../../api.js";
import { Av, StageBadge, ScoreBadge, CgpaBadge, ScoreBar, Card, StatCard, Btn, Modal, FF, Stars, Spinner, Empty, Toasts, useToast, SkillTag, Divider, STAGES, STAGE_CFG } from "../../components/ui.jsx";

const SLOTS = ["Apr 10, 9:00 AM","Apr 10, 11:00 AM","Apr 10, 2:00 PM","Apr 10, 4:00 PM","Apr 11, 9:00 AM","Apr 11, 11:00 AM","Apr 11, 2:00 PM","Apr 12, 9:00 AM","Apr 12, 2:00 PM","Apr 14, 9:00 AM","Apr 14, 2:00 PM","Apr 15, 10:00 AM"];
const STAGE_ACTIVE = ["Applied","Screened","Interview","Technical","Offer","Selected"];

// ── Drive selector bar ────────────────────────────────────────────
function DrivePicker({ drives, selected, onChange }) {
  return (
    <div style={{ display:"flex",gap:8,overflowX:"auto",paddingBottom:4,marginBottom:16,scrollbarWidth:"none" }}>
      <div onClick={()=>onChange(null)} style={{ flexShrink:0,padding:"7px 14px",borderRadius:20,border:`1px solid ${!selected?"var(--blue)":"var(--br)"}`,background:!selected?"var(--blue-bg)":"var(--bg-s)",color:!selected?"var(--blue)":"var(--tx3)",fontSize:11,fontWeight:600,cursor:"pointer",whiteSpace:"nowrap",transition:"all .15s" }}>
        All Drives
      </div>
      {drives.map(d=>(
        <div key={d.id} onClick={()=>onChange(d.id)} style={{ flexShrink:0,padding:"7px 14px",borderRadius:20,border:`1px solid ${selected===d.id?"var(--blue)":"var(--br)"}`,background:selected===d.id?"var(--blue-bg)":"var(--bg-s)",color:selected===d.id?"var(--blue)":"var(--tx3)",fontSize:11,fontWeight:500,cursor:"pointer",whiteSpace:"nowrap",transition:"all .15s",display:"flex",alignItems:"center",gap:5 }}>
          {d.type==="campus"?"🎓":"🌐"} {d.name} <span style={{ opacity:.6,fontSize:10 }}>({d.total_candidates||0})</span>
        </div>
      ))}
    </div>
  );
}

// ── Kanban column ─────────────────────────────────────────────────
function KanbanCol({ stage, candidates, onMove, onView, driveId }) {
  const sc = STAGE_CFG[stage];
  const next = STAGE_ACTIVE[STAGE_ACTIVE.indexOf(stage)+1];
  const prev = STAGE_ACTIVE[STAGE_ACTIVE.indexOf(stage)-1];
  return (
    <div style={{ flex:"0 0 172px",minWidth:172 }}>
      <div style={{ display:"flex",alignItems:"center",gap:5,marginBottom:8 }}>
        <div style={{ width:7,height:7,borderRadius:"50%",background:sc.color }}/>
        <span style={{ fontSize:11,fontWeight:700,color:sc.color }}>{stage}</span>
        <span style={{ fontSize:10,color:"var(--tx3)",marginLeft:"auto",fontFamily:"var(--mono)" }}>{candidates.length}</span>
      </div>
      <div style={{ display:"flex",flexDirection:"column",gap:7 }}>
        {candidates.map(c=>(
          <div key={c.id} style={{ background:"var(--bg-s)",border:"1px solid var(--br)",borderRadius:9,padding:"9px 10px" }}>
            <div style={{ display:"flex",gap:7,alignItems:"center",marginBottom:6 }}>
              <Av name={c.name} idx={c.id%6} size={24}/>
              <div style={{ flex:1,minWidth:0 }}>
                <div onClick={()=>onView(c)} style={{ fontSize:11,fontWeight:600,cursor:"pointer",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>{c.name}</div>
                <div style={{ fontSize:9,color:"var(--tx3)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>{c.job_title||c.role}</div>
              </div>
            </div>
            <div style={{ display:"flex",gap:4,marginBottom:7,flexWrap:"wrap" }}>
              <ScoreBadge score={c.score}/>
              {c.cgpa&&<CgpaBadge cgpa={c.cgpa}/>}
            </div>
            {c.source==="uploaded"&&<div style={{ fontSize:8,color:"var(--purple)",background:"var(--purple-bg)",border:"1px solid var(--purple-br)",borderRadius:20,padding:"1px 6px",display:"inline-block",marginBottom:5 }}>HR Uploaded</div>}
            <div style={{ display:"flex",gap:3 }}>
              {prev&&<button onClick={()=>onMove(c.id,prev)} style={{ flex:1,background:"none",border:"1px solid var(--br)",color:"var(--tx3)",borderRadius:4,fontSize:9,padding:"3px 0",cursor:"pointer",fontFamily:"var(--font)" }}>← {prev}</button>}
              {next&&<button onClick={()=>onMove(c.id,next)} style={{ flex:1,background:"none",border:`1px solid ${STAGE_CFG[next]?.br}`,color:STAGE_CFG[next]?.color,borderRadius:4,fontSize:9,padding:"3px 0",cursor:"pointer",fontFamily:"var(--font)" }}>{next} →</button>}
            </div>
          </div>
        ))}
        {!candidates.length&&<div style={{ border:"1px dashed var(--br)",borderRadius:8,padding:"16px 0",textAlign:"center",fontSize:9,color:"var(--tx3)" }}>Empty</div>}
      </div>
    </div>
  );
}

// ── Candidate detail drawer ───────────────────────────────────────
function Drawer({ cand, onClose, onMove, onFeedback, drives }) {
  const [fb, setFb] = useState({ reviewer:"HR Team", rating:4, comment:"", round:"Technical", drive_id:"" });
  const [addFb, setAddFb] = useState(false);
  const avg = cand.feedback?.length ? (cand.feedback.reduce((s,f)=>s+f.rating,0)/cand.feedback.length).toFixed(1) : null;

  async function submit() {
    await onFeedback({ candidate_id:cand.id, ...fb, drive_id:+fb.drive_id||null });
    setAddFb(false); setFb(p=>({...p,comment:""}));
  }

  return (
    <div style={{ position:"fixed",inset:0,background:"rgba(0,0,0,.75)",backdropFilter:"blur(6px)",zIndex:500,display:"flex",justifyContent:"flex-end" }} onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{ width:400,height:"100vh",background:"var(--bg-c)",borderLeft:"1px solid var(--br-hi)",overflowY:"auto",padding:"1.5rem",animation:"drIn .2s ease" }}>
        <div style={{ display:"flex",justifyContent:"space-between",marginBottom:18 }}>
          <span style={{ fontSize:14,fontWeight:700,fontFamily:"var(--font-display)" }}>Candidate Profile</span>
          <button onClick={onClose} style={{ background:"none",border:"none",color:"var(--tx3)",fontSize:18,cursor:"pointer" }}>✕</button>
        </div>
        <div style={{ display:"flex",gap:12,marginBottom:14 }}>
          <Av name={cand.name} idx={cand.id%6} size={50}/>
          <div>
            <div style={{ fontSize:15,fontWeight:700,marginBottom:2 }}>{cand.name}</div>
            <div style={{ fontSize:11,color:"var(--tx2)",marginBottom:2 }}>{cand.role} · {cand.experience||0}y exp</div>
            {cand.college&&<div style={{ fontSize:11,color:"var(--tx3)" }}>{cand.degree||"Graduate"} · {cand.college}</div>}
            <div style={{ display:"flex",gap:5,marginTop:6,flexWrap:"wrap" }}>
              <StageBadge stage={cand.dc_stage||cand.stage}/> <ScoreBadge score={cand.score}/>
              {cand.cgpa&&<CgpaBadge cgpa={cand.cgpa}/>}
              {avg&&<span style={{ fontSize:11,color:"#f5a623" }}>★ {avg}</span>}
            </div>
          </div>
        </div>
        {cand.phone&&<div style={{ fontSize:11,color:"var(--tx3)",marginBottom:10 }}>📞 {cand.phone} · ✉ {cand.email}</div>}
        <div style={{ fontSize:10,fontWeight:700,color:"var(--tx3)",textTransform:"uppercase",letterSpacing:".07em",marginBottom:6 }}>Skills</div>
        <div style={{ display:"flex",flexWrap:"wrap",gap:4,marginBottom:14 }}>
          {(cand.skills||[]).map(s=><span key={s} style={{ background:"var(--bg-s)",border:"1px solid var(--br)",borderRadius:20,padding:"2px 8px",fontSize:10,color:"var(--tx2)" }}>{s}</span>)}
        </div>
        <Divider/>
        {cand.feedback?.length>0&&(<><div style={{ fontSize:10,fontWeight:700,color:"var(--tx3)",textTransform:"uppercase",letterSpacing:".07em",marginBottom:8,marginTop:12 }}>Feedback</div>
          {cand.feedback.map((f,i)=>(
            <div key={i} style={{ background:"var(--bg-s)",border:"1px solid var(--br)",borderRadius:8,padding:"8px 10px",marginBottom:6 }}>
              <div style={{ display:"flex",gap:6,marginBottom:3,flexWrap:"wrap" }}>
                <span style={{ fontSize:11,fontWeight:600 }}>{f.reviewer}</span><Stars n={f.rating}/><span style={{ fontSize:9,color:"var(--tx3)",marginLeft:"auto" }}>{f.round}</span>
              </div>
              <div style={{ fontSize:11,color:"var(--tx2)" }}>{f.comment}</div>
            </div>
          ))}</>
        )}
        {!addFb?<Btn size="sm" onClick={()=>setAddFb(true)}>+ Add Feedback</Btn>:(
          <div style={{ background:"var(--bg-s)",border:"1px solid var(--br)",borderRadius:10,padding:12,marginTop:8 }}>
            <FF label="Reviewer"><input value={fb.reviewer} onChange={e=>setFb(p=>({...p,reviewer:e.target.value}))}/></FF>
            <FF label="Round"><input value={fb.round} onChange={e=>setFb(p=>({...p,round:e.target.value}))}/></FF>
            <FF label="Drive"><select value={fb.drive_id} onChange={e=>setFb(p=>({...p,drive_id:e.target.value}))}><option value="">Select drive…</option>{drives.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></FF>
            <FF label="Rating"><Stars n={fb.rating} interactive onChange={r=>setFb(p=>({...p,rating:r}))}/></FF>
            <FF label="Comment"><textarea value={fb.comment} onChange={e=>setFb(p=>({...p,comment:e.target.value}))} rows={2}/></FF>
            <div style={{ display:"flex",gap:5 }}><Btn variant="primary" size="sm" onClick={submit} disabled={!fb.comment.trim()}>Submit</Btn><Btn size="sm" onClick={()=>setAddFb(false)}>Cancel</Btn></div>
          </div>
        )}
        <Divider m="14px 0"/>
        <div style={{ fontSize:10,fontWeight:700,color:"var(--tx3)",textTransform:"uppercase",letterSpacing:".07em",marginBottom:8 }}>Move Stage</div>
        <div style={{ display:"flex",flexWrap:"wrap",gap:5 }}>
          {STAGES.filter(s=>s!==cand.dc_stage&&s!==cand.stage).map(s=>(
            <button key={s} onClick={()=>{onMove(cand.id,s);onClose();}} style={{ background:STAGE_CFG[s].bg,color:STAGE_CFG[s].color,border:`1px solid ${STAGE_CFG[s].br}`,borderRadius:20,padding:"4px 11px",fontSize:11,cursor:"pointer",fontFamily:"var(--font)" }}>{s}</button>
          ))}
        </div>
      </div>
      <style>{`@keyframes drIn{from{transform:translateX(40px);opacity:0}to{transform:translateX(0);opacity:1}}`}</style>
    </div>
  );
}

export default function HRDashboard({ activeTab }) {
  const [drives,   setDrives]   = useState([]);
  const [selDrive, setSelDrive] = useState(null); // null = all
  const [cands,    setCands]    = useState([]);
  const [jobs,     setJobs]     = useState([]);
  const [interviews,setIvs]    = useState([]);
  const [comms,    setComms]    = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [detail,   setDetail]   = useState(null);
  const [query,    setQuery]    = useState("");
  const [selSkills,setSkills]   = useState([]);
  const [minScore, setMinScore] = useState(0);
  const [selJobFilter,setJobFilter] = useState("");
  const [schedModal, setSchedModal] = useState(false);
  const [commModal,  setCommModal]  = useState(false);
  const [schedForm, setSched] = useState({ candidate_id:"",drive_id:"",job_id:"",slot:SLOTS[0],interviewer:"Priya Sharma",location:"Zoom",round:"Technical Round 1",notes:"" });
  const [commForm,  setComm]  = useState({ candidate_id:"",drive_id:"",type:"Email",subject:"",body:"" });
  const [createDriveModal, setCreateDriveModal] = useState(false);
  const [newDriveCode, setNewDriveCode] = useState(null);
  const { toasts, add:toast } = useToast();

  const load = useCallback(async () => {
    try {
      const [dr,iv,cm] = await Promise.all([api.getDrives(), api.getInterviews(selDrive?{drive_id:selDrive}:{}), api.getComms(selDrive?{drive_id:selDrive}:{})]);
      setDrives(dr.data); setIvs(iv.data); setComms(cm.data);
      const candParam = selDrive ? {} : {};
      const candRes = selDrive ? await api.getDriveCandidates(selDrive) : await api.getDrives().then(async d=>{
        // Aggregate from all drives
        const all=[]; for(const dr of d.data){ try { const r=await api.getDriveCandidates(dr.id); all.push(...r.data); } catch{} } return { data:all };
      });
      setCands(candRes.data||[]);
      const jobRes = await api.getJobs(selDrive?{drive_id:selDrive}:{});
      setJobs(jobRes.data||[]);
    } finally { setLoading(false); }
  }, [selDrive]);

  useEffect(()=>{ setLoading(true); load(); },[load]);

  async function openDetail(c) {
    try { const r=await api.getCandidate(c.id); setDetail({...r.data, dc_stage:c.dc_stage, source:c.source}); } catch{}
  }

  async function move(candidateId, stage) {
    try {
      if (selDrive) await api.moveDriveStage(selDrive, candidateId, stage);
      else {
        // Move in all drives this candidate is in
        const cand = cands.find(c=>c.id===candidateId);
        const dr = drives.find(d=>d.id) ; // fallback
        if (drives.length>0) { for(const d of drives){ try{ await api.moveDriveStage(d.id,candidateId,stage); }catch{} } }
      }
      toast(`Moved to ${stage} ✓`); load();
    } catch(e) { toast(e.message,"error"); }
  }

  async function addFeedback(fb) {
    try { await api.addFeedback(fb); toast("Feedback added ✓"); load(); } catch(e) { toast(e.message,"error"); }
  }

  async function schedule(e) {
    e.preventDefault();
    try {
      await api.scheduleInterview({ ...schedForm, candidate_id:+schedForm.candidate_id, drive_id:+schedForm.drive_id||null, job_id:+schedForm.job_id||null });
      toast("Interview scheduled — Email + SMS sent ✓"); setSchedModal(false); load();
    } catch(e) { toast(e.message,"error"); }
  }

  async function sendComm(e) {
    e.preventDefault();
    try {
      await api.sendComm({ ...commForm, candidate_id:+commForm.candidate_id, drive_id:+commForm.drive_id||null });
      toast("Message sent ✓"); setCommModal(false); load();
    } catch(e) { toast(e.message,"error"); }
  }

  async function createDrive(form) {
    try {
      const res = await api.createDrive(form);
      setNewDriveCode({ code: res.data.invite_code, name: res.data.name });
      setCreateDriveModal(false);
      toast("Drive created ✓"); load();
    } catch(e) { toast(e.message,"error"); }
  }

  const allSkills = useMemo(()=>[...new Set(cands.flatMap(c=>c.skills||[]))].sort(),[cands]);
  const filtered  = useMemo(()=>cands.filter(c=>{
    const mq=!query||(c.name+c.role+(c.college||"")+(c.skills||[]).join(" ")).toLowerCase().includes(query.toLowerCase());
    const ms=selSkills.length===0||selSkills.every(s=>(c.skills||[]).includes(s));
    const mj=!selJobFilter||String(c.dc_job_id)===selJobFilter;
    return mq&&ms&&c.score>=minScore&&mj;
  }).sort((a,b)=>b.score-a.score),[cands,query,selSkills,minScore,selJobFilter]);

  if (loading) return <Spinner/>;

  const byStage = stage => filtered.filter(c=>(c.dc_stage||c.stage)===stage);

  /* ── PIPELINE ── */
  if (activeTab==="pipeline") return (
    <div>
      <div style={{ display:"flex",alignItems:"flex-start",gap:8,marginBottom:4 }}>
        <div style={{ flex:1,minWidth:0 }}>
          <DrivePicker drives={drives} selected={selDrive} onChange={v=>{setSelDrive(v);setLoading(true);}}/>
        </div>
        <Btn variant="primary" onClick={()=>setCreateDriveModal(true)} style={{ flexShrink:0,marginTop:2 }}>+ New Drive</Btn>
      </div>
      <div style={{ display:"flex",gap:10,marginBottom:14,flexWrap:"wrap" }}>
        <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search name, role, college…" style={{ flex:"1 1 180px" }}/>
        <div style={{ display:"flex",gap:8,justifyContent:"flex-end" }}>
          <Btn variant="primary" onClick={()=>setSchedModal(true)}>+ Schedule Interview</Btn>
          <Btn onClick={()=>setCommModal(true)}>✉ Send Message</Btn>
        </div>
      </div>
      <div style={{ overflowX:"auto",paddingBottom:8 }}>
        <div style={{ display:"flex",gap:10,minWidth:900 }}>
          {STAGE_ACTIVE.map(stage=>(
            <KanbanCol key={stage} stage={stage} candidates={byStage(stage)} onMove={move} onView={openDetail} driveId={selDrive}/>
          ))}
        </div>
      </div>
      {detail&&<Drawer cand={detail} onClose={()=>setDetail(null)} onMove={move} onFeedback={addFeedback} drives={drives}/>}
      {schedModal&&<ScheduleModal form={schedForm} setForm={setSched} onClose={()=>setSchedModal(false)} onSubmit={schedule} cands={cands} drives={drives} jobs={jobs} slots={SLOTS}/>}
      {commModal&&<CommModal form={commForm} setForm={setComm} onClose={()=>setCommModal(false)} onSubmit={sendComm} cands={cands} drives={drives}/>}
      {createDriveModal&&<CreateDriveModal onClose={()=>setCreateDriveModal(false)} onSubmit={createDrive}/>}
      {newDriveCode&&<InviteCodeModal info={newDriveCode} onClose={()=>setNewDriveCode(null)}/>}
      <Toasts toasts={toasts}/>
    </div>
  );

  /* ── SCREENER ── */
  if (activeTab==="screener") return (
    <div>
      <DrivePicker drives={drives} selected={selDrive} onChange={v=>{setSelDrive(v);setLoading(true);}}/>
      <div style={{ display:"flex",gap:8,marginBottom:12,flexWrap:"wrap",alignItems:"center" }}>
        <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search name, college, role, skill…" style={{ flex:"1 1 180px" }}/>
        <select value={selJobFilter} onChange={e=>setJobFilter(e.target.value)} style={{ flex:"0 1 200px" }}>
          <option value="">All Roles</option>
          {jobs.map(j=><option key={j.id} value={j.id}>{j.title}</option>)}
        </select>
        <div style={{ display:"flex",alignItems:"center",gap:6,fontSize:12,color:"var(--tx3)",whiteSpace:"nowrap" }}>
          Score ≥ <input type="range" min={0} max={90} step={5} value={minScore} onChange={e=>setMinScore(+e.target.value)} style={{ width:70 }}/> <span style={{ fontFamily:"var(--mono)",minWidth:26 }}>{minScore}%</span>
        </div>
      </div>
      <div style={{ display:"flex",flexWrap:"wrap",gap:5,marginBottom:12 }}>
        {allSkills.slice(0,30).map(s=><SkillTag key={s} label={s} active={selSkills.includes(s)} onClick={()=>setSkills(p=>p.includes(s)?p.filter(x=>x!==s):[...p,s])}/>)}
        {selSkills.length>0&&<SkillTag label="✕ Clear filters" onClick={()=>setSkills([])}/>}
      </div>
      <div style={{ fontSize:11,color:"var(--tx3)",marginBottom:10 }}>{filtered.length} candidates · ranked by AI score</div>
      {filtered.length===0?<Empty msg="No candidates match"/>:(
        <div style={{ display:"flex",flexDirection:"column",gap:8 }}>
          {filtered.map((c,i)=>(
            <div key={c.id} onClick={()=>openDetail(c)} style={{ background:"var(--bg-c)",border:"1px solid var(--br)",borderRadius:12,padding:"12px 14px",cursor:"pointer",transition:"all .15s" }} onMouseEnter={e=>e.currentTarget.style.borderColor="var(--br-hi)"} onMouseLeave={e=>e.currentTarget.style.borderColor="var(--br)"}>
              <div style={{ display:"flex",alignItems:"center",gap:12 }}>
                <div style={{ width:20,textAlign:"right",fontFamily:"var(--mono)",fontSize:10,color:"var(--tx3)",fontWeight:700 }}>#{i+1}</div>
                <Av name={c.name} idx={c.id%6} size={40}/>
                <div style={{ flex:1,minWidth:0 }}>
                  <div style={{ display:"flex",alignItems:"center",gap:8,marginBottom:3,flexWrap:"wrap" }}>
                    <span style={{ fontSize:13,fontWeight:600 }}>{c.name}</span>
                    <StageBadge stage={c.dc_stage||c.stage}/>
                    {c.cgpa&&<CgpaBadge cgpa={c.cgpa}/>}
                    {c.source==="uploaded"&&<span style={{ fontSize:9,color:"var(--purple)",background:"var(--purple-bg)",border:"1px solid var(--purple-br)",borderRadius:20,padding:"1px 7px",fontWeight:600 }}>HR Upload</span>}
                    {c.source==="applied"&&<span style={{ fontSize:9,color:"var(--green)",background:"var(--green-bg)",border:"1px solid var(--green-br)",borderRadius:20,padding:"1px 7px",fontWeight:600 }}>Self Applied</span>}
                  </div>
                  <div style={{ fontSize:11,color:"var(--tx3)" }}>{c.role} · {c.college||"—"} {c.branch?"· "+c.branch.replace("Engineering","Eng."):""}</div>
                  {c.job_title&&<div style={{ fontSize:10,color:"var(--blue)",marginTop:2 }}>Applied for: {c.job_title} · {c.job_package}</div>}
                </div>
                <div style={{ textAlign:"right",flexShrink:0 }}>
                  <ScoreBadge score={c.score}/>
                  {c.feedback_count>0&&<div style={{ fontSize:10,color:"var(--amber)",marginTop:2 }}>★ {c.feedback_avg} ({c.feedback_count} reviews)</div>}
                </div>
              </div>
              <div style={{ marginTop:8,display:"flex",flexWrap:"wrap",gap:4 }}>
                {(c.skills||[]).slice(0,9).map(s=><span key={s} style={{ background:"var(--bg-s)",border:"1px solid var(--br)",borderRadius:20,padding:"1px 8px",fontSize:10,color:"var(--tx3)" }}>{s}</span>)}
                {(c.skills||[]).length>9&&<span style={{ fontSize:10,color:"var(--tx3)" }}>+{c.skills.length-9}</span>}
              </div>
              <div style={{ marginTop:7,display:"flex",alignItems:"center",gap:8 }}>
                <span style={{ fontSize:10,color:"var(--tx3)",whiteSpace:"nowrap" }}>AI Match</span><ScoreBar score={c.score}/>
              </div>
            </div>
          ))}
        </div>
      )}
      {detail&&<Drawer cand={detail} onClose={()=>setDetail(null)} onMove={move} onFeedback={addFeedback} drives={drives}/>}
      <Toasts toasts={toasts}/>
    </div>
  );

  /* ── INTERVIEWS ── */
  if (activeTab==="interviews") return (
    <div>
      <DrivePicker drives={drives} selected={selDrive} onChange={v=>{setSelDrive(v);setLoading(true);}}/>
      <div style={{ display:"flex",justifyContent:"flex-end",marginBottom:14 }}>
        <Btn variant="primary" onClick={()=>setSchedModal(true)}>+ Schedule Interview</Btn>
      </div>
      {interviews.length===0?<Empty msg="No interviews scheduled"/>:(
        <div style={{ display:"flex",flexDirection:"column",gap:10 }}>
          {interviews.map(iv=>(
            <Card key={iv.id}>
              <div style={{ display:"flex",alignItems:"center",gap:12 }}>
                <Av name={iv.cname||"?"} idx={iv.candidate_id%6} size={40}/>
                <div style={{ flex:1,minWidth:0 }}>
                  <div style={{ fontSize:13,fontWeight:600 }}>{iv.cname}</div>
                  <div style={{ fontSize:11,color:"var(--tx3)" }}>{iv.crole} · {iv.jtitle||""}  {iv.dname?`· ${iv.dname}`:""}</div>
                </div>
                <div style={{ textAlign:"right",flexShrink:0 }}>
                  <div style={{ fontSize:13,fontWeight:600,color:"var(--amber)" }}>📅 {iv.slot}</div>
                  <div style={{ fontSize:10,color:"var(--tx3)",marginTop:2 }}>{iv.round} · {iv.location}</div>
                  <div style={{ fontSize:10,color:"var(--tx3)" }}>with {iv.interviewer}</div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
      {schedModal&&<ScheduleModal form={schedForm} setForm={setSched} onClose={()=>setSchedModal(false)} onSubmit={schedule} cands={cands} drives={drives} jobs={jobs} slots={SLOTS}/>}
      <Toasts toasts={toasts}/>
    </div>
  );

  /* ── COMMUNICATIONS ── */
  if (activeTab==="comms") return (
    <div>
      <DrivePicker drives={drives} selected={selDrive} onChange={v=>{setSelDrive(v);setLoading(true);}}/>
      <div style={{ display:"flex",justifyContent:"flex-end",marginBottom:14 }}>
        <Btn variant="primary" onClick={()=>setCommModal(true)}>+ Send Message</Btn>
      </div>
      {comms.length===0?<Empty msg="No messages yet"/>:(
        <div style={{ display:"flex",flexDirection:"column",gap:8 }}>
          {comms.map(m=>(
            <div key={m.id} style={{ display:"flex",gap:12,alignItems:"flex-start",background:"var(--bg-c)",border:"1px solid var(--br)",borderRadius:10,padding:"11px 14px" }}>
              <Av name={m.cname||"?"} idx={m.candidate_id%6} size={32}/>
              <div style={{ flex:1,minWidth:0 }}>
                <div style={{ display:"flex",gap:6,marginBottom:4,flexWrap:"wrap",alignItems:"center" }}>
                  <span style={{ fontSize:12,fontWeight:600 }}>{m.cname}</span>
                  <span style={{ fontSize:10,background:m.type==="SMS"?"var(--purple-bg)":"var(--blue-bg)",color:m.type==="SMS"?"var(--purple)":"var(--blue)",borderRadius:20,padding:"1px 8px",fontWeight:600 }}>{m.type}</span>
                  {m.sent_by!=="System"&&<span style={{ fontSize:10,background:"var(--gold-bg)",color:"var(--gold)",borderRadius:20,padding:"1px 8px",fontWeight:600 }}>by {m.sent_by}</span>}
                  <span style={{ fontSize:9,color:"var(--tx3)",marginLeft:"auto",fontFamily:"var(--mono)" }}>{m.sent_at?.slice(0,16)}</span>
                </div>
                <div style={{ fontSize:12,color:"var(--tx2)" }}>{m.subject}</div>
              </div>
            </div>
          ))}
        </div>
      )}
      {commModal&&<CommModal form={commForm} setForm={setComm} onClose={()=>setCommModal(false)} onSubmit={sendComm} cands={cands} drives={drives}/>}
      <Toasts toasts={toasts}/>
    </div>
  );

  return null;
}

// ── Modals (extracted) ────────────────────────────────────────────
function ScheduleModal({ form, setForm, onClose, onSubmit, cands, drives, jobs, slots }) {
  const set = (k,v) => setForm(p=>({...p,[k]:v}));
  return (
    <Modal title="Schedule Interview" onClose={onClose}>
      <form onSubmit={onSubmit}>
        <FF label="Drive">
          <select value={form.drive_id} onChange={e=>set("drive_id",e.target.value)}>
            <option value="">Select drive…</option>
            {drives.map(d=><option key={d.id} value={d.id}>{d.type==="campus"?"🎓":"🌐"} {d.name}</option>)}
          </select>
        </FF>
        <FF label="Candidate">
          <select value={form.candidate_id} onChange={e=>set("candidate_id",e.target.value)} required>
            <option value="">Select candidate…</option>
            {cands.map(c=><option key={c.id} value={c.id}>{c.name} — {c.role} (Score:{c.score}%)</option>)}
          </select>
        </FF>
        <FF label="Job Role (optional)">
          <select value={form.job_id} onChange={e=>set("job_id",e.target.value)}>
            <option value="">Select role…</option>
            {jobs.map(j=><option key={j.id} value={j.id}>{j.title}</option>)}
          </select>
        </FF>
        <FF label="Time Slot">
          <div style={{ display:"flex",flexWrap:"wrap",gap:5 }}>
            {slots.map(s=><span key={s} onClick={()=>set("slot",s)} style={{ padding:"4px 9px",borderRadius:20,fontSize:11,cursor:"pointer",background:form.slot===s?"var(--blue)":"var(--bg-s)",color:form.slot===s?"#fff":"var(--tx3)",border:`1px solid ${form.slot===s?"var(--blue)":"var(--br)"}`,userSelect:"none" }}>{s}</span>)}
          </div>
        </FF>
        <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:10 }}>
          <FF label="Interviewer"><input required value={form.interviewer} onChange={e=>set("interviewer",e.target.value)}/></FF>
          <FF label="Location">
            <select value={form.location} onChange={e=>set("location",e.target.value)}>
              {["Zoom","Google Meet","Microsoft Teams","Office — Room A","Office — Room B","Phone Call"].map(l=><option key={l}>{l}</option>)}
            </select>
          </FF>
        </div>
        <FF label="Round"><input value={form.round} onChange={e=>set("round",e.target.value)}/></FF>
        <FF label="Notes (optional)"><textarea value={form.notes} onChange={e=>set("notes",e.target.value)} rows={2}/></FF>
        <div style={{ display:"flex",gap:8,justifyContent:"flex-end" }}><Btn onClick={onClose}>Cancel</Btn><Btn type="submit" variant="primary">Confirm &amp; Send Invite</Btn></div>
      </form>
    </Modal>
  );
}

function CommModal({ form, setForm, onClose, onSubmit, cands, drives }) {
  const set=(k,v)=>setForm(p=>({...p,[k]:v}));
  return (
    <Modal title="Send Message" onClose={onClose}>
      <form onSubmit={onSubmit}>
        <FF label="Drive (optional)"><select value={form.drive_id} onChange={e=>set("drive_id",e.target.value)}><option value="">All drives</option>{drives.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></FF>
        <FF label="Candidate"><select value={form.candidate_id} onChange={e=>set("candidate_id",e.target.value)} required><option value="">Select…</option>{cands.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></FF>
        <FF label="Type"><div style={{ display:"flex",gap:8 }}>{["Email","SMS"].map(t=><span key={t} onClick={()=>set("type",t)} style={{ padding:"6px 14px",borderRadius:20,fontSize:12,cursor:"pointer",background:form.type===t?"var(--blue)":"var(--bg-s)",color:form.type===t?"#fff":"var(--tx3)",border:`1px solid ${form.type===t?"var(--blue)":"var(--br)"}` }}>{t}</span>)}</div></FF>
        <FF label="Subject"><input required value={form.subject} onChange={e=>set("subject",e.target.value)}/></FF>
        <FF label="Body (optional)"><textarea value={form.body} onChange={e=>set("body",e.target.value)} rows={3}/></FF>
        <div style={{ display:"flex",gap:8,justifyContent:"flex-end" }}><Btn onClick={onClose}>Cancel</Btn><Btn type="submit" variant="primary">Send</Btn></div>
      </form>
    </Modal>
  );
}

// ── Create Drive Modal ────────────────────────────────────────────
function CreateDriveModal({ onClose, onSubmit }) {
  const [form, setForm] = useState({ name:"", type:"campus", college:"", drive_date:"", deadline:"", description:"" });
  const [loading, setLoading] = useState(false);
  const set = (k,v) => setForm(p=>({...p,[k]:v}));

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try { await onSubmit(form); } finally { setLoading(false); }
  }

  return (
    <Modal title="Create New Drive" onClose={onClose} width={560}>
      <form onSubmit={handleSubmit}>
        <FF label="Drive Name">
          <input required value={form.name} onChange={e=>set("name",e.target.value)} placeholder="e.g. NIT Surat — Summer 2025"/>
        </FF>
        <FF label="Type">
          <div style={{ display:"flex",gap:8 }}>
            {[["campus","🎓 Campus"],["offcampus","🌐 Off-Campus"]].map(([val,label])=>(
              <span key={val} onClick={()=>set("type",val)} style={{ padding:"6px 16px",borderRadius:20,fontSize:12,cursor:"pointer",background:form.type===val?"var(--blue)":"var(--bg-s)",color:form.type===val?"#fff":"var(--tx3)",border:`1px solid ${form.type===val?"var(--blue)":"var(--br)"}`,userSelect:"none",transition:"all .15s" }}>{label}</span>
            ))}
          </div>
        </FF>
        {form.type==="campus"&&(
          <FF label="College / University">
            <input value={form.college} onChange={e=>set("college",e.target.value)} placeholder="e.g. NIT Surat"/>
          </FF>
        )}
        <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:10 }}>
          <FF label="Drive Date">
            <input type="date" value={form.drive_date} onChange={e=>set("drive_date",e.target.value)}/>
          </FF>
          <FF label="Application Deadline">
            <input type="date" value={form.deadline} onChange={e=>set("deadline",e.target.value)}/>
          </FF>
        </div>
        <FF label="Description (optional)">
          <textarea value={form.description} onChange={e=>set("description",e.target.value)} rows={2} placeholder="Brief overview of the drive…"/>
        </FF>
        <div style={{ background:"var(--bg-s)",border:"1px solid var(--br)",borderRadius:10,padding:"10px 14px",marginBottom:14,display:"flex",alignItems:"center",gap:8 }}>
          <span style={{ fontSize:16 }}>🔑</span>
          <div>
            <div style={{ fontSize:11,fontWeight:600,color:"var(--tx2)" }}>Invite code</div>
            <div style={{ fontSize:11,color:"var(--tx3)" }}>A unique code will be auto-generated — share it with students to let them apply.</div>
          </div>
        </div>
        <div style={{ display:"flex",gap:8,justifyContent:"flex-end" }}>
          <Btn onClick={onClose}>Cancel</Btn>
          <Btn type="submit" variant="primary" disabled={!form.name.trim()||loading}>{loading?"Creating…":"Create Drive"}</Btn>
        </div>
      </form>
    </Modal>
  );
}

// ── Invite Code Reveal Modal ──────────────────────────────────────
function InviteCodeModal({ info, onClose }) {
  const [copied, setCopied] = useState(false);

  function copy() {
    navigator.clipboard?.writeText(info.code).catch(()=>{});
    setCopied(true);
    setTimeout(()=>setCopied(false), 2000);
  }

  return (
    <Modal title="Drive Created!" onClose={onClose} width={440}>
      <div style={{ textAlign:"center",padding:"8px 0 20px" }}>
        <div style={{ fontSize:32,marginBottom:10 }}>🎉</div>
        <div style={{ fontSize:14,fontWeight:600,marginBottom:4 }}>{info.name}</div>
        <div style={{ fontSize:12,color:"var(--tx3)",marginBottom:20 }}>Share the invite code below with students so they can join this drive.</div>
        <div style={{ background:"var(--bg-s)",border:"2px dashed var(--br-hi)",borderRadius:14,padding:"20px 24px",marginBottom:16 }}>
          <div style={{ fontSize:11,color:"var(--tx3)",fontWeight:600,textTransform:"uppercase",letterSpacing:".1em",marginBottom:8 }}>Invite Code</div>
          <div style={{ fontSize:32,fontWeight:800,fontFamily:"var(--mono)",letterSpacing:"0.18em",color:"var(--blue)",userSelect:"all" }}>{info.code}</div>
        </div>
        <div style={{ display:"flex",gap:8,justifyContent:"center" }}>
          <Btn variant="primary" onClick={copy}>{copied?"✓ Copied!":"📋 Copy Code"}</Btn>
          <Btn onClick={onClose}>Done</Btn>
        </div>
        <div style={{ fontSize:11,color:"var(--tx3)",marginTop:14 }}>Students enter this code under "My Drives" → "Join a Drive"</div>
      </div>
    </Modal>
  );
}
