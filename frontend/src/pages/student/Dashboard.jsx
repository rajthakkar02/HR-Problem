import React, { useEffect, useState, useCallback, useRef } from "react";
import { api } from "../../api.js";
import { Av, StageBadge, ScoreBadge, CgpaBadge, ScoreBar, Card, StatCard, Btn, Spinner, Empty, Toasts, useToast, Ring, Divider, Stars, FF } from "../../components/ui.jsx";
import { useAuth } from "../../contexts/AuthContext.jsx";

const STAGE_ORDER = ["Applied","Screened","Interview","Technical","Offer","Selected"];
const STAGE_COLOR = { Applied:"#4f86f7",Screened:"#9b7cf7",Interview:"#f5a623",Technical:"#f5793a",Offer:"#2dd4bf",Selected:"#2ecc8e",Rejected:"#f75f5f" };

function JourneyTimeline({ current }) {
  const ci = STAGE_ORDER.indexOf(current);
  return (
    <div style={{ position:"relative",padding:"10px 0" }}>
      <div style={{ position:"absolute",top:22,left:16,right:16,height:2,background:"var(--br)",zIndex:0 }}/>
      <div style={{ position:"absolute",top:22,left:16,height:2,background:`linear-gradient(to right,${STAGE_COLOR[current]},${STAGE_COLOR[current]}44)`,width:`${Math.max((ci/(STAGE_ORDER.length-1))*100,4)}%`,zIndex:1,transition:"width .5s ease" }}/>
      <div style={{ display:"flex",justifyContent:"space-between",position:"relative",zIndex:2 }}>
        {STAGE_ORDER.map((s,i)=>{
          const done=i<ci; const active=i===ci; const color=STAGE_COLOR[s];
          return (
            <div key={s} style={{ display:"flex",flexDirection:"column",alignItems:"center",gap:5,flex:1 }}>
              <div style={{ width:24,height:24,borderRadius:"50%",background:done||active?color:"var(--bg-s)",border:`2px solid ${done||active?color:"var(--br)"}`,display:"flex",alignItems:"center",justifyContent:"center",transition:"all .3s",boxShadow:active?`0 0 0 5px ${color}25`:undefined }}>
                {done&&<div style={{ width:8,height:8,borderRadius:"50%",background:"#000",opacity:.7 }}/>}
                {active&&<div style={{ width:8,height:8,borderRadius:"50%",background:"#fff" }}/>}
              </div>
              <div style={{ fontSize:9,color:active?color:done?color:"var(--tx3)",fontWeight:active||done?700:400,textAlign:"center",lineHeight:1.3,maxWidth:64 }}>{s}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Completeness({ profile }) {
  const checks=[
    {l:"Name",      ok:!!profile.name},
    {l:"Email",     ok:!!profile.email},
    {l:"Phone",     ok:!!profile.phone},
    {l:"CGPA",      ok:!!profile.cgpa},
    {l:"College",   ok:!!profile.college},
    {l:"Skills",    ok:(profile.skills||[]).length>0},
    {l:"Resume",    ok:!!profile.resume_path},
    {l:"Branch",    ok:!!profile.branch},
  ];
  const done=checks.filter(c=>c.ok).length, pct=Math.round(done/checks.length*100);
  const color=pct>=80?"var(--green)":pct>=50?"var(--blue)":"var(--amber)";
  return (
    <div style={{ display:"flex",alignItems:"center",gap:14 }}>
      <div style={{ position:"relative",display:"inline-flex",alignItems:"center",justifyContent:"center",flexShrink:0 }}>
        <Ring pct={pct} size={60} stroke={5} color={color}/>
        <span style={{ position:"absolute",fontSize:13,fontWeight:700,color }}>{pct}%</span>
      </div>
      <div style={{ flex:1 }}>
        <div style={{ fontSize:12,fontWeight:600,marginBottom:5 }}>Profile Completeness</div>
        <div style={{ display:"flex",flexWrap:"wrap",gap:4 }}>
          {checks.map(c=><span key={c.l} style={{ fontSize:10,borderRadius:20,padding:"2px 8px",background:c.ok?"var(--green-bg)":"var(--bg-s)",color:c.ok?"var(--green)":"var(--tx3)",border:`1px solid ${c.ok?"var(--green-br)":"var(--br)"}` }}>{c.ok?"✓":"○"} {c.l}</span>)}
        </div>
      </div>
    </div>
  );
}

function SetupProfile({ user, onCreated }) {
  const [step, setStep] = useState(1); // 1=upload/manual, 2=fill form
  const [form, setForm] = useState({ name:user.name, email:user.email, phone:"", role:"Software Engineer", cgpa:"", college:"", degree:"B.Tech", branch:"", grad_year:"2025", skills:"" });
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [parsed, setParsed] = useState(null);
  const [err, setErr] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const { toasts, add:toast } = useToast();
  const fileRef = useRef();

  function setF(k,v) { setForm(p=>({...p,[k]:v})); }

  async function parseResume() {
    if (!file) return;
    setLoading(true);
    try {
      const { data } = await api.uploadOwnResume(file);
      setParsed(data);
      setForm(p=>({ ...p, role:data.role||p.role, phone:data.phone||p.phone, cgpa:data.cgpa?String(data.cgpa):p.cgpa, college:data.college||p.college, degree:data.degree||p.degree, branch:data.branch||p.branch, grad_year:data.grad_year||p.grad_year, skills:(data.skills||[]).join(", ")||p.skills, score:String(data.score||70), resume_path:data.resume_path||"" }));
      setStep(2); toast("Resume parsed! Review and save your profile.");
    } catch(e) { setErr(e.message); }
    finally { setLoading(false); }
  }

  async function saveProfile() {
    setLoading(true); setErr("");
    try {
      const skills=form.skills.split(",").map(s=>s.trim()).filter(Boolean);
      await api.createProfile({ ...form, skills, cgpa:form.cgpa?+form.cgpa:null, experience:0, score:+form.score||70 });
      if (inviteCode.trim()) {
        try { await api.joinDrive({ invite_code:inviteCode.trim() }); }
        catch(e) { toast("Profile created but drive code invalid: "+e.message,"error"); }
      }
      onCreated();
    } catch(e) { setErr(e.message); }
    finally { setLoading(false); }
  }

  return (
    <div style={{ maxWidth:580,margin:"40px auto" }}>
      <Toasts toasts={toasts}/>
      <div style={{ textAlign:"center",marginBottom:28 }}>
        <div style={{ fontSize:36,marginBottom:10 }}>🎓</div>
        <h2 style={{ fontSize:20,fontWeight:700,fontFamily:"var(--font-display)",marginBottom:6 }}>Set Up Your Profile</h2>
        <p style={{ fontSize:13,color:"var(--tx3)" }}>Upload your resume for instant AI-powered profile creation, or fill in manually.</p>
      </div>

      {step===1 && (
        <div>
          {/* Resume upload option */}
          <div onClick={()=>fileRef.current?.click()} style={{ border:`2px dashed ${file?"var(--blue)":"var(--br)"}`,borderRadius:14,padding:"28px 20px",textAlign:"center",cursor:"pointer",background:file?"var(--blue-bg)":"var(--bg-c)",transition:"all .2s",marginBottom:12 }}>
            <input ref={fileRef} type="file" accept=".pdf,.txt" style={{ display:"none" }} onChange={e=>setFile(e.target.files[0])}/>
            <div style={{ fontSize:28,marginBottom:8,opacity:.7 }}>📄</div>
            {file?<><div style={{ fontSize:13,fontWeight:600,color:"var(--blue)" }}>{file.name}</div><div style={{ fontSize:11,color:"var(--tx3)" }}>Ready to parse</div></>:<><div style={{ fontSize:13,fontWeight:600 }}>Upload Resume (PDF / TXT)</div><div style={{ fontSize:11,color:"var(--tx3)",marginTop:3 }}>AI extracts all fields automatically</div></>}
          </div>
          {file&&<Btn variant="primary" fullWidth onClick={parseResume} disabled={loading}>{loading?"Parsing…":"⚡ Parse Resume & Continue"}</Btn>}
          {file&&<div style={{ textAlign:"center",margin:"10px 0",fontSize:11,color:"var(--tx3)" }}>or</div>}
          <Btn fullWidth onClick={()=>setStep(2)}>Fill Profile Manually</Btn>
          {err&&<div style={{ color:"var(--red)",fontSize:12,marginTop:8 }}>{err}</div>}
        </div>
      )}

      {step===2 && (
        <div>
          {parsed&&<div style={{ background:"var(--green-bg)",border:"1px solid var(--green-br)",borderRadius:9,padding:"8px 14px",marginBottom:14,fontSize:12,color:"var(--green)" }}>✅ Resume parsed — {(parsed.skills||[]).length} skills detected. Review and save.</div>}
          <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:12 }}>
            <FF label="Full Name"><input value={form.name} onChange={e=>setF("name",e.target.value)} required/></FF>
            <FF label="Email"><input value={form.email} onChange={e=>setF("email",e.target.value)} required/></FF>
            <FF label="Phone"><input value={form.phone} onChange={e=>setF("phone",e.target.value)} placeholder="+91 XXXXXXXXXX"/></FF>
            <FF label="Applying As"><input value={form.role} onChange={e=>setF("role",e.target.value)}/></FF>
            <FF label="College"><input value={form.college} onChange={e=>setF("college",e.target.value)} required/></FF>
            <FF label="Degree">
              <select value={form.degree} onChange={e=>setF("degree",e.target.value)}>
                {["B.Tech","B.E","M.Tech","MBA","BCA","MCA","B.Sc","M.Sc","Ph.D","Other"].map(d=><option key={d}>{d}</option>)}
              </select>
            </FF>
            <FF label="Branch"><input value={form.branch} onChange={e=>setF("branch",e.target.value)} required/></FF>
            <FF label="Grad Year"><input value={form.grad_year} onChange={e=>setF("grad_year",e.target.value)}/></FF>
            <FF label="CGPA (out of 10)"><input type="number" min={0} max={10} step={0.1} value={form.cgpa} onChange={e=>setF("cgpa",e.target.value)} placeholder="e.g. 8.5"/></FF>
          </div>
          <FF label="Skills (comma-separated)"><textarea value={form.skills} onChange={e=>setF("skills",e.target.value)} rows={2} placeholder="Python, React, SQL…"/></FF>
          <FF label="Drive Invite Code (optional)">
            <input value={inviteCode} onChange={e=>setInviteCode(e.target.value.toUpperCase())} placeholder="e.g. NITSRT25"/>
            <div style={{ fontSize:10,color:"var(--tx3)",marginTop:3 }}>Get this from your college Placement Officer</div>
          </FF>
          {err&&<div style={{ background:"var(--red-bg)",border:"1px solid var(--red-br)",borderRadius:8,padding:"8px 12px",fontSize:12,color:"var(--red)",marginBottom:10 }}>{err}</div>}
          <div style={{ display:"flex",gap:10 }}>
            <Btn onClick={()=>setStep(1)}>← Back</Btn>
            <Btn variant="primary" fullWidth onClick={saveProfile} disabled={loading||!form.name||!form.college}>{loading?"Saving…":"✓ Create My Profile"}</Btn>
          </div>
        </div>
      )}
    </div>
  );
}

export default function StudentDashboard({ activeTab }) {
  const { user } = useAuth();
  const [profile,  setProfile]  = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [noProfile,setNoProfile]= useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [joining,  setJoining]  = useState(false);
  const { toasts, add:toast } = useToast();

  const load = useCallback(async () => {
    try {
      const r = await api.myProfile();
      if (!r.data) setNoProfile(true);
      else setProfile(r.data);
    } catch { setNoProfile(true); }
    finally { setLoading(false); }
  }, []);
  useEffect(()=>{ load(); },[load]);

  async function joinDrive(e) {
    e.preventDefault(); setJoining(true);
    try {
      await api.joinDrive({ invite_code:joinCode.toUpperCase() });
      toast("Joined drive successfully! ✓"); setJoinCode(""); load();
    } catch(e) { toast(e.message,"error"); }
    finally { setJoining(false); }
  }

  if (loading) return <Spinner/>;
  if (noProfile) return <SetupProfile user={user} onCreated={()=>{setNoProfile(false);load();}}/>;

  if (!profile) return <Spinner/>;

  const currStage = profile.drives?.[0]?.stage || profile.stage || "Applied";
  const avgFb = profile.feedback?.length ? (profile.feedback.reduce((s,f)=>s+f.rating,0)/profile.feedback.length).toFixed(1) : null;

  /* ── MY DASHBOARD ── */
  if (activeTab==="dashboard") return (
    <div>
      {/* Profile card */}
      <Card style={{ marginBottom:16 }}>
        <div style={{ display:"flex",gap:16,marginBottom:14 }}>
          <Av name={profile.name} idx={profile.id%6} size={60}/>
          <div style={{ flex:1,minWidth:0 }}>
            <div style={{ fontSize:18,fontWeight:800,fontFamily:"var(--font-display)",marginBottom:3 }}>{profile.name}</div>
            <div style={{ fontSize:12,color:"var(--tx2)",marginBottom:4 }}>{profile.degree} in {profile.branch||"—"}</div>
            <div style={{ fontSize:11,color:"var(--tx3)",marginBottom:8 }}>🎓 {profile.college} · Class of {profile.grad_year}</div>
            <div style={{ display:"flex",gap:7,flexWrap:"wrap" }}>
              <StageBadge stage={profile.stage}/>
              <ScoreBadge score={profile.score}/>
              {profile.cgpa&&<CgpaBadge cgpa={profile.cgpa}/>}
              {avgFb&&<span style={{ fontSize:11,color:"#f5a623",background:"rgba(245,166,35,.1)",borderRadius:20,padding:"2px 9px" }}>★ {avgFb}</span>}
            </div>
          </div>
          <div style={{ textAlign:"right",flexShrink:0 }}>
            <div style={{ fontSize:26,fontWeight:800,color:"var(--blue)",fontFamily:"var(--font-display)" }}>{profile.score}%</div>
            <div style={{ fontSize:9,color:"var(--tx3)",marginBottom:6 }}>AI MATCH SCORE</div>
            <ScoreBar score={profile.score}/>
          </div>
        </div>
        <div style={{ display:"flex",flexWrap:"wrap",gap:4,marginBottom:14 }}>
          {(profile.skills||[]).map(s=><span key={s} style={{ background:"var(--bg-s)",border:"1px solid var(--br)",borderRadius:20,padding:"2px 9px",fontSize:10,color:"var(--tx2)" }}>{s}</span>)}
        </div>
        <Completeness profile={profile}/>
      </Card>

      {/* Stats */}
      <div style={{ display:"flex",gap:12,flexWrap:"wrap",marginBottom:16 }}>
        <StatCard label="Drives Registered" value={profile.drives?.length||0}    sub="campus + off-campus"  icon="🏫"/>
        <StatCard label="Interviews"         value={profile.interviews?.length||0} sub="scheduled"            icon="📅" color="var(--amber)"/>
        <StatCard label="HR Feedback"        value={profile.feedback?.length||0}   sub="reviews received"     icon="⭐" color="var(--purple)"/>
        <StatCard label="Offers"             value={profile.offers?.length||0}     sub="received"             icon="🎉" color="var(--green)" accent={profile.offers?.length?"var(--green-br)":undefined}/>
      </div>

      {/* Drive journeys */}
      {profile.drives?.length>0 && profile.drives.map(d=>(
        <Card key={d.drive_id} style={{ marginBottom:14 }}>
          <div style={{ display:"flex",alignItems:"center",gap:10,marginBottom:12 }}>
            <span style={{ fontSize:18 }}>{d.dtype==="campus"?"🎓":"🌐"}</span>
            <div style={{ flex:1,minWidth:0 }}>
              <div style={{ fontSize:13,fontWeight:700,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>{d.dname}</div>
              <div style={{ fontSize:10,color:"var(--tx3)" }}>{d.college||"Off-Campus"} · {d.drive_date} {d.jtitle?`· Applied for: ${d.jtitle}`:""}</div>
            </div>
            <StageBadge stage={d.stage}/>
          </div>
          <JourneyTimeline current={d.stage}/>
        </Card>
      ))}

      {/* Join a drive */}
      <Card style={{ marginBottom:16 }}>
        <div style={{ fontSize:11,fontWeight:700,color:"var(--tx3)",textTransform:"uppercase",letterSpacing:".07em",marginBottom:10 }}>Join a Drive</div>
        <form onSubmit={joinDrive} style={{ display:"flex",gap:10 }}>
          <input value={joinCode} onChange={e=>setJoinCode(e.target.value.toUpperCase())} placeholder="Enter invite code (e.g. NITSRT25)" style={{ flex:1 }}/>
          <Btn type="submit" variant="primary" disabled={joining||!joinCode.trim()}>{joining?"Joining…":"Join Drive"}</Btn>
        </form>
        <div style={{ fontSize:10,color:"var(--tx3)",marginTop:6 }}>Get the invite code from your Placement Officer or the company's HR team</div>
      </Card>

      {/* Upcoming interviews */}
      {profile.interviews?.length>0 && (
        <Card style={{ marginBottom:16 }}>
          <div style={{ fontSize:11,fontWeight:700,color:"var(--tx3)",textTransform:"uppercase",letterSpacing:".07em",marginBottom:12 }}>Upcoming Interviews</div>
          {profile.interviews.map(iv=>(
            <div key={iv.id} style={{ display:"flex",gap:10,alignItems:"center",padding:"10px 12px",background:"var(--amber-bg)",border:"1px solid var(--amber-br)",borderRadius:10,marginBottom:8 }}>
              <div style={{ fontSize:22,flexShrink:0 }}>📅</div>
              <div style={{ flex:1 }}>
                <div style={{ fontSize:13,fontWeight:700,color:"var(--amber)" }}>{iv.slot}</div>
                <div style={{ fontSize:12,color:"var(--tx2)",marginTop:2 }}>{iv.round} {iv.dname?`· ${iv.dname}`:""}</div>
                <div style={{ fontSize:11,color:"var(--tx3)" }}>with {iv.interviewer} · {iv.location}</div>
              </div>
              <span style={{ fontSize:10,fontWeight:600,color:"var(--green)",background:"var(--green-bg)",border:"1px solid var(--green-br)",borderRadius:20,padding:"3px 10px",flexShrink:0 }}>✓ Confirmed</span>
            </div>
          ))}
        </Card>
      )}

      {/* Feedback */}
      {profile.feedback?.length>0 && (
        <Card style={{ marginBottom:16 }}>
          <div style={{ fontSize:11,fontWeight:700,color:"var(--tx3)",textTransform:"uppercase",letterSpacing:".07em",marginBottom:12 }}>Interview Feedback</div>
          {profile.feedback.map((f,i)=>(
            <div key={i} style={{ background:"var(--bg-s)",border:"1px solid var(--br)",borderRadius:9,padding:"9px 12px",marginBottom:8 }}>
              <div style={{ display:"flex",alignItems:"center",gap:7,marginBottom:4 }}>
                <Av name={f.reviewer} idx={i%6} size={24}/><span style={{ fontSize:12,fontWeight:600 }}>{f.reviewer}</span><Stars n={f.rating}/><span style={{ fontSize:9,color:"var(--tx3)",marginLeft:"auto" }}>{f.round}</span>
              </div>
              <div style={{ fontSize:12,color:"var(--tx2)",lineHeight:1.6 }}>{f.comment}</div>
            </div>
          ))}
        </Card>
      )}

      {/* Offers */}
      {profile.offers?.length>0 && (
        <Card>
          <div style={{ fontSize:11,fontWeight:700,color:"var(--tx3)",textTransform:"uppercase",letterSpacing:".07em",marginBottom:12 }}>Offer Letters</div>
          {profile.offers.map(o=>(
            <div key={o.id} style={{ display:"flex",gap:12,alignItems:"center",padding:"12px 14px",background:o.status==="Accepted"?"var(--green-bg)":o.status==="Declined"?"var(--red-bg)":"var(--blue-bg)",border:`1px solid ${o.status==="Accepted"?"var(--green-br)":o.status==="Declined"?"var(--red-br)":"var(--blue-br)"}`,borderRadius:10,marginBottom:8 }}>
              <div style={{ fontSize:28,flexShrink:0 }}>🎉</div>
              <div style={{ flex:1 }}>
                <div style={{ fontSize:13,fontWeight:700 }}>{o.dname||"TechCorp"}</div>
                <div style={{ fontSize:12,color:"var(--tx2)" }}>{o.jtitle} · ₹{o.package_lpa} LPA</div>
                {o.joining_date&&<div style={{ fontSize:11,color:"var(--tx3)" }}>Joining: {o.joining_date}</div>}
              </div>
              <div>
                {o.status==="Accepted"&&<span style={{ fontSize:11,fontWeight:700,color:"var(--green)",background:"var(--green-bg)",border:"1px solid var(--green-br)",borderRadius:20,padding:"3px 10px" }}>✓ Accepted</span>}
                {o.status==="Pending"&&(
                  <div style={{ display:"flex",gap:6 }}>
                    <button onClick={()=>api.updateOffer(o.id,"Accepted").then(load).catch(e=>toast(e.message,"error"))} style={{ background:"var(--green)",color:"#000",border:"none",borderRadius:8,padding:"5px 12px",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"var(--font)" }}>Accept</button>
                    <button onClick={()=>api.updateOffer(o.id,"Declined").then(load).catch(e=>toast(e.message,"error"))} style={{ background:"var(--red-bg)",color:"var(--red)",border:"1px solid var(--red-br)",borderRadius:8,padding:"5px 12px",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"var(--font)" }}>Decline</button>
                  </div>
                )}
                {o.status==="Declined"&&<span style={{ fontSize:11,color:"var(--red)" }}>Declined</span>}
              </div>
            </div>
          ))}
        </Card>
      )}
      <Toasts toasts={toasts}/>
    </div>
  );

  /* ── DRIVES TAB ── */
  if (activeTab==="drives") {
    const registeredDriveIds = new Set((profile.drives||[]).map(d=>d.drive_id));
    return (
      <div>
        <div style={{ marginBottom:16 }}>
          <div style={{ fontSize:11,fontWeight:700,color:"var(--tx3)",textTransform:"uppercase",letterSpacing:".07em",marginBottom:10 }}>My Registered Drives</div>
          {profile.drives?.length===0&&<Empty msg="You haven't joined any drives yet. Use an invite code from your Placement Officer."/>}
          <div style={{ display:"flex",flexDirection:"column",gap:10 }}>
            {profile.drives?.map(d=>(
              <Card key={d.drive_id}>
                <div style={{ display:"flex",gap:12,alignItems:"center" }}>
                  <div style={{ fontSize:28 }}>{d.dtype==="campus"?"🎓":"🌐"}</div>
                  <div style={{ flex:1,minWidth:0 }}>
                    <div style={{ fontSize:13,fontWeight:700 }}>{d.dname}</div>
                    <div style={{ fontSize:11,color:"var(--tx3)" }}>{d.college||"Off-Campus"} · {d.drive_date}</div>
                    {d.jtitle&&<div style={{ fontSize:11,color:"var(--blue)",marginTop:2 }}>Role: {d.jtitle} · {d.jpkg}</div>}
                  </div>
                  <div style={{ textAlign:"right",flexShrink:0 }}>
                    <StageBadge stage={d.stage}/>
                    <div style={{ fontSize:9,color:"var(--tx3)",marginTop:4,textTransform:"uppercase",letterSpacing:".05em" }}>{d.dstatus}</div>
                  </div>
                </div>
                <div style={{ marginTop:12 }}>
                  <JourneyTimeline current={d.stage}/>
                </div>
              </Card>
            ))}
          </div>
        </div>
        {/* Join another */}
        <Card>
          <div style={{ fontSize:11,fontWeight:700,color:"var(--tx3)",textTransform:"uppercase",letterSpacing:".07em",marginBottom:10 }}>Join Another Drive</div>
          <form onSubmit={joinDrive} style={{ display:"flex",gap:10 }}>
            <input value={joinCode} onChange={e=>setJoinCode(e.target.value.toUpperCase())} placeholder="Invite code (e.g. IITGN25)" style={{ flex:1 }}/>
            <Btn type="submit" variant="primary" disabled={joining||!joinCode.trim()}>{joining?"Joining…":"Join"}</Btn>
          </form>
          <div style={{ marginTop:10,fontSize:11,color:"var(--tx3)" }}>Demo codes: <strong>NITSRT25</strong> · <strong>IITGN25</strong> · <strong>OFFSPR25</strong></div>
        </Card>
        <Toasts toasts={toasts}/>
      </div>
    );
  }

  /* ── INTERVIEWS TAB ── */
  if (activeTab==="interviews") return (
    <div>
      <div style={{ fontSize:11,fontWeight:700,color:"var(--tx3)",textTransform:"uppercase",letterSpacing:".07em",marginBottom:14 }}>My Interviews ({profile.interviews?.length||0})</div>
      {!profile.interviews?.length?<Empty msg="No interviews scheduled yet"/>:(
        <div style={{ display:"flex",flexDirection:"column",gap:10 }}>
          {profile.interviews.map(iv=>(
            <Card key={iv.id}>
              <div style={{ display:"flex",gap:12,alignItems:"center" }}>
                <div style={{ width:44,height:44,borderRadius:11,background:"var(--amber-bg)",border:"1px solid var(--amber-br)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,flexShrink:0 }}>📅</div>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:14,fontWeight:700,color:"var(--amber)",marginBottom:2 }}>{iv.slot}</div>
                  <div style={{ fontSize:12,color:"var(--tx2)" }}>{iv.round} {iv.jtitle?`· ${iv.jtitle}`:""}</div>
                  <div style={{ fontSize:11,color:"var(--tx3)" }}>with {iv.interviewer} · {iv.location}</div>
                  {iv.dname&&<div style={{ fontSize:10,color:"var(--tx3)",marginTop:2 }}>Drive: {iv.dname}</div>}
                </div>
                <span style={{ fontSize:11,fontWeight:600,color:"var(--green)",background:"var(--green-bg)",border:"1px solid var(--green-br)",borderRadius:20,padding:"4px 12px",flexShrink:0 }}>✓ Confirmed</span>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );

  /* ── FEEDBACK TAB ── */
  if (activeTab==="feedback") return (
    <div>
      <div style={{ fontSize:11,fontWeight:700,color:"var(--tx3)",textTransform:"uppercase",letterSpacing:".07em",marginBottom:14 }}>Interview Feedback ({profile.feedback?.length||0})</div>
      {!profile.feedback?.length?<Empty msg="No feedback received yet"/>:(
        <div style={{ display:"flex",flexDirection:"column",gap:10 }}>
          {profile.feedback.map((f,i)=>(
            <Card key={i}>
              <div style={{ display:"flex",alignItems:"center",gap:10,marginBottom:8 }}>
                <Av name={f.reviewer} idx={i%6} size={38}/>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:13,fontWeight:600 }}>{f.reviewer}</div>
                  <div style={{ fontSize:11,color:"var(--tx3)" }}>{f.round} {f.dname?`· ${f.dname}`:""}</div>
                </div>
                <Stars n={f.rating}/>
              </div>
              <div style={{ fontSize:13,color:"var(--tx2)",lineHeight:1.7,padding:"10px 12px",background:"var(--bg-s)",border:"1px solid var(--br)",borderRadius:9 }}>{f.comment}</div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );

  return null;
}
