"use client";

import { useEffect, useRef, type RefObject } from "react";
import styles from "./horizontal-scrollbar.module.css";

export type ScrollbarMotion = { position: number | null; update?: () => void };

export function HorizontalScrollbar({ target, controls, label, onManualScroll, motion }: {
  target: RefObject<HTMLElement | null>;
  controls: string;
  label: string;
  onManualScroll?: () => void;
  motion?: RefObject<ScrollbarMotion>;
}) {
  const railRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const viewport = target.current;
    const rail = railRef.current;
    const input = inputRef.current;
    if (!viewport || !rail || !input) return;
    const playback = motion?.current;
    let max = 0;
    let travel = 0;
    let rtl = false;

    const syncPosition = () => {
      const offset = playback?.position ?? viewport.scrollLeft;
      const position = max > 0 ? Math.min(Math.abs(offset) / max, 1) : 0;
      input.value = String(position * 100);
      rail.style.setProperty("--thumb-offset", `${position * travel * (rtl ? -1 : 1)}px`);
    };
    const syncManualPosition = () => {
      if (playback?.position == null) syncPosition();
    };

    const measure = () => {
      max = viewport.scrollWidth - viewport.clientWidth;
      const overflow = max > 1;
      rail.hidden = !overflow;
      if (overflow) viewport.dataset.horizontalScrollbar = "";
      else delete viewport.dataset.horizontalScrollbar;
      rtl = window.getComputedStyle(viewport).direction === "rtl";
      rail.dir = rtl ? "rtl" : "ltr";
      const thumbWidth = Math.min(input.clientWidth, Math.max(24, input.clientWidth * viewport.clientWidth / Math.max(1, viewport.scrollWidth)));
      travel = input.clientWidth - thumbWidth;
      rail.style.setProperty("--thumb-width", `${thumbWidth}px`);
      syncPosition();
    };

    const resize = new ResizeObserver(measure);
    const observeChildren = () => {
      resize.disconnect();
      resize.observe(viewport);
      for (const child of viewport.children) resize.observe(child);
      measure();
    };
    const mutations = new MutationObserver(observeChildren);
    mutations.observe(viewport, { childList: true, subtree: true });
    mutations.observe(document.documentElement, { attributes: true, attributeFilter: ["dir"] });
    viewport.addEventListener("scroll", syncManualPosition, { passive: true });
    if (playback) playback.update = syncPosition;
    observeChildren();

    return () => {
      mutations.disconnect();
      resize.disconnect();
      viewport.removeEventListener("scroll", syncManualPosition);
      if (playback) delete playback.update;
      delete viewport.dataset.horizontalScrollbar;
      rail.hidden = true;
    };
  }, [motion, target]);

  return (
    <div ref={railRef} className={styles.rail} hidden>
      <input
        ref={inputRef}
        className={styles.range}
        type="range"
        min={0}
        max={100}
        step="any"
        defaultValue={0}
        aria-controls={controls}
        aria-label={label}
        onPointerDown={onManualScroll}
        onInput={event => {
          const viewport = target.current;
          if (!viewport) return;
          const value = event.currentTarget.valueAsNumber;
          onManualScroll?.();
          const direction = railRef.current?.dir === "rtl" ? -1 : 1;
          viewport.scrollLeft = direction * (viewport.scrollWidth - viewport.clientWidth) * value / 100;
        }}
      />
      <span className={styles.line} aria-hidden="true"><span className={styles.thumb} /></span>
    </div>
  );
}
