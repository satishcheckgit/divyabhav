// Hosted backend config + default city sync regression test.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const astro = readFileSync(new URL("../lib/astroserv.ts", import.meta.url), "utf8");
const envExample = readFileSync(new URL("../.env.example", import.meta.url), "utf8");
const store = readFileSync(new URL("../lib/store.ts", import.meta.url), "utf8");

test("default backend hosted https hai, trailing slash saaf hota hai", () => {
  assert.match(astro, /https:\/\/api\.divyabhav\.tech/);
  assert.match(astro, /replace\(\/\\\/\+\$\/, ""\)/);
  assert.match(envExample, /ASTROSERV_API_URL=https:\/\/api\.divyabhav\.tech/);
});

test("hosted latency ke hisaab se timeout", () => {
  assert.match(astro, /TIMEOUT_MS = 8000/);
  assert.match(astro, /KUNDLI_TIMEOUT_MS = 15000/);
});

test("city cookie aur persisted city sync rehte hain", () => {
  assert.match(store, /onRehydrateStorage/);
  assert.match(store, /parseCityCookie\(raw\)/);
});
