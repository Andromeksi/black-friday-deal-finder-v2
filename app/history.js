// Real Deal Radar — the price-history chart.
//
// One inline SVG per deal detail page. It plots exactly the deal's verified
// in-window points (see data.js) — nothing smoothed, nothing invented —
// against a dashed line for the 90-day median and a marker for today's price.
// Month-precision points ("2026-11") are plotted mid-month and labelled
// with the month only.

import { inWindow, pointDate } from "./scoring.js";

const W = 640;
const H = 260;
const PAD = { l: 56, r: 14, t: 16, b: 34 };

function dateMs(d) {
  return new Date(`${d}T00:00:00Z`).getTime();
}

function niceMoney(n) {
  return `$${Math.round(n).toLocaleString("en-US")}`;
}

function shortDate(d) {
  if (d.length === 7) {
    return new Date(`${d}-15T00:00:00Z`).toLocaleDateString("en-US", {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  }
  return new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function historyChart(deal, scored) {
  const points = deal.points.filter(inWindow).map((p) => ({
    ...p,
    date: pointDate(p),
    ms: dateMs(pointDate(p)),
  }));
  const allPrices = [...points.map((p) => p.p), deal.price];
  const lo = Math.min(...allPrices);
  const hi = Math.max(...allPrices);
  const span = Math.max(hi - lo, 1);
  const minMs = Math.min(...points.map((p) => p.ms));
  const maxMs = Math.max(...points.map((p) => p.ms));
  const msSpan = Math.max(maxMs - minMs, 86400000);

  const x = (ms) => PAD.l + ((ms - minMs) / msSpan) * (W - PAD.l - PAD.r);
  const y = (p) => PAD.t + (1 - (p - lo + span * 0.08) / (span * 1.16)) * (H - PAD.t - PAD.b);

  const line = points
    .slice()
    .sort((a, b) => a.ms - b.ms)
    .map((p, i) => `${i === 0 ? "M" : "L"}${x(p.ms).toFixed(1)},${y(p.p).toFixed(1)}`)
    .join(" ");

  const dots = points
    .map(
      (p) => `<circle cx="${x(p.ms).toFixed(1)}" cy="${y(p.p).toFixed(1)}" r="5" fill="#f5c518" stroke="#111827" stroke-width="1.5">
        <title>${shortDate(p.d)}: ${niceMoney(p.p)} — ${p.s}${p.store ? ` (${p.store})` : ""}</title>
      </circle>`,
    )
    .join("\n      ");

  const sorted = points.slice().sort((a, b) => a.ms - b.ms);

  // Labels are thinned so neighbours never collide: a price or date label is
  // shown only when it sits at least 44px from the previous shown label of
  // the same kind (the last point is always labelled).
  let lastPriceX = -Infinity;
  let lastDateX = -Infinity;
  const labels = sorted
    .map((p, i) => {
      const px = x(p.ms);
      const isLast = i === sorted.length - 1;
      const showPrice = isLast || px - lastPriceX >= 44;
      const showDate = isLast || px - lastDateX >= 44;
      if (showPrice) lastPriceX = px;
      if (showDate) lastDateX = px;
      // Edge labels anchor inward so they are never clipped by the frame.
      const anchor = px < 34 ? `x="6" text-anchor="start"` : px > W - 34 ? `x="${W - 6}" text-anchor="end"` : `x="${px.toFixed(1)}" text-anchor="middle"`;
      return `${showPrice ? `<text x="${px.toFixed(1)}" y="${(y(p.p) - 11).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="700" fill="#e5e7eb">${niceMoney(p.p)}</text>` : ""}
      ${showDate ? `<text ${anchor} y="${H - 10}" font-size="11" fill="#9ca3af">${shortDate(p.d)}</text>` : ""}`;
    })
    .join("\n      ");

  const medianY = y(scored.median90);
  const lowY = y(scored.low90);

  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Price history chart for ${deal.title}" class="chart">
    <rect x="0" y="0" width="${W}" height="${H}" fill="#0f172a" rx="12"/>
    <line x1="${PAD.l}" y1="${medianY.toFixed(1)}" x2="${W - PAD.r}" y2="${medianY.toFixed(1)}" stroke="#34d399" stroke-width="1.5" stroke-dasharray="6 5"/>
    <text x="${PAD.l + 4}" y="${(medianY - 6).toFixed(1)}" font-size="12" font-weight="700" fill="#34d399">90-day median ${niceMoney(scored.median90)}</text>
    <line x1="${PAD.l}" y1="${lowY.toFixed(1)}" x2="${W - PAD.r}" y2="${lowY.toFixed(1)}" stroke="#f87171" stroke-width="1" stroke-dasharray="2 4" opacity="0.7"/>
    <text x="${PAD.l + 4}" y="${(lowY + 15).toFixed(1)}" font-size="11" fill="#f87171">90-day low ${niceMoney(scored.low90)}</text>
    <path d="${line}" fill="none" stroke="#f5c518" stroke-width="2.5" stroke-linejoin="round"/>
    ${dots}
    ${labels}
  </svg>`;
}
