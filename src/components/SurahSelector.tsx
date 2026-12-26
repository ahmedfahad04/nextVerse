import { Surah } from "@/types/quran";

interface SelectProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
}

export default function SurahSelector({
  surahs,
  label,
  value,
  onChange,
  placeholder,
}: SelectProps & { surahs: Surah[]; placeholder?: string }) {
  return (
    <label className="block min-w-0">
      <span className="field-label">{label}</span>
      <select className="field" value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {placeholder && (
          <option value={0} disabled>
            {placeholder}
          </option>
        )}
        {surahs.map((s) => (
          <option key={s.number} value={s.number}>
            {s.number}. {s.englishName}
          </option>
        ))}
      </select>
    </label>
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
