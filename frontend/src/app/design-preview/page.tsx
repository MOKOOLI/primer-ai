"use client";

import { useMemo, useState } from "react";

const genes = ["APOB","SOAT1","PCSK9","APOE","APOA1","LDLR","NR1H2","APOC1","APOC2","ALB"];
const processes = [
  { name:"PLASMA LIPOPROTEIN CLEARANCE", count:21, genes:["APOB","SOAT1","PCSK9","APOE","APOA1","LDLR","NR1H2","APOC1"] },
  { name:"LDL CLEARANCE", count:5, genes:["LDLR","APOB","PCSK9","APOE"] },
  { name:"STATIN PATHWAY", count:9, genes:["HMGCR","LDLR","APOB","APOE"] },
  { name:"PLASMA LIPOPROTEIN ASSEMBLY", count:13, genes:["APOB","APOA1","APOC2","ALB"] },
  { name:"LIPOPROTEIN METABOLISM", count:15, genes:["LDLR","APOA1","APOE","APOC2","ALB","APOB"] },
  { name:"STATIN INHIBITION OF CHOLESTEROL PRODUCTION", count:19, genes:["HMGCR","PCSK9","LDLR","APOB"] },
];
const heat = (r:number,c:number) => ((r*19+c*23+31)%88)+12;

function Antibody() {
  return <svg viewBox="0 0 560 560" className="w-full h-full" role="img" aria-label="Three-dimensional stylized IgG antibody molecule">
    <defs>
      <linearGradient id="arm" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#9bf6a7"/><stop offset=".42" stopColor="#20c997"/><stop offset="1" stopColor="#0879bd"/></linearGradient>
      <radialGradient id="shine" cx="28%" cy="20%" r="75%"><stop stopColor="#e0fff0" stopOpacity=".95"/><stop offset=".25" stopColor="#5eead4" stopOpacity=".5"/><stop offset="1" stopColor="#075985" stopOpacity=".08"/></radialGradient>
      <filter id="blur"><feGaussianBlur stdDeviation="22"/></filter>
      <filter id="shadow"><feGaussianBlur stdDeviation="9"/></filter>
    </defs>
    <ellipse cx="280" cy="492" rx="155" ry="30" fill="#0ea5e9" opacity=".2" filter="url(#blur)"/>
    <g transform="rotate(-9 280 280)" stroke="url(#arm)" strokeWidth="62" strokeLinecap="round" fill="none">
      <path d="M280 448 C277 380 278 315 280 265 C280 225 248 195 220 164 L126 65"/>
      <path d="M280 265 C283 225 312 195 341 164 L435 65"/>
    </g>
    <g fill="url(#arm)" stroke="#b8fff0" strokeOpacity=".22" strokeWidth="3">
      {[[280,448,34],[280,365,31],[280,282,34],[220,164,37],[126,65,34],[341,164,37],[435,65,34],[251,224,30],[309,224,30]].map(([cx,cy,r],i)=><circle key={i} cx={cx} cy={cy} r={r}/>)}
    </g>
    <g fill="url(#shine)" opacity=".95">
      <ellipse cx="210" cy="130" rx="36" ry="49"/><ellipse cx="430" cy="130" rx="36" ry="49"/><ellipse cx="280" cy="340" rx="34" ry="92"/>
    </g>
    {Array.from({length:34},(_,i)=>{const x=92+(i*71)%370,y=72+(i*113)%370;return <circle key={i} cx={x} cy={y} r={2+(i%4)} fill={i%2?"#b8fff0":"#38bdf8"} opacity=".35"/>;})}
  </svg>;
}

