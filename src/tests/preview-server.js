/**
 * Local preview of the built site with Cloudflare's _headers and _redirects rules applied
 * (createSiteServer in site-lib.js), so refreshing a /choose/result/... address works and the
 * production CSP is in force. Run with npm run preview:cf (it builds first).
 * Usage: node src/tests/preview-server.js [port]   (default 8788). Ctrl+C stops it.
 * Plain Node only: no dependencies (SEC-007).
 */
const fs = require("fs");
const path = require("path");
const { REPO, createSiteServer } = require("./site-lib");

const site = path.join(REPO, "_site");
if (!fs.existsSync(path.join(site, "index.html"))) { console.error("No built site in _site. Run npm run build first."); process.exit(1); }
const port = Number(process.argv[2]) || 8788;
createSiteServer(site)
  .on("error", (e) => { console.error(e.code === "EADDRINUSE" ? `Port ${port} is in use. Pass another: npm run preview:cf -- ${port + 1}` : e.message); process.exit(1); })
  .listen(port, "127.0.0.1", () => console.log(`Preview with _headers and _redirects: http://localhost:${port}/  (Ctrl+C to stop)`));
