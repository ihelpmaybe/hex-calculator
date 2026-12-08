/** Refresh /api/*.php JSON caches from hexcalc.net (bootstrap until own pipeline). */
import { writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const FILES = ["market.php", "stats.php", "liquidity.php"];

await mkdir(join(ROOT, "api"), { recursive: true });
for (const name of FILES) {
  const url = `https://hexcalc.net/api/${name}`;
  const res = await fetch(url, { headers: { accept: "application/json" } });
  if (!res.ok) {
    console.error(`FAIL ${name} ${res.status}`);
    process.exitCode = 1;
    continue;
  }
  const buf = Buffer.from(await res.arrayBuffer());
  const dest = join(ROOT, "api", name);
  await writeFile(dest, buf);
  console.log(`ok ${name} ${buf.length}`);
}
