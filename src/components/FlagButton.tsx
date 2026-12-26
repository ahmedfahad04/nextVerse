import Icon from "@/components/Icon";

/** Ayahs ("67:5") marked as difficult, and how to mark or unmark one. */
export interface Flags {
  list: string[];
  toggle: (key: string) => void;
}

export default function FlagButton({
  flags,
  surah,
  ayah,
  label = `ayah ${ayah}`,
}: {
  flags: Flags;
  surah: number;
  ayah: number;
  label?: string;
}) {
  const key = `${surah}:${ayah}`;
  const flagged = flags.list.includes(key);
  return (
    <button
      className={`btn btn-quiet ${flagged ? "border-primary bg-mist" : ""}`}
      aria-pressed={flagged}
      aria-label={`Flag ${label} as difficult`}
      onClick={() => flags.toggle(key)}
    >
      <Icon name={flagged ? "flag_fill" : "flag"} />
      {flagged ? "Flagged" : "Flag"}
    </button>
  );
}
