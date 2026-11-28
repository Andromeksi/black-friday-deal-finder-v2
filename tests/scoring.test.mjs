// Real Deal Radar — tests for the scoring logic (node:test, stdlib only).
// Run: node --test tests/scoring.test.mjs
// These assert the maths on synthetic cases AND the verdict of every real
// deal in app/data.js, so a data edit that flips a verdict fails loudly.

import test from "node:test";
import assert from "node:assert/strict";
import { deals } from "../app/data.js";
import { median, scoreDeal, scoreAll, verdictCounts, inWindow } from "../app/scoring.js";

test("median: odd and even counts", () => {
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([4, 1, 3, 2]), 2.5);
  assert.equal(median([199.99, 249.99, 249.99]), 249.99);
});

test("inWindow keeps Sep–Nov points, drops pre-window ones", () => {
  assert.equal(inWindow({ d: "2026-08-29" }), false);
  assert.equal(inWindow({ d: "2026-08-30" }), true);
  assert.equal(inWindow({ d: "2026-11-28" }), true);
  assert.equal(inWindow({ d: "2026-11-29" }), false);
  assert.equal(inWindow({ d: "2026-11" }), true); // month point -> mid-month
});

test("scoreDeal: a new low is a Real deal with a high score", () => {
  const s = scoreDeal({
    id: "t1",
    price: 169,
    points: [
      { d: "2026-10-07", p: 249.99 },
      { d: "2026-10-11", p: 199 },
      { d: "2026-11-09", p: 249.99 },
    ],
  });
  assert.equal(s.median90, 249.99);
  assert.equal(s.low90, 199);
  assert.equal(s.verdict, "Real deal");
  assert.equal(s.score, 100);
  assert.equal(s.savings, 80.99);
});

test("scoreDeal: above the median is a Fake discount", () => {
  const s = scoreDeal({
    id: "t2",
    price: 199.95,
    points: [
      { d: "2026-09-09", p: 298 },
      { d: "2026-10-05", p: 198 },
      { d: "2026-10-12", p: 198 },
    ],
  });
  assert.equal(s.median90, 198);
  assert.equal(s.verdict, "Fake discount");
  assert.ok(s.score < 55);
  assert.ok(s.savings < 0);
});

test("scoreDeal: slightly below the median is Meh", () => {
  const s = scoreDeal({
    id: "t3",
    price: 349.99,
    points: [
      { d: "2026-10-02", p: 399.99 },
      { d: "2026-10-22", p: 407.3 },
      { d: "2026-11", p: 329.95 },
      { d: "2026-11-22", p: 349.99 },
    ],
  });
  assert.equal(s.median90, 374.99);
  assert.equal(s.verdict, "Meh");
  assert.ok(s.score >= 55 && s.score < 65);
});

test("scoreDeal: fewer than 2 in-window points throws", () => {
  assert.throws(
    () => scoreDeal({ id: "t4", price: 10, points: [{ d: "2026-11-01", p: 10 }] }),
    /at least 2/,
  );
});

// The verdict each real deal must carry, from the verified histories.
const EXPECTED = {
  "airpods-pro-2": "Real deal",
  "sony-xm5": "Fake discount",
  "samsung-9100-pro-2tb": "Meh",
  "airpods-4-anc": "Meh",
  "kindle-paperwhite": "Real deal",
  "ring-doorbell-2k": "Real deal",
  "fire-tv-stick-4k-plus": "Real deal",
  "macbook-air-m4": "Real deal",
  "switch-2-mario-kart-bundle": "Meh",
  "airpods-max-2": "Real deal",
  "airpods-pro-3-amazon": "Real deal",
  "hp-omnibook-5": "Real deal",
  "tcl-65-s4cf": "Real deal",
  "hisense-65-h5r1": "Real deal",
  "hisense-75-h5r1": "Real deal",
  "airpods-pro-3-target": "Fake discount",
  "beats-solo-4": "Real deal",
  "beats-studio-pro": "Real deal",
  "bose-quietcomfort": "Real deal",
};

test("every real deal scores without throwing and carries its expected verdict", () => {
  assert.equal(deals.length, 19);
  const scored = scoreAll(deals);
  for (const s of scored) {
    assert.equal(s.verdict, EXPECTED[s.deal.id], s.deal.id);
    assert.ok(s.score >= 5 && s.score <= 100, `${s.deal.id} score in range`);
    assert.equal(s.points, s.deal.points.filter(inWindow).length);
  }
  const counts = verdictCounts(scored);
  assert.deepEqual(counts, { "Real deal": 14, Meh: 3, "Fake discount": 2 });
});

test("scores separate the verdicts: every Real deal outscores every Meh, every Meh outscores every Fake", () => {
  const scored = scoreAll(deals);
  const min = (v) => Math.min(...scored.filter((s) => s.verdict === v).map((s) => s.score));
  const max = (v) => Math.max(...scored.filter((s) => s.verdict === v).map((s) => s.score));
  assert.ok(min("Real deal") > max("Meh"), `Real min ${min("Real deal")} > Meh max ${max("Meh")}`);
  assert.ok(min("Meh") > max("Fake discount"), `Meh min ${min("Meh")} > Fake max ${max("Fake discount")}`);
});

test("every deal's current price is one of its verified points and every point names a source", () => {
  for (const d of deals) {
    assert.ok(
      d.points.some((p) => p.p === d.price),
      `${d.id}: current price ${d.price} must appear among its verified points`,
    );
    for (const p of d.points) {
      assert.ok(p.s && p.s.length > 2, `${d.id}: point ${p.d} needs a source`);
      assert.ok(inWindow(p), `${d.id}: point ${p.d} must fall in the 90-day window`);
    }
    assert.ok(d.url.startsWith("https://"), `${d.id}: store link is https`);
    assert.ok(d.checked.startsWith("2026-11-28"), `${d.id}: checked today`);
  }
});
