import fs from "node:fs";
const html = fs.readFileSync(
  "c:/Users/user/Desktop/windows-clone/ihelpmaybe.github.io/index.html",
  "utf8",
);
const i = html.indexOf('id="clones"');
console.log(html.slice(i, i + 3500));
