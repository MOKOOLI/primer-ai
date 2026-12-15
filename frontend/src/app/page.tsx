"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import Script from "next/script";
import Link from "next/link";
import PharmaResearchTab from "./PharmaResearchTab";
import BioToolsPanel from "./BioToolsPanel";
import type { Lang } from "./i18n";
import { LANGUAGES, isRtl, isLang, EXTRA_T, EXTRA_TUT, EXTRA_LANDING } from "./i18n";

const API = process.env.NEXT_PUBLIC_API_URL || "https://primer-ai.onrender.com";
const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

type TabId = "design" | "qpcr" | "multiplex" | "gibson" | "crispr" | "toolbox" | "explorer" | "tutorial" | "troubleshoot" | "library" | "classroom" | "pharma" | "bio";

/* ------------------------------------------------------------------ */
/* Translations                                                        */
/* ------------------------------------------------------------------ */
const T_CORE: Record<"en" | "fa", Record<string, string>> = {
  en: {
    title: "BioAIFlow", subtitle: "From sequence to scientific insight — in one research workspace.",
    tab_design: "Primer design", tab_qpcr: "RT-qPCR analysis", tab_multiplex: "Multiplex", tab_gibson: "Gibson assembly", tab_crispr: "CRISPR gRNA",
    tab_toolbox: "Toolbox", tab_explorer: "Gene & protein explorer", tab_tutorial: "Learn", tab_troubleshoot: "Troubleshooting", tab_library: "My library", tab_pharma: "Research Data Bank", tab_bio: "Bioinformatics",
    login: "Log in / Sign up", logout: "Log out", deleteAccount: "Delete my account", settings: "Account",
    deleteConfirm: "Delete your account, saved data, classrooms you own, and their submissions? This cannot be undone.",
    loginRequired: "Please log in to use this feature.", networkErr: "Cannot reach the server. It may be waking up (free tier) — try again in ~1 minute.",
    rateLimited: "Too many requests. Please wait a minute.", working: "Working…", wake: "The first request can take up to a minute while the server wakes up.",
    geneSearch: "Gene symbol (e.g. BRCA1)", organism: "Organism", fetchSeq: "Fetch RefSeq mRNA", transcript: "Transcript",
    geneInfo: "CDS {cds} · {n} exons", noAnn: "No exon annotation found for this transcript.",
    sequence: "DNA sequence (FASTA or raw)", seqHint: "Allowed: A C G T N (U is converted to T). Max {max} nt.",
    region: "Design only inside region (optional)", from: "From", to: "To",
    criteriaTitle: "Primer criteria (advanced)", criteriaHint: "Custom Primer3 ranges. Leave this off to keep using the current defaults and prompt.",
    criteriaInvalid: "Check the custom ranges: minimums must be below maximums and values must be within the allowed limits.",
    useCriteria: "Use custom ranges", tmMin: "Tm minimum (°C)", tmOpt: "Tm optimal (°C)", tmMax: "Tm maximum (°C)", tmDiff: "Max pair Tm difference (°C)",
    primerLength: "Primer length (nt)", primerGc: "Primer GC (%)", productRange: "PCR product size (bp)", min: "Min", optimal: "Optimal", max: "Max",
    pairCount: "Primer pairs to return", junctionPreference: "Exon-junction preference", junctionAuto: "Automatic (qPCR-aware)",
    junctionNone: "No preference", junctionRequire: "Require a primer across an exon junction", junctionAvoid: "Avoid primers across exon junctions",
    templateSummary: "Template: {n} nt · GC {gc}%", primerMap: "Primer positions on template",
    primerMapNote: "Exons appear when RefSeq annotation is available. Coordinates are on the input sequence, not the genome.", ampliconGc: "Amplicon GC",
    prompt: "Describe what you want", promptPh: "e.g. Tm 62, product 100-200 bp  /  دما را روی ۶۲ تنظیم کن",
    mode: "Application", mode_standard: "Standard PCR (100–1000 bp)", mode_qpcr: "qPCR (70–150 bp)", mode_sanger: "PCR for Sanger (400–900 bp)",
    qpcr_chemistry: "qPCR chemistry", qpcr_taqman: "TaqMan probe", qpcr_sybr: "SYBR Green (primer pair only)",
    qpcr_chemistry_hint: "TaqMan designs an internal probe; SYBR Green returns primers without a probe.",
    polymerase: "Polymerase profile", pol_taq: "Taq-type", pol_hifi: "High-fidelity (Q5/Phusion)",
    tailLeft: "5′ tail, forward (optional)", tailRight: "5′ tail, reverse (optional)",
    mutation: "Site-directed mutation (optional)", mutationHint: "DNA substitution, 1-based: e.g. A120G → designs mutagenic primers",
    designBtn: "Design primers", detectedTm: "Target Tm", src_llm: "AI-parsed", src_regex: "from your text", src_default: "default", src_custom: "custom ranges",
    noPrimers: "No primers found", noPrimersHelp: "Try a wider product size, a different Tm, or a smaller region. Primer3 says:",
    pair: "Pair", forward: "Forward", reverse: "Reverse", probe: "Probe", tm: "Tm", gc: "GC", len: "nt", size: "Product", anneal: "Annealing",
    hairpin: "Hairpin", selfDimer: "Self-dimer", heteroDimer: "Primer-dimer", endDimer: "3′ end stability",
    risk_low: "low", risk_medium: "medium", risk_high: "high",
    copy: "Copy", copied: "Copied", save: "Save", saved: "Saved", genbank: "GenBank (.gb)", csvIdt: "Order CSV (IDT)", protocol: "PCR protocol",
    blast: "Check specificity (BLAST)", blasting: "Searching NCBI… (1–3 min)", blastNeedsLogin: "Log in to run the specificity check.",
    blastSummary: "{n} predicted product(s) in transcripts: {on} on-target, {other} other.",
    blastNone: "No predicted product found — primers may not match any transcript.", blastNote: "For publication-grade specificity also run NCBI Primer-BLAST.",
    onTarget: "on-target", other: "other", provenance: "Tm: SantaLucia nearest-neighbour, 50 mM Na⁺, 1.5 mM Mg²⁺, 0.6 mM dNTP, 50 nM primer · Primer3 {v}",
    ex_junction_primer: "Primer spans an exon–exon junction (gDNA-safe)", ex_intron_spanning: "Amplicon spans an intron (gDNA product would be larger)",
    ex_none: "No exon junction covered — may amplify genomic DNA", ex_unknown: "No exon annotation (fetch the gene by symbol to enable this check)",
    warn_junction_unavailable: "Exon-junction filtering needs transcript exon annotation. This run was not filtered by junction location.",
    warn_junction_filter_no_pair: "Primer candidates were found, but all crossed an exon junction. Try another junction preference or a wider range.",
    note_tm_diff: "Primer Tm difference is {v} °C.", note_gc_range: "{side} primer GC is {v}% (aim 40–60%).",
    note_clamp_weak: "{side} primer: no G/C in the last 5 bases (weak 3′ clamp).", note_clamp_strong: "{side} primer: ≥4 G/C in the last 5 bases (risk of mispriming).",
    note_run: "{side} primer has a run of 4+ identical bases.", note_structure_high: "A secondary structure is stable near the annealing temperature.",
    note_structure_low: "Hairpins and dimers are weak relative to the annealing temperature.", note_junction_ok: "Spans an exon–exon junction.",
    note_intron_ok: "Amplicon includes an intron, so gDNA would give a longer product.", note_junction_none: "No exon junction covered.",
    note_amplicon_gc: "Amplicon GC is {v}% — consider DMSO or a GC enhancer.",
    warn_tm_out_of_range: "The temperature in your text was outside 40–80 °C and was ignored.", warn_relaxed: "No pair met the requested limits. Tm (±2 °C), primer length (−1/+3 nt), GC (±5%), and max pair ΔTm (+2 °C) were widened; product size was kept.",
    warn_junction_fallback: "Could not place a primer on an exon junction; showing best standard primers.", warn_no_annotation_qpcr: "No exon annotation: use a RefSeq mRNA fetched by gene symbol for junction-aware qPCR design.",
    sdm: "Site-directed mutagenesis primers", sdmHint: "Complementary QuikChange-style pair (mutation centred). Tm = 81.5 + 0.41·GC% − 675/N − %mismatch.",
    sdmOk: "meets Tm ≥ 78 °C, GC ≥ 40%, G/C 3′ end", sdmWeak: "does not meet all criteria — consider a longer primer or Q5-SDM design",
    eff_missense: "missense", eff_synonymous: "synonymous", eff_nonsense: "nonsense (stop gained)", eff_stop_loss: "stop lost",
    protocolTitle: "Suggested starting protocol", additive_high_gc: "High GC amplicon: consider 3–5% DMSO or a GC enhancer.",
    gel: "In-silico gel (illustrative, log scale)", ladder: "Ladder",
    feedbackTitle: "Did this primer pair work in your lab?", fb_success: "Worked", fb_failed: "Failed", fb_dimer: "Dimer / off-target", fb_partial: "Weak / partial",
    fbNotes: "Notes (optional)", fbThanks: "Thank you — logged with your conditions.", fbWhich: "Pair",
    gibsonInsert: "Insert sequence", gibsonVector: "Vector sequence", overlap: "Overlap (bp)", insPos: "Insertion position (0 = vector already linearised)",
    targetTm: "Target Tm of annealing part", gibsonBtn: "Design Gibson primers", overlapSeq: "Vector overlap", annealSeq: "Insert-annealing part",
    overlapTm: "Overlap Tm", junctionPreview: "Junction preview", gibsonHint: "The insert goes between the end and the start of the linearised vector (or at the position you give for a circular vector).",
    enzyme: "Nuclease", pamOverride: "PAM override (IUPAC)", crisprBtn: "Find guides", guideSeq: "Guide (5′→3′)", pam: "PAM", strand: "Strand", position: "Position", score: "Heuristic score",
    cutAt: "Cut at", exon: "exon", showInExplorer: "Show in protein", region_5utr: "5′ UTR", region_3utr: "3′ UTR", region_cds: "CDS", totalGuides: "{n} candidate guides (top 25 shown)",
    mpHint: "One target sequence per line (2–8). Primers are chosen together to avoid cross-dimers and overlapping band sizes.", mpGap: "Min. size gap (bp)", mpBtn: "Design multiplex",
    mpOk: "Compatible set found.", mpBad: "Best set still has conflicts:", mpSize: "size too close", mpDimer: "cross-dimer", target: "Target",
    tmCalc: "Tm calculator", tmBtn: "Calculate", orderFormat: "Order format", companyLabel: "Vendor", nameLabel: "Name", convert: "Convert", recPur: "Recommended purification",
    uniprot: "UniProt accession", loadStruct: "Load AlphaFold structure", orSeq: "…or predict from a protein sequence (ESMFold, ≤400 aa)", predict: "Predict",
    mapTitle: "Transcript map", mapHint: "Click a primer or guide to find its codons in the 3D structure.", hoverHint: "Hover a residue in the structure.",
    mapJunction: "Splice junction", mapTranscriptNote: "Coordinates are on the mature mRNA; intron lengths are not present in this transcript record.",
    residue: "Residue", plddt: "Confidence (pLDDT)", conf_vh: "very high", conf_h: "confident", conf_l: "low", conf_vl: "very low",
    features: "UniProt features here", noFeat: "No annotated feature at this residue.", dnaCodon: "Codon at transcript positions", covers: "Covered by",
    papers: "Literature (Europe PMC)", findPapers: "Find papers", explain: "Explain with sources (AI)", explainNote: "AI summary built only from the sources listed — verify before citing.",
    functionTxt: "Protein function (UniProt)", licenseTxt: "Structure: AlphaFold DB (CC-BY 4.0). Annotations: UniProt. Papers: Europe PMC.",
    noGeneYet: "Fetch a gene in the Primer design tab first, or type a UniProt accession.",
    libEmpty: "No saved primers yet.", libDelete: "Delete", libExport: "Export all (CSV)", legacy: "imported",
    footer: "Primer3 (Untergasser et al., 2012) · NCBI · UniProt · AlphaFold DB · Europe PMC · Open Targets · ChEMBL · RCSB PDB · ClinicalTrials.gov",
    privacyNotice: "Sequences and qPCR data are processed by the Primer AI server. BLAST, ESMFold, and Anthropic AI each ask before sending data outward. Research Data Bank queries public sources (Open Targets, ChEMBL, RCSB, ClinicalTrials.gov, Europe PMC) and may cache results on the server. Docking uploads are temporary and not saved to the bank. Research use only.",
    language: "Language", nav_services: "Services", home: "Home", open_tool: "Open →", privacy: "Privacy", blastConsent: "I agree to send these primers and target details to NCBI for BLAST.",
    aiDisclosure: "Your question is sent to Anthropic. Current-session details are not shared unless you opt in.",
    aiConsent: "I understand my question will be sent to Anthropic.", aiContextConsent: "Also include my current gene, primer and qPCR summary (optional).",
    explainConsent: "I agree to send retrieved UniProt and paper context to Anthropic for this explanation.",
    structureConsent: "I agree to send this protein sequence to ESMFold for structure prediction.",
    reproBundle: "Download reproducibility bundle (JSON)",
    group_design: "Design", group_analyze: "Analyze", group_research: "Research", group_tools: "Tools", group_learn: "Learn & teach",
    hero_kicker: "Molecular biology workbench", hero_lane: "Gene · primers · qPCR · structure",
    tab_classroom: "Classroom", classroom_title: "Classroom", classroom_desc: "Teachers create a class and share its one-time code. Students join, submit their design/qPCR output, and receive feedback.",
    classroom_create: "Create class", classroom_join: "Join with code", classroom_name: "Class name", classroom_code: "Class code",
    classroom_created_code: "Share this join code with students. It is shown only once:", classroom_select: "Select a class", classroom_assignment: "Assignment",
    classroom_assignment_title: "Assignment title", classroom_instructions: "Instructions", classroom_due: "Due date (optional)",
    classroom_publish: "Publish assignment", classroom_submit: "Submit current results", classroom_no_results: "Run a primer design or qPCR analysis first.",
    classroom_submissions: "Student submissions", classroom_review: "Feedback", classroom_grade: "Grade / mark", classroom_save_review: "Save feedback",
    account_tools: "Account security & recovery", auth_email: "Email", auth_password: "Password", auth_register: "Create account", auth_login: "Sign in",
    auth_verify_request: "Resend verification email", auth_reset_request: "Send password-reset email", auth_forgot: "Forgot password?", auth_verify_token: "Verify email", auth_reset_token: "Set new password",
    auth_new_password: "New password", auth_code: "One-time token", auth_export: "Export my data (JSON)", auth_notice: "Email verification and password recovery require SMTP settings on the server.", auth_ok: "Done.",
    classroom_role_teacher: "Teacher", classroom_role_student: "Student", classroom_empty: "No assignments yet.",
    ts_title: "Troubleshooting", ts_desc: "Describe the problem you see in your PCR or cloning experiment.",
    ts_symptom: "Symptom", ts_select: "Select a symptom...", ts_analyze: "Analyze", ts_cause: "Likely Cause", ts_solutions: "Suggested Solutions",
    report: "Download report", reportCsv: "Results CSV", reportPrint: "Open the report and use Print → Save as PDF.",
    report_title_design: "Primer design report", report_title_qpcr: "RT-qPCR analysis report", report_generated: "Generated",
    report_inputs: "Inputs", report_results: "Results", report_method: "Method & provenance", report_cite: "How to cite the tools",
    qpcr_controls: "Controls (NTC / −RT)", qpcr_curves: "Standard curves", qpcr_type: "Type", qpcr_status: "Status", qpcr_note: "Note",
    qpcr_slope: "Slope", qpcr_eff: "Efficiency", qpcr_r2: "R²", st_pass: "pass", st_warn: "check", st_fail: "fail",
    qpcr_types_hint: "Optional columns: type (sample, ntc, nrt / -RT, standard) and quantity (for standard-curve dilutions).",
    chat_title: "Bioinformatics & Molecular Biology Assistant", chat_open: "Ask BioAI", chat_ph: "Describe your research question or paste a result…", chat_send: "Send",
    chat_clear: "New chat", chat_ctx: "Optionally share your current gene, sequence and analysis results", chat_disabled: "The AI assistant is not enabled on this server.",
    chat_note: "AI can be wrong. Verify methods, identifiers and conclusions before publication or lab use.",
    chat_hello: "Hello! I can help choose an analysis workflow, explain sequence or RNA-seq results, interpret pathway enrichment, review qPCR quality, and clarify molecular-biology methods. Tell me your goal and what data you have.",
    chat_s1: "Help me choose a workflow for a DNA or protein FASTA sequence.", chat_s2: "How should I interpret RNA-seq differential-expression results and QC?", chat_s3: "Explain pathway enrichment results, adjusted p-values and limitations.",
    qpcr_title: "RT-qPCR Ct analysis", qpcr_desc: "Upload or paste one well per row. The comparative ΔΔCt method assumes near-100% and similar amplification efficiencies; use cDNA Ct values and a validated reference target.",
    qpcr_model_label: "Expression model", qpcr_model_ddct: "Comparative ΔΔCt", qpcr_model_pfaffl: "Pfaffl (standard-curve corrected)",
    qpcr_pfaffl_hint: "Pfaffl needs at least 3 standard-curve dilution levels for every target and the reference assay.",
    qpcr_stats: "Biological-replicate statistics", qpcr_stats_note: "Welch test on biological samples, not technical wells. Exploratory only; no multiple-testing correction.",
    qpcr_stat_group: "Comparison", qpcr_stat_n: "n (control / group)", qpcr_stat_diff: "Mean difference", qpcr_stat_ci: "95% CI", qpcr_stat_p: "p-value", qpcr_stat_tested: "Tested value",
    qpcr_csv_label: "Ct data (CSV)", qpcr_csv_hint: "Required columns: sample, target, ct. Optional: group, replicate. Use a blank Ct or Undetermined for no amplification.",
    qpcr_csv_example: "sample,target,ct,group,replicate,type,quantity\ncontrol_1,ACTB,20.1,control,1,sample,\ncontrol_1,GENE_X,25.0,control,1,sample,\ntreated_1,ACTB,20.3,treated,1,sample,\ntreated_1,GENE_X,22.4,treated,1,sample,\nNTC,GENE_X,,,,ntc,\nRT_minus,GENE_X,,,,nrt,",
    qpcr_upload: "Choose CSV file", qpcr_control_group: "Control group", qpcr_reference_target: "Reference target",
    qpcr_analyze: "Analyze Ct data", qpcr_results: "Expression results", qpcr_sample_results: "Per-sample results",
    qpcr_qc: "Replicate QC", qpcr_group: "Group", qpcr_sample: "Sample", qpcr_target: "Target", qpcr_samples: "Samples",
    qpcr_mean_delta: "Mean ΔCt", qpcr_ddct: "ΔΔCt", qpcr_fold: "Fold change vs control",
    qpcr_mean_ct: "Mean Ct", qpcr_sd_ct: "SD Ct", qpcr_n: "Replicates", qpcr_warnings: "QC notes",
    qpcr_bad_csv: "CSV needs sample, target, and ct columns. Check the header names and numeric Ct values.",
    qpcr_empty: "No complete target/reference sample pairs were available.",
  },
  fa: {
    title: "BioAIFlow", subtitle: "از توالی تا بینش علمی؛ در یک فضای یکپارچه پژوهشی.",
    tab_design: "طراحی پرایمر", tab_qpcr: "تحلیل RT-qPCR", tab_multiplex: "مولتی‌پلکس", tab_gibson: "مونتاژ Gibson", tab_crispr: "CRISPR gRNA",
    tab_toolbox: "ابزارها", tab_explorer: "کاوشگر ژن و پروتئین", tab_tutorial: "آموزش", tab_troubleshoot: "عیب‌یابی", tab_library: "کتابخانه من", tab_pharma: "بانک داده پژوهشی", tab_bio: "بیوانفورماتیک",
    login: "ورود / ثبت‌نام", logout: "خروج", deleteAccount: "حذف حساب من", settings: "حساب کاربری",
    deleteConfirm: "حساب، داده‌های ذخیره‌شده، کلاس‌هایی که ساخته‌اید و تحویل‌های آن‌ها حذف شود؟ این کار برگشت‌پذیر نیست.",
    loginRequired: "برای استفاده از این قابلیت وارد شوید.", networkErr: "اتصال به سرور برقرار نشد. ممکن است سرور در حال بیدار شدن باشد (پلن رایگان) — حدود ۱ دقیقه بعد دوباره تلاش کنید.",
    rateLimited: "درخواست‌ها زیاد بود. یک دقیقه صبر کنید.", working: "در حال پردازش…", wake: "اولین درخواست ممکن است تا یک دقیقه طول بکشد (بیدار شدن سرور).",
    geneSearch: "نماد ژن (مثلاً BRCA1)", organism: "گونه", fetchSeq: "دریافت mRNA مرجع (RefSeq)", transcript: "ترنسکریپت",
    geneInfo: "CDS {cds} · {n} اگزون", noAnn: "برای این ترنسکریپت اطلاعات اگزون یافت نشد.",
    sequence: "توالی DNA (FASTA یا خام)", seqHint: "مجاز: A C G T N (U به T تبدیل می‌شود). حداکثر {max} نوکلئوتید.",
    region: "طراحی فقط داخل بازه (اختیاری)", from: "از", to: "تا",
    criteriaTitle: "معیارهای پرایمر (پیشرفته)", criteriaHint: "بازه‌های سفارشی Primer3. اگر خاموش باشد، تنظیمات فعلی و متن درخواست استفاده می‌شود.",
    criteriaInvalid: "بازه‌های سفارشی را بررسی کنید: حداقل باید از حداکثر کمتر باشد و مقدارها در محدوده‌ی مجاز باشند.",
    useCriteria: "استفاده از بازه‌های سفارشی", tmMin: "حداقل Tm (°C)", tmOpt: "Tm بهینه (°C)", tmMax: "حداکثر Tm (°C)", tmDiff: "حداکثر اختلاف Tm جفت (°C)",
    primerLength: "طول پرایمر (nt)", primerGc: "GC پرایمر (%)", productRange: "اندازه‌ی محصول PCR (bp)", min: "حداقل", optimal: "بهینه", max: "حداکثر",
    pairCount: "تعداد جفت پرایمر", junctionPreference: "ترجیح اتصال اگزونی", junctionAuto: "خودکار (متناسب با qPCR)",
    junctionNone: "بدون ترجیح", junctionRequire: "قرارگیری یک پرایمر روی اتصال اگزونی الزامی باشد", junctionAvoid: "پرایمر روی اتصال اگزونی نباشد",
    templateSummary: "توالی الگو: {n} nt · GC {gc}٪", primerMap: "جایگاه پرایمرها روی توالی الگو",
    primerMapNote: "اگزون‌ها در صورت وجود حاشیه‌نویسی RefSeq نمایش داده می‌شوند. مختصات برای توالی ورودی است، نه ژنوم.", ampliconGc: "GC آمپلیکون",
    prompt: "چه می‌خواهید؟", promptPh: "مثلاً: دما را روی ۶۲ تنظیم کن، محصول ۱۰۰ تا ۲۰۰ bp  /  Tm 62",
    mode: "کاربرد", mode_standard: "PCR معمولی (۱۰۰ تا ۱۰۰۰ bp)", mode_qpcr: "qPCR (۷۰ تا ۱۵۰ bp)", mode_sanger: "PCR برای سنگر (۴۰۰ تا ۹۰۰ bp)",
    qpcr_chemistry: "روش qPCR", qpcr_taqman: "پروب TaqMan", qpcr_sybr: "SYBR Green (فقط جفت پرایمر)",
    qpcr_chemistry_hint: "در TaqMan پروب داخلی هم طراحی می‌شود؛ در SYBR Green فقط پرایمرها برگردانده می‌شوند.",
    polymerase: "نوع پلیمراز", pol_taq: "از نوع Taq", pol_hifi: "دقت بالا (Q5/Phusion)",
    tailLeft: "دنباله ′5 پرایمر رفت (اختیاری)", tailRight: "دنباله ′5 پرایمر برگشت (اختیاری)",
    mutation: "موتاسیون هدفمند (اختیاری)", mutationHint: "جایگزینی DNA با شماره‌ی ۱-مبنا، مثلاً A120G ← طراحی پرایمر موتاژنیک",
    designBtn: "طراحی پرایمر", detectedTm: "Tm هدف", src_llm: "تحلیل هوشمند", src_regex: "از متن شما", src_default: "پیش‌فرض", src_custom: "بازه‌های سفارشی",
    noPrimers: "پرایمری پیدا نشد", noPrimersHelp: "محدوده‌ی اندازه‌ی محصول را بازتر کنید، Tm دیگری بدهید یا بازه‌ی کوچک‌تری بگیرید. پاسخ Primer3:",
    pair: "جفت", forward: "رفت", reverse: "برگشت", probe: "پروب", tm: "Tm", gc: "GC", len: "nt", size: "محصول", anneal: "دمای اتصال",
    hairpin: "سنجاقی", selfDimer: "دایمر خودی", heteroDimer: "دایمر بین پرایمرها", endDimer: "پایداری انتهای ′3",
    risk_low: "کم", risk_medium: "متوسط", risk_high: "زیاد",
    copy: "کپی", copied: "کپی شد", save: "ذخیره", saved: "ذخیره شد", genbank: "GenBank (.gb)", csvIdt: "فایل سفارش (IDT)", protocol: "پروتکل PCR",
    blast: "بررسی اختصاصیت (BLAST)", blasting: "در حال جستجو در NCBI… (۱ تا ۳ دقیقه)", blastNeedsLogin: "برای بررسی اختصاصیت وارد شوید.",
    blastSummary: "{n} محصول پیش‌بینی‌شده در ترنسکریپت‌ها: {on} هدف اصلی، {other} سایر.",
    blastNone: "محصولی پیش‌بینی نشد — شاید پرایمرها با هیچ ترنسکریپتی جفت نمی‌شوند.", blastNote: "برای اختصاصیت در سطح مقاله، Primer-BLAST ی NCBI را هم اجرا کنید.",
    onTarget: "هدف اصلی", other: "سایر", provenance: "Tm: روش نزدیک‌ترین همسایه (SantaLucia)، ۵۰ mM Na⁺، ۱٫۵ mM Mg²⁺، ۰٫۶ mM dNTP، ۵۰ nM پرایمر · Primer3 {v}",
    ex_junction_primer: "پرایمر روی اتصال اگزون–اگزون قرار دارد (ایمن از DNA ژنومی)", ex_intron_spanning: "آمپلیکون از اینترون عبور می‌کند (محصول ژنومی بزرگ‌تر می‌شود)",
    ex_none: "هیچ اتصال اگزونی پوشش داده نشده — ممکن است DNA ژنومی را هم تکثیر کند", ex_unknown: "اطلاعات اگزون موجود نیست (ژن را با نماد دریافت کنید)",
    warn_junction_unavailable: "برای فیلتر اتصال اگزونی، حاشیه‌نویسی اگزون ترنسکریپت لازم است. این نوبت بر اساس محل اتصال فیلتر نشد.",
    warn_junction_filter_no_pair: "پرایمر پیدا شد، اما همه از اتصال اگزونی عبور می‌کردند. ترجیح اتصال یا بازه‌ها را تغییر دهید.",
    note_tm_diff: "اختلاف Tm پرایمرها {v} درجه است.", note_gc_range: "GC پرایمر {side} برابر {v}٪ است (هدف ۴۰ تا ۶۰٪).",
    note_clamp_weak: "پرایمر {side}: در ۵ باز آخر G/C ندارد (گیره‌ی ′3 ضعیف).", note_clamp_strong: "پرایمر {side}: بیش از ۴ باز G/C در ۵ باز آخر (خطر اتصال نادرست).",
    note_run: "پرایمر {side} توالی ۴ باز یکسان یا بیشتر پشت‌سرهم دارد.", note_structure_high: "یک ساختار ثانویه نزدیک دمای اتصال پایدار است.",
    note_structure_low: "سنجاقی و دایمرها نسبت به دمای اتصال ضعیف‌اند.", note_junction_ok: "روی اتصال اگزون–اگزون قرار دارد.",
    note_intron_ok: "آمپلیکون اینترون دارد؛ محصول ژنومی بزرگ‌تر خواهد بود.", note_junction_none: "اتصال اگزونی پوشش داده نشده.",
    note_amplicon_gc: "GC آمپلیکون {v}٪ است — DMSO یا GC enhancer را در نظر بگیرید.",
    warn_tm_out_of_range: "دمای نوشته‌شده در متن خارج از ۴۰ تا ۸۰ درجه بود و نادیده گرفته شد.", warn_relaxed: "با محدودیت‌های درخواستی جفتی پیدا نشد. Tm (۲ درجه)، طول پرایمر (۱−/۳+ nt)، GC (۵٪) و اختلاف Tm جفت (۲ درجه) کمی بازتر شد؛ اندازه‌ی محصول ثابت ماند.",
    warn_junction_fallback: "پرایمر روی اتصال اگزونی پیدا نشد؛ بهترین پرایمرهای معمولی نمایش داده می‌شود.", warn_no_annotation_qpcr: "اطلاعات اگزون نیست: برای qPCR مبتنی بر اتصال اگزونی، mRNA مرجع را با نماد ژن دریافت کنید.",
    sdm: "پرایمرهای موتاژنز هدفمند", sdmHint: "جفت مکمل به سبک QuikChange (موتاسیون در مرکز). Tm = 81.5 + 0.41·GC% − 675/N − %mismatch.",
    sdmOk: "شرایط Tm ≥ ۷۸، GC ≥ ۴۰٪ و انتهای G/C برقرار است", sdmWeak: "همه‌ی شرایط برقرار نیست — پرایمر بلندتر یا طراحی Q5-SDM را در نظر بگیرید",
    eff_missense: "تغییر اسیدآمینه (missense)", eff_synonymous: "هم‌معنا (synonymous)", eff_nonsense: "توقف زودرس (nonsense)", eff_stop_loss: "از دست رفتن کدون توقف",
    protocolTitle: "پروتکل پیشنهادی (نقطه‌ی شروع)", additive_high_gc: "آمپلیکون پر-GC: DMSO ۳ تا ۵٪ یا GC enhancer را در نظر بگیرید.",
    gel: "ژل شبیه‌سازی‌شده (نمایشی، مقیاس لگاریتمی)", ladder: "لدر",
    feedbackTitle: "آیا این جفت پرایمر در آزمایشگاه شما کار کرد؟", fb_success: "کار کرد", fb_failed: "کار نکرد", fb_dimer: "دایمر / غیراختصاصی", fb_partial: "ضعیف / ناقص",
    fbNotes: "توضیحات (اختیاری)", fbThanks: "سپاس — همراه با شرایط شما ثبت شد.", fbWhich: "جفت",
    gibsonInsert: "توالی قطعه (Insert)", gibsonVector: "توالی وکتور", overlap: "همپوشانی (bp)", insPos: "جای درج (۰ = وکتور از قبل خطی شده)",
    targetTm: "Tm هدف بخش اتصال", gibsonBtn: "طراحی پرایمر Gibson", overlapSeq: "همپوشانی وکتور", annealSeq: "بخش متصل به قطعه",
    overlapTm: "Tm همپوشانی", junctionPreview: "پیش‌نمایش محل اتصال", gibsonHint: "قطعه بین انتهای وکتور خطی‌شده و ابتدای آن قرار می‌گیرد (یا در جایی که برای وکتور حلقوی مشخص می‌کنید).",
    enzyme: "نوکلئاز", pamOverride: "جایگزینی PAM (IUPAC)", crisprBtn: "یافتن گایدها", guideSeq: "گاید (′5→′3)", pam: "PAM", strand: "رشته", position: "موقعیت", score: "امتیاز ابتکاری",
    cutAt: "محل برش", exon: "اگزون", showInExplorer: "نمایش در پروتئین", region_5utr: "′5 UTR", region_3utr: "′3 UTR", region_cds: "CDS", totalGuides: "{n} گاید کاندید (۲۵ مورد برتر)",
    mpHint: "هر خط یک توالی هدف (۲ تا ۸ مورد). پرایمرها با هم انتخاب می‌شوند تا دایمر متقابل و باندهای هم‌اندازه نداشته باشیم.", mpGap: "حداقل فاصله‌ی اندازه (bp)", mpBtn: "طراحی مولتی‌پلکس",
    mpOk: "مجموعه‌ی سازگار پیدا شد.", mpBad: "بهترین مجموعه هنوز تداخل دارد:", mpSize: "اندازه‌ها بسیار نزدیک", mpDimer: "دایمر متقابل", target: "هدف",
    tmCalc: "محاسبه‌گر Tm", tmBtn: "محاسبه", orderFormat: "فرمت سفارش", companyLabel: "شرکت", nameLabel: "نام", convert: "تبدیل", recPur: "خالص‌سازی پیشنهادی",
    uniprot: "شناسه‌ی UniProt", loadStruct: "بارگذاری ساختار AlphaFold", orSeq: "…یا پیش‌بینی از توالی پروتئین (ESMFold، حداکثر ۴۰۰ aa)", predict: "پیش‌بینی",
    mapTitle: "نقشه‌ی ترنسکریپت", mapHint: "روی پرایمر یا گاید کلیک کنید تا کدون‌های آن را در ساختار سه‌بعدی ببینید.", hoverHint: "موس را روی یک residue ببرید.",
    mapJunction: "اتصال اگزون‌ها", mapTranscriptNote: "مختصات بر اساس mRNA بالغ است؛ طول اینترون‌ها در رکورد این ترنسکریپت وجود ندارد.",
    residue: "residue", plddt: "اطمینان (pLDDT)", conf_vh: "بسیار بالا", conf_h: "بالا", conf_l: "کم", conf_vl: "بسیار کم",
    features: "ویژگی‌های UniProt در این نقطه", noFeat: "ویژگی ثبت‌شده‌ای در این residue نیست.", dnaCodon: "کدون در موقعیت‌های ترنسکریپت", covers: "پوشش داده‌شده توسط",
    papers: "مقالات (Europe PMC)", findPapers: "یافتن مقالات", explain: "توضیح با منبع (هوش مصنوعی)", explainNote: "خلاصه فقط از منابع فهرست‌شده ساخته شده — پیش از ارجاع بررسی کنید.",
    functionTxt: "عملکرد پروتئین (UniProt)", licenseTxt: "ساختار: AlphaFold DB (CC-BY 4.0). حاشیه‌نویسی: UniProt. مقالات: Europe PMC.",
    noGeneYet: "ابتدا در تب طراحی پرایمر یک ژن دریافت کنید یا شناسه‌ی UniProt را بنویسید.",
    libEmpty: "هنوز پرایمری ذخیره نشده.", libDelete: "حذف", libExport: "خروجی همه (CSV)", legacy: "قدیمی",
    footer: "Primer3 (Untergasser et al., 2012) · NCBI · UniProt · AlphaFold DB · Europe PMC · Open Targets · ChEMBL · RCSB PDB · ClinicalTrials.gov",
    privacyNotice: "توالی‌ها و داده‌های qPCR روی سرور Primer AI پردازش می‌شوند. BLAST، ESMFold و Anthropic پیش از ارسال داده به بیرون اجازه می‌گیرند. بانک داده پژوهشی منابع عمومی (Open Targets، ChEMBL، RCSB، ClinicalTrials.gov، Europe PMC) را می‌خواند و ممکن است نتیجه را در سرور cache کند. آپلود داکینگ موقت است و در بانک ذخیره نمی‌شود. فقط برای پژوهش.",
    language: "زبان", nav_services: "خدمات", home: "خانه", open_tool: "← باز کردن", privacy: "حریم خصوصی", blastConsent: "موافقم این پرایمرها و اطلاعات هدف برای BLAST به NCBI فرستاده شوند.",
    aiDisclosure: "پرسش شما به Anthropic فرستاده می‌شود. جزئیات این نشست فقط با انتخاب شما ارسال می‌شوند.",
    aiConsent: "می‌دانم پرسشم به Anthropic فرستاده می‌شود.", aiContextConsent: "خلاصه‌ی ژن، پرایمر و qPCR فعلی هم ارسال شود (اختیاری).",
    explainConsent: "موافقم اطلاعات بازیابی‌شده از UniProt و مقاله‌ها برای این توضیح به Anthropic فرستاده شود.",
    structureConsent: "موافقم این توالی پروتئین برای پیش‌بینی ساختار به ESMFold فرستاده شود.",
    reproBundle: "دانلود بسته‌ی بازتولید تحلیل (JSON)",
    group_design: "طراحی", group_analyze: "تحلیل", group_research: "پژوهش", group_tools: "ابزارها", group_learn: "آموزش و کلاس",
    hero_kicker: "میز کار زیست‌شناسی مولکولی", hero_lane: "ژن · پرایمر · qPCR · ساختار",
    tab_classroom: "کلاس", classroom_title: "فضای کلاس", classroom_desc: "استاد کلاس می‌سازد و کد یک‌بارنمایش را به دانشجوها می‌دهد. دانشجو نتیجه‌ی طراحی/qPCR را تحویل می‌دهد و بازخورد می‌گیرد.",
    classroom_create: "ساخت کلاس", classroom_join: "عضویت با کد", classroom_name: "نام کلاس", classroom_code: "کد کلاس",
    classroom_created_code: "این کد را با دانشجوها به اشتراک بگذارید؛ فقط همین یک‌بار نمایش داده می‌شود:", classroom_select: "انتخاب کلاس", classroom_assignment: "تکلیف",
    classroom_assignment_title: "عنوان تکلیف", classroom_instructions: "راهنما", classroom_due: "مهلت (اختیاری)",
    classroom_publish: "ثبت تکلیف", classroom_submit: "تحویل نتایج فعلی", classroom_no_results: "اول طراحی پرایمر یا تحلیل qPCR را اجرا کنید.",
    classroom_submissions: "تحویل‌های دانشجویان", classroom_review: "بازخورد", classroom_grade: "نمره / ارزیابی", classroom_save_review: "ذخیره‌ی بازخورد",
    account_tools: "امنیت حساب و بازیابی", auth_email: "ایمیل", auth_password: "گذرواژه", auth_register: "ساخت حساب", auth_login: "ورود",
    auth_verify_request: "ارسال دوباره‌ی ایمیل تأیید", auth_reset_request: "ارسال ایمیل بازنشانی گذرواژه", auth_forgot: "گذرواژه را فراموش کرده‌اید؟", auth_verify_token: "تأیید ایمیل", auth_reset_token: "ثبت گذرواژه‌ی جدید",
    auth_new_password: "گذرواژه‌ی جدید", auth_code: "توکن یک‌بارمصرف", auth_export: "خروجی داده‌های من (JSON)", auth_notice: "تأیید ایمیل و بازیابی گذرواژه به تنظیم SMTP در سرور نیاز دارد.", auth_ok: "انجام شد.",
    classroom_role_teacher: "استاد", classroom_role_student: "دانشجو", classroom_empty: "هنوز تکلیفی ثبت نشده است.",
    ts_title: "عیب‌یابی", ts_desc: "مشکلی که در آزمایش PCR یا کلونینگ خود می‌بینید را توصیف کنید.",
    ts_symptom: "علامت", ts_select: "یک علامت انتخاب کنید...", ts_analyze: "تحلیل", ts_cause: "علت احتمالی", ts_solutions: "راه‌حل‌های پیشنهادی",
    report: "دانلود گزارش", reportCsv: "CSV نتایج", reportPrint: "گزارش را باز کنید و با Print → Save as PDF ذخیره کنید.",
    report_title_design: "گزارش طراحی پرایمر", report_title_qpcr: "گزارش تحلیل RT-qPCR", report_generated: "تاریخ تهیه",
    report_inputs: "ورودی‌ها", report_results: "نتایج", report_method: "روش و منشأ داده", report_cite: "ارجاع به ابزارها",
    qpcr_controls: "کنترل‌ها (NTC / −RT)", qpcr_curves: "منحنی‌های استاندارد", qpcr_type: "نوع", qpcr_status: "وضعیت", qpcr_note: "توضیح",
    qpcr_slope: "شیب", qpcr_eff: "بازده", qpcr_r2: "R²", st_pass: "قبول", st_warn: "بررسی شود", st_fail: "رد",
    qpcr_types_hint: "ستون‌های اختیاری: type (sample، ntc، nrt یا -RT، standard) و quantity (برای رقت‌های منحنی استاندارد).",
    chat_title: "دستیار بیوانفورماتیک و زیست‌شناسی مولکولی", chat_open: "دستیار هوشمند", chat_ph: "سؤال پژوهشی را بنویسید یا نتیجه را وارد کنید…", chat_send: "ارسال",
    chat_clear: "گفت‌وگوی جدید", chat_ctx: "در صورت تمایل ژن، توالی و نتایج تحلیل فعلی را ارسال کنید", chat_disabled: "دستیار هوشمند روی سرور فعال نیست.",
    chat_note: "پاسخ AI ممکن است اشتباه باشد. روش‌ها، شناسه‌ها و نتیجه‌گیری‌ها را پیش از انتشار یا کار آزمایشگاهی بررسی کنید.",
    chat_hello: "سلام! می‌توانم در انتخاب مسیر تحلیل، توضیح نتایج توالی و RNA-seq، تفسیر غنی‌سازی مسیرها، بررسی کیفیت qPCR و روش‌های زیست‌شناسی مولکولی کمک کنم. هدف و داده‌ای را که دارید توضیح دهید.",
    chat_s1: "برای تحلیل یک توالی DNA یا پروتئین FASTA چه مسیری را پیشنهاد می‌کنی؟", chat_s2: "نتایج بیان افتراقی RNA-seq و کنترل کیفیت آن را چگونه تفسیر کنم؟", chat_s3: "نتایج غنی‌سازی مسیرها، p-value تعدیل‌شده و محدودیت‌ها را توضیح بده.",
    qpcr_title: "تحلیل Ct در RT-qPCR", qpcr_desc: "برای هر چاهک یک ردیف بارگذاری یا جای‌گذاری کنید. روش مقایسه‌ای ΔΔCt فرض می‌کند بازده تکثیر نزدیک ۱۰۰٪ و بین assayها مشابه است؛ از Ct مربوط به cDNA و ژن مرجع اعتبارسنجی‌شده استفاده کنید.",
    qpcr_model_label: "مدل بیان", qpcr_model_ddct: "روش مقایسه‌ای ΔΔCt", qpcr_model_pfaffl: "Pfaffl با اصلاح منحنی استاندارد",
    qpcr_pfaffl_hint: "برای Pfaffl باید برای هر هدف و ژن مرجع حداقل ۳ سطح رقت منحنی استاندارد وارد شود.",
    qpcr_stats: "آمار تکرارهای زیستی", qpcr_stats_note: "آزمون Welch روی نمونه‌های زیستی است، نه چاهک‌های فنی. اکتشافی است و اصلاح آزمون‌های متعدد ندارد.",
    qpcr_stat_group: "مقایسه", qpcr_stat_n: "n (کنترل / گروه)", qpcr_stat_diff: "اختلاف میانگین", qpcr_stat_ci: "بازه اطمینان ۹۵٪", qpcr_stat_p: "مقدار p", qpcr_stat_tested: "متغیر آزمون‌شده",
    qpcr_csv_label: "داده‌های Ct (CSV)", qpcr_csv_hint: "ستون‌های لازم: sample، target، ct. ستون‌های اختیاری: group، replicate. برای عدم تکثیر Ct را خالی یا Undetermined بگذارید.",
    qpcr_csv_example: "sample,target,ct,group,replicate,type,quantity\ncontrol_1,ACTB,20.1,control,1,sample,\ncontrol_1,GENE_X,25.0,control,1,sample,\ntreated_1,ACTB,20.3,treated,1,sample,\ntreated_1,GENE_X,22.4,treated,1,sample,\nNTC,GENE_X,,,,ntc,\nRT_minus,GENE_X,,,,nrt,",
    qpcr_upload: "انتخاب فایل CSV", qpcr_control_group: "گروه کنترل", qpcr_reference_target: "ژن مرجع",
    qpcr_analyze: "تحلیل داده Ct", qpcr_results: "نتایج بیان", qpcr_sample_results: "نتایج هر نمونه",
    qpcr_qc: "کنترل تکرارها", qpcr_group: "گروه", qpcr_sample: "نمونه", qpcr_target: "هدف", qpcr_samples: "نمونه‌ها",
    qpcr_mean_delta: "میانگین ΔCt", qpcr_ddct: "ΔΔCt", qpcr_fold: "تغییر بیان نسبت به کنترل",
    qpcr_mean_ct: "میانگین Ct", qpcr_sd_ct: "انحراف معیار Ct", qpcr_n: "تکرارها", qpcr_warnings: "نکات کنترل کیفیت",
    qpcr_bad_csv: "CSV باید ستون‌های sample، target و ct داشته باشد. نام سرستون‌ها و عددی بودن Ct را بررسی کنید.",
    qpcr_empty: "جفت کامل هدف و ژن مرجع برای محاسبه پیدا نشد.",
  },
};
const T = {
  ...T_CORE,
  ...Object.fromEntries(Object.entries(EXTRA_T).map(([code, dict]) => [code, { ...T_CORE.en, ...dict }])),
} as Record<Lang, Record<string, string>>;

