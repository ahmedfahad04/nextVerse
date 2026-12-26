"use client";

import Icon, { IconName } from "@/components/Icon";
import { RECITERS } from "@/lib/quran-api";

export type HomeTarget = "memorize" | "practice" | "understand" | "revise" | "settings";

const FEATURES: Array<{ target: HomeTarget; icon: IconName; title: string; text: string }> = [
  {
    target: "memorize",
    icon: "psychology",
    title: "Memorize",
    text: "One surah at a time, by reciting from memory or filling in masked words.",
  },
  {
    target: "practice",
    icon: "shuffle",
    title: "Practice",
    text: "Test yourself on random ayahs from your surahs, a range or the whole Quran.",
  },
  {
    target: "understand",
    icon: "menu_book",
    title: "Understand",
    text: "Read connected ayahs with word by word meaning and Bangla tafsir.",
  },
  {
    target: "revise",
    icon: "event_repeat",
    title: "Spaced repetition",
    text: "Random ayahs from your memorized surahs, with points to keep and win back.",
  },
  {
    target: "settings",
    icon: "headphones",
    title: "Listen your way",
    text: `Choose from ${RECITERS.length} recitations, and set fonts and text size.`,
  },
];

/** The dashboard: where you are, one way to begin, and what the app offers. */
export default function HomeView({
  memorizing,
  due,
  points,
  onOpen,
  onRandom,
}: {
  memorizing: { name: string; clean: number; total: number } | null;
  due: number;
  /** Spaced repetition points over all memorized surahs */
  points: { kept: number; total: number; due: number };
  onOpen: (target: HomeTarget) => void;
  onRandom: () => void;
}) {
  return (
    <>
      <section className="px-4 pb-7 pt-4 text-center">
        <p lang="ar" dir="rtl" className="font-arabic text-2xl leading-loose text-primary">
          بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
        </p>
        <h1 className="mt-3 font-display text-2xl text-ink">One ayah leads to the next</h1>
        <p className="mx-auto mt-1 max-w-sm text-muted">
          Recall the next ayah from memory, work on the ones you struggle with, and keep what you have
          memorized.
        </p>
      </section>

      <section className="card">
        {memorizing ? (
          <>
            <p className="text-sm text-muted">Memorizing now</p>
            <h2 className="font-display text-xl text-ink">{memorizing.name}</h2>
            <progress
              className="mt-3"
              aria-label="Passages Clean"
              value={memorizing.clean}
              max={memorizing.total}
            />
            <p className="mt-1 text-sm text-muted">
              {memorizing.clean} of {memorizing.total} passages Clean
              {due > 0 && `, ${due} due today`}
            </p>
          </>
        ) : (
          <>
            <h2 className="font-display text-lg text-ink">
              {points.total ? "Ready for your next surah" : "Begin your first surah"}
            </h2>
            <p className="mt-1 text-muted">
              Choose one surah and stay with it until every passage is Clean.
            </p>
          </>
        )}
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <button className="btn btn-primary" onClick={() => onOpen("memorize")}>
            <Icon name="psychology" />
            {memorizing ? "Continue memorizing" : "Choose a surah"}
          </button>
          <button className="btn btn-quiet" onClick={onRandom}>
            <Icon name="shuffle" />
            Practice with a random ayah
          </button>
        </div>
      </section>

      {points.total > 0 && (
        <button
          className="card mt-3 flex w-full cursor-pointer items-center justify-between gap-3 text-left hover:border-primary"
          onClick={() => onOpen("revise")}
        >
          <span>
            <span className="block font-bold text-ink">
              {points.kept} of {points.total} points
            </span>
            <span className="text-sm text-muted">
              Spaced repetition{points.due > 0 && `, ${points.due} due today`}
            </span>
          </span>
          <Icon name="chevron_right" className="h-6 w-6 text-primary" />
        </button>
      )}

      <h2 className="mb-2 mt-7 font-display text-lg text-ink">What you can do here</h2>
      <ul className="card divide-y divide-line !py-1">
        {FEATURES.map((f) => (
          <li key={f.target}>
            <button
              className="group flex w-full cursor-pointer items-center gap-4 py-3 text-left"
              onClick={() => onOpen(f.target)}
            >
              <Icon name={f.icon} className="h-6 w-6 text-gold" />
              <span className="min-w-0 flex-1">
                <span className="block font-bold text-ink group-hover:text-primary">
                  {f.title}
                </span>
                <span className="block text-sm text-muted">{f.text}</span>
              </span>
              <Icon name="chevron_right" className="h-5 w-5 text-primary" />
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
