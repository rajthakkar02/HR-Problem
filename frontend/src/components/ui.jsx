import React from "react";

// ── Stage config ──────────────────────────────────────────
export const STAGES = ["Applied","Screened","Interview","Technical","Offer","Selected","Rejected"];
export const STAGE_CFG = {
  Applied:   { color:"#4f86f7", bg:"rgba(79,134,247,.12)",  br:"rgba(79,134,247,.3)"   },
  Screened:  { color:"#9b7cf7", bg:"rgba(155,124,247,.12)", br:"rgba(155,124,247,.3)"  },
  Interview: { color:"#f5a623", bg:"rgba(245,166,35,.12)",  br:"rgba(245,166,35,.3)"   },
  Technical: { color:"#f5793a", bg:"rgba(245,121,58,.12)",  br:"rgba(245,121,58,.3)"   },
  Offer:     { color:"#2dd4bf", bg:"rgba(45,212,191,.12)",  br:"rgba(45,212,191,.3)"   },
  Selected:  { color:"#2ecc8e", bg:"rgba(46,204,142,.12)",  br:"rgba(46,204,142,.3)"   },
  Rejected:  { color:"#f75f5f", bg:"rgba(247,95,95,.12)",   br:"rgba(247,95,95,.3)"    },
};

const AV_PAL = [
  ["rgba(79,134,247,.18)","#4f86f7"],["rgba(46,204,142,.18)","#2ecc8e"],
  ["rgba(155,124,247,.18)","#9b7cf7"],["rgba(245,166,35,.18)","#f5a623"],
  ["rgba(45,212,191,.18)","#2dd4bf"],["rgba(247,95,95,.18)","#f75f5f"],
];

// ── Avatar ─────────────────────────────────────────────────
export function Av({ name="?", size=36, idx=0 }) {
  const [bg,color]=AV_PAL[Math.abs(idx)%AV_PAL.length];
  const init=name.split(" ").map(n=>n[0]).join("").slice(0,2).toUpperCase();
  return <div style={{width:size,height:size,borderRadius:"50%",background:bg,color,display:"flex",alignItems:"center",justifyContent:"center",fontSize:Math.round(size*.36),fontWeight:600,flexShrink:0,letterSpacing:.5}}>{init}</div>;
}

// ── StageBadge ─────────────────────────────────────────────
export function StageBadge({ stage }) {
  const c=STAGE_CFG[stage]||STAGE_CFG.Applied;
  return <span style={{background:c.bg,color:c.color,border:`1px solid ${c.br}`,borderRadius:20,padding:"2px 10px",fontSize:11,fontWeight:600,whiteSpace:"nowrap"}}>{stage}</span>;
}

// ── ScoreBadge ─────────────────────────────────────────────
export function ScoreBadge({ score }) {
  const color=score>=90?"#2ecc8e":score>=80?"#4f86f7":score>=70?"#f5a623":"#f75f5f";
  const bg   =score>=90?"rgba(46,204,142,.12)":score>=80?"rgba(79,134,247,.12)":score>=70?"rgba(245,166,35,.12)":"rgba(247,95,95,.12)";
  return <span style={{background:bg,color,borderRadius:20,padding:"2px 9px",fontSize:11,fontWeight:700,fontFamily:"var(--mono)"}}>{score}%</span>;
}

// ── CgpaBadge ──────────────────────────────────────────────
export function CgpaBadge({ cgpa }) {
  if (!cgpa) return null;
  const color=cgpa>=8.5?"#2ecc8e":cgpa>=7.5?"#4f86f7":cgpa>=6.5?"#f5a623":"#f75f5f";
  const bg   =cgpa>=8.5?"rgba(46,204,142,.12)":cgpa>=7.5?"rgba(79,134,247,.12)":cgpa>=6.5?"rgba(245,166,35,.12)":"rgba(247,95,95,.12)";
  return <span style={{background:bg,color,borderRadius:20,padding:"2px 9px",fontSize:11,fontWeight:600}}>CGPA {cgpa}</span>;
}

// ── Stars ──────────────────────────────────────────────────
export function Stars({ n, interactive=false, onChange }) {
  return <span style={{display:"inline-flex",gap:2}}>{[1,2,3,4,5].map(i=><span key={i} onClick={interactive?()=>onChange?.(i):undefined} style={{color:i<=n?"#f5a623":"#2a3040",fontSize:14,cursor:interactive?"pointer":"default"}}>★</span>)}</span>;
}

