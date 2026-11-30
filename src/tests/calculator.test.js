/**
 * v0.9 calculator at /calculator/ (built from content/calculator/index.njk), plus the Home
 * forwarding script for old calculator links (NAV-002).
 * Loads the page in jsdom with its real scripts. Not a spec conformance suite:
 * the engine tests in engine.spec.test.js still cover the v0.7 engine.
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { JSDOM, ResourceLoader, VirtualConsole } = require("jsdom");

const PUBLIC = path.join(__dirname, "../../public");
// The page is an Eleventy template, so build the site once into a temporary folder and load from it.
const { buildSite } = require("./site-lib");
const site = buildSite();
process.on("exit", () => site.cleanup());
let pass = 0, fail = 0;
const check = (c, m) => { c ? pass++ : fail++; console.log((c ? "✓ " : "✗ ") + m); };

class Loader extends ResourceLoader {
  fetch(url) { return Promise.resolve(fs.readFileSync(path.join(site.dir, decodeURIComponent(new URL(url).pathname)))); }
}

async function load(address) {
  const errors = [];
  const vc = new VirtualConsole();
  vc.on("jsdomError", (e) => errors.push(e.message));
  const dom = new JSDOM(fs.readFileSync(path.join(site.dir, "calculator/index.html"), "utf8"), {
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
  // Interim header: Home, Units, Theme, Reset; no Share button (FUNC-011 deferred to the redesign)
  const util = [...d.querySelectorAll(".utilities > *")].map((x) => x.id || x.getAttribute("href"));
  check(JSON.stringify(util) === JSON.stringify(["/", "/gears/", "units", "themeToggle", "reset"]), "header controls in order Home, Gears, Units, Theme, Reset (" + util.join(", ") + ")");
  const home = d.querySelector(".utilities a.home-link");
  check(home && home.getAttribute("href") === "/" && home.textContent.trim() === "Home" && home.querySelector("svg[aria-hidden='true']"),
    "Home link goes to / with a house icon and visible text");
  const gears = d.querySelector('.utilities a.home-link[href="/gears/"]');
  check(gears && gears.textContent.trim() === "Gears" && gears.querySelector("svg[aria-hidden='true']"),
    "Gears link goes to /gears/ with a gear icon and visible text, styled like Home");
  check(!d.getElementById("shareButton") && !d.getElementById("shareDialog"), "no Share button or share dialog");
  // Footer: only pages that exist (all five now, with /gears/ built)
  const foot = [...d.querySelectorAll("footer.calc-footer ul a")].map((x) => x.getAttribute("href"));
  check(JSON.stringify(foot) === JSON.stringify(["/", "/bikes/", "/gears/", "/accessories/", "/safety/"]), "footer links Home, Types of Bikes, Gears, Accessories, Safety (" + foot.join(" ") + ")");
  // CALC-S07: privacy note, exact text from docs/copy/copy-batch-2.md, linking to /privacy/
  const note = d.querySelector("footer.calc-footer .calc-privacy");
  check(note && note.textContent.trim() === "Your numbers stay in your browser. Nothing you enter is sent to us. Privacy" && note.querySelector("a[href='/privacy/']"),
    "privacy note in the footer, word for word, with a Privacy link");
  check(!/Privacy: this site remembers/.test(d.body.innerHTML), "old privacy wording is gone");
  // A share link the way the old Share button made it, on the Compare screen
  d.querySelector('a[data-mode="compare"]').click();
  const shared = new URL("https://site.test/calculator/");
  shared.searchParams.set("state", a.dom.window.eval("JSON.stringify(serializeState())"));
  shared.hash = "#/compare";
  a.dom.window.close();

  // That link opens with the saved setup
  const b = await load(shared.pathname + shared.search + shared.hash);
  const status = b.dom.window.document.getElementById("status").textContent;
  check(b.errors.length === 0 && /Shared setup loaded/.test(status), "?state= share link loads at /calculator/ (status: " + status.trim() + ")");
  b.dom.window.close();

  // QUIZ-05: the quiz's Plan a Climb links open on Plan a Climb with the right setup
  const Quiz = require("../../public/assets/js/quiz-engine.js");
  const expected = { road: "Road · 2×12", gravel: "Gravel · 2×10", hardtail: "Mountain · 1×12", city: "Gravel · 2×10" };
  for (const [type, label] of Object.entries(expected)) {
    const u = new URL(Quiz.climbLink(type), "https://site.test");
    const c = await load(u.pathname + u.search + u.hash);
    const cd = c.dom.window.document;
    const st = cd.getElementById("status").textContent;
    const opt = cd.getElementById("preset").selectedOptions[0];
    check(c.errors.length === 0 && /Shared setup loaded/.test(st) && !cd.getElementById("climb").hidden && opt && opt.textContent.startsWith(label),
      `quiz climb link for ${type} opens Plan a Climb with ${label} (status: ${st.trim()}; setup: ${opt ? opt.textContent : "none"})`);
    c.dom.window.close();
  }

  // CALC-S04: content-page preset links, taken from the built pages, open the right screen and setup
  const presetLinks = [
    ["bikes/road/index.html", "Explore a road bike's gears", "understanding", "Road · 2×12", [50, 17], null],
    ["bikes/road/index.html", "Check yours against your hills", "climb", "Road · 2×12", [34, 28], null],
    ["bikes/mountain/index.html", "Explore a mountain bike's gears", "understanding", "Mountain · 1×12", [32, 21], null],
    ["choose/used/index.html", "Compare two bikes", "compare", "Road · 2×11", [34, 28], [34, 34]],
  ];
  for (const [page, text, screen, label, sel, selB] of presetLinks) {
    const html = fs.readFileSync(path.join(site.dir, page), "utf8");
    const m = html.match(new RegExp('<a href="(/calculator/\\?state=[^"]+)">' + text.replace(/'/g, "(?:'|&#39;)") + "</a>"));
    if (!m) { check(false, `${page}: "${text}" is a ?state= calculator link`); continue; }
    const u = new URL(m[1].replace(/&amp;/g, "&"), "https://site.test");
    const c = await load(u.pathname + u.search + u.hash);
    const cd = c.dom.window.document, st = cd.getElementById("status").textContent;
    const s = JSON.parse(c.dom.window.eval("JSON.stringify(serializeState())"));
    const opt = cd.getElementById("preset").selectedOptions[0];
    const ok = c.errors.length === 0 && /Shared setup loaded/.test(st) && !cd.getElementById(screen).hidden && s.screen === screen
      && opt && opt.textContent.startsWith(label) && JSON.stringify(s.active.selectedTeeth) === JSON.stringify(sel)
      && (selB ? s.comparison && JSON.stringify(s.comparison.selectedTeeth) === JSON.stringify(selB) && s.comparison.data.sourceId === "road_current_5034" : !s.comparison);
    check(ok, `${page}: "${text}" opens ${screen} with ${label} in ${sel.join("×")}${selB ? " vs Road · 2×12 in " + selB.join("×") : ""} (status: ${st.trim()}; setup: ${opt ? opt.textContent : "none"}; gear: ${s.active.selectedTeeth})`);
    c.dom.window.close();
  }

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
