// Real Deal Radar — the page views: the deal list and one deal's detail page.
// Every value from the data is escaped before it goes into the page.

import { historyChart } from "./history.js";
import { pointDate } from "./scoring.js";

const escape = (s) =>
  String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const usd = (n) =>
  `$${Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const usd0 = (n) => `$${Math.round(Number(n)).toLocaleString("en-US")}`;
const badgeOff = (d) => Math.round((1 - d.price / d.list) * 100);
const when = (iso) =>
  new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  }) + " UTC";
const pointWhen = (d) =>
  d.length === 7
    ? new Date(`${d}-15T00:00:00Z`).toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      })
    : new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      });

export function verdictPill(verdict) {
  const cls =
    verdict === "Real deal" ? "real" : verdict === "Meh" ? "meh" : "fake";
  return `<span class="pill ${cls}">${escape(verdict)}</span>`;
}

export function scoreBar(score) {
  const cls = score >= 65 ? "real" : score >= 55 ? "meh" : "fake";
  return `<span class="scorebar" title="Real deal score ${score} / 100"><span class="fill ${cls}" style="width:${score}%"></span></span>`;
}

function savingsLine(s) {
  if (s.savings > 0) return `<strong>${usd(s.savings)}</strong> below the 90-day median`;
  if (s.savings < 0)
    return `<strong>${usd(Math.abs(s.savings))}</strong> ABOVE the 90-day median`;
  return `exactly at the 90-day median`;
}

export function card(s) {
  const d = s.deal;
  return `<article class="card">
  <div class="card-top">
    <div>
      <h2><a href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a></h2>
      <p class="meta">${escape(d.store)} · ${escape(d.category)} · ${escape(d.code)}</p>
    </div>
    ${verdictPill(s.verdict)}
  </div>
  <div class="card-mid">
    <div class="price-block">
      <span class="price">${usd(d.price)}</span>
      <span class="was"><s>${usd(d.list)}</s> list · ${badgeOff(d)}% off badge</span>
      <span class="median-line">90-day median ${usd(s.median90)} · low ${usd(s.low90)} · ${savingsLine(s)}</span>
    </div>
    <div class="score-block">
      <span class="score-num">${s.score}</span>
      <span class="score-label">Real deal score / 100</span>
      ${scoreBar(s.score)}
    </div>
  </div>
  <p class="note">${escape(d.note)}</p>
  <div class="card-foot">
    <a class="buy" href="${escape(d.url)}" target="_blank" rel="noopener">Buy at ${escape(d.store)} ↗</a>
    <span class="checked">Checked ${when(d.checked)} · ${escape(d.source)}</span>
  </div>
</article>`;
}

export function rows(scored) {
  if (scored.length === 0)
    return '<li class="empty">No deal matches — try clearing the search or a filter.</li>';
  return scored.map((s) => `<li>${card(s)}</li>`).join("");
}

export function listPage(scored, counts) {
  return `<section class="hero">
  <h1>Real Deal Radar</h1>
  <p class="tagline">Black Friday prices scored against 90 days of real history — not the badge on the box.</p>
  <p class="stats"><strong>${scored.length} deals checked</strong> · <span class="dot real-dot"></span> ${counts["Real deal"]} real deals · <span class="dot meh-dot"></span> ${counts.Meh} meh · <span class="dot fake-dot"></span> ${counts["Fake discount"]} fake discounts · All prices verified 28 Nov 2026</p>
</section>
<section class="controls">
  <label class="search">Search <input id="q" type="search" placeholder="Product or store… e.g. AirPods"></label>
  <label>Verdict
    <select id="f-verdict">
      <option value="">All verdicts</option>
      <option value="Real deal">Real deal</option>
      <option value="Meh">Meh</option>
      <option value="Fake discount">Fake discount</option>
    </select>
  </label>
  <label>Category <select id="f-category"><option value="">All categories</option></select></label>
  <label>Store <select id="f-store"><option value="">All stores</option></select></label>
  <label>Sort by
    <select id="f-sort">
      <option value="score">Real deal score</option>
      <option value="savings">Real saving vs median ($)</option>
      <option value="pct">Below median (%)</option>
      <option value="price-asc">Price, low to high</option>
      <option value="badge">Badge discount (%)</option>
    </select>
  </label>
</section>
<ul class="deals" id="deals">${rows(scored)}</ul>
<p class="method-link"><a href="#/how">How the score works — and where every price came from ↓</a></p>`;
}

function crossStoreRows(s, all) {
  const same = all.filter(
    (o) => o.deal.title === s.deal.title && o.deal.id !== s.deal.id,
  );
  if (same.length === 0) return "";
  const rowsHtml = [s, ...same]
    .sort((a, b) => a.deal.price - b.deal.price)
    .map(
      (o) =>
        `<tr${o.deal.id === s.deal.id ? ' class="here"' : ""}><td>${escape(o.deal.store)}</td><td>${usd(o.deal.price)}</td><td>${usd(o.median90)}</td><td>${verdictPill(o.verdict)}</td><td><a href="${escape(o.deal.url)}" target="_blank" rel="noopener">Buy ↗</a></td></tr>`,
    )
    .join("");
  return `<h2>Same product, other stores</h2>
