import type { OpportunityIngestionRecord } from "../ingestion";
import { requestText } from "./http";
import { toPositionRecord } from "./positions";
import { decodeEntities } from "./text";
import type { OpportunitySourceConnector } from "./types";

// NHS Jobs publishes a public, keyless XML search ("Self-Serve Job Adverts
// API") for re-display of its adverts. Its keyword search is broad, so each
// result is still filtered by title to research posts.
const SEARCH_URL = "https://www.jobs.nhs.uk/api/v1/search_xml";
// NHSBSA Self-Serve v1.07 allows 100 adverts per page. Traverse the national
// feed once instead of issuing overlapping, truncated keyword searches.
const PAGE_SIZE = 100;
const MAX_PAGES = 240; // same upper request budget as 20 searches x 12 pages

type Vacancy = {
  id: string;
  title: string;
  description: string;
  employer: string;
  closeDate: string;
  postDate: string;
  url: string;
  location: string;
};

function field(block: string, name: string) {
  return decodeEntities(block.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`))?.[1] ?? "").trim();
}

export function parseNhsJobs(xml: string): { vacancies: Vacancy[]; totalPages: number } {
  const vacancies = [...xml.matchAll(/<vacancyDetails>([\s\S]*?)<\/vacancyDetails>/g)].map(([, block]) => ({
    id: field(block, "id"),
    title: field(block, "title"),
    description: field(block, "description"),
    employer: field(block, "employer"),
    closeDate: field(block, "closeDate"),
    postDate: field(block, "postDate"),
    url: field(block, "url"),
    location: field(block, "location"),
  }));
  return { vacancies, totalPages: Number(xml.match(/<totalPages>(\d+)<\/totalPages>/)?.[1] ?? 1) };
}

export function toNhsRecord(vacancy: Vacancy): OpportunityIngestionRecord | null {
  if (!vacancy.id || !/^https:\/\//.test(vacancy.url)) return null;
  return toPositionRecord({
    sourceRecordId: vacancy.id,
    sourceUrl: vacancy.url,
    applicationUrl: vacancy.url,
    title: vacancy.title,
    descriptionHtml: vacancy.description,
    organization: { name: vacancy.employer || "NHS employer", type: "HOSPITAL", countryCode: "GB", website: "https://www.jobs.nhs.uk" },
    city: vacancy.location.split(",")[0]?.trim() || null,
    countryCode: "GB",
    deadline: /^\d{4}-\d{2}-\d{2}$/.test(vacancy.closeDate) ? vacancy.closeDate : null,
    publishedAt: vacancy.postDate ? vacancy.postDate.slice(0, 19) + "Z" : null,
    biomedicalPublisher: true,
    requireResearchTitle: true,
  });
}

export const nhsJobsSource: OpportunitySourceConnector = {
  id: "nhs-jobs",
  source: { type: "INSTITUTIONAL_CAREERS", name: "NHS Jobs", verified: true },
  kind: "positions",
  homepage: "https://www.jobs.nhs.uk",
  description: "Research vacancies selected from the full public NHS Jobs feed across participating employers in England and Wales.",
  completeSnapshot: false,
  intervalMinutes: 180,
  isEnabled: () => true,
  async collect(context) {
    const seen = new Set<string>();
    const records: OpportunityIngestionRecord[] = [];
    let pages = 0, expected = 0;
    for (let page = 1; page <= MAX_PAGES; page++) {
      const url = `${SEARCH_URL}?limit=${PAGE_SIZE}&sort=publicationDateDesc&page=${page}`;
      const xml = await requestText(context.fetch, url);
      if (!xml.includes("</nhsJobs>") || !/<totalPages>\d+<\/totalPages>/.test(xml)) {
        throw new Error("Unrecognized NHS Jobs feed");
      }
      const { vacancies, totalPages } = parseNhsJobs(xml);
      const total = Number(xml.match(/<totalResults>(\d+)<\/totalResults>/)?.[1] ?? 0);
      expected = Math.max(expected, total);
      if (page === 1 && !vacancies.length) throw new Error("Empty NHS Jobs national feed");
      const before = seen.size;
      for (const vacancy of vacancies) {
        if (!vacancy.id || seen.has(vacancy.id)) continue;
        seen.add(vacancy.id);
        const record = toNhsRecord(vacancy);
        if (record) records.push(record);
      }
      pages++;
      if (seen.size === before || (page < totalPages && vacancies.length < PAGE_SIZE)) {
        context.markPartial?.();
        if (seen.size === before) break;
      }
      if (page >= totalPages) break;
      if (page === MAX_PAGES) context.markPartial?.();
    }
    if (expected > seen.size) context.markPartial?.();
    context.log(`NHS Jobs: ${records.length} research posts from ${seen.size}/${expected} adverts across ${pages} pages`);
    return records;
  },
};