// ── ScoreBar ───────────────────────────────────────────────
export function ScoreBar({ score, h=3 }) {
  const color=score>=90?"#2ecc8e":score>=80?"#4f86f7":score>=70?"#f5a623":"#f75f5f";
  return <div style={{display:"flex",alignItems:"center",gap:8,flex:1}}>
    <div style={{flex:1,height:h,background:"#1c2230",borderRadius:2}}>
      <div style={{width:`${score}%`,height:"100%",background:color,borderRadius:2,transition:"width .4s"}}/>
    </div>
    <span style={{fontSize:10,color,fontWeight:700,minWidth:26,fontFamily:"var(--mono)"}}>{score}%</span>
  </div>;
}

// ── Card ───────────────────────────────────────────────────
export function Card({ children, style={}, onClick }) {
  const [hov,setHov]=React.useState(false);
  return <div onClick={onClick} onMouseEnter={()=>onClick&&setHov(true)} onMouseLeave={()=>setHov(false)}
    style={{background:hov?"var(--bg-h)":"var(--bg-c)",border:`1px solid ${hov?"var(--br-hi)":"var(--br)"}`,borderRadius:"var(--rl)",padding:"1rem 1.25rem",cursor:onClick?"pointer":undefined,transition:"all .15s",...style}}>
    {children}
  </div>;
}

// ── StatCard ───────────────────────────────────────────────
export function StatCard({ label, value, sub, color="var(--tx)", icon, accent }) {
  return <div style={{background:"var(--bg-c)",border:`1px solid ${accent||"var(--br)"}`,borderRadius:"var(--rl)",padding:"1rem 1.25rem",flex:1,minWidth:0}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:6}}>
      <span style={{fontSize:10,color:"var(--tx3)",fontWeight:600,textTransform:"uppercase",letterSpacing:".07em"}}>{label}</span>
      {icon&&<span style={{fontSize:18,opacity:.8}}>{icon}</span>}
    </div>
    <div style={{fontSize:26,fontWeight:700,color,lineHeight:1.1,fontFamily:"var(--font-display)"}}>{value}</div>
    {sub&&<div style={{fontSize:11,color:"var(--tx3)",marginTop:4}}>{sub}</div>}
  </div>;
}

// ── Btn ────────────────────────────────────────────────────
export function Btn({ children, onClick, variant="default", size="md", disabled, type="button", fullWidth }) {
  const V={
    default:{bg:"var(--bg-s)",  color:"var(--tx2)",  border:"1px solid var(--br)",     hov:"var(--bg-h)"},
    primary:{bg:"var(--blue)",  color:"#fff",         border:"1px solid var(--blue)",    hov:"#3a74e8"    },
    green:  {bg:"var(--green-bg)",color:"var(--green)",border:"1px solid var(--green-br)",hov:"rgba(46,204,142,.2)"},
    danger: {bg:"var(--red-bg)",color:"var(--red)",   border:"1px solid var(--red-br)", hov:"rgba(247,95,95,.2)"},
    ghost:  {bg:"transparent",  color:"var(--tx2)",   border:"1px solid transparent",    hov:"var(--bg-h)"},
    gold:   {bg:"var(--gold-bg)",color:"var(--gold)", border:"1px solid var(--gold-br)", hov:"rgba(232,184,75,.2)"},
  };
  const s=V[variant]||V.default;
  const pad=size==="sm"?"4px 10px":size==="lg"?"11px 22px":"7px 15px";
  const fs=size==="sm"?11:size==="lg"?14:13;
  const [hov,setHov]=React.useState(false);
  return <button type={type} disabled={disabled} onClick={onClick} onMouseEnter={()=>setHov(true)} onMouseLeave={()=>setHov(false)}
    style={{background:hov&&!disabled?s.hov:s.bg,color:s.color,border:s.border,borderRadius:"var(--r)",padding:pad,fontSize:fs,fontWeight:500,opacity:disabled?.45:1,cursor:disabled?"not-allowed":"pointer",transition:"all .15s",width:fullWidth?"100%":undefined,display:"inline-flex",alignItems:"center",gap:6,whiteSpace:"nowrap",fontFamily:"var(--font)"}}>
    {children}
  </button>;
}

// ── Skill Tag ──────────────────────────────────────────────
export function SkillTag({ label, active, onClick }) {
  return <span onClick={onClick} style={{padding:"2px 9px",borderRadius:20,fontSize:11,fontWeight:500,cursor:onClick?"pointer":"default",userSelect:"none",background:active?"var(--blue)":"var(--bg-s)",color:active?"#fff":"var(--tx3)",border:`1px solid ${active?"var(--blue)":"var(--br)"}`,transition:"all .15s"}}>{label}</span>;
}

