import type { Surah } from "@/types/quran";

type Searchable = Pick<Surah, "number" | "name" | "englishName" | "englishNameTranslation">;

/** Long vowels are spelled in many ways: Yaseen or Yasin, Noor or Nur, Baqara or Baqarah. */
const respell = (word: string) =>
  word
    .replace(/ee/g, "i")
    .replace(/oo/g, "u")
    .replace(/(.)\1+/g, "$1")
    .replace(/ah$/, "a");

/** Lower case words without marks or punctuation, in one agreed spelling. */
function words(text: string): string[] {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\p{M}'’`]/gu, "")
    .replace(/ٱ/g, "ا")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map(respell);
}

/** Surahs matching a number or a name in English or Arabic, best matches first. */
export function searchSurahs<T extends Searchable>(surahs: T[], query: string): T[] {
  const digits = query.trim().replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));
  if (/^\d+$/.test(digits)) {
    const number = String(Number(digits));
    return surahs
      .filter((s) => String(s.number).startsWith(number))
      .sort((a, b) => a.number - b.number);
  }

  const typed = words(query);
  if (typed.length > 1 && /^(surah?|sura|سورة)$/.test(typed[0])) typed.shift();
  const wanted = typed.join("");
  if (!wanted) return surahs;

  const rank = (s: T) => {
    const name = words(s.englishName);
    if (name.join("").startsWith(wanted) || name.slice(1).join("").startsWith(wanted)) return 0;
    // "Allail" typed as one word loses a letter that "Al-Lail" keeps.
    if (name.join("").includes(wanted) || respell(name.join("")).includes(wanted)) return 1;
    return words(s.name).join("").includes(wanted) ||
      words(s.englishNameTranslation).join("").includes(wanted)
      ? 2
      : 3;
  };
  return surahs
    .map((surah) => ({ surah, rank: rank(surah) }))
    .filter((r) => r.rank < 3)
    .sort((a, b) => a.rank - b.rank)
    .map((r) => r.surah);
}
