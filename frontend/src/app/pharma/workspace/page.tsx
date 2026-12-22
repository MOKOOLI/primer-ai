"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";

const API = process.env.NEXT_PUBLIC_API_URL || "https://primer-ai.onrender.com";
type Organization = { id: string; name: string; role: string };
type Project = { id: string; name: string; drug_name?: string; organism?: string; model_system?: string };
type Member = { user_id: number; role: string; email: string };

export default function PharmaCompanyWorkspacePage() {
  const [lang,setLang] = useState<"fa"|"en">("fa");
  const [token,setToken] = useState("");
  const [organizations,setOrganizations] = useState<Organization[]>([]);
  const [selectedId,setSelectedId] = useState("");
  const [projects,setProjects] = useState<Project[]>([]);
  const [members,setMembers] = useState<Member[]>([]);
  const [newName,setNewName] = useState("");
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");
  const [accessStatus,setAccessStatus] = useState("checking");
  const [accessOrg,setAccessOrg] = useState("");
  const [accessPurpose,setAccessPurpose] = useState("");
  const fa = lang === "fa";
  const apiError = fa ? "دریافت اطلاعات ناموفق بود." : "Could not load workspace data.";
  const headers = useCallback(() => ({ "Content-Type":"application/json", Authorization:`Bearer ${token}` }),[token]);

  const loadOrganizations = useCallback(async (authToken:string) => {
    const response = await fetch(`${API}/pharma/organizations`,{headers:{Authorization:`Bearer ${authToken}`},cache:"no-store"});
    const data = await response.json().catch(()=>({}));
    if (!response.ok) throw new Error(typeof data.detail==="string"?data.detail:apiError);
    const items:Organization[] = Array.isArray(data.items)?data.items:[];
    setOrganizations(items);
    setSelectedId(current=>current && items.some(item=>item.id===current)?current:(items[0]?.id||""));
  },[apiError]);

  useEffect(()=>{
    const sync=()=>{try{setLang(window.location.pathname === "/fa" || window.location.pathname.startsWith("/fa/") ? "fa" : "en");}catch{setLang("fa");}};
    sync(); window.addEventListener("bioaiflow:language-change",sync);
    const current=window.sessionStorage.getItem("token")||"";
    setToken(current);
    if(!current){setLoading(false);return ()=>window.removeEventListener("bioaiflow:language-change",sync);}
    fetch(`${API}/pharma/access/status`,{headers:{Authorization:`Bearer ${current}`},cache:"no-store"})
      .then(async response=>{const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.detail||apiError);setAccessStatus(data.status||"not_requested");if(data.status==="approved")await loadOrganizations(current);})
      .catch(e=>setError(e instanceof Error?e.message:apiError)).finally(()=>setLoading(false));
    return ()=>window.removeEventListener("bioaiflow:language-change",sync);
  },[loadOrganizations,apiError]);

  useEffect(()=>{
    if(!token||!selectedId){setProjects([]);setMembers([]);return;}
    let active=true;
    Promise.all([
      fetch(`${API}/pharma/organizations/${selectedId}/projects`,{headers:headers(),cache:"no-store"}),
      fetch(`${API}/pharma/organizations/${selectedId}/members`,{headers:headers(),cache:"no-store"})
    ]).then(async ([pr,mr])=>{
      const [pd,md]=await Promise.all([pr.json().catch(()=>({})),mr.json().catch(()=>({}))]);
      if(!pr.ok)throw new Error(pd.detail||apiError);
      if(!mr.ok)throw new Error(md.detail||apiError);
      if(active){setProjects(Array.isArray(pd.items)?pd.items:[]);setMembers(Array.isArray(md.items)?md.items:[]);}
    }).catch(e=>{if(active)setError(e instanceof Error?e.message:apiError);});
    return ()=>{active=false;};
  },[token,selectedId,headers,apiError]);

  async function requestAccess(e:FormEvent<HTMLFormElement>){
    e.preventDefault();if(!token||!accessOrg.trim()||accessPurpose.trim().length<5)return;
    setSaving(true);setError("");setNotice("");
    try{
      const response=await fetch(`${API}/pharma/access/request`,{method:"POST",headers:headers(),body:JSON.stringify({organization_name:accessOrg.trim(),purpose:accessPurpose.trim()})});
      const data=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(data.detail||apiError);
      setAccessStatus(data.status||"pending");setNotice(fa?"درخواست دسترسی برای بررسی ارسال شد.":"Access request submitted for review.");
      if(data.status==="approved")await loadOrganizations(token);
    }catch(e){setError(e instanceof Error?e.message:apiError);}
    finally{setSaving(false);}
  }

  async function createOrganization(e:FormEvent<HTMLFormElement>){
    e.preventDefault();if(!newName.trim()||!token)return;
    setSaving(true);setError("");setNotice("");
    try{
      const response=await fetch(`${API}/pharma/organizations`,{method:"POST",headers:headers(),body:JSON.stringify({name:newName.trim()})});
      const data=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(typeof data.detail==="string"?data.detail:(fa?"ایجاد سازمان انجام نشد.":"Could not create organization."));
      setNewName("");setNotice(fa?"فضای سازمانی ایجاد شد.":"Organization workspace created.");
      await loadOrganizations(token);setSelectedId(data.id||"");
    }catch(e){setError(e instanceof Error?e.message:(fa?"خطا":"Error"));}
    finally{setSaving(false);}
  }
  const role=(r:string)=>(({owner:fa?"مالک":"Owner",admin:fa?"مدیر":"Admin",researcher:fa?"پژوهشگر":"Researcher",viewer:fa?"مشاهده‌گر":"Viewer"} as Record<string,string>)[r]||r);

  return <main dir={fa?"rtl":"ltr"} className="min-h-screen bg-[#f5f8f7] px-4 py-8 text-slate-800 md:px-8 md:py-12">
    <div className="mx-auto max-w-6xl space-y-7">
      <nav className="flex items-center gap-2 text-xs text-slate-500"><Link href="/hubs">BioAIFlow</Link><span>/</span><Link href="/hubs/pharma">{fa?"هوشمندی صنعت دارو":"Pharma Intelligence"}</Link><span>/</span><span>{fa?"فضای سازمانی":"Workspace"}</span></nav>
      <header className="rounded-[2rem] border border-slate-200 bg-white p-7 shadow-sm md:p-10">
        <p className="text-[10px] font-black tracking-[.2em] text-teal-700">PHARMA COMPANY WORKSPACE</p>
        <h1 className="mt-3 text-3xl font-black text-[#102b3b] md:text-4xl">{fa?"فضای کاری سازمانی شرکت‌های دارویی":"Pharmaceutical company workspace"}</h1>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-600">{fa?"محیطی سازمانی برای مدیریت اعضا، پروژه‌های پژوهشی و شواهد علمی شرکت شما.":"An organization-scoped environment for team membership, research projects and scientific evidence."}</p>
        <div className="mt-6 flex flex-wrap gap-3"><Link href="/research/pharma-data-bank" className="rounded-xl bg-[#102b3b] px-5 py-3 text-sm font-bold text-white">{fa?"بانک داده پژوهشی":"Research data bank"}</Link><Link href="/orders?sector=pharma" className="rounded-xl border border-teal-800/20 bg-teal-50 px-5 py-3 text-sm font-bold text-teal-900">{fa?"ثبت درخواست خدمات دارویی":"Request pharma services"}</Link><Link href={selectedId?`/pharma/workspace/operations?organization=${encodeURIComponent(selectedId)}`:"/pharma/workspace/operations"} className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-[#102b3b]">{fa?"مدیریت عملیات و وظایف":"Manage operations & tasks"}</Link></div>
      </header>
      {!token ? <section className="rounded-3xl border border-amber-200 bg-amber-50 p-7"><h2 className="font-bold text-amber-950">{fa?"برای ورود به فضای کاری، ابتدا وارد حساب BioAIFlow شوید.":"Sign in to your BioAIFlow account to access the workspace."}</h2><Link href="/login" className="mt-4 inline-flex rounded-xl bg-[#102b3b] px-5 py-3 text-sm font-bold text-white">{fa?"ورود / ثبت‌نام":"Sign in / Register"}</Link></section>
      : loading ? <p className="rounded-2xl bg-white p-6 text-sm text-slate-500">{fa?"در حال دریافت اطلاعات…":"Loading workspace…"}</p> : accessStatus!=="approved" ? <section className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
        <h2 className="text-xl font-black text-[#102b3b]">{fa?"درخواست دسترسی به هوشمندی صنعت دارو":"Request access to Pharma Intelligence"}</h2>
        <p className="mt-3 text-sm leading-7 text-slate-600">{accessStatus==="pending"?(fa?"درخواست شما ثبت شده و در انتظار بررسی مدیر سامانه است.":"Your request has been submitted and is awaiting administrator review."):(fa?"برای محافظت از داده‌ها و فضای سازمانی، دسترسی به این بخش پس از بررسی درخواست فعال می‌شود.":"Access is approved by an administrator to protect organization workspaces and data.")}</p>
        {accessStatus!=="pending"&&<form onSubmit={requestAccess} className="mt-6 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold text-slate-700">{fa?"نام شرکت / سازمان":"Company / organization"}<input required minLength={2} maxLength={160} value={accessOrg} onChange={e=>setAccessOrg(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"/></label>
          <label className="text-sm font-semibold text-slate-700 sm:col-span-2">{fa?"هدف استفاده و نوع فعالیت تیم":"Purpose and team activity"}<textarea required minLength={5} maxLength={1000} rows={3} value={accessPurpose} onChange={e=>setAccessPurpose(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"/></label>
          <button disabled={saving} className="rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white disabled:opacity-50 sm:col-span-2">{saving?(fa?"در حال ارسال…":"Submitting…"):(fa?"ارسال درخواست دسترسی":"Submit access request")}</button>
        </form>}
      </section> : <>
        <section className="grid gap-6 lg:grid-cols-[.8fr_1.2fr]">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-black text-[#102b3b]">{fa?"سازمان‌های من":"My organizations"}</h2>
            {organizations.length? <div className="mt-4 space-y-2">{organizations.map(org=><button type="button" key={org.id} onClick={()=>{setSelectedId(org.id);setError("");}} className={`w-full rounded-xl border p-4 text-start ${selectedId===org.id?"border-teal-400 bg-teal-50":"border-slate-200 hover:border-teal-200"}`}><b className="block">{org.name}</b><span className="mt-1 block text-xs text-slate-500">{fa?"نقش":"Role"}: {role(org.role)}</span></button>)}</div>:<p className="mt-4 text-sm leading-7 text-slate-500">{fa?"هنوز فضای سازمانی ندارید. نام رسمی شرکت یا سازمان را ثبت کنید.":"No organization workspace yet. Create one using your official company name."}</p>}
            <form onSubmit={createOrganization} className="mt-6 border-t border-slate-100 pt-5"><h3 className="font-bold">{fa?"ایجاد فضای سازمانی":"Create organization workspace"}</h3><label className="mt-3 block text-xs font-semibold text-slate-600">{fa?"نام شرکت یا سازمان":"Company or organization name"}<input value={newName} onChange={e=>setNewName(e.target.value)} required minLength={2} maxLength={160} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-500"/></label><button disabled={saving} className="mt-3 w-full rounded-xl bg-teal-700 px-4 py-3 text-sm font-bold text-white disabled:opacity-50">{saving?(fa?"در حال ایجاد…":"Creating…"):(fa?"ایجاد سازمان":"Create organization")}</button></form>
          </div>
          <div className="space-y-6">
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"><div className="flex items-center justify-between"><h2 className="text-lg font-black text-[#102b3b]">{fa?"پروژه‌های سازمان":"Organization projects"}</h2><span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">{projects.length}</span></div>{projects.length?<div className="mt-4 space-y-3">{projects.map(p=><article key={p.id} className="rounded-2xl border border-slate-200 p-4"><h3 className="font-bold">{p.name}</h3><p className="mt-1 text-xs text-slate-500">{p.drug_name||"—"}{p.organism?` · ${p.organism}`:""}{p.model_system?` · ${p.model_system}`:""}</p></article>)}</div>:<p className="mt-4 rounded-xl bg-slate-50 p-5 text-sm text-slate-500">{fa?"پروژه‌ای برای این سازمان ثبت نشده است.":"No projects have been created for this organization."}</p>}</section>
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"><div className="flex items-center justify-between"><h2 className="text-lg font-black text-[#102b3b]">{fa?"اعضای تیم":"Team members"}</h2><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold">{members.length}</span></div>{members.length?<div className="mt-4 divide-y divide-slate-100">{members.map(m=><div key={m.user_id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"><span dir="ltr">{m.email}</span><span className="rounded-full bg-slate-100 px-3 py-1 text-xs">{role(m.role)}</span></div>)}</div>:<p className="mt-4 text-sm text-slate-500">{fa?"عضوی برای نمایش وجود ندارد.":"No members to display."}</p>}</section>
          </div>
        </section>
        <aside className="rounded-2xl border border-amber-200 bg-amber-50 p-5"><h2 className="font-black text-amber-950">{fa?"ملاحظات محرمانگی":"Confidentiality notice"}</h2><p className="mt-2 text-sm leading-7 text-amber-900">{fa?"تا زمان تأیید تنظیمات فضای ذخیره‌سازی خصوصی و توافق‌های حقوقی، فایل محرمانه، داده بیمار یا اطلاعات اختصاصی شرکت را بارگذاری یا از طریق لینک عمومی ارسال نکنید.":"Until private storage configuration and legal agreements are confirmed, do not upload confidential files, patient data or proprietary company information, or share them through public links."}</p></aside>
      </>}
      {error&&<p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}
      {notice&&<p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</p>}
    </div>
  </main>;
}
