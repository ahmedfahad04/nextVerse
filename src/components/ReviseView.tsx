"use client";

import { useState } from "react";
import Icon from "@/components/Icon";
import MySurahsView from "@/components/MySurahsView";
import PassageCard, { MethodDetails } from "@/components/PassageCard";
import { PageTitle, SharedProps } from "@/components/ui";
import {
  Grade,
  HifzData,
  Passage,
  Portion,
  localDay,
  passageId,
  pickRevision,
  revisionDue,
  revisionScores,
} from "@/lib/hifz";

/** Spaced repetition: random ayahs from memorized surahs, one point per ayah. */
export default function ReviseView({
  hifz,
  editing,
  onEdit,
  onChangeSurahs,
  onGrade,
  onUnderstand,
  onMemorize,
  ...shared
}: SharedProps & {
  hifz: HifzData;
  /** Showing the list of memorized surahs instead of the points */
  editing: boolean;
  onEdit: (editing: boolean) => void;
  onChangeSurahs: (portions: Portion[]) => void;
  onGrade: (question: Passage, grade: Grade) => void;
  onUnderstand: (passage: Passage) => void;
  onMemorize: () => void;
}) {
  const [round, setRound] = useState<{ question: Passage; id: number } | null>(null);
  const [message, setMessage] = useState("");

  const scores = revisionScores(hifz);
  const total = scores.reduce((sum, s) => sum + s.total, 0);
  const points = scores.reduce((sum, s) => sum + s.points, 0);
  const due = revisionDue(hifz, localDay());
  const nameOf = (n: number) => shared.surahs.find((s) => s.number === n)?.englishName;

  const ask = () => {
    const question = pickRevision(hifz, localDay(), round?.question);
    setRound(question && { question, id: (round?.id ?? 0) + 1 });
    window.scrollTo(0, 0);
  };

  if (editing) {
    return (
      <>
        <button className="btn btn-quiet mb-4" onClick={() => onEdit(false)}>
          <Icon name="arrow_back" />
          Back
        </button>
        <MySurahsView
          surahs={shared.surahs}
          portions={hifz.portions}
          current={hifz.current?.surah ?? null}
          completed={hifz.completed}
          onChange={onChangeSurahs}
        />
      </>
    );
  }

  // The surah may have been removed from the list while its question was open.
  if (round && scores.some((s) => s.surah === round.question.surah)) {
    const { question } = round;
    const key = `${question.surah}:${question.end}`;
    return (
      <>
        <div className="mb-4 flex items-center justify-between gap-3">
          <button className="btn btn-quiet" onClick={() => setRound(null)}>
            <Icon name="arrow_back" />
            Back
          </button>
          <span className="font-bold text-ink">
            {points} of {total} points
          </span>
        </div>
        <p
          role="status"
          className={message ? "mb-4 text-center font-semibold text-primary" : "sr-only"}
        >
          {message}
        </p>
        <PassageCard
          key={`${round.id}-${passageId(question)}`}
          {...shared}
          passage={question}
          saved
          onGrade={(grade) => {
            const wasLost = hifz.lost.includes(key);
            onGrade(question, grade);
            setMessage(
              grade === "failed"
                ? wasLost
                  ? "Not yet. This ayah will come back."
                  : "1 point lost. Recall this ayah next time to win it back."
                : grade === "clean" && wasLost
                  ? "Point won back."
                  : grade === "clean"
                    ? "Point kept."
                    : "Shaky. Your points stay the same.",
            );
          }}
          onNext={ask}
          onUnderstand={() => onUnderstand(question)}
        />
      </>
    );
  }

  return (
    <>
      <PageTitle title="Spaced repetition">
        Random ayahs from the surahs you have memorized, so they stay with you.
      </PageTitle>

      {total === 0 ? (
        <section className="card">
          <h2 className="font-display text-lg text-ink">No memorized surahs yet</h2>
          <p className="mb-4 mt-1 text-muted">
            A surah appears here when you finish it in Memorize. Already know some? Add them now.
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            <button className="btn btn-primary" onClick={() => onEdit(true)}>
              <Icon name="checklist" />
              Add surahs I know
            </button>
            <button className="btn btn-quiet" onClick={onMemorize}>
              <Icon name="psychology" />
              Go to Memorize
            </button>
          </div>
        </section>
      ) : (
        <>
          <section className="card mb-4">
            <p className="text-sm text-muted">Your points</p>
            <p className="text-3xl font-extrabold text-ink">
              {points} <span className="text-lg font-semibold text-muted">of {total}</span>
            </p>
            <progress className="mt-3" aria-label="Points" value={points} max={total} />
            <p className="mt-2 text-sm text-muted">
              {due > 0 ? `${due} ${due === 1 ? "ayah" : "ayahs"} due today. ` : ""}
              Each memorized ayah is 1 point. Failed loses it, and a Clean recall wins it back.
            </p>
            <button
              className="btn btn-primary mt-4 w-full"
              onClick={() => {
                setMessage("");
                ask();
              }}
            >
              Start revising
            </button>
          </section>

          <MethodDetails settings={shared.settings} onChange={shared.updateSettings} />

          <div className="mb-3 mt-6 flex items-center justify-between gap-3">
            <h2 className="font-display text-lg text-ink">Points by surah</h2>
            <button className="btn btn-quiet" onClick={() => onEdit(true)}>
              <Icon name="edit" />
              Edit surahs
            </button>
          </div>
          <ul className="scroll-list">
            {scores.map((s) => (
              <li key={s.surah} className="card row flex items-center justify-between gap-3">
                <span className="min-w-0">
                  <span className="block truncate font-bold text-ink">
                    {s.surah}. {nameOf(s.surah)}
                  </span>
                  <span className="text-sm text-muted">
                    {s.points === s.total ? "All points kept" : `${s.total - s.points} to win back`}
                  </span>
                </span>
                <span
                  className={`shrink-0 font-bold ${s.points === s.total ? "text-clean" : "text-failed"}`}
                >
                  {s.points} / {s.total}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
