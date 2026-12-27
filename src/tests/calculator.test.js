/**
 * v0.9 calculator at /calculator/ (built from content/calculator/index.njk), plus the Home
 * forwarding script for old calculator links (NAV-002).
 * Loads the page in jsdom with its real scripts. Not a spec conformance suite:
 * the engine tests in engine.spec.test.js still cover the v0.7 engine.
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const PUBLIC = path.join(__dirname, "../../public");
// Catalog and preset counts: spec Section 3.3 with V10-03. 21 cassettes; 4 baselines plus 46 examples
// (v0.9 had 27; V10-03 adds 20 and removes gravel-2x10-4630-hg500-38).
const EXPECT = {
  catalog: 21,
  byCategory: { Road: 14, Gravel: 16, Mountain: 10, Hybrid: 10 },
  order: ["road-2x12-5034-hg710", "gravel-2x10-4630-hg500", "gravel-1x12-40-apex", "mtb-1x12-32-1051"],
};
// The page is an Eleventy template, so build the site once into a temporary folder and load from it.
const { site, load } = require("./calc-page").openCalcSite();
let pass = 0, fail = 0;
const check = (c, m) => { c ? pass++ : fail++; console.log((c ? "✓ " : "✗ ") + m); };

(async () => {
  // The calculator itself
  const a = await load("/calculator/");
  const d = a.dom.window.document;
  check(a.errors.length === 0, "loads at /calculator/ with no script errors" + (a.errors.length ? ": " + a.errors.join(" | ") : ""));
  check(d.querySelectorAll("#preset option").length > 0, "preset list fills");

  // AT-077: catalog and preset integrity (CAT-001 to CAT-003, CAT-005, PRESET-001 to PRESET-004), read from the served calculator
  {
    const w0 = a.dom.window, ev0 = (x) => w0.eval(x);
    const cat = ev0("catalog"), pre = ev0("presets"), ids = Object.keys(pre), list = Object.values(pre);
    const asc = (s) => s.every((x, i) => Number.isInteger(x) && (i === 0 || x > s[i - 1]));
    const ends = (name) => { const m = [...name.matchAll(/(\d+)–(\d+)/g)].at(-1); return m && [+m[1], +m[2]]; };
    const badCat = Object.entries(cat).filter(([, c]) => !asc(c.teeth) || c.teeth.length !== c.speeds || !ends(c.name) || ends(c.name)[0] !== c.teeth[0] || ends(c.name)[1] !== c.teeth.at(-1));
    check(Object.keys(cat).length === EXPECT.catalog && badCat.length === 0,
      `AT-077/CAT-001: ${Object.keys(cat).length} catalog entries, each ascending and unique, length equal to its speed count, endpoints equal to its name` + (badCat.length ? " (bad: " + badCat.map((x) => x[0]) + ")" : ""));
    const by = {}; for (const p of list) by[p.category] = (by[p.category] || 0) + 1;
    check(JSON.stringify(by) === JSON.stringify(EXPECT.byCategory), `presets by category ${JSON.stringify(by)}`);
    const badPre = list.filter((p) => !(p.front.length >= 1 && p.front.length <= 2 && asc(p.front) && p.front.every((f) => f >= 20 && f <= 60) && asc(p.rear) && p.rear.length >= 5 && p.rear.length <= 13));
    check(badPre.length === 0, "AT-077/PRESET-004: every preset has one or two chainrings (20 to 60) and 5 to 13 ascending, unique sprockets");
    const keys = list.map((p) => p.front.join("/") + "|" + p.rear.join(",") + "|" + p.tire.join("-"));
    check(new Set(keys).size === keys.length, "AT-077/PRESET-003: no two presets share front, rear sequence and tire");
    check(list.every((p) => p.cassette ? cat[p.cassette] && p.rear === cat[p.cassette].teeth : p.status === "Representative"),
      "AT-077/CAT-002: catalog presets use the catalog's own sequence (no second copy); embedded sequences are Representative");
    check(["road-2x12-5034-hg710", "gravel-2x10-4630-hg500", "gravel-1x12-40-apex", "mtb-1x12-32-1051"].every((k) => pre[k] && pre[k].status === "Verified" && pre[k].cassette),
      "AT-077/PRESET-001: all four baselines are present and Verified, from the catalog");
    const frozen = ev0("Object.isFrozen(catalog)&&Object.isFrozen(presets)&&Object.values(presets).every(p=>Object.isFrozen(p)&&Object.isFrozen(p.rear)&&Object.isFrozen(p.front))");
    const src = fs.readFileSync(path.join(PUBLIC, "assets/js/gears-explained-v09.js"), "utf8");
    check(frozen && !/delete\s+presets|presets(\.[\w$]+|\[[^\]]+\])\.(rear|front|tire|name)\s*=/.test(src), "AT-077/PRESET-003: no load-time overrides (tables frozen; no code assigns to a preset)");
    const names = list.map((p) => p.name);
    check(new Set(names).size === names.length && list.every((p) => p.name.includes(`Rear ${p.rear[0]}–${p.rear.at(-1)}`)), "SETUP-001: every dropdown entry reads differently and shows its rear endpoints");
    const sram1052 = list.filter((p) => ["sram_xs_ttype_12_10_52", "sram_xg1275_12_10_52"].includes(p.cassette));
    check(sram1052.length === 5 && sram1052.every((p) => p.name.endsWith(p.cassette === "sram_xs_ttype_12_10_52" ? " · T-Type" : " · XG-1275"))
      && list.filter((p) => / · (T-Type|XG-1275)$/.test(p.name)).length === 5 && pre["mtb-1x12-32-1052"].name === "Mountain · 1×12 · Front 32 · Rear 10–52 · XG-1275",
      "PRESET-003/CAT-005: every SRAM 10–52 option, and only those, ends in its cassette (T-Type or XG-1275)");
    check(EXPECT.order.every((k, i) => ids[i] === k), "presets in spec order, baselines first");
    // V10-03: the two SRAM 10–52 cassettes read differently; the tire-only near-duplicate is gone; three catalog labels name more models
    check(pre["mtb-1x12-30-ttype"].name === "Mountain · 1×12 · Front 30 · Rear 10–52 · T-Type" && pre["mtb-1x12-30-1052"].name === "Mountain · 1×12 · Front 30 · Rear 10–52 · XG-1275"
      && pre["mtb-1x12-30-ttype"].rear.join() === "10,12,14,16,18,21,24,28,32,38,44,52" && pre["mtb-1x12-30-1052"].rear.join() === "10,12,14,16,18,21,24,28,32,36,42,52",
      "V10-03: the T-Type and XG-1275 10–52 presets show their cassette in the dropdown and keep their own sequences");
    check(!pre["gravel-2x10-4630-hg500-38"] && pre["gravel-2x10-4630-hg500"], "V10-03: gravel-2x10-4630-hg500-38 (tire-only duplicate) removed; the 40 mm baseline stays");
    check(/CS-R8101/.test(cat.shimano_r7100_12_11_34.name) && /PG-1230/.test(cat.sram_pg1210_12_11_50.name) && /XG-1295/.test(cat.sram_xg1275_12_10_50.name),
      "V10-03: R7100 11–34, PG-1210 11–50 and XG-1275 10–50 labels add R8101, PG-1230 and XG-1295");

    // Section 10.1 fixtures that depend on the baselines, computed by the served calculator (TOL-001 to TOL-007)
    const near = (x, y, tol) => Math.abs(x - y) <= tol, MPH = 0.44704, LB = 0.45359237;
    const s3 = ev0("(()=>{const a=state.active,c=activeCalculation(),p=current(),easier=numberedGears(p).filter(g=>g.fi===a.fi&&g.dev<c.dev-1e-12).length;return {id:p.sourceId,gear:gearId(p,a.fi,a.ri),cad:c.cadence,pw:c.pedal,easier,mph:state.ride.speedMps/0.44704,grade:state.ride.grade}})()");
    check(s3.id === "road-2x12-5034-hg710" && near(s3.mph, 7, 1e-9) && s3.grade === 5 && s3.gear === "Small ring, gear 3 · 34 × 28" && near(s3.cad, 72.59, 0.01) && near(s3.pw, 163, 0.5) && s3.easier === 2,
      `S3/FUNC-006/AT-027: fresh load is Road · 2×12 (HG710 11–36) at 7 mph, 5%, ${s3.gear} at ${s3.cad.toFixed(2)} RPM, ${s3.pw.toFixed(1)} W, ${s3.easier} easier gears on that ring`);
    const pt = ev0("[0,3,4,5,6,8].map(g=>{const a=state.active,r={...state.ride,grade:g},c=calculate(current(),a.fi,a.ri,r);return [c.pedal,c.pedal/r.riderKg]})");
    const PT = [[22, 0.28], [107, 1.34], [135, 1.70], [163, 2.05], [191, 2.41], [247, 3.12]];
    check(pt.every(([pw, wkg], i) => near(pw, PT[i][0], 0.5) && near(wkg, PT[i][1], 0.005)), `PT1–PT6: S3 power at 0, 3, 4, 5, 6, 8% is ${pt.map((x) => x[0].toFixed(1)).join(", ")} W`);
    const cw = ev0("(()=>{const a=state.active,c1=calculate(current(),a.fi,a.ri,state.ride),c2=calculate(current(),a.fi,a.ri,{...state.ride,bikeKg:27*0.45359237});return [c2.pedal-c1.pedal,(c2.pedal/c1.pedal-1)*100]})()");
    check(near(cw[0], 3.9, 0.05) && near(cw[1], 2.4, 0.05), `CW1: Comparison bike 27 lb needs ${cw[0].toFixed(2)} W more (${cw[1].toFixed(2)}%)`);
    const gn = ev0("[['road-2x12-5034-hg710',34,36],['road-2x12-5034-hg710',34,28],['road-2x12-5034-hg710',50,11],['gravel-2x10-4630-hg500',46,11],['mtb-1x12-32-1051',32,28]].map(([k,f,r])=>{const p=presets[k];return gearId(p,p.front.indexOf(f),p.rear.indexOf(r))})");
    const GN = ["Small ring, gear 1 · 34 × 36", "Small ring, gear 3 · 34 × 28", "Large ring, gear 12 · 50 × 11", "Large ring, gear 10 · 46 × 11", "Gear 5 · 32 × 28"];
    check(JSON.stringify(gn) === JSON.stringify(GN), `GN1–GN5: gear identifiers ${gn.join("; ")}`);
    const gr = ev0("['road-2x12-5034-hg710','gravel-1x12-40-apex','mtb-1x12-32-1051','gravel-2x10-4630-hg500'].map(k=>{const s=summarize(presets[k]);return [s.min,s.max,s.range]})");
    const GR = [[0.944, 4.545, 481], [0.909, 3.636, 400], [0.627, 3.200, 510], [0.882, 4.182, 474]];
    check(gr.every((g, i) => near(g[0], GR[i][0], 0.001) && near(g[1], GR[i][1], 0.001) && near(g[2], GR[i][2], 1)), `GR1, GR3, GR4, GR9: baseline ranges ${gr.map((g) => g.map((x) => x.toFixed(3)).join("/")).join("; ")}`);
    const climb = ev0(`[8,10,12,15,5,6].map(g=>{const r={...defaultRide(),grade:g,riderKg:190*${LB}},k=['road-2x12-5034-hg710','gravel-2x10-4630-hg500','gravel-1x12-40-apex','mtb-1x12-32-1051'],x=solveClimb(r,180,75,k.map(key=>({p:makePreset(key).data,key})));return {mph:x.speed/${MPH},dev:x.dev,ok:x.matches.map(m=>m.satisfied),low:x.matches[3].cadence,rec:x.matches.map(m=>[gearId(m.p,m.rec.fi,m.rec.ri),m.rec.cadence,m.rec.easier])}})`);
    const I = [[4.8, 1.72, [0, 0, 0, 1], 0], [3.9, 1.41, [0, 0, 0, 0], 72], [3.3, 1.19, [0, 0, 0, 0], 61], [2.7, 0.96, [0, 0, 0, 0], 49], [7.2, 2.57, [1, 1, 1, 1], 0], [6.2, 2.21, [1, 1, 1, 1], 0]];
    check(climb.every((c, i) => near(c.mph, I[i][0], 0.05) && near(c.dev, I[i][1], 0.005) && c.ok.map(Number).join() === I[i][2].join() && (!I[i][3] || near(c.low, I[i][3], 0.5))),
      `I1–I6: climbing speed, required development and matching baselines (${climb.map((c) => c.mph.toFixed(2) + " mph/" + c.dev.toFixed(3) + " m/" + c.ok.map(Number).join("")).join("; ")})`);
    const RG = [ // I1, I5, I6 for Road 2×12, Gravel 2×10, Gravel 1×12, Mountain 1×12
      [["Small ring, gear 1 · 34 × 36", 64.3, 0], ["Small ring, gear 1 · 30 × 34", 66.4, 0], ["Gear 1 · 40 × 44", 64.5, 0], ["Gear 2 · 32 × 45", 77.8, 1]],
      [["Small ring, gear 3 · 34 × 28", 74.5, 2], ["Small ring, gear 3 · 30 × 26", 75.8, 2], ["Gear 3 · 40 × 32", 69.9, 2], ["Gear 5 · 32 × 28", 72.2, 4]],
      [["Small ring, gear 2 · 34 × 32", 73.4, 1], ["Small ring, gear 2 · 30 × 30", 75.3, 1], ["Gear 2 · 40 × 38", 71.6, 1], ["Gear 4 · 32 × 33", 73.3, 3]]];
    [0, 4, 5].forEach((v, j) => RG[j].forEach((e, b) => {
      const got = climb[v].rec[b], n = j * 4 + b + 1;
      check(got[0] === e[0] && near(got[1], e[1], 0.05) && got[2] === e[2], `RG${n}: ${got[0]} at ${got[1].toFixed(2)} RPM, ${got[2]} easier (spec ${e[0]}, ${e[1]}, ${e[2]})`);
    }));
  }
  check(d.querySelector("a.brand") && d.querySelector("a.brand").getAttribute("href") === "/", "logo links to the site home (/)");
  check(!d.querySelector("a.brand[data-nav]"), "logo is not captured by the calculator's screen navigation");
  check(d.documentElement.dataset.theme === "dark", "starts in the dark theme with no saved choice");
  // NAV-001: the site header (one logo, the site menu) above the calculator's own row; no Share button.
  const siteHeader = d.querySelector("body > header.site-header");
  const siteMenu = [...d.querySelectorAll("#site-nav a")].map((x) => x.getAttribute("href"));
  check(siteHeader && d.querySelectorAll("header").length === 1 && d.querySelectorAll("a.brand").length === 1 && siteHeader.contains(d.querySelector("a.brand"))
    && JSON.stringify(siteMenu) === JSON.stringify(["/bikes/", "/choose/", "/gears/", "/accessories/", "/upgrade/", "/ride-prep/", "/safety/", "/resources/"].filter((u) => siteMenu.includes(u))) && siteMenu.length >= 5
    && !d.getElementById("theme-toggle"),
    `NAV-001: the site header sits above the calculator with the one logo and the site menu (${siteMenu.join(" ")}), and no second theme toggle`);
  const menuBtn = d.getElementById("menu-toggle"), menuNav = d.getElementById("site-nav");
  menuBtn.click(); const opened = menuBtn.getAttribute("aria-expanded") === "true" && menuNav.classList.contains("open");
  d.dispatchEvent(new a.dom.window.KeyboardEvent("keydown", { key: "Escape" }));
  check(opened && menuBtn.getAttribute("aria-expanded") === "false" && !menuNav.classList.contains("open") && d.activeElement === menuBtn,
    "NAV-001: the Menu button opens the site menu, and Escape closes it and returns focus to the button");
  // NAV-001 (v0.11): the row holds the task control, How gears work, and More; More holds How gears work (shown below 600 px),
  // All tasks, Units, Theme and Reset, in that order. No Home button, no second logo.
  const row = d.querySelector(".calc-row");
  const rowItems = [...row.querySelectorAll("nav a, .bar > a, #moreButton, #morePanel > :not(label)")].map((x) => x.id || x.getAttribute("href"));
  check(row && row.previousElementSibling === siteHeader && !row.querySelector(".brand, svg.logo, .logo-dark")
    && JSON.stringify(rowItems) === JSON.stringify(["#/climb", "#/compare", "#/explore", "#/gears", "moreButton", "#/gears", "#/", "units", "themeToggle", "reset"]),
    "NAV-001/AT-070: the calculator row holds the task control, How gears work and More; More holds How gears work, All tasks, Units, Theme, Reset; no second logo (" + rowItems.join(", ") + ")");
  check(!row.querySelector('a[href="/"]') && !d.querySelector(".home-link") && !/Home/.test(row.textContent), "NAV-001/AT-070: no Home button in the calculator row (the site logo and menu lead home)");
  const taskLabels = [...row.querySelectorAll("nav a.task")].map((x) => [x.querySelector(".long").textContent, x.querySelector(".short").textContent]);
  check(JSON.stringify(taskLabels) === JSON.stringify([["Make climbing easier", "Climb"], ["Compare two setups", "Compare"], ["Explore my gears", "Explore"]]) && row.querySelectorAll("nav a").length === 3,
    "TASK-002: three task links in TASK-001 order, with full labels and short labels (Climb, Compare, Explore), and nothing else in the task control");
  {
    const more = d.getElementById("moreButton"), panel = d.getElementById("morePanel"), state = () => [more.getAttribute("aria-expanded"), panel.hidden];
    const closed0 = JSON.stringify(state()) === '["false",true]';
    more.click(); const opened = JSON.stringify(state()) === '["true",false]';
    d.dispatchEvent(new a.dom.window.KeyboardEvent("keydown", { key: "Escape" }));
    const esc = JSON.stringify(state()) === '["false",true]' && d.activeElement === more;
    more.click(); more.click(); const second = JSON.stringify(state()) === '["false",true]' && d.activeElement === more;
    more.click(); panel.querySelector('a[href="#/"]').click(); const chose = JSON.stringify(state()) === '["false",true]' && d.activeElement === more;
    check(closed0 && opened && esc && second && chose, "NAV-001: More starts closed, opens with aria-expanded, and Escape, a second press, or choosing an item closes it and returns focus to More");
  }
  check(!d.querySelector('.calc-row a[href="/gears/"]'), "no separate Gears link in the calculator row (the site menu carries Gears)");
  check(!d.getElementById("shareButton") && !d.getElementById("shareDialog"), "no Share button or share dialog");
  // Footer: only pages that exist (all five now, with /gears/ built)
  const foot = [...d.querySelectorAll("footer.calc-footer ul a")].map((x) => x.getAttribute("href"));
  check(JSON.stringify(foot) === JSON.stringify(["/", "/bikes/", "/gears/", "/accessories/", "/safety/"]), "footer links Home, Types of Bikes, Gears, Accessories, Safety (" + foot.join(" ") + ")");
  // CALC-S07: privacy note, exact text from docs/copy/copy-batch-2.md, linking to /privacy/
  const note = d.querySelector("footer.calc-footer .calc-privacy");
  check(note && note.textContent.trim() === "Your numbers stay in your browser. Nothing you enter is sent to me. Privacy" && note.querySelector("a[href='/privacy/']"),
    "privacy note in the footer, word for word, with a Privacy link");
  check(!/Privacy: this site remembers/.test(d.body.innerHTML), "old privacy wording is gone");
  // V10-01: no separate setup chooser; each preset picker has its own control group
  d.querySelector('a[data-mode="compare"]').click();
  const w = a.dom.window, ev = (x) => w.eval(x), wait = (ms) => new Promise((r) => setTimeout(r, ms));
  check(!d.getElementById("setupChooser") && !["findSetup", "findA", "findB", "gxChange", "exploreGearing", "knowGearing"].some((id) => d.getElementById(id))
    && !/Find a setup|Change setup|I know my gearing|exploring options/.test(d.body.textContent), "V10-01: no setup chooser, Find a setup, Change setup, or exploring/know-my-gearing toggle");
  for (const [sel, edit, wheel, name] of [["preset", "editCustom", "presetWheel", "the Your bike bar"], ["setupA", "editA", "setupAWheel", "the Your bike card on Compare"], ["setupB", "editB", "setupBWheel", "the Compare with card"]]) {
    const s = d.getElementById(sel), g = s && s.closest(".setup-choice, .bike-card");
    const help = g && g.querySelector("details.identify summary");
    check(g && s.options.length > 0 && g.contains(d.getElementById(edit)) && g.contains(d.getElementById(wheel)) && help && help.textContent.startsWith("Help me identify my gearing")
      && /^Wheel\/tire: /.test(d.getElementById(wheel).textContent),
      `V10-01: ${name} has the preset dropdown, Edit, the wheel/tire line and "Help me identify my gearing" in one group`);
  }
  // AT-079, BIKE-001 and BIKE-002: one bar, outside the screens, holds the bike; the screens have no setup controls of their own
  const bar = d.getElementById("yourBike");
  check(bar && d.querySelectorAll("#yourBike").length === 1 && bar.parentElement.id === "main" && !bar.parentElement.closest("section") &&["preset", "editCustom", "presetWheel", "bikeDetail", "thisIsMyBike"].every((id) => bar.contains(d.getElementById(id))) && !bar.querySelector("input")
    && bar.querySelector("details.identify") && !["gxPreset", "gxEdit"].some((id) => d.getElementById(id))
    && !d.querySelector("#explained select") && d.getElementById("bikeShort").textContent === "50/34 · 11–36 · 700×28c (ISO 28-622)",
    "AT-079/BIKE-001/SETUP-001: the Your bike bar holds the label, the compact form (50/34 · 11–36), the setup control group and detail, and no weight fields; Explore and Gears Explained have no setup controls");
  {
    // INPUT-007, INPUT-003, TASK-004: weights live in Advanced Settings ("Rider and bike" before the physics fields) and on Plan a Climb.
    const dlg = d.getElementById("advancedDialog"), heads = [...dlg.querySelectorAll("h3")], first = dlg.querySelector("input, select");
    const climbOrder = [...d.querySelectorAll("#climb .climb-inputs input:not([type=radio]), #climb .effort")].map((x) => x.id || "effort");
    check(heads[0] && heads[0].textContent === "Rider and bike" && first && first.id === "rider" && dlg.contains(d.getElementById("bike")) && dlg.classList.contains("fill-narrow")
      && JSON.stringify(climbOrder.slice(0, 5)) === JSON.stringify(["climbGrade", "effort", "climbPower", "climbRider", "climbBike"])
      && d.getElementById("climbRider").value === "175" && d.getElementById("climbBike").value === "22" && d.getElementById("climbRiderLabel").textContent === "Rider weight (lb)",
      "INPUT-007/INPUT-003: rider and bike weight open Advanced Settings under \"Rider and bike\", and sit on Plan a Climb after grade and effort (175 lb, 22 lb)");
  }
  check(d.getElementById("bikeToggle").getAttribute("aria-expanded") === "false" && d.getElementById("bikeBody").hidden && d.getElementById("bikeToggle").textContent === "Set up my bike" && !d.getElementById("bikeToggle").hasAttribute("aria-label"),
    'BIKE-003: the bar starts collapsed on a wide screen too, with one "Set up my bike" button (aria-expanded false) while the bike is the example');
  d.getElementById("bikeToggle").click();
  check(d.getElementById("bikeToggle").getAttribute("aria-expanded") === "true" && !d.getElementById("bikeBody").hidden && !d.getElementById("bikeNotice").hidden && !d.getElementById("bikeDialog").open
    && d.getElementById("bikeBody").parentElement === bar, "BIKE-003: from 600 px the button expands the bar in place, with the example notice first");
  d.getElementById("bikeToggle").click();
  {
    // BIKE-003 below 600 px: the button opens the full-screen "Your bike" dialog holding the bar's contents; Done or Escape closes it and returns focus to the button.
    const t = d.getElementById("bikeToggle"), dlg = d.getElementById("bikeDialog"), body = d.getElementById("bikeBody");
    ev("Object.defineProperty(window,'innerWidth',{value:390,configurable:true})");
    t.click(); const opened = dlg.open && dlg.contains(body) && !body.hidden && t.getAttribute("aria-expanded") === "true" && d.getElementById("bikeDialogTitle").textContent === "Your bike" && dlg.classList.contains("fill-narrow") && d.activeElement === d.getElementById("bikeDone");
    d.getElementById("bikeDone").click(); const done = !dlg.open && bar.contains(body) && body.hidden && t.getAttribute("aria-expanded") === "false" && d.activeElement === t;
    t.click(); dlg.dispatchEvent(new a.dom.window.Event("cancel", { cancelable: true })); const esc = !dlg.open && bar.contains(body) && body.hidden && d.activeElement === t;
    ev("Object.defineProperty(window,'innerWidth',{value:1024,configurable:true})");
    check(opened && done && esc, 'BIKE-003: below 600 px the button opens the full-screen "Your bike" dialog with the bar\'s contents; Done and Escape close it and return focus to the button');
  }
  check([...d.querySelectorAll("details.identify")].length === 4 &&[...d.querySelectorAll("details.identify")].every((x) => [...x.querySelectorAll("p")].some((p) => p.textContent === "Got a SRAM 10-52 cassette? There are two kinds. Count the teeth on the second-largest sprocket: 44 means Eagle Transmission (T-Type), 42 means the older Eagle. The model number on the cassette tells you too: XS-12xx is T-Type, XG-12xx is the older Eagle." && p.firstElementChild && p.firstElementChild.tagName === "STRONG" && p.firstElementChild.textContent === "Got a SRAM 10-52 cassette?")),
    "SETUP-002: \"Help me identify my gearing\" has the SRAM 10-52 paragraph, word for word, in all four places (the bar, both Compare cards, the Edit dialog)");
  check(d.getElementById("copyCurrent").textContent === "Copy my bike" && d.getElementById("copyCurrent").previousElementSibling === d.getElementById("editB"), "MATCH-003/CMP-V04: Copy my bike sits beside Edit on the Compare with card");
  // V10-04: Edit dialog help, word for word (the cassette-list words came back with the V10-03 picker)
  const rear = d.getElementById("rearHelp"), paras = rear ? [...rear.querySelectorAll("p")].map((p) => p.textContent) : [];
  check(d.querySelector("#customEditor details.identify") && paras.length === 3 && rear.querySelector("p:first-child > strong:first-child").textContent === "Not sure of every sprocket?"
    && paras[0] === 'Not sure of every sprocket? Most spec sheets only list the range, like "11-34." Get the smallest and largest numbers right; they set your easiest and hardest gears, and those are what matter most for climbing and for top speed. Then make sure you have the right number of sprockets (count them, or check the "speeds," like 11-speed).'
    && paras[1] === "If you don't know the middle sizes, pick a cassette with the same range from the list, or fill in your best guess. Results for your easiest and hardest gears will be exact. Results for gears in between will be close, not exact."
    && paras[2] === "Want to be sure? Each sprocket has its tooth count stamped on its face."
    && d.getElementById("customRear").closest("div").contains(rear), "V10-04: Edit dialog has the identify help and the three-paragraph rear sprocket help under the rear field");
  // V10-03: the Edit dialog's cassette picker lists catalog cassettes with the same number of sprockets and fills the rear field
  {
    const rearBox = d.getElementById("customRear"), cas = d.getElementById("customCassette"), note = () => d.getElementById("cassetteNote").textContent;
    const opts = () => [...cas.options].filter((o) => o.value).map((o) => o.value);
    const speedsOf = (n) => Object.entries(ev("catalog")).filter(([, c]) => c.speeds === n).map(([k]) => k).sort();
    d.getElementById("editCustom").click();
    check(rearBox.closest("div").contains(cas) && d.querySelector('label[for="customCassette"]').textContent === "Cassette (optional)" && cas.value === "shimano_hg710_12_11_36"
      && JSON.stringify(opts().sort()) === JSON.stringify(speedsOf(12)) && note() === "Showing 12-speed cassettes, to match the 12 sprockets entered.",
      "V10-03: Edit dialog cassette picker sits under the rear field, lists the 12-speed cassettes and selects the one entered (HG710)");
    rearBox.value = "11,13,15,17,19,21,23,26,30,34"; rearBox.dispatchEvent(new w.Event("input", { bubbles: true }));
    check(JSON.stringify(opts().sort()) === JSON.stringify(speedsOf(10)) && cas.value === "shimano_hg500_10_11_34", "V10-03: typing 10 sprockets narrows the list to 10-speed cassettes");
    cas.value = "shimano_lg300_10_11_48"; cas.dispatchEvent(new w.Event("change", { bubbles: true }));
    check(rearBox.value === "11,13,15,17,20,23,28,34,41,48" && cas.value === "shimano_lg300_10_11_48" && /^Rear sprockets filled in from Shimano CUES LG300 and LG400 11–48/.test(d.getElementById("cassetteLive").textContent),
      "V10-03: choosing a cassette fills the rear field and says so");
    rearBox.value = ""; rearBox.dispatchEvent(new w.Event("input", { bubbles: true }));
    check(opts().length === Object.keys(ev("catalog")).length && cas.querySelectorAll("optgroup").length === new Set(Object.values(ev("catalog")).map((c) => c.speeds)).size && /^Showing every cassette/.test(note()),
      "V10-03: with no valid sprocket count the picker lists every cassette, grouped by speed");
    d.getElementById("cancelCustom").click();
    check(ev("current().sourceId") === "road-2x12-5034-hg710", "cancelling the Edit dialog leaves Current Setup unchanged");
  }
  const pick = (id, value) => { const s = d.getElementById(id); s.focus(); s.value = value; s.dispatchEvent(new w.Event("change", { bubbles: true })); return s; };
  const radios = (id) => [...d.querySelectorAll(`#${id} input[type=radio]`)];
  const checkedValue = (id) => (radios(id).find((r) => r.checked) || {}).value;
  // AT-063: a Mountain preset compared with a Road bike defaults to its own 61-622 wheel
  const before = ev("current().tire.join('-')");
  pick("setupB", "mtb-1x12-32-1051");
  check(before === "28-622" && radios("setupBWheel").length === 2 && checkedValue("setupBWheel") === "typical"
    && d.querySelector("#setupBWheel input[value=keep]").parentElement.textContent === "Keep the wheel/tire from your bike: 700×28c (ISO 28-622)"
    && d.querySelector("#setupBWheel input[value=typical]").parentElement.textContent === "Use this bike’s typical wheel/tire: 29×2.4 in (ISO 61-622)" && ev("state.comparison.B.data.tire.join('-')") === "61-622"
    && !d.getElementById("setupBWheel").closest("details").open,
    "AT-063/CMP-V03: a Mountain preset to compare with a Road bike puts the choice inside Wheels and tires, which stays closed, defaulting to the preset's 61-622 wheel");
  radios("setupBWheel").find((r) => r.value === "keep").click();
  check(ev("state.comparison.B.data.tire.join('-')") === "28-622" && checkedValue("setupBWheel") === "keep" && /^Wheel\/tire set to 700×28c/.test(d.getElementById("status").textContent),
    "SETUP-005: switching the radio applies the kept wheel at once and says so");
  // SETUP-006 (v0.12): for the rider's bike too, a preset from another category brings its typical wheel; the choice to go back stays.
  pick("preset", "mtb-1x12-32-1052");
  const cross = checkedValue("presetWheel") === "typical" && ["presetWheel", "setupAWheel"].every((id) => d.querySelector(`#${id} input[value=keep]`).parentElement.textContent === "Keep the previous wheel/tire: 700×28c (ISO 28-622)") && ev("current().tire.join('-')") === "61-622";
  radios("presetWheel").find((r) => r.value === "keep").click();
  const back = ev("current().tire.join('-')") === "28-622" && checkedValue("presetWheel") === "keep";
  radios("presetWheel").find((r) => r.value === "typical").click();
  pick("preset", "mtb-2x10-3622-1136");
  check(cross && back && radios("presetWheel").length === 2 && checkedValue("presetWheel") === "keep" && ev("current().tire.join('-')") === "61-622",
    "AT-063/SETUP-006: a Mountain preset on a Road bike uses its 61-622 wheel, and the choice to keep the old one applies; a second Mountain preset keeps the current wheel");
  // Identical sizes: one line, no radios
  pick("preset", "road-2x12-5034-hg710"); pick("preset", "road-2x11-5034-1128");
  check(radios("presetWheel").length === 0 && d.getElementById("presetWheel").textContent === "Wheel/tire: 700×28c (ISO 28-622)", "SETUP-006: identical sizes show one line and no radio group");
  // A11Y-003: focus stays on the dropdown and one polite message says what changed
  const liveBefore = d.getElementById("liveResults").textContent;
  const s = pick("preset", "gravel-1x12-40-apex");
  const others = [...d.querySelectorAll("[aria-live]")];
  check(d.activeElement === s && d.getElementById("status").textContent === "Loaded Gravel · 1×12 · Front 40 · Rear 11–44. Wheel/tire: 700×40c (ISO 40-622)."
    && others.length > 0 && others.every((r) => r.getAttribute("aria-live") === "off"),
    `A11Y-003: loading a preset keeps focus on the dropdown and announces once ("${d.getElementById("status").textContent}"), other live regions muted`);
  await wait(800);
  check(others.every((r) => r.getAttribute("aria-live") === "polite") && d.getElementById("liveResults").textContent === liveBefore, "A11Y-003: no second results announcement follows, and the live regions are restored");
  // A custom setup a preset replaces stays in the dropdown as "Custom · …"
  d.getElementById("editCustom").click();
  d.getElementById("frontCount").value = "2"; d.getElementById("customFront").value = "34,50"; d.getElementById("customRear").value = "11,12,13,14,15,16,17,19,21,24,28";
  d.getElementById("customForm").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  const customName = ev("customLabel(current())");
  check(ev("current().sourceId") === null && /Custom sequence/.test(d.getElementById("setupDetails").textContent) && !/Verified/.test(d.getElementById("setupDetails").textContent),
    "AT-077/CAT-003: after an edit the setup is custom and the Verified label is gone");
  pick("preset", "road-2x11-5034-1128");
  const saved = [...d.getElementById("preset").options].find((o) => o.value === "last-custom");
  check(ev("current().sourceId") === "road-2x11-5034-1128" && saved && saved.textContent === customName && /^Custom · 2×11/.test(customName), `after a preset replaces a custom setup, the dropdown keeps "${customName}"`);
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
  const expected = { road: "Road · 2×12", gravel: "Gravel · 2×10", hardtail: "Mountain · 1×12", hybrid: "Hybrid · 1×10", city: "Hybrid · 1×9" };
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
    ["choose/used/index.html", "Compare two bikes", "compare", "Road · 2×11", [34, 28], [34, 28]] /* the link carries 34 × 36; MATCH-002 shows the closest match */,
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
      && (selB ? s.comparison && JSON.stringify(s.comparison.selectedTeeth) === JSON.stringify(selB) && s.comparison.data.sourceId === "road-2x12-5034-hg710" : !s.comparison);
    check(ok, `${page}: "${text}" opens ${screen} with ${label} in ${sel.join("×")}${selB ? " vs Road · 2×12 in " + selB.join("×") : ""} (status: ${st.trim()}; setup: ${opt ? opt.textContent : "none"}; gear: ${s.active.selectedTeeth})`);
    c.dom.window.close();
  }

  // AT-080: the labeling rule (LABEL-001 to LABEL-003, STATE-016)
  {
    const L = await load("/calculator/"), ld = L.dom.window.document, lw = L.dom.window, lev = (x) => lw.eval(x);
    ld.querySelector('a[data-mode="compare"]').click();
    const visible = () => ld.body.textContent + " " + [...ld.querySelectorAll("[aria-label]")].map((e) => e.getAttribute("aria-label")).join(" ");
    const noOldName = () => !/current setup/i.test(visible());
    // On Compare the bike is "Your bike" even while it is the example (CMP-V05).
    const shows = (label) => ld.getElementById("setupTitle").textContent === label && ld.getElementById("climbOwnHead").textContent === label
      && ld.getElementById("setupAHead").textContent === "Your bike" && ld.getElementById("copyCurrent").textContent === "Copy my bike";
    check(lev("state.labelOrigin") === "example" && shows("Example Road Bike") && noOldName(),
      'AT-080/LABEL-001: fresh load says "Example Road Bike" on the bar and Plan a Climb, "Your bike" on Compare; "Current Setup" appears nowhere');
    const pickL = (id, v) => { const s = ld.getElementById(id); s.value = v; s.dispatchEvent(new lw.Event("change", { bubbles: true })); };
    ld.getElementById("frontLarger").click(); ld.getElementById("grade").value = "8"; ld.getElementById("grade").dispatchEvent(new lw.Event("input", { bubbles: true }));
    ld.getElementById("rider").value = "190"; ld.getElementById("rider").dispatchEvent(new lw.Event("input", { bubbles: true }));
    pickL("setupB", "gravel-1x12-40-apex");
    check(lev("state.labelOrigin") === "example" && shows("Example Road Bike"), "AT-080/LABEL-002: shifting, grade, rider weight and a change to the other bike keep the example label");
    ld.getElementById("bikeToggle").click();
    pickL("preset", "road-2x12-5236-r7100");
    check(lev("state.labelOrigin") === "user" && shows("Your Bike") && noOldName(), 'AT-080/LABEL-002: choosing a preset for the bike switches to "Your Bike"');
    lev("renderGX()");
    check(ld.getElementById("tableCompactA").textContent === "52/36 · 11–34" && ld.getElementById("gxSetupName").textContent === "Setup shown: Your Bike · Road · 2×12 · 700×28c (ISO 28-622)"
      && ld.getElementById("bikeShort").textContent === "52/36 · 11–34 · 700×28c (ISO 28-622)" && !ld.getElementById("bikeBody").hidden,
      "AT-079: a bike chosen in the bar shows on Compare and Gears Explained; the bar stays open while you work in it");
    ld.querySelector('a[data-mode="understanding"]').click();
    check(ld.getElementById("bikeBody").hidden && ld.getElementById("bikeToggle").getAttribute("aria-expanded") === "false" && ld.getElementById("bikeToggle").textContent === "Change", 'BIKE-003: the bar collapses when you move to another screen, and its button reads "Change" once the bike is the user\'s');
    ld.getElementById("bikeToggle").click();
    ld.getElementById("reset").click();
    check(lev("state.labelOrigin") === "example" && shows("Example Road Bike") && ld.getElementById("bikeBody").hidden && ld.getElementById("bikeToggle").textContent === "Set up my bike",
      "AT-080/AT-079: Reset returns to the example label and collapses the bar");
    ld.getElementById("bikeToggle").click();
    const notice = ld.getElementById("bikeNotice");
    check(!notice.hidden && ld.getElementById("bikeNoticeText").textContent === "This is an example road bike. Set up your bike to get answers about yours."
      && ld.getElementById("thisIsMyBike").textContent === "This is my bike", "BIKE-003: the example notice and its \"This is my bike\" button show while the label is the example");
    ld.getElementById("thisIsMyBike").focus(); ld.getElementById("thisIsMyBike").click();
    check(lev("state.labelOrigin") === "user" && shows("Your Bike") && notice.hidden && ld.getElementById("bikeBody").hidden && ld.getElementById("bikeToggle").getAttribute("aria-expanded") === "false" && ld.activeElement === ld.getElementById("bikeToggle")
      && ld.getElementById("status").textContent === "This bike is now Your Bike." && lev("current().sourceId") === "road-2x12-5034-hg710",
      'LABEL-002: "This is my bike" makes it "Your Bike" without changing the setup, collapses the bar, and moves focus to the bar toggle');
    ld.getElementById("reset").click();
    check(!notice.hidden && lev("state.labelOrigin") === "example", "Reset shows the example notice again");
    check(ld.querySelector("#compare .intro").textContent === "See how another bike or a gearing change stacks up against yours.", "CMP-V01: the Compare intro");
    ld.getElementById("editCustom").click();
    ld.getElementById("customForm").dispatchEvent(new lw.Event("submit", { bubbles: true, cancelable: true }));
    check(lev("state.labelOrigin") === "user" && shows("Your Bike"), 'AT-080/LABEL-002: applying the Edit dialog switches to "Your Bike"');
    const keep = new URL("https://site.test/calculator/"); keep.searchParams.set("state", lev("JSON.stringify(serializeState())")); keep.hash = "#/compare";
    lw.close();
    const K = await load(keep.pathname + keep.search + keep.hash);
    check(K.dom.window.eval("state.labelOrigin") === "user" && K.dom.window.document.getElementById("setupTitle").textContent === "Your Bike", "AT-080/FUNC-011: a link carries the label");
    K.dom.window.close();
    const mtb = new URL(Quiz.presetLink("mountain-explore"), "https://site.test"), M = await load(mtb.pathname + mtb.search + mtb.hash);
    check(M.dom.window.eval("state.labelOrigin") === "example" && M.dom.window.document.getElementById("setupTitle").textContent === "Example Mountain Bike",
      'AT-080: a Mountain content-site link shows "Example Mountain Bike"');
    M.dom.window.close();
  }

  // Start screen, task selector and routes (TASK-001 to TASK-006, NAV-001 to NAV-003, ERR-009)
  {
    const S = await load("/calculator/"), sd = S.dom.window.document, sw = S.dom.window;
    const shown = () => [...sd.querySelectorAll("main > section[id]")].filter((s) => s.id !== "yourBike" && !s.hidden).map((s) => s.id);
    check(JSON.stringify(shown()) === '["start"]' && sd.title === "Calculator | BikesExplained" && sd.getElementById("startTitle").textContent === "What do you want to figure out?",
      `AT-027/NAV-002: a fresh visit opens the start screen (${shown()}, "${sd.title}")`);
    const cards = [...sd.querySelectorAll(".task-card")].map((c) => [c.querySelector("h2").textContent, c.querySelector("p").textContent, c.querySelector("a").getAttribute("href")]);
    check(JSON.stringify(cards) === JSON.stringify([["Make climbing easier", "See if your gears are low enough for a hill, and what change would help.", "#/climb"],
      ["Compare two setups", "Put your bike next to another bike or an upgrade.", "#/compare"], ["Explore my gears", "Shift through your gears and see speed, cadence, and effort.", "#/explore"]])
      && sd.querySelector(".start-gears a").textContent === "New to gears? See how they work" && sd.querySelector(".start-gears a").getAttribute("href") === "#/gears"
      && sd.getElementById("yourBike").compareDocumentPosition(sd.getElementById("start")) & 4,
      "AT-078/TASK-001: start screen heading, three task cards in order with exact titles, descriptions and destinations, the Gears Explained link, and the Your bike bar above");
    const nav = [...sd.querySelectorAll(".calc-row nav a")].map((a) => [a.querySelector(".long").textContent, a.getAttribute("href"), a.className]);
    const how = sd.querySelector(".calc-row .bar > a.text-link");
    check(JSON.stringify(nav) === JSON.stringify([["Make climbing easier", "#/climb", "task"], ["Compare two setups", "#/compare", "task"], ["Explore my gears", "#/explore", "task"]])
      && how && how.textContent === "How gears work" && how.getAttribute("href") === "#/gears" && !how.closest("nav"),
      "AT-031/TASK-002: task control in TASK-001 order; How gears work is a text link outside it, not a task");
    // Tasks from the task control; Gears Explained from the How gears work link; the start screen from All tasks in More.
    const go = (mode) => { sd.querySelector(`.calc-row nav a[data-mode="${mode}"], .calc-row .bar > a[data-nav="${mode}"], #morePanel a[data-nav="${mode}"]`).click(); return [shown().join(), sd.title, ((sd.querySelector('.calc-row nav a[aria-current="page"] .long') || {}).textContent) || "", (sd.querySelector(`#${mode} h1`) || {}).textContent]; };
    const expect = { climb: ["climb", "Make Climbing Easier | BikesExplained", "Make climbing easier", "Make climbing easier"], compare: ["compare", "Compare Two Setups | BikesExplained", "Compare two setups", "Compare two setups"],
      understanding: ["understanding", "Explore My Gears | BikesExplained", "Explore my gears", "Explore my gears"], explained: ["explained", "How Gears Work | BikesExplained", "", "Gears Explained"], start: ["start", "Calculator | BikesExplained", "", "What do you want to figure out?"] };
    for (const [mode, e] of Object.entries(expect)) {
      const got = go(mode);
      check(JSON.stringify(got) === JSON.stringify(e), `NAV-003/TASK-003: ${mode} shows its screen, title "${got[1]}", selected task "${got[2]}", H1 "${got[3]}"`);
    }
    check(["understanding", "compare", "climb"].every((m) => { const end = sd.querySelector(`#${m} .task-end`); return end && end.querySelectorAll(".next-row a").length === 2 && ![...end.querySelectorAll(".next-row a")].some((a) => a.getAttribute("href") === { understanding: "#/explore", compare: "#/compare", climb: "#/climb" }[m]); }),
      "TASK-006: each task ends with a Next row linking to the other two tasks");
    const html = fs.readFileSync(path.join(site.dir, "calculator/index.html"), "utf8");
    check(["What do you want to figure out?", "Make climbing easier", "Compare two setups", "Explore my gears", "Gears Explained", "Put your bike next to another bike or an upgrade."].every((t) => html.includes(t))
      && !/href="#\/" data-(nav|mode)="explained"/.test(html), "NAV-003: the delivered HTML holds the start screen and every screen heading; no link sends #/ to Gears Explained");
    // TASK-004 and INPUT-003: one Advanced Settings dialog, opened from every task's summary line
    go("understanding");
    const change = sd.querySelector("#understanding .open-advanced"), dlg = sd.getElementById("advancedDialog");
    check(sd.querySelectorAll("#advancedDialog").length === 1 && dlg.tagName === "DIALOG" && dlg.contains(sd.getElementById("aero")) && dlg.contains(sd.getElementById("elevation")) && !sd.getElementById("advancedDetails")
      && JSON.stringify([...sd.querySelectorAll("[data-settings]")].map((e) => [e.closest("main > section").id, e.textContent])) === JSON.stringify([["understanding", "Rider 175 lb · Bike 22 lb · Sea level · Typical road · Typical road position"], ["climb", "Sea level · Typical road · Typical road position"]])
      && sd.querySelectorAll(".open-advanced").length === 2,
      'TASK-004/INPUT-007/CMP-V11: the Explore summary names both weights ("Rider 175 lb · Bike 22 lb · Sea level · …"), Compare has no summary line, Plan a Climb\'s does not (its weights are on screen), and the settings live in one <dialog>');
    change.focus(); change.click();
    const opened = dlg.open && sd.activeElement === sd.getElementById("closeAdvanced");
    sd.getElementById("elevation").value = "ft5000"; sd.getElementById("elevation").dispatchEvent(new sw.Event("change", { bubbles: true }));
    dlg.dispatchEvent(new sw.Event("cancel", { cancelable: true }));
    check(opened && !dlg.open && sd.activeElement === change && sd.querySelector("#climb [data-settings]").textContent.startsWith("5,000 ft"),
      "INPUT-003: Change opens the dialog with focus inside; Escape closes it, returns focus to Change, and every summary line updates");
    sw.close();
    const U = await load("/calculator/#/nowhere"), ud = U.dom.window.document;
    check(![...ud.querySelectorAll("main > section[id]")].some((s) => s.id !== "start" && s.id !== "yourBike" && !s.hidden) && !ud.getElementById("start").hidden && /start screen is shown/.test(ud.getElementById("status").textContent),
      "ERR-009: an unknown hash opens the start screen with a notice");
    U.dom.window.close();
    const G = await load("/calculator/#/gears");
    check(!G.dom.window.document.getElementById("explained").hidden && G.dom.window.document.title === "How Gears Work | BikesExplained", "NAV-002: #/gears opens Gears Explained");
    G.dom.window.close();
  }

  // Effort levels (v0.10 RIDE-009, INPUT-002, CALC-I00, CLIMB-003, FUNC-011; AT-082 apart from the verdicts, which come with the cards)
  {
    const C = await load("/calculator/#/climb"), cw = C.dom.window, cd = cw.document, cev = (x) => cw.eval(x);
    const near = (x, y, tol) => Math.abs(x - y) <= tol, LB = 0.45359237;
    const fs0 = cd.querySelector("#climb fieldset.effort");
    const opts = [...fs0.querySelectorAll("input[type=radio]")].map((r) => [r.value, cd.querySelector(`label[for="${r.id}"]`).textContent, cd.getElementById(r.getAttribute("aria-describedby")).textContent, r.checked]);
    check(fs0.querySelector("legend").textContent === "How hard do you want to work on the climb?" && JSON.stringify(opts) === JSON.stringify([
      ["easy", "Easy", "Comfortable. You could chat the whole way up.", false], ["steady", "Steady", "Working, but you could keep it up for a long climb.", true],
      ["hard", "Hard", "Tough. Hard to keep up for more than a few minutes.", false], ["watts", "Enter watts", "For riders who know their power.", false]]),
      "INPUT-002: a four-option radio group with the spec's labels and descriptions; Steady is the default");
    const more = cd.getElementById("climbMore");
    check(cd.getElementById("climbPowerField").hidden && !cd.getElementById("climbPowerMsg").textContent && more.tagName === "DETAILS" && !more.open
      && more.querySelector("summary").textContent === "More options" && more.contains(cd.getElementById("climbCadence")),
      "INPUT-002, CLIMB-003: with an effort chosen, no watts field or power message; target cadence sits under a collapsed More options");
    check(!cd.getElementById("climbConditions") && ![...cd.querySelectorAll("#climb button")].some((b) => /weight or physics/i.test(b.textContent)) && !/Rider \d+ (lb|kg) · Bike/.test(cd.getElementById("climb").textContent),
      "Plan a Climb has no Rider · Bike line or Change weight or physics button (weights are in the bar, physics in Advanced Settings)");
    check(cd.querySelector("#climb .intro").textContent ==="Pick a hill and how hard you want to ride. See if your gears are low enough, and what would make it easier.", "Plan a Climb intro");
    const pick = (v) => { const r = cd.getElementById("effort-" + v); r.checked = true; r.dispatchEvent(new cw.Event("change", { bubbles: true })); };
    const E = [["easy", 79.4, 3.5, 1.26, "Small ring, gear 1 · 34 × 36", 47.1], ["steady", 111.1, 4.9, 1.75, "Small ring, gear 1 · 34 × 36", 65.2], ["hard", 150.8, 6.5, 2.33, "Small ring, gear 2 · 34 × 32", 77.2]];
    E.forEach(([v, w, mph, dev, gear, cad], i) => {
      pick(v);
      const got = JSON.parse(cev(`JSON.stringify({w:climbPower(),mph:lastClimb.speed/0.44704,dev:lastClimb.dev})`));
      const row = [...cd.querySelectorAll("#climbBody tr:first-child td")].map((td) => td.textContent);
      check(near(got.w, w, 0.05) && near(got.mph, mph, 0.05) && near(got.dev, dev, 0.005) && row[0] === gear && row[1] === Math.round(cad) + " RPM",
        `E${i + 1}: ${v} gives ${got.w.toFixed(1)} W, ${got.mph.toFixed(2)} mph, ${got.dev.toFixed(3)} m per pedal turn, ${row[0]} at ${row[1]} (spec ${w} W, ${mph} mph, ${dev} m, ${gear} at ${cad} RPM)`);
    });
    // CLIMB-004, CLIMB-007, LAYOUT-001: the climbing speed line sits below the cards in the results column; the required
    // distance per pedal turn is in the full table's caption, which sits below both columns.
    {
      const basis = cd.querySelector("#climb .climb-basis"), res = cd.getElementById("climbResult"), cap = cd.querySelector("#climbAll caption");
      const want = JSON.parse(cev(`JSON.stringify({mph:roadSpeed(lastClimb.speed),dev:distance(lastClimb.dev)})`));
      check(res.contains(basis) && res.lastElementChild === basis && basis.textContent === `At this effort you would climb at about ${want.mph}.`
        && cap.textContent === `Recommended gear for each setup at your effort and target cadence. Distance needed per pedal turn: ${want.dev}.` && !res.contains(cd.getElementById("climbAll")),
        `CLIMB-004/CLIMB-007: "${basis.textContent}" ends the results column; the table caption gives ${want.dev} per pedal turn`);
    }
    // AT-082, CLIMB-V01, CLIMB-V02: the verdict is the headline, its line follows, and RPM is only in "How this was worked out".
    const sentence = () => cd.getElementById("climbSentence"), verdict = () => cd.getElementById("climbHeadlineNum").textContent, worked = () => cd.getElementById("climbWorkedText").textContent;
    const S = [["easy", "Too hard", "on a 5% climb at an easy effort", 47, "Even your easiest gear would have you grinding."], ["steady", "Workable", "on a 5% climb at a steady effort", 65, "You can ride it, but you’d be pushing harder and pedaling slower than ideal."], ["hard", "Low enough", "on a 5% climb at a hard effort", 87, "You have a gear easy enough to keep a good pedaling pace."]];
    S.forEach(([v, want, text, rpm, meaning], i) => { pick(v);
      check(verdict() === want && sentence().textContent === text && cd.getElementById("climbMeaning").textContent === meaning && worked() === `In your easiest gear you’d pedal at about ${rpm} RPM. RPM is how many times the pedals go around in a minute. The target is 75 RPM. 72 RPM or more (up to 3 below the target) counts as low enough, 50 up to 72 as workable, and anything under 50 as too hard.`,
        `E${i + 1}, CLIMB-V01, CLIMB-V02: "${verdict()}" "${sentence().textContent}" "${meaning}"; ${rpm} RPM in How this was worked out`); });
    // EXPL-013 (amended): "an" before 8, 8.5, 11, 11.5, 18 and 18.5%; "a" otherwise. Half steps show as 5.5%.
    const g = cd.getElementById("climbGrade"), setGrade = (x) => { g.value = String(x); g.dispatchEvent(new cw.Event("input", { bubbles: true })); return sentence().textContent; };
    const grades = [0, 0.5, 1, 5.5, 8, 8.5, 10, 11, 11.5, 12, 18, 18.5, 19, 20];
    const articles = grades.map((x) => (setGrade(x).match(new RegExp(`^on (an?) ${String(x).replace(".", "\\.")}% climb at a hard effort$`)) || [])[1]);
    setGrade(5);
    check(JSON.stringify(articles) === JSON.stringify(grades.map((x) => [8, 8.5, 11, 11.5, 18, 18.5].includes(x) ? "an" : "a")),
      `EXPL-013: "${grades.map((x, i) => `${articles[i]} ${x}%`).join('", "')}"`);
    pick("watts");
    check(sentence().textContent === "on a 5% climb at 180 W" && / · 5% climb at 180 W$/.test(cd.querySelector("#climb .strip-text").textContent), `EXPL-013: Enter watts says "at 180 W" ("${sentence().textContent}")`);
    check(!cd.getElementById("climbPowerField").hidden && cd.getElementById("climbPower").value === "180" && /^180 W is .+ on a sustained climb\.$/.test(cd.getElementById("climbPowerMsg").textContent) && near(cev("climbPower()"), 180, 1e-9),
      `AT-082: Enter watts reveals the power field (180 W) and the CLIMB-003 message ("${cd.getElementById("climbPowerMsg").textContent}")`);
    pick("steady");
    const rider = cd.getElementById("rider"); rider.value = "150"; rider.dispatchEvent(new cw.Event("input", { bubbles: true }));
    check(cd.getElementById("climbPowerField").hidden && !cd.getElementById("climbPowerMsg").textContent && near(cev("climbPower()"), 1.4 * 150 * LB, 1e-9)
      && cd.getElementById("contextTargetLabel").textContent === `Compare with selected climbing target (${Math.round(1.4 * 150 * LB)} W)`,
      "CALC-I00: Steady follows rider weight (150 lb gives " + cev("climbPower()").toFixed(1) + " W), and the Explore target comparison uses it");
    {
      // INPUT-007: the Plan a Climb weight fields and the Advanced Settings ones change the same state, both ways.
      const cr = cd.getElementById("climbRider"), cb = cd.getElementById("climbBike"), sum = () => cd.querySelector("#understanding [data-settings]").textContent;
      const fromDialog = cr.value === "150" && /^Rider 150 lb · Bike 22 lb · /.test(sum());
      cb.value = "30"; cb.dispatchEvent(new cw.Event("input", { bubbles: true }));
      const fromClimb = cd.getElementById("bike").value === "30" && near(cev("state.ride.bikeKg"), 30 * LB, 1e-9) && /^Rider 150 lb · Bike 30 lb · /.test(sum());
      cb.value = "5"; cb.dispatchEvent(new cw.Event("input", { bubbles: true }));
      const invalid = cb.getAttribute("aria-invalid") === "true" && cd.getElementById("climbBikeError").textContent && near(cev("state.ride.bikeKg"), 30 * LB, 1e-9);
      cb.value = "22"; cb.dispatchEvent(new cw.Event("input", { bubbles: true }));
      check(fromDialog && fromClimb && invalid && cb.getAttribute("aria-invalid") === "false",
        "INPUT-007: rider and bike weight edited on Plan a Climb or in Advanced Settings change the same state; the other field and the Explore summary follow; an out-of-range entry keeps the last valid weight");
    }
    cd.getElementById("reset").click();
    check(cev("climbEffort") === "steady" && cd.getElementById("effort-steady").checked, "Reset returns to Steady");
    // A light rider on Easy is below RIDE-005's 50 W entry minimum; the climb still solves.
    rider.value = "80"; rider.dispatchEvent(new cw.Event("input", { bubbles: true })); pick("easy");
    check(!cd.getElementById("climbResult").hidden && !cd.getElementById("climbError").textContent && cev("climbPower()") < 50,
      `CALC-I00: an 80 lb rider on Easy (${cev("climbPower()").toFixed(1)} W) still gets a result; the 50 W minimum applies only to entered watts`);
    pick("hard");
    const hardLink = cev("JSON.stringify(serializeState())");
    C.dom.window.close();
    // FUNC-011: links carry the effort; links without it open on Enter watts when they carry a power target, on Steady otherwise.
    const base = JSON.parse(hardLink);
    const cases = [["with effort hard", base, "hard"], ["without effort, with a 200 W target", { ...base, effort: undefined, target: 200 }, "watts"],
      ["without effort or target", { ...base, effort: undefined, target: undefined }, "steady"]];
    for (const [name, st, want] of cases) {
      const L = await load("/calculator/?state=" + encodeURIComponent(JSON.stringify(st)) + "#/climb"), lw = L.dom.window;
      const ok = /Shared setup loaded/.test(lw.document.getElementById("status").textContent) && lw.eval("climbEffort") === want && lw.document.getElementById("effort-" + want).checked
        && (want !== "watts" || lw.document.getElementById("climbPower").value === "200");
      check(ok, `FUNC-011: a link ${name} opens on ${want}`);
      lw.close();
    }
    const Quiz = require("../../public/assets/js/quiz-engine.js");
    const quizState = JSON.parse(new URL(Quiz.climbLink("road"), "https://site.test").searchParams.get("state"));
    const pageLinks = ["bikes/road/index.html", "bikes/mountain/index.html", "choose/used/index.html"].flatMap((p) => [...fs.readFileSync(path.join(site.dir, p), "utf8").matchAll(/href="\/calculator\/\?state=([^"#]+)/g)].map((m) => JSON.parse(decodeURIComponent(m[1].replace(/&amp;/g, "&")))));
    check(quizState.effort === "steady" && pageLinks.length >= 4 && pageLinks.every((s) => s.effort === "steady"),
      `FUNC-011: quiz and content-page calculator links carry effort "steady" (${pageLinks.length} content-page links)`);
  }

  // Plan a Climb cards (v0.10 CLIMB-004 to CLIMB-008, EXPL-008, A11Y-009; AT-081 with the CL1–CL4 test-supplied candidates, AT-085)
  {
    const C = await load("/calculator/#/climb"), cw = C.dom.window, cd = cw.document, cev = (x) => cw.eval(x);
    const pick = (v) => { const r = cd.getElementById("effort-" + v); r.checked = true; r.dispatchEvent(new cw.Event("change", { bubbles: true })); };
    const grade = (g) => { const i = cd.getElementById("climbGrade"); i.value = String(g); i.dispatchEvent(new cw.Event("input", { bubbles: true })); };
    const facts = (art) => [...art.querySelectorAll(".climb-facts dd")].map((d) => d.textContent);
    const card = (li) => { const art = li.querySelector("article"), hd = cd.getElementById(art.getAttribute("aria-labelledby"));
      return { head: hd.textContent, h: hd, change: (art.querySelector(".climb-change") || {}).textContent, verdict: art.querySelector(".verdict").textContent.trim(), rpm: /RPM/.test([...art.children].filter((e) => e.tagName !== "DETAILS").map((e) => e.textContent).join(" ")), facts: facts(art),
        note: (art.querySelector(".fit-note") || {}).textContent, action: (art.querySelector("button.small-action") || {}).textContent, links: art.querySelectorAll("a").length }; };
    const own = () => card(cd.querySelector("#climbCards > li"));
    const alts = () => [...cd.querySelectorAll("#climbCards > li")].slice(1).map(card);
    // CALC-I09, D-11.1: on a fresh load 46/30 (73.9 RPM) is within 3 RPM of the target, so it works.
    const fresh = alts();
    check(own().verdict === "Workable" && fresh.length === 1 && fresh[0].head === "Smallest change that works" && fresh[0].change === "Smaller chainrings: 46/30" && fresh[0].verdict === "Low enough" && cd.getElementById("climbExplain").hidden,
      `CALC-I09/CLIMB-005: a fresh load suggests "${fresh.map((c) => `${c.head}: ${c.change}, ${c.verdict}`).join("; ")}"`);
    // CL1–CL4 candidates (spec Section 10): cassettes 11–34, 11–44, 10–51 on 50/34; chainrings 48/31 and 46/30 with 11–36.
    cev(`climbCandidateSource=()=>{const cur=current(),mk=(type,ch,order)=>{const setup={...cur,front:[...(ch.front||cur.front)],rear:[...(ch.rear||cur.rear)],cassette:ch.cassette||cur.cassette};return {type,setup,cassette:ch.cassette,order,teethChange:CalcEngine.changedTeeth(cur,setup,type)};};
      return [...['shimano_r7100_12_11_34','sram_pg1231_12_11_44','shimano_m8100_12_10_51'].map((k,i)=>mk('cassette',{rear:catalog[k].teeth,cassette:k},i)),mk('chainring',{front:[31,48]},3),mk('chainring',{front:[30,46]},4)];}`);
    const C44 = "Bigger cassette: SRAM Apex XPLR PG-1231 11–44", C51 = "Bigger cassette: Shimano XT CS-M8100-12 10–51", R4630 = "Smaller chainrings: 46/30";
    const NOTE = "Gearing calculation only. Check that your derailleur, chain length, and crank work with this part. Will it fit my bike?";
    const CL = [
      ["CL1", "steady", 5, "Workable", [["Smallest change that works", R4630, "Low enough", "Small ring, gear 1 · 30 × 36", "0", "0.83, 12% easier than now"], ["Another way", C44, "Low enough", "Small ring, gear 1 · 34 × 44", "0", "0.77, 18% easier than now"],
        ["Most room to spare", C51, "Low enough", "Small ring, gear 3 · 34 × 39", "2", "0.67, 29% easier than now"]]],
      ["CL2", "hard", 8, "Workable", [["Smallest change that works", C51, "Low enough", "Small ring, gear 2 · 34 × 45", "1", "0.67, 29% easier than now"], ["Another way", R4630, "Workable", "Small ring, gear 1 · 30 × 36", "0", "0.83, 12% easier than now"]]],
      ["CL3", "hard", 5, "Low enough", []],
      ["CL4", "steady", 8, "Too hard", [["Closest available", C51, "Workable", "Small ring, gear 1 · 34 × 51", "0", "0.67, 29% easier than now"], ["Closest available", R4630, "Too hard", "Small ring, gear 1 · 30 × 36", "0", "0.83, 12% easier than now"]]],
    ];
    for (const [id, effort, g, verdict, want] of CL) {
      pick(effort); grade(g);
      const o = own(), got = alts();
      const rec = cd.getElementById("climbOwnRec");
      const okOwn = o.head === "Example Road Bike" && o.verdict === verdict && cd.getElementById("climbHeadlineNum").textContent === verdict && !o.rpm
        && (id === "CL3" ? JSON.stringify(o.facts) === JSON.stringify(["Small ring, gear 2 · 34 × 32", "1"]) && rec.hidden
          : o.facts.length === 0 && !rec.hidden && rec.textContent === "Use your easiest gear: Small ring, gear 1 · 34 × 36");
      const okCards = got.length === want.length && want.every((w, i) => got[i].head === w[0] && got[i].change === w[1] && got[i].verdict === w[2] && got[i].facts[0] === w[3] && got[i].facts[1] === w[4] && got[i].facts[2] === w[5] && !got[i].rpm
        && got[i].note === NOTE && got[i].action === "Compare side by side" && got[i].links === 0);
      const easier = cd.getElementById("climbEasier"), easierHeads = [...easier.querySelectorAll("h3")].map((x) => x.textContent);
      const okCase = id === "CL3" ? !easier.hidden && !easier.open && JSON.stringify(easierHeads) === JSON.stringify([C51, C44]) : easier.hidden;
      const okExplain = (id === "CL4") === !cd.getElementById("climbExplain").hidden && cd.getElementById("climbNone").hidden;
      check(okOwn && okCards && okCase && okExplain, `AT-081 ${id}: ${effort}, ${g}%: Example Road Bike ${o.verdict} (no RPM on any card; ${id === "CL3" ? o.facts[0] : rec.textContent}); cards ${got.map((c) => `${c.head} [${c.change}: ${c.verdict}, ${c.facts[0]}, ${c.facts[1]} left, ${c.facts[2]}]`).join("; ") || "none"}`
        + (id === "CL3" ? `; See easier options (collapsed): ${easierHeads.join(", ")}` : "") + (id === "CL4" ? "; EXPL-008 shown" : ""));
    }
    check(cd.getElementById("climbExplain").textContent === "None of these changes gets your gears low enough for this climb. Bigger rear sprockets, smaller chainrings, or an easier effort would help.",
      `EXPL-008: "${cd.getElementById("climbExplain").textContent}"`);
    const lis = [...cd.querySelectorAll("#climbCards > li")];
    check(cd.getElementById("climbCards").tagName === "UL" && lis.every((li) => { const a = li.querySelector("article"), hd = a && cd.getElementById(a.getAttribute("aria-labelledby")); return hd && a.contains(hd) && /^H[23]$/.test(hd.tagName); }),
      "A11Y-009: the climb cards are a list; each card is named by its own heading, in visual order");
    // CLIMB-008: changes update the cards live, with one polite announcement.
    const live = cd.getElementById("climbLive");
    pick("steady"); grade(5); const before = live.textContent; grade(8);
    check(live.getAttribute("aria-live") === "polite" && before === "Example Road Bike: workable on a 5% climb at a steady effort. You can ride it, but you’d be pushing harder and pedaling slower than ideal. 3 suggested changes."
      && live.textContent === "Example Road Bike: too hard on an 8% climb at a steady effort. Even your easiest gear would have you grinding. No change gets your gears low enough for this climb. Showing the 2 closest options.",
      `CLIMB-008: the cards update with the grade, and the polite announcement says so ("${before}" then "${live.textContent}")`);
    // AT-085: the real candidates. No cassette has a fit group, so only chainring alternatives appear.
    cev("climbCandidateSource=()=>CalcEngine.climbCandidates(current(),{presetFronts:PRESET_FRONTS,catalog})");
    grade(5);
    const real = alts(), groups = [...cd.querySelectorAll("#climbBody tr.group th")].map((x) => x.textContent), all = cd.getElementById("climbAll");
    check(real.length > 0 && real.every((c) => /^Smaller chainrings: /.test(c.change)) && JSON.stringify(groups) === JSON.stringify(["Smaller chainrings", "Other bike types, for reference"])
      && cd.getElementById("climbAllSummary").textContent === "Show all 11 setups compared" && !all.open && cd.querySelectorAll("#climbBody tr:not(.group)").length === 11,
      `AT-085, CLIMB-007: the Road baseline gets chainring cards only (${real.map((c) => c.head + ": " + c.change).join("; ")}); "Show all 11 setups compared" is collapsed, with {label}, 6 chainring rows and 4 baselines`);
    check(live.textContent.endsWith(" 1 suggested change."), `CLIMB-008: one suggestion is announced in the singular ("${live.textContent}")`);
    // CLIMB-V02: a whole number that would contradict the verdict shows one decimal: 48/31 is 71.5 RPM, Workable, not 72.
    const rowOf = (t) => [...[...cd.querySelectorAll("#climbBody tr:not(.group)")].find((tr) => tr.textContent.startsWith(t)).querySelectorAll("td")].map((td) => td.textContent);
    const near = rowOf("Smaller chainrings: 48/31"), meets = rowOf("Smaller chainrings: 46/30"), keep = cev("JSON.stringify(state.active)");
    cev("installActive({...state.active,data:{...current(),sourceId:null,front:[31,48]}})"); const nearText = cd.getElementById("climbWorkedText").textContent; cev(`installActive(${keep})`);
    check(near[1] === "71.5 RPM" && near[3] === "Workable" && near[4] === "71.5 RPM" && meets[1] === "74 RPM" && meets[3] === "Low enough" && meets[4] === "74 RPM" && nearText.includes("about 71.5 RPM."),
      `CLIMB-V02: 48/31 shows ${near[4]}, ${near[3]}; 46/30 shows ${meets[4]}, ${meets[3]}`);
    grade(8); const one = alts();
    check(one.length === 1 && one[0].head === "Closest available" && live.textContent.endsWith(" No change gets your gears low enough for this climb. Showing the closest option."),
      `CLIMB-008: one closest option is announced in the singular ("${live.textContent}")`);
    grade(5);
    const headRow = [...cd.querySelectorAll(".climb-table thead th")].map((x) => x.textContent);
    check(JSON.stringify(headRow) === JSON.stringify(["Setup", "Recommended gear", "Cadence in that gear", "Easier gears left", "Verdict", "Cadence in lowest gear", "Action"])
      && cd.querySelector("#climbBody tr:not(.group) th").textContent.startsWith("Example Road Bike") && [...cd.querySelectorAll("#climbBody tr:not(.group) td:nth-child(5)")].every((td) => /^(Low enough|Workable|Too hard)$/.test(td.textContent)),
      "CLIMB-007: the full table's columns, {label} first, and CALC-I09 verdicts");
    const rule = () => cd.getElementById("climbRule").textContent, target = cd.getElementById("climbCadence"), rule75 = rule();
    target.value = "80"; target.dispatchEvent(new cw.Event("input", { bubbles: true })); const rule80 = rule(), worked80 = cd.getElementById("climbWorkedText").textContent;
    target.value = "75"; target.dispatchEvent(new cw.Event("input", { bubbles: true }));
    check(/ 72 RPM or more, up to 3 below your target; Workable means 50 RPM up to 72; /.test(rule75) && / 77 RPM or more, .* up to 77; /.test(rule80) && worked80.includes("The target is 80 RPM. 77 RPM or more") && !/at your target cadence or faster/.test(cd.getElementById("climb").textContent),
      `CALC-I09: the note under the full table and How this was worked out give the 3 RPM rule and follow the target ("${rule75}")`);
    // Compare side by side: the candidate goes into "Compare with"; the comparison gear is the closest match; your bike is unchanged.
    const firstAlt = cd.querySelector("#climbCards > li:nth-child(2) button.small-action"), want0 = JSON.parse(cev("JSON.stringify(lastCards.sel.cards[0].candidate)"));
    const activeBefore = cev("JSON.stringify(state.active)"); firstAlt.click();
    const B = JSON.parse(cev("JSON.stringify(state.comparison.B)"));
    check(!cd.getElementById("compare").hidden && cev("JSON.stringify(state.active)") === activeBefore && B.data.front.join() === want0.setup.front.join() && B.data.rear.join() === want0.setup.rear.join()
      && cev("(()=>{const g=closestGear(state.comparison.B.data,activeCalculation().dev);return g.fi===state.comparison.B.fi&&g.ri===state.comparison.B.ri})()") && B.data.tire.join() === "28,622" && /^Comparing your bike with the \d\d\/\d\d version\. Smaller chainrings: /.test(cd.getElementById("status").textContent),
      `CLIMB-006: Compare side by side opens Compare Bikes with ${B.data.front.slice().reverse().join("/")} at the closest matching gear; your bike is unchanged`);
    cev("navigate('climb')");
    cd.getElementById("tryClimbGear").click();
    const rec = JSON.parse(cev("JSON.stringify(lastCards.cur.rec)"));
    check(!cd.getElementById("understanding").hidden && cev("state.active.fi") === rec.fi && cev("state.active.ri") === rec.ri && cev("state.ride.inputMode") === "speed",
      "CLIMB-002: Try this gear selects the recommended gear in Explore Gears at the climbing speed");
    // No candidates at all: a 1× 20T bike.
    cev("navigate('climb');installActive({data:{category:'Custom',name:'Custom',group:'Custom',sourceId:null,front:[20],rear:[11,13,15,17,19,21,24,28,32,36,42],tire:[28,622],measuredM:null},fi:0,ri:0})");
    grade(20);
    const none = cd.getElementById("climbNone");
    check(!none.hidden && alts().length === 0 && none.textContent.startsWith("There’s no suggested change for this bike. Compare it with another setup to see what would help.") && none.querySelector('a[href="#/compare"]'),
      "AT-085, CLIMB-005: a bike with no candidates shows the no-suggestion message and a link to Compare Bikes");
    C.dom.window.close();
  }

  // Headlines (THEME-006, LAYOUT-003, TASK-005, UX-001, CLIMB-004; AT-089). Compare is in compare.test.js.
  {
    const H = await load("/calculator/#/explore"), hw = H.dom.window, hd = hw.document, hev = (x) => hw.eval(x);
    // EXP-V01, EXP-V02: the gear ratio leads in both modes; distance, speed and cadence are at the secondary size.
    hev("navigate('understanding')");
    const t = (i) => hd.getElementById(i).textContent, rows = () => ["enteredLabel", "enteredValue", "resultLabel", "resultValue"].map(t), top = () => [t("headlineValue"), t("ratioSentence"), t("shiftNote")];
    const speedMode = rows(), first = top(); await new Promise((r) => setTimeout(r, 250)); const liveSpeed = t("liveResults");
    hev("switchDrive()"); const cadMode = rows(), cadTop = top(); hev("switchDrive()");
    const sec = hd.querySelector("#understanding .secondary-results");
    check(JSON.stringify(speedMode) === JSON.stringify(["Speed (you set this)", "7.0 mph", "Required cadence", "73 RPM"]) && JSON.stringify(cadMode) === JSON.stringify(["Cadence (you set this)", "73 RPM", "Speed at your cadence", "7.0 mph"])
      && JSON.stringify(first) === JSON.stringify(["1.21", "One pedal turn turns the wheel 1.21 times.", ""]) && JSON.stringify(cadTop) === JSON.stringify(first) && hd.getElementById("shiftNote").hidden
      && ["dev", "enteredValue", "resultValue"].every((i) => sec.contains(hd.getElementById(i))) && !/Gear ratio/.test(sec.textContent) && hd.querySelectorAll("#understanding .hl-num").length === 1
      && liveSpeed.startsWith("Gear ratio 1.21. One pedal turn turns the wheel 1.21 times. At the same speed, an easier gear makes you pedal faster"),
      `AT-032/EXP-V01/EXP-V02: Explore leads with "${first.slice(0, 2).join(" ")}" in both modes; distance, speed and cadence are secondary; the announcement opens the same way`);
    const how = hd.getElementById("howLink");
    check(how.textContent === "How gears work" && how.getAttribute("href") === "#/gears", "EXP-004: the link below the drawing says How gears work and opens #/gears");
    // AT-109, EXP-V03: rear chips easier to harder, front chips as before, shift buttons kept
    const chips = (id) => [...hd.getElementById(id).children].map((b) => b.textContent), ends = [...hd.getElementById("rearGears").nextElementSibling.children].map((e) => e.textContent);
    check(chips("rearGears").join() === "36T,32T,28T,24T,21T,19T,17T,15T,14T,13T,12T,11T" && chips("frontGears").join() === "34T,50T" && /Easier/.test(ends[0]) && /Harder/.test(ends[1]) && ends.length === 2
      && ["frontSmaller", "frontLarger", "rearLarger", "rearSmaller"].every((i) => !hd.getElementById(i).hidden), `AT-109: rear chips ${chips("rearGears").join(" ")}, "${ends.join('" to "')}", with the four shift buttons`);
    // AT-106: the change from the last gear, on taps, shift buttons and near-equal gears; it goes when something else changes
    const tap = (n) => [...hd.getElementById("rearGears").children].find((b) => b.textContent === n + "T").click(), strip = () => hd.querySelector("#understanding .strip-text").textContent;
    tap(24); const a24 = [...top(), strip()]; await new Promise((r) => setTimeout(r, 250)); const live24 = t("liveResults");
    tap(24); const again = t("shiftNote"); hd.getElementById("rearLarger").click(); const back = t("shiftNote");
    const speed = hd.getElementById("desiredSpeed"); speed.value = "8"; speed.dispatchEvent(new hw.Event("input", { bubbles: true })); const gone = hd.getElementById("shiftNote").hidden;
    // 34 × 15 (2.267) and 50 × 22 (2.273) are 0.3% apart
    hev("installActive({...state.active,data:{...current(),sourceId:null,rear:[15,22]},fi:0,ri:0});shift(1,1)"); const near = t("shiftNote");
    check(JSON.stringify(a24) === JSON.stringify(["1.42", "One pedal turn turns the wheel 1.42 times.", "17% harder than the last gear.", "Gear ratio 1.42"]) && live24.startsWith("Gear ratio 1.42. One pedal turn turns the wheel 1.42 times. 17% harder than the last gear. ")
      && again === "" && back === "14% easier than the last gear." && gone && near === "Nearly the same as the last gear.",
      `AT-106/EXP-V01: tap 24T: ${a24.join(" ")}; back: "${back}"; near-equal gears: "${near}"; nothing for the same gear again or after a speed change`);
    hd.getElementById("reset").click(); hev("navigate('understanding')");
    // Repeated text removed (v0.11 UX-001): the Explore results name no weights (the summary line does).
    const resultsText = hd.querySelector("#understanding .results").textContent;
    check(!hd.getElementById("resultWeight") && !/Rider \d+ (lb|kg) · Bike/.test(resultsText) && /^Rider 175 lb · Bike 22 lb · /.test(hd.querySelector("#understanding [data-settings]").textContent),
      "UX-001: no weights line in the Explore results; the summary line names them");
    // Plan a Climb: E2 and E3 headlines, and AT-105: no RPM on a fresh load outside the closed sections.
    hev("navigate('climb')");
    const head = () => ["climbHeadline", "climbSentence"].map((i) => hd.getElementById(i).textContent.trim()).join(" ");
    const e2 = head(); hev("climbEffort='hard';renderClimb()"); const e3 = head(); hev("climbEffort='steady';renderClimb()");
    const card = hd.querySelector("#climbCards article.own"), order = [...card.children].filter((e) => !e.hidden).map((e) => e.id || e.tagName);
    check(e2 === "Workable on a 5% climb at a steady effort" && e3 === "Low enough on a 5% climb at a hard effort" && hd.querySelector("#climbHeadline .sev[aria-hidden=true]") && hd.getElementById("climbHeadline").classList.contains("v-workable")
      && JSON.stringify(order) === JSON.stringify(["climbOwnHead", "climbHeadline", "climbSentence", "climbMeaning", "climbOwnRec", "tryClimbGear", "climbWorked"]) && hd.querySelectorAll("#climb .hl-num").length === 1,
      `AT-089/CLIMB-V01: E2 "${e2}", E3 "${e3}"; then the gear, Try this gear, and How this was worked out`);
    const shut = hd.getElementById("climb").cloneNode(true); for (const x of shut.querySelectorAll("details:not([open])")) for (const c of [...x.children]) if (c.tagName !== "SUMMARY") c.remove();
    const worked = hd.getElementById("climbWorked");
    check(!worked.open && worked.querySelector("summary").textContent === "How this was worked out" && !/RPM|cadence/i.test(shut.textContent) && /65 RPM/.test(worked.textContent) && /RPM/.test(hd.getElementById("climbAll").textContent),
      "AT-105/CLIMB-V02: a fresh load of Plan a Climb shows no RPM until How this was worked out or the full table is opened");
    H.dom.window.close();
  }

  // Home forwarding script
  const code = fs.readFileSync(path.join(PUBLIC, "assets/js/forward-calculator.js"), "utf8");
  const forward = (search, hash) => {
    let to = null;
    vm.runInNewContext(code, { window: { location: { search, hash, replace(u) { to = u; } } } });
    return to;
  };
  check(forward("", "#/explore") === "/calculator/#/explore", "/#/explore forwards to /calculator/#/explore");
  check(forward("", "#/") === "/calculator/#/gears", "/#/ (the old app's Gears Explained) forwards to /calculator/#/gears");
  check(forward("?state=%7B%7D", "#/compare") === "/calculator/?state=%7B%7D#/compare", "/?state=...#/compare forwards with state and screen");
  check(forward("?state=%7B%7D", "") === "/calculator/?state=%7B%7D", "/?state=... with no screen forwards");
  check(forward("", "") === null, "plain / stays on Home");
  check(forward("", "#main") === null, "same-page anchors on Home (#main) do not forward");

  console.log(`\nPassed: ${pass}  Failed: ${fail}`);
  process.exit(fail ? 1 : 0);
})();
