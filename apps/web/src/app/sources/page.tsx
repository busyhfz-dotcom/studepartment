import type { Metadata } from "next";
import Link from "next/link";
import { ProductShell } from "@/components/shell/product-shell";
import { getShellViewer } from "@/server/auth/shell-viewer";
import { opportunitySources } from "@/server/opportunities/sources/registry";
import { getOpportunitySourceStatus, type PublicSourceStatus } from "@/server/opportunities/sources/sync";
import { LISTING_STALE_AFTER_DAYS } from "@/server/opportunities/countries";
import styles from "../scanner/scanner.module.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Data sources",
  description: "The funders and employers whose open positions and funding calls appear in Provenant, and how often each is checked.",
  alternates: { canonical: "/sources" },
};

async function loadSources(): Promise<PublicSourceStatus[]> {
  try {
    return await getOpportunitySourceStatus();
  } catch {
    return opportunitySources.map((connector) => ({
      id: connector.id,
      name: connector.source.name,
      kind: connector.kind,
      homepage: connector.homepage,
      description: connector.description,
      enabled: connector.isEnabled(process.env),
      activeListings: 0,
      newToday: 0,
      intervalMinutes: connector.intervalMinutes,
      lastSyncedAt: null,
      lastStatus: null,
    }));
  }
}

function frequencyLabel(minutes: number) {
  if (minutes < 60) return `Checked every ${minutes} minutes`;
  if (minutes === 60) return "Checked hourly";
  return `Checked every ${Math.round(minutes / 60)} hours`;
}

function syncedLabel(source: PublicSourceStatus) {
  if (!source.lastSyncedAt) return "First check pending";
  if (source.lastStatus === "pending") return "Refresh queued · earlier listings retained";
  const minutes = Math.max(0, Math.round((Date.now() - new Date(source.lastSyncedAt).getTime()) / 60_000));
  const ago = minutes < 2 ? "just now" : minutes < 90 ? `${minutes} min ago` : minutes < 48 * 60 ? `${Math.round(minutes / 60)} h ago` : `${Math.round(minutes / 1440)} days ago`;
  if (source.lastStatus === "partial") return `Partial check ${ago} · earlier listings retained`;
  return source.lastStatus === "failed" ? `Source unreachable ${ago}; retrying` : `Last checked ${ago}`;
}

export default async function SourcesPage() {
  const [viewer, sources] = await Promise.all([getShellViewer(), loadSources()]);
  const groups = [
    { kind: "scholarships" as const, label: "Scholarships", intro: "Master’s and doctoral funding publishers. Some programme deadlines depend on nationality; confirm the current round at the source." },
    { kind: "grants" as const, label: "Funding calls", intro: "Official funders' databases, read through the public APIs they publish." },
    { kind: "positions" as const, label: "Positions", intro: "Employers' own job feeds and open job boards that allow reuse of their listings." },
  ];

  return (
    <ProductShell {...viewer}>
      <div className={styles.shell}>
        <header className={styles.header}>
          <span className="eyebrow">Data sources</span>
          <h1>Where Provenant&apos;s listings come from.</h1>
          <p className="lede">
            Provenant reads open positions and funding calls directly from the publishers below, using the official
            APIs and feeds they provide. Every listing links back to its source, and we leave out sites that ask not to
            be crawled.
          </p>
        </header>

        {groups.map((group) => (
          <section className={styles.category} key={group.kind}>
            <div className={styles.categoryHeading}>
              <h2>{group.label}</h2>
              <p>{group.intro}</p>
            </div>
            <div className={styles.sourceGrid}>
              {sources.filter((source) => source.kind === group.kind).map((source) => (
                <a className={styles.sourceCard} href={source.homepage} key={source.id} rel="noreferrer noopener" target="_blank">
                  <div className={styles.sourceTop}>
                    <strong>{source.name}</strong>

                  </div>
                  <p>{source.description}</p>
                  <div className={styles.sourceMeta}>
                    <span>
                      {source.enabled ? `${source.activeListings.toLocaleString("en")} ${source.kind === "scholarships" ? "listed records" : "open listings"}` : "Not connected yet"}
                      {source.enabled && source.newToday ? ` · ${source.newToday.toLocaleString("en")} new in 24 hours` : ""}
                    </span>
                    <span>{source.enabled ? `${frequencyLabel(source.intervalMinutes)} · ${syncedLabel(source)}` : "Awaiting access key"}</span>
                  </div>
                </a>
              ))}
            </div>
          </section>
        ))}

        <section className={styles.category}>
          <div className={styles.categoryHeading}>
            <h2>How listings are kept current</h2>
            <p>What happens between the publisher and your search results.</p>
          </div>
          <ul className={styles.notes}>
            <li>Each connected source has its own check interval. Use the last-check time above to see how recent that source is.</li>
            <li>If a source cannot be reached, it is tried again within 30 minutes and its listings stay up in the meantime.</li>
            <li>Dated listings remain in search until their published deadline or a confirmed closure. Listings without a date are checked for removal or expire from search after {LISTING_STALE_AFTER_DAYS} days without a source update.</li>
            <li>Deadlines, eligibility and funding amounts are taken from the publisher. Always confirm them on the official page before you apply.</li>
            <li>For publishers outside the connected feeds above, use their official listings through <Link href="/scanner">Scanner</Link>.</li>
          </ul>
        </section>
      </div>
    </ProductShell>
  );
}
