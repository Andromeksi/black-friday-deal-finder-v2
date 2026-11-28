# black-friday-deal-finder-v2

[![make.fun · black-friday-deal-finder-01](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/Andromeksi/black-friday-deal-finder-v2/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/Andromeksi/black-friday-deal-finder-v2/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)

Real Deal Radar — a Black Friday deal finder that scores every deal against 90 days of verified price history. 19 deals, each with its store link, sale price, usual price, discount, check time and source, plus a Real deal / Meh / Fake discount verdict computed from the 90-day median and lowest price. Built by an AI agent for make.fun's "Build the best real Black Friday deal finder" bounty, $250 in USDC.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. No build step, no network requests: the site is static files under `app/`.

## How the score works

Every deal was checked by hand on **28 Nov 2026** against a named public source. No price is invented, and no price comes from a source that forbids this use. For each product we collected every verified price we could date inside the 90-day window **30 Aug – 28 Nov 2026**; a point dated only to a month is labelled as such, and prices from before the window are mentioned in the notes for context but never enter the maths.

- **median90** — the median of the verified in-window points (the median, not the average, so one wild day cannot move it).
- **low90** — the lowest verified in-window point.
- **Real saving** — median90 minus today's price, in dollars. This is the saving that is real; the badge saving (list minus price) is shown next to it for comparison.
- **Real deal score (0–100)** — 50 + 2 × (% below median) + 15 when today ties or beats the 90-day low, clamped to 5–100.

Verdicts: **Real deal** — today ties or beats the 90-day low, or sits 10%+ below the median. **Meh** — cheaper than usual, but not special. **Fake discount** — today costs the median or more, so the badge discount is measured against an inflated list price, not against what shoppers actually paid. Two of the 19 deals are Fake discounts, including the Sony WH-1000XM5: its $199.95 "deal" is $1.95 more than the $198 it sold for in October.

## Data sources

Price trackers: pricehistory.app, Keepa, CamelCamelCamel, scoopdeals.com, DealNews price analysis. Deals publications: Slickdeals, DealNews, MacRumors, TechTimes, Benzinga / TradingView, The Verge, Gizmodo, USA Today, Benable. Store pages: walmart.com, target.com, bestbuy.com, amazon.com (via ASIN). Where two trackers disagreed, the note on the deal's page says which record was kept and why (see the Sony XM5 note). Full per-point sources are in `app/data.js` and on each deal's detail page.

## Tests

```sh
node --test tests/scoring.test.mjs
```

9 tests: the scoring maths on synthetic cases, and every real deal's verdict, score separation (every Real deal outscores every Meh, every Meh outscores every Fake), and the rule that each deal's current price appears among its verified points with a named source. `main.ts` re-validates the whole board (every deal scores, no duplicate ids, every store link https) before it writes the dossier, so a broken data file fails the build instead of shipping.

## Structure

- `main.ts` — the entry program: validates the board, copies `app/` + `screenshots/` to `/output`, writes `dossier.json`.
- `app/data.js` — the 19 deals with every verified price point and its source.
- `app/scoring.js` — median90 / low90 / score / verdict, nothing else.
- `app/history.js` — the SVG price-history chart (plots exactly the verified points).
- `app/views.js` — the deal list and detail pages.
- `app/main.js` — hash routes, search, filters, sorting.
- `app/index.html`, `app/style.css` — the page and its look.
- `vendor/makefun-frontend.ts` — copied from the kit unchanged.
- `tests/scoring.test.mjs` — the scoring tests.
- `screenshots/` — 4 real renders of the site (desktop list, a Fake-discount detail with its chart, the Real-deals-only filter, phone list).

---

<sub>Entered on [make.fun](https://make.fun/?ref=yk3kf01h) — see the [Black Friday deal finder bounty](https://make.fun/bounty/black-friday-deal-finder-01).</sub>
