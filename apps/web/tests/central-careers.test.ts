import test from "node:test";
import assert from "node:assert/strict";
import { centralSinicaRecords, pacificResearchCareerSources } from "../src/server/opportunities/sources/pacific-research-careers";

const now = new Date("2026-12-29T04:00:00Z");
function listing(id:string, unit:string, role:string, deadline="2027-01-30") {
  return '<div class="recruiting"><a href="/en/recruitment_content/53/'+id+'">'+role+'</a><div class="h4">Division of Life Sciences-'+unit+'</div><div class="h5">Cell biology</div>Apply by：'+deadline+'</div>';
}
const job=listing("12282","Institute of Biological Chemistry","Post-doctoral Fellow or Research Assistant");
test("a dual-level vacancy is a single position, and is not a degree scholarship",()=>{
 const rows=centralSinicaRecords(job+
    listing("1","Institute of Molecular Biology","Postdoctoral Fellow")+
    listing("2","Institute of Physics","Research Assistant in quantum optics")+
    listing("3","Genomics Research Center","Research Assistant","2026-11-30")+
    listing("4","Genomics Research Center","Administrative Officer"),now);
 assert.equal(rows.length,1);
 assert.equal(rows[0].sourceRecordId,"12282");
 assert.equal(rows[0].countryCode,"TW");
 assert.equal(rows[0].type,"POSTDOC");
 assert.equal(rows[0].deadline,"2027-01-30");
});
test("central Taiwan listings follow pagination, deduplicate IDs and honour robots",async()=>{
 const connector=pacificResearchCareerSources.find(x=>x.id==="academia-sinica-central")!;
 let count=0;
 const rows=await connector.collect({now,env:process.env,log:()=>{},fetch:async(url)=>{
    count++;
    if(url.endsWith("robots.txt"))return new Response("User-agent: *\nAllow: /");
    if(url.includes("pagenumber=2"))return new Response(job+listing("4","Genomics Research Center","研究助理"));
    return new Response(job+'<a href="/en/recruitment/53?pagenumber=2&pagesize=12">2</a>');
 }});
 assert.equal(count,3);
 assert.deepEqual(rows.map(x=>x.sourceRecordId),["12282","4"]);
 await assert.rejects(connector.collect({now,env:process.env,log:()=>{},fetch:async()=>new Response("User-agent: *\nDisallow: /en/recruitment")}));
});