// ── Modal ──────────────────────────────────────────────────
export function Modal({ title, children, onClose, width=520 }) {
  React.useEffect(()=>{const h=e=>e.key==="Escape"&&onClose();window.addEventListener("keydown",h);return()=>window.removeEventListener("keydown",h);},[onClose]);
  return <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.75)",backdropFilter:"blur(6px)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:24}} onClick={e=>e.target===e.currentTarget&&onClose()}>
    <div style={{background:"var(--bg-c)",border:"1px solid var(--br-hi)",borderRadius:"var(--rxl)",width:"100%",maxWidth:width,boxShadow:"var(--shadow-lg)",animation:"mIn .18s ease"}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"1rem 1.25rem",borderBottom:"1px solid var(--br)"}}>
        <span style={{fontSize:14,fontWeight:700,fontFamily:"var(--font-display)"}}>{title}</span>
        <Btn variant="ghost" size="sm" onClick={onClose}>✕</Btn>
      </div>
      <div style={{padding:"1.25rem",maxHeight:"80vh",overflowY:"auto"}}>{children}</div>
    </div>
    <style>{`@keyframes mIn{from{opacity:0;transform:translateY(-14px)}to{opacity:1;transform:translateY(0)}}`}</style>
  </div>;
}

// ── FormField ──────────────────────────────────────────────
export function FF({ label, children, error }) {
  return <div style={{marginBottom:14}}>
    <label style={{display:"block",fontSize:11,fontWeight:600,color:"var(--tx3)",marginBottom:5,textTransform:"uppercase",letterSpacing:".06em"}}>{label}</label>
    {children}
    {error&&<div style={{fontSize:11,color:"var(--red)",marginTop:3}}>{error}</div>}
  </div>;
}

// ── Toast ──────────────────────────────────────────────────
export function useToast() {
  const [toasts,setToasts]=React.useState([]);
  const add=React.useCallback((msg,type="success")=>{
    const id=Date.now();
    setToasts(p=>[...p,{id,msg,type}]);
    setTimeout(()=>setToasts(p=>p.filter(t=>t.id!==id)),3500);
  },[]);
  return {toasts,add};
}
export function Toasts({ toasts }) {
  return <div style={{position:"fixed",bottom:24,right:24,zIndex:9999,display:"flex",flexDirection:"column",gap:8,alignItems:"flex-end"}}>
    {toasts.map(t=><div key={t.id} style={{background:t.type==="error"?"var(--red-bg)":"var(--bg-c)",border:`1px solid ${t.type==="error"?"var(--red-br)":"var(--br-hi)"}`,color:t.type==="error"?"var(--red)":"var(--tx)",borderRadius:"var(--r)",padding:"10px 16px",fontSize:13,fontWeight:500,boxShadow:"var(--shadow-lg)",animation:"tIn .2s ease",maxWidth:320}}>{t.msg}</div>)}
    <style>{`@keyframes tIn{from{opacity:0;transform:translateX(20px)}to{opacity:1;transform:translateX(0)}}`}</style>
  </div>;
}

// ── Spinner / Empty ────────────────────────────────────────
export function Spinner() {
  return <div style={{display:"flex",justifyContent:"center",padding:"48px 0"}}>
    <div style={{width:28,height:28,borderRadius:"50%",border:"2px solid var(--br)",borderTopColor:"var(--blue)",animation:"spin .7s linear infinite"}}/>
    <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
  </div>;
}
export function Empty({ msg="No data found" }) {
  return <div style={{textAlign:"center",padding:"40px 20px"}}>
    <div style={{fontSize:28,marginBottom:8,opacity:.3}}>◌</div>
    <div style={{color:"var(--tx3)",fontSize:13}}>{msg}</div>
  </div>;
}

// ── Divider ────────────────────────────────────────────────
export function Divider({ m="14px 0" }) {
  return <div style={{height:1,background:"var(--br)",margin:m}}/>;
}

// ── Progress ring ──────────────────────────────────────────
export function Ring({ pct, size=56, stroke=4, color="var(--blue)" }) {
  const r=(size-stroke*2)/2, circ=2*Math.PI*r;
  return <svg width={size} height={size} style={{transform:"rotate(-90deg)"}}>
    <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="var(--br)" strokeWidth={stroke}/>
    <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={stroke}
      strokeDasharray={circ} strokeDashoffset={circ*(1-pct/100)} strokeLinecap="round"
      style={{transition:"stroke-dashoffset .5s ease"}}/>
  </svg>;
}
