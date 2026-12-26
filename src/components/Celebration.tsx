import type { CSSProperties } from "react";

const COLORS = ["text-gold", "text-primary", "text-clean"];

/** A short burst of sparkles with a message. It never blocks taps and removes itself. */
export default function Celebration({
  title,
  message,
  big = false,
  onDone,
}: {
  title: string;
  message: string;
  /** For a whole surah: more sparkles, for longer */
  big?: boolean;
  onDone: () => void;
}) {
  const count = big ? 40 : 20;
  return (
    <div
      className="celebration pointer-events-none fixed inset-0 z-50 overflow-hidden"
      style={{ "--time": big ? "5s" : "3s" } as CSSProperties}
      // Sparkle animations bubble up too; only the wrapper's own end counts.
      onAnimationEnd={(e) => e.target === e.currentTarget && onDone()}
    >
      <div aria-hidden className="absolute left-1/2 top-24">
        {Array.from({ length: count }, (_, i) => {
          // Turning by the golden angle spreads the sparkles evenly.
          const angle = i * 2.4;
          const reach = 5 + 11 * Math.sqrt((i + 1) / count);
          return (
            <svg
              key={i}
              viewBox="0 0 24 24"
              className={`sparkle absolute fill-current ${COLORS[i % COLORS.length]}`}
              style={
                {
                  width: 12 + (i % 4) * 5,
                  "--x": `${(Math.cos(angle) * reach).toFixed(1)}rem`,
                  "--y": `${(Math.sin(angle) * reach + 3).toFixed(1)}rem`,
                  animationDelay: `${(i % 6) * 0.1}s`,
                } as CSSProperties
              }
            >
              <path d="M12 0c1 8 4 11 12 12-8 1-11 4-12 12-1-8-4-11-12-12 8-1 11-4 12-12Z" />
            </svg>
          );
        })}
      </div>
      <div
        role="status"
        className="absolute inset-x-4 top-16 mx-auto max-w-sm rounded-2xl border border-gold bg-white p-4 text-center shadow-lg"
      >
        <p className="font-display text-xl text-ink">{title}</p>
        <p className="text-muted">{message}</p>
      </div>
    </div>
  );
}
