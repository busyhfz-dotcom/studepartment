import { openPublisher } from "./official-pages";
import { mapWithConcurrency } from "./http";
import { deadlineFromText, toPositionRecord } from "./positions";
import { htmlToText } from "./text";
import type { OpportunitySourceConnector } from "./types";

const employers = {
  lumc11: ["Leiden University Medical Center", "NL", "https://www.lumc.nl"],
  utc: ["Université de Technologie de Compiègne", "FR", "https://www.utc.fr"],
  institutminestelecom: ["Institut Mines-Télécom", "FR", "https://www.imt.fr"],
} as const;
type Board = keyof typeof employers;
type Offer = {
  id: number; country_code: string; careers_url: string; title: string; status: string;
  published_at: string; close_at?: string | null; city?: string; department?: string;
  translations?: { en?: { title?: string; description?: string; requirements?: string } };
};
function date(value: string) {
  const ms = Date.parse(value.replace(/^([\d-]+) ([\d:]+) UTC$/, "$1T$2Z"));
  if (!Number.isFinite(ms)) throw new Error("Unrecognised offer date");
  return ms;
}
export function researchOffer(key: Board, row: Offer, now: Date) {
  const [name,countryCode,website] = employers[key];
  if (row.status !== "published" || row.country_code !== countryCode) return null;
  const url = new URL(row.careers_url);
  if (!Number.isSafeInteger(row.id) || url.origin !== "https://" + key + ".recruitee.com" ||
    !url.pathname.startsWith("/o/") || url.username || url.password) throw new Error("Unexpected offer address");
  const published = date(row.published_at);
  const end = row.close_at ? date(row.close_at) : null;
  if (published > now.getTime() || (end && end <= now.getTime())) return null;
  const title = (row.translations?.en?.title || row.title).replace(/^[A-Z]\.\d{2}\.\w+\.\w+\.\d+\s+/i, "").trim();
  const hospital = key === "lumc11";
  if (hospital && !/\b(?:phd|post-?doc\w*|doctoral|research|onderzoeker|promovendus)\b/i.test(title)) return null;
  if (!hospital && !/immunodiagnos|neuro|brain signal|imagerie médicale|cancer|biomed|bioméd|cardiolog|medical imaging|genomics|bioinformatic|biochem|microbiol|vaccin|biophys|biotech|oncolog/i.test(title)) return null;
  const en = row.translations?.en;
  const window = key === "utc" && htmlToText([en?.description,en?.requirements].join(" "))
    .match(/\bApplication dates\s+From\s+\d\d\/\d\d\/20\d\d\s+to\s+(\d\d\/\d\d\/20\d\d)\b/i);
  const deadline = end ? new Date(end).toISOString() : window ? deadlineFromText("Closing date: " + window[1], now) : null;
  if (deadline && deadline.slice(0,10) < now.toISOString().slice(0,10)) return null;
  const subjects = row.department ? [row.department] : [];
  if (/oogheelkunde|ocular proton/i.test(subjects.join(" ") + " " + title)) subjects.push("Ophthalmology");
  if (/auto-immuun/i.test(title)) subjects.push("Autoimmunity");
  if (/oncologische/i.test(title)) subjects.push("Oncology");
  if (/LUCID\b/.test(row.department || "")) subjects.push("Infectious diseases");
  // Only retain factual fields from the employer, including one stable ID across languages.
  return toPositionRecord({
    sourceRecordId: String(row.id), title, sourceUrl: url.href, applicationUrl: url.href,
    countryCode, city: row.city, biomedicalPublisher: true, subjects,
    publishedAt: new Date(published).toISOString(), deadline,
    organization: {name, type:hospital ? "HOSPITAL" : "UNIVERSITY", countryCode, website},
  });
}

