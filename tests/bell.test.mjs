// Ghanti ki awaaz: partials ka hisaab + ringBell se judav.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  BELL_FUNDAMENTAL_HZ,
  BELL_MASTER_GAIN,
  BELL_PARTIALS,
  bellSchedule,
  playBell,
} from "../lib/bell.ts";

test("partials: mool swar sabse pehle, tezzi aur ghulna upar jaate hue ghat-te hain", () => {
  assert.equal(BELL_PARTIALS[0].ratio, 1);
  for (let i = 1; i < BELL_PARTIALS.length; i++) {
    assert.ok(BELL_PARTIALS[i].ratio > BELL_PARTIALS[i - 1].ratio, "ratio badhta jaye");
    assert.ok(BELL_PARTIALS[i].gain < BELL_PARTIALS[i - 1].gain, "gain ghat-ta jaye");
    assert.ok(BELL_PARTIALS[i].decay < BELL_PARTIALS[i - 1].decay, "decay ghat-ta jaye");
  }
  for (const p of BELL_PARTIALS) {
    assert.ok(p.gain > 0 && p.gain <= 1);
    assert.ok(p.decay > 0.2 && p.decay <= 4);
  }
});

test("bellSchedule: har partial sahi aavritti par, ek saath bajta hai", () => {
  const notes = bellSchedule(10);
  assert.equal(notes.length, BELL_PARTIALS.length);
  assert.equal(notes[0].frequency, BELL_FUNDAMENTAL_HZ);
  for (const [i, note] of notes.entries()) {
    assert.equal(note.startAt, 10);
    assert.equal(note.frequency, BELL_FUNDAMENTAL_HZ * BELL_PARTIALS[i].ratio);
    assert.ok(note.endAt > note.startAt);
    assert.ok(note.frequency < 12000, "kaan ke liye surakshit seema");
  }
});

test("master gain saaf sunai dene layak hai, phatne layak nahi", () => {
  assert.ok(BELL_MASTER_GAIN >= 0.3 && BELL_MASTER_GAIN <= 0.8);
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
