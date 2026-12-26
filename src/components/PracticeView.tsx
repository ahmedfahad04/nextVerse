"use client";

import { useState } from "react";
import Icon from "@/components/Icon";
import RecallCard, { GRADES } from "@/components/RecallCard";
import SurahSelector, { AyahSelect } from "@/components/SurahSelector";
import { PageTitle, SharedProps } from "@/components/ui";
import {
  Grade,
  Passage,
  Portion,
  isMemorized,
  passageId,
  randomPassage,
  rangeToPortions,
} from "@/lib/hifz";
import { PracticeScope } from "@/lib/settings";

const SCOPES: Array<{ id: PracticeScope; label: string }> = [
  { id: "mine", label: "My surahs" },
  { id: "range", label: "A range" },
  { id: "all", label: "Whole Quran" },
];

export default function PracticeView({
  portions,
  onGrade,
  onUnderstand,
  onAddSurahs,
  ...shared
}: SharedProps & {
  portions: Portion[];
  onGrade: (passage: Passage, grade: Grade) => void;
  onUnderstand: (passage: Passage) => void;
  onAddSurahs: () => void;
}) {
  const { surahs, settings, updateSettings } = shared;
  const [round, setRound] = useState<{ passage: Passage; id: number } | null>(null);
  const [message, setMessage] = useState("");

  const scope = settings.practiceScope;
  const ayahsIn = (n: number) => surahs.find((s) => s.number === n)?.numberOfAyahs ?? 1;
  const source =
    scope === "mine"
      ? portions
      : scope === "range"
        ? rangeToPortions(
            surahs,
            { surah: settings.rangeStart, ayah: settings.rangeStartAyat },
            { surah: settings.rangeEnd, ayah: settings.rangeEndAyat },
          )
        : surahs.map((s) => ({ surah: s.number, from: 1, to: s.numberOfAyahs }));
  const possible = source.some((p) => p.to > p.from);

  const next = () => {
    const passage = randomPassage(source, settings.recallCount);
    setRound(passage && { passage, id: (round?.id ?? 0) + 1 });
    window.scrollTo(0, 0);
  };

  if (round) {
    const { passage } = round;
    return (
      <>
        <div className="mb-4 flex items-center justify-between gap-3">
          <button className="btn btn-quiet" onClick={() => setRound(null)}>
            <Icon name="arrow_back" />
            Back
          </button>
          <button className="btn btn-quiet" onClick={next}>
            Skip
          </button>
        </div>
        <p role="status" className={message ? "mb-4 text-center font-semibold text-primary" : "sr-only"}>
          {message}
        </p>
        <RecallCard
          key={`${round.id}-${passageId(passage)}`}
          {...shared}
          passage={passage}
          onGrade={(grade) => {
            const label = GRADES.find((g) => g.id === grade)!.label;
            if (isMemorized(portions, passage)) {
              onGrade(passage, grade);
              setMessage(`Saved as ${label}. Here is another passage.`);
            } else {
              setMessage(`${label}, not saved: this passage is not in My surahs. Here is another.`);
            }
            next();
          }}
          onUnderstand={() => onUnderstand(passage)}
        />
      </>
    );
  }

  return (
    <>
      <PageTitle title="Practice">
        Get a random ayah and recite the next {settings.recallCount} from memory.
      </PageTitle>
      <section className="card space-y-6">
        <fieldset>
          <legend className="mb-2 font-semibold text-ink">Choose from</legend>
          <div className="grid grid-cols-3 gap-2">
            {SCOPES.map((s) => (
              <button
                key={s.id}
                aria-pressed={scope === s.id}
                className="btn btn-choice"
                onClick={() => updateSettings({ practiceScope: s.id })}
              >
                {s.label}
              </button>
            ))}
          </div>
        </fieldset>

        {scope === "range" && (
          <div className="space-y-4">
            <div className="grid grid-cols-[1fr_6rem] gap-3">
              <SurahSelector
                label="From surah"
                surahs={surahs}
                value={settings.rangeStart}
                onChange={(n) => updateSettings({ rangeStart: n, rangeStartAyat: 1 })}
              />
              <AyahSelect
                label="Ayah"
                max={ayahsIn(settings.rangeStart)}
                value={settings.rangeStartAyat}
                onChange={(n) => updateSettings({ rangeStartAyat: n })}
              />
            </div>
            <div className="grid grid-cols-[1fr_6rem] gap-3">
              <SurahSelector
                label="To surah"
                surahs={surahs}
                value={settings.rangeEnd}
                onChange={(n) => updateSettings({ rangeEnd: n, rangeEndAyat: ayahsIn(n) })}
              />
              <AyahSelect
                label="Ayah"
                max={ayahsIn(settings.rangeEnd)}
                value={settings.rangeEndAyat}
                onChange={(n) => updateSettings({ rangeEndAyat: n })}
              />
            </div>
          </div>
        )}

        <fieldset>
          <legend className="mb-2 font-semibold text-ink">Ayahs to recite</legend>
          <div className="grid grid-cols-3 gap-2">
            {[3, 4, 5].map((n) => (
              <button
                key={n}
                aria-pressed={settings.recallCount === n}
                className="btn btn-choice"
                onClick={() => updateSettings({ recallCount: n })}
              >
                {n}
              </button>
            ))}
          </div>
        </fieldset>

        {possible ? (
          <button
            className="btn btn-primary w-full"
            onClick={() => {
              setMessage("");
              next();
            }}
          >
            Start practice
          </button>
        ) : scope === "mine" ? (
          <button className="btn btn-primary w-full" onClick={onAddSurahs}>
            Choose my surahs first
          </button>
        ) : (
          <p className="text-muted">Choose a range with at least two ayahs of one surah.</p>
        )}
      </section>
    </>
  );
}
