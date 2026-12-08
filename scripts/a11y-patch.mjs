import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const css = `/* Local a11y overrides on mirrored face */
.chain-toggle button.selected b{opacity:1;color:#fff}
.bar[role="img"]{display:block}
`;
writeFileSync(join(root, "css", "a11y-overrides.css"), css);

function patchHtml(file) {
  let s = readFileSync(file, "utf8");
  let changed = false;
  if (!s.includes("a11y-overrides.css")) {
    if (s.includes("</head>")) {
      s = s.replace(
        "</head>",
        `    <link rel="stylesheet" href="/css/a11y-overrides.css" />\n</head>`,
      );
      changed = true;
    }
  }
  if (s.includes('class="bar"') && s.includes("aria-label") && !s.includes('role="img"')) {
    s = s.replace(
      /class="bar"([^>]*)aria-label="([^"]*)"/,
      'class="bar" role="img"$1aria-label="$2"',
    );
    // also order aria-label first
    s = s.replace(
      /aria-label="([^"]*)"([^>]*)class="bar"/,
      'class="bar" role="img" aria-label="$1"$2',
    );
    changed = true;
  }
  // common SSR form: class="bar" aria-label="..."
  s = s.replace(
    /<div class="bar" aria-label="/g,
    '<div class="bar" role="img" aria-label="',
  );
  if (changed || s.includes('role="img"')) writeFileSync(file, s);
  console.log("patched", file);
}

const pages = [
  "index.html",
  "contracts/index.html",
  "stats/index.html",
  "liquidity/index.html",
  "community/index.html",
  "privacy/index.html",
];
for (const rel of pages) patchHtml(join(root, rel));
