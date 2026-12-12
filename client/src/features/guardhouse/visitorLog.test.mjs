import test from "node:test";
import assert from "node:assert/strict";
import { csvCell, recordedViaLabel, visitorCsv } from "./visitorLog.js";
import { ilikeAny } from "../../lib/search.js";

test("visitor text cannot become a spreadsheet formula", () => {
  assert.equal(csvCell('=HYPERLINK("http://x")'), `"'=HYPERLINK(""http://x"")"`);
  for (const start of ["+", "-", "@", "\t"]) assert.ok(csvCell(`${start}1`).includes(`'${start}`));
  assert.equal(csvCell("Juan, Jr."), '"Juan, Jr."');
  assert.equal(csvCell(null), "");
  assert.equal(visitorCsv([]).split("\n").length, 1);
});

test("search text cannot add filter conditions", () => {
  assert.equal(ilikeAny(["unit_number"], "x),id.not.is.null,(y"), 'unit_number.ilike."*x  id.not.is.null  y*"');
  assert.equal(ilikeAny(["unit_number"], ' ,() "%'), null);
});

test("recordedViaLabel formats guard-manual and qr-self-checkin", () => {
  assert.equal(recordedViaLabel("guard-manual"), "Manual (guard)");
  assert.equal(recordedViaLabel("qr-self-checkin"), "QR self check-in");
  assert.equal(recordedViaLabel(null), "—");
});
