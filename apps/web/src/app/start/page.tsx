import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { OpportunityTicker } from "@/components/opportunities/opportunity-ticker";
import { readOpportunityPage } from "@/lib/opportunity-pagination";
import { discoverOpportunities } from "@/server/opportunities/intelligence";
import { getPublicOpportunityTicker } from "@/server/opportunities/public-ticker";
import { parseOpportunityQuery } from "@/server/opportunities/query";
import { entryKind, entrySearchParams } from "./entry-paths";
import { StartFlow, StartLoading } from "./start-flow-client";
import { StartWelcome } from "./start-welcome";
import styles from "@/components/opportunities/opportunity-ticker.module.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Research opportunities and institutional hiring",
  alternates: { canonical: "/start" },
  description:
    "Explore scholarships, research positions and funding, or introduce your institution’s next research opportunity. Browse Provenant without an account.",
};

/** Two public entry routes, backed by the live opportunity feed and institutional workspace. */
export default async function StartPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  if (params.step === "paths") {
    const query = new URLSearchParams({ step: "browse" });
    for (const key of ["kind", "country", "q"] as const) {
      if (typeof params[key] === "string" && params[key]) query.set(key, params[key]);
    }
    redirect(`/start?${query}`);
  }
  if (params.step !== "browse") {
    return params.step === "detail" || params.step === "next" || params.step === "institutions"
      ? <StartFlow />
      : <StartWelcome />;
  }
  const value = (key: string) => {
    const field = params[key];
    return typeof field === "string" ? field : "";
  };
  const query = entrySearchParams(
    entryKind(value("kind")), value("q"), value("country"), readOpportunityPage(value("page")),
    value("subject"), value("role"), value("career") === "faculty" ? "faculty" : undefined,
  );
  const results = discoverOpportunities(parseOpportunityQuery(query)).catch(error => {
    console.error("[start] Initial search failed", error);
    return undefined;
  });
  const ticker = getPublicOpportunityTicker();
  return <Suspense fallback={<StartLoading browse />}>
    <BrowsePage query={query.toString()} results={results} ticker={ticker} />
  </Suspense>;
}

async function BrowsePage({ query, results, ticker }: {
  query: string;
  results: Promise<Awaited<ReturnType<typeof discoverOpportunities>> | undefined>;
  ticker: ReturnType<typeof getPublicOpportunityTicker>;
}) {
  const data = await results;
  return <StartFlow initialBrowse={data && { query, data }}
    ticker={<Suspense fallback={<div className={`${styles.heroDesk} ${styles.pendingFeed}`} role="status">
      <p className={styles.latestLoading}>Loading latest opportunities…</p>
    </div>}><LiveFeed ticker={ticker} /></Suspense>} />;
}

async function LiveFeed({ ticker }: { ticker: ReturnType<typeof getPublicOpportunityTicker> }) {
  return <OpportunityTicker ticker={await ticker} />;
}
