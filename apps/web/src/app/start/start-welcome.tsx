"use client";

import Link from "next/link";
import type { PointerEvent } from "react";
import { IntroductionVideo } from "@/components/design/introduction-video";
import { ScientificBackdrop } from "@/components/design/scientific-backdrop";
import { PathIllustration } from "./path-illustration";
import { FootBar, TopBar } from "./start-shell";
import styles from "./start.module.css";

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

export function StartWelcome() {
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
