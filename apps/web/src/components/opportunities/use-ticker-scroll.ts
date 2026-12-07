"use client";

import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import type { ScrollbarMotion } from "@/components/design/horizontal-scrollbar";

const dragThreshold = 6;
const accelerationMs = 850;

type Drag = {
  pointerId: number;
  startX: number;
  startScroll: number;
  moved: boolean;
};

export function useTickerScroll(playing: boolean, entryCount: number) {
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const firstGroup = useRef<HTMLDivElement>(null);
  const motion = useRef<ScrollbarMotion>({ position: null });
  const stop = useRef<(() => void) | null>(null);
  const drag = useRef<Drag | null>(null);
  const suppressClick = useRef(false);
  const [layout, setLayout] = useState({ width: 0, overflowing: false });
  const { width: loopWidth, overflowing } = layout;
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const list = viewport.current;
    const group = firstGroup.current;
    if (!list || !group) return;

    const measure = () => {
      const width = group.getBoundingClientRect().width;
      const overflowing = width - list.clientWidth > 1;
      setLayout(previous => previous.width === width && previous.overflowing === overflowing ? previous : { width, overflowing });
    };
    measure();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    observer.observe(group, { box: "border-box" });
    return () => observer.disconnect();
  }, [entryCount]);

  useEffect(() => {
    const list = viewport.current;
    if (!list) return;
    let onScreen = typeof IntersectionObserver === "undefined";
    const syncVisibility = () => setVisible(onScreen && !document.hidden);
    const observer = onScreen ? undefined : new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      syncVisibility();
    });
    observer?.observe(list);
    document.addEventListener("visibilitychange", syncVisibility);
    syncVisibility();
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, [entryCount]);

  useLayoutEffect(() => {
    const list = viewport.current;
    const row = track.current;
    const group = firstGroup.current;
    if (!list || !row || !group || row.childElementCount < 2 || !overflowing || !playing || !visible || hovered || focused || dragging) return;
    const playback = motion.current;

    // Let the browser animate the track without rewriting layout on every frame.
    const span = group.getBoundingClientRect().width;
    const speed = Math.min(34, Math.max(20, span / entryCount / 8));
    const duration = span / speed * 1000;
    const offset = Math.max(0, list.scrollLeft) % span;
    const animation = row.animate(
      [{ transform: "translate3d(0, 0, 0)" }, { transform: `translate3d(-${span}px, 0, 0)` }],
      { duration, iterations: Infinity, easing: "linear" },
    );
    animation.playbackRate = 0.18;
    animation.currentTime = offset / span * duration;
    list.scrollLeft = 0;

    const position = () => (Number(animation.currentTime ?? 0) % duration) / duration * span;
    const updateThumb = () => {
      playback.position = position();
      playback.update?.();
    };
    updateThumb();
    const thumbTimer = window.setInterval(updateThumb, 40);

    let frame = 0;
    const began = performance.now();
    function accelerate(now: number) {
      const progress = Math.min((now - began) / accelerationMs, 1);
      const ease = (1 - Math.cos(progress * Math.PI)) / 2;
      animation.updatePlaybackRate(0.18 + ease * 0.82);
      if (progress < 1) frame = requestAnimationFrame(accelerate);
    }
    frame = requestAnimationFrame(accelerate);

    const finish = () => {
      if (stop.current !== finish) return;
      stop.current = null;
      cancelAnimationFrame(frame);
      window.clearInterval(thumbTimer);
      const visualOffset = position();
      animation.cancel();
      // Hand the same visible cards back to native scrolling when motion pauses.
      if (list.isConnected) list.scrollLeft += visualOffset;
      playback.position = null;
      playback.update?.();
    };
    stop.current = finish;
    return finish;
  }, [playing, loopWidth, entryCount, overflowing, visible, hovered, focused, dragging]);

  function stopMotion() {
    stop.current?.();
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    suppressClick.current = false;
    if (event.pointerType !== "mouse" || !overflowing) return;
    drag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScroll: event.currentTarget.scrollLeft,
      moved: false,
    };
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const active = drag.current;
    if (!active || active.pointerId !== event.pointerId) return;
    const distance = event.clientX - active.startX;
    if (!active.moved) {
      if (Math.abs(distance) < dragThreshold) return;
      active.moved = true;
      suppressClick.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      setDragging(true);
    }

    event.preventDefault();
    event.currentTarget.scrollLeft = active.startScroll - distance;
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.pointerId !== event.pointerId) return;
    drag.current = null;
    setDragging(false);
  }

  function blockDragClick(event: MouseEvent<HTMLDivElement>) {
    if (!suppressClick.current || event.detail === 0) return;
    suppressClick.current = false;
    event.preventDefault();
    event.stopPropagation();
  }

  return { viewport, track, firstGroup, motion, overflowing, dragging, setHovered, setFocused, stopMotion, startDrag, moveDrag, endDrag, blockDragClick };
}
