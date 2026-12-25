"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PANCHANG, PUJAS, PUJA_CATEGORIES, RASHIS, TEMPLES, inr, type PanchangData, type Rashi } from "@/lib/data";
import { weekDayStates } from "@/lib/astro-map";
import { useStore } from "@/lib/store";
import Install from "./Install";
import AuthCard from "./AuthCard";
import PujaCard from "./PujaCard";
import { KundliForm, PanchangDetails } from "./TabSections";
import SavedKundlis from "./SavedKundlis";
import type { Greeting } from "@/lib/greeting";
import type { HomeEventTheme } from "@/lib/home-events";
import type { VratCalendarItem } from "@/lib/vrat-calendar";
import { heroAltFor, heroImageFor, hindiDateLabel } from "@/lib/daily-theme";
import { bhaktiStreak, profileBadges, profileRecommendations, shubhAnkRang } from "@/lib/profile-dynamic";
import { istParts } from "@/lib/greeting";
import {
  anyPushPrefOn, getExistingPushSubscription, getPushPermission, getPushSupport,
  subscribeToPush, updatePushPrefs, withPushPref,
  type PushPermission, type PushPrefKey, type PushSupport,
} from "@/lib/push-client";

/* ── Panchang tab ── */
export function PanchangScreen({ panchang = PANCHANG }: { panchang?: PanchangData }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const isToday = panchang.isToday !== false;
  // Hafte ke din pehle se prefetch — click par data turant aaye.
  useEffect(() => {
    panchang.week.forEach((d) => { if (d.iso && !d.selected) router.prefetch(`/panchang?date=${d.iso}`); });
  }, [panchang.week, router]);
  const dayStates = weekDayStates(panchang.week);
  const goDay = (iso?: string) => {
    if (!iso || pending) return;
    startTransition(() => router.push(`/panchang?date=${iso}`));
  };
  return (
    <div aria-busy={pending} style={pending ? { opacity: 0.55, pointerEvents: "none" } : undefined}>
      <div className="page-head">
        <h1>पंचांग</h1>
        <p>{panchang.dateLabel} · {panchang.place}</p>
      </div>
      <div className="week-strip" role="tablist" aria-label="सप्ताह">
        {panchang.week.map((d, i) => {
          const state = dayStates[i];
          return (
            <button key={d.iso ?? `${d.day}-${d.date}`}
              className={state.className}
              onClick={() => goDay(d.iso)} aria-pressed={state.selected}
              aria-current={state.isToday ? "date" : undefined}
              aria-label={`${d.day} ${d.date}${state.isToday ? " (आज)" : ""}`}>
              {d.day}<b>{d.date}</b>
            </button>
          );
        })}
      </div>
      <div className="offer" style={{ background: "#fff8e1", border: "1px solid #ffe082" }}>
        <div><b style={{ color: "#b45309" }}>🪔 {panchang.vrat && isToday ? `आज का व्रत: ${panchang.vrat}` : isToday ? `आज: ${panchang.tithi}` : panchang.tithi}</b>
          <p className="small muted">{panchang.vrat ? "माँ दुर्गा की पूजा का शुभ दिन" : `${panchang.nakshatra} नक्षत्र · अभिजित ${panchang.abhijit}`}</p></div>
        <Link href={panchang.vrat ? "/puja/durga-saptashati-path" : "/panchang/aaj"} className="coupon" style={{ borderColor: "#b45309", color: "#b45309" }}>{panchang.vrat ? "पूजा बुक करें" : "पूरा पंचांग"}</Link>
      </div>
      <PanchangDetails panchang={panchang} isToday={isToday} />
      {/* Vrat-tyohar calendar pravesh — additive, panchang layout waisa hi */}
      <Link href="/vrat-tyohar" className="vrat-entry" aria-label="व्रत-त्योहार कैलेंडर देखें">
        <span className="vrat-entry-ico" aria-hidden>📅</span>
        <span className="vrat-entry-body">
          <b>व्रत-त्योहार कैलेंडर</b>
          <small>इस महीने के एकादशी, पूर्णिमा, प्रदोष व त्योहार</small>
        </span>
        <span className="vrat-entry-go">देखें ›</span>
      </Link>
      {panchang.source === "sample" && <p className="sample-note" style={{ padding: "0 16px" }}>नमूना पंचांग डेटा — AstroServ जुड़ते ही असली दैनिक डेटा आएगा।</p>}
    </div>
  );
}