const TUT_CORE: Record<"en" | "fa", { h: string; p: string }[]> = {
  en: [
    { h: "What a primer must do", p: "Forward and reverse primers bracket the DNA you amplify. Good pairs have similar Tm (within ~2 °C), 40–60% GC, a mild G/C 3′ end, and no stable hairpins or primer-dimers." },
    { h: "Tm and annealing", p: "Tm is the temperature where half of the primer is bound. For Taq-type enzymes anneal ≈ 5 °C below the lower Tm; high-fidelity enzymes often anneal at or near Tm — confirm with your vendor's calculator." },
    { h: "Secondary structures", p: "A hairpin or dimer is a problem when it stays stable at your annealing temperature. Primer AI compares each structure's melting temperature and ΔG with your annealing temperature." },
    { h: "qPCR and gDNA", p: "To avoid amplifying genomic DNA, put one primer across an exon–exon junction or choose an amplicon that spans an intron. Fetch the gene by symbol so Primer AI knows the exon boundaries." },
    { h: "Cloning and mutagenesis", p: "Gibson primers = vector overlap + insert-annealing part. Mutagenic primers carry the mismatch in the middle, flanked by 10–20 matching bases on each side." },
    { h: "Always validate", p: "Check specificity (BLAST / Primer-BLAST), run a gradient PCR, and report conditions. Tell us whether a pair worked — it improves future suggestions." },
  ],
  fa: [
    { h: "پرایمر باید چه کند؟", p: "پرایمر رفت و برگشت دو طرف ناحیه‌ی تکثیر را مشخص می‌کنند. جفت خوب: Tm مشابه (حدود ۲ درجه)، GC بین ۴۰ تا ۶۰٪، انتهای ′3 با G/C ملایم، و بدون سنجاقی یا دایمر پایدار." },
    { h: "Tm و دمای اتصال", p: "Tm دمایی است که نیمی از پرایمر متصل است. برای آنزیم‌های نوع Taq دمای اتصال حدود ۵ درجه کمتر از Tm کوچک‌تر است؛ آنزیم‌های دقت‌بالا اغلب نزدیک Tm کار می‌کنند — با ماشین‌حساب سازنده تأیید کنید." },
    { h: "ساختارهای ثانویه", p: "سنجاقی یا دایمر وقتی مشکل است که در دمای اتصال شما پایدار بماند. Primer AI دمای ذوب و ΔG هر ساختار را با دمای اتصال مقایسه می‌کند." },
    { h: "qPCR و DNA ژنومی", p: "برای جلوگیری از تکثیر DNA ژنومی، یک پرایمر را روی اتصال اگزون–اگزون بگذارید یا آمپلیکونی انتخاب کنید که اینترون را پوشش دهد. ژن را با نماد دریافت کنید تا مرز اگزون‌ها معلوم باشد." },
    { h: "کلونینگ و موتاژنز", p: "پرایمر Gibson = همپوشانی وکتور + بخش متصل به قطعه. پرایمر موتاژنیک عدم‌تطابق را در وسط دارد و ۱۰ تا ۲۰ باز مطابق در دو طرفش." },
    { h: "همیشه اعتبارسنجی کنید", p: "اختصاصیت را (BLAST / Primer-BLAST) بررسی کنید، PCR گرادیانی بزنید و شرایط را گزارش دهید. نتیجه‌ی آزمایشگاهی را با ما به اشتراک بگذارید تا پیشنهادها بهتر شوند." },
  ],
};
const TUT = { ...TUT_CORE, ...EXTRA_TUT } as Record<Lang, { h: string; p: string }[]>;

const ORGS = ["Homo sapiens", "Mus musculus", "Rattus norvegicus", "Danio rerio", "Arabidopsis thaliana", "Drosophila melanogaster",
  "Saccharomyces cerevisiae", "Caenorhabditis elegans", "Gallus gallus", "Bos taurus", "Sus scrofa", "Oryza sativa"];

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */
const fmt = (s: string = "", p: Record<string, any> = {}) => s.replace(/\{(\w+)\}/g, (_, k) => String(p[k] ?? ""));
const norm = (s: string) => s.split("\n").filter((l) => !l.trim().startsWith(">")).join("").replace(/[\s\d]/g, "").toUpperCase().replace(/U/g, "T");
function parseQpcrCsv(text: string) {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"' && quoted && text[i + 1] === '"') { cell += '"'; i++; }
    else if (c === '"') quoted = !quoted;
    else if (c === "," && !quoted) { row.push(cell); cell = ""; }
    else if ((c === "\n" || c === "\r") && !quoted) {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((v) => v.trim())) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((v) => v.trim())) rows.push(row);
  if (rows.length < 2) throw new Error("empty");
  const headers = rows[0].map((h) => h.replace(/^\uFEFF/, "").trim().toLowerCase().replace(/[\s_-]+/g, ""));
  const find = (...names: string[]) => headers.findIndex((h) => names.includes(h));
  const sampleI = find("sample", "samplename", "sampleid");
  const targetI = find("target", "targetname", "assay", "gene");
  const ctI = find("ct", "cq", "thresholdcycle");
  const groupI = find("group", "condition", "treatment");
  const repI = find("replicate", "rep", "technicalreplicate");
  const typeI = find("type", "welltype", "task", "role");
  const qtyI = find("quantity", "qty", "copies", "concentration", "input");
  if (sampleI < 0 || targetI < 0 || ctI < 0) throw new Error("headers");
  const data = rows.slice(1).filter((r) => r.some((v) => v.trim()));
  if (data.length > 2000) throw new Error("limit");
  return data.map((r) => {
    const sample = (r[sampleI] || "").trim(), target = (r[targetI] || "").trim();
    const group = groupI >= 0 ? (r[groupI] || "").trim() : "control";
    const rawCt = (r[ctI] || "").trim();
    const ct = !rawCt || /^(undetermined|undet|na|n\/a|no ct)$/i.test(rawCt) ? null : Number(rawCt);
    if (!sample || !target || (ct !== null && !Number.isFinite(ct))) throw new Error("row");
    const rawType = typeI >= 0 ? (r[typeI] || "").trim().toLowerCase().replace(/\s+/g, "") : "";
    const well_type = !rawType || rawType === "unknown" ? "sample" : rawType === "-rt" || rawType === "nort" || rawType === "no-rt" || rawType === "minusrt" ? "nrt" : rawType === "std" ? "standard" : rawType;
    const rawQty = qtyI >= 0 ? (r[qtyI] || "").trim() : "";
    const quantity = rawQty ? Number(rawQty) : null;
    if (quantity !== null && !Number.isFinite(quantity)) throw new Error("row");
    return { sample, target, ct, group: group || "control", replicate: repI >= 0 ? (r[repI] || "").trim() : "", well_type, quantity };
  });
}
const AA3: Record<string, string> = { ALA: "A", ARG: "R", ASN: "N", ASP: "D", CYS: "C", GLN: "Q", GLU: "E", GLY: "G", HIS: "H", ILE: "I", LEU: "L", LYS: "K", MET: "M", PHE: "F", PRO: "P", SER: "S", THR: "T", TRP: "W", TYR: "Y", VAL: "V" };

async function apiFetch(path: string, token: string | null, init: RequestInit = {}) {
  const headers: Record<string, string> = { ...((init.headers as any) || {}) };
  if (init.body && !(typeof FormData !== "undefined" && init.body instanceof FormData) && !headers["Content-Type"]) headers["Content-Type"] = "application/json";
  const storedAccess = typeof window !== "undefined" ? (sessionStorage.getItem("token") || localStorage.getItem("token")) : null;
  let activeToken = storedAccess || token;
  const send = (access: string | null) => {
    const h = { ...headers };
    if (access) h.Authorization = `Bearer ${access}`; else delete h.Authorization;
    return fetch(API + path, { ...init, headers: h });
  };
  let res: Response;
  try { res = await send(activeToken); } catch { throw Object.assign(new Error("network"), { code: "network" }); }
  if (res.status === 401 && !path.startsWith("/auth/") && typeof window !== "undefined") {
    const refresh = sessionStorage.getItem("refresh_token");
    if (refresh) {
      try {
        const rr = await fetch(API + "/auth/refresh", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: refresh }) });
        if (rr.ok) {
          const fresh = await rr.json(); sessionStorage.setItem("token", fresh.access_token); sessionStorage.setItem("refresh_token", fresh.refresh_token);
          activeToken = fresh.access_token; res = await send(activeToken);
        }
      } catch { /* normal auth error below */ }
    }
  }
  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try { const j = await res.json(); if (typeof j.detail === "string") msg = j.detail; else if (Array.isArray(j.detail)) msg = j.detail.map((d: any) => d.msg).join("; "); } catch { /* ignore */ }
    throw Object.assign(new Error(msg), { code: res.status === 429 ? "rate" : res.status === 401 ? "auth" : "http" });
  }
  return res.json();
}

