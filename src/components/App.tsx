"use client";

import { useEffect, useState } from "react";
import Celebration from "@/components/Celebration";
import HomeView, { HomeTarget } from "@/components/HomeView";
import Icon from "@/components/Icon";
import MemorizeView from "@/components/MemorizeView";
import PracticeView from "@/components/PracticeView";
import ReviseView from "@/components/ReviseView";
import { stopRecording } from "@/components/useRecorder";
import SettingsDialog from "@/components/SettingsDialog";
import UnderstandView from "@/components/UnderstandView";
import { Notice } from "@/components/ui";
import {
  Grade,
  HifzData,
  Passage,
  Portion,
  gradePassage,
  gradeRevision,
  isSamePassage,
  loadHifz,
  localDay,
  progress,
  refreshPlan,
  revisionDue,
  revisionScores,
  saveHifz,
  setPortions,
  startSurah,
  toggleFlag,
} from "@/lib/hifz";
import { getSurahs } from "@/lib/quran-api";
import {
  AppSettings,
  Reading,
  cacheSurahData,
  defaultSettings,
  getCachedSurahs,
  loadSettings,
  resetSettings,
  saveSettings,
} from "@/lib/settings";
import { Surah } from "@/types/quran";

const TABS = [
  { id: "home", label: "Home", icon: "home" },
  { id: "memorize", label: "Memorize", icon: "psychology" },
  { id: "revise", label: "Revise", icon: "event_repeat" },
  { id: "understand", label: "Understand", icon: "menu_book" },
] as const;

/** Two ways to revise: points on what is memorized, or anything without points. */
const REVISE_MODES = [
  { id: "points", label: "Spaced repetition" },
  { id: "free", label: "Free practice" },
] as const;

type Tab = (typeof TABS)[number]["id"];

const ayahLabel = ({ cue, end }: Passage) =>
  end - cue === 1 ? `ayah ${end}` : `ayahs ${cue + 1} to ${end}`;

