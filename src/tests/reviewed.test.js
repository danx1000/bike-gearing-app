/**
 * Page freshness. "Last reviewed" is not shown on pages; each content page keeps the date in its
 * front matter as reviewed: YYYY-MM-DD. This lists every page with its date, oldest first, and checks:
 *  - every content page has a valid, not-future reviewed date (exempt: Home, 404, the four
 *    "Last updated" footer pages, the calculator, quiz and design tools, and the sitemap);
 *  - no built page shows "Last reviewed";
 *  - Privacy, Terms, Accessibility and Independence show "Last updated".
 * Run alone with: npm run reviewed
 */
const fs = require("fs");
const path = require("path");
const { REPO, buildSite, walk } = require("./site-lib");

const CONTENT = path.join(REPO, "content");
const UPDATED = ["/privacy/", "/terms/", "/accessibility/", "/independence/"];
const EXEMPT = new Set(["/", "/404.html", ...UPDATED, "/calculator/", "/choose/quiz/", "/design/", "/sitemap.xml"]);
let pass = 0, fail = 0;
const check = (c, m) => { c ? pass++ : fail++; if (!c) console.log("✗ " + m); };

const pages = walk(CONTENT, ".njk")
  .filter((f) => !/[\\/]_(includes|data)[\\/]/.test(f))
  .map((f) => {
    const fm = (fs.readFileSync(f, "utf8").match(/^---\r?\n([\s\S]*?)\r?\n---/) || [, ""])[1];
    const get = (k) => { const m = fm.match(new RegExp("^" + k + ':\\s*"?([^"\\r\\n]*)"?', "m")); return m ? m[1].trim() : ""; };
    const rel = path.relative(CONTENT, f).split(path.sep).join("/");
    const url = ("/" + (get("permalink") || (rel === "404.njk" ? "404.html" : rel.replace(/index\.njk$/, ""))))
      .replace(/^\/+/, "/").replace(/index\.html$/, "");
    return { url, title: get("title"), reviewed: get("reviewed") };
  });

const today = new Date().toISOString().slice(0, 10);
const dated = pages.filter((p) => p.reviewed).sort((a, b) => a.reviewed.localeCompare(b.reviewed) || a.url.localeCompare(b.url));
console.log(`Pages by reviewed date, oldest first (${dated.length}):`);
for (const p of dated) console.log(`  ${p.reviewed}  ${p.url.padEnd(28)} ${p.title}`);
const undated = pages.filter((p) => !p.reviewed);
console.log(`\nNo reviewed date (${undated.length}): ${undated.map((p) => p.url).sort().join(", ")}`);

for (const p of dated) {
  const ok = /^\d{4}-\d{2}-\d{2}$/.test(p.reviewed) && !isNaN(new Date(p.reviewed + "T12:00:00Z")) && p.reviewed <= today;
  check(ok, `${p.url}: reviewed "${p.reviewed}" is not a valid past date (YYYY-MM-DD)`);
}
for (const p of undated) check(EXEMPT.has(p.url), `${p.url}: content page has no reviewed date in its front matter`);

const site = buildSite();
try {
  for (const f of walk(site.dir, ".html")) {
    check(!/Last reviewed/i.test(fs.readFileSync(f, "utf8")), `${path.relative(site.dir, f)} still shows "Last reviewed"`);
  }
  for (const u of UPDATED) {
    const html = fs.readFileSync(path.join(site.dir, u, "index.html"), "utf8");
    check(/Last updated [A-Z][a-z]+ \d{1,2}, \d{4}/.test(html), `${u} shows "Last updated" with a date`);
  }
} finally {
  site.cleanup();
}

console.log(`\nPassed: ${pass}  Failed: ${fail}`);
process.exit(fail ? 1 : 0);
