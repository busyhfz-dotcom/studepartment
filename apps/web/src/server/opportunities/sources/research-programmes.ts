import type {OpportunityIngestionRecord} from "../ingestion";
import type {OpportunitySourceConnector} from "./types";
import {openPublisher} from "./official-pages";
import {htmlToText} from "./text";

const humboldt = "https://www.humboldt-foundation.de/en/apply/sponsorship-programmes/";
const euraxess = "https://euraxess.ec.europa.eu/jobs";
const awards = [
  ["friedrich-wilhelm-bessel-research-award", "Friedrich Wilhelm Bessel Research Award", 60000],
  ["humboldt-research-award", "Humboldt Research Award", 80000],
] as const;

// Only reviewed programmes with rolling nominations. Directory entries alone
// are not proof that a particular annual competition is open.
export const europeanProgrammeSource: OpportunitySourceConnector = {
  id: "euraxess-research-programmes",
  kind: "grants",
  source: {type:"RESEARCH_NETWORK",name:"EURAXESS · research programmes",verified:true},
  homepage: euraxess,
  description:"Selected research awards listed in the public EURAXESS funding directory. Nominations are made through the funder.",
  completeSnapshot:false, intervalMinutes:720, isEnabled:()=>true,
  async collect({fetch, now, markPartial, log}) {
    const read = await openPublisher(fetch, euraxess);
    const page = await read(euraxess);
    const links = new Set(Array.from(page.matchAll(/<a\b[^>]*\bhref=["']([^"']+)["']/gi), match => match[1]));
    if (!links.size) throw Error("EURAXESS programme index unrecognized");
    const result: OpportunityIngestionRecord[] = [];
    // Re-review funding amounts and entry conditions before extending the window.
    if (now.toISOString().slice(0,10) > "2027-06-30") { markPartial?.(); log("Research awards need a new review"); return []; }
    for (const [slug, title, euros] of awards) {
      const url = humboldt+slug;
      if (!links.has(url)) {markPartial?.();continue;}
      result.push({
        sourceRecordId:slug,sourceUrl:url,applicationUrl:url,title,type:"GRANT",countryCode:"DE",
        organization:{name:"Alexander von Humboldt Foundation",type:"FOUNDATION",countryCode:"DE",website:new URL(url).origin},
        description:"Rolling nominations by established researchers in Germany for international researchers based abroad. Check career-stage conditions. No direct self-application.",
        metadata:{awardCurrency:"EUR",awardMin:euros,awardMax:euros,sourceReviewedOn:"2026-12-30",eligibilitySummary:"Nomination from Germany required. International researchers based abroad."}
      });
    }
    return result;
  }
};

const dfg = "https://www.dfg.de/en/research-funding/funding-opportunities/programmes/individual/reinhart-koselleck-projects";
export const koselleckSource: OpportunitySourceConnector = {
  id:"dfg-koselleck",kind:"grants",homepage:dfg,
  source:{type:"FUNDER",name:"DFG · Reinhart Koselleck Projects",verified:true},
  description:"DFG funding for exceptionally innovative high-risk research across disciplines, including medicine and the life sciences.",
  completeSnapshot:false, intervalMinutes:720, isEnabled:()=>true,
  async collect({fetch,markPartial}) {
    const read = await openPublisher(fetch,dfg);
    const text = htmlToText(await read(dfg));
    if (!/Reinhart Koselleck Projects/i.test(text) || !/submitted at any time/i.test(text) ||
        !/500,000/.test(text) || !/1\.25 million/.test(text)) {markPartial?.();return [];}
    return [{
      sourceRecordId:"dfg-koselleck",sourceUrl:dfg,applicationUrl:dfg,type:"GRANT",countryCode:"DE",
      title:"Reinhart Koselleck Projects",
      organization:{type:"FOUNDATION",name:"German Research Foundation (DFG)",website:"https://www.dfg.de/",countryCode:"DE"},
      description:"Five-year support for unusually ambitious research outside standard funding routes. Applicants should hold or qualify for a professorship. Rolling submission.",
      metadata:{awardMin:500000,awardMax:1250000,awardCurrency:"EUR",eligibilitySummary:"Professorship or equivalent qualifications. Confirm DFG host eligibility."}
    }];
  }
};
