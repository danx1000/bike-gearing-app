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
  const whyFresh = text("explainText");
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

  // ---- fixes verified in the review ----
  click(doc.querySelector('nav button[data-mode="understanding"]'));
  const settle = () => new Promise((r) => setTimeout(r, 60));
  const fire = (el, type) => el.dispatchEvent(new window.Event(type, { bubbles: true }));
  const submit = () => click(doc.getElementById("applyCustom"));

  // EXPL-000: the initial explanation states the current ratio and distance
  const explains = (w) => /wheel turns per pedal turn/.test(w) && /ft/.test(w) && /2\.27/.test(w);
  check(explains(whyFresh), "EXPL-000: first-load sentence explains ratio and distance: " + whyFresh);
  click(doc.getElementById("reset")); await settle();
  check(explains(text("explainText")), "EXPL-000: sentence after Reset is the same initial explanation: " + text("explainText"));

  // A11Y (WCAG 2.5.3 label in name): accessible names start with the visible text
  const bad = [];
  for (const b of doc.querySelectorAll("#frontGears button, #rearGears button")) if (!b.getAttribute("aria-label").startsWith(b.textContent.trim())) bad.push(b.id);
  for (const b of doc.querySelectorAll("#gearList button")) {
    // no custom label: the accessible name is the visible text, which must carry gear number and teeth
    if (b.hasAttribute("aria-label") || !/^Gear \d+/.test(b.children[0].textContent) || !/^\d+×\d+$/.test(b.children[1].textContent)) bad.push(b.id);
  }
  check(bad.length === 0 && doc.querySelectorAll("#gearList button").length === 24, "A11Y label-in-name: 14 ring/sprocket buttons carry their visible text first; 24 gear rows are named by their visible text (" + bad.length + " mismatches)");

  // AT-048 / UNIT-002: exact Metric endpoint is accepted
  const units = doc.getElementById("units"); units.value = "metric"; fire(units, "change"); await settle();
  const sp = doc.getElementById("desiredSpeed"); sp.value = "96.56064"; fire(sp, "input"); await settle();
  check(text("desiredSpeedError") === "", "AT-048: 96.56064 km/h accepted (error: '" + text("desiredSpeedError") + "')");
  sp.value = "96.5607"; fire(sp, "input"); await settle();
  check(/from 0 to 96\.56064\./.test(text("desiredSpeedError")), "UNIT-002: out-of-range message quotes a clean bound: " + text("desiredSpeedError"));
  sp.value = "26"; fire(sp, "input"); await settle();
  units.value = "imperial"; fire(units, "change"); await settle();
  check(units.value === "imperial", "UNIT-001: switching units works again once the draft is corrected");
  click(doc.getElementById("reset")); await settle();

  // SETUP-004: a wheel/tire change clears a measured circumference automatically unless the user confirms
  const openEditor = async () => { click(doc.getElementById("editCustom")); await settle(); };
  const details = () => text("setupDetails");
  await openEditor(); doc.getElementById("measured").value = "2100"; submit(); await settle();
  check(/measured circumference 2100 mm/.test(details()), "SETUP-004: measured circumference accepted and labeled measured");
  await openEditor(); const tire = doc.getElementById("commonTire"); tire.value = "40,622"; fire(tire, "change"); submit(); await settle();
  check(/40-622/.test(details()) && /estimated circumference/.test(details()) && !/measured circumference/.test(details()), "SETUP-004: tire change clears the measured value automatically (" + details().slice(-120) + ")");
  check(/measured circumference was cleared/.test(text("status")), "SETUP-004: user is told it was cleared: " + text("status").slice(-110));
  check(!doc.getElementById("customEditor").open, "SETUP-004: editor closes (Apply is not blocked)");
  await openEditor(); doc.getElementById("measured").value = "2100"; submit(); await settle();
  await openEditor(); tire.value = "25,622"; fire(tire, "change"); doc.getElementById("confirmMeasured").checked = true; submit(); await settle();
  check(/25-622/.test(details()) && /measured circumference 2100 mm/.test(details()), "SETUP-004: ticking 'keep this measurement' preserves it across a tire change");
  await openEditor(); tire.value = "47,584"; fire(tire, "change"); doc.getElementById("measured").value = "2200"; submit(); await settle();
  check(/measured circumference 2200 mm/.test(details()), "SETUP-004: a new measurement entered alongside a tire change is kept");
  await openEditor(); doc.getElementById("customRear").value = "11,12,13,14,15,17,19,21"; submit(); await settle();
  check(/measured circumference 2200 mm/.test(details()) && !/cleared/.test(text("status")), "SETUP-004: unrelated component edits preserve the measured value");

  // UNIT-002 regression: the bounds quoted in an error message must themselves be accepted (a downstream check once used a tighter tolerance)
  doc.querySelectorAll("details").forEach((d) => (d.open = true));
  for (const unit of ["imperial", "metric"]) {
    units.value = unit; fire(units, "change"); await settle();
    for (const [id, label] of [["rho", "density"], ["cda", "drag area"], ["rider", "rider weight"], ["bike", "bike weight"]]) {
      const el = doc.getElementById(id), errId = id + "Error"; el.value = "-1"; fire(el, "input"); await settle();
      const nums = text(errId).match(/-?\d+(?:\.\d+)?/g) || [];
      let ok = nums.length >= 2;
      for (const v of nums.slice(0, 2)) { el.value = v; fire(el, "input"); await settle(); if (text(errId) !== "") ok = false; }
      check(ok, "UNIT-002 [" + unit + "]: both quoted " + label + " bounds (" + nums.slice(0, 2).join(", ") + ") are accepted");
    }
  }
  units.value = "imperial"; fire(units, "change"); await settle();
  click(doc.getElementById("reset")); await settle();

  check(errors.length === 0, "no script errors after interaction" + (errors.length ? " -> " + errors[errors.length - 1] : ""));
  console.log(`\nPassed: ${pass}  Failed: ${fail}`);
  process.exit(fail ? 1 : 0);
})();
