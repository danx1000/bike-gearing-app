/**
 * Links into the calculator's screens (calculator spec v0.10 NAV-002, LINK-001). Since v0.10 the calculator's
 * #/ is the start screen and Gears Explained is #/gears. Builds the site and checks every page:
 * - no link uses "/calculator/#/" or "/calculator/#": link to /calculator/ for the start screen, or to a named route;
 * - every link into the calculator whose text is about how gears work ("how gears work", "Gears Explained",
 *   "see how they work") goes to #/gears;
 * - on the calculator page, every link that opens Gears Explained (data-nav or data-mode "explained") has href "#/gears";
 * - every calculator hash used in a link is a real route.
 */
const fs = require("fs");
const path = require("path");
const { buildSite } = require("./site-lib");

const ROUTES = new Set(["#/", "#/gears", "#/explore", "#/compare", "#/climb"]);
const site = buildSite();
let pass = 0, fail = 0;
const check = (ok, msg) => { ok ? pass++ : fail++; console.log((ok ? "✓ " : "✗ ") + msg); };
try {
  const pages = [];
  (function walk(dir) { for (const f of fs.readdirSync(dir)) { const p = path.join(dir, f); if (fs.statSync(p).isDirectory()) walk(p); else if (f.endsWith(".html")) pages.push(p); } })(site.dir);
  const problems = [];
  let links = 0;
  for (const file of pages) {
    const rel = "/" + path.relative(site.dir, file).replace(/\\/g, "/").replace(/index\.html$/, "");
    const html = fs.readFileSync(file, "utf8");
    const onCalc = rel === "/calculator/";
    for (const m of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)) {
      const attrs = m[1], text = m[2].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
      const href = ((attrs.match(/\bhref="([^"]*)"/) || [])[1] || "").replace(/&amp;/g, "&");
      const nav = (attrs.match(/\bdata-(?:nav|mode)="([^"]*)"/) || [])[1];
      const intoCalc = href.startsWith("/calculator/") || (onCalc && href.startsWith("#/"));
      if (!intoCalc) continue;
      links++;
      const hash = href.includes("#") ? href.slice(href.indexOf("#")) : "";
      if (/^\/calculator\/#\/?$/.test(href)) problems.push(`${rel}: "${text}" uses ${href}; link to /calculator/ or a named route`);
      if (hash && !ROUTES.has(hash)) problems.push(`${rel}: "${text}" goes to unknown route ${hash}`);
      if (/how gears work|gears explained|see how they work/i.test(text) && hash !== "#/gears") problems.push(`${rel}: "${text}" should go to #/gears (goes to ${href})`);
      if (onCalc && nav === "explained" && href !== "#/gears") problems.push(`${rel}: data-nav/mode "explained" link "${text}" has href ${href}`);
    }
  }
  check(links > 0, `found ${links} links into the calculator across ${pages.length} pages`);
  check(problems.length === 0, "every link to Gears Explained uses #/gears, and no link relies on #/ for it" + (problems.length ? ":\n  " + problems.join("\n  ") : ""));
} finally {
  site.cleanup();
}
console.log(`\nPassed: ${pass}  Failed: ${fail}`);
process.exit(fail ? 1 : 0);
