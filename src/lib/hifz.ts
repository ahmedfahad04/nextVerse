/**
 * Memorization logic: which ayahs are memorized, how passages are formed,
 * how grades schedule the next review, and what is due today.
 * Everything except load/save is pure so it can be unit tested.
 */

export type Grade = "clean" | "shaky" | "failed";

/** A memorized (or practisable) stretch of one surah, inclusive. */
export interface Portion {
  surah: number;
  from: number;
  to: number;
}

/** Show ayah `cue`, recite `cue + 1` … `end` from memory. */
export interface Passage {
  surah: number;
  cue: number;
  end: number;
}

interface Schedule {
  rung: number;
  due: string;
}

export interface AyahReview extends Schedule {
  grade: Grade;
  last: string;
  /** Schedule before today's grade, so re-grading the same day replaces it. */
  before: Schedule | null;
}

export type PlanItem = Passage & { grade?: Grade };

export interface DayPlan {
  date: string;
  target: number;
  items: PlanItem[];
}

export interface HifzData {
  portions: Portion[];
  reviews: Record<string, AyahReview>;
  plan: DayPlan;
}

export const DAILY_TARGET = 3;
/** Days until the next review. Clean climbs a step, shaky drops one, failed restarts. */
export const INTERVALS = [1, 3, 7, 14, 30, 60, 90];

const STORAGE_KEY = "nextverse-hifz";

export function localDay(date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function addDays(day: string, days: number): string {
  const [y, m, d] = day.split("-").map(Number);
  return localDay(new Date(y, m - 1, d + days));
}

export const passageId = (p: Passage) => `${p.surah}:${p.cue}`;

/**
 * Split a portion into passages. Each cue is the last ayah of the previous
 * passage, so the joins between passages are tested too.
 */
export function splitPortion(portion: Portion, count: number): Passage[] {
  const passages: Passage[] = [];
  for (let cue = portion.from; cue < portion.to; cue += count) {
    passages.push({
      surah: portion.surah,
      cue,
      end: Math.min(cue + count, portion.to),
    });
  }
  return passages;
}

/** Turn a start/end range that may cross surahs into per-surah portions. */
export function rangeToPortions(
  surahs: Array<{ number: number; numberOfAyahs: number }>,
  start: { surah: number; ayah: number },
  end: { surah: number; ayah: number },
): Portion[] {
  const reversed =
    start.surah > end.surah ||
    (start.surah === end.surah && start.ayah > end.ayah);
  const [a, b] = reversed ? [end, start] : [start, end];
  return surahs
    .filter((s) => s.number >= a.surah && s.number <= b.surah)
    .map((s) => ({
      surah: s.number,
      from: s.number === a.surah ? a.ayah : 1,
      to: s.number === b.surah ? Math.min(b.ayah, s.numberOfAyahs) : s.numberOfAyahs,
    }));
}

/** Pick a random passage that stays inside the portions; every cue is equally likely. */
export function randomPassage(
  portions: Portion[],
  count: number,
  random: () => number = Math.random,
): Passage | null {
  const usable = portions.filter((p) => p.to > p.from);
  const total = usable.reduce((sum, p) => sum + (p.to - p.from), 0);
  if (total === 0) return null;
  let index = Math.floor(random() * total);
  for (const p of usable) {
    const cues = p.to - p.from;
    if (index < cues) {
      const cue = p.from + index;
      return { surah: p.surah, cue, end: Math.min(cue + count, p.to) };
    }
    index -= cues;
  }
  return null;
}

export function reviewAyah(
  current: AyahReview | undefined,
  grade: Grade,
  today: string,
): AyahReview {
  const before: Schedule | null = !current
    ? null
    : current.last === today
      ? current.before
      : { rung: current.rung, due: current.due };

  let rung = 0;
  if (grade === "clean") {
    if (!before) rung = 1;
    // Reviewing early keeps the interval instead of inflating it.
    else if (before.due > today) rung = before.rung;
    else rung = Math.min(before.rung + 1, INTERVALS.length - 1);
  } else if (grade === "shaky") {
    rung = before ? Math.max(before.rung - 1, 0) : 0;
  }

  return { rung, due: addDays(today, INTERVALS[rung]), grade, last: today, before };
}

function recited(p: Passage): string[] {
  return Array.from({ length: p.end - p.cue }, (_, i) => `${p.surah}:${p.cue + 1 + i}`);
}

export function isMemorized(portions: Portion[], p: Passage): boolean {
  return portions.some((o) => o.surah === p.surah && o.from <= p.cue && o.to >= p.end);
}

/** Earliest due day among the recited ayahs, or null if none was ever graded. */
export function passageDue(reviews: HifzData["reviews"], p: Passage): string | null {
  const days = recited(p).flatMap((key) => (reviews[key] ? [reviews[key].due] : []));
  return days.length ? days.sort()[0] : null;
}

function overlaps(a: Passage, b: Passage): boolean {
  return a.surah === b.surah && a.cue < b.end && b.cue < a.end;
}

/**
 * Bring today's plan up to date: keep graded and still-valid passages, then
 * fill up to the target with the most overdue passages, then ungraded ones.
 */
export function refreshPlan(
  data: HifzData,
  count: number,
  today: string,
  options: { rebuild?: boolean; extra?: number; random?: () => number } = {},
): HifzData {
  const random = options.random ?? Math.random;
  const sameDay = data.plan.date === today;
  const target = (sameDay ? data.plan.target : DAILY_TARGET) + (options.extra ?? 0);
  const items = sameDay
    ? data.plan.items.filter(
        (i) => i.grade || (!options.rebuild && isMemorized(data.portions, i)),
      )
    : [];

  const candidates = data.portions
    .flatMap((p) => splitPortion(p, count))
    .filter((p) => !items.some((i) => overlaps(i, p)))
    .map((passage) => ({
      passage,
      due: passageDue(data.reviews, passage),
      isNew: recited(passage).some((key) => !data.reviews[key]),
      order: random(),
    }));
  const due = candidates
    .filter((c) => c.due !== null && c.due <= today)
    .sort((a, b) => a.due!.localeCompare(b.due!) || a.order - b.order);
  const fresh = candidates
    .filter((c) => c.isNew && !due.includes(c))
    .sort((a, b) => a.order - b.order);

  const added = [...due, ...fresh]
    .slice(0, Math.max(0, target - items.length))
    .map((c) => c.passage);
  return { ...data, plan: { date: today, target, items: [...items, ...added] } };
}

export function gradePassage(
  data: HifzData,
  passage: Passage,
  grade: Grade,
  today: string,
): HifzData {
  const reviews = { ...data.reviews };
  for (const key of recited(passage)) {
    reviews[key] = reviewAyah(reviews[key], grade, today);
  }
  const items = data.plan.items.map((i) =>
    passageId(i) === passageId(passage) && i.end === passage.end ? { ...i, grade } : i,
  );
  return { ...data, reviews, plan: { ...data.plan, items } };
}

export function emptyHifz(): HifzData {
  return {
    portions: [],
    reviews: {},
    plan: { date: "", target: DAILY_TARGET, items: [] },
  };
}

export function loadHifz(): HifzData {
  if (typeof window === "undefined") return emptyHifz();
  try {
    return { ...emptyHifz(), ...JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") };
  } catch {
    return emptyHifz();
  }
}

/** Returns false when the browser refused to store the data. */
export function saveHifz(data: HifzData): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (err) {
    console.error("Failed to save memorization data:", err);
    return false;
  }
}
