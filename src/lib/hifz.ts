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

/** Show ayah `cue`, recite `cue + 1` … `end` from memory. Cue 0 means the surah's opening. */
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
  /** The one surah being memorized; `started` locks it once a passage is graded. */
  current: {
    surah: number;
    started: boolean;
    /** What the list held for this surah before it was chosen, restored on a change of mind. */
    previous?: Portion | null;
  } | null;
  /** Surahs whose every ayah has been recited Clean. */
  completed: number[];
  /** Ayahs ("67:5") whose spaced repetition point is lost until recalled Clean. */
  lost: string[];
  /** Ayahs ("67:5") marked in Practice as difficult. */
  flagged: string[];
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

export const isSamePassage = (a: Passage, b: Passage) =>
  a.surah === b.surah && a.cue === b.cue && a.end === b.end;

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

const isClean = (reviews: HifzData["reviews"], p: Passage) =>
  recited(p).every((key) => reviews[key]?.grade === "clean");

/** Finish the current surah when all of it is Clean, which unlocks the next one. */
function settle(data: HifzData): HifzData {
  const portion = data.portions.find((p) => p.surah === data.current?.surah);
  if (!portion || !isClean(data.reviews, { surah: portion.surah, cue: 1, end: portion.to })) {
    return data;
  }
  return {
    ...data,
    current: null,
    completed: [...data.completed.filter((n) => n !== portion.surah), portion.surah],
    lost: data.lost.filter((key) => !key.startsWith(`${portion.surah}:`)),
  };
}

/** Begin a whole surah. Ignored while another surah is started but unfinished. */
export function startSurah(data: HifzData, surah: number, ayahs: number): HifzData {
  if (data.current?.started) return data;
  let known = data.portions;
  // Surahs in the list count as memorized, so undo an abandoned choice.
  if (data.current?.previous !== undefined) {
    const { surah: abandoned, previous } = data.current;
    known = known.filter((p) => p.surah !== abandoned).concat(previous ?? []);
  }
  const previous = known.find((p) => p.surah === surah) ?? null;
  const portions = [
    ...known.filter((p) => p.surah !== surah),
    { surah, from: 1, to: ayahs },
  ].sort((a, b) => a.surah - b.surah);
  return settle({ ...data, portions, current: { surah, started: false, previous } });
}

/** Update the list of known surahs without touching a surah that is locked in. */
export function setPortions(data: HifzData, portions: Portion[]): HifzData {
  const current = data.portions.find((p) => p.surah === data.current?.surah);
  const next = current
    ? [...portions.filter((p) => p.surah !== current.surah), current].sort(
        (a, b) => a.surah - b.surah,
      )
    : portions;
  return {
    ...data,
    portions: next,
    completed: data.completed.filter((n) => next.some((p) => p.surah === n)),
  };
}

/** Passages of the current surah, and how many are Clean. */
export function progress(data: HifzData, count: number) {
  const portion = data.portions.find((p) => p.surah === data.current?.surah);
  const passages = portion ? splitPortion(portion, count) : [];
  return {
    total: passages.length,
    clean: passages.filter((p) => isClean(data.reviews, p)).length,
  };
}

function overlaps(a: Passage, b: Passage): boolean {
  return a.surah === b.surah && a.cue < b.end && b.cue < a.end;
}

/**
 * Bring today's plan up to date: keep graded and still-valid passages, then
 * fill up with the passages of the current surah that are not Clean yet, in
 * order. Memorized surahs are kept fresh by spaced repetition instead.
 * `extra` adds that many passages on top of what is already planned.
 */
export function refreshPlan(
  data: HifzData,
  count: number,
  today: string,
  options: { rebuild?: boolean; extra?: number } = {},
): HifzData {
  const sameDay = data.plan.date === today;
  const open = data.portions.filter((p) => p.surah === data.current?.surah);
  const items = sameDay
    ? data.plan.items.filter((i) => i.grade || (!options.rebuild && isMemorized(open, i)))
    : [];
  const target = options.extra
    ? items.length + options.extra
    : sameDay
      ? data.plan.target
      : DAILY_TARGET;

  const added = open
    .flatMap((p) => splitPortion(p, count))
    .filter(
      (p) =>
        !isClean(data.reviews, p) &&
        // A Clean item may cover only part of it after the passage length changed.
        !items.some((i) => i.grade !== "clean" && overlaps(i, p)),
    )
    .slice(0, Math.max(0, target - items.length));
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
    isSamePassage(i, passage) ? { ...i, grade } : i,
  );
  const current =
    data.current?.surah === passage.surah ? { ...data.current, started: true } : data.current;
  return settle({ ...data, reviews, current, plan: { ...data.plan, items } });
}

