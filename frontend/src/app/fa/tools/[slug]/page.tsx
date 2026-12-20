import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.bioaiflow.ir").replace(/\/$/, "");

type LocalTool = {
  title: string;
  metaTitle: string;
  description: string;
  intro: string;
  benefits: string[];
  workflow: string[];
  science: string;
  interpretation: string[];
  validation: string[];
  faqs: { question: string; answer: string }[];
  appTab: string;
};

const tools: Record<string, LocalTool> = {
  "primer-design": {
    title: "طراحی پرایمر PCR و qPCR",
    metaTitle: "ابزار طراحی پرایمر PCR و qPCR آنلاین | BioAIFlow",
    description: "طراحی و ارزیابی اولیه پرایمرهای PCR و qPCR از روی توالی DNA یا رونوشت RefSeq؛ همراه با بررسی Tm، درصد GC و اندازه آمپلیکون.",
    intro: "در این گردش‌کار می‌توانید توالی DNA وارد کنید یا در صورت پشتیبانی، رونوشت RefSeq را بر اساس نماد ژن و گونه بازیابی کنید؛ سپس جفت‌پرایمرهای پیشنهادی و ویژگی‌های اصلی آن‌ها را بررسی کنید.",
    benefits: ["ورود توالی DNA یا جست‌وجوی ژن/رونوشت در مسیرهای پشتیبانی‌شده.", "انتخاب حالت PCR معمولی، qPCR یا طراحی مناسب توالی‌یابی سنگر.", "بررسی دمای ذوب، درصد GC، اندازه محصول و اختلاف ویژگی‌های دو پرایمر.", "مشاهده موقعیت نامزدها و حاشیه‌نویسی محل اتصال اگزونی در صورت وجود داده.", "ذخیره یا خروجی‌گرفتن از نتایج برای مستندسازی آزمایش."],
    workflow: ["توالی را وارد کنید یا ژن و گونه را جست‌وجو کنید.", "نوع کاربرد و معیارهای طراحی را انتخاب کنید.", "نامزدها را تولید کرده و هشدارها و حاشیه‌نویسی‌ها را بررسی کنید.", "نتایج را ذخیره کنید و پیش از استفاده، اختصاصیت و عملکرد را مستقلاً اعتبارسنجی کنید."],
    science: "طراحی پرایمر باید اختصاصیت توالی، دمای ذوب، درصد GC، طول آمپلیکون و احتمال تشکیل ساختارهای ثانویه را هم‌زمان در نظر بگیرد. مناسب‌بودن هر پرایمر به‌تنهایی تضمین نمی‌کند که جفت‌پرایمر عملکرد مطلوبی داشته باشد؛ مکمل‌بودن دو پرایمر و یکتایی محل اتصال نیز اهمیت دارد.",
    interpretation: ["Tm و GC شاخص‌های غربالگری‌اند، نه معیار قطعی قبولی یا رد؛ نمک، منیزیم، غلظت پرایمر و شیمی پلی‌مراز بر عملکرد اثر دارند.", "توالی هر دو پرایمر را در برابر ژنوم یا ترنسکریپتوم گونه و ایزوفرم موردنظر بررسی کنید.", "در RT-qPCR، در صورت تناسب زیستی، جایگاه اتصال اگزونی یا آمپلیکون عبوری از اینترون را ارزیابی کنید."],
    validation: ["اختصاصیت را با ابزاری مستقل مانند NCBI Primer-BLAST بررسی و محصولات خارج از هدف را بازبینی کنید.", "تک‌باند بودن محصول مورد انتظار و بازده تکثیر را با روش مناسب تأیید کنید.", "شناسه رونوشت/ژنوم مرجع، توالی پرایمرها و شرایط واکنش را ثبت کنید."],
    faqs: [
      { question: "آیا می‌توان از روی نماد ژن پرایمر طراحی کرد؟", answer: "در مسیرهای پشتیبانی‌شده، ابزار می‌تواند رونوشت RefSeq را با نماد ژن و گونه بازیابی کند. پیش از طراحی، شناسه و ایزوفرم رونوشت را با هدف آزمایش تطبیق دهید." },
      { question: "آیا خروجی ابزار اختصاصیت ژنومی را تضمین می‌کند؟", answer: "خیر. نامزدهای محاسباتی باید جداگانه با مرجع مناسب و ابزاری مانند NCBI Primer-BLAST بررسی شوند و سپس در آزمایشگاه اعتبارسنجی شوند." },
      { question: "چه محدوده‌ای برای طول، Tm و GC پرایمر مناسب است؟", answer: "مقادیر رایج مانند طول ۱۸ تا ۲۵ نوکلئوتید، Tm حدود ۵۸ تا ۶۲ درجه و GC حدود ۴۰ تا ۶۰ درصد صرفاً نقطه شروع هستند؛ شرایط واکنش و هدف آزمایش تعیین‌کننده‌اند." }
    ],
    appTab: "design"
  },
  "qpcr-analysis": {
    title: "تحلیل داده‌های RT-qPCR",
    metaTitle: "ابزار تحلیل RT-qPCR و روش ΔΔCt | BioAIFlow",
    description: "سامان‌دهی داده‌های RT-qPCR، مرور محاسبات ΔCt و ΔΔCt، بررسی منحنی استاندارد و کنترل‌های کیفی در یک گردش‌کار مرورگرمحور.",
    intro: "فضای کاری RT-qPCR به سازمان‌دهی اندازه‌گیری‌ها و مرور خروجی‌های متداول تحلیل کمک می‌کند. هدف، شفاف‌تر و بازتولیدپذیرتر کردن محاسبات و کنترل کیفیت است؛ نه جایگزینی کنترل‌های آزمایش یا قضاوت آماری.",
    benefits: ["سامان‌دهی اندازه‌گیری ژن هدف، ژن مرجع و گروه کنترل.", "مرور خلاصه‌های ΔCt و تغییر بیان مبتنی بر ΔΔCt.", "بررسی بازده و R² منحنی استاندارد در صورت ارائه داده.", "نمایش هشدارهای متداول کنترل کیفیت برای بازبینی.", "خروجی‌گرفتن از گزارش و جدول داده‌ها."],
    workflow: ["داده‌های qPCR را در قالب پشتیبانی‌شده وارد یا بارگذاری کنید.", "ژن‌های مرجع، گروه‌های آزمایشی و کنترل را مشخص کنید.", "تحلیل را اجرا و خروجی تغییر بیان و هشدارهای کیفیت را مرور کنید.", "فرض‌های روش را بررسی و همراه نتایج گزارش کنید."],
    science: "تحلیل نسبی RT-qPCR معمولاً از ΔCt و ΔΔCt استفاده می‌کند. روش 2 به توان منفی ΔΔCt به مشابه‌بودن کافی بازده تکثیر آزمون هدف و مرجع و پایداری ژن مرجع وابسته است. پیش از تفسیر تغییر بیان، تکرارهای فنی، اختصاصیت تکثیر و رفتار کنترل‌ها باید بررسی شوند.",
    interpretation: ["تغییر بیان، برآوردی وابسته به مدل نرمال‌سازی است و به‌تنهایی آزمون معنی‌داری آماری نیست.", "پایداری ژن مرجع باید برای بافت، تیمار و شرایط واقعی آزمایش توجیه شود.", "بازده و خطی‌بودن منحنی استاندارد مفیدند، اما جایگزین کنترل‌های لازم مانند NTC و در موارد مقتضی کنترل بدون RT نیستند."],
    validation: ["از تکرارهای زیستی مستقل و روش آماری متناسب با طراحی آزمایش استفاده کنید.", "منحنی‌های تکثیر، منحنی ذوب یا کنترل‌های پروب، داده‌های پرت و مقادیر مفقود را بازبینی کنید.", "روش نرمال‌سازی، ژن‌های مرجع، ساختار تکرارها و فرض‌های بازده را گزارش کنید."],
    faqs: [
      { question: "روش ΔΔCt چیست؟", answer: "ابتدا Ct ژن هدف با ژن مرجع نرمال می‌شود (ΔCt) و سپس با گروه کالیبراتور مقایسه می‌شود (ΔΔCt). در صورت برقرار بودن فرض‌های روش، بیان نسبی معمولاً به شکل 2 به توان منفی ΔΔCt گزارش می‌شود." },
      { question: "آیا fold change معنی‌داری آماری را نشان می‌دهد؟", answer: "خیر. Fold change اندازه اثر است، نه آزمون معنی‌داری. تحلیل آماری باید ساختار تکرارهای زیستی و طراحی آزمایش را در نظر بگیرد." },
      { question: "آیا تکرار فنی جایگزین تکرار زیستی است؟", answer: "خیر. تکرار فنی دقت اندازه‌گیری را می‌سنجد؛ واحدهای زیستی مستقل مبنای تعداد تکرار زیستی هستند." }
    ],
    appTab: "qpcr"
  },
  "multiplex-pcr": {
    title: "طراحی پنل Multiplex PCR",
    metaTitle: "ابزار طراحی پرایمر Multiplex PCR | BioAIFlow",
    description: "برنامه‌ریزی مجموعه پرایمرهای Multiplex PCR با مرور تداخل دایمر بین پرایمرها و فاصله اندازه آمپلیکون‌ها.",
    intro: "در Multiplex PCR طراحی مستقل هر جفت پرایمر کافی نیست. این گردش‌کار نامزدها را به‌صورت یک مجموعه بررسی می‌کند تا ناسازگاری‌های احتمالی پیش از آزمون آزمایشگاهی آشکار شوند.",
    benefits: ["ورود چند توالی هدف در یک گردش‌کار.", "بررسی ترکیب نامزدها به‌صورت مجموعه‌ای.", "غربال احتمال دایمر متقاطع و فاصله اندازه محصولات.", "تنظیم حداقل فاصله اندازه محصول و مرور بازخورد سازگاری."],
    workflow: ["برای هر هدف یک توالی وارد کنید.", "حداقل فاصله اندازه آمپلیکون‌های مورد انتظار را تعیین کنید.", "مجموعه سازگار را تولید یا تعارض‌های گزارش‌شده را بررسی کنید.", "پنل انتخابی را در شرایط آزمایشگاهی موردنظر اعتبارسنجی کنید."],
    science: "Multiplex PCR چند جفت پرایمر را در یک واکنش ترکیب می‌کند. هر جفت باید هدف خود را تکثیر کند و هم‌زمان از برهم‌کنش نامطلوب با تمام پرایمرهای دیگر پنل دور بماند. فاصله اندازه آمپلیکون، سازگاری دمای اتصال و تعادل تکثیر بر نتیجه نهایی اثر می‌گذارند.",
    interpretation: ["ریسک پایین دایمر متقاطع فقط یک غربال محاسباتی است و تمام شیمی واکنش یا ساختارهای ثانویه را مدل نمی‌کند.", "فاصله اندازه محصولات باید با قدرت تفکیک روش آشکارسازی نهایی تفسیر شود.", "ممکن است جفت‌پرایمرها در واکنش تک‌گانه مناسب باشند اما در پنل چندگانه تکثیر نامتوازن نشان دهند."],
    validation: ["در صورت امکان، هر آزمون را پیش از ترکیب پنل به‌صورت تک‌گانه ارزیابی کنید.", "غلظت پرایمر و شرایط اتصال را با نمونه‌های نماینده و کنترل‌های مناسب بهینه کنید.", "محصولات مورد انتظار، رقابت، حذف هدف و تکثیر غیراختصاصی را در کل پنل بررسی کنید."],
    faqs: [
      { question: "چند هدف را می‌توان وارد کرد؟", answer: "رابط فعلی برای پنل‌های شامل دو تا هشت توالی هدف طراحی شده است." },
      { question: "آیا مجموعه سازگار محاسباتی موفقیت آزمایش را تضمین می‌کند؟", answer: "خیر. غربال سازگاری فقط ابزار کمکی طراحی است؛ بهینه‌سازی واکنش و اعتبارسنجی تجربی همچنان ضروری است." },
      { question: "چرا باید دایمر بین پرایمرهای متفاوت بررسی شود؟", answer: "زیرا مکمل‌بودن بین پرایمرهای پنل، به‌ویژه در انتهای ۳′، می‌تواند در واکنش چندگانه مشکل ایجاد کند. هشدارهای محاسباتی را باید همراه آزمون تجربی تفسیر کرد." }
    ],
    appTab: "multiplex"
  },
  "gibson-assembly": {
    title: "طراحی پرایمر Gibson Assembly",
    metaTitle: "ابزار طراحی پرایمر Gibson Assembly | BioAIFlow",
    description: "طراحی پرایمرهای Gibson Assembly از توالی اینسرت و وکتور، تنظیم طول همپوشانی و مرور ویژگی‌های اتصال و محل اتصال قطعات.",
    intro: "فضای کاری Gibson Assembly به آماده‌سازی طراحی پرایمر در محل اتصال اینسرت و وکتور کمک می‌کند. توالی‌های مرتبط را وارد کنید، تنظیمات همپوشانی را انتخاب کنید و پیش‌نمایش اتصال پیشنهادی را بررسی کنید.",
    benefits: ["کار با توالی اینسرت و وکتور در یک فرم طراحی.", "تنظیم طول همپوشانی و محل درج.", "مرور ناحیه همپوشانی و بخش متصل‌شونده به اینسرت.", "مشاهده برآورد Tm همپوشانی و پیش‌نمایش محل اتصال."],
    workflow: ["توالی اینسرت و وکتور را وارد کنید.", "طول همپوشانی و در صورت نیاز محل درج را تعیین کنید.", "پرایمرها را تولید و پیش‌نمایش اتصال را بررسی کنید.", "جهت توالی‌ها را بازبینی و طراحی سازه نهایی را اعتبارسنجی کنید."],
    science: "در Gibson Assembly قطعات DNA با همولوژی‌های طراحی‌شده به یکدیگر متصل می‌شوند. پرایمر معمولاً بخشی ۵′ برای ایجاد همپوشانی و بخشی ۳′ برای اتصال به الگو دارد. ترتیب و جهت قطعات و توالی محل اتصال ضروری‌اند؛ برآورد Tm همپوشانی تنها یکی از جنبه‌های طراحی است.",
    interpretation: ["توالی همپوشانی باید با انتهای قطعات مجاور و جهت صحیح آن‌ها مطابقت داشته باشد.", "توالی‌های تکراری یا کم‌پیچیدگی نزدیک محل اتصال می‌توانند مونتاژ و تأیید توالی را دشوار کنند.", "پیش‌نمایش محاسباتی اتصال، صحت سازه نهایی را اثبات نمی‌کند."],
    validation: ["توالی کامل مونتاژشده را پیش از سفارش پرایمرها در محیط محاسباتی بررسی کنید.", "پس از مونتاژ، محل‌های اتصال و نواحی لازم از سازه را با توالی‌یابی تأیید کنید.", "شناسه وکتور، مختصات قطعات، طول همپوشانی و هر تغییر توالی را مستند کنید."],
    faqs: [
      { question: "تفاوت بخش همپوشانی و بخش اتصال به الگو چیست؟", answer: "دُم ۵′ همولوژی با قطعه مجاور را فراهم می‌کند؛ بخش ۳′ به الگوی PCR متصل می‌شود. هر بخش باید با توالی و جهت صحیح تطبیق داده شود." },
      { question: "آیا پیش‌نمایش اتصال صحت پلاسمید نهایی را تضمین می‌کند؟", answer: "خیر. پیش‌نمایش برای بازبینی طراحی است. سازه نهایی باید پس از مونتاژ با روش مناسب، از جمله توالی‌یابی، تأیید شود." },
      { question: "چرا جهت قطعات اهمیت دارد؟", answer: "همولوژی‌ها باید ترتیب و جهت موردنظر قطعات را ایجاد کنند؛ وارونگی یا انتخاب انتهای اشتباه می‌تواند به سازه نادرست منجر شود." }
    ],
    appTab: "gibson"
  },
  "crispr-guide-design": {
    title: "انتخاب راهنمای CRISPR",
    metaTitle: "ابزار انتخاب و طراحی راهنمای CRISPR | BioAIFlow",
    description: "شناسایی نامزدهای راهنمای CRISPR با توجه به توالی هدف، نیازمندی PAM و امتیازدهی اکتشافی؛ همراه با ضرورت بررسی مستقل off-target.",
    intro: "این صفحه گردش‌کار انتخاب راهنمای CRISPR را معرفی می‌کند. نامزدهای محاسباتی باید با توجه به نوکلئاز، PAM، زمینه رونوشت و محدودیت‌های امتیازدهی بررسی شوند و پیش از استفاده، ارزیابی مستقل خارج از هدف داشته باشند.",
    benefits: ["ورود توالی هدف و بررسی نامزدهای راهنما در مسیر پشتیبانی‌شده.", "درنظرگرفتن نوکلئاز و الگوی PAM انتخابی.", "مرور رشته، موقعیت و امتیاز اکتشافی نامزدها.", "استفاده از خروجی به‌عنوان نقطه شروع برای بررسی مستقل اختصاصیت."],
    workflow: ["توالی هدف و نوکلئاز مناسب را مشخص کنید.", "الگوی PAM را بازبینی کنید.", "نامزدهای راهنما و موقعیت‌های آن‌ها را بررسی کنید.", "اختصاصیت و اثرات خارج از هدف را با منابع مستقل ارزیابی کنید."],
    science: "انتخاب راهنمای CRISPR به توالی هدف، نیازمندی PAM نوکلئاز، زمینه ژنومی و ایزوفرم رونوشت وابسته است. امتیازهای محاسباتی فقط شاخص‌های اکتشافی‌اند و به‌تنهایی کارایی ویرایش یا نبود اثر خارج از هدف را اثبات نمی‌کنند.",
    interpretation: ["PAM باید با نوکلئاز انتخابی سازگار باشد؛ قواعد یک نوکلئاز را به نوکلئاز دیگر تعمیم ندهید.", "موقعیت راهنما را نسبت به اگزون‌ها، ایزوفرم‌ها و هدف عملکردی آزمایش تفسیر کنید.", "امتیاز بالا تضمین‌کننده کارایی یا اختصاصیت زیستی نیست."],
    validation: ["نامزدها را با ابزار مستقل مانند CRISPOR یا CHOPCHOP بررسی کنید.", "مرجع ژنومی و گونه را با نمونه آزمایشی تطبیق دهید.", "طراحی را با کنترل‌های مناسب و آزمون تجربی متناسب اعتبارسنجی کنید."],
    faqs: [
      { question: "PAM در انتخاب راهنمای CRISPR چه نقشی دارد؟", answer: "PAM توالی مجاوری است که شناسایی هدف توسط بسیاری از سامانه‌های CRISPR به آن وابسته است. توالی PAM به نوکلئاز مورد استفاده بستگی دارد." },
      { question: "آیا امتیاز راهنما کارایی ویرایش را تضمین می‌کند؟", answer: "خیر. امتیاز محاسباتی برای اولویت‌بندی نامزدهاست و کارایی و اختصاصیت باید با روش‌های مستقل و آزمایشگاهی ارزیابی شوند." },
      { question: "چرا بررسی off-target ضروری است؟", answer: "راهنما ممکن است در جایگاه‌های مشابه ژنوم نیز اتصال یا برش ایجاد کند. ارزیابی مستقل این جایگاه‌ها برای تفسیر ایمنی و اختصاصیت ضروری است." }
    ],
    appTab: "crispr"
  },
  "gene-protein-explorer": {
    title: "کاوشگر ژن و پروتئین",
    metaTitle: "کاوشگر ژن، پروتئین و ساختار | BioAIFlow",
    description: "مرور ارتباط ژن و رونوشت با پروتئین، حاشیه‌نویسی UniProt، اطلاعات ساختار AlphaFold و مقالات مرتبط.",
    intro: "این گردش‌کار به پیوند اطلاعات ژن، رونوشت و پروتئین کمک می‌کند. شناسه‌ها و ایزوفرم‌ها را تطبیق دهید و سپس حاشیه‌نویسی عملکردی، ساختار پیش‌بینی‌شده و منابع علمی مرتبط را مرور کنید.",
    benefits: ["بازیابی زمینه رونوشت از نماد ژن در مسیرهای پشتیبانی‌شده.", "مرور حاشیه‌نویسی پروتئین و ویژگی‌های UniProt.", "مشاهده اطلاعات ساختار AlphaFold در صورت ارائه شناسه یا توالی پشتیبانی‌شده.", "جست‌وجوی مقالات مرتبط از طریق Europe PMC.", "ارتباط‌دادن موقعیت پرایمر یا راهنما با زمینه پروتئینی موجود."],
    workflow: ["رونوشت ژن را بازیابی یا شناسه UniProt را وارد کنید.", "حاشیه‌نویسی رونوشت و پروتئین را بررسی کنید.", "در صورت دسترسی، ساختار AlphaFold یا مسیر پیش‌بینی پشتیبانی‌شده را باز کنید.", "مقالات پیوندشده را مرور و منابع اولیه را پیش از استناد بررسی کنید."],
    science: "یک ژن می‌تواند چندین رونوشت و ایزوفرم پروتئینی داشته باشد. تفاوت در پیرایش جایگزین یا انتخاب رونوشت ممکن است توالی، دومین‌ها و تفسیر عملکردی پروتئین را تغییر دهد. ساختارهای AlphaFold پیش‌بینی محاسباتی‌اند و نباید با ساختار تجربی یکسان تلقی شوند.",
    interpretation: ["گونه، شناسه ژن، نسخه رونوشت و شناسه پروتئین را بین منابع تطبیق دهید.", "امتیازهای اطمینان ساختاری مانند pLDDT را در کنار نواحی کم‌اطمینان تفسیر کنید.", "ساختار پیش‌بینی‌شده به‌تنهایی اثبات‌کننده برهم‌کنش یا عملکرد زیستی در یک زمینه خاص نیست."],
    validation: ["شناسه‌ها و توالی‌ها را با NCBI و UniProt تطبیق دهید.", "ساختار و سطح اطمینان را با محدودیت‌های مدل بررسی کنید.", "برای ادعاهای عملکردی به مقاله اولیه و شواهد تجربی مراجعه کنید."],
    faqs: [
      { question: "چرا ایزوفرم رونوشت و پروتئین اهمیت دارد؟", answer: "پیرایش جایگزین می‌تواند پروتئین‌هایی با توالی یا دومین‌های متفاوت ایجاد کند. ایزوفرم تحلیل را با پرسش زیستی و شناسه ساختاری تطبیق دهید." },
      { question: "آیا ساختار AlphaFold ساختار تجربی است؟", answer: "خیر. این ساختارها پیش‌بینی محاسباتی‌اند. شاخص‌های اطمینان و شواهد تجربی مستقل را نیز بررسی کنید." },
      { question: "آیا ساختار پروتئین تعامل زیستی را اثبات می‌کند؟", answer: "خیر. ساختار می‌تواند فرضیه‌ای را پشتیبانی کند، اما به‌تنهایی تعامل را در یک زمینه زیستی مشخص اثبات نمی‌کند." }
    ],
    appTab: "explorer"
  }
};

