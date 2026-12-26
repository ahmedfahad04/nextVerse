"use client";

import AyahBlock from "@/components/AyahBlock";
import SurahSelector, { AyahSelect } from "@/components/SurahSelector";
import {
  FontSizeButtons,
  Notice,
  PageTitle,
  SharedProps,
  useLoaded,
  useSurahText,
} from "@/components/ui";
import { Portion, randomPassage } from "@/lib/hifz";
import { BANGLA_TAFSIRS, getTafsirs } from "@/lib/quran-api";

export interface Reading {
  surah: number;
  from: number;
  count: number;
}

const span = (from: number, to: number) => (from === to ? `${from}` : `${from}–${to}`);

/** Read 1-5 connected ayahs together, followed by a named Bangla tafsir. */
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
  const source = BANGLA_TAFSIRS.find((t) => t.id === settings.tafsirId) ?? BANGLA_TAFSIRS[0];

  const text = useSurahText(surahNumber);
  const tafsir = useLoaded(`${source.id}/${surahNumber}:${from}-${to}`, () =>
    getTafsirs(source.id, surahNumber, from, to),
  );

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
      <PageTitle title="Understand">Read connected ayahs together with a Bangla tafsir.</PageTitle>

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
        <label className="block">
          <span className="field-label">Bangla tafsir</span>
          <select
            className="field font-bengali"
            value={source.id}
            onChange={(e) => updateSettings({ tafsirId: Number(e.target.value) })}
          >
            {BANGLA_TAFSIRS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.english})
              </option>
            ))}
          </select>
        </label>
        <button className="btn btn-quiet w-full" onClick={random}>
          Random passage from {portions.length ? "my surahs" : "the Quran"}
        </button>
      </section>

      <section className="card mb-4">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-emerald-950">
            {surah.englishName} {surahNumber}:{span(from, to)}
          </h2>
          <FontSizeButtons settings={settings} updateSettings={updateSettings} />
        </div>
        {text.failed ? (
          <Notice onRetry={text.retry}>Could not load these ayahs. Check your internet connection.</Notice>
        ) : !text.data ? (
          <p className="py-10 text-center">Loading ayahs…</p>
        ) : (
          <div className="divide-y divide-emerald-900/10">
            {Array.from({ length: to - from + 1 }, (_, i) => from + i).map((n) => (
              <div key={n} className="py-5 first:pt-0 last:pb-0">
                <AyahBlock text={text.data!} number={n} settings={settings} />
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card mb-4">
        <h2 lang="bn" className="font-bengali text-xl font-bold text-emerald-950">
          {source.name}
        </h2>
        <p className="mb-4 text-sm text-slate-600">{source.english}, from Quran.com</p>
        {tafsir.failed ? (
          <Notice onRetry={tafsir.retry}>Could not load the tafsir. Check your internet connection.</Notice>
        ) : !tafsir.data ? (
          <p className="py-10 text-center">Loading tafsir…</p>
        ) : (
          <div className="space-y-3">
            {tafsir.data.map((entry, index) => (
              <details
                key={`${source.id}/${surahNumber}:${entry.ayahs[0]}`}
                open={index === 0}
                className="rounded-2xl border border-emerald-900/15 px-4"
              >
                <summary className="min-h-12 cursor-pointer py-3 font-bold text-emerald-900">
                  Tafsir of ayah {span(entry.ayahs[0], entry.ayahs[entry.ayahs.length - 1])}
                </summary>
                <div
                  lang="bn"
                  className="font-bengali space-y-3 break-words pb-4 leading-loose text-slate-800"
                  style={{ fontSize: Math.max(16, settings.fontSize * 0.5) }}
                >
                  {entry.paragraphs.length ? (
                    entry.paragraphs.map((p, i) => <p key={i}>{p}</p>)
                  ) : (
                    <p lang="en">This tafsir has no entry for this ayah. Try another tafsir above.</p>
                  )}
                </div>
              </details>
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-2 gap-3">
        <button className="btn btn-quiet" disabled={surahNumber === 1 && from === 1} onClick={previous}>
          ← Previous
        </button>
        <button
          className="btn btn-primary"
          disabled={surahNumber === 114 && to === surah.numberOfAyahs}
          onClick={next}
        >
          Next →
        </button>
      </div>
    </>
  );
}
