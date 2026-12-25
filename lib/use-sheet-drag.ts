"use client";
import { useCallback, useRef } from "react";

const INTERACTIVE_TAGS = new Set(["INPUT", "SELECT", "TEXTAREA", "BUTTON", "A", "LABEL"]);
const DISMISS_DISTANCE_PX = 96;
const DISMISS_VELOCITY = 0.45; // px/ms

/**
 * Native swipe-to-dismiss gesture for bottom `.sheet` + `.scrim`.
 * GPU-only (`translate3d` + `opacity`); never hijacks inputs, range sliders,
 * horizontal swipes, or inner scroll lists when scrolled down.
 */
export function useSheetDrag(onClose: () => void) {
  const sheetRef = useRef<HTMLElement | null>(null);
  const scrimRef = useRef<HTMLDivElement | null>(null);
  const drag = useRef<{
    active: boolean;
    locked: boolean;
    startX: number;
    startY: number;
    lastY: number;
    lastT: number;
    vy: number;
  }>({ active: false, locked: false, startX: 0, startY: 0, lastY: 0, lastT: 0, vy: 0 });

  const onTouchStart = useCallback((e: React.TouchEvent<HTMLElement>) => {
    const sheet = sheetRef.current;
    if (!sheet || e.touches.length !== 1) return;
    const target = e.target as HTMLElement | null;
    if (target && INTERACTIVE_TAGS.has(target.tagName)) return;
    // If an inner scrollable list (e.g. .city-list) is scrolled down, let it scroll first.
    const scrollable = target?.closest?.(".city-list") as HTMLElement | null;
    if (scrollable && scrollable.scrollTop > 0) return;
    if (sheet.scrollTop > 0) return;

    const t = e.touches[0];
    drag.current = {
      active: true,
      locked: false,
      startX: t.clientX,
      startY: t.clientY,
      lastY: t.clientY,
      lastT: performance.now(),
      vy: 0,
    };
  }, []);

  const onTouchMove = useCallback((e: React.TouchEvent<HTMLElement>) => {
    const d = drag.current;
    const sheet = sheetRef.current;
    if (!d.active || !sheet || e.touches.length !== 1) return;

    const t = e.touches[0];
    const dx = t.clientX - d.startX;
    const dy = t.clientY - d.startY;

    if (!d.locked) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
        d.active = false;
        return;
      }
      if (dy < 6) {
        if (dy < -6) d.active = false; // scrolling up into sheet
        return;
      }
      d.locked = true;
      sheet.style.animation = "none";
      sheet.style.transition = "none";
      if (scrimRef.current) scrimRef.current.style.transition = "none";
    }

    const now = performance.now();
    const dt = Math.max(1, now - d.lastT);
    d.vy = (t.clientY - d.lastY) / dt;
    d.lastY = t.clientY;
    d.lastT = now;

    const offset = Math.max(0, dy);
    sheet.style.transform = `translate3d(-50%, ${offset}px, 0)`;
    if (scrimRef.current) {
      scrimRef.current.style.opacity = String(Math.max(0, 1 - offset / 360));
    }
  }, []);

  const resetStyles = useCallback(() => {
    const sheet = sheetRef.current;
    const scrim = scrimRef.current;
    if (sheet) {
      sheet.style.transition = "transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)";
      sheet.style.transform = "translate3d(-50%, 0, 0)";
    }
    if (scrim) {
      scrim.style.transition = "opacity 0.24s ease";
      scrim.style.opacity = "1";
    }
  }, []);

  const onTouchEnd = useCallback(() => {
    const d = drag.current;
    if (!d.active) return;
    d.active = false;
    if (!d.locked) return;
    d.locked = false;

    const dy = Math.max(0, d.lastY - d.startY);
    if (dy > DISMISS_DISTANCE_PX || d.vy > DISMISS_VELOCITY) {
      const sheet = sheetRef.current;
      const scrim = scrimRef.current;
      if (sheet) {
        sheet.style.transition = "transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease";
        sheet.style.transform = "translate3d(-50%, 100%, 0)";
        sheet.style.opacity = "0";
      }
      if (scrim) {
        scrim.style.transition = "opacity 0.2s ease";
        scrim.style.opacity = "0";
      }
      setTimeout(onClose, 180);
    } else {
      resetStyles();
    }
  }, [onClose, resetStyles]);

  return {
    sheetRef,
    scrimRef,
    sheetDragProps: {
      onTouchStart,
      onTouchMove,
      onTouchEnd,
      onTouchCancel: onTouchEnd,
    },
  };
}
