import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { researchTopics, researchMethods } from "@studepartment/db/taxonomy";
import { retryAfterSeconds } from "../src/lib/retry-after";
import { effectiveMonthlyPrice, lowestMonthlyPlan, proPlans } from "../src/lib/plans";
import { parseProfileUpdateInput } from "../src/server/validation/profile";
import { loadPublicOpportunityTicker } from "../src/server/opportunities/public-ticker";
import { positionIllustration } from "../src/lib/opportunity-illustration";

test("position art reuses specialty designs and has a neutral fallback", () => {
  const cases = [
    { title: "Cancer Research Fellow", artwork: "oncology" },
    { title: "Postdoc in computational oncology", artwork: "oncology" },
    { title: "Research Associate", topics: ["parasitology", "microbiology"], artwork: "microbiology" },
    { title: "Clinical Research Practitioner", topics: ["clinical-trials"], artwork: "clinical" },
    { title: "Statistical Scientist", artwork: "data" },
    { title: "Research Fellow", topics: ["oncology"], methods: ["machine-learning"], artwork: "oncology" },
    { title: "Research Scientist", methods: ["machine-learning"], artwork: "data" },
    { title: "Research Associate", topics: ["parasitology", "neuroscience"], artwork: "general" },
    { title: "Research Associate", artwork: "general" },
  ];
  for (const { title, topics, methods, artwork } of cases) {
    assert.equal(positionIllustration(title, topics, methods), artwork, title);
  }
  for (const [slug] of researchTopics) {
    const artwork = positionIllustration("Research Associate", [slug]);
    assert.notEqual(artwork, "general", slug);
    assert.match(readFileSync(new URL("../public/images/opportunities/" + artwork + ".svg", import.meta.url), "utf8"), /viewBox=/);
  }
});

test("an empty ticker retains real zero counts and never supplies demo opportunities", async () => {
  const db = { opportunity: { findMany: async () => [], count: async () => 0, aggregate: async () => ({ _max: { lastSeenAt: null } }) } } as unknown as Parameters<typeof loadPublicOpportunityTicker>[0];
  const ticker = await loadPublicOpportunityTicker(db);
  assert.equal(ticker.available, true);
  assert.deepEqual(ticker.positions, []);
  assert.deepEqual(ticker.grants, []);
  assert.deepEqual(ticker.stats, { totalPositions: 0, totalGrants: 0, countries: 0 });
});

test("a real position does not fabricate a grant feed or overwrite zero totals", async () => {
  const row = { id: "test-position", title: "Synthetic nursing research position", countryCode: "IR", deadline: null, deadlinePrecision: "ROLLING", firstSeenAt: new Date(), organization: { name: "Synthetic Medical Unit" } };
  const db = { opportunity: {
    findMany: async ({ where }: { where: { type?: unknown; countryCode?: unknown } }) => {
      if (where.countryCode) return [{ countryCode: "IR" }];
      return where.type === "GRANT" ? [] : [row];
    },
    count: async ({ where }: { where: { type: unknown } }) => where.type === "GRANT" ? 0 : 1,
    aggregate: async () => ({ _max: { lastSeenAt: new Date() } }),
  } } as unknown as Parameters<typeof loadPublicOpportunityTicker>[0];
  const ticker = await loadPublicOpportunityTicker(db);
  assert.equal(ticker.positions[0].id, row.id);
  assert.equal(ticker.positions[0].artwork, "clinical");
  assert.equal(ticker.positions[0].isNew, true, "a listing collected today is flagged as new");
  assert.ok(ticker.lastCollectedAt);
  assert.deepEqual(ticker.grants, []);
  assert.deepEqual(ticker.stats, { totalPositions: 1, totalGrants: 0, countries: 1 });
});

test("ticker listings and counts use recent publication dates and a 30-day deadline limit", async () => {
  const now = new Date("2026-11-21T12:00:00Z");
  const since = new Date("2026-10-22T12:00:00Z");
  const through = new Date("2026-12-21T12:00:00Z");
  const filters: unknown[] = [];
  const db = { opportunity: {
    findMany: async ({ where }: { where: unknown }) => { filters.push(where); return []; },
    count: async ({ where }: { where: unknown }) => { filters.push(where); return 0; },
    aggregate: async () => ({ _max: { lastSeenAt: null } }),
  } } as unknown as Parameters<typeof loadPublicOpportunityTicker>[0];

  await loadPublicOpportunityTicker(db, now);
  assert.equal(filters.length, 5);
  for (const query of filters) {
    const filter = query as { publishedAt: unknown; AND: unknown; OR: unknown };
    assert.deepEqual(filter.publishedAt, { gte: since, lte: now });
    assert.deepEqual(filter.AND, [{ OR: [{ deadline: null }, { deadline: { lte: through } }] }]);
    assert.deepEqual(filter.OR, [
      { status: { in: ["ACTIVE", "STALE"] }, deadline: { gte: now } },
      { status: "ACTIVE", deadline: null, lastSeenAt: { gte: new Date("2026-10-07T12:00:00Z") } },
      { status: { in: ["ACTIVE", "STALE", "EXPIRED"] }, deadline: { gt: new Date("2026-11-20T12:00:00Z"), lt: now } },
      { status: "STALE", deadline: null, lastSeenAt: { gt: new Date("2026-11-20T12:00:00Z") } },
    ]);
  }
});

