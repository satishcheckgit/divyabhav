// Mandir ghanti ki awaaz — WebAudio se bani hui, koi bahari audio file nahi.
// Asli ghanti ki pehchaan uske inharmonic partials hain: mool swar ke saath
// upar wale swar jo dheere-dheere ghulte hain. Har partial ek sine oscillator
// hai jiska gain tezi se uthkar lambe samay mein shunya tak girta hai.

export type BellPartial = {
  /** Mool swar (fundamental) ke gunaank mein aavritti */
  ratio: number;
  /** Shuru ki tezzi (0–1), mool swar sabse tez */
  gain: number;
  /** Kitne second mein awaaz ghul jaati hai */
  decay: number;
};

/** Ghanti ka mool swar (Hz) — pooja ki chhoti ghanti jaisa saaf, uncha swar */
export const BELL_FUNDAMENTAL_HZ = 880;

/** Master tezzi — saaf sunai de, kaan ko chubhe nahi */
export const BELL_MASTER_GAIN = 0.55;

export const BELL_PARTIALS: readonly BellPartial[] = [
  { ratio: 1.0, gain: 0.9, decay: 2.8 },
  { ratio: 2.02, gain: 0.55, decay: 2.1 },
  { ratio: 2.74, gain: 0.38, decay: 1.5 },
  { ratio: 3.76, gain: 0.24, decay: 1.0 },
  { ratio: 5.4, gain: 0.12, decay: 0.6 },
  { ratio: 7.9, gain: 0.05, decay: 0.35 },
];

export type BellNote = {
  frequency: number;
  gain: number;
  /** Bajne ka samay (AudioContext ke samay mein) */
  startAt: number;
  /** Awaaz ghulne ka samay */
  endAt: number;
};

/** Shuddh hisaab: diye gaye samay se har partial kab bajega aur kab ghulega. */
export function bellSchedule(startAt: number): BellNote[] {
  return BELL_PARTIALS.map((p) => ({
    frequency: BELL_FUNDAMENTAL_HZ * p.ratio,
    gain: p.gain,
    startAt,
    endAt: startAt + p.decay,
  }));
}

// Ek hi AudioContext baar-baar istemal hota hai — har tap par naya banana
// browser ki seema (lagbhag 6 context) se takra sakta hai.
let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (audioCtx) return audioCtx;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  audioCtx = new Ctor();
  return audioCtx;
}

/**
 * Ghanti bajao. Ye hamesha user ke tap (click handler) ke andar se bulao —
 * browser autoplay niyam ke kaaran AudioContext sirf user gesture par hi
 * chalu hota hai; page load par awaaz kabhi nahi bajti.
 * Awaaz na bane toh chupchaap laut jao — toast/ginati apna kaam karte rahenge.
 */
export function playBell(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    // Gesture ke andar resume — suspended context yahin jaagta hai.
    if (ctx.state === "suspended") void ctx.resume();

    const master = ctx.createGain();
    master.gain.value = BELL_MASTER_GAIN;
    // Baar-baar tez tap par awaaz phate nahi, isliye compressor se guzaro.
    const compressor = ctx.createDynamicsCompressor();
    master.connect(compressor);
    compressor.connect(ctx.destination);

    const startAt = ctx.currentTime + 0.01;
    for (const note of bellSchedule(startAt)) {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = note.frequency;
      const gain = ctx.createGain();
      // Tez prahaar (2ms mein poori tezzi), phir exponential ghulna —
      // asli ghanti ki tarah, achanak band nahi hoti.
      gain.gain.setValueAtTime(0, note.startAt);
      gain.gain.linearRampToValueAtTime(note.gain, note.startAt + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, note.endAt);
      osc.connect(gain);
      gain.connect(master);
      osc.start(note.startAt);
      osc.stop(note.endAt + 0.05);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
    }
  } catch {
    // Awaaz ek sukh hai, zaroorat nahi — galti par app kabhi na ruke.
  }
}
