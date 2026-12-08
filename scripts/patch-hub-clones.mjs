/**
 * Insert hex calculator card into hub Clones rail (index.html).
 * Must target #clones — first video-track is Tools (#work), not Clones.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const hubIndex = join(
  import.meta.dirname,
  "..",
  "..",
  "ihelpmaybe.github.io",
  "index.html",
);
let html = readFileSync(hubIndex, "utf8");

const clonesAt = html.indexOf('id="clones"');
if (clonesAt < 0) {
  console.error("hub clones section not found");
  process.exit(1);
}

const alreadyInClones = html
  .slice(clonesAt)
  .includes('hub-card-name">hex calculator');
if (alreadyInClones) {
  console.log("hub clones: hex-calculator already present");
  process.exit(0);
}

const card = `<article class="hub-slot video-slot"><div class="hub-card video-frame"><a class="hub-card-main" href="https://ihelpmaybe.github.io/hex-calculator/" rel="noopener"><span class="hub-card-head"><img class="hub-card-icon" src="/hub-icons/hex-calculator.svg" alt="" width="28" height="28"/><span class="hub-card-name">hex calculator</span></span><span class="hub-card-desc">Unofficial open-source HEX mining calculator — custom RPC, not affiliated with HexCalc</span></a><a class="hub-card-credit" href="https://hexcalc.net/" rel="noopener" target="_blank">Inspired by hexcalc.net (independent face)</a><p class="hub-card-links"><a class="hub-opt hub-opt--live" href="https://ihelpmaybe.github.io/hex-calculator/" rel="noopener">Live</a><a class="hub-opt hub-opt--github" href="https://github.com/ihelpmaybe/hex-calculator" rel="noopener">GitHub</a></p></div></article>`;

const needle = '<div class="video-track hub-track">';
const i = html.indexOf(needle, clonesAt);
if (i < 0) {
  console.error("hub clones rail not found under #clones");
  process.exit(1);
}
html = html.slice(0, i + needle.length) + card + html.slice(i + needle.length);

// Preload icon like sibling clone faces
if (!html.includes('href="/hub-icons/hex-calculator.svg"')) {
  html = html.replace(
    '<link rel="preload" as="image" href="/hub-icons/bake-hex-today.svg"/>',
    '<link rel="preload" as="image" href="/hub-icons/hex-calculator.svg"/><link rel="preload" as="image" href="/hub-icons/bake-hex-today.svg"/>',
  );
}

writeFileSync(hubIndex, html);
console.log("hub clones: inserted hex calculator card into #clones");
