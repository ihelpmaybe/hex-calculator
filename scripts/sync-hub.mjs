/**
 * Sync local hex-calculator → ihelpmaybe.github.io/hex-calculator/
 * Rewrites root-absolute paths for Pages subdirectory + mounts hub footer/visits.
 */
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative } from "node:path";

const SRC = join(import.meta.dirname, "..");
const HUB = join(SRC, "..", "ihelpmaybe.github.io");
const DEST = join(HUB, "hex-calculator");
const PREFIX = "/hex-calculator";

const SKIP = new Set([
  "scripts",
  "node_modules",
  ".git",
  "rpc.local.json",
  "package.json", // optional — keep for open source? include it
]);

function walk(dir, out = []) {
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(ent.name)) continue;
    if (ent.name.startsWith("_")) continue;
    const p = join(dir, ent.name);
    if (ent.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

function rewriteRootAbs(text) {
  let s = text;
  // Avoid double-prefix
  s = s.replaceAll(`${PREFIX}/hex-calculator/`, `${PREFIX}/`);
  // HTML attrs
  s = s.replace(/(href|src)=["']\/(?!\/)/g, `$1="${PREFIX}/`);
  // JSON-LD / meta already use full github.io URLs from rebrand — leave
  // fetch("/api…") and "/rpc…"
  s = s.replaceAll('"/api/', `"${PREFIX}/api/`);
  s = s.replaceAll("`/api/", `\`${PREFIX}/api/`);
  // Prefer .json on Pages (no PHP runtime)
  s = s.replaceAll(`${PREFIX}/api/market.php`, `${PREFIX}/api/market.json`);
  s = s.replaceAll(`${PREFIX}/api/stats.php`, `${PREFIX}/api/stats.json`);
  s = s.replaceAll(
    `${PREFIX}/api/liquidity.php`,
    `${PREFIX}/api/liquidity.json`,
  );
  s = s.replaceAll("/api/market.php", `${PREFIX}/api/market.json`);
  s = s.replaceAll("/api/stats.php", `${PREFIX}/api/stats.json`);
  s = s.replaceAll("/api/liquidity.php", `${PREFIX}/api/liquidity.json`);
  s = s.replaceAll("`/api/market.php`", `\`${PREFIX}/api/market.json\``);
  s = s.replaceAll("`/api/stats.php`", `\`${PREFIX}/api/stats.json\``);
  s = s.replaceAll(
    "`/api/liquidity.php`",
    `\`${PREFIX}/api/liquidity.json\``,
  );
  s = s.replaceAll('"/rpc.', `"${PREFIX}/rpc.`);
  s = s.replaceAll("`/rpc.", `\`${PREFIX}/rpc.`);
  s = s.replaceAll('"/rpc-', `"${PREFIX}/rpc-`);
  s = s.replaceAll("`/rpc-", `\`${PREFIX}/rpc-`);
  s = s.replaceAll('"/css/', `"${PREFIX}/css/`);
  s = s.replaceAll('"/assets/', `"${PREFIX}/assets/`);
  s = s.replaceAll('"/flags/', `"${PREFIX}/flags/`);
  s = s.replaceAll('"/favicon', `"${PREFIX}/favicon`);
  s = s.replaceAll("`/assets/", `\`${PREFIX}/assets/`);
  s = s.replaceAll("`/flags/", `\`${PREFIX}/flags/`);
  s = s.replaceAll('"/source-pref.js"', `"${PREFIX}/source-pref.js"`);
  // modulepreload / crossorigin src already caught by src=
  return s;
}

const FOOTER = `
    <div id="ihmb-footer" data-ihmb-site="hex-calculator"></div>
    <link rel="stylesheet" href="https://ihelpmaybe.github.io/footer.css?v=8" />
    <script src="https://ihelpmaybe.github.io/footer.js?v=8" defer></script>
    <script src="https://ihelpmaybe.github.io/js/visits-config.js" defer></script>
    <script
      src="https://ihelpmaybe.github.io/js/visit-pixel.js"
      data-site="hex-calculator"
      defer
    ></script>
`;

if (!existsSync(HUB)) {
  console.error("hub missing:", HUB);
  process.exit(1);
}

if (existsSync(DEST)) rmSync(DEST, { recursive: true, force: true });
mkdirSync(DEST, { recursive: true });

// copy tree except SKIP dirs
function copyTree(from, to) {
  mkdirSync(to, { recursive: true });
  for (const ent of readdirSync(from, { withFileTypes: true })) {
    if (SKIP.has(ent.name)) continue;
    if (ent.name.startsWith("_")) continue;
    const a = join(from, ent.name);
    const b = join(to, ent.name);
    if (ent.isDirectory()) copyTree(a, b);
    else cpSync(a, b);
  }
}
copyTree(SRC, DEST);
// keep open-source license + package.json on the live face
for (const keep of ["LICENSE", "package.json", "README.md", "SECURITY.md"]) {
  const a = join(SRC, keep);
  if (existsSync(a)) cpSync(a, join(DEST, keep));
}

// GitHub Pages is static — expose API JSON without .php
const apiDir = join(DEST, "api");
if (existsSync(apiDir)) {
  for (const name of readdirSync(apiDir)) {
    if (!name.endsWith(".php")) continue;
    const php = join(apiDir, name);
    const json = join(apiDir, name.replace(/\.php$/i, ".json"));
    cpSync(php, json);
  }
}

let n = 0;
for (const file of walk(DEST)) {
  if (!/\.(html|js|css|json|xml|txt|md)$/i.test(file)) continue;
  if (file.endsWith("rpc.json")) continue; // keep empty arrays pure
  let s = readFileSync(file, "utf8");
  const before = s;
  s = rewriteRootAbs(s);
  if (file.endsWith(".html")) {
    if (!s.includes('data-ihmb-site="hex-calculator"')) {
      if (s.includes("</body>")) {
        s = s.replace("</body>", `${FOOTER}\n</body>`);
      } else {
        s += FOOTER;
      }
    }
  }
  if (s !== before) {
    writeFileSync(file, s);
    n += 1;
  }
}

console.log(`sync-hub: ${DEST} (${n} rewritten)`);