function download(name: string, text: string, mime = "text/plain") {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const esc = (v: any) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));
const htmlTable = (head: string[], rows: any[][]) =>
  `<table><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const csvCell = (v: any) => { const x = String(v ?? ""); return /[",\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; };
const toCsv = (head: string[], rows: any[][]) => [head, ...rows].map((r) => r.map(csvCell).join(",")).join("\n") + "\n";

/** Self-contained, printable HTML report (Print → Save as PDF gives a citable PDF). */
function downloadReport(lang: Lang, t: Record<string, string>, fileBase: string, title: string, sections: { h: string; html: string }[]) {
  const rtl = isRtl(lang);
  const stamp = new Date().toISOString().replace("T", " ").slice(0, 16) + " UTC";
  const doc = `<!doctype html><html lang="${lang}" dir="${rtl ? "rtl" : "ltr"}"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>body{font-family:system-ui,Segoe UI,Tahoma,sans-serif;max-width:900px;margin:32px auto;padding:0 20px;color:#1e293b;line-height:1.5}
h1{color:#1e40af;margin-bottom:4px}h2{color:#1e40af;font-size:17px;border-bottom:2px solid #dbeafe;padding-bottom:4px;margin-top:28px}
table{border-collapse:collapse;width:100%;font-size:13px;margin:8px 0;direction:ltr}th,td{border:1px solid #cbd5e1;padding:5px 8px;text-align:left}
th{background:#f1f5f9}code,.mono{font-family:ui-monospace,Consolas,monospace;word-break:break-all}.muted{color:#64748b;font-size:13px}
ul{padding-inline-start:20px}@media print{body{margin:0}h2{break-after:avoid}table{break-inside:avoid}}</style></head><body>
<h1>${esc(title)}</h1><p class="muted">Primer AI · ${esc(t.report_generated)}: ${esc(stamp)}</p>
${sections.map((s) => `<h2>${esc(s.h)}</h2>${s.html}`).join("\n")}
<h2>${esc(t.report_cite)}</h2><ul class="muted"><li>Untergasser A. et al. (2012) Primer3 — new capabilities and interfaces. Nucleic Acids Res 40:e115.</li>
<li>SantaLucia J. (1998) A unified view of polymer, dumbbell, and oligonucleotide DNA nearest-neighbor thermodynamics. PNAS 95:1460–1465.</li>
<li>Livak KJ, Schmittgen TD (2001) Analysis of relative gene expression data using real-time quantitative PCR and the 2^−ΔΔCT method. Methods 25:402–408.</li>
<li>Bustin SA et al. (2009) The MIQE guidelines. Clin Chem 55:611–622.</li><li>NCBI RefSeq (O'Leary et al., 2016, Nucleic Acids Res 44:D733).</li></ul>
</body></html>`;
  download(`${fileBase}.html`, doc, "text/html");
}

const inputCls = "w-full border border-slate-200 rounded-xl px-3 py-2.5 bg-white shadow-sm transition focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15 placeholder:text-slate-400";
const seqCls = inputCls + " font-mono text-sm";
const btnBase = "px-4 py-2 rounded-xl font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-500/25";
const riskCls: Record<string, string> = { low: "bg-green-100 text-green-800", medium: "bg-yellow-100 text-yellow-800", high: "bg-red-100 text-red-800" };

type Ctx = { t: Record<string, string>; lang: Lang; call: (p: string, i?: RequestInit) => Promise<any>; token: string | null; notify: (m: string, k?: "error" | "ok") => void; fail: (e: any) => void };

function Field({ label, hint, children }: { label: string; hint?: string; children: any }) {
  return (<label className="block"><span className="block text-sm font-semibold mb-1.5 text-slate-700">{label}</span>{children}{hint && <span className="block text-xs text-slate-500 mt-1">{hint}</span>}</label>);
}
function Btn({ children, onClick, disabled, kind = "primary", title }: { children: any; onClick?: () => void; disabled?: boolean; kind?: "primary" | "ghost" | "danger" | "dark"; title?: string }) {
  const k = { primary: "bg-[#16233f] hover:bg-[#22345c] text-white shadow-sm shadow-[#16233f]/20", ghost: "bg-white hover:bg-emerald-50 text-slate-800 border border-slate-200", danger: "bg-red-50 hover:bg-red-100 text-red-700 border border-red-100", dark: "bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm shadow-emerald-700/20" }[kind];
  return <button title={title} onClick={onClick} disabled={disabled} className={`${btnBase} ${k}`}>{children}</button>;
}
function Risk({ v, t }: { v: string; t: Record<string, string> }) { return <span className={`px-2 py-0.5 rounded text-xs font-semibold ${riskCls[v] || "bg-slate-100"}`}>{t["risk_" + v] || v}</span>; }
function CopyBtn({ text, t }: { text: string; t: Record<string, string> }) {
  const [ok, setOk] = useState(false);
  return <button className="text-xs text-emerald-700 shrink-0 ms-2" onClick={() => { navigator.clipboard?.writeText(text); setOk(true); setTimeout(() => setOk(false), 1500); }}>{ok ? t.copied : t.copy}</button>;
}
function worstOf(...r: string[]) { return r.sort((a, b) => ["low", "medium", "high"].indexOf(b) - ["low", "medium", "high"].indexOf(a))[0]; }

/* ------------------------------------------------------------------ */
/* Gel simulation (log scale)                                          */
/* ------------------------------------------------------------------ */
function Gel({ sizes, t }: { sizes: number[]; t: Record<string, string> }) {
  const ladder = [3000, 2000, 1500, 1000, 750, 500, 300, 200, 100];
  const H = 200, pad = 14, lo = Math.log(100), hi = Math.log(3000);
  const y = (s: number) => pad + ((hi - Math.log(Math.min(3000, Math.max(100, s)))) / (hi - lo)) * (H - 2 * pad);
  const lanes = sizes.slice(0, 3);
  const W = 70 + lanes.length * 60;
  return (
    <svg viewBox={`0 0 ${W} ${H + 24}`} className="w-full max-w-xs mx-auto" role="img" aria-label={t.gel} direction="ltr">
      <rect x="0" y="0" width={W} height={H} rx="6" fill="#0f172a" />
      <text x="30" y={H + 14} fontSize="9" textAnchor="middle" fill="#64748b">{t.ladder}</text>
      {ladder.map((s) => (<g key={s}><rect x="12" y={y(s) - 1.5} width="36" height="3" fill="#cbd5e1" /><text x="52" y={y(s) + 3} fontSize="8" fill="#94a3b8">{s}</text></g>))}
      {lanes.map((s, i) => (<g key={i}><rect x={92 + i * 60} y={y(s) - 2} width="36" height="4" fill="#60a5fa" /><text x={110 + i * 60} y={H + 14} fontSize="9" textAnchor="middle" fill="#64748b">{s} bp</text></g>))}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Troubleshooting Tab                                                 */
/* ------------------------------------------------------------------ */
function TroubleshootTab({ t, call, fail }: Ctx) {
  const [symptom, setSymptom] = useState("");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleAnalyze = async () => {
    if (!symptom) return;
    setLoading(true);
    setResult(null);
    try {
      // شبیه‌سازی: در آینده می‌توانید یک مسیر /troubleshoot به بک‌اند اضافه کنید
      // فعلاً از داده‌های kb.ts استفاده می‌کنیم (به صورت هاردکد شده)
      const causes: Record<string, any> = {
        no_band: { cause: "Annealing temperature too high or primers do not match", solution: ["Lower the annealing temperature in 2 °C steps.", "Check primer sequences with BLAST.", "Increase template amount or cycles."] },
        faint_band: { cause: "Too little template or too few cycles", solution: ["Increase template or add 3–5 cycles.", "Check template concentration and integrity."] },
        smear: { cause: "Too much template, low annealing temperature, or Mg²⁺ too high", solution: ["Dilute template 10–100×.", "Raise annealing temperature.", "Reduce Mg²⁺ in 0.5 mM steps."] },
        multi_bands: { cause: "Non-specific amplification", solution: ["Raise annealing temperature.", "Use hot-start polymerase.", "Redesign primers."] },
        wrong_size: { cause: "Primers may amplify a paralog or isoform", solution: ["Check isoforms and paralogs with BLAST.", "Sequence the unexpected band.", "Redesign primers in a unique region."] },
        dimer_band: { cause: "Primer-dimer formation", solution: ["Redesign primers without 3′ complementarity.", "Lower primer concentration to 0.1–0.3 µM.", "Use hot-start and higher annealing temperature."] },
      };
      
      // شبیه‌سازی تاخیر شبکه
      await new Promise(r => setTimeout(r, 800));
      
      setResult(causes[symptom] || { cause: "Unknown", solution: ["Please consult a molecular biology expert."] });
    } catch (e) {
      fail(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-[#16233f]">{t.ts_title}</h2>
      <p className="text-sm text-slate-600">{t.ts_desc}</p>
      
      <div className="grid md:grid-cols-2 gap-4">
        <Field label={t.ts_symptom}>
          <select className={inputCls} value={symptom} onChange={(e) => setSymptom(e.target.value)}>
            <option value="">{t.ts_select}</option>
            <option value="no_band">No product band</option>
            <option value="faint_band">Faint band</option>
            <option value="smear">Smear</option>
            <option value="multi_bands">Several unexpected bands</option>
            <option value="wrong_size">Band of the wrong size</option>
            <option value="dimer_band">Primer-dimer</option>
          </select>
        </Field>
      </div>

      <button onClick={handleAnalyze} disabled={loading || !symptom} className="w-full bg-orange-700 hover:bg-orange-800 disabled:opacity-50 text-white font-bold py-3 rounded-lg">
        {loading ? t.working : t.ts_analyze}
      </button>

      {result && (
        <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
          <h3 className="font-bold text-orange-800 mb-2">{t.ts_cause}: {result.cause}</h3>
          <ul className="list-disc ps-5 text-sm text-slate-700">
            {result.solution.map((s: string, i: number) => <li key={i}>{s}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}

function StatusPill({ v, t }: { v: string; t: Record<string, string> }) {
  const c = v === "pass" ? "bg-green-100 text-green-800" : v === "fail" ? "bg-red-100 text-red-800" : "bg-yellow-100 text-yellow-800";
  return <span className={`px-2 py-0.5 rounded font-semibold ${c}`}>{t["st_" + v] || v}</span>;
}

function downloadQpcrReport(r: any, lang: Lang, t: Record<string, string>, ref: string, control: string) {
  downloadReport(lang, t, "qpcr_report", t.report_title_qpcr, [
    { h: t.report_inputs, html: htmlTable(["Reference target", "Control group", "Wells analysed", "Platform version", "Analysis time (UTC)", "Input SHA-256", "Hash basis"],
      [[ref, control, String((r.qc || []).reduce((n: number, q: any) => n + q.n, 0)), r.version || "", r.analyzed_at || "", r.input_sha256 || "", r.input_hash_scope || ""]]) },
    { h: t.report_results, html: htmlTable(["Group", "Target", "n", "Mean ΔCt", "ΔΔCt", "Fold change"],
      (r.groups || []).map((g: any) => [g.group, g.target, g.n, g.mean_delta_ct, g.ddct, g.fold_change])) +
      htmlTable(["Group", "Sample", "Target", "ΔCt", "ΔΔCt", "log2 fold", "Fold change"], (r.samples || []).map((x: any) => [x.group, x.sample, x.target, x.delta_ct, x.ddct, x.log2_fold_change, x.fold_change])) +
      ((r.statistics || []).length ? htmlTable(["Group", "Target", "n control", "n group", "Mean difference", "95% CI", "p-value", "Tested value"],
        r.statistics.map((x: any) => [x.group, x.target, x.n_control, x.n_treatment, x.mean_difference, `${x.ci95_low} to ${x.ci95_high}`, x.p_value, x.tested_value])) : "") },
    { h: t.qpcr_qc, html: htmlTable(["Group", "Sample", "Target", "Replicates", "Mean Ct", "SD Ct"], (r.qc || []).map((q: any) => [q.group, q.sample, q.target, q.n, q.mean_ct, q.sd_ct])) +
      ((r.controls || []).length ? htmlTable(["Control", "Sample", "Target", "Ct", "Status", "Note"], r.controls.map((c: any) => [c.type === "nrt" ? "-RT" : c.type.toUpperCase(), c.sample, c.target, c.ct ?? "not detected", c.status, c.note])) : "") +
      ((r.standard_curves || []).length ? htmlTable(["Target", "Points", "Slope", "Intercept", "Efficiency %", "R²", "Status"], r.standard_curves.map((c: any) => [c.target, c.points, c.slope, c.intercept, c.efficiency, c.r2, c.status])) : "") +
      ((r.warnings || []).length ? `<ul>${r.warnings.map((w: string) => `<li>${esc(w)}</li>`).join("")}</ul>` : "") },
    { h: t.report_method, html: `<p>${esc(r.method)}. ${r.analysis_method === "pfaffl" ? "Sample-level relative expression uses target and reference amplification factors derived from passing standard curves; group values are summarized on the log2 scale." : "Technical replicates are averaged per biological sample; ΔCt = Ct(target) − Ct(reference); ΔΔCt is calibrated to the mean control-group ΔCt."} Welch tests compare biological-replicate values and are exploratory (no multiple-testing correction). Analysed ${esc(r.analyzed_at || "")}.</p>` },
  ]);
}

/* ------------------------------------------------------------------ */
/* RT-qPCR Ct analysis                                                  */
/* ------------------------------------------------------------------ */
function QPCRTab({ t, lang, call, fail, notify, onResult }: Ctx & { onResult?: (r: any) => void }) {
  const [csv, setCsv] = useState("");
  const [controlGroup, setControlGroup] = useState("control");
  const [referenceTarget, setReferenceTarget] = useState("");
  const [analysisMethod, setAnalysisMethod] = useState("ddct");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const clearAnalysis = () => { setResult(null); onResult?.(null); };

  const analyze = async () => {
    let wells: any[];
    try { wells = parseQpcrCsv(csv); }
    catch { notify(t.qpcr_bad_csv); return; }
    if (!referenceTarget.trim() || !controlGroup.trim()) { notify(t.qpcr_bad_csv); return; }
    setLoading(true); clearAnalysis();
    try {
      setResult(await call("/analyze-qpcr", { method: "POST", body: JSON.stringify({
        wells, reference_target: referenceTarget.trim(), control_group: controlGroup.trim(), analysis_method: analysisMethod,
      }) }).then((r: any) => { onResult?.(r); return r; }));
    } catch (e) { fail(e); } finally { setLoading(false); }
  };

  const loadFile = async (file?: File) => {
    if (!file) return;
    try { setCsv(await file.text()); clearAnalysis(); }
    catch { notify(t.qpcr_bad_csv); }
  };

  return (
    <div className="space-y-5">
      <section className="border rounded-xl p-4 bg-emerald-50/70 space-y-3">
        <h2 className="text-xl font-bold text-[#16233f]">{t.qpcr_title}</h2>
        <p className="text-sm text-slate-700">{t.qpcr_desc}</p>
        <div className="grid md:grid-cols-2 gap-3">
          <Field label={t.qpcr_control_group}><input className={inputCls} value={controlGroup} onChange={(e) => { setControlGroup(e.target.value); clearAnalysis(); }} placeholder="control" /></Field>
          <Field label={t.qpcr_reference_target}><input className={inputCls} value={referenceTarget} onChange={(e) => { setReferenceTarget(e.target.value); clearAnalysis(); }} placeholder="ACTB" /></Field>
          <Field label={t.qpcr_model_label} hint={analysisMethod === "pfaffl" ? t.qpcr_pfaffl_hint : undefined}><select className={inputCls} value={analysisMethod} onChange={(e) => { setAnalysisMethod(e.target.value); clearAnalysis(); }}>
            <option value="ddct">{t.qpcr_model_ddct}</option><option value="pfaffl">{t.qpcr_model_pfaffl}</option></select></Field>
        </div>
        <Field label={t.qpcr_csv_label} hint={`${t.qpcr_csv_hint} ${t.qpcr_types_hint}`}>
          <textarea dir="ltr" className={seqCls + " h-48"} value={csv} onChange={(e) => { setCsv(e.target.value); clearAnalysis(); }} placeholder={t.qpcr_csv_example} />
        </Field>
        <div className="flex flex-wrap items-center gap-3">
          <label className={`${btnBase} bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer`}>
            {t.qpcr_upload}<input className="hidden" type="file" accept=".csv,text/csv" onChange={(e) => { void loadFile(e.target.files?.[0]); e.currentTarget.value = ""; }} />
          </label>
          <Btn onClick={analyze} disabled={loading || !csv.trim()}>{loading ? t.working : t.qpcr_analyze}</Btn>
        </div>
        <details className="text-xs">
          <summary className="cursor-pointer text-slate-600">CSV example</summary>
          <pre dir="ltr" className="mt-2 bg-white border rounded p-2 overflow-x-auto">{t.qpcr_csv_example}</pre>
        </details>
      </section>

      {result && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-bold text-[#16233f]">{t.qpcr_results}</h3>
            <div className="flex flex-wrap gap-2">
              <Btn kind="dark" onClick={() => downloadQpcrReport(result, lang, t, referenceTarget, controlGroup)}>{t.report}</Btn>
              <Btn kind="ghost" onClick={() => download("qpcr_reproducibility.json", JSON.stringify({
                schema_version: 1, platform: "BioAIFlow", platform_version: result.version, analyzed_at: result.analyzed_at,
                input_sha256: result.input_sha256, input_hash_scope: result.input_hash_scope,
                inputs: { csv, reference_target: referenceTarget.trim(), control_group: controlGroup.trim(), analysis_method: analysisMethod }, analysis: result,
              }, null, 2), "application/json")}>{t.reproBundle}</Btn>
              <Btn kind="ghost" onClick={() => download("qpcr_results.csv", toCsv(["analysis_method", "group", "sample", "target", "delta_ct", "ddct", "log2_fold_change", "fold_change"],
                (result.samples || []).map((r: any) => [result.analysis_method, r.group, r.sample, r.target, r.delta_ct, r.ddct, r.log2_fold_change, r.fold_change])), "text/csv")}>{t.reportCsv}</Btn>
            </div>
          </div>
          <p className="text-xs text-slate-500">{result.method} · {t.reportPrint}</p>
          {result.controls?.length > 0 && <div>
            <p className="font-semibold text-sm mb-1">{t.qpcr_controls}</p>
            <div className="overflow-x-auto border rounded-lg"><table className="w-full text-xs" dir="ltr">
              <thead className="bg-slate-100"><tr>{[t.qpcr_type, t.qpcr_sample, t.qpcr_target, "Ct", t.qpcr_status, t.qpcr_note].map((h, i) => <th key={i} className="text-start p-2 whitespace-nowrap">{h}</th>)}</tr></thead>
              <tbody>{result.controls.map((r: any, i: number) => <tr key={i} className="border-t">
                <td className="p-2 uppercase">{r.type === "nrt" ? "−RT" : r.type}</td><td className="p-2">{r.sample}</td><td className="p-2">{r.target}</td>
                <td className="p-2">{r.ct ?? "—"}</td><td className="p-2"><StatusPill v={r.status} t={t} /></td><td className="p-2">{r.note}</td>
              </tr>)}</tbody></table></div>
          </div>}
          {result.standard_curves?.length > 0 && <div>
            <p className="font-semibold text-sm mb-1">{t.qpcr_curves}</p>
            <div className="overflow-x-auto border rounded-lg"><table className="w-full text-xs" dir="ltr">
              <thead className="bg-slate-100"><tr>{[t.qpcr_target, t.qpcr_slope, t.qpcr_eff, t.qpcr_r2, t.qpcr_status].map((h, i) => <th key={i} className="text-start p-2 whitespace-nowrap">{h}</th>)}</tr></thead>
              <tbody>{result.standard_curves.map((c: any, i: number) => <tr key={i} className="border-t">
                <td className="p-2">{c.target}</td><td className="p-2">{c.slope}</td><td className="p-2">{c.efficiency ?? "—"}%</td><td className="p-2">{c.r2}</td><td className="p-2"><StatusPill v={c.status} t={t} /></td>
              </tr>)}</tbody></table></div>
          </div>}
          {result.statistics?.length > 0 && <div className="space-y-1">
            <p className="font-semibold text-sm">{t.qpcr_stats}</p><p className="text-xs text-slate-500">{t.qpcr_stats_note}</p>
            <div className="overflow-x-auto border rounded-lg"><table className="w-full text-xs" dir="ltr">
              <thead className="bg-slate-100"><tr>{[t.qpcr_stat_group,t.qpcr_target,t.qpcr_stat_n,t.qpcr_stat_diff,t.qpcr_stat_ci,t.qpcr_stat_p,t.qpcr_stat_tested].map((h,i)=><th key={i} className="text-start p-2 whitespace-nowrap">{h}</th>)}</tr></thead>
              <tbody>{result.statistics.map((x:any,i:number)=><tr key={i} className="border-t"><td className="p-2">{x.group}</td><td className="p-2">{x.target}</td>
                <td className="p-2">{x.n_control} / {x.n_treatment}</td><td className="p-2">{x.mean_difference?.toFixed?.(3) ?? "—"}</td>
                <td className="p-2">{x.ci95_low?.toFixed?.(3) ?? "—"} to {x.ci95_high?.toFixed?.(3) ?? "—"}</td>
                <td className="p-2">{x.p_value == null ? x.note : Number(x.p_value).toExponential(3)}</td><td className="p-2">{x.tested_value || "—"}</td></tr>)}</tbody>
            </table></div>
          </div>}
          {result.warnings?.length > 0 && <div className="bg-yellow-50 border-s-4 border-yellow-500 p-3 text-sm">
            <b>{t.qpcr_warnings}</b><ul className="list-disc ps-5 mt-1">{result.warnings.map((w: string, i: number) => <li key={i}>{w}</li>)}</ul>
          </div>}
          {result.groups?.length ? <div className="overflow-x-auto border rounded-lg">
            <table className="w-full text-sm" dir="ltr"><thead className="bg-slate-100"><tr>
              {[t.qpcr_group, t.qpcr_target, t.qpcr_samples, t.qpcr_mean_delta, t.qpcr_ddct, t.qpcr_fold].map((h) => <th key={h} className="text-start p-2 whitespace-nowrap">{h}</th>)}
            </tr></thead><tbody>{result.groups.map((r: any, i: number) => <tr key={i} className="border-t">
              <td className="p-2">{r.group}</td><td className="p-2">{r.target}</td><td className="p-2">{r.n}</td>
              <td className="p-2">{r.mean_delta_ct}</td><td className="p-2">{r.ddct}</td><td className="p-2 font-semibold">{r.fold_change}</td>
            </tr>)}</tbody></table>
          </div> : <p className="text-sm text-slate-600">{t.qpcr_empty}</p>}
          {result.samples?.length > 0 && <details>
            <summary className="cursor-pointer font-semibold text-sm">{t.qpcr_sample_results}</summary>
            <div className="overflow-x-auto border rounded-lg mt-2"><table className="w-full text-xs" dir="ltr">
              <thead className="bg-slate-100"><tr>{[t.qpcr_group, t.qpcr_sample, t.qpcr_target, "ΔCt", "ΔΔCt", t.qpcr_fold].map((h, i) => <th key={i} className="text-start p-2 whitespace-nowrap">{h}</th>)}</tr></thead>
              <tbody>{result.samples.map((r: any, i: number) => <tr key={i} className="border-t">
                <td className="p-2">{r.group}</td><td className="p-2">{r.sample}</td><td className="p-2">{r.target}</td>
                <td className="p-2">{r.delta_ct}</td><td className="p-2">{r.ddct}</td><td className="p-2">{r.fold_change}</td>
              </tr>)}</tbody>
            </table></div>
          </details>}
          {result.qc?.length > 0 && <details>
            <summary className="cursor-pointer font-semibold text-sm">{t.qpcr_qc}</summary>
            <div className="overflow-x-auto border rounded-lg mt-2"><table className="w-full text-xs" dir="ltr">
              <thead className="bg-slate-100"><tr>{[t.qpcr_group, t.qpcr_sample, t.qpcr_target, t.qpcr_n, t.qpcr_mean_ct, t.qpcr_sd_ct].map((h, i) => <th key={i} className="text-start p-2 whitespace-nowrap">{h}</th>)}</tr></thead>
              <tbody>{result.qc.map((r: any, i: number) => <tr key={i} className="border-t">
                <td className="p-2">{r.group}</td><td className="p-2">{r.sample}</td><td className="p-2">{r.target}</td>
                <td className="p-2">{r.n}</td><td className="p-2">{r.mean_ct}</td><td className="p-2">{r.sd_ct}</td>
              </tr>)}</tbody>
            </table></div>
          </details>}
        </section>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Design tab                                                          */
/* ------------------------------------------------------------------ */
function downloadDesignBundle(r: any, input: any) {
  const bundle = {
    schema_version: 1, platform: "Primer AI", platform_version: r.version || null,
    created_at: r.created_at || null, input_sha256: r.input_sha256 || null,
    input_hash_scope: r.input_hash_scope || null, input,
    result: r,
  };
  download(`${input?.gene?.symbol || "primer"}_reproducibility.json`, JSON.stringify(bundle, null, 2), "application/json");
}

function downloadDesignReport(r: any, gene: any, seq: string, lang: Lang, t: Record<string, string>) {
  const pr = r.parameters || {};
  const normalized = norm(seq);
  const templateGc = normalized.length
    ? Math.round(1000 * [...normalized].filter((base) => base === "G" || base === "C").length / normalized.length) / 10
    : 0;
  const exonTxt: Record<string, string> = { junction_primer: "primer spans an exon-exon junction", intron_spanning: "amplicon spans an intron", none: "no exon junction covered", unknown: "no exon annotation" };
  downloadReport(lang, t, `${gene?.symbol || "primer"}_design_report`, t.report_title_design, [
    { h: t.report_inputs, html: htmlTable(["Gene", "Transcript", "Organism", "Template length", "Template GC", "Exons", "CDS"],
      [[gene?.symbol || "custom sequence", gene?.accession || "—", gene?.organism || "—", `${normalized.length} nt`, `${templateGc}%`, gene?.annotation?.exons?.length ?? "—",
        gene?.annotation?.cds_start ? `${gene.annotation.cds_start}-${gene.annotation.cds_end}` : "—"]]) +
      htmlTable(["Application", "qPCR chemistry", "Polymerase", "Tm min/opt/max", "Primer length min/max", "Primer GC min/max", "Product size", "Pairs", "Region", "Junction preference"],
      [[pr.mode, pr.qpcr_chemistry || "—", pr.polymerase, `${pr.tm_range?.[0] ?? pr.tm}/${pr.tm_range?.[1] ?? pr.tm}/${pr.tm_range?.[2] ?? pr.tm} °C`,
        `${pr.primer_length_range?.[0] ?? "—"}-${pr.primer_length_range?.[1] ?? "—"} nt`, `${pr.primer_gc_range?.[0] ?? "—"}-${pr.primer_gc_range?.[1] ?? "—"}%`,
        `${pr.size_range?.[0]}-${pr.size_range?.[1]} bp`, pr.num_return ?? "—", pr.region ? pr.region.join("-") : "whole template", pr.junction_policy || "—"]]) +
      htmlTable(["Run time (UTC)", "Platform version", "Primer3 version", "Normalized template SHA-256"],
       [[r.created_at || "—", r.version || "—", pr.primer3 || "—", r.input_sha256 || "—"]]) },
    { h: t.report_results, html: htmlTable(["Pair", "Forward 5′→3′", "Reverse 5′→3′", "Tm F/R", "GC F/R", "Length F/R", "Product", "Amplicon GC", "Anneal", "Probe", "Exon check", "Structure risk"],
      r.pairs.map((x: any, i: number) => [i + 1, `${x.left.seq_tail} (${x.left.start1}-${x.left.end1})`, `${x.right.seq_tail} (${x.right.start1}-${x.right.end1})`,
        `${x.left.tm}/${x.right.tm} °C`, `${x.left.gc}/${x.right.gc}%`, `${x.left.len}/${x.right.len} nt`, `${x.product_size} bp`, `${x.amplicon_gc}%`, `${x.anneal_temp} °C`, x.probe ? `${x.probe.seq} (Tm ${x.probe.tm})` : "—",
        exonTxt[x.exon?.status] || x.exon?.status, x.risk?.overall])) +
      ((r.warnings || []).length ? `<ul>${r.warnings.map((w: string) => `<li>${esc(t["warn_" + w] || w)}</li>`).join("")}</ul>` : "") },
    { h: t.report_method, html: `<p>Primer3 ${esc(pr.primer3 || "")}; Tm by SantaLucia nearest-neighbour (50 mM Na⁺, 1.5 mM Mg²⁺, 0.6 mM dNTP, 50 nM primer). Hairpin, self-/hetero-dimer and 3′ end stability rated against the annealing temperature. Exon boundaries from the NCBI RefSeq record. In-silico design: verify specificity (Primer-BLAST) and validate experimentally (gradient PCR, melt curve, efficiency).</p>` },
  ]);
}

function PrimerPairMap({ length, exons, pairs, t }: { length: number; exons: number[][]; pairs: any[]; t: Record<string, string> }) {
  if (!length || !pairs?.length) return null;
  const width = 1000, left = 92, right = 24, plotWidth = width - left - right;
  const exonY = 28, firstPairY = 68, rowHeight = 28;
  const height = firstPairY + pairs.length * rowHeight + 28;
  const x = (position: number) => left + (Math.max(1, Math.min(length, position)) - 1) / Math.max(1, length - 1) * plotWidth;
  const colors = ["#2563eb", "#ea580c", "#9333ea", "#059669", "#dc2626", "#0891b2", "#4f46e5", "#ca8a04", "#db2777", "#475569"];
  const ticks = [1, Math.round(length / 2), length].filter((value, index, arr) => arr.indexOf(value) === index);
  return (
    <section className="border border-slate-200/80 rounded-2xl p-4 bg-white shadow-sm">
      <h4 className="font-bold mb-1">{t.primerMap}</h4>
      <p className="text-xs text-slate-500 mb-2">{t.primerMapNote}</p>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full" role="img" aria-label={t.primerMap}>
        <text x="8" y={exonY + 11} fontSize="12" fill="#475569">{t.exon}</text>
        <line x1={left} x2={left + plotWidth} y1={exonY + 7} y2={exonY + 7} stroke="#cbd5e1" strokeWidth="2" />
        {exons.filter((e) => Array.isArray(e) && e.length === 2 && e[0] <= e[1]).map((e, i) => (
          <rect key={`exon-${i}`} x={x(e[0])} y={exonY} width={Math.max(3, x(e[1]) - x(e[0]))} height="14" rx="2" fill={i % 2 ? "#93c5fd" : "#3b82f6"}>
            <title>{t.exon} {i + 1}: {e[0]}–{e[1]}</title>
          </rect>
        ))}
        {pairs.map((pair, i) => {
          const y = firstPairY + i * rowHeight, color = colors[i % colors.length];
          const fs = x(pair.left.start1), fe = x(pair.left.end1);
          const rs = x(pair.right.start1), re = x(pair.right.end1);
          return (
            <g key={`pair-${i}`}>
              <text x="8" y={y + 4} fontSize="12" fill="#334155">{t.pair} {i + 1}</text>
              <line x1={fs} x2={re} y1={y} y2={y} stroke="#e2e8f0" strokeWidth="2" />
              <line x1={fs} x2={Math.max(fs + 2, fe)} y1={y} y2={y} stroke={color} strokeWidth="7" strokeLinecap="round" />
              <polygon points={`${fe},${y - 5} ${fe + 8},${y} ${fe},${y + 5}`} fill={color} />
              <line x1={rs} x2={Math.max(rs + 2, re)} y1={y} y2={y} stroke={color} strokeOpacity="0.72" strokeWidth="7" strokeLinecap="round" />
              <polygon points={`${rs},${y - 5} ${rs - 8},${y} ${rs},${y + 5}`} fill={color} />
              <title>{t.pair} {i + 1}: {pair.left.start1}–{pair.left.end1} / {pair.right.start1}–{pair.right.end1}</title>
            </g>
          );
        })}
        <line x1={left} x2={left + plotWidth} y1={height - 20} y2={height - 20} stroke="#64748b" />
        {ticks.map((tick, i) => (
          <g key={`tick-${tick}`}>
            <line x1={x(tick)} x2={x(tick)} y1={height - 23} y2={height - 17} stroke="#64748b" />
            <text x={x(tick)} y={height - 4} textAnchor={i === 0 ? "start" : i === ticks.length - 1 ? "end" : "middle"} fontSize="11" fill="#64748b">{tick}</text>
          </g>
        ))}
      </svg>
      <div className="flex flex-wrap gap-4 text-xs text-slate-600 mt-2" dir="ltr">
        <span><i className="inline-block w-3 h-2 rounded-sm bg-blue-600 me-1" />{t.exon}</span>
        <span><i className="inline-block w-3 h-2 rounded-sm bg-slate-400 me-1" />{t.forward} / {t.reverse}</span>
      </div>
    </section>
  );
}

type GeneState = { symbol: string; accession: string; title: string; sequence: string; annotation: any; uniprot: any; organism: string; alternatives: any[]; protein_id?: string };

function DesignTab(p: Ctx & { seq: string; setSeq: (s: string) => void; gene: GeneState | null; setGene: (g: GeneState | null) => void; annotation: any; maxLen: number; onDesign: (r: any) => void; initialGene?: string }) {
  const { t, call, token, notify, fail, seq, setSeq, gene, setGene, annotation } = p;
  const [geneName, setGeneName] = useState(p.initialGene || "");
  const [organism, setOrganism] = useState("Homo sapiens");
  const [geneLoading, setGeneLoading] = useState(false);
  const [rs, setRs] = useState(""); const [re, setRe] = useState("");
  const [prompt, setPrompt] = useState("");
  const [mode, setMode] = useState("standard"); const [qpcrChemistry, setQpcrChemistry] = useState("taqman"); const [polymerase, setPolymerase] = useState("taq");
  const [useCriteria, setUseCriteria] = useState(false);
  const [tmMin, setTmMin] = useState("57"); const [tmOpt, setTmOpt] = useState("60"); const [tmMax, setTmMax] = useState("63");
  const [tmDiff, setTmDiff] = useState("3");
  const [primerMinLen, setPrimerMinLen] = useState("18"); const [primerOptLen, setPrimerOptLen] = useState("21"); const [primerMaxLen, setPrimerMaxLen] = useState("27");
  const [gcMin, setGcMin] = useState("35"); const [gcMax, setGcMax] = useState("65");
  const [productMin, setProductMin] = useState(""); const [productMax, setProductMax] = useState("");
  const [pairCount, setPairCount] = useState("10"); const [junctionPolicy, setJunctionPolicy] = useState("auto");
  const [tailL, setTailL] = useState(""); const [tailR, setTailR] = useState(""); const [mutation, setMutation] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [designSnapshot, setDesignSnapshot] = useState<any>(null);
  const [protocol, setProtocol] = useState<any>(null); const [protoFor, setProtoFor] = useState(0);
  const [blast, setBlast] = useState<Record<number, any>>({});
  const [allowBlast, setAllowBlast] = useState(false);
  const [saved, setSaved] = useState<Record<number, boolean>>({});
  const [fbPair, setFbPair] = useState(0); const [fbNotes, setFbNotes] = useState(""); const [fbDone, setFbDone] = useState(false);
  const timers = useRef<number[]>([]);
  useEffect(() => () => { timers.current.forEach((x) => clearInterval(x)); }, []);

  const fetchGene = async (accession?: string) => {
    if (!geneName.trim() && !accession) return;
    setGeneLoading(true);
    try {
      const name = geneName.trim() || gene?.symbol || "";
      const d = await call(`/fetch-gene?gene_name=${encodeURIComponent(name)}&organism=${encodeURIComponent(organism)}${accession ? `&accession=${encodeURIComponent(accession)}` : ""}`);
      setGene({ symbol: d.symbol, accession: d.accession, title: d.title, sequence: d.sequence, annotation: d.annotation, uniprot: d.uniprot, organism: d.organism, alternatives: d.alternatives, protein_id: d.protein_id });
      setSeq(d.sequence); setResult(null);
    } catch (e) { fail(e); } finally { setGeneLoading(false); }
  };

  const submit = async () => {
    const normalizedSequence = norm(seq);
    const defaultProductRange = mode === "qpcr" ? [70, 150] : mode === "sanger" ? [400, 900] : [100, 250];
    const designOptions = useCriteria ? {
      tm_min: Number(tmMin), tm_opt: Number(tmOpt), tm_max: Number(tmMax), max_tm_diff: Number(tmDiff),
      primer_min_len: Number(primerMinLen), primer_opt_len: Number(primerOptLen), primer_max_len: Number(primerMaxLen),
      gc_min: Number(gcMin), gc_max: Number(gcMax),
      product_size_min: productMin.trim() ? Number(productMin) : defaultProductRange[0],
      product_size_max: productMax.trim() ? Number(productMax) : defaultProductRange[1],
      num_return: Number(pairCount), junction_policy: junctionPolicy,
    } : undefined;
    if (designOptions && (
      ![designOptions.tm_min, designOptions.tm_opt, designOptions.tm_max, designOptions.max_tm_diff,
        designOptions.primer_min_len, designOptions.primer_opt_len, designOptions.primer_max_len,
        designOptions.gc_min, designOptions.gc_max, designOptions.product_size_min,
        designOptions.product_size_max, designOptions.num_return].every(Number.isFinite) ||
      ![designOptions.primer_min_len, designOptions.primer_opt_len, designOptions.primer_max_len,
        designOptions.product_size_min, designOptions.product_size_max, designOptions.num_return].every(Number.isInteger) ||
      !(40 <= designOptions.tm_min && designOptions.tm_min <= designOptions.tm_opt && designOptions.tm_opt <= designOptions.tm_max && designOptions.tm_max <= 80) ||
      !(15 <= designOptions.primer_min_len && designOptions.primer_min_len <= designOptions.primer_opt_len && designOptions.primer_opt_len <= designOptions.primer_max_len && designOptions.primer_max_len <= 36) ||
      !(0 <= designOptions.gc_min && designOptions.gc_min < designOptions.gc_max && designOptions.gc_max <= 100) ||
      !(30 <= designOptions.product_size_min && designOptions.product_size_min < designOptions.product_size_max && designOptions.product_size_max <= 5000) ||
      !(1 <= designOptions.num_return && designOptions.num_return <= 20) ||
      !(0 <= designOptions.max_tm_diff && designOptions.max_tm_diff <= 20)
    )) {
      notify(t.criteriaInvalid, "error");
      return;
    }
    const runInputs = { user_prompt: prompt, mode, qpcr_chemistry: qpcrChemistry, polymerase,
      region_start: parseInt(rs) || 0, region_end: parseInt(re) || 0, tail_left: tailL, tail_right: tailR, mutation,
      design_options: designOptions };
    setDesignSnapshot({ sequence: normalizedSequence, sequence_length: normalizedSequence.length,
      gene: gene ? { symbol: gene.symbol, accession: gene.accession, organism: gene.organism, annotation: gene.annotation } : null,
      parameters: runInputs });
    setLoading(true); setResult(null); setProtocol(null); setBlast({}); setAllowBlast(false); setSaved({}); setFbDone(false);
    try {
      const r = await call("/chat-design", { method: "POST", body: JSON.stringify({
         sequence: seq, user_prompt: prompt, tail_left: tailL, tail_right: tailR, mutation, mode, qpcr_chemistry: qpcrChemistry, polymerase,
        region_start: parseInt(rs) || 0, region_end: parseInt(re) || 0, annotation, gene: gene?.symbol || "",
        design_options: designOptions }) });
      setResult(r); p.onDesign(r);
    } catch (e) { fail(e); } finally { setLoading(false); }
  };

  const getProtocol = async (i: number) => {
    const pr = result.pairs[i];
    try {
      const d = await call(`/suggest-protocol?anneal_temp=${pr.anneal_temp}&gc_content=${pr.amplicon_gc}&product_size=${pr.product_size}&polymerase=${result.parameters.polymerase}`);
      setProtocol(d.protocol); setProtoFor(i);
    } catch (e) { fail(e); }
  };

  const savePair = async (i: number) => {
    if (!token) {
      notify(t.loginRequired);
      const account = document.getElementById("account-tools") as HTMLDetailsElement | null;
      if (account) { account.open = true; account.scrollIntoView({ behavior: "smooth", block: "start" }); }
      return;
    }
    const pr = result.pairs[i];
    try {
      await call("/save-primer", { method: "POST", body: JSON.stringify({
        name: `${gene?.symbol || "primer"}_${pr.left.start1}-${pr.right.end1}`, left_seq: pr.left.seq_tail, right_seq: pr.right.seq_tail,
        left_tm: pr.left.tm, right_tm: pr.right.tm, product_size: pr.product_size, anneal_temp: pr.anneal_temp, gene: gene?.symbol || "",
        params: { ...result.parameters, accession: gene?.accession } }) });
      setSaved((s) => ({ ...s, [i]: true }));
    } catch (e) { fail(e); }
  };

  const runBlast = async (i: number) => {
    if (!token) return notify(t.blastNeedsLogin);
    if (!allowBlast) return;
    const pr = result.pairs[i];
    setBlast((b) => ({ ...b, [i]: { status: "running" } }));
    try {
      const { job_id } = await call("/verify-primer", { method: "POST", body: JSON.stringify({ forward: pr.left.seq, reverse: pr.right.seq, organism: gene?.organism || organism, gene: gene?.symbol || "", consent_external: true }) });
      const started = Date.now();
      const iv = window.setInterval(async () => {
        try {
          const s = await call(`/verify-primer/${job_id}`);
          if (s.status === "done" || s.status === "error" || Date.now() - started > 6 * 60 * 1000) {
            clearInterval(iv);
            setBlast((b) => ({ ...b, [i]: s.status === "done" ? { status: "done", result: s.result } : { status: "error", error: s.error || "timeout" } }));
          }
        } catch (e) { clearInterval(iv); setBlast((b) => ({ ...b, [i]: { status: "error", error: String((e as any).message) } })); }
      }, 5000);
      timers.current.push(iv);
    } catch (e) { setBlast((b) => ({ ...b, [i]: undefined })); fail(e); }
  };

  const exportGb = async (i: number) => {
    const pr = result.pairs[i];
    try {
      const d = await call("/export-genbank", { method: "POST", body: JSON.stringify({ sequence: seq, name: gene?.symbol || "PrimerAI", features: [
        { name: `${gene?.symbol || "P"}_F${i + 1}`, start: pr.left.start1, end: pr.left.end1, strand: 1 },
        { name: `${gene?.symbol || "P"}_R${i + 1}`, start: pr.right.start1, end: pr.right.end1, strand: -1 }] }) });
      download(d.filename, d.content);
    } catch (e) { fail(e); }
  };

  const exportCsv = () => {
    const rows = ["Name,Sequence,Scale,Purification"];
    result.pairs.forEach((pr: any, i: number) => {
      const n = `${gene?.symbol || "primer"}_${i + 1}`;
      [[`${n}_F`, pr.left.seq_tail], [`${n}_R`, pr.right.seq_tail]].forEach(([nm, sq]) => rows.push(`${nm},${sq},25nm,${sq.length > 60 ? "PAGE" : "STD"}`));
    });
    download("primers_idt.csv", rows.join("\n") + "\n", "text/csv");
  };

  const sendFeedback = async (res: string) => {
    const pr = result.pairs[fbPair];
    try {
      await call("/experimental-feedback", { method: "POST", body: JSON.stringify({
        primer_pair: `${pr.left.seq} / ${pr.right.seq}`, result: res, polymerase: result.parameters.polymerase,
        template: gene?.accession || "", anneal_temp: pr.anneal_temp, notes: fbNotes }) });
      setFbDone(true);
    } catch (e) { fail(e); }
  };

  const side = (s: string) => (s === "left" ? t.forward : t.reverse);
  const normalizedTemplate = norm(seq);
  const templateGcPercent = normalizedTemplate.length
    ? Math.round(1000 * [...normalizedTemplate].filter((base) => base === "G" || base === "C").length / normalizedTemplate.length) / 10
    : 0;
  const modeProductRange = mode === "qpcr" ? [70, 150] : mode === "sanger" ? [400, 900] : [100, 250];

  return (
    <div className="space-y-6">
      <section className="bg-emerald-50/70 rounded-xl p-4 space-y-3">
        <div className="grid md:grid-cols-[1fr_220px_auto] gap-3 items-end">
          <Field label={t.geneSearch}><input className={inputCls} dir="ltr" value={geneName} onChange={(e) => setGeneName(e.target.value)} placeholder="BRCA1" onKeyDown={(e) => e.key === "Enter" && fetchGene()} /></Field>
          <Field label={t.organism}><select className={inputCls} value={organism} onChange={(e) => setOrganism(e.target.value)}>{ORGS.map((o) => <option key={o}>{o}</option>)}</select></Field>
          <Btn onClick={() => fetchGene()} disabled={geneLoading}>{geneLoading ? t.working : t.fetchSeq}</Btn>
        </div>
        {geneLoading && <p className="text-xs text-slate-600">{t.wake}</p>}
        {gene && (
          <div className="text-sm text-slate-700 space-y-1" dir="ltr">
            <div><b>{gene.symbol}</b> · {gene.accession} · {gene.sequence.length} nt</div>
            <div className="text-xs text-slate-500">{gene.title}</div>
            <div className="text-xs">{gene.annotation?.cds_start ? fmt(t.geneInfo, { cds: `${gene.annotation.cds_start}-${gene.annotation.cds_end}`, n: gene.annotation.exons.length }) : t.noAnn}</div>
            {gene.alternatives?.length > 1 && (
              <label className="text-xs">{t.transcript}: <select className="border rounded p-1 ms-1" value={gene.accession} onChange={(e) => fetchGene(e.target.value)}>
                {gene.alternatives.map((a: any) => <option key={a.accession} value={a.accession}>{a.accession} ({a.length} nt)</option>)}</select></label>
            )}
          </div>
        )}
      </section>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="md:col-span-2"><Field label={t.sequence} hint={fmt(t.seqHint, { max: p.maxLen })}>
          <textarea dir="ltr" className={seqCls + " h-28"} value={seq} onChange={(e) => setSeq(e.target.value)} placeholder="ATGC…" />
          <p className="text-xs text-slate-500 mt-1" dir="ltr">{fmt(t.templateSummary, { n: normalizedTemplate.length, gc: templateGcPercent })}</p>
        </Field></div>
        <Field label={t.prompt}><input className={inputCls} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder={t.promptPh} /></Field>
        <Field label={t.region}>
          <div className="flex items-center gap-2" dir="ltr"><span className="text-xs">{t.from}</span><input className={inputCls} inputMode="numeric" value={rs} onChange={(e) => setRs(e.target.value)} />
            <span className="text-xs">{t.to}</span><input className={inputCls} inputMode="numeric" value={re} onChange={(e) => setRe(e.target.value)} /></div></Field>
        <Field label={t.mode}><select className={inputCls} value={mode} onChange={(e) => setMode(e.target.value)}>
          {["standard", "qpcr", "sanger"].map((m) => <option key={m} value={m}>{t["mode_" + m]}</option>)}</select></Field>
        {mode === "qpcr" && <Field label={t.qpcr_chemistry} hint={t.qpcr_chemistry_hint}><select className={inputCls} value={qpcrChemistry} onChange={(e) => setQpcrChemistry(e.target.value)}>
          <option value="taqman">{t.qpcr_taqman}</option><option value="sybr">{t.qpcr_sybr}</option></select></Field>}
        <Field label={t.polymerase}><select className={inputCls} value={polymerase} onChange={(e) => setPolymerase(e.target.value)}>
          <option value="taq">{t.pol_taq}</option><option value="hifi">{t.pol_hifi}</option></select></Field>
        <details open className="md:col-span-2 border border-slate-200 rounded-xl p-3 bg-white">
          <summary className="font-semibold text-sm cursor-pointer">{t.criteriaTitle}</summary>
          <p className="text-xs text-slate-500 mt-2">{t.criteriaHint}</p>
          <label className="flex items-center gap-2 text-sm mt-3">
            <input type="checkbox" checked={useCriteria} onChange={(e) => setUseCriteria(e.target.checked)} />
            {t.useCriteria}
          </label>
          <div className={`grid md:grid-cols-3 gap-3 mt-3 ${useCriteria ? "" : "opacity-60"}`}>
            <Field label={t.tmMin}><input type="number" step="0.1" min="40" max="80" disabled={!useCriteria} className={inputCls} value={tmMin} onChange={(e) => setTmMin(e.target.value)} /></Field>
            <Field label={t.tmOpt}><input type="number" step="0.1" min="40" max="80" disabled={!useCriteria} className={inputCls} value={tmOpt} onChange={(e) => setTmOpt(e.target.value)} /></Field>
            <Field label={t.tmMax}><input type="number" step="0.1" min="40" max="80" disabled={!useCriteria} className={inputCls} value={tmMax} onChange={(e) => setTmMax(e.target.value)} /></Field>
            <Field label={t.tmDiff}><input type="number" step="0.1" min="0" max="20" disabled={!useCriteria} className={inputCls} value={tmDiff} onChange={(e) => setTmDiff(e.target.value)} /></Field>
            <Field label={t.primerLength + ` · ${t.min}`}><input type="number" min="15" max="36" disabled={!useCriteria} className={inputCls} value={primerMinLen} onChange={(e) => setPrimerMinLen(e.target.value)} /></Field>
            <Field label={t.primerLength + ` · ${t.optimal}`}><input type="number" min="15" max="36" disabled={!useCriteria} className={inputCls} value={primerOptLen} onChange={(e) => setPrimerOptLen(e.target.value)} /></Field>
            <Field label={t.primerLength + ` · ${t.max}`}><input type="number" min="15" max="36" disabled={!useCriteria} className={inputCls} value={primerMaxLen} onChange={(e) => setPrimerMaxLen(e.target.value)} /></Field>
            <Field label={t.primerGc + ` · ${t.min}`}><input type="number" step="0.1" min="0" max="100" disabled={!useCriteria} className={inputCls} value={gcMin} onChange={(e) => setGcMin(e.target.value)} /></Field>
            <Field label={t.primerGc + ` · ${t.max}`}><input type="number" step="0.1" min="0" max="100" disabled={!useCriteria} className={inputCls} value={gcMax} onChange={(e) => setGcMax(e.target.value)} /></Field>
            <Field label={t.productRange + ` · ${t.min}`}>
              <input type="number" min="30" max="5000" disabled={!useCriteria} className={inputCls} value={productMin} placeholder={String(modeProductRange[0])} onChange={(e) => setProductMin(e.target.value)} />
            </Field>
            <Field label={t.productRange + ` · ${t.max}`}>
              <input type="number" min="31" max="5000" disabled={!useCriteria} className={inputCls} value={productMax} placeholder={String(modeProductRange[1])} onChange={(e) => setProductMax(e.target.value)} />
            </Field>
            <Field label={t.pairCount}><input type="number" min="1" max="20" disabled={!useCriteria} className={inputCls} value={pairCount} onChange={(e) => setPairCount(e.target.value)} /></Field>
            <Field label={t.junctionPreference}>
              <select className={inputCls} disabled={!useCriteria} value={junctionPolicy} onChange={(e) => setJunctionPolicy(e.target.value)}>
                <option value="auto">{t.junctionAuto}</option><option value="none">{t.junctionNone}</option>
                <option value="require">{t.junctionRequire}</option><option value="avoid">{t.junctionAvoid}</option>
              </select>
            </Field>
          </div>
        </details>
        <Field label={t.tailLeft}><input dir="ltr" className={seqCls} value={tailL} onChange={(e) => setTailL(e.target.value)} placeholder="GAATTC" /></Field>
        <Field label={t.tailRight}><input dir="ltr" className={seqCls} value={tailR} onChange={(e) => setTailR(e.target.value)} placeholder="AAGCTT" /></Field>
        <div className="md:col-span-2"><Field label={t.mutation} hint={t.mutationHint}><input dir="ltr" className={seqCls} value={mutation} onChange={(e) => setMutation(e.target.value)} placeholder="A120G" /></Field></div>
      </div>
      <button onClick={submit} disabled={loading || !seq.trim()} className="w-full bg-[#16233f] hover:bg-[#22345c] disabled:opacity-50 text-white font-bold py-3 rounded-lg">{loading ? t.working : t.designBtn}</button>

      {result && (
        <section className="space-y-5 border-t pt-6">
          <div className="flex flex-wrap gap-2 items-center text-sm">
            <span className="bg-emerald-100 text-emerald-900 px-3 py-1 rounded-full">{t.detectedTm}: {result.parameters.tm_range?.[0] ?? result.parameters.tm}–{result.parameters.tm_range?.[2] ?? result.parameters.tm} °C · {t.optimal} {result.parameters.tm} °C ({t["src_" + result.parameters.source]})</span>
            <span className="bg-slate-100 px-3 py-1 rounded-full">{t.size}: {result.parameters.size_range[0]}–{result.parameters.size_range[1]} bp</span>
            <span className="bg-slate-100 px-3 py-1 rounded-full">{fmt(t.templateSummary, { n: result.template_length, gc: result.template_gc })}</span>
            {result.pairs.length > 0 && <Btn kind="dark" onClick={exportCsv}>{t.csvIdt}</Btn>}
            {result.pairs.length > 0 && <Btn kind="dark" onClick={() => downloadDesignReport(result, designSnapshot?.gene, designSnapshot?.sequence || seq, p.lang, t)}>{t.report}</Btn>}
             {result.pairs.length > 0 && <Btn kind="ghost" onClick={() => downloadDesignBundle(result, designSnapshot)}>{t.reproBundle}</Btn>}
             {result.pairs.length > 0 && <label className="md:col-span-2 flex items-start gap-2 text-xs text-slate-600"><input type="checkbox" checked={allowBlast} onChange={(e) => setAllowBlast(e.target.checked)} className="mt-0.5" />{t.blastConsent}</label>}
          </div>
          {result.warnings.map((w: string) => <div key={w} className="bg-yellow-50 border-s-4 border-yellow-500 p-3 text-sm text-yellow-900">{t["warn_" + w] || w}</div>)}

          {result.pairs.length === 0 ? (
            <div className="bg-yellow-50 border-s-4 border-yellow-500 p-4 rounded">
              <h3 className="font-bold">{t.noPrimers}</h3><p className="text-sm mt-1">{t.noPrimersHelp}</p>
              <pre className="text-xs mt-2 whitespace-pre-wrap" dir="ltr">{[result.explain.PRIMER_LEFT_EXPLAIN, result.explain.PRIMER_RIGHT_EXPLAIN, result.explain.PRIMER_PAIR_EXPLAIN].filter(Boolean).join("\n")}</pre>
            </div>
          ) : (
            <div className="grid lg:grid-cols-3 gap-5">
              {result.pairs.map((pr: any, i: number) => (
                <article key={i} className="border border-slate-200/80 rounded-2xl p-5 bg-white shadow-sm shadow-sm flex flex-col gap-3">
                  <header className="flex justify-between items-center border-b pb-2"><h4 className="font-bold text-[#16233f]">{t.pair} {i + 1}</h4><Risk v={pr.risk.overall} t={t} /></header>
                  {(["left", "right"] as const).map((sd) => (
                    <div key={sd}>
                      <p className="text-xs font-semibold text-slate-500 mb-1">{side(sd)} · {pr[sd].start1}–{pr[sd].end1}</p>
                      <div className="bg-slate-50 rounded p-2 font-mono text-sm flex justify-between items-center" dir="ltr"><span className="break-all">{pr[sd].seq_tail}</span><CopyBtn text={pr[sd].seq_tail} t={t} /></div>
                      <p className="text-xs text-slate-600 mt-1" dir="ltr">{t.tm} {pr[sd].tm} °C · {t.gc} {pr[sd].gc}% · {pr[sd].len} {t.len}</p>
                    </div>
                  ))}
                  {pr.probe && (<div><p className="text-xs font-semibold text-purple-700 mb-1">{t.probe}</p>
                    <div className="bg-purple-50 rounded p-2 font-mono text-sm flex justify-between" dir="ltr"><span className="break-all">{pr.probe.seq}</span><CopyBtn text={pr.probe.seq} t={t} /></div>
                    <p className="text-xs text-slate-600 mt-1" dir="ltr">{t.tm} {pr.probe.tm} °C · {t.gc} {pr.probe.gc}% · {pr.probe.len} {t.len}</p></div>)}
                  <dl className="text-xs space-y-1">
                    {([[t.hairpin, worstOf(pr.hairpin.left.risk, pr.hairpin.right.risk), `${pr.hairpin.left.tm}/${pr.hairpin.right.tm} °C`],
                      [t.selfDimer, worstOf(pr.self_dimer.left.risk, pr.self_dimer.right.risk), `${pr.self_dimer.left.dg}/${pr.self_dimer.right.dg} kcal`],
                      [t.heteroDimer, pr.hetero_dimer.risk, `${pr.hetero_dimer.tm} °C · ${pr.hetero_dimer.dg} kcal`],
                      [t.endDimer, pr.end_dimer.risk, `${pr.end_dimer.dg} kcal`]] as any[]).map(([l, r, d]) => (
                      <div key={l} className="flex justify-between items-center gap-2"><dt>{l}</dt><dd className="flex gap-2 items-center"><span className="text-slate-500" dir="ltr">{d}</span><Risk v={r} t={t} /></dd></div>))}
                  </dl>
                  <div className="bg-slate-100 rounded p-2 text-sm" dir="ltr">
                    <div className="flex flex-wrap justify-between gap-2 font-semibold"><span>{t.size}: {pr.product_size} bp</span><span>{t.anneal}: {pr.anneal_temp} °C</span></div>
                    <p className="text-xs text-slate-600 mt-1">{t.ampliconGc}: {pr.amplicon_gc}%</p>
                  </div>
                  <p className={`text-xs p-2 rounded ${pr.exon.status === "none" ? "bg-yellow-50 text-yellow-900" : pr.exon.status === "unknown" ? "bg-slate-50 text-slate-600" : "bg-green-50 text-green-900"}`}>{t["ex_" + pr.exon.status]}</p>
                  <ul className="text-xs space-y-1">{pr.notes.map((n: any, k: number) => (
                    <li key={k} className={n.kind === "good" ? "text-green-800" : "text-yellow-800"}>{n.kind === "good" ? "✓ " : "! "}{fmt(t["note_" + n.code], { ...n.p, side: n.p.side ? side(n.p.side) : "" })}</li>))}</ul>
                  <div className="flex flex-wrap gap-2 mt-auto">
                    <Btn kind="ghost" onClick={() => savePair(i)}>{saved[i] ? t.saved : t.save}</Btn>
                    <Btn kind="ghost" onClick={() => getProtocol(i)}>{t.protocol}</Btn>
                    <Btn kind="ghost" onClick={() => exportGb(i)}>{t.genbank}</Btn>
                    <Btn onClick={() => runBlast(i)} disabled={!allowBlast || blast[i]?.status === "running"}>{blast[i]?.status === "running" ? t.blasting : t.blast}</Btn>
                  </div>
                  {blast[i]?.status === "error" && <p className="text-xs text-red-700">{blast[i].error}</p>}
                  {blast[i]?.status === "done" && (() => { const b = blast[i].result; return (
                    <div className="text-xs bg-purple-50 border border-violet-200 rounded p-2 space-y-1">
                      <p className="font-semibold">{b.n_products === 0 ? t.blastNone : fmt(t.blastSummary, { n: b.n_products, on: b.n_on_target, other: b.n_other })}</p>
                      <ul className="list-disc ps-4" dir="ltr">{b.products.slice(0, 5).map((x: any) => <li key={x.accession} className="truncate" title={x.title}>{x.on_target ? "✓ " : "⚠ "}{x.accession} · {x.size} bp · {x.mismatches} mm</li>)}</ul>
                      <p className="text-slate-500">{t.blastNote}</p></div>); })()}
                </article>
              ))}
            </div>
          )}
          {result.pairs.length > 0 && <PrimerPairMap length={result.template_length} exons={designSnapshot?.gene?.annotation?.exons || []} pairs={result.pairs} t={t} />}
          {result.pairs.length > 0 && <p className="text-xs text-slate-500" dir="ltr">{fmt(t.provenance, { v: result.parameters.primer3 })}</p>}

          {result.mutation && (
            <div className="border border-slate-200/80 rounded-2xl p-5 bg-white shadow-sm">
              <h4 className="font-bold mb-1">{t.sdm}: {result.mutation.notation}{result.mutation.aa_change ? ` (p.${result.mutation.aa_change}, ${t["eff_" + result.mutation.effect]})` : ""}</h4>
              <p className="text-xs text-slate-500 mb-3">{t.sdmHint}</p>
              {result.sdm && (<div className="space-y-2 font-mono text-sm" dir="ltr">
                <div className="bg-slate-50 p-2 rounded flex justify-between"><span className="break-all">F: {result.sdm.forward}</span><CopyBtn text={result.sdm.forward} t={t} /></div>
                <div className="bg-slate-50 p-2 rounded flex justify-between"><span className="break-all">R: {result.sdm.reverse}</span><CopyBtn text={result.sdm.reverse} t={t} /></div>
                <p className="text-xs font-sans">{result.sdm.length} nt · GC {result.sdm.gc}% · Tm {result.sdm.tm} °C — {result.sdm.meets_criteria ? t.sdmOk : t.sdmWeak}</p></div>)}
            </div>
          )}

          {protocol && (
            <div className="border border-slate-200/80 rounded-2xl p-5 bg-white shadow-sm text-sm space-y-1" dir="ltr">
              <h4 className="font-bold mb-2">{t.protocolTitle} — {t.pair} {protoFor + 1} ({protocol.polymerase_profile})</h4>
              {["initial_denaturation", "denaturation", "annealing", "extension", "final_extension", "cycles"].map((k) => <p key={k}><b>{k.replace(/_/g, " ")}:</b> {protocol[k]}</p>)}
              {protocol.additives.map((a: string) => <p key={a} className="bg-yellow-50 p-2 rounded text-yellow-900">{t["additive_" + a]}</p>)}
              <p className="text-xs text-slate-500 pt-2">{protocol.disclaimer}</p>
            </div>
          )}

          {result.pairs.length > 0 && (<div className="border border-slate-200/80 rounded-2xl p-5 bg-white shadow-sm"><h4 className="font-bold mb-3">{t.gel}</h4><Gel sizes={result.pairs.map((x: any) => x.product_size)} t={t} /></div>)}

          {result.pairs.length > 0 && (
            <div className="border rounded-xl p-4 bg-purple-50 text-center space-y-3">
              <p className="font-semibold text-purple-900">{t.feedbackTitle}</p>
              {fbDone ? <p className="text-green-700 font-semibold">{t.fbThanks}</p> : (<>
                <div className="flex justify-center gap-2 items-center text-sm"><span>{t.fbWhich}</span>
                  <select className="border rounded p-1" value={fbPair} onChange={(e) => setFbPair(Number(e.target.value))}>{result.pairs.map((_: any, i: number) => <option key={i} value={i}>{i + 1}</option>)}</select></div>
                <input className={inputCls + " max-w-md mx-auto"} placeholder={t.fbNotes} value={fbNotes} maxLength={500} onChange={(e) => setFbNotes(e.target.value)} />
                <div className="flex flex-wrap justify-center gap-2">
                  {[["success", "bg-green-600"], ["partial", "bg-blue-600"], ["failed", "bg-red-600"], ["dimer", "bg-yellow-600"]].map(([k, c]) => (
                    <button key={k} onClick={() => sendFeedback(k)} className={`${c} text-white px-4 py-2 rounded-lg text-sm font-semibold`}>{t["fb_" + k]}</button>))}
                </div></>)}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Multiplex                                                           */
/* ------------------------------------------------------------------ */
function MultiplexTab({ t, call, fail }: Ctx) {
  const [text, setText] = useState(""); const [prompt, setPrompt] = useState(""); const [gap, setGap] = useState(20);
  const [res, setRes] = useState<any>(null); const [loading, setLoading] = useState(false);
  const run = async () => {
    setLoading(true); setRes(null);
    try { setRes(await call("/multiplex-design", { method: "POST", body: JSON.stringify({ sequences: text.split("\n").map((s) => s.trim()).filter((s) => s && !s.startsWith(">")), user_prompt: prompt, min_size_gap: gap }) })); }
    catch (e) { fail(e); } finally { setLoading(false); }
  };
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">{t.mpHint}</p>
      <textarea dir="ltr" className={seqCls + " h-40"} value={text} onChange={(e) => setText(e.target.value)} placeholder={"ATGC…\nATGC…"} />
      <div className="grid md:grid-cols-2 gap-4">
        <Field label={t.prompt}><input className={inputCls} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder={t.promptPh} /></Field>
        <Field label={t.mpGap}><input type="number" dir="ltr" className={inputCls} value={gap} onChange={(e) => setGap(parseInt(e.target.value) || 20)} /></Field>
      </div>
      <button onClick={run} disabled={loading} className="w-full bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white font-bold py-3 rounded-lg">{loading ? t.working : t.mpBtn}</button>
      {res && (<div className="space-y-3">
        <p className={`font-semibold ${res.ok ? "text-green-700" : "text-yellow-800"}`}>{res.ok ? t.mpOk : t.mpBad}</p>
        {!res.ok && <ul className="text-sm list-disc ps-5">{res.conflicts.map((c: any, i: number) => <li key={i}>{t.target} {c.a + 1} ↔ {c.b + 1}: {c.type === "size" ? t.mpSize : t.mpDimer}</li>)}</ul>}
        {res.pairs.map((x: any, i: number) => (<div key={i} className="border rounded-lg p-3 bg-slate-50 font-mono text-sm" dir="ltr">
          <b className="font-sans text-[#16233f]">{t.target} {i + 1}</b> · {x.size} bp<br />F: {x.left} ({x.ltm} °C)<br />R: {x.right} ({x.rtm} °C)</div>))}
      </div>)}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Gibson                                                              */
/* ------------------------------------------------------------------ */
function GibsonTab({ t, call, fail }: Ctx) {
  const [ins, setIns] = useState(""); const [vec, setVec] = useState(""); const [ov, setOv] = useState(20); const [pos, setPos] = useState(0); const [tm, setTm] = useState(60);
  const [res, setRes] = useState<any>(null); const [loading, setLoading] = useState(false);
  const run = async () => {
    setLoading(true); setRes(null);
    try { setRes((await call("/gibson-design", { method: "POST", body: JSON.stringify({ insert_sequence: ins, vector_sequence: vec, overlap_length: ov, insertion_pos: pos, target_tm: tm }) })).insert_primers); }
    catch (e) { fail(e); } finally { setLoading(false); }
  };
  const P = ({ label, ovs, ann, tmv, risk }: any) => (
    <div className="bg-white border rounded-lg p-4"><p className="font-semibold text-[#16233f]">{label}</p>
      <p className="font-mono text-sm break-all mt-1" dir="ltr"><span className="text-purple-700">{ovs}</span><span>{ann}</span></p>
      <p className="text-xs text-slate-500 mt-1" dir="ltr">{t.annealSeq} Tm {tmv} °C · {t.hairpin}: <Risk v={risk} t={t} /></p></div>);
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">{t.gibsonHint}</p>
      <Field label={t.gibsonInsert}><textarea dir="ltr" className={seqCls + " h-24"} value={ins} onChange={(e) => setIns(e.target.value)} /></Field>
      <Field label={t.gibsonVector}><textarea dir="ltr" className={seqCls + " h-24"} value={vec} onChange={(e) => setVec(e.target.value)} /></Field>
      <div className="grid md:grid-cols-3 gap-4" dir="ltr">
        <Field label={t.overlap}><input type="number" className={inputCls} value={ov} onChange={(e) => setOv(parseInt(e.target.value) || 20)} /></Field>
        <Field label={t.insPos}><input type="number" className={inputCls} value={pos} onChange={(e) => setPos(parseInt(e.target.value) || 0)} /></Field>
        <Field label={t.targetTm}><input type="number" className={inputCls} value={tm} onChange={(e) => setTm(parseFloat(e.target.value) || 60)} /></Field>
      </div>
      <button onClick={run} disabled={loading} className="w-full bg-purple-700 hover:bg-purple-800 disabled:opacity-50 text-white font-bold py-3 rounded-lg">{loading ? t.working : t.gibsonBtn}</button>
      {res && (<div className="space-y-3 bg-purple-50 p-4 rounded-xl">
        <P label={t.forward} ovs={res.forward_overlap} ann={res.forward_anneal} tmv={res.forward_tm} risk={res.forward_risk} />
        <P label={t.reverse} ovs={res.reverse_overlap} ann={res.reverse_anneal} tmv={res.reverse_tm} risk={res.reverse_risk} />
        <p className="text-xs" dir="ltr"><b>{t.overlapTm}:</b> {res.overlap_tm.join(" / ")} °C · <span className="text-purple-700">■</span> {t.overlapSeq}</p>
        <p className="text-xs font-mono" dir="ltr"><b className="font-sans">{t.junctionPreview}:</b> {res.junction_left} … {res.junction_right}</p>
      </div>)}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* CRISPR                                                              */
/* ------------------------------------------------------------------ */
function CrisprTab(p: Ctx & { seq: string; setSeq: (s: string) => void; annotation: any; onGuides: (g: any[]) => void; openExplorer: (aa: number) => void }) {
  const { t, call, fail, seq, setSeq, annotation } = p;
  const [enzyme, setEnzyme] = useState("SpCas9"); const [pam, setPam] = useState("");
  const [res, setRes] = useState<any>(null); const [loading, setLoading] = useState(false);
  const run = async () => {
    setLoading(true); setRes(null);
    try { const r = await call("/crispr-design", { method: "POST", body: JSON.stringify({ sequence: seq, enzyme, pam, annotation }) }); setRes(r); p.onGuides(r.top_guides); }
    catch (e) { fail(e); } finally { setLoading(false); }
  };
  return (
    <div className="space-y-4">
      <Field label={t.sequence}><textarea dir="ltr" className={seqCls + " h-28"} value={seq} onChange={(e) => setSeq(e.target.value)} /></Field>
      <div className="grid md:grid-cols-2 gap-4">
        <Field label={t.enzyme}><select className={inputCls} value={enzyme} onChange={(e) => setEnzyme(e.target.value)}><option>SpCas9</option><option>SaCas9</option><option>Cas12a</option></select></Field>
        <Field label={t.pamOverride}><input dir="ltr" className={seqCls} value={pam} onChange={(e) => setPam(e.target.value.toUpperCase())} placeholder="NGG" /></Field>
      </div>
      <button onClick={run} disabled={loading || !seq.trim()} className="w-full bg-red-700 hover:bg-red-800 disabled:opacity-50 text-white font-bold py-3 rounded-lg">{loading ? t.working : t.crisprBtn}</button>
      {res && (<div className="space-y-3">
        <p className="text-sm font-semibold">{fmt(t.totalGuides, { n: res.total_guides })}</p>
        <p className="text-xs bg-yellow-50 p-2 rounded text-yellow-900">{res.score_note}</p>
        <div className="grid md:grid-cols-2 gap-3">{res.top_guides.map((g: any, i: number) => (
          <div key={i} className="border rounded-lg p-3 bg-red-50">
            <p className="font-mono text-sm break-all" dir="ltr">{g.guide} <span className="text-red-700">[{g.pam}]</span></p>
            <p className="text-xs text-slate-600 mt-1" dir="ltr">{t.score} {g.score} · GC {g.gc_content}% · {t.strand} {g.strand} · {t.position} {g.start1}–{g.end1}</p>
            {g.cut && (<p className="text-xs mt-1">{t.cutAt} {g.cut.pos}: {t["region_" + g.cut.region]}{g.cut.exon ? ` · ${t.exon} ${g.cut.exon}` : ""}{g.cut.aa_pos ? ` · ${g.cut.aa}${g.cut.aa_pos}` : ""}
              {g.cut.aa_pos && <button className="ms-2 text-emerald-700 underline" onClick={() => p.openExplorer(g.cut.aa_pos)}>{t.showInExplorer}</button>}</p>)}
          </div>))}</div>
      </div>)}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Toolbox                                                             */
/* ------------------------------------------------------------------ */
function ToolboxTab({ t, call, fail }: Ctx) {
  const [s, setS] = useState(""); const [name, setName] = useState("primer"); const [company, setCompany] = useState("IDT");
  const [tm, setTm] = useState<any>(null); const [fmtRes, setFmtRes] = useState<any>(null);
  return (
    <div className="space-y-5">
      <Field label={t.sequence}><textarea dir="ltr" className={seqCls + " h-20"} value={s} onChange={(e) => setS(e.target.value)} placeholder="ATGC…" /></Field>
      <div className="flex flex-wrap gap-3 items-end">
        <Btn onClick={async () => { try { setTm(await call("/calculate-tm", { method: "POST", body: JSON.stringify({ sequence: s }) })); } catch (e) { fail(e); } }}>{t.tmBtn}</Btn>
        <Field label={t.nameLabel}><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label={t.companyLabel}><select className={inputCls} value={company} onChange={(e) => setCompany(e.target.value)}><option>IDT</option><option>Eurofins</option><option>Generic</option></select></Field>
        <Btn kind="ghost" onClick={async () => { try { setFmtRes(await call("/order-format", { method: "POST", body: JSON.stringify({ sequence: s, name, company }) })); } catch (e) { fail(e); } }}>{t.convert}</Btn>
      </div>
      {tm && (<div className="bg-emerald-50/70 p-4 rounded-lg text-sm space-y-1" dir="ltr">
        <p className="text-lg"><b>Tm {tm.tm} °C</b> · GC {tm.gc}% · {tm.length} nt</p>
        <p>{t.hairpin}: {tm.hairpin.tm} °C / {tm.hairpin.dg} kcal · {t.selfDimer}: {tm.homodimer.tm} °C / {tm.homodimer.dg} kcal</p>
        <p className="text-xs text-slate-500">{tm.method} · {tm.conditions}</p></div>)}
      {fmtRes && (<div className="bg-green-50 p-4 rounded-lg" dir="ltr"><pre className="text-sm whitespace-pre-wrap">{fmtRes.formatted}</pre>
        <p className="text-xs text-slate-600 mt-1">{t.recPur}: {fmtRes.recommended_purification}</p>
        <div className="mt-2 flex gap-2"><CopyBtn text={fmtRes.formatted} t={t} /><button className="text-xs text-emerald-700" onClick={() => download("order.csv", fmtRes.formatted, "text/csv")}>CSV</button></div></div>)}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Explorer: transcript map + AlphaFold 3D with hover/click evidence    */
/* ------------------------------------------------------------------ */
const plddtColor = (b: number) => (b > 90 ? 0x0053d6 : b > 70 ? 0x65cbf3 : b > 50 ? 0xffdb13 : 0xff7d45);
const plddtBand = (b: number) => (b > 90 ? "conf_vh" : b > 70 ? "conf_h" : b > 50 ? "conf_l" : "conf_vl");

function ExplorerTab(p: Ctx & { gene: GeneState | null; markers: any[]; focusAa: number | null; llm: boolean }) {
  const { t, call, fail, gene, markers, token } = p;
  const [acc, setAcc] = useState(gene?.uniprot?.accession || "");
  const [af, setAf] = useState<any>(null); const [ann, setAnn] = useState<any>(null);
  const [custom, setCustom] = useState(""); const [source, setSource] = useState("");
  const [loading, setLoading] = useState(false); const [libReady, setLibReady] = useState(false);
  const [hover, setHover] = useState<any>(null); const [sel, setSel] = useState<number | null>(p.focusAa);
  const [selMarker, setSelMarker] = useState<any>(null);
  const [papers, setPapers] = useState<any[] | null>(null); const [explain, setExplain] = useState<any>(null); const [busy, setBusy] = useState(false);
   const [allowStructureUpload, setAllowStructureUpload] = useState(false); const [allowExplainUpload, setAllowExplainUpload] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null); const viewerRef = useRef<any>(null);
  const cds = gene?.annotation?.cds_start ? gene.annotation : null;

  useEffect(() => { if (p.focusAa) setSel(p.focusAa); }, [p.focusAa]);
  useEffect(() => { if ((window as any).$3Dmol) setLibReady(true); }, []);

  const load = async () => {
    if (!acc.trim()) return p.notify(t.noGeneYet);
    setLoading(true); setSource("AlphaFold DB");
    try {
      const [s, a] = await Promise.all([call(`/protein-structure?uniprot=${encodeURIComponent(acc.trim())}`), call(`/protein-annotations?uniprot=${encodeURIComponent(acc.trim())}`).catch(() => null)]);
      setAf(s.pdb); setAnn(a); setPapers(null); setExplain(null);
    } catch (e) { fail(e); } finally { setLoading(false); }
  };
  const predict = async () => {
    if (!allowStructureUpload) return;
    setLoading(true); setSource("ESMFold");
    try { const r = await call("/predict-structure", { method: "POST", body: JSON.stringify({ sequence: custom, consent_external: true }) }); setAf(r.pdb_data); setAnn(null); } catch (e) { fail(e); } finally { setLoading(false); }
  };

  // build viewer
  useEffect(() => {
    const $3 = (window as any).$3Dmol;
    if (!af || !libReady || !boxRef.current || !$3) return;
    boxRef.current.innerHTML = "";
    const v = $3.createViewer(boxRef.current, { backgroundColor: "white" });
    v.addModel(af, "pdb");
    v.setStyle({}, { cartoon: { colorfunc: (a: any) => plddtColor(a.b) } });
    v.setHoverable({}, true, (a: any) => { if (a) setHover({ resi: a.resi, resn: a.resn, b: a.b }); }, () => {});
    v.setClickable({}, true, (a: any) => { if (a) { setSel(a.resi); setSelMarker(null); } });
    v.zoomTo(); v.render();
    viewerRef.current = v;
    return () => { try { v.clear(); } catch { /* ignore */ } };
  }, [af, libReady]);

  // highlights
  useEffect(() => {
    const v = viewerRef.current; if (!v) return;
    v.setStyle({}, { cartoon: { colorfunc: (a: any) => plddtColor(a.b) } });
    if (selMarker?.aaFrom) v.addStyle({ resi: `${selMarker.aaFrom}-${selMarker.aaTo}` }, { stick: { color: "orange", radius: 0.22 } });
    if (sel) { v.addStyle({ resi: sel }, { stick: { color: "magenta", radius: 0.3 }, sphere: { color: "magenta", radius: 0.6 } }); }
    v.render();
  }, [sel, selMarker, af]);

  const aaAt = (pos: number) => (cds && pos >= cds.cds_start && pos <= cds.cds_end ? Math.floor((pos - cds.cds_start) / 3) + 1 : null);
  const active = sel ?? hover?.resi ?? null;
  const resn = hover && hover.resi === active ? hover.resn : null;
  const feats = useMemo(() => (ann && active ? ann.features.filter((f: any) => f.start <= active && active <= f.end).sort((a: any, b: any) => (a.end - a.start) - (b.end - b.start)) : []), [ann, active]);
  const dnaStart = cds && active ? cds.cds_start + 3 * (active - 1) : null;
  const covering = dnaStart ? markers.filter((m) => m.start1 <= dnaStart + 2 && m.end1 >= dnaStart) : [];

  const findPapers = async () => {
    if (!ann?.gene) return; setBusy(true);
    try { const term = feats[0]?.description?.split(";")[0].slice(0, 40) || ""; setPapers((await call(`/literature?gene=${encodeURIComponent(ann.gene)}&term=${encodeURIComponent(term)}`)).results); }
    catch (e) { fail(e); } finally { setBusy(false); }
  };
  const doExplain = async () => {
    if (!token) return p.notify(t.loginRequired);
    if (!allowExplainUpload) return;
    setBusy(true);
    try { setExplain(await call("/explain-residue", { method: "POST", body: JSON.stringify({ uniprot: acc.trim(), residue: active, lang: p.lang, consent_ai: true }) })); }
    catch (e) { fail(e); } finally { setBusy(false); }
  };

  const L = cds ? gene!.sequence.length : 0;
  const mk = markers.map((m) => ({ ...m, aaFrom: aaAt(m.start1), aaTo: aaAt(m.end1) }));

  return (
    <div className="space-y-5">
      <Script src="https://3dmol.org/build/3Dmol-min.js" strategy="afterInteractive" onReady={() => setLibReady(true)} />
      <div className="grid md:grid-cols-[1fr_auto] gap-3 items-end">
        <Field label={t.uniprot}><input dir="ltr" className={seqCls} value={acc} onChange={(e) => { setAcc(e.target.value.toUpperCase()); setAllowExplainUpload(false); }} placeholder="P38398" /></Field>
        <Btn onClick={load} disabled={loading}>{loading ? t.working : t.loadStruct}</Btn>
      </div>
      {!gene && !acc && <p className="text-sm text-slate-500">{t.noGeneYet}</p>}

      {cds && (
        <section className="border border-slate-200/80 rounded-2xl p-5 bg-white shadow-sm" aria-label={t.mapTitle}>
          <h4 className="font-bold text-sm mb-1">{t.mapTitle} — {gene!.symbol} {gene!.accession}</h4>
          <p className="text-xs text-slate-500 mb-2">{t.mapHint}</p>
          <svg viewBox="0 0 1000 110" className="w-full" direction="ltr">
            {gene!.annotation.exons.map((e: number[], i: number) => (<rect key={i} x={(e[0] / L) * 1000} y="40" width={Math.max(1, ((e[1] - e[0] + 1) / L) * 1000)} height="26" fill={i % 2 ? "#93c5fd" : "#3b82f6"}><title>{t.exon} {i + 1}: {e[0]}–{e[1]}</title></rect>))}
            {gene!.annotation.exons.slice(0, -1).map((e: number[], i: number) => {
              const x = (e[1] / L) * 1000;
              return <line key={`j${i}`} x1={x} x2={x} y1="34" y2="70" stroke="#475569" strokeWidth="2" strokeDasharray="3 3"><title>{t.mapJunction} {i + 1}–{i + 2}</title></line>;
            })}
            <rect x={(cds.cds_start / L) * 1000} y="70" width={((cds.cds_end - cds.cds_start + 1) / L) * 1000} height="6" fill="#0f172a"><title>CDS {cds.cds_start}–{cds.cds_end}</title></rect>
            {mk.map((m, i) => { const x = (m.start1 / L) * 1000; const w = Math.max(3, ((m.end1 - m.start1 + 1) / L) * 1000); const y = m.kind === "primer" ? 18 : 84;
              return (<g key={i} className="cursor-pointer" onClick={() => { setSelMarker(m); if (m.aaFrom) setSel(m.aaFrom); }}>
                <rect x={x} y={y} width={w} height="14" rx="2" fill={m.kind === "primer" ? "#ea580c" : "#16a34a"} stroke={selMarker === m ? "#000" : "none"} /><title>{m.label} {m.start1}–{m.end1}{m.aaFrom ? ` · aa ${m.aaFrom}-${m.aaTo}` : ""}</title></g>); })}
          </svg>
          <div className="flex flex-wrap gap-4 text-xs text-slate-600 mt-1" dir="ltr">
            <span className="inline-flex items-center gap-1"><i className="inline-block w-3 h-3 rounded-sm bg-blue-600" />{t.exon}</span>
            <span className="inline-flex items-center gap-1"><i className="inline-block h-3 border-s-2 border-dashed border-slate-600" />{t.mapJunction}</span>
            <span className="inline-flex items-center gap-1"><i className="inline-block w-3 h-1 bg-slate-900" />CDS</span>
          </div>
          <p className="text-xs text-slate-500 mt-2">{t.mapTranscriptNote}</p>
        </section>
      )}

      {af && (
        <div className="grid lg:grid-cols-[1.4fr_1fr] gap-4">
          <div>
            <div ref={boxRef} className="w-full border rounded-xl overflow-hidden relative bg-white" style={{ height: 480 }} />
            <div className="flex flex-wrap gap-3 text-xs mt-2" dir="ltr">
              {[["#0053d6", ">90"], ["#65cbf3", "70–90"], ["#ffdb13", "50–70"], ["#ff7d45", "<50"]].map(([c, l]) => (<span key={l} className="inline-flex items-center gap-1"><i className="inline-block w-3 h-3 rounded-sm" style={{ background: c }} />{l}</span>))}
              <span className="text-slate-500">pLDDT · {source}</span></div>
          </div>
          <aside className="border border-slate-200/80 rounded-2xl p-5 bg-white shadow-sm text-sm space-y-3 min-h-[200px]" aria-live="polite">
            {!active ? <p className="text-slate-500">{t.hoverHint}</p> : (<>
              <h4 className="font-bold text-[#16233f]" dir="ltr">{resn ? `${resn} ${active}${AA3[resn] ? ` (${AA3[resn]})` : ""}` : `${t.residue} ${active}`}</h4>
              {hover && hover.resi === active && <p className="text-xs">{t.plddt}: {Math.round(hover.b)} — {t[plddtBand(hover.b)]}</p>}
              <div><p className="font-semibold text-xs mb-1">{t.features}</p>
                {feats.length === 0 ? <p className="text-xs text-slate-500">{t.noFeat}</p> : (<ul className="space-y-1 text-xs">{feats.slice(0, 6).map((f: any, i: number) => (
                  <li key={i}><b>{f.type}</b> {f.start}–{f.end}{f.description ? `: ${f.description}` : ""}{f.variant ? ` (${f.variant})` : ""}
                    {f.pubmed.map((id: string) => <a key={id} className="text-emerald-700 ms-1 underline" href={`https://pubmed.ncbi.nlm.nih.gov/${id}/`} target="_blank" rel="noreferrer">PMID {id}</a>)}</li>))}</ul>)}</div>
              {dnaStart && <p className="text-xs" dir="ltr"><b>{t.dnaCodon}:</b> {dnaStart}–{dnaStart + 2}{covering.length > 0 && <> · {t.covers}: {covering.map((m) => m.label).join(", ")}</>}</p>}
              {ann && (<div className="flex flex-wrap gap-2">
                <Btn kind="ghost" onClick={findPapers} disabled={busy}>{t.findPapers}</Btn>
                {p.llm && <Btn kind="dark" onClick={doExplain} disabled={busy || !allowExplainUpload}>{t.explain}</Btn>}</div>)}
               {p.llm && ann && <label className="flex items-start gap-2 text-xs text-slate-600"><input type="checkbox" checked={allowExplainUpload} onChange={(e) => setAllowExplainUpload(e.target.checked)} className="mt-0.5" />{t.explainConsent}</label>}
              {explain && (<div className="bg-slate-50 p-3 rounded text-xs space-y-2"><p className="whitespace-pre-wrap">{explain.text}</p>
                <ul className="space-y-1">{explain.sources.map((s: any) => <li key={s.n}>[{s.n}] <a className="text-emerald-700 underline" href={s.link} target="_blank" rel="noreferrer">{s.title}</a></li>)}</ul>
                <p className="text-slate-500">{t.explainNote}</p></div>)}
              {papers && (<div><p className="font-semibold text-xs mb-1">{t.papers}</p><ul className="space-y-2 text-xs">{papers.map((x: any, i: number) => (
                <li key={i}><a className="text-emerald-700 underline" href={x.link} target="_blank" rel="noreferrer" dir="ltr">{x.title}</a><br /><span className="text-slate-500" dir="ltr">{x.authors} · {x.journal} {x.year}{x.open_access ? " · OA" : ""}</span></li>))}</ul></div>)}
            </>)}
            {ann?.function && <details className="text-xs"><summary className="cursor-pointer font-semibold">{t.functionTxt}</summary><p className="mt-1" dir="ltr">{ann.function}</p></details>}
          </aside>
        </div>
      )}
      <details className="text-sm"><summary className="cursor-pointer font-semibold">{t.orSeq}</summary>
        <textarea dir="ltr" className={seqCls + " h-20 mt-2"} value={custom} onChange={(e) => { setCustom(e.target.value); setAllowStructureUpload(false); }} placeholder="MKTIIALSYIFCLVFADYKDDDDK…" />
         <label className="flex items-start gap-2 text-xs text-slate-600 mt-2"><input type="checkbox" checked={allowStructureUpload} onChange={(e) => setAllowStructureUpload(e.target.checked)} className="mt-0.5" />{t.structureConsent}</label>
        <div className="mt-2"><Btn kind="ghost" onClick={predict} disabled={loading || !custom.trim() || !allowStructureUpload}>{t.predict}</Btn></div></details>
      <p className="text-xs text-slate-500">{t.licenseTxt}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Library                                                             */
/* ------------------------------------------------------------------ */
function LibraryTab({ t, call, token, notify, fail }: Ctx) {
  const [rows, setRows] = useState<any[]>([]);
  const load = useCallback(async () => { if (!token) return; try { setRows((await call("/my-primers")).primers); } catch (e) { fail(e); } }, [token]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);
  if (!token) return <p className="text-sm">{t.loginRequired}</p>;
  const exportAll = () => {
    const lines = ["Name,Sequence,Scale,Purification"];
    rows.forEach((r) => { lines.push(`${r.name}_F,${r.left_seq},25nm,STD`); lines.push(`${r.name}_R,${r.right_seq},25nm,STD`); });
    download("my_primers.csv", lines.join("\n") + "\n", "text/csv");
  };
  return (
    <div className="space-y-3">
      {rows.length === 0 ? <p>{t.libEmpty}</p> : <Btn kind="dark" onClick={exportAll}>{t.libExport}</Btn>}
      {rows.map((r, i) => (
        <div key={r.id ?? `l${i}`} className="border rounded-lg p-3 bg-slate-50 flex justify-between gap-3">
          <div className="min-w-0"><p className="font-semibold">{r.name} {r.legacy && <span className="text-xs text-slate-500">({t.legacy})</span>}</p>
            <p className="font-mono text-xs break-all" dir="ltr">{r.left_seq} / {r.right_seq}</p>
            <p className="text-xs text-slate-500" dir="ltr">Tm {Number(r.left_tm || 0).toFixed(1)}/{Number(r.right_tm || 0).toFixed(1)} °C{r.product_size ? ` · ${r.product_size} bp` : ""}{r.gene ? ` · ${r.gene}` : ""}</p></div>
          {r.id && <Btn kind="danger" onClick={async () => { try { await call(`/my-primers/${r.id}`, { method: "DELETE" }); load(); } catch (e) { notify(String((e as any).message)); } }}>{t.libDelete}</Btn>}
        </div>))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* AI chat assistant (floating)                                        */
/* ------------------------------------------------------------------ */
type ChatMsg = { role: "user" | "assistant"; content: string };

function ChatBox({ t, lang, call, token, notify, fail, llm, context }: Ctx & { llm: boolean; context: string }) {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const [allowAiRequest, setAllowAiRequest] = useState(false);
  const [shareContext, setShareContext] = useState(false);
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, busy, open]);

  const send = async (text?: string) => {
    const q = (text ?? input).trim();
    if (!q || busy) return;
    if (!llm) return notify(t.chat_disabled);
    if (!token) return notify(t.loginRequired);
    if (!allowAiRequest) return;
    const next: ChatMsg[] = [...msgs, { role: "user", content: q.slice(0, 2000) }];
    setMsgs(next); setInput(""); setBusy(true);
    try {
      const r = await call("/ask-ai", { method: "POST", body: JSON.stringify({ messages: next.slice(-12), lang, context: shareContext ? context.slice(0, 6000) : "", consent_ai: true, share_context: shareContext }) });
      setMsgs((m) => [...m, { role: "assistant", content: r.reply }]);
    } catch (e) { setMsgs((m) => m.slice(0, -1)); setInput(q); fail(e); } finally { setBusy(false); }
  };

  return (
    <div className="fixed bottom-4 end-4 z-50 flex flex-col items-end gap-2">
      {open && (
        <section role="dialog" aria-label={t.chat_title} className="pa-panel w-[min(92vw,400px)] h-[min(75vh,580px)] bg-white border border-slate-200 rounded-3xl shadow-2xl flex flex-col overflow-hidden">
          <header className="bg-[#101a30] text-white px-4 py-3 flex items-center justify-between gap-2">
            <div><p className="font-bold">{t.chat_title}</p><p className="text-xs text-emerald-100">{t.aiDisclosure}</p></div>
            <div className="flex gap-1">
              {msgs.length > 0 && <button type="button" onClick={() => setMsgs([])} className="text-xs bg-[#16233f] hover:bg-white/20 rounded px-2 py-1">{t.chat_clear}</button>}
              <button type="button" aria-label="close" onClick={() => setOpen(false)} className="text-lg leading-none px-2 hover:text-blue-200">×</button>
            </div>
          </header>
          <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-slate-50" aria-live="polite">
            {msgs.length === 0 && (<div className="space-y-2">
              <p className="text-sm bg-white border rounded-xl p-3">{t.chat_hello}</p>
              {[t.chat_s1, t.chat_s2, t.chat_s3].map((sug) => (
                <button key={sug} type="button" onClick={() => send(sug)} disabled={!allowAiRequest} className="block w-full text-start text-sm bg-emerald-50/70 hover:bg-emerald-100 text-emerald-900 rounded-lg px-3 py-2 disabled:opacity-50">{sug}</button>))}
            </div>)}
            {msgs.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <p dir="auto" className={`max-w-[85%] whitespace-pre-wrap text-sm rounded-2xl px-3 py-2 ${m.role === "user" ? "bg-[#16233f] text-white" : "bg-white border text-slate-800"}`}>{m.content}</p>
              </div>))}
            {busy && <p className="text-sm text-slate-500">{t.working}</p>}
            <div ref={endRef} />
          </div>
          <footer className="border-t p-2 space-y-1">
            <label className="flex items-start gap-2 text-[11px] text-slate-600"><input type="checkbox" checked={allowAiRequest} onChange={(e) => setAllowAiRequest(e.target.checked)} className="mt-0.5" />{t.aiConsent}</label>
            {context && <label className="flex items-start gap-2 text-[11px] text-slate-600"><input type="checkbox" checked={shareContext} onChange={(e) => setShareContext(e.target.checked)} className="mt-0.5" />{t.aiContextConsent}</label>}
            <div className="flex gap-2">
              <textarea dir="auto" rows={2} className={inputCls + " resize-none text-sm"} value={input} maxLength={2000} placeholder={t.chat_ph}
                onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }} />
              <Btn onClick={() => send()} disabled={busy || !input.trim() || !allowAiRequest}>{t.chat_send}</Btn>
            </div>
            <p className="text-[11px] text-slate-500 px-1">{t.chat_note}</p>
          </footer>
        </section>
      )}
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open}
        className="rounded-full bg-[#101a30] px-5 py-3 font-semibold text-white shadow-xl shadow-[#101a30]/30 ring-1 ring-emerald-300/30 transition hover:bg-[#1a2846] hover:shadow-emerald-500/20">{open ? "×" : `✦ ${t.chat_open}`}</button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page shell                                                          */
