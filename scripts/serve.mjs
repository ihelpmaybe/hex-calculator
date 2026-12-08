/**
 * Local static host for hex calculator (hexcalc.net mirror).
 * Serves /api/*.php cache files as application/json.
 */
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { join, extname, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const PORT = Number(process.env.PORT || 8756);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".php": "application/json; charset=utf-8",
  ".ico": "image/x-icon",
};

function safePath(urlPath) {
  const decoded = decodeURIComponent(urlPath.split("?")[0]);
  let p = decoded;
  if (p.endsWith("/")) p += "index.html";
  if (p === "/") p = "/index.html";
  const full = normalize(join(ROOT, p));
  if (!full.startsWith(normalize(ROOT))) return null;
  return full;
}

createServer(async (req, res) => {
  try {
    const file = safePath(req.url || "/");
    if (!file) {
      res.writeHead(403);
      res.end("forbidden");
      return;
    }
    const st = await stat(file);
    if (!st.isFile()) {
      res.writeHead(404);
      res.end("not found");
      return;
    }
    const ext = extname(file).toLowerCase();
    const type = TYPES[ext] || "application/octet-stream";
    const body = await readFile(file);
    res.writeHead(200, {
      "content-type": type,
      "cache-control": ext === ".php" ? "no-store" : "public, max-age=60",
    });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end("not found");
  }
}).listen(PORT, "127.0.0.1", () => {
  console.log(`hex calculator → http://127.0.0.1:${PORT}/`);
});
