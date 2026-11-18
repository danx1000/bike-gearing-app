/**
 * v0.9 calculator at /calculator/ (public/calculator/index.html), plus the Home
 * forwarding script for old calculator links (NAV-002).
 * Loads the page in jsdom with its real scripts. Not a spec conformance suite:
 * the engine tests in engine.spec.test.js still cover the v0.7 engine.
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { JSDOM, ResourceLoader, VirtualConsole } = require("jsdom");

const PUBLIC = path.join(__dirname, "../../public");
let pass = 0, fail = 0;
const check = (c, m) => { c ? pass++ : fail++; console.log((c ? "✓ " : "✗ ") + m); };

class Loader extends ResourceLoader {
  fetch(url) { return Promise.resolve(fs.readFileSync(path.join(PUBLIC, decodeURIComponent(new URL(url).pathname)))); }
}

async function load(address) {
  const errors = [];
  const vc = new VirtualConsole();
  vc.on("jsdomError", (e) => errors.push(e.message));
  const dom = new JSDOM(fs.readFileSync(path.join(PUBLIC, "calculator/index.html"), "utf8"), {
    url: "https://site.test" + address, runScripts: "dangerously", resources: new Loader(),
    pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      w.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
      w.HTMLCanvasElement.prototype.getContext = () => null;
      // Browser features jsdom lacks. The calculator uses TextEncoder to size share links.
      w.TextEncoder = TextEncoder;
      w.scrollTo = () => {};
      w.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
    },
  });
  await new Promise((r) => dom.window.addEventListener("load", r));
  await new Promise((r) => setTimeout(r, 100));
  return { dom, errors };
}

(async () => {
  // The calculator itself
  const a = await load("/calculator/");
  const d = a.dom.window.document;
  check(a.errors.length === 0, "loads at /calculator/ with no script errors" + (a.errors.length ? ": " + a.errors.join(" | ") : ""));
  check(d.querySelectorAll("#preset option").length > 0, "preset list fills");
  check(d.querySelector("a.brand") && d.querySelector("a.brand").getAttribute("href") === "/", "logo links to the site home (/)");
  check(!d.querySelector("a.brand[data-nav]"), "logo is not captured by the calculator's screen navigation");
  check(d.documentElement.dataset.theme === "dark", "starts in the dark theme with no saved choice");
  // Make a share link with the calculator's own Share button, on the Compare screen
  d.querySelector('a[data-mode="compare"]').click();
  d.getElementById("shareButton").click();
  const shared = new URL(d.getElementById("shareValue").value);
  check(shared.pathname === "/calculator/" && shared.searchParams.has("state") && shared.hash === "#/compare",
    "Share button makes a /calculator/?state=...#/compare link");
  a.dom.window.close();

  // That link opens with the saved setup
  const b = await load(shared.pathname + shared.search + shared.hash);
  const status = b.dom.window.document.getElementById("status").textContent;
  check(b.errors.length === 0 && /Shared setup loaded/.test(status), "?state= share link loads at /calculator/ (status: " + status.trim() + ")");
  b.dom.window.close();

  // Home forwarding script
  const code = fs.readFileSync(path.join(PUBLIC, "assets/js/forward-calculator.js"), "utf8");
  const forward = (search, hash) => {
    let to = null;
    vm.runInNewContext(code, { window: { location: { search, hash, replace(u) { to = u; } } } });
    return to;
  };
  check(forward("", "#/explore") === "/calculator/#/explore", "/#/explore forwards to /calculator/#/explore");
  check(forward("", "#/") === "/calculator/#/", "/#/ forwards to /calculator/#/");
  check(forward("?state=%7B%7D", "#/compare") === "/calculator/?state=%7B%7D#/compare", "/?state=...#/compare forwards with state and screen");
  check(forward("?state=%7B%7D", "") === "/calculator/?state=%7B%7D", "/?state=... with no screen forwards");
  check(forward("", "") === null, "plain / stays on Home");
  check(forward("", "#main") === null, "same-page anchors on Home (#main) do not forward");

  console.log(`\nPassed: ${pass}  Failed: ${fail}`);
  process.exit(fail ? 1 : 0);
})();
