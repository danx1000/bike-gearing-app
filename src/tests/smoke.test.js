/**
 * Smoke test: loads the real app in a simulated browser and exercises it.
 * This guards the ported prototype against regressions. It is NOT a spec
 * conformance suite. TODO: spec-derived calculation tests (port step 2).
 */
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");

let pass = 0, fail = 0;
const check = (cond, msg) => { cond ? pass++ : fail++; console.log((cond ? "✓ " : "✗ ") + msg); };
const errors = [];

(async () => {
  const vc = new VirtualConsole();
  vc.on("jsdomError", (e) => errors.push(String(e.message || e)));
  vc.on("error", (e) => errors.push(String(e)));

  const dom = await JSDOM.fromFile(path.join(__dirname, "../../public/app/gearing/index.html"), {
    runScripts: "dangerously", resources: "usable", pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      // jsdom lacks these browser APIs; real browsers provide them.
      w.matchMedia = w.matchMedia || ((q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
      const D = w.HTMLDialogElement && w.HTMLDialogElement.prototype;
      if (D && !D.showModal) { D.showModal = function () { this.setAttribute("open", ""); }; D.close = function () { this.removeAttribute("open"); }; }
    },
  });
  const { window } = dom;
  const doc = window.document;
  await new Promise((r) => window.addEventListener("load", r));
  await new Promise((r) => setTimeout(r, 100));

  const text = (id) => (doc.getElementById(id) || {}).textContent || "";
  const click = (el) => el.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));

  check(errors.length === 0, "app loads with no script errors" + (errors.length ? " -> " + errors[0] : ""));
  check(!!doc.getElementById("understandingTitle"), "Understanding Gears view present");
  check(doc.querySelectorAll("#diagram svg").length >= 1, "drivetrain SVG diagram renders");
  check(doc.querySelectorAll("#preset option").length >= 5, "preset picker populated (" + doc.querySelectorAll("#preset option").length + " options)");
  check(text("ratio").trim().length > 0 && text("speed").trim().length > 0, "results populated: ratio=" + text("ratio").trim() + " speed=" + text("speed").trim());

  // Shift rear gear and confirm the results respond
  const before = text("ratio");
  const btn = doc.getElementById("rearLarger");
  if (btn && !btn.disabled) click(btn);
  check(text("ratio") !== before, "shifting the rear gear changes the gear ratio (" + before.trim() + " -> " + text("ratio").trim() + ")");

  // Mode navigation
  for (const mode of ["compare", "climb", "understanding"]) {
    const nav = doc.querySelector('nav button[data-mode="' + mode + '"]');
    click(nav);
    check(nav.getAttribute("aria-pressed") === "true", "navigation switches to " + mode);
  }

  // Compare view populated
  click(doc.querySelector('nav button[data-mode="compare"]'));
  check(text("compareGearA").trim().length > 0, "Compare view shows Setup A gear");

  // Climb view produces a result
  click(doc.querySelector('nav button[data-mode="climb"]'));
  check(text("climbSpeed").trim().length > 0, "Climb view shows estimated speed: " + text("climbSpeed").trim());

  check(errors.length === 0, "no script errors after interaction" + (errors.length ? " -> " + errors[errors.length - 1] : ""));
  console.log(`\nPassed: ${pass}  Failed: ${fail}`);
  process.exit(fail ? 1 : 0);
})();
