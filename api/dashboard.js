const { requireDashboardAuth } = require("../lib/dashboard-auth");
const { readFile } = require("node:fs/promises");
const { join } = require("node:path");

const assets = new Map([
 ["html", ["admin.html", "text/html; charset=utf-8"]],
 ["js", ["admin.js", "text/javascript; charset=utf-8"]],
 ["css", ["admin.css", "text/css; charset=utf-8"]]
]);

module.exports = async function dashboard(req, res) {
 res.setHeader("Cache-Control", "private, no-store, max-age=0");
 res.setHeader("Vercel-CDN-Cache-Control", "no-store");
 res.setHeader("Vary", "Authorization");
 res.setHeader("X-Content-Type-Options", "nosniff");
 res.setHeader("X-Robots-Tag", "noindex, nofollow");
 res.setHeader("Content-Type", "text/plain; charset=utf-8");

 if (req.method !== "GET" && req.method !== "HEAD") {
  res.setHeader("Allow", "GET, HEAD");
  return res.status(405).end("Metode tidak diizinkan.");
 }
 if (!requireDashboardAuth(req,res)) return;

 const asset = assets.get(req.query.asset ?? "html");
 if (!asset) return res.status(404).end("Halaman tidak ditemukan.");
 const [filename, contentType] = asset;
 try {
  const contents = await readFile(join(process.cwd(), "dashboard", filename));
  res.setHeader("Content-Type", contentType);
  return res.status(200).end(req.method === "HEAD" ? undefined : contents);
 } catch {
  return res.status(500).end("Dashboard tidak dapat dimuat.");
 }
};
