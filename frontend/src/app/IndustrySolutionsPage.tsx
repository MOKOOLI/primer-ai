import Link from "next/link";

type Lang = "fa" | "en";

const imageCredits = {
  discovery: { src: "https://storage.googleapis.com/dev_resources_voka_io_303011/learn-articles/female-pharma-scientist-ai-drug-discovery-3d-molecules.webp", credit: "Voka", href: "https://voka.io/biotech-biopharma-industry-trends/" },
  knowledge: { src: "https://blog.opentargets.org/content/images/2018/06/MbZhmET.png", credit: "Open Targets", href: "https://blog.opentargets.org/link/" },
  analytics: { src: "https://assets.technologynetworks.com/production/dynamic/images/content/413768/high-throughput-proteomics-accelerating-biomarker-discovery-aigenerated-960x540.jpg?cb=13938651", credit: "Technology Networks", href: "https://www.technologynetworks.com/genomics/articles/high-throughput-proteomics-accelerating-biomarker-discovery-413768" },
  laboratory: { src: "https://www.filkfreiberg.de/fileadmin/_processed_/4/8/csm_Melamin_Analytik_01_772106144f.jpg", credit: "FILK Freiberg", href: "https://www.filkfreiberg.de/support/aktuelles" },
  manufacturing: { src: "https://www.fette-compacting.com/data/_processed_/b/1/csm_news_Together_from_lab_to_production_Whats_Next_EN_a2a41f054f.jpg", credit: "Fette Compacting", href: "https://www.fette-compacting.com/en/newsroom" },
  molecular: { src: "https://images.squarespace-cdn.com/content/v1/62a723fe65db8739d014d3f8/8bebcf71-5888-4000-ade5-f74a3cdfd4f1/aidrugdiscovery.jpg", credit: "Image source", href: "https://www.ipox.com/ipo-calendar/insilico-medicine" },
};