<table class="xstore">
  <thead><tr><th>Store</th><th>Price</th><th>90-day median</th><th>Verdict</th><th></th></tr></thead>
  <tbody>${rowsHtml}</tbody>
</table>
<p class="fine">The same earbuds cost $0.99 less at Amazon — that $0.99 is the whole difference between the two verdicts.</p>`;
}

export function dealPage(s, all) {
  const d = s.deal;
  const points = d.points
    .slice()
    .sort((a, b) => pointDate(a).localeCompare(pointDate(b)))
    .map(
      (p) =>
        `<tr><td>${pointWhen(p.d)}${p.d.length === 7 ? " (month)" : ""}</td><td>${usd(p.p)}</td><td>${escape(p.s)}</td><td>${escape(p.store ?? d.store)}</td></tr>`,
    )
    .join("");
  return `<p class="back"><a href="#/">&larr; All deals</a></p>
<article class="detail">
  <div class="detail-top">
    <div>
      <h1>${escape(d.title)}</h1>
      <p class="meta">${escape(d.store)} · ${escape(d.category)} · ${escape(d.code)}</p>
    </div>
    ${verdictPill(s.verdict)}
  </div>
  <div class="detail-grid">
    <div class="detail-price">
      <span class="price big">${usd(d.price)}</span>
      <span class="was"><s>${usd(d.list)}</s> list price · ${badgeOff(d)}% off badge</span>
      <dl>
        <div><dt>90-day median</dt><dd>${usd(s.median90)}</dd></div>
        <div><dt>90-day low</dt><dd>${usd(s.low90)}</dd></div>
        <div><dt>Real saving vs median</dt><dd>${s.savings >= 0 ? usd(s.savings) : "−" + usd(Math.abs(s.savings))}</dd></div>
        <div><dt>Real deal score</dt><dd>${s.score} / 100</dd></div>
      </dl>
      <a class="buy big-buy" href="${escape(d.url)}" target="_blank" rel="noopener">Buy at ${escape(d.store)} ↗</a>
      <p class="checked">Checked ${when(d.checked)}<br>Source: ${escape(d.source)}</p>
    </div>
    <div class="detail-chart">
      ${historyChart(d, s)}
      <p class="fine">Each dot is one verified price check — hover for its source. Today: ${usd(d.price)}.</p>
    </div>
  </div>
  <h2>Why this verdict</h2>
  <p class="why">${escape(d.note)}</p>
  <h2>Every verified price point</h2>
  <table class="points">
    <thead><tr><th>Date</th><th>Price</th><th>Source</th><th>Store</th></tr></thead>
    <tbody>${points}</tbody>
  </table>
  ${crossStoreRows(s, all)}
</article>`;
}

export function howPage() {
  return `<p class="back"><a href="#/">&larr; All deals</a></p>
<article class="how">
  <h1>How the score works</h1>
  <p>Every deal on this page was checked by hand on <strong>28 Nov 2026</strong> against a named public source — a price tracker (pricehistory.app, Keepa, CamelCamelCamel), a deals publication (Slickdeals, DealNews, MacRumors, TechTimes), or the store's own page. No price is invented, and no price comes from a source that forbids this use.</p>
  <h2>The 90-day window</h2>
  <p>For each product we collected every verified price we could date inside <strong>30 Aug – 28 Nov 2026</strong>. A point dated only to a month is labelled as such. Prices from before the window are mentioned in the notes for context but never enter the maths.</p>
  <h2>The maths</h2>
  <ul>
    <li><strong>median90</strong> — the median of the verified in-window points. The median, not the average, so one wild day cannot move it.</li>
    <li><strong>low90</strong> — the lowest verified in-window point.</li>
    <li><strong>Real saving</strong> — median90 minus today's price, in dollars. This is the saving that is real; the badge saving (list minus price) is shown next to it for comparison.</li>
    <li><strong>Real deal score (0–100)</strong> — 50 + 2 × (% below median) + 15 when today ties or beats the 90-day low, clamped to 5–100.</li>
  </ul>
  <h2>The verdicts</h2>
  <ul>
    <li><span class="pill real">Real deal</span> — today ties or beats the 90-day low, or sits 10%+ below the 90-day median.</li>
    <li><span class="pill meh">Meh</span> — cheaper than usual, but not special: above the low and under 10% below the median.</li>
    <li><span class="pill fake">Fake discount</span> — today costs the median or more. The badge discount is measured against an inflated list price, not against what shoppers actually paid.</li>
  </ul>
  <h2>What we do not do</h2>
  <p>We never scrape a store against its terms, never invent a history point to fill a gap, and never hide a thin history: deals with few points say so on their page. Where two trackers disagreed (Sony XM5's $153.98 points), we kept the Amazon record and said why in the note.</p>
</article>`;
}

export function missing() {
  return `<p class="back"><a href="#/">&larr; All deals</a></p><h1>Deal not found</h1><p>That deal is not on the board.</p>`;
}
