import test from "node:test";
import assert from "node:assert/strict";
import { buildPeerReviewCsv, buildPeerReviewMarkdown } from "./peer-review-export.mjs";

const review = {
  id: "r-1",
  title: "Methods review",
  scope: "Review the methods section",
  status: "revision_required",
  created_at: "2026-12-21T10:00:00Z",
  updated_at: "2026-12-21T11:00:00Z"
};
const events = [
  { id: "e-1", event_type: "reviewer_comment", content: 'Clarify the "primary endpoint".\nInclude rationale.', section_ref: "Methods / Outcomes", severity: "high", status_after: "open", created_at: "2026-12-21T10:10:00Z" },
  { id: "e-2", event_type: "author_response", content: "We clarified the endpoint.", section_ref: "", severity: "", status_after: "responded", created_at: "2026-12-21T10:30:00Z" }
];

test("Markdown export preserves review metadata and every event without inventing pairings", () => {
  const output = buildPeerReviewMarkdown(review, events);
  assert.match(output, /# Peer review report: Methods review/);
  assert.match(output, /revision_required/);
  assert.match(output, /Clarify the "primary endpoint"/);
  assert.match(output, /We clarified the endpoint/);
  assert.match(output, /Methods \/ Outcomes/);
});

test("CSV export quotes commas, quotes and multiline content and includes UTF-8 BOM", () => {
  const output = buildPeerReviewCsv(review, events);
  assert.ok(output.startsWith("\uFEFF"));
  assert.match(output, /"Clarify the ""primary endpoint""\.\nInclude rationale\."/);
  assert.match(output, /"Methods \/ Outcomes"/);
  assert.equal(output.split("\r\n").length, 5);
});

test("Persian Markdown labels and empty history are supported", () => {
  const output = buildPeerReviewMarkdown(review, [], "fa");
  assert.match(output, /گزارش بازبینی علمی/);
  assert.match(output, /رویدادی ثبت نشده است/);
});

test("CSV export neutralizes spreadsheet formula prefixes", () => {
  const malicious = [{ ...events[0], content: "=HYPERLINK(\"https://example.invalid\",\"open\")" }];
  const output = buildPeerReviewCsv(review, malicious);
  assert.match(output, /"'=HYPERLINK\(/);
});
