"use client";

import { useState } from "react";
import AyahBlock from "@/components/AyahBlock";
import { Flags } from "@/components/FlagButton";
import Icon from "@/components/Icon";
import RecordControls from "@/components/RecordControls";
import { FontSizeButtons, Notice, SharedProps, useSurahText } from "@/components/ui";
import { useRecorder } from "@/components/useRecorder";
import { Grade, Passage } from "@/lib/hifz";

export const GRADES: Array<{ id: Grade; label: string; hint: string; style: string }> = [
  { id: "clean", label: "Clean", hint: "No mistakes", style: "bg-clean" },
  { id: "shaky", label: "Shaky", hint: "Paused or slipped", style: "bg-shaky" },
  { id: "failed", label: "Failed", hint: "Could not recall", style: "bg-failed" },
];

/** Show one ayah, recite the next few from memory, reveal, then grade. */
export default function RecallCard({
  passage,
  prompt,
  surahs,
  settings,
  updateSettings,
  graded,
  onGrade,
  onNext,
  onUnderstand,
  flags,
}: SharedProps & {
  passage: Passage;
  prompt?: string;
  /** Practice is not graded: it only moves on. */
  graded: boolean;
  onGrade: (grade: Grade) => void;
  onNext: () => void;
  onUnderstand: () => void;
  flags?: Flags;
}) {
  const [revealed, setRevealed] = useState(false);
  const [showName, setShowName] = useState(settings.showDetails);
  const { data: text, failed, retry } = useSurahText(passage.surah);
  const surah = surahs.find((s) => s.number === passage.surah);
  const hidden = Array.from({ length: passage.end - passage.cue }, (_, i) => passage.cue + 1 + i);
  /** There is no ayah before the first, so the surah's name is the cue. */
  const opening = passage.cue === 0;
  const recorder = useRecorder(passage.surah);
  const nameVisible = showName || revealed || opening;

  if (failed) {
    return (
      <Notice onRetry={retry}>Could not load this passage. Check your internet connection.</Notice>
    );
  }
  if (!text) return <p className="card py-16 text-center text-lg">Loading passage…</p>;

  return (
    <div className="space-y-4">
      <section className="card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {nameVisible ? (
            <h2 className="font-display text-lg text-ink">
              {surah?.englishName}{" "}
              <span className="font-sans text-base">
                {passage.surah}:{passage.cue || 1}
              </span>
            </h2>
          ) : (
            <button className="btn btn-quiet" onClick={() => setShowName(true)}>
              Show surah name
            </button>
          )}
          <FontSizeButtons settings={settings} updateSettings={updateSettings} />
        </div>
        {!opening && (
          <AyahBlock
            text={text}
            number={passage.cue}
            settings={settings}
            showNumber={nameVisible}
            revealed={revealed}
            autoplay={settings.audioAutoplay}
            flags={flags}
          />
        )}
      </section>

      {!revealed ? (
        <section className="rounded-2xl border-2 border-dashed border-primary/40 p-6 text-center">
          <h2 className="font-display text-lg text-ink">
            {prompt ??
              (opening
                ? "Recite the first ayah from memory"
                : `Recite the next ${hidden.length === 1 ? "ayah" : `${hidden.length} ayahs`} from memory`)}
          </h2>
          <p className="mb-5 mt-1 text-muted">Finish reciting before you check.</p>
          <RecordControls
            recorder={recorder}
            from={hidden[0]}
            status={
              hidden.length === 1
                ? "Recording"
                : `Recording ayah ${hidden.indexOf(recorder.ayah ?? hidden[0]) + 1} of ${hidden.length}`
            }
          >
            <button className="btn btn-quiet flex-1" onClick={() => recorder.restart(hidden[0])}>
              <Icon name="replay" />
              Start again
            </button>
            {recorder.ayah !== null && recorder.ayah < passage.end && (
              <button
                className="btn btn-quiet flex-1"
                onClick={() => recorder.next(recorder.ayah! + 1)}
              >
                Next ayah
                <Icon name="chevron_right" />
              </button>
            )}
          </RecordControls>
          {recorder.ayah !== null && hidden.length > 1 && (
            <p className="mb-3 text-sm text-muted">
              Press Next ayah after each one to hear them separately.
            </p>
          )}
          <button
            className="btn btn-primary w-full"
            onClick={() => {
              recorder.finish(passage.end);
              setRevealed(true);
            }}
          >
            {recorder.ayah === null ? "Reveal and check" : "Stop and check"}
          </button>
        </section>
      ) : (
        <>
          <section aria-label="Answer" className="card divide-y divide-line">
            {hidden.map((n) => (
              <div key={n} className="py-5 first:pt-0 last:pb-0">
                <AyahBlock text={text} number={n} settings={settings} flags={flags} />
              </div>
            ))}
          </section>
          <section className="card">
            {!graded && (
              <button className="btn btn-primary w-full" onClick={onNext}>
                Next passage
                <Icon name="chevron_right" />
              </button>
            )}
            {graded && (
              <>
                <h2 className="mb-3 text-center font-display text-lg text-ink">
                  How was your recitation?
                </h2>
                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                  {GRADES.map((g) => (
                    <button
                      key={g.id}
                      onClick={() => onGrade(g.id)}
                      className={`flex min-h-16 flex-col items-center justify-center rounded-2xl px-1 text-white ${g.style}`}
                    >
                      <span className="font-semibold">{g.label}</span>
                      <span className="text-center text-xs">{g.hint}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
            <button className="btn btn-quiet mt-4 w-full" onClick={onUnderstand}>
              Read these ayahs together
            </button>
          </section>
        </>
      )}
    </div>
  );
}
