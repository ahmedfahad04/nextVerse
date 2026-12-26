"use client";

import AudioPlayer from "@/components/AudioPlayer";
import FlagButton, { Flags } from "@/components/FlagButton";
import MyRecitation from "@/components/MyRecitation";
import TafsirDetails from "@/components/TafsirDetails";
import WordByWord from "@/components/WordByWord";
import { Medallion, useLoaded } from "@/components/ui";
import { getAyahAudio } from "@/lib/quran-api";
import { AppSettings } from "@/lib/settings";
import { SurahText } from "@/types/quran";

export default function AyahBlock({
  text,
  number,
  settings,
  showNumber = true,
  revealed = true,
  autoplay = false,
  flags,
}: {
  text: SurahText;
  number: number;
  settings: AppSettings;
  showNumber?: boolean;
  /** False while the next ayahs are still to be recited: a tafsir or a recording can contain them. */
  revealed?: boolean;
  autoplay?: boolean;
  /** Adds a button to mark the ayah as difficult */
  flags?: Flags;
}) {
  const reciter = settings.selectedReciterId;
  const audio = useLoaded(`${reciter}/${text.surah}:${number}`, () =>
    getAyahAudio(text.surah, number, reciter),
  );
  const ayah = text.ayahs[number - 1];
  if (!ayah) return null;

  const plain = (
    <p
      lang="ar"
      dir="rtl"
      className={`${settings.arabicFont} break-words leading-[2.1] text-ink`}
      style={{ fontSize: settings.fontSize }}
    >
      {ayah.text}
    </p>
  );

  return (
    <div>
      {number === 1 && text.bismillah && (
        <p
          lang="ar"
          dir="rtl"
          className={`${settings.arabicFont} mb-2 text-center text-xl leading-loose text-primary`}
        >
          {text.bismillah}
        </p>
      )}
      {settings.wordMeaning === "off" ? (
        plain
      ) : (
        <WordByWord
          surah={text.surah}
          ayah={number}
          language={settings.wordMeaning}
          settings={settings}
          fallback={plain}
        />
      )}
      {settings.showBengali && ayah.bengali && (
        <p
          lang="bn"
          className="font-bengali mt-3 leading-relaxed text-muted"
          style={{ fontSize: Math.max(14, settings.fontSize * 0.54) }}
        >
          {ayah.bengali}
        </p>
      )}
      <div className="mt-3 flex min-h-11 items-center justify-between gap-3">
        {showNumber ? <Medallion number={number} /> : <span />}
        <div className="flex flex-wrap items-center justify-end gap-2">
          {flags && (
            <FlagButton
              flags={flags}
              surah={text.surah}
              ayah={number}
              label={showNumber ? undefined : "this ayah"}
            />
          )}
          {audio.data ? (
            <AudioPlayer
              key={audio.data}
              url={audio.data}
              label={showNumber ? `ayah ${number}` : "this ayah"}
              autoplay={autoplay}
            />
          ) : (
            audio.failed && (
              <button className="btn btn-quiet" onClick={audio.retry}>
                Audio did not load. Try again
              </button>
            )
          )}
        </div>
      </div>
      {revealed && <MyRecitation surah={text.surah} ayah={number} />}
      {revealed && (
        <TafsirDetails
          key={`${text.surah}:${number}`}
          surah={text.surah}
          ayah={number}
          settings={settings}
        />
      )}
    </div>
  );
}
