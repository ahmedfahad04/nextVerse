import test from "node:test";
import assert from "node:assert/strict";
import {
  type HifzData,
  emptyHifz,
  flaggedPassages,
  followingQuestion,
  gradePassage,
  gradeRevision,
  maskedAyahs,
  memorizedPortions,
  nextFlagged,
  passageAfter,
  passageAt,
  pickHidden,
  pickRevision,
  randomFlagged,
  randomPassage,
  rangeToPortions,
  refreshPlan,
  reviewAyah,
  revisionDue,
  revisionScores,
  scoreMasked,
  setPortions,
  splitPortion,
  startSurah,
  toggleFlag,
} from "../hifz.ts";

const day = "2026-12-31";

test("passages cover every ayah and overlap at the joins", () => {
  assert.deepEqual(splitPortion({ surah: 67, from: 1, to: 9 }, 3), [
    { surah: 67, cue: 1, end: 4 },
    { surah: 67, cue: 4, end: 7 },
    { surah: 67, cue: 7, end: 9 },
  ]);
});

test("a range to 114:6 includes all of An-Nas, and reversed ranges work", () => {
  const surahs = [
    { number: 113, numberOfAyahs: 5 },
    { number: 114, numberOfAyahs: 6 },
  ];
  const expected = [
    { surah: 113, from: 3, to: 5 },
    { surah: 114, from: 1, to: 6 },
  ];
  const a = { surah: 113, ayah: 3 };
  const b = { surah: 114, ayah: 6 };
  assert.deepEqual(rangeToPortions(surahs, a, b), expected);
  assert.deepEqual(rangeToPortions(surahs, b, a), expected);
});

test("random passages never leave the portion", () => {
  const portions = [
    { surah: 2, from: 255, to: 257 },
    { surah: 114, from: 1, to: 6 },
  ];
  for (let i = 0; i < 100; i++) {
    const p = randomPassage(portions, 5, () => i / 100)!;
    const o = portions.find((x) => x.surah === p.surah)!;
    assert.ok(p.cue >= o.from && p.end <= o.to && p.end > p.cue);
  }
  assert.equal(randomPassage([{ surah: 114, from: 6, to: 6 }], 3), null);
});

test("grades schedule the next review across a year boundary", () => {
  assert.equal(reviewAyah(undefined, "clean", day).due, "2027-01-03");
  assert.equal(reviewAyah(undefined, "shaky", day).due, "2027-01-01");
  assert.equal(reviewAyah(undefined, "failed", day).due, "2027-01-01");
  const second = reviewAyah(reviewAyah(undefined, "clean", day), "clean", "2027-01-03");
  assert.equal(second.due, "2027-01-10");
  assert.equal(reviewAyah(second, "shaky", "2027-01-10").due, "2027-01-13");
  assert.equal(reviewAyah(second, "failed", "2027-01-10").due, "2027-01-11");
});

test("re-grading the same day replaces the grade; early review does not inflate", () => {
  const first = reviewAyah(undefined, "failed", day);
  assert.deepEqual(reviewAyah(first, "clean", day), reviewAyah(undefined, "clean", day));
  const clean = reviewAyah(undefined, "clean", day);
  assert.equal(reviewAyah(clean, "clean", "2027-01-01").rung, clean.rung);
});

const start = (surah: number, ayahs: number) =>
  refreshPlan(startSurah(emptyHifz(), surah, ayahs), 3, day);

test("the day plan has the first 3 passages in order, survives reload, and extends", () => {
  const data = start(67, 30);
  assert.deepEqual(data.plan.items.map((i) => i.cue), [1, 4, 7]);
  assert.deepEqual(refreshPlan(data, 3, day), data);

  let done = data;
  for (const item of data.plan.items) done = gradePassage(done, item, "clean", day);
  assert.deepEqual(refreshPlan(done, 3, day), done);
  const more = refreshPlan(done, 3, day, { extra: 3 });
  assert.deepEqual(more.plan.items.map((i) => i.cue), [1, 4, 7, 10, 13, 16]);
});

