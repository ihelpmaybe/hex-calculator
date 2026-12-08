/**
 * Remove public Pages face + Clones tile (keep private repo as source of truth).
 */
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const hub = join(import.meta.dirname, "..", "..", "ihelpmaybe.github.io");
const dest = join(hub, "hex-calculator");
const index = join(hub, "index.html");

if (existsSync(dest)) {
  rmSync(dest, { recursive: true, force: true });
  console.log("removed", dest);
}

let html = readFileSync(index, "utf8");
const re =
  /<article class="hub-slot video-slot"><div class="hub-card video-frame"><a class="hub-card-main" href="https:\/\/ihelpmaybe\.github\.io\/hex-calculator\/"[\s\S]*?<\/article>/;
if (re.test(html)) {
  html = html.replace(re, "");
  writeFileSync(index, html);
  console.log("removed hub Clones card");
} else {
  console.log("hub Clones card not found (ok)");
}
