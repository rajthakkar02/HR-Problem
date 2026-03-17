import React, { useState, useEffect } from "react";
import { useAuth } from "./contexts/AuthContext.jsx";
import Login from "./pages/Login.jsx";
import CEODashboard from "./pages/ceo/Dashboard.jsx";
import HRDashboard from "./pages/hr/Dashboard.jsx";
import ResumeUpload from "./pages/hr/ResumeUpload.jsx";
import StudentDashboard from "./pages/student/Dashboard.jsx";
import { Av } from "./components/ui.jsx";

const NAV = {
  ceo: [
    { id:"overview",    icon:"◈", label:"Overview"         },
    { id:"drives",      icon:"⊛", label:"Drive Analytics"  },
    { id:"candidates",  icon:"⊙", label:"Top Candidates"   },
  ],
  hr: [
    { id:"pipeline",    icon:"⊛", label:"Pipeline Board"   },
    { id:"screener",    icon:"⊙", label:"Resume Screener"  },
    { id:"upload",      icon:"⊕", label:"Upload Resume"    },
    { id:"interviews",  icon:"◷", label:"Interviews"       },
    { id:"comms",       icon:"✉", label:"Communications"   },
  ],
  student: [
    { id:"dashboard",   icon:"⊙", label:"My Dashboard"     },
    { id:"drives",      icon:"◈", label:"My Drives"        },
    { id:"interviews",  icon:"◷", label:"Interviews"       },
    { id:"feedback",    icon:"★", label:"Feedback"         },
  ],
};

const ROLE_META = {
  ceo:     { label:"CEO / Admin",             color:"#e8b84b", bg:"rgba(232,184,75,.1)",  br:"rgba(232,184,75,.25)"  },
  hr:      { label:"HR / Placement Officer",  color:"#4f86f7", bg:"rgba(79,134,247,.1)",  br:"rgba(79,134,247,.25)"  },
  student: { label:"Student",                 color:"#2ecc8e", bg:"rgba(46,204,142,.1)",  br:"rgba(46,204,142,.25)"  },
};

const PAGE_SUBTITLE = {
  overview:   "Global placement KPIs across all campus & off-campus drives",
  drives:     "Drive-by-drive analytics — pipeline, branches, role breakdown, top candidates",
  candidates: "Top AI-scored candidates across all drives · Suggest to HR",
  pipeline:   "Kanban board — move candidates through stages per drive",
  screener:   "AI-ranked resume screener with skill, score & drive filters",
  upload:     "Upload PDF resume · AI auto-builds candidate profile",
  interviews: "Schedule & track all interview rounds per drive",
  comms:      "Email & SMS communication log per drive",
  dashboard:  "Your placement journey, AI score, interviews & offers",
  feedback:   "Interview feedback from the HR panel",
};

