/**
 * Shared helpers for the built-site checks (links.test.js, routes.test.js).
 * buildSite() runs Eleventy into a fresh temporary folder, so a check never
 * passes on a stale _site/ and never collides with a running dev server.
 * Plain Node only: no dependencies (SEC-007).
 */
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const REPO = path.join(__dirname, "../..");
const ORIGIN = "https://site.test";

function buildSite() {
  // Windows: from a wrongly cased path (C:\github for C:\GitHub), Eleventy finds no templates and builds 0 pages.
  const real = fs.realpathSync.native(REPO); if (REPO.replace(/^[a-z]:/, (d) => d.toUpperCase()) !== real) throw new Error(`Run from ${real}: the folder name's letter case matters for Eleventy (now running from ${REPO}).`);
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "be-site-"));
  const cli = path.join(REPO, "node_modules/@11ty/eleventy/cmd.cjs");
  const r = spawnSync(process.execPath, [cli, `--output=${out}`, "--quiet"], { cwd: REPO, encoding: "utf8" });
  if (r.status !== 0) {
    console.error(r.stdout, r.stderr);
    throw new Error("Eleventy build failed");
  }
  return { dir: out, cleanup: () => fs.rmSync(out, { recursive: true, force: true }) };
}

function walk(dir, ext) {
  const found = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) found.push(...walk(p, ext));
    else if (p.endsWith(ext)) found.push(p);
  }
  return found;
}

// _redirects lines: "from to [status]". Status defaults to 302. Supports * splats and :placeholders.
function readRedirects() {
  const file = path.join(REPO, "public/_redirects");
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, "utf8").split(/\r?\n/)
    .map((l) => l.trim()).filter((l) => l && !l.startsWith("#"))
    .map((l) => {
      const [from, to, status = "302"] = l.split(/\s+/);
      const re = new RegExp("^" + from.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "(.*)").replace(/:[A-Za-z]\w*/g, "([^/]+)") + "$");
      return { from, to, status: Number(status.replace("!", "")), re };
    });
}

/** Returns the built file a URL path maps to, or null. "/a/" means "/a/index.html". */
function fileFor(siteDir, urlPath) {
  let p = urlPath;
  try { p = decodeURIComponent(p); } catch (e) { /* keep raw */ }
  if (p.endsWith("/")) p += "index.html";
  const f = path.join(siteDir, ...p.split("/").filter(Boolean));
  return fs.existsSync(f) && fs.statSync(f).isFile() ? f : null;
}

/**
 * Resolves a same-origin URL path against the build.
 * { ok, file, via } where via is "direct", "rewrite" (200 rule: passes),
 * "redirect" (3xx rule or missing trailing slash: works, but should link directly), or null.
 */
function resolvePath(siteDir, urlPath, redirects) {
  const direct = fileFor(siteDir, urlPath);
  if (direct) return { ok: true, file: direct, via: "direct" };
  for (const r of redirects) {
    const m = urlPath.match(r.re);
    if (!m) continue;
    const target = r.to.replace(/:splat/g, m[1] || "");
    const file = fileFor(siteDir, target);
    if (!file) return { ok: false, file: null, via: null };
    return { ok: true, file, via: r.status === 200 ? "rewrite" : "redirect", target };
  }
  if (!urlPath.endsWith("/")) {
    const file = fileFor(siteDir, urlPath + "/");
    if (file) return { ok: true, file, via: "redirect", target: urlPath + "/" };
  }
  return { ok: false, file: null, via: null };
}

const idCache = new Map();
function idsIn(file) {
  if (!idCache.has(file)) {
    const html = fs.readFileSync(file, "utf8");
    idCache.set(file, new Set([...html.matchAll(/\sid\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1])));
  }
  return idCache.get(file);
}

/** Path of a built file as a site URL, e.g. bikes/index.html -> /bikes/index.html */
function urlOf(siteDir, file) {
  return "/" + path.relative(siteDir, file).split(path.sep).join("/");
}

module.exports = { REPO, ORIGIN, buildSite, walk, readRedirects, resolvePath, idsIn, urlOf };
