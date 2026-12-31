import assert from "node:assert/strict";
import { test } from "node:test";
import { cancerGrants, dementiaGrants } from "../src/server/opportunities/sources/foundation-calendars";
import { specialtyRounds } from "../src/server/opportunities/sources/specialty-rounds";
import { academicRounds } from "../src/server/opportunities/sources/academic-rounds";

const now = new Date("2026-12-31T12:30:00Z");
const kwf = (close:string) => `<h3 class="content-block__title">Cancer care</h3>
<table><tr><td>Call number:</td><td>2027-EQUATOR</td></tr>
<tr><td>Opening pre-proposals:</td><td>15 September 2026</td></tr>
<tr><td>Closure pre-proposals:</td><td>${close}</td></tr>
<tr><td>Closure full proposals:</td><td>10 May 2027</td></tr></table>
<a href="/en/forresearchers/funding/equator">More</a>`;
test("KWF only accepts first-stage calls and same-site links",()=>{
  const valid=kwf("6 April 2027 (12.00 noon)");
  assert.equal(cancerGrants(valid+valid,now).length,1);
  assert.equal(cancerGrants(valid,now)[0].deadline,"2027-04-06");
  assert.equal(cancerGrants(kwf("7 November 2026"),now).length,0);
  assert.throws(()=>cancerGrants(valid.replace('/en/','https://invalid.example/en/'),now));
  assert.throws(()=>cancerGrants("Maintenance",now));
});
test("Dementia research advances to the next LOI date on the same record",()=>{
  const table='<tr><td><a href="/research/for_researchers/grants/types-of-grants/bfdn">Bridge</a></td><td>Scope</td><td>Letter of Intent due: Jan. 29, 2027; April 30, 2027 Full application due: June 30, 2027</td></tr>';
  const r=dementiaGrants(table,now)[0],s=dementiaGrants(table,new Date("2027-01-30"))[0];
  assert.equal(r.sourceRecordId,s.sourceRecordId);
  assert.equal(r.deadline,"2027-01-29");
  assert.equal(s.deadline,"2027-04-30");
  assert.deepEqual(dementiaGrants(table,new Date("2027-05-01")),[]);
  assert.throws(()=>dementiaGrants("Service unavailable",now));
});
test("Specialty rounds have independent identities and valid publisher deadlines",()=>{
  const all=[...academicRounds,...specialtyRounds];
  assert.equal(new Set(all.map(x=>x.sourceRecordId)).size,all.length);
  assert.equal(new Set(all.map(x=>x.sourceUrl+" "+x.title)).size,all.length);
  for(const x of specialtyRounds) {
    assert.ok(x.sourceRecordId.length<=128 && x.sourceUrl.startsWith("https://"));
    assert.ok(Number.isFinite(Date.parse(x.deadline)));
    if(x.awardMin) assert.ok(x.awardMax!>=x.awardMin && x.awardCurrency);
  }
});