/* ------------------------------------------------------------------ */
function AccountTools({ t, token, onLogin, onLogout, call, notify, fail, lang }: Ctx & { token: string | null; onLogin: (access: string) => void; onLogout: () => void }) {
  const [email,setEmail]=useState(""); const [password,setPassword]=useState(""); const [resetPassword,setResetPassword]=useState("");
  const [oneTimeToken,setOneTimeToken]=useState(""); const [message,setMessage]=useState(""); const [busy,setBusy]=useState(false);
  const googleButtonRef=useRef<HTMLDivElement>(null);
  const googleCallback=useCallback(async (response:any)=>{
    if(!response?.credential) { setMessage(lang==="fa"?"پاسخ معتبر از Google دریافت نشد.":"Google did not return a valid credential."); return; }
    setBusy(true); setMessage("");
    try {
      const r=await apiFetch("/auth/google",null,{method:"POST",body:JSON.stringify({credential:response.credential})});
      sessionStorage.setItem("token",r.access_token);
      if(r.refresh_token) sessionStorage.setItem("refresh_token",r.refresh_token);
      onLogin(r.access_token); setMessage(t.auth_ok);
    } catch(e:any) { setMessage(String(e.message||e)); }
    finally { setBusy(false); }
  },[lang,onLogin,t.auth_ok]);
  useEffect(()=>{
    if(!GOOGLE_CLIENT_ID || !googleButtonRef.current) return;
    let active=true;
    const renderGoogleButton=()=>{
      const google=(window as any).google;
      if(!active || !google?.accounts?.id || !googleButtonRef.current) return;
      google.accounts.id.initialize({client_id:GOOGLE_CLIENT_ID,callback:googleCallback,auto_select:false});
      google.accounts.id.renderButton(googleButtonRef.current,{
        theme:"outline",size:"large",shape:"rectangular",text:"continue_with",
        logo_alignment:"left",width:300,locale:lang==="fa"?"fa":"en"
      });
    };
    const src="https://accounts.google.com/gsi/client";
    const existing=document.querySelector('script[src="'+src+'"]') as HTMLScriptElement|null;
    if((window as any).google?.accounts?.id) renderGoogleButton();
    else if(existing) existing.addEventListener("load",renderGoogleButton,{once:true});
    else {
      const script=document.createElement("script"); script.src=src; script.async=true; script.defer=true;
      script.onload=renderGoogleButton; document.head.appendChild(script);
    }
    return ()=>{active=false;};
  },[googleCallback,lang]);
  useEffect(()=>{ const q=new URLSearchParams(window.location.search); const verify=q.get("verify_token"), reset=q.get("reset_token");
    if(reset) setOneTimeToken(reset);
    if(verify){ setBusy(true); void apiFetch("/auth/verify-email",null,{method:"POST",body:JSON.stringify({token:verify})})
      .then(()=>setMessage(t.auth_ok)).catch(e=>setMessage(String(e.message||e))).finally(()=>setBusy(false)); }
    if(verify||reset){q.delete("verify_token");q.delete("reset_token");const next=window.location.pathname+(q.toString()?`?${q}`:"");window.history.replaceState({},"",next);}
  },[]);
  const register=async()=>{setBusy(true);setMessage("");try{const r=await apiFetch("/register",null,{method:"POST",body:JSON.stringify({email,password})});setMessage(r.message||t.auth_ok);}catch(e:any){setMessage(String(e.message||e));}finally{setBusy(false);}};
  const login=async()=>{setBusy(true);setMessage("");try{const body=new URLSearchParams({username:email,password});const r=await apiFetch("/login",null,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body});
    sessionStorage.setItem("token",r.access_token);if(r.refresh_token)sessionStorage.setItem("refresh_token",r.refresh_token);onLogin(r.access_token);setMessage(t.auth_ok);
  }catch(e:any){setMessage(String(e.message||e));}finally{setBusy(false);}};
  const sendLink=async(path:string)=>{setBusy(true);setMessage("");try{const r=await apiFetch(path,null,{method:"POST",body:JSON.stringify({email})});setMessage(r.message||t.auth_ok);}catch(e:any){setMessage(String(e.message||e));}finally{setBusy(false);}};
  const verify=async()=>{setBusy(true);try{const r=await apiFetch("/auth/verify-email",null,{method:"POST",body:JSON.stringify({token:oneTimeToken})});setMessage(r.message||t.auth_ok);}catch(e:any){setMessage(String(e.message||e));}finally{setBusy(false);}};
  const reset=async()=>{setBusy(true);try{const r=await apiFetch("/auth/reset-password",null,{method:"POST",body:JSON.stringify({token:oneTimeToken,new_password:resetPassword})});setMessage(r.message||t.auth_ok);setResetPassword("");setOneTimeToken("");}catch(e:any){setMessage(String(e.message||e));}finally{setBusy(false);}};
  const exportData=async()=>{try{const d=await call("/privacy/export");download("primer-ai-my-data.json",JSON.stringify(d,null,2),"application/json");}catch(e){fail(e);}};
  return <div className="space-y-3 p-3 border rounded-xl bg-slate-50"><p className="text-xs text-slate-600">{t.auth_notice}</p>
    <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
      <p className="text-center text-xs text-slate-500">{lang==="fa"?"ورود یا ثبت‌نام سریع با حساب Google":"Continue or sign up with Google"}</p>
      {GOOGLE_CLIENT_ID
        ? <div className="flex justify-center" aria-label="Continue with Google"><div ref={googleButtonRef} /></div>
        : <p className="text-center text-xs text-amber-700">{lang==="fa"?"ورود با Google پس از تنظیم شناسه OAuth فعال می‌شود.":"Google sign-in will appear after the OAuth client is configured."}</p>}
    </div>
    <div className="grid md:grid-cols-2 gap-2"><input className={inputCls} type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder={t.auth_email}/><input className={inputCls} type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder={t.auth_password} minLength={8}/></div>
    <div className="flex flex-wrap gap-2"><Btn onClick={register} disabled={busy||!email||password.length<8}>{t.auth_register}</Btn><Btn kind="ghost" onClick={login} disabled={busy||!email||!password}>{t.auth_login}</Btn>
      <Btn kind="ghost" onClick={()=>void sendLink("/auth/request-email-verification")} disabled={busy||!email}>{t.auth_verify_request}</Btn><Link className="inline-flex items-center rounded-lg px-3 py-2 text-sm font-semibold text-emerald-700 underline underline-offset-2 hover:text-emerald-900" href="/forgot-password">{t.auth_forgot}</Link></div>
    {(oneTimeToken||resetPassword)&&<div className="grid md:grid-cols-2 gap-2"><input className={seqCls} value={oneTimeToken} onChange={e=>setOneTimeToken(e.target.value)} placeholder={t.auth_code}/><input type="password" className={inputCls} value={resetPassword} onChange={e=>setResetPassword(e.target.value)} placeholder={t.auth_new_password}/>
      <Btn kind="ghost" onClick={verify} disabled={busy||!oneTimeToken}>{t.auth_verify_token}</Btn><Btn onClick={reset} disabled={busy||!oneTimeToken||resetPassword.length<8}>{t.auth_reset_token}</Btn></div>}
    <div className="flex flex-wrap gap-2">{token&&<><Btn kind="ghost" onClick={exportData}>{t.auth_export}</Btn><Btn kind="danger" onClick={onLogout}>{t.logout}</Btn></>}</div>
    {message&&<p role="status" aria-live="polite" className="text-sm text-[#16233f]">{message}</p>}
  </div>;
}

