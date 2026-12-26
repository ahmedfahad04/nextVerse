"use client";

import { useState } from "react";
import { AyahSelect } from "@/components/SurahSelector";
import { PageTitle } from "@/components/ui";
import { Portion } from "@/lib/hifz";
import { Surah } from "@/types/quran";

const simplify = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

export default function MySurahsView({
  surahs,
  portions,
  onChange,
}: {
  surahs: Surah[];
  portions: Portion[];
  onChange: (portions: Portion[]) => void;
}) {
  const [search, setSearch] = useState("");
  const [onlyMine, setOnlyMine] = useState(false);

  const save = (next: Portion[]) => onChange([...next].sort((a, b) => a.surah - b.surah));
  const whole = (s: Surah): Portion => ({ surah: s.number, from: 1, to: s.numberOfAyahs });
  const toggle = (s: Surah) =>
    save(
      portions.some((p) => p.surah === s.number)
        ? portions.filter((p) => p.surah !== s.number)
        : [...portions, whole(s)],
    );
  const edit = (surah: number, changes: Partial<Portion>) =>
    save(portions.map((p) => (p.surah === surah ? { ...p, ...changes } : p)));

  const juzAmma = surahs.filter((s) => s.number >= 78);
  const missing = juzAmma.filter((s) => !portions.some((p) => p.surah === s.number));

  const query = simplify(search);
  const visible = surahs.filter(
    (s) =>
      (!onlyMine || portions.some((p) => p.surah === s.number)) &&
      (String(s.number) === query ||
        simplify(`${s.englishName} ${s.englishNameTranslation} ${s.name}`).includes(query)),
  );

  return (
    <>
      <PageTitle title="My surahs">
        Tick what you have memorized. If you know only part of a surah, set the ayahs.
      </PageTitle>

      <label className="block">
        <span className="field-label">Search by name or number</span>
        <input
          type="search"
          className="field"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Yaseen or 36"
        />
      </label>
      <div className="my-4 flex flex-wrap gap-2">
        <button className="btn btn-choice" aria-pressed={onlyMine} onClick={() => setOnlyMine(!onlyMine)}>
          Only mine ({portions.length})
        </button>
        {missing.length > 0 && (
          <button className="btn btn-quiet" onClick={() => save([...portions, ...missing.map(whole)])}>
            Add all of Juz 30
          </button>
        )}
      </div>

      {visible.length === 0 && (
        <p className="card text-slate-700">
          {onlyMine && !query ? "You have not added any surahs yet." : "No surah matches your search."}
        </p>
      )}
      <ul className="space-y-2">
        {visible.map((s) => {
          const portion = portions.find((p) => p.surah === s.number);
          return (
            <li
              key={s.number}
              className={`rounded-2xl border bg-white ${portion ? "border-emerald-700" : "border-emerald-900/15"}`}
            >
              <label className="flex min-h-16 cursor-pointer items-center gap-4 px-4 py-2">
                <input
                  type="checkbox"
                  className="h-6 w-6 shrink-0 accent-emerald-700"
                  checked={!!portion}
                  onChange={() => toggle(s)}
                />
                <span className="min-w-0 flex-1">
                  <span className="block font-bold text-emerald-950">
                    {s.number}. {s.englishName}
                  </span>
                  <span className="text-sm text-slate-600">
                    {s.englishNameTranslation}, {s.numberOfAyahs} ayahs
                  </span>
                </span>
                <span lang="ar" dir="rtl" className="font-arabic text-xl text-emerald-900">
                  {s.name.replace(/^\S+\s/, "")}
                </span>
              </label>
              {portion && (
                <div className="grid grid-cols-2 gap-3 border-t border-emerald-900/10 px-4 py-3">
                  <AyahSelect
                    label="From ayah"
                    max={portion.to - 1}
                    value={portion.from}
                    onChange={(from) => edit(s.number, { from })}
                  />
                  <AyahSelect
                    label="To ayah"
                    min={portion.from + 1}
                    max={s.numberOfAyahs}
                    value={portion.to}
                    onChange={(to) => edit(s.number, { to })}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
