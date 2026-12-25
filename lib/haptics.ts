// Safe subtle haptic tap for supported mobile browsers (no-op on iOS Safari/desktop/SSR).
export function hapticTap(ms = 8): void {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  try {
    navigator.vibrate(ms);
  } catch {
    /* ignore blocked or unsupported vibrate */
  }
}
