// Mandir ghanti ki awaaz — WebAudio se bani hui, koi bahari audio file nahi.
//
// Asli kansya (bronze) ghanti ki pehchaan teen cheezon se hoti hai:
//  1. Inharmonic partials — hum (aadha swar), prime, tierce, quint, nominal
//     jaise swar jo saath bajte hain par seedhe gunaank mein nahi hote.
//  2. Prahaar — jeebh (clapper) ke takrane ki chhoti si "thok", uske baad
//     awaaz pehle tezi se baithti hai, phir lambi goonj mein ghulti hai.
//  3. Halki kampan (beating) — ek hi swar ki do lagbhag-barabar aavrittiyan
//     aapas mein takra kar shimmer deti hain, isliye ghanti "zinda" lagti hai,
//     electronic beep nahi.

export type BellPartial = {
  /** Mool swar (prime) ke gunaank mein aavritti */
  ratio: number;
  /** Shuru ki tezzi (0–1) */
  gain: number;
  /** Kitne second mein awaaz poori ghul jaati hai */
  decay: number;
  /**
   * Kampan ke liye jodi ka faasla (cents). Diya ho toh ye partial do
   * oscillatoron mein bajta hai — ek itna uncha, ek itna neecha — aur
   * dono ke beech ki halki takkar goonj ko shimmer deti hai.
   */
  beatCents?: number;
};

/**
 * Ghanti ka mool swar (prime, Hz). 698 Hz (F5) — haath ki pooja-ghanti
 * jaisa bhara hua swar, par zara uncha taaki awaaz sharp lage; isse
 * zyada uncha jaate hi awaaz electronic chime jaisi patli ho jaati hai.
 */
export const BELL_FUNDAMENTAL_HZ = 698.46;

/** Master tezzi — loud aur saaf, compressor phatne se rokta hai */
export const BELL_MASTER_GAIN = 0.75;

/** Upar ki chamak ki seema (Hz) — unchi taaki ghanti sharp khanke */
export const BELL_LOWPASS_HZ = 9000;

/**
 * Kansya ghanti ke partials. Neeche wale (hum/prime) sabse lambi goonj
 * dete hain, nominal prahaar ki pehchaan hai, upar wale sirf chamak
 * dekar jaldi ghul jaate hain — yahi kram asli ghanti ka hai.
 */
export const BELL_PARTIALS: readonly BellPartial[] = [
  { ratio: 0.5, gain: 0.42, decay: 5.5 }, // hum — goonj ki neev, sabse lamba
  { ratio: 1.0, gain: 0.66, decay: 5.0, beatCents: 4 }, // prime — mool swar
  { ratio: 1.19, gain: 0.3, decay: 3.2, beatCents: 5 }, // tierce — ghanti ka "rang"
  { ratio: 1.5, gain: 0.2, decay: 2.6 }, // quint
  { ratio: 2.0, gain: 0.56, decay: 3.8, beatCents: 3 }, // nominal — prahaar ka swar, sharp pehchaan
  { ratio: 2.74, gain: 0.26, decay: 1.6 },
  { ratio: 3.36, gain: 0.2, decay: 1.1 },
  { ratio: 4.07, gain: 0.14, decay: 0.75 },
  { ratio: 5.43, gain: 0.08, decay: 0.45 },
  { ratio: 6.79, gain: 0.045, decay: 0.3 },
];

export type BellNote = {
  frequency: number;
  gain: number;
  /** Kampan jodi ke liye sur ka faasla (cents), akele swar par 0 */
  detuneCents: number;
  /** Bajne ka samay (AudioContext ke samay mein) */
  startAt: number;
  /** Awaaz ghulne ka samay */
  endAt: number;
};

/** Shuddh hisaab: diye gaye samay se har partial kab bajega aur kab ghulega. */
export function bellSchedule(startAt: number): BellNote[] {
  const notes: BellNote[] = [];
  for (const p of BELL_PARTIALS) {
    const frequency = BELL_FUNDAMENTAL_HZ * p.ratio;
    if (p.beatCents) {
      // Jodi: aadhi-aadhi tezzi, ek uncha ek neecha — beech mein kampan.
      for (const sign of [1, -1]) {
        notes.push({
          frequency,
          gain: p.gain / 2,
          detuneCents: sign * p.beatCents,
          startAt,
          endAt: startAt + p.decay,
        });
      }
    } else {
      notes.push({
        frequency,
        gain: p.gain,
        detuneCents: 0,
        startAt,
        endAt: startAt + p.decay,
      });
    }
  }
  return notes;
}

