import assert from "node:assert/strict";
import test from "node:test";

import { escapeCsvCell, serializeCsv } from "./order-csv.mjs";

test("CSV cells are quoted and embedded quotes are escaped", () => {
  assert.equal(escapeCsvCell('a,"b"'), '"a,""b"""');
});

test("CSV formula markers are neutralized", () => {
  for (const value of ["=1+1", "+SUM(A1:A2)", "-2+3", "@cmd", "  =HYPERLINK(\"x\")"]) {
    assert.ok(escapeCsvCell(value).startsWith('"\''));
  }
});

test("CSV serialization preserves Persian text and row order", () => {
  const csv = serializeCsv(
    [{ label: "نام", value: (row) => row.name }, { label: "شرح", value: (row) => row.note }],
    [{ name: "پژوهشگر", note: "گزارش علمی" }, { name: "دوم", note: "نمونه" }],
  );
  assert.equal(csv, '"نام","شرح"\r\n"پژوهشگر","گزارش علمی"\r\n"دوم","نمونه"');
});
