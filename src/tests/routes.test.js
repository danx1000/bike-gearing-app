/**
 * Route check (site spec Section 9). Builds the site fresh, then:
 *  - fails if a "required" route in content/_data/routes.json is missing from the build;
 *  - fails if a nav or footer link in content/_data/site.json that the layout shows points to a
 *    missing page or #anchor. Links the layout hides (linkExists in eleventy.config.mjs, ARCH-S04)
 *    are listed, not failed;
 *  - lists "planned" routes that don't exist yet, without failing.
 * A route served by a 200 rewrite in public/_redirects counts as present.
 */
const path = require("path");
const { pathToFileURL } = require("url");
const { REPO, ORIGIN, buildSite, readRedirects, resolvePath, idsIn } = require("./site-lib");

const routes = require(path.join(REPO, "content/_data/routes.json")).routes;
const siteData = require(path.join(REPO, "content/_data/site.json"));
const redirects = readRedirects();
(async () => {
const { linkExists } = await import(pathToFileURL(path.join(REPO, "eleventy.config.mjs")).href);
const site = buildSite();
const fail = [], todo = [], warn = [], hidden = [];
let pass = 0;

try {
  for (const r of routes) {
    const res = resolvePath(site.dir, r.path, redirects);
    const present = res.ok && res.via !== "redirect";
    if (r.status === "required") present ? pass++ : fail.push(`required route missing: ${r.path} (${r.label})`);
    else if (!present) todo.push(`${r.path}  ${r.label}`);
    else warn.push(`${r.path} exists but is marked planned: promote it to required`);
  }
  for (const [group, links] of [["menu", siteData.nav || []], ["footer", siteData.footer || []]]) {
    for (const l of links) {
      const u = new URL(l.url, ORIGIN + "/");
      if (u.origin !== ORIGIN) continue;
      if (!linkExists(l.url)) { hidden.push(`${group} link "${l.label}" -> ${l.url}`); continue; }
      const res = resolvePath(site.dir, u.pathname, redirects);
      const hash = decodeURIComponent(u.hash.slice(1));
      if (!res.ok) fail.push(`${group} link "${l.label}" -> ${l.url}: page does not exist`);
      else if (hash && !idsIn(res.file).has(hash)) fail.push(`${group} link "${l.label}" -> ${l.url}: no id="${hash}" on that page`);
      else {
        pass++;
        if (res.via === "redirect") warn.push(`${group} link "${l.label}" -> ${l.url} works only via redirect to ${res.target}`);
      }
    }
  }
} finally {
  site.cleanup();
}

console.log(`Route check: ${routes.filter((r) => r.status === "required").length} required routes, ${(siteData.nav || []).length + (siteData.footer || []).length} menu and footer links`);
if (todo.length) { console.log(`\nTo do: planned routes not built yet (${todo.length})`); todo.forEach((t) => console.log("  " + t)); }
if (hidden.length) { console.log(`\nHidden until their pages exist (${hidden.length})`); hidden.forEach((h) => console.log("  " + h)); }
if (warn.length) { console.log(`\nWarnings (${warn.length})`); warn.forEach((w) => console.log("  " + w)); }
if (fail.length) { console.log(`\nFailures (${fail.length})`); fail.forEach((f) => console.log("  ✗ " + f)); }
console.log(`\nPassed: ${pass}  Failed: ${fail.length}`);
process.exit(fail.length ? 1 : 0);
})();
