"use client";

import AyahBlock from "@/components/AyahBlock";
import Icon from "@/components/Icon";
import SurahSelector, { AyahSelect } from "@/components/SurahSelector";
import { TafsirSelect } from "@/components/TafsirDetails";
import {
  FontSizeButtons,
  Notice,
  PageTitle,
  SharedProps,
  useSurahText,
} from "@/components/ui";
import { Reading } from "@/lib/settings";
import { Portion, randomPassage } from "@/lib/hifz";

const span = (from: number, to: number) => (from === to ? `${from}` : `${from}–${to}`);

/** Read 1-5 connected ayahs together, each with a collapsible Bangla tafsir. */
export default function UnderstandView({
  surahs,
  settings,
  updateSettings,
  portions,
  reading,
  onChange,
}: SharedProps & {
  portions: Portion[];
  reading: Reading;
  onChange: (reading: Reading) => void;
}) {
  const { surah: surahNumber, from, count } = reading;
  const surah = surahs.find((s) => s.number === surahNumber)!;
  const to = Math.min(from + count - 1, surah.numberOfAyahs);

  const text = useSurahText(surahNumber);

  const move = (next: Partial<Reading>) => {
    onChange({ ...reading, ...next });
    window.scrollTo(0, 0);
  };
  const previous = () => {
    if (from > 1) move({ from: Math.max(1, from - count) });
    else {
      const before = surahs.find((s) => s.number === surahNumber - 1)!;
      move({ surah: before.number, from: Math.max(1, before.numberOfAyahs - count + 1) });
    }
  };
  const next = () =>
    to < surah.numberOfAyahs ? move({ from: to + 1 }) : move({ surah: surahNumber + 1, from: 1 });
  const random = () => {
    const pool = portions.length
      ? portions
      : surahs.map((s) => ({ surah: s.number, from: 1, to: s.numberOfAyahs }));
    const passage = randomPassage(pool, count);
    if (passage) move({ surah: passage.surah, from: passage.cue });
  };

  return (
    <>
      <PageTitle title="Understand">Read connected ayahs together. Open the tafsir under any ayah.</PageTitle>

      <section className="card mb-4 space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1fr_7rem_8rem]">
          <div className="col-span-2 sm:col-span-1">
            <SurahSelector
              label="Surah"
              surahs={surahs}
              value={surahNumber}
              onChange={(n) => onChange({ ...reading, surah: n, from: 1 })}
            />
          </div>
          <AyahSelect
            label="From ayah"
            max={surah.numberOfAyahs}
            value={from}
            onChange={(n) => onChange({ ...reading, from: n })}
          />
          <AyahSelect
            label="Ayahs to read"
            max={5}
            value={count}
            onChange={(n) => onChange({ ...reading, count: n })}
          />
        </div>
        <TafsirSelect
          value={settings.tafsirId}
          onChange={(tafsirId) => updateSettings({ tafsirId })}
        />
        <div className="grid gap-2 sm:grid-cols-2">
          <button className="btn btn-quiet" onClick={random}>
            <Icon name="shuffle" />
            Random passage from {portions.length ? "my surahs" : "the Quran"}
          </button>
          <button
            className="btn btn-quiet"
            onClick={() => {
              const others = surahs.filter((s) => s.number !== surahNumber);
              const { number } = others[Math.floor(Math.random() * others.length)];
              move({ surah: number, from: 1 });
            }}
          >
            <Icon name="shuffle" />
            Random surah
          </button>
        </div>
      </section>

      <section className="card mb-4">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-display text-lg text-ink">
            {surah.englishName}{" "}
            <span className="font-sans text-base">
              {surahNumber}:{span(from, to)}
            </span>
          </h2>
          <FontSizeButtons settings={settings} updateSettings={updateSettings} />
        </div>
        {text.failed ? (
          <Notice onRetry={text.retry}>Could not load these ayahs. Check your internet connection.</Notice>
        ) : !text.data ? (
          <p className="py-10 text-center">Loading ayahs…</p>
        ) : (
          <div className="divide-y divide-line">
            {Array.from({ length: to - from + 1 }, (_, i) => from + i).map((n) => (
              <div key={n} className="py-5 first:pt-0 last:pb-0">
                <AyahBlock text={text.data!} number={n} settings={settings} />
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-2 gap-3">
        <button className="btn btn-quiet" disabled={surahNumber === 1 && from === 1} onClick={previous}>
          <Icon name="chevron_left" />
          Previous
        </button>
        <button
          className="btn btn-primary"
          disabled={surahNumber === 114 && to === surah.numberOfAyahs}
          onClick={next}
        >
          Next
          <Icon name="chevron_right" />
        </button>
      </div>
    </>
  );
}
