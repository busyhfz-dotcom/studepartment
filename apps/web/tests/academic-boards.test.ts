import test from "node:test";
import assert from "node:assert/strict";
import { academicCards, academicBoardSources } from "../src/server/opportunities/sources/academic-boards";
import { toGreenhouseRecord } from "../src/server/opportunities/sources/greenhouse";
import { findInstitutionMark } from "../src/lib/institution-mark";
test("the parent board excludes subsidiary reposts and ambiguous cities",()=>{
  const board = { token:"flagshippioneeringinc", name:"Flagship Pioneering portfolio", website:"https://www.flagshippioneering.com", countryCode:"US", employerType:"COMPANY" as const, featuredOnly:true };
  const job = {id:123,title:"Research Associate in Cell Biology",location:{name:"Cambridge, MA USA"},content:"Cancer research",absolute_url:"https://boards.greenhouse.io/flagshippioneeringinc/jobs/123"};
  assert.equal(toGreenhouseRecord(job,board)?.countryCode,"US");
  assert.equal(toGreenhouseRecord({...job,location:{name:"Cambridge"}},board),null);
  for(const name of ["Serif Biomedicines","Terrana Biosciences","Generate Biomedicines"]) {
    assert.equal(toGreenhouseRecord({...job,content:name+" seeks a cancer scientist"},board),null);
  }
  assert.ok(findInstitutionMark("Helmholtz Association of German Research Centres"));
});

test("one posting on phone and desktop is a single job, and an empty portal fails closed", () => {
  const title = "Doctoral Researcher in Cancer Genomics";
  const pair = '<a class="jobTitle-link" href="/job/Research/123/">' + title + '</a>';
  const cards = academicCards("helsinki", pair + pair + '<a href="https://elsewhere.test/job/Research/12/">Other</a>');
  assert.equal(cards.length, 1);
  assert.equal(cards[0].id, "123");
  assert.throws(() => academicCards("dkfz", "<title>Unavailable</title>"));
});
test("preserve a valid posting and flag an incomplete scan if one job detail fails", async () => {
  let partial = false;
  const source = academicBoardSources.find(board => board.id === "academic-board-ghent")!;
  const html = ["Research Associate in Immunology", "Postdoc in Oncology", "PhD in fossil physiology"]
    .map((title,i) => '<a href="/job/Gent/' + i + '/" class="jobTitle-link">' + title + '</a>').join("");
  const records = await source.collect({
    env: process.env, now: new Date("2026-12-28T00:00:00Z"), log() {}, markPartial: () => { partial = true; },
    fetch: async url => {
      if (String(url).endsWith("robots.txt")) return new Response("");
      if (String(url) === source.homepage) return new Response(html);
      if (String(url).endsWith("/0/")) return new Response("Research Associate in Immunology. Solliciteren tot 10-01-2027");
      return new Response("Page moved");
    },
  });
  assert.equal(partial, true);
  assert.deepEqual(records.map(x => x.deadline), ["2027-01-10"]);
});
test("cross-border research posts use their location and omit future talent pools", () => {
  const board = { token: "isomorphiclabs", name: "Isomorphic Labs", website: "https://www.isomorphiclabs.com", countryCode: "GB", featuredOnly: true };
  const job = { id: 1, title: "Clinical Trial Associate", absolute_url: "https://example.org/job", location: { name: "Cambridge, MA" } };
  assert.equal(toGreenhouseRecord(job, board)?.countryCode, "US");
  assert.equal(toGreenhouseRecord({ ...job, title: "Future Opportunities: Clinical Trial Associate" }, board), null);
});
