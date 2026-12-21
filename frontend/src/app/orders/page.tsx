"use client";

import { FormEvent, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";

const API = process.env.NEXT_PUBLIC_API_URL || "https://primer-ai.onrender.com";
const subscribeToLocation = (onChange: () => void) => {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
};
const getPharmaRequest = () => new URLSearchParams(window.location.search).get("sector") === "pharma";
const getServerPharmaRequest = () => false;
const getResearchValidationRequest = () => new URLSearchParams(window.location.search).get("sector") === "research-validation";
const getServerResearchValidationRequest = () => false;

const groups = [
  { id:"pharma", icon:"00", title:"هوشمندی و خدمات تخصصی شرکت‌های دارویی", en:"PHARMACEUTICAL R&D & INTELLIGENCE", desc:"پشتیبانی تحلیلی برای تحقیق‌وتوسعه، ارزیابی شواهد، توسعه محصول و پایش رقابتی؛ دامنه هر خدمت پیش از پذیرش بررسی می‌شود.", featured:true, items:[
    "ارزیابی شواهد علمی و اعتبارسنجی اهداف دارویی (Drug Target Assessment)",
    "تحلیل مکانیسم اثر دارو و مسیرهای مولکولی (MoA & Pathway Analysis)",
    "تحلیل داده‌های پیش‌بالینی و زیست‌نشانگرها",
    "تحلیل و تفسیر داده‌های مطالعات بالینی و کارآزمایی‌ها",
    "مرور ساختاریافته شواهد و نقشه‌برداری مقالات حوزه درمانی",
    "تهیه گزارش رقابتی از محصولات و خطوط توسعه شرکت‌ها",
    "پایش تغییرات عمومی و اطلاعیه‌های رگولاتوری FDA و EMA",
    "تحلیل فرصت‌های همکاری، لایسنس و توسعه مشترک",
    "ارزیابی محاسباتی ترکیبات و اولویت‌بندی کاندیدهای پژوهشی",
    "طراحی برنامه تحلیل داده و Statistical Analysis Plan",
    "تهیه گزارش فنی و مدیریتی برای تصمیم‌گیری R&D"
  ]},
  { id:"gene", icon:"01", title:"بیان ژن و ژنومیکس", en:"GENE EXPRESSION & GENOMICS", desc:"تحلیل دقیق داده‌های مولکولی از qPCR تا توالی‌یابی نسل جدید", featured:true, items:[
    "آنالیز بیان ژن RT-qPCR (ΔCt، ΔΔCt، Pfaffl و کارایی پرایمر)",
    "طراحی و ارزیابی پرایمر، اختصاصیت و منحنی ذوب",
    "تحلیل چندژنی، نرمال‌سازی و انتخاب ژن مرجع",
    "RNA-seq: کنترل کیفیت، trimming، alignment و quantification",
    "بیان افتراقی ژن‌ها با DESeq2، edgeR و limma",
    "تحلیل میکرواری و داده‌های GEO",
    "تحلیل single-cell RNA-seq با Seurat و Scanpy",
    "Spatial transcriptomics و تحلیل بیان مکانی",
    "تحلیل واریانت، SNP، CNV و داده‌های VCF",
    "ژنومیکس مقایسه‌ای، annotation و enrichment",
    "تحلیل متیلاسیون DNA و اپی‌ژنتیک",
    "شناسایی ژن‌های کاندید، امضاهای ژنی و biomarker"
  ]},
  { id:"crispr", icon:"02", title:"CRISPR و مهندسی ژنوم", en:"CRISPR & GENOME ENGINEERING", desc:"طراحی، ارزیابی محاسباتی و تحلیل داده‌های ویرایش ژن", items:[
    "طراحی gRNA برای CRISPR-Cas9 و Cas12",
    "ارزیابی on-target و پیش‌بینی off-target",
    "مقایسه ابزارهای طراحی راهنمای RNA",
    "طراحی CRISPRi، CRISPRa و base editing",
    "تحلیل داده‌های amplicon sequencing و ویرایش ژن",
    "اندازه‌گیری کارایی ویرایش و indel spectrum",
    "تحلیل داده‌های غربالگری CRISPR (pooled screens)",
    "اولویت‌بندی ژن‌های هدف و مسیرهای زیستی",
    "طراحی محاسباتی آزمایش و کنترل‌های مناسب"
  ]},
  { id:"docking", icon:"03", title:"داکینگ مولکولی و شبیه‌سازی", en:"MOLECULAR DOCKING & SIMULATION", desc:"از آماده‌سازی ساختار تا تحلیل برهم‌کنش و پایداری کمپلکس", featured:true, items:[
    "Molecular docking پروتئین–لیگاند",
    "Protein–protein docking",
    "آماده‌سازی ساختار پروتئین و لیگاند",
    "شناسایی و تحلیل جایگاه فعال و binding pocket",
    "Virtual screening و غربالگری کتابخانه ترکیبات",
    "تحلیل برهم‌کنش‌ها: پیوند هیدروژنی، آب‌گریز و π interactions",
    "Molecular dynamics با GROMACS و ابزارهای مرتبط",
    "تحلیل RMSD، RMSF، Radius of gyration و SASA",
    "محاسبات انرژی اتصال MM/PBSA و MM/GBSA",
    "مقایسه لیگاندها و رتبه‌بندی کاندیدها",
    "مدل‌سازی همولوژی و ارزیابی ساختار پروتئین",
    "پیش‌بینی اثر جهش بر ساختار و عملکرد پروتئین"
  ]},
  { id:"bioinformatics", icon:"04", title:"بیوانفورماتیک و زیست‌شناسی سامانه‌ای", en:"BIOINFORMATICS & SYSTEMS BIOLOGY", desc:"تحلیل مسیرها، شبکه‌ها، توالی‌ها و سامانه‌های زیستی", items:[
    "تحلیل توالی DNA، RNA و پروتئین",
    "Sequence alignment و phylogenetic analysis",
    "GO، KEGG، Reactome و GSEA",
    "شبکه PPI، شبکه تنظیم ژن و Cytoscape",
    "WGCNA و شناسایی ماژول‌های هم‌بیان",
    "تحلیل مسیرهای سیگنالینگ و شبکه‌های زیستی",
    "میکروبیوم و متاژنومیکس",
    "تحلیل داده‌های 16S rRNA و shotgun metagenomics",
    "پیش‌بینی عملکرد پروتئین و annotation",
    "تحلیل داده‌های عمومی NCBI، GEO، SRA و TCGA",
    "ادغام داده‌های چندمنبعی و بازتحلیل داده‌های عمومی"
  ]},
  { id:"omics", icon:"05", title:"Multi-omics و تحلیل‌های پیشرفته", en:"MULTI-OMICS", desc:"یکپارچه‌سازی لایه‌های مولکولی برای کشف سازوکار و نشانگر زیستی", items:[
    "Transcriptomics و پروفایل بیان",
    "Proteomics و phosphoproteomics",
    "Metabolomics و lipidomics",
    "Epigenomics و ChIP-seq",
    "ATAC-seq و تحلیل دسترسی کروماتین",
    "تحلیل یکپارچه ژنومیکس–ترنسکریپتومیکس–پروتئومیکس",
    "PCA، UMAP، t-SNE و خوشه‌بندی",
    "شناسایی biomarker و molecular signature",
    "Pathway activity و network-based integration"
  ]},
  { id:"statistics", icon:"06", title:"آنالیز جامع آماری و متاآنالیز", en:"BIOSTATISTICS & META-ANALYSIS", desc:"از طراحی تحلیل تا مدل‌سازی پیشرفته و گزارش قابل انتشار", items:[
    "آمار توصیفی، پاک‌سازی داده و مدیریت داده‌های پرت",
    "بررسی نرمالیتی، همگنی و مفروضات مدل",
    "آزمون‌های t، کای‌دو و آزمون‌های ناپارامتری",
    "ANOVA، ANCOVA، MANOVA و post-hoc",
    "همبستگی و رگرسیون خطی، لجستیک و چندمتغیره",
    "مدل‌های آمیخته و repeated measures",
    "تحلیل بقا: Kaplan–Meier، log-rank و Cox",
    "ROC، AUC، حساسیت، ویژگی و اعتبارسنجی مدل",
    "محاسبه حجم نمونه و توان آزمون",
    "متاآنالیز، forest plot، funnel plot و meta-regression",
    "ناهمگنی، publication bias و تحلیل حساسیت",
    "پایایی، توافق ارزیابان و تحلیل پرسش‌نامه",
    "Machine learning و ارزیابی عملکرد مدل"
  ]},
  { id:"lab", icon:"07", title:"داده‌های آزمایشگاهی و تصویربرداری", en:"EXPERIMENTAL DATA ANALYSIS", desc:"تحلیل داده‌های آزمایشگاهی، سلولی، حیوانی و بالینی", items:[
    "تحلیل ELISA و منحنی استاندارد",
    "Western blot و densitometry",
    "Flow cytometry و تحلیل جمعیت‌های سلولی",
    "تحلیل تصاویر میکروسکوپی و immunofluorescence",
    "تحلیل داده‌های viability، apoptosis و proliferation",
    "تحلیل داده‌های حیوانی، دوز–پاسخ و سمیت",
    "تحلیل داده‌های کارآزمایی بالینی و مطالعات مشاهده‌ای",
    "تحلیل داده‌های اپیدمیولوژیک و پرسش‌نامه‌ای",
    "طراحی و تحلیل آزمایش‌های چندعاملی"
  ]},
  { id:"design", icon:"08", title:"طراحی مطالعه و مشاوره روش‌شناسی", en:"STUDY DESIGN & METHODS", desc:"انتخاب طرح و روش صحیح پیش از صرف زمان و هزینه آزمایش", items:[
    "طراحی مطالعه و تعریف primary/secondary outcomes",
    "تعیین متغیرها، گروه‌ها و کنترل‌ها",
    "محاسبه حجم نمونه و power analysis",
    "تدوین Statistical Analysis Plan",
    "انتخاب آزمون آماری و مدل مناسب",
    "بازبینی روش‌های آماری مقاله و پایان‌نامه",
    "بازتحلیل داده و پاسخ علمی به داوران",
    "ارزیابی کیفیت داده و reproducibility"
  ]},
  { id:"publication", icon:"09", title:"خروجی مقاله، شکل و گزارش علمی", en:"PUBLICATION-READY OUTPUTS", desc:"ارائه نتایج شفاف، مستند و قابل بازتولید", items:[
    "نمودارهای publication-ready و graphical results",
    "جداول اصلی و supplementary tables",
    "شکل‌های مسیر زیستی و شبکه مولکولی",
    "گزارش روش‌شناسی و نتایج فارسی یا انگلیسی",
    "تفسیر علمی نتایج همراه با محدودیت‌ها",
    "کد و نوت‌بوک قابل بازتولید R / Python",
    "مستندسازی pipeline و پارامترهای تحلیل"
  ]}
];

const deliverables = ["فایل داده پاک‌سازی‌شده","جداول کامل و خروجی آماری","نمودارها و شکل‌های باکیفیت انتشار","گزارش روش و نتایج فارسی","گزارش روش و نتایج انگلیسی","کد یا نوت‌بوک بازتولیدپذیر","تفسیر علمی نتایج","فایل‌های Supplementary","فایل‌های ساختاری و خروجی نرم‌افزار"];
const inputClass = "mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10";
const labelClass = "block text-sm font-bold text-slate-700";

const initialPharmaDetails = { department:"", requester_role:"", nda_status:"not_discussed", procurement_mode:"to_be_discussed", data_classification:"public_or_non_sensitive" };

const initialForm = {full_name:"",email:"",phone:"",institution:"",project_title:"",discipline:"",project_summary:"",data_type:"",sample_size:"",methods_software:"",deadline:"flexible",budget_range:"to_be_discussed",target_journal:"",file_link:"",additional_notes:"",consent:false,website:""};

export default function ResearchOrdersPage() {
  const [form,setForm] = useState(initialForm);
  const [pharmaDetails,setPharmaDetails] = useState(initialPharmaDetails);
  const [selectedGroups,setSelectedGroups] = useState<string[]>([]);
  const [services,setServices] = useState<string[]>([]);
  const [selectedDeliverables,setSelectedDeliverables] = useState<string[]>([]);
  const [search,setSearch] = useState("");
  const [openGroups,setOpenGroups] = useState<string[]>(["gene","docking"]);
  const isPharmaRequest = useSyncExternalStore(subscribeToLocation, getPharmaRequest, getServerPharmaRequest);
  const isResearchValidationRequest = useSyncExternalStore(subscribeToLocation, getResearchValidationRequest, getServerResearchValidationRequest);
  const [loading,setLoading] = useState(false);
  const [result,setResult] = useState<{code?:string;trackUrl?:string;error?:string}|null>(null);
  const [attachments,setAttachments] = useState<{file:File;token?:string}[]>([]);

  function field(key:keyof typeof form,value:string|boolean){setForm(old=>({...old,[key]:value}));}
  function pharmaField(key:keyof typeof initialPharmaDetails,value:string){setPharmaDetails(old=>({...old,[key]:value}));}
  function toggleService(groupId:string,item:string){
    const next = services.includes(item) ? services.filter(x=>x!==item) : [...services,item];
    setServices(next);
    setSelectedGroups(groups.filter(g=>g.items.some(x=>next.includes(x))).map(g=>g.id));
  }
  function toggleDeliverable(item:string){setSelectedDeliverables(old=>old.includes(item)?old.filter(x=>x!==item):[...old,item]);}
  function toggleGroup(id:string){setOpenGroups(old=>old.includes(id)?old.filter(x=>x!==id):[...old,id]);}
  const visibleGroups = useMemo(()=>groups.map(g=>({...g,items:g.items.filter(item=>(g.title+" "+g.en+" "+item).toLowerCase().includes(search.toLowerCase()))})).filter(g=>!search||g.items.length||g.title.toLowerCase().includes(search.toLowerCase())||g.en.toLowerCase().includes(search.toLowerCase())),[search]);
  const progress = (Number(!!form.full_name)+Number(!!form.email)+Number(!!form.project_title)+Number(form.project_summary.length>=30)+Number(services.length>0)+Number(selectedDeliverables.length>0))/6*100;

  async function uploadAttachments():Promise<string[]> {
    const ready = [...attachments];
    for (let index = 0; index < ready.length; index += 1) {
      if (ready[index].token) continue;
      const file = ready[index].file;
      if (file.size > 10 * 1024 * 1024) {
        throw new Error("حجم هر فایل حداکثر ۱۰ مگابایت است: " + file.name);
      }
      const formData = new FormData();
      formData.append("file", file);
      const uploadResponse = await fetch(API + "/orders/uploads", {
        method: "POST",
        body: formData,
      });
      const uploadData = await uploadResponse.json().catch(()=>({}));
      if (!uploadResponse.ok) {
        throw new Error(uploadData.detail || "بارگذاری فایل «" + file.name + "» ناموفق بود.");
      }
      ready[index] = {...ready[index], token: uploadData.upload_token};
      setAttachments([...ready]);
    }
    return ready.map(item=>item.token).filter((token):token is string=>!!token);
  }
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();setResult(null);
    if(!selectedGroups.length||!services.length||!selectedDeliverables.length){setResult({error:"حداقل یک حوزه، یک خدمت و یک خروجی انتخاب کن."});return;}
    if(!form.consent){setResult({error:"تأیید اطلاعیه محرمانگی برای ثبت درخواست الزامی است."});return;}
    setLoading(true);
    try{
      const uploadTokens = await uploadAttachments();
      const response=await fetch(API+"/orders",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...form,upload_tokens:uploadTokens,additional_notes:(isPharmaRequest?[`اطلاعات تکمیلی درخواست سازمانی:`,`واحد درخواست‌کننده: ${pharmaDetails.department||"اعلام نشده"}`,`سمت متقاضی: ${pharmaDetails.requester_role||"اعلام نشده"}`,`وضعیت NDA: ${pharmaDetails.nda_status}`,`روش خرید/تأمین: ${pharmaDetails.procurement_mode}`,`طبقه‌بندی اطلاعات: ${pharmaDetails.data_classification}`,(form.additional_notes||"").slice(0,1800)].filter(Boolean).join("\n"):form.additional_notes).slice(0,3000),service_groups:selectedGroups,services,deliverables:selectedDeliverables})});
      const data=await response.json().catch(()=>({}));
      if(!response.ok){
        const detail=data?.detail;
        let message="ثبت درخواست ناموفق بود. لطفاً اطلاعات فرم را بررسی کن.";
        if(typeof detail==="string" && detail.trim()) message=detail;
        else if(Array.isArray(detail)){
          const items=detail.map((item: unknown)=>{
            const issue = item && typeof item === "object" ? item as Record<string, unknown> : {};
            const location=Array.isArray(issue.loc)?issue.loc.filter((part):part is string=>typeof part==="string"&&part!=="body").join(" ← "):"";
            const description=typeof issue.msg==="string"?issue.msg:typeof issue.message==="string"?issue.message:"";
            return [location,description].filter(Boolean).join(": ");
          }).filter(Boolean);
          if(items.length) message=items.join("؛ ");
        }else if(detail && typeof detail==="object"){
          if(typeof detail.message==="string") message=detail.message;
          else if(typeof detail.msg==="string") message=detail.msg;
          else if(typeof detail.error==="string") message=detail.error;
          else if(typeof detail.detail==="string") message=detail.detail;
        }
        throw new Error(message);
      }
      setResult({code:data.order_code||"ثبت شد",trackUrl:typeof data.tracking_token==="string"?`/orders/track?token=${encodeURIComponent(data.tracking_token)}`:undefined});
      setForm(initialForm);setPharmaDetails(initialPharmaDetails);setSelectedGroups([]);setServices([]);setSelectedDeliverables([]);setAttachments([]);
      window.scrollTo({top:0,behavior:"smooth"});
    }catch(err){setResult({error:err instanceof Error?err.message:"خطای ارتباط با سرور."});}
    finally{setLoading(false);}
  }

  return <main dir="rtl" className="min-h-screen overflow-hidden bg-[#f5f8f8] text-slate-900">
    <div className="pointer-events-none fixed inset-0 -z-0 opacity-60" style={{backgroundImage:"radial-gradient(#cbd5e1 0.7px, transparent 0.7px)",backgroundSize:"22px 22px"}}/>
    <div className="relative mx-auto max-w-[1320px] px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <nav className="flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-slate-950 text-sm font-black text-teal-300 shadow-lg">B.</span><span><b className="block text-sm tracking-tight">BioAIFlow</b><span className="text-[11px] text-slate-500">Research services</span></span></Link>
        <Link href="/" className="rounded-full border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:border-teal-300 hover:text-teal-800">بازگشت به صفحه اصلی ←</Link>
      </nav>

      <header className="relative mt-7 overflow-hidden rounded-[2rem] bg-[#101d2b] px-6 py-9 text-white shadow-2xl shadow-slate-900/10 sm:px-10 sm:py-12 lg:px-14">
        <div className="absolute -left-24 -top-28 h-80 w-80 rounded-full bg-teal-400/20 blur-3xl"/>
        <div className="absolute -bottom-40 right-1/3 h-80 w-80 rounded-full bg-cyan-500/10 blur-3xl"/>
        <div className="relative grid gap-9 lg:grid-cols-[1.35fr_.65fr] lg:items-end">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-300/25 bg-teal-300/10 px-3 py-2 text-[10px] font-extrabold tracking-[.18em] text-teal-200"><span className="h-1.5 w-1.5 rounded-full bg-teal-300"/> {isPharmaRequest?"PHARMACEUTICAL R&D · B2B SERVICES":isResearchValidationRequest?"RESEARCH DESIGN · METHODS · VALIDATION":"RESEARCH & COMPUTATIONAL BIOLOGY"}</span>
            <h1 className="mt-5 max-w-3xl text-3xl font-black leading-[1.5] sm:text-5xl">{isPharmaRequest?<>از مسئله دارویی تا <span className="text-teal-300">تصمیم مستند</span></>:isResearchValidationRequest?<>از پرسش پژوهش تا <span className="text-teal-300">خروجی معتبر</span></>:<>از داده خام تا <span className="text-teal-300">کشف علمی</span></>}</h1>
            <p className="mt-4 max-w-2xl text-sm leading-8 text-slate-300 sm:text-base">{isPharmaRequest?"درخواست خدمات پژوهشی و تحلیلی برای واحدهای R&D، توسعه محصول و هوشمندی رقابتی شرکت‌های دارویی را ثبت کنید. دامنه، امکان اجرا، زمان و هزینه پس از بررسی تخصصی اعلام می‌شود.":isResearchValidationRequest?"برای طراحی مطالعه، تعیین حجم نمونه، برنامه تحلیل آماری، بازبینی روش‌شناسی، ارزیابی کیفیت داده و آماده‌سازی خروجی علمی درخواست ثبت کنید. دامنه و امکان اجرا پس از بررسی تخصصی مشخص می‌شود.":"خدمات تخصصی آمار زیستی، بیان ژن، بیوانفورماتیک، CRISPR، داکینگ مولکولی و تحلیل‌های پیشرفته اُمیکس. حوزه موردنیاز را انتخاب کن و جزئیات پروژه را برای ارزیابی تخصصی بفرست."}</p>
            <div className="mt-7 flex flex-wrap gap-2 text-[11px] font-semibold text-slate-300">{(isPharmaRequest?["Drug target assessment","MoA analysis","Clinical evidence","Regulatory monitoring","Competitive intelligence"]:isResearchValidationRequest?["Study design","Sample size","Biostatistics","Method validation","Reproducibility","Publication readiness"]:["Biostatistics","Gene expression","CRISPR","Molecular docking","Multi-omics","RNA-seq"]).map(x=><span key={x} dir="ltr" className="rounded-full border border-white/10 bg-white/5 px-3 py-2">{x}</span>)}</div>
          </div>
          <div className="rounded-3xl border border-white/10 bg-white/[.06] p-5 backdrop-blur">
            <div className="flex items-center justify-between text-xs"><span className="font-bold text-slate-200">پیشرفت تکمیل درخواست</span><b className="text-teal-300">{Math.round(progress)}٪</b></div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-l from-teal-300 to-cyan-300 transition-all" style={{width:progress+"%"}}/></div>
            <div className="mt-5 grid grid-cols-2 gap-3 text-center"><div className="rounded-2xl bg-black/15 p-3"><b className="block text-2xl">{groups.length}</b><span className="mt-1 block text-[10px] text-slate-400">حوزه تخصصی</span></div><div className="rounded-2xl bg-black/15 p-3"><b className="block text-2xl">{groups.reduce((n,g)=>n+g.items.length,0)}+</b><span className="mt-1 block text-[10px] text-slate-400">خدمت قابل انتخاب</span></div></div>
            <p className="mt-4 text-[11px] leading-6 text-slate-400">ثبت درخواست رایگان است؛ امکان اجرا، زمان‌بندی و هزینه پس از بررسی اعلام می‌شود.</p>
          </div>
        </div>
      </header>

      {result?.code&&<div role="status" className="mt-6 rounded-3xl border border-teal-200 bg-teal-50 p-6 text-teal-950"><b className="text-lg">درخواستت با موفقیت ثبت شد.</b><p className="mt-2 text-sm">کد پیگیری: <b dir="ltr">{result.code}</b></p>{result.trackUrl&&<Link href={result.trackUrl} className="mt-4 inline-flex rounded-xl bg-teal-800 px-5 py-3 text-sm font-bold text-white">مشاهده وضعیت و پیگیری سفارش</Link>}<p className="mt-2 text-xs">لینک اختصاصی پیگیری را ذخیره کن؛ این مرحله فقط ثبت درخواست است و هنوز پرداختی انجام نشده است.</p></div>}
      {result?.error&&<div role="alert" className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{result.error}</div>}

      <div className="mt-8 grid gap-7 lg:grid-cols-[minmax(0,1fr)_320px]">
        <form onSubmit={submit} className="min-w-0 space-y-6">
          <nav aria-label="مراحل ثبت سفارش" className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:grid-cols-4">
            {[["#services","01","انتخاب خدمات"],["#project","02","مشخصات پروژه"],["#deliverables","03","خروجی و زمان"],["#review","04","بازبینی و ثبت"]].map(([href,n,title])=><a key={href} href={href} className="flex items-center gap-2 rounded-xl px-3 py-3 text-xs font-bold text-slate-600 transition hover:bg-teal-50 hover:text-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-500"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-slate-100 text-[10px] font-black text-teal-800">{n}</span><span>{title}</span></a>)}
          </nav>
          <section id="services" className="scroll-mt-24 rounded-[1.75rem] border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
            <div className="flex flex-wrap items-end justify-between gap-3"><div><span className="text-[10px] font-black tracking-[.18em] text-teal-700">01 / SELECT SERVICES</span><h2 className="mt-2 text-2xl font-black">کاتالوگ خدمات تخصصی</h2><p className="mt-2 text-xs leading-6 text-slate-500">دسته‌ها را باز کن، خدمت‌ها را انتخاب کن یا نام تحلیل را جست‌وجو کن.</p></div><span className="rounded-full bg-teal-50 px-3 py-2 text-xs font-extrabold text-teal-800">{services.length} انتخاب</span></div>
            <div className="relative mt-5"><input aria-label="جست‌وجوی خدمات" value={search} onChange={e=>setSearch(e.target.value)} placeholder="جست‌وجو: مثلاً qPCR، CRISPR، docking، RNA-seq..." className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-12 py-4 text-sm outline-none transition focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10"/><span className="absolute right-4 top-1/2 -translate-y-1/2 text-lg text-slate-400">⌕</span><span className="absolute left-4 top-1/2 -translate-y-1/2 text-[10px] text-slate-400">{visibleGroups.reduce((n,g)=>n+g.items.length,0)} نتیجه</span></div>
            <div className="mt-5 space-y-3">
              {visibleGroups.map((g)=>{const chosen=services.filter(x=>g.items.includes(x));const expanded=!!search||openGroups.includes(g.id)||(isPharmaRequest&&g.id==="pharma")||(isResearchValidationRequest&&["design","statistics","publication"].includes(g.id));return <article key={g.id} className={"overflow-hidden rounded-2xl border transition "+(chosen.length?"border-teal-300 bg-teal-50/30":"border-slate-200 bg-white hover:border-slate-300")}>
                <button type="button" onClick={()=>toggleGroup(g.id)} aria-expanded={expanded} className="flex w-full items-center gap-4 p-4 text-right sm:p-5">
                  <span className={"grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-xs font-black "+(chosen.length?"bg-teal-700 text-white":"bg-slate-100 text-slate-500")}>{g.icon}</span>
                  <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-2"><b className="text-sm sm:text-base">{g.title}</b>{g.featured&&<i className="rounded-full bg-amber-50 px-2 py-1 text-[9px] not-italic font-bold text-amber-700">پرکاربرد</i>}</span><span dir="ltr" className="mt-1 block text-right text-[9px] font-bold tracking-[.12em] text-slate-400">{g.en}</span><span className="mt-1 block text-[11px] leading-5 text-slate-500">{g.desc}</span></span>
                  <span className="flex shrink-0 flex-col items-center gap-1"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600">{chosen.length}/{g.items.length}</span><span className={"text-lg text-slate-400 transition "+(expanded?"rotate-180":"")}>⌄</span></span>
                </button>
                {expanded&&<div className="border-t border-slate-100 px-4 pb-4 pt-2 sm:px-5"><div className="grid gap-2 sm:grid-cols-2">{g.items.map(item=><label key={item} className={"flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-xs leading-6 transition "+(services.includes(item)?"border-teal-300 bg-teal-50 text-teal-950":"border-slate-100 bg-slate-50/70 text-slate-700 hover:border-slate-300 hover:bg-white")}><input type="checkbox" checked={services.includes(item)} onChange={()=>toggleService(g.id,item)} className="mt-1 h-4 w-4 shrink-0 accent-teal-700"/><span>{item}</span></label>)}</div></div>}
              </article>})}
              {!visibleGroups.length&&<div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">خدمتی با این عبارت پیدا نشد؛ عبارت دیگری را امتحان کن.</div>}
            </div>
            {services.length>0&&<div className="mt-5 rounded-2xl bg-slate-950 p-4 text-white"><div className="flex items-center justify-between"><b className="text-sm">خدمات انتخاب‌شده</b><button type="button" onClick={()=>{setServices([]);setSelectedGroups([])}} className="text-[10px] font-bold text-teal-300 hover:text-white">پاک‌کردن همه</button></div><div className="mt-3 flex flex-wrap gap-2">{services.map(x=><button type="button" key={x} onClick={()=>{const next=services.filter(y=>y!==x);setServices(next);setSelectedGroups(groups.filter(g=>g.items.some(item=>next.includes(item))).map(g=>g.id));}} className="rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-[10px] text-slate-200 hover:border-rose-300 hover:text-rose-200">{x} ×</button>)}</div></div>}
          </section>

          <section id="project" className="scroll-mt-24 rounded-[1.75rem] border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
            <span className="text-[10px] font-black tracking-[.18em] text-teal-700">02 / PROJECT BRIEF</span><h2 className="mt-2 text-2xl font-black">مشخصات پروژه</h2><p className="mt-2 text-xs leading-6 text-slate-500">اطلاعات اولیه کمک می‌کند درخواست به متخصص و روش مناسب ارجاع شود.</p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className={labelClass}>نام و نام خانوادگی *<input required minLength={2} maxLength={120} className={inputClass} value={form.full_name} onChange={e=>field("full_name",e.target.value)} placeholder="نام شما"/></label>
              <label className={labelClass}>ایمیل *<input required type="email" maxLength={254} className={inputClass} value={form.email} onChange={e=>field("email",e.target.value)} placeholder="name@example.com" dir="ltr"/></label>
              <label className={labelClass}>شماره تماس / پیام‌رسان<input maxLength={40} className={inputClass} value={form.phone} onChange={e=>field("phone",e.target.value)} placeholder="شماره تماس"/></label>
              <label className={labelClass}>{isPharmaRequest?"نام شرکت دارویی / سازمان *":"دانشگاه، مرکز یا سازمان"}<input required={isPharmaRequest} maxLength={180} className={inputClass} value={form.institution} onChange={e=>field("institution",e.target.value)} placeholder={isPharmaRequest?"نام شرکت و واحد سازمانی":"نام سازمان یا دانشگاه"}/></label>
              <label className={labelClass}>عنوان پروژه / مقاله *<input required minLength={3} maxLength={220} className={inputClass} value={form.project_title} onChange={e=>field("project_title",e.target.value)} placeholder="عنوان یا موضوع پژوهش"/></label>
              <label className={labelClass}>{isPharmaRequest?"حوزه تخصصی پروژه":"رشته یا حوزه پژوهش"}<input maxLength={120} className={inputClass} value={form.discipline} onChange={e=>field("discipline",e.target.value)} placeholder={isPharmaRequest?"مثلاً فارماکولوژی، زیست‌نشانگرها، ژنومیکس":"مثلاً ژنتیک، داروسازی، پزشکی"}/></label>
              {isPharmaRequest&&<>
                <label className={labelClass}>واحد درخواست‌کننده *<select required className={inputClass} value={pharmaDetails.department} onChange={e=>pharmaField("department",e.target.value)}><option value="">انتخاب واحد سازمانی</option>{[["rnd","تحقیق‌وتوسعه (R&D)"],["medical","امور پزشکی (Medical Affairs)"],["regulatory","رگولاتوری"],["qa","تضمین کیفیت (QA)"],["qc","کنترل کیفیت (QC)"],["cmc","توسعه و تولید (CMC)"],["bd","توسعه کسب‌وکار و مشارکت‌ها"],["procurement","تدارکات و خرید"],["other","سایر واحدها"]].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
                <label className={labelClass}>سمت متقاضی<input maxLength={120} className={inputClass} value={pharmaDetails.requester_role} onChange={e=>pharmaField("requester_role",e.target.value)} placeholder="مثلاً مدیر پروژه، کارشناس R&D"/></label>
                <label className={labelClass}>وضعیت توافق محرمانگی (NDA)<select className={inputClass} value={pharmaDetails.nda_status} onChange={e=>pharmaField("nda_status",e.target.value)}><option value="not_discussed">هنوز مطرح نشده</option><option value="required_before_details">پیش از تبادل جزئیات لازم است</option><option value="already_signed">قبلاً امضا شده است</option><option value="not_required">نیازی نیست</option></select></label>
                <label className={labelClass}>روش خرید سازمانی<select className={inputClass} value={pharmaDetails.procurement_mode} onChange={e=>pharmaField("procurement_mode",e.target.value)}><option value="to_be_discussed">پس از بررسی مشخص می‌شود</option><option value="purchase_order">سفارش خرید (PO)</option><option value="contract">قرارداد سازمانی</option><option value="direct_invoice">فاکتور مستقیم</option></select></label>
                <label className={labelClass+" sm:col-span-2"}>سطح اطلاعات قابل اشتراک‌گذاری<select className={inputClass} value={pharmaDetails.data_classification} onChange={e=>pharmaField("data_classification",e.target.value)}><option value="public_or_non_sensitive">اطلاعات عمومی یا غیرحساس</option><option value="internal_non_sensitive">اطلاعات داخلیِ غیرمحرمانه</option><option value="confidential_pending_nda">اطلاعات محرمانه؛ فقط پس از NDA و تأیید مسیر امن</option></select></label>
                <p className="sm:col-span-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-6 text-amber-900">تا زمان راه‌اندازی فضای امن سازمانی و توافق حقوقی، فایل محرمانه، داده بیمار یا اطلاعات اختصاصی شرکت را در فرم یا لینک عمومی ارسال نکنید. انتخاب NDA در این فرم به معنی امضای قرارداد یا ایجاد تعهد محرمانگی نیست.</p>
              </>}
              <label className={labelClass}>نوع داده<select className={inputClass} value={form.data_type} onChange={e=>field("data_type",e.target.value)}><option value="">انتخاب نوع داده</option>{["Excel / CSV","SPSS / SAV","R / RDS","FASTQ / FASTA","Counts / TPM / FPKM","VCF / BAM / CRAM","H5AD / Seurat","PDB / SDF / MOL2","تصاویر آزمایشگاهی","هنوز داده آماده نیست","سایر"].map(x=><option key={x}>{x}</option>)}</select></label>
              <label className={labelClass}>تعداد نمونه، گروه‌ها یا حجم داده<input maxLength={100} className={inputClass} value={form.sample_size} onChange={e=>field("sample_size",e.target.value)} placeholder="مثلاً ۶۰ نمونه، ۳ گروه، ۲ زمان"/></label>
              <label className={labelClass}>مجله هدف<input maxLength={180} className={inputClass} value={form.target_journal} onChange={e=>field("target_journal",e.target.value)} placeholder="در صورت وجود"/></label>
              <label className={labelClass}>نرم‌افزار یا روش مدنظر<input maxLength={1500} className={inputClass} value={form.methods_software} onChange={e=>field("methods_software",e.target.value)} placeholder="مثلاً R، GraphPad، DESeq2، GROMACS"/></label>
            </div>
            <label className={labelClass+" mt-5"}>شرح مسئله، سؤال پژوهش و وضعیت فعلی پروژه *<textarea required minLength={30} maxLength={6000} rows={5} className={inputClass+" resize-y"} value={form.project_summary} onChange={e=>field("project_summary",e.target.value)} placeholder="هدف پژوهش چیست؟ چه فرضیه یا مقایسه‌ای دارید؟ داده‌ها در چه مرحله‌ای هستند؟ چه خروجی‌ای انتظار دارید؟"/></label>
            <div className={labelClass+" mt-5"}>  <label>پیوست فایل‌های پروژه (حداکثر ۵ فایل؛ هر فایل تا ۱۰ مگابایت<input type="file" multiple accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.tsv,.txt,.zip,.gz,.fastq,.fq,.fasta,.fa,.vcf,.bam,.bai,.sam,.cram,.bed,.gtf,.gff,.rds,.rdata,.h5,.h5ad,.mtx,.json,.xml,.png,.jpg,.jpeg" disabled={loading} onChange={e=>{const incoming=Array.from(e.target.files||[]);setAttachments(old=>[...old,...incoming].slice(0,5).map(file=>({file})));e.currentTarget.value="";}} className={inputClass+" file:ml-3 file:rounded-lg file:border-0 file:bg-teal-50 file:px-3 file:py-2 file:text-xs file:font-bold file:text-teal-800"}/>  </label>  {attachments.length>0&&<ul className="mt-3 space-y-2">{attachments.map((item,index)=><li key={item.file.name+"-"+index} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs"><span className="min-w-0 flex-1 truncate">{item.file.name}<small className="mr-2 text-slate-400">{(item.file.size/1024/1024).toFixed(1)} MB {item.token?"· بارگذاری شد":""}</small></span><button type="button" disabled={loading} onClick={()=>setAttachments(old=>old.filter((_,i)=>i!==index))} className="text-rose-600">حذف</button></li>)}</ul>}  <span className="mt-2 block text-[10px] font-normal leading-6 text-slate-500">فایل‌ها در پایگاه داده خصوصی ذخیره می‌شوند و فقط مدیر مجاز از طریق پنل امن مدیریت می‌تواند آن‌ها را دریافت کند. داده‌های انسانی را پیش از ارسال ناشناس‌سازی کن.</span></div><label className={labelClass+" mt-5"}>لینک امن فایل‌ها (اختیاری)<input type="url" maxLength={1000} className={inputClass} value={form.file_link} onChange={e=>field("file_link",e.target.value)} placeholder="https://..." dir="ltr"/><span className="mt-2 block text-[10px] font-normal leading-6 text-slate-500">در صورت نیاز می‌توانی لینک فضای ابری با دسترسی محدود را هم اضافه کنی.</span></label>
          </section>

          <section id="deliverables" className="scroll-mt-24 rounded-[1.75rem] border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
            <span className="text-[10px] font-black tracking-[.18em] text-teal-700">03 / DELIVERABLES</span><h2 className="mt-2 text-2xl font-black">خروجی و زمان‌بندی</h2><p className="mt-2 text-xs text-slate-500">مواردی را که در پایان پروژه نیاز داری انتخاب کن.</p>
            <div className="mt-5 grid gap-2 sm:grid-cols-2">{deliverables.map(item=><label key={item} className={"flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-xs transition "+(selectedDeliverables.includes(item)?"border-teal-300 bg-teal-50":"border-slate-200 hover:border-slate-300")}><input type="checkbox" checked={selectedDeliverables.includes(item)} onChange={()=>toggleDeliverable(item)} className="h-4 w-4 accent-teal-700"/>{item}</label>)}</div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className={labelClass}>زمان موردنیاز<select className={inputClass} value={form.deadline} onChange={e=>field("deadline",e.target.value)}><option value="flexible">شناور / قابل مذاکره</option><option value="1_week">حداکثر یک هفته</option><option value="2_weeks">حداکثر دو هفته</option><option value="1_month">حداکثر یک ماه</option><option value="urgent">فوری؛ نیازمند بررسی</option></select></label>
              <label className={labelClass}>بازه بودجه (اختیاری)<select className={inputClass} value={form.budget_range} onChange={e=>field("budget_range",e.target.value)}><option value="to_be_discussed">پس از بررسی اعلام شود</option><option value="under_5m">کمتر از ۵ میلیون تومان</option><option value="5m_15m">۵ تا ۱۵ میلیون تومان</option><option value="15m_40m">۱۵ تا ۴۰ میلیون تومان</option><option value="over_40m">بیش از ۴۰ میلیون تومان</option></select></label>
            </div>
            <label className={labelClass+" mt-5"}>توضیحات تکمیلی<textarea rows={3} maxLength={3000} className={inputClass+" resize-y"} value={form.additional_notes} onChange={e=>field("additional_notes",e.target.value)} placeholder="ملاحظات محرمانگی، فرمت فایل یا دستورالعمل مجله..."/></label>
          </section>

          <section id="review" className="scroll-mt-24 rounded-[1.75rem] border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
            <span className="text-[10px] font-black tracking-[.18em] text-teal-700">04 / REVIEW & SUBMIT</span><h2 className="mt-2 text-2xl font-black">ثبت درخواست</h2>
            <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-7 text-amber-950"><b>محرمانگی و سلامت علمی:</b> اطلاعات شناسایی‌کننده بیماران یا داده‌های محرمانه را بدون مجوز ارسال نکن. تحلیل باید بر داده واقعی و روش شفاف انجام شود؛ ساخت داده، دست‌کاری نتایج یا تضمین معناداری آماری و پذیرش مقاله ارائه نمی‌شود.</div>
            <label className="mt-5 flex cursor-pointer items-start gap-3 text-xs leading-7 text-slate-600"><input type="checkbox" checked={form.consent} onChange={e=>field("consent",e.target.checked)} className="mt-2 h-4 w-4 accent-teal-700"/><span>با پردازش اطلاعات تماس و شرح پروژه برای ارزیابی و پیگیری سفارش موافقم. می‌دانم ثبت درخواست به معنی پذیرش سفارش یا پرداخت نیست. *</span></label>
            <div className="hidden" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={form.website} onChange={e=>field("website",e.target.value)}/></label></div>
            {result?.error&&<p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{result.error}</p>}
            <button type="submit" disabled={loading} className="mt-6 flex w-full items-center justify-center gap-3 rounded-2xl bg-teal-700 px-6 py-4 text-sm font-black text-white shadow-xl shadow-teal-900/15 transition hover:-translate-y-0.5 hover:bg-teal-800 disabled:cursor-wait disabled:opacity-60 sm:w-auto">{loading?"در حال ثبت درخواست...":"ثبت درخواست و دریافت کد پیگیری"}<span aria-hidden="true">←</span></button>
            <p className="mt-4 text-[10px] leading-6 text-slate-400">ثبت درخواست رایگان است. پس از بررسی تخصصی، دامنه خدمات، امکان اجرا، زمان و هزینه برای تأیید نهایی اعلام خواهد شد.</p>
          </section>
        </form>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <div className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm">
            <span className="text-[10px] font-black tracking-[.16em] text-teal-700">YOUR REQUEST</span><h3 className="mt-2 text-lg font-black">خلاصه سفارش</h3>
            <div className="mt-5 flex items-center justify-between text-xs"><span className="text-slate-500">حوزه‌های انتخابی</span><b>{selectedGroups.length}</b></div>
            <div className="mt-2 flex items-center justify-between text-xs"><span className="text-slate-500">خدمات انتخابی</span><b className="text-teal-700">{services.length}</b></div>
            <div className="mt-2 flex items-center justify-between text-xs"><span className="text-slate-500">خروجی‌ها</span><b>{selectedDeliverables.length}</b></div>
            <div className="my-4 h-px bg-slate-100"/>
            {services.length? <div className="max-h-64 space-y-2 overflow-auto">{services.map(x=><div key={x} className="flex gap-2 text-[10px] leading-5 text-slate-600"><span className="text-teal-600">✓</span><span>{x}</span></div>)}</div>:<p className="rounded-xl bg-slate-50 p-3 text-[11px] leading-6 text-slate-400">هنوز خدمتی انتخاب نکرده‌ای. از کاتالوگ سمت راست/بالا شروع کن.</p>}
            {selectedDeliverables.length>0&&<div className="mb-4"><b className="text-xs">خروجی‌های انتخاب‌شده</b><div className="mt-2 flex flex-wrap gap-1.5">{selectedDeliverables.map(x=><span key={x} className="rounded-lg bg-indigo-50 px-2 py-1 text-[9px] text-indigo-900">{x}</span>)}</div></div>}
            <div className="my-4 h-px bg-slate-100"/>
            <div className="rounded-2xl bg-slate-950 p-4 text-white"><b className="text-xs">مراحل بعد از ثبت</b><ol className="mt-3 space-y-3 text-[10px] leading-5 text-slate-300"><li><span className="ml-2 text-teal-300">01</span>بررسی علمی و امکان‌سنجی</li><li><span className="ml-2 text-teal-300">02</span>تعیین دامنه، زمان و هزینه</li><li><span className="ml-2 text-teal-300">03</span>تأیید شما و شروع پروژه</li></ol></div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5"><b className="text-xs">نیاز به مشاوره قبل از سفارش داری؟</b><p className="mt-2 text-[11px] leading-6 text-slate-500">اگر هنوز نوع تحلیل یا روش مناسب را نمی‌دانی، مسئله پژوهش را توضیح بده تا در مرحله ارزیابی راهنمایی شوی.</p><Link href="/about" className="mt-3 inline-flex text-xs font-bold text-teal-700 hover:underline">ارتباط با BioAIFlow ←</Link></div>
        </aside>
      </div>
      <footer className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-6 text-[10px] text-slate-400"><span>BioAIFlow · Research & Computational Biology</span><Link href="/privacy" className="font-bold text-teal-800 underline">سیاست محرمانگی</Link></footer>
    </div>
  </main>;
}
