/**
 * Shared headless Chrome for the browser checks (csp.test.js, a11y.test.js): finds the installed
 * Chrome, starts it, and drives one tab over the Chrome DevTools protocol.
 * Chrome: set CHROME_PATH, or it is looked for in the usual install folders.
 * Plain Node only (Node 22+ for the built-in WebSocket): no dependencies (SEC-007).
 */
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");
const { walk, urlOf } = require("./site-lib");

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

/** Why the browser checks can't run here, or null. They fail (not skip) on this. */
function browserProblem() {
  if (!findChrome()) return "Chrome not found. Install Google Chrome or set CHROME_PATH to its executable.";
  if (typeof WebSocket !== "function") return `Node ${process.version} has no built-in WebSocket. Use Node 22 or later.`;
  return null;
}

/** Every built page, plus the calculator's screens (hash routes) and a Bike Finder result (a rewrite). */
function sitePages(siteDir) {
  const pages = walk(siteDir, ".html").map((f) => urlOf(siteDir, f).replace(/\/index\.html$/, "/")).sort();
  pages.push("/calculator/#/explore", "/calculator/#/climb", "/choose/result/example/");
  return pages;
}

/**
 * Starts headless Chrome with one tab. Returns { cmd, evaluate, open, events, close }:
 * cmd(method, params) sends a DevTools command to the tab; evaluate(expr) returns its value;
 * open(url) loads a fresh document, waits for load, fonts and late work, and leaves that page's
 * events in `events`; close() shuts Chrome and removes its temporary profile.
 */
async function startChrome() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "be-chrome-"));
  const chrome = spawn(findChrome(), ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`,
    "--no-first-run", "--no-default-browser-check", "--disable-extensions", "about:blank"]);
  let ws;
  const close = async () => {
    if (ws && ws.readyState === 1) { await send("Browser.close").catch(() => {}); ws.close(); }
    if (chrome.exitCode === null) chrome.kill();
    try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch (e) { /* Chrome may still hold a file */ }
  };
  let id = 0;
  const waiting = new Map(), events = [];
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const i = ++id;
    waiting.set(i, (m) => (m.error ? reject(new Error(method + ": " + m.error.message)) : resolve(m.result)));
    ws.send(JSON.stringify({ id: i, method, params, sessionId }));
  });
  try {
    const wsUrl = await new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error("Chrome did not start within 30 seconds")), 30000);
      chrome.stderr.on("data", (d) => { const m = String(d).match(/ws:\/\/\S+/); if (m) { clearTimeout(t); resolve(m[0]); } });
      chrome.on("exit", (code) => reject(new Error("Chrome exited with code " + code)));
    });
    ws = new WebSocket(wsUrl);
    await new Promise((r, j) => { ws.addEventListener("open", r); ws.addEventListener("error", j); });
    ws.addEventListener("message", (e) => {
      const m = JSON.parse(e.data);
      if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } else events.push(m);
    });
    const { targetId } = await send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const cmd = (m, p) => send(m, p, sessionId);
    for (const d of ["Page.enable", "Runtime.enable", "Log.enable", "Network.enable"]) await cmd(d);
    const evaluate = async (expression) => {
      const r = await cmd("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception || {}).description || r.exceptionDetails.text);
      return r.result.value;
    };
    const open = async (url) => {
      await cmd("Page.navigate", { url: "about:blank" }); // a fresh document even for hash-only changes
      await new Promise((r) => setTimeout(r, 50));
      events.length = 0;
      await cmd("Page.navigate", { url });
      const start = Date.now();
      while (!events.some((e) => e.method === "Page.loadEventFired") && Date.now() - start < 15000) await new Promise((r) => setTimeout(r, 25));
      // Let late work (fonts, deferred scripts, timers) run.
      await evaluate("document.fonts.ready.then(()=>new Promise(r=>setTimeout(r,150)))");
    };
    return { cmd, evaluate, open, events, close };
  } catch (e) {
    await close();
    throw e;
  }
}

module.exports = { findChrome, browserProblem, sitePages, startChrome };
