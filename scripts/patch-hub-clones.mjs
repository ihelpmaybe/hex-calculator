/**
 * Insert hex calculator into hub Clones.
 * Must patch ALL of:
 * 1) index.html visible #clones rail
 * 2) index.html inline self.__next_f flight (what React hydrates)
 * 3) RSC text mirrors (index.txt / __next.*)
 * 4) hub-nav.json (+ kit/)
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const HUB = join(import.meta.dirname, "..", "..", "ihelpmaybe.github.io");

const ITEM = {
  id: "hex-calculator",
  name: "hex calculator",
  desc: "Unofficial open-source HEX mining calculator — custom RPC, not affiliated with HexCalc",
  href: "https://ihelpmaybe.github.io/hex-calculator/",
  icon: "/hub-icons/hex-calculator.svg",
  credit: {
    label: "Inspired by hexcalc.net (independent face)",
    href: "https://hexcalc.net/",
  },
  links: [
    {
      kind: "live",
      label: "Live",
      href: "https://ihelpmaybe.github.io/hex-calculator/",
    },
    {
      kind: "github",
      label: "GitHub",
      href: "https://github.com/ihelpmaybe/hex-calculator",
    },
  ],
};

const ITEM_JSON = JSON.stringify(ITEM);
const ITEM_ESC = ITEM_JSON.replace(/\\/g, "\\\\").replace(/"/g, '\\"');

const RSC_NEEDLE =
  '"id":"clones","eyebrow":"Open clones","heading":"Clones","lede":"Featured boards on public data — Browse for every clone.","items":[';
const FLIGHT_NEEDLE = RSC_NEEDLE.replace(/"/g, '\\"');

const CARD_HTML = `<article class="hub-slot video-slot"><div class="hub-card video-frame"><a class="hub-card-main" href="https://ihelpmaybe.github.io/hex-calculator/" rel="noopener"><span class="hub-card-head"><img class="hub-card-icon" src="/hub-icons/hex-calculator.svg" alt="" width="28" height="28"/><span class="hub-card-name">hex calculator</span></span><span class="hub-card-desc">Unofficial open-source HEX mining calculator — custom RPC, not affiliated with HexCalc</span></a><a class="hub-card-credit" href="https://hexcalc.net/" rel="noopener" target="_blank">Inspired by hexcalc.net (independent face)</a><p class="hub-card-links"><a class="hub-opt hub-opt--live" href="https://ihelpmaybe.github.io/hex-calculator/" rel="noopener">Live</a><a class="hub-opt hub-opt--github" href="https://github.com/ihelpmaybe/hex-calculator" rel="noopener">GitHub</a></p></div></article>`;

function patchHtmlBody() {
  const hubIndex = join(HUB, "index.html");
  let html = readFileSync(hubIndex, "utf8");
  const clonesAt = html.indexOf('id="clones"');
  if (clonesAt < 0) throw new Error("hub clones section not found");
  if (!html.slice(clonesAt).includes('hub-card-name">hex calculator')) {
    const needle = '<div class="video-track hub-track">';
    const i = html.indexOf(needle, clonesAt);
    if (i < 0) throw new Error("hub clones rail not found under #clones");
    html = html.slice(0, i + needle.length) + CARD_HTML + html.slice(i + needle.length);
  }
  if (!html.includes('href="/hub-icons/hex-calculator.svg"')) {
    html = html.replace(
      '<link rel="preload" as="image" href="/hub-icons/bake-hex-today.svg"/>',
      '<link rel="preload" as="image" href="/hub-icons/hex-calculator.svg"/><link rel="preload" as="image" href="/hub-icons/bake-hex-today.svg"/>',
    );
  }
  // Inline Next flight — this is what survives hydration
  if (!html.includes('\\"id\\":\\"hex-calculator\\"')) {
    if (!html.includes(FLIGHT_NEEDLE)) {
      throw new Error("hub __next_f clones needle missing");
    }
    html = html.replace(FLIGHT_NEEDLE, FLIGHT_NEEDLE + ITEM_ESC + ",");
    console.log("hub flight: patched __next_f clones items");
  } else {
    console.log("hub flight: already has hex-calculator");
  }
  writeFileSync(hubIndex, html);
  console.log("hub html: body + flight ok");
}

function patchRsc(name) {
  const p = join(HUB, name);
  if (!existsSync(p)) {
    console.log(`hub rsc skip missing: ${name}`);
    return;
  }
  let t = readFileSync(p, "utf8");
  if (t.includes('"id":"hex-calculator"')) {
    console.log(`hub rsc: ${name} already has hex-calculator`);
    return;
  }
  if (!t.includes(RSC_NEEDLE)) {
    console.error(`hub rsc: needle missing in ${name}`);
    process.exit(1);
  }
  t = t.replace(RSC_NEEDLE, RSC_NEEDLE + ITEM_JSON + ",");
  writeFileSync(p, t);
  console.log(`hub rsc: patched ${name}`);
}

function patchHubNav(rel) {
  const p = join(HUB, rel);
  if (!existsSync(p)) return;
  const nav = JSON.parse(readFileSync(p, "utf8"));
  const clones = (nav.sections || []).find((s) => s.id === "clones");
  if (!clones || !Array.isArray(clones.tiles)) return;
  if (clones.tiles.some((t) => t.id === "hex-calculator")) {
    console.log(`hub-nav ${rel}: already has`);
    return;
  }
  clones.tiles.unshift({
    id: ITEM.id,
    visitSlug: "hex-calculator",
    paths: ["/hex-calculator/"],
    name: ITEM.name,
    desc: ITEM.desc,
    href: ITEM.href,
    icon: ITEM.icon,
    links: ITEM.links,
  });
  writeFileSync(p, JSON.stringify(nav, null, 2) + "\n");
  console.log(`hub-nav: prepended in ${rel}`);
}

patchHtmlBody();
for (const f of ["index.txt", "__next._full.txt", "__next.__PAGE__.txt"]) {
  patchRsc(f);
}
patchHubNav("hub-nav.json");
patchHubNav(join("kit", "hub-nav.json"));
