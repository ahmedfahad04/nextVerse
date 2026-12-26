import test from "node:test";
import assert from "node:assert/strict";
import { searchSurahs } from "../surah-search.ts";

const surahs = (
  [
    [1, "سُورَةُ ٱلْفَاتِحَةِ", "Al-Faatiha", "The Opening"],
    [2, "سُورَةُ البَقَرَةِ", "Al-Baqara", "The Cow"],
    [3, "سُورَةُ آلِ عِمۡرَانَ", "Aal-i-Imraan", "The Family of Imraan"],
    [6, "سُورَةُ الأَنۡعَامِ", "Al-An'aam", "The Cattle"],
    [11, "سُورَةُ هُودٍ", "Hud", "Hud"],
    [24, "سُورَةُ النُّورِ", "An-Noor", "The Light"],
    [36, "سُورَةُ يسٓ", "Yaseen", "Yaseen"],
    [92, "سُورَةُ اللَّيۡلِ", "Al-Lail", "The Night"],
    [105, "سُورَةُ الفِيلِ", "Al-Fil", "The Elephant"],
    [112, "سُورَةُ الإِخۡلَاصِ", "Al-Ikhlaas", "Sincerity"],
    [114, "سُورَةُ النَّاسِ", "An-Naas", "Mankind"],
  ] as const
).map(([number, name, englishName, englishNameTranslation]) => ({
  number,
  name,
  englishName,
  englishNameTranslation,
}));
const first = (query: string) => searchSurahs(surahs, query)[0]?.number;
const all = (query: string) => searchSurahs(surahs, query).map((s) => s.number);

test("a number finds that surah first, then longer numbers", () => {
  assert.deepEqual(all("1"), [1, 11, 105, 112, 114]);
  assert.deepEqual(all("36"), [36]);
  assert.deepEqual(all("১১৪"), [114]);
  assert.deepEqual(all("999"), []);
});

test("names are found in any common spelling, in English, Arabic or by meaning", () => {
  const cases: Array<[string, number]> = [
    ["fatiha", 1],
    ["Al Fatihah", 1],
    ["baqarah", 2],
    ["al-baqara", 2],
    ["imran", 3],
    ["anam", 6],
    ["nur", 24],
    ["yasin", 36],
    ["Ya Sin", 36],
    ["surah yaseen", 36],
    ["lail", 92],
    ["allail", 92],
    ["elephant", 105],
    ["ikhlas", 112],
    ["nas", 114],
    ["الفاتحة", 1],
    ["الناس", 114],
    ["cow", 2],
  ];
  for (const [query, number] of cases) assert.equal(first(query), number, query);
  assert.equal(all("").length, surahs.length);
  assert.equal(all("  ").length, surahs.length);
  assert.deepEqual(all("xyz"), []);
});
