/**
 * End-to-end bake-off: local mirror vs hexcalc.net + desk custom Lite RPC.
 * Does not write personal RPC into shipped files.
 */
import { createRequire } from "node:module";
import http from "node:http";
import https from "node:https";

const require = createRequire(import.meta.url);
const { chromium } = require("../../tools/agent-stack/node_modules/playwright");

const get = (u) =>
  new Promise((res, rej) => {
    const lib = u.startsWith("https") ? https : http;
    const req = lib.get(u, { timeout: 25000 }, (r) => {
      let d = "";
      r.on("data", (c) => (d += c));
      r.on("end", () =>
        res({ status: r.statusCode, body: d, headers: r.headers }),
      );
    });
    req.on("error", rej);
    req.on("timeout", () => {
      req.destroy();
      rej(new Error("timeout " + u));
    });
  });

function sniff(html) {
  return {
    title: (html.match(/<title>([^<]+)/i) || [, ""])[1].trim(),
    darkInline: /background:#111416/i.test(html),
    hasGA: /googletagmanager|google-analytics|gtag\(/i.test(html),
    nav: ["Calculator", "Your contracts", "Stats"].every((t) =>
      html.includes(t),
    ),
    scripts: [...html.matchAll(/src="([^"]+)"/g)]
      .map((m) => m[1])
      .filter((s) => /assets\//.test(s) || /rpc-/.test(s)),
    rpcBoot: html.includes("rpc-boot.js"),
    rpcPanel: html.includes("rpc-panel.js"),
    noindex: /noindex/i.test(html),
    hasPi: /192\.168\.1\.158/.test(html),
  };
}

const faces = ["/", "/contracts/", "/stats/", "/liquidity/"];
const cmp = [];
for (const f of faces) {
  const live = await get("https://hexcalc.net" + f);
  const loc = await get("http://127.0.0.1:8756" + f);
  const L = sniff(live.body);
  const M = sniff(loc.body);
  cmp.push({
    face: f,
    liveStatus: live.status,
    localStatus: loc.status,
    titleLive: L.title,
    titleLocal: M.title,
    titleOk:
      L.title === M.title ||
      (L.title.includes("HexCalc") && M.title.includes("HexCalc")),
    darkLocal: M.darkInline,
    gaLive: L.hasGA,
    gaLocal: M.hasGA,
    navLocal: M.nav,
    rpcWired: M.rpcBoot && M.rpcPanel,
    noindexLocal: M.noindex,
    piInHtml: M.hasPi,
    liveAssetHint: L.scripts.find((s) => /assets\//.test(s)) || null,
    localAssetHint: M.scripts.find((s) => /assets\//.test(s)) || null,
  });
}

const shipped = JSON.parse((await get("http://127.0.0.1:8756/rpc.json")).body);

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

await page.goto("http://127.0.0.1:8756/", { waitUntil: "networkidle" });
await page.waitForTimeout(1000);
const home = await page.evaluate(async () => {
  const h1 = document.querySelector("h1")?.textContent?.trim() || "";
  const shell = !!document.querySelector(".app-shell");
  const inputs = [...document.querySelectorAll("input")];
  const bg = getComputedStyle(document.body).backgroundColor;
  const text = document.body?.innerText || "";
  const hasCustomRpcUi = /Custom RPC/i.test(text);
  const before = text.slice(0, 400);
  // poke first numeric-ish input if present
  let poked = false;
  for (const el of inputs) {
    if (el.type === "text" || el.type === "number" || !el.type) {
      el.focus();
      el.value = "10000";
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
      poked = true;
      break;
    }
  }
  await new Promise((r) => setTimeout(r, 400));
  const afterText = document.body?.innerText || "";
  return {
    h1,
    shell,
    inputs: inputs.length,
    bg,
    hasCustomRpcUi,
    title: document.title,
    poked,
    beforeSnippet: before.replace(/\s+/g, " ").slice(0, 160),
    afterHasNumbers: /\d/.test(afterText),
  };
});

// Desk check: paste Pulse Lite into custom RPC (browser only), prove chainId 0x171
await page.goto("http://127.0.0.1:8756/contracts/", {
  waitUntil: "networkidle",
});
await page.evaluate(() => {
  localStorage.setItem(
    "hex-calculator-rpc",
    JSON.stringify({
      pulsechain: ["http://192.168.1.158:8545"],
      ethereum: [],
    }),
  );
});
await page.reload({ waitUntil: "networkidle" });
await page.waitForTimeout(600);
const desk = await page.evaluate(async () => {
  const map = window.__HEX_CALC_RPC__;
  const first = map?.pulsechain?.[0] || null;
  let chainId = null;
  let err = null;
  try {
    const r = await fetch(first, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "eth_chainId",
        params: [],
      }),
    });
    const j = await r.json();
    chainId = j.result;
  } catch (e) {
    err = String(e);
  }
  const shippedNow = await (
    await fetch("/rpc.json", { cache: "no-store" })
  ).json();
  return {
    first,
    chainId,
    err,
    shippedNow,
    pulseCount: map?.pulsechain?.length || 0,
  };
});
await page.evaluate(() => localStorage.removeItem("hex-calculator-rpc"));

await browser.close();

const fails = [];
for (const row of cmp) {
  if (row.localStatus !== 200) fails.push(row.face + " local status");
  if (row.liveStatus !== 200) fails.push(row.face + " live status");
  if (!row.titleOk) fails.push(row.face + " title");
  if (!row.darkLocal) fails.push(row.face + " dark first paint");
  if (row.gaLocal) fails.push(row.face + " GA still present");
  if (!row.navLocal) fails.push(row.face + " nav");
  if (row.piInHtml) fails.push(row.face + " Pi IP in HTML");
  if (row.face === "/contracts/" && !row.rpcWired)
    fails.push("contracts missing rpc boot/panel");
}
if (!home.shell || !home.h1) fails.push("home shell/h1");
if (!home.hasCustomRpcUi) fails.push("Custom RPC UI missing");
if (
  !shipped ||
  (shipped.pulsechain && shipped.pulsechain.length) ||
  (shipped.ethereum && shipped.ethereum.length)
) {
  fails.push("shipped rpc.json not empty");
}
if (desk.first !== "http://192.168.1.158:8545")
  fails.push("desk Lite not first in merge");
if (desk.chainId !== "0x171") fails.push("desk Lite chainId not PulseChain");
if (
  desk.shippedNow?.pulsechain?.length ||
  desk.shippedNow?.ethereum?.length
) {
  fails.push("rpc.json polluted after desk check");
}

const report = {
  ok: fails.length === 0,
  fails,
  link: "http://127.0.0.1:8756/",
  shippedRpc: shipped,
  cmp,
  home,
  desk,
};
console.log(JSON.stringify(report, null, 2));
process.exit(fails.length ? 1 : 0);
