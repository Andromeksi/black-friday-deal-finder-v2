// Real Deal Radar — the scoring logic.
//
// The score is computed ONLY from verified price points inside the 90-day
// window (30 Aug – 28 Nov 2026). It never trusts the store's badge discount:
// the badge is measured against the list price, and the list price is often
// not what anyone paid.
//
//   median90  the median of the deal's verified in-window points
//   low90     the lowest verified in-window point
//   pctBelow  how far today's price sits below median90, in percent
//             (negative when today costs MORE than the usual price)
//   savings   median90 - price, in dollars (the real saving vs the usual price)
//   score     0–100: 50 + 2 * pctBelow + 15 when today ties or beats low90,
//             clamped to 5–100
//
// Verdicts:
//   Real deal      today ties or beats the 90-day low, or sits 10%+ below the median
//   Fake discount  today costs the median or more — the badge discount is vs an
//                  inflated list, not vs what shoppers actually paid
//   Meh            everything in between: cheaper than usual, but not special

import { WINDOW_START, WINDOW_END } from "./data.js";

export const VERDICTS = ["Real deal", "Meh", "Fake discount"];

// A point counts when its date falls inside the window. Month points
// ("2026-11") count as the 15th of that month.
export function pointDate(point) {
  return point.d.length === 7 ? `${point.d}-15` : point.d;
}

export function inWindow(point) {
  const d = pointDate(point);
  return d >= WINDOW_START && d <= WINDOW_END;
}

export function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function round2(n) {
  return Math.round(n * 100) / 100;
}

// Score one deal. Returns median90, low90, pctBelow, savings, score,
// verdict, and the verified point count. Throws on bad data so a broken
// deal file can never ship silently.
export function scoreDeal(deal) {
  const points = deal.points.filter(inWindow);
  if (points.length < 2) {
    throw new Error(`${deal.id}: needs at least 2 verified in-window points, has ${points.length}`);
  }
  if (!deal.points.every((p) => typeof p.p === "number" && p.p > 0)) {
    throw new Error(`${deal.id}: every point needs a positive price`);
  }
  const prices = points.map((p) => p.p);
  const median90 = round2(median(prices));
  const low90 = Math.min(...prices);
  const pctBelow = round2(((median90 - deal.price) / median90) * 100);
  const savings = round2(median90 - deal.price);
  const atLow = deal.price <= low90;
  const score = Math.max(
    5,
    Math.min(100, Math.round(50 + pctBelow * 2 + (atLow ? 15 : 0))),
  );
  const verdict =
    atLow || pctBelow >= 10 ? "Real deal" : pctBelow <= 0 ? "Fake discount" : "Meh";
  return { median90, low90, pctBelow, savings, score, verdict, atLow, points: points.length };
}

// Score every deal and sort best first (score, then real savings in dollars).
export function scoreAll(deals) {
  return deals
    .map((deal) => ({ deal, ...scoreDeal(deal) }))
    .sort((a, b) => b.score - a.score || b.savings - a.savings);
}

export function verdictCounts(scored) {
  const counts = { "Real deal": 0, Meh: 0, "Fake discount": 0 };
  for (const s of scored) counts[s.verdict] += 1;
  return counts;
}