export function generateStaticParams() {
  return Object.keys(tools).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const tool = tools[slug];
  if (!tool) return { title: "صفحه ابزار یافت نشد | BioAIFlow", robots: { index: false, follow: false } };
  const faUrl = `/fa/tools/${slug}`;
  const enUrl = `/tools/${slug}`;
  return {
    title: tool.metaTitle,
    description: tool.description,
    alternates: { canonical: faUrl, languages: { fa: faUrl, en: enUrl } },
    keywords: ["زیست‌شناسی مولکولی", "بیوانفورماتیک", slug.replace(/-/g, " "), "BioAIFlow"],
    openGraph: { type: "article", url: `${SITE_URL}${faUrl}`, title: tool.metaTitle, description: tool.description, siteName: "BioAIFlow", locale: "fa_IR" },
  };
}

export default async function PersianToolLandingPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tool = tools[slug];
  if (!tool) notFound();
  const enUrl = `${SITE_URL}/tools/${slug}`;
  const faUrl = `${SITE_URL}/fa/tools/${slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "SoftwareApplication", "@id": `${faUrl}#application`, name: tool.title, applicationSubCategory: "زیست‌شناسی مولکولی و بیوانفورماتیک", applicationCategory: "ScienceApplication", operatingSystem: "Web", url: faUrl, description: tool.description, inLanguage: "fa", isPartOf: { "@type": "WebSite", name: "BioAIFlow", url: SITE_URL } },
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "BioAIFlow", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "ابزارهای پژوهشی", item: `${SITE_URL}/#tools` },
        { "@type": "ListItem", position: 3, name: tool.title, item: faUrl }
      ]},
      { "@type": "FAQPage", inLanguage: "fa", mainEntity: tool.faqs.map((faq) => ({ "@type": "Question", name: faq.question, acceptedAnswer: { "@type": "Answer", text: faq.answer } })) }
    ]
  };

  return (
    <main lang="fa" dir="rtl" className="min-h-screen bg-[#f3f6f4] px-4 py-10 text-slate-800 md:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <article className="mx-auto max-w-4xl space-y-8">
        <nav aria-label="مسیر صفحه" className="text-sm text-slate-600">
          <Link href="/" className="underline underline-offset-4">BioAIFlow</Link><span className="mx-2">/</span>
          <Link href="/#tools" className="underline underline-offset-4">ابزارهای پژوهشی</Link><span className="mx-2">/</span>
          <span aria-current="page">{tool.title}</span>
        </nav>
        <header className="rounded-3xl bg-[#101a30] p-7 text-white shadow-xl md:p-12">
          <p className="text-sm font-semibold tracking-wide text-emerald-300">BioAIFlow · ابزارهای زیست‌شناسی مولکولی</p>
          <h1 className="mt-4 text-3xl font-extrabold leading-tight md:text-5xl">{tool.title}</h1>
          <p className="mt-5 max-w-3xl text-base leading-8 text-slate-200 md:text-lg">{tool.intro}</p>
          <Link href={`/?tool=${tool.appTab}&lang=fa`} className="mt-8 inline-flex rounded-xl bg-[#5ef0a8] px-6 py-3 font-bold text-[#06231a] hover:bg-[#7bf5b9]">باز کردن ابزار <span aria-hidden="true" className="me-2">←</span></Link>
          <Link href={enUrl} hrefLang="en" className="mt-5 block text-sm text-emerald-200 underline underline-offset-4">Read this specialist page in English</Link>
        </header>
        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-[#101a30]">قابلیت‌ها</h2>
          <ul className="grid gap-3 md:grid-cols-2">{tool.benefits.map((item) => <li key={item} className="rounded-2xl border border-slate-200 bg-white p-5 leading-7 shadow-sm">{item}</li>)}</ul>
        </section>
        <section className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8">
          <h2 className="text-2xl font-bold text-[#101a30]">مراحل کار</h2>
          <ol className="mt-5 list-decimal space-y-3 pe-6 leading-7">{tool.workflow.map((step) => <li key={step}>{step}</li>)}</ol>
        </section>
        <section className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8">
          <h2 className="text-2xl font-bold text-[#101a30]">مبانی علمی و ملاحظات طراحی</h2>
          <p className="mt-4 leading-8 text-slate-700">{tool.science}</p>
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <div><h3 className="font-bold text-[#101a30]">تفسیر خروجی</h3><ul className="mt-3 list-disc space-y-2 pe-5 leading-7 text-slate-700">{tool.interpretation.map((item) => <li key={item}>{item}</li>)}</ul></div>
            <div><h3 className="font-bold text-[#101a30]">اعتبارسنجی پیشنهادی</h3><ul className="mt-3 list-disc space-y-2 pe-5 leading-7 text-slate-700">{tool.validation.map((item) => <li key={item}>{item}</li>)}</ul></div>
          </div>
        </section>
        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-[#101a30]">پرسش‌های متداول</h2>
          {tool.faqs.map((faq) => <details key={faq.question} className="rounded-2xl border border-slate-200 bg-white p-5"><summary className="cursor-pointer font-semibold text-[#101a30]">{faq.question}</summary><p className="mt-3 leading-7 text-slate-700">{faq.answer}</p></details>)}
        </section>
        <aside className="rounded-3xl border border-emerald-200 bg-emerald-50 p-6">
          <h2 className="text-xl font-bold text-[#101a30]">سایر ابزارهای BioAIFlow</h2>
          <div className="mt-4 flex flex-wrap gap-3 text-sm font-semibold">
            {Object.entries(tools).filter(([key]) => key !== slug).map(([key, item]) => <Link key={key} href={`/fa/tools/${key}`} className="underline">{item.title}</Link>)}
            <Link href="/" className="underline">صفحه اصلی</Link>
          </div>
        </aside>
        <p className="text-sm leading-6 text-slate-500">برای استفاده پژوهشی و آموزشی. خروجی‌های محاسباتی نامزدهای پیشنهادی هستند و به بازبینی مستقل و اعتبارسنجی آزمایشگاهی متناسب نیاز دارند.</p>
      </article>
    </main>
  );
}