const copy = {
  en: {
    eyebrow: "BIOAIFLOW · FOR PHARMA & BIOTECH",
    title: "Turn pharmaceutical research challenges into actionable intelligence.",
    intro: "A connected business gateway for pharmaceutical companies, biotech teams, CROs, laboratories and research organizations — combining evidence-led services with a growing suite of AI-enabled research products.",
    primary: "Discuss an industry project",
    secondary: "Explore Pharma Intelligence",
    proof: ["Evidence-linked research", "Scoped, reviewable deliverables", "Transparent project workflow"],
    sectionLabel: "INDUSTRY SOLUTIONS",
    sectionTitle: "One partner across the pharmaceutical R&D journey",
    sectionIntro: "Start with a clearly scoped service today. Where demand repeats, we are building reusable software products and organization workflows.",
    cards: [
      { title: "AI Drug Discovery & Target Intelligence", tag: "COMPUTATIONAL DISCOVERY", image: imageCredits.discovery, desc: "Evidence-guided target assessment, target–disease context, pathway analysis, molecular docking review and computational prioritization of research candidates.", items: ["Drug-target assessment and evidence mapping", "Protein–ligand and pathway analysis", "Compound comparison and early property review"], link: "/research/pharma-data-bank" },
      { title: "Pharma Intelligence & Knowledge Graphs", tag: "EVIDENCE · LITERATURE · PATENTS", image: imageCredits.knowledge, desc: "Connect literature, targets, diseases, compounds, pathways and clinical records into traceable research dossiers that support better R&D questions.", items: ["Literature and evidence discovery", "Target–disease–drug relationship mapping", "Source-linked intelligence dossiers"], link: "/research/intelligence-dossier" },
      { title: "Pharma R&D and Competitive Intelligence", tag: "PORTFOLIO · PIPELINE · MARKET", image: imageCredits.laboratory, desc: "Support strategic decisions with structured analysis of public product pipelines, therapeutic areas, competitor activity and partnership opportunities.", items: ["Pipeline and competitor landscape reports", "Public regulatory and portfolio monitoring", "Licensing and collaboration opportunity scans"], link: "/companies" },
      { title: "Omics & Bioinformatics Analytics", tag: "TRANSCRIPTOMICS · PROTEOMICS · MULTI-OMICS", image: imageCredits.analytics, desc: "Turn molecular datasets into interpretable, reproducible outputs through transparent bioinformatics, statistical analysis and pathway-level interpretation.", items: ["RNA-seq, proteomics and multi-omics analysis", "Biomarker and pathway exploration", "Reproducible methods, figures and reports"], link: "/research/bioinformatics-suite" },
      { title: "Pharmaceutical Quality & Analytical Research", tag: "ANALYTICS · QUALITY · METHODS", image: imageCredits.molecular, desc: "Computational and evidence-review support for analytical, preclinical and product-development questions. Each engagement is scoped to the available data and expertise.", items: ["Assay and analytical data review", "Evidence and method comparison", "Research documentation and technical reports"], link: "/hubs/research-development-validation" },
      { title: "Industry Partnerships & Technology Transfer", tag: "COLLABORATION · R&D · SCALE-UP", image: imageCredits.manufacturing, desc: "Create a structured path between research teams, pharmaceutical companies, technology owners and service partners — without implying manufacturing or regulatory certification.", items: ["Partner and capability discovery", "Joint R&D and licensing opportunity briefs", "Technology-transfer readiness discussions"], link: "/partners" },
    ],
    productsLabel: "PRODUCTS WE ARE BUILDING",
    productsTitle: "A software portfolio designed around recurring pharma needs",
    productsIntro: "These are product directions, not claims that every module is already commercially released. Access, coverage and validation are shown transparently in each product.",
    products: [
      ["DrugTarget AI", "Prioritize target hypotheses with linked evidence, pathways and confidence context."],
      ["Patent Intelligence", "Explore patent landscapes, public filings and competitive white space."],
      ["Molecule Intelligence", "Compare compounds and computational descriptors with provenance and limitations."],
      ["Literature Copilot", "Ask research questions and receive source-linked evidence summaries."],
      ["Pharma Opportunity Radar", "Track public signals around pipelines, partnerships and therapeutic opportunities."],
    ],
    customersLabel: "WHO WE WORK WITH",
    customersTitle: "Built for teams making scientific and commercial decisions",
    customers: [
      ["Pharmaceutical companies", "R&D strategy, portfolio analysis and evidence review."],
      ["Biotechnology companies", "Target, molecule and omics intelligence for lean teams."],
      ["CROs and research service providers", "Specialist analysis and reproducible project delivery."],
      ["Universities and laboratories", "Research design, bioinformatics and collaborative projects."],
    ],
    workflowLabel: "A PROCUREMENT-FRIENDLY WORKFLOW",
    workflowTitle: "From first brief to a reviewable deliverable",
    workflow: [
      ["01", "Submit a project brief", "Describe the research question, data type, therapeutic area and desired output."],
      ["02", "Feasibility and scope review", "We confirm whether the work is within our current technical capacity and identify assumptions."],
      ["03", "Technical proposal and quotation", "Receive proposed methods, deliverables, timeline, exclusions and pricing before work begins."],
      ["04", "Secure project handoff", "Data handling, access, retention and any third-party processing are agreed before sensitive files are transferred."],
      ["05", "Delivery and scientific review", "Receive traceable outputs, methods, sources, limitations and agreed revision handling."],
    ],
    revenueLabel: "SUSTAINABLE BUSINESS MODEL",
    revenueTitle: "Several revenue paths, one scientific trust standard",
    revenue: [
      ["Project-based services", "Fixed-scope analysis, intelligence reports and specialist research support."],
      ["SaaS subscriptions", "Recurring access to validated software modules and saved workspaces as they become available."],
      ["Organization plans", "Team workspaces, role-based access and agreed service levels when operationally supported."],
      ["Partnership programmes", "Transparent referral, co-development and institutional pilots with conflict-of-interest disclosure."],
    ],
    trustTitle: "Scientific integrity comes before commercial claims",
    trust: "Computational predictions are hypothesis-support tools, not proof of efficacy, safety or clinical benefit. We do not claim regulatory approval, GMP certification, clinical decision support or validated enterprise security unless separately documented. Every engagement is subject to feasibility, data-rights, privacy and applicable legal review.",
    ctaTitle: "Have a pharmaceutical R&D challenge?",
    ctaText: "Send us a concise brief. We will review feasibility before proposing scope, timeline or cost.",
    ctaButton: "Start an industry request",
    linksTitle: "Explore the existing BioAIFlow platform",
    links: [["Pharma Data Bank", "/research/pharma-data-bank"], ["Company Directory", "/companies"], ["Pharma Workspace", "/pharma/workspace"], ["Institutional Research", "/institutional"], ["Service & Project Requests", "/orders"]],
    back: "BioAIFlow",
    imageLabel: "Image source",
  },
  fa: {
    eyebrow: "BIOAIFLOW · ویژه صنعت دارو و زیست‌فناوری",
    title: "چالش‌های پژوهش دارویی را به هوشمندی قابل اقدام تبدیل کنیم.",
    intro: "درگاه تجاری یکپارچه برای شرکت‌های دارویی، زیست‌فناوری، مراکز CRO، آزمایشگاه‌ها و سازمان‌های پژوهشی؛ ترکیبی از خدمات مبتنی بر شواهد و محصولات نرم‌افزاری هوشمند که به‌تدریج توسعه می‌یابند.",
    primary: "طرح یک پروژه صنعتی",
    secondary: "ورود به هوشمندی دارویی",
    proof: ["پژوهش مستند به منبع", "خروجی با دامنه و معیار پذیرش روشن", "فرایند شفاف مدیریت پروژه"],
    sectionLabel: "راهکارهای صنعت",
    sectionTitle: "یک شریک تخصصی در مسیر تحقیق و توسعه دارویی",
    sectionIntro: "امروز با یک خدمت دارای دامنه مشخص شروع می‌کنیم؛ نیازهای تکرارشونده را به محصولات نرم‌افزاری و گردش‌کار سازمانی تبدیل خواهیم کرد.",
    cards: [
      { title: "کشف دارو و هوشمندی اهداف دارویی با AI", tag: "کشف محاسباتی", image: imageCredits.discovery, desc: "ارزیابی اهداف دارویی مبتنی بر شواهد، ارتباط هدف و بیماری، تحلیل مسیرهای زیستی، بررسی داکینگ مولکولی و اولویت‌بندی محاسباتی کاندیدهای پژوهشی.", items: ["ارزیابی هدف دارویی و نقشه شواهد", "تحلیل پروتئین–لیگاند و مسیرهای زیستی", "مقایسه ترکیبات و بررسی اولیه ویژگی‌ها"], link: "/research/pharma-data-bank" },
      { title: "هوشمندی دارویی و گراف دانش", tag: "شواهد · مقالات · پتنت", image: imageCredits.knowledge, desc: "اتصال مقالات، اهداف دارویی، بیماری‌ها، ترکیبات، مسیرها و سوابق مطالعات بالینی به پرونده‌های پژوهشی قابل رهگیری.", items: ["کشف مقالات و شواهد علمی", "نقشه ارتباط هدف، بیماری و دارو", "پرونده‌های هوشمندی همراه با منبع"], link: "/research/intelligence-dossier" },
      { title: "هوشمندی تحقیق و توسعه و تحلیل رقبا", tag: "سبد محصول · خط توسعه · بازار", image: imageCredits.laboratory, desc: "پشتیبانی از تصمیم‌های راهبردی با تحلیل ساختاریافته خطوط توسعه عمومی، حوزه‌های درمانی، فعالیت رقبا و فرصت‌های همکاری.", items: ["گزارش خطوط توسعه و فضای رقابتی", "پایش اطلاعات عمومی رگولاتوری و محصولات", "بررسی فرصت‌های لایسنس و همکاری"], link: "/companies" },
      { title: "تحلیل اومیکس و بیوانفورماتیک", tag: "ترنسکریپتومیکس · پروتئومیکس · چنداُمیکی", image: imageCredits.analytics, desc: "تبدیل داده‌های مولکولی به خروجی‌های تفسیرپذیر و تکرارپذیر با تحلیل بیوانفورماتیک، آمار شفاف و تفسیر مسیرهای زیستی.", items: ["تحلیل RNA-seq، پروتئومیکس و Multi-omics", "بررسی نشانگرهای زیستی و مسیرها", "روش‌ها، شکل‌ها و گزارش‌های بازتولیدپذیر"], link: "/research/bioinformatics-suite" },
      { title: "پژوهش تحلیلی و کیفیت در صنعت دارو", tag: "آنالیز · کیفیت · روش‌ها", image: imageCredits.molecular, desc: "پشتیبانی محاسباتی و مرور شواهد برای پرسش‌های تحلیلی، پیش‌بالینی و توسعه محصول؛ هر پروژه بر اساس داده و ظرفیت تخصصی موجود تعریف می‌شود.", items: ["مرور داده‌های آزمون و روش‌های تحلیلی", "مقایسه شواهد و روش‌ها", "مستندسازی پژوهشی و گزارش فنی"], link: "/hubs/research-development-validation" },
      { title: "همکاری صنعتی و انتقال فناوری", tag: "همکاری · تحقیق و توسعه · مقیاس‌پذیری", image: imageCredits.manufacturing, desc: "ایجاد مسیر ساختاریافته میان گروه‌های پژوهشی، شرکت‌های دارویی، صاحبان فناوری و شرکای خدماتی؛ بدون ادعای مجوز تولید یا گواهی رگولاتوری.", items: ["شناسایی شریک و ظرفیت تخصصی", "خلاصه فرصت‌های تحقیق مشترک و لایسنس", "گفت‌وگو درباره آمادگی انتقال فناوری"], link: "/partners" },
    ],
    productsLabel: "محصولات نرم‌افزاری در حال توسعه",
    productsTitle: "سبد محصول بر اساس نیازهای تکرارشونده صنعت دارو",
    productsIntro: "این موارد مسیرهای محصول هستند، نه ادعای عرضه تجاری همه ماژول‌ها. دسترسی، پوشش داده و اعتبارسنجی هر محصول باید شفاف اعلام شود.",
    products: [
      ["DrugTarget AI", "اولویت‌بندی فرضیه‌های هدف دارویی همراه با شواهد، مسیرها و زمینه اطمینان."],
      ["Patent Intelligence", "کاوش فضای پتنت، پرونده‌های عمومی و فرصت‌های رقابتی."],
      ["Molecule Intelligence", "مقایسه ترکیبات و ویژگی‌های محاسباتی همراه با منشأ داده و محدودیت‌ها."],
      ["Literature Copilot", "پرسش پژوهشی و دریافت خلاصه شواهد علمی همراه با منابع."],
      ["Pharma Opportunity Radar", "پایش نشانه‌های عمومی خطوط توسعه، همکاری‌ها و فرصت‌های درمانی."],
    ],
    customersLabel: "مخاطبان ما",
    customersTitle: "برای تیم‌هایی که تصمیم علمی و تجاری می‌گیرند",
    customers: [
      ["شرکت‌های داروسازی", "راهبرد تحقیق و توسعه، تحلیل سبد محصول و مرور شواهد."],
      ["شرکت‌های زیست‌فناوری", "هوشمندی اهداف، مولکول‌ها و اومیکس برای تیم‌های چابک."],
      ["مراکز CRO و ارائه‌دهندگان خدمات پژوهشی", "تحلیل تخصصی و تحویل پروژه‌های بازتولیدپذیر."],
      ["دانشگاه‌ها و آزمایشگاه‌ها", "طراحی پژوهش، بیوانفورماتیک و پروژه‌های مشارکتی."],
    ],
    workflowLabel: "فرایند مناسب همکاری سازمانی",
    workflowTitle: "از شرح نیاز تا تحویل قابل ارزیابی",
    workflow: [
      ["۰۱", "ثبت شرح پروژه", "پرسش پژوهشی، نوع داده، حوزه درمانی و خروجی مورد انتظار را توضیح دهید."],
      ["۰۲", "بررسی امکان‌سنجی و دامنه", "ظرفیت فنی فعلی را بررسی می‌کنیم و فرض‌ها و محدودیت‌ها را مشخص می‌سازیم."],
      ["۰۳", "پیشنهاد فنی و برآورد هزینه", "روش‌ها، خروجی‌ها، زمان، موارد خارج از دامنه و قیمت پیش از شروع کار ارائه می‌شود."],
      ["۰۴", "تحویل امن پروژه", "نحوه نگهداری داده، سطح دسترسی، مدت حفظ و پردازش توسط طرف ثالث پیش از انتقال فایل حساس توافق می‌شود."],
      ["۰۵", "تحویل و بازبینی علمی", "خروجی مستند به روش و منبع، محدودیت‌ها و فرایند اصلاح توافق‌شده تحویل می‌شود."],
    ],
    revenueLabel: "مدل درآمد پایدار",
    revenueTitle: "چند مسیر درآمدی با یک معیار اعتماد علمی",
    revenue: [
      ["خدمات پروژه‌ای", "تحلیل با دامنه مشخص، گزارش هوشمندی و پشتیبانی پژوهشی تخصصی."],
      ["اشتراک نرم‌افزاری", "دسترسی تکرارشونده به ماژول‌های اعتبارسنجی‌شده و فضای کاری ذخیره‌شده پس از عرضه."],
      ["طرح‌های سازمانی", "فضای کاری تیمی، دسترسی مبتنی بر نقش و سطح خدمت توافق‌شده در صورت پشتیبانی عملیاتی."],
      ["برنامه‌های مشارکت", "ارجاع شفاف، توسعه مشترک و پایلوت سازمانی همراه با افشای تعارض منافع."],
    ],
    trustTitle: "اعتبار علمی مقدم بر ادعاهای تجاری است",
    trust: "پیش‌بینی‌های محاسباتی ابزار پشتیبان فرضیه‌اند و اثبات اثربخشی، ایمنی یا فایده بالینی نیستند. بدون مستندات مستقل، ادعای تأیید رگولاتوری، گواهی GMP، پشتیبانی تصمیم بالینی یا امنیت سازمانی اعتبارسنجی‌شده نداریم. پذیرش هر پروژه منوط به امکان‌سنجی، حقوق داده، حریم خصوصی و بررسی الزامات قانونی است.",
    ctaTitle: "چالش تحقیق و توسعه دارویی دارید؟",
    ctaText: "شرح کوتاهی از نیازتان ارسال کنید؛ پیش از پیشنهاد دامنه، زمان و هزینه، امکان‌سنجی را بررسی می‌کنیم.",
    ctaButton: "ثبت درخواست صنعتی",
    linksTitle: "ورود به بخش‌های موجود BioAIFlow",
    links: [["بانک داده پژوهش دارویی", "/research/pharma-data-bank"], ["دایرکتوری شرکت‌ها", "/companies"], ["فضای کاری دارویی", "/pharma/workspace"], ["پژوهش سازمانی", "/institutional"], ["ثبت سفارش خدمات", "/orders"]],
    back: "BioAIFlow",
    imageLabel: "منبع تصویر",
  },
};

