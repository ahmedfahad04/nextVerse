"use client";

import Icon from "@/components/Icon";
import MaskedCard from "@/components/MaskedCard";
import RecallCard from "@/components/RecallCard";
import { SharedProps } from "@/components/ui";
import { CLEAN_PERCENT, Grade, Passage, SHAKY_PERCENT, maskedAyahs } from "@/lib/hifz";
import { AppSettings } from "@/lib/settings";

const METHODS: Array<{ id: AppSettings["method"]; label: string; hint: string }> = [
  {
    id: "recite",
    label: "Recite and reveal",
    hint: "See one ayah, recite the next ones, then grade yourself.",
  },
  {
    id: "masked",
    label: "Masked words",
    hint: "Some words are hidden. Your points set the grade.",
  },
];

/** One passage, tested with the method chosen in settings. */
export default function PassageCard({
  saved,
  onGrade,
  onNext,
  prompt,
  ...props
}: SharedProps & {
  passage: Passage;
  saved: boolean;
  /** Replaces the default question of the recite method */
  prompt?: string;
  /** Record the grade. */
  onGrade: (grade: Grade) => void;
  /** Leave this passage; called after `onGrade`. */
  onNext: (grade: Grade) => void;
  onUnderstand: () => void;
}) {
  if (props.settings.method === "masked") {
    return <MaskedCard {...props} saved={saved} onGrade={onGrade} onNext={onNext} />;
  }
  return (
    <RecallCard
      {...props}
      prompt={prompt}
      onGrade={(grade) => {
        onGrade(grade);
        onNext(grade);
      }}
    />
  );
}

export function passageLabel(method: AppSettings["method"], p: Passage): string {
  if (method === "recite") return `From ayah ${p.cue}, recite ${p.end - p.cue}`;
  const ayahs = maskedAyahs(p);
  return ayahs.length === 1 ? `Ayah ${ayahs[0]}` : `Ayahs ${ayahs[0]} to ${p.end}`;
}

export function MethodPicker({
  settings,
  onChange,
  legend = "Choose a method",
  legendClass = "font-bold text-ink",
}: {
  settings: AppSettings;
  onChange: (changes: Partial<AppSettings>) => void;
  legend?: string;
  legendClass?: string;
}) {
  return (
    <fieldset>
      <legend className={`mb-2 ${legendClass}`}>{legend}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {METHODS.map((m) => {
          const active = settings.method === m.id;
          return (
            <button
              key={m.id}
              type="button"
              aria-pressed={active}
              onClick={() => onChange({ method: m.id })}
              className={`cursor-pointer rounded-xl border p-3 text-left ${
                active ? "border-primary bg-mist" : "border-line bg-white hover:bg-mist"
              }`}
            >
              <span className="block font-bold text-primary">{m.label}</span>
              <span className="text-sm text-muted">{m.hint}</span>
            </button>
          );
        })}
      </div>
      {settings.method === "masked" && (
        <>
          <label className="mt-3 block">
            <span className="field-label">Words to hide</span>
            <select
              className="field"
              value={settings.maskPercent}
              onChange={(e) => onChange({ maskPercent: Number(e.target.value) })}
            >
              <option value={33}>A third (easier)</option>
              <option value={50}>Half</option>
              <option value={80}>Most (harder)</option>
            </select>
          </label>
          <p className="mt-2 text-sm text-muted">
            {CLEAN_PERCENT}% or more is Clean, {SHAKY_PERCENT}% or more is Shaky, below that is
            Failed.
          </p>
        </>
      )}
    </fieldset>
  );
}

/** The method picker, folded away behind the current choice. */
export function MethodDetails({
  settings,
  onChange,
}: {
  settings: AppSettings;
  onChange: (changes: Partial<AppSettings>) => void;
}) {
  return (
    <details className="group rounded-2xl border border-line bg-white">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 [&::-webkit-details-marker]:hidden">
        <span>
          <span className="text-muted">Method: </span>
          <span className="font-bold text-primary">
            {METHODS.find((m) => m.id === settings.method)?.label}
          </span>
        </span>
        <Icon name="keyboard_arrow_down" className="h-5 w-5 text-primary group-open:rotate-180" />
      </summary>
      <div className="border-t border-line p-4">
        <MethodPicker settings={settings} onChange={onChange} />
      </div>
    </details>
  );
}
