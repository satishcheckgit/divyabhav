import { create } from "zustand";
import { persist } from "zustand/middleware";
import { TRACKS, type Puja } from "./data";
import { CITY_COOKIE, DEFAULT_CITY, parseCityCookie, serializeCityCookie, type City } from "./city";
import { playBell } from "./bell";
import { hapticTap } from "./haptics";
import { istParts } from "./greeting";
import { recordActivityDate } from "./profile-dynamic";
import type { AuthUser } from "./app-sync";
import {
  DEFAULT_LOGIN_PROMPT_STATE, dismissLoginPrompt, markWelcomeSeen,
  normalizeLoginPromptState, type LoginPromptState, type LoginPromptTrigger,
} from "./login-prompt";
import {
  normalizeGuestKundli, normalizePendingKundliSave, normalizeSavedKundlis,
  type GuestKundliCache, type PendingKundliSave, type SavedKundli,
} from "./kundli-save";
import {
  DEFAULT_PUSH_PREFS, normalizePushPrefs, pushPromptSnoozeUntil,
  type PushPrefs,
} from "./push-client";

export type { PushPrefs };

export type { GuestKundliCache, PendingKundliSave, SavedKundli };

export type { AuthUser };
export type AuthStatus = "unknown" | "guest" | "logged-in";
export type SyncStatus = "idle" | "syncing" | "synced" | "pending" | "error";

export type ProfileKundli = {
  name: string; birthDate: string; birthTime: string; place: string;
  lagna: string; moonSign: string; nakshatra: string;
  source: "astroserv" | "sample";
  // Janm sthan ke nirdeshank (login sync ke liye, additive —
  // purane saved kundli mein na hon toh bhi chalega)
  lat?: number; lon?: number; timezone?: string;
};

export type Booking = {
  id: string;
  pujaSlug: string;
  pujaName: string;
  emoji: string;
  date: string;
  time: string;
  name: string;
  gotra: string;
  price: number;
  createdAt: number;
};

type State = {
  // player
  trackIndex: number;
  playing: boolean;
  playerOpen: boolean;
  muted: boolean;
  playTrack: (slug: string, open?: boolean) => void;
  setPlaying: (p: boolean) => void;
  setPlayerOpen: (o: boolean) => void;
  next: () => void;
  prev: () => void;
  toggleMute: () => void;
  // booking
  bookingPuja: Puja | null;
  openBooking: (p: Puja) => void;
  closeBooking: () => void;
  bookings: Booking[];
  addBooking: (b: Booking) => void;
  // jaap + prefs (persisted)
  jaap: number;
  jaapRounds: number;
  incJaap: () => void;
  resetJaap: () => void;
  dark: boolean;
  toggleDark: () => void;
  reminder: boolean;
  toggleReminder: () => void;
  bellCount: number;
  ringBell: () => void;
  // bhakti streak: ghanti/jaap wale IST din (persisted, additive —
  // purane users ke paas ye field na ho toh khaali list se shuru)
  activityDates: string[];
  // city (persisted + cookie, taaki server panchang usi city ka laaye)
  city: City;
  setCity: (c: City) => void;
  cityPickerOpen: boolean;
  setCityPickerOpen: (o: boolean) => void;
  // user naam (persisted) — header greeting mein dikhta hai;
  // profile/login judne par yahi field asal naam se bhar jayega
  userName: string;
  setUserName: (name: string) => void;
  profileKundli: ProfileKundli | null;
  setProfileKundli: (k: ProfileKundli) => void;
  // kundli save flow (additive, persisted): guest ki muft kundli
  // poori phone par, khate ki saved list ka cache (offline dikhe),
  // aur login hote hi chadhne wali pending kundli.
  guestKundli: GuestKundliCache | null;
  setGuestKundli: (k: GuestKundliCache | null) => void;
  savedKundlis: SavedKundli[];
  setSavedKundlis: (list: SavedKundli[]) => void;
  pendingKundliSave: PendingKundliSave | null;
  setPendingKundliSave: (p: PendingKundliSave | null) => void;
  myRashiSlug: string | null;
  setMyRashiSlug: (slug: string) => void;
  // login/sync (additive — guest mein authUser null, sab pehle jaisa;
  // asal session HttpOnly cookie mein hai, ye sirf dikhane ke liye)
  authUser: AuthUser | null;
  authStatus: AuthStatus;
  syncStatus: SyncStatus;
  lastSyncedAt: number | null;
  setAuth: (user: AuthUser | null, status: AuthStatus) => void;
  // login prompt niyam (persisted — mana kare toh 7 din chup)
  loginPrompt: LoginPromptState;
  dismissLoginPrompt: (trigger: LoginPromptTrigger) => void;
  markWelcomeSeen: () => void;
  // web-push सूचना (additive, persisted): पसंद, permission sheet
  // का snooze (मना करे तो 7 दिन चुप), और server से जुड़ा होने
  // का निशान. पुराने saved store में ये न हों तो सुरक्षित default.
  pushPrefs: PushPrefs;
  setPushPrefs: (prefs: PushPrefs) => void;
  pushPromptSnoozeUntil: number;
  snoozePushPrompt: () => void;
  pushSubscribed: boolean;
  setPushSubscribed: (subscribed: boolean) => void;
  setSyncStatus: (status: SyncStatus, at?: number) => void;
  // toast
  toast: string | null;
  showToast: (msg: string) => void;
};

