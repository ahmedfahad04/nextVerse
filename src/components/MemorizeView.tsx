"use client";

import { useState } from "react";
import Icon from "@/components/Icon";
import PassageCard, { MethodPicker, passageLabel } from "@/components/PassageCard";
import { GRADES } from "@/components/RecallCard";
import SurahSelector from "@/components/SurahSelector";
import { PageTitle, SharedProps } from "@/components/ui";
import { Grade, HifzData, Passage, passageId, progress } from "@/lib/hifz";

export default function MemorizeView({
  hifz,
  onGrade,
  onUnderstand,
  hasMore,
  onStart,
  onMore,
  ...shared
}: SharedProps & {
  hifz: HifzData;
  onGrade: (passage: Passage, grade: Grade) => void;
  onUnderstand: (passage: Passage) => void;
  /** More passages of the current surah can be added today */
  hasMore: boolean;
  onStart: (surah: number) => void;
  onMore: () => void;
}) {
  const [selected, setActive] = useState<Passage | null>(null);
  const { items } = hifz.plan;
  // The plan can change while a passage is open, for example if its surah is removed.
  const active = items.find(
    (i) => selected && passageId(i) === passageId(selected) && i.end === selected.end,
  );
  const remaining = items.filter((i) => !i.grade);
  const name = (p: Passage) => shared.surahs.find((s) => s.number === p.surah)?.englishName;

  const open = (passage: Passage | null) => {
    setActive(passage);
    window.scrollTo(0, 0);
  };

  if (active) {
    return (
      <>
        <div className="mb-4 flex items-center justify-between gap-3">
          <button className="btn btn-quiet" onClick={() => open(null)}>
            <Icon name="arrow_back" />
            Back
          </button>
          <span className="font-semibold text-muted">
            {items.findIndex((i) => passageId(i) === passageId(active)) + 1} of {items.length}
          </span>
        </div>
        <PassageCard
          key={passageId(active)}
          {...shared}
          passage={active}
          saved
          onGrade={(grade) => onGrade(active, grade)}
          onNext={() =>
            open(remaining.find((i) => passageId(i) !== passageId(active)) ?? null)
          }
          onUnderstand={() => onUnderstand(active)}
        />
      </>
    );
  }

  const current = shared.surahs.find((s) => s.number === hifz.current?.surah);
  const { clean, total } = progress(hifz, shared.settings.recallCount);
  const waiting = hifz.portions.filter(
    (p) => p.surah !== current?.number && !hifz.completed.includes(p.surah),
  );

  return (
    <>
      <PageTitle title="Memorize">One surah at a time, until every passage is Clean.</PageTitle>

      {current ? (
        <section className="card mb-4">
          <p className="text-sm text-muted">Current surah</p>
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-display text-xl text-ink">{current.englishName}</h2>
            <span lang="ar" dir="rtl" className="font-arabic text-xl text-primary">
              {current.name.replace(/^\S+\s/, "")}
            </span>
          </div>
          <progress className="mt-3" aria-label="Passages Clean" value={clean} max={total} />
          <p className="mt-1 text-sm text-muted">
            {clean} of {total} passages Clean
          </p>
          {!hifz.current?.started && (
            <details className="mt-2">
              <summary className="cursor-pointer py-2 text-sm font-semibold text-primary">
                Choose a different surah
              </summary>
              <SurahPicker {...shared} hifz={hifz} onStart={onStart} />
            </details>
          )}
        </section>
      ) : (
        <section className="card mb-4">
          <h2 className="font-display mb-1 text-lg text-ink">
            {hifz.completed.length ? "Surah complete. Choose your next one" : "Choose your surah"}
          </h2>
          <p className="mb-4 text-muted">
            After your first grade, the other surahs stay locked until this one is fully memorized.
          </p>
          <SurahPicker {...shared} hifz={hifz} onStart={onStart} />
        </section>
      )}

      {items.length > 0 && (
        <>
          <h2 className="font-display mb-3 mt-6 text-lg text-ink">
            {remaining.length ? (
              <>
                <span className="font-sans">{remaining.length}</span> due today
              </>
            ) : (
              "Done for today"
            )}
          </h2>
          <ol className="mb-4 space-y-2">
            {items.map((item) => {
              const grade = GRADES.find((g) => g.id === item.grade);
              return (
                <li key={passageId(item)}>
                  <button
                    onClick={() => open(item)}
                    className="card flex w-full cursor-pointer items-center justify-between gap-3 py-3 text-left hover:border-primary sm:py-4"
                  >
                    <span>
                      <span className="block font-semibold text-ink">{name(item)}</span>
                      <span className="text-sm text-muted">
                        {passageLabel(shared.settings.method, item)}
                        {!item.grade && item.surah !== current?.number && ", review"}
                      </span>
                    </span>
                    {grade ? (
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold text-white ${grade.style}`}
                      >
                        {grade.label}
                      </span>
                    ) : (
                      <Icon name="chevron_right" className="h-6 w-6 text-primary" />
                    )}
                  </button>
                </li>
              );
            })}
          </ol>
        </>
      )}

      {remaining.length > 0 ? (
        <button className="btn btn-primary w-full" onClick={() => open(remaining[0])}>
          {remaining.length < items.length ? "Continue" : "Start"}
        </button>
      ) : hasMore ? (
        <button className="btn btn-primary w-full" onClick={onMore}>
          Keep going with {current?.englishName}
        </button>
      ) : (
        current && (
          <p className="text-center text-muted">
            Tap a Shaky or Failed passage to recite it again. It must be Clean to finish the surah.
          </p>
        )
      )}

      <section className="card mt-6">
        <MethodPicker settings={shared.settings} onChange={shared.updateSettings} />
      </section>

      {current && (
        <div className="mt-6 flex gap-3 rounded-2xl bg-mist p-4 text-sm text-muted">
          <Icon name="lock" className="h-5 w-5 text-primary" />
          <p>
            The next surah opens when all of {current.englishName} is Clean.
            {waiting.length > 0 &&
              ` Waiting: ${waiting
                .slice(0, 5)
                .map((p) => shared.surahs.find((s) => s.number === p.surah)?.englishName)
                .join(", ")}${waiting.length > 5 ? ` and ${waiting.length - 5} more` : ""}.`}
          </p>
        </div>
      )}
    </>
  );
}

function SurahPicker({
  surahs,
  hifz,
  onStart,
}: Pick<SharedProps, "surahs"> & { hifz: HifzData; onStart: (surah: number) => void }) {
  const choices = surahs.filter(
    (s) => !hifz.completed.includes(s.number) && s.number !== hifz.current?.surah,
  );
  const known = choices.find((s) => hifz.portions.some((p) => p.surah === s.number));
  const [picked, setPicked] = useState<number | null>(null);
  const value = choices.some((s) => s.number === picked)
    ? picked!
    : (known ?? choices[choices.length - 1])?.number;
  const surah = choices.find((s) => s.number === value);
  if (!surah) return <p className="text-muted">You have completed every surah. Alhamdulillah.</p>;

  return (
    <>
      <SurahSelector label="Surah" surahs={choices} value={surah.number} onChange={setPicked} />
      <button className="btn btn-primary mt-3 w-full" onClick={() => onStart(surah.number)}>
        Memorize {surah.englishName}, {surah.numberOfAyahs} ayahs
      </button>
    </>
  );
}