export default function App() {
  const [tab, setTab] = useState<Tab>("home");
  const [surahs, setSurahs] = useState<Surah[]>(() => getCachedSurahs() ?? []);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [hifz, setHifz] = useState<HifzData>(() =>
    refreshPlan(loadHifz(), loadSettings().recallCount, localDay()),
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  /** Editing the memorized surahs inside Revise */
  const [editingSurahs, setEditingSurahs] = useState(false);
  /** The passage just recited Clean for the first time today */
  const [celebrated, setCelebrated] = useState<{ passage: Passage; id: number } | null>(null);
  /** Bumped from Home to open Practice in a fresh random passage */
  const [practiceRun, setPracticeRun] = useState(0);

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
  // Ask the browser not to evict saved progress when storage runs low.
  useEffect(() => {
    navigator.storage?.persist?.().catch(() => {});
  }, []);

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

  const setReading = (reading: Reading) => updateSettings({ reading });

  const changePortions = (portions: Portion[]) =>
    setHifz(refreshPlan(setPortions(hifz, portions), settings.recallCount, localDay()));

  const memorize = (number: number) => {
    const ayahs = surahs.find((s) => s.number === number)!.numberOfAyahs;
    setHifz(refreshPlan(startSurah(hifz, number, ayahs), settings.recallCount, localDay(), { extra: 3 }));
  };

  const grade = (passage: Passage, value: Grade) => {
    const already = hifz.plan.items.some((i) => isSamePassage(i, passage) && i.grade === "clean");
    if (value === "clean" && !already) {
      setCelebrated({ passage, id: (celebrated?.id ?? 0) + 1 });
    }
    setHifz(gradePassage(hifz, passage, value, localDay()));
  };

  const goTo = (next: Tab) => {
    document.querySelectorAll("audio").forEach((audio) => audio.pause());
    stopRecording();
    setTab(next);
    window.scrollTo(0, 0);
  };

  const openFromHome = (target: HomeTarget) => {
    if (target === "settings") return setSettingsOpen(true);
    if (target === "revise") updateSettings({ reviseMode: "points" });
    goTo(target);
  };

  const practiceRandom = () => {
    // With nothing listed yet, a random ayah has to come from the whole Quran.
    const empty =
      (settings.practiceScope === "mine" && hifz.portions.length === 0) ||
      (settings.practiceScope === "flagged" && hifz.flagged.length === 0);
    updateSettings({
      reviseMode: "free",
      practiceOrder: "random",
      practiceScope: empty ? "all" : settings.practiceScope,
    });
    setPracticeRun(practiceRun + 1);
    goTo("revise");
  };

  const understand = (passage: Passage) => {
    const from = Math.max(1, passage.cue);
    setReading({ surah: passage.surah, from, count: Math.min(5, passage.end - from + 1) });
    goTo("understand");
  };

  const free = settings.reviseMode === "free";
  const modes = (
    <div role="group" aria-label="Way to revise" className="mb-4 grid grid-cols-2 gap-2">
      {REVISE_MODES.map((m) => (
        <button
          key={m.id}
          className="btn btn-choice"
          aria-pressed={settings.reviseMode === m.id}
          onClick={() => updateSettings({ reviseMode: m.id })}
        >
          {m.label}
        </button>
      ))}
    </div>
  );
  const shared = { surahs, settings, updateSettings };
  const more = refreshPlan(hifz, settings.recallCount, localDay(), { extra: 3 });
  const scores = revisionScores(hifz);
  const currentSurah = surahs.find((s) => s.number === hifz.current?.surah);
  const celebratedName = surahs.find((s) => s.number === celebrated?.passage.surah)?.englishName;
  const surahDone = !!celebrated && hifz.completed.includes(celebrated.passage.surah);
  const remaining = hifz.plan.items.filter((i) => !i.grade).length;

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col px-4 pb-32 pt-5">
      <header className="mb-6 flex items-center justify-between">
        <p className="font-display text-2xl text-ink">
          next<span className="text-primary">Verse</span>
        </p>
        <button className="btn btn-quiet" onClick={() => setSettingsOpen(true)}>
          <Icon name="settings" />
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
            {tab === "home" && (
              <HomeView
                memorizing={
                  currentSurah
                    ? { name: currentSurah.englishName, ...progress(hifz, settings.recallCount) }
                    : null
                }
                due={remaining}
                points={{
                  kept: scores.reduce((sum, s) => sum + s.points, 0),
                  total: scores.reduce((sum, s) => sum + s.total, 0),
                  due: revisionDue(hifz, localDay()),
                }}
                onOpen={openFromHome}
                onRandom={practiceRandom}
              />
            )}
            {/* Memorize and both ways to revise stay mounted so opening the tafsir mid-review keeps your place. */}
            <div hidden={tab !== "memorize"}>
              <MemorizeView
                {...shared}
                hifz={hifz}
                onGrade={grade}
                onUnderstand={understand}
                hasMore={more.plan.items.length > hifz.plan.items.length}
                onStart={memorize}
                onMore={() => setHifz(more)}
              />
            </div>
            <div hidden={tab !== "revise" || !free} className="practice-theme">
              <PracticeView
                key={practiceRun}
                {...shared}
                modes={modes}
                startNow={practiceRun > 0}
                portions={hifz.portions}
                flags={{
                  list: hifz.flagged,
                  toggle: (key) => setHifz((data) => toggleFlag(data, key)),
                }}
                onUnderstand={understand}
                onAddSurahs={() => {
                  setEditingSurahs(true);
                  updateSettings({ reviseMode: "points" });
                  goTo("revise");
                }}
              />
            </div>
            <div hidden={tab !== "revise" || free}>
              <ReviseView
                {...shared}
                modes={modes}
                hifz={hifz}
                editing={editingSurahs}
                onEdit={(editing) => {
                  setEditingSurahs(editing);
                  window.scrollTo(0, 0);
                }}
                onChangeSurahs={changePortions}
                onGrade={(question, value) =>
                  setHifz(gradeRevision(hifz, question, value, localDay()))
                }
                onUnderstand={understand}
                onMemorize={() => goTo("memorize")}
              />
            </div>
            {tab === "understand" && (
              <UnderstandView
                {...shared}
                portions={hifz.portions}
                reading={settings.reading}
                onChange={setReading}
              />
            )}
          </>
        )}
      </main>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto flex max-w-3xl">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => goTo(t.id)}
              aria-current={tab === t.id ? "page" : undefined}
              className={`relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 text-xs font-semibold ${
                t.id === "revise" && free ? "practice-theme " : ""
              }${
                tab === t.id
                  ? "bg-mist text-primary"
                  : "text-muted hover:text-primary"
              }`}
            >
              <Icon name={t.icon} className="h-6 w-6" />
              {t.label}
              {t.id === "memorize" && remaining > 0 && (
                <span className="absolute left-1/2 top-1 ml-2 min-w-4 rounded-full bg-gold px-1 text-center text-xs leading-4 text-white">
                  {remaining}
                  <span className="sr-only"> due</span>
                </span>
              )}
            </button>
          ))}
        </div>
      </nav>

      {celebrated && (
        <Celebration
          key={celebrated.id}
          big={surahDone}
          title={surahDone ? "Alhamdulillah!" : "Ma sha Allah!"}
          message={
            surahDone
              ? `You have memorized all of ${celebratedName}.`
              : `${celebratedName}, ${ayahLabel(celebrated.passage)} memorized.`
          }
          onDone={() => setCelebrated(null)}
        />
      )}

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