function ClassroomTab({ t, call, token, notify, fail, design, qpcrRes }: Ctx & { design: any; qpcrRes: any }) {
  const [classes, setClasses] = useState<any[]>([]); const [selected, setSelected] = useState("");
  const [detail, setDetail] = useState<any>(null); const [className, setClassName] = useState(""); const [joinCode, setJoinCode] = useState("");
  const [newCode, setNewCode] = useState(""); const [title, setTitle] = useState(""); const [instructions, setInstructions] = useState(""); const [due, setDue] = useState("");
  const [review, setReview] = useState<Record<number, { feedback: string; grade: string }>>({});
  const loadClasses = useCallback(async () => { if (!token) return; try { const r=await call("/classrooms"); setClasses(r.classrooms||[]); }
    catch(e){ fail(e); } }, [token, call, fail]);
  const loadDetail = useCallback(async (id: string) => { if (!id) { setDetail(null); return; } try { setDetail(await call(`/classrooms/${id}`)); }
    catch(e){ fail(e); } }, [call, fail]);
  useEffect(() => { void loadClasses(); }, [loadClasses]);
  useEffect(() => { if (selected) void loadDetail(selected); else setDetail(null); }, [selected, loadDetail]);
  if (!token) return <p className="text-sm">{t.loginRequired}</p>;
  const createClass = async () => { try { const r=await call("/classrooms",{method:"POST",body:JSON.stringify({name:className})});
    setNewCode(r.join_code); setClassName(""); await loadClasses(); setSelected(String(r.id)); } catch(e){ fail(e); } };
  const joinClass = async () => { try { const r=await call("/classrooms/join",{method:"POST",body:JSON.stringify({join_code:joinCode})});
    setJoinCode(""); await loadClasses(); setSelected(String(r.id)); } catch(e){ fail(e); } };
  const createAssignment = async () => { if (!selected) return; try { await call(`/classrooms/${selected}/assignments`,{method:"POST",body:JSON.stringify({title,instructions,due_at:due})});
    setTitle("");setInstructions("");setDue(""); await loadDetail(selected); } catch(e){ fail(e); } };
  const submitWork = async (assignmentId:number) => { if (!selected) return; try { await call(`/classrooms/${selected}/submissions`,{method:"POST",body:JSON.stringify({assignment_id:assignmentId,payload:{design:design||null,qpcr:qpcrRes||null}})}); notify(t.classroom_submit,"ok"); await loadDetail(selected); }
    catch(e){fail(e);} };
  const saveReview = async (submissionId:number) => { if(!selected)return; const r=review[submissionId]||{feedback:"",grade:""}; try { await call(`/classrooms/${selected}/submissions/${submissionId}/feedback`,{method:"POST",body:JSON.stringify(r)}); await loadDetail(selected); }
    catch(e){fail(e);} };
  return <div className="space-y-5"><section className="border rounded-xl p-4 bg-emerald-50/70 space-y-3"><h2 className="text-xl font-bold text-[#16233f]">{t.classroom_title}</h2><p className="text-sm">{t.classroom_desc}</p>
    <div className="grid md:grid-cols-2 gap-3"><div className="flex gap-2"><input className={inputCls} value={className} onChange={e=>setClassName(e.target.value)} placeholder={t.classroom_name}/><Btn onClick={createClass} disabled={className.trim().length<2}>{t.classroom_create}</Btn></div>
      <div className="flex gap-2"><input dir="ltr" className={seqCls} value={joinCode} onChange={e=>setJoinCode(e.target.value.toUpperCase())} placeholder={t.classroom_code}/><Btn kind="ghost" onClick={joinClass} disabled={!joinCode.trim()}>{t.classroom_join}</Btn></div></div>
    {newCode && <p className="p-3 bg-white border rounded text-sm"><b>{t.classroom_created_code}</b> <code className="font-mono text-lg select-all">{newCode}</code></p>}
    <div className="grid md:grid-cols-2 gap-3"><Field label={t.classroom_select}><select className={inputCls} value={selected} onChange={e=>setSelected(e.target.value)}><option value="">{t.classroom_select}</option>{classes.map(c=><option key={c.id} value={c.id}>{c.name} · {c.role==="teacher"?t.classroom_role_teacher:t.classroom_role_student}</option>)}</select></Field></div>
  </section>
  {detail && <section className="space-y-4"><h3 className="font-bold text-lg">{detail.name} · {detail.role==="teacher"?t.classroom_role_teacher:t.classroom_role_student}</h3>
    {detail.role==="teacher" && <div className="border rounded-xl p-4 space-y-3"><h4 className="font-semibold">{t.classroom_assignment}</h4><input className={inputCls} value={title} onChange={e=>setTitle(e.target.value)} placeholder={t.classroom_assignment_title}/>
      <textarea className={inputCls} value={instructions} onChange={e=>setInstructions(e.target.value)} placeholder={t.classroom_instructions} maxLength={4000}/><input type="date" className={inputCls} value={due} onChange={e=>setDue(e.target.value)}/>
      <Btn onClick={createAssignment} disabled={title.trim().length<2}>{t.classroom_publish}</Btn></div>}
    {detail.assignments?.length===0 && <p className="text-sm text-slate-500">{t.classroom_empty}</p>}
    {(detail.assignments||[]).map((a:any)=><article key={a.id} className="border rounded-xl p-4 space-y-3"><div><h4 className="font-semibold">{a.title}</h4>{a.instructions&&<p className="text-sm whitespace-pre-wrap">{a.instructions}</p>}{a.due_at&&<p className="text-xs text-slate-500">{t.classroom_due}: {a.due_at}</p>}</div>
      {detail.role==="student" && <div><Btn onClick={()=>submitWork(a.id)} disabled={!design&&!qpcrRes}>{t.classroom_submit}</Btn>{!design&&!qpcrRes&&<p className="text-xs text-slate-500 mt-1">{t.classroom_no_results}</p>}
        {a.submissions?.map((sub:any)=><p key={sub.id} className="mt-2 text-sm bg-slate-50 p-2 rounded">{sub.feedback&&<><b>{t.classroom_review}:</b> {sub.feedback}</>}{sub.grade&&<> · <b>{t.classroom_grade}:</b> {sub.grade}</>}</p>)}</div>}
      {detail.role==="teacher" && <div className="space-y-3"><p className="font-semibold text-sm">{t.classroom_submissions} ({a.submissions?.length||0})</p>{a.submissions?.map((sub:any)=><div key={sub.id} className="border rounded p-3 space-y-2"><p className="text-xs">{sub.student_email || `Student #${sub.user_id}`} · {sub.created_at}</p><details><summary className="cursor-pointer text-xs">View submitted results</summary><pre className="text-xs whitespace-pre-wrap overflow-auto max-h-64">{JSON.stringify(sub.payload,null,2)}</pre></details>
        <input className={inputCls} value={review[sub.id]?.grade??sub.grade??""} onChange={e=>setReview(x=>({...x,[sub.id]:{feedback:x[sub.id]?.feedback??sub.feedback??"",grade:e.target.value}}))} placeholder={t.classroom_grade}/>
        <textarea className={inputCls} value={review[sub.id]?.feedback??sub.feedback??""} onChange={e=>setReview(x=>({...x,[sub.id]:{grade:x[sub.id]?.grade??sub.grade??"",feedback:e.target.value}}))} placeholder={t.classroom_review}/>
        <Btn kind="ghost" onClick={()=>saveReview(sub.id)}>{t.classroom_save_review}</Btn></div>)}</div>}
    </article>)}
  </section>}
  </div>;
}

