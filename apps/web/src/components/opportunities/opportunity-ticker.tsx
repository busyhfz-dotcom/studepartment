"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import type { PublicOpportunityTicker } from "@/server/opportunities/public-ticker";
import { OpportunityLocationPicker } from "@/components/forms/opportunity-location-picker";
import { OpportunityFilterSelect } from "@/components/forms/opportunity-filter-select";
import { deadlineClosingSoon, opportunitySubjects } from "@/lib/opportunity-filters";
import type { PositionArtwork } from "@/lib/opportunity-illustration";
import { ControlIcon } from "@/components/design/control-icon";
import { HorizontalScrollbar } from "@/components/design/horizontal-scrollbar";
import { ShareOpportunity } from "./share-opportunity";
import { OpportunitySignals } from "./opportunity-signals";
import { ListingActions } from "./listing-actions";
import { Institution } from "./brand-mark";
import { setMotion, useMotionPreference } from "@/lib/motion-preference";
import { useTickerScroll } from "./use-ticker-scroll";
import styles from "./opportunity-ticker.module.css";

type TickerEntry = {
  id: string;
  kind: "Position" | "Grant";
  artwork: PositionArtwork | "grant";
  title: string;
  organization: string;
  organizationWebsite?: string | null;
  organizationLogoUrl?: string | null;
  deadline: string | null;
  deadlinePrecision?: string;
  deadlineLabel: string;
  closed?: boolean;
  isNew: boolean;
  saves: number;
  saved: boolean;
};

function followOpportunityEdge(event: PointerEvent<HTMLDivElement>) {
  if (event.pointerType !== "mouse" || event.currentTarget.closest('[data-dragging="true"]')) return;
  const bounds = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty("--opportunity-pointer", `${event.clientX - bounds.left}px`);
}

function buildEntries(ticker: PublicOpportunityTicker): TickerEntry[] {
  const positions: TickerEntry[] = ticker.positions.map((item) => ({
    id: item.id,
    kind: "Position",
    artwork: item.artwork ?? "general",
    title: item.title,
    organization: item.countryCode ? `${item.organization} · ${item.countryCode}` : item.organization,
    organizationWebsite: item.organizationWebsite,
    organizationLogoUrl: item.organizationLogoUrl,
    deadline: item.deadline,
    deadlinePrecision: item.deadlinePrecision,
    deadlineLabel: item.deadlineLabel,
    closed: item.closed,
    isNew: Boolean(item.isNew),
    saves: item.saves,
    saved: item.saved,
  }));
  const grants: TickerEntry[] = ticker.grants.map((item) => ({
    id: item.id,
    kind: "Grant",
    artwork: "grant",
    title: item.title,
    organization: item.countryCode ? `${item.organization} · ${item.countryCode}` : item.organization,
    organizationWebsite: item.organizationWebsite,
    organizationLogoUrl: item.organizationLogoUrl,
    deadline: item.deadline,
    deadlinePrecision: item.deadlinePrecision,
    deadlineLabel: item.deadlineLabel,
    closed: item.closed,
    isNew: Boolean(item.isNew),
    saves: item.saves,
    saved: item.saved,
  }));
  const merged: TickerEntry[] = [];
  const max = Math.max(positions.length, grants.length);
  for (let i = 0; i < max; i += 1) {
    if (positions[i]) merged.push(positions[i]);
    if (grants[i]) merged.push(grants[i]);
  }
  return merged.slice(0, 12);
}

function badgeStatus(deadline: string | null): "urgent" | "soon" | "open" {
  if (!deadline) return "open";
  const days = (new Date(deadline).getTime() - Date.now()) / 86_400_000;
  if (days <= 7) return "urgent";
  if (days <= 42) return "soon";
  return "open";
}

const REFRESH_MS = 3 * 60_000;
const DEFAULT_TICKER_FILTERS = new URLSearchParams({ location: "", subject: "" }).toString();

function tickerSignature(ticker: PublicOpportunityTicker) {
  const entries = [...ticker.positions, ...ticker.grants].map(({ id, deadline, saves, saved, artwork, closed }) =>
    `${id}:${deadline ?? ""}:${saves}:${saved}:${artwork ?? ""}:${Boolean(closed)}`);
  return [ticker.stats.totalPositions, ticker.stats.totalGrants, ...entries].join("|");
}

function updatedLabel(value: string | null, now: number) {
  if (!value) return null;
  const minutes = Math.max(0, Math.round((now - new Date(value).getTime()) / 60_000));
  if (minutes < 2) return "updated just now";
  if (minutes < 90) return `updated ${minutes} min ago`;
  return `updated ${Math.round(minutes / 60)} h ago`;
}

