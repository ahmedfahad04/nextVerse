"use client";

import { useEffect, useRef } from "react";
import { AyahSelect } from "@/components/SurahSelector";
import { TafsirSelect } from "@/components/TafsirDetails";
import Icon from "@/components/Icon";
import { MethodPicker } from "@/components/PassageCard";
import { FontSizeButtons } from "@/components/ui";
import { RECITERS } from "@/lib/quran-api";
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
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white text-ink backdrop:bg-black/50"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-white py-2 pl-6 pr-3">
        <h2 id="settings-title" className="font-display text-lg">
          Settings
        </h2>
        <button
          className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-primary hover:bg-mist"
          aria-label="Close settings"
          onClick={() => ref.current?.close()}
        >
          <Icon name="close" className="h-6 w-6" />
        </button>
      </div>
      <div className="p-6">
        <div className="space-y-4">
          <MethodPicker
            settings={settings}
            onChange={onChange}
            legend="Practice method"
            legendClass="font-display text-base text-primary"
          />

          <h3 className="border-t border-line pt-4 font-display text-base text-primary">Memorizing</h3>
          <div>
            <AyahSelect
              label="Ayahs in each passage"
              max={10}
              value={settings.recallCount}
              onChange={(recallCount) => onChange({ recallCount })}
            />
            <p className="mt-1 text-sm text-muted">
              How many ayahs you recite each time, in Memorize and Free practice
            </p>
          </div>
          <Toggle
            label="Show surah name during recall"
            hint="Turn off for a harder test"
            checked={settings.showDetails}
            onChange={(showDetails) => onChange({ showDetails })}
          />

          <h3 className="border-t border-line pt-4 font-display text-base text-primary">Recitation</h3>
          <label className="block">
            <span className="field-label">Qari</span>
            <select
              className="field"
              value={settings.selectedReciterId}
              onChange={(e) => onChange({ selectedReciterId: Number(e.target.value) })}
            >
              {RECITERS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
          <Toggle
            label="Play audio automatically"
            hint="Recite the shown ayah when it opens"
            checked={settings.audioAutoplay}
            onChange={(audioAutoplay) => onChange({ audioAutoplay })}
          />

          <h3 className="border-t border-line pt-4 font-display text-base text-primary">Meaning</h3>
          <label className="block">
            <span className="field-label">Word by word meaning</span>
            <select
              className="field"
              value={settings.wordMeaning}
              onChange={(e) =>
                onChange({ wordMeaning: e.target.value as AppSettings["wordMeaning"] })
              }
            >
              <option value="bn">Bangla</option>
              <option value="en">English</option>
              <option value="off">Off</option>
            </select>
          </label>
          <Toggle
            label="Bangla translation"
            hint="Show the full meaning under each ayah"
            checked={settings.showBengali}
            onChange={(showBengali) => onChange({ showBengali })}
          />
          <TafsirSelect value={settings.tafsirId} onChange={(tafsirId) => onChange({ tafsirId })} />

          <h3 className="border-t border-line pt-4 font-display text-base text-primary">Text</h3>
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
      </div>
    </dialog>
  );
}
