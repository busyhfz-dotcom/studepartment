import type { OpportunityIngestionRecord } from "../ingestion";
import { englishDate, openPublisher, PublisherExclusion } from "./official-pages";
import { reviewedJobs } from "./euraxess-reviewed";
import { toPositionRecord } from "./positions";
import { htmlToText } from "./text";
import type { OpportunitySourceConnector } from "./types";

const homepage = "https://euraxess.ec.europa.eu/jobs/search";
const LISTING = /<article class="ecl-content-item">([\s\S]*?)<\/article>/g;

export function euraxessRecords(html: string, now: Date): OpportunityIngestionRecord[] {
  const cards = Array.from(html.matchAll(LISTING));
  if (!cards.length) throw new Error("EURAXESS's public job list was not recognized");
  const today = now.toISOString().slice(0, 10);
  return cards.flatMap(([, card]) => {
    const titleLink = card.match(/<h3\b[^>]*>\s*<a\s+href="(\/jobs\/(\d+))"[^>]*>([\s\S]*?)<\/a>/i);
    if (!titleLink) return [];
    const [, path, id, markup] = titleLink;
    const title = htmlToText(markup).replace(/\bPost-Doctorate\b/i, "Postdoctoral position");
    const employer = htmlToText(card.match(/<li class="ecl-content-block__primary-meta-item">([\s\S]*?)<\/li>/)?.[1]);
    const teaser = htmlToText(card.match(/<div class="ecl-content-block__description">([\s\S]*?)<\/div>/)?.[1]);
    const details = htmlToText(card);
    const publishedText = details.match(/Posted on:\s*(\d{1,2} [A-Z][a-z]+ 20\d{2})/i)?.[1];
    const publishedAt = publishedText ? englishDate(publishedText) : null;
    const closing = details.match(/Application Deadline:\s*(\d{1,2} [A-Z][a-z]+ 20\d{2})\s*-\s*(\d\d:\d\d)\s*\(([^)]+)\)/i);
    const deadline = closing ? englishDate(closing[1]) : null;
    if (!employer || !publishedAt || publishedAt > today || !deadline || deadline < today) return [];
    const location = details.match(/Work Locations?:\s*Number of offers:\s*\d+,\s*([^,]+),/i)?.[1];
    const field = details.match(/Research Field:\s*(.*?)\s*Researcher Profile:/i)?.[1];
    const sourceUrl = new URL(path, homepage).href;
    const record = toPositionRecord({
      sourceRecordId: id,
      sourceUrl,
      applicationUrl: sourceUrl,
      title,
      descriptionHtml: teaser,
      organization: { name: employer, type: "RESEARCH_INSTITUTE" },
      location,
      subjects: field ? [field] : [],
      deadline: closing?.[3] === "UTC" ? `${deadline}T${closing[2]}:00Z` : deadline,
      publishedAt,
    });
    if (!record) return [];
    const scholarship = /^\s*(?:ph\.?\s?d|doctoral)\s+(?:scholarship|studentship)\b/i.test(title);
    return [{
      ...record,
      type: scholarship ? "PHD_SCHOLARSHIP" : record.type,
      title: htmlToText(markup),
      description: null, // The employer owns its text; display basic facts and link to the original ad.
      deadlineTimezone: closing?.[3],
    }];
  });
}

export const euraxessSource: OpportunitySourceConnector = {
  id: "euraxess-recent-research-jobs",
  source: { type: "RESEARCH_NETWORK", name: "EURAXESS – employer listings", verified: true },
  kind: "positions",
  homepage,
  description: "Employer notices on EURAXESS. When automated search is restricted, only individually reviewed adverts are updated and coverage is partial.",
  completeSnapshot: false,
  intervalMinutes: 60,
  isEnabled: () => true,
  async collect({ fetch, now, markPartial, log }) {
    const page = await openPublisher(fetch, homepage);
    let first: string;
    try {
      first = await page(homepage);
    } catch (error) {
      if (!(error instanceof PublisherExclusion)) throw error;
      markPartial?.();
      log("EURAXESS excludes automated job search. Checking deadlines on reviewed adverts only.");
      return reviewedJobs(now);
    }
    const rows = new Map(euraxessRecords(first, now).map(row => [row.sourceRecordId, row]));
    const links = Array.from(first.matchAll(/href=["']\?page=(\d+)["']/gi), match => Number(match[1]));
    const last = Math.max(0, ...links);
    if (!last) return [...rows.values()];
    // Always check recent postings, then rotate through older pages. Stay on
    // the same public search and respect the publisher's robots rules.
    const batch = 6;
    const start = 3 + (Math.floor(now.getTime() / 3600000) % Math.max(1, Math.ceil((last - 2) / batch))) * batch;
    const pages = [1, 2, ...Array.from({ length: batch }, (_, i) => start + i)].filter(n => n <= last);
    let read = 1;
    for (const n of pages) {
      try {
        const html = await page(homepage + "?page=" + n);
        const parsed = euraxessRecords(html, now);
        for (const row of parsed) rows.set(row.sourceRecordId, row);
        read++;
      } catch {
        // Never bypass denied access or discard the first page on an error.
        log(`EURAXESS: stopped at unavailable or unrecognized page ${n}`);
        break;
      }
    }
    if (read < last + 1) markPartial?.();
    log(`EURAXESS: read ${read}/${last + 1} pages this run, ${rows.size} eligible adverts`);
    return [...rows.values()];
  },
};
