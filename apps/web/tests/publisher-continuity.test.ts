import {test} from "node:test";
import assert from "node:assert/strict";
import {daadDoctoralSource,daadScholarshipsSource} from "../src/server/opportunities/sources/scholarships";
import {euraxessSource} from "../src/server/opportunities/sources/euraxess";
import {academicRounds} from "../src/server/opportunities/sources/academic-rounds";
import {europeanProgrammeSource,koselleckSource} from "../src/server/opportunities/sources/research-programmes";

const context = {now:new Date('2026-12-31T00:00:00Z'),env:process.env,log:()=>{}};
test("DAAD interim HTML cannot look like a successful empty feed",async()=>{
  for(const connector of [daadDoctoralSource,daadScholarshipsSource]){
    let partial=false;
    const rows=await connector.collect({...context,fetch:async()=>new Response('<html><link href="https://www.daad-interim.de/"></html>'),markPartial:()=>{partial=true}});
    assert.ok(partial);
    assert.deepEqual(rows,[]);
  }
  await assert.rejects(daadDoctoralSource.collect({...context,fetch:async()=>new Response('<html>unknown</html>')}),/RSS/);
});
test("EURAXESS restriction reads only robots and returns unexpired verified IDs",async()=>{
  let partial=false;
  const calls:string[]=[];
  const fetch=async(url:string)=>{calls.push(url);return new Response("User-agent: *\nAllow: /jobs\nDisallow: /jobs/*")};
  const rows=await euraxessSource.collect({...context,fetch,markPartial:()=>{partial=true}});
  assert.deepEqual(calls,["https://euraxess.ec.europa.eu/robots.txt"]);
  assert.ok(partial && rows.length>0);
  assert.equal(new Set(rows.map(r=>r.sourceRecordId)).size,rows.length);
  assert.ok(rows.every(r=>r.sourceUrl.endsWith("/jobs/"+r.sourceRecordId)&&Date.parse(r.deadline!)>context.now.getTime()));
  assert.deepEqual(await euraxessSource.collect({...context,fetch,now:new Date("2028-01-01")}),[]);
});
test("unrecognised award pages cannot produce grants",async()=>{
  for (const c of [europeanProgrammeSource,koselleckSource]){
    let partial=false;
    const rows=await c.collect({...context,fetch:async url=>new Response(url.endsWith("robots.txt")?"":'<a href="/not-a-programme">Home</a>'),markPartial:()=>{partial=true}});
    assert.ok(partial && rows.length===0);
  }
});
test("academic rounds have ordered amounts, windows and distinct references",()=>{
  assert.equal(new Set(academicRounds.map(r=>r.sourceRecordId)).size,academicRounds.length);
  for(const r of academicRounds){
    assert.equal(new URL(r.sourceUrl).protocol,"https:");
    assert.ok(Number.isFinite(Date.parse(r.deadline)));
    if(r.opens)assert.ok(Date.parse(r.opens)<Date.parse(r.deadline));
    if(r.awardMin)assert.ok(r.awardMax!>=r.awardMin && r.awardCurrency);
  }
});
