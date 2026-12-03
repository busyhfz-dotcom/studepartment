"use client";

import { useEffect, useRef, useSyncExternalStore, type RefObject } from "react";
import styles from "./mobile-scrollbar.module.css";

const mobileWidth = "(max-width: 700px)";

function subscribeToWidth(callback: () => void) {
  const media = window.matchMedia(mobileWidth);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

export function useMobileScrollLayout() {
  return useSyncExternalStore(
    subscribeToWidth,
    () => window.matchMedia(mobileWidth).matches,
    () => false,
  );
}

export function MobileScrollbar({ target, controls, label }: {
  target: RefObject<HTMLElement | null>;
  controls: string;
  label: string;
}) {
  const mobile = useMobileScrollLayout();
  const thumb = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const viewport = target.current;
    const input = thumb.current;
    if (!mobile || !viewport || !input) return;

    const syncPosition = () => {
      const max = viewport.scrollWidth - viewport.clientWidth;
      const position = max > 0 ? Math.min(Math.abs(viewport.scrollLeft) / max, 1) : 0;
      input.value = String(Math.round(position * 100));
    };

    const measure = () => {
      const overflow = viewport.scrollWidth - viewport.clientWidth > 1;
      input.hidden = !overflow;
      if (overflow) viewport.dataset.mobileScrollbar = "";
      else delete viewport.dataset.mobileScrollbar;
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
      delete viewport.dataset.mobileScrollbar;
      input.hidden = true;
    };
  }, [mobile, target]);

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
      onInput={event => {
        const viewport = target.current;
        if (!viewport) return;
        const input = event.currentTarget;
        const direction = input.dir === "rtl" ? -1 : 1;
        viewport.scrollLeft = direction * (viewport.scrollWidth - viewport.clientWidth) * input.valueAsNumber / 100;
      }}
    />
  );
}
