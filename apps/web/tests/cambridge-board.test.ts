import test from "node:test";
import assert from "node:assert/strict";
import { cambridgeListings } from "../src/server/opportunities/sources/cambridge";
function listing(ref:string, title:string, date="2027-01-15") {
  return '<tr><td><a href="/jobs/vacancy-'+ref.toLowerCase()+'">'+title+'</a></td><td>Department of Medicine</td><td></td><td>Research</td><td><time datetime="2026-12-01T00:00:00Z"></time></td><td><time datetime="'+date+'T00:00:00Z"></time></td><td headers="view-field-reference-table-column">'+ref+'</td></tr>';
}
test("Cambridge keeps keys across its change of platform and checks the actual closing date",()=>{
  const rows = cambridgeListings(listing("RC51518","Funded PhD studentship")+listing("AA52013","Research Assistant in Biochemistry")+listing("AA52014","PhD Administrator")+listing("AA52015","Research Assistant in Virology","2026-12-23"),"2026-12-28");
  assert.equal(rows.length,2);
  assert.equal(rows[0].sourceRecordId,"https://www.jobs.cam.ac.uk/job/57580/");
  assert.equal(rows[0].type,"PHD_SCHOLARSHIP");
  assert.equal(rows[0].deadline,"2027-01-15");
  assert.equal(rows[1].sourceRecordId,"AA52013");
  assert.throws(()=>cambridgeListings("<html></html>","2026-12-28"));
});
