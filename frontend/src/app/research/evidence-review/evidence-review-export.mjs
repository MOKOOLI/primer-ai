const CSV_COLUMNS = [
  "record_type", "identifier", "provider", "retrieved_at", "score_percent",
  "check_field", "check_present", "check_weight", "review_flag", "severity", "source_url"
];

function safeCell(value) {
  const raw = value == null ? "" : String(value);
  const guarded = /^[\s]*[=+@\-]/.test(raw) ? "'" + raw : raw;
  return '"' + guarded.replaceAll('"', '""') + '"';
}

function csvLine(values) {
  return values.map(safeCell).join(",");
}

export function buildEvidenceCsv(report) {
  const result = report?.assessment ?? {};
  const base = {
    record_type: report?.record_type ?? "",
    identifier: report?.identifier ?? "",
    provider: result.provider ?? "",
    retrieved_at: result.retrieved_at ?? "",
    source_url: result.source_url ?? ""
  };
  const rows = [];
  const checks = result.assessment?.checks ?? [];
  const flags = result.review_flags ?? [];

  if (Array.isArray(result.items) && result.items.length) {
    for (const item of result.items) {
      const itemFlags = Array.isArray(item.review_flags) ? item.review_flags : [];
      const itemBase = {
        ...base,
        identifier: item.molecule_chembl_id ?? base.identifier,
        score_percent: item.assessment?.score ?? "",
        source_url: item.source_url ?? base.source_url
      };
      if (itemFlags.length) {
        for (const flag of itemFlags) rows.push({ ...itemBase, review_flag: flag.code, severity: flag.severity });
      } else {
        rows.push(itemBase);
      }
    }
  } else if (checks.length) {
    for (const check of checks) {
      rows.push({
        ...base,
        score_percent: result.assessment?.score ?? "",
        check_field: check.field,
        check_present: check.present,
        check_weight: check.weight
      });
    }
  }

  if (!rows.length) rows.push({ ...base, score_percent: result.assessment?.score ?? "" });
  for (const flag of flags) {
    rows.push({ ...base, score_percent: result.assessment?.score ?? "",
      review_flag: flag.code, severity: flag.severity });
  }

  return "\uFEFF" + [csvLine(CSV_COLUMNS), ...rows.map(row => csvLine(CSV_COLUMNS.map(key => row[key] ?? "")))].join("\r\n");
}

export function buildEvidenceJson(report) {
  return JSON.stringify(report, null, 2);
}

export function evidenceExportFilename(identifier, extension) {
  const safeId = String(identifier ?? "record").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "_").slice(0, 32) || "record";
  const safeExtension = extension === "csv" ? "csv" : "json";
  return `bioaiflow-evidence-review-${safeId}.${safeExtension}`;
}
