"use client";

import AyahBlock from "@/components/AyahBlock";
import Icon from "@/components/Icon";
import SurahSelector, { AyahSelect } from "@/components/SurahSelector";
import { FontSizeButtons, Medallion, Notice, SharedProps, useSurahText } from "@/components/ui";
import { AyahRef } from "@/lib/settings";

/** A quiet place to begin: a random ayah, then move freely from there. */
export default function HomeView({
  memorizing,
  onMemorize,
  onUnderstand,
  ...shared
}: SharedProps & {
  memorizing: { name: string; clean: number; total: number } | null;
  onMemorize: () => void;
  onUnderstand: (at: AyahRef) => void;
}) {
  const { surahs, settings, updateSettings } = shared;
  const place = settings.lastAyah;
  const open = (lastAyah: AyahRef) => updateSettings({ lastAyah });

  const randomAyah = () => {
    let index = Math.floor(Math.random() * surahs.reduce((sum, s) => sum + s.numberOfAyahs, 0));
    for (const s of surahs) {
      if (index < s.numberOfAyahs) return open({ surah: s.number, ayah: index + 1 });
      index -= s.numberOfAyahs;
    }
  };
  const randomSurah = () => {
    const others = surahs.filter((s) => s.number !== place?.surah);
    open({ surah: others[Math.floor(Math.random() * others.length)].number, ayah: 1 });
  };

  return (
    <>
      {place ? (
        <Reader {...shared} place={place} onOpen={open} onRandom={randomAyah} onUnderstand={onUnderstand} />
      ) : (
        <section className="flex flex-col items-center px-4 pb-10 pt-12 text-center">
          <p lang="ar" dir="rtl" className="font-arabic text-3xl leading-loose text-primary">
            بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
          </p>
          <h1 className="font-display mt-6 text-2xl text-ink">Begin with one ayah</h1>
          <p className="mb-6 mt-2 max-w-xs text-muted">
            Read it slowly. Then move on to the next, or let another ayah find you.
          </p>
          <button className="btn btn-primary px-6" onClick={randomAyah}>
            <Icon name="shuffle" />
            Start with a random ayah
          </button>
        </section>
      )}

      <div className="mt-4 grid grid-cols-2 gap-3">
        <button className="btn btn-quiet" onClick={randomSurah}>
          <Icon name="shuffle" />
          Random surah
        </button>
        <button className="btn btn-quiet" onClick={onMemorize}>
          <Icon name="psychology" />
          Memorize
        </button>
      </div>
      {memorizing && (
        <p className="mt-3 text-center text-sm text-muted">
          Memorizing {memorizing.name}: {memorizing.clean} of {memorizing.total} passages Clean
        </p>
      )}
      {!place && (
        <div className="card mt-4">
          <SurahSelector
            label="Or choose a surah"
            placeholder="Select a surah"
            surahs={surahs}
            value={0}
            onChange={(surah) => open({ surah, ayah: 1 })}
          />
        </div>
      )}
    </>
  );
}

function Reader({
  surahs,
  settings,
  updateSettings,
  place,
  onOpen,
  onRandom,
  onUnderstand,
}: SharedProps & {
  place: AyahRef;
  onOpen: (at: AyahRef) => void;
  onRandom: () => void;
  onUnderstand: (at: AyahRef) => void;
}) {
  const { data: text, failed, retry } = useSurahText(place.surah);
  const surah = surahs.find((s) => s.number === place.surah)!;
  const before = surahs.find((s) => s.number === place.surah - 1);
  const after = surahs.find((s) => s.number === place.surah + 1);

  const previous =
    place.ayah > 1
      ? { ...place, ayah: place.ayah - 1 }
      : before && { surah: before.number, ayah: before.numberOfAyahs };
  const next =
    place.ayah < surah.numberOfAyahs
      ? { ...place, ayah: place.ayah + 1 }
      : after && { surah: after.number, ayah: 1 };

  return (
    <>
      <h1 className="sr-only">Home</h1>
      <div className="mb-4 grid grid-cols-[1fr_6rem] gap-3">
        <SurahSelector
          label="Surah"
          surahs={surahs}
          value={place.surah}
          onChange={(n) => onOpen({ surah: n, ayah: 1 })}
        />
        <AyahSelect
          label="Ayah"
          max={surah.numberOfAyahs}
          value={place.ayah}
          onChange={(n) => onOpen({ ...place, ayah: n })}
        />
      </div>

      <section className="card">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Medallion number={place.ayah} />
            <div>
              <h2 className="font-display text-lg leading-tight text-ink">{surah.englishName}</h2>
              <p className="text-sm text-muted">{surah.englishNameTranslation}</p>
            </div>
          </div>
          <FontSizeButtons settings={settings} updateSettings={updateSettings} />
        </div>
        <div className="min-h-44">
          {failed ? (
            <Notice onRetry={retry}>Could not load this ayah. Check your internet connection.</Notice>
          ) : !text ? (
            <p className="py-14 text-center text-muted">Loading ayah…</p>
          ) : (
            <AyahBlock
              text={text}
              number={place.ayah}
              settings={settings}
              showNumber={false}
              autoplay={settings.audioAutoplay}
            />
          )}
        </div>
        <button
          className="mt-3 min-h-11 cursor-pointer text-sm font-semibold text-primary underline underline-offset-4"
          onClick={() => onUnderstand(place)}
        >
          Read with the ayahs that follow
        </button>
      </section>

      <div className="mt-4 flex items-center justify-between gap-3">
        <button
          className="btn-round"
          aria-label="Previous ayah"
          disabled={!previous}
          onClick={() => previous && onOpen(previous)}
        >
          <Icon name="chevron_left" className="h-7 w-7" />
        </button>
        <button className="btn btn-primary flex-1" onClick={onRandom}>
          <Icon name="shuffle" />
          Random ayah
        </button>
        <button
          className="btn-round"
          aria-label="Next ayah"
          disabled={!next}
          onClick={() => next && onOpen(next)}
        >
          <Icon name="chevron_right" className="h-7 w-7" />
        </button>
      </div>
    </>
  );
}
