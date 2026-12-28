import test from "node:test";
import assert from "node:assert/strict";
import { researchTopics } from "@studepartment/db/taxonomy";
import { opportunitySubjects } from "../src/lib/opportunity-filters";
import { snapshotPolicy } from "../src/server/opportunities/sources/sync";
import { classifyPositionTitle, topicSlugsFor } from "../src/server/opportunities/sources/classify";
import { baselResearchRecords } from "../src/server/opportunities/sources/extended-research-careers";
import { ritsumeikanScholarships } from "../src/server/opportunities/sources/ritsumeikan-scholarship";
import { UNIVERSITY_AWARDS } from "../src/server/opportunities/sources/university-degree-funding";
import { toProgrammeRecords } from "../src/server/opportunities/sources/programme-registry";
import { findInstitutionMark } from "../src/lib/institution-mark";

import { verifiedCancerFundingSource } from "../src/server/opportunities/sources/verified-cancer-funding";

const now = new Date("2026-12-28T12:00:00Z");
test("AACR lists the required first step, US training conditions and fixed award totals", async () => {
  let partial = false;
  const rows = await verifiedCancerFundingSource.collect({
    now, env: process.env, log: () => {}, markPartial: () => { partial = true; },
    fetch: async url => new Response(String(url).endsWith("robots.txt") ? "" :
      "February 3, 2027 February 10, 2027 January 12, 2027 Januar 2027 5 February 2027 " +
      "The first proposal may be submitted at any time. Proposals may be submitted at any time. Rolling submissions."),
  });
  const first = rows.find(row => row.sourceRecordId === "aacr-rising-innovator-2027");
  const training = rows.find(row => row.sourceRecordId === "aacr-astrazeneca-start-2027");
  assert.equal(first?.deadline, "2027-02-03T13:00:00-05:00");
  assert.equal(first?.metadata?.awardMin, 700000);
  assert.equal(first?.metadata?.awardMax, 700000);
  assert.equal(training?.metadata?.awardMax, 255000);
  assert.equal(training?.countryCode, "US");
  assert.deepEqual(training?.eligibleCareerStages, ["postdoc"]);
  // The fixture omits the EMBO deadline. Preserve other listings without treating this as a full scan.
  assert.equal(partial, true);
  assert.ok(!rows.some(row => row.sourceRecordId === "embo-postdoctoral"));
});
const before = { startedAt: "2026-12-28T10:00:00Z", status: "ok" as const };
const board = { completeSnapshot: true };
test("absence requires reliable successive inventories and at least three days", () => {
  for (const [count, partial] of [[0, false], [4, false], [8, true]] as const) {
    const policy = snapshotPolicy(board, before, now, count, 10, partial);
    assert.ok(policy.suspect);
    assert.equal(policy.completeSnapshot, false);
  }
  for (const status of ["failed","partial"] as const) {
    assert.equal(snapshotPolicy(board, { ...before, status }, now, 10, 10, false).completeSnapshot, false);
  }
  assert.equal(snapshotPolicy(board, undefined, now, 10, 10, false).completeSnapshot, false);
  assert.equal(snapshotPolicy({completeSnapshot:false}, before, now, 10, 10, false).completeSnapshot, false);
  const good = snapshotPolicy(board, before, now, 8, 10, false);
  assert.equal(good.completeSnapshot, true);
  assert.equal(good.staleBefore.toISOString(), "2026-12-25T12:00:00.000Z");
  const old = { ...before, startedAt: "2026-12-18T10:00:00.000Z" };
  assert.equal(snapshotPolicy(board, old, now, 9, 10, false).staleBefore.toISOString(), old.startedAt);
});

test("subject groups expose each persisted topic once and retain multi-disciplinary matches", () => {
  const keys = opportunitySubjects.map(([slug]) => slug);
  assert.equal(keys.length, new Set(keys).size);
  assert.deepEqual(new Set(keys), new Set([...researchTopics.map(([slug]) => slug), "machine-learning"]));
  for (const [label, slug] of [["Legal medicine", "forensic-medicine"], ["Rechtsmedizin", "forensic-medicine"],
    ["Forensic pathologist", "forensic-medicine"], ["Biomanufacturing", "biotechnology"],
    ["Biomedical engineering", "biomedical-engineering"], ["Proteomics", "biochemistry"]]) {
    assert.ok(topicSlugsFor(label).includes(slug), label);
  }
  assert.ok(!topicSlugsFor("Cancer proteomics. We teach graduate courses in pathology, oncology, and forensic medicine for medical students.").includes("forensic-medicine"));
  const combined = topicSlugsFor("Protein engineering and tissue engineering");
  assert.ok(combined.includes("biochemistry") && combined.includes("biotechnology") && combined.includes("biomedical-engineering"));
  assert.equal(classifyPositionTitle("Director of Postdoctoral Affairs"), null);
  assert.equal(classifyPositionTitle("Research Assistant, Digital Forensics"), null);
  assert.equal(classifyPositionTitle("Postdoctoral Scientist in Biotechnology"), "POSTDOC");
});

test("Basel listings survive markup changes without inventing dates or reopening a closed Japanese intake", () => {
  const page = 'Stellenmarkt der Universität Basel <div class="job job-3 ui grid"><a class="job-title" href="https://jobs.unibas.ch/offene-stellen/postdoc/12345678-1234-1234-1234-123456789012"><span class="job-title-text">Postdoctoral position in Biochemistry</span></a></main>';
  const items = baselResearchRecords(page, now);
  assert.equal(items.length, 1);
  assert.ok(!items[0].publishedAt);
  assert.throws(() => baselResearchRecords("Unavailable", now));
  assert.deepEqual(ritsumeikanScholarships('<li>GRADUATE SCHOOL OF LIFE SCIENCES September 2027 Enrollment Application Period: closed <a href="/admissions-e/file/RU_LifeSci_MEXTUniRecAppGuidelines.pdf">PDF</a></li>', now), []);
});

test("award keys are distinct by degree, with a mark for each newly verified provider", () => {
  const rows = UNIVERSITY_AWARDS.flatMap(toProgrammeRecords);
  assert.equal(new Set(rows.map(r => r.sourceRecordId)).size, rows.length);
  for (const r of rows) {
    // Older, currently inaccessible page without a verified institutional asset.
    if (r.sourceRecordId === "einstein-gottesman-md-tuition:MD_SCHOLARSHIP") continue;
    assert.ok(findInstitutionMark(r.organization.name, r.organization.website), r.organization.name);
    if (r.sourceRecordId.startsWith("mdphd-")) assert.equal(r.type,"PHD_SCHOLARSHIP");
  }
});
