// Tiny static file server for local runs and HTTP tests. Usage: node scripts/serve.mjs [port]
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { join, extname, normalize, dirname, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "dist");
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".webm": "video/webm", ".csv": "text/csv; charset=utf-8" };

export function startServer(port = 0) {
  const server = createServer(async (req, res) => {
    try {
      let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
      if (p.endsWith("/")) p += "index.html";
      let file = normalize(join(root, p));
      if (file !== root && !file.startsWith(root + sep)) { res.writeHead(403); return res.end("Forbidden"); }
      let s = await stat(file).catch(() => null);
      if ((!s || !s.isFile()) && !extname(file)) { const alt = file + ".html"; const s2 = await stat(alt).catch(() => null); if (s2 && s2.isFile()) { file = alt; s = s2; } else { const idx = join(file, "index.html"); const s3 = await stat(idx).catch(() => null); if (s3 && s3.isFile()) { file = idx; s = s3; } } }
      if (!s || !s.isFile()) { res.writeHead(404, { "content-type": "text/plain; charset=utf-8" }); return res.end("Not found"); }
      res.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream", "x-content-type-options": "nosniff" });
      res.end(await readFile(file));
    } catch { res.writeHead(500, { "content-type": "text/plain; charset=utf-8" }); res.end("Error"); }
  });
  return new Promise(resolve => server.listen(port, "127.0.0.1", () => resolve(server)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.argv[2] || process.env.PORT || 4231);
  startServer(port).then(() => console.log("MatchReel on http://127.0.0.1:" + port));
}
