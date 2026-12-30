import type { OpportunityIngestionRecord } from "../ingestion";
import { featuredCountries } from "@/lib/opportunity-filters";
import { countryCodeFromText } from "./classify";
import { requestJson } from "./http";
import { deadlineFromText, toPositionRecord } from "./positions";
import { htmlToText } from "./text";
import type { OpportunitySourceConnector } from "./types";

type GreenhouseJob = {
  id: number;
  title: string;
  absolute_url: string;
  updated_at?: string;
  first_published?: string;
  location?: { name?: string };
  content?: string;
  departments?: Array<{ name: string }>;
};

type Board = { token: string; name: string; website: string; countryCode: string | null; employerType?: "COMPANY"; featuredOnly?: boolean };

/**
 * Biomedical research institutes and research organizations that publish their careers page through
 * Greenhouse's public Job Board API (designed for third-party display).
 */
export const GREENHOUSE_BOARDS: Board[] = [
  { token: "alnylampharmaceuticals", name: "Alnylam Pharmaceuticals", website: "https://www.alnylam.com", countryCode: "US", employerType: "COMPANY", featuredOnly: true },
  { token: "axle", name: "Axle", website: "https://www.axleinfo.com", countryCode: "US", employerType: "COMPANY", featuredOnly: true },
  { token: "careaccess", name: "Care Access", website: "https://careaccess.com", countryCode: "US", employerType: "COMPANY", featuredOnly: true },
  { token: "dendreon", name: "Dendreon Pharmaceuticals", website: "https://www.dendreon.com", countryCode: "US", employerType: "COMPANY", featuredOnly: true },
  { token: "dispatchbio", name: "Dispatch Bio", website: "https://www.dispatchbio.com", countryCode: "US", employerType: "COMPANY", featuredOnly: true },
  { token: "expedition", name: "Expedition Medicines", website: "https://www.expeditionmedicines.com", countryCode: "US", employerType: "COMPANY", featuredOnly: true },
  { token: "headlandsresearch", name: "Headlands Research", website: "https://headlandsresearch.com", countryCode: "US", employerType: "COMPANY", featuredOnly: true },
  { token: "integralmolecular", name: "Integral Molecular", website: "https://www.integralmolecular.com", countryCode: "US", employerType: "COMPANY", featuredOnly: true },
  { token: "kyowakirinusa90", name: "Kyowa Kirin North America", website: "https://www.kyowakirin.com", countryCode: "US", employerType: "COMPANY", featuredOnly: true },
  { token: "legendcareers", name: "Legend Biotech US", website: "https://legendbiotech.com", countryCode: "US", employerType: "COMPANY", featuredOnly: true },
  { token: "manifoldbio", name: "Manifold Bio", website: "https://www.manifold.bio", countryCode: "US", employerType: "COMPANY", featuredOnly: true },
  { token: "noctrixhealth", name: "Noctrix Health", website: "https://noctrixhealth.com", countryCode: "US", employerType: "COMPANY", featuredOnly: true },
  { token: "noetik", name: "Noetik", website: "https://www.noetik.ai", countryCode: "US", employerType: "COMPANY", featuredOnly: true },
  { token: "nurix", name: "Nurix Therapeutics", website: "https://www.nurixtx.com", countryCode: "US", employerType: "COMPANY", featuredOnly: true },
  { token: "polyphron", name: "Polyphron, Inc", website: "https://polyphron.com", countryCode: "US", employerType: "COMPANY", featuredOnly: true },
  { token: "sendabiosciences", name: "Sail Biomedicines", website: "https://www.sail.bio", countryCode: "US", employerType: "COMPANY", featuredOnly: true },
  { token: "septerna", name: "Septerna", website: "https://www.septerna.com", countryCode: "US", employerType: "COMPANY", featuredOnly: true },
  { token: "stylusmedicine", name: "Stylus Medicine", website: "https://www.stylusmedicine.com", countryCode: "US", employerType: "COMPANY", featuredOnly: true },
  { token: "strandtherapeutics", name: "Strand Therapeutics", website: "https://www.strandtx.com", countryCode: "US", employerType: "COMPANY", featuredOnly: true },
  { token: "arcinstitute", name: "Arc Institute", website: "https://arcinstitute.org", countryCode: "US" },
  { token: "biohub", name: "Chan Zuckerberg Biohub", website: "https://www.czbiohub.org", countryCode: "US" },
  { token: "altoslabs", name: "Altos Labs", website: "https://www.altoslabs.com", countryCode: "US" },
  { token: "calicolabs", name: "Calico Life Sciences", website: "https://www.calicolabs.com", countryCode: "US" },
  { token: "arcadiascience", name: "Arcadia Science", website: "https://www.arcadiascience.com", countryCode: "US" },
  { token: "sagebionetworks", name: "Sage Bionetworks", website: "https://sagebionetworks.org", countryCode: "US" },
  { token: "freenome", name: "Freenome", website: "https://www.freenome.com", countryCode: "US", employerType: "COMPANY" },
  { token: "natera", name: "Natera", website: "https://www.natera.com", countryCode: null, employerType: "COMPANY" },
  { token: "precisionmedicinegroup", name: "Precision Medicine Group", website: "https://www.precisionmedicinegrp.com", countryCode: null, employerType: "COMPANY" },
  { token: "recursionpharmaceuticals", name: "Recursion", website: "https://www.recursion.com", countryCode: null, employerType: "COMPANY" },
  { token: "eikontherapeutics", name: "Eikon Therapeutics", website: "https://www.eikontx.com", countryCode: "US", employerType: "COMPANY" },
  { token: "revolutionmedicines", name: "Revolution Medicines", website: "https://www.revmed.com", countryCode: null, employerType: "COMPANY" },
  { token: "generatebiomedicines", name: "Generate Biomedicines", website: "https://generatebiomedicines.com", countryCode: "US", employerType: "COMPANY" },
  { token: "tesseratherapeutics", name: "Tessera Therapeutics", website: "https://www.tesseratherapeutics.com", countryCode: "US", employerType: "COMPANY" },
  { token: "relaytherapeutics", name: "Relay Therapeutics", website: "https://relaytx.com", countryCode: "US", employerType: "COMPANY" },
  { token: "chanzuckerberginitiative", name: "Chan Zuckerberg Initiative", website: "https://chanzuckerberg.com", countryCode: "US" },
  { token: "beamtherapeutics", name: "Beam Therapeutics", website: "https://beamtx.com", countryCode: "US", employerType: "COMPANY" },
  { token: "abcellera", name: "AbCellera", website: "https://www.abcellera.com", countryCode: "CA", employerType: "COMPANY" },
  { token: "antaresrx", name: "Antares Therapeutics", website: "https://antaresrx.com", countryCode: "US", employerType: "COMPANY" },
  { token: "magnetbiomedicine", name: "Magnet Biomedicine", website: "https://www.magnetbiomedicine.com", countryCode: "US", employerType: "COMPANY" },
  { token: "citytherapeutics", name: "City Therapeutics", website: "https://citytherapeutics.com", countryCode: "US", employerType: "COMPANY" },
  { token: "superluminalrx", name: "Superluminal Medicines", website: "https://www.superluminalrx.com", countryCode: "US", employerType: "COMPANY" },
  { token: "serif", name: "Serif Biomedicines", website: "https://serif.bio", countryCode: "US", employerType: "COMPANY" },
  { token: "adamsclinical", name: "Adams Clinical", website: "https://www.adamsclinical.com", countryCode: "US", employerType: "COMPANY", featuredOnly: true },
  { token: "isomorphiclabs", name: "Isomorphic Labs", website: "https://www.isomorphiclabs.com", countryCode: "GB", employerType: "COMPANY", featuredOnly: true },
  { token: "billiontoone", name: "BillionToOne", website: "https://www.billiontoone.com", countryCode: "US", employerType: "COMPANY", featuredOnly: true },
  { token: "terranabio", name: "Terrana Biosciences", website: "https://www.terranabio.com", countryCode: "US", employerType: "COMPANY", featuredOnly: true },
  { token: "twistbioscience", name: "Twist Bioscience", website: "https://www.twistbioscience.com", countryCode: "US", employerType: "COMPANY", featuredOnly: true },
  { token: "xairatherapeutics", name: "Xaira Therapeutics", website: "https://www.xaira.com", countryCode: "US", employerType: "COMPANY", featuredOnly: true },
  { token: "flagshippioneeringinc", name: "Flagship Pioneering portfolio", website: "https://www.flagshippioneering.com", countryCode: "US", employerType: "COMPANY", featuredOnly: true },
];