/* ── Kundli tab ── */
export function KundliScreen({ rashis = RASHIS }: { rashis?: Rashi[] }) {
  const [rashi, setRashi] = useState(rashis[0]);

  return (
    <>
      <div className="page-head"><h1>कुंडली व राशिफल</h1><p>अपनी जन्म कुंडली बनाएँ और आज का राशिफल देखें</p></div>
      <KundliForm />
      <div className="section"><div className="section-head"><h2>आज का राशिफल</h2></div></div>
      <div className="rashi-scroll" style={{ paddingTop: 8 }}>
        {rashis.map((r) => (
          <button key={r.slug} className="rashi-chip" onClick={() => setRashi(r)} aria-pressed={rashi.slug === r.slug}
            style={rashi.slug === r.slug ? { background: "var(--purple-soft)", borderColor: "var(--purple-bright)", color: "var(--purple)" } : undefined}>
            <span className="e" aria-hidden>{r.emoji}</span>{r.name}
          </button>
        ))}
      </div>
      <article className="card" style={{ margin: "6px 16px 0", padding: 18 }}>
        <h2 style={{ fontSize: 19 }}>{rashi.emoji} {rashi.name} राशि · आज</h2>
        <p className="muted small">{rashi.dates} · शुभ अंक {rashi.luckyNumber} · शुभ रंग {rashi.luckyColor}</p>
        <p style={{ marginTop: 10, lineHeight: 1.65 }}>{rashi.prediction}</p>
        {rashi.overallScore !== undefined ? (
          <>
            <div style={{ marginTop: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14, fontWeight: 600 }}><span>आज का शुभ स्कोर{rashi.verdictLabel ? ` · ${rashi.verdictLabel}` : ""}</span><span>{rashi.overallScore}%</span></div>
              <div className="meter"><i style={{ width: `${rashi.overallScore}%` }} /></div>
            </div>
            {rashi.careerText && <p style={{ marginTop: 12, lineHeight: 1.6 }}><b>करियर:</b> {rashi.careerText}</p>}
            {rashi.financeText && <p style={{ marginTop: 8, lineHeight: 1.6 }}><b>धन:</b> {rashi.financeText}</p>}
            {rashi.healthText && <p style={{ marginTop: 8, lineHeight: 1.6 }}><b>सेहत:</b> {rashi.healthText}</p>}
          </>
        ) : (
          ([["करियर", rashi.career], ["प्रेम", rashi.prem], ["सेहत", rashi.sehat]] as const).map(([k, v]) => (
            <div key={k} style={{ marginTop: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14, fontWeight: 600 }}><span>{k}</span><span>{v}%</span></div>
              <div className="meter"><i style={{ width: `${v}%` }} /></div>
            </div>
          ))
        )}
        <p style={{ marginTop: 14 }}><b>आज का उपाय:</b> {rashi.upaay}</p>
        <Link href={`/rashifal/${rashi.slug}`} className="link-btn">पूरा {rashi.name} राशिफल पढ़ें →</Link>
      </article>

    </>
  );
}

/* ── Puja tab ── */
export function PujaScreen() {
  const [cat, setCat] = useState("सभी");
  const playTrack = useStore((s) => s.playTrack);
  const list = useMemo(() => (cat === "सभी" ? PUJAS : PUJAS.filter((p) => p.category === cat)), [cat]);
  return (
    <>
      <div className="page-head"><h1>पूजा बुक करें</h1><p>आपके नाम और गोत्र से, लाइव वीडियो पर</p></div>
      <div className="offer">
        <div><b>पहली पूजा पर 50% छूट</b><p className="small muted">पूजा के बाद प्रसाद घर भेजा जाएगा</p></div>
        <span className="coupon">BHAKTI50</span>
      </div>
      <div className="chips" style={{ marginTop: 16 }} role="tablist" aria-label="पूजा श्रेणी">
        {PUJA_CATEGORIES.map((c) => (
          <button key={c} className={`chip${cat === c ? " active" : ""}`} onClick={() => setCat(c)} aria-pressed={cat === c}>{c}</button>
        ))}
      </div>
      <div className="puja-grid" style={{ marginTop: 16 }}>
        {list.map((p) => <PujaCard key={p.slug} puja={p} />)}
      </div>
      <section aria-label="मंदिर लाइव दर्शन">
        <div className="section"><div className="section-head"><h2>मंदिर लाइव दर्शन</h2></div></div>
        <div className="card bhajan-list" style={{ marginTop: 0 }}>
          {TEMPLES.map((t) => (
            <button key={t.name} className="bhajan-row" onClick={() => playTrack(t.track)} aria-label={`${t.name} आरती चलाएँ`}>
              <span className="thumb" style={{ background: t.tint }} aria-hidden>{t.emoji}</span>
              <span>
                <span className="t" style={{ display: "block" }}>{t.name} · {t.place}</span>
                <span className="s">{t.aarti}</span>
              </span>
              <span className="play-btn" aria-hidden>▶</span>
            </button>
          ))}
        </div>
      </section>
    </>
  );
}