test("a started surah locks out the others until every passage is Clean", () => {
  let data = start(110, 3);
  // Changing your mind is fine before anything is graded.
  assert.equal(startSurah(data, 112, 4).current?.surah, 112);

  data = gradePassage(data, { surah: 110, cue: 1, end: 3 }, "shaky", day);
  assert.equal(startSurah(data, 112, 4), data);
  data = setPortions(data, [{ surah: 112, from: 1, to: 4 }]);
  assert.deepEqual(data.portions.map((p) => p.surah), [110, 112]);
  assert.equal(data.current?.surah, 110);
  const tomorrow = refreshPlan(data, 3, "2027-01-01");
  assert.ok(tomorrow.plan.items.every((i) => i.surah === 110));

  data = gradePassage(tomorrow, { surah: 110, cue: 1, end: 3 }, "clean", "2027-01-01");
  assert.equal(data.current, null);
  assert.deepEqual(data.completed, [110]);
  assert.equal(startSurah(data, 112, 4).current?.surah, 112);
});

test("completed surahs leave Memorize to the current surah", () => {
  let data = gradePassage(start(110, 3), { surah: 110, cue: 1, end: 3 }, "clean", day);
  data = refreshPlan(startSurah(data, 67, 30), 3, "2027-06-01");
  assert.ok(data.plan.items.every((i) => i.surah === 67));
});

test("choosing another surah undoes the abandoned choice", () => {
  const data = { ...emptyHifz(), portions: [{ surah: 112, from: 1, to: 3 }] };
  const first = startSurah(data, 112, 4);
  assert.deepEqual(memorizedPortions(first), []);
  const second = startSurah(first, 67, 30);
  assert.deepEqual(memorizedPortions(second), data.portions);
  assert.deepEqual(memorizedPortions(startSurah(second, 114, 6)), data.portions);
});

test("spaced repetition points are lost on Failed and redeemed on Clean", () => {
  let data: HifzData = {
    ...start(67, 30),
    portions: [
      { surah: 67, from: 1, to: 30 },
      { surah: 112, from: 1, to: 4 },
      { surah: 114, from: 1, to: 6 },
    ],
  };
  const points = () => revisionScores(data).map((r) => [r.surah, r.points, r.total]);
  // The surah still being memorized does not count.
  assert.deepEqual(points(), [[112, 4, 4], [114, 6, 6]]);
  const q = { surah: 112, cue: 2, end: 3 };
  data = gradeRevision(data, q, "failed", day);
  data = gradeRevision(data, q, "failed", day);
  assert.deepEqual(points(), [[112, 3, 4], [114, 6, 6]]);
  data = gradeRevision(data, q, "shaky", day);
  assert.equal(points()[0][1], 3);
  data = gradeRevision(data, q, "clean", day);
  assert.equal(points()[0][1], 4);
  data = gradeRevision(data, q, "shaky", day);
  assert.equal(points()[0][1], 4);
  assert.equal(data.current?.started, false);
});

test("spaced repetition asks what is due first and never repeats at once", () => {
  let data: HifzData = { ...emptyHifz(), portions: [{ surah: 112, from: 1, to: 4 }] };
  assert.equal(pickRevision(emptyHifz(), day), null);
  const q = { surah: 112, cue: 2, end: 3 };
  data = gradeRevision(data, q, "failed", day);
  assert.equal(revisionDue(data, day), 0);
  assert.equal(revisionDue(data, "2027-01-01"), 1);
  for (let i = 0; i < 10; i++) {
    assert.deepEqual(pickRevision(data, "2027-01-01", null, () => i / 10), q);
    assert.notDeepEqual(pickRevision(data, "2027-01-01", q, () => i / 10), q);
  }
});

test("masked passages step through each ayah once, including ayah 1", () => {
  const steps = splitPortion({ surah: 67, from: 1, to: 30 }, 4).flatMap(maskedAyahs);
  assert.deepEqual(steps, Array.from({ length: 30 }, (_, i) => i + 1));
});

test("hidden words are distinct, in range, and never zero", () => {
  assert.deepEqual(pickHidden(1, 33), [0]);
  for (let words = 1; words <= 130; words++) {
    const hidden = pickHidden(words, 80);
    assert.equal(new Set(hidden).size, hidden.length);
    assert.ok(hidden.length >= 1 && hidden.every((i) => i >= 0 && i < words));
  }
});

