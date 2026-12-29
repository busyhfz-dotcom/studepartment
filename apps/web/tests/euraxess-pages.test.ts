import assert from "node:assert/strict";
import test from "node:test";
import { euraxessSource } from "../src/server/opportunities/sources/euraxess";

function scan(last: number, hour: number, denied = false) {
  const calls: number[] = [];
  let partial = false;
  return euraxessSource.collect({
    now: new Date(Date.UTC(2026, 11, 29, hour)), env: process.env, log: () => {},
    markPartial() { partial = true; },
    fetch: async url => {
      if (url.endsWith("/robots.txt")) return new Response("User-agent: *\nAllow: /");
      const n = Number(new URL(url).searchParams.get("page"));
      calls.push(n);
      if (denied && n) return new Response(null, {status:403});
      const card = '<article class="ecl-content-item"><h3><a href="/jobs/'+(n===1?10:10+n)+'">Postdoctoral researcher in cancer biology</a></h3><li class="ecl-content-block__primary-meta-item">Example University</li><p>Posted on: 20 December 2026</p><p>Application Deadline: 30 January 2027 - 12:00 (UTC)</p></article>';
      return new Response(card+'<a href="?page='+last+'">Last</a>');
    }
  }).then(rows => ({ calls, partial, rows }));
}
test("EURAXESS reads subsequent pages, deduplicates and preserves the front page on a refusal", async () => {
  const small = await scan(2, 0);
  assert.deepEqual(small.calls, [0,1,2]);
  assert.equal(small.partial, false);
  assert.equal(small.rows.length, 2);
  const blocked = await scan(30, 0, true);
  assert.equal(blocked.partial, true);
  assert.deepEqual(blocked.calls,[0,1]);
  assert.equal(blocked.rows.length, 1);
});
test("EURAXESS limits traffic and rotates older pages", async () => {
  const a = await scan(20,0), b = await scan(20,1), c = await scan(20,2);
  assert.ok(a.partial && b.partial && c.partial);
  assert.ok([a,b,c].every(x => x.calls.length <= 9));
  assert.equal(new Set([...a.calls,...b.calls,...c.calls]).size, 21);
});
