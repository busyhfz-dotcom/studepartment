import type { OpportunityIngestionRecord } from "../ingestion";
import { mapWithConcurrency } from "./http";
import { openPublisher, englishDate } from "./official-pages";
import { deadlineFromText, toPositionRecord } from "./positions";
import { htmlToText } from "./text";
import type { OpportunitySourceConnector } from "./types";

export const academicBoards = {
  dkfz: ["German Cancer Research Center (DKFZ)", "DE", "https://jobs.dkfz.de/en/jobs/iframe", "https://www.dkfz.de"],
  vib: ["VIB", "BE", "https://jobs.vib.be/", "https://vib.be"],
  helsinki: ["University of Helsinki", "FI", "https://jobs.helsinki.fi/search/", "https://www.helsinki.fi"],
  ghent: ["Ghent University", "BE", "https://jobs.ugent.be/search/", "https://www.ugent.be"],
  oist: ["Okinawa Institute of Science and Technology", "JP", "https://www.oist.jp/careers", "https://www.oist.jp"],
  utrecht: ["Utrecht University", "NL", "https://www.uu.nl/en/organisation/working-at-utrecht-university/jobs", "https://www.uu.nl"],
} as const;
type Board = keyof typeof academicBoards;
type Card = { path: string; title: string; id: string; date?: string; text?: string };

export function academicCards(key: Board, html: string) {
  const cards = new Map<string, Card>();
  for (const match of html.matchAll(/<a\b([^>]*?)href="([^"]+)"([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const [, before, path, after, inner] = match;
    const attrs = before + after;
    let id: string | undefined;
    let title = htmlToText(inner);
    if (key === "dkfz") id = path.match(/^\/(?:en|de)\/jobs\/(\d+)\//)?.[1];
    if (key === "vib" && attrs.includes("jobDetailsLink")) id = path.match(/^\/j\/(\d+)\//)?.[1];
    if (key === "ghent" || key === "helsinki") {
      if (attrs.includes("jobTitle-link")) id = path.match(/^\/job\/[^/]+\/(\d+)\/?$/)?.[1];
    }
    if (key === "oist" && /^\/careers\/[\w-]+$/.test(path) && /Posted on/i.test(inner)) {
      title = htmlToText(inner.match(/<h2\b[^>]*>([\s\S]+?)<\/h2>/i)?.[1]);
      if (title) cards.set(path, { path, id: path, title, text: htmlToText(inner),
        date: htmlToText(inner).match(/Posted on (\d+ [a-z]+ 20\d{2})/i)?.[1] });
    }
    if (key === "utrecht" && attrs.includes("list-item__title") &&
      path.startsWith("/en/organisation/working-at-utrecht-university/jobs/")) id = path.split("/").pop();
    if (id && title && !cards.has(id)) cards.set(id, { id, path, title });
  }
  if (!cards.size) throw new Error("No recognized job links at " + key);
  return [...cards.values()];
}

const excludes = /\b(?:fossil|reptiles?|plant|crops?|marine|forest|forestry|ecology|agricultur\w*|quantum|astrophysics|geosciences?|physics unit|veterinary|events officer|administrat\w*)\b/i;
const extraRelevance = /(?:neuronal|neuropsycholog|neuroimmunolog|liver regeneration|cell culture|hematologie|biomolecules|medizin|klinische|medical physics|pancreatic|neurobiol|biostatistics|health|clinical|biomedical|human development|cardiac)/i;
export const academicBoardSources = (Object.keys(academicBoards) as Board[]).map((key): OpportunitySourceConnector => {
  const [name, countryCode, homepage, website] = academicBoards[key];
  return {
    id: "academic-board-" + key, kind: "positions", homepage,
    source: { type: "INSTITUTIONAL_CAREERS", name: name + " research vacancies", verified: true },
    description: "Biomedical and health research vacancies on the official careers board of " + name + ".",
    completeSnapshot: false, intervalMinutes: 480, isEnabled: () => true,
    async collect({ fetch, now, markPartial, log }) {
      const read = await openPublisher(fetch, homepage);
      const html = await read(homepage);
      const unique = new Map(academicCards(key, html).map(card => [card.id, card]));
      const step = key === "oist" ? 1 : 25;
      const pages = key === "oist" ? /href="\?page=(\d+)"/g : /startrow=(\d+)"/g;
      const last = Math.max(0, ...Array.from(html.matchAll(pages), m => Number(m[1])));
      if (last > step * 9) markPartial?.();
      for (let offset = step; offset <= Math.min(last, step * 9); offset += step) {
        const path = key === "oist" ? "?page=" + offset : "?q=&sortColumn=referencedate&sortDirection=desc&startrow=" + offset;
        try {
          const prior = unique.size;
          for (const card of academicCards(key, await read(homepage + path))) unique.set(card.id, card);
          if (prior === unique.size) { markPartial?.(); break; }
        } catch { markPartial?.(); break; }
      }
      const records: OpportunityIngestionRecord[] = [];
      for (const card of unique.values()) {
        if (excludes.test(card.title)) continue;
        // The same Okinawa laboratory advertises this rolling postdoc at two URLs.
        if (key === "oist" && card.path.endsWith("/postdoc-position-availableneuronal-mechanism-critical-period-unit")
          && unique.has("/careers/postdoc-neuronal-mechanism-critical-period-unit")) continue;
        const url = new URL(card.path, homepage);
        if (url.origin !== new URL(homepage).origin) continue;
        const record = toPositionRecord({
          sourceRecordId: card.id, sourceUrl: url.href, applicationUrl: url.href, title: card.title,
          countryCode, organization: { name, countryCode, website, type: key === "vib" || key === "dkfz" ? "RESEARCH_INSTITUTE" : "UNIVERSITY" },
          biomedicalPublisher: key === "dkfz" || extraRelevance.test(card.title),
          subjects: key === "dkfz" ? ["Cancer research"] : [],
          publishedAt: card.date ? englishDate(card.date) : null,
          deadline: card.text && /until the position is filled/i.test(card.text) ? "Rolling" : deadlineFromText(card.text, now),
        });
        if (record) records.push(record);
      }
      if (records.length > 32) markPartial?.();
      const checked = await mapWithConcurrency(records.slice(0,32), 2, async record => {
        if (record.deadline) return record;
        try {
          const page = await read(record.sourceUrl);
          const text = htmlToText(page);
          if (/\b(?:no longer available|applications (?:have )?closed|position has been filled|job has expired)\b/i.test(text)) return null;
          if (!text.toLowerCase().includes(record.title.toLowerCase().slice(0,26))) { markPartial?.(); return null; }
          const structured = page.match(/"validThrough"\s*:\s*"(20\d\d-\d\d-\d\d)/)?.[1];
          const local = text.match(/(?:Solliciteren tot|Due Date:)\s*(\d{1,2})[-.](\d{1,2})[-.](20\d{2})/i);
          const day = local ? [local[3], local[2].padStart(2, "0"), local[1].padStart(2, "0")].join("-") : null;
          const deadline = day ?? structured ?? deadlineFromText(text, now) ?? (/until (?:the position is )?filled/i.test(text) ? "Rolling" : null);
          return { ...record, deadline };
        } catch { markPartial?.(); return null; }
      });
      log(name + ": " + unique.size + " vacancy links checked");
      return checked.filter((record): record is OpportunityIngestionRecord => record !== null);
    },
  };
});
