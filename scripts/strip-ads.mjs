/**
 * Remove Ledger/Trezor promo ads from the local mirror.
 * Re-run after remirroring upstream assets.
 */
import {
  readdirSync,
  readFileSync,
  writeFileSync,
  existsSync,
  unlinkSync,
} from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
let changed = 0;

function writeIfDiff(path, next) {
  const prev = readFileSync(path, "utf8");
  if (prev === next) return;
  writeFileSync(path, next);
  changed += 1;
  console.log("patched", path.replace(root + "\\", "").replace(root + "/", ""));
}

// 1) Affiliate catalog → empty (WalletBanner renders null)
const affPath = join(root, "assets", "affiliate-bnBv7Q6t.js");
if (existsSync(affPath)) {
  let s = readFileSync(affPath, "utf8");
  // Force empty affiliate list regardless of upstream URLs
  const next = s.replace(
    /var r=\[.*?\]\.filter\(e=>n\(e\.url\)\);/s,
    "var r=[];",
  );
  if (next === s && !s.includes("var r=[];")) {
    console.error("affiliate needle not found — update strip-ads.mjs");
    process.exit(1);
  }
  writeIfDiff(affPath, next);
}

// 2) HTML faces: drop promo SSR + ad A/B class + Google Analytics inject
function walkHtml(dir) {
  for (const name of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, name.name);
    if (name.isDirectory()) {
      if (name.name === "assets" || name.name === "node_modules") continue;
      walkHtml(p);
      continue;
    }
    if (!name.name.endsWith(".html")) continue;
    let s = readFileSync(p, "utf8");
    const before = s;
    s = s.replace(
      /\s*document\.documentElement\.classList\.add\(Math\.random\(\) < 0\.5 \? 'ad-ledger' : 'ad-trezor'\)\s*/g,
      "\n",
    );
    s = s.replace(
      /<aside class="promo[^"]*" aria-label="Advertisement">[\s\S]*?<\/aside>/g,
      "",
    );
    // Drop entire GA bootstrap script (even if hostname-guarded)
    s = s.replace(
      /<script>\s*\/\/ Two deliberate details\. gtag[\s\S]*?<\/script>/g,
      "",
    );
    s = s.replace(
      /window\.gtag\([^)]*\)[\s\S]*?googletagmanager\.com\/gtag\/js\?id=G-[A-Z0-9]+[\s\S]*?<\/script>/g,
      "</script>",
    );
    if (s !== before) writeIfDiff(p, s);
  }
}
walkHtml(root);

// 3) Stats heading order (H1 → H2 sections → H3 sub) — axe heading-order
const statsJs = join(root, "assets", "stats-Rs8Vdbp1.js");
if (existsSync(statsJs)) {
  let s = readFileSync(statsJs, "utf8");
  // Only once: upstream used h3 for section titles under h1
  if (s.includes("(0,p.jsx)(`h3`,{children:`Payout per T-Share")) {
    s = s.replaceAll("(0,p.jsx)(`h3`,", "(0,p.jsx)(`h2`,");
    s = s.replaceAll("(0,p.jsx)(`h4`,", "(0,p.jsx)(`h3`,");
    writeIfDiff(statsJs, s);
  }
}

// 4) Delete leftover affiliate creatives from disk
for (const name of readdirSync(root)) {
  if (/^(ledger|trezor)-.+\.(jpg|jpeg|png|webp)$/i.test(name)) {
    unlinkSync(join(root, name));
    changed += 1;
    console.log("deleted", name);
  }
}

console.log(changed ? `strip-ads: ${changed} file(s)` : "strip-ads: already clean");
