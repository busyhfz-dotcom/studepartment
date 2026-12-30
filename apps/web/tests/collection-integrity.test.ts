import { test } from "node:test";
import assert from "node:assert/strict";
import { INSTITUTION_FEEDS, toInstitutionFeedRecord } from "../src/server/opportunities/sources/institution-feeds";
import { createPublicOpportunityCache, invalidatePublicOpportunityCaches } from "../src/server/opportunities/public-cache";

test("Nottingham vacancy identity follows the publisher reference across slash variants", () => {
  const feed = INSTITUTION_FEEDS.find(f => f.id === "nottingham")!;
  function parse(link: string) {
    return toInstitutionFeedRecord({
      guid: link, link, title: "Postdoctoral Research Fellow in Oncology", content: "", description: "Biomedical research",
      categories: [], creator: "", publishedAt: null,
    }, feed, new Date("2026-12-30"));
  }
  const link = "https://jobs.nottingham.ac.uk/rss/click.aspx?ref=MED2057";
  const a = parse(link);
  assert.equal(a?.sourceRecordId, link);
  assert.deepEqual(parse(link.replace("/rss", "//rss")), a);
  assert.notEqual(parse(link + "1")?.sourceRecordId, a?.sourceRecordId);
  const external = link.replace("jobs.nottingham.ac.uk/", "example.org//");
  assert.equal(parse(external)?.sourceRecordId, external);
});

test("successful imports refresh all public views without allowing a stale read to win", async () => {
  const first = createPublicOpportunityCache<number>(2);
  const ticker = createPublicOpportunityCache<number>(2);
  let resolve!: (value: number) => void;
  const old = first("all", () => new Promise<number>(done => { resolve = done; }));
  assert.equal(await ticker("all", async () => 1), 1);
  assert.equal(await ticker("all", async () => 9), 1);
  invalidatePublicOpportunityCaches();
  assert.equal(await first("all", async () => 2), 2);
  assert.equal(await ticker("all", async () => 2), 2);
  resolve(1);
  assert.equal(await old, 1);
  assert.equal(await first("all", async () => 3), 2);
});