const TAB_GROUPS: { key: string; tabs: TabId[] }[] = [
  { key: "group_design", tabs: ["design", "multiplex", "gibson", "crispr"] },
  { key: "group_analyze", tabs: ["qpcr", "explorer", "bio"] },
  { key: "group_research", tabs: ["pharma"] },
  { key: "group_tools", tabs: ["toolbox", "troubleshoot", "library"] },
  { key: "group_learn", tabs: ["tutorial", "classroom"] },
];

/** Decorative agarose-gel lanes: bands glow like SYBR-stained DNA under blue light. */
function GelHero({ rtl }: { rtl: boolean }) {
  const lanes = [[0.18, 0.46, 0.7], [0.3, 0.55], [0.22, 0.4, 0.62, 0.82], [0.36, 0.74], [0.15, 0.5, 0.66]];
  return (
    <div aria-hidden="true" className={`pa-gel absolute top-20 bottom-6 hidden md:flex w-[40%] items-stretch justify-end gap-3 opacity-90 ${rtl ? "left-8" : "right-8"}`} dir="ltr">
      <div className="flex flex-col justify-between py-1 pe-1">{[3000, 1000, 500, 200, 100].map((bp, i) => (
        <span key={bp} className="flex items-center gap-1.5 text-[10px] font-mono text-emerald-200/60"><i className="pa-band block h-[3px] w-6 rounded-full bg-emerald-200/50" style={{ animationDelay: `${i * 0.4}s` }} />{bp}</span>))}</div>
      {lanes.map((bands, li) => (
        <div key={li} className="relative w-10 rounded-md bg-white/[0.04] ring-1 ring-white/10">
          <span className="absolute -top-1 start-1/2 h-2 w-7 -translate-x-1/2 rounded-sm bg-black/40" />
          {bands.map((y, bi) => (<i key={bi} className="pa-band absolute start-1 end-1 h-[5px] rounded-full bg-[#5ef0a8]"
            style={{ top: `${y * 100}%`, animationDelay: `${(li * 3 + bi) * 0.35}s`, boxShadow: "0 0 12px 2px rgba(94,240,168,.55)" }} />))}
        </div>))}
    </div>
  );
}

const SHELL_CSS = `
@layer base{.pa-root *,.pa-root ::before,.pa-root ::after{border-color:#e2e8f0}}
.pa-root{font-family:var(--font-geist-sans),Tahoma,Arial,sans-serif;-webkit-font-smoothing:antialiased}
.pa-root[dir=rtl]{font-family:Tahoma,var(--font-geist-sans),Arial,sans-serif}
.pa-root[lang=zh]{font-family:"Inter","PingFang SC","Microsoft YaHei","Noto Sans SC",system-ui,sans-serif}
.pa-root .font-mono{font-family:var(--font-geist-mono),ui-monospace,Consolas,monospace}
.pa-root table th{font-weight:600;color:#334155}
.pa-root ::selection{background:#bbf7d0;color:#052e1c}
@keyframes paBand{0%,100%{opacity:.55;filter:saturate(.8)}50%{opacity:1;filter:saturate(1.2)}}
@keyframes paRise{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.pa-band{animation:paBand 4.8s ease-in-out infinite}
.pa-panel{animation:paRise .35s cubic-bezier(.2,.7,.2,1) both}
.pa-step{animation:paRise .5s cubic-bezier(.2,.7,.2,1) both}
.pa-demo{animation:paFloat 7s ease-in-out infinite}
@keyframes paFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
.pa-lanes{background-image:repeating-linear-gradient(90deg,#fff 0 46px,transparent 46px 70px)}
@media (prefers-reduced-motion:reduce){.pa-band,.pa-panel,.pa-step,.pa-demo{animation:none}}`;

const LANDING_CORE: Record<"en" | "fa", any> = {
  en: {
    nav_tools: "Tools", nav_classroom: "For classrooms", nav_sources: "Data sources", open: "Open workbench",
    kicker: "Free molecular biology workbench",
    h1a: "From gene to primers,", h1b: "qPCR and 3D structure.", h1c: "One workbench.",
    sub: "Fetch a RefSeq transcript, design exon-aware primers, check specificity, analyze Ct data and map residues on AlphaFold models. Ask in your own language. Nothing to install.",
    cta_start: "Start for free", cta_try: "Try it without an account", cta_note: "Most tools work without signing in. An account saves your primers and joins classrooms.",
    demo_gene: "GENE_X · example transcript", demo_prompt: "qPCR, Tm 60, span an exon junction", demo_pair: "Pair 1", demo_fwd: "Forward", demo_rev: "Reverse",
    demo_junction: "Spans an exon–exon junction", demo_size: "Product 118 bp", demo_risk: "Dimer risk: low", demo_label: "Illustrative example",
    flow_title: "The path a student actually takes", flow: [["Fetch", "Gene symbol to RefSeq mRNA with exon map"], ["Design", "Primer3 pairs, probes, tails, mutagenesis"], ["Verify", "Hairpins, dimers, BLAST specificity"], ["Analyze", "ΔΔCt or Pfaffl with replicate statistics"]],
    tools_title: "Everything on the bench", tools_sub: "Open any tool directly.",
    tools: { design: ["PCR", "Primer design", "Standard, qPCR and Sanger modes with exon-junction awareness."], qpcr: ["ΔΔCt", "RT-qPCR analysis", "Fold change, NTC/−RT checks, standard curves, Welch tests."],
      multiplex: ["MPX", "Multiplex", "Pick compatible pairs with separated band sizes."], gibson: ["GIB", "Gibson assembly", "Overlap primers and junction preview."],
      crispr: ["gRNA", "CRISPR guides", "SpCas9, SaCas9 and Cas12a PAM scanning."], explorer: ["3D", "Gene & protein explorer", "AlphaFold structure, UniProt features, literature."],
      toolbox: ["Tm", "Toolbox", "Tm calculator and vendor order formats."], library: ["LIB", "My library", "Save pairs and export order sheets."] },
    class_kicker: "For instructors", class_title: "Run a lab course from one link.", class_body: "Create a class, share a join code, publish assignments and review each student's submitted design or qPCR result with feedback and a grade.",
    class_points: ["Join codes, not spreadsheets", "Submissions keep the exact inputs", "Available in 7 languages"], class_cta: "Open classroom",
    trust_title: "Built on the references you would cite", trust_sub: "Methods, sources and retrieval time stay with the result so you can cite them. Research use only — not for diagnosis or treatment decisions.",
    privacy_title: "Your sequences, your call.", privacy_body: "BLAST, ESMFold and AI features ask before sending data to an outside service. Export or delete your data anytime.",
    final_title: "Design your next primer pair now.", contact: "Contact",
    svc_kicker: "Molecular biology services", svc_title: "We run the analysis for you.", svc_sub: "From raw files to the final figure for your thesis or paper.",
    svc_items: [["qPCR data analysis", "ΔΔCt and Pfaffl, efficiency curves, QC and publication-ready charts."], ["Statistical analysis", "t-tests, ANOVA, non-parametric tests and regression in R, SPSS or GraphPad Prism."],
      ["Primer, probe & CRISPR design", "PCR, qPCR, cloning and mutagenesis primers plus gRNAs, checked with Primer-BLAST."], ["Sequence analysis", "Sanger read QC, alignment, variant and mutation detection."],
      ["Bioinformatics", "GEO and RNA-seq data, differential expression, enrichment and pathway analysis."], ["Figures & methods", "Publication-ready figures, methods write-up and interpretation of results."]],
    svc_cta: "Request a service", svc_telegram: "Message on Telegram", svc_note: "Send a short description of your project; we reply with scope, timeline and a quote.",
  },
  fa: {
    nav_tools: "ابزارها", nav_classroom: "برای کلاس‌ها", nav_sources: "منابع داده", open: "ورود به میز کار",
    kicker: "میز کار رایگان زیست‌شناسی مولکولی",
    h1a: "از ژن تا پرایمر،", h1b: "qPCR و ساختار سه‌بعدی.", h1c: "همه در یک میز کار.",
    sub: "ترنسکریپت RefSeq را بگیرید، پرایمر آگاه از اگزون طراحی کنید، اختصاصیت را بسنجید، داده‌ی Ct را تحلیل کنید و residueها را روی مدل AlphaFold ببینید. به زبان خودتان بپرسید؛ بدون نصب.",
    cta_start: "شروع رایگان", cta_try: "امتحان بدون حساب", cta_note: "بیشتر ابزارها بدون ورود کار می‌کنند. با حساب کاربری پرایمرها ذخیره می‌شوند و می‌توانید عضو کلاس شوید.",
    demo_gene: "GENE_X · ترنسکریپت نمونه", demo_prompt: "qPCR، Tm ۶۰، روی اتصال اگزون", demo_pair: "جفت ۱", demo_fwd: "رفت", demo_rev: "برگشت",
    demo_junction: "روی اتصال اگزون–اگزون", demo_size: "محصول ۱۱۸ bp", demo_risk: "خطر دایمر: کم", demo_label: "نمونه‌ی نمایشی",
    flow_title: "مسیری که یک دانشجو واقعاً طی می‌کند", flow: [["دریافت", "از نماد ژن تا mRNA مرجع با نقشه‌ی اگزون"], ["طراحی", "جفت‌های Primer3، پروب، دنباله و موتاژنز"], ["سنجش", "سنجاقی، دایمر و اختصاصیت با BLAST"], ["تحلیل", "ΔΔCt یا Pfaffl با آمار تکرارهای زیستی"]],
    tools_title: "همه‌چیز روی میز کار", tools_sub: "هر ابزار را مستقیم باز کنید.",
    tools: { design: ["PCR", "طراحی پرایمر", "حالت‌های معمولی، qPCR و سنگر با توجه به اتصال اگزون‌ها."], qpcr: ["ΔΔCt", "تحلیل RT-qPCR", "تغییر بیان، کنترل NTC و −RT، منحنی استاندارد، آزمون Welch."],
      multiplex: ["MPX", "مولتی‌پلکس", "انتخاب جفت‌های سازگار با باندهای جدا از هم."], gibson: ["GIB", "مونتاژ Gibson", "پرایمرهای همپوشان و پیش‌نمایش محل اتصال."],
      crispr: ["gRNA", "گایدهای CRISPR", "جست‌وجوی PAM برای SpCas9، SaCas9 و Cas12a."], explorer: ["3D", "کاوشگر ژن و پروتئین", "ساختار AlphaFold، ویژگی‌های UniProt و مقالات."],
      toolbox: ["Tm", "ابزارها", "محاسبه‌گر Tm و فرمت سفارش شرکت‌ها."], library: ["LIB", "کتابخانه‌ی من", "ذخیره‌ی جفت‌ها و خروجی فرم سفارش."] },
    class_kicker: "برای استادها", class_title: "یک درس عملی را با یک لینک اداره کنید.", class_body: "کلاس بسازید، کد عضویت را به دانشجوها بدهید، تکلیف منتشر کنید و نتیجه‌ی طراحی یا qPCR هر دانشجو را با بازخورد و نمره بررسی کنید.",
    class_points: ["کد عضویت به‌جای فایل اکسل", "تحویل‌ها ورودی دقیق را نگه می‌دارند", "در دسترس به ۷ زبان"], class_cta: "ورود به کلاس",
    trust_title: "ساخته‌شده روی منابعی که در مقاله ارجاع می‌دهید", trust_sub: "روش، منبع و زمان دریافت کنار نتیجه می‌مانند تا قابل ارجاع باشند. فقط برای پژوهش — نه تشخیص و نه تصمیم درمان.",
    privacy_title: "توالی شما، تصمیم شما.", privacy_body: "BLAST، ESMFold و قابلیت‌های هوش مصنوعی پیش از ارسال داده به سرویس بیرونی از شما اجازه می‌گیرند. هر زمان بخواهید داده‌هایتان را خروجی بگیرید یا حذف کنید.",
    final_title: "جفت پرایمر بعدی‌تان را همین حالا طراحی کنید.", contact: "تماس",
    svc_kicker: "خدمات زیست‌شناسی مولکولی", svc_title: "تحلیل‌تان را ما انجام می‌دهیم.", svc_sub: "از فایل خام تا شکل نهایی برای پایان‌نامه یا مقاله.",
    svc_items: [["تحلیل داده‌ی qPCR", "ΔΔCt و Pfaffl، منحنی بازده، کنترل کیفیت و نمودارهای آماده‌ی مقاله."], ["تحلیل آماری", "آزمون t، ANOVA، آزمون‌های ناپارامتری و رگرسیون با R، SPSS یا GraphPad Prism."],
      ["طراحی پرایمر، پروب و CRISPR", "پرایمر PCR، qPCR، کلونینگ و موتاژنز و gRNA، بررسی‌شده با Primer-BLAST."], ["تحلیل توالی", "کنترل کیفیت خوانش‌های سنگر، هم‌ترازی، شناسایی واریانت و جهش."],
      ["بیوانفورماتیک", "داده‌های GEO و RNA-seq، بیان افتراقی، تحلیل غنی‌سازی و مسیرها."], ["شکل‌ها و بخش روش‌ها", "شکل‌های آماده‌ی انتشار، نگارش روش‌ها و تفسیر نتایج."]],
    svc_cta: "درخواست خدمت با ایمیل", svc_telegram: "پیام در تلگرام", svc_note: "توضیح کوتاهی از پروژه‌تان بفرستید؛ دامنه‌ی کار، زمان‌بندی و هزینه را اعلام می‌کنیم.",
  },
};
const LANDING = {
  ...LANDING_CORE,
  ...Object.fromEntries(Object.entries(EXTRA_LANDING).map(([code, dict]) => [code, { ...LANDING_CORE.en, ...dict }])),
} as Record<Lang, any>;

// Official contact address. Assembled at runtime so it is not present as plain text in the server HTML
// (reduces scraping by spam bots). Not overridable by env on purpose.
const SERVICES_EMAIL = () => ["info", "bioaiflow.ir"].join("@");
const SERVICES_TELEGRAM = (process.env.NEXT_PUBLIC_SERVICES_TELEGRAM || "https://t.me/moh3nko").trim();
const servicesMailto = (subject: string) => `mailto:${SERVICES_EMAIL()}?subject=${encodeURIComponent(subject)}`;

function LangSelect({ lang, setLang, label }: { lang: Lang; setLang: (l: Lang) => void; label: string }) {
  return (
    <select aria-label={label} value={lang} onChange={(e) => setLang(e.target.value as Lang)}
      className="cursor-pointer rounded-full bg-white/10 px-3 py-1.5 font-semibold text-white ring-1 ring-white/15 hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-[#5ef0a8]">
      {LANGUAGES.map((l) => <option key={l.code} value={l.code} className="text-slate-900">{l.label}</option>)}
    </select>
  );
}

const SOURCES = ["Primer3", "NCBI RefSeq", "BLAST", "UniProt", "AlphaFold DB", "Europe PMC", "ESMFold", "Open Targets", "ChEMBL", "RCSB PDB", "ClinicalTrials.gov"];

function DemoCard({ L }: { L: any }) {
  return (
    <div className="pa-demo relative rounded-3xl bg-white p-5 text-slate-800 shadow-2xl shadow-black/30 ring-1 ring-white/20" dir="ltr">
      <div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold text-slate-500" dir="auto">{L.demo_gene}</span>
        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">{L.demo_label}</span></div>
      <div className="pa-step mt-3 rounded-xl bg-[#f3f6f4] px-3 py-2 text-sm text-slate-600" style={{ animationDelay: ".2s" }} dir="auto">› <span className="pa-type">{L.demo_prompt}</span></div>
      <div className="mt-4 grid gap-3">
        <div className="pa-step rounded-2xl border border-slate-200 p-3" style={{ animationDelay: "1.1s" }}>
          <div className="flex items-center justify-between"><b className="text-sm text-[#16233f]" dir="auto">{L.demo_pair}</b><span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800" dir="auto">{L.demo_risk}</span></div>
          {[[L.demo_fwd, "GAGCCCACAGATACCTGGAAG", "60.1"], [L.demo_rev, "TCCTCTGCATCCTCTTGGTCA", "60.4"]].map(([side, sq, tm]) => (
            <div key={side} className="mt-2"><span className="text-[11px] font-semibold text-slate-500" dir="auto">{side} · Tm {tm} °C</span>
              <div className="font-mono text-[13px] tracking-wide text-slate-800">{sq}</div></div>))}
        </div>
        <div className="pa-step flex items-center gap-3" style={{ animationDelay: "1.9s" }}>
          <div className="flex h-16 w-28 items-end justify-around rounded-xl bg-[#101a30] px-2 pb-2">
            {[0.25, 0.5, 0.7].map((y, i) => <i key={i} className="flex h-full w-5 flex-col justify-start pt-1"><span className={`pa-band block h-[3px] rounded-full ${i === 1 ? "bg-[#5ef0a8] shadow-[0_0_8px_rgba(94,240,168,.8)]" : "bg-emerald-200/40"}`} style={{ marginTop: `${y * 40}px` }} /></i>)}
          </div>
          <div className="space-y-1 text-xs"><p className="font-semibold text-emerald-700" dir="auto">✓ {L.demo_junction}</p><p className="text-slate-500" dir="auto">{L.demo_size}</p></div>
        </div>
      </div>
    </div>
  );
}

// Product positioning: copy is deliberately limited to functionality represented in the supplied code.
const PRODUCT_PATHS: Record<Lang, { headline: string; molecular: string; molecularDesc: string; pharma: string; pharmaDesc: string; openMolecular: string; openPharma: string; pharmaNote: string }> = {
  en: { headline: "Molecular biology and pharmaceutical research, in one workbench.", molecular: "Molecular Biology Workbench", molecularDesc: "Primer design, qPCR, CRISPR and protein exploration.", pharma: "Pharmaceutical Research", pharmaDesc: "Explore medicines, molecular targets, mechanisms, pathways and clinical studies.", openMolecular: "Open molecular tools", openPharma: "Explore pharmaceutical research", pharmaNote: "Sign-in and approved research access required. For research use only." },
  fa: { headline: "زیست‌شناسی مولکولی و پژوهش دارویی، در یک محیط کاری.", molecular: "ابزارهای زیست‌شناسی مولکولی", molecularDesc: "طراحی پرایمر، تحلیل qPCR، بررسی CRISPR و پروتئین.", pharma: "پژوهش دارویی", pharmaDesc: "بررسی داروها، اهداف مولکولی، مکانیسم‌ها، مسیرها و مطالعات بالینی.", openMolecular: "ورود به ابزارهای مولکولی", openPharma: "ورود به پژوهش دارویی", pharmaNote: "ورود به حساب و تأیید دسترسی پژوهشی لازم است. فقط برای استفاده پژوهشی." },
  de: { headline: "Molekularbiologie und Arzneimittelforschung an einem Ort.", molecular: "Molekularbiologie", molecularDesc: "Primerdesign, qPCR, CRISPR und Proteine untersuchen.", pharma: "Arzneimittelforschung", pharmaDesc: "Arzneistoffe, molekulare Ziele, Wirkmechanismen, Signalwege und klinische Studien erkunden.", openMolecular: "Molekulare Werkzeuge öffnen", openPharma: "Arzneimittelforschung öffnen", pharmaNote: "Anmeldung und freigegebener Forschungszugang erforderlich. Nur für Forschungszwecke." },
  fr: { headline: "Biologie moléculaire et recherche pharmaceutique, dans un même espace.", molecular: "Biologie moléculaire", molecularDesc: "Conception d’amorces, qPCR, CRISPR et exploration des protéines.", pharma: "Recherche pharmaceutique", pharmaDesc: "Explorer les médicaments, cibles, mécanismes, voies et études cliniques.", openMolecular: "Ouvrir les outils moléculaires", openPharma: "Ouvrir la recherche pharmaceutique", pharmaNote: "Connexion et accès de recherche approuvé requis. Réservé à la recherche." },
  ru: { headline: "Молекулярная биология и фармацевтические исследования в одной среде.", molecular: "Молекулярная биология", molecularDesc: "Дизайн праймеров, qPCR, CRISPR и изучение белков.", pharma: "Фармацевтические исследования", pharmaDesc: "Поиск лекарств, молекулярных мишеней, механизмов, путей и клинических исследований.", openMolecular: "Открыть молекулярные инструменты", openPharma: "Открыть фармацевтические исследования", pharmaNote: "Необходимы вход и одобренный исследовательский доступ. Только для исследований." },
  ar: { headline: "البيولوجيا الجزيئية والبحث الدوائي في مساحة واحدة.", molecular: "أدوات البيولوجيا الجزيئية", molecularDesc: "تصميم البادئات وتحليل qPCR وCRISPR واستكشاف البروتينات.", pharma: "البحث الدوائي", pharmaDesc: "استكشاف الأدوية والأهداف الجزيئية والآليات والمسارات والدراسات السريرية.", openMolecular: "فتح الأدوات الجزيئية", openPharma: "فتح البحث الدوائي", pharmaNote: "يلزم تسجيل الدخول والموافقة على الوصول البحثي. للاستخدام البحثي فقط." },
  zh: { headline: "分子生物学与药物研究，一个工作台。", molecular: "分子生物学工作台", molecularDesc: "引物设计、qPCR、CRISPR 与蛋白质探索。", pharma: "药物研究", pharmaDesc: "探索药物、分子靶点、作用机制、通路及临床研究。", openMolecular: "打开分子工具", openPharma: "进入药物研究", pharmaNote: "需要登录并获得研究访问权限。仅供研究使用。" },
};