let toastTimer: ReturnType<typeof setTimeout> | undefined;

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      trackIndex: 0,
      playing: false,
      playerOpen: false,
      muted: false,
      playTrack: (slug, open = true) => {
        const i = TRACKS.findIndex((t) => t.slug === slug);
        if (i >= 0) set({ trackIndex: i, playing: true, playerOpen: open });
      },
      setPlaying: (playing) => set({ playing }),
      setPlayerOpen: (playerOpen) => set({ playerOpen }),
      next: () => set({ trackIndex: (get().trackIndex + 1) % TRACKS.length, playing: true }),
      prev: () =>
        set({ trackIndex: (get().trackIndex - 1 + TRACKS.length) % TRACKS.length, playing: true }),
      toggleMute: () => set({ muted: !get().muted }),

      bookingPuja: null,
      openBooking: (bookingPuja) => set({ bookingPuja }),
      closeBooking: () => set({ bookingPuja: null }),
      bookings: [],
      addBooking: (b) => {
        hapticTap(12);
        set({ bookings: [b, ...get().bookings] });
      },

      jaap: 0,
      jaapRounds: 0,
      incJaap: () => {
        const j = get().jaap + 1;
        const activityDates = recordActivityDate(get().activityDates, istParts(new Date()).dateIso);
        if (j >= 108) {
          hapticTap(18);
          set({ jaap: 0, jaapRounds: get().jaapRounds + 1, activityDates });
          get().showToast("🙏 108 जाप पूर्ण! एक माला पूरी हुई");
        } else {
          hapticTap(6);
          set({ jaap: j, activityDates });
        }
      },
      resetJaap: () => set({ jaap: 0 }),
      dark: false,
      toggleDark: () => set({ dark: !get().dark }),
      reminder: false,
      toggleReminder: () => {
        const r = !get().reminder;
        set({ reminder: r });
        get().showToast(r ? "🔔 वैष्णो देवी आरती का रिमाइंडर लगा दिया" : "रिमाइंडर हटा दिया");
      },
      bellCount: 0,
      activityDates: [],
      ringBell: () => {
        // Asli ghanti ki awaaz — tap ke andar hi bajti hai (autoplay niyam).
        hapticTap(10);
        playBell();
        set({
          bellCount: get().bellCount + 1,
          activityDates: recordActivityDate(get().activityDates, istParts(new Date()).dateIso),
        });
        get().showToast("🔔 घंटी बजी — ॐ नमः शिवाय");
      },

      city: DEFAULT_CITY,
      setCity: (city) => {
        set({ city, cityPickerOpen: false });
        // 1 saal ki cookie — server-rendered panchang isi se city padhta hai
        document.cookie = `${CITY_COOKIE}=${serializeCityCookie(city)}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
        get().showToast(`📍 ${city.nameHi} आपका डिफ़ॉल्ट शहर बन गया`);
      },
      cityPickerOpen: false,
      setCityPickerOpen: (cityPickerOpen) => set({ cityPickerOpen }),

      userName: "सत्य",
      setUserName: (userName) => set({ userName }),
      profileKundli: null,
      setProfileKundli: (profileKundli) => set({ profileKundli }),
      guestKundli: null,
      setGuestKundli: (guestKundli) => set({ guestKundli }),
      savedKundlis: [],
      setSavedKundlis: (savedKundlis) => set({ savedKundlis }),
      pendingKundliSave: null,
      setPendingKundliSave: (pendingKundliSave) => set({ pendingKundliSave }),
      myRashiSlug: null,
      setMyRashiSlug: (myRashiSlug) => set({ myRashiSlug }),

      authUser: null,
      authStatus: "unknown",
      syncStatus: "idle",
      lastSyncedAt: null,
      setAuth: (authUser, authStatus) => set({ authUser, authStatus }),
      loginPrompt: { ...DEFAULT_LOGIN_PROMPT_STATE },
      dismissLoginPrompt: (trigger) =>
        set({ loginPrompt: dismissLoginPrompt(get().loginPrompt, trigger, Date.now()) }),
      markWelcomeSeen: () => set({ loginPrompt: markWelcomeSeen(get().loginPrompt) }),
      pushPrefs: { ...DEFAULT_PUSH_PREFS },
      setPushPrefs: (pushPrefs) => set({ pushPrefs: normalizePushPrefs(pushPrefs) }),
      pushPromptSnoozeUntil: 0,
      snoozePushPrompt: () =>
        set({ pushPromptSnoozeUntil: pushPromptSnoozeUntil(Date.now()) }),
      pushSubscribed: false,
      setPushSubscribed: (pushSubscribed) => set({ pushSubscribed }),
      setSyncStatus: (syncStatus, at) =>
        set(at !== undefined ? { syncStatus, lastSyncedAt: at } : { syncStatus }),

      toast: null,
      showToast: (msg) => {
        set({ toast: msg });
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => set({ toast: null }), 2600);
      },
    }),
    {
      name: "divya-bhakti-store",
      partialize: (s) => ({
        bookings: s.bookings,
        jaap: s.jaap,
        jaapRounds: s.jaapRounds,
        dark: s.dark,
        reminder: s.reminder,
        bellCount: s.bellCount,
        activityDates: s.activityDates,
        city: s.city,
        userName: s.userName,
        profileKundli: s.profileKundli,
        guestKundli: s.guestKundli,
        savedKundlis: s.savedKundlis,
        pendingKundliSave: s.pendingKundliSave,
        myRashiSlug: s.myRashiSlug,
        // Login wala naam/email turant dikhe, isliye persisted;
        // asal jaanch har baar /api/app-auth/me se hoti hai.
        authUser: s.authUser,
        loginPrompt: s.loginPrompt,
        pushPrefs: s.pushPrefs,
        pushPromptSnoozeUntil: s.pushPromptSnoozeUntil,
        pushSubscribed: s.pushSubscribed,
        lastSyncedAt: s.lastSyncedAt,
      }) as State,
      // Cookie (server panchang) aur persisted city (header) hamesha ek:
      // localStorage saaf ho toh cookie wala city header mein aaye;
      // cookie saaf ho toh persisted city se cookie dobara ban jaye.
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        state.loginPrompt = normalizeLoginPromptState(state.loginPrompt);
        // Purane saved store mein ye field na hon/kharab hon toh
        // surakshit khaali se shuru — baaki data jaise ka taisa.
        state.guestKundli = normalizeGuestKundli(state.guestKundli);
        state.savedKundlis = normalizeSavedKundlis(state.savedKundlis);
        state.pendingKundliSave = normalizePendingKundliSave(state.pendingKundliSave);
        state.pushPrefs = normalizePushPrefs(state.pushPrefs);
        state.pushPromptSnoozeUntil =
          typeof state.pushPromptSnoozeUntil === "number" &&
          Number.isFinite(state.pushPromptSnoozeUntil)
            ? Math.max(0, state.pushPromptSnoozeUntil)
            : 0;
        state.pushSubscribed = state.pushSubscribed === true;
        if (typeof document === "undefined") return;
        const raw = document.cookie
          .split("; ")
          .find((c) => c.startsWith(`${CITY_COOKIE}=`))
          ?.slice(CITY_COOKIE.length + 1);
        if (raw) {
          const cookieCity = parseCityCookie(raw);
          if (cookieCity.id !== state.city.id) state.city = cookieCity;
        } else {
          document.cookie = `${CITY_COOKIE}=${serializeCityCookie(state.city)}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
        }
      },
    }
  )
);