test("recently expired opportunities stay visible as closed through the public grace period", async () => {
  const now = new Date("2026-12-03T12:00:00Z");
  const recent = new Date("2026-12-02T18:00:00Z");
  const boundary = new Date("2026-12-02T12:00:00Z");
  const row = {
    id: "recently-expired", title: "Doctoral research position", deadline: recent, deadlinePrecision: "EXACT",
    organization: { name: "Research Unit" }, countryCode: "GB", firstSeenAt: now,
  };
  const db = { opportunity: {
    findMany: async ({ where }: { where: { type?: string | object; OR: { status?: { in?: string[] }; deadline?: { gt?: Date; lt?: Date } }[] } }) => {
      if (!where.type || where.type === "GRANT") return [];
      const rule = where.OR.find(entry => entry.status?.in?.includes("EXPIRED"));
      assert.deepEqual(rule?.deadline, { gt: boundary, lt: now });
      return [row];
    },
    count: async ({ where }: { where: { type: unknown } }) => where.type === "GRANT" ? 0 : 1,
    aggregate: async () => ({ _max: { lastSeenAt: now } }),
  } } as unknown as Parameters<typeof loadPublicOpportunityTicker>[0];
  const ticker = await loadPublicOpportunityTicker(db, now);
  assert.equal(ticker.positions[0].closed, true);
  assert.equal(ticker.stats.totalPositions, 1);
});

test("ticker always returns aggregate saves and returns a bookmark only for the current viewer", async () => {
  const now = new Date("2026-11-26T13:00:00Z");
  const row = {
    id: "test-position", title: "Synthetic research role", countryCode: "GB",
    deadline: null, deadlinePrecision: "UNKNOWN", firstSeenAt: now, publishedAt: now,
    organization: { name: "Synthetic Research Group" }, _count: { savedBy: 3 },
  };
  const savedUser = "fixture-saved-user";
  const db = { opportunity: {
    findMany: async ({ where, select }: {
      where: { type?: unknown }; select: { savedBy?: { where: { userId: string } } };
    }) => {
      if (!where.type || where.type === "GRANT") return [];
      const userId = select.savedBy?.where.userId;
      return [{ ...row, ...(userId === savedUser ? { savedBy: [{ userId }] } : {}) }];
    },
    count: async () => 1,
    aggregate: async () => ({ _max: { lastSeenAt: now } }),
  } } as unknown as Parameters<typeof loadPublicOpportunityTicker>[0];

  const [anonymous, bookmarked, other] = await Promise.all([
    loadPublicOpportunityTicker(db, now),
    loadPublicOpportunityTicker(db, now, {}, savedUser),
    loadPublicOpportunityTicker(db, now, {}, "another-fixture-user"),
  ]);
  assert.deepEqual([anonymous, bookmarked, other].map(ticker => ticker.positions[0].saves), [3, 3, 3]);
  assert.deepEqual([anonymous, bookmarked, other].map(ticker => ticker.positions[0].saved), [false, true, false]);
  assert.ok(!JSON.stringify(bookmarked).includes(savedUser));
});

test("Retry-After accepts seconds, dates, vendor header and invalid values", () => {
  const now = Date.parse("2026-10-14T10:00:00Z");
  assert.equal(retryAfterSeconds(new Headers({ "retry-after": "292" }), now), 292);
  assert.equal(retryAfterSeconds(new Headers({ "x-retry-after": "42" }), now), 42);
  assert.equal(retryAfterSeconds(new Headers({ "retry-after": "Wed, 14 Oct 2026 10:01:30 GMT" }), now), 90);
  assert.equal(retryAfterSeconds(new Headers({ "retry-after": "Wed, 14 Oct 2026 09:00:00 GMT" }), now), 0);
  assert.equal(retryAfterSeconds(new Headers({ "retry-after": "invalid" }), now), 60);
  assert.equal(retryAfterSeconds(new Headers({ "retry-after": "-1" }), now), 60);
  assert.equal(retryAfterSeconds(new Headers(), now), 60);
  assert.equal(retryAfterSeconds(new Headers({ "retry-after": "0", "x-retry-after": "42" }), now), 0);
});

test("medical catalog is unique, provisioned by migrations and includes the audited specializations", () => {
  const directory = new URL("../../../packages/db/prisma/migrations/", import.meta.url);
  const sql = readdirSync(directory, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => readFileSync(new URL(entry.name + "/migration.sql", directory), "utf8")).join("\n");
  for (const list of [researchTopics, researchMethods]) {
    assert.equal(new Set(list.map(([slug]) => slug)).size, list.length);
    for (const [slug] of list) assert.ok(sql.includes(`'${slug}'`), `${slug} needs a migration, not only demo seed`);
  }
  for (const slug of ["rare-diseases", "epidemiology", "nursing", "medical-imaging", "mental-health"]) assert.ok(researchTopics.some(([value]) => value === slug));
});

test("unlisted affiliation is saved as a self-reported profile field without a verified organization", () => {
  const result = parseProfileUpdateInput({ organizationId: null, profileDetails: { unlistedInstitution: "Synthetic Tehran Medical Research Unit" } });
  assert.equal(result.organizationId, null);
  assert.equal(result.profileDetails?.unlistedInstitution, "Synthetic Tehran Medical Research Unit");
  assert.throws(() => parseProfileUpdateInput({ profileDetails: { unlistedInstitution: "x".repeat(241) } }));
  assert.throws(() => parseProfileUpdateInput({ profileDetails: { verifiedInstitution: true } }));
});

test("planned billing compares effective cost without changing business prices", () => {
  assert.deepEqual(proPlans.map(effectiveMonthlyPrice), ["$8.00", "$5.00", "$7.50", "$7.50"]);
  assert.equal(lowestMonthlyPlan.id, "quarterly");
  assert.deepEqual(proPlans.map((plan) => plan.amountCents), [800, 1500, 4500, 9000]);
});
