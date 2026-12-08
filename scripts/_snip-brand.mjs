import fs from "node:fs";
const s = fs.readFileSync(
  new URL("../assets/App-cHNsDcTL.js", import.meta.url),
  "utf8",
);
for (const n of ["CALC", "HEXCALC", "MINING", "footer", "wordmark"]) {
  let i = -1;
  let c = 0;
  while ((i = s.indexOf(n, i + 1)) >= 0 && c < 8) {
    console.log("---", n, i);
    console.log(s.slice(Math.max(0, i - 80), i + 120).replace(/\s+/g, " "));
    c++;
  }
}
