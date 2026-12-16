"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";

import ClinicalStudyDetail from "./ClinicalStudyDetail";
import TargetStructureSearch from "./TargetStructureSearch";
import PharmaResearchNote from "./PharmaResearchNote";
import KnowledgeGraphPanel from "./KnowledgeGraphPanel";
import PharmaPartnerPortal from "./PharmaPartnerPortal";
import PharmaResearchCopilot from "./PharmaResearchCopilot";

const PharmaDashboard = dynamic(() => import("./PharmaDashboard"), { ssr: false });
const PharmaStructureViewer = dynamic(() => import("./PharmaStructureViewer"), { ssr: false });
const PharmaDockingPanel = dynamic(() => import("./PharmaDockingPanel"), { ssr: false });
const PharmaVaccinePanel = dynamic(() => import("./PharmaVaccinePanel"), { ssr: false });
const PharmaWorkspacePanel = dynamic(() => import("./PharmaWorkspacePanel"), { ssr: false });
const DrugResearchPanel = dynamic(() => import("./DrugResearchPanel"), { ssr: false });
const PharmaCompoundProfile = dynamic(() => import("./PharmaCompoundProfile"), { ssr: false });
const DrugDesignStudio = dynamic(() => import("./DrugDesignStudio"), { ssr: false });
const PharmaEvidencePanel = dynamic(() => import("./PharmaEvidencePanel"), { ssr: false });
const PharmaComparePanel = dynamic(() => import("./PharmaComparePanel"), { ssr: false });
const PharmaCompetitorLandscape = dynamic(() => import("./PharmaCompetitorLandscape"), { ssr: false });
const PharmaCompanyPipeline = dynamic(() => import("./PharmaCompanyPipeline"), { ssr: false });
const PharmaCompanyDossier = dynamic(() => import("./PharmaCompanyDossier"), { ssr: false });
const PharmaSafetyPanel = dynamic(() => import("./PharmaSafetyPanel"), { ssr: false });
const PharmaRegulatoryPanel = dynamic(() => import("./PharmaRegulatoryPanel"), { ssr: false });
const PharmaEmaPanel = dynamic(() => import("./PharmaEmaPanel"), { ssr: false });
const PharmaSafetyAlertCenter = dynamic(() => import("./PharmaSafetyAlertCenter"), { ssr: false });
const PharmaSchedulerAdminPanel = dynamic(() => import("./PharmaSchedulerAdminPanel"), { ssr: false });

import type {
  PharmaDrug as Drug,
  PharmaOrg as Org,
  PharmaTarget as Target,
  PharmaResearchTabProps as Props,
  CatalogItem,
  CatalogKind,
  CatalogSourceError,
  CatalogSourceMeta,
  LibraryItem,
  PharmaProject,
  AccessRequestRow,
} from "./types/pharma";