export function toGreenhouseRecord(job: GreenhouseJob, board: Board, now = new Date()): OpportunityIngestionRecord | null {
  const location = job.location?.name ?? null;
  if (/\bclinical trials? (?:budget|disclosure)\b/i.test(job.title)) return null;
  if (/(?:talent community|general application|expression of interest|future opportunities|talent pool)/i.test(job.title)) return null;
  const place = location ?? "";
  if (board.token === "flagshippioneeringinc") {
    // This portfolio board also carries copies with different IDs. Prefer the
    // dedicated employer boards, even if they temporarily return no results.
    if (!/\bCambridge,\s*(?:MA|Massachusetts)\b/i.test(place) || !job.content) return null;
    const text = htmlToText(job.content);
    if (/\b(?:Serif Biomedicines|Terrana Biosciences|Tessera Therapeutics|Relay Therapeutics|Beam Therapeutics|Expedition Medicines|Sail Biomedicines)\b/i.test(job.title + " " + text)) return null;
    // Generate is also mentioned in company history on unrelated listings.
    if (/\bGenerate Biomedicines\b/i.test(job.title + " " + text.slice(0,140))) return null;
    if (!/^https:\/\/(?:job-)?boards\.greenhouse\.io\/flagshippioneeringinc\/jobs\/\d+(?:\?|$)/.test(job.absolute_url)) return null;
  }
  if (board.token === "headlandsresearch" && /opportunities.*multiple locations/i.test(job.title)) return null;
  const inferred = /\bBritish Columbia\b/i.test(place) && !place.includes(";") ? "CA"
    : /\bMaidenhead\b/i.test(place) ? "GB"
    : board.token === "isomorphiclabs" && /\bcambridge\b.*(?:MA\b|Massachusetts)/i.test(place) ? "US"
    : board.token === "isomorphiclabs" && /\blondon\b/i.test(place) ? "GB"
    : countryCodeFromText(location) ?? board.countryCode;
  if (board.featuredOnly && !featuredCountries.some(code => code === inferred)) return null;
  const record = toPositionRecord({
    sourceRecordId: String(job.id),
    sourceUrl: job.absolute_url,
    applicationUrl: job.absolute_url,
    title: job.title,
    descriptionHtml: job.content ?? null,
    organization: { name: board.name, type: board.employerType ?? "RESEARCH_INSTITUTE", countryCode: board.countryCode, website: board.website },
    city: location?.split(",")[0]?.trim() || null,
    countryCode: inferred,
    location,
    deadline: job.content ? deadlineFromText(htmlToText(job.content), now) : null,
    publishedAt: job.first_published ?? job.updated_at ?? null,
    subjects: job.departments?.map((department) => department.name),
    biomedicalPublisher: !board.employerType,
  });
  if (record && board.employerType) record.description = null;
  return record;
}

export const greenhouseSources: OpportunitySourceConnector[] = GREENHOUSE_BOARDS.map((board) => ({
  id: `greenhouse-${board.token}`,
  source: { type: "INSTITUTIONAL_CAREERS", name: `${board.name} careers`, verified: true },
  kind: "positions",
  homepage: `https://job-boards.greenhouse.io/${board.token}`,
  description: `Research positions from ${board.name}'s official careers board.`,
  completeSnapshot: true,
  intervalMinutes: board.featuredOnly ? 480 : 180,
  isEnabled: () => true,
  async collect(context) {
    const response = await requestJson<{ jobs?: GreenhouseJob[] }>(
      context.fetch,
      `https://boards-api.greenhouse.io/v1/boards/${board.token}/jobs?content=true`,
    );
    if (!Array.isArray(response.jobs)) throw new Error("Unrecognized Greenhouse jobs response");
    const jobs = response.jobs;
    const records = jobs
      .map((job) => toGreenhouseRecord(job, board, context.now))
      .filter((record): record is OpportunityIngestionRecord => Boolean(record));
    context.log(`${board.name}: ${records.length} research positions of ${jobs.length} openings`);
    return records;
  },
}));
