import fs from "node:fs";
import path from "node:path";

const root = path.join(import.meta.dirname, "..");
function walk(d, out = []) {
  for (const n of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, n.name);
    if (n.isDirectory()) {
      if (["node_modules", ".git"].includes(n.name)) continue;
      walk(p, out);
    } else if (/\.(js|html|css|md|json)$/.test(n.name)) out.push(p);
  }
  return out;
}
const needles = [
  "HEXCALC",
  "MINING CALCULATOR",
  "HexCalc",
  "children:`CALC`",
  ">CALC<",
  "HEXCALC /",
  "`CALC`",
  "HEX<span>CALC</span>",
];
for (const f of walk(root)) {
  const s = fs.readFileSync(f, "utf8");
  for (const n of needles) {
    if (s.includes(n)) console.log(n, "->", path.relative(root, f));
  }
}