// Ek hi AudioContext baar-baar istemal hota hai — har tap par naya banana
// browser ki seema (lagbhag 6 context) se takra sakta hai.
let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;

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

/** Prahaar ki thok ke liye safed shor ka chhota tukda — ek baar banta hai. */
function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;
  const length = Math.ceil(ctx.sampleRate * 0.09);
  noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  return noiseBuffer;
}

/**
 * Jeebh ke takrane ki thok: bandpass se chhana hua chhota shor-burst.
 * Ek unchi "khanak" (dhaatu ki chamak) aur ek neechi "thok" (shareer ki
 * goonj ki shuruaat) — bina iske ghanti synth-beep lagti hai.
 */
function playStrike(ctx: AudioContext, destination: AudioNode, startAt: number): void {
  const source = ctx.createBufferSource();
  source.buffer = getNoiseBuffer(ctx);
  const bands = [
    { frequency: 3400, q: 0.8, gain: 0.24, decay: 0.055 },
    { frequency: 920, q: 2.2, gain: 0.16, decay: 0.04 },
  ];
  for (const band of bands) {
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = band.frequency;
    filter.Q.value = band.q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, startAt);
    gain.gain.linearRampToValueAtTime(band.gain, startAt + 0.0015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + band.decay);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(destination);
  }
  source.start(startAt);
  source.stop(startAt + 0.09);
  source.onended = () => source.disconnect();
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
    // Har prahaar haath ka hai — tezzi mein halka sa farq, taaki baar-baar
    // bajane par awaaz ek hi recording jaisi na lage.
    master.gain.value = BELL_MASTER_GAIN * (0.94 + Math.random() * 0.1);
    // Chamak ki seema: unchi kirchirahat kate, par sharp khanak bani rahe.
    const warmth = ctx.createBiquadFilter();
    warmth.type = "lowpass";
    warmth.frequency.value = BELL_LOWPASS_HZ;
    warmth.Q.value = 0.4;
    // Loud awaaz phate nahi, isliye compressor zara sakht rakha hai —
    // prahaar ki unchai dabti hai, goonj poori sunai deti hai.
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 24;
    compressor.ratio.value = 6;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.25;
    master.connect(warmth);
    warmth.connect(compressor);
    compressor.connect(ctx.destination);

    const startAt = ctx.currentTime + 0.01;
    playStrike(ctx, master, startAt);

    for (const note of bellSchedule(startAt)) {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = note.frequency;
      // Prahaar ke pal sur zara sa uncha hota hai, phir apni jagah baithta
      // hai — asli ghanti mein dhaatu ke kaanpne se aisa hi hota hai.
      const glideCents = Math.min(16, 6 + note.frequency / 400);
      const jitterCents = (Math.random() - 0.5) * 3;
      osc.detune.setValueAtTime(note.detuneCents + jitterCents + glideCents, note.startAt);
      osc.detune.linearRampToValueAtTime(note.detuneCents + jitterCents, note.startAt + 0.06);

      const gain = ctx.createGain();
      const decaySeconds = note.endAt - note.startAt;
      // Do-hissa ghulna: pehle tez prahaar baithta hai (lagbhag teesra
      // hissa reh jaata hai), phir lambi goonj dheere-dheere ghulti hai.
      const settleAt = note.startAt + Math.min(0.18, decaySeconds * 0.12);
      gain.gain.setValueAtTime(0, note.startAt);
      gain.gain.linearRampToValueAtTime(note.gain, note.startAt + 0.0025);
      gain.gain.exponentialRampToValueAtTime(note.gain * 0.34, settleAt);
      // Lakshya shunya ke bajaye apni tezzi ka chhota hissa hai — warna
      // exponential goonj ko pehle hi second mein daba deta hai. Isse
      // hum/prime ki goonj 4–5 second tak halki sunai deti rehti hai.
      gain.gain.exponentialRampToValueAtTime(note.gain * 0.0015, note.endAt);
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