function Sidebar({ role, active, onNav, user, onLogout }) {
  const meta = ROLE_META[role] || ROLE_META.hr;
  const navItems = NAV[role] || [];
  return (
    <aside style={{ width:224,minHeight:"100vh",background:"var(--bg-s)",borderRight:"1px solid var(--br)",display:"flex",flexDirection:"column",flexShrink:0 }}>
      {/* Brand */}
      <div style={{ padding:"18px 16px 14px",borderBottom:"1px solid var(--br)" }}>
        <div style={{ display:"flex",alignItems:"center",gap:10 }}>
          <div style={{ width:36,height:36,borderRadius:10,background:"linear-gradient(135deg,#4f86f7,#9b7cf7)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,fontWeight:800,color:"#fff",fontFamily:"var(--font-display)",flexShrink:0 }}>H</div>
          <div>
            <div style={{ fontSize:16,fontWeight:800,fontFamily:"var(--font-display)",letterSpacing:"-.02em" }}>HireFlow</div>
            <div style={{ fontSize:9,color:"var(--tx3)",textTransform:"uppercase",letterSpacing:".09em" }}>Campus Recruiting</div>
          </div>
        </div>
      </div>
      {/* User card */}
      <div style={{ padding:"10px 12px",borderBottom:"1px solid var(--br)" }}>
        <div style={{ background:meta.bg,border:`1px solid ${meta.br}`,borderRadius:9,padding:"8px 10px",display:"flex",alignItems:"center",gap:8 }}>
          <Av name={user?.name||"?"} idx={0} size={30}/>
          <div style={{ minWidth:0 }}>
            <div style={{ fontSize:11,fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>{user?.name}</div>
            <div style={{ fontSize:9,color:meta.color,fontWeight:700,textTransform:"uppercase",letterSpacing:".06em" }}>{meta.label}</div>
          </div>
        </div>
      </div>
      {/* Nav */}
      <nav style={{ flex:1,padding:"10px 8px",display:"flex",flexDirection:"column",gap:2 }}>
        {navItems.map(n=>{
          const isActive=active===n.id;
          return (
            <button key={n.id} onClick={()=>onNav(n.id)} style={{ display:"flex",alignItems:"center",gap:10,padding:"9px 10px",background:isActive?meta.bg:"none",border:`1px solid ${isActive?meta.br:"transparent"}`,borderRadius:8,color:isActive?meta.color:"var(--tx3)",fontSize:12,fontWeight:isActive?600:400,cursor:"pointer",fontFamily:"var(--font)",textAlign:"left",transition:"all .15s",width:"100%" }}
              onMouseEnter={e=>!isActive&&(e.currentTarget.style.background="var(--bg-h)")}
              onMouseLeave={e=>!isActive&&(e.currentTarget.style.background="none")}>
              <span style={{ fontSize:14,width:18,textAlign:"center",flexShrink:0 }}>{n.icon}</span>
              {n.label}
            </button>
          );
        })}
      </nav>
      {/* Logout */}
      <div style={{ padding:"10px 8px",borderTop:"1px solid var(--br)" }}>
        <button onClick={onLogout} style={{ display:"flex",alignItems:"center",gap:8,width:"100%",background:"none",border:"1px solid transparent",borderRadius:8,padding:"8px 10px",color:"var(--tx3)",fontSize:11,cursor:"pointer",fontFamily:"var(--font)",transition:"all .15s" }}
          onMouseEnter={e=>{e.currentTarget.style.background="var(--red-bg)";e.currentTarget.style.color="var(--red)";e.currentTarget.style.borderColor="var(--red-br)";}}
          onMouseLeave={e=>{e.currentTarget.style.background="none";e.currentTarget.style.color="var(--tx3)";e.currentTarget.style.borderColor="transparent";}}>
          <span style={{ fontSize:14 }}>⏻</span> Sign Out
        </button>
      </div>
    </aside>
  );
}

export default function App() {
  const { user, loading, logout } = useAuth();
  const [tab, setTab] = useState(null);
  useEffect(()=>{ if(user?.role){ const d={ceo:"overview",hr:"pipeline",student:"dashboard"}; setTab(d[user.role]||"dashboard"); } },[user?.role]);

  if (loading) return (
    <div style={{ display:"flex",alignItems:"center",justifyContent:"center",height:"100vh",gap:10 }}>
      <div style={{ width:24,height:24,borderRadius:"50%",border:"2px solid var(--br)",borderTopColor:"var(--blue)",animation:"spin .7s linear infinite" }}/>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  if (!user) return <Login/>;

  const role = user.role;
  const meta = ROLE_META[role] || ROLE_META.hr;
  const navItem = (NAV[role]||[]).find(n=>n.id===tab);

  function renderPage() {
    if (role==="ceo") return <CEODashboard activeTab={tab}/>;
    if (role==="hr") {
      if (tab==="upload") return <ResumeUpload onCreated={()=>setTab("pipeline")}/>;
      return <HRDashboard activeTab={tab}/>;
    }
    if (role==="student") return <StudentDashboard activeTab={tab}/>;
    return null;
  }

  return (
    <div style={{ display:"flex",minHeight:"100vh" }}>
      <Sidebar role={role} active={tab} onNav={setTab} user={user} onLogout={logout}/>
      <main style={{ flex:1,padding:"26px 30px",overflowY:"auto",minWidth:0 }}>
        {/* Page header */}
        <div style={{ marginBottom:22,paddingBottom:14,borderBottom:"1px solid var(--br)",display:"flex",alignItems:"center",justifyContent:"space-between" }}>
          <div>
            <h1 style={{ fontSize:20,fontWeight:800,fontFamily:"var(--font-display)",marginBottom:3,letterSpacing:"-.02em" }}>{navItem?.label||"Dashboard"}</h1>
            <p style={{ fontSize:12,color:"var(--tx3)" }}>{PAGE_SUBTITLE[tab]||""}</p>
          </div>
          <div style={{ fontSize:10,color:meta.color,background:meta.bg,border:`1px solid ${meta.br}`,borderRadius:20,padding:"4px 12px",fontWeight:700,textTransform:"uppercase",letterSpacing:".07em",flexShrink:0 }}>{meta.label}</div>
        </div>
        {renderPage()}
      </main>
    </div>
  );
}
