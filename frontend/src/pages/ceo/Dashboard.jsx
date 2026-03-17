import React, { useEffect, useState, useCallback } from "react";
import { api } from "../../api.js";
import { StatCard, Card, Av, StageBadge, ScoreBadge, CgpaBadge, ScoreBar, Spinner, Empty, Btn, Modal, FF, Toasts, useToast, Divider, Ring } from "../../components/ui.jsx";

const STAGE_ORDER = ["Applied","Screened","Interview","Technical","Offer","Selected"];
const STAGE_COLOR = { Applied:"#4f86f7",Screened:"#9b7cf7",Interview:"#f5a623",Technical:"#f5793a",Offer:"#2dd4bf",Selected:"#2ecc8e",Rejected:"#f75f5f" };
const BRANCH_COLOR = ["#4f86f7","#2ecc8e","#9b7cf7","#f5a623","#2dd4bf","#f75f5f","#e8b84b","#f5793a"];

// ── Mini donut chart ──────────────────────────────────────────────
function Donut({ data, size=120, label="" }) {
  const total = data.reduce((s,d)=>s+d.v,0)||1;
  let cumulative = 0;
  const segments = data.map(d => {
    const pct = d.v/total; const start = cumulative; cumulative += pct;
    return { ...d, pct, start };
  });
  const R=46, CX=60, CY=60;
  function arc(start,pct) {
    const a1=start*2*Math.PI-Math.PI/2, a2=(start+pct)*2*Math.PI-Math.PI/2;
    const x1=CX+R*Math.cos(a1),y1=CY+R*Math.sin(a1),x2=CX+R*Math.cos(a2),y2=CY+R*Math.sin(a2);
    return `M ${CX} ${CY} L ${x1} ${y1} A ${R} ${R} 0 ${pct>.5?1:0} 1 ${x2} ${y2} Z`;
  }
  return (
    <div style={{ display:"flex", alignItems:"center", gap:12 }}>
      <svg width={size} height={size} viewBox="0 0 120 120">
        {segments.filter(s=>s.pct>0).map((s,i)=><path key={i} d={arc(s.start,s.pct)} fill={s.color} opacity={.85}/>)}
        <circle cx={CX} cy={CY} r={28} fill="var(--bg-c)"/>
        <text x={CX} y={CY+1} textAnchor="middle" dominantBaseline="middle" fill="var(--tx)" fontSize={12} fontWeight={700}>{total}</text>
        <text x={CX} y={CY+14} textAnchor="middle" dominantBaseline="middle" fill="var(--tx3)" fontSize={8}>{label}</text>
      </svg>
      <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
        {segments.map((s,i)=>(
          <div key={i} style={{ display:"flex", alignItems:"center", gap:6 }}>
            <div style={{ width:8,height:8,borderRadius:2,background:s.color,flexShrink:0 }}/>
            <span style={{ fontSize:10,color:"var(--tx2)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",maxWidth:80 }}>{s.label}</span>
            <span style={{ fontSize:10,fontWeight:700,color:s.color,marginLeft:"auto",fontFamily:"var(--mono)" }}>{s.v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Drive card ────────────────────────────────────────────────────
function DriveCard({ drive, onClick, selected }) {
  const pct = drive.total>0 ? Math.round(drive.placed/drive.total*100) : 0;
  const isDone = drive.status==="Completed";
  return (
    <div onClick={onClick} style={{ background:selected?"var(--bg-h)":"var(--bg-c)", border:`1px solid ${selected?"var(--blue)":"var(--br)"}`, borderRadius:12, padding:"14px 16px", cursor:"pointer", transition:"all .15s" }}
      onMouseEnter={e=>{if(!selected)e.currentTarget.style.borderColor="var(--br-hi)"}}
      onMouseLeave={e=>{if(!selected)e.currentTarget.style.borderColor="var(--br)"}}>
      <div style={{ display:"flex", alignItems:"flex-start", gap:10, marginBottom:10 }}>
        <div style={{ width:34,height:34,borderRadius:8, background:drive.type==="campus"?"var(--blue-bg)":"var(--purple-bg)", display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,flexShrink:0 }}>
          {drive.type==="campus"?"🎓":"🌐"}
        </div>
        <div style={{ flex:1, minWidth:0 }}>
          <div style={{ fontSize:12,fontWeight:700,marginBottom:2,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>{drive.name}</div>
          <div style={{ fontSize:10,color:"var(--tx3)" }}>{drive.college||"Online / Off-Campus"}</div>
          <div style={{ fontSize:10,color:"var(--amber)",marginTop:2,fontWeight:600 }}>{drive.drive_date}</div>
        </div>
        <span style={{ fontSize:9,fontWeight:700,padding:"2px 8px",borderRadius:20,background:isDone?"var(--green-bg)":drive.status==="Cancelled"?"var(--red-bg)":"var(--blue-bg)",color:isDone?"var(--green)":drive.status==="Cancelled"?"var(--red)":"var(--blue)",border:`1px solid ${isDone?"var(--green-br)":drive.status==="Cancelled"?"var(--red-br)":"var(--blue-br)"}`,flexShrink:0 }}>
          {drive.status}
        </span>
      </div>
      <div style={{ display:"flex", gap:12 }}>
        <div style={{ textAlign:"center", flex:1 }}>
          <div style={{ fontSize:18,fontWeight:800,color:"var(--blue)",fontFamily:"var(--font-display)" }}>{drive.total||0}</div>
          <div style={{ fontSize:9,color:"var(--tx3)" }}>Applicants</div>
        </div>
        <div style={{ textAlign:"center", flex:1 }}>
          <div style={{ fontSize:18,fontWeight:800,color:"var(--green)",fontFamily:"var(--font-display)" }}>{drive.placed||0}</div>
          <div style={{ fontSize:9,color:"var(--tx3)" }}>Placed</div>
        </div>
        <div style={{ textAlign:"center", flex:1 }}>
          <div style={{ fontSize:18,fontWeight:800,color:"var(--amber)",fontFamily:"var(--font-display)" }}>{pct}%</div>
          <div style={{ fontSize:9,color:"var(--tx3)" }}>Placed %</div>
        </div>
      </div>
    </div>
  );
}

// ── Drive detail panel ────────────────────────────────────────────
function DriveDetail({ driveId, onSuggest }) {
  const [drive, setDrive] = useState(null);
  useEffect(() => { if(driveId) api.getDrive(driveId).then(r=>setDrive(r.data)); }, [driveId]);
  if (!drive) return <Spinner/>;

  const placed = drive.placed||drive.byStage?.find(s=>s.stage==="Selected")?.count||0;

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
      {/* header */}
      <div style={{ background:"var(--bg-c)", border:"1px solid var(--br)", borderRadius:12, padding:"16px 18px" }}>
        <div style={{ display:"flex", gap:14, alignItems:"flex-start", marginBottom:14 }}>
          <div style={{ fontSize:32 }}>{drive.type==="campus"?"🎓":"🌐"}</div>
          <div style={{ flex:1 }}>
            <div style={{ fontSize:16,fontWeight:800,fontFamily:"var(--font-display)",marginBottom:3 }}>{drive.name}</div>
            {drive.college && <div style={{ fontSize:12,color:"var(--tx3)",marginBottom:3 }}>📍 {drive.college}</div>}
            <div style={{ fontSize:12,color:"var(--amber)",fontWeight:600 }}>📅 {drive.drive_date} · Deadline: {drive.deadline}</div>
          </div>
          <div style={{ textAlign:"right", flexShrink:0 }}>
            <div style={{ fontSize:10,color:"var(--tx3)",marginBottom:4 }}>Invite Code</div>
            <div style={{ fontFamily:"var(--mono)",fontSize:14,fontWeight:700,color:"var(--blue)",background:"var(--blue-bg)",border:"1px solid var(--blue-br)",borderRadius:6,padding:"4px 10px" }}>{drive.invite_code}</div>
          </div>
        </div>

        {/* KPIs */}
        <div style={{ display:"flex", gap:10, flexWrap:"wrap" }}>
          {[
            { l:"Total Applicants", v:drive.total_candidates||0, color:"var(--tx)" },
            { l:"Placed",           v:placed, color:"var(--green)" },
            { l:"Offers Released",  v:drive.offers||0, color:"var(--teal)" },
            { l:"Accepted",         v:drive.accepted||0, color:"var(--green)" },
            { l:"Avg AI Score",     v:`${drive.avgScore||0}%`, color:"var(--blue)" },
            { l:"Avg CGPA",         v:drive.avgCgpa||"—", color:"var(--purple)" },
            { l:"Avg CTC",          v:drive.avgPkg?`₹${drive.avgPkg}L`:"—", color:"var(--gold)" },
          ].map(k=>(
            <div key={k.l} style={{ flex:"1 1 100px", background:"var(--bg-s)", border:"1px solid var(--br)", borderRadius:8, padding:"8px 10px", minWidth:90 }}>
              <div style={{ fontSize:9,color:"var(--tx3)",textTransform:"uppercase",letterSpacing:".07em",marginBottom:3 }}>{k.l}</div>
              <div style={{ fontSize:16,fontWeight:800,color:k.color,fontFamily:"var(--font-display)" }}>{k.v}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display:"flex", gap:14, flexWrap:"wrap" }}>
        {/* Pipeline bar */}
        <Card style={{ flex:"1 1 320px" }}>
          <div style={{ fontSize:10,fontWeight:700,color:"var(--tx3)",textTransform:"uppercase",letterSpacing:".07em",marginBottom:12 }}>Pipeline Breakdown</div>
          {STAGE_ORDER.map(s => {
            const cnt=drive.byStage?.find(b=>b.stage===s)?.count||0;
            const total=drive.total_candidates||1;
            return (
              <div key={s} style={{ marginBottom:8 }}>
                <div style={{ display:"flex",justifyContent:"space-between",marginBottom:3 }}>
                  <span style={{ fontSize:11,color:STAGE_COLOR[s],fontWeight:600 }}>{s}</span>
                  <span style={{ fontSize:11,fontFamily:"var(--mono)",fontWeight:700 }}>{cnt}</span>
                </div>
                <div style={{ height:4,background:"var(--br)",borderRadius:2 }}>
                  <div style={{ width:`${(cnt/total)*100}%`,height:"100%",background:STAGE_COLOR[s],borderRadius:2,transition:"width .5s" }}/>
                </div>
              </div>
            );
          })}
        </Card>

        {/* Branch distribution */}
        {drive.byBranch?.length>0 && (
          <Card style={{ flex:"1 1 240px" }}>
            <div style={{ fontSize:10,fontWeight:700,color:"var(--tx3)",textTransform:"uppercase",letterSpacing:".07em",marginBottom:12 }}>Branch Distribution</div>
            <Donut label="candidates" data={drive.byBranch.slice(0,6).map((b,i)=>({ label:b.branch.replace("Engineering","Eng.").replace("Computer Science","CS"), v:b.count, color:BRANCH_COLOR[i%8] }))}/>
          </Card>
        )}
      </div>

      {/* Role breakdown */}
      {drive.byRole?.length>0 && (
        <Card>
          <div style={{ fontSize:10,fontWeight:700,color:"var(--tx3)",textTransform:"uppercase",letterSpacing:".07em",marginBottom:12 }}>Role-wise Applicants</div>
          <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(220px,1fr))",gap:10 }}>
            {drive.byRole.map((r,i)=>(
              <div key={i} style={{ background:"var(--bg-s)",border:"1px solid var(--br)",borderRadius:8,padding:"12px 14px" }}>
                <div style={{ fontSize:13,fontWeight:700,marginBottom:6 }}>{r.role}</div>
                <div style={{ display:"flex",gap:12 }}>
                  <div><div style={{ fontSize:18,fontWeight:800,color:"var(--blue)",fontFamily:"var(--font-display)" }}>{r.total}</div><div style={{ fontSize:9,color:"var(--tx3)" }}>Applied</div></div>
                  <div><div style={{ fontSize:18,fontWeight:800,color:"var(--green)",fontFamily:"var(--font-display)" }}>{r.top_score}%</div><div style={{ fontSize:9,color:"var(--tx3)" }}>Top Score</div></div>
                  <div><div style={{ fontSize:18,fontWeight:800,color:"var(--amber)",fontFamily:"var(--font-display)" }}>{r.avg_score}%</div><div style={{ fontSize:9,color:"var(--tx3)" }}>Avg Score</div></div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Top candidates + suggest */}
      {drive.topByRole?.length>0 && (
        <Card>
          <div style={{ fontSize:10,fontWeight:700,color:"var(--tx3)",textTransform:"uppercase",letterSpacing:".07em",marginBottom:12 }}>Top AI-Scored Candidates</div>
          <div style={{ display:"flex",flexDirection:"column",gap:9 }}>
            {drive.topByRole.map((c,i)=>(
              <div key={c.id} style={{ display:"flex",alignItems:"center",gap:10,padding:"9px 12px",background:"var(--bg-s)",border:"1px solid var(--br)",borderRadius:9 }}>
                <span style={{ width:20,fontSize:10,color:"var(--tx3)",fontFamily:"var(--mono)",fontWeight:700,textAlign:"right" }}>#{i+1}</span>
                <Av name={c.name} idx={c.id%6} size={34}/>
                <div style={{ flex:1,minWidth:0 }}>
                  <div style={{ fontSize:12,fontWeight:600 }}>{c.name}</div>
                  <div style={{ fontSize:10,color:"var(--tx3)" }}>{c.role} · {c.college} {c.cgpa?`· CGPA ${c.cgpa}`:""}</div>
                </div>
                <div style={{ display:"flex",gap:6,alignItems:"center" }}>
                  <StageBadge stage={c.dc_stage||c.stage}/>
                  <ScoreBadge score={c.score}/>
                  <ScoreBar score={c.score}/>
                </div>
                <Btn size="sm" variant="gold" onClick={()=>onSuggest(c,drive.id)}>📨 Suggest to HR</Btn>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

export default function CEODashboard({ activeTab }) {
  const [stats,   setStats]   = useState(null);
  const [drives,  setDrives]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [selDrive,setSelDrive]= useState(null);
  const [filter,  setFilter]  = useState("all"); // all | campus | offcampus
  const [suggestModal, setSuggestModal] = useState(null); // {cand, driveId}
  const [suggestMsg,   setSuggestMsg]   = useState("");
  const { toasts, add:toast } = useToast();

  const load = useCallback(async () => {
    try {
      const [st,dr] = await Promise.all([api.getStats(), api.getDrives()]);
      setStats(st.data); setDrives(dr.data);
      if (!selDrive && dr.data.length>0) setSelDrive(dr.data[0].id);
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function sendSuggestion() {
    try {
      await api.suggest({ candidate_id:suggestModal.cand.id, drive_id:suggestModal.driveId, message:suggestMsg });
      toast(`Recommendation sent to ${suggestModal.cand.name} ✓`);
      setSuggestModal(null); setSuggestMsg("");
    } catch(e) { toast(e.message,"error"); }
  }

  if (loading) return <Spinner/>;

  const visibleDrives = drives.filter(d => filter==="all" || d.type===filter);
  const campusCandidates = stats?.byCampus||0;
  const offCampusCandidates = stats?.byOffcampus||0;

  // ── Overview tab ─────────────────────────────────────────────
  if (activeTab==="overview") return (
    <div>
      {/* Top KPIs */}
      <div style={{ display:"flex",gap:12,flexWrap:"wrap",marginBottom:20 }}>
        <StatCard label="Total Applicants"   value={stats?.total||0}     sub={`${campusCandidates} campus · ${offCampusCandidates} off-campus`} icon="👥"/>
        <StatCard label="Placed / Selected"  value={stats?.placed||0}    sub={`${Math.round((stats?.placed||0)/(stats?.total||1)*100)}% placement rate`} color="var(--green)" icon="🎓" accent="var(--green-br)"/>
        <StatCard label="Offers Released"    value={stats?.offered||0}   sub={`${stats?.acceptanceRate||0}% acceptance rate`} color="var(--teal)" icon="📄"/>
        <StatCard label="Avg CTC (Accepted)" value={stats?.avgPkg?`₹${stats.avgPkg}L`:"—"} sub="per annum" color="var(--gold)" icon="💰" accent="var(--gold-br)"/>
        <StatCard label="Avg AI Score"       value={`${stats?.avgScore||0}%`} sub="resume vs role fit" color="var(--blue)" icon="🤖"/>
        <StatCard label="Avg CGPA"           value={stats?.avgCgpa||"—"} sub="all candidates" color="var(--purple)" icon="📊"/>
      </div>

      {/* Campus vs Off-campus */}
      <div style={{ display:"flex",gap:14,flexWrap:"wrap",marginBottom:20 }}>
        <Card style={{ flex:"1 1 180px", textAlign:"center" }}>
          <div style={{ fontSize:32,marginBottom:6 }}>🎓</div>
          <div style={{ fontSize:24,fontWeight:800,color:"var(--blue)",fontFamily:"var(--font-display)" }}>{campusCandidates}</div>
          <div style={{ fontSize:11,color:"var(--tx3)",marginBottom:4 }}>Campus Candidates</div>
          <div style={{ fontSize:10,color:"var(--tx3)" }}>{drives.filter(d=>d.type==="campus").length} drives conducted</div>
        </Card>
        <Card style={{ flex:"1 1 180px", textAlign:"center" }}>
          <div style={{ fontSize:32,marginBottom:6 }}>🌐</div>
          <div style={{ fontSize:24,fontWeight:800,color:"var(--purple)",fontFamily:"var(--font-display)" }}>{offCampusCandidates}</div>
          <div style={{ fontSize:11,color:"var(--tx3)",marginBottom:4 }}>Off-Campus Candidates</div>
          <div style={{ fontSize:10,color:"var(--tx3)" }}>{drives.filter(d=>d.type==="offcampus").length} drives conducted</div>
        </Card>
        {/* Branch distribution */}
        {stats?.byBranch?.length>0 && (
          <Card style={{ flex:"1 1 260px" }}>
            <div style={{ fontSize:10,fontWeight:700,color:"var(--tx3)",textTransform:"uppercase",letterSpacing:".07em",marginBottom:10 }}>Candidate Branches</div>
            <Donut label="total" data={stats.byBranch.slice(0,6).map((b,i)=>({ label:b.branch.replace("Engineering","Eng.").replace("Computer Science","CS"), v:b.total, color:BRANCH_COLOR[i%8] }))}/>
          </Card>
        )}
      </div>

      {/* Role-wise stats */}
      {stats?.byRole?.length>0 && (
        <Card style={{ marginBottom:20 }}>
          <div style={{ fontSize:10,fontWeight:700,color:"var(--tx3)",textTransform:"uppercase",letterSpacing:".07em",marginBottom:14 }}>Role-wise Analytics (All Drives)</div>
          <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))",gap:10 }}>
            {stats.byRole.map((r,i)=>(
              <div key={i} style={{ background:"var(--bg-s)",border:"1px solid var(--br)",borderRadius:8,padding:"12px 14px" }}>
                <div style={{ fontSize:12,fontWeight:700,marginBottom:8,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>{r.role}</div>
                <div style={{ display:"flex",gap:10 }}>
                  <div><div style={{ fontSize:20,fontWeight:800,color:"var(--blue)",fontFamily:"var(--font-display)" }}>{r.total}</div><div style={{ fontSize:8,color:"var(--tx3)" }}>Applied</div></div>
                  <div><div style={{ fontSize:20,fontWeight:800,color:"var(--green)",fontFamily:"var(--font-display)" }}>{r.top_score}%</div><div style={{ fontSize:8,color:"var(--tx3)" }}>Top AI</div></div>
                  <div><div style={{ fontSize:20,fontWeight:800,color:"var(--amber)",fontFamily:"var(--font-display)" }}>{r.avg_cgpa||"—"}</div><div style={{ fontSize:8,color:"var(--tx3)" }}>Avg CGPA</div></div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Drive list summary */}
      <Card>
        <div style={{ fontSize:10,fontWeight:700,color:"var(--tx3)",textTransform:"uppercase",letterSpacing:".07em",marginBottom:14 }}>All Drives Summary</div>
        <div style={{ display:"flex",flexDirection:"column",gap:8 }}>
          {stats?.driveStats?.map(d=>(
            <div key={d.id} style={{ display:"flex",alignItems:"center",gap:12,padding:"10px 12px",background:"var(--bg-s)",border:"1px solid var(--br)",borderRadius:8 }}>
              <div style={{ fontSize:16 }}>{d.type==="campus"?"🎓":"🌐"}</div>
              <div style={{ flex:1,minWidth:0 }}>
                <div style={{ fontSize:12,fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>{d.name}</div>
                <div style={{ fontSize:10,color:"var(--tx3)" }}>{d.college||"Off-Campus"} · {d.drive_date}</div>
              </div>
              <div style={{ display:"flex",gap:14,flexShrink:0 }}>
                {[{l:"Applied",v:d.total,c:"var(--tx)"},{l:"Placed",v:d.placed,c:"var(--green)"},{l:"Avg Score",v:`${d.avg_score||0}%`,c:"var(--blue)"},{l:"Avg CGPA",v:d.avg_cgpa||"—",c:"var(--purple)"}].map(k=>(
                  <div key={k.l} style={{ textAlign:"center",minWidth:50 }}>
                    <div style={{ fontSize:14,fontWeight:700,color:k.c,fontFamily:"var(--mono)" }}>{k.v}</div>
                    <div style={{ fontSize:8,color:"var(--tx3)" }}>{k.l}</div>
                  </div>
                ))}
              </div>
              <span style={{ fontSize:9,padding:"2px 8px",borderRadius:20,background:d.status==="Completed"?"var(--green-bg)":d.status==="Active"?"var(--blue-bg)":"var(--red-bg)",color:d.status==="Completed"?"var(--green)":d.status==="Active"?"var(--blue)":"var(--red)",border:`1px solid ${d.status==="Completed"?"var(--green-br)":d.status==="Active"?"var(--blue-br)":"var(--red-br)"}`,flexShrink:0 }}>{d.status}</span>
            </div>
          ))}
        </div>
      </Card>
      <Toasts toasts={toasts}/>
    </div>
  );

  // ── Drives tab ────────────────────────────────────────────────
  if (activeTab==="drives") return (
    <div style={{ display:"flex",gap:16,height:"calc(100vh - 160px)" }}>
      {/* Left: drive list */}
      <div style={{ width:280,flexShrink:0,display:"flex",flexDirection:"column",gap:8,overflowY:"auto" }}>
        <div style={{ display:"flex",gap:1,background:"var(--bg-c)",border:"1px solid var(--br)",borderRadius:8,padding:3,marginBottom:4 }}>
          {[["all","All"],["campus","Campus"],["offcampus","Off-Campus"]].map(([k,l])=>(
            <button key={k} onClick={()=>setFilter(k)} style={{ flex:1,border:"none",background:filter===k?"var(--bg-h)":"none",color:filter===k?"var(--tx)":"var(--tx3)",borderRadius:6,padding:"5px 0",fontSize:11,cursor:"pointer",fontFamily:"var(--font)",transition:"all .15s" }}>{l}</button>
          ))}
        </div>
        {visibleDrives.length===0 ? <Empty msg="No drives"/> : visibleDrives.map(d=>(
          <DriveCard key={d.id} drive={d} onClick={()=>setSelDrive(d.id)} selected={selDrive===d.id}/>
        ))}
      </div>

      {/* Right: drive detail */}
      <div style={{ flex:1,overflowY:"auto" }}>
        {selDrive ? (
          <DriveDetail driveId={selDrive} onSuggest={(cand,driveId)=>{setSuggestModal({cand,driveId}); setSuggestMsg(`Dear ${cand.name}, based on your exceptional profile and AI match score of ${cand.score}%, our leadership team recommends you for priority consideration. Our HR team will reach out shortly.`);}}/>
        ) : <Empty msg="Select a drive to view analytics"/>}
      </div>

      {suggestModal && (
        <Modal title="Suggest Candidate to HR" onClose={()=>setSuggestModal(null)}>
          <div style={{ display:"flex",gap:10,alignItems:"center",marginBottom:16,padding:"10px 12px",background:"var(--gold-bg)",border:"1px solid var(--gold-br)",borderRadius:10 }}>
            <Av name={suggestModal.cand.name} idx={suggestModal.cand.id%6} size={36}/>
            <div>
              <div style={{ fontSize:13,fontWeight:700 }}>{suggestModal.cand.name}</div>
              <div style={{ fontSize:11,color:"var(--tx3)" }}>{suggestModal.cand.role} · Score: <span style={{ color:"var(--green)",fontWeight:700 }}>{suggestModal.cand.score}%</span></div>
            </div>
          </div>
          <FF label="Message to candidate (Email + SMS will be sent)">
            <textarea value={suggestMsg} onChange={e=>setSuggestMsg(e.target.value)} rows={5}/>
          </FF>
          <div style={{ display:"flex",gap:8,justifyContent:"flex-end",marginTop:12 }}>
            <Btn onClick={()=>setSuggestModal(null)}>Cancel</Btn>
            <Btn variant="gold" onClick={sendSuggestion}>📨 Send Email + SMS</Btn>
          </div>
        </Modal>
      )}
      <Toasts toasts={toasts}/>
    </div>
  );

  // ── Top candidates tab ────────────────────────────────────────
  if (activeTab==="candidates") return (
    <div>
      <div style={{ fontSize:11,color:"var(--tx3)",marginBottom:16 }}>Top AI-scored candidates across all drives · Click to suggest to HR</div>
      <div style={{ display:"flex",flexDirection:"column",gap:10 }}>
        {stats?.topCandidates?.map((c,i)=>(
          <Card key={c.id} style={{ cursor:"pointer" }} onClick={()=>{}}>
            <div style={{ display:"flex",alignItems:"center",gap:12 }}>
              <span style={{ width:22,fontSize:10,color:"var(--tx3)",fontFamily:"var(--mono)",fontWeight:700,textAlign:"right" }}>#{i+1}</span>
              <Av name={c.name} idx={c.id%6} size={42}/>
              <div style={{ flex:1,minWidth:0 }}>
                <div style={{ fontSize:13,fontWeight:600,marginBottom:2 }}>{c.name}</div>
                <div style={{ fontSize:11,color:"var(--tx3)" }}>{c.role} · {c.college} {c.cgpa?`· CGPA ${c.cgpa}`:""}</div>
                <div style={{ fontSize:10,color:"var(--tx3)",marginTop:2 }}>Drive: {c.drive_name} ({c.drive_type})</div>
              </div>
              <div style={{ display:"flex",gap:8,alignItems:"center" }}>
                <StageBadge stage={c.dc_stage||c.stage}/>
                <ScoreBadge score={c.score}/>
                <ScoreBar score={c.score}/>
              </div>
              <Btn size="sm" variant="gold" onClick={e=>{e.stopPropagation();setSuggestModal({cand:c,driveId:c.drive_id}); setSuggestMsg(`Dear ${c.name}, based on your exceptional profile and AI match score of ${c.score}%, our leadership team recommends you for priority consideration.`);}}>📨 Suggest</Btn>
            </div>
          </Card>
        ))}
      </div>
      {suggestModal && (
        <Modal title="Suggest Candidate to HR" onClose={()=>setSuggestModal(null)}>
          <div style={{ display:"flex",gap:10,alignItems:"center",marginBottom:16,padding:"10px 12px",background:"var(--gold-bg)",border:"1px solid var(--gold-br)",borderRadius:10 }}>
            <Av name={suggestModal.cand.name} idx={suggestModal.cand.id%6} size={36}/>
            <div><div style={{ fontSize:13,fontWeight:700 }}>{suggestModal.cand.name}</div><div style={{ fontSize:11,color:"var(--tx3)" }}>Score: {suggestModal.cand.score}%</div></div>
          </div>
          <FF label="Message"><textarea value={suggestMsg} onChange={e=>setSuggestMsg(e.target.value)} rows={4}/></FF>
          <div style={{ display:"flex",gap:8,justifyContent:"flex-end",marginTop:12 }}>
            <Btn onClick={()=>setSuggestModal(null)}>Cancel</Btn>
            <Btn variant="gold" onClick={sendSuggestion}>📨 Send Email + SMS</Btn>
          </div>
        </Modal>
      )}
      <Toasts toasts={toasts}/>
    </div>
  );

  return null;
}
