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
  // V10-01: no separate setup chooser; each preset picker has its own control group
  d.querySelector('a[data-mode="compare"]').click();
  const w = a.dom.window, ev = (x) => w.eval(x), wait = (ms) => new Promise((r) => setTimeout(r, ms));
  check(!d.getElementById("setupChooser") && !["findSetup", "findA", "findB", "gxChange", "exploreGearing", "knowGearing"].some((id) => d.getElementById(id))
    && !/Find a setup|Change setup|I know my gearing|exploring options/.test(d.body.textContent), "V10-01: no setup chooser, Find a setup, Change setup, or exploring/know-my-gearing toggle");
  for (const [sel, edit, wheel, name] of [["preset", "editCustom", "presetWheel", "Explore Gears"], ["setupA", "editA", "setupAWheel", "Current Setup card"],
    ["setupB", "editB", "setupBWheel", "Comparison Setup card"], ["gxPreset", "gxEdit", "gxPresetWheel", "Gears Explained"]]) {
    const s = d.getElementById(sel), g = s && s.closest(".setup-choice, .setup-group, .gx-setup");
    const help = g && g.querySelector("details.identify summary");
    check(g && s.options.length > 0 && g.contains(d.getElementById(edit)) && g.contains(d.getElementById(wheel)) && help && help.textContent === "Help me identify my gearing"
      && /^Wheel\/tire: /.test(d.getElementById(wheel).textContent),
      `V10-01: ${name} has the preset dropdown, Edit, the wheel/tire line and "Help me identify my gearing" in one group`);
  }
  check(d.getElementById("copyCurrent").closest(".setup-group") === d.getElementById("setupB").closest(".setup-group"), "MATCH-003: Start from Current Setup sits in the Comparison card's picker group");
  // V10-04: Edit dialog help, word for word, without the cassette-list words until the picker exists (V10-03)
  const rear = d.getElementById("rearHelp"), paras = rear ? [...rear.querySelectorAll("p")].map((p) => p.textContent) : [];
  check(d.querySelector("#customEditor details.identify") && paras.length === 3 && rear.querySelector("p:first-child > strong:first-child").textContent === "Not sure of every sprocket?"
    && paras[0] === 'Not sure of every sprocket? Most spec sheets only list the range, like "11-34." Get the smallest and largest numbers right; they set your easiest and hardest gears, and those are what matter most for climbing and for top speed. Then make sure you have the right number of sprockets (count them, or check the "speeds," like 11-speed).'
    && paras[1] === "If you don't know the middle sizes, fill in your best guess. Results for your easiest and hardest gears will be exact. Results for gears in between will be close, not exact."
    && paras[2] === "Want to be sure? Each sprocket has its tooth count stamped on its face."
    && d.getElementById("customRear").closest("div").contains(rear), "V10-04: Edit dialog has the identify help and the three-paragraph rear sprocket help under the rear field");
  const pick = (id, value) => { const s = d.getElementById(id); s.focus(); s.value = value; s.dispatchEvent(new w.Event("change", { bubbles: true })); return s; };
  const radios = (id) => [...d.querySelectorAll(`#${id} input[type=radio]`)];
  const checkedValue = (id) => (radios(id).find((r) => r.checked) || {}).value;
  // AT-063: a Mountain preset compared with a Road Current Setup defaults to its own 61-622 wheel
  const before = ev("current().tire.join('-')");
  pick("setupB", "mtb_51");
  check(before === "28-622" && radios("setupBWheel").length === 2 && checkedValue("setupBWheel") === "typical" && ev("state.comparison.B.data.tire.join('-')") === "61-622",
    "AT-063: Mountain preset as Comparison Setup with Road Current Setup shows the wheel choice, defaulting to the preset's 61-622 wheel");
  radios("setupBWheel").find((r) => r.value === "keep").click();
  check(ev("state.comparison.B.data.tire.join('-')") === "28-622" && checkedValue("setupBWheel") === "keep" && /^Wheel\/tire set to 700×28c/.test(d.getElementById("status").textContent),
    "SETUP-005: switching the radio applies the kept wheel at once and says so");
  // SETUP-006: choosing Current Setup keeps the current wheel by default, on every Current Setup picker
  pick("preset", "mtb_52");
  check(["presetWheel", "setupAWheel", "gxPresetWheel"].every((id) => radios(id).length === 2 && checkedValue(id) === "keep") && ev("current().tire.join('-')") === "28-622",
    "SETUP-006: a Mountain preset for Current Setup keeps the current wheel by default, shown beside all three Current Setup pickers");
  // Identical sizes: one line, no radios
  pick("preset", "road_old_28");
  check(radios("presetWheel").length === 0 && d.getElementById("presetWheel").textContent === "Wheel/tire: 700×28c (ISO 28-622)", "SETUP-006: identical sizes show one line and no radio group");
  // A11Y-003: focus stays on the dropdown and one polite message says what changed
  const liveBefore = d.getElementById("liveResults").textContent;
  const s = pick("preset", "gravel_1x40");
  const label = ev("presets.gravel_1x40.name"), others = [...d.querySelectorAll("[aria-live]")];
  check(d.activeElement === s && d.getElementById("status").textContent === `Loaded ${label}. Wheel/tire: 700×28c (ISO 28-622).` && /^Loaded Gravel · 1×\d+ · Front 40 · Rear \d+–44\.$/.test(`Loaded ${label}.`)
    && others.length > 0 && others.every((r) => r.getAttribute("aria-live") === "off"),
    `A11Y-003: loading a preset keeps focus on the dropdown and announces once ("${d.getElementById("status").textContent}"), other live regions muted`);
  await wait(800);
  check(others.every((r) => r.getAttribute("aria-live") === "polite") && d.getElementById("liveResults").textContent === liveBefore, "A11Y-003: no second results announcement follows, and the live regions are restored");
  // A custom setup a preset replaces stays in the dropdown as "Custom · …"
  d.getElementById("editCustom").click();
  d.getElementById("frontCount").value = "2"; d.getElementById("customFront").value = "34,50"; d.getElementById("customRear").value = "11,12,13,14,15,16,17,19,21,24,28";
  d.getElementById("customForm").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  const customName = ev("customLabel(current())");
  pick("preset", "road_old_28");
  const saved = [...d.getElementById("preset").options].find((o) => o.value === "last-custom");
  check(ev("current().sourceId") === "road_old_28" && saved && saved.textContent === customName && /^Custom · 2×11/.test(customName), `after a preset replaces a custom setup, the dropdown keeps "${customName}"`);
  pick("preset", "last-custom");
  check(ev("current().sourceId") === null && ev("current().rear.join()") === "11,12,13,14,15,16,17,19,21,24,28" && d.getElementById("status").textContent === `Loaded ${customName}.`,
    "choosing the kept custom setup restores it");

  // A share link the way the old Share button made it, on the Compare screen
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
