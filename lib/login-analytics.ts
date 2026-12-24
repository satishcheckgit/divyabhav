// Login funnel ke halke sanket — koi PII nahi (naam/email kabhi nahi),
// sirf event + trigger/source. dataLayer ho toh wahan, warna
// window CustomEvent — kal analytics jodna ho toh yahi hook kaafi hai.
export type LoginFunnelEvent =
  | "login_prompt_shown"
  | "login_prompt_dismissed"
  | "login_success";

export function trackLoginEvent(
  event: LoginFunnelEvent,
  detail: { trigger?: string; source?: string } = {},
): void {
  if (typeof window === "undefined") return;
  const payload = {
    event,
    trigger: detail.trigger ?? null,
    source: detail.source ?? null,
  };
  try {
    const w = window as Window & { dataLayer?: unknown[] };
    if (Array.isArray(w.dataLayer)) w.dataLayer.push(payload);
    window.dispatchEvent(new CustomEvent("divya-bhav:login", { detail: payload }));
  } catch {
    // Analytics kabhi app ko na roke.
  }
}
