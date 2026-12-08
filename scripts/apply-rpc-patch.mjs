/**
 * After remirroring hexcalc.net assets, re-wire contracts RPC map to window.__HEX_CALC_RPC__.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const FILE = join(ROOT, "assets", "contracts-fLHvAjEM.js");

let s = readFileSync(FILE, "utf8");

const NEEDLE =
  "var K={ethereum:[`https://ethereum-rpc.publicnode.com`,`https://eth.drpc.org`,`https://rpc.ankr.com/eth`],pulsechain:[`https://rpc.pulsechain.com`,`https://pulsechain-rpc.publicnode.com`]}";

const REPLACEMENT =
  "var K=(typeof window!=`undefined`&&window.__HEX_CALC_RPC__&&Array.isArray(window.__HEX_CALC_RPC__.ethereum)&&window.__HEX_CALC_RPC__.ethereum.length&&Array.isArray(window.__HEX_CALC_RPC__.pulsechain)&&window.__HEX_CALC_RPC__.pulsechain.length)?window.__HEX_CALC_RPC__:{ethereum:[`https://ethereum-rpc.publicnode.com`,`https://eth.drpc.org`,`https://rpc.ankr.com/eth`],pulsechain:[`https://rpc.pulsechain.com`,`https://pulsechain-rpc.publicnode.com`]}";

if (s.includes("window.__HEX_CALC_RPC__")) {
  console.log("rpc patch already applied");
  process.exit(0);
}

if (!s.includes(NEEDLE)) {
  console.error("RPC map needle not found — upstream bundle changed; update apply-rpc-patch.mjs");
  process.exit(1);
}

s = s.replace(NEEDLE, REPLACEMENT);
writeFileSync(FILE, s);
console.log("patched", FILE);
