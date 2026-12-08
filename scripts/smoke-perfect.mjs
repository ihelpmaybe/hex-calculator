/**
 * Hard smoke for hex calculator. Exit 0 only when assertions pass.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import http from "node:http";
import https from "node:https";

const ROOT = join(import.meta.dirname, "..");
const LOCAL = "http://127.0.0.1:8756";
const LIVE = "https://hexcalc.net";
const fails = [];
const note = (ok, msg) => {
  if (!ok) fails.push(msg);
  console.log(ok ? `PASS  ${msg}` : `FAIL  ${msg}`);
};

const get = (u) =>
  new Promise((res, rej) => {
    const lib = u.startsWith("https") ? https : http;
    const req = lib.get(u, { timeout: 20000 }, (r) => {
      const chunks = [];
      r.on("data", (c) => chunks.push(c));
      r.on("end", () =>
        res({
          status: r.statusCode,
          buf: Buffer.concat(chunks),
          body: Buffer.concat(chunks).toString("utf8"),
        }),
      );
    });
    req.on("error", rej);
    req.on("timeout", () => {
      req.destroy();
      rej(new Error("timeout " + u));
    });
  });

const post = (u, body) =>
  new Promise((res, rej) => {
    const o = new URL(u);
    const lib = o.protocol === "https:" ? https : http;
    const data = typeof body === "string" ? body : JSON.stringify(body);
    const req = lib.request(
      {
        hostname: o.hostname,
        port: o.port,
        path: o.pathname,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(data),
        },
        timeout: 10000,
      },
      (r) => {
        let d = "";
        r.on("data", (c) => (d += c));
        r.on("end", () => res({ status: r.statusCode, body: d }));
      },
    );
    req.on("error", rej);
    req.write(data);
    req.end();
  });

function walk(dir, out = []) {
  for (const name of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, name.name);
    if (name.isDirectory()) {
      if (["node_modules", ".git"].includes(name.name)) continue;
      walk(p, out);
    } else out.push(p);
  }
  return out;
}

const rpc = JSON.parse(readFileSync(join(ROOT, "rpc.json"), "utf8"));
note(
  Array.isArray(rpc.pulsechain) &&
    rpc.pulsechain.length === 0 &&
    Array.isArray(rpc.ethereum) &&
    rpc.ethereum.length === 0,
  "shipped rpc.json empty",
);

const tree = walk(ROOT);
note(
  !tree.some((p) => {
    if (/\.(png|jpg|jpeg|webp|svg|ico)$/i.test(p)) return false;
    const rel = p.slice(ROOT.length + 1);
    if (/scripts[\\/](smoke|bakeoff)/i.test(rel)) return false;
    try {
      return /192\.168\.1\.158/.test(readFileSync(p, "utf8"));
    } catch {
      return false;
    }
  }),
  "no Pi IP in product tree",
);
note(
  !tree.some((p) => {
    try {
      return statSync(p).size >= 1024 * 1024;
    } catch {
      return false;
    }
  }),
  "no on-disk files >=1MB",
);
note(
  !readdirSync(ROOT).some((n) =>
    /^(ledger|trezor)-.+\.(jpg|jpeg|png|webp)$/i.test(n),
  ),
  "no ledger/trezor creative files",
);

const appJs = readFileSync(join(ROOT, "assets", "App-cHNsDcTL.js"), "utf8");
note(
  appJs.includes("span`,{children:`calculator`}") &&
    !appJs.includes("span`,{children:`CALC`}"),
  "wordmark span is calculator",
);
note(
  appJs.includes("hex calculator · unofficial") &&
    !appJs.includes("HEXCalc / mining calculator"),
  "footer brand unofficial",
);
note(existsSync(join(ROOT, "source-pref.js")), "source-pref.js present");
note(
  /MIT License/i.test(readFileSync(join(ROOT, "LICENSE"), "utf8")) &&
    /ihelpmaybe/i.test(readFileSync(join(ROOT, "LICENSE"), "utf8")),
  "MIT LICENSE",
);
note(
  /var r=\[\];/.test(
    readFileSync(join(ROOT, "assets", "affiliate-bnBv7Q6t.js"), "utf8"),
  ),
  "affiliate emptied",
);

for (const f of [
  "/",
  "/contracts/",
  "/stats/",
  "/liquidity/",
  "/community/",
  "/privacy/",
]) {
  const loc = await get(LOCAL + f);
  note(loc.status === 200, `local ${f} 200`);
  note(!/gtag\(|googletagmanager/i.test(loc.body), `local ${f} no GA`);
  note(/hex<span>calculator<\/span>/i.test(loc.body), `local ${f} wordmark SSR`);
  note(
    /hex calculator · unofficial/i.test(loc.body),
    `local ${f} footer SSR`,
  );
  note(!/HEX<span>CALC<\/span>/i.test(loc.body), `local ${f} no CALC mark`);
}

for (const p of [
  "/rpc.json",
  "/rpc-boot.js",
  "/rpc-panel.js",
  "/source-pref.js",
  "/api/market.php",
]) {
  const r = await get(LOCAL + p);
  note(r.status === 200 && r.body.length > 10, `asset ${p}`);
}

{
  const liveCss = await get(LIVE + "/assets/App-Bwp2ILOu.css");
  const locCss = await get(LOCAL + "/assets/App-Bwp2ILOu.css");
  note(
    createHash("sha256").update(liveCss.buf).digest("hex") ===
      createHash("sha256").update(locCss.buf).digest("hex"),
    "hash match App CSS",
  );
  const locMain = await get(LOCAL + "/assets/main-BDNMtZJu.js");
  note(locMain.status === 200, "local main bundle serves");
  note(
    !/HEXCalc \/ mining calculator/i.test(locMain.body) &&
      !/children:`CALC`/i.test(readFileSync(join(ROOT, "assets", "App-cHNsDcTL.js"), "utf8")),
    "main/App free of HexCalc marks",
  );
}

let piOk = false;
try {
  const ready = await get("http://192.168.1.158:8545/ready");
  const chain = await post("http://192.168.1.158:8545", {
    jsonrpc: "2.0",
    id: 1,
    method: "eth_chainId",
    params: [],
  });
  piOk =
    ready.status === 200 && JSON.parse(chain.body).result === "0x171";
} catch {
  piOk = false;
}
note(piOk, "Pulse Lite ready");
note(
  existsSync(join(ROOT, "rpc-panel.js")) &&
    /Custom RPC/i.test(readFileSync(join(ROOT, "rpc-panel.js"), "utf8")),
  "Custom RPC panel module",
);
note(
  /Dex Screener|dexscreener/i.test(
    readFileSync(join(ROOT, "source-pref.js"), "utf8"),
  ),
  "Dex Screener source toggle module",
);

console.log("");
if (fails.length) {
  console.log(`SMOKE FAIL — ${fails.length}`);
  for (const f of fails) console.log(" -", f);
  process.exit(1);
}
console.log("SMOKE PERFECT");
console.log("LINK", LOCAL + "/");
process.exit(0);