const L: Record<"en" | "fa", Record<string, string>> = {
  en: {
    title: "Research Data Bank",
    catalogTitle: "Unified research search", catalogHint: "Search across trusted public research databases. Every result keeps its source, link and retrieval time.",
    catalogQuery: "Search a drug, gene, protein, disease, pathway, trial or paper",
    catalogSearchBtn: "Search all sources", catalogKind: "Record type",
    catalogAll: "All record types", catalogDrug: "Drugs & compounds", catalogTarget: "Genes & proteins",
    catalogDisease: "Diseases & biological terms", catalogPathway: "Pathways", catalogTrial: "Clinical trials", catalogPublication: "Publications",
    catalogNoResults: "No matching records found.", catalogWait: "Searching public research sources…",
    catalogSourceIssue: "A source could not be reached. Other results are still shown.",
    catalogSave: "Save to organization bank", catalogSaved: "Already in bank", catalogNeedOrg: "Create or select an organization to save records.",
    catalogOpenDrug: "Open drug record", catalogDesign: "Design primers", catalogRetrieved: "Retrieved",
    catalogBank: "Organization research bank", catalogBankHint: "Saved records stay linked to their original public source.",
    catalogBankEmpty: "No saved records yet. Save useful search results to build your bank.",
    catalogRemove: "Remove from bank", catalogRemoveConfirm: "Remove this record from the organization bank?",
    catalogItemSaved: "Record saved to organization bank",
    drugWorkspace: "Drug mechanism workspace", drugWorkspaceHint: "Deep dive into curated drug mechanisms, targets and pathways.",
    search: "Search a drug (name or ChEMBL ID)", searchBtn: "Search", noHits: "No drugs found.",
    phase: "Max clinical phase", withdrawn: "Withdrawn", type: "Type", targets: "Molecular targets (curated mechanism of action)",
    noTargets: "No curated mechanism-of-action targets for this drug.", pathways: "Reactome pathways", loadPw: "Show pathways",
    extra: "Extra genes (comma separated, e.g. reference genes or downstream markers)",
    org: "Organization", newOrg: "New organization name", create: "Create", members: "Members", addMember: "Add member",
    memberEmail: "Registered member email", remove: "Remove",
    project: "Save as research project", pname: "Project name", organism: "Organism", model: "Model system (cell line, tissue, animal)",
    dose: "Dose / concentration", duration: "Treatment duration", hypothesis: "Hypothesis and notes (no patient-identifiable data)",
    save: "Save project", projects: "Organization projects", noProjects: "No projects yet. Open a drug record, select genes, and save a project to this organization.", design: "Design primers", qpcr: "Analyze qPCR",
    del: "Delete", needOrg: "Create or select an organization first.", needGene: "Select at least one gene.",
    saved: "Project saved", source: "Source", retrieved: "Retrieved", userGene: "added by user", otGene: "Open Targets",
    selected: "selected", open: "Open", refs: "References", login: "Log in to use the Research Data Bank.",
    opsTitle: "Organization operations", dossierTitle: "New project dossier", dossierPlaceholder: "Dossier title", dossierNote: "Initial project brief or scope", createDossier: "Create dossier", dossiers: "Project dossiers", noDossiers: "No project dossiers yet.", actionTitle: "New task", actionPlaceholder: "Task title", assignee: "Assign to", dueDate: "Due date", createAction: "Add task", actions: "Team tasks", noActions: "No tasks yet.", overdue: "Overdue", workspaceUnavailable: "The operational workspace API is not enabled for this deployment yet.", statusOpen: "Open", statusProgress: "In progress", statusBlocked: "Blocked", statusCompleted: "Completed",
  },
  fa: {
    title: "بانک داده پژوهشی",
    catalogTitle: "جست‌وجوی یکپارچه پژوهشی", catalogHint: "در منابع عمومی معتبر جست‌وجو کنید؛ هر نتیجه منبع، پیوند و زمان دریافت را نگه می‌دارد.",
    catalogQuery: "جست‌وجوی دارو، ژن، پروتئین، بیماری، مسیر، کارآزمایی یا مقاله",
    catalogSearchBtn: "جست‌وجو در همه منابع", catalogKind: "نوع رکورد",
    catalogAll: "همه‌ی انواع", catalogDrug: "دارو و ترکیب", catalogTarget: "ژن و پروتئین",
    catalogDisease: "بیماری و مفاهیم زیستی", catalogPathway: "مسیر زیستی", catalogTrial: "کارآزمایی بالینی", catalogPublication: "مقاله",
    catalogNoResults: "رکوردی پیدا نشد.", catalogWait: "در حال جست‌وجو در منابع پژوهشی عمومی…",
    catalogSourceIssue: "یکی از منابع در دسترس نبود؛ نتایج منابع دیگر نمایش داده می‌شوند.",
    catalogSave: "ذخیره در بانک سازمان", catalogSaved: "قبلاً ذخیره شده", catalogNeedOrg: "برای ذخیره، یک سازمان بسازید یا انتخاب کنید.",
    catalogOpenDrug: "نمایش رکورد دارو", catalogDesign: "طراحی پرایمر", catalogRetrieved: "زمان دریافت",
    catalogBank: "بانک پژوهشی سازمان", catalogBankHint: "رکوردهای ذخیره‌شده به منبع عمومی اصلی پیوند دارند.",
    catalogBankEmpty: "هنوز رکوردی ذخیره نشده؛ نتایج مفید را به بانک اضافه کنید.",
    catalogRemove: "حذف از بانک", catalogRemoveConfirm: "این رکورد از بانک سازمان حذف شود؟",
    catalogItemSaved: "رکورد در بانک سازمان ذخیره شد",
    drugWorkspace: "فضای بررسی مکانیسم دارو", drugWorkspaceHint: "بررسی مکانیسم ثبت‌شده، اهداف مولکولی و مسیرهای زیستی دارو.",
    search: "جست‌وجوی دارو (نام یا شناسه‌ی ChEMBL)", searchBtn: "جست‌وجو", noHits: "دارویی پیدا نشد.",
    phase: "بالاترین فاز بالینی", withdrawn: "از بازار خارج‌شده", type: "نوع", targets: "اهداف مولکولی (مکانیسم اثر ثبت‌شده)",
    noTargets: "برای این دارو هدف مکانیسمی ثبت‌شده‌ای وجود ندارد.", pathways: "مسیرهای Reactome", loadPw: "نمایش مسیرها",
    extra: "ژن‌های اضافه (با کاما؛ مثلاً ژن مرجع یا نشانگرهای پایین‌دست)",
    org: "سازمان", newOrg: "نام سازمان جدید", create: "ساخت", members: "اعضا", addMember: "افزودن عضو",
    memberEmail: "ایمیل حساب ثبت‌شده", remove: "حذف",
    project: "ذخیره به‌عنوان پروژه‌ی پژوهشی", pname: "نام پروژه", organism: "گونه", model: "مدل آزمایشی (رده‌ی سلولی، بافت، حیوان)",
    dose: "دوز / غلظت", duration: "مدت تیمار", hypothesis: "فرضیه و یادداشت (بدون اطلاعات قابل‌شناسایی بیمار)",
    save: "ذخیره‌ی پروژه", projects: "پروژه‌های سازمان", noProjects: "هنوز پروژه‌ای نیست. یک رکورد دارو را باز کنید، ژن‌ها را انتخاب و پروژه را برای این سازمان ذخیره کنید.", design: "طراحی پرایمر", qpcr: "تحلیل qPCR",
    del: "حذف", needOrg: "اول یک سازمان بسازید یا انتخاب کنید.", needGene: "حداقل یک ژن انتخاب کنید.",
    saved: "پروژه ذخیره شد", source: "منبع", retrieved: "زمان دریافت", userGene: "افزوده‌ی کاربر", otGene: "Open Targets",
    selected: "انتخاب‌شده", open: "باز کردن", refs: "منابع", login: "برای استفاده از بانک داده پژوهشی وارد شوید.",
    opsTitle: "مدیریت عملیاتی سازمان", dossierTitle: "پرونده جدید پروژه", dossierPlaceholder: "عنوان پرونده", dossierNote: "شرح اولیه پروژه یا محدوده کار", createDossier: "ایجاد پرونده", dossiers: "پرونده‌های پروژه", noDossiers: "هنوز پرونده‌ای برای پروژه‌ها ایجاد نشده است.", actionTitle: "وظیفه جدید", actionPlaceholder: "عنوان وظیفه", assignee: "ارجاع به", dueDate: "مهلت انجام", createAction: "افزودن وظیفه", actions: "وظایف تیم", noActions: "هنوز وظیفه‌ای ثبت نشده است.", overdue: "عقب‌افتاده", workspaceUnavailable: "رابط عملیاتی فضای کاری هنوز در این نسخه از سرور فعال نیست.", statusOpen: "باز", statusProgress: "در حال انجام", statusBlocked: "متوقف", statusCompleted: "تکمیل‌شده",
  },
};

const input = "w-full border border-slate-200 rounded-xl px-3 py-2.5 bg-white shadow-sm focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15";
const btn = "px-4 py-2 rounded-xl font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed transition";
const primary = `${btn} bg-[#16233f] text-white hover:bg-[#22325a]`;
const ghost = `${btn} bg-slate-100 text-slate-800 hover:bg-slate-200`;
const chip = "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold border";
const GENE_RE = /^[A-Za-z0-9][A-Za-z0-9.-]{0,23}$/;

