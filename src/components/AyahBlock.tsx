import AudioPlayer from "@/components/AudioPlayer";
import { Medallion } from "@/components/ui";
import { AppSettings } from "@/lib/settings";
import { SurahText } from "@/types/quran";

export default function AyahBlock({
  text,
  number,
  settings,
  showNumber = true,
  autoplay = false,
}: {
  text: SurahText;
  number: number;
  settings: AppSettings;
  showNumber?: boolean;
  autoplay?: boolean;
}) {
  const ayah = text.ayahs[number - 1];
  if (!ayah) return null;
  const arabicStyle = { fontSize: settings.fontSize };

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
      <p
        lang="ar"
        dir="rtl"
        className={`${settings.arabicFont} break-words leading-[2.1] text-ink`}
        style={arabicStyle}
      >
        {ayah.text}
      </p>
      {settings.showBengali && ayah.bengali && (
        <p
          lang="bn"
          className="font-bengali mt-3 leading-relaxed text-muted"
          style={{ fontSize: Math.max(14, settings.fontSize * 0.54) }}
        >
          {ayah.bengali}
        </p>
      )}
      <div className="mt-3 flex items-center justify-between gap-3">
        {showNumber ? <Medallion number={number} /> : <span />}
        <AudioPlayer
          key={ayah.audio}
          url={ayah.audio}
          label={showNumber ? `ayah ${number}` : "this ayah"}
          autoplay={autoplay}
        />
      </div>
    </div>
  );
}
