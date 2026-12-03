"use client";

import { useEffect, useRef, type RefObject } from "react";
import styles from "./horizontal-scrollbar.module.css";

export function HorizontalScrollbar({ target, controls, label, onManualScroll }: {
  target: RefObject<HTMLElement | null>;
  controls: string;
  label: string;
  onManualScroll?: () => void;
}) {
  const thumb = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const viewport = target.current;
    const input = thumb.current;
    if (!viewport || !input) return;

    const syncPosition = () => {
      const max = viewport.scrollWidth - viewport.clientWidth;
      const position = max > 0 ? Math.min(Math.abs(viewport.scrollLeft) / max, 1) : 0;
      input.value = String(Math.round(position * 100));
    };

    const measure = () => {
      const overflow = viewport.scrollWidth - viewport.clientWidth > 1;
      input.hidden = !overflow;
      if (overflow) viewport.dataset.horizontalScrollbar = "";
      else delete viewport.dataset.horizontalScrollbar;
      input.dir = window.getComputedStyle(viewport).direction;
      input.style.setProperty("--thumb-width", `${100 * viewport.clientWidth / Math.max(1, viewport.scrollWidth)}%`);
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
    viewport.addEventListener("scroll", syncPosition, { passive: true });
    observeChildren();

    return () => {
      mutations.disconnect();
      resize.disconnect();
      viewport.removeEventListener("scroll", syncPosition);
      delete viewport.dataset.horizontalScrollbar;
      input.hidden = true;
    };
  }, [target]);

  return (
    <input
      ref={thumb}
      className={styles.range}
      hidden
      type="range"
      min={0}
      max={100}
      defaultValue={0}
      aria-controls={controls}
      aria-label={label}
      onPointerDown={onManualScroll}
      onInput={event => {
        const viewport = target.current;
        if (!viewport) return;
        onManualScroll?.();
        const input = event.currentTarget;
        const direction = input.dir === "rtl" ? -1 : 1;
        viewport.scrollLeft = direction * (viewport.scrollWidth - viewport.clientWidth) * input.valueAsNumber / 100;
      }}
    />
  );
}
