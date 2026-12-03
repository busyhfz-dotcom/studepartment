"use client";

import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import type { ScrollbarMotion } from "@/components/design/horizontal-scrollbar";

const dragThreshold = 6;
const pixelsPerSecond = 40;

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
  const loopWidth = useRef(0);
  const drag = useRef<Drag | null>(null);
  const suppressClick = useRef(false);
  const [overflowing, setOverflowing] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const list = viewport.current;
    const group = firstGroup.current;
    if (!list || !group) return;

    const measure = () => {
      loopWidth.current = group.getBoundingClientRect().width;
      setOverflowing(loopWidth.current > list.clientWidth);
    };
    measure();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    observer.observe(group);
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

  useEffect(() => {
    const list = viewport.current;
    const row = track.current;
    if (!list || !row || !overflowing || !playing || !visible || hovered || focused || dragging) return;
    const playback = motion.current;

    let offset = Math.max(0, list.scrollLeft);
    let previous: number | undefined;
    let frame: number;
    let elapsed = 0;

    function advance(now: number) {
      if (list && row && previous !== undefined && !drag.current && loopWidth.current > 0) {
        const step = Math.min(now - previous, 45);
        elapsed += step;
        const progress = Math.min(elapsed / 340, 1);
        const pace = progress * (2 - progress);
        offset = (offset + step * pixelsPerSecond * pace / 1000) % loopWidth.current;
        playback.position = offset;
        list.scrollLeft = offset;
        // Account for browser scroll rounding without moving the real scrollbar twice.
        row.style.transform = `translate3d(${list.scrollLeft - offset}px, 0, 0)`;
        playback.update?.();
      }
      previous = now;
      frame = requestAnimationFrame(advance);
    }

    frame = requestAnimationFrame(advance);
    return () => {
      cancelAnimationFrame(frame);
      playback.position = null;
      row.style.removeProperty("transform");
      playback.update?.();
    };
  }, [playing, overflowing, visible, hovered, focused, dragging]);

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

  return { viewport, track, firstGroup, motion, overflowing, dragging, setHovered, setFocused, startDrag, moveDrag, endDrag, blockDragClick };
}
