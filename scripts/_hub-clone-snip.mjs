import fs from "node:fs";
const html = fs.readFileSync(
  "c:/Users/user/Desktop/windows-clone/ihelpmaybe.github.io/index.html",
  "utf8",
);
const idx = html.indexOf(">Clones</");
console.log("clones idx", idx);
console.log(html.slice(idx, idx + 2500));
const m = [...html.matchAll(/ihelpmaybe\.github\.io\/[a-z0-9\-]+\//gi)].map(
  (x) => x[0],
);
console.log("unique paths", [...new Set(m)].slice(0, 40));
