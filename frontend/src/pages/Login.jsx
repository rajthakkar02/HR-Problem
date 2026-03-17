import React, { useState } from "react";
import { useAuth } from "../contexts/AuthContext.jsx";

const ROLES = [
  { id:"ceo",     label:"CEO / Admin",              sub:"Company-wide drive analytics, role insights & candidate recommendations",  icon:"◈", color:"#e8b84b", bg:"rgba(232,184,75,.09)",  br:"rgba(232,184,75,.28)", demo:{ email:"ceo@hireflow.com", password:"ceo123" } },
  { id:"hr",      label:"HR / Placement Officer",   sub:"Pipeline board, resume screening, interview scheduling & comms per drive", icon:"⊛", color:"#4f86f7", bg:"rgba(79,134,247,.09)",  br:"rgba(79,134,247,.28)", demo:{ email:"hr@hireflow.com",  password:"hr123"  } },
  { id:"student", label:"Student / Candidate",      sub:"Track your placement journey, interviews, AI score & offer letters",       icon:"⊙", color:"#2ecc8e", bg:"rgba(46,204,142,.09)",  br:"rgba(46,204,142,.28)", demo:{ email:"arjun.m@gmail.com",password:"student123"} },
];

export default function Login() {
  const { login, register } = useAuth();
  const [selRole, setSelRole] = useState(null);
  const [mode,    setMode]    = useState("login");
  const [form,    setForm]    = useState({ name:"", email:"", password:"", invite_code:"" });
  const [err,     setErr]     = useState("");
  const [loading, setLoading] = useState(false);
  const role = ROLES.find(r => r.id === selRole);

  async function submit(e) {
    e.preventDefault(); setErr(""); setLoading(true);
    try {
      if (mode === "register") await register(form.name, form.email, form.password, form.invite_code);
      else await login(form.email, form.password);
    } catch(ex) { setErr(ex.message); }
    finally { setLoading(false); }
  }

  return (
    <div style={{ minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", background:"var(--bg)", padding:24, position:"relative", overflow:"hidden" }}>
      <div style={{ position:"fixed", inset:0, pointerEvents:"none" }}>
        <div style={{ position:"absolute", width:700, height:700, borderRadius:"50%", background:"radial-gradient(circle,rgba(79,134,247,.05) 0%,transparent 70%)", top:-300, left:-250 }}/>
        <div style={{ position:"absolute", width:500, height:500, borderRadius:"50%", background:"radial-gradient(circle,rgba(46,204,142,.04) 0%,transparent 70%)", bottom:-200, right:-200 }}/>
      </div>
      <div style={{ width:"100%", maxWidth:880, position:"relative" }}>
        {/* Brand header */}
        <div style={{ textAlign:"center", marginBottom:44 }}>
          <div style={{ display:"inline-flex", alignItems:"center", gap:12, marginBottom:14 }}>
            <div style={{ width:46, height:46, borderRadius:13, background:"linear-gradient(135deg,#4f86f7,#9b7cf7)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:22, fontWeight:800, color:"#fff", fontFamily:"var(--font-display)" }}>H</div>
            <span style={{ fontSize:28, fontWeight:800, fontFamily:"var(--font-display)", letterSpacing:"-.03em" }}>HireFlow</span>
          </div>
          <p style={{ fontSize:13, color:"var(--tx3)" }}>Campus Placement Platform · Select your role to get started</p>
        </div>

        {!selRole ? (
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(250px,1fr))", gap:14 }}>
            {ROLES.map(r => (
              <button key={r.id}
                onClick={() => { setSelRole(r.id); setForm(p=>({...p,email:r.demo.email,password:r.demo.password})); }}
                style={{ background:r.bg, border:`1px solid ${r.br}`, borderRadius:18, padding:"28px 22px", cursor:"pointer", textAlign:"left", fontFamily:"var(--font)", transition:"all .2s" }}
                onMouseEnter={e=>{ e.currentTarget.style.transform="translateY(-4px)"; e.currentTarget.style.boxShadow=`0 16px 48px ${r.br}`; }}
                onMouseLeave={e=>{ e.currentTarget.style.transform=""; e.currentTarget.style.boxShadow=""; }}>
                <div style={{ fontSize:36, color:r.color, marginBottom:14 }}>{r.icon}</div>
                <div style={{ fontSize:16, fontWeight:700, color:r.color, fontFamily:"var(--font-display)", marginBottom:8 }}>{r.label}</div>
                <div style={{ fontSize:12, color:"var(--tx3)", lineHeight:1.65 }}>{r.sub}</div>
                <div style={{ marginTop:20, fontSize:10, color:r.color, opacity:.65 }}>Demo → {r.demo.email}</div>
              </button>
            ))}
          </div>
        ) : (
          <div style={{ maxWidth:420, margin:"0 auto" }}>
            <button onClick={()=>setSelRole(null)} style={{ background:"none",border:"none",color:"var(--tx3)",fontSize:12,cursor:"pointer",marginBottom:22,display:"flex",alignItems:"center",gap:6,fontFamily:"var(--font)" }}>
              ← Back to role selection
            </button>
            <div style={{ background:"var(--bg-c)", border:`1px solid ${role.br}`, borderRadius:18, padding:"1.75rem" }}>
              <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:22 }}>
                <div style={{ width:42, height:42, borderRadius:10, background:role.bg, border:`1px solid ${role.br}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:22, color:role.color }}>
                  {role.icon}
                </div>
                <div>
                  <div style={{ fontSize:15, fontWeight:700, color:role.color, fontFamily:"var(--font-display)" }}>{role.label}</div>
                  <div style={{ fontSize:11, color:"var(--tx3)" }}>{mode==="login"?"Sign in to continue":"Create your account"}</div>
                </div>
              </div>

              {selRole==="student" && (
                <div style={{ display:"flex", gap:1, background:"var(--bg-s)", borderRadius:8, padding:3, marginBottom:18 }}>
                  {["login","register"].map(m=>(
                    <button key={m} onClick={()=>setMode(m)} style={{ flex:1,border:"none",background:mode===m?"var(--bg-c)":"none",color:mode===m?"var(--tx)":"var(--tx3)",borderRadius:6,padding:"7px 0",fontSize:12,fontWeight:500,cursor:"pointer",fontFamily:"var(--font)",transition:"all .15s" }}>
                      {m==="login"?"Sign In":"Register"}
                    </button>
                  ))}
                </div>
              )}

              <form onSubmit={submit}>
                {mode==="register" && (
                  <div style={{ marginBottom:12 }}>
                    <label style={{ fontSize:11,fontWeight:600,color:"var(--tx3)",display:"block",marginBottom:5,textTransform:"uppercase",letterSpacing:".06em" }}>Full Name</label>
                    <input required value={form.name} onChange={e=>setForm(p=>({...p,name:e.target.value}))} placeholder="Your full name"/>
                  </div>
                )}
                <div style={{ marginBottom:12 }}>
                  <label style={{ fontSize:11,fontWeight:600,color:"var(--tx3)",display:"block",marginBottom:5,textTransform:"uppercase",letterSpacing:".06em" }}>Email</label>
                  <input required type="email" value={form.email} onChange={e=>setForm(p=>({...p,email:e.target.value}))} placeholder="email@example.com"/>
                </div>
                <div style={{ marginBottom: mode==="register"&&selRole==="student" ? 12 : 18 }}>
                  <label style={{ fontSize:11,fontWeight:600,color:"var(--tx3)",display:"block",marginBottom:5,textTransform:"uppercase",letterSpacing:".06em" }}>Password</label>
                  <input required type="password" value={form.password} onChange={e=>setForm(p=>({...p,password:e.target.value}))} placeholder="••••••••"/>
                </div>
                {mode==="register"&&selRole==="student" && (
                  <div style={{ marginBottom:18 }}>
                    <label style={{ fontSize:11,fontWeight:600,color:"var(--tx3)",display:"block",marginBottom:5,textTransform:"uppercase",letterSpacing:".06em" }}>Drive Invite Code <span style={{ fontWeight:400,fontSize:10,opacity:.7}}>(optional — from your college)</span></label>
                    <input value={form.invite_code} onChange={e=>setForm(p=>({...p,invite_code:e.target.value.toUpperCase()}))} placeholder="e.g. NITSRT25"/>
                    <div style={{ fontSize:10,color:"var(--tx3)",marginTop:4 }}>Get this code from your Placement Officer or company HR</div>
                  </div>
                )}

                {err && <div style={{ background:"var(--red-bg)",border:"1px solid var(--red-br)",borderRadius:8,padding:"8px 12px",fontSize:12,color:"var(--red)",marginBottom:12 }}>{err}</div>}

                <button type="submit" disabled={loading} style={{ width:"100%",background:role.color,color:"#000",border:"none",borderRadius:9,padding:"11px",fontSize:13,fontWeight:700,cursor:loading?"not-allowed":"pointer",opacity:loading?.6:1,fontFamily:"var(--font-display)",letterSpacing:"-.01em" }}>
                  {loading ? "Please wait…" : mode==="login" ? "Sign In" : "Create Account"}
                </button>
                {mode==="login" && (
                  <button type="button" onClick={()=>setForm(p=>({...p,email:role.demo.email,password:role.demo.password}))} style={{ width:"100%",background:"none",border:"1px solid var(--br)",borderRadius:8,padding:"8px",fontSize:11,color:"var(--tx3)",marginTop:8,cursor:"pointer",fontFamily:"var(--font)" }}>
                    Fill demo credentials
                  </button>
                )}
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
