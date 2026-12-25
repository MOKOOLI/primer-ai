"use client";

import { FormEvent, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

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

const orderCopy = {
  fa: {
    home:"بازگشت به صفحه اصلی ←", title:"کاتالوگ خدمات تخصصی", project:"مشخصات پروژه", projectIntro:"اطلاعات اولیه کمک می‌کند درخواست به متخصص و روش مناسب ارجاع شود.",
    stages:["انتخاب خدمات","مشخصات پروژه","خروجی و زمان","بازبینی و ثبت"], search:"جست‌وجوی خدمات", searchPlaceholder:"جست‌وجو: مثلاً qPCR، CRISPR، docking، RNA-seq...", noResults:"خدمتی با این عبارت پیدا نشد؛ عبارت دیگری را امتحان کن.",
    selected:"خدمات انتخاب‌شده", clear:"پاک‌کردن همه", pharmaOrg:"نام شرکت دارویی / سازمان *", organization:"دانشگاه، مرکز یا سازمان", titleField:"عنوان پروژه / مقاله *", field:"رشته یا حوزه پژوهش", pharmaField:"حوزه تخصصی پروژه",
    name:"نام و نام خانوادگی *", namePlaceholder:"نام شما", email:"ایمیل *", phone:"شماره تماس / پیام‌رسان", phonePlaceholder:"شماره تماس", institutionPlaceholder:"نام سازمان یا دانشگاه", pharmaInstitutionPlaceholder:"نام شرکت و واحد سازمانی", projectPlaceholder:"عنوان یا موضوع پژوهش",
    dataType:"نوع داده", chooseData:"انتخاب نوع داده", sampleSize:"تعداد نمونه، گروه‌ها یا حجم داده", targetJournal:"مجله هدف", optional:"در صورت وجود", methods:"نرم‌افزار یا روش مدنظر", summary:"شرح مسئله، سؤال پژوهش و وضعیت فعلی پروژه *", summaryPlaceholder:"هدف پژوهش چیست؟ چه فرضیه یا مقایسه‌ای دارید؟ داده‌ها در چه مرحله‌ای هستند؟ چه خروجی‌ای انتظار دارید؟",
    fileLink:"لینک امن فایل‌ها (اختیاری)", fileHint:"در حال حاضر بارگذاری مستقیم فایل فعال نیست. لینک فضای ابری با دسترسی محدود ارائه کن و داده‌های انسانی را پیش از اشتراک‌گذاری ناشناس‌سازی کن.",
    deliverables:"خروجی و زمان‌بندی", deliverablesIntro:"مواردی را که در پایان پروژه نیاز داری انتخاب کن.", deadline:"زمان موردنیاز", budget:"بازه بودجه (اختیاری)", notes:"توضیحات تکمیلی", notesPlaceholder:"ملاحظات محرمانگی، فرمت فایل یا دستورالعمل مجله...",
    review:"ثبت درخواست", privacy:"محرمانگی و سلامت علمی:", privacyText:"اطلاعات شناسایی‌کننده بیماران یا داده‌های محرمانه را بدون مجوز ارسال نکن. در صورت فعال بودن اعلان، جزئیات سفارش برای رسیدگی به گفت‌وگوی محدود مدیران BioAIFlow در تلگرام ارسال می‌شود؛ کانال عمومی فقط اعلان محدود و فاقد اطلاعات هویتی دریافت می‌کند. تلگرام محیط امن تبادل داده‌های پژوهشی نیست. تحلیل باید بر داده واقعی و روش شفاف انجام شود؛ ساخت داده، دست‌کاری نتایج یا تضمین معناداری آماری و پذیرش مقاله ارائه نمی‌شود.",
    consent:"با پردازش اطلاعاتی که در فرم ثبت می‌کنم برای ارزیابی و پیگیری سفارش، از جمله ارسال جزئیات مرتبط سفارش برای مدیران مجاز در گفت‌وگوی محدود تلگرام در صورت فعال بودن اعلان، موافقم. می‌دانم ثبت درخواست به معنی پذیرش سفارش یا پرداخت نیست. *",
    submit:"ثبت درخواست و دریافت کد پیگیری", submitting:"در حال ثبت درخواست...", free:"ثبت درخواست رایگان است. پس از بررسی تخصصی، دامنه خدمات، امکان اجرا، زمان و هزینه برای تأیید نهایی اعلام خواهد شد.",
    summaryTitle:"خلاصه سفارش", groups:"حوزه‌های انتخابی", services:"خدمات انتخابی", outputs:"خروجی‌ها", empty:"هنوز خدمتی انتخاب نکرده‌ای. از کاتالوگ سمت راست/بالا شروع کن.",
    next:"مراحل بعد از ثبت", step1:"بررسی علمی و امکان‌سنجی", step2:"تعیین دامنه، زمان و هزینه", step3:"تأیید شما و شروع پروژه", consult:"نیاز به مشاوره قبل از سفارش داری؟", consultText:"اگر هنوز نوع تحلیل یا روش مناسب را نمی‌دانی، مسئله پژوهش را توضیح بده تا در مرحله ارزیابی راهنمایی شوی.", contact:"ارتباط با BioAIFlow ←", privacyLink:"سیاست محرمانگی",
    requiredChoices:"حداقل یک حوزه، یک خدمت و یک خروجی انتخاب کن.", consentError:"تأیید اطلاعیه محرمانگی برای ثبت درخواست الزامی است.", submitError:"ثبت درخواست ناموفق بود. لطفاً اطلاعات فرم را بررسی کن.", networkError:"خطای ارتباط با سرور.", success:"درخواستت با موفقیت ثبت شد.", tracking:"کد پیگیری:", track:"مشاهده وضعیت و پیگیری سفارش", trackSave:"لینک اختصاصی پیگیری را ذخیره کن؛ این مرحله فقط ثبت درخواست است و هنوز پرداختی انجام نشده است.",
    count:"انتخاب", results:"نتیجه", progress:"پیشرفت تکمیل درخواست", domains:"حوزه تخصصی", servicesCount:"خدمت قابل انتخاب", freeShort:"ثبت درخواست رایگان است؛ امکان اجرا، زمان‌بندی و هزینه پس از بررسی اعلام می‌شود.",
    pharmaDepartment:"واحد درخواست‌کننده *", departmentPlaceholder:"انتخاب واحد سازمانی", requesterRole:"سمت متقاضی", nda:"وضعیت توافق محرمانگی (NDA)", procurement:"روش خرید سازمانی", dataClassification:"سطح اطلاعات قابل اشتراک‌گذاری", pharmaWarning:"تا زمان راه‌اندازی فضای امن سازمانی و توافق حقوقی، فایل محرمانه، داده بیمار یا اطلاعات اختصاصی شرکت را در فرم یا لینک عمومی ارسال نکنید. انتخاب NDA در این فرم به معنی امضای قرارداد یا ایجاد تعهد محرمانگی نیست.",
    researchBadge:"RESEARCH & COMPUTATIONAL BIOLOGY", pharmaBadge:"PHARMACEUTICAL R&D · B2B SERVICES", validationBadge:"RESEARCH DESIGN · METHODS · VALIDATION",
    generalTitle:"از داده خام تا", generalAccent:"کشف علمی", pharmaTitle:"از مسئله دارویی تا", pharmaAccent:"تصمیم مستند", validationTitle:"از پرسش پژوهش تا", validationAccent:"خروجی معتبر",
    generalIntro:"خدمات تخصصی آمار زیستی، بیان ژن، بیوانفورماتیک، CRISPR، داکینگ مولکولی و تحلیل‌های پیشرفته اُمیکس. حوزه موردنیاز را انتخاب کن و جزئیات پروژه را برای ارزیابی تخصصی بفرست.",
    pharmaIntro:"درخواست خدمات پژوهشی و تحلیلی برای واحدهای R&D، توسعه محصول و هوشمندی رقابتی شرکت‌های دارویی را ثبت کنید. دامنه، امکان اجرا، زمان و هزینه پس از بررسی تخصصی اعلام می‌شود.",
    validationIntro:"برای طراحی مطالعه، تعیین حجم نمونه، برنامه تحلیل آماری، بازبینی روش‌شناسی، ارزیابی کیفیت داده و آماده‌سازی خروجی علمی درخواست ثبت کنید. دامنه و امکان اجرا پس از بررسی تخصصی مشخص می‌شود.",
  },
  en: {
    home:"Back to home →", title:"Specialist service catalogue", project:"Project details", projectIntro:"These details help us route your request to the right specialist and methodology.",
    stages:["Select services","Project details","Deliverables & timeline","Review & submit"], search:"Search services", searchPlaceholder:"Search: e.g. qPCR, CRISPR, docking, RNA-seq...", noResults:"No services match this search. Try another term.",
    selected:"Selected services", clear:"Clear all", pharmaOrg:"Pharmaceutical company / organization *", organization:"University, center or organization", titleField:"Project / manuscript title *", field:"Research discipline or area", pharmaField:"Project specialty",
    name:"Full name *", namePlaceholder:"Your name", email:"Email *", phone:"Phone / messaging contact", phonePlaceholder:"Phone number", institutionPlaceholder:"Organization or university", pharmaInstitutionPlaceholder:"Company and department", projectPlaceholder:"Project or research topic",
    dataType:"Data type", chooseData:"Select data type", sampleSize:"Sample size, groups or data volume", targetJournal:"Target journal", optional:"If applicable", methods:"Preferred software or methods", summary:"Problem statement, research question and project status *", summaryPlaceholder:"What is the research objective? What hypothesis or comparison do you have? What stage is the data at, and what outputs do you need?",
    fileLink:"Secure file link (optional)", fileHint:"Direct file uploads are not currently enabled. Provide a restricted-access cloud link and de-identify human data before sharing.",
    deliverables:"Deliverables & timeline", deliverablesIntro:"Select the outputs you need at the end of the project.", deadline:"Required timeline", budget:"Budget range (optional)", notes:"Additional notes", notesPlaceholder:"Confidentiality considerations, file formats or journal instructions...",
    review:"Submit request", privacy:"Confidentiality & research integrity:", privacyText:"Do not submit patient-identifiable or confidential data without authorization. If configured, order details may be sent to a restricted BioAIFlow administrator chat in Telegram for handling; a public channel receives only a limited non-identifying notice. Telegram is not a secure research-data workspace. Analyses must use real data and transparent methods; we do not fabricate data, manipulate results, or guarantee statistical significance or manuscript acceptance.",
    consent:"I agree to the processing of the information I submit for request assessment and follow-up, including disclosure of relevant order details to authorized administrators through a restricted Telegram chat if that notification is configured. I understand that submitting a request does not constitute acceptance or payment. *",
    submit:"Submit request & get tracking code", submitting:"Submitting request...", free:"Submitting a request is free. Scope, feasibility, timeline and cost will be shared for your approval after specialist review.",
    summaryTitle:"Request summary", groups:"Selected areas", services:"Selected services", outputs:"Deliverables", empty:"No service selected yet. Start with the catalogue.",
    next:"What happens next", step1:"Scientific review & feasibility", step2:"Scope, timeline & cost proposal", step3:"Your approval and project start", consult:"Need advice before placing an order?", consultText:"If you are unsure which analysis or method is appropriate, describe your research question and we will guide you during the assessment.", contact:"Contact BioAIFlow →", privacyLink:"Privacy policy",
    requiredChoices:"Select at least one area, one service and one deliverable.", consentError:"You must accept the privacy notice before submitting.", submitError:"The request could not be submitted. Please review the form.", networkError:"A server connection error occurred.", success:"Your request was submitted successfully.", tracking:"Tracking code:", track:"View request status", trackSave:"Save your private tracking link. This step only registers your request; no payment has been made.",
    count:"selected", results:"results", progress:"Request completion", domains:"Specialist areas", servicesCount:"available services", freeShort:"Submitting a request is free. Feasibility, timeline and cost are confirmed after review.",
    pharmaDepartment:"Requesting department *", departmentPlaceholder:"Select department", requesterRole:"Requester role", nda:"Non-disclosure agreement (NDA) status", procurement:"Procurement method", dataClassification:"Information classification", pharmaWarning:"Until a secure organizational workspace and legal agreement are in place, do not submit confidential files, patient data or proprietary company information through this form or a public link. Selecting an NDA status here does not sign an agreement or create a confidentiality obligation.",
    researchBadge:"RESEARCH & COMPUTATIONAL BIOLOGY", pharmaBadge:"PHARMACEUTICAL R&D · B2B SERVICES", validationBadge:"RESEARCH DESIGN · METHODS · VALIDATION",
    generalTitle:"From raw data to", generalAccent:"scientific discovery", pharmaTitle:"From drug R&D questions to", pharmaAccent:"evidence-based decisions", validationTitle:"From research question to", validationAccent:"validated output",
    generalIntro:"Specialist services in biostatistics, gene expression, bioinformatics, CRISPR, molecular docking and advanced omics analysis. Select the relevant area and submit your project details for expert assessment.",
    pharmaIntro:"Submit research and analytical service requests for pharmaceutical R&D, product development and competitive intelligence teams. Scope, feasibility, timeline and cost are confirmed after specialist review.",
    validationIntro:"Request study design, sample-size planning, statistical analysis plans, methodology review, data-quality assessment and scientific-output preparation. Scope and feasibility are determined after expert review.",
  }
} as const;


const groupDescriptions: Record<string,string> = {
  pharma:"Analytical support for R&D, evidence assessment, product development and competitive monitoring. Scope is reviewed before acceptance.",
  gene:"Molecular data analysis, from qPCR to next-generation sequencing.",
  crispr:"Computational design and analysis of genome-editing workflows.",
  docking:"From structure preparation to interaction and complex-stability analysis.",
  bioinformatics:"Pathway, network, sequence and systems-level analysis.",
  omics:"Integrating molecular layers to investigate mechanisms and biomarkers.",
  statistics:"From analysis planning to advanced modeling and publication-ready reporting.",
  lab:"Analysis of laboratory, cellular, animal and clinical research data.",
  design:"Select an appropriate study design and methodology before investing time and resources.",
  publication:"Transparent, documented and reproducible scientific outputs."
};
const serviceEnglish: Record<string,string> = {
  "ارزیابی شواهد علمی و اعتبارسنجی اهداف دارویی (Drug Target Assessment)":"Scientific evidence review and drug-target assessment",
  "تحلیل مکانیسم اثر دارو و مسیرهای مولکولی (MoA & Pathway Analysis)":"Mechanism-of-action and pathway analysis",
  "تحلیل داده‌های پیش‌بالینی و زیست‌نشانگرها":"Preclinical and biomarker data analysis",
  "تحلیل و تفسیر داده‌های مطالعات بالینی و کارآزمایی‌ها":"Clinical study and trial data interpretation",
  "مرور ساختاریافته شواهد و نقشه‌برداری مقالات حوزه درمانی":"Structured evidence review and therapeutic-area literature mapping",
  "تهیه گزارش رقابتی از محصولات و خطوط توسعه شرکت‌ها":"Competitive reports on products and company pipelines",
  "پایش تغییرات عمومی و اطلاعیه‌های رگولاتوری FDA و EMA":"Public FDA and EMA regulatory signal monitoring",
  "تحلیل فرصت‌های همکاری، لایسنس و توسعه مشترک":"Partnership, licensing and co-development opportunity analysis",
  "ارزیابی محاسباتی ترکیبات و اولویت‌بندی کاندیدهای پژوهشی":"Computational compound assessment and candidate prioritization",
  "طراحی برنامه تحلیل داده و Statistical Analysis Plan":"Statistical analysis plan development",
  "تهیه گزارش فنی و مدیریتی برای تصمیم‌گیری R&D":"Technical and management reports for R&D decisions",
  "آنالیز بیان ژن RT-qPCR (ΔCt، ΔΔCt، Pfaffl و کارایی پرایمر)":"RT-qPCR gene-expression analysis (ΔCt, ΔΔCt, Pfaffl, primer efficiency)",
  "طراحی و ارزیابی پرایمر، اختصاصیت و منحنی ذوب":"Primer design, specificity and melt-curve assessment",
  "تحلیل چندژنی، نرمال‌سازی و انتخاب ژن مرجع":"Multigene analysis, normalization and reference-gene selection",
  "RNA-seq: کنترل کیفیت، trimming، alignment و quantification":"RNA-seq quality control, trimming, alignment and quantification",
  "بیان افتراقی ژن‌ها با DESeq2، edgeR و limma":"Differential expression with DESeq2, edgeR and limma",
  "تحلیل میکرواری و داده‌های GEO":"Microarray and GEO data analysis",
  "تحلیل single-cell RNA-seq با Seurat و Scanpy":"Single-cell RNA-seq analysis with Seurat and Scanpy",
  "Spatial transcriptomics و تحلیل بیان مکانی":"Spatial transcriptomics and spatial expression analysis",
  "تحلیل واریانت، SNP، CNV و داده‌های VCF":"Variant, SNP, CNV and VCF analysis",
  "ژنومیکس مقایسه‌ای، annotation و enrichment":"Comparative genomics, annotation and enrichment",
  "تحلیل متیلاسیون DNA و اپی‌ژنتیک":"DNA methylation and epigenetics analysis",
  "شناسایی ژن‌های کاندید، امضاهای ژنی و biomarker":"Candidate genes, gene signatures and biomarker discovery",
  "طراحی gRNA برای CRISPR-Cas9 و Cas12":"gRNA design for CRISPR-Cas9 and Cas12",
  "ارزیابی on-target و پیش‌بینی off-target":"On-target assessment and off-target prediction",
  "مقایسه ابزارهای طراحی راهنمای RNA":"Guide-RNA design tool comparison",
  "طراحی CRISPRi، CRISPRa و base editing":"CRISPRi, CRISPRa and base-editing design",
  "تحلیل داده‌های amplicon sequencing و ویرایش ژن":"Amplicon-sequencing and gene-editing analysis",
  "اندازه‌گیری کارایی ویرایش و indel spectrum":"Editing efficiency and indel-spectrum analysis",
  "تحلیل داده‌های غربالگری CRISPR (pooled screens)":"CRISPR pooled-screen analysis",
  "اولویت‌بندی ژن‌های هدف و مسیرهای زیستی":"Target-gene and pathway prioritization",
  "طراحی محاسباتی آزمایش و کنترل‌های مناسب":"Computational experiment and control design",
  "Molecular docking پروتئین–لیگاند":"Protein–ligand molecular docking",
  "Protein–protein docking":"Protein–protein docking",
  "آماده‌سازی ساختار پروتئین و لیگاند":"Protein and ligand structure preparation",
  "شناسایی و تحلیل جایگاه فعال و binding pocket":"Active-site and binding-pocket analysis",
  "Virtual screening و غربالگری کتابخانه ترکیبات":"Virtual screening and compound-library screening",
  "تحلیل برهم‌کنش‌ها: پیوند هیدروژنی، آب‌گریز و π interactions":"Interaction analysis: hydrogen bonds, hydrophobic and π interactions",
  "Molecular dynamics با GROMACS و ابزارهای مرتبط":"Molecular dynamics with GROMACS and related tools",
  "تحلیل RMSD، RMSF، Radius of gyration و SASA":"RMSD, RMSF, radius of gyration and SASA analysis",
  "محاسبات انرژی اتصال MM/PBSA و MM/GBSA":"MM/PBSA and MM/GBSA binding-energy calculations",
  "مقایسه لیگاندها و رتبه‌بندی کاندیدها":"Ligand comparison and candidate ranking",
  "مدل‌سازی همولوژی و ارزیابی ساختار پروتئین":"Homology modeling and protein-structure assessment",
  "پیش‌بینی اثر جهش بر ساختار و عملکرد پروتئین":"Mutation impact prediction on protein structure and function",
  "تحلیل توالی DNA، RNA و پروتئین":"DNA, RNA and protein sequence analysis",
  "Sequence alignment و phylogenetic analysis":"Sequence alignment and phylogenetic analysis",
  "GO، KEGG، Reactome و GSEA":"GO, KEGG, Reactome and GSEA enrichment",
  "شبکه PPI، شبکه تنظیم ژن و Cytoscape":"PPI and gene-regulatory networks with Cytoscape",
  "WGCNA و شناسایی ماژول‌های هم‌بیان":"WGCNA and co-expression module discovery",
  "تحلیل مسیرهای سیگنالینگ و شبکه‌های زیستی":"Signaling pathway and biological network analysis",
  "میکروبیوم و متاژنومیکس":"Microbiome and metagenomics",
  "تحلیل داده‌های 16S rRNA و shotgun metagenomics":"16S rRNA and shotgun metagenomics analysis",
  "پیش‌بینی عملکرد پروتئین و annotation":"Protein function prediction and annotation",
  "تحلیل داده‌های عمومی NCBI، GEO، SRA و TCGA":"Public NCBI, GEO, SRA and TCGA data analysis",
  "ادغام داده‌های چندمنبعی و بازتحلیل داده‌های عمومی":"Multi-source integration and public-data reanalysis",
  "Transcriptomics و پروفایل بیان":"Transcriptomics and expression profiling",
  "Proteomics و phosphoproteomics":"Proteomics and phosphoproteomics",
  "Metabolomics و lipidomics":"Metabolomics and lipidomics",
  "Epigenomics و ChIP-seq":"Epigenomics and ChIP-seq",
  "ATAC-seq و تحلیل دسترسی کروماتین":"ATAC-seq and chromatin accessibility analysis",
  "تحلیل یکپارچه ژنومیکس–ترنسکریپتومیکس–پروتئومیکس":"Integrated genomics, transcriptomics and proteomics",
  "PCA، UMAP، t-SNE و خوشه‌بندی":"PCA, UMAP, t-SNE and clustering",
  "شناسایی biomarker و molecular signature":"Biomarker and molecular-signature discovery",
  "Pathway activity و network-based integration":"Pathway activity and network-based integration",
  "آمار توصیفی، پاک‌سازی داده و مدیریت داده‌های پرت":"Descriptive statistics, data cleaning and outlier handling",
  "بررسی نرمالیتی، همگنی و مفروضات مدل":"Normality, homogeneity and model-assumption checks",
  "آزمون‌های t، کای‌دو و آزمون‌های ناپارامتری":"t-tests, chi-square and non-parametric tests",
  "ANOVA، ANCOVA، MANOVA و post-hoc":"ANOVA, ANCOVA, MANOVA and post-hoc tests",
  "همبستگی و رگرسیون خطی، لجستیک و چندمتغیره":"Correlation, linear, logistic and multivariable regression",
  "مدل‌های آمیخته و repeated measures":"Mixed models and repeated-measures analysis",
  "تحلیل بقا: Kaplan–Meier، log-rank و Cox":"Survival analysis: Kaplan–Meier, log-rank and Cox",
  "ROC، AUC، حساسیت، ویژگی و اعتبارسنجی مدل":"ROC, AUC, sensitivity, specificity and model validation",
  "محاسبه حجم نمونه و توان آزمون":"Sample-size and statistical-power calculation",
  "متاآنالیز، forest plot، funnel plot و meta-regression":"Meta-analysis, forest/funnel plots and meta-regression",
  "ناهمگنی، publication bias و تحلیل حساسیت":"Heterogeneity, publication bias and sensitivity analysis",
  "پایایی، توافق ارزیابان و تحلیل پرسش‌نامه":"Reliability, inter-rater agreement and questionnaire analysis",
  "Machine learning و ارزیابی عملکرد مدل":"Machine learning and model-performance evaluation",
  "تحلیل ELISA و منحنی استاندارد":"ELISA and standard-curve analysis",
  "Western blot و densitometry":"Western blot and densitometry",
  "Flow cytometry و تحلیل جمعیت‌های سلولی":"Flow cytometry and cell-population analysis",
  "تحلیل تصاویر میکروسکوپی و immunofluorescence":"Microscopy and immunofluorescence image analysis",
  "تحلیل داده‌های viability، apoptosis و proliferation":"Viability, apoptosis and proliferation data analysis",
  "تحلیل داده‌های حیوانی، دوز–پاسخ و سمیت":"Animal-study, dose–response and toxicity analysis",
  "تحلیل داده‌های کارآزمایی بالینی و مطالعات مشاهده‌ای":"Clinical-trial and observational-study data analysis",
  "تحلیل داده‌های اپیدمیولوژیک و پرسش‌نامه‌ای":"Epidemiological and questionnaire data analysis",
  "طراحی و تحلیل آزمایش‌های چندعاملی":"Multifactorial experimental design and analysis",
  "طراحی مطالعه و تعریف primary/secondary outcomes":"Study design and primary/secondary outcome definition",
  "تعیین متغیرها، گروه‌ها و کنترل‌ها":"Variable, group and control definition",
  "محاسبه حجم نمونه و power analysis":"Sample-size calculation and power analysis",
  "تدوین Statistical Analysis Plan":"Statistical analysis plan development",
  "انتخاب آزمون آماری و مدل مناسب":"Statistical test and model selection",
  "بازبینی روش‌های آماری مقاله و پایان‌نامه":"Statistical-method review for manuscripts and theses",
  "بازتحلیل داده و پاسخ علمی به داوران":"Data reanalysis and scientific responses to reviewers",
  "ارزیابی کیفیت داده و reproducibility":"Data-quality and reproducibility assessment",
  "نمودارهای publication-ready و graphical results":"Publication-ready charts and graphical results",
  "جداول اصلی و supplementary tables":"Main and supplementary tables",
  "شکل‌های مسیر زیستی و شبکه مولکولی":"Biological pathway and molecular network figures",
  "گزارش روش‌شناسی و نتایج فارسی یا انگلیسی":"Persian or English methodology and results reports",
  "تفسیر علمی نتایج همراه با محدودیت‌ها":"Scientific interpretation with limitations",
  "کد و نوت‌بوک قابل بازتولید R / Python":"Reproducible R / Python code and notebooks",
  "مستندسازی pipeline و پارامترهای تحلیل":"Pipeline and analysis-parameter documentation",
  "فایل داده پاک‌سازی‌شده":"Cleaned data file",
  "جداول کامل و خروجی آماری":"Complete tables and statistical outputs",
  "نمودارها و شکل‌های باکیفیت انتشار":"Publication-quality charts and figures",
  "گزارش روش و نتایج فارسی":"Persian methods and results report",
  "گزارش روش و نتایج انگلیسی":"English methods and results report",
  "کد یا نوت‌بوک بازتولیدپذیر":"Reproducible code or notebook",
  "تفسیر علمی نتایج":"Scientific interpretation",
  "فایل‌های Supplementary":"Supplementary files",
  "فایل‌های ساختاری و خروجی نرم‌افزار":"Structure files and software outputs"
};

const initialForm = {full_name:"",email:"",phone:"",institution:"",project_title:"",discipline:"",project_summary:"",data_type:"",sample_size:"",methods_software:"",deadline:"flexible",budget_range:"to_be_discussed",target_journal:"",file_link:"",additional_notes:"",consent:false,website:""};

export default function ResearchOrdersPage() {
  const pathname = usePathname();
  const isEnglish = !pathname.startsWith("/fa");
  const locale = isEnglish ? "en" : "fa";
  const t = orderCopy[locale];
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

  function field(key:keyof typeof form,value:string|boolean){setForm(old=>({...old,[key]:value}));}
  function pharmaField(key:keyof typeof initialPharmaDetails,value:string){setPharmaDetails(old=>({...old,[key]:value}));}
  function toggleService(groupId:string,item:string){
    const next = services.includes(item) ? services.filter(x=>x!==item) : [...services,item];
    setServices(next);
    setSelectedGroups(groups.filter(g=>g.items.some(x=>next.includes(x))).map(g=>g.id));
  }
  function toggleDeliverable(item:string){setSelectedDeliverables(old=>old.includes(item)?old.filter(x=>x!==item):[...old,item]);}
  function toggleGroup(id:string){setOpenGroups(old=>old.includes(id)?old.filter(x=>x!==id):[...old,id]);}
  const visibleGroups = useMemo(()=>groups.map(g=>({...g,items:g.items.filter(item=>(g.title+" "+g.en+" "+item+" "+(serviceEnglish[item]||"")).toLowerCase().includes(search.toLowerCase()))})).filter(g=>!search||g.items.length||g.title.toLowerCase().includes(search.toLowerCase())||g.en.toLowerCase().includes(search.toLowerCase())),[search,isEnglish]);
  const displayService = (item:string) => isEnglish ? serviceEnglish[item] || item : item;
  const progress = (Number(!!form.full_name)+Number(!!form.email)+Number(!!form.project_title)+Number(form.project_summary.length>=30)+Number(services.length>0)+Number(selectedDeliverables.length>0))/6*100;

  function buildPharmaNotes() {
    if (!isPharmaRequest) return form.additional_notes;
    const labels = isEnglish ? {
      heading: "Additional organizational request details:",
      department: "Requesting department",
      role: "Requester role",
      nda: "NDA status",
      procurement: "Procurement method",
      classification: "Data classification",
      unspecified: "Not specified",
      departments: { rnd: "Research & Development (R&D)", medical: "Medical Affairs", regulatory: "Regulatory Affairs", qa: "Quality Assurance (QA)", qc: "Quality Control (QC)", cmc: "CMC / Manufacturing", bd: "Business Development & Partnerships", procurement: "Procurement", other: "Other" },
      ndaValues: { not_discussed: "Not discussed yet", required_before_details: "Required before sharing details", already_signed: "Already signed", not_required: "Not required" },
      procurementValues: { to_be_discussed: "To be determined after review", purchase_order: "Purchase order (PO)", contract: "Corporate contract", direct_invoice: "Direct invoice" },
      classifications: { public_or_non_sensitive: "Public or non-sensitive", internal_non_sensitive: "Internal, non-confidential", confidential_pending_nda: "Confidential; only after NDA and secure-channel approval" },
    } : {
      heading: "اطلاعات تکمیلی درخواست سازمانی:",
      department: "واحد درخواست‌کننده",
      role: "سمت متقاضی",
      nda: "وضعیت NDA",
      procurement: "روش خرید/تأمین",
      classification: "طبقه‌بندی اطلاعات",
      unspecified: "اعلام نشده",
      departments: { rnd: "تحقیق‌وتوسعه (R&D)", medical: "امور پزشکی (Medical Affairs)", regulatory: "رگولاتوری", qa: "تضمین کیفیت (QA)", qc: "کنترل کیفیت (QC)", cmc: "توسعه و تولید (CMC)", bd: "توسعه کسب‌وکار و مشارکت‌ها", procurement: "تدارکات و خرید", other: "سایر واحدها" },
      ndaValues: { not_discussed: "هنوز مطرح نشده", required_before_details: "پیش از تبادل جزئیات لازم است", already_signed: "قبلاً امضا شده است", not_required: "نیازی نیست" },
      procurementValues: { to_be_discussed: "پس از بررسی مشخص می‌شود", purchase_order: "سفارش خرید (PO)", contract: "قرارداد سازمانی", direct_invoice: "فاکتور مستقیم" },
      classifications: { public_or_non_sensitive: "اطلاعات عمومی یا غیرحساس", internal_non_sensitive: "اطلاعات داخلیِ غیرمحرمانه", confidential_pending_nda: "اطلاعات محرمانه؛ فقط پس از NDA و تأیید مسیر امن" },
    };
    const lookup = (values: Record<string, string>, key: string) => values[key] || key || labels.unspecified;
    return [
      labels.heading,
      `${labels.department}: ${lookup(labels.departments, pharmaDetails.department)}`,
      `${labels.role}: ${pharmaDetails.requester_role || labels.unspecified}`,
      `${labels.nda}: ${lookup(labels.ndaValues, pharmaDetails.nda_status)}`,
      `${labels.procurement}: ${lookup(labels.procurementValues, pharmaDetails.procurement_mode)}`,
      `${labels.classification}: ${lookup(labels.classifications, pharmaDetails.data_classification)}`,
      (form.additional_notes || "").slice(0, 1800),
    ].filter(Boolean).join("\n").slice(0, 3000);
  }

  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();setResult(null);
    if(!selectedGroups.length||!services.length||!selectedDeliverables.length){setResult({error:t.requiredChoices});return;}
    if(!form.consent){setResult({error:t.consentError});return;}
    setLoading(true);
    try{
      const response=await fetch(API+"/orders",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...form,additional_notes:buildPharmaNotes(),service_groups:selectedGroups,services,deliverables:selectedDeliverables})});
      const data=await response.json().catch(()=>({}));
      if(!response.ok){
        const detail=data?.detail;
        let message: string = t.submitError;
        if(typeof detail==="string" && detail.trim() && !isEnglish) message=detail;
        else if(Array.isArray(detail)){
          const items=detail.map((item: unknown)=>{
            const issue = item && typeof item === "object" ? item as Record<string, unknown> : {};
            const location=Array.isArray(issue.loc)?issue.loc.filter((part):part is string=>typeof part==="string"&&part!=="body").join(" ← "):"";
            const description=typeof issue.msg==="string"?issue.msg:typeof issue.message==="string"?issue.message:"";
            return [location,description].filter(Boolean).join(": ");
          }).filter(Boolean);
          if(items.length && !isEnglish) message=items.join("؛ ");
        }else if(detail && typeof detail==="object"){
          if(!isEnglish){if(typeof detail.message==="string") message=detail.message;
          else if(typeof detail.msg==="string") message=detail.msg;
          else if(typeof detail.error==="string") message=detail.error;
          else if(typeof detail.detail==="string") message=detail.detail;}
        }
        throw new Error(message);
      }
      setResult({code:data.order_code||(isEnglish?"Submitted":"ثبت شد"),trackUrl:typeof data.tracking_token==="string"?`${isEnglish?"/orders/track":"/fa/orders/track"}#token=${encodeURIComponent(data.tracking_token)}`:undefined});
      setForm(initialForm);setPharmaDetails(initialPharmaDetails);setSelectedGroups([]);setServices([]);setSelectedDeliverables([]);
      window.scrollTo({top:0,behavior:"smooth"});
    }catch(err){const message=err instanceof Error?err.message:"";const untranslatedEnglishError=!isEnglish&&/[A-Za-z]/.test(message)&&!/[\u0600-\u06FF]/.test(message);setResult({error:!message||untranslatedEnglishError?t.networkError:message});}
    finally{setLoading(false);}
  }

  return <main lang={isEnglish?"en":"fa"} dir={isEnglish?"ltr":"rtl"} className="min-h-screen overflow-hidden bg-[#f5f8f8] text-slate-900">
    <div className="pointer-events-none fixed inset-0 -z-0 opacity-60" style={{backgroundImage:"radial-gradient(#cbd5e1 0.7px, transparent 0.7px)",backgroundSize:"22px 22px"}}/>
    <div className="relative mx-auto max-w-[1320px] px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <nav className="flex items-center justify-between gap-4">
        <Link href={isEnglish?"/":"/fa"} className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-slate-950 text-sm font-black text-teal-300 shadow-lg">B.</span><span><b className="block text-sm tracking-tight">BioAIFlow</b><span className="text-[11px] text-slate-500">{isEnglish?"Research services":"خدمات پژوهشی"}</span></span></Link>
        <div className="flex items-center gap-2"><Link href={isEnglish?"/fa/orders"+(isPharmaRequest?"?sector=pharma":isResearchValidationRequest?"?sector=research-validation":""):"/orders"+(isPharmaRequest?"?sector=pharma":isResearchValidationRequest?"?sector=research-validation":"")} className="rounded-full border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:border-teal-300 hover:text-teal-800">{isEnglish?"فارسی":"English"}</Link><Link href={isEnglish?"/":"/fa"} className="rounded-full border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:border-teal-300 hover:text-teal-800">{t.home}</Link></div>
      </nav>

      <header className="relative mt-7 overflow-hidden rounded-[2rem] bg-[#101d2b] px-6 py-9 text-white shadow-2xl shadow-slate-900/10 sm:px-10 sm:py-12 lg:px-14">
        <div className="absolute -left-24 -top-28 h-80 w-80 rounded-full bg-teal-400/20 blur-3xl"/>
        <div className="absolute -bottom-40 right-1/3 h-80 w-80 rounded-full bg-cyan-500/10 blur-3xl"/>
        <div className="relative grid gap-9 lg:grid-cols-[1.35fr_.65fr] lg:items-end">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-300/25 bg-teal-300/10 px-3 py-2 text-[10px] font-extrabold tracking-[.18em] text-teal-200"><span className="h-1.5 w-1.5 rounded-full bg-teal-300"/> {isPharmaRequest?t.pharmaBadge:isResearchValidationRequest?t.validationBadge:t.researchBadge}</span>
            <h1 className="mt-5 max-w-3xl text-3xl font-black leading-[1.5] sm:text-5xl">{isPharmaRequest?<>{t.pharmaTitle} <span className="text-teal-300">{t.pharmaAccent}</span></>:isResearchValidationRequest?<>{t.validationTitle} <span className="text-teal-300">{t.validationAccent}</span></>:<>{t.generalTitle} <span className="text-teal-300">{t.generalAccent}</span></>}</h1>
            <p className="mt-4 max-w-2xl text-sm leading-8 text-slate-300 sm:text-base">{isPharmaRequest?t.pharmaIntro:isResearchValidationRequest?t.validationIntro:t.generalIntro}</p>
            <div className="mt-7 flex flex-wrap gap-2 text-[11px] font-semibold text-slate-300">{(isPharmaRequest?(isEnglish?["Drug target assessment","MoA analysis","Clinical evidence","Regulatory monitoring","Competitive intelligence"]:["ارزیابی اهداف دارویی","تحلیل مکانیسم اثر","شواهد بالینی","پایش رگولاتوری","هوشمندی رقابتی"]):isResearchValidationRequest?(isEnglish?["Study design","Sample size","Biostatistics","Method validation","Reproducibility","Publication readiness"]:["طراحی مطالعه","حجم نمونه","آمار زیستی","اعتبارسنجی روش","تکرارپذیری","آمادگی انتشار"]):(isEnglish?["Biostatistics","Gene expression","CRISPR","Molecular docking","Multi-omics","RNA-seq"]:["آمار زیستی","بیان ژن","CRISPR","داکینگ مولکولی","چنداُمیکس","RNA-seq"])).map(x=><span key={x} dir={isEnglish?"ltr":"rtl"} className="rounded-full border border-white/10 bg-white/5 px-3 py-2">{x}</span>)}</div>
          </div>
          <div className="rounded-3xl border border-white/10 bg-white/[.06] p-5 backdrop-blur">
            <div className="flex items-center justify-between text-xs"><span className="font-bold text-slate-200">{t.progress}</span><b className="text-teal-300">{Math.round(progress)}{isEnglish?"%":"٪"}</b></div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-l from-teal-300 to-cyan-300 transition-all" style={{width:progress+"%"}}/></div>
            <div className="mt-5 grid grid-cols-2 gap-3 text-center"><div className="rounded-2xl bg-black/15 p-3"><b className="block text-2xl">{groups.length}</b><span className="mt-1 block text-[10px] text-slate-400">{t.domains}</span></div><div className="rounded-2xl bg-black/15 p-3"><b className="block text-2xl">{groups.reduce((n,g)=>n+g.items.length,0)}+</b><span className="mt-1 block text-[10px] text-slate-400">{t.servicesCount}</span></div></div>
            <p className="mt-4 text-[11px] leading-6 text-slate-400">{t.freeShort}</p>
          </div>
        </div>
      </header>

      {result?.code&&<div role="status" className="mt-6 rounded-3xl border border-teal-200 bg-teal-50 p-6 text-teal-950"><b className="text-lg">{t.success}</b><p className="mt-2 text-sm">{t.tracking} <b dir="ltr">{result.code}</b></p>{result.trackUrl&&<Link href={result.trackUrl} className="mt-4 inline-flex rounded-xl bg-teal-800 px-5 py-3 text-sm font-bold text-white">{t.track}</Link>}<p className="mt-2 text-xs">{t.trackSave}</p></div>}
      {result?.error&&<div role="alert" className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{result.error}</div>}

      <div className="mt-8 grid gap-7 lg:grid-cols-[minmax(0,1fr)_320px]">
        <form onSubmit={submit} className="min-w-0 space-y-6">
          <nav aria-label={isEnglish?"Order steps":"مراحل ثبت سفارش"} className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:grid-cols-4">
            {["#services","#project","#deliverables","#review"].map((href,i)=>{const n=String(i+1).padStart(2,"0");const title=t.stages[i];return <a key={href} href={href} className="flex items-center gap-2 rounded-xl px-3 py-3 text-xs font-bold text-slate-600 transition hover:bg-teal-50 hover:text-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-500"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-slate-100 text-[10px] font-black text-teal-800">{n}</span><span>{title}</span></a>})}
          </nav>
          <section id="services" className="scroll-mt-24 rounded-[1.75rem] border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
            <div className="flex flex-wrap items-end justify-between gap-3"><div><span className="text-[10px] font-black tracking-[.18em] text-teal-700">{isEnglish?"01 / SELECT SERVICES":"۰۱ / انتخاب خدمات"}</span><h2 className="mt-2 text-2xl font-black">{t.title}</h2><p className="mt-2 text-xs leading-6 text-slate-500">{isEnglish?"Expand a category, select services or search for an analysis.":"دسته‌ها را باز کن، خدمت‌ها را انتخاب کن یا نام تحلیل را جست‌وجو کن."}</p></div><span className="rounded-full bg-teal-50 px-3 py-2 text-xs font-extrabold text-teal-800">{services.length} {t.count}</span></div>
            <div className="relative mt-5"><input aria-label={t.search} value={search} onChange={e=>setSearch(e.target.value)} placeholder={t.searchPlaceholder} className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-12 py-4 text-sm outline-none transition focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10"/><span className="absolute right-4 top-1/2 -translate-y-1/2 text-lg text-slate-400">⌕</span><span className="absolute left-4 top-1/2 -translate-y-1/2 text-[10px] text-slate-400">{visibleGroups.reduce((n,g)=>n+g.items.length,0)} {t.results}</span></div>
            <div className="mt-5 space-y-3">
              {visibleGroups.map((g)=>{const chosen=services.filter(x=>g.items.includes(x));const expanded=!!search||openGroups.includes(g.id)||(isPharmaRequest&&g.id==="pharma")||(isResearchValidationRequest&&["design","statistics","publication"].includes(g.id));return <article key={g.id} className={"overflow-hidden rounded-2xl border transition "+(chosen.length?"border-teal-300 bg-teal-50/30":"border-slate-200 bg-white hover:border-slate-300")}>
                <button type="button" onClick={()=>toggleGroup(g.id)} aria-expanded={expanded} className={"flex w-full items-center gap-4 p-4 sm:p-5 "+(isEnglish?"text-left":"text-right")}>
                  <span className={"grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-xs font-black "+(chosen.length?"bg-teal-700 text-white":"bg-slate-100 text-slate-500")}>{g.icon}</span>
                  <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-2"><b className="text-sm sm:text-base">{isEnglish?g.en:g.title}</b>{g.featured&&<i className="rounded-full bg-amber-50 px-2 py-1 text-[9px] not-italic font-bold text-amber-700">{isEnglish?"Featured":"پرکاربرد"}</i>}</span><span dir="ltr" className={"mt-1 block text-[9px] font-bold tracking-[.12em] text-slate-400 "+(isEnglish?"text-left":"text-right")}>{g.en}</span><span className="mt-1 block text-[11px] leading-5 text-slate-500">{isEnglish?groupDescriptions[g.id]||g.desc:g.desc}</span></span>
                  <span className="flex shrink-0 flex-col items-center gap-1"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600">{chosen.length}/{g.items.length}</span><span className={"text-lg text-slate-400 transition "+(expanded?"rotate-180":"")}>⌄</span></span>
                </button>
                {expanded&&<div className="border-t border-slate-100 px-4 pb-4 pt-2 sm:px-5"><div className="grid gap-2 sm:grid-cols-2">{g.items.map(item=><label key={item} className={"flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-xs leading-6 transition "+(services.includes(item)?"border-teal-300 bg-teal-50 text-teal-950":"border-slate-100 bg-slate-50/70 text-slate-700 hover:border-slate-300 hover:bg-white")}><input type="checkbox" checked={services.includes(item)} onChange={()=>toggleService(g.id,item)} className="mt-1 h-4 w-4 shrink-0 accent-teal-700"/><span>{isEnglish?serviceEnglish[item]||item:item}</span></label>)}</div></div>}
              </article>})}
              {!visibleGroups.length&&<div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">{t.noResults}</div>}
            </div>
            {services.length>0&&<div className="mt-5 rounded-2xl bg-slate-950 p-4 text-white"><div className="flex items-center justify-between"><b className="text-sm">{t.selected}</b><button type="button" onClick={()=>{setServices([]);setSelectedGroups([])}} className="text-[10px] font-bold text-teal-300 hover:text-white">{t.clear}</button></div><div className="mt-3 flex flex-wrap gap-2">{services.map(x=><button type="button" key={x} onClick={()=>{const next=services.filter(y=>y!==x);setServices(next);setSelectedGroups(groups.filter(g=>g.items.some(item=>next.includes(item))).map(g=>g.id));}} className="rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-[10px] text-slate-200 hover:border-rose-300 hover:text-rose-200">{displayService(x)} ×</button>)}</div></div>}
          </section>

          <section id="project" className="scroll-mt-24 rounded-[1.75rem] border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
            <span className="text-[10px] font-black tracking-[.18em] text-teal-700">{isEnglish?"02 / PROJECT BRIEF":"۰۲ / مشخصات پروژه"}</span><h2 className="mt-2 text-2xl font-black">{t.project}</h2><p className="mt-2 text-xs leading-6 text-slate-500">{t.projectIntro}</p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className={labelClass}>{t.name}<input required minLength={2} maxLength={120} className={inputClass} value={form.full_name} onChange={e=>field("full_name",e.target.value)} placeholder={t.namePlaceholder}/></label>
              <label className={labelClass}>{t.email}<input required type="email" maxLength={254} className={inputClass} value={form.email} onChange={e=>field("email",e.target.value)} placeholder="name@example.com" dir="ltr"/></label>
              <label className={labelClass}>{t.phone}<input maxLength={40} className={inputClass} value={form.phone} onChange={e=>field("phone",e.target.value)} placeholder={t.phonePlaceholder}/></label>
              <label className={labelClass}>{isPharmaRequest?t.pharmaOrg:t.organization}<input required={isPharmaRequest} maxLength={180} className={inputClass} value={form.institution} onChange={e=>field("institution",e.target.value)} placeholder={isPharmaRequest?t.pharmaInstitutionPlaceholder:t.institutionPlaceholder}/></label>
              <label className={labelClass}>{t.titleField}<input required minLength={3} maxLength={220} className={inputClass} value={form.project_title} onChange={e=>field("project_title",e.target.value)} placeholder={t.projectPlaceholder}/></label>
              <label className={labelClass}>{isPharmaRequest?t.pharmaField:t.field}<input maxLength={120} className={inputClass} value={form.discipline} onChange={e=>field("discipline",e.target.value)} placeholder={isEnglish?(isPharmaRequest?"e.g. pharmacology, biomarkers, genomics":"e.g. genetics, pharmacy, medicine"):(isPharmaRequest?"مثلاً فارماکولوژی، زیست‌نشانگرها، ژنومیکس":"مثلاً ژنتیک، داروسازی، پزشکی")}/></label>
              {isPharmaRequest&&<>
                <label className={labelClass}>{t.pharmaDepartment}<select required className={inputClass} value={pharmaDetails.department} onChange={e=>pharmaField("department",e.target.value)}><option value="">{t.departmentPlaceholder}</option>{[["rnd",isEnglish?"Research & Development (R&D)":"تحقیق‌وتوسعه (R&D)"],["medical",isEnglish?"Medical Affairs":"امور پزشکی (Medical Affairs)"],["regulatory",isEnglish?"Regulatory Affairs":"رگولاتوری"],["qa",isEnglish?"Quality Assurance (QA)":"تضمین کیفیت (QA)"],["qc",isEnglish?"Quality Control (QC)":"کنترل کیفیت (QC)"],["cmc",isEnglish?"CMC / Manufacturing":"توسعه و تولید (CMC)"],["bd",isEnglish?"Business Development & Partnerships":"توسعه کسب‌وکار و مشارکت‌ها"],["procurement",isEnglish?"Procurement":"تدارکات و خرید"],["other",isEnglish?"Other":"سایر واحدها"]].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
                <label className={labelClass}>{t.requesterRole}<input maxLength={120} className={inputClass} value={pharmaDetails.requester_role} onChange={e=>pharmaField("requester_role",e.target.value)} placeholder={isEnglish?"e.g. Project Manager, R&D Specialist":"مثلاً مدیر پروژه، کارشناس R&D"}/></label>
                <label className={labelClass}>{t.nda}<select className={inputClass} value={pharmaDetails.nda_status} onChange={e=>pharmaField("nda_status",e.target.value)}><option value="not_discussed">{isEnglish?"Not discussed yet":"هنوز مطرح نشده"}</option><option value="required_before_details">{isEnglish?"Required before sharing details":"پیش از تبادل جزئیات لازم است"}</option><option value="already_signed">{isEnglish?"Already signed":"قبلاً امضا شده است"}</option><option value="not_required">{isEnglish?"Not required":"نیازی نیست"}</option></select></label>
                <label className={labelClass}>{t.procurement}<select className={inputClass} value={pharmaDetails.procurement_mode} onChange={e=>pharmaField("procurement_mode",e.target.value)}><option value="to_be_discussed">{isEnglish?"To be determined after review":"پس از بررسی مشخص می‌شود"}</option><option value="purchase_order">{isEnglish?"Purchase order (PO)":"سفارش خرید (PO)"}</option><option value="contract">{isEnglish?"Corporate contract":"قرارداد سازمانی"}</option><option value="direct_invoice">{isEnglish?"Direct invoice":"فاکتور مستقیم"}</option></select></label>
                <label className={labelClass+" sm:col-span-2"}>{t.dataClassification}<select className={inputClass} value={pharmaDetails.data_classification} onChange={e=>pharmaField("data_classification",e.target.value)}><option value="public_or_non_sensitive">{isEnglish?"Public or non-sensitive":"اطلاعات عمومی یا غیرحساس"}</option><option value="internal_non_sensitive">{isEnglish?"Internal, non-confidential":"اطلاعات داخلیِ غیرمحرمانه"}</option><option value="confidential_pending_nda">{isEnglish?"Confidential; only after NDA and secure-channel approval":"اطلاعات محرمانه؛ فقط پس از NDA و تأیید مسیر امن"}</option></select></label>
                <p className="sm:col-span-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-6 text-amber-900">{t.pharmaWarning}</p>
              </>}
              <label className={labelClass}>{t.dataType}<select className={inputClass} value={form.data_type} onChange={e=>field("data_type",e.target.value)}><option value="">{t.chooseData}</option>{["Excel / CSV","SPSS / SAV","R / RDS","FASTQ / FASTA","Counts / TPM / FPKM","VCF / BAM / CRAM","H5AD / Seurat","PDB / SDF / MOL2","تصاویر آزمایشگاهی","هنوز داده آماده نیست","سایر"].map(x=><option key={x} value={x}>{isEnglish?({"تصاویر آزمایشگاهی":"Laboratory images","هنوز داده آماده نیست":"Data not yet available","سایر":"Other"}[x]||x):x}</option>)}</select></label>
              <label className={labelClass}>{t.sampleSize}<input maxLength={100} className={inputClass} value={form.sample_size} onChange={e=>field("sample_size",e.target.value)} placeholder={isEnglish?"e.g. 60 samples, 3 groups, 2 time points":"مثلاً ۶۰ نمونه، ۳ گروه، ۲ زمان"}/></label>
              <label className={labelClass}>{t.targetJournal}<input maxLength={180} className={inputClass} value={form.target_journal} onChange={e=>field("target_journal",e.target.value)} placeholder={t.optional}/></label>
              <label className={labelClass}>{t.methods}<input maxLength={1500} className={inputClass} value={form.methods_software} onChange={e=>field("methods_software",e.target.value)} placeholder={isEnglish?"e.g. R, GraphPad, DESeq2, GROMACS":"مثلاً R، GraphPad، DESeq2، GROMACS"}/></label>
            </div>
            <label className={labelClass+" mt-5"}>{t.summary}<textarea required minLength={30} maxLength={6000} rows={5} className={inputClass+" resize-y"} value={form.project_summary} onChange={e=>field("project_summary",e.target.value)} placeholder={t.summaryPlaceholder}/></label>
            <label className={labelClass+" mt-5"}>{t.fileLink}<input type="url" maxLength={1000} className={inputClass} value={form.file_link} onChange={e=>field("file_link",e.target.value)} placeholder="https://..." dir="ltr"/><span className="mt-2 block text-[10px] font-normal leading-6 text-slate-500">{t.fileHint}</span></label>
          </section>

          <section id="deliverables" className="scroll-mt-24 rounded-[1.75rem] border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
            <span className="text-[10px] font-black tracking-[.18em] text-teal-700">{isEnglish?"03 / DELIVERABLES":"۰۳ / خروجی‌ها"}</span><h2 className="mt-2 text-2xl font-black">{t.deliverables}</h2><p className="mt-2 text-xs text-slate-500">{t.deliverablesIntro}</p>
            <div className="mt-5 grid gap-2 sm:grid-cols-2">{deliverables.map(item=><label key={item} className={"flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-xs transition "+(selectedDeliverables.includes(item)?"border-teal-300 bg-teal-50":"border-slate-200 hover:border-slate-300")}><input type="checkbox" checked={selectedDeliverables.includes(item)} onChange={()=>toggleDeliverable(item)} className="h-4 w-4 accent-teal-700"/>{displayService(item)}</label>)}</div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className={labelClass}>{t.deadline}<select className={inputClass} value={form.deadline} onChange={e=>field("deadline",e.target.value)}><option value="flexible">{isEnglish?"Flexible / negotiable":"شناور / قابل مذاکره"}</option><option value="1_week">{isEnglish?"Within one week":"حداکثر یک هفته"}</option><option value="2_weeks">{isEnglish?"Within two weeks":"حداکثر دو هفته"}</option><option value="1_month">{isEnglish?"Within one month":"حداکثر یک ماه"}</option><option value="urgent">{isEnglish?"Urgent; subject to review":"فوری؛ نیازمند بررسی"}</option></select></label>
              <label className={labelClass}>{t.budget}<select className={inputClass} value={form.budget_range} onChange={e=>field("budget_range",e.target.value)}><option value="to_be_discussed">{isEnglish?"To be discussed after review":"پس از بررسی اعلام شود"}</option><option value="under_5m">{isEnglish?"Under 5 million Toman":"کمتر از ۵ میلیون تومان"}</option><option value="5m_15m">{isEnglish?"5–15 million Toman":"۵ تا ۱۵ میلیون تومان"}</option><option value="15m_40m">{isEnglish?"15–40 million Toman":"۱۵ تا ۴۰ میلیون تومان"}</option><option value="over_40m">{isEnglish?"Over 40 million Toman":"بیش از ۴۰ میلیون تومان"}</option></select></label>
            </div>
            <label className={labelClass+" mt-5"}>{t.notes}<textarea rows={3} maxLength={3000} className={inputClass+" resize-y"} value={form.additional_notes} onChange={e=>field("additional_notes",e.target.value)} placeholder={t.notesPlaceholder}/></label>
          </section>

          <section id="review" className="scroll-mt-24 rounded-[1.75rem] border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
            <span className="text-[10px] font-black tracking-[.18em] text-teal-700">{isEnglish?"04 / REVIEW & SUBMIT":"۰۴ / بازبینی و ثبت"}</span><h2 className="mt-2 text-2xl font-black">{t.review}</h2>
            <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-7 text-amber-950"><b>{t.privacy}</b> {t.privacyText}</div>
            <label className="mt-5 flex cursor-pointer items-start gap-3 text-xs leading-7 text-slate-600"><input type="checkbox" checked={form.consent} onChange={e=>field("consent",e.target.checked)} className="mt-2 h-4 w-4 accent-teal-700"/><span>{t.consent}</span></label>
            <div className="hidden" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={form.website} onChange={e=>field("website",e.target.value)}/></label></div>
            {result?.error&&<p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{result.error}</p>}
            <button type="submit" disabled={loading} className="mt-6 flex w-full items-center justify-center gap-3 rounded-2xl bg-teal-700 px-6 py-4 text-sm font-black text-white shadow-xl shadow-teal-900/15 transition hover:-translate-y-0.5 hover:bg-teal-800 disabled:cursor-wait disabled:opacity-60 sm:w-auto">{loading?t.submitting:t.submit}<span aria-hidden="true">←</span></button>
            <p className="mt-4 text-[10px] leading-6 text-slate-400">{t.free}</p>
          </section>
        </form>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <div className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm">
            <span className="text-[10px] font-black tracking-[.16em] text-teal-700">{isEnglish?"YOUR REQUEST":"خلاصه درخواست"}</span><h3 className="mt-2 text-lg font-black">{t.summaryTitle}</h3>
            <div className="mt-5 flex items-center justify-between text-xs"><span className="text-slate-500">{t.groups}</span><b>{selectedGroups.length}</b></div>
            <div className="mt-2 flex items-center justify-between text-xs"><span className="text-slate-500">{t.services}</span><b className="text-teal-700">{services.length}</b></div>
            <div className="mt-2 flex items-center justify-between text-xs"><span className="text-slate-500">{t.outputs}</span><b>{selectedDeliverables.length}</b></div>
            <div className="my-4 h-px bg-slate-100"/>
            {services.length? <div className="max-h-64 space-y-2 overflow-auto">{services.map(x=><div key={x} className="flex gap-2 text-[10px] leading-5 text-slate-600"><span className="text-teal-600">✓</span><span>{displayService(x)}</span></div>)}</div>:<p className="rounded-xl bg-slate-50 p-3 text-[11px] leading-6 text-slate-400">{t.empty}</p>}
            {selectedDeliverables.length>0&&<div className="mb-4"><b className="text-xs">{isEnglish?"Selected deliverables":"خروجی‌های انتخاب‌شده"}</b><div className="mt-2 flex flex-wrap gap-1.5">{selectedDeliverables.map(x=><span key={x} className="rounded-lg bg-indigo-50 px-2 py-1 text-[9px] text-indigo-900">{displayService(x)}</span>)}</div></div>}
            <div className="my-4 h-px bg-slate-100"/>
            <div className="rounded-2xl bg-slate-950 p-4 text-white"><b className="text-xs">{t.next}</b><ol className="mt-3 space-y-3 text-[10px] leading-5 text-slate-300"><li><span className="ml-2 text-teal-300">01</span>{t.step1}</li><li><span className="ml-2 text-teal-300">02</span>{t.step2}</li><li><span className="ml-2 text-teal-300">03</span>{t.step3}</li></ol></div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5"><b className="text-xs">{t.consult}</b><p className="mt-2 text-[11px] leading-6 text-slate-500">{t.consultText}</p><Link href={isEnglish?"/about":"/fa/about"} className="mt-3 inline-flex text-xs font-bold text-teal-700 hover:underline">{t.contact}</Link></div>
        </aside>
      </div>
      <footer className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-6 text-[10px] text-slate-400"><span>{isEnglish?"BioAIFlow · Research & Computational Biology":"BioAIFlow · پژوهش و زیست‌شناسی محاسباتی"}</span><Link href={isEnglish?"/privacy":"/fa/privacy"} className="font-bold text-teal-800 underline">{t.privacyLink}</Link></footer>
    </div>
  </main>;
}