/* ── सूचना settings (web-push) ──
 * तीन switch, sample जैसी शक्ल: सुबह पंचांग / व्रत याद / संध्या
 * आरती. चालू करने पर अनुमति + subscription; बंद करने पर सिर्फ़
 * prefs बंद जाते हैं (subscription रहता है, सूचना नहीं आती).
 * iOS/unsupported/denied पर साफ़ मार्गदर्शन, कुछ टूटता नहीं. */
const PUSH_ROWS: { key: PushPrefKey; label: string; sub: string }[] = [
  { key: "panchang", label: "सुबह का पंचांग", sub: "रोज़ सुबह 7:00 बजे" },
  { key: "vrat", label: "व्रत-त्योहार याद", sub: "एक दिन पहले शाम 7:00 बजे" },
  { key: "aarti", label: "संध्या आरती", sub: "रोज़ शाम 6:30 बजे" },
];

function PushSettingsCard() {
  const pushPrefs = useStore((s) => s.pushPrefs);
  const setPushPrefs = useStore((s) => s.setPushPrefs);
  const pushSubscribed = useStore((s) => s.pushSubscribed);
  const setPushSubscribed = useStore((s) => s.setPushSubscribed);
  const city = useStore((s) => s.city);
  const showToast = useStore((s) => s.showToast);
  const [support, setSupport] = useState<PushSupport>("supported");
  const [permission, setPermission] = useState<PushPermission>("default");
  const [busyKey, setBusyKey] = useState<PushPrefKey | null>(null);
  const [message, setMessage] = useState("");
  const healedRef = useRef(false);

  // असली हालत browser से मिलाओ; अनुमति मिली हो और पसंद चालू हो
  // तो subscription server से चुपचाप फिर जोड़ दो (सेवा बाद में
  // चालू हुई हो / login के बाद खाता जुड़ना हो — दोनों ठीक हो जाते हैं).
  useEffect(() => {
    const sup = getPushSupport();
    const perm = getPushPermission();
    setSupport(sup);
    setPermission(perm);
    if (sup !== "supported" || healedRef.current) return;
    healedRef.current = true;
    (async () => {
      const existing = await getExistingPushSubscription();
      if (perm === "granted" && anyPushPrefOn(useStore.getState().pushPrefs)) {
        const result = await subscribeToPush({
          prefs: useStore.getState().pushPrefs,
          city: useStore.getState().city,
        });
        setPushSubscribed(result.ok);
      } else {
        setPushSubscribed(!!existing && perm === "granted");
      }
    })().catch(() => { /* हालत न मिले तो switch वैसे ही रहेंगे */ });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const guidance =
    support === "ios-not-installed"
      ? "iPhone पर सूचना के लिए ऐप को होम स्क्रीन पर जोड़ें: Safari में साझा (Share) बटन दबाकर ‘होम स्क्रीन पर जोड़ें’ चुनें, फिर वहाँ से ऐप खोलकर यहाँ सूचना चालू करें।"
      : support === "unsupported"
        ? "इस ब्राउज़र में सूचना समर्थित नहीं है — Chrome में ऐप खोलकर या होम स्क्रीन पर जोड़कर प्रयास करें।"
        : permission === "denied"
          ? "सूचना की अनुमति बंद है — फोन/ब्राउज़र की सेटिंग में इस साइट के लिए सूचना अनुमति चालू करें, फिर यहाँ से चालू करें।"
          : "";

  const toggle = async (key: PushPrefKey) => {
    if (busyKey) return;
    const turningOn = !pushPrefs[key];
    const nextPrefs = withPushPref(pushPrefs, key, turningOn);
    setMessage("");

    if (turningOn) {
      if (support !== "supported" || permission === "denied") {
        setMessage(guidance);
        return;
      }
      setBusyKey(key);
      const result = await subscribeToPush({ prefs: nextPrefs, city });
      setBusyKey(null);
      setPermission(getPushPermission());
      if (result.ok) {
        setPushPrefs(nextPrefs);
        setPushSubscribed(true);
        showToast("🔔 सूचना चालू हो गई");
      } else if (result.reason === "not-configured") {
        // पसंद सहेज लो — सेवा जुड़ते ही ऊपर वाला heal जोड़ देगा.
        setPushPrefs(nextPrefs);
        setPushSubscribed(false);
        setMessage(result.message);
      } else {
        setMessage(result.message);
      }
      return;
    }

    // बंद करना: पसंद तुरंत सहेजो, server को भी बताओ.
    // सब बंद हों तब भी subscription रहता है, prefs बंद जाते हैं.
    setPushPrefs(nextPrefs);
    setBusyKey(key);
    const result = await updatePushPrefs({ prefs: nextPrefs, city });
    setBusyKey(null);
    if (result.ok) {
      showToast(anyPushPrefOn(nextPrefs) ? "सूचना पसंद सहेज ली" : "सभी सूचनाएँ बंद कर दीं");
    } else {
      setMessage(
        "पसंद इस फोन में सहेज ली, पर सर्वर से संपर्क नहीं हुआ — इंटरनेट ठीक होने पर switch फिर छूकर प्रयास करें।"
      );
    }
  };

  return (
    <section className="profile-section" aria-label="सूचना" id="suchna-settings">
      <div className="section"><div className="section-head"><h2>सूचना</h2></div></div>
      <p className="push-settings-sub">जो सूचना चाहें, वही चालू रखें</p>
      <div className="card list-card push-settings-card">
        {PUSH_ROWS.map((row) => {
          const on = pushPrefs[row.key];
          return (
            <div className="list-row push-settings-row" key={row.key}>
              <span className="push-settings-text">
                <b>{row.label}</b>
                <span className="muted small">{row.sub}</span>
              </span>
              <span className="end">
                <button
                  className={`switch${on ? " on" : ""}`}
                  onClick={() => toggle(row.key)}
                  role="switch"
                  aria-checked={on}
                  aria-label={`${row.label} सूचना`}
                  aria-busy={busyKey === row.key}
                  disabled={busyKey !== null}
                />
              </span>
            </div>
          );
        })}
      </div>
      {guidance ? <p className="push-guidance" role="note">{guidance}</p> : null}
      {message && message !== guidance ? (
        <p className="push-guidance" role="status">{message}</p>
      ) : null}
      {anyPushPrefOn(pushPrefs) && !pushSubscribed && permission === "granted" && !message ? (
        <p className="push-guidance" role="note">
          आपकी पसंद सहेजी है — सूचना सेवा चालू होते ही सूचना शुरू हो जाएगी।
        </p>
      ) : null}
      <p className="push-settings-note">
        बिना आपकी अनुमति कोई सूचना नहीं जाएगी। कभी भी यहाँ से बंद कर सकते हैं।
      </p>
    </section>
  );
}

/* ── Profile tab ──
 * Umda profile: themed header, meri kundli, aaj ka rashifal,
 * bhakti yatra stats, aane wala vrat, booking + settings.
 * Booking/settings/city/dark-mode bandobast pehle jaisa hi hai. */
export function ProfileScreen({
  rashis = RASHIS,
  greeting,
  eventTheme = null,
  nextVrat = null,
  nextVrats,
  todayIso,
}: {
  rashis?: Rashi[];
  greeting?: Greeting;
  eventTheme?: HomeEventTheme | null;
  nextVrat?: VratCalendarItem | null;
  nextVrats?: VratCalendarItem[];
  todayIso?: string;
}) {
  const { bookings, dark, toggleDark, jaapRounds, jaap, bellCount, activityDates, showToast, city, setCityPickerOpen, userName, setUserName, myRashiSlug, setMyRashiSlug } = useStore();
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(userName);
  const myRashi = rashis.find((r) => r.slug === myRashiSlug) ?? null;
  const t = eventTheme?.theme;
  const headerStyle = t
    ? { background: `linear-gradient(160deg, ${t.gradientFrom}, ${t.gradientTo})`, color: t.text }
    : undefined;
  const mutedStyle = t ? { color: t.muted } : undefined;
  const upcomingVrats = (nextVrats?.length ? nextVrats : nextVrat ? [nextVrat] : []).slice(0, 4);
  const vratBadgeFor = (item: VratCalendarItem) => {
    if (!todayIso) return "";
    const daysLeft = Math.round((Date.parse(item.date) - Date.parse(todayIso)) / 86400000);
    return daysLeft === 0 ? "आज" : daysLeft === 1 ? "कल" : daysLeft > 1 ? `${daysLeft} दिन बाद` : "";
  };
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const today = todayIso ?? istParts(new Date()).dateIso;
  const { streak, activeToday } = bhaktiStreak(activityDates, today);
  const jaapRemaining = jaap === 0 ? 108 : 108 - jaap;
  const ringC = 2 * Math.PI * 30;
  const shubh = myRashi ? shubhAnkRang({ rashiSlug: myRashi.slug, todayIso: today, source: myRashi.source, luckyNumber: myRashi.luckyNumber, luckyColor: myRashi.luckyColor }) : null;
  const recommendations = profileRecommendations(istParts(new Date()).weekday, eventTheme?.deity);
  const badges = profileBadges({ jaapRounds, bellCount, streak, bookings: bookings.length });
  const saveName = () => {
    const name = nameDraft.trim();
    if (name) setUserName(name);
    setEditingName(false);
  };
  return (
    <>
      <div className="profile-head" style={headerStyle} data-profile-theme={eventTheme?.id ?? "normal"}>
        <div className="profile-avatar" aria-hidden>{(userName.trim() || "भ").slice(0, 1)}</div>
        <div className="profile-head-text">
          {editingName ? (
            <form className="profile-name-form" onSubmit={(e) => { e.preventDefault(); saveName(); }}>
              <input value={nameDraft} onChange={(e) => setNameDraft(e.target.value)} aria-label="आपका नाम" autoFocus maxLength={40} />
              <button type="submit" className="btn btn-purple">सहेजें</button>
            </form>
          ) : (
            <h1>{greeting ? `${greeting.salutation}, ` : "नमस्ते, "}{userName} 🙏
              <button className="profile-edit" onClick={() => { setNameDraft(userName); setEditingName(true); }} aria-label="नाम बदलें">✏️</button>
            </h1>
          )}
          <p className="profile-head-mantra" style={mutedStyle}>{greeting ? greeting.abhivadan : "ॐ नमः शिवाय"}</p>
          <p className="profile-head-city" style={mutedStyle}>📍 {city.nameHi}{city.state ? `, ${city.state}` : ""}{myRashi ? ` · ${myRashi.emoji} ${myRashi.name} राशि` : ""}</p>
          {eventTheme ? <p className="profile-today-pill">आज · {eventTheme.title}</p> : null}
        </div>
        {eventTheme && !heroImgFailed ? (
          /* Chhoti jagah (80px) ke liye halki copy, lazy — 404 par
             chhup jati hai, pehle jaisa hi. */
          <Image src={heroImageFor(eventTheme)} alt={heroAltFor(eventTheme)} className="profile-head-deity" width={80} height={100} sizes="80px" loading="lazy" decoding="async" onError={() => setHeroImgFailed(true)} />
        ) : null}
      </div>
      <div className="profile-install"><Install /></div>
      <AuthCard />

      <div className="profile-dynamic-row">
        <div className="card profile-streak" aria-label={`भक्ति streak ${streak} दिन`}>
          <span className="profile-streak-flame" aria-hidden>🔥</span>
          <span className="profile-streak-text">
            <b>{streak > 0 ? `${streak} दिन` : "आज से शुरुआत"}</b>
            <span className="profile-streak-label">लगातार भक्ति</span>
            <span className="muted small">{activeToday ? "रोज़ भक्ति जारी है, ऐसे ही बने रहो" : streak > 0 ? "आज घंटी या जाप से streak जारी रखें" : "आज घंटी बजाएँ या जाप शुरू करें"}</span>
          </span>
        </div>
        <Link href="/?cat=jaap" className="card profile-jaap-ring-card" aria-label={`आज का जाप ${jaap} बटा 108, जाप जारी रखें`}>
          <span className="profile-jaap-ring" role="progressbar" aria-valuenow={jaap} aria-valuemin={0} aria-valuemax={108} aria-label="जाप गिनती">
            <svg viewBox="0 0 72 72" aria-hidden>
              <circle cx="36" cy="36" r="30" className="profile-jaap-ring-track" />
              <circle cx="36" cy="36" r="30" className="profile-jaap-ring-bar" strokeDasharray={ringC} strokeDashoffset={ringC * (1 - jaap / 108)} />
            </svg>
            <span className="profile-jaap-ring-num"><b>{jaap}</b><small>/108</small></span>
          </span>
          <span className="profile-jaap-ring-text">
            <b>आज का जाप</b>
            <span className="profile-jaap-cta">{jaap === 0 && jaapRounds > 0 ? "नई माला शुरू करें" : "माला जारी रखें"}</span>
            <span className="muted small">{jaapRemaining} बाकी</span>
          </span>
        </Link>
      </div>

      <section className="profile-section" aria-label="आने वाला व्रत">
        <div className="section"><div className="section-head"><h2>आने वाला व्रत-त्योहार</h2><Link href="/vrat-tyohar">कैलेंडर</Link></div></div>
        {upcomingVrats.length ? (
          <div className="profile-vrat-swipe" role="list" aria-label="आगामी व्रत-त्योहार, बाएँ खिसकाकर देखें">
            {upcomingVrats.map((item, index) => {
              const badge = vratBadgeFor(item);
              return (
                <Link key={`${item.date}-${item.title}`} href="/vrat-tyohar" role="listitem" className="card profile-info-card profile-next-vrat profile-vrat-card">
                  <span className="profile-info-ico" aria-hidden>{item.emoji ?? "📅"}</span>
                  <span className="profile-info-text">
                    <b>{index === 0 ? `अगला व्रत · ${item.title}` : item.title}</b>
                    <span className="muted small">{hindiDateLabel(item.date)}{item.detail ? ` · ${item.detail}` : " · पूजा की तैयारी करें"}</span>
                  </span>
                  {badge ? <span className="profile-vrat-badge">{badge}</span> : <span className="end" aria-hidden>›</span>}
                </Link>
              );
            })}
          </div>
        ) : (
          <Link href="/vrat-tyohar" className="card profile-info-card profile-next-vrat">
            <span className="profile-info-ico" aria-hidden>📅</span>
            <span className="profile-info-text">
              <b>व्रत-त्योहार कैलेंडर</b>
              <span className="muted small">आने वाले व्रत और त्योहार देखें</span>
            </span>
            <span className="end" aria-hidden>›</span>
          </Link>
        )}
      </section>

      <SavedKundlis />

      <section className="profile-section" aria-label="आज का मेरा राशिफल">
        <div className="section"><div className="section-head"><h2>आज का मेरा राशिफल</h2><Link href="/rashifal">सभी राशियाँ</Link></div></div>
        {myRashi ? (
          <Link href={`/rashifal/${myRashi.slug}`} className="card profile-info-card">
            <span className="profile-info-ico" aria-hidden>{myRashi.emoji}</span>
            <span className="profile-info-text"><b>{myRashi.name} राशि{myRashi.source === "sample" ? " · नमूना" : ""}</b><span className="muted small">{myRashi.prediction}</span>{shubh ? <span className="profile-shubh">शुभ अंक {shubh.ank}, शुभ रंग {shubh.rang}</span> : null}</span>
            <span className="end" aria-hidden>›</span>
          </Link>
        ) : (
          <div className="card profile-rashi-picker">
            <p><b>अपनी राशि चुनें</b> <span className="muted small">— रोज़ का राशिफल यहाँ दिखेगा</span></p>
            <div className="profile-rashi-grid">
              {rashis.map((r) => (
                <button key={r.slug} onClick={() => setMyRashiSlug(r.slug)} aria-label={`${r.name} राशि चुनें`}>
                  <span aria-hidden>{r.emoji}</span>{r.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="profile-section" aria-label="तुम्हारे लिए आज">
        <div className="section"><div className="section-head"><h2>तुम्हारे लिए आज</h2></div></div>
        <div className="profile-reco-grid">
          {recommendations.map((r) => (
            <Link key={r.kind} href={r.href} className="card profile-reco" aria-label={`${r.kind} — ${r.title}`}>
              <span className="profile-reco-ico" style={{ background: r.tint }} aria-hidden>{r.initial}</span>
              <span className="muted small">{r.kind}</span>
              <b>{r.title}</b>
            </Link>
          ))}
        </div>
      </section>

      <section className="profile-section" aria-label="मेरी उपलब्धियाँ">
        <div className="section"><div className="section-head"><h2>मेरी उपलब्धियाँ</h2></div></div>
        <div className="profile-badges">
          {badges.map((b) => (
            <div key={b.id} className={`profile-badge${b.unlocked ? " unlocked" : " locked"}`} aria-label={`${b.label} — ${b.unlocked ? "मिल गई" : `अभी बाकी, ${b.progress}`}`}>
              <span className="profile-badge-circle" aria-hidden>{b.unlocked ? b.symbol : "🔒"}</span>
              <b>{b.label}</b>
              <span className="muted small">{b.unlocked ? "मिल गई" : b.progress}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="profile-section" aria-label="मेरी भक्ति यात्रा">
        <div className="section"><div className="section-head"><h2>मेरी भक्ति यात्रा</h2></div></div>
        <div className="profile-stats">
          <div className="card profile-stat"><span aria-hidden>🔔</span><b>{bellCount}</b><span className="muted small">बजाई घंटी</span></div>
          <div className="card profile-stat"><span aria-hidden>📿</span><b>{jaapRounds}</b><span className="muted small">पूर्ण माला{jaap ? ` · ${jaap}/108` : ""}</span></div>
          <div className="card profile-stat"><span aria-hidden>🪔</span><b>{bookings.length}</b><span className="muted small">पूजा बुकिंग</span></div>
          <Link href="/vrat-tyohar" className="card profile-stat"><span aria-hidden>📅</span><b>व्रत</b><span className="muted small">कैलेंडर देखें</span></Link>
        </div>
      </section>

      <section className="profile-section" aria-label="मेरी बुकिंग">
        <div className="section"><div className="section-head"><h2>मेरी पूजा बुकिंग</h2><Link href="/puja">नई पूजा</Link></div></div>
        {bookings.length === 0 ? (
          <div className="card profile-empty-booking" style={{ margin: "0 12px", padding: 16, textAlign: "center" }}>
            <div style={{ fontSize: 36 }}>🪔</div>
            <p style={{ fontWeight: 600, marginTop: 6 }}>अभी कोई बुकिंग नहीं है</p>
            <p className="muted small">पहली पूजा पर 50% छूट — BHAKTI50</p>
            <Link href="/puja" className="btn btn-purple" style={{ marginTop: 12, minHeight: 44 }}>पूजा देखें</Link>
          </div>
        ) : (
          <div className="card list-card profile-bookings">
            {bookings.map((b) => (
              <div key={b.id} className="list-row">
                <span style={{ fontSize: 26 }} aria-hidden>{b.emoji}</span>
                <span className="profile-booking-text">
                  <b style={{ display: "block" }}>{b.pujaName}</b>
                  <span className="muted small">{b.date} · {b.time} · {b.name}{b.gotra ? ` · ${b.gotra} गोत्र` : ""}</span>
                </span>
                <span className="end"><b style={{ color: "var(--ink)" }}>{inr(b.price)}</b><br /><span className="small">#{b.id}</span></span>
              </div>
            ))}
          </div>
        )}
      </section>

      <PushSettingsCard />

      <section className="profile-section" aria-label="सेटिंग्स">
        <div className="section"><div className="section-head"><h2>सेटिंग्स</h2></div></div>
        <div className="card list-card profile-settings">
          <div className="list-row">🌙 डार्क थीम
            <span className="end">
              <button className={`switch${dark ? " on" : ""}`} onClick={toggleDark} role="switch" aria-checked={dark} aria-label="डार्क थीम" />
            </span>
          </div>
          <button className="list-row" onClick={() => setCityPickerOpen(true)}>📍 मेरा शहर<span className="end">{city.nameHi} ›</span></button>
          <button className="list-row" onClick={() => showToast("भाषा: हिंदी (English जल्द आएगी)")}>🌐 भाषा<span className="end">हिंदी ›</span></button>
          <Link href="/panchang/aaj" className="list-row">📅 आज का पंचांग<span className="end">›</span></Link>
          <Link href="/rashifal" className="list-row">✨ आज का राशिफल<span className="end">›</span></Link>
          <Link href="/privacy" className="list-row">🔒 गोपनीयता नीति<span className="end">›</span></Link>
        </div>
      </section>
    </>
  );
}
