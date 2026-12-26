"use client";

import { useState } from "react";
import Icon from "@/components/Icon";
import { Notice, useLoaded } from "@/components/ui";
import { BANGLA_TAFSIRS, getTafsir } from "@/lib/quran-api";
import { AppSettings } from "@/lib/settings";

const sourceOf = (id: number) => BANGLA_TAFSIRS.find((t) => t.id === id) ?? BANGLA_TAFSIRS[0];

export function TafsirSelect({
  value,
  onChange,
}: {
  value: number;
  onChange: (id: number) => void;
}) {
  return (
    <label className="block">
      <span className="field-label">Bangla tafsir</span>
      <select
        className="field font-bengali"
        value={sourceOf(value).id}
        onChange={(e) => onChange(Number(e.target.value))}
      >
        {BANGLA_TAFSIRS.map((t) => (
          <option key={t.id} value={t.id}>
            {t.name} ({t.english})
          </option>
        ))}
      </select>
    </label>
  );
}

/** Collapsed tafsir under an ayah; it is only fetched once opened. */
export default function TafsirDetails({
  surah,
  ayah,
  settings,
}: {
  surah: number;
  ayah: number;
  settings: AppSettings;
}) {
  const [open, setOpen] = useState(false);
  const source = sourceOf(settings.tafsirId);
  return (
    <details
      className="group mt-3 rounded-xl border border-line"
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-3 text-sm [&::-webkit-details-marker]:hidden">
        <span>
          <span className="font-semibold text-primary">Tafsir</span>{" "}
          <span lang="bn" className="font-bengali text-muted">
            {source.name}
          </span>
        </span>
        <Icon name="keyboard_arrow_down" className="h-5 w-5 text-primary group-open:rotate-180" />
      </summary>
      {open && <TafsirBody tafsirId={source.id} surah={surah} ayah={ayah} settings={settings} />}
    </details>
  );
}

function TafsirBody({
  tafsirId,
  surah,
  ayah,
  settings,
}: {
  tafsirId: number;
  surah: number;
  ayah: number;
  settings: AppSettings;
}) {
  const { data, failed, retry } = useLoaded(`${tafsirId}/${surah}:${ayah}`, () =>
    getTafsir(tafsirId, surah, ayah),
  );
  if (failed) {
    return (
      <div className="px-3">
        <Notice onRetry={retry}>Could not load the tafsir. Check your internet connection.</Notice>
      </div>
    );
  }
  if (!data) return <p className="px-3 pb-4 text-sm text-muted">Loading tafsir…</p>;

  return (
    <div className="border-t border-line px-3 py-3">
      {data.ayahs.length > 1 && (
        <p className="mb-2 text-sm text-muted">
          This entry explains ayahs {data.ayahs[0]}–{data.ayahs[data.ayahs.length - 1]} together.
        </p>
      )}
      {data.paragraphs.length ? (
        <div
          lang="bn"
          className="font-bengali space-y-3 break-words leading-loose text-ink"
          style={{ fontSize: Math.max(14, settings.fontSize * 0.54) }}
        >
          {data.paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted">
          This tafsir has no entry for this ayah. You can choose another one in Settings.
        </p>
      )}
    </div>
  );
}
