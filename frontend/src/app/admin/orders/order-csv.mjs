export function escapeCsvCell(value) {
  const raw = String(value ?? "");
  // Spreadsheet applications may execute cells beginning with formula markers.
  const safe = /^[\t\r ]*[=+\-@]/.test(raw) ? "'" + raw : raw;
  return '"' + safe.replace(/"/g, '""') + '"';
}

export function serializeCsv(columns, rows) {
  const header = columns.map((column) => escapeCsvCell(column.label)).join(",");
  const body = rows.map((row) =>
    columns.map((column) => escapeCsvCell(column.value(row))).join(",")
  );
  return [header, ...body].join("\r\n");
}
