"use client";

import { ReactNode } from "react";
import { useLoaded } from "@/components/ui";
import { WordLanguage, getWords } from "@/lib/quran-api";
import { AppSettings } from "@/lib/settings";

/** Each Arabic word above its meaning. Shows `fallback` until the words arrive. */
export default function WordByWord({
  surah,
  ayah,
  language,
  settings,
  fallback,
}: {
  surah: number;
  ayah: number;
  language: WordLanguage;
  settings: AppSettings;
  fallback: ReactNode;
}) {
  const { data, failed, retry } = useLoaded(`${language}/${surah}:${ayah}`, () =>
    getWords(surah, ayah, language),
  );
  if (!data) {
    return (
      <>
        {fallback}
        {failed && (
          <button
            className="min-h-11 cursor-pointer text-sm text-failed underline underline-offset-4"
            onClick={retry}
          >
            Word meanings did not load. Try again
          </button>
        )}
      </>
    );
  }
  return (
    <ul dir="rtl" aria-label="Word by word" className="flex flex-wrap gap-x-4 gap-y-2">
      {data.map((word, i) => (
        <li key={i} className="flex max-w-full flex-col items-center text-center">
          <span
            lang="ar"
            className={`${settings.arabicFont} leading-[2.3] text-ink`}
            style={{ fontSize: settings.fontSize }}
          >
            {word.arabic}
          </span>
          <span
            lang={language}
            dir="ltr"
            className={`${language === "bn" ? "font-bengali" : ""} max-w-32 leading-snug text-primary`}
            style={{ fontSize: Math.max(12, settings.fontSize * 0.46) }}
          >
            {word.meaning}
          </span>
        </li>
      ))}
    </ul>
  );
}
