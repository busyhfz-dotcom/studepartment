import { test } from "node:test";
import assert from "node:assert/strict";
import { internationalRoundSources } from "../src/server/opportunities/sources/international-rounds";
import { GREENHOUSE_BOARDS, toGreenhouseRecord } from "../src/server/opportunities/sources/greenhouse";

async function rows(date: string) {
  return (await Promise.all(internationalRoundSources.map(source => source.collect({
    now: new Date(date), log: () => {}, env: process.env, fetch: async () => { throw Error("offline test"); },
  })))).flat();
}

test("international notices maintain stable identities, tracks, deadlines and limits", async () => {
  const all = await rows("2026-12-30T00:00:00Z");
  assert.equal(new Set(all.map(x => x.sourceRecordId)).size, all.length);
  // Official catalogues can list separate degree programmes on the same page.
  assert.equal(new Set(all.map(x => [x.type, x.sourceUrl, x.title].join("|"))).size, all.length);
  assert.equal(all.filter(x => x.title.includes("Malkin")).length, 1);
  assert.equal(all.filter(x => x.title.includes("TaiwanICDF")).length, 5);
  assert.equal(all.filter(x => x.title.includes("SJTU")).length, 4);
  assert.equal(new Set(all.map(x => x.countryCode)).size, 19);
  assert.ok(all.every(x => x.sourceUrl.startsWith("https://") && x.metadata?.sourceVerification === "editorial"));
  assert.deepEqual(all.filter(x => x.organization.name === "Fujian Medical University").map(x => x.type).sort(), ["MASTERS_SCHOLARSHIP", "PHD_SCHOLARSHIP"]);
  const grant = (await rows("2027-02-01T08:59:59Z")).find(x => x.sourceRecordId === "nmrc-cs-irg-jan-2027");
  assert.equal(grant?.metadata?.awardMax, 2028000);
  assert.ok(!(await rows("2027-02-01T09:00:01Z")).some(x => x.sourceRecordId === grant?.sourceRecordId));
  assert.equal((await rows("2028-01-01")).length, 0);
});

test("employer country does not override the advertised research site", () => {
  assert.equal(new Set(GREENHOUSE_BOARDS.map(b => b.token)).size, GREENHOUSE_BOARDS.length);
  const board = GREENHOUSE_BOARDS.find(b => b.token === "headlandsresearch")!;
  const job = (name: string) => toGreenhouseRecord({id: 123, absolute_url: "https://job-boards.greenhouse.io/headlandsresearch/jobs/123", title: "Clinical Research Coordinator", location: {name}}, board);
  assert.equal(job("Richmond, British Columbia")?.countryCode, "CA");
  assert.equal(job("Maidenhead")?.countryCode, "GB");
  assert.equal(job("Brisbane, California")?.countryCode, "US");
  assert.equal(toGreenhouseRecord({ id: 123, absolute_url: "https://job-boards.greenhouse.io/headlandsresearch/jobs/123", title: "Associate Director, Clinical Trial Budget Planning" }, board), null);
});
