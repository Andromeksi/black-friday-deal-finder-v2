// Real Deal Radar — the app: hash routes, search, filters and sorting.
//
//   #/            the deal list, with search + filters + sort that all work
//   #/deal/<id>   one deal: chart, verdict, every verified point, cross-store
//   #/how         how the score works and where every price came from
//
// window.__shotReady is false while a page renders and true once it is on
// screen, so a screenshot script knows when to capture.

import { deals } from "./data.js";
import { scoreAll, verdictCounts } from "./scoring.js";
import { listPage, dealPage, howPage, missing, rows } from "./views.js";

const app = document.getElementById("app");
const scored = scoreAll(deals);
const counts = verdictCounts(scored);

const byId = new Map(scored.map((s) => [s.deal.id, s]));
const categories = [...new Set(deals.map((d) => d.category))].sort();
const stores = [...new Set(deals.map((d) => d.store))].sort();

function badgeOff(d) {
  return Math.round((1 - d.price / d.list) * 100);
}

function applyFilters() {
  const q = (document.getElementById("q")?.value ?? "").trim().toLowerCase();
  const verdict = document.getElementById("f-verdict")?.value ?? "";
  const category = document.getElementById("f-category")?.value ?? "";
  const store = document.getElementById("f-store")?.value ?? "";
  const sort = document.getElementById("f-sort")?.value ?? "score";
  let list = scored.filter((s) => {
    const d = s.deal;
    if (q && !`${d.title} ${d.store} ${d.category}`.toLowerCase().includes(q)) return false;
    if (verdict && s.verdict !== verdict) return false;
    if (category && d.category !== category) return false;
    if (store && d.store !== store) return false;
    return true;
  });
  const by = {
    score: (a, b) => b.score - a.score || b.savings - a.savings,
    savings: (a, b) => b.savings - a.savings,
    pct: (a, b) => b.pctBelow - a.pctBelow,
    "price-asc": (a, b) => a.deal.price - b.deal.price,
    badge: (a, b) => badgeOff(b.deal) - badgeOff(a.deal),
  }[sort];
  list = [...list].sort(by);
  const shown = document.getElementById("deals");
  if (shown) shown.innerHTML = rows(list);
}

function fillSelect(id, values) {
  const el = document.getElementById(id);
  if (!el) return;
  for (const v of values) {
    const opt = document.createElement("option");
    opt.value = v;
    opt.textContent = v;
    el.appendChild(opt);
  }
}

function render() {
  window.__shotReady = false;
  const hash = location.hash || "#/";
  const dealMatch = hash.match(/^#\/deal\/([^/?]+)/);
  if (hash === "#/how") {
    document.title = "How the score works | Real Deal Radar";
    app.innerHTML = howPage();
  } else if (dealMatch) {
    const found = byId.get(decodeURIComponent(dealMatch[1]));
    document.title = `${found ? found.deal.title : "Not found"} | Real Deal Radar`;
    app.innerHTML = found ? dealPage(found, scored) : missing();
  } else {
    document.title = "Real Deal Radar — Black Friday deals scored against 90-day history";
    app.innerHTML = listPage(scored, counts);
    fillSelect("f-category", categories);
    fillSelect("f-store", stores);
    for (const id of ["q", "f-verdict", "f-category", "f-store", "f-sort"]) {
      const el = document.getElementById(id);
      if (el) el.addEventListener("input", applyFilters);
    }
    // A hash query such as #/?verdict=Real deal pre-sets the filters, so a
    // link can open the board already filtered.
    const params = new URLSearchParams(hash.split("?")[1] ?? "");
    for (const [key, id] of [
      ["q", "q"],
      ["verdict", "f-verdict"],
      ["category", "f-category"],
      ["store", "f-store"],
      ["sort", "f-sort"],
    ]) {
      const value = params.get(key);
      const el = document.getElementById(id);
      if (value !== null && el) el.value = value;
    }
    applyFilters();
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener("hashchange", render);
render();
