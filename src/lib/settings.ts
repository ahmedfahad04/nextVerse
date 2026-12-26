/**
 * Settings Management Utility
 * Handles all localStorage operations for user preferences
 */

import type { Surah } from "@/types/quran";

export type PracticeScope = "mine" | "range" | "all";

export interface AyahRef {
  surah: number;
  ayah: number;
}

/** The connected ayahs open in Understand */
export interface Reading {
  surah: number;
  from: number;
  count: number;
}

export interface AppSettings {
  showBengali: boolean;
  showDetails: boolean;
  arabicFont: string;
  fontSize: number;
  selectedReciterId: number;
  /** Where Practice picks passages from */
  practiceScope: PracticeScope;
  rangeStart: number;
  rangeEnd: number;
  rangeStartAyat: number;
  rangeEndAyat: number;
  audioAutoplay: boolean;
  /** Ayahs to recite from memory after the shown one (3-5) */
  recallCount: number;
  /** Quran.com tafsir resource ID */
  tafsirId: number;
  /** Where the reader left off on Home; null before the first ayah */
  lastAyah: AyahRef | null;
  reading: Reading;
  version: number;
}

const SETTINGS_KEY = "nextverse-settings";
const SURAHS_CACHE_KEY = "nextverse-surahs-cache";

export const defaultSettings: AppSettings = {
  showBengali: true,
  showDetails: false,
  arabicFont: "font-arabic",
  fontSize: 26,
  selectedReciterId: 4,
  practiceScope: "mine",
  rangeStart: 1,
  rangeEnd: 114,
  rangeStartAyat: 1,
  rangeEndAyat: 6, // An-Nas has 6 ayahs
  audioAutoplay: false,
  recallCount: 3,
  tafsirId: 166,
  lastAyah: null,
  reading: { surah: 1, from: 1, count: 5 },
  version: 2,
};

/**
 * Load settings from localStorage, merge with defaults
 */
export function loadSettings(): AppSettings {
  if (typeof window === "undefined") return defaultSettings;

  try {
    const stored = localStorage.getItem(SETTINGS_KEY);
    if (!stored) return { ...defaultSettings };
    const parsed = JSON.parse(stored);
    if (!parsed.practiceScope) {
      // Saved by the first version: carry over the range switch, and repair
      // the old default end of 114:1, which cut off the rest of An-Nas.
      parsed.practiceScope = parsed.rangeEnabled ? "range" : "mine";
      if (parsed.rangeEnd === 114 && parsed.rangeEndAyat === 1) {
        parsed.rangeEndAyat = defaultSettings.rangeEndAyat;
      }
      delete parsed.rangeEnabled;
    }
    if (!parsed.version) {
      // 32 was the old default size, so move it to the new smaller one.
      if (parsed.fontSize === 32) parsed.fontSize = defaultSettings.fontSize;
      parsed.version = defaultSettings.version;
    }
    return { ...defaultSettings, ...parsed };
  } catch {
    return { ...defaultSettings };
  }
}

/**
 * Save settings to localStorage
 */
export function saveSettings(settings: Partial<AppSettings>): void {
  if (typeof window === "undefined") return;

  try {
    const current = loadSettings();
    const updated = { ...current, ...settings };
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error("Failed to save settings:", err);
  }
}

/**
 * Reset all settings to defaults
 */
export function resetSettings(): void {
  if (typeof window === "undefined") return;

  try {
    localStorage.removeItem(SETTINGS_KEY);
  } catch (err) {
    console.error("Failed to reset settings:", err);
  }
}

/**
 * Cache Surahs data to localStorage
 */
export function cacheSurahData(
  surahs: Surah[]
): void {
  if (typeof window === "undefined") return;

  try {
    localStorage.setItem(SURAHS_CACHE_KEY, JSON.stringify(surahs));
  } catch (err) {
    console.error("Failed to cache surahs:", err);
  }
}

/**
 * Retrieve cached Surahs data
 */
export function getCachedSurahs(): Surah[] | null {
  if (typeof window === "undefined") return null;

  try {
    const cached = localStorage.getItem(SURAHS_CACHE_KEY);
    return cached ? JSON.parse(cached) : null;
  } catch (err) {
    console.error("Failed to retrieve cached surahs:", err);
    return null;
  }
}
