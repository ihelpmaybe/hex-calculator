/**
 * Insert hex calculator card into hub Clones rail (index.html).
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
if (html.includes("/hex-calculator/")) {
  console.log("hub clones: hex-calculator already present");
  process.exit(0);
}

const card = `<article class="hub-slot video-slot"><div class="hub-card video-frame"><a class="hub-card-main" href="https://ihelpmaybe.github.io/hex-calculator/" rel="noopener"><span class="hub-card-head"><span class="hub-card-name">hex calculator</span></span><span class="hub-card-desc">Unofficial open-source HEX mining calculator — custom RPC, not affiliated with HexCalc</span></a><a class="hub-card-credit" href="https://hexcalc.net/" rel="noopener" target="_blank">Inspired by hexcalc.net (independent face)</a><p class="hub-card-links"><a class="hub-opt hub-opt--live" href="https://ihelpmaybe.github.io/hex-calculator/" rel="noopener">Live</a><a class="hub-opt hub-opt--github" href="https://github.com/ihelpmaybe/ihelpmaybe.github.io/tree/main/hex-calculator" rel="noopener">GitHub</a></p></div></article>`;

const needle = '<div class="video-track hub-track">';
const i = html.indexOf(needle);
if (i < 0) {
  console.error("hub clones rail not found");
  process.exit(1);
}
html = html.slice(0, i + needle.length) + card + html.slice(i + needle.length);
writeFileSync(hubIndex, html);
console.log("hub clones: inserted hex calculator card");
