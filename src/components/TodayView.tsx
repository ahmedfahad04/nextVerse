"use client";

import { useState } from "react";
import RecallCard, { GRADES } from "@/components/RecallCard";
import { PageTitle, SharedProps } from "@/components/ui";
import { Grade, HifzData, Passage, passageId } from "@/lib/hifz";

export default function TodayView({
  hifz,
  onGrade,
  onUnderstand,
  onAddSurahs,
  onMore,
  ...shared
}: SharedProps & {
  hifz: HifzData;
  onGrade: (passage: Passage, grade: Grade) => void;
  onUnderstand: (passage: Passage) => void;
  onAddSurahs: () => void;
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
            ← Back to today
          </button>
          <span className="font-semibold text-slate-600">
            {items.findIndex((i) => passageId(i) === passageId(active)) + 1} of {items.length}
          </span>
        </div>
        <RecallCard
          key={passageId(active)}
          {...shared}
          passage={active}
          onGrade={(grade) => {
            onGrade(active, grade);
            open(remaining.find((i) => passageId(i) !== passageId(active)) ?? null);
          }}
          onUnderstand={() => onUnderstand(active)}
        />
      </>
    );
  }

  if (hifz.portions.length === 0) {
    return (
      <>
        <PageTitle title="Welcome">
          Test your memorization a few ayahs at a time, every day.
        </PageTitle>
        <section className="card">
          <ol className="mb-6 list-decimal space-y-2 pl-5 text-lg text-slate-700">
            <li>Choose the surahs you have memorized.</li>
            <li>See one ayah and recite the next few from memory.</li>
            <li>Reveal, check yourself, and grade your recitation.</li>
          </ol>
          <button className="btn btn-primary w-full text-lg" onClick={onAddSurahs}>
            Choose my surahs
          </button>
        </section>
      </>
    );
  }

  return (
    <>
      <PageTitle title={remaining.length ? `${remaining.length} due today` : items.length ? "Done for today" : "Nothing due today"}>
        {remaining.length
          ? "See one ayah, recite what follows, then check yourself."
          : items.length
            ? "Well done. Your next reviews are scheduled."
            : "Your passages are scheduled for a later day. You can still use Practice."}
      </PageTitle>

      {items.length > 0 && (
        <ol className="mb-5 space-y-3">
          {items.map((item) => {
            const grade = GRADES.find((g) => g.id === item.grade);
            return (
              <li key={passageId(item)}>
                <button
                  onClick={() => open(item)}
                  className="card flex w-full items-center justify-between gap-3 text-left hover:border-emerald-700"
                >
                  <span>
                    <span className="block text-lg font-bold text-emerald-950">{name(item)}</span>
                    <span className="text-slate-600">
                      From ayah {item.cue}, recite {item.end - item.cue}
                    </span>
                  </span>
                  {grade ? (
                    <span className={`rounded-full px-3 py-1 text-sm font-bold text-white ${grade.style}`}>
                      {grade.label}
                    </span>
                  ) : (
                    <span className="font-bold text-emerald-800">Start →</span>
                  )}
                </button>
              </li>
            );
          })}
        </ol>
      )}

      {remaining.length > 0 ? (
        <button className="btn btn-primary w-full text-lg" onClick={() => open(remaining[0])}>
          {remaining.length < items.length ? "Continue" : "Start review"}
        </button>
      ) : (
        items.length >= hifz.plan.target && (
          <button className="btn btn-quiet w-full" onClick={onMore}>
            Add 3 more for today
          </button>
        )
      )}
    </>
  );
}
