"use client";

import { ReactNode, useState } from "react";
import { Flags } from "@/components/FlagButton";
import Icon, { IconName } from "@/components/Icon";
import PassageCard, { MethodDetails } from "@/components/PassageCard";
import SurahSelector, { AyahSelect } from "@/components/SurahSelector";
import { PageTitle, SharedProps } from "@/components/ui";
import {
  Passage,
  Portion,
  flaggedPassages,
  nextFlagged,
  passageAfter,
  passageAt,
  passageId,
  randomFlagged,
  randomPassage,
  rangeToPortions,
} from "@/lib/hifz";
import { AppSettings, PracticeScope } from "@/lib/settings";

const SCOPES: Array<{ id: PracticeScope; label: string }> = [
  { id: "mine", label: "My surahs" },
  { id: "range", label: "A range" },
  { id: "all", label: "Whole Quran" },
  { id: "flagged", label: "Flagged ayahs" },
];

const ORDERS: Array<{ id: AppSettings["practiceOrder"]; label: string; icon: IconName }> = [
  { id: "random", label: "Random ayah", icon: "shuffle" },
  { id: "serial", label: "In order", icon: "format_list_numbered" },
];

export default function PracticeView({
  portions,
  flags,
  startNow,
  modes,
  onUnderstand,
  onAddSurahs,
  ...shared
}: SharedProps & {
  portions: Portion[];
  flags: Flags;
  /** Open straight into a random passage */
  startNow: boolean;
  /** The switch between the two ways to revise */
  modes: ReactNode;
  onUnderstand: (passage: Passage) => void;
  onAddSurahs: () => void;
}) {
  const { surahs, settings, updateSettings } = shared;
  const [finished, setFinished] = useState(false);

  const scope = settings.practiceScope;
  const onlyFlagged = scope === "flagged";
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
  const possible = onlyFlagged ? flags.list.length > 0 : source.some((p) => p.to > p.from);
  const pickRandom = (last: Passage | null) =>
    onlyFlagged ? randomFlagged(flags.list, last) : randomPassage(source, settings.recallCount);

  const [round, setRound] = useState<{ passage: Passage; id: number } | null>(() => {
    const passage = startNow ? pickRandom(null) : null;
    return passage && { passage, id: 1 };
  });

  const serial = settings.practiceOrder === "serial";
  // Null when the place is outside what is being practised now. The flagged
  // list is short, so it always starts over and leaves the saved place alone.
  const resume =
    settings.practicePlace && !onlyFlagged
      ? passageAt(source, settings.recallCount, settings.practicePlace)
      : null;

  const show = (passage: Passage | null) => {
    if (serial) {
      if (!onlyFlagged) {
        updateSettings({
          practicePlace: passage && { surah: passage.surah, cue: passage.cue },
        });
      }
      setFinished(!passage);
    }
    setRound(passage && { passage, id: (round?.id ?? 0) + 1 });
    window.scrollTo(0, 0);
  };
  const start = (fromBeginning = false) => {
    setFinished(false);
    show(
      serial
        ? onlyFlagged
          ? nextFlagged(flags.list, null)
          : ((fromBeginning ? null : resume) ?? passageAt(source, settings.recallCount, null))
        : pickRandom(null),
    );
  };

  if (round) {
    const { passage } = round;
    const next = () =>
      show(
        serial
          ? onlyFlagged
            ? nextFlagged(flags.list, passage)
            : passageAfter(source, settings.recallCount, passage)
          : pickRandom(passage),
      );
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
        <PassageCard
          key={`${round.id}-${passageId(passage)}`}
          {...shared}
          passage={passage}
          flags={flags}
          graded={false}
          onNext={next}
          onUnderstand={() => onUnderstand(passage)}
        />
      </>
    );
  }

  return (
    <>
      <PageTitle title="Revise">
        Test yourself on any ayahs you like. Nothing here is graded or counted.
      </PageTitle>
      {modes}
      <MethodDetails settings={settings} onChange={updateSettings} graded={false} />
      <section className="card mt-4 space-y-6">
        {finished && (
          <p
            role="status"
            className="rounded-xl bg-mist p-3 text-center font-semibold text-primary"
          >
            You reached the end. Well done.
          </p>
        )}
        <fieldset>
          <legend className="mb-2 font-bold text-ink">Order</legend>
          <div className="grid grid-cols-2 gap-2">
            {ORDERS.map((o) => (
              <button
                key={o.id}
                aria-pressed={settings.practiceOrder === o.id}
                className="btn btn-choice"
                onClick={() => updateSettings({ practiceOrder: o.id })}
              >
                <Icon name={o.icon} />
                {o.label}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 font-bold text-ink">Choose from</legend>
          <div className="grid grid-cols-2 gap-2">
            {SCOPES.map((s) => (
              <button
                key={s.id}
                aria-pressed={scope === s.id}
                className="btn btn-choice"
                onClick={() => updateSettings({ practiceScope: s.id })}
              >
                {s.label}
                {s.id === "flagged" && flags.list.length > 0 && ` (${flags.list.length})`}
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

        {onlyFlagged ? (
          possible && (
            <div>
              <p className="mb-3 text-sm text-muted">
                You are tested on one flagged ayah at a time. Remove an ayah when it feels easy.
              </p>
              <ul className="scroll-list">
                {flaggedPassages(flags.list).map(({ surah, end }) => {
                  const name = `${surahs.find((s) => s.number === surah)?.englishName} ${surah}:${end}`;
                  return (
                    <li
                      key={`${surah}:${end}`}
                      className="row flex items-center justify-between gap-3 rounded-2xl border border-line px-4"
                    >
                      <span className="min-w-0 truncate font-bold text-ink">{name}</span>
                      <button
                        className="btn btn-quiet"
                        aria-label={`Remove ${name} from flagged ayahs`}
                        onClick={() => flags.toggle(`${surah}:${end}`)}
                      >
                        Remove
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )
        ) : (
          <AyahSelect
            label="Ayahs in each passage"
            max={10}
            value={settings.recallCount}
            onChange={(recallCount) => updateSettings({ recallCount })}
          />
        )}

        {possible ? (
          <div className="space-y-2">
            <button className="btn btn-primary w-full" onClick={() => start()}>
              {serial && resume
                ? `Continue from ${surahs.find((s) => s.number === resume.surah)?.englishName}, ayah ${resume.cue}`
                : "Start practice"}
            </button>
            {serial && resume && (
              <button className="btn btn-quiet w-full" onClick={() => start(true)}>
                Start from the beginning
              </button>
            )}
          </div>
        ) : scope === "mine" ? (
          <button className="btn btn-primary w-full" onClick={onAddSurahs}>
            Choose my surahs first
          </button>
        ) : onlyFlagged ? (
          <p className="text-muted">
            No ayahs flagged yet. While practising, press Flag on any ayah you struggle with and it
            will be kept here.
          </p>
        ) : (
          <p className="text-muted">Choose a range with at least two ayahs of one surah.</p>
        )}
      </section>
    </>
  );
}