/**
 * Keeps the feed current while the page is open: re-reads it every few
 * minutes while the tab is visible, and as soon as the tab is shown again.
 */
function useLiveTicker(initial: PublicOpportunityTicker, location: string, subject: string) {
  const requestParams = new URLSearchParams({ location, subject }).toString();
  const [shown, setShown] = useState("");
  const [failed, setFailed] = useState("");
  const [ticker, setTicker] = useState(initial);
  const [now, setNow] = useState<number | null>(null);
  const lastFetch = useRef(0);
  const signature = useRef(tickerSignature(initial));
  const lastSuccessfulFilters = useRef(initial.available ? DEFAULT_TICKER_FILTERS : "");

  useEffect(() => {
    let cancelled = false;
    lastFetch.current = Date.now();
    async function refresh() {
      lastFetch.current = Date.now();
      try {
        const response = await fetch("/api/v1/opportunities/ticker?" + requestParams, { cache: "no-store" });
        if (!response.ok) throw new Error("The opportunity feed is unavailable.");
        const body = await response.json() as { success: boolean; data?: PublicOpportunityTicker };
        if (cancelled) return;
        if (!body.success || !body.data?.available) throw new Error("The opportunity feed is unavailable.");
        lastSuccessfulFilters.current = requestParams;
        setFailed("");
        setShown(requestParams);
        const next = requestParams + tickerSignature(body.data);
        if (next !== signature.current) {
          signature.current = next;
          setTicker(body.data);
        } else {
          setTicker((current) => ({ ...current, lastCollectedAt: body.data!.lastCollectedAt }));
        }
      } catch {
        if (!cancelled && lastSuccessfulFilters.current !== requestParams) setFailed(requestParams);
      } finally {
        if (!cancelled) setNow(Date.now());
      }
    }
    if (location || subject || shown) void refresh();
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, REFRESH_MS);
    const clock = setInterval(() => setNow(Date.now()), 60_000);
    function onVisible() {
      if (document.visibilityState === "visible" && Date.now() - lastFetch.current > REFRESH_MS) void refresh();
    }
    document.addEventListener("visibilitychange", onVisible);
    const first = setTimeout(() => setNow(Date.now()), 0);
    return () => {
      cancelled = true;
      clearInterval(timer);
      clearInterval(clock);
      clearTimeout(first);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [requestParams, location, subject]);

  const unavailable = failed === requestParams;
  return {
    ticker: unavailable ? { ...ticker, available: false } : ticker,
    filtering: !unavailable && (Boolean(location || subject) || Boolean(shown)) && shown !== requestParams,
    updated: now === null ? null : updatedLabel(ticker.lastCollectedAt, now),
  };
}

/**
 * The hero "desk" widget: a continuously scrolling list of real live
 * opportunities pulled from the public ticker, click-to-expand into a
 * detail panel — same interaction as the design concept, real data instead
 * of the concept's illustrative sample rows.
 */
export function OpportunityTicker({ ticker: initialTicker }: { ticker: PublicOpportunityTicker }) {
  const [personalize, setPersonalize] = useState(false);
  const filterId = useId();
  const [preferences, setPreferences] = useState<{ location:string; subject:string }>();
  useEffect(() => { try {
    const raw=localStorage.getItem("provenant.ticker-filters");
    const saved=raw?JSON.parse(raw):null;
    if(typeof saved?.location==="string"&&typeof saved?.subject==="string") setPreferences(saved);
  } catch {} }, []);
  const location = preferences?.location ?? "";
  const activeSubject = preferences?.subject ?? "";
  const { ticker, updated, filtering } = useLiveTicker(initialTicker, location, activeSubject);
  const entries = filtering || !ticker.available ? [] : buildEntries(ticker);
  const [selected, setSelected] = useState<TickerEntry | null>(null);
  const [paused, setPaused] = useState(false);
  const motionEnabled = useMotionPreference("opportunities");
  const playing = motionEnabled && !paused && !selected;
  const scroll = useTickerScroll(playing, entries.length);
  const duplicateTrack = motionEnabled && scroll.overflowing;
  const artworkKey = entries.map(({ id, artwork }) => `${id}:${artwork}`).join("|");
  const tickerViewport = scroll.viewport;

  function pauseMotion() {
    scroll.stopMotion();
    setPaused(true);
  }

  useEffect(() => {
    const viewport = tickerViewport.current;
    if (!viewport) return;
    const artwork = viewport.querySelectorAll("[data-ticker-artwork]:not([data-artwork-ready])");
    const reveal = (element: Element) => element.setAttribute("data-artwork-ready", "");
    if (typeof IntersectionObserver === "undefined") {
      artwork.forEach(reveal);
      return;
    }

    // Load only visible art and the next artwork entering the ticker.
    const observer = new IntersectionObserver(changes => {
      for (const change of changes) {
        if (!change.isIntersecting) continue;
        reveal(change.target);
        observer.unobserve(change.target);
      }
    }, { root: viewport, rootMargin: "0px 72px" });
    artwork.forEach(element => observer.observe(element));
    return () => observer.disconnect();
  }, [tickerViewport, artworkKey, duplicateTrack]);

  const countryQuery = location ? "&country=" + encodeURIComponent(location) : "";
  function setFeedFilter(key:"location"|"subject", value:string) {
    const next={location,subject:activeSubject,[key]:value};
    setPreferences(next);
    setSelected(null);
    try {localStorage.setItem("provenant.ticker-filters",JSON.stringify(next));} catch {}
  }

  return (
    <aside className={styles.heroDesk} aria-label="Latest position and grant preview">
      <div className={styles.deskHeading}>
        <span className={styles.liveLabel}>{ticker.available ? <i className={styles.liveDot} aria-hidden="true" /> : null}Latest opportunities</span>
        <span>{filtering ? "Updating feed…" : ticker.available ? `Past 30 days · ${ticker.stats.totalPositions.toLocaleString("en")} positions · ${ticker.stats.totalGrants.toLocaleString("en")} grants` : "Feed unavailable"}</span>
        <div className={styles.headingControls} role="group" aria-label="Latest opportunities controls">
        <button type="button" className={styles.personalizeButton} aria-label="Personalize latest opportunities" title="Personalize latest opportunities" aria-controls={filterId} aria-expanded={personalize} onClick={()=>setPersonalize(!personalize)}><ControlIcon name="filter" /></button>
        {scroll.overflowing ? <button
          type="button"
          className={styles.tickerMotionToggle}
          aria-label={playing ? "Pause opportunity motion" : motionEnabled ? "Resume opportunity motion" : "Play opportunity motion"}
          onClick={() => {
            if (playing) {
              pauseMotion();
            } else {
              setSelected(null);
              setPaused(false);
              if (!motionEnabled) setMotion("opportunities", true);
            }
          }}
        >
          <ControlIcon name={playing ? "pause" : "play"} />
        </button> : null}
        </div>
      </div>
      <div id={filterId} className={styles.personalizeReveal} data-open={personalize} inert={!personalize}>
        <div className={styles.personalizeClip}>
          <div className={styles.personalize}>
            <OpportunityLocationPicker key={personalize ? "visible" : "hidden"} label="Latest opportunities location" value={location} onChange={value=>setFeedFilter("location",value)} />
            <OpportunityFilterSelect icon="subject" aria-label="Latest opportunities subject" value={activeSubject} onChange={event=>setFeedFilter("subject",event.target.value)}>
              <option value="">All subjects</option>{opportunitySubjects.map(([id,label])=><option key={id} value={id}>{label}</option>)}
            </OpportunityFilterSelect>
          </div>
        </div>
      </div>
      {entries.length ? (
        <>
        <div
          ref={scroll.viewport}
          id="latest-opportunities-track"
          className={styles.latestList}
          data-manual={scroll.overflowing && !playing}
          data-dragging={scroll.dragging}
          role="group"
          aria-label="Latest opportunities. Drag left or right to browse, or select an opportunity for details."
          tabIndex={scroll.overflowing ? 0 : undefined}
          onPointerEnter={event => { if (event.pointerType === "mouse") scroll.setHovered(true); }}
          onPointerLeave={event => {
            if (event.pointerType === "mouse") scroll.setHovered(false);
            if (!event.currentTarget.hasPointerCapture(event.pointerId)) scroll.endDrag(event);
          }}
          onFocus={() => scroll.setFocused(true)}
          onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) scroll.setFocused(false); }}
          onPointerDown={event => {
            if (!event.isPrimary || event.button !== 0) return;
            pauseMotion();
            scroll.startDrag(event);
          }}
          onPointerMove={scroll.moveDrag}
          onPointerUp={scroll.endDrag}
          onPointerCancel={scroll.endDrag}
          onLostPointerCapture={scroll.endDrag}
          onClickCapture={scroll.blockDragClick}
          onWheel={event => { if (event.deltaX || event.shiftKey) pauseMotion(); }}
          onKeyDown={event => { if (event.key === "ArrowLeft" || event.key === "ArrowRight") pauseMotion(); }}
        >
          <div ref={scroll.track} className={styles.latestTrack}>
            {(duplicateTrack ? [false, true] : [false]).map((duplicate) => (
              <div className={styles.latestGroup} ref={duplicate ? undefined : scroll.firstGroup} aria-hidden={duplicate || undefined} key={duplicate ? "dup" : "orig"}>
                {entries.map((entry, index) => {
                  const status = entry.closed ? "closed" : badgeStatus(entry.deadline);
                  const label = status === "closed" ? "Closed" : status === "urgent" ? "Closing soon" : status === "soon" ? "Plan ahead" : "Time to prepare";
                  const item = {
                    id: entry.id, title: entry.title, type: entry.kind === "Grant" ? "grant" : "position",
                    saves: entry.saves, saved: entry.saved, closed: entry.closed,
                  };
                  return (
                    <div className={styles.tickerItem} data-kind={item.type} key={`${duplicate ? "dup-" : ""}${entry.id}-${index}`} onPointerMove={followOpportunityEdge}>
                    <span
                      className={styles.tickerArtwork}
                      aria-hidden="true"
                      data-ticker-artwork
                      data-artwork-ready={!duplicate && index < 2 ? "" : undefined}
                      style={{ "--ticker-art": `url("/images/opportunities/${entry.artwork}.svg")` } as CSSProperties}
                    />
                    <button
                      type="button"
                      className={styles.latestRow}
                      tabIndex={duplicate ? -1 : undefined}
                      aria-label={`${entry.kind}: ${entry.title}, ${entry.closed ? "closed, " : ""}${entry.deadlineLabel}`}
                      onClick={() => setSelected(entry)}
                    >
                      <span>
                        <span className={styles.kind}>
                          {entry.kind === "Position"
                            ? <ControlIcon name="role" className={styles.kindIcon} />
                            : <svg className={styles.kindIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M3 9h18l-9-5-9 5Zm2 11h14M7 12v5m5-5v5m5-5v5" />
                            </svg>}
                          {entry.kind}{entry.isNew ? <b className={styles.newChip}>New</b> : null}
                        </span>
                        <strong data-original-content>{entry.title}</strong>
                        <small><Institution name={entry.organization} website={entry.organizationWebsite} logoUrl={entry.organizationLogoUrl} /></small>
                      </span>
                      <span className={`${styles.deadline} ${styles[status]}`}>
                        <span className={styles.badge} data-urgent={!entry.closed && deadlineClosingSoon(entry.deadline, entry.deadlinePrecision)}>{label}</span>
                        <time>{entry.deadlineLabel}</time>
                      </span>
                    </button>
                    <div className={styles.tickerShare}><ShareOpportunity item={item} tabIndex={duplicate ? -1 : undefined} /></div>
                    <div className={styles.tickerBookmark}><OpportunitySignals item={item} tabIndex={duplicate ? -1 : undefined} /></div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        <HorizontalScrollbar target={scroll.viewport} controls="latest-opportunities-track" label="Scroll latest opportunities" motion={scroll.motion}
          onManualScroll={pauseMotion} />
        </>
      ) : (
        <p className={styles.latestLoading}>{filtering ? "Loading your feed…" : ticker.available ? "No recent opportunities match this feed." : "The opportunity feed is unavailable right now."} <Link href="/scanner">Explore official sources in Scanner</Link></p>
      )}

      {selected ? (
        <div className={styles.opportunityDetail} role="region" aria-label="Selected opportunity" aria-live="polite">
          <div className={styles.detailTop}>
            <span>{selected.kind}</span>
            <button type="button" aria-label="Close opportunity details" onClick={() => setSelected(null)}>
              <span className={styles.mobileControl} aria-hidden="true">×</span>
              <ControlIcon name="close" className={styles.desktopControl} />
            </button>
          </div>
          <h3>{selected.title}</h3>
          <p><Institution name={selected.organization} website={selected.organizationWebsite} logoUrl={selected.organizationLogoUrl} /></p>
          <div className={styles.detailDeadline}>{selected.closed ? "Closed · " : ""}{selected.deadlineLabel}</div>
          <div className={styles.detailActions}>
            <ListingActions
              item={{id:selected.id,title:selected.title,type:selected.kind==='Grant'?'grant':'position',deadline:selected.deadline,deadlinePrecision:selected.deadlinePrecision,closed:selected.closed}}
              primary={<Link href={`/start?step=detail&kind=${selected.kind === "Grant" ? "grant" : "position"}&opportunity=${encodeURIComponent(selected.id)}${countryQuery}`}>Review this opportunity</Link>}
            />
          </div>
        </div>
      ) : null}

      <div className={styles.deskFooter}>
        <span>Published in the past 30 days{updated ? `, ${updated}` : ""}. <Link href="/sources">See sources</Link></span>
        <Link href="/opportunities">Full search</Link>
      </div>
    </aside>
  );
}
