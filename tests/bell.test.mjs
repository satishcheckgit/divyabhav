// Ghanti ki awaaz: kansya partials ka hisaab + ringBell se judav.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  BELL_FUNDAMENTAL_HZ,
  BELL_LOWPASS_HZ,
  BELL_MASTER_GAIN,
  BELL_PARTIALS,
  bellSchedule,
  playBell,
} from "../lib/bell.ts";

const byRatio = (ratio) => BELL_PARTIALS.find((p) => p.ratio === ratio);

test("mool swar sharp hai par electronic chime nahi", () => {
  assert.ok(BELL_FUNDAMENTAL_HZ >= 680 && BELL_FUNDAMENTAL_HZ <= 720);
});

test("kansya ghanti ke partials: hum, prime, tierce, quint, nominal sab hain", () => {
  for (const ratio of [0.5, 1.0, 1.19, 1.5, 2.0, 2.74, 3.36, 4.07]) {
    assert.ok(byRatio(ratio), `ratio ${ratio} wala partial hona chahiye`);
  }
  for (let i = 1; i < BELL_PARTIALS.length; i++) {
    assert.ok(BELL_PARTIALS[i].ratio > BELL_PARTIALS[i - 1].ratio, "ratio badhta jaye");
  }
  for (const p of BELL_PARTIALS) {
    assert.ok(p.gain > 0 && p.gain <= 1);
    assert.ok(p.decay >= 0.25 && p.decay <= 6.5);
  }
});

test("goonj ka kram asli ghanti jaisa: hum/prime sabse lamba, upar wale jaldi ghulte hain", () => {
  const hum = byRatio(0.5);
  const prime = byRatio(1.0);
  const nominal = byRatio(2.0);
  assert.ok(hum.decay >= 4.5, "hum ki goonj lambi ho");
  assert.ok(prime.decay >= 4.5, "prime ki goonj lambi ho");
  assert.ok(hum.decay >= prime.decay);
  assert.ok(prime.gain >= nominal.gain, "prime sabse bhara swar");
  // Nominal ke upar har partial pichhle se jaldi ghulta aur halka hota hai —
  // chamak pehle jaati hai, goonj peeche rehti hai.
  const aboveNominal = BELL_PARTIALS.filter((p) => p.ratio >= 2.0);
  for (let i = 1; i < aboveNominal.length; i++) {
    assert.ok(aboveNominal[i].decay < aboveNominal[i - 1].decay, "decay ghat-ta jaye");
    assert.ok(aboveNominal[i].gain < aboveNominal[i - 1].gain, "gain ghat-ta jaye");
  }
});

test("bellSchedule: kampan jodi ke saath sahi aavritti, ek saath prahaar", () => {
  const notes = bellSchedule(10);
  const paired = BELL_PARTIALS.filter((p) => p.beatCents).length;
  assert.ok(paired >= 2, "prime/nominal par kampan jodi ho");
  assert.equal(notes.length, BELL_PARTIALS.length + paired);
  for (const note of notes) {
    assert.equal(note.startAt, 10);
    assert.ok(note.endAt > note.startAt);
    assert.ok(note.frequency < 12000, "kaan ke liye surakshit seema");
    assert.ok(note.gain > 0);
  }
  // Prime ki jodi: ek uncha, ek neecha, barabar faasla, aadhi-aadhi tezzi
  const primeNotes = notes.filter((n) => n.frequency === BELL_FUNDAMENTAL_HZ);
  assert.equal(primeNotes.length, 2);
  assert.equal(primeNotes[0].detuneCents, -primeNotes[1].detuneCents);
  assert.ok(Math.abs(primeNotes[0].detuneCents) >= 2 && Math.abs(primeNotes[0].detuneCents) <= 8);
  assert.equal(primeNotes[0].gain, primeNotes[1].gain);
  // Hum akela bajta hai, prime se aadhi aavritti par
  const humNotes = notes.filter((n) => n.frequency === BELL_FUNDAMENTAL_HZ * 0.5);
  assert.equal(humNotes.length, 1);
  assert.equal(humNotes[0].detuneCents, 0);
});

test("master gain loud hai, phatne layak nahi; chamak sharp hai", () => {
  assert.ok(BELL_MASTER_GAIN >= 0.65 && BELL_MASTER_GAIN <= 0.85);
  assert.ok(BELL_LOWPASS_HZ >= 8500 && BELL_LOWPASS_HZ <= 10000, "lowpass uncha, khanak sharp");
  // Nominal aur upar wale partials mein chamak ka zor ho
  assert.ok(byRatio(2.0).gain >= 0.52, "nominal zor se baje");
  assert.ok(byRatio(2.74).gain >= 0.24);
  assert.ok(byRatio(4.07).gain >= 0.12);
});

test("prahaar ki thok, garmaahat aur sur ka baithna code mein hai", () => {
  const bell = readFileSync(new URL("../lib/bell.ts", import.meta.url), "utf8");
  assert.match(bell, /createBufferSource\(\)/, "shor-burst se thok bane");
  assert.match(bell, /"bandpass"/, "thok bandpass se chhane");
  assert.match(bell, /"lowpass"/, "kirchiri chamak kate, garmaahat rahe");
  assert.match(bell, /osc\.detune\.linearRampToValueAtTime/, "sur prahaar ke baad baithe");
  assert.match(bell, /note\.gain \* 0\.34/, "do-hissa ghulna: prahaar baithe, goonj rahe");
});

test("playBell browser ke bina (server/test) chupchaap laut jata hai", () => {
  assert.doesNotThrow(() => playBell());
});

test("ringBell asal awaaz bajata hai — sirf toast/ginati nahi", () => {
  const store = readFileSync(new URL("../lib/store.ts", import.meta.url), "utf8");
  assert.match(store, /import \{ playBell \} from "\.\/bell"/);
  const ringBell = store.slice(store.indexOf("ringBell: () => {"));
  assert.match(ringBell.slice(0, 300), /playBell\(\)/);
  // Toast aur ginati pehle jaise barkarar
  assert.match(store, /घंटी बजी — ॐ नमः शिवाय/);
  assert.match(store, /bellCount: get\(\)\.bellCount \+ 1/);
});

test("AudioContext sirf tap par banta/jaagta hai, page load par nahi", () => {
  const bell = readFileSync(new URL("../lib/bell.ts", import.meta.url), "utf8");
  // Context sirf getAudioContext() ke andar banta hai, aur use sirf playBell bulata hai —
  // module load hote hi koi context nahi banta, page load par awaaz nahi bajti.
  assert.equal(bell.match(/getAudioContext\(\)/g).length, 2); // paribhasha + playBell ke andar bulaav
  const playBellBody = bell.slice(bell.indexOf("export function playBell"));
  assert.match(playBellBody, /getAudioContext\(\)/);
  assert.match(bell, /ctx\.state === "suspended"\) void ctx\.resume\(\)/);
});
