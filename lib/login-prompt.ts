// Login prompt ke niyam — ek hi jagah, pure helpers (testable).
// Naya provider/trigger kal jodna ho toh yahi file badlegi,
// screenon mein niyam bikhra nahi hai.
export type LoginPromptTrigger = "welcome" | "kundli" | "booking" | "streak";

export type LoginPromptState = {
  welcomeSeen: boolean;
  dismissedUntil: number;
  lastTrigger: LoginPromptTrigger | null;
};

export const LOGIN_PROMPT_SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;
export const DEFAULT_LOGIN_PROMPT_STATE: LoginPromptState = {
  welcomeSeen: false,
  dismissedUntil: 0,
  lastTrigger: null,
};

export function normalizeLoginPromptState(v: unknown): LoginPromptState {
  if (!v || typeof v !== "object") return { ...DEFAULT_LOGIN_PROMPT_STATE };
  const s = v as Partial<LoginPromptState>;
  return {
    welcomeSeen: s.welcomeSeen === true,
    dismissedUntil:
      typeof s.dismissedUntil === "number" && Number.isFinite(s.dismissedUntil)
        ? Math.max(0, s.dismissedUntil)
        : 0,
    lastTrigger:
      s.lastTrigger === "welcome" || s.lastTrigger === "kundli" ||
      s.lastTrigger === "booking" || s.lastTrigger === "streak"
        ? s.lastTrigger
        : null,
  };
}

/**
 * Kaun sa prompt dikhe — ek samay par sirf ek.
 * Logged-in / auth jaanch baaki / client-id nahi / snooze chal raha
 * ho toh kabhi nahi. Explicit trigger (kundli) maanga jaye toh
 * sirf wahi, warna kram: welcome > booking > streak.
 */
export function decideLoginPrompt(input: {
  authStatus: "unknown" | "guest" | "logged-in";
  hasClientId: boolean;
  state: LoginPromptState;
  now: number;
  trigger?: LoginPromptTrigger;
  streak?: number;
  bookings?: number;
  hasRealKundli?: boolean;
}): LoginPromptTrigger | null {
  if (input.authStatus !== "guest" || !input.hasClientId) return null;
  if (input.now < input.state.dismissedUntil) return null;
  if (input.trigger === "kundli") return input.hasRealKundli ? "kundli" : null;
  if (input.trigger === "booking") return (input.bookings ?? 0) > 0 ? "booking" : null;
  if (input.trigger === "streak") return (input.streak ?? 0) >= 3 ? "streak" : null;
  if (input.trigger === "welcome") return input.state.welcomeSeen ? null : "welcome";
  if (!input.state.welcomeSeen) return "welcome";
  if ((input.bookings ?? 0) > 0) return "booking";
  if ((input.streak ?? 0) >= 3) return "streak";
  return null;
}

/** Mana karne par 7 din chup — baar-baar nahi poochhenge. */
export function dismissLoginPrompt(
  state: LoginPromptState,
  trigger: LoginPromptTrigger,
  now: number,
): LoginPromptState {
  return {
    welcomeSeen: state.welcomeSeen || trigger === "welcome",
    dismissedUntil: now + LOGIN_PROMPT_SNOOZE_MS,
    lastTrigger: trigger,
  };
}

export function markWelcomeSeen(state: LoginPromptState): LoginPromptState {
  return { ...state, welcomeSeen: true, lastTrigger: "welcome" };
}