function Network({active,selected,onSelect}:{active:number;selected:string;onSelect:(n:number)=>void}) {
  const rays = [{x:390,y:50},{x:590,y:145},{x:570,y:360},{x:410,y:490},{x:215,y:405},{x:185,y:170}];
  return <svg viewBox="0 0 760 560" className="w-full h-full min-h-[430px]" aria-label="Interactive radial gene network">
    <defs>
      <radialGradient id="hub"><stop stopColor="#fb7185"/><stop offset=".5" stopColor="#be185d"/><stop offset="1" stopColor="#4c0519"/></radialGradient>
      <linearGradient id="ray"><stop stopColor="#e11d48" stopOpacity=".55"/><stop offset="1" stopColor="#be185d" stopOpacity=".02"/></linearGradient>
      <filter id="glow"><feGaussianBlur stdDeviation="12"/></filter>
    </defs>
    {[90,150,215,280].map(r=><circle key={r} cx="380" cy="280" r={r} fill="none" stroke="#6b829f" strokeOpacity=".18" strokeDasharray="3 8"/>)}
    {rays.map((p,i)=><g key={i} onMouseEnter={()=>onSelect(i)} onClick={()=>onSelect(i)} className="cursor-pointer">
      <path d={`M380 280 L${p.x} ${p.y} L${p.x+(380-p.x)*.22} ${p.y+(280-p.y)*.22} Z`} fill="url(#ray)" opacity={active===i?1:.56}/>
      <path d={`M380 280 L${p.x} ${p.y}`} stroke={active===i?"#fb7185":"#e11d48"} strokeOpacity={active===i?.8:.3} strokeWidth={active===i?3:1}/>
      <circle cx={p.x} cy={p.y} r={active===i?8:5} fill="#fb7185"/>
      <text x={p.x} y={p.y-18} fill="#f8fafc" fontSize="12" textAnchor="middle" fontWeight="600">{processes[i].count}</text>
      <text x={p.x} y={p.y+19} fill={active===i?"#5eead4":"#cbd5e1"} fontSize="9" textAnchor="middle">{processes[i].name.slice(0,24)}</text>
    </g>)}
    {Array.from({length:48},(_,i)=>{const a=i*2.399, r=105+(i*37)%155,x=380+Math.cos(a)*r,y=280+Math.sin(a)*r;const x2=380+Math.cos(a+.45)*(r+30),y2=280+Math.sin(a+.45)*(r+30);return <g key={i}><line x1={x} y1={y} x2={x2} y2={y2} stroke="#2dd4bf" strokeOpacity=".24"/><circle cx={x} cy={y} r={selected && i%7===0?6:3.5} fill={i%5===0?"#94a3b8":"#2dd4bf"} opacity=".85"/>{i%6===0?<rect x={x2-3} y={y2-3} width="6" height="6" fill="#e2e8f0"/>:null}</g>})}
    <circle cx="380" cy="280" r="75" fill="#e11d48" opacity=".22" filter="url(#glow)"/><circle cx="380" cy="280" r="57" fill="url(#hub)" stroke="#fb7185" strokeOpacity=".65"/>
    <text x="380" y="265" fill="#fff" textAnchor="middle" fontSize="11" letterSpacing="1.5">SUPERCLUSTER 84</text><text x="380" y="310" fill="#fff" textAnchor="middle" fontSize="42" fontWeight="300">98</text><text x="380" y="329" fill="#fecdd3" textAnchor="middle" fontSize="9">TOTAL NO. OF GENES</text>
  </svg>;
}

