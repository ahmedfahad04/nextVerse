"use client";

import { useEffect, useState } from "react";
import MySurahsView from "@/components/MySurahsView";
import PracticeView from "@/components/PracticeView";
import SettingsDialog from "@/components/SettingsDialog";
import TodayView from "@/components/TodayView";
import UnderstandView, { Reading } from "@/components/UnderstandView";
import { Notice } from "@/components/ui";
import {
  Grade,
  HifzData,
  Passage,
  Portion,
  gradePassage,
  loadHifz,
  localDay,
  refreshPlan,
  saveHifz,
} from "@/lib/hifz";
import { getSurahs } from "@/lib/quran-api";
import {
  AppSettings,
  cacheSurahData,
  defaultSettings,
  getCachedSurahs,
  loadSettings,
  resetSettings,
  saveSettings,
} from "@/lib/settings";
import { Surah } from "@/types/quran";

const TABS = [
  { id: "today", label: "Today", icon: "M8 3v4m8-4v4M4 10h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm4 10 2 2 4-4" },
  { id: "practice", label: "Practice", icon: "M4 7h3c5 0 5 10 10 10h3m-3-3 3 3-3 3M4 17h3c2 0 3-1.5 4-3.5M20 7h-3c-2 0-3 1-4 3m4-6 3 3-3 3" },
  { id: "understand", label: "Understand", icon: "M12 6c-2-1.5-5-2-9-2v14c4 0 7 .5 9 2 2-1.5 5-2 9-2V4c-4 0-7 .5-9 2Zm0 0v14" },
  { id: "surahs", label: "My surahs", icon: "M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2" },
] as const;

type Tab = (typeof TABS)[number]["id"];

export default function App() {
  const [tab, setTab] = useState<Tab>("today");
  const [surahs, setSurahs] = useState<Surah[]>(() => getCachedSurahs() ?? []);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [hifz, setHifz] = useState<HifzData>(() =>
    refreshPlan(loadHifz(), loadSettings().recallCount, localDay()),
  );
  const [reading, setReading] = useState<Reading>({ surah: 1, from: 1, count: 5 });
  const [settingsOpen, setSettingsOpen] = useState(false);

  const fetchSurahs = () => {
    getSurahs()
      .then((data) => {
        setSurahs(data);
        cacheSurahData(data);
        setLoadFailed(false);
      })
      .catch(() => setLoadFailed(true));
  };
  useEffect(fetchSurahs, []);

  // Also stores the first plan of the day, so a reload does not reshuffle it.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSaveFailed(!saveHifz(hifz));
  }, [hifz]);

  // Start a new day's plan when the app is reopened after midnight.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      setHifz((data) =>
        data.plan.date === localDay()
          ? data
          : refreshPlan(data, loadSettings().recallCount, localDay()),
      );
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);


  const updateSettings = (changes: Partial<AppSettings>) => {
    setSettings({ ...settings, ...changes });
    saveSettings(changes);
    if (changes.recallCount && changes.recallCount !== settings.recallCount) {
      setHifz(refreshPlan(hifz, changes.recallCount, localDay(), { rebuild: true }));
    }
  };

  const setPortions = (portions: Portion[]) =>
    setHifz(refreshPlan({ ...hifz, portions }, settings.recallCount, localDay()));

  const grade = (passage: Passage, value: Grade) =>
    setHifz(gradePassage(hifz, passage, value, localDay()));

  const goTo = (next: Tab) => {
    document.querySelectorAll("audio").forEach((audio) => audio.pause());
    setTab(next);
    window.scrollTo(0, 0);
  };

  const understand = (passage: Passage) => {
    setReading({
      surah: passage.surah,
      from: passage.cue,
      count: Math.min(5, passage.end - passage.cue + 1),
    });
    goTo("understand");
  };

  const shared = { surahs, settings, updateSettings };
  const remaining = hifz.plan.items.filter((i) => !i.grade).length;

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col px-4 pb-32 pt-5">
      <header className="mb-6 flex items-center justify-between">
        <p className="text-2xl font-black tracking-tight text-emerald-950">
          next<span className="text-emerald-700">Verse</span>
        </p>
        <button className="btn btn-quiet" onClick={() => setSettingsOpen(true)}>
          Settings
        </button>
      </header>

      <main className="flex-1">
        {saveFailed && (
          <Notice>
            Your progress could not be saved. Check that this browser allows site
            storage and is not in private mode.
          </Notice>
        )}
        {surahs.length === 0 ? (
          loadFailed ? (
            <Notice onRetry={fetchSurahs}>
              Could not load the surah list. Check your internet connection.
            </Notice>
          ) : (
            <p className="py-16 text-center text-lg">Loading surahs…</p>
          )
        ) : (
          <>
            {/* Today and Practice stay mounted so opening the tafsir mid-review keeps your place. */}
            <div hidden={tab !== "today"}>
              <TodayView
                {...shared}
                hifz={hifz}
                onGrade={grade}
                onUnderstand={understand}
                onAddSurahs={() => goTo("surahs")}
                onMore={() =>
                  setHifz(
                    refreshPlan(hifz, settings.recallCount, localDay(), { extra: 3 }),
                  )
                }
              />
            </div>
            <div hidden={tab !== "practice"}>
              <PracticeView
                {...shared}
                portions={hifz.portions}
                onGrade={grade}
                onUnderstand={understand}
                onAddSurahs={() => goTo("surahs")}
              />
            </div>
            {tab === "understand" && (
              <UnderstandView
                {...shared}
                portions={hifz.portions}
                reading={reading}
                onChange={setReading}
              />
            )}
            {tab === "surahs" && (
              <MySurahsView
                surahs={surahs}
                portions={hifz.portions}
                onChange={setPortions}
              />
            )}
          </>
        )}
      </main>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-emerald-900/15 bg-white pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto flex max-w-3xl">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => goTo(t.id)}
              aria-current={tab === t.id ? "page" : undefined}
              className={`relative flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-semibold sm:text-sm ${
                tab === t.id
                  ? "bg-emerald-50 text-emerald-800"
                  : "text-slate-600 hover:text-emerald-800"
              }`}
            >
              <svg
                aria-hidden
                viewBox="0 0 24 24"
                className="h-6 w-6 fill-none stroke-current stroke-2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d={t.icon} />
              </svg>
              {t.label}
              {t.id === "today" && remaining > 0 && (
                <span className="absolute left-1/2 top-1 ml-2 min-w-5 rounded-full bg-amber-700 px-1 text-center text-xs leading-5 text-white">
                  {remaining}
                  <span className="sr-only"> due</span>
                </span>
              )}
            </button>
          ))}
        </div>
      </nav>

      {settingsOpen && (
        <SettingsDialog
          settings={settings}
          onChange={updateSettings}
          onReset={() => {
            resetSettings();
            updateSettings(defaultSettings);
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}