const boardSources = (Object.keys(employers) as Board[]).map((key): OpportunitySourceConnector => {
  const homepage = "https://" + key + ".recruitee.com/";
  const name = employers[key][0];
  return {
    id:"employer-jobs-" + key, kind:"positions", homepage,
    source: { type:"INSTITUTIONAL_CAREERS", name:name + " published research roles", verified:true },
    description: "Biomedical and clinical research vacancies from " + name + ".",
    completeSnapshot:false, intervalMinutes:480, isEnabled:()=>true,
    async collect({fetch,now,markPartial}) {
      const read = await openPublisher(fetch,homepage);
      const {offers} = JSON.parse(await read("/api/offers/",{headers:{accept:"application/json"}}));
      if (!Array.isArray(offers) || !offers.length) throw new Error("No employer offers received");
      return offers.flatMap((row:Offer)=>{
        try {
          const record = researchOffer(key,row,now);
          return record ? [record] : [];
        } catch { markPartial?.(); return []; }
      });
    },
  };
});

const origin = "https://careers.humantechnopole.it";
export function milanJob(html: string, url: string, id: string, now: Date) {
  const title = htmlToText(html.match(/<title>([^<]+?) Job Details \| Human Technopole/i)?.[1]);
  if (!title) throw new Error("Expected Human Technopole job detail");
  if (/\b(?:operations|administrator|assistant to|manager|officer|coordinator|internship)\b/i.test(title)) return null;
  const text = htmlToText(html);
  if (/no longer available|applications (?:have )?closed/i.test(text)) return null;
  const deadline = deadlineFromText(text,now);
  if (!deadline || deadline < now.toISOString().slice(0,10)) return null;
  return toPositionRecord({
    title, sourceRecordId:id, sourceUrl:url, applicationUrl:url, deadline, countryCode:"IT", city:"Milan",
    organization:{name:"Human Technopole", website:"https://humantechnopole.it", type:"RESEARCH_INSTITUTE", countryCode:"IT"},
    biomedicalPublisher:true,
  });
}
const milan: OpportunitySourceConnector = {
  id:"employer-jobs-milan", kind:"positions", homepage:origin + "/",
  source:{type:"INSTITUTIONAL_CAREERS", name:"Human Technopole Milan research vacancies", verified:true},
  description:"Research vacancies with a published closing date at Human Technopole in Milan.",
  completeSnapshot:false, intervalMinutes:480, isEnabled:()=>true,
  async collect({fetch,now,markPartial}) {
    // The careers sitemap uses numeric IDs which redirect to localised job pages.
    // Re-check the destination with the same publisher and robots rules before requesting it.
    const read = await openPublisher(async (url,init)=>{
      const r = await fetch(url,{...init,redirect:"manual"});
      if (![301,302,307,308].includes(r.status) || !url.startsWith(origin + "/job/")) return r;
      const next = new URL(r.headers.get("location") || "/",origin);
      if (next.origin !== origin || !next.pathname.startsWith("/job/") || next.username || next.password)
        throw new Error("Unexpected Milan job destination");
      return new Response("LOCATION " + next.href);
    },origin);
    const xml = await read("/sitemap.xml");
    if (!xml.includes("<urlset")) throw new Error("Invalid careers sitemap");
    const jobs = new Map<string,string>();
    for (const [,url,id] of xml.matchAll(/<loc>(https:\/\/careers\.humantechnopole\.it\/job\/Milano-[^/<]+\/(\d+)\/)<\/loc>/g)) {
      if (/postdoc|doctoral|phd|bioinformatic|scientist|research|group-leader/i.test(url) && !/operations/i.test(url)) jobs.set(id,url);
    }
    if (!jobs.size || jobs.size > 24) markPartial?.();
    const rows = await mapWithConcurrency([...jobs].slice(0,24),2,async ([id,path])=>{
      try {
        const first = await read(path);
        const url = first.startsWith("LOCATION ") ? first.slice(9) : path;
        return milanJob(url === path ? first : await read(url),url,id,now);
      } catch { markPartial?.(); return null; }
    });
    return rows.filter(r=>r !== null);
  },
};
export const europeanLabSources = [milan,...boardSources];
