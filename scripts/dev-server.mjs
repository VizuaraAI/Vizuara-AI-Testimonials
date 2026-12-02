// Local preview: `npm start`, then open http://localhost:3000
// Mirrors production: "/" is server-rendered, everything else is static.
// Uses live Senja data if SENJA_API_KEY / env.local is set, else reviews-data.json.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { loadPayload } from "../lib/load-payload.mjs";
import { renderPage } from "../lib/page.mjs";

const ROOT = new URL("..", import.meta.url).pathname;
const PORT = Number(process.env.PORT) || 3000;
const TYPES = {
  ".css": "text/css",
  ".js": "text/javascript",
  ".png": "image/png",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
  ".txt": "text/plain",
  ".xml": "application/xml",
};
const PUBLIC_FILES = new Set(["/styles.css", "/script.js", "/robots.txt", "/sitemap.xml", "/favicon.ico", "/apple-touch-icon.png"]);

createServer(async (req, res) => {
  const { pathname } = new URL(req.url, "http://localhost");
  if (pathname === "/") {
    const { payload } = await loadPayload();
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(renderPage(payload));
  }
  if (PUBLIC_FILES.has(pathname) || pathname.startsWith("/assets/")) {
    try {
      const file = normalize(join(ROOT, pathname));
      if (!file.startsWith(ROOT)) throw new Error("outside root");
      const body = await readFile(file);
      res.writeHead(200, { "Content-Type": TYPES[extname(file)] || "application/octet-stream" });
      return res.end(body);
    } catch {
      // fall through to 404
    }
  }
  res.writeHead(404, { "Content-Type": "text/plain" });
  res.end("Not found");
}).listen(PORT, () => console.log(`Preview at http://localhost:${PORT}`));
