const { createHash, timingSafeEqual } = require("node:crypto");

function digest(value) {
 return createHash("sha256").update(value).digest();
}

function authorized(header, password) {
 if (typeof header !== "string" || header.length > 1024) return false;
 const match = /^Basic ([A-Za-z0-9+/]+={0,2})$/i.exec(header);
 if (!match) return false;
 const credentials = Buffer.from(match[1], "base64").toString("utf8");
 return timingSafeEqual(digest(credentials), digest("admin:" + password));
}

function requireDashboardAuth(req, res) {
 const password = process.env.DASHBOARD_PASSWORD;
 if (!password || password.length < 24 || password.length > 128) {
  res.status(503).end("Dashboard belum dikonfigurasi.");
  return false;
 }
 if (!authorized(req.headers.authorization, password)) {
  res.setHeader("WWW-Authenticate", 'Basic realm="Kiyomi Gummy Dashboard", charset="UTF-8"');
  res.status(401).end("Akses dashboard memerlukan masuk.");
  return false;
 }
 return true;
}

module.exports = { requireDashboardAuth };
