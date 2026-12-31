import type { OpportunityIngestionRecord } from "../ingestion";
import type { OpportunitySourceConnector } from "./types";
import { openPublisher } from "./official-pages";
import { htmlToText } from "./text";
import { topicSlugsFor } from "./classify";

const alz = "https://www.alz.org/research/for_researchers/grants/types-of-grants";
const kwf = "https://www.kwf.nl/en/forresearchers/funding";

function grant(url: string, id: string, title: string, description: string, deadline: string,
  extra: Record<string, unknown> = {}): OpportunityIngestionRecord {
  const isNL = url.startsWith(kwf + "/");
  const countryCode = isNL ? "NL" : "US";
  return {
    sourceRecordId: id, sourceUrl: url, applicationUrl: url, type: "GRANT", title, description, deadline,
    organization: { name: isNL ? "Dutch Cancer Society (KWF)" : "Alzheimer’s Association", type: "FOUNDATION",
      countryCode, website: new URL(url).origin },
    countryCode, topicSlugs: Array.from(new Set([isNL ? "oncology" : "neuroscience", ...topicSlugsFor(title+" "+description)])),
    metadata: { eligibilitySummary: description, ...extra }
  };
}

// Published budgets and restrictions are cycle-specific. Never carry them into a later competition.
const alzRounds = [
  ["mli-bh-pilot-grant-program", "Multidomain lifestyle interventions for brain health – pilot projects",
    "International implementation studies using POINTER-Comprehensive or POINTER-Lite. Standard letter of intent deadline. ISTAART members should check their extension.", 425000],
  ["bfdn", "Bridge funding for disrupted neurodegenerative research",
    "Early-career researchers affected by US federal funding disruption, including international projects. Next letter of intent deadline. Budget exceptions require justification.", 250000],
  ["istaart-grant-program-for-conferences-and-convenin", "ISTAART grants for dementia research conferences and convenings",
    "Rolling applications for PIA-led events through an eligible ISTAART Professional Interest Area executive committee.", 20000],
] as const;

export function dementiaGrants(html: string, now: Date): OpportunityIngestionRecord[] {
  const results: OpportunityIngestionRecord[] = [];
  const seen = new Set<string>();
  for (const row of html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cols = Array.from(row[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi), m => m[1]);
    if (cols.length !== 3) continue;
    const href = cols[0].match(/href=["']([^"']+)["']/i)?.[1];
    const round = alzRounds.find(([slug]) => href === new URL(alz).pathname + "/" + slug);
    if (!round || seen.has(round[0])) continue;
    const [slug, title, description, max] = round;
    seen.add(slug);
    // The invited full application and award decision must not reopen a closed call.
    const text = htmlToText(cols[2]);
    const stage = text.match(/^Letter of Intent (?:due|deadline):\s*([^()]+?)(?:\(|Full application|Application deadline|$)/i)?.[1]
      ?? text.match(/^Applications are accepted and reviewed on a rolling basis until (.+)/i)?.[1] ?? "";
    const dates = Array.from(stage.matchAll(/\b(Jan\.?|April|June) (\d{1,2}), 2027\b/gi), m =>
      Date.parse(m[1].replace(".","")+" "+m[2]+", 2027 23:59:59 UTC"));
    const next = dates.filter(d => d >= now.getTime()).sort((a,b) => a-b)[0];
    if (next === undefined) continue;
    const date = new Date(next).toISOString().slice(0,10);
    results.push(grant(alz+"/"+slug, "alz-"+slug+"-2027", title, description, date, {awardMax:max,awardCurrency:"USD"}));
  }
  if (!seen.size) throw Error("No reviewed Alzheimer’s Association rounds recognised");
  return results;
}

// KWF lists closed applications and next-stage deadlines alongside new calls.
// Read only public first-stage dates, never full proposals after a closed pre-proposal.
export function cancerGrants(html: string, now: Date): OpportunityIngestionRecord[] {
  const results: OpportunityIngestionRecord[] = [];
  const seen = new Set<string>();
  for (const block of html.split(/<h3\b[^>]*class=["']content-block__title["'][^>]*>/i).slice(1)) {
    const title = htmlToText(block.split(/<\/h3>/i)[0]);
    const fields = new Map<string,string>();
    for (const row of block.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const cells = Array.from(row[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi), m=>htmlToText(m[1]).replace(/:$/, ""));
      if (cells.length===2) fields.set(cells[0],cells[1]);
    }
    const code = fields.get("Call number");
    if (!code || !/^[A-Z0-9-]{3,45}$/i.test(code) || code === "PoC-2027-1" || seen.has(code)) continue;
    const path = block.match(/href=["'](\/en\/forresearchers\/funding\/[\w-]+)["']/i)?.[1];
    if (!path || !title || !fields.has("Closure pre-proposals")) continue;
    const dates = ["Opening pre-proposals","Closure pre-proposals"].map(k=>{
      const match = fields.get(k)?.match(/^(\d{1,2} [a-z]+ 20\d\d)\b/i);
      return match ? Date.parse(match[1]+" UTC") : NaN;
    });
    const [start,end]=dates;
    if (!(start<end)) continue;
    seen.add(code);
    if (end+86400000<=now.getTime()) continue;
    const detail = code==="2027-EQUATOR" ? "Equity in cancer care, including lifestyle, communication and shared decisions." :
      code==="2027-TRTBIO" ? "Mechanisms of targeted radionuclide therapy in cancer." : "Cancer research.";
    results.push(grant(new URL(path,kwf).href, "kwf-"+code, title,
      detail+" Pre-proposal deadline. Check the Dutch host and consortium rules for call "+code+".",
      new Date(end).toISOString().slice(0,10), {openingDate:new Date(start).toISOString().slice(0,10),status:now.getTime()<start?"forthcoming":"open"}));
  }
  if (!seen.size) throw Error("KWF pre-proposal calendar not recognised");
  return results;
}

function calendar(id:string, name:string, homepage:string, description:string, parse:typeof cancerGrants): OpportunitySourceConnector {
  return { id, homepage, description, source:{name,type:"FUNDER",verified:true},
    intervalMinutes:720,kind:"grants",completeSnapshot:false,allowEmptySnapshot:true,isEnabled:()=>true,
    async collect({fetch,now,markPartial}) {
      const read=await openPublisher(fetch,homepage);
      const result=parse(await read(homepage),now);
      if (!result.length) markPartial?.();
      return result;
    }
  };
}
export const foundationCalendars = [
  calendar("alz-grants","Alzheimer’s Association · funding calls",alz,"Selected 2027 first-stage deadlines and rolling applications for dementia research.",dementiaGrants),
  calendar("kwf-preproposals","Dutch Cancer Society · pre-proposals",kwf,"Cancer research grants with published pre-proposal dates and an official call page.",cancerGrants),
];
