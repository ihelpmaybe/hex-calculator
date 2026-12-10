# hex calculator

Unofficial **open-source** HEX mining calculator face. Everyday name: **hex calculator**.

**Live:** https://ihelpmaybe.github.io/hex-calculator/  
**Hub:** clones rail on https://ihelpmaybe.github.io/

Not affiliated with HexCalc / hexcalc.net. Not financial advice.

**License:** MIT — see `LICENSE`.

## Teach

Course + slides + speech: [`teach/COURSE.md`](./teach/COURSE.md).

## Run (local)

```powershell
cd hex-calculator
powershell -NoProfile -ExecutionPolicy Bypass -File .\START.ps1
```

Open `http://127.0.0.1:8756/`

## Faces

| Path | Face |
|------|------|
| `/` | Calculator |
| `/contracts/` | Your contracts |
| `/stats/` | Stats |
| `/liquidity/` | Liquidity |
| `/community/` | Community |
| `/privacy/` | Privacy |

Market / stats / liquidity JSON lives under `api/` (refreshed by `scripts/refresh-apis.mjs`). Contracts reads Pulse + Ethereum via RPC in the browser.

Google Analytics injects, Ledger/Trezor promos, and stats heading-order nits are stripped (`scripts/strip-ads.mjs`). Hard gate: `node scripts/smoke-perfect.mjs`.

## Custom RPC (optional)

Shipped tree does **not** include a personal or LAN RPC.

1. **Panel** — Custom RPC (bottom-right) saves in this browser only  
2. **Local file** — copy `rpc.local.json.example` → `rpc.local.json` (gitignored)  
3. **Shipped** `rpc.json` stays empty arrays  

Order: browser → `rpc.local.json` → `rpc.json` → public failover.

## Price-board link (optional)

Status-dot **GeckoTerminal** link can switch to **Dex Screener** — click it. Preference stays in this browser only. Market JSON still comes from the local `/api/market.php` cache.

After remirroring upstream assets:

```powershell
node .\scripts\apply-rpc-patch.mjs
node .\scripts\strip-ads.mjs
node .\scripts\rebrand.mjs
```

## License

MIT (open source). Copyright 2026 ihelpmaybe. See `LICENSE`.
