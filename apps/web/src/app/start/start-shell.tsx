import Link from "next/link";
import { LanguagePicker } from "@/components/i18n/language-provider";
import { BrandSymbol } from "@/components/design/research-art";
import { BackgroundMotionButton } from "@/components/design/microscopy-backdrop";
import styles from "./start.module.css";

export function TopBar() {
  return (
    <header className={styles.topbar}>
      <Link className={styles.brand} href="/start" aria-label="Provenant home">
        <span className={styles.mark}><BrandSymbol /></span>
        <span>provenant<b>.</b></span>
      </Link>
      <nav className={styles.topActions} aria-label="Site navigation">
        <LanguagePicker />
        <Link className={styles.join} href="/auth/sign-in">Sign in</Link>
      </nav>
    </header>
  );
}

export function FootBar({ showMotionControl = true }: { showMotionControl?: boolean }) {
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
