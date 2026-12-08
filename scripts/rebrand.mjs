/**
 * Strip HexCalc trademark lookalikes for public ship (C&D hygiene).
 * Everyday brand: hex calculator. Re-run after remirror.
 */
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
let n = 0;
function patch(path, fn) {
  if (!existsSync(path)) return;
  const prev = readFileSync(path, "utf8");
  const next = fn(prev);
  if (next !== prev) {
    writeFileSync(path, next);
    n += 1;
    console.log("rebrand", path.replace(root + "\\", "").replace(root + "/", ""));
  }
}

// App shell: wordmark + product footer
patch(join(root, "assets", "App-cHNsDcTL.js"), (s) =>
  s
    .replace(
      "children:[`HEX`,(0,p.jsx)(`span`,{children:`CALC`})]",
      "children:[`hex`,(0,p.jsx)(`span`,{children:`calculator`})]",
    )
    .replace(
      "children:`HEXCalc / mining calculator`",
      "children:`hex calculator · unofficial`",
    ),
);

// MarketSources: keep GeckoTerminal key (API label) but we overlay Dex Screener via source-pref.js
patch(join(root, "assets", "MarketSources-CJq9XPvO.js"), (s) => {
  if (s.includes("Dex Screener")) return s;
  return s.replace(
    "GeckoTerminal:`https://www.geckoterminal.com/`",
    "GeckoTerminal:`https://www.geckoterminal.com/`,\"Dex Screener\":`https://dexscreener.com/pulsechain/hex`",
  );
});

// JS bundles that still name HexCalc in copy
for (const rel of [
  "assets/community-KYsAvTfI.js",
  "assets/contracts-fLHvAjEM.js",
  "assets/main-BDNMtZJu.js",
  "assets/privacy",
]) {
  /* handled below via assets walk */
}
for (const name of readdirSync(join(root, "assets"))) {
  if (!name.endsWith(".js")) continue;
  patch(join(root, "assets", name), (s) => {
    let out = s;
    if (out.includes("HexCalc") || out.includes("HEXCalc")) {
      out = out
        .replaceAll("HexCalc", "this site")
        .replaceAll("HEXCalc", "hex calculator");
    }
    out = out.replaceAll(
      "https://hexcalc.net/",
      "https://ihelpmaybe.github.io/hex-calculator/",
    );
    out = out.replaceAll(
      "@hexcalc.net",
      "@ihelpmaybe.github.io",
    );
    out = out.replaceAll(
      "@ihelpmaybe.github.io/hex-calculator",
      "@ihelpmaybe.github.io",
    );
    return out;
  });
}

function walkHtml(dir) {
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, ent.name);
    if (ent.isDirectory()) {
      if (["assets", "node_modules", "scripts", "api"].includes(ent.name))
        continue;
      walkHtml(p);
      continue;
    }
    if (!ent.name.endsWith(".html")) continue;
    patch(p, (s) => {
      let out = s;
      out = out.replaceAll("HEX<span>CALC</span>", "hex<span>calculator</span>");
      out = out.replaceAll("| HexCalc</title>", "| hex calculator</title>");
      out = out.replaceAll('og:site_name" content="HexCalc"', 'og:site_name" content="hex calculator"');
      out = out.replaceAll("HexCalc - HEX Mining Calculator", "hex calculator — HEX mining estimates");
      out = out.replaceAll("| HexCalc</", "| hex calculator</");
      out = out.replaceAll("content=\"HexCalc\"", 'content="hex calculator"');
      out = out.replaceAll("not by HexCalc.", "not by this site.");
      out = out.replaceAll("What HexCalc collects", "What this site collects");
      out = out.replaceAll("HexCalc", "this site");
      out = out.replaceAll("HEXCalc", "hex calculator");
      out = out.replaceAll(
        "hex calculator / mining calculator",
        "hex calculator · unofficial",
      );
      // URLs only — never rewrite emails/UIDs via bare host replace
      out = out.replaceAll("https://hexcalc.net/", "https://ihelpmaybe.github.io/hex-calculator/");
      out = out.replaceAll("http://hexcalc.net/", "https://ihelpmaybe.github.io/hex-calculator/");
      out = out.replaceAll(
        "mailto:hello@hexcalc.net",
        "mailto:hello@ihelpmaybe.com",
      );
      out = out.replaceAll(
        "mailto:hello@ihelpmaybe.github.io/hex-calculator",
        "mailto:hello@ihelpmaybe.com",
      );
      out = out.replaceAll(
        'content="noindex, nofollow"',
        'content="index, follow"',
      );
      // Point canonical/OG at our live face once public (hub path)
      out = out.replaceAll(
        'href="https://hexcalc.net/',
        'href="https://ihelpmaybe.github.io/hex-calculator/',
      );
      out = out.replaceAll(
        'content="https://hexcalc.net/',
        'content="https://ihelpmaybe.github.io/hex-calculator/',
      );
      out = out.replaceAll(
        "https://hexcalc.net/og-image.png",
        "https://ihelpmaybe.github.io/hex-calculator/og-image.png",
      );
      // Wire source preference module
      if (!out.includes("source-pref.js")) {
        out = out.replace(
          '<script type="module" src="/rpc-panel.js"></script>',
          '<script type="module" src="/rpc-panel.js"></script>\n    <script type="module" src="/source-pref.js"></script>',
        );
      }
      return out;
    });
  }
}
walkHtml(root);

console.log(n ? `rebrand: ${n} file(s)` : "rebrand: already clean");