export function emptyHifz(): HifzData {
  return {
    portions: [],
    reviews: {},
    plan: { date: "", target: DAILY_TARGET, items: [] },
    current: null,
    completed: [],
    lost: [],
    flagged: [],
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

// Masked words: some words of each ayah are hidden and tapping one costs a point.

export const CLEAN_PERCENT = 90;
export const SHAKY_PERCENT = 60;

/** The ayahs to step through. Ayah 1 has no earlier passage, so it is included here. */
export function maskedAyahs(p: Passage): number[] {
  const first = p.cue <= 1 ? 1 : p.cue + 1;
  return Array.from({ length: p.end - first + 1 }, (_, i) => first + i);
}

/** Pick which word positions to hide; always at least one. */
export function pickHidden(
  words: number,
  percent: number,
  random: () => number = Math.random,
): number[] {
  const count = Math.min(words, Math.max(1, Math.round((words * percent) / 100)));
  const positions = Array.from({ length: words }, (_, i) => i);
  for (let i = 0; i < count; i++) {
    const j = i + Math.floor(random() * (words - i));
    [positions[i], positions[j]] = [positions[j], positions[i]];
  }
  return positions.slice(0, count).sort((a, b) => a - b);
}

/** One point per hidden word, lost when that word is revealed. */
export function scoreMasked(hidden: number, revealed: number) {
  const points = hidden - revealed;
  // Rounded down so that 89.9% never counts as 90%.
  const percent = Math.floor((points * 100) / hidden);
  const grade: Grade =
    percent >= CLEAN_PERCENT ? "clean" : percent >= SHAKY_PERCENT ? "shaky" : "failed";
  return { points, percent, grade };
}

// Spaced repetition: single ayahs from memorized surahs, with one point per ayah.

/** Everything in the list except the surah still being memorized. */
export const memorizedPortions = (data: HifzData) =>
  data.portions.filter((p) => p.surah !== data.current?.surah);

/** Points per memorized surah: one per ayah, minus the ayahs currently lost. */
export function revisionScores(data: HifzData) {
  return memorizedPortions(data).map(({ surah, from, to }) => {
    const lost = data.lost.filter((key) => {
      const [s, ayah] = key.split(":").map(Number);
      return s === surah && ayah >= from && ayah <= to;
    }).length;
    const total = to - from + 1;
    return { surah, total, points: total - lost };
  });
}

/** Every "see one ayah, recall the next" question the memorized surahs allow. */
function questions(data: HifzData): Passage[] {
  return memorizedPortions(data).flatMap((p) => splitPortion(p, 1));
}

const askedKey = (p: Passage) => `${p.surah}:${p.end}`;

export function revisionDue(data: HifzData, today: string): number {
  return questions(data).filter((q) => data.reviews[askedKey(q)]?.due <= today).length;
}

/**
 * Pick a random question: ayahs due for review first, then ones never asked,
 * then lost points, then anything. `last` is not asked twice in a row.
 */
export function pickRevision(
  data: HifzData,
  today: string,
  last: Passage | null = null,
  random: () => number = Math.random,
): Passage | null {
  const all = questions(data);
  const others = all.filter((q) => !last || askedKey(q) !== askedKey(last));
  const pool = others.length ? others : all;
  const tiers = [
    pool.filter((q) => data.reviews[askedKey(q)]?.due <= today),
    pool.filter((q) => !data.reviews[askedKey(q)]),
    pool.filter((q) => data.lost.includes(askedKey(q))),
    pool,
  ];
  const tier = tiers.find((t) => t.length > 0);
  return tier ? tier[Math.floor(random() * tier.length)] : null;
}

/** Failed loses the ayah's point, Clean wins it back, Shaky leaves it as it is. */
export function gradeRevision(
  data: HifzData,
  question: Passage,
  grade: Grade,
  today: string,
): HifzData {
  const key = askedKey(question);
  const lost = data.lost.filter((k) => k !== key);
  if (grade === "failed" || (grade === "shaky" && data.lost.includes(key))) lost.push(key);
  return {
    ...data,
    lost,
    reviews: { ...data.reviews, [key]: reviewAyah(data.reviews[key], grade, today) },
  };
}

/** The question after this one in the same surah, or null at the end of what is memorized. */
export function followingQuestion(data: HifzData, question: Passage): Passage | null {
  const next = { surah: question.surah, cue: question.end, end: question.end + 1 };
  return isMemorized(memorizedPortions(data), next) ? next : null;
}

// Practice in order: walk the portions from start to finish.

/** The passage starting at `at`, the very first one if `at` is null, or null if it is outside. */
export function passageAt(
  portions: Portion[],
  count: number,
  at: { surah: number; cue: number } | null,
): Passage | null {
  const portion = at
    ? portions.find((p) => p.surah === at.surah && p.from <= at.cue && at.cue < p.to)
    : portions.find((p) => p.to > p.from);
  if (!portion) return null;
  const cue = at ? at.cue : portion.from;
  return { surah: portion.surah, cue, end: Math.min(cue + count, portion.to) };
}

/** The passage after this one, moving on to the next surah, or null at the very end. */
export function passageAfter(portions: Portion[], count: number, p: Passage): Passage | null {
  return (
    passageAt(portions, count, { surah: p.surah, cue: p.end }) ??
    passageAt(portions.filter((o) => o.surah > p.surah), count, null)
  );
}

// Flagged ayahs: each one is practised on its own, with the ayah before it as the cue.

export function toggleFlag(data: HifzData, key: string): HifzData {
  return {
    ...data,
    flagged: data.flagged.includes(key)
      ? data.flagged.filter((k) => k !== key)
      : [...data.flagged, key],
  };
}

/** One passage per flagged ayah, in Quran order. */
export function flaggedPassages(flagged: string[]): Passage[] {
  return flagged
    .map((key) => {
      const [surah, end] = key.split(":").map(Number);
      return { surah, cue: end - 1, end };
    })
    .sort((a, b) => a.surah - b.surah || a.end - b.end);
}

/** A random flagged ayah, different from the last one whenever there is a choice. */
export function randomFlagged(
  flagged: string[],
  last: Passage | null = null,
  random: () => number = Math.random,
): Passage | null {
  const all = flaggedPassages(flagged);
  const others = all.filter((p) => p.surah !== last?.surah || p.end !== last.end);
  const pool = others.length ? others : all;
  return pool[Math.floor(random() * pool.length)] ?? null;
}

/** The first flagged ayah after this one, or the very first when `after` is null. */
export function nextFlagged(flagged: string[], after: Passage | null): Passage | null {
  return (
    flaggedPassages(flagged).find(
      (p) =>
        !after || p.surah > after.surah || (p.surah === after.surah && p.end > after.end),
    ) ?? null
  );
}
