/**
 * Accessibility scan (WCAG 2.2 AA, CLAUDE.md). Builds the site fresh, serves it the way
 * npm run preview:cf does (createSiteServer: _headers incl. the production CSP, and _redirects),
 * and runs axe-core in the installed headless Chrome (chrome-lib.js) on every page, in light and
 * dark, at 390 and 1920px. Fails on any violation of a WCAG A or AA rule up to 2.2
 * (axe tags wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa). Each is reported by rule, with the
 * pages, widths, themes and elements it was found on. axe's "needs review" items are counted,
 * not failed.
 *
 * axe is injected through the DevTools protocol, which the page's CSP doesn't restrict; nothing
 * is added to the site. Light and dark: the color-scheme preference and the saved theme
 * (be-theme) are both set, so the calculator (dark by default) is scanned in light too.
 * Chrome: set CHROME_PATH, or it is looked for in the usual install folders. Fails if not found.
 */
const fs = require("fs");
const { REPO, buildSite, createSiteServer } = require("./site-lib");
const { browserProblem, sitePages, startChrome } = require("./chrome-lib");

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const WIDTHS = [390, 1920];
const SCHEMES = ["light", "dark"];

(async () => {
  const problem = browserProblem();
  if (problem) { console.log("✗ " + problem + "\n\nPassed: 0  Failed: 1"); process.exit(1); }

  const axeSource = fs.readFileSync(require.resolve("axe-core/axe.min.js", { paths: [REPO] }), "utf8");
  const site = buildSite();
  const found = new Map(); // rule id -> { help, impact, url, places: Map(page -> Set("width theme: selector")) }
  let review = 0, scans = 0, error = null, chrome, server;
  try {
    server = createSiteServer(site.dir).listen(0, "127.0.0.1");
    await new Promise((r) => server.on("listening", r));
    const base = `http://127.0.0.1:${server.address().port}`;
    chrome = await startChrome();
    const { cmd, evaluate, open } = chrome;
    const pages = sitePages(site.dir);
    let themeScript = null;

    for (const scheme of SCHEMES) {
      await cmd("Emulation.setEmulatedMedia", { media: "screen", features: [{ name: "prefers-color-scheme", value: scheme }] });
      if (themeScript) await cmd("Page.removeScriptToEvaluateOnNewDocument", { identifier: themeScript });
      ({ identifier: themeScript } = await cmd("Page.addScriptToEvaluateOnNewDocument",
        { source: `try{localStorage.setItem('be-theme','${scheme}')}catch(e){}` }));
      for (const width of WIDTHS) {
        await cmd("Emulation.setDeviceMetricsOverride", { width, height: width < 600 ? 844 : 1080, deviceScaleFactor: 1, mobile: width < 600 });
        for (const p of pages) {
          await open(base + p);
          await evaluate(axeSource + ";0");
          const r = await evaluate(`axe.run(document, { runOnly: { type: "tag", values: ${JSON.stringify(TAGS)} }, resultTypes: ["violations"] })
            .then(r => ({ incomplete: r.incomplete.length, violations: r.violations.map(v => ({ id: v.id, help: v.help, impact: v.impact, url: v.helpUrl,
              nodes: v.nodes.map(n => n.target.join(" ")) })) }))`);
          scans++;
          review += r.incomplete;
          for (const v of r.violations) {
            if (!found.has(v.id)) found.set(v.id, { help: v.help, impact: v.impact, url: v.url, places: new Map() });
            const places = found.get(v.id).places;
            if (!places.has(p)) places.set(p, new Set());
            for (const n of v.nodes) places.get(p).add(`${width}px ${scheme}: ${n}`);
          }
        }
      }
    }
    console.log(`axe-core: ${scans} scans (${pages.length} pages x ${WIDTHS.join(" and ")}px x light and dark), WCAG A and AA up to 2.2`);
  } catch (e) {
    error = e;
  } finally {
    if (chrome) await chrome.close();
    if (server) server.close();
    site.cleanup();
  }
  if (error) { console.log("✗ Accessibility scan could not run: " + error.message + "\n\nPassed: 0  Failed: 1"); process.exit(1); }

  const order = { critical: 0, serious: 1, moderate: 2, minor: 3 };
  for (const [id, v] of [...found].sort((a, b) => (order[a[1].impact] ?? 9) - (order[b[1].impact] ?? 9) || b[1].places.size - a[1].places.size)) {
    console.log(`\n✗ ${id} (${v.impact}): ${v.help}. ${v.places.size} page${v.places.size === 1 ? "" : "s"}. ${v.url}`);
    for (const [page, where] of [...v.places].sort()) {
      console.log(`    ${page}`);
      for (const w of [...where].sort()) console.log(`        ${w}`);
    }
  }
  console.log(`\nNeeds review (not failed): ${review} axe items across all scans`);
  console.log(`Passed: ${found.size ? "no" : "yes"}  Rules failed: ${found.size}`);
  process.exit(found.size ? 1 : 0);
})();