function RevealEmail({ lang }: { lang: Lang }) {
  const d = demoDict(lang);
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState(false);
  if (!shown) return <button type="button" onClick={() => setShown(true)} className="mt-3 text-sm text-slate-300 underline underline-offset-4 hover:text-white">{d.showEmail}</button>;
  const addr = SERVICES_EMAIL();
  return (
    <p className="mt-3 flex flex-wrap items-center gap-3 text-sm text-slate-300">
      <span dir="ltr" className="select-all">{addr}</span>
      <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(addr); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* ignore */ } }}
        className="rounded-lg px-2.5 py-1 text-xs font-semibold text-white ring-1 ring-white/20 hover:bg-white/10">{copied ? d.copied : d.copy}</button>
    </p>
  );
}

/* ------------------------------------------------------------------ */
/* Services demo + sample work (illustrative data)                     */
/* ------------------------------------------------------------------ */
const DEMO_T = {
  en: {
    title: "See the analysis before you hire us",
    lead: "Drag the threshold on an amplification plot. Ct values and fold change update live, which is what we check in your data.",
    demoTitle: "qPCR demo: ΔΔCt from amplification curves",
    illus: "Illustrative data", threshold: "Fluorescence threshold", cycle: "Cycle", fluo: "Fluorescence (norm.)",
    ctTable: "Ct values", ctrl: "Control", trt: "Treated", target: "Target", ref: "Reference gene", ddct: "ΔΔCt", fold: "Fold change (2^−ΔΔCt)",
    note: "The fold change stays stable while the threshold sits in the exponential phase. If it drifts, the data needs QC.",
    samples: "Sample work",
    s1: "qPCR results", s1d: "Normalized expression, mean ± SD (n = 3), Welch t-test.",
    s2: "Primer design", s2d: "Exon-junction pair with dimer and specificity check.",
    s3: "RNA-seq / GEO", s3d: "Differential expression volcano plot, then enrichment.",
    fwd: "Forward", rev: "Reverse", prod: "Product", up: "Up", down: "Down",
    showEmail: "Show email address", copy: "Copy", copied: "Copied", allIllus: "All data in this section is illustrative.",
  },
  fa: {
    title: "پیش از سفارش، نتیجه کار را ببینید",
    lead: "روی نمودار تکثیر، آستانه را جابه‌جا کنید. مقدار Ct و تغییر بیان همان لحظه به‌روز می‌شود. دقیقاً همین موارد را در داده‌های شما بررسی می‌کنیم.",
    demoTitle: "دمو qPCR: محاسبه ΔΔCt از منحنی‌های تکثیر",
    illus: "داده نمونه", threshold: "آستانه فلورسانس", cycle: "چرخه", fluo: "فلورسانس (نرمال)",
    ctTable: "مقادیر Ct", ctrl: "کنترل", trt: "تیمار", target: "ژن هدف", ref: "ژن مرجع", ddct: "ΔΔCt", fold: "تغییر بیان (2^−ΔΔCt)",
    note: "تا وقتی آستانه داخل فاز نمایی باشد، تغییر بیان ثابت می‌ماند. اگر عدد جابه‌جا شود، داده نیاز به کنترل کیفیت دارد.",
    samples: "نمونه کار",
    s1: "نتایج qPCR", s1d: "بیان نرمال‌شده، میانگین ± انحراف معیار (n = 3)، آزمون Welch.",
    s2: "طراحی پرایمر", s2d: "جفت پرایمر عبوردهنده از اتصال اگزون‌ها، با بررسی دایمر و اختصاصیت.",
    s3: "RNA-seq / GEO", s3d: "نمودار آتشفشانی بیان افتراقی و سپس آنالیز غنی‌سازی.",
    fwd: "رفت", rev: "برگشت", prod: "محصول", up: "افزایش", down: "کاهش",
    showEmail: "نمایش نشانی ایمیل", copy: "کپی", copied: "کپی شد", allIllus: "همه داده‌های این بخش نمونه هستند.",
  },
};

const DEMO_EXTRA: Record<string, Partial<typeof DEMO_T.en>> = {
  de: {"title": "Sehen Sie die Analyse, bevor Sie uns beauftragen", "lead": "Ziehen Sie den Schwellenwert im Amplifikationsplot. Ct-Werte und Fold Change werden live aktualisiert – genau das prüfen wir in Ihren Daten.", "demoTitle": "qPCR-Demo: ΔΔCt aus Amplifikationskurven", "illus": "Beispieldaten", "threshold": "Fluoreszenz-Schwellenwert", "cycle": "Zyklus", "fluo": "Fluoreszenz (norm.)", "ctTable": "Ct-Werte", "ctrl": "Kontrolle", "trt": "Behandelt", "target": "Zielgen", "ref": "Referenzgen", "ddct": "ΔΔCt", "fold": "Fold Change (2^−ΔΔCt)", "note": "Der Fold Change bleibt stabil, solange der Schwellenwert in der exponentiellen Phase liegt. Driftet er, braucht die Datenqualität eine Prüfung.", "samples": "Arbeitsbeispiele", "s1": "qPCR-Ergebnisse", "s1d": "Normalisierte Expression, Mittelwert ± SD (n = 3), Welch-t-Test.", "s2": "Primerdesign", "s2d": "Exon-Exon-Primerpaar mit Dimer- und Spezifitätsprüfung.", "s3": "RNA-seq / GEO", "s3d": "Volcano-Plot der differenziellen Expression, danach Anreicherungsanalyse.", "fwd": "Vorwärts", "rev": "Rückwärts", "prod": "Produkt", "up": "Hoch", "down": "Runter", "showEmail": "E-Mail-Adresse anzeigen", "copy": "Kopieren", "copied": "Kopiert", "allIllus": "Alle Daten in diesem Abschnitt sind Beispieldaten."},
  fr: {"title": "Voyez l'analyse avant de nous confier votre projet", "lead": "Faites glisser le seuil sur une courbe d'amplification. Les valeurs de Ct et le fold change se mettent à jour en direct : c'est exactement ce que nous vérifions dans vos données.", "demoTitle": "Démo qPCR : ΔΔCt à partir de courbes d'amplification", "illus": "Données illustratives", "threshold": "Seuil de fluorescence", "cycle": "Cycle", "fluo": "Fluorescence (norm.)", "ctTable": "Valeurs de Ct", "ctrl": "Témoin", "trt": "Traité", "target": "Gène cible", "ref": "Gène de référence", "ddct": "ΔΔCt", "fold": "Fold change (2^−ΔΔCt)", "note": "Le fold change reste stable tant que le seuil se situe dans la phase exponentielle. S'il dérive, les données nécessitent un contrôle qualité.", "samples": "Exemples de travaux", "s1": "Résultats qPCR", "s1d": "Expression normalisée, moyenne ± ET (n = 3), test t de Welch.", "s2": "Conception d'amorces", "s2d": "Paire d'amorces à cheval sur une jonction exon-exon, avec contrôle des dimères et de la spécificité.", "s3": "RNA-seq / GEO", "s3d": "Volcano plot d'expression différentielle, puis enrichissement.", "fwd": "Sens", "rev": "Antisens", "prod": "Produit", "up": "Surexprimé", "down": "Sous-exprimé", "showEmail": "Afficher l'adresse e-mail", "copy": "Copier", "copied": "Copié", "allIllus": "Toutes les données de cette section sont illustratives."},
  ru: {"title": "Посмотрите анализ до того, как заказать", "lead": "Перемещайте порог на графике амплификации. Значения Ct и кратность изменения обновляются сразу: именно это мы проверяем в ваших данных.", "demoTitle": "Демо qPCR: ΔΔCt по кривым амплификации", "illus": "Демонстрационные данные", "threshold": "Порог флуоресценции", "cycle": "Цикл", "fluo": "Флуоресценция (норм.)", "ctTable": "Значения Ct", "ctrl": "Контроль", "trt": "Обработка", "target": "Целевой ген", "ref": "Референсный ген", "ddct": "ΔΔCt", "fold": "Кратность изменения (2^−ΔΔCt)", "note": "Кратность изменения остаётся стабильной, пока порог лежит в экспоненциальной фазе. Если она «плавает», данные требуют контроля качества.", "samples": "Примеры работ", "s1": "Результаты qPCR", "s1d": "Нормированная экспрессия, среднее ± SD (n = 3), t-критерий Уэлча.", "s2": "Дизайн праймеров", "s2d": "Пара праймеров через стык экзонов с проверкой димеров и специфичности.", "s3": "RNA-seq / GEO", "s3d": "Вулкан-график дифференциальной экспрессии, затем анализ обогащения.", "fwd": "Прямой", "rev": "Обратный", "prod": "Продукт", "up": "Повышение", "down": "Понижение", "showEmail": "Показать адрес электронной почты", "copy": "Копировать", "copied": "Скопировано", "allIllus": "Все данные в этом разделе — демонстрационные."},
  ar: {"title": "شاهد التحليل قبل أن تتعاقد معنا", "lead": "حرّك العتبة على منحنى التضخيم. تتحدّث قيم Ct ومعدل التغيّر مباشرةً، وهذا ما نفحصه في بياناتك.", "demoTitle": "عرض qPCR: حساب ΔΔCt من منحنيات التضخيم", "illus": "بيانات توضيحية", "threshold": "عتبة الفلورة", "cycle": "الدورة", "fluo": "الفلورة (معيَّرة)", "ctTable": "قيم Ct", "ctrl": "الشاهد", "trt": "المعالَج", "target": "الجين الهدف", "ref": "الجين المرجعي", "ddct": "ΔΔCt", "fold": "معدل التغيّر (2^−ΔΔCt)", "note": "يبقى معدل التغيّر ثابتًا ما دامت العتبة ضمن الطور الأسّي. وإن انحرف فالبيانات تحتاج إلى ضبط جودة.", "samples": "نماذج من أعمالنا", "s1": "نتائج qPCR", "s1d": "تعبير مُطبَّع، المتوسط ± الانحراف المعياري (n = 3)، اختبار Welch.", "s2": "تصميم البادئات", "s2d": "زوج بادئات يعبر وصلة الإكسونات، مع فحص الثنائيات والنوعية.", "s3": "RNA-seq / GEO", "s3d": "مخطط البركان للتعبير التفاضلي ثم تحليل الإثراء.", "fwd": "الأمامي", "rev": "العكسي", "prod": "الناتج", "up": "ارتفاع", "down": "انخفاض", "showEmail": "إظهار البريد الإلكتروني", "copy": "نسخ", "copied": "تم النسخ", "allIllus": "جميع البيانات في هذا القسم توضيحية."},
  zh: {"title": "下单之前，先看看分析结果", "lead": "在扩增曲线上拖动阈值，Ct 值和倍数变化会实时更新——这正是我们在您的数据中检查的内容。", "demoTitle": "qPCR 演示：由扩增曲线计算 ΔΔCt", "illus": "示例数据", "threshold": "荧光阈值", "cycle": "循环数", "fluo": "荧光（归一化）", "ctTable": "Ct 值", "ctrl": "对照", "trt": "处理", "target": "目标基因", "ref": "参考基因", "ddct": "ΔΔCt", "fold": "倍数变化 (2^−ΔΔCt)", "note": "只要阈值位于指数期，倍数变化就保持稳定；若出现漂移，说明数据需要质控。", "samples": "案例展示", "s1": "qPCR 结果", "s1d": "归一化表达量，均值 ± SD（n = 3），Welch t 检验。", "s2": "引物设计", "s2d": "跨外显子—外显子连接的引物对，并检查二聚体与特异性。", "s3": "RNA-seq / GEO", "s3d": "差异表达火山图，随后进行富集分析。", "fwd": "正向", "rev": "反向", "prod": "产物", "up": "上调", "down": "下调", "showEmail": "显示邮箱地址", "copy": "复制", "copied": "已复制", "allIllus": "本节所有数据均为示例。"},
};
const demoDict = (lang: Lang) => ({ ...DEMO_T.en, ...(lang === "fa" ? DEMO_T.fa : DEMO_EXTRA[lang] || {}) }) as typeof DEMO_T.en;

const SD_K = 1.4;
const SD_CURVES = [
  { id: "tc", c0: 24.1, color: "#94A3B8", dash: undefined },
  { id: "tt", c0: 21.9, color: "#5ef0a8", dash: undefined },
  { id: "rc", c0: 18.0, color: "#94A3B8", dash: "5 4" },
  { id: "rt", c0: 18.1, color: "#5ef0a8", dash: "5 4" },
] as const;
const sdFl = (c: number, c0: number) => 1 / (1 + Math.exp(-(c - c0) / SD_K));
const sdCt = (c0: number, th: number) => c0 - SD_K * Math.log(1 / th - 1);
const SD_W = 600, SD_H = 300, SD_PL = 44, SD_PR = 14, SD_PT = 14, SD_PB = 38;
const sdX = (c: number) => SD_PL + (c / 40) * (SD_W - SD_PL - SD_PR);
const sdY = (v: number) => SD_PT + (1 - v) * (SD_H - SD_PT - SD_PB);
const SD_VOLCANO = (() => {
  let seed = 7;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: 150 }, () => {
    const x = (r() + r() + r() - 1.5) * 3.2;
    const y = Math.abs(x) * (0.8 + r() * 1.6) + r() * 0.7;
    return { x, y: Math.min(y, 6.2) };
  });
})();

function ServicesDemo({ lang }: { lang: Lang }) {
  const d = demoDict(lang);
  const [thr, setThr] = useState(0.2);
  const cts = useMemo(() => Object.fromEntries(SD_CURVES.map((c) => [c.id, sdCt(c.c0, thr)])) as Record<string, number>, [thr]);
  const ddct = cts.tt - cts.rt - (cts.tc - cts.rc);
  const fold = Math.pow(2, -ddct);
  const curvePath = (c0: number) => Array.from({ length: 81 }, (_, i) => { const c = i / 2; return `${i ? "L" : "M"}${sdX(c).toFixed(1)} ${sdY(sdFl(c, c0)).toFixed(1)}`; }).join("");
  const tag = "ms-2 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium text-slate-400 ring-1 ring-white/15";
  return (
    <div className="mt-8">
      <h3 className="text-lg font-bold text-white">{d.title}</h3>
      <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-300">{d.lead}</p>

      <div className="mt-4 rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10 md:p-5">
        <div className="mb-3 flex flex-wrap items-center gap-1.5"><h4 className="font-bold text-white">{d.demoTitle}</h4><span className={tag}>{d.illus}</span></div>
        <div className="grid gap-6 lg:grid-cols-[1.7fr_1fr]">
          <div className="min-w-0">
            <svg viewBox={`0 0 ${SD_W} ${SD_H}`} role="img" aria-label={d.demoTitle} style={{ direction: "ltr" }} className="block h-auto w-full">
              {[0, 0.25, 0.5, 0.75, 1].map((v) => (
                <g key={v}><line x1={SD_PL} x2={SD_W - SD_PR} y1={sdY(v)} y2={sdY(v)} stroke="rgba(255,255,255,.12)" />
                  <text x={SD_PL - 8} y={sdY(v) + 4} textAnchor="end" fontSize="11" className="fill-slate-400">{v}</text></g>
              ))}
              {[0, 10, 20, 30, 40].map((c) => <text key={c} x={sdX(c)} y={SD_H - SD_PB + 18} textAnchor="middle" fontSize="11" className="fill-slate-400">{c}</text>)}
              <text x={(SD_PL + SD_W - SD_PR) / 2} y={SD_H - 4} textAnchor="middle" fontSize="11" className="fill-slate-400">{d.cycle}</text>
              <text transform={`translate(11 ${(SD_PT + SD_H - SD_PB) / 2}) rotate(-90)`} textAnchor="middle" fontSize="11" className="fill-slate-400">{d.fluo}</text>
              {SD_CURVES.map((c) => <path key={c.id} d={curvePath(c.c0)} fill="none" stroke={c.color} strokeWidth="2.4" strokeDasharray={c.dash} />)}
              <line x1={SD_PL} x2={SD_W - SD_PR} y1={sdY(thr)} y2={sdY(thr)} stroke="#fbbf24" strokeWidth="1.6" strokeDasharray="6 4" />
              {SD_CURVES.map((c) => <circle key={c.id} cx={sdX(cts[c.id])} cy={sdY(thr)} r="4.5" fill={c.color} stroke="#101a30" strokeWidth="1.5" />)}
            </svg>
            <div className="my-2 flex flex-wrap gap-4 text-xs text-slate-400" aria-hidden="true">
              <span className="inline-flex items-center gap-1.5"><i className="h-[3px] w-3.5 rounded bg-slate-400" />{d.ctrl}</span>
              <span className="inline-flex items-center gap-1.5"><i className="h-[3px] w-3.5 rounded bg-[#5ef0a8]" />{d.trt}</span>
              <span className="inline-flex items-center gap-1.5"><i className="h-0 w-3.5 border-t-2 border-dashed border-slate-400" />{d.ref}</span>
            </div>
            <label className="block text-sm text-slate-200">
              <span>{d.threshold}: <b className="tabular-nums text-amber-300" dir="ltr">{thr.toFixed(2)}</b></span>
              <input type="range" min={0.05} max={0.5} step={0.01} value={thr} onChange={(e) => setThr(parseFloat(e.target.value))}
                className="mt-2 block h-7 w-full accent-amber-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5ef0a8]" />
            </label>
          </div>
          <div className="min-w-0">
            <table className="w-full border-collapse text-sm tabular-nums">
              <caption className="pb-1.5 text-start font-semibold text-white">{d.ctTable}</caption>
              <thead><tr className="text-xs text-slate-400"><th className="p-2 text-start font-normal" /><th className="p-2 text-start font-normal">{d.ctrl}</th><th className="p-2 text-start font-normal">{d.trt}</th></tr></thead>
              <tbody className="text-slate-200">
                <tr className="border-t border-white/10"><th scope="row" className="p-2 text-start font-normal text-slate-300">{d.target}</th><td className="p-2" dir="ltr">{cts.tc.toFixed(2)}</td><td className="p-2" dir="ltr">{cts.tt.toFixed(2)}</td></tr>
                <tr className="border-t border-white/10"><th scope="row" className="p-2 text-start font-normal text-slate-300">{d.ref}</th><td className="p-2" dir="ltr">{cts.rc.toFixed(2)}</td><td className="p-2" dir="ltr">{cts.rt.toFixed(2)}</td></tr>
              </tbody>
            </table>
            <dl className="mt-4 space-y-1">
              <div className="flex items-baseline justify-between gap-3"><dt className="text-sm text-slate-400">{d.ddct}</dt><dd className="font-semibold tabular-nums text-white" dir="ltr">{ddct.toFixed(2)}</dd></div>
              <div className="flex items-baseline justify-between gap-3"><dt className="text-sm text-slate-400">{d.fold}</dt><dd className="text-3xl font-extrabold tabular-nums text-[#5ef0a8]" dir="ltr">{fold.toFixed(2)}×</dd></div>
            </dl>
            <p className="mt-3 text-xs leading-relaxed text-slate-400">{d.note}</p>
          </div>
        </div>
      </div>

      <h3 className="mb-3 mt-8 flex flex-wrap items-center gap-1.5 text-lg font-bold text-white">{d.samples}<span className={tag}>{d.illus}</span></h3>
      <div className="grid gap-4 md:grid-cols-3">
        <article className="rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10">
          <svg viewBox="0 0 260 150" role="img" aria-label={d.s1} style={{ direction: "ltr" }} className="block h-auto w-full">
            <line x1="28" x2="250" y1="124" y2="124" stroke="rgba(255,255,255,.2)" />
            {[{ g: "IL6", tr: 4.2, e: 0.6 }, { g: "TNF", tr: 2.9, e: 0.4 }, { g: "IL10", tr: 0.45, e: 0.1 }].map((b, i) => {
              const x = 44 + i * 70, u = 20;
              return (<g key={b.g}>
                <rect x={x} y={124 - u} width="20" height={u} fill="#94A3B8" />
                <rect x={x + 22} y={124 - b.tr * u} width="20" height={b.tr * u} fill="#5ef0a8" />
                <line x1={x + 32} x2={x + 32} y1={124 - (b.tr + b.e) * u} y2={124 - (b.tr - b.e) * u} stroke="#fff" strokeWidth="1.5" />
                <text x={x + 21} y="140" textAnchor="middle" fontSize="11" className="fill-slate-400">{b.g}</text></g>);
            })}
            <text x="26" y="127" textAnchor="end" fontSize="11" className="fill-slate-400">0</text>
            <text x="26" y="48" textAnchor="end" fontSize="11" className="fill-slate-400">4×</text>
            <text x="148" y="20" textAnchor="middle" fontSize="11" className="fill-slate-400">** p &lt; 0.01</text>
          </svg>
          <h4 className="mt-3 font-bold text-white">{d.s1}</h4><p className="mt-1 text-sm leading-relaxed text-slate-300">{d.s1d}</p>
        </article>

        <article className="rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10">
          <div className="grid min-h-[150px] content-center gap-2.5" dir="ltr">
            <div><small className="mb-0.5 block text-xs text-slate-400">{d.fwd} · Tm 60.1 °C</small><code className="block overflow-x-auto rounded-md bg-black/25 px-2 py-1.5 font-mono text-[13px] text-slate-100">GAGCCCACAGATACCTGGAAG</code></div>
            <div><small className="mb-0.5 block text-xs text-slate-400">{d.rev} · Tm 60.4 °C</small><code className="block overflow-x-auto rounded-md bg-black/25 px-2 py-1.5 font-mono text-[13px] text-slate-100">TCCTCTGCATCCTCTTGGTCA</code></div>
            <div className="flex justify-between gap-2 text-xs text-slate-400"><span>{d.prod}: 118 bp</span><span>✓ exon–exon junction</span></div>
            <div className="flex justify-between gap-2 text-xs text-slate-400"><span>Dimer: low</span><span>Primer-BLAST: 1 target</span></div>
          </div>
          <h4 className="mt-3 font-bold text-white">{d.s2}</h4><p className="mt-1 text-sm leading-relaxed text-slate-300">{d.s2d}</p>
        </article>

        <article className="rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10">
          <svg viewBox="0 0 260 150" role="img" aria-label={d.s3} style={{ direction: "ltr" }} className="block h-auto w-full">
            <line x1="130" x2="130" y1="8" y2="128" stroke="rgba(255,255,255,.15)" />
            <line x1="14" x2="250" y1={128 - 1.3 * 18} y2={128 - 1.3 * 18} stroke="rgba(255,255,255,.15)" strokeDasharray="3 3" />
            <line x1="14" x2="250" y1="128" y2="128" stroke="rgba(255,255,255,.2)" />
            {SD_VOLCANO.map((p, i) => {
              const sig = p.y > 1.3 && Math.abs(p.x) > 1;
              return <circle key={i} cx={130 + p.x * 36} cy={128 - p.y * 18} r="2.4" fill={!sig ? "#94A3B8" : p.x > 0 ? "#5ef0a8" : "#fb923c"} opacity={sig ? 1 : 0.5} />;
            })}
            <text x="132" y="146" fontSize="11" className="fill-slate-400">log2 FC</text>
            <text x="250" y="22" textAnchor="end" fontSize="11" fill="#5ef0a8">{d.up}</text>
            <text x="14" y="22" fontSize="11" fill="#fb923c">{d.down}</text>
          </svg>
          <h4 className="mt-3 font-bold text-white">{d.s3}</h4><p className="mt-1 text-sm leading-relaxed text-slate-300">{d.s3d}</p>
        </article>
      </div>
      <p className="sr-only">{d.allIllus}</p>
    </div>
  );
}

