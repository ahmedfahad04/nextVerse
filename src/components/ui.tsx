"use client";

import { ReactNode, useEffect, useState } from "react";
import { getSurahText } from "@/lib/quran-api";
import { AppSettings } from "@/lib/settings";
import { Surah, SurahText } from "@/types/quran";

export interface SharedProps {
  surahs: Surah[];
  settings: AppSettings;
  updateSettings: (changes: Partial<AppSettings>) => void;
}

export function Notice({
  children,
  onRetry,
}: {
  children: ReactNode;
  onRetry?: () => void;
}) {
  return (
    <div role="alert" className="mb-4 rounded-2xl border border-red-300 bg-red-50 p-4 text-red-900">
      <p>{children}</p>
      {onRetry && (
        <button className="btn btn-quiet mt-3" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-5">
      <h1 className="text-2xl font-bold text-emerald-950 sm:text-3xl">{title}</h1>
      {children && <p className="mt-1 text-slate-600">{children}</p>}
    </div>
  );
}

/** Load something keyed by a string; stale responses are ignored. */
export function useLoaded<T>(key: string, load: () => Promise<T>) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; data?: T } | null>(null);
  const requestKey = `${key}#${attempt}`;

  useEffect(() => {
    let current = true;
    load().then(
      (data) => current && setResult({ key: requestKey, data }),
      () => current && setResult({ key: requestKey }),
    );
    return () => {
      current = false;
    };
    // `load` is fully determined by `key`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey]);

  const done = result?.key === requestKey;
  return {
    data: done ? result.data : undefined,
    failed: done && result.data === undefined,
    retry: () => setAttempt((n) => n + 1),
  };
}

export function useSurahText(surah: number) {
  return useLoaded<SurahText>(String(surah), () => getSurahText(surah));
}

export function FontSizeButtons({
  settings,
  updateSettings,
}: Pick<SharedProps, "settings" | "updateSettings">) {
  const step = (by: number) =>
    updateSettings({ fontSize: Math.min(80, Math.max(16, settings.fontSize + by)) });
  return (
    <div className="flex gap-2">
      <button className="btn btn-quiet min-w-11 px-2" aria-label="Smaller text" onClick={() => step(-4)}>
        A−
      </button>
      <button className="btn btn-quiet min-w-11 px-2" aria-label="Larger text" onClick={() => step(4)}>
        A+
      </button>
    </div>
  );
}
