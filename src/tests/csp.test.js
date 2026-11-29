/**
 * Content Security Policy check. Builds the site fresh, serves it with public/_headers and
 * public/_redirects applied (createSiteServer in site-lib.js, the rules Cloudflare Pages applies,
 * including the production CSP), and loads every built page in the Chrome installed on this
 * computer (chrome-lib.js), in light and dark. Fails on any CSP violation, on a page served
 * without the CSP header, or on a script error.
 *
 * Also loads the calculator's screens (hash routes) and a Bike Finder result path (a 200 rewrite).
 *
 * Chrome: set CHROME_PATH, or it is looked for in the usual install folders. The check fails,
 * rather than skips, when Chrome isn't found, so it can't pass without running.
 * Plain Node only (Node 22+ for the built-in WebSocket): no dependencies (SEC-007).
 */
const { buildSite, readHeaders, createSiteServer } = require("./site-lib");
const { browserProblem, sitePages, startChrome } = require("./chrome-lib");

let pass = 0, fail = 0;
const check = (c, m) => { c ? pass++ : fail++; if (!c) console.log("✗ " + m); };
const done = () => { console.log(`\nPassed: ${pass}  Failed: ${fail}`); process.exit(fail ? 1 : 0); };

(async () => {
  const problem = browserProblem();
  check(!problem, problem);
  if (fail) return done();

  const csp = Object.assign({}, ...readHeaders().map((r) => r.headers))["Content-Security-Policy"];
  check(!!csp, "public/_headers sets a Content-Security-Policy");
  const site = buildSite();
  let chrome, server;
  try {
    server = createSiteServer(site.dir).listen(0, "127.0.0.1");
    await new Promise((r) => server.on("listening", r));
    const base = `http://127.0.0.1:${server.address().port}`;
    chrome = await startChrome();
    const { cmd, evaluate, open, events } = chrome;
    // Violations the page reports to itself (with the blocked source and a sample).
    await cmd("Page.addScriptToEvaluateOnNewDocument", { source:
      "window.__csp=[];document.addEventListener('securitypolicyviolation',e=>__csp.push(e.effectiveDirective+' blocked '+(e.blockedURI||'?')+(e.sample?' ('+e.sample.slice(0,60)+')':'')+(e.lineNumber?' at line '+e.lineNumber:'')))" });

    const pages = sitePages(site.dir);
    for (const scheme of ["light", "dark"]) {
      await cmd("Emulation.setEmulatedMedia", { media: "screen", features: [{ name: "prefers-color-scheme", value: scheme }] });
      for (const p of pages) {
        await open(base + p);
        const own = await evaluate("window.__csp||[]");
        const logged = events.filter((e) => e.method === "Log.entryAdded" && /Content Security Policy|Refused to/i.test(e.params.entry.text))
          .map((e) => e.params.entry.text.slice(0, 200));
        const errors = events.filter((e) => e.method === "Runtime.exceptionThrown")
          .map((e) => (e.params.exceptionDetails.exception || {}).description || e.params.exceptionDetails.text);
        const doc = events.find((e) => e.method === "Network.responseReceived" && e.params.type === "Document");
        const docCsp = doc && Object.entries(doc.params.response.headers).find(([k]) => k.toLowerCase() === "content-security-policy");
        const label = `${p} (${scheme})`;
        check(docCsp && docCsp[1] === csp, `${label}: served with the production CSP`);
        check(own.length === 0 && logged.length === 0, `${label}: CSP violations:\n    ${[...new Set([...own, ...logged])].join("\n    ")}`);
        check(errors.length === 0, `${label}: script errors:\n    ${errors.join("\n    ")}`);
      }
    }
    console.log(`Loaded ${pages.length} pages in light and dark under: ${csp}`);
  } catch (e) {
    check(false, "CSP check could not run: " + e.message);
  } finally {
    if (chrome) await chrome.close();
    if (server) server.close();
    site.cleanup();
  }
  done();
})();
