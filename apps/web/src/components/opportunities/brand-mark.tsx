import { findInstitutionMark } from "@/lib/institution-mark";
import styles from "./brand-mark.module.css";

function MarkTile({ mark, className }: { mark: NonNullable<ReturnType<typeof findInstitutionMark>>; className?: string }) {
  const src = "slot" in mark
    ? `${mark.src.replace(/\/([^/]+)\.webp$/, "/tiles/$1")}/${mark.slot}.webp`
    : mark.src;
  // eslint-disable-next-line @next/next/no-img-element -- locally sized logo crops and uploaded logos
  return <img className={className ?? styles.tile} src={src} alt="" width={22} height={22}
    loading="lazy" decoding="async" style={{ objectFit: "contain" }} />;
}

export function InstitutionalMark({ name, website, className }: { name: string; website?: string | null; className?: string }) {
  const mark = findInstitutionMark(name, website);
  return mark ? <MarkTile mark={mark} className={className} /> : null;
}

export function Institution({ name, website, logoUrl, showFallback = true }: { name: string; website?: string | null; logoUrl?: string | null; showFallback?: boolean }) {
  const mark = findInstitutionMark(name, website, logoUrl);
  if (!mark && !showFallback) return <span data-original-content>{name}</span>;
  const initials = name.trim().split(/[\s–,&-]+/).filter(Boolean).slice(0, 2).map(word => Array.from(word)[0]).join("").toUpperCase();
  return <span className={styles.institution} data-original-content>
    <span className={styles.mark}>
      <span className={styles.initials} aria-hidden="true">{initials}</span>
      {mark ? <MarkTile mark={mark} /> : null}
    </span>
    <span className={styles.name}>{name}</span>
  </span>;
}

const appMarks = ["Gmail", "Outlook", "LinkedIn", "X", "Slack", "GoogleCalendar"] as const;
type App = typeof appMarks[number];

export function AppMark({ app }: { app: App }) {
  // eslint-disable-next-line @next/next/no-img-element -- small logos in labelled action buttons
  return <img className={styles.app} src={"/images/apps/" + app + ".webp"} width={19} height={19} alt="" />;
}
