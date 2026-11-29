/**
 * Content Security Policy check. Builds the site fresh, serves it with the response headers from
 * public/_headers (the same rules Cloudflare Pages applies, including the production CSP), and
 * loads every built page in the Chrome installed on this computer. Fails on any CSP violation,
 * on a page served without the CSP header, or on a script error.
 *
 * Also loads the calculator's screens (hash routes) and a Bike Finder result path (a 200 rewrite).
 *
 * Chrome: set CHROME_PATH, or it is looked for in the usual install folders. The check fails,
 * rather than skips, when Chrome isn't found, so it can't pass without running.
 * Plain Node only (Node 22+ for the built-in WebSocket): no dependencies (SEC-007).
 */
const fs = require("fs");
const os = require("os");
const path = require("path");
const http = require("http");
const { spawn } = require("child_process");
const { REPO, buildSite, walk, urlOf, readRedirects, resolvePath } = require("./site-lib");

let pass = 0, fail = 0;
const check = (c, m) => { c ? pass++ : fail++; if (!c) console.log("✗ " + m); };
const done = () => { console.log(`\nPassed: ${pass}  Failed: ${fail}`); process.exit(fail ? 1 : 0); };

function findChrome() {
  const env = process.env;
  const candidates = [
    env.CHROME_PATH,
    env.PROGRAMFILES && path.join(env.PROGRAMFILES, "Google/Chrome/Application/chrome.exe"),
    env["PROGRAMFILES(X86)"] && path.join(env["PROGRAMFILES(X86)"], "Google/Chrome/Application/chrome.exe"),
    env.LOCALAPPDATA && path.join(env.LOCALAPPDATA, "Google/Chrome/Application/chrome.exe"),
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser",
  ];
  return candidates.find((p) => p && fs.existsSync(p));
}

// public/_headers: a path pattern line, then indented "Name: value" lines. * matches anything.
function readHeaders() {
  const rules = [];
  let cur = null;
  for (const line of fs.readFileSync(path.join(REPO, "public/_headers"), "utf8").split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    if (!/^\s/.test(line)) {
      const re = new RegExp("^" + line.trim().replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/:[A-Za-z]\w*/g, "[^/]+") + "$");
      rules.push((cur = { re, headers: {} }));
    } else if (cur) {
      const i = line.indexOf(":");
      cur.headers[line.slice(0, i).trim()] = line.slice(i + 1).trim();
    }
  }
  return rules;
}

const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript",
  ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg",
  ".ico": "image/x-icon", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json", ".txt": "text/plain", ".xml": "application/xml" };

(async () => {
  const chromePath = findChrome();
  check(!!chromePath, "Chrome not found. Install Google Chrome or set CHROME_PATH to its executable.");
  check(typeof WebSocket === "function", `Node ${process.version} has no built-in WebSocket. Use Node 22 or later.`);
  if (fail) return done();

  const rules = readHeaders();
  const csp = Object.assign({}, ...rules.map((r) => r.headers))["Content-Security-Policy"];
  check(!!csp, "public/_headers sets a Content-Security-Policy");
  const redirects = readRedirects();
  const site = buildSite();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "be-chrome-"));
  let chrome, server;
  try {
    server = http.createServer((req, res) => {
      const url = req.url.split("?")[0];
      const hit = resolvePath(site.dir, url, redirects);
      const headers = {};
      for (const r of rules) if (r.re.test(url)) Object.assign(headers, r.headers);
      if (!hit.ok) { res.writeHead(404, headers); return res.end(); }
      headers["Content-Type"] = TYPES[path.extname(hit.file)] || "application/octet-stream";
      res.writeHead(200, headers);
      fs.createReadStream(hit.file).pipe(res);
    }).listen(0, "127.0.0.1");
    await new Promise((r) => server.on("listening", r));
    const base = `http://127.0.0.1:${server.address().port}`;

    chrome = spawn(chromePath, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`,
      "--no-first-run", "--no-default-browser-check", "--disable-extensions", "about:blank"]);
    const wsUrl = await new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error("Chrome did not start within 30 seconds")), 30000);
      chrome.stderr.on("data", (d) => { const m = String(d).match(/ws:\/\/\S+/); if (m) { clearTimeout(t); resolve(m[0]); } });
      chrome.on("exit", (code) => reject(new Error("Chrome exited with code " + code)));
    });
    const ws = new WebSocket(wsUrl);
    await new Promise((r, j) => { ws.addEventListener("open", r); ws.addEventListener("error", j); });
    let id = 0;
    const waiting = new Map(), events = [];
    ws.addEventListener("message", (e) => {
      const m = JSON.parse(e.data);
      if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } else events.push(m);
    });
    const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
      const i = ++id;
      waiting.set(i, (m) => (m.error ? reject(new Error(method + ": " + m.error.message)) : resolve(m.result)));
      ws.send(JSON.stringify({ id: i, method, params, sessionId }));
    });
    const { targetId } = await send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const cmd = (m, p) => send(m, p, sessionId);
    for (const d of ["Page.enable", "Runtime.enable", "Log.enable", "Network.enable"]) await cmd(d);
    // Violations the page reports to itself (with the blocked source and a sample).
    await cmd("Page.addScriptToEvaluateOnNewDocument", { source:
      "window.__csp=[];document.addEventListener('securitypolicyviolation',e=>__csp.push(e.effectiveDirective+' blocked '+(e.blockedURI||'?')+(e.sample?' ('+e.sample.slice(0,60)+')':'')+(e.lineNumber?' at line '+e.lineNumber:'')))" });

    const pages = walk(site.dir, ".html").map((f) => urlOf(site.dir, f).replace(/\/index\.html$/, "/")).sort();
    // The calculator draws each screen from its hash route; a Bike Finder result is a rewrite.
    pages.push("/calculator/#/explore", "/calculator/#/climb", "/choose/result/example/");
    const screens = ["light", "dark"];

    for (const scheme of screens) {
      await cmd("Emulation.setEmulatedMedia", { media: "screen", features: [{ name: "prefers-color-scheme", value: scheme }] });
      for (const p of pages) {
        await cmd("Page.navigate", { url: "about:blank" }); // a fresh document even for hash-only changes
        await new Promise((r) => setTimeout(r, 50));
        events.length = 0;
        await cmd("Page.navigate", { url: base + p });
        const start = Date.now();
        while (!events.some((e) => e.method === "Page.loadEventFired") && Date.now() - start < 15000) await new Promise((r) => setTimeout(r, 25));
        // Let late work (fonts, deferred scripts, timers) run, then collect.
        await cmd("Runtime.evaluate", { expression: "document.fonts.ready.then(()=>new Promise(r=>setTimeout(r,150)))", awaitPromise: true });
        const own = (await cmd("Runtime.evaluate", { expression: "window.__csp||[]", returnByValue: true })).result.value;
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
    await send("Browser.close").catch(() => {});
    ws.close();
  } catch (e) {
    check(false, "CSP check could not run: " + e.message);
  } finally {
    if (chrome && chrome.exitCode === null) chrome.kill();
    if (server) server.close();
    site.cleanup();
    try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch (e) { /* Chrome may still hold a file */ }
  }
  done();
})();
