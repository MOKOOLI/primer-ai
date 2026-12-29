import Link from "next/link";

export default function PrivacyPage() {
  return (
    <main className="max-w-3xl mx-auto p-6 md:p-10 text-slate-800 space-y-6" dir="auto">
      <Link className="text-blue-700 underline" href="/">← BioAIFlow</Link>
      <h1 className="text-3xl font-bold">Privacy and data use / حریم خصوصی و استفاده از داده</h1>
      <p>BioAIFlow focuses on pharmaceutical research intelligence and AI-enabled drug R&amp;D workflows, including scientific evidence review, drug-target and compound assessment, clinical-trial intelligence, and pharmaceutical landscape analysis. The platform also retains selected molecular-biology utilities inherited from the earlier Primer AI product, such as primer and qPCR analysis. Data entered into those utilities is processed as described below. Do not submit confidential, identifiable, patient-related, or unpublished material unless you have the required authorization and have reviewed the relevant provider terms.</p>
      <h2 className="text-xl font-bold">What the app receives / داده‌هایی که برنامه دریافت می‌کند</h2>
      <ul className="list-disc ps-6 space-y-1">
        <li>Sequence, primer, and qPCR values entered for a calculation are sent to the Primer AI server to perform that calculation.</li>
        <li>Account email, saved primers, experimental feedback, and classroom membership/submissions are stored in the app database when those features are used.</li>
        <li>Research-service order submissions store the contact details, project description, selected services, requested deliverables, and any HTTPS file-sharing link in the persistent app database so the request can be reviewed and followed up. The form does not upload or store file contents. Do not submit identifiable patient data or confidential material without authorization.</li>
        <li>When Telegram order notifications are enabled, public-channel alerts contain only the tracking code, creation time, and broad service category; customer contact details, project descriptions, free-text selections, budget, deliverables, and file links are excluded. A full receipt containing the submitted order details is sent only to authorized administrators when a separate restricted private Telegram chat is configured. Telegram is not a secure research-data workspace; do not use it to exchange patient-identifiable or confidential research files.</li>
        <li>Unsaved primer/qPCR analysis input is not written to the app&apos;s account tables by these routes. Hosting or infrastructure logs may have separate retention rules.</li>
      </ul>
      <h2 className="text-xl font-bold">Website analytics and performance / تحلیل وب‌سایت و عملکرد</h2>
      <p>When enabled for this project, Vercel Web Analytics and Speed Insights measure aggregated page-view, referral and website-performance information, including Core Web Vitals. Vercel describes Web Analytics as using anonymized data without cookies. BioAIFlow does not intentionally send DNA/protein sequences, primer inputs, qPCR values, passwords, or account content as analytics events. Hosting and analytics providers may process technical request information under their own terms.</p>
      <p>در صورت فعال بودن ابزارهای تحلیل ورسل، داده‌های تجمیعی بازدید، منبع ورود و شاخص‌های عملکرد وب‌سایت مانند Core Web Vitals اندازه‌گیری می‌شوند. طبق توضیحات ورسل، Web Analytics از داده‌های ناشناس و بدون کوکی استفاده می‌کند. توالی‌های زیستی، ورودی پرایمر، مقادیر qPCR، رمز عبور و محتوای حساب کاربری عمداً به‌عنوان رویداد تحلیلی ارسال نمی‌شوند.</p>
      <h2 className="text-xl font-bold">External providers / سرویس‌های بیرونی</h2>
      <ul className="list-disc ps-6 space-y-1">
        <li>Gene search sends a gene symbol and organism to NCBI; literature search sends a gene/topic query to Europe PMC and may use PubMed E-utilities as a fallback. The public research-intelligence feed retrieves source-linked literature from Europe PMC/PubMed and registered study records from ClinicalTrials.gov. Protein accession lookups contact UniProt and AlphaFold DB.</li>
        <li>Primer BLAST sends primer sequences and the selected organism to NCBI only after the consent checkbox is selected.</li>
        <li>Protein sequence prediction sends the entered sequence to ESMFold only after explicit consent.</li>
        <li>AI chat sends the question to Anthropic after consent. Sharing current gene/design/qPCR context is a separate, optional choice. Residue explanations also send retrieved source context after consent.</li>
        <li>External providers process data under their own terms and retention policies. Review their policies before sending sensitive or unpublished material.</li>
      </ul>
      <h2 className="text-xl font-bold">Retention and controls / نگه‌داری و کنترل داده</h2>
      <ul className="list-disc ps-6 space-y-1">
        <li>Saved primers, feedback, classroom assignments and submissions remain in the app database until deleted with the account or by the relevant feature. Deleting a teacher account also deletes classes they own and their submissions.</li>
        <li>Research-service order records are retained for request review and follow-up. They are not currently available for self-service deletion; contact the BioAIFlow team through the About page to request access or deletion.</li>
        <li>BLAST job records and results are scheduled for deletion after 7 days; if the service is stopped, cleanup runs when it next starts. qPCR inputs and results are returned for the active request and are not persisted in the app database by the analysis endpoint.</li>
        <li>Provider-consent audit records are kept for 12 months. Signed-in users can include their recorded consent events in the data export; records tied to an account are removed when that account is deleted.</li>
        <li>Use Account Security & Recovery to request a JSON export or delete the account. Do not opt in to an external service when you do not want the corresponding data sent.</li>
        <li>Email verification and password-recovery messages are sent only when a complete transactional sender is configured: Resend with a verified RESEND_FROM identity, or SMTP. Without a configured sender, email delivery is disabled, new accounts are not required to verify email, and email-based recovery cannot be delivered.</li>
      </ul>
      <p className="text-sm text-slate-500">This page describes the application behavior implemented in this code. Hosting, email-provider, and third-party provider policies may add separate data handling.</p>
    </main>
  );
}
