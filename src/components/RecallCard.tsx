"use client";

import { useState } from "react";
import AyahBlock from "@/components/AyahBlock";
import { FontSizeButtons, Notice, SharedProps, useSurahText } from "@/components/ui";
import { Grade, Passage } from "@/lib/hifz";

export const GRADES: Array<{ id: Grade; label: string; hint: string; style: string }> = [
  { id: "clean", label: "Clean", hint: "No mistakes", style: "bg-emerald-700 hover:bg-emerald-800" },
  { id: "shaky", label: "Shaky", hint: "Paused or slipped", style: "bg-amber-700 hover:bg-amber-800" },
  { id: "failed", label: "Failed", hint: "Could not recall", style: "bg-red-700 hover:bg-red-800" },
];

/** Show one ayah, recite the next few from memory, reveal, then grade. */
export default function RecallCard({
  passage,
  surahs,
  settings,
  updateSettings,
  onGrade,
  onUnderstand,
}: SharedProps & {
  passage: Passage;
  onGrade: (grade: Grade) => void;
  onUnderstand: () => void;
}) {
  const [revealed, setRevealed] = useState(false);
  const [showName, setShowName] = useState(settings.showDetails);
  const { data: text, failed, retry } = useSurahText(passage.surah);
  const surah = surahs.find((s) => s.number === passage.surah);
  const hidden = Array.from(
    { length: passage.end - passage.cue },
    (_, i) => passage.cue + 1 + i,
  );
  const nameVisible = showName || revealed;

  if (failed) {
    return (
      <Notice onRetry={retry}>
        Could not load this passage. Check your internet connection.
      </Notice>
    );
  }
  if (!text) return <p className="card py-16 text-center text-lg">Loading passage…</p>;

  return (
    <div className="space-y-4">
      <section className="card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {nameVisible ? (
            <h2 className="text-lg font-bold text-emerald-950">
              {surah?.englishName} {passage.surah}:{passage.cue}
            </h2>
          ) : (
            <button className="btn btn-quiet" onClick={() => setShowName(true)}>
              Show surah name
            </button>
          )}
          <FontSizeButtons settings={settings} updateSettings={updateSettings} />
        </div>
        <AyahBlock
          text={text}
          number={passage.cue}
          settings={settings}
          showNumber={nameVisible}
          autoplay={settings.audioAutoplay}
        />
      </section>

      {!revealed ? (
        <section className="rounded-3xl border-2 border-dashed border-emerald-700/40 p-6 text-center">
          <h2 className="text-xl font-bold text-emerald-950">
            Recite the next {hidden.length === 1 ? "ayah" : `${hidden.length} ayahs`} from memory
          </h2>
          <p className="mb-5 mt-1 text-slate-600">Finish reciting before you check.</p>
          <button className="btn btn-primary w-full text-lg" onClick={() => setRevealed(true)}>
            Reveal and check
          </button>
        </section>
      ) : (
        <>
          <section aria-label="Answer" className="card divide-y divide-emerald-900/10">
            {hidden.map((n) => (
              <div key={n} className="py-5 first:pt-0 last:pb-0">
                <AyahBlock text={text} number={n} settings={settings} />
              </div>
            ))}
          </section>
          <section className="card">
            <h2 className="mb-3 text-center text-lg font-bold text-emerald-950">
              How was your recitation?
            </h2>
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {GRADES.map((g) => (
                <button
                  key={g.id}
                  onClick={() => onGrade(g.id)}
                  className={`flex min-h-20 flex-col items-center justify-center rounded-2xl px-1 text-white ${g.style}`}
                >
                  <span className="text-lg font-bold">{g.label}</span>
                  <span className="text-center text-xs sm:text-sm">{g.hint}</span>
                </button>
              ))}
            </div>
            <button className="btn btn-quiet mt-4 w-full" onClick={onUnderstand}>
              Read the meaning and tafsir
            </button>
          </section>
        </>
      )}
    </div>
  );
}
