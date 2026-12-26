"use client";

import { useState } from "react";
import AyahBlock from "@/components/AyahBlock";
import FlagButton, { Flags } from "@/components/FlagButton";
import Icon from "@/components/Icon";
import RecordControls from "@/components/RecordControls";
import { GRADES } from "@/components/RecallCard";
import { FontSizeButtons, Notice, SharedProps, useLoaded } from "@/components/ui";
import { useRecorder } from "@/components/useRecorder";
import { Grade, Passage, maskedAyahs, pickHidden, scoreMasked } from "@/lib/hifz";
import { getSurahText, getWords } from "@/lib/quran-api";

interface Props extends SharedProps {
  passage: Passage;
  /** Whether points and grades apply; Practice has none. */
  graded: boolean;
  onGrade?: (grade: Grade) => void;
  onNext: (grade: Grade | null) => void;
  onUnderstand: () => void;
  flags?: Flags;
}

/** Some words are hidden. Go one ayah at a time; when graded, the points decide the grade. */
export default function MaskedCard(props: Props) {
  const [attempt, setAttempt] = useState(1);
  return <Attempt key={attempt} {...props} onRetry={() => setAttempt(attempt + 1)} />;
}

function Attempt({
  passage,
  graded,
  surahs,
  settings,
  updateSettings,
  onGrade,
  onNext,
  onUnderstand,
  onRetry,
  flags,
}: Props & { onRetry: () => void }) {
  const { surah: surahNumber, cue, end } = passage;
  const [step, setStep] = useState(0);
  const [showName, setShowName] = useState(settings.showDetails);
  const recorder = useRecorder(surahNumber);
  /** Revealed word positions for each step */
  const [revealed, setRevealed] = useState<number[][]>([]);

  // Runs once per attempt, so the hidden words stay put while you recite.
  const { data, failed, retry } = useLoaded(`${surahNumber}:${cue}-${end}`, async () => {
    const [text, ayahs] = await Promise.all([
      getSurahText(surahNumber),
      Promise.all(
        maskedAyahs(passage).map(async (number) => {
          const words = (await getWords(surahNumber, number, "bn")).map((w) => w.arabic);
          return { number, words, hidden: pickHidden(words.length, settings.maskPercent) };
        }),
      ),
    ]);
    return { text, ayahs };
  });

  if (failed) {
    return (
      <Notice onRetry={retry}>Could not load this passage. Check your internet connection.</Notice>
    );
  }
  if (!data) return <p className="card py-16 text-center">Loading passage…</p>;

  const { text, ayahs } = data;
  const name = surahs.find((s) => s.number === surahNumber)?.englishName;
  const hiddenTotal = ayahs.reduce((sum, a) => sum + a.hidden.length, 0);
  const revealedTotal = revealed.reduce((sum, r) => sum + (r?.length ?? 0), 0);
  const score = scoreMasked(hiddenTotal, revealedTotal);

  if (step >= ayahs.length) {
    const grade = GRADES.find((g) => g.id === score.grade)!;
    return (
      <div className="space-y-4">
        <section className="card text-center" role="status">
          {graded ? (
            <>
              <span
                className={`inline-block rounded-full px-4 py-1 font-semibold text-white ${grade.style}`}
              >
                {grade.label}
              </span>
              <p className="mt-3 text-2xl font-semibold text-ink">{score.percent}%</p>
              <p className="text-muted">
                {score.points} of {hiddenTotal} points. Grade saved.
              </p>
            </>
          ) : (
            <p className="font-display text-lg text-ink">Passage finished</p>
          )}
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button className="btn btn-quiet" onClick={onRetry}>
              <Icon name="replay" />
              Try again
            </button>
            <button className="btn btn-primary" onClick={() => onNext(graded ? score.grade : null)}>
              Continue
              <Icon name="chevron_right" />
            </button>
          </div>
        </section>

        <section aria-label="Check your recitation" className="card divide-y divide-line">
          <h2 className="pb-4 font-display text-lg text-ink">Check your recitation</h2>
          {ayahs.map((ayah, i) => (
            <div key={ayah.number} className="py-5 last:pb-0">
              {!!revealed[i]?.length && (
                <p className="mb-2 text-sm text-shaky">
                  Words to revise:{" "}
                  <span lang="ar" dir="rtl" className={`${settings.arabicFont} text-lg`}>
                    {[...revealed[i]]
                      .sort((a, b) => a - b)
                      .map((w) => ayah.words[w])
                      .join("، ")}
                  </span>
                </p>
              )}
              <AyahBlock text={text} number={ayah.number} settings={settings} flags={flags} />
            </div>
          ))}
        </section>
        <button className="btn btn-quiet w-full" onClick={onUnderstand}>
          Read these ayahs together
        </button>
      </div>
    );
  }

  const ayah = ayahs[step];
  const shown = revealed[step] ?? [];
  const last = step === ayahs.length - 1;

  const reveal = (word: number) =>
    setRevealed((all) => {
      const next = [...all];
      next[step] = [...(all[step] ?? []), word];
      return next;
    });
  const advance = () => {
    if (last && graded) onGrade?.(score.grade);
    if (last) recorder.finish();
    else recorder.next(ayahs[step + 1].number);
    setStep(step + 1);
    window.scrollTo(0, 0);
  };

  return (
    <section className="card">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        {showName ? (
          <h2 className="font-display text-lg text-ink">
            {name}{" "}
            <span className="font-sans text-base">
              {surahNumber}:{ayah.number}
            </span>
          </h2>
        ) : (
          <button className="btn btn-quiet" onClick={() => setShowName(true)}>
            Show surah name
          </button>
        )}
        <FontSizeButtons settings={settings} updateSettings={updateSettings} />
      </div>

      <div className="mb-1 flex justify-between text-sm font-semibold text-muted">
        <span>
          Ayah {step + 1} of {ayahs.length}
        </span>
        {graded && (
          <span role="status">
            Points {score.points} of {hiddenTotal}
          </span>
        )}
      </div>
      <progress aria-label="Ayahs done" value={step} max={ayahs.length} />

      {ayah.number === 1 && text.bismillah && (
        <p
          lang="ar"
          dir="rtl"
          className={`${settings.arabicFont} mt-4 text-center text-xl leading-loose text-primary`}
        >
          {text.bismillah}
        </p>
      )}
      <div
        dir="rtl"
        className="my-5 flex flex-wrap items-center gap-x-2 gap-y-1"
        style={{ fontSize: settings.fontSize }}
      >
        {ayah.words.map((word, i) =>
          ayah.hidden.includes(i) && !shown.includes(i) ? (
            <button
              // Fixed width: the size of the gap should not give the word away.
              key={`${step}-${i}`}
              className="inline-flex h-11 w-16 cursor-pointer items-center justify-center rounded-xl border border-dashed border-primary/50 bg-mist text-primary hover:border-primary"
              aria-label={`Hidden word ${i + 1}. Reveal it${graded ? " for minus one point" : ""}`}
              onClick={() => reveal(i)}
            >
              <Icon name="visibility_off" />
            </button>
          ) : (
            <span
              key={`${step}-${i}`}
              lang="ar"
              className={`${settings.arabicFont} leading-[2.1] ${
                shown.includes(i) ? "text-shaky" : "text-ink"
              }`}
            >
              {word}
            </span>
          ),
        )}
      </div>

      <p className="mb-4 text-sm text-muted">
        {graded
          ? "Recite the whole ayah, then go on. Tap a hidden word only if you are stuck: it costs 1 point."
          : "Recite the whole ayah, then go on. Tap a hidden word whenever you need it."}
      </p>
      <RecordControls recorder={recorder} from={ayah.number} status="Recording this ayah">
        <button className="btn btn-quiet flex-1" onClick={() => recorder.finish()}>
          Stop recording
        </button>
      </RecordControls>
      <div className="flex gap-3">
        {flags && (
          <FlagButton flags={flags} surah={surahNumber} ayah={ayah.number} label="this ayah" />
        )}
        <button className="btn btn-primary flex-1" onClick={advance}>
          {last ? "Finish" : "Next ayah"}
          <Icon name="chevron_right" />
        </button>
      </div>
    </section>
  );
}