function ImageCard({ image, alt, label }: { image: (typeof imageCredits)[keyof typeof imageCredits]; alt: string; label: string }) {
  return (
    <div className="relative h-48 overflow-hidden bg-slate-800">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image.src} alt={alt} loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-500 hover:scale-[1.03]" />
      <a href={image.href} target="_blank" rel="noreferrer noopener" className="absolute bottom-3 end-3 rounded-full bg-slate-950/75 px-3 py-1.5 text-[10px] font-semibold text-white backdrop-blur">{label}: {image.credit}</a>
    </div>
  );
}

export default function IndustrySolutionsPage({ lang }: { lang: Lang }) {
  const t = copy[lang];
  const fa = lang === "fa";
  const orderHref = fa ? "/fa/orders?sector=pharma" : "/orders?sector=pharma";
  const pharmaHref = fa ? "/fa/hubs/pharma" : "/hubs/pharma";
  return (
    <main lang={lang} dir={fa ? "rtl" : "ltr"} className="min-h-screen bg-[#07111d] text-slate-100">
      <div className="mx-auto max-w-7xl space-y-16 px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <nav aria-label="Breadcrumb" className="text-xs text-slate-400"><Link href="/" className="hover:text-teal-200">{t.back}</Link><span className="mx-2">/</span><span className="text-teal-200">{fa ? "راهکارهای صنعتی" : "Industry solutions"}</span></nav>
        <header className="relative isolate overflow-hidden rounded-[2rem] border border-cyan-300/15 bg-gradient-to-br from-[#102b40] via-[#0c1d30] to-[#11162d] p-7 shadow-2xl shadow-cyan-950/20 sm:p-10 lg:p-14">
          <div className="absolute -end-24 -top-24 -z-10 h-80 w-80 rounded-full bg-teal-400/15 blur-3xl" />
          <div className="absolute -bottom-32 start-1/3 -z-10 h-80 w-80 rounded-full bg-violet-500/15 blur-3xl" />
          <div className="max-w-4xl">
            <p className="text-xs font-black tracking-[.22em] text-teal-200">{t.eyebrow}</p>
            <h1 className="mt-5 text-3xl font-black leading-tight tracking-tight sm:text-4xl lg:text-6xl">{t.title}</h1>
            <p className="mt-6 max-w-3xl text-sm leading-8 text-slate-300 sm:text-base">{t.intro}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={orderHref} className="rounded-xl bg-teal-300 px-5 py-3 text-sm font-black text-slate-950 hover:bg-teal-200">{t.primary} ↗</Link>
              <Link href={pharmaHref} className="rounded-xl border border-white/20 bg-white/5 px-5 py-3 text-sm font-bold text-white hover:bg-white/10">{t.secondary}</Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-2">{t.proof.map((item) => <span key={item} className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-300">{item}</span>)}</div>
          </div>
        </header>

        <section aria-labelledby="industry-services">
          <div className="mb-7 max-w-3xl"><p className="text-[10px] font-black tracking-[.22em] text-teal-300">{t.sectionLabel}</p><h2 id="industry-services" className="mt-3 text-2xl font-black sm:text-4xl">{t.sectionTitle}</h2><p className="mt-4 text-sm leading-7 text-slate-400">{t.sectionIntro}</p></div>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {t.cards.map((card) => <article key={card.title} className="overflow-hidden rounded-3xl border border-white/10 bg-[#101e2d] shadow-lg shadow-black/10">
              <ImageCard image={card.image} alt={card.title} label={t.imageLabel} />
              <div className="p-5 sm:p-6"><p className="text-[9px] font-black tracking-[.2em] text-teal-300">{card.tag}</p><h3 className="mt-3 text-xl font-black leading-snug">{card.title}</h3><p className="mt-3 text-sm leading-7 text-slate-400">{card.desc}</p><ul className="mt-4 space-y-2 text-xs leading-6 text-slate-300">{card.items.map((item) => <li key={item} className="flex gap-2"><span className="text-teal-300">✓</span><span>{item}</span></li>)}</ul><Link href={fa ? `/fa${card.link}` : card.link} className="mt-5 inline-flex text-sm font-bold text-teal-200 hover:text-white">{fa ? "مشاهده حوزه مرتبط" : "Explore related capability"} ↗</Link></div>
            </article>)}
          </div>
        </section>

        <section className="rounded-[2rem] border border-violet-300/15 bg-gradient-to-br from-[#171b35] to-[#101d2d] p-6 sm:p-9">
          <p className="text-[10px] font-black tracking-[.22em] text-violet-200">{t.productsLabel}</p><h2 className="mt-3 text-2xl font-black sm:text-3xl">{t.productsTitle}</h2><p className="mt-3 max-w-3xl text-sm leading-7 text-slate-400">{t.productsIntro}</p>
          <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{t.products.map(([name, desc], index) => <article key={name} className="rounded-2xl border border-white/10 bg-white/[.04] p-5"><p className="text-xs font-black text-violet-200">0{index + 1} · PRODUCT CONCEPT</p><h3 className="mt-3 text-lg font-extrabold">{name}</h3><p className="mt-2 text-sm leading-7 text-slate-400">{desc}</p></article>)}</div>
        </section>

        <section>
          <p className="text-[10px] font-black tracking-[.22em] text-teal-300">{t.customersLabel}</p><h2 className="mt-3 text-2xl font-black sm:text-3xl">{t.customersTitle}</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{t.customers.map(([title, desc], index) => <article key={title} className="rounded-2xl border border-white/10 bg-[#101e2d] p-5"><p className="text-xs font-black text-teal-300">0{index + 1}</p><h3 className="mt-3 font-extrabold">{title}</h3><p className="mt-2 text-sm leading-7 text-slate-400">{desc}</p></article>)}</div>
        </section>

        <section className="rounded-[2rem] border border-white/10 bg-[#0d1a29] p-6 sm:p-9">
          <p className="text-[10px] font-black tracking-[.22em] text-teal-300">{t.workflowLabel}</p><h2 className="mt-3 text-2xl font-black sm:text-3xl">{t.workflowTitle}</h2>
          <ol className="mt-7 grid gap-4 md:grid-cols-5">{t.workflow.map(([number, title, desc]) => <li key={number} className="rounded-2xl border border-white/10 bg-white/[.035] p-4"><p className="text-2xl font-black text-teal-200">{number}</p><h3 className="mt-3 text-sm font-extrabold">{title}</h3><p className="mt-2 text-xs leading-6 text-slate-400">{desc}</p></li>)}</ol>
        </section>

        <section>
          <p className="text-[10px] font-black tracking-[.22em] text-violet-200">{t.revenueLabel}</p><h2 className="mt-3 text-2xl font-black sm:text-3xl">{t.revenueTitle}</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">{t.revenue.map(([title, desc]) => <article key={title} className="rounded-2xl border border-violet-200/10 bg-[#121a2b] p-5"><h3 className="font-extrabold">{title}</h3><p className="mt-2 text-sm leading-7 text-slate-400">{desc}</p></article>)}</div>
        </section>

        <section className="rounded-2xl border border-amber-300/20 bg-amber-200/[.05] p-6 sm:p-8"><h2 className="text-lg font-black text-amber-100">{t.trustTitle}</h2><p className="mt-3 text-sm leading-8 text-amber-50/75">{t.trust}</p></section>

        <section className="rounded-[2rem] bg-gradient-to-r from-teal-300 to-cyan-200 p-7 text-slate-950 sm:p-10"><h2 className="text-2xl font-black sm:text-3xl">{t.ctaTitle}</h2><p className="mt-3 max-w-2xl text-sm leading-7 text-slate-800">{t.ctaText}</p><Link href={orderHref} className="mt-6 inline-flex rounded-xl bg-slate-950 px-5 py-3 text-sm font-black text-white hover:bg-slate-800">{t.ctaButton} ↗</Link></section>

        <section className="border-t border-white/10 pt-8"><h2 className="text-sm font-black text-slate-300">{t.linksTitle}</h2><div className="mt-4 flex flex-wrap gap-3">{t.links.map(([label, href]) => <Link key={href} href={fa ? `/fa${href}` : href} className="rounded-xl border border-white/10 bg-white/[.04] px-4 py-3 text-xs font-semibold text-slate-300 hover:border-teal-300/40 hover:text-white">{label} ↗</Link>)}</div></section>
      </div>
    </main>
  );
}