function PharmaWorkspace({ call, notify, lang = "en", onDesignGene, onOpenQpcr }: Props) {
  const t = L[lang === "fa" ? "fa" : "en"];
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<CatalogItem[] | null>(null);
  const [catalogQuery, setCatalogQuery] = useState("");
  const [catalogKind, setCatalogKind] = useState("all");
  const [catalogItems, setCatalogItems] = useState<any[] | null>(null);
  const [catalogSources, setCatalogSources] = useState<any[]>([]);
  const [catalogErrors, setCatalogErrors] = useState<any[]>([]);
  const [catalogRetrieved, setCatalogRetrieved] = useState("");
  const [catalogBusy, setCatalogBusy] = useState(false);
  const [drug, setDrug] = useState<Drug | null>(null);
  const [suggestedPdb, setSuggestedPdb] = useState<{ id: string } | null>(null);
  const [retrieved, setRetrieved] = useState("");
  const [source, setSource] = useState<any>(null);
  const [picked, setPicked] = useState<Record<string, boolean>>({});
  const [pw, setPw] = useState<Record<string, any[]>>({});
  const [pickedPw, setPickedPw] = useState<Record<string, { id: string; name: string }>>({});
  const [extra, setExtra] = useState("");
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [orgId, setOrgId] = useState("");
  const [orgName, setOrgName] = useState("");
  const [memberList, setMemberList] = useState<any[]>([]);
  const [memberEmail, setMemberEmail] = useState("");
  const [memberRole, setMemberRole] = useState("researcher");
  const [projects, setProjects] = useState<any[]>([]);
  const [libraryItems, setLibraryItems] = useState<any[]>([]);
  const [dossiers, setDossiers] = useState<any[]>([]);
  const [actionItems, setActionItems] = useState<any[]>([]);
  const [workspaceAvailable, setWorkspaceAvailable] = useState<boolean | null>(null);
  const [dossierTitle, setDossierTitle] = useState("");
  const [dossierNote, setDossierNote] = useState("");
  const [actionTitle, setActionTitle] = useState("");
  const [actionAssignee, setActionAssignee] = useState("");
  const [actionDueDate, setActionDueDate] = useState("");
  const [orgDataState, setOrgDataState] = useState<"no-org" | "loading" | "ready" | "error">("no-org");
  const [loadedOrgId, setLoadedOrgId] = useState("");
  const [form, setForm] = useState({ name: "", organism: "Homo sapiens", model_system: "", dose_text: "", duration_text: "", hypothesis: "" });
  const [authErr, setAuthErr] = useState(false);

  const role = orgs.find((o) => o.id === orgId)?.role || "";
  const canWrite = ["owner", "admin", "researcher"].includes(role);
  const canManage = ["owner", "admin"].includes(role);

  const run = useCallback(async (fn: () => Promise<void>) => {
    setBusy(true);
    try { await fn(); }
    catch (e: any) { if (e?.code === "auth") setAuthErr(true); notify(String(e?.message || e)); }
    finally { setBusy(false); }
  }, [notify]);

  const loadOrgs = useCallback(async () => {
    const r = await call("/pharma/organizations") as any;
    const items: Org[] = r.items || [];
    setOrgs(items);
    setOrgId((cur) => (cur && items.some((o) => o.id === cur) ? cur : items[0]?.id || ""));
  }, [call]);

  useEffect(() => { void run(loadOrgs); }, [run, loadOrgs]);

  useEffect(() => {
    let active = true;
    setProjects([]); setMemberList([]); setLibraryItems([]); setDossiers([]); setActionItems([]);
    setWorkspaceAvailable(null);
    if (!orgId) { setOrgDataState("no-org"); return () => { active = false; }; }
    setOrgDataState("loading");
    void (async () => {
      try {
        const [p, m, l] = await Promise.all([
          call(`/pharma/organizations/${encodeURIComponent(orgId)}/projects`) as Promise<any>,
          call(`/pharma/organizations/${encodeURIComponent(orgId)}/members`) as Promise<any>,
          call(`/pharma/organizations/${encodeURIComponent(orgId)}/library`) as Promise<any>,
        ]);
        if (!active) return;
        setProjects(p.items || []); setMemberList(m.items || []); setLibraryItems(l.items || []);
        setLoadedOrgId(orgId); setOrgDataState("ready");
        try {
          const [d, a] = await Promise.all([
            call(`/pharma/organizations/${encodeURIComponent(orgId)}/dossiers`) as Promise<any>,
            call(`/pharma/organizations/${encodeURIComponent(orgId)}/actions`) as Promise<any>,
          ]);
          if (!active) return;
          setDossiers(d.items || []); setActionItems(a.items || []); setWorkspaceAvailable(true);
        } catch {
          if (active) setWorkspaceAvailable(false);
        }
      } catch (e: any) {
        if (!active) return;
        setOrgDataState("error");
        if (e?.code === "auth") setAuthErr(true);
        notify(String(e?.message || e));
      }
    })();
    return () => { active = false; };
  }, [orgId, call, notify]);

  const search = () => {
    const term = q.trim();
    if (term.length < 2) return;
    void run(async () => {
      const r = await call(`/pharma/drugs/search?q=${encodeURIComponent(term)}`) as any;
      setHits(r.items || []); setSource(r.source);
      if ((r.items || []).length === 1) await openDrug(r.items[0].id);
    });
  };

  const searchCatalog = () => {
    const term = catalogQuery.trim();
    if (term.length < 2) return;
    setCatalogBusy(true);
    void (async () => {
      try {
        const r = await call(`/pharma/catalog/search?q=${encodeURIComponent(term)}&kind=${encodeURIComponent(catalogKind)}`) as any;
        setCatalogItems(r.items || []);
        setCatalogSources(r.sources || []);
        setCatalogErrors(r.source_errors || []);
        setCatalogRetrieved(r.retrieved_at || "");
      } catch (e: any) {
        if (e?.code === "auth") setAuthErr(true);
        notify(String(e?.message || e));
      } finally {
        setCatalogBusy(false);
      }
    })();
  };

  const saveCatalogItem = (item: any) => run(async () => {
    if (!orgId) { notify(t.catalogNeedOrg); return; }
    const response = await call(`/pharma/organizations/${encodeURIComponent(orgId)}/library`, {
      method: "POST",
      body: JSON.stringify({
        kind: item.type, source_id: item.id, title: item.title, summary: item.summary || "",
        url: item.url, provider: item.provider, license: item.license || "",
        retrieved_at: item.retrieved_at || catalogRetrieved, details: item,
      }),
    }) as any;
    const saved = response.item;
    setLibraryItems((items) => [saved, ...items.filter((x) => x.id !== saved.id)]);
    notify(response.already_saved ? t.catalogSaved : t.catalogItemSaved, "ok");
  });

  const removeCatalogItem = (id: string) => run(async () => {
    if (!window.confirm(t.catalogRemoveConfirm)) return;
    await call(`/pharma/organizations/${encodeURIComponent(orgId)}/library/${encodeURIComponent(id)}`, { method: "DELETE" });
    setLibraryItems((items) => items.filter((item) => item.id !== id));
  });

  const openDrug = async (id: string) => {
    const r = await call(`/pharma/drugs/${encodeURIComponent(id)}`) as any;
    setDrug(r.drug); setRetrieved(r.retrieved_at || ""); setSource(r.source);
    setPicked(Object.fromEntries((r.drug.targets || []).map((x: Target) => [x.symbol, true])));
    setPw({}); setPickedPw({});
    setForm((f) => ({ ...f, name: f.name || `${r.drug.name} target expression study` }));
  };

  const loadPathways = (target: Target) => run(async () => {
    const r = await call(`/pharma/targets/${encodeURIComponent(target.ensembl_id)}/pathways`) as any;
    setPw((x) => ({ ...x, [target.symbol]: r.target?.pathways || [] }));
  });

  const extraGenes = useMemo(() => extra.split(/[,\s]+/).map((s) => s.trim().toUpperCase()).filter(Boolean), [extra]);
  const badExtra = extraGenes.filter((g) => !GENE_RE.test(g));

  const selectedGenes = useMemo(() => {
    const fromTargets = (drug?.targets || []).filter((x) => picked[x.symbol]).map((x) => ({ symbol: x.symbol, ensembl_id: x.ensembl_id, origin: "open_targets" }));
    const seen = new Set(fromTargets.map((g) => g.symbol));
    const fromUser = extraGenes.filter((g) => GENE_RE.test(g) && !seen.has(g)).map((symbol) => ({ symbol, origin: "user" }));
    return [...fromTargets, ...fromUser];
  }, [drug, picked, extraGenes]);

  const createOrg = () => run(async () => {
    const r = await call("/pharma/organizations", { method: "POST", body: JSON.stringify({ name: orgName.trim() }) }) as any;
    setOrgName(""); await loadOrgs(); setOrgId(r.id);
  });

  const addMember = () => run(async () => {
    await call(`/pharma/organizations/${encodeURIComponent(orgId)}/members`, { method: "POST", body: JSON.stringify({ email: memberEmail.trim(), role: memberRole }) });
    setMemberEmail("");
    const m = await call(`/pharma/organizations/${encodeURIComponent(orgId)}/members`) as any;
    setMemberList(m.items || []);
    notify("OK", "ok");
  });

  const removeMember = (uid: number) => run(async () => {
    await call(`/pharma/organizations/${encodeURIComponent(orgId)}/members/${uid}`, { method: "DELETE" });
    setMemberList((x) => x.filter((m) => m.user_id !== uid));
  });

  const createDossier = () => run(async () => {
    if (!orgId || dossierTitle.trim().length < 2) return;
    const created = await call(`/pharma/organizations/${encodeURIComponent(orgId)}/dossiers`, {
      method: "POST",
      body: JSON.stringify({
        title: dossierTitle.trim(), project_id: null, note: "Initial project brief",
        sections: [{ kind: "note", title: "Project brief", text: dossierNote.trim(), data: {} }],
      }),
    }) as any;
    const list = await call(`/pharma/organizations/${encodeURIComponent(orgId)}/dossiers`) as any;
    setDossiers(list.items || []);
    setDossierTitle(""); setDossierNote("");
    notify(`Dossier v${created.version} created`, "ok");
  });

  const createAction = () => run(async () => {
    const writers = memberList.filter((m) => ["owner", "admin", "researcher"].includes(m.role));
    const assignee = Number(writers.some((m) => String(m.user_id) === actionAssignee) ? actionAssignee : writers[0]?.user_id);
    if (!orgId || actionTitle.trim().length < 3 || !assignee) return;
    const created = await call(`/pharma/organizations/${encodeURIComponent(orgId)}/actions`, {
      method: "POST",
      body: JSON.stringify({ title: actionTitle.trim(), description: "", assignee_user_id: assignee, dossier_id: null, priority: "normal", due_date: actionDueDate || null }),
    }) as any;
    setActionItems((items) => [created, ...items]);
    setActionTitle(""); setActionDueDate("");
    notify("Task added", "ok");
  });

  const updateActionStatus = (id: string, status: string) => run(async () => {
    const updated = await call(`/pharma/organizations/${encodeURIComponent(orgId)}/actions/${encodeURIComponent(id)}`, {
      method: "PATCH", body: JSON.stringify({ status }),
    }) as any;
    setActionItems((items) => items.map((item) => item.id === id ? updated : item));
  });

  const saveProject = () => {
    if (!orgId) { notify(t.needOrg); return; }
    if (!selectedGenes.length) { notify(t.needGene); return; }
    void run(async () => {
      const p = await call(`/pharma/organizations/${encodeURIComponent(orgId)}/projects`, {
        method: "POST",
        body: JSON.stringify({ ...form, name: form.name.trim(), drug_chembl_id: drug!.id, genes: selectedGenes, pathways: Object.values(pickedPw) }),
      }) as any;
      setProjects((x) => [p, ...x]); notify(t.saved, "ok");
    });
  };

  const deleteProject = (id: string) => run(async () => {
    await call(`/pharma/organizations/${encodeURIComponent(orgId)}/projects/${encodeURIComponent(id)}`, { method: "DELETE" });
    setProjects((x) => x.filter((p) => p.id !== id));
  });

  if (authErr) return <p className="text-sm text-slate-600">{t.login}</p>;

  return (
    <div className="space-y-6">
      <p className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-xs leading-relaxed text-emerald-950">
        {lang === "fa"
          ? "رکوردها از منابع عمومی می‌آیند و با منبع، پیوند و زمان دریافت نگه داشته می‌شوند. امتیاز ساختگی تولید نمی‌شود."
          : "Records come from public sources and keep provider, link and retrieval time. No scores are invented."}
      </p>
      <PharmaResearchNote lang={lang} />
      <PharmaResearchCopilot call={call} lang={lang} onSave={canWrite ? saveCatalogItem : undefined} savedItems={libraryItems} />
      <PharmaDashboard lang={lang} organizationName={orgs.find((org) => org.id === orgId)?.name || ""}
        state={orgDataState === "ready" && loadedOrgId !== orgId ? "loading" : orgDataState} projects={projects} records={libraryItems}
        onTrials={() => {
          setCatalogKind("trial");
          document.getElementById("pharma-catalog-query")?.focus();
          document.getElementById("pharma-catalog")?.scrollIntoView({ behavior: "smooth", block: "start" });
        }} />

      <PharmaCompanyPipeline call={call} lang={lang} orgId={orgId} />
      <PharmaCompanyDossier call={call} lang={lang} orgId={orgId} />
      <PharmaCompetitorLandscape call={call} lang={lang} orgId={orgId} />
      <PharmaComparePanel call={call} lang={lang} />
      <PharmaSafetyPanel call={call} lang={lang} />
      <PharmaRegulatoryPanel call={call} lang={lang} />
      <PharmaEmaPanel call={call} lang={lang} />
      <PharmaSafetyAlertCenter call={call} lang={lang} />
      <PharmaSchedulerAdminPanel call={call} lang={lang} />

      <PharmaStructureViewer call={call} lang={lang} suggestedPdb={suggestedPdb} />
      <PharmaDockingPanel call={call} lang={lang} />
      <PharmaVaccinePanel call={call} lang={lang} />
      <PharmaWorkspacePanel call={call} lang={lang} orgId={orgId} />

      <section id="pharma-catalog" className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-4">
        <div>
          <h3 className="text-lg font-bold text-[#16233f]">{t.catalogTitle}</h3>
          <p className="mt-1 text-sm text-slate-600">{t.catalogHint}</p>
        </div>
        <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_220px_auto]">
          <input id="pharma-catalog-query" className={input} dir="auto" value={catalogQuery}
            onChange={(e) => setCatalogQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && searchCatalog()}
            placeholder={t.catalogQuery} />
          <select aria-label={t.catalogKind} className={input} value={catalogKind}
            onChange={(e) => setCatalogKind(e.target.value)}>
            <option value="all">{t.catalogAll}</option>
            <option value="drug">{t.catalogDrug}</option>
            <option value="target">{t.catalogTarget}</option>
            <option value="disease">{t.catalogDisease}</option>
            <option value="pathway">{t.catalogPathway}</option>
            <option value="trial">{t.catalogTrial}</option>
            <option value="publication">{t.catalogPublication}</option>
          </select>
          <button type="button" className={primary} disabled={catalogBusy || catalogQuery.trim().length < 2} onClick={searchCatalog}>
            {catalogBusy ? t.catalogWait : t.catalogSearchBtn}
          </button>
        </div>
        {catalogErrors.length > 0 && <p className="text-xs text-amber-800">{t.catalogSourceIssue}</p>}
        {catalogItems && !catalogItems.length && <p className="text-sm text-slate-600">{t.catalogNoResults}</p>}
        {catalogItems && catalogItems.length > 0 && (
          <div className="grid gap-2 md:grid-cols-2">
            {catalogItems.map((item: any) => (
              <article key={item.id} className="rounded-xl border bg-white p-3 space-y-2 text-sm">
                <div className="flex items-start gap-2">
                  <a className="flex-1 font-semibold text-[#16233f] hover:underline" href={item.url} target="_blank" rel="noreferrer">{item.title} ↗</a>
                  {canWrite && <button type="button" className="text-xs text-emerald-700 hover:underline" onClick={() => saveCatalogItem(item)}>{t.catalogSave}</button>}
                </div>
                <p className="text-xs text-slate-500">{item.type} · {item.provider}</p>
                {item.summary && <p className="text-xs text-slate-700">{item.summary}</p>}
                <div className="flex flex-wrap gap-2">
                  {item.type === "drug" && <button type="button" className={ghost} onClick={() => openDrug(item.id)}>{t.catalogOpenDrug}</button>}
                  {onDesignGene && item.symbol && <button type="button" className={ghost} onClick={() => onDesignGene(item.symbol)}>{t.catalogDesign}</button>}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border p-4 space-y-3">
        <h3 className="font-semibold">{t.drugWorkspace}</h3>
        <p className="text-sm text-slate-600">{t.drugWorkspaceHint}</p>
        <div className="flex gap-2">
          <input className={input} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && search()} placeholder={t.search} />
          <button type="button" className={primary} disabled={busy || q.trim().length < 2} onClick={search}>{t.searchBtn}</button>
        </div>
        {hits && !hits.length && <p className="text-sm text-slate-600">{t.noHits}</p>}
        {hits && hits.length > 1 && (
          <div className="space-y-1">
            {hits.map((h: any) => (
              <button key={h.id} type="button" className="block w-full text-left text-sm hover:bg-slate-50 rounded-lg px-2 py-1" onClick={() => openDrug(h.id)}>
                {h.name || h.title} <span className="text-xs text-slate-500">({h.id})</span>
              </button>
            ))}
          </div>
        )}
      </section>

      {drug && (
        <section className="rounded-2xl border p-4 space-y-4">
          <div className="flex flex-wrap items-baseline gap-2">
            <h3 className="text-lg font-bold">{drug.name}</h3>
            <span className="text-xs font-mono text-slate-500">{drug.id}</span>
            {(drug as any).max_phase && <span className={`${chip} bg-sky-50 border-sky-300`}>{t.phase}: {(drug as any).max_phase}</span>}
            {(drug as any).withdrawn && <span className={`${chip} bg-red-50 border-red-300`}>{t.withdrawn}</span>}
          </div>
          {drug.description && <p className="text-sm text-slate-700">{drug.description}</p>}

          <div>
            <p className="font-semibold text-sm mb-2">{t.targets}</p>
            {!drug.targets.length ? <p className="text-sm text-slate-600">{t.noTargets}</p> :
              <div className="grid gap-3 md:grid-cols-2">{drug.targets.map((x) => (
                <article key={x.ensembl_id} className={`rounded-xl border p-3 space-y-2 ${picked[x.symbol] ? "border-emerald-500 bg-emerald-50/40" : "border-slate-200"}`}>
                  <label className="flex items-center gap-2 font-semibold">
                    <input type="checkbox" checked={!!picked[x.symbol]} onChange={(e) => setPicked((p) => ({ ...p, [x.symbol]: e.target.checked }))} />
                    <span dir="ltr">{x.symbol}</span>
                    <a className="ms-auto text-xs font-mono text-slate-500 hover:underline" href={x.url} target="_blank" rel="noreferrer">{x.ensembl_id}</a>
                  </label>
                  <p className="text-xs text-slate-600">{x.mechanisms.join(" · ")}</p>
                  {x.references.length > 0 && <p className="text-xs">{t.refs}: {x.references.slice(0, 4).map((r, i) =>
                    <a key={i} className="me-2 text-emerald-700 hover:underline" href={r.url} target="_blank" rel="noreferrer">{r.source || "link"}</a>)}</p>}
                  <div className="flex flex-wrap gap-2">
                    {onDesignGene && <button type="button" className={ghost} onClick={() => onDesignGene(x.symbol)}>{t.design}</button>}
                    {!pw[x.symbol] && <button type="button" className={ghost} disabled={busy} onClick={() => loadPathways(x)}>{t.loadPw}</button>}
                  </div>
                  <TargetStructureSearch targetId={x.ensembl_id} call={call} lang={lang} onChoose={(id) => {
                    setSuggestedPdb({ id });
                    document.getElementById("pharma-structure-viewer")?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }} />
                  {pw[x.symbol] && <div className="max-h-40 overflow-y-auto space-y-1 text-xs">{pw[x.symbol].map((p) => (
                    <label key={p.id} className="flex items-start gap-2">
                      <input type="checkbox" checked={!!pickedPw[p.id]} onChange={(e) => setPickedPw((s) => {
                        const n = { ...s }; if (e.target.checked) n[p.id] = { id: p.id, name: p.name }; else delete n[p.id]; return n; })} />
                      <a className="hover:underline" href={p.url} target="_blank" rel="noreferrer">{p.name}</a>
                    </label>))}</div>}
                </article>))}</div>}
          </div>
          <label className="block text-sm space-y-1"><span className="font-semibold">{t.extra}</span>
            <input className={input} dir="ltr" value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="ACTB, GAPDH, LDLR" /></label>
          {badExtra.length > 0 && <p className="text-xs text-red-700">Invalid: {badExtra.join(", ")}</p>}
          {source && <p className="text-xs text-slate-500">{t.source}: <a className="hover:underline" href={source.url} target="_blank" rel="noreferrer">{source.provider}</a> ({source.license}; {(source.upstream || []).map((u: any) => `${u.name}: ${u.license}`).join("; ")}) · {t.retrieved}: {retrieved ? new Date(retrieved).toLocaleString() : "-"}</p>}
        </section>
      )}

      {drug && <DrugResearchPanel drug={drug} call={call} lang={lang} />}
      {drug && <KnowledgeGraphPanel key={drug.id} drug={drug} call={call} lang={lang} orgId={orgId} canWrite={canWrite} />}
      {drug && <div key={drug.id}><PharmaCompoundProfile drugId={drug.id} call={call} lang={lang} /></div>}
      {drug && <div key={`design-${drug.id}`}><DrugDesignStudio drugId={drug.id} call={call} lang={lang} orgId={orgId} canWrite={canWrite} /></div>}
      {drug && <div key={drug.id}><PharmaEvidencePanel drugId={drug.id} call={call} lang={lang} /></div>}

      <section className="rounded-2xl border p-4 space-y-3">
        <h3 className="font-semibold">{t.org}</h3>
        {orgs.length > 0 && <select className={input} value={orgId} onChange={(e) => setOrgId(e.target.value)}>
          {orgs.map((o) => <option key={o.id} value={o.id}>{o.name} · {o.role}</option>)}</select>}
        <div className="flex gap-2"><input className={input} value={orgName} onChange={(e) => setOrgName(e.target.value)} placeholder={t.newOrg} />
          <button type="button" className={primary} disabled={busy || orgName.trim().length < 2} onClick={createOrg}>{t.create}</button></div>
        {orgId && <details className="text-sm"><summary className="cursor-pointer font-semibold">{t.members} ({memberList.length})</summary>
          <ul className="mt-2 space-y-1">{memberList.map((m) => <li key={m.user_id} className="flex items-center gap-2">
            <span dir="ltr">{m.email}</span><span className="text-xs text-slate-500">{m.role}</span>
            {canManage && m.role !== "owner" && <button type="button" className="ms-auto text-xs text-red-700 hover:underline" onClick={() => removeMember(m.user_id)}>{t.remove}</button>}
          </li>)}</ul>
          {canManage && <div className="mt-2 flex flex-wrap gap-2">
            <input className={`${input} flex-1 min-w-[200px]`} type="email" dir="ltr" value={memberEmail} onChange={(e) => setMemberEmail(e.target.value)} placeholder={t.memberEmail} />
            <select className="border rounded-xl px-2" value={memberRole} onChange={(e) => setMemberRole(e.target.value)}>
              {(role === "owner" ? ["admin", "researcher", "viewer"] : ["researcher", "viewer"]).map((r) => <option key={r} value={r}>{r}</option>)}</select>
            <button type="button" className={primary} disabled={busy || !memberEmail.trim()} onClick={addMember}>{t.addMember}</button></div>}
        </details>}
      </section>

      {orgId && <section className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div><h3 className="font-bold text-[#16233f]">{t.opsTitle}</h3><p className="mt-1 text-xs text-slate-500">پرونده‌های مستند، وظایف تیم و گردش کار پروژه در محدوده همین سازمان.</p></div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">{dossiers.length} {t.dossiers} · {actionItems.length} {t.actions}</span>
        </div>
        {workspaceAvailable === false ? (
          <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-6 text-amber-900">{t.workspaceUnavailable}</p>
        ) : workspaceAvailable !== true ? (
          <p className="text-xs text-slate-500">در حال بررسی دسترسی به ابزارهای عملیاتی…</p>
        ) : <>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
              <h4 className="text-sm font-bold">{t.dossierTitle}</h4>
              <input className={input} value={dossierTitle} onChange={(e) => setDossierTitle(e.target.value)} placeholder={t.dossierPlaceholder} maxLength={200}/>
              <textarea className={input} rows={3} value={dossierNote} onChange={(e) => setDossierNote(e.target.value)} placeholder={t.dossierNote} maxLength={6000}/>
              <button type="button" className={primary} disabled={busy || dossierTitle.trim().length < 2} onClick={createDossier}>{t.createDossier}</button>
              <div className="border-t border-slate-200 pt-3 space-y-2">
                <h5 className="text-xs font-bold">{t.dossiers} ({dossiers.length})</h5>
                {!dossiers.length ? <p className="text-xs text-slate-500">{t.noDossiers}</p> : dossiers.map((d) => <article key={d.id} className="rounded-lg border border-slate-200 bg-white p-3 text-xs">
                  <b className="block text-slate-800">{d.title}</b><span className="mt-1 block text-slate-500">Version {d.latest_version || 0} · {d.updated_at ? new Date(d.updated_at).toLocaleDateString() : ""}</span>
                </article>)}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
              <h4 className="text-sm font-bold">{t.actionTitle}</h4>
              <input className={input} value={actionTitle} onChange={(e) => setActionTitle(e.target.value)} placeholder={t.actionPlaceholder} maxLength={180}/>
              <div className="grid gap-2 sm:grid-cols-2">
                <select className={input} value={memberList.some((m) => String(m.user_id) === actionAssignee && ["owner", "admin", "researcher"].includes(m.role)) ? actionAssignee : String(memberList.find((m) => ["owner", "admin", "researcher"].includes(m.role))?.user_id || "")} onChange={(e) => setActionAssignee(e.target.value)}>
                  <option value="">{t.assignee}</option>
                  {memberList.filter((m) => ["owner", "admin", "researcher"].includes(m.role)).map((m) => <option key={m.user_id} value={m.user_id}>{m.email}</option>)}
                </select>
                <label className="text-xs text-slate-600">{t.dueDate}<input type="date" className={input} value={actionDueDate} onChange={(e) => setActionDueDate(e.target.value)}/></label>
              </div>
              <button type="button" className={primary} disabled={busy || actionTitle.trim().length < 3 || !memberList.some((m) => ["owner", "admin", "researcher"].includes(m.role))} onClick={createAction}>{t.createAction}</button>
              <div className="border-t border-slate-200 pt-3 space-y-2">
                <h5 className="text-xs font-bold">{t.actions} ({actionItems.length})</h5>
                {!actionItems.length ? <p className="text-xs text-slate-500">{t.noActions}</p> : actionItems.map((a) => <article key={a.id} className="rounded-lg border border-slate-200 bg-white p-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2"><b className="text-slate-800">{a.title}</b><select className="rounded-lg border border-slate-200 bg-white px-2 py-1" value={a.status} disabled={busy || !canWrite} onChange={(e) => updateActionStatus(a.id,e.target.value)}>
                    <option value="open">{t.statusOpen}</option><option value="in_progress">{t.statusProgress}</option><option value="blocked">{t.statusBlocked}</option><option value="completed">{t.statusCompleted}</option><option value="cancelled">Cancelled</option>
                  </select></div>
                  <p className="mt-1 text-slate-500">{memberList.find((m) => m.user_id === a.assignee_id)?.email || ("User " + a.assignee_id)}{a.due_date ? " · " + a.due_date : ""}</p>
                </article>)}
              </div>
            </div>
          </div>
        </>}
      </section>}

      {orgId && <section className="space-y-3">
        <div>
          <h3 className="font-semibold">{t.catalogBank} ({libraryItems.length})</h3>
          <p className="text-xs text-slate-500">{t.catalogBankHint}</p>
        </div>
        {!libraryItems.length ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/80 px-4 py-5 text-sm text-slate-600">
            <p className="font-medium text-slate-800">{t.catalogBankEmpty}</p>
            <p className="mt-1 text-xs text-slate-500">{lang === "fa"
              ? "از نتایج جست‌وجوی یکپارچه، موارد مفید را با «ذخیره در بانک سازمان» نگه دارید."
              : "From unified search results, keep useful items with “Save to organization bank”."}</p>
          </div>
        ) : (
          <div className="grid gap-2 md:grid-cols-2">{libraryItems.map((item: any) => (
            <article key={item.id} className="rounded-xl border p-3 space-y-2 text-sm">
              <div className="flex items-start gap-2">
                <a className="flex-1 font-semibold text-[#16233f] hover:underline"
                  href={item.url} target="_blank" rel="noreferrer">{item.title} ↗</a>
                {item.can_delete && <button type="button" className="text-xs text-red-700 hover:underline"
                  onClick={() => removeCatalogItem(item.id)}>{t.catalogRemove}</button>}
              </div>
              <p className="text-xs text-slate-500">{item.kind} · {item.source_id} · {item.provider}</p>
              {item.summary && <p className="text-xs text-slate-700">{item.summary}</p>}
              <p className="text-[11px] text-slate-500">
                {item.license}{item.created_at ? ` · ${new Date(item.created_at).toLocaleDateString()}` : ""}
              </p>
            </article>
          ))}</div>
        )}
      </section>}

      {drug && canWrite && <section className="rounded-2xl border bg-slate-50 p-4 space-y-3">
        <h3 className="font-semibold">{t.project}</h3>
        <p className="text-xs text-slate-600">{selectedGenes.map((g) => g.symbol).join(", ") || "-"} · {Object.keys(pickedPw).length} {t.pathways}</p>
        <div className="grid gap-3 md:grid-cols-2">
          <input className={input} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={t.pname} />
          <input className={input} value={form.organism} onChange={(e) => setForm({ ...form, organism: e.target.value })} placeholder={t.organism} />
          <input className={input} value={form.model_system} onChange={(e) => setForm({ ...form, model_system: e.target.value })} placeholder={t.model} />
          <input className={input} value={form.dose_text} onChange={(e) => setForm({ ...form, dose_text: e.target.value })} placeholder={t.dose} />
          <input className={input} value={form.duration_text} onChange={(e) => setForm({ ...form, duration_text: e.target.value })} placeholder={t.duration} />
        </div>
        <textarea className={input} rows={3} value={form.hypothesis} onChange={(e) => setForm({ ...form, hypothesis: e.target.value })} placeholder={t.hypothesis} />
        <button type="button" className={primary} disabled={busy || !orgId || form.name.trim().length < 2 || !selectedGenes.length || badExtra.length > 0} onClick={saveProject}>{t.save}</button>
      </section>}

      {orgId && <section className="space-y-2">
        <h3 className="font-semibold">{t.projects}</h3>
        {!projects.length ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/80 px-4 py-5 text-sm text-slate-600">
            <p className="font-medium text-slate-800">{t.noProjects}</p>
            <p className="mt-1 text-xs text-slate-500">{lang === "fa"
              ? "پروژه، دارو + ژن‌های انتخابی + فرضیه را برای سازمان نگه می‌دارد."
              : "A project stores the drug, selected genes and hypothesis for this organization."}</p>
          </div>
        ) : projects.map((p) => (
          <article key={p.id} className="rounded-xl border p-3 space-y-2 text-sm">
            <div className="flex flex-wrap items-baseline gap-2"><b>{p.name}</b>
              <span className="text-slate-600">{p.drug_name} ({p.drug_chembl_id}) · {p.organism}{p.model_system ? ` · ${p.model_system}` : ""}</span>
              {canWrite && <button type="button" className="ms-auto text-xs text-red-700 hover:underline" onClick={() => deleteProject(p.id)}>{t.del}</button>}</div>
            {(p.dose_text || p.duration_text) && <p className="text-xs text-slate-600">{[p.dose_text, p.duration_text].filter(Boolean).join(" · ")}</p>}
            <div className="flex flex-wrap gap-2">{(p.genes || []).map((g: any) => (
              <button type="button" key={g.symbol} onClick={() => onDesignGene?.(g.symbol)} title={t.design}
                className={`${chip} ${g.origin === "open_targets" ? "bg-emerald-50 border-emerald-300" : "bg-white border-slate-300"}`}>
                <span dir="ltr">{g.symbol}</span><span className="text-[11px] text-slate-500">{g.origin === "open_targets" ? t.otGene : t.userGene}</span></button>))}</div>
            {(p.pathways || []).length > 0 && <p className="text-xs text-slate-600">{t.pathways}: {p.pathways.map((x: any) => x.name).join(" · ")}</p>}
            {p.hypothesis && <p className="text-xs text-slate-700 whitespace-pre-wrap">{p.hypothesis}</p>}
            <div className="flex flex-wrap gap-2 items-center">
              {onOpenQpcr && <button type="button" className={ghost} onClick={onOpenQpcr}>{t.qpcr}</button>}
              <span className="text-xs text-slate-500">{t.source}: {p.evidence?.source?.provider} · {t.retrieved}: {p.evidence?.retrieved_at ? new Date(p.evidence.retrieved_at).toLocaleString() : "-"}</span>
            </div>
          </article>))}
      </section>}
    </div>
  );
}

export default function PharmaResearchTab(props: Props) {
  const { call, notify } = props;
  const fa = props.lang === "fa";
  const [status, setStatus] = useState<string>("loading");
  const [admin, setAdmin] = useState(false);
  const [org, setOrg] = useState("");
  const [purpose, setPurpose] = useState("");
  const [requests, setRequests] = useState<any[]>([]);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    try {
      const info = await call("/pharma/access/status") as any;
      setStatus(info.status); setAdmin(!!info.is_admin); setError("");
      if (info.is_admin) {
        const r = await call("/pharma/access/admin/requests") as any;
        setRequests(r.items || []);
      }
    } catch (e: any) {
      setStatus(e?.code === "auth" ? "login" : "error");
      setError(String(e?.message || e));
    }
  }, [call]);
  useEffect(() => { void refresh(); }, [refresh]);
  const requestAccess = async () => {
    setWorking(true); setError("");
    try {
      const r = await call("/pharma/access/request", { method: "POST", body: JSON.stringify({ organization_name: org, purpose }) }) as any;
      setStatus(r.status);
    } catch (e: any) { setError(String(e?.message || e)); }
    finally { setWorking(false); }
  };
  const decide = async (id: number, decision: "approved" | "rejected" | "revoked") => {
    const label = decision === "approved" ? (fa ? "تأیید" : "Approve") : decision === "rejected" ? (fa ? "رد" : "Reject") : (fa ? "لغو مجوز" : "Revoke");
    if (!window.confirm(`${label}?`)) return;
    setWorking(true); setError("");
    try {
      await call(`/pharma/access/admin/requests/${id}/decision`, { method: "POST", body: JSON.stringify({ status: decision }) });
      await refresh();
      notify(fa ? "وضعیت مجوز به‌روزرسانی شد" : "Access status updated", "ok");
    } catch (e: any) { setError(String(e?.message || e)); }
    finally { setWorking(false); }
  };
  return <div className="space-y-4">
    {status !== "login" && status !== "loading" && <PharmaPartnerPortal call={call} lang={props.lang} />}
    {status !== "approved" && <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-sm">
      <div>
        <h2 className="text-xl font-bold text-[#16233f]">{fa ? "دسترسی به بانک داده پژوهشی" : "Research Data Bank access"}</h2>
        <p className="mt-1 text-sm text-slate-600">{fa
          ? "این بخش فقط برای پژوهش است؛ تشخیص یا تصمیم درمان ارائه نمی‌دهد. دسترسی پس از بررسی مدیر فعال می‌شود."
          : "Research use only — not for diagnosis or treatment decisions. Access is enabled after administrator review."}</p>
      </div>
      {status === "loading" && <p role="status" className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">{fa ? "در حال بررسی دسترسی…" : "Checking access…"}</p>}
      {status === "login" && <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">{fa ? "ابتدا وارد حساب Primer AI شوید." : "Please sign in to Primer AI first."}</p>}
      {status === "pending" && <p role="status" className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-950">{fa ? "درخواست شما ثبت شده و منتظر بررسی مدیر است. می‌توانید بعداً وضعیت را تازه کنید." : "Your request is registered and waiting for administrator review. You can refresh status later."}</p>}
      {status === "revoked" && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">{fa ? "مجوز شما لغو شده است. با مدیر تماس بگیرید." : "Your access was revoked. Contact the administrator."}</p>}
      {status === "rejected" && <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">{fa ? "درخواست قبلی رد شد. می‌توانید درخواست تازه ثبت کنید." : "Your previous request was rejected. You can submit a new one."}</p>}
      {status === "error" && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">{fa ? "وضعیت دسترسی دریافت نشد. اتصال را بررسی کنید و دوباره تلاش کنید." : "Could not load access status. Check connectivity and try again."}</p>}
      {(status === "not_requested" || status === "rejected") && <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/80 p-4">
        <p className="text-sm text-slate-600">{fa ? "برای ادامه، مشخصات سازمان و هدف پژوهش را بفرستید. مدیر دسترسی را بررسی می‌کند." : "To continue, submit your organization and research purpose for review."}</p>
        <label className="block text-sm font-medium text-slate-800">{fa ? "نام شرکت یا سازمان" : "Company or organization"}
          <input className={`${input} mt-1`} value={org} maxLength={160} onChange={(e) => setOrg(e.target.value)} autoComplete="organization" />
        </label>
        <label className="block text-sm font-medium text-slate-800">{fa ? "هدف پژوهشی" : "Research purpose"}
          <textarea className={`${input} mt-1`} value={purpose} maxLength={1000} rows={3} onChange={(e) => setPurpose(e.target.value)} />
        </label>
        <button type="button" className={primary} disabled={working || org.trim().length < 2 || purpose.trim().length < 5} onClick={() => void requestAccess()}>{working ? (fa ? "در حال ارسال…" : "Submitting…") : (fa ? "ثبت درخواست" : "Request access")}</button>
      </div>}
      <button type="button" className={ghost} disabled={working} onClick={() => void refresh()}>{fa ? "بررسی دوباره وضعیت" : "Refresh status"}</button>
    </section>}
    {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {admin && <details open={requests.some((r: any) => r.status === "pending" && !r.is_admin)} className="rounded-2xl border border-slate-200 p-4">
      <summary className="cursor-pointer font-semibold">{fa ? "مدیریت درخواست‌های دسترسی" : "Manage access requests"} ({requests.length}){requests.filter((r: any) => r.status === "pending" && !r.is_admin).length > 0 && <span className="ms-2 rounded-full bg-amber-200 px-2 py-0.5 text-xs font-bold text-amber-900">{requests.filter((r: any) => r.status === "pending" && !r.is_admin).length} {fa ? "در انتظار" : "pending"}</span>}</summary>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button type="button" className={ghost} disabled={working} onClick={() => void refresh()}>{fa ? "تازه‌سازی فهرست" : "Refresh list"}</button>
        {requests.length === 0 && <p className="text-sm text-slate-500">{fa ? "هنوز درخواستی ثبت نشده است." : "No requests yet."}</p>}
      </div>
      <p className="mt-2 text-sm text-slate-600">{fa ? "پیش از تأیید، هویت شرکت را جداگانه بررسی کنید." : "Verify the organization independently before approval."}</p>
      {requests.map((r: any) => <article key={r.user_id} className="mt-3 rounded-xl border p-3 space-y-2 text-sm">
        <p><b>{r.organization_name}</b> · <span dir="ltr">{r.email}</span> · {r.status}</p>
        <p className="whitespace-pre-wrap">{r.purpose}</p>
        {r.is_admin && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-emerald-900">{fa ? "مدیر پیکربندی‌شده است و نیازی به تأیید ندارد." : "Configured administrator: no approval needed."}</p>}
        {!r.is_admin && <div className="flex flex-wrap gap-2">
          {r.status !== "approved" && <button type="button" className={primary} disabled={working} onClick={() => void decide(r.user_id, "approved")}>{fa ? "تأیید" : "Approve"}</button>}
          {r.status === "pending" && <button type="button" className={ghost} disabled={working} onClick={() => void decide(r.user_id, "rejected")}>{fa ? "رد" : "Reject"}</button>}
          {r.status === "approved" && <button type="button" className={ghost} disabled={working} onClick={() => void decide(r.user_id, "revoked")}>{fa ? "لغو مجوز" : "Revoke"}</button>}
        </div>}
      </article>)}
    </details>}
    {status === "approved" && <PharmaWorkspace {...props} />}
  </div>;
}
