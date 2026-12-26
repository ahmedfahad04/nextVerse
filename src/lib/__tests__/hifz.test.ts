import test from "node:test";
import assert from "node:assert/strict";
import {
  emptyHifz,
  gradePassage,
  randomPassage,
  rangeToPortions,
  refreshPlan,
  reviewAyah,
  splitPortion,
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

test("the day plan has 3 passages, survives reload, and tops up on request", () => {
  const data = { ...emptyHifz(), portions: [{ surah: 67, from: 1, to: 30 }] };
  const plan = refreshPlan(data, 3, day);
  assert.equal(plan.plan.items.length, 3);
  assert.deepEqual(refreshPlan(plan, 3, day), plan);

  let done = plan;
  for (const item of plan.plan.items) done = gradePassage(done, item, "clean", day);
  assert.ok(done.plan.items.every((i) => i.grade === "clean"));
  assert.deepEqual(refreshPlan(done, 3, day), done);
  assert.equal(refreshPlan(done, 3, day, { extra: 3 }).plan.items.length, 6);
});

test("overdue passages come before new ones, and removed surahs leave the plan", () => {
  const data = {
    ...emptyHifz(),
    portions: [
      { surah: 67, from: 1, to: 30 },
      { surah: 112, from: 1, to: 4 },
    ],
  };
  const failed = gradePassage(data, { surah: 112, cue: 1, end: 4 }, "failed", day);
  const next = refreshPlan(failed, 3, "2027-01-01");
  assert.equal(next.plan.items[0].surah, 112);
  const removed = refreshPlan(
    { ...next, portions: [{ surah: 67, from: 1, to: 30 }] },
    3,
    "2027-01-01",
  );
  assert.equal(removed.plan.items.length, 3);
  assert.ok(removed.plan.items.every((i) => i.surah === 67));
});

test("nothing is due when everything was reviewed recently", () => {
  const data = { ...emptyHifz(), portions: [{ surah: 112, from: 1, to: 4 }] };
  const graded = gradePassage(data, { surah: 112, cue: 1, end: 4 }, "clean", day);
  assert.equal(refreshPlan(graded, 3, "2027-01-01").plan.items.length, 0);
});
