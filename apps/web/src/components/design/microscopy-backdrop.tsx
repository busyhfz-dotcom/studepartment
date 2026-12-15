"use client";

import { setMotion, useMotionPreference } from "@/lib/motion-preference";
import { preload } from "react-dom";
import styles from "./microscopy-backdrop.module.css";

export function MicroscopyBackdrop({ tone = "dark" }: { tone?: "dark" | "light" }) {
  preload("/images/opportunity-microscopy.webp", { as: "image", fetchPriority: "low" });
  const playing = useMotionPreference("background");

  return (
    <div
      className={`${styles.backdrop} ${styles[tone]}`}
      data-microscopy-backdrop
      data-playing={playing}
      aria-hidden="true"
    >
      <span className={`${styles.specimen} ${styles.ciliate}`} />
      <span className={`${styles.specimen} ${styles.bacilli}`} />
      <span className={`${styles.specimen} ${styles.virion}`} />
    </div>
  );
}

export function BackgroundMotionButton({ className }: { className?: string }) {
  const playing = useMotionPreference("background");
  const label = playing ? "Pause background motion" : "Play background motion";

  return (
    <button
      className={className ?? styles.button}
      type="button"
      aria-label={label}
      title={label}
      onClick={() => setMotion("background", !playing)}
    >
      {className ? (playing ? "Pause motion" : "Play motion") : (
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
          {playing ? (
            <path d="M8 5a1 1 0 0 1 1 1v12a1 1 0 1 1-2 0V6a1 1 0 0 1 1-1Zm8 0a1 1 0 0 1 1 1v12a1 1 0 1 1-2 0V6a1 1 0 0 1 1-1Z" />
          ) : (
            <path d="M8 5.8a.8.8 0 0 1 1.2-.7l10 6.2a.8.8 0 0 1 0 1.4l-10 6.2a.8.8 0 0 1-1.2-.7V5.8Z" />
          )}
        </svg>
      )}
    </button>
  );
}
