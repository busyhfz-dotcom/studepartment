"use client";
import { IntroductionVideo } from "@/components/design/introduction-video";
import { rememberOpportunityCountry, useOpportunityCountry } from "@/lib/opportunity-location";
import { LanguagePicker } from "@/components/i18n/language-provider";

import Link from "next/link";
import { Suspense, useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { OpportunityIntelligenceResponse, OpportunityResult } from "@/lib/api-contracts";
import { readOpportunityPage } from "@/lib/opportunity-pagination";
import styles from "./start.module.css";
import { PathIllustration } from './path-illustration';
import { entryKind, entryDeadlineLabel as deadlineLabel, entryLabels as kindLabels, entrySearchParams, type EntryKind as Kind } from './entry-paths';
import { BrandSymbol } from "@/components/design/research-art";
import { ScientificBackdrop } from "@/components/design/scientific-backdrop";
import { BackgroundMotionButton, MicroscopyBackdrop } from "@/components/design/microscopy-backdrop";
import { HorizontalScrollbar } from "@/components/design/horizontal-scrollbar";
import { OpportunityLocationPicker } from "@/components/forms/opportunity-location-picker";
import { OpportunityFilterSelect } from "@/components/forms/opportunity-filter-select";
import { LocationFeature } from "@/components/opportunities/location-feature";
import { Institution } from "@/components/opportunities/brand-mark";
import { OpportunityPager } from "@/components/forms/opportunity-pager";
import { ListingActions } from '@/components/opportunities/listing-actions';
import { opportunitySubjects, positionRoleLabel, positionRoles } from "@/lib/opportunity-filters";
import { AwardBasis, Competition, DueDate, formatAward, ListingEligibility } from "@/components/opportunities/listing-facts";
import { OpportunitySignals } from "@/components/opportunities/opportunity-signals";
import { GrantTable } from '@/components/opportunities/grant-table';
import { ListingIllustration } from "@/components/opportunities/listing-illustration";

type Step = "welcome" | "browse" | "detail" | "next" | "institutions";

function moveGatewayArtwork(event: PointerEvent<HTMLAnchorElement>) {
  if (event.pointerType !== "mouse" || !matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
  const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty("--art-x", `${(event.clientX - left) / width * 12 - 6}px`);
  event.currentTarget.style.setProperty("--art-y", `${(event.clientY - top) / height * 8 - 4}px`);
}

function resetGatewayArtwork(event: PointerEvent<HTMLAnchorElement>) {
  event.currentTarget.style.removeProperty("--art-x");
  event.currentTarget.style.removeProperty("--art-y");
}

function kindOf(type: OpportunityResult["type"]): Kind {
  return type === "grant" || type === "masters-scholarship" || type === "phd-scholarship" || type === "md-scholarship" ? type : "position";
}

function typeLabel(type: OpportunityResult["type"]): string {
  switch (type) {
    case "masters-scholarship": return "Master’s scholarship";
    case "md-scholarship": return "Medical degree scholarship";
    case "phd-scholarship": return "PhD scholarship";
    case "phd":
      return "PhD position";
    case "postdoc":
      return "Postdoctoral researcher";
    case "fellowship":
      return "Research fellowship";
    case "research-assistantship":
      return "Research staff position";
    case "collaboration":
      return "Collaboration";
    case "grant":
      return "Funding call";
    default:
      return type;
  }
}

function TopBar() {
  return (
    <header className={styles.topbar}>
        <Link className={styles.brand} href="/start" aria-label="Provenant home">
          <span className={styles.mark}><BrandSymbol /></span>
          <span>
            provenant<b>.</b>
          </span>
        </Link>
      <nav className={styles.topActions} aria-label="Site navigation">
        <LanguagePicker />
        <Link className={styles.join} href="/auth/sign-in">Sign in</Link>
      </nav>
    </header>
  );
}

function FootBar({ showMotionControl = true }: { showMotionControl?: boolean }) {
  return (
    <footer className={styles.footbar}>
      <span>Provenant · medical research, worldwide</span>
      <Link href="/opportunities">Open the full opportunity search</Link>
      <span>
        <Link href="/about">About</Link> · <Link href="/opportunities/photo-credits">Photo credits</Link> · <Link href="/terms">Terms</Link> · <Link href="/privacy">Privacy</Link>
        {showMotionControl && <> · <BackgroundMotionButton className={styles.backgroundMotion} /></>}
      </span>
    </footer>
  );
}

type StartOptions = { ticker?: ReactNode; initialBrowse?: { query: string; data: OpportunityIntelligenceResponse } };
export function StartLoading({ browse = false }: { browse?: boolean }) {
  return <div className={styles.page}>{browse && <MicroscopyBackdrop />}<TopBar /><main className={styles.wrap}><p role="status">Loading your page…</p></main></div>;
}
export function StartFlow(options: StartOptions) {
  return <Suspense fallback={<StartLoading />}><StartJourney {...options} /></Suspense>;
}

function StartJourney({ ticker, initialBrowse }: StartOptions) {
  const router = useRouter();
  const categoryRail = useRef<HTMLElement>(null);
  const searchParams = useSearchParams();
  const requestedStep = searchParams.get("step");
  const step: Step = requestedStep === "browse" || requestedStep === "detail" || requestedStep === "next" || requestedStep === "institutions" ? requestedStep : "welcome";
  const requestedKind = searchParams.get("kind");
  const kind: Kind = entryKind(requestedKind);
  const query = searchParams.get("q") ?? "";
  const rememberedCountry = useOpportunityCountry();
  const country = searchParams.get("country") ?? rememberedCountry;
  const subject = searchParams.get("subject") ?? "";
  const role = searchParams.get("role") ?? "";
  const grantAudience = kind === "grant" && searchParams.get("career") === "faculty" ? "faculty" : undefined;
  const hasFilters = Boolean(query.trim() || country || subject || (kind === "position" && role) || grantAudience);
  const page = readOpportunityPage(searchParams.get("page"));
  const opportunityId = searchParams.get("opportunity");
  const [browseResult, setBrowseResult] = useState<{ key: string; data?: OpportunityIntelligenceResponse; error?: string }>();
  const [selectedRecord, setSelected] = useState<OpportunityResult | null>(null);
  const selected = selectedRecord?.id === opportunityId ? selectedRecord : null;
  const [detailFailure, setDetailFailure] = useState<string | null>(null);
  const [searchAttempt, setSearchAttempt] = useState(0);
  const previousQuery = useRef(query);
  const browseParams = entrySearchParams(kind, query, country, page, subject, role, grantAudience).toString();
  const browseKey = `${searchAttempt}:${browseParams}`;
  const seeded = searchAttempt === 0 && initialBrowse?.query === browseParams ? initialBrowse.data : undefined;
  const currentBrowse = browseResult?.key === browseKey ? browseResult : undefined;
  const browseData = currentBrowse?.data ?? seeded;
  const loading = step === "browse" && !browseData && !currentBrowse?.error;
  const results = browseData?.results ?? [];
  const total = browseData?.totalMatching ?? 0;
  const searchError = currentBrowse?.error;
  const pagination = browseData?.pagination;

  function setStep(nextStep: Step, changes: Record<string, string> = {}) {
    const params = nextStep === "welcome" ? new URLSearchParams() : new URLSearchParams(searchParams.toString());
    if (nextStep !== "welcome") params.set("step", nextStep);
    for (const [key, value] of Object.entries(changes)) value ? params.set(key, value) : params.delete(key);
    router.push(`/start${params.size ? `?${params}` : ""}`, { scroll: true });
  }

  function setFilter(key: "q" | "country" | "subject" | "role" | "career", value: string) {
    const params = new URLSearchParams(searchParams.toString());
    value ? params.set(key, value) : params.delete(key);
    params.delete("page");
    if (key === "country") rememberOpportunityCountry(value);
    else if (country) params.set("country", country);
    window.history.replaceState(null, "", `/start?${params}`);
  }

  function clearFilters() {
    const params = new URLSearchParams(searchParams.toString());
    for (const key of ["q", "country", "subject", "role", "career", "page"]) params.delete(key);
    rememberOpportunityCountry("");
    window.history.replaceState(null, "", `/start?${params}`);
  }

  function pageHref(nextPage: number) {
    const params = new URLSearchParams(searchParams.toString());
    if (country) params.set("country", country);
    params.set("page", String(nextPage));
    params.delete("opportunity");
    return `/start?${params}#browse-results`;
  }

  useEffect(() => {
    if ((step !== "detail" && step !== "next") || selected) return;
    if (!opportunityId) return;
    const controller = new AbortController();
    fetch(`/api/v1/opportunities?id=${encodeURIComponent(opportunityId)}&includeStale=true&limit=1`, { signal: controller.signal })
      .then((response) => response.json())
      .then((body) => {
        if (controller.signal.aborted) return;
        const item = body?.success ? body.data.results.find((item: OpportunityResult) => item.id === opportunityId) : null;
        if (item) setSelected(item);
        setDetailFailure(item ? null : opportunityId);
      })
      .catch(() => { if (!controller.signal.aborted) setDetailFailure(opportunityId); });
    return () => controller.abort();
  }, [step, opportunityId, selected]);

  useEffect(() => {
    const typing = previousQuery.current !== query;
    previousQuery.current = query;
    if (step !== "browse" || seeded) return;
    const controller = new AbortController();

    function search() {
      fetch(`/api/v1/opportunities?${browseParams}`, { signal: controller.signal })
      .then((response) => response.json())
      .then((body) => {
        if (controller.signal.aborted) return;
        if (!body?.success) throw new Error(body.error?.message || "The opportunity search could not be completed.");
        setBrowseResult({ key: browseKey, data: body.data });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setBrowseResult({ key: browseKey, error: error instanceof Error ? error.message : "Connection interrupted. Try again." });
      });
    }
    const timeout = typing ? window.setTimeout(search, 180) : undefined;
    if (!typing) search();

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [step, query, browseParams, browseKey, seeded]);

  function openBrowse(nextKind: Kind) {
    setStep("browse", { kind: nextKind, q: "", country, opportunity: "", page: "" });
  }

  function openDetail(item: OpportunityResult) {
    setSelected(item);
    setDetailFailure(null);
    setStep("detail", { opportunity: item.id, country });
  }

  if (step === "welcome") {
    return (
      <div className={`${styles.page} ${styles.gatewayPage}`}>
        <ScientificBackdrop className={styles.scienceBackdrop} showTranscript />
        <TopBar />
        <main className={styles.gatewayWelcome}>
          <div className={styles.gatewayIntro}>
            <h1>Research careers &amp; funding</h1>
          </div>
          <div className={styles.gatewayGrid}>
            <Link href="/start?step=browse" className={`${styles.gatewayCard} ${styles.gatewayFind}`} onPointerMove={moveGatewayArtwork} onPointerLeave={resetGatewayArtwork}>
              <span className={styles.gatewayAudience}>For researchers &amp; future researchers</span>
              <span className={styles.gatewayArt}><PathIllustration /></span>
              <h2>Find grant &amp; position</h2>
              <p>Explore scholarships, research funding and roles for every stage of your research career.</p>
              <span className={styles.gatewayAction}>Explore opportunities</span>
            </Link>
            <IntroductionVideo />
            <Link href="/start?step=institutions" className={`${styles.gatewayCard} ${styles.gatewayPost}`} onPointerMove={moveGatewayArtwork} onPointerLeave={resetGatewayArtwork}>
              <span className={styles.gatewayAudience}>For laboratories &amp; institutions</span>
              <span className={styles.gatewayArt}><PathIllustration posting /></span>
              <h2>Post a position</h2>
              <p>Introduce your research team and invite qualified researchers to become part of its next chapter.</p>
              <span className={styles.gatewayAction}>Share an opportunity</span>
            </Link>
          </div>
          <p className={styles.gatewayReassurance}>Explore freely. Create an account when you are ready to save an opportunity or publish a position.</p>
        </main>
        <FootBar />
      </div>
    );
  }

  if (step === "institutions") {
    return (
      <div className={styles.page}>
        <TopBar />
        <main className={`${styles.wrap} ${styles.institutionPage} ${styles.fade}`}>
          <button type="button" className={styles.back} onClick={() => setStep("welcome")}>
            ← Back to choices
          </button>
          <span className={styles.eyebrow}>For institutions</span>
          <h1 className={styles.serif}>Introduce your lab’s next research opportunity.</h1>
          <p>
            Describe the role, the research and how to apply. An institutional profile helps candidates understand
            the team behind the opportunity. Laboratories, universities and other research institutions can manage
            their positions from one workspace.
          </p>
          <Link className={styles.primary} href="/auth/sign-in?kind=institution&callbackUrl=%2Forganization%2Fprofile">
            Continue to the institutional workspace
          </Link>
          <Link className={styles.postingExisting} href="/organization/profile">Already have an institutional account? Open your posting workspace</Link>
          <ul className={styles.postingNotes}><li>Introduce your institution and research focus.</li><li>Provide a clear role description, deadline and application route.</li><li>Review and publish positions from your organization profile.</li></ul>
        </main>
        <FootBar showMotionControl={false} />
      </div>
    );
  }

  if (step === "browse") {
    const isGrant = kind === "grant";
    const isPosition = kind === "position";
    const doctoralFunding = kind === "phd-scholarship" || kind === "md-scholarship" || kind === "md-phd-scholarship";
    return (
      <div className={styles.page}>
        <MicroscopyBackdrop />
        <TopBar />
        <main className={`${styles.wrap} ${styles.browse}`}>
          {ticker}
          <h1 className={styles.srOnly}>Browse research opportunities</h1>
          <nav ref={categoryRail} id="opportunity-categories" className={styles.routeSwitch} data-doctoral-open={doctoralFunding} aria-label="Opportunity type">
            <button
              type="button"
              aria-pressed={isPosition}
              className={`${styles.routeTile} ${isPosition ? styles.active : ""}`}
              onClick={() => openBrowse("position")}
            >
              <span>
                <b>Positions</b>
                <small>Research roles</small>
              </span>
            </button>
            <button
              type="button"
              aria-pressed={isGrant}
              className={`${styles.routeTile} ${isGrant ? styles.active : ""}`}
              onClick={() => openBrowse("grant")}
            >
              <span>
                <b>Grants</b>
                <small>Research funding</small>
              </span>
            </button>
            <button type="button" aria-pressed={kind === "masters-scholarship"}
              className={`${styles.routeTile} ${kind === "masters-scholarship" ? styles.active : ""}`}
              onClick={() => openBrowse("masters-scholarship")}>
              <span><b>{kindLabels["masters-scholarship"]}</b><small>Degree funding</small></span>
            </button>
            <div className={styles.routeBranch}>
              <button type="button" aria-pressed={kind === "phd-scholarship"} aria-expanded={doctoralFunding}
                aria-controls="doctoral-funding-options"
                className={`${styles.routeTile} ${kind === "phd-scholarship" ? styles.active : ""}`}
                onClick={() => {
                  if (kind !== "phd-scholarship") openBrowse("phd-scholarship");
                }}>
                <span><b>{kindLabels["phd-scholarship"]}</b><small>Degree funding</small></span>
                <span className={styles.routeChevron} aria-hidden="true" />
              </button>
              <div className={styles.routeChildren} id="doctoral-funding-options" role="group"
                aria-label="Medical degree funding" hidden={!doctoralFunding}>
                <button type="button" aria-pressed={kind === "md-scholarship"}
                  className={`${styles.routeTile} ${kind === "md-scholarship" ? styles.active : ""}`}
                  onClick={() => openBrowse("md-scholarship")}>
                  <span><b>MD scholarships</b><small>Medical degree funding</small></span>
                </button>
                <button type="button" aria-pressed={kind === "md-phd-scholarship"}
                  className={`${styles.routeTile} ${kind === "md-phd-scholarship" ? styles.active : ""}`}
                  onClick={() => openBrowse("md-phd-scholarship")}>
                  <span><b>MD-PhD funding</b><small>Physician-scientist training</small></span>
                </button>
              </div>
            </div>
          </nav>
          <HorizontalScrollbar target={categoryRail} controls="opportunity-categories" label="Scroll opportunity categories" />
          <div className={styles.routeLinks}><Link href="/opportunities/directory">Programme & conference directory</Link></div>

          {kind==='masters-scholarship' && <aside className={styles.sourceGuidance}><strong>Consider the programme as well as the award.</strong><p>DAAD programmes are included in these results. Erasmus Mundus funding is offered through individual consortia; check each programme’s current scholarship availability.</p><a href="https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en" target="_blank" rel="noopener noreferrer">Explore the official Erasmus Mundus catalogue</a></aside>}
          {kind==='md-phd-scholarship' && <aside className={styles.sourceGuidance}><strong>Support for the physician-scientist route.</strong><p>NIH F30 fellowships support students already enrolled in eligible dual-degree programmes. Check citizenship or residency, enrolment and sponsor requirements. T32 awards fund institutions; trainee places are offered by the participating programmes.</p><a href="https://www.cancer.gov/grants-training/training/funding/f30" target="_blank" rel="noopener noreferrer">Understand the F30 route</a><a href="https://grants.nih.gov/funding/activity-codes/T32" target="_blank" rel="noopener noreferrer">Explore institutional training through T32</a></aside>}

          <div className={styles.filterRow} data-three-filters={isPosition || isGrant}>
            <input
              className={styles.searchbox}
              aria-label="Search opportunities"
              placeholder="Search a topic, role or institution"
              value={query}
              onChange={(event) => {
                setFilter("q", event.target.value);
              }}
            />
            <OpportunityLocationPicker value={country}
              onChange={(value) => setFilter("country", value)} />
            <OpportunityFilterSelect icon="subject" aria-label="Subject" value={subject} onChange={event => setFilter("subject", event.target.value)}>
              <option value="">Any subject</option>
              {opportunitySubjects.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </OpportunityFilterSelect>
            {isPosition ? <OpportunityFilterSelect icon="role" aria-label="Position role" value={role} onChange={event => setFilter("role", event.target.value)}>
              <option value="">Any role</option>
              {Object.entries(positionRoles).map(([id, data]) => <option key={id} value={id}>{data.label}</option>)}
            </OpportunityFilterSelect> : null}
            {isGrant ? <OpportunityFilterSelect icon="role" aria-label="Grant audience" value={grantAudience ?? ""} onChange={event => setFilter("career", event.target.value)}>
              <option value="">All grants</option>
              <option value="faculty">Group leaders &amp; PIs</option>
            </OpportunityFilterSelect> : null}
          </div>

          <LocationFeature value={country} />

          <div className={styles.listHead}>
            <div>
              <span className={styles.eyebrow}>{isGrant ? "Funding calls" : isPosition ? "Research roles" : "Degree scholarships"}</span>
              <h2>
                {loading ? "Searching…" : searchError ? "Results unavailable" : <>{total.toLocaleString("en")} <span>{total === 1 ? "opportunity" : "opportunities"}</span></>}
              </h2>
            </div>
            {hasFilters ? <button type="button" className={styles.clearFilters} onClick={clearFilters}>Clear search filters</button>
              : <p>{kind.includes("scholarship") ? "Funding programmes: confirm country-specific eligibility and application windows at the original source." : "Current listings, each linked to its original source."}</p>}
          </div>

          <div className={styles.results} id="browse-results" aria-busy={loading}>
            {searchError ? <div className={styles.empty} role="alert">{searchError} <button type="button" className={styles.primary} onClick={() => setSearchAttempt((value) => value + 1)}>Retry search</button></div> : null}
            {!loading && !searchError && results.length === 0 ? (
              <div className={styles.empty}><p>{hasFilters ? "No opportunities match these filters. Try fewer filters or browse original sources." : `No current ${kindLabels[kind]} are listed.`}</p><Link href="/scanner">Explore official sources in Scanner →</Link></div>
            ) : (
              kind === 'grant' ? (!loading&&!searchError?<GrantTable items={results} params={entrySearchParams(kind,query,country,page,subject,role,grantAudience).toString()} onReview={openDetail}/>:null) : results.map((item) => (
                <article className={styles.result} data-listing-art-surface="result" key={item.id}>
                  <ListingIllustration item={item} className={styles.resultArtwork} />
                  <div className={styles.resultMain}>
                    <div className={styles.tags}>
                      <span>{(isPosition && positionRoleLabel(item.title)) || typeLabel(item.type)}</span>
                      <span data-original-content>{item.location}</span>
                    </div>
                    <h3 data-original-content>{item.title}</h3>
                    <p><Institution name={item.organization} website={item.organizationWebsite} logoUrl={item.organizationLogoUrl} /></p>
                    {item.researchInterests.length ? <p className={styles.subjects} data-original-content>{item.researchInterests.slice(0, 4).join(" · ")}</p> : null}
                    {item.publishedEligibility ? <p className={styles.subjects}><strong>Eligibility</strong> · <ListingEligibility item={item} /></p> : null}
                    {item.competition ? <p className={styles.subjects}><Competition item={item} /></p> : null}
                    {item.closed ? null : <a className={styles.applyNow} href={item.applicationUrl || item.sourceUrl} target="_blank" rel="noopener noreferrer">Apply now</a>}
                  </div>
                  <div className={styles.resultSignals}><OpportunitySignals item={item} /></div>
                  <div className={styles.resultSide}>
                    <div className={styles.resultDue}><DueDate item={item} /></div>
                    <div className={styles.resultControls}>
                    <ListingActions item={item} primary={<button type="button" onClick={() => openDetail(item)} aria-label={`Review ${item.title}`}>
                      Review details
                    </button>} />
                    </div>
                  </div>
                </article>
              ))
            )}
            {pagination ? <OpportunityPager pagination={pagination} pageHref={pageHref} /> : null}
          </div>
        </main>
        <FootBar />
      </div>
    );
  }

  if (step === "detail" && selected) {
    const isGrant = kindOf(selected.type) === "grant";
    const isScholarship = selected.type.includes("scholarship") || kind === "md-phd-scholarship";
    const recordLabel = isScholarship ? "scholarship" : isGrant ? "grant" : "position";
    const applyHref = selected.applicationUrl || selected.sourceUrl;
    return (
      <div className={styles.page}>
        <MicroscopyBackdrop />
        <TopBar />
        <section className={styles.heroCompact}>
          <div className={styles.wrap}>
            <button type="button" className={styles.back} onClick={() => {
              setStep("browse");
            }}>
              ← Back to {kindLabels[kind]}
            </button>
            <h1 data-original-content className={styles.serif}>{selected.title}</h1>
            <p><Institution name={selected.organization} website={selected.organizationWebsite} logoUrl={selected.organizationLogoUrl} /> <span data-original-content>{[selected.location, deadlineLabel(selected)].filter(Boolean).join(" · ")}</span></p>
          </div>
        </section>
        <main className={`${styles.wrap} ${styles.detail} ${styles.fade}`}>
          <div className={styles.detailGrid}>
            <article className={styles.detailMain}>
              <span className={styles.eyebrow}>
                {typeLabel(selected.type)} / {selected.location}
              </span>
              {selected.description ? (
                <>
                  <h2>About this {isScholarship ? "scholarship" : isGrant ? "funding call" : "role"}</h2>
                  <p data-original-content>{selected.description}</p>
                </>
              ) : null}
              <p><strong>Eligibility</strong> · <ListingEligibility item={selected} /></p>
              <p><strong>Competition</strong> · <Competition item={selected} /></p>
              {selected.grant ? <>
                <div className={styles.fundingAmounts}>
                  <div><strong>Award min</strong><span>{formatAward(selected.grant.awardMin, selected.grant.currency)}</span></div>
                  <div><strong>Award max</strong><span>{formatAward(selected.grant.awardMax, selected.grant.currency)}</span></div>
                </div>
                <AwardBasis grant={selected.grant} />
              </> : null}
              {selected.eligibilityReasons.length ? (
                <>
                  <h2>Eligibility at a glance</h2>
                  <ul>
                    {selected.eligibilityReasons.map((reason) => (
                      <li key={reason}>{reason}</li>
                    ))}
                  </ul>
                </>
              ) : null}
              {selected.reasons.length ? (
                <>
                  <h2>Why this came up</h2>
                  <ul>
                    {selected.reasons.map((reason) => (
                      <li key={reason}>{reason}</li>
                    ))}
                  </ul>
                </>
              ) : null}
              <a className={styles.official} href={selected.closed ? selected.sourceUrl : applyHref} target="_blank" rel="noopener noreferrer">
                {selected.closed ? "Review original source" : "Apply now"}
              </a>
              <p className={styles.smallprint}>
                Source: {selected.source.name} · last verified {new Date(selected.lastVerifiedAt).toLocaleDateString()}
              </p>
            </article>
            <aside className={styles.detailSide}>
              <span className={styles.eyebrow}>Your next move</span>
              <h3>Keep this on your radar.</h3>
              <p>
                Save this {recordLabel} to come back to it and keep an eye on the deadline. A free
                profile also keeps your CV ready for when you apply.
              </p>
              <div className={styles.detailActions}>
                <DueDate item={selected} />
                <OpportunitySignals key={selected.id} item={selected} recordView />
                <ListingActions item={selected} primary={<button type="button" onClick={() => setStep("next")}>
                  Track this {recordLabel}
                </button>} />
                <a className={styles.sub} href={applyHref} target="_blank" rel="noopener noreferrer">View contact details at source</a>
              </div>
              <p className={styles.smallprint}>
                We only show contact details when the original listing includes them. Applications always go through
                the host&apos;s own portal.
              </p>
            </aside>
          </div>
        </main>
        <FootBar />
      </div>
    );
  }

  if (step === "next" && selected) {
    const isGrant = kindOf(selected.type) === "grant";
    const isScholarship = selected.type.includes("scholarship") || kind === "md-phd-scholarship";
    const trackingHref = `/opportunities/saved?save=${encodeURIComponent(selected.id)}`;
    return (
      <div className={styles.page}>
        <MicroscopyBackdrop />
        <TopBar />
        <main className={`${styles.next} ${styles.fade}`}>
          <button type="button" className={styles.back} onClick={() => setStep("detail")}>
            ← Back to opportunity
          </button>
          <div className={styles.nextHero}>
            <span className={styles.eyebrow}>A good next step</span>
            <h1 className={styles.serif}>
              Have your profile <em>ready</em> to go.
            </h1>
            <p>
              You can keep browsing without an account. You&apos;ll need one to save this{" "}
              {isScholarship ? "scholarship or fellowship" : isGrant ? "grant" : "position"}, store your documents or contact a researcher.
            </p>
          </div>
          <div className={styles.nextGrid}>
            <section className={styles.nextCard}>
              <h2>Your researcher profile</h2>
              <p>
                Add your CV{isGrant ? " or funder biosketch" : ""}, research interests and experience once, then reuse
                them for every application.
              </p>
              <p className={styles.smallprint}>Your documents remain private unless you choose to share them.</p>
            </section>
            <section className={styles.nextCard}>
              <h2>{isScholarship ? "Programme enquiries" : isGrant ? "Funder enquiry" : "Research enquiry"}</h2>
              <p>
                {isScholarship
                  ? "Check the programme’s eligibility and application instructions. Contact its named admissions or funding office if you need clarification."
                  : isGrant
                  ? "Contact the named Programme Officer when the funding call lists one."
                  : "If the vacancy invites it, send a concise Expression of Interest to the Principal Investigator or named lab contact."}
              </p>
              <p className={styles.smallprint}>
                Saving an opportunity does not apply for it. Apply through the official portal linked on the listing.
              </p>
            </section>
          </div>
          <div className={styles.planIntro}>
            <span className={styles.eyebrow}>Plans</span>
            <h2>Track what matters to you.</h2>
            <p>Your profile and application tracking are free. Pro adds research tools for when you need them.</p>
          </div>
          <div className={styles.plans}>
            <section className={styles.plan}>
              <span className={styles.label}>Free</span>
              <strong>Everything you need to start</strong>
              <div className={styles.big}>Profile and application tracking</div>
              <small>Save opportunities, track application stages and keep your research experience ready.</small>
              <Link className={styles.primary} href={trackingHref}>
                Continue with Free
              </Link>
            </section>
            <section className={`${styles.plan} ${styles.premium}`}>
              <span className={styles.label}>Pro</span>
              <strong>Deeper research tools</strong>
              <div className={styles.big}>Assistant, Evidence Graph and introductions</div>
              <small>Ask the Research Assistant, see how a researcher&apos;s work connects and request introductions.</small>
              <Link className={styles.primary} href="/billing">View Pro plans</Link>
            </section>
          </div>
        </main>
        <FootBar />
      </div>
    );
  }

  // Restore the selected public listing after refresh without changing the route.
  return (
    <div className={styles.page}>
      <MicroscopyBackdrop />
      <TopBar />
      <main className={`${styles.wrap} ${styles.fade}`} style={{ padding: "60px 0" }}>
        {opportunityId && detailFailure !== opportunityId ? <p role="status">Loading opportunity details…</p> : (
          <>
            <p role="alert">This opportunity is unavailable. You can return to your search or retry this page.</p>
            <button type="button" className={styles.primary} onClick={() => setStep("browse")}>Back to results</button>
          </>
        )}
      </main>
      <FootBar />
    </div>
  );
}
