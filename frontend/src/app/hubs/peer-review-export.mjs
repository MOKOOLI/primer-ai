export function buildPeerReviewMarkdown(review, events, language = "en") {
  const fa = language === "fa";
  const labels = fa
    ? { title: "گزارش بازبینی علمی", scope: "دامنه", status: "وضعیت", created: "ایجاد", updated: "آخرین تغییر", history: "تاریخچه رویدادها", empty: "رویدادی ثبت نشده است", type: "نوع", date: "تاریخ", section: "بخش", severity: "شدت", outcome: "وضعیت پس از رویداد" }
    : { title: "Peer review report", scope: "Scope", status: "Status", created: "Created", updated: "Last updated", history: "Event history", empty: "No events recorded.", type: "Type", date: "Date", section: "Section", severity: "Severity", outcome: "Status after event" };
  const lines = [
    `# ${labels.title}: ${review.title}`,
    "",
    `- **${labels.status}:** ${review.status}`,
    `- **${labels.created}:** ${review.created_at || ""}`,
    `- **${labels.updated}:** ${review.updated_at || ""}`,
    `- **${labels.scope}:** ${review.scope || "—"}`,
    "",
    `## ${labels.history}`,
    ""
  ];
  if (!events.length) lines.push(labels.empty);
  events.forEach((item, index) => {
    lines.push(`### ${index + 1}. ${item.event_type.replaceAll("_", " ")}`);
    lines.push(`- **${labels.date}:** ${item.created_at || ""}`);
    if (item.section_ref) lines.push(`- **${labels.section}:** ${item.section_ref}`);
    if (item.severity) lines.push(`- **${labels.severity}:** ${item.severity}`);
    lines.push(`- **${labels.outcome}:** ${item.status_after || ""}`);
    lines.push("", item.content || "", "");
  });
  return lines.join("\n").trimEnd() + "\n";
}

function csvCell(value) {
  let text = value == null ? "" : String(value);
  if (/^[\\s]*[=+\\-@]/.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}

export function buildPeerReviewCsv(review, events) {
  const rows = [
    ["record_type", "review_title", "review_scope", "review_status", "event_type", "event_content", "section_ref", "severity", "status_after", "created_at"],
    ["review", review.title, review.scope, review.status, "", "", "", "", "", review.created_at || ""],
    ...events.map((item) => ["event", review.title, review.scope, review.status, item.event_type, item.content, item.section_ref, item.severity, item.status_after, item.created_at])
  ];
  return "\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
