# hex calculator — mirrored hexcalc.net face on 127.0.0.1:8756
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $Root

Write-Host "Refreshing API caches…"
node .\scripts\refresh-apis.mjs
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "Ensuring contracts RPC patch…"
node .\scripts\apply-rpc-patch.mjs
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "Stripping promo ads…"
node .\scripts\strip-ads.mjs
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "Rebrand (hex calculator)…"
node .\scripts\rebrand.mjs
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "Serving hex calculator at http://127.0.0.1:8756/"
node .\scripts\serve.mjs
