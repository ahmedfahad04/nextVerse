"use client";

import { useEffect, useRef } from "react";
import { FontSizeButtons } from "@/components/ui";
import { AppSettings } from "@/lib/settings";

function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center justify-between gap-4">
      <span>
        <span className="block font-semibold text-ink">{label}</span>
        <span className="text-sm text-muted">{hint}</span>
      </span>
      <input
        type="checkbox"
        className="h-6 w-6 shrink-0 accent-primary"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
    </label>
  );
}

export default function SettingsDialog({
  settings,
  onChange,
  onReset,
  onClose,
}: {
  settings: AppSettings;
  onChange: (changes: Partial<AppSettings>) => void;
  onReset: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="settings-title"
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-6 text-ink backdrop:bg-black/50"
    >
      <h2 id="settings-title" className="mb-4 font-display text-lg">
        Settings
      </h2>
      <div className="space-y-4">
        <Toggle
          label="Bangla translation"
          hint="Show the meaning under each ayah"
          checked={settings.showBengali}
          onChange={(showBengali) => onChange({ showBengali })}
        />
        <Toggle
          label="Show surah name during recall"
          hint="Turn off for a harder test"
          checked={settings.showDetails}
          onChange={(showDetails) => onChange({ showDetails })}
        />
        <Toggle
          label="Play audio automatically"
          hint="Recite the shown ayah when it opens"
          checked={settings.audioAutoplay}
          onChange={(audioAutoplay) => onChange({ audioAutoplay })}
        />
        <label className="block">
          <span className="field-label">Arabic font</span>
          <select
            className="field"
            value={settings.arabicFont}
            onChange={(e) => onChange({ arabicFont: e.target.value })}
          >
            <option value="font-arabic">Amiri Quran (default)</option>
            <option value="font-amiri">Amiri</option>
            <option value="font-mushaf">Al Mushaf Quran</option>
            <option value="font-muhammadi">Muhammadi Quranic</option>
            <option value="font-nabi">Nabi</option>
          </select>
        </label>
        <div className="flex items-center justify-between">
          <span className="font-semibold">Text size</span>
          <FontSizeButtons settings={settings} updateSettings={onChange} />
        </div>
        <p
          lang="ar"
          dir="rtl"
          className={`${settings.arabicFont} rounded-2xl bg-mist p-3 text-center leading-loose`}
          style={{ fontSize: settings.fontSize }}
        >
          بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ
        </p>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <button className="btn btn-quiet" onClick={onReset}>
          Reset settings
        </button>
        <button className="btn btn-primary" onClick={() => ref.current?.close()}>
          Done
        </button>
      </div>
      <p className="mt-3 text-sm text-muted">
        Everything saves automatically in this browser. Resetting settings keeps your surahs and grades.
      </p>
    </dialog>
  );
}