test("points decide the grade", () => {
  assert.deepEqual(scoreMasked(10, 0), { points: 10, percent: 100, grade: "clean" });
  assert.equal(scoreMasked(10, 1).grade, "clean");
  assert.equal(scoreMasked(9, 1).grade, "shaky");
  assert.equal(scoreMasked(10, 4).grade, "shaky");
  assert.equal(scoreMasked(10, 5).grade, "failed");
  assert.equal(scoreMasked(3, 3).percent, 0);
});

test("a challenge runs from any ayah to the end of the memorized part, then stops", () => {
  const data = {
    ...emptyHifz(),
    portions: [
      { surah: 2, from: 255, to: 257 },
      { surah: 114, from: 1, to: 6 },
    ],
  };
  const asked: number[] = [];
  let q = pickRevision(data, day, null, () => 0.45);
  assert.equal(q?.surah, 114);
  const first = q!.end;
  for (; q; q = followingQuestion(data, q)) asked.push(q.end);
  assert.deepEqual(asked, Array.from({ length: 7 - first }, (_, i) => first + i));
  assert.equal(followingQuestion(data, { surah: 2, cue: 256, end: 257 }), null);
});

test("practice in order visits every passage once, across surahs, then ends", () => {
  const portions = [
    { surah: 112, from: 1, to: 4 },
    { surah: 113, from: 2, to: 2 },
    { surah: 114, from: 1, to: 6 },
  ];
  const seen: string[] = [];
  for (let p = passageAt(portions, 2, null); p; p = passageAfter(portions, 2, p)) {
    seen.push(`${p.surah}:${p.cue}-${p.end}`);
  }
  assert.deepEqual(seen, ["112:1-3", "112:3-4", "114:1-3", "114:3-5", "114:5-6"]);
  assert.equal(passageAt(portions, 2, { surah: 67, cue: 1 }), null);
  assert.deepEqual(passageAt(portions, 2, { surah: 114, cue: 3 }), { surah: 114, cue: 3, end: 5 });
});

test("flagged ayahs are practised one by one, from the ayah before", () => {
  let data = emptyHifz();
  for (const key of ["112:3", "67:10", "67:1", "67:9"]) data = toggleFlag(data, key);
  data = toggleFlag(data, "67:9");
  const { flagged } = data;
  const all = [
    { surah: 67, cue: 0, end: 1 },
    { surah: 67, cue: 9, end: 10 },
    { surah: 112, cue: 2, end: 3 },
  ];
  assert.deepEqual(flaggedPassages(flagged), all);
  assert.deepEqual(maskedAyahs(all[0]), [1]);

  assert.deepEqual(nextFlagged(flagged, null), all[0]);
  assert.deepEqual(nextFlagged(flagged, all[0]), all[1]);
  // Still finds its way when the ayah on screen was just unflagged.
  assert.deepEqual(nextFlagged(["112:3"], all[1]), all[2]);
  assert.equal(nextFlagged(flagged, all[2]), null);

  for (const r of [0, 0.5, 0.99]) {
    assert.notDeepEqual(randomFlagged(flagged, all[1], () => r), all[1]);
  }
  assert.deepEqual(randomFlagged(["67:1"], all[0]), all[0]);
  assert.equal(randomFlagged([], null), null);
});

test("a longer passage length never leaves the current surah without a next step", () => {
  let data = refreshPlan(startSurah(emptyHifz(), 114, 6), 3, day);
  data = gradePassage(data, data.plan.items[0], "clean", day);
  data = refreshPlan(data, 5, day, { rebuild: true });
  // 1-4 is Clean but 1-6 is not, so there is still something to recite.
  const more = refreshPlan(data, 5, day, { extra: 3 });
  const open = more.plan.items.filter((i) => !i.grade);
  assert.deepEqual(open, [{ surah: 114, cue: 1, end: 6 }]);
  data = gradePassage(more, open[0], "clean", day);
  assert.deepEqual(data.completed, [114]);
});
