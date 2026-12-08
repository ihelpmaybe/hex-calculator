/**
 * Custom RPC loader for contracts.
 * Order: localStorage → rpc.local.json (optional, gitignored) → rpc.json → public failover.
 * Shipped rpc.json stays empty — never bake a personal node into the tree.
 */
const STORAGE_KEY = "hex-calculator-rpc";

const DEFAULTS = {
  ethereum: [
    "https://ethereum-rpc.publicnode.com",
    "https://eth.drpc.org",
    "https://rpc.ankr.com/eth",
  ],
  pulsechain: [
    "https://rpc.pulsechain.com",
    "https://pulsechain-rpc.publicnode.com",
  ],
};

function cleanList(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  const seen = new Set();
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const url = item.trim();
    if (!url || seen.has(url)) continue;
    try {
      const u = new URL(url);
      if (u.protocol !== "http:" && u.protocol !== "https:") continue;
      seen.add(url);
      out.push(url);
    } catch {
      /* skip */
    }
  }
  return out;
}

async function loadJson(path) {
  try {
    const res = await fetch(path, { cache: "no-store" });
    if (!res.ok) return {};
    const body = await res.json();
    return typeof body === "object" && body ? body : {};
  } catch {
    return {};
  }
}

function merge(chain, layers) {
  const defaults = DEFAULTS[chain] || [];
  const seen = new Set();
  const out = [];
  for (const layer of layers) {
    for (const url of cleanList(layer?.[chain])) {
      if (seen.has(url)) continue;
      seen.add(url);
      out.push(url);
    }
  }
  for (const url of defaults) {
    if (seen.has(url)) continue;
    seen.add(url);
    out.push(url);
  }
  return out;
}

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed ? parsed : {};
  } catch {
    return {};
  }
}

const [shippedCfg, localFileCfg] = await Promise.all([
  loadJson("/rpc.json"),
  loadJson("/rpc.local.json"),
]);
const lsCfg = readStorage();

window.__HEX_CALC_RPC__ = {
  ethereum: merge("ethereum", [lsCfg, localFileCfg, shippedCfg]),
  pulsechain: merge("pulsechain", [lsCfg, localFileCfg, shippedCfg]),
};

window.__HEX_CALC_RPC_META__ = {
  storageKey: STORAGE_KEY,
  defaults: DEFAULTS,
  file: {
    ethereum: cleanList(shippedCfg?.ethereum),
    pulsechain: cleanList(shippedCfg?.pulsechain),
  },
  localFile: {
    ethereum: cleanList(localFileCfg?.ethereum),
    pulsechain: cleanList(localFileCfg?.pulsechain),
  },
  local: {
    ethereum: cleanList(lsCfg?.ethereum),
    pulsechain: cleanList(lsCfg?.pulsechain),
  },
};