export default function DesignPreview() {
  const [menu,setMenu]=useState(false),[tab,setTab]=useState<"network"|"heatmap">("network"),[active,setActive]=useState(0),[selected,setSelected]=useState(""),[query,setQuery]=useState("Hyperlipidemia"),[cluster,setCluster]=useState(84);
  const visible=useMemo(()=>genes.filter(g=>g.toLowerCase().includes(query.toLowerCase())||query==="Hyperlipidemia"),[query]);
  return <main className="min-h-screen overflow-hidden bg-[#020a14] text-white selection:bg-teal-300 selection:text-slate-950">
    <section className="relative min-h-[760px] border-b border-white/10">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_72%_43%,rgba(13,148,136,.28),transparent_35%),radial-gradient(ellipse_at_14%_12%,rgba(14,116,144,.24),transparent_32%),radial-gradient(ellipse_at_85%_75%,rgba(29,78,216,.2),transparent_38%)]"/>
      <div className="absolute inset-0 opacity-[.12]" style={{backgroundImage:"repeating-radial-gradient(ellipse at 68% 45%, transparent 0 44px, rgba(148,230,224,.4) 45px, transparent 46px 75px)"}}/>
      <header className="relative z-20 mx-auto flex max-w-[1320px] items-center justify-between px-7 py-7">
        <a href="#" className="flex items-center gap-3"><span className="grid grid-cols-3 gap-1">{Array.from({length:9},(_,i)=><i key={i} className="h-1.5 w-1.5 rounded-full bg-teal-200" style={{opacity:1-i*.085}}/>)}</span><span className="text-lg font-semibold tracking-wide">BioAIFlow</span></a>
        <div className="relative"><button onClick={()=>setMenu(!menu)} className="flex items-center gap-3 rounded-xl border border-teal-200/25 bg-slate-900/50 px-5 py-3 text-sm backdrop-blur-xl hover:border-teal-200/60" aria-expanded={menu}>☰ <span>Menu</span></button>
          {menu&&<nav className="absolute right-0 top-14 z-30 w-64 rounded-2xl border border-teal-200/20 bg-[#071522]/90 p-4 shadow-2xl backdrop-blur-2xl">{["Home","About Us","Research Services","Contact"].map(x=><a key={x} href={x==="Research Services"?"#analytics":"#"} onClick={()=>setMenu(false)} className="block border-b border-teal-200/10 py-4 text-right text-2xl font-light hover:text-teal-300">{x}</a>)}</nav>}
        </div>
      </header>
      <div className="relative z-10 mx-auto grid max-w-[1320px] items-center gap-5 px-7 pb-20 pt-12 md:grid-cols-[.9fr_1.1fr]">
        <div className="max-w-xl"><p className="mb-6 text-xs tracking-[.34em] text-teal-200/80">BIOLOGY · AI · DISCOVERY</p><h1 className="text-5xl font-medium leading-[1.04] tracking-[-.045em] sm:text-7xl">From molecular insight to <span className="text-teal-300">discovery.</span></h1><p className="mt-7 max-w-lg text-base leading-8 text-slate-300">An integrated research environment for molecular biology, bioinformatics and data-driven scientific discovery.</p><div className="mt-9 flex flex-wrap gap-3"><a href="#analytics" className="rounded-xl bg-teal-300 px-6 py-3.5 text-sm font-semibold text-slate-950 shadow-[0_0_35px_rgba(45,212,191,.2)] hover:bg-teal-200">Explore analytics <span aria-hidden>↗</span></a><a href="/orders" className="rounded-xl border border-white/15 bg-white/5 px-6 py-3.5 text-sm text-white hover:border-teal-200/40">Research services</a></div></div>
        <div className="relative mx-auto aspect-square w-full max-w-[590px]"><div className="absolute inset-[12%] rounded-full bg-teal-400/20 blur-[75px]"/><div className="absolute inset-0"><Antibody/></div><div className="absolute bottom-8 right-4 rounded-full border border-teal-100/20 bg-slate-950/45 px-4 py-2 text-[10px] tracking-[.22em] text-teal-100 backdrop-blur-xl">MOLECULAR INTELLIGENCE</div></div>
      </div>
      <div className="relative z-10 mx-auto grid max-w-[1320px] gap-8 px-7 pb-20 md:grid-cols-[330px_1fr]">
        <div className="h-52 rounded-3xl border border-teal-100/15 bg-gradient-to-br from-teal-300/10 via-slate-900/70 to-blue-500/10 shadow-2xl backdrop-blur-xl"><div className="flex h-full items-center justify-center"><div className="text-center"><div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full border border-teal-200/30 text-teal-200">▶</div><p className="text-xs tracking-[.25em] text-slate-400">DISCOVER THE WORKFLOW</p></div></div></div>
        <div className="flex items-center"><p className="max-w-3xl text-3xl font-light leading-[1.35] text-slate-100 md:text-4xl">We connect <strong className="font-medium text-teal-300">molecular biology, computation and evidence</strong> in one focused research environment.</p></div>
      </div>
    </section>
    <section id="analytics" className="relative bg-[#0b1020] px-4 py-16 sm:px-7">
      <div className="mx-auto max-w-[1500px]"><div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs tracking-[.3em] text-teal-300">BIOINFORMATICS WORKSPACE</p><h2 className="mt-2 text-3xl font-semibold tracking-tight">Pathway & gene analytics</h2><p className="mt-2 text-sm text-slate-400">Interactive pathway exploration · illustrative dataset</p></div><span className="rounded-full border border-teal-300/20 bg-teal-300/5 px-4 py-2 text-xs text-teal-200">DEMO ENVIRONMENT · FICTIONAL DATA</span></div>
        <div className="overflow-hidden rounded-[26px] border border-slate-700/70 bg-[#0b1020] shadow-[0_35px_100px_rgba(0,0,0,.55)]">
          <div className="flex items-center justify-between border-b border-white/10 bg-[#111936] px-5 py-4"><div className="flex items-center gap-3"><button className="text-xl text-slate-300" aria-label="Open navigation">☰</button><span className="font-semibold tracking-wide">BioAIFlow <span className="text-teal-300">/</span> Analytics</span></div><div className="flex items-center gap-4 text-slate-400"><span>♧</span><span>◌</span><span>▣</span><span>↗</span><span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-teal-300 to-blue-500 text-xs font-bold text-slate-950">B</span></div></div>
          <div className="grid min-h-[690px] lg:grid-cols-[minmax(370px, .88fr)_1.65fr]">
            <aside className="border-b border-white/10 bg-[#0d152b] p-5 lg:border-b-0 lg:border-r">
              <div className="flex gap-2"><input value={query} onChange={e=>setQuery(e.target.value)} aria-label="Search genes" className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-[#111936] px-4 py-3 text-sm outline-none focus:border-teal-300" placeholder="Search genes…"/><button onClick={()=>setQuery("")} className="rounded-xl border border-slate-700 px-3 text-slate-300" aria-label="Clear search">×</button></div>
              <div className="mt-6 flex items-end justify-between"><div><h3 className="text-xl font-semibold">Supercluster {cluster}</h3><p className="mt-1 text-xs text-slate-400">Showing 6 processes, 98 genes</p></div><span className="text-xs text-teal-300">● LIVE VIEW</span></div>
              {["Plasma lipoprotein clearance","Lipoprotein metabolism"].map((name,section)=><div key={name} className="mt-6 overflow-hidden rounded-2xl border border-slate-700/70 bg-[#111936]/80"><div className="flex items-center justify-between border-b border-slate-700/70 px-4 py-3"><div><p className="text-sm font-medium">{name}</p><p className="mt-1 text-[10px] text-slate-400">FDR {section?"1.55E-10":"3.60E-06"} · Avg.Jaccard {section?"0.201":"0.123"}</p></div><span className="text-slate-500">⌄</span></div><div className="overflow-x-auto"><table className="w-full min-w-[340px] text-left text-[10px]"><thead className="text-slate-500"><tr><th className="px-3 py-3">GENE</th>{["BETW.","EIGEN","STRICT","POWER"].map(x=><th key={x} className="px-1 text-center">{x}</th>)}</tr></thead><tbody>{(section?["LDLR","APOA1","APOE","APOC2","ALB","APOB"]:genes.slice(0,8)).filter(g=>visible.includes(g)).map((g,i)=><tr key={g} onClick={()=>setSelected(selected===g?"":g)} className={`cursor-pointer border-t border-slate-800/80 ${selected===g?"bg-teal-300/10":"hover:bg-white/[.035]"}`}><td className="px-3 py-2.5 font-semibold text-slate-200"><input type="checkbox" checked={selected===g} onChange={()=>setSelected(selected===g?"":g)} className="mr-2 accent-teal-300"/>{g}</td>{[0,1,2,3].map(c=><td key={c} className="px-1 py-2"><div className="mx-auto h-5 w-8 rounded-sm" style={{background:`rgba(45,212,191,${heat(i,c)/115})`}}/></td>)}</tr>)}</tbody></table></div></div>)}
              <p className="mt-4 text-[10px] leading-5 text-slate-500">Select a gene to highlight its network context. Heatmap intensities are simulated for interface demonstration.</p>
            </aside>
            <section className="flex min-w-0 flex-col bg-[radial-gradient(ellipse_at_55%_40%,rgba(30,64,110,.16),transparent_65%)] p-4 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex rounded-xl border border-slate-700 bg-[#111936] p-1"><button onClick={()=>setTab("network")} className={`rounded-lg px-4 py-2 text-xs ${tab==="network"?"bg-teal-300 text-slate-950":"text-slate-400"}`}>Network</button><button onClick={()=>setTab("heatmap")} className={`rounded-lg px-4 py-2 text-xs ${tab==="heatmap"?"bg-teal-300 text-slate-950":"text-slate-400"}`}>Heatmap</button></div><p className="text-xs text-slate-400">Hyperlipidemia <span className="text-slate-600">›</span> Supercluster {cluster} <span className="text-slate-600">(23 processes)</span></p></div>
              {tab==="network"?<div className="mt-3 grid flex-1 xl:grid-cols-[1fr_150px]"><div className="min-w-0"><Network active={active} selected={selected} onSelect={setActive}/><p className="text-center text-[10px] text-slate-500">Hover or select a pathway ray to inspect the process</p></div><div className="flex flex-wrap content-center gap-3 py-4 text-[10px] text-slate-400 xl:flex-col"><p className="font-semibold text-slate-200">LEGEND</p><span>■ Secreted to blood</span><span>▲ Not secreted</span><span>■ High Hep expression</span><span className="text-slate-500">■ Mid Hep expression</span><span className="text-slate-600">■ Low Hep expression</span><span className="text-teal-300">━ Empirical data</span><span className="text-cyan-800">━ NLP evidence</span></div></div>:<div className="mt-6 overflow-auto rounded-xl border border-slate-700"><table className="w-full min-w-[600px] text-xs"><thead className="bg-[#111936] text-slate-400"><tr><th className="p-3 text-left">PROCESS / GENE</th>{visible.slice(0,8).map(g=><th key={g} className="p-3">{g}</th>)}</tr></thead><tbody>{processes.map((p,i)=><tr key={p.name} onMouseEnter={()=>setActive(i)} className="border-t border-slate-800"><td className="p-3 text-slate-300">{p.name}</td>{visible.slice(0,8).map(g=><td key={g} className="p-2"><div className="mx-auto h-7 w-7 rounded" style={{background:p.genes.includes(g)?"rgba(45,212,191,.72)":"rgba(51,65,85,.35)"}}/></td>)}</tr>)}</tbody></table></div>}
              <div className="mt-auto flex flex-wrap items-center justify-between gap-4 border-t border-slate-700/70 pt-4 text-xs"><div className="flex gap-5 text-slate-400"><span>Processes <b className="ml-1 text-white">6</b></span><span>Genes <b className="ml-1 text-white">98</b></span>{selected&&<span className="text-teal-300">Selected: {selected}</span>}</div><div className="flex items-center gap-3"><button onClick={()=>setCluster(v=>Math.max(1,v-1))} className="grid h-8 w-8 place-items-center rounded-full border border-slate-600 hover:border-teal-300" aria-label="Previous cluster">←</button><span className="text-slate-400">Supercluster {cluster}</span><button onClick={()=>setCluster(v=>v+1)} className="grid h-8 w-8 place-items-center rounded-full border border-slate-600 hover:border-teal-300" aria-label="Next cluster">→</button></div></div>
            </section>
          </div>
        </div>
        <p className="mt-4 text-center text-xs text-slate-500">Concept preview only · fictional data · no biological or clinical inference should be drawn from this visualization.</p>
      </div>
    </section>
  </main>;
}
