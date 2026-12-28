import type { OpportunityIngestionRecord } from "../ingestion";
import { openPublisher } from "./official-pages";
import { toPositionRecord } from "./positions";
import { htmlToText } from "./text";
import type { OpportunitySourceConnector } from "./types";

const homepage = "https://www.cam.ac.uk/jobs/search";
// Cambridge moved from numeric RSS links to public job references. Preserve the
// existing keys, including distinct adverts with identical public titles.
const legacy: Record<string, number> = {
  LF51434: 57489, NM50330: 56223, NM51937: 58045, NS51952: 58067,
  NS51953: 58068, PC44210: 49356, PD52142: 58276, PF52138: 58271,
  PH39052: 43556, PH52129: 58260, PH52133: 58264, PK52006: 58123,
  PK52116: 58247, PK52146: 58279, PM51985: 58101, PR51986: 58102,
  PS51926: 58034, PS52064: 58188, PS52094: 58220, RC51518: 57580,
  RC51731: 57815, RC51965: 58080, RC52087: 58212, RC52088: 58213,
  RG51703: 57784, RG51856: 57962, RG52103: 58233, RG52175: 58309,
  RH51766: 57851, RN52038: 58156, RP52060: 58183, RR51252: 57260,
  RR52082: 58207, RS52128: 58259, SA51891: 57998, SC51972: 58088,
  SD51922: 58030, SG52080: 58205, SJ52139: 58272, SW51846: 57951,
  SW51890: 57997, SW52074: 58198,
};
const funded = new Set(["LF51434", "RC51518", "RC51731"]);

export function cambridgeListings(html: string, today: string): OpportunityIngestionRecord[] {
  const rows = new Map<string, OpportunityIngestionRecord>();
  let parsed = 0;
  for (const [, body] of html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...body.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(m => m[1]);
    if (cells.length !== 7 || !body.includes("view-field-reference-table-column")) continue;
    const link = cells[0].match(/href="(\/jobs\/[a-z0-9-]+)"/i)?.[1];
    const [title, department, , category, , , ref] = cells.map(x => htmlToText(x).trim());
    const date = (x:string) => x.match(/datetime="(\d{4}-\d\d-\d\d)T/)?.[1];
    const publishedAt = date(cells[4]);
    const deadline = date(cells[5]);
    if (!link || !/^[A-Z]{2,4}\d{4,7}$/.test(ref) || !link.endsWith("-" + ref.toLowerCase())) continue;
    parsed++;
    if (!deadline || deadline < today || (publishedAt && publishedAt > today)) continue;
    if (!/^(Academic|Research|Studentships)$/i.test(category) && !/^Research Laboratory Technician\b/i.test(title)) continue;
    if (/internal applicants only|phd administrator/i.test(title)) continue;
    const sourceUrl = new URL(link, homepage).href;
    const old = legacy[ref];
    const row = toPositionRecord({
      sourceRecordId: old ? "https://www.jobs.cam.ac.uk/job/" + old + "/" : ref,
      sourceUrl, applicationUrl: sourceUrl, title, subjects: [department],
      organization: {name: "University of Cambridge", type:"UNIVERSITY", countryCode:"GB", website:"https://www.cam.ac.uk"},
      city: "Cambridge", countryCode:"GB", deadline, publishedAt, biomedicalPublisher: Boolean(old),
    });
    if (!row) continue;
    if (row.type === "PHD" && (funded.has(ref) || (/\bfunded\b/i.test(title) && !/\bself[- ]funded\b/i.test(title)))) {
      row.type = "PHD_SCHOLARSHIP";
    }
    rows.set(ref, { ...row, deadlineTimezone:"Europe/London", preserveDescription: Boolean(old),
      description: department + " · University of Cambridge · " + ref });
  }
  if (!parsed) throw new Error("Unrecognized Cambridge jobs board");
  return [...rows.values()];
}

export const cambridgeSource: OpportunitySourceConnector = {
  id: "feed-cambridge",
  source: { type:"INSTITUTIONAL_CAREERS", name:"University of Cambridge jobs", verified:true },
  homepage, kind:"positions", completeSnapshot:false, intervalMinutes:60, isEnabled:()=>true,
  description:"The University of Cambridge's public research, academic and funded studentship listings.",
  async collect({fetch, now}) {
    const read = await openPublisher(fetch, homepage);
    return cambridgeListings(await read(homepage), now.toISOString().slice(0,10));
  },
};
