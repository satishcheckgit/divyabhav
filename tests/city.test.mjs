// City cookie + fallback filter test.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_CITY, FALLBACK_CITIES, filterCities,
  parseCityCookie, serializeCityCookie, toCity,
} from "../lib/city.ts";

test("parseCityCookie: sahi cookie round-trip", () => {
  const lucknow = FALLBACK_CITIES.find((c) => c.id === "lucknow");
  assert.deepEqual(parseCityCookie(serializeCityCookie(lucknow)), lucknow);
});

test("parseCityCookie: khaali/gadbad par Delhi default", () => {
  assert.deepEqual(parseCityCookie(undefined), DEFAULT_CITY);
  assert.deepEqual(parseCityCookie(""), DEFAULT_CITY);
  assert.deepEqual(parseCityCookie("not-json"), DEFAULT_CITY);
  assert.deepEqual(parseCityCookie(encodeURIComponent('{"id":"x"}')), DEFAULT_CITY);
  const badLat = { ...DEFAULT_CITY, lat: 999 };
  assert.deepEqual(parseCityCookie(serializeCityCookie(badLat)), DEFAULT_CITY);
  const badTz = { ...DEFAULT_CITY, timezone: "not a tz!" };
  assert.deepEqual(parseCityCookie(serializeCityCookie(badTz)), DEFAULT_CITY);
});

test("filterCities: English, Hindi, state teeno se khoj", () => {
  assert.ok(filterCities("luck").some((c) => c.id === "lucknow"));
  assert.ok(filterCities("लखनऊ").some((c) => c.id === "lucknow"));
  assert.ok(filterCities("uttar pradesh").length >= 5);
  assert.equal(filterCities("").length, FALLBACK_CITIES.length);
  assert.equal(filterCities("zzzz").length, 0);
});

test("toCity: AstroServ geo shape se City, gadbad par null", () => {
  const c = toCity({
    id: "lucknow", nameHi: "लखनऊ (उ.प्र.)", nameEn: "Lucknow",
    state: "Uttar Pradesh", country: "IN", lat: 26.8467, lon: 80.9462,
    elevationMeters: 123, timezone: "Asia/Kolkata", timezoneOffsetMinutes: 330,
  });
  assert.equal(c.id, "lucknow");
  assert.equal(c.lat, 26.8467);
  assert.equal(toCity(null), null);
  assert.equal(toCity({ id: "x" }), null);
});
