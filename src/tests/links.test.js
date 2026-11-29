/**
 * Link checker (site spec Section 9: zero broken internal links).
 * Builds the site fresh, then checks every internal href, src, srcset and CSS url()
 * in the build: pages, images, scripts, stylesheets, fonts, and #anchors.
 * Fails on a missing target or a missing anchor id.
 * Warns (does not fail) when a link only works through a 3xx rule in _redirects
 * or a missing trailing slash; link to the final address instead.
 * Links through a 200 rewrite (for example /choose/result/<type>/) pass.
 * Skipped: external links, mailto/tel/data/javascript, bare "#", and "#/..." hash routes.
 * Not covered: links that page scripts create at runtime.
 * Usage: node src/tests/links.test.js          (fresh build, part of test:site)
 *        node src/tests/links.test.js _site    (the build that deploys; npm run links:site)
 */
const fs = require("fs");
const path = require("path");
const { ORIGIN, buildSite, walk, readRedirects, resolvePath, idsIn, urlOf } = require("./site-lib");

const decode = (s) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const SKIP = /^(mailto:|tel:|data:|javascript:|blob:)/i;

function refsInHtml(html) {
  const refs = [];
  for (const m of html.matchAll(/\s(href|src|poster)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) refs.push(decode(m[2] ?? m[3]));
  for (const m of html.matchAll(/\ssrcset\s*=\s*(?:"([^"]*)"|'([^']*)')/gi))
    for (const part of decode(m[1] ?? m[2]).split(",")) { const u = part.trim().split(/\s+/)[0]; if (u) refs.push(u); }
  for (const m of html.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) refs.push(decode(m[1]));
  return refs;
}
const refsInCss = (css) => [...css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)].map((m) => m[1]);

// With a folder argument (npm run links:site checks _site/), check that build instead of a fresh one.
const dirArg = process.argv[2];
if (dirArg && !fs.existsSync(path.join(dirArg, "index.html"))) { console.error(`No built site in ${dirArg}. Run npm run build first.`); process.exit(1); }
const site = dirArg ? { dir: path.resolve(dirArg), cleanup: () => {} } : buildSite();
const redirects = readRedirects();
const failures = new Map(); // problem -> Set(pages)
const warnings = new Map();
let checked = 0;
const add = (map, key, page) => { if (!map.has(key)) map.set(key, new Set()); map.get(key).add(page); };

try {
  const files = [
    ...walk(site.dir, ".html").map((f) => ({ f, refs: refsInHtml(fs.readFileSync(f, "utf8")), html: true })),
    ...walk(site.dir, ".css").map((f) => ({ f, refs: refsInCss(fs.readFileSync(f, "utf8")), html: false })),
  ];
  for (const { f, refs, html } of files) {
    const page = urlOf(site.dir, f);
    const base = ORIGIN + page;
    for (const raw of refs) {
      const ref = raw.trim();
      if (!ref || ref === "#" || ref.startsWith("#/") || SKIP.test(ref)) continue;
      let u;
      try { u = new URL(ref, base); } catch (e) { add(failures, `unparseable link "${ref}"`, page); continue; }
      if (u.origin !== ORIGIN) continue; // external
      checked++;
      const hash = decodeURIComponent(u.hash.slice(1));
      const samePage = ref.startsWith("#");
      const res = samePage ? { ok: true, file: f, via: "direct" } : resolvePath(site.dir, u.pathname, redirects);
      const shown = samePage ? ref : u.pathname + u.hash;
      if (!res.ok) { add(failures, `missing ${u.pathname}`, page); continue; }
      if (res.via === "redirect") add(warnings, `${u.pathname} works only via redirect to ${res.target}`, page);
      if (hash && !hash.startsWith("/") && res.file.endsWith(".html") && !idsIn(res.file).has(hash))
        add(failures, `missing anchor ${shown} (no id="${hash}")`, page);
    }
  }
} finally {
  site.cleanup();
}

const list = (map) => [...map].sort().forEach(([k, pages]) => console.log(`  ${k}\n      from: ${[...pages].sort().join(", ")}`));
console.log(`Link check${dirArg ? " of " + dirArg : ""}: ${checked} internal links checked`);
if (warnings.size) { console.log(`\nWarnings (${warnings.size}): link directly instead`); list(warnings); }
if (failures.size) { console.log(`\nBroken (${failures.size}):`); list(failures); }
console.log(`\nPassed: ${failures.size ? "no" : "yes"}  Broken: ${failures.size}  Warnings: ${warnings.size}`);
process.exit(failures.size ? 1 : 0);
