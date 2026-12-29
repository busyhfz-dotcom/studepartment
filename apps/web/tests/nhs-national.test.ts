import assert from "node:assert/strict";
import test from "node:test";
import { nhsJobsSource } from "../src/server/opportunities/sources/nhs-jobs";

function advert(id: number, title = "Clinical Research Fellow") {
  return "<vacancyDetails><id>"+id+"</id><title>"+title+"</title><description>Clinical research</description><employer>Test NHS Trust</employer><url>https://www.jobs.nhs.uk/candidate/jobadvert/"+id+"</url><closeDate>2030-01-01</closeDate></vacancyDetails>";
}
function scan(pages: string[], count: number) {
  let partial = false, calls = 0;
  return nhsJobsSource.collect({
    env: process.env, now: new Date("2026-12-29"), log: () => {}, markPartial: () => { partial = true; },
    fetch: async url => {
      const params = new URL(url).searchParams;
      assert.equal(params.has("keyword"), false);
      assert.equal(params.get("limit"), "100");
      assert.equal(params.get("page"), String(++calls));
      return new Response("<nhsJobs>"+pages[calls-1]+"<totalResults>"+count+"</totalResults><totalPages>"+pages.length+"</totalPages></nhsJobs>");
    },
  }).then(rows => ({ calls, partial, rows }));
}
const page = (n: number) => Array.from({length: 100}, (_, i) => advert(n*100+i+1,"Staff Nurse")).join("");
test("NHS processes all employers beyond the old 12 page ceiling and filters unrelated jobs", async () => {
  const result = await scan([...Array.from({ length: 12 }, (_, i) => page(i)), advert(1201)], 1201);
  assert.equal(result.calls, 13);
  assert.equal(result.partial, false);
  assert.deepEqual(result.rows.map(row => row.sourceRecordId), ["1201"]);
  assert.equal(nhsJobsSource.completeSnapshot, false);
});
test("NHS detects repeated or shifting pages, retaining each vacancy once", async () => {
  const result = await scan([advert(1),advert(1),advert(2)], 3);
  assert.equal(result.calls, 2);
  assert.equal(result.partial, true);
  assert.equal(result.rows.length, 1);
  await assert.rejects(() => scan([""],0), /Empty NHS/);
});
