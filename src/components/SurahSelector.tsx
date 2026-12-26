"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";
import { searchSurahs } from "@/lib/surah-search";
import { Surah } from "@/types/quran";

interface SelectProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
}

/** A dropdown of surahs that can also be searched by number or name. */
export default function SurahSelector({
  surahs,
  label,
  value,
  onChange,
}: SelectProps & { surahs: Surah[] }) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  /** What is being typed; null while the list is closed */
  const [query, setQuery] = useState<string | null>(null);
  const [active, setActive] = useState(0);

  const open = query !== null;
  const selected = surahs.find((s) => s.number === value);
  const name = selected ? `${selected.number}. ${selected.englishName}` : "";
  const matches = open ? searchSurahs(surahs, query) : [];

  const show = () => {
    setQuery("");
    setActive(
      Math.max(
        0,
        surahs.findIndex((s) => s.number === value),
      ),
    );
  };
  const pick = (surah: Surah | undefined) => {
    if (!surah) return;
    setQuery(null);
    if (surah.number !== value) onChange(surah.number);
  };

  // After choosing with the keyboard, typing again should start a new search.
  useLayoutEffect(() => {
    if (!open && document.activeElement === input.current) input.current?.select();
  }, [open]);
  // Keep the list, and the highlighted surah in it, on screen.
  useEffect(() => {
    if (open) list.current?.scrollIntoView({ block: "nearest" });
  }, [open]);
  useEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [open, active, query]);

  return (
    <div className="relative min-w-0">
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <div className="relative">
        <input
          ref={input}
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={open && matches[active] ? `${id}-${active}` : undefined}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          className="field truncate pr-10 placeholder:font-normal placeholder:text-muted"
          placeholder="Name or number"
          value={query ?? name}
          onFocus={show}
          onClick={() => !open && show()}
          onBlur={() => setQuery(null)}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              if (!open) show();
              else {
                const next = active + (e.key === "ArrowDown" ? 1 : -1);
                setActive(Math.max(0, Math.min(matches.length - 1, next)));
              }
            } else if (e.key === "Enter" && open) {
              e.preventDefault();
              pick(matches[active]);
            } else if (e.key === "Escape" && open) {
              e.preventDefault();
              setQuery(null);
            }
          }}
        />
        <Icon
          name={open ? "search" : "keyboard_arrow_down"}
          className="pointer-events-none absolute right-3 top-3 h-5 w-5 text-primary"
        />
      </div>
      {open && (
        <ul
          ref={list}
          id={`${id}-list`}
          role="listbox"
          aria-label={label}
          className="absolute inset-x-0 top-full z-30 mt-1 max-h-64 scroll-mb-24 overflow-y-auto overscroll-contain rounded-xl border border-line bg-white py-1 shadow-lg"
          // Keeps the focus in the search field, which would otherwise close the list.
          onMouseDown={(e) => e.preventDefault()}
        >
          {matches.map((s, i) => (
            <li
              key={s.number}
              id={`${id}-${i}`}
              role="option"
              aria-selected={s.number === value}
              className={`flex min-h-11 cursor-pointer flex-col justify-center px-3 py-1.5 hover:bg-mist ${
                i === active ? "bg-mist" : ""
              }`}
              onClick={() => {
                pick(s);
                // Puts the phone keyboard away.
                input.current?.blur();
              }}
            >
              <span className={`font-bold ${s.number === value ? "text-primary" : "text-ink"}`}>
                {s.number}. {s.englishName}
              </span>
              <span className="text-xs text-muted">{s.englishNameTranslation}</span>
            </li>
          ))}
          {matches.length === 0 && (
            <li role="presentation" className="px-3 py-2 text-muted">
              No surah found. Try its number.
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

export function AyahSelect({
  label,
  value,
  onChange,
  min = 1,
  max,
}: SelectProps & { min?: number; max: number }) {
  return (
    <label className="block min-w-0">
      <span className="field-label">{label}</span>
      <select className="field" value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {Array.from({ length: max - min + 1 }, (_, i) => min + i).map((n) => (
          <option key={n} value={n}>
            {n}
          </option>
        ))}
      </select>
    </label>
  );
}