function Landing({ t, lang, setLang, onEnter, onStart, token }: { t: Record<string, string>; lang: Lang; setLang: (l: Lang) => void; onEnter: (tab?: TabId) => void; onStart: () => void; token: string | null }) {
  const L = LANDING[lang];
  const product = PRODUCT_PATHS[lang];
  const toolIds: TabId[] = ["design", "qpcr", "multiplex", "gibson", "crispr", "explorer", "toolbox", "library"];
  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-[2rem] bg-[#101a30] text-white shadow-2xl shadow-[#101a30]/30">
        {/* eslint-disable-next-line @next/next/no-img-element */}<img src="/hero.jpg" alt="" aria-hidden="true" fetchPriority="high" decoding="async" className={`pointer-events-none absolute inset-0 h-full w-full object-cover opacity-45 ${isRtl(lang) ? "-scale-x-100" : ""}`} />
        <div className={`absolute inset-0 ${isRtl(lang) ? "bg-gradient-to-l" : "bg-gradient-to-r"} from-[#101a30] via-[#101a30]/85 to-[#101a30]/30`} />
        <div className="absolute inset-0 bg-[radial-gradient(700px_380px_at_80%_30%,rgba(94,240,168,.18),transparent_70%)]" />
        <div className="pa-lanes absolute inset-0 opacity-[0.035] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
        <div className="relative flex flex-wrap items-center justify-between gap-3 px-6 pt-6 md:px-10">
          <span className="inline-flex items-center gap-2.5 text-lg font-extrabold tracking-tight">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/logo.png" alt="" aria-hidden="true" width={36} height={36} className="h-9 w-9 rounded-xl" /><span>Bio<span className="text-[#5ef0a8]">AIFlow</span></span></span>
          <nav className="flex flex-wrap items-center gap-1 text-sm">
            <a href="#product-paths" className="hidden md:inline rounded-lg px-3 py-1.5 text-slate-300 hover:bg-white/10">{lang === "fa" ? "مسیرها" : "Paths"}</a>
            <Link href="/hubs" className="rounded-lg border border-emerald-300/30 bg-emerald-300/10 px-3 py-1.5 font-semibold text-emerald-200 hover:bg-emerald-300/20">{lang === "fa" ? "هاب‌های تخصصی" : "Explore hubs"}</Link>
            <a href="#tools" className="hidden md:inline rounded-lg px-3 py-1.5 text-slate-300 hover:bg-white/10">{L.nav_tools}</a>
            <a href="#classroom" className="hidden md:inline rounded-lg px-3 py-1.5 text-slate-300 hover:bg-white/10">{L.nav_classroom}</a>
            <a href="#services" className="rounded-lg px-3 py-1.5 text-slate-300 hover:bg-white/10">{t.nav_services}</a>
            <a href="/orders" className="rounded-lg border border-emerald-400/40 bg-emerald-400/10 px-3 py-1.5 font-semibold text-emerald-200 hover:bg-emerald-400/20">{lang === "fa" ? "ثبت سفارش" : "Order services"}</a>
            <a href="/scientific-quality" className="rounded-lg px-3 py-1.5 text-slate-300 hover:bg-white/10">{lang === "fa" ? "کیفیت علمی" : "Quality"}</a>
            <a href="/portfolio" className="rounded-lg px-3 py-1.5 text-slate-300 hover:bg-white/10">{lang === "fa" ? "نمونه خروجی‌ها" : "Portfolio"}</a>
            <a href="/institutional" className="hidden lg:inline rounded-lg px-3 py-1.5 text-slate-300 hover:bg-white/10">{lang === "fa" ? "همکاری سازمانی" : "Institutions"}</a>
            <a href="/about" className="rounded-lg px-3 py-1.5 text-slate-300 hover:bg-white/10">
              {lang === "fa" ? "درباره ما" : "About us"}
            </a>
            <LangSelect lang={lang} setLang={setLang} label={t.language} />
            <button type="button" onClick={onStart} className="rounded-full bg-white px-4 py-1.5 font-bold text-[#101a30] hover:bg-emerald-50">{token ? L.open : t.login}</button>
          </nav>
        </div>
        <div className="relative grid items-center gap-10 px-6 pb-12 pt-12 md:grid-cols-[1.15fr_1fr] md:px-10 md:pb-16 md:pt-16">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-emerald-200 ring-1 ring-white/10"><i className="pa-band block h-2 w-2 rounded-full bg-[#5ef0a8]" />{L.kicker}</span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] tracking-tight md:text-[3.4rem]">{product.headline}</h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 md:text-lg">{L.sub}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button type="button" onClick={() => onEnter("design")} className="rounded-2xl bg-[#5ef0a8] px-6 py-3.5 text-base font-bold text-[#06231a] shadow-[0_0_28px_rgba(94,240,168,.35)] transition hover:bg-[#7bf5b9] active:scale-[0.98]">{product.openMolecular}</button>
              <button type="button" onClick={() => onEnter("pharma")} className="rounded-2xl bg-white/10 px-6 py-3.5 text-base font-semibold text-white ring-1 ring-white/25 transition hover:bg-white/15">{product.openPharma}</button>
              {!token && <button type="button" onClick={onStart} className="rounded-2xl bg-white/5 px-6 py-3.5 text-base font-semibold text-slate-200 ring-1 ring-white/15 transition hover:bg-white/10">{t.login}</button>}
            </div>
            {!token && <p className="mt-4 max-w-md text-sm text-slate-400">{L.cta_note}</p>}
          </div>
          <DemoCard L={L} />
        </div>
      </section>

      <section aria-labelledby="specialist-hubs-title" className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[.18em] text-emerald-700">{lang === "fa" ? "یک اکوسیستم، شش مسیر تخصصی" : "One ecosystem · Six specialist paths"}</p>
            <h2 id="specialist-hubs-title" className="mt-2 text-2xl font-extrabold tracking-tight text-[#16233f] md:text-3xl">{lang === "fa" ? "هاب تخصصی خود را انتخاب کنید" : "Explore specialist BioAIFlow hubs"}</h2>
            <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-600">{lang === "fa" ? "هر هاب مسیر مشخصی برای ابزارها، منابع علمی و همکاری در یک حوزه زیستی فراهم می‌کند." : "Focused destinations for tools, scientific resources and collaboration across life sciences."}</p>
          </div>
          <Link href="/hubs" className="rounded-xl bg-[#101a30] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-800">{lang === "fa" ? "مشاهده همه هاب‌ها" : "View all hubs"} ↗</Link>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { href: "/hubs/bioinformatics", title: lang === "fa" ? "بیوانفورماتیک" : "Bioinformatics", desc: lang === "fa" ? "تحلیل داده‌های زیستی، ژن و پروتئین" : "Biological data, gene and protein analysis", mark: "BIO" },
            { href: "/hubs/molecular-biology", title: lang === "fa" ? "زیست‌شناسی مولکولی" : "Molecular Biology", desc: lang === "fa" ? "PCR، qPCR، کلونینگ و طراحی آزمایش" : "PCR, qPCR, cloning and assay design", mark: "DNA" },
            { href: "/hubs/pharma", title: lang === "fa" ? "هوشمندی داروسازی" : "Pharma Intelligence", desc: lang === "fa" ? "شواهد اهداف دارویی و پژوهش توسعه دارو" : "Drug-target evidence and R&D research", mark: "R&D" },
            { href: "/hubs/cell-gene-therapy", title: lang === "fa" ? "سلول‌درمانی و ژن‌درمانی" : "Cell & Gene Therapy", desc: lang === "fa" ? "پژوهش و شواهد درمان‌های پیشرفته" : "Advanced-therapy research and evidence", mark: "CGT" },
            { href: "/hubs/research-education", title: lang === "fa" ? "پژوهش و آموزش" : "Research & Education", desc: lang === "fa" ? "راهنماها، روش‌ها و سواد پژوهشی" : "Guides, methods and research literacy", mark: "LEARN" },
            { href: "/hubs/collaboration", title: lang === "fa" ? "همکاری و ارتباطات" : "Collaboration", desc: lang === "fa" ? "خدمات پژوهشی و همکاری سازمانی" : "Research services and institutional partnerships", mark: "LINK" },
          ].map((hub) => (
            <Link key={hub.href} href={hub.href} className="group rounded-2xl border border-slate-200 bg-[#f8faf9] p-4 transition hover:-translate-y-0.5 hover:border-emerald-300 hover:bg-emerald-50/60 hover:shadow-md">
              <span className="inline-flex h-9 min-w-9 items-center justify-center rounded-xl bg-[#101a30] px-2 font-mono text-[10px] font-bold tracking-wide text-[#5ef0a8]" dir="ltr">{hub.mark}</span>
              <h3 className="mt-3 font-bold text-[#16233f] group-hover:text-emerald-800">{hub.title}</h3>
              <p className="mt-1 text-sm leading-6 text-slate-600">{hub.desc}</p>
              <span className="mt-3 inline-block text-xs font-bold text-emerald-700">{lang === "fa" ? "ورود به هاب ←" : "Explore hub →"}</span>
            </Link>
          ))}
        </div>
      </section>

      <section id="product-paths" aria-label={product.headline} className="scroll-mt-6 grid gap-4 md:grid-cols-2">
        <article className="flex flex-col items-start rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
          <h2 className="text-xl font-extrabold text-[#16233f]">{product.molecular}</h2>
          <p className="mt-2 flex-1 leading-relaxed text-slate-600">{product.molecularDesc}</p>
          <button type="button" onClick={() => onEnter("design")} className="mt-5 rounded-xl bg-[#101a30] px-5 py-3 font-bold text-white transition hover:bg-[#22345c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">{product.openMolecular}</button>
        </article>
        <article className="flex flex-col items-start rounded-3xl border border-emerald-200 bg-[#e3f3ea] p-6 shadow-sm md:p-8">
          <h2 className="text-xl font-extrabold text-[#16233f]">{product.pharma}</h2>
          <p className="mt-2 flex-1 leading-relaxed text-slate-700">{product.pharmaDesc}</p>
          <button type="button" onClick={() => onEnter("pharma")} className="mt-5 rounded-xl bg-[#101a30] px-5 py-3 font-bold text-white transition hover:bg-[#22345c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">{product.openPharma}</button>
          <p className="mt-3 text-sm leading-relaxed text-slate-700">{product.pharmaNote}</p>
        </article>
      </section>

      <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm md:p-8">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">{L.flow_title}</h2>
        <ol className="mt-5 grid gap-4 md:grid-cols-4">{L.flow.map(([h, p]: string[], i: number) => (
          <li key={h} className="relative rounded-2xl bg-[#f3f6f4] p-4"><span className="font-mono text-xs font-semibold text-emerald-700">{String(i + 1).padStart(2, "0")}</span>
            <p className="mt-1 text-lg font-bold text-[#16233f]">{h}</p><p className="mt-1 text-sm leading-relaxed text-slate-600">{p}</p></li>))}</ol>
      </section>

      <section id="tools" className="scroll-mt-6">
        <div className="flex flex-wrap items-end justify-between gap-2 px-1"><h2 className="text-2xl font-extrabold tracking-tight text-[#16233f] md:text-3xl">{L.tools_title}</h2><p className="text-sm text-slate-500">{L.tools_sub}</p></div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-4">{toolIds.map((id) => { const [tag, name, desc] = L.tools[id]; return (
          <button key={id} type="button" onClick={() => onEnter(id)} className="group rounded-2xl border border-slate-200/80 bg-white p-5 text-start shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-lg hover:shadow-emerald-900/5">
            <span className="inline-flex h-10 min-w-10 items-center justify-center rounded-xl bg-[#101a30] px-2 font-mono text-xs font-bold text-[#5ef0a8]" dir="ltr">{tag}</span>
            <p className="mt-4 font-bold text-[#16233f]">{name}</p><p className="mt-1 text-sm leading-relaxed text-slate-600">{desc}</p>
            <span className="mt-3 inline-block text-sm font-semibold text-emerald-700 opacity-0 transition group-hover:opacity-100">{t.open_tool}</span>
          </button>); })}</div>
        <nav aria-label="Detailed tool guides" className="mt-5 flex flex-wrap gap-x-5 gap-y-2 rounded-2xl border border-slate-200 bg-white p-4 text-sm font-semibold text-emerald-800">
          <Link href="/tools/primer-design" className="underline underline-offset-4">{lang === "fa" ? "راهنمای طراحی پرایمر" : "Primer design guide"}</Link>
          <Link href="/tools/qpcr-analysis" className="underline underline-offset-4">{lang === "fa" ? "راهنمای تحلیل qPCR" : "RT-qPCR analysis guide"}</Link>
          <Link href="/tools/multiplex-pcr" className="underline underline-offset-4">{lang === "fa" ? "راهنمای Multiplex PCR" : "Multiplex PCR guide"}</Link>
          <Link href="/tools/gibson-assembly" className="underline underline-offset-4">{lang === "fa" ? "راهنمای Gibson Assembly" : "Gibson assembly guide"}</Link>
          <Link href="/tools/crispr-guide-design" className="underline underline-offset-4">{lang === "fa" ? "راهنمای طراحی gRNA" : "CRISPR guide design"}</Link>
          <Link href="/tools/gene-protein-explorer" className="underline underline-offset-4">{lang === "fa" ? "راهنمای کاوش ژن و پروتئین" : "Gene & protein explorer"}</Link>
          <Link href="/research/pharma-data-bank" className="underline underline-offset-4">{lang === "fa" ? "بانک داده پژوهش دارویی" : "Pharmaceutical research data bank"}</Link>
        </nav>
      </section>

      <section aria-labelledby="research-trust-title" className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm md:p-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[.2em] text-emerald-700">{lang === "fa" ? "شفافیت و همکاری پژوهشی" : "Research trust & collaboration"}</p>
            <h2 id="research-trust-title" className="mt-2 text-2xl font-extrabold tracking-tight text-[#16233f] md:text-3xl">{lang === "fa" ? "فراتر از ابزار؛ یک مسیر پژوهشی قابل ارزیابی" : "More than tools: a research workflow you can evaluate"}</h2>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600">{lang === "fa" ? "روش‌ها، محدودیت‌ها، نمونه قالب خروجی و مدل همکاری را پیش از ثبت پروژه بررسی کنید." : "Review methods, limitations, example deliverable formats and collaboration scope before submitting a project."}</p>
          </div>
          <Link href="/scientific-quality" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-800 transition hover:bg-emerald-100">{lang === "fa" ? "مرکز کیفیت علمی" : "Explore quality standards"} ↗</Link>
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { href: "/scientific-quality", tag: lang === "fa" ? "روش و اعتبارسنجی" : "METHODS & VALIDATION", title: lang === "fa" ? "کیفیت علمی" : "Scientific quality", desc: lang === "fa" ? "منشأ داده، کنترل کیفیت، محدودیت‌ها و اعتبارسنجی." : "Provenance, QC, limitations and validation." },
            { href: "/portfolio", tag: lang === "fa" ? "قالب‌های نمونه" : "ILLUSTRATIVE FORMATS", title: lang === "fa" ? "نمونه خروجی‌ها" : "Scientific portfolio", desc: lang === "fa" ? "ساختار گزارش‌های قابل بازبینی و بازتولید." : "Reviewable and reproducible report structures." },
            { href: "/research-copilot", tag: lang === "fa" ? "برنامه‌ریزی" : "RESEARCH PLANNING", title: lang === "fa" ? "همراه پژوهش" : "Research copilot", desc: lang === "fa" ? "راهنمای اولیه برای تعریف مسئله و داده‌های موردنیاز." : "Guided prompts to scope questions and required data." },
            { href: "/institutional", tag: lang === "fa" ? "دانشگاه و صنعت" : "UNIVERSITIES & INDUSTRY", title: lang === "fa" ? "همکاری سازمانی" : "Institutional research", desc: lang === "fa" ? "تعریف محدوده، مسئولیت‌ها و تحویل‌دادنی‌ها." : "Scope, responsibilities and deliverables." },
          ].map((item) => (
            <Link key={item.href} href={item.href} className="group rounded-2xl border border-slate-200 bg-[#f8fbf9] p-5 transition hover:-translate-y-1 hover:border-emerald-300 hover:bg-emerald-50/60 hover:shadow-lg hover:shadow-emerald-900/5">
              <span className="text-[10px] font-extrabold tracking-[.16em] text-emerald-700">{item.tag}</span>
              <h3 className="mt-3 text-lg font-extrabold text-[#16233f]">{item.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{item.desc}</p>
              <span className="mt-4 inline-block text-sm font-bold text-emerald-800 group-hover:translate-x-1 transition">{lang === "fa" ? "مشاهده" : "Explore"} ↗</span>
            </Link>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-3 text-sm font-semibold text-emerald-800">
          <Link href="/workspace" className="underline underline-offset-4">{lang === "fa" ? "پیش‌نمایش فضای کار پژوهش" : "Workspace preview"}</Link>
          <Link href="/orders" className="underline underline-offset-4">{lang === "fa" ? "ثبت درخواست پژوهشی" : "Submit a research brief"}</Link>
          <Link href="/research/pharma-data-bank" className="underline underline-offset-4">{lang === "fa" ? "بانک داده پژوهش دارویی" : "Pharmaceutical research bank"}</Link>
        </div>
      </section>

      <section id="classroom" className="grid scroll-mt-6 gap-6 overflow-hidden rounded-3xl bg-[#e3f3ea] p-6 md:grid-cols-[1.2fr_1fr] md:p-10">
        <div><span className="text-sm font-bold uppercase tracking-wider text-emerald-800">{L.class_kicker}</span>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#16233f] md:text-4xl">{L.class_title}</h2>
          <p className="mt-3 max-w-xl leading-relaxed text-slate-700">{L.class_body}</p>
          <button type="button" onClick={() => onEnter("classroom")} className="mt-6 rounded-2xl bg-[#16233f] px-5 py-3 font-bold text-white transition hover:bg-[#22345c]">{L.class_cta}</button></div>
        <ul className="space-y-3 self-center">{L.class_points.map((pt: string) => (
          <li key={pt} className="flex items-center gap-3 rounded-2xl bg-white/80 px-4 py-3 font-semibold text-[#16233f] shadow-sm"><i className="block h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500" />{pt}</li>))}</ul>
      </section>

      <section id="services" className="scroll-mt-6 rounded-3xl bg-[#101a30] p-6 text-white md:p-10">
        <span className="text-sm font-bold uppercase tracking-wider text-[#5ef0a8]">{L.svc_kicker}</span>
        <h2 className="mt-2 text-2xl font-extrabold tracking-tight md:text-4xl">{L.svc_title}</h2>
        <p className="mt-2 max-w-2xl text-slate-300">{L.svc_sub}</p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 md:grid-cols-3">{L.svc_items.map(([h, p]: string[]) => (
          <div key={h} className="rounded-2xl bg-white/[0.06] p-5 ring-1 ring-white/10 transition hover:bg-white/[0.09]">
            <p className="font-bold text-white">{h}</p><p className="mt-1 text-sm leading-relaxed text-slate-300">{p}</p></div>))}</div>
        <ServicesDemo lang={lang} />
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button type="button" onClick={() => { window.location.href = servicesMailto(`BioAIFlow · ${L.svc_cta}`); }}
            className="rounded-2xl bg-[#5ef0a8] px-6 py-3.5 font-bold text-[#06231a] transition hover:bg-[#7bf5b9]">{L.svc_cta}</button>
          {SERVICES_TELEGRAM && <a href={SERVICES_TELEGRAM} target="_blank" rel="noopener noreferrer"
            className="rounded-2xl bg-white/10 px-6 py-3.5 font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/15">{L.svc_telegram}</a>}
          <p className="max-w-xl text-sm text-slate-400">{L.svc_note}</p>
        </div>
        <RevealEmail lang={lang} />
      </section>

      <section className="rounded-3xl border border-slate-200/80 bg-white p-6 text-center shadow-sm md:p-8">
        <h2 className="text-xl font-extrabold text-[#16233f] md:text-2xl">{L.trust_title}</h2>
        <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-slate-500">{L.trust_sub}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2" dir="ltr">
          {SOURCES.map((s) => (
            <span key={s} className="rounded-full bg-slate-50 px-3 py-1 font-mono text-sm font-semibold text-slate-500 ring-1 ring-slate-200/80 transition hover:text-[#16233f] hover:ring-slate-300">{s}</span>
          ))}
        </div>
        <p className="mt-5 text-xs text-slate-400" dir="ltr">Provenance kept per result · public sources only · no invented scores</p>
      </section>

      <section className="grid gap-6 rounded-3xl bg-[#101a30] p-6 text-white md:grid-cols-[1fr_auto] md:items-center md:p-10">
        <div><h2 className="text-2xl font-extrabold tracking-tight md:text-3xl">{L.final_title}</h2>
          <p className="mt-2 max-w-2xl text-slate-300"><b className="text-[#5ef0a8]">{L.privacy_title}</b> {L.privacy_body}</p>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">{lang === "fa" ? "خروجی‌ها برای پژوهش و آموزش‌اند؛ جایگزین قضاوت بالینی یا تصمیم دوز نیستند." : "Outputs are for research and teaching; they are not a substitute for clinical judgement or dosing decisions."}</p></div>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => onEnter("design")} className="rounded-2xl bg-[#5ef0a8] px-6 py-3.5 font-bold text-[#06231a] transition hover:bg-[#7bf5b9]">{product.openMolecular}</button>
          <button type="button" onClick={() => onEnter("pharma")} className="rounded-2xl bg-white/10 px-6 py-3.5 font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/15">{product.openPharma}</button>
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-3 px-2 pb-10 text-sm text-slate-500">
        <span className="inline-flex items-center gap-2 font-extrabold text-[#16233f]">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/logo.png" alt="" aria-hidden="true" width={28} height={28} className="h-7 w-7 rounded-lg" /><span>Bio<span className="text-emerald-600">AIFlow</span></span></span>
        <nav className="flex flex-wrap gap-4"><a href="#services" className="hover:text-[#16233f]">{t.nav_services}</a><a href="/about" className="hover:text-[#16233f]">{lang === "fa" ? "درباره ما" : "About us"}</a><a href="/privacy" className="hover:text-[#16233f]">{t.privacy}</a><a href="/scientific-quality" className="hover:text-[#16233f]">{lang === "fa" ? "کیفیت علمی" : "Quality"}</a><a href="/portfolio" className="hover:text-[#16233f]">{lang === "fa" ? "نمونه خروجی‌ها" : "Portfolio"}</a><a href="/institutional" className="hover:text-[#16233f]">{lang === "fa" ? "همکاری سازمانی" : "Institutions"}</a></nav>
        <p className="w-full font-mono text-[11px] text-slate-400">{t.footer}</p>
      </footer>
    </div>
  );
}

export default function Home() {
  const [lang, setLang] = useState<Lang>("en");
  const [tab, setTab] = useState<TabId>("design");
  const [token, setToken] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ msg: string; kind: "error" | "ok" } | null>(null);
  const [config, setConfig] = useState<any>({ llm: false, max_seq_len: 30000 });
  const [seq, setSeq] = useState("");
  const [gene, setGene] = useState<GeneState | null>(null);
  const [design, setDesign] = useState<any>(null);
  const [guides, setGuides] = useState<any[]>([]);
  const [focusAa, setFocusAa] = useState<number | null>(null);
  const [qpcrRes, setQpcrRes] = useState<any>(null);
  const [pendingGene, setPendingGene] = useState("");
  const [view, setView] = useState<"landing" | "app">("landing");
  const t = T[lang];
  const enterApp = (next?: TabId) => { if (next) setTab(next); setView("app"); sessionStorage.setItem("pa_view", "app"); window.scrollTo({ top: 0 }); };
  const goHome = () => { setView("landing"); sessionStorage.removeItem("pa_view"); window.scrollTo({ top: 0 }); };
  const goServices = () => { goHome(); setTimeout(() => document.getElementById("services")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80); };
  const startFree = () => { enterApp(); setTimeout(() => { const el = document.getElementById("account-tools") as HTMLDetailsElement | null; if (el) { el.open = true; el.scrollIntoView({ behavior: "smooth", block: "start" }); } }, 60); };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const oldToken = localStorage.getItem("token");
      if (oldToken && !sessionStorage.getItem("token")) sessionStorage.setItem("token", oldToken);
      localStorage.removeItem("token");
      setToken(sessionStorage.getItem("token"));
      if (sessionStorage.getItem("token") || sessionStorage.getItem("pa_view") === "app") setView("app");
      const requestedTool = new URLSearchParams(window.location.search).get("tool");
      const validTools: TabId[] = ["design", "qpcr", "multiplex", "gibson", "crispr", "toolbox", "explorer", "tutorial", "troubleshoot", "library", "classroom", "pharma", "bio"];
      if (requestedTool && validTools.includes(requestedTool as TabId)) {
        setTab(requestedTool as TabId);
        setView("app");
        sessionStorage.setItem("pa_view", "app");
      }
      const l = localStorage.getItem("lang"); if (isLang(l)) setLang(l);
      apiFetch("/config", null).then(setConfig).catch(() => {});
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => { document.documentElement.lang = lang; document.documentElement.dir = isRtl(lang) ? "rtl" : "ltr"; localStorage.setItem("lang", lang); }, [lang]);
  useEffect(() => { if (!notice) return; const x = setTimeout(() => setNotice(null), 7000); return () => clearTimeout(x); }, [notice]);

  const call = useCallback((path: string, init?: RequestInit) => apiFetch(path, token, init), [token]);
  const notify = useCallback((msg: string, kind: "error" | "ok" = "error") => setNotice({ msg, kind }), []);
  const fail = useCallback((e: any) => {
    if (e?.code === "network") notify(t.networkErr);
    else if (e?.code === "rate") notify(t.rateLimited);
    else if (e?.code === "auth") { notify(t.loginRequired); }
    else notify(String(e?.message || e));
  }, [notify, t]);

  const annotation = gene && gene.annotation && norm(seq) === gene.sequence ? gene.annotation : null;

  const markers = useMemo(() => {
    const m: any[] = [];
    design?.pairs?.slice(0, 3).forEach((pr: any, i: number) => {
      m.push({ kind: "primer", label: `P${i + 1}-F`, start1: pr.left.start1, end1: pr.left.end1 });
      m.push({ kind: "primer", label: `P${i + 1}-R`, start1: pr.right.start1, end1: pr.right.end1 });
    });
    guides.slice(0, 8).forEach((g, i) => m.push({ kind: "guide", label: `gRNA${i + 1}`, start1: g.start1, end1: g.end1 }));
    return m;
  }, [design, guides]);

  const ctx: Ctx = { t, lang, call, token, notify, fail };

  const aiContext = useMemo(() => {
    const lines: string[] = [`Current tab: ${tab}`];
    if (gene) lines.push(`Gene: ${gene.symbol} (${gene.organism}), transcript ${gene.accession}, ${gene.sequence.length} nt` +
      (gene.annotation?.exons ? `, ${gene.annotation.exons.length} exons [${gene.annotation.exons.slice(0, 30).map((e: number[]) => e.join("-")).join(", ")}]` : "") +
      (gene.annotation?.cds_start ? `, CDS ${gene.annotation.cds_start}-${gene.annotation.cds_end}` : ""));
    if (design?.pairs?.length) {
      const pr = design.parameters || {};
      lines.push(`Primer design: mode ${pr.mode}${pr.qpcr_chemistry ? ` (${pr.qpcr_chemistry})` : ""}, Tm ${pr.tm}, size ${pr.size_range?.join("-")} bp, warnings: ${(design.warnings || []).join(", ") || "none"}`);
      design.pairs.slice(0, 3).forEach((x: any, i: number) => lines.push(
        `Pair ${i + 1}: F ${x.left.seq} (Tm ${x.left.tm}, ${x.left.start1}-${x.left.end1}), R ${x.right.seq} (Tm ${x.right.tm}), product ${x.product_size} bp, anneal ${x.anneal_temp}, exon ${x.exon?.status}, risk ${x.risk?.overall}${x.probe ? `, probe ${x.probe.seq}` : ""}`));
    }
    if (qpcrRes) {
      lines.push(`qPCR: reference ${qpcrRes.reference_target}, control ${qpcrRes.control_group}`);
      (qpcrRes.groups || []).slice(0, 12).forEach((g: any) => lines.push(`  ${g.group}/${g.target}: n=${g.n}, ΔΔCt ${g.ddct}, fold ${g.fold_change}`));
      (qpcrRes.standard_curves || []).forEach((c: any) => lines.push(`  curve ${c.target}: eff ${c.efficiency}%, R² ${c.r2}`));
      (qpcrRes.warnings || []).slice(0, 8).forEach((w: string) => lines.push(`  QC: ${w}`));
    }
    return lines.length > 1 ? lines.join("\n") : "";
  }, [tab, gene, design, qpcrRes]);
  const tabs: TabId[] = ["design", "qpcr", "multiplex", "gibson", "crispr", "toolbox", "explorer", "tutorial", "troubleshoot", "library", "classroom", "pharma", "bio"];

  const logout = () => {
    const refresh=sessionStorage.getItem("refresh_token");
    if(refresh) void apiFetch("/auth/logout",null,{method:"POST",body:JSON.stringify({refresh_token:refresh})}).catch(()=>{});
    sessionStorage.removeItem("token");sessionStorage.removeItem("refresh_token");localStorage.removeItem("token");setToken(null);
  };
  const del = async () => {
    if (!confirm(t.deleteConfirm)) return;
    try { await call("/delete-account", { method: "DELETE" }); logout(); } catch (e) { fail(e); }
  };

  return (
    <main lang={lang} dir={isRtl(lang) ? "rtl" : "ltr"} className="pa-root min-h-screen bg-[#f3f6f4] bg-[radial-gradient(1200px_500px_at_100%_-10%,#dcefe6_0%,transparent_60%)] p-3 md:p-8 text-slate-800">
      <style>{SHELL_CSS}</style>
      {view === "landing" ? <div className="max-w-6xl mx-auto"><Landing t={t} lang={lang} setLang={setLang} onEnter={enterApp} onStart={token ? () => enterApp() : startFree} token={token} /></div> : (
      <div className="max-w-6xl mx-auto space-y-5">
        <header className="relative overflow-hidden rounded-3xl bg-[#101a30] text-white shadow-2xl shadow-[#101a30]/25">
          <div className="absolute inset-0 bg-[radial-gradient(600px_260px_at_85%_40%,rgba(94,240,168,.16),transparent_70%)]" />
          <GelHero rtl={isRtl(lang)} />
          <div className="relative flex flex-wrap items-center justify-between gap-3 px-5 pt-5 md:px-8">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-emerald-200 ring-1 ring-white/10">
              <i className="pa-band block h-2 w-2 rounded-full bg-[#5ef0a8] shadow-[0_0_10px_rgba(94,240,168,.9)]" />{t.hero_kicker}</span>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <button type="button" onClick={goHome} className="rounded-lg px-2.5 py-1.5 font-semibold text-slate-200 hover:bg-white/10">{t.home}</button>
              <button type="button" onClick={goServices} className="rounded-lg px-2.5 py-1.5 font-semibold text-emerald-200 hover:bg-white/10">{t.nav_services}</button>
              <a href="/about" className="rounded-lg px-2.5 py-1.5 text-slate-300 hover:bg-white/10">{lang === "fa" ? "درباره ما" : "About us"}</a>
              <a href="/privacy" className="rounded-lg px-2.5 py-1.5 text-slate-300 hover:bg-white/10">{t.privacy}</a>
              <LangSelect lang={lang} setLang={setLang} label={t.language} />
              {token ? (<>
                <button type="button" onClick={logout} className="rounded-full px-3.5 py-1.5 font-semibold text-slate-200 hover:bg-white/10">{t.logout}</button>
                <details className="relative"><summary className="cursor-pointer list-none rounded-full bg-white/10 px-3.5 py-1.5 font-semibold ring-1 ring-white/15 hover:bg-white/20">{t.settings}</summary>
                  <div className="absolute end-0 z-20 mt-2 rounded-xl border border-slate-200 bg-white p-2 shadow-xl"><Btn kind="danger" onClick={del}>{t.deleteAccount}</Btn></div></details>
              </>) : <button type="button" onClick={startFree} className="rounded-full bg-[#5ef0a8] px-4 py-1.5 font-bold text-[#06231a] shadow-[0_0_18px_rgba(94,240,168,.45)] hover:bg-[#7bf5b9] transition">{t.login}</button>}
            </div>
          </div>
          <div className="relative px-5 pb-8 pt-8 md:px-8 md:pb-12 md:pt-10 md:max-w-[58%]">
            <h1 className="flex items-center gap-3 text-4xl md:text-6xl font-extrabold tracking-tight">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/logo.png" alt="" aria-hidden="true" width={64} height={64} className="h-12 w-12 md:h-16 md:w-16 shrink-0 rounded-2xl" /><span>{t.title}</span></h1>
            <p className="mt-3 max-w-xl text-base md:text-lg leading-relaxed text-slate-300">{t.subtitle}</p>
            <p className="mt-5 font-mono text-xs uppercase tracking-[0.2em] text-emerald-300/80">{t.hero_lane}</p>
          </div>
        </header>

        {notice && <div role="alert" className={`pa-panel flex items-start gap-3 rounded-2xl border p-4 text-sm shadow-sm ${notice.kind === "error" ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-900"}`}><b>{notice.kind === "error" ? "!" : "✓"}</b><span>{notice.msg}</span></div>}

        <details id="account-tools" className="group rounded-2xl border border-slate-200/80 bg-white/80 px-5 py-3 shadow-sm backdrop-blur">
          <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-[#16233f]"><span>{t.account_tools}</span><span className="text-slate-400 transition group-open:rotate-180">⌄</span></summary>
          <div className="mt-3"><AccountTools {...ctx} token={token} onLogin={setToken} onLogout={logout} /></div></details>

        <div className="grid items-start gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
          <aside className="lg:sticky lg:top-4">
            <nav aria-label="Research workspace navigation" className="rounded-2xl border border-slate-200/80 bg-white/95 p-3 shadow-sm backdrop-blur">
              <div className="mb-3 flex items-center justify-between px-2">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-emerald-700">{lang === "fa" ? "فضای کاری" : "WORKSPACE"}</p>
                  <p className="mt-1 text-sm font-bold text-[#16233f]">{lang === "fa" ? "ناوبری پژوهش" : "Research navigation"}</p>
                </div>
                <span className="rounded-lg bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-800">{tabs.length}</span>
              </div>
              <div className="flex flex-col gap-3">
                {TAB_GROUPS.map((g) => (
                  <section key={g.key} className="border-t border-slate-100 pt-2 first:border-0 first:pt-0">
                    <h2 className="px-2 pb-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-400">{t[g.key]}</h2>
                    <div className="flex flex-col gap-1">
                      {g.tabs.filter((id) => tabs.includes(id)).map((id) => (
                        <button key={id} type="button" onClick={() => setTab(id)} aria-current={tab === id ? "page" : undefined}
                          className={`group flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-start text-sm font-semibold transition ${tab === id ? "bg-[#16233f] text-white shadow-md shadow-[#16233f]/15" : "text-slate-600 hover:bg-emerald-50 hover:text-[#16233f]"}`}>
                          <span>{t["tab_" + id]}</span>
                          <span aria-hidden="true" className={`text-base transition-transform group-hover:translate-x-0.5 ${tab === id ? "text-emerald-300" : "text-slate-300"}`}>{isRtl(lang) ? "‹" : "›"}</span>
                        </button>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
              <p className="mt-3 border-t border-slate-100 px-2 pt-3 text-[10px] leading-5 text-slate-400">{lang === "fa" ? "ابزارها و بخش‌های پژوهشی در یک مسیر عمودی و منظم." : "Your research tools, organized in one clear vertical workspace."}</p>
            </nav>
          </aside>

          <section key={tab} className="pa-panel min-w-0 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm md:p-8">

        {tab === "design" && <DesignTab {...ctx} seq={seq} setSeq={setSeq} gene={gene} setGene={setGene} annotation={annotation} maxLen={config.max_seq_len} onDesign={setDesign} initialGene={pendingGene} />}
        {tab === "qpcr" && <QPCRTab {...ctx} onResult={setQpcrRes} />}
        {tab === "multiplex" && <MultiplexTab {...ctx} />}
        {tab === "gibson" && <GibsonTab {...ctx} />}
        {tab === "crispr" && <CrisprTab {...ctx} seq={seq} setSeq={setSeq} annotation={annotation} onGuides={setGuides} openExplorer={(aa) => { setFocusAa(aa); setTab("explorer"); }} />}
        {tab === "toolbox" && <ToolboxTab {...ctx} />}
        {tab === "bio" && <BioToolsPanel call={call} lang={lang} />}
        {tab === "explorer" && <ExplorerTab {...ctx} gene={annotation ? gene : gene} markers={annotation ? markers : []} focusAa={focusAa} llm={!!config.llm} />}
        {tab === "troubleshoot" && <TroubleshootTab {...ctx} />}
        {tab === "tutorial" && (<div className="grid gap-4 md:grid-cols-2">{TUT[lang].map((s) => (<section key={s.h} className="rounded-2xl border border-slate-200/80 bg-[#f7faf8] p-5"><h3 className="text-lg font-bold text-[#16233f]">{s.h}</h3><p className="mt-2 text-slate-700 leading-relaxed">{s.p}</p></section>))}</div>)}
        {tab === "library" && <LibraryTab {...ctx} />}
        {tab === "classroom" && <ClassroomTab {...ctx} design={design} qpcrRes={qpcrRes} />}
        {tab === "pharma" && <PharmaResearchTab call={call} notify={notify} lang={lang} onDesignGene={(g) => { setPendingGene(g); setTab("design"); window.scrollTo({ top: 0 }); }} onOpenQpcr={() => setTab("qpcr")} />}

          </section>
        </div>

        <footer className="space-y-1.5 px-2 pb-24 text-xs leading-relaxed text-slate-500"><p>{t.privacyNotice}</p><p className="font-mono text-[11px] text-slate-400">{t.footer}</p></footer>
        <ChatBox {...ctx} llm={!!config.llm} context={aiContext} />
      </div>)}
    </main>
  );
}