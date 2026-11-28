// Real Deal Radar — the entry program (Node 22, standard library only).
//
// The site is app/, plain static files a browser opens at app/index.html
// (ES modules, CSS, no build step). Its deals live in its own files
// (app/data.js): nothing it runs, styles or shows loads over the network,
// and each deal links out to its store.
//
// This program hands it in: it validates every deal (each one must score
// from verified in-window points, carry a verdict, and link out over https),
// copies app/ and screenshots/ from beside this file to /output, and writes
// /output/dossier.json, the summary the grading reads (screenshots, the first
// load's files and bytes, and the source), with the vendored make.fun
// library. Leave vendor/makefun-frontend.ts as it is: the scorer requires
// dossier.json to be byte for byte what its own copy writes.
//
// Run it locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the site:   node serve.ts, then open http://localhost:8080
// Test the scoring: node --test tests/scoring.test.mjs

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";
import { deals } from "./app/data.js";
import { scoreAll, verdictCounts } from "./app/scoring.js";

// Validate the deal board before anything ships: a broken deal file must
// fail the run here, never silently reach grading.
const scored = scoreAll(deals);
if (scored.length !== deals.length) throw new Error("scored fewer deals than data holds");
const ids = new Set(deals.map((d) => d.id));
if (ids.size !== deals.length) throw new Error("duplicate deal id");
for (const d of deals) {
  if (!d.url.startsWith("https://")) throw new Error(`${d.id}: store link must be https`);
  if (!d.title || !d.store || !d.source || !d.note) throw new Error(`${d.id}: missing field`);
}
const counts = verdictCounts(scored);
console.log(
  `Real Deal Radar: ${scored.length} deals — ${counts["Real deal"]} Real deal, ${counts.Meh} Meh, ${counts["Fake discount"]} Fake discount`,
);

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(out, { recursive: true });
cpSync(join(here, "app"), join(out, "app"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots")))
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes
// the bytes; the others refuse an entry the scorer would refuse (more than
// 4 screenshots or one over 256 KiB; more than 993 files and directories
// in app/ or 16 MiB of app files).
writeFileSync(
  join(out, "dossier.json"),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);
console.log(`wrote ${out}/dossier.json`);
