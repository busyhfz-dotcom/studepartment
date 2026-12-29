import test from "node:test";
import assert from "node:assert/strict";
import { milanJob, researchOffer, europeanLabSources } from "../src/server/opportunities/sources/european-labs";

const now = new Date("2026-12-28T11:00:00Z");
const posting = {country_code:"NL", id:101, careers_url:"https://lumc11.recruitee.com/o/research",
  title:"Promovendus MRI", translations:{en:{title:"D.27.PV.JH.12 PhD Candidate Quantitative MRI"}},
  published_at:"2026-12-28 06:51:26 UTC", close_at:"2027-01-05 22:59:59 UTC", status:"published"};
test("Leiden uses one identifier across languages and preserves the UTC closing instant",()=>{
  const row=researchOffer("lumc11",posting,now);
  assert.equal(row?.type,"PHD");
  assert.equal(row?.sourceRecordId,"101");
  assert.equal(row?.title,"PhD Candidate Quantitative MRI");
  assert.equal(row?.deadline,"2027-01-05T22:59:59.000Z");
  assert.equal(researchOffer("lumc11",posting,new Date("2027-01-05T23:00:00Z")),null);
  assert.equal(researchOffer("lumc11",{...posting,country_code:"BE"},now),null);
  assert.equal(researchOffer("lumc11",{...posting,status:"draft"},now),null);
  assert.throws(()=>researchOffer("lumc11",{...posting,careers_url:"https://example.com/o/elsewhere"},now));
});
test("UTC extracts the application window separately from the contract",()=>{
  const row=researchOffer("utc",{...posting,country_code:"FR",close_at:null,
    careers_url:"https://utc.recruitee.com/o/example",
    translations:{en:{title:"Researcher in immunodiagnostics",
      description:"<p>Application dates</p> From 14/12/2026 to 14/01/2027. End of contract 20/11/2028"}}},now);
  assert.equal(row?.deadline,"2027-01-14");
});
test("Milan uses the closing date, excludes programme administrators and past vacancies",()=>{
  const input="<title>AI Scientist Job Details | Human Technopole</title><p>Application closing date: 29.12.2026</p><p>Planned start date: 11.01.2027</p>";
  const check=(s:string)=>milanJob(s,"https://careers.humantechnopole.it/job/sample/12/","12",now);
  assert.equal(check(input)?.deadline,"2026-12-29");
  assert.equal(check(input.replace("29.12.2026","January 2nd, 2027"))?.deadline,"2027-01-02");
  assert.equal(check(input.replace("29.12.2026","27.12.2026")),null);
  assert.equal(check(input.replace("AI Scientist","PhD Programme Operations Associate")),null);
});
test("Milan only follows same-site job redirects allowed by the publisher",async()=>{
  const seen:string[]=[];
  let partial=false;
  const rows=await europeanLabSources[0].collect({now,env:process.env,log:()=>{},markPartial:()=>{partial=true},fetch:async(url)=>{
    seen.push(url);
    if(url.endsWith("robots.txt"))return new Response("User-agent: *\nDisallow: /job/restricted/");
    if(url.endsWith(".xml"))return new Response('<urlset><loc>https://careers.humantechnopole.it/job/Milano-Postdoc/1/</loc><loc>https://careers.humantechnopole.it/job/Milano-Postdoc/2/</loc></urlset>');
    return Response.redirect(url.endsWith("1/")?"https://example.net/job/other":"https://careers.humantechnopole.it/job/restricted/12/");
  }});
  assert.equal(rows.length,0);
  assert.equal(partial,true);
  assert.equal(seen.length,4);
});
