/**
 * Compare two setups (calculator spec v0.12, Section 6.6): fixtures K1 to K5 and J1 to J3, and AT-099 to AT-104 and AT-108,
 * on the built page in jsdom. Layout, keyboard and widths (AT-107) are in layout.test.js; axe is in a11y.test.js.
 */
const fs = require("fs");
const path = require("path");
const { walk } = require("./site-lib");
const { site, load } = require("./calc-page").openCalcSite();
const Engine = require("../../public/assets/js/calc-engine.js");

let pass = 0, fail = 0;
const check = (c, m) => { c ? pass++ : fail++; console.log((c ? "✓ " : "✗ ") + m); };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const ROAD = "road-2x12-5034-hg710", MTB = "mtb-1x12-32-1051";
const note = (name, tires, up, heights, w) => `Percentages include wheel size. ${tires ? `With its ${tires} tires, the` : "The"} ${name}’s wheels are ${up ? "taller" : "shorter"} (${heights}), so each gear is about ${w}% ${up ? "harder" : "easier"} than its ratio suggests.`;
const TRADE = (q) => `Climbing gets easier. The trade: the hardest gear is ${q} easier too, so you spin out sooner going fast.`;
const NONE = "No gear here goes beyond what your bike already has.", SAME = "The easiest and hardest gears don’t change.";

(async () => {
  const P = await load("/calculator/#/compare"), w = P.dom.window, d = w.document, ev = (x) => w.eval(x), $ = (id) => d.getElementById(id), text = (id) => $(id).textContent;
  const choose = (id, v) => { const s = $(id); s.value = v; s.dispatchEvent(new w.Event("change", { bubbles: true })); };
  const row = (i) => [...$("bikeTableBody").children[i].querySelectorAll("td b")].map((b) => b.textContent);
  const under = (i) => [...$("bikeTableBody").children[i].querySelectorAll("th small, td small")].map((b) => b.textContent);
  const orange = () => d.querySelectorAll("#chartB .gear-tick.beyond").length;
  check(P.errors.length === 0, "Compare loads with no script errors" + (P.errors.length ? ": " + P.errors.join(" | ") : ""));
  check(ev("state.comparison.B.data.sourceId") === MTB && ev("current().sourceId") === ROAD, "CMP-V12: the first visit compares Road with Mountain");

  // CMP-V01, CMP-V03, CMP-V04: order, wording and controls
  const cards = [...d.querySelectorAll("#compare .task-inputs > section")], results = [...d.querySelectorAll("#compare .task-results > section")], task = d.querySelector("#compare .task");
  check(text("compareTitle") === "Compare two setups" && d.querySelector("#compare .intro").textContent === "See how another bike or a gearing change stacks up against yours."
    && eq(cards.map((c) => c.querySelector("h2").textContent), ["Your bike", "Compare with"]) && eq(results.map((c) => c.querySelector("h2").textContent), ["On the Mountain 1×12", "Every gear, side by side", "The whole bike, in numbers"])
    && eq([...task.querySelectorAll(":scope > section.card > details > summary")].map((s) => s.textContent), ["Compare one gear at a time", "View all gears compared"]) && !$("oneGear").open && !$("allCompared").open
    && task.lastElementChild.querySelector(".next-row"), "CMP-V01: heading, intro, two cards, headline then chart then table, two collapsed sections, Next row");
  const names = { A: "your bike", B: "the Mountain 1×12" };
  for (const [side, card] of [["A", cards[0]], ["B", cards[1]]]) {
    const [help, wheels] = card.querySelectorAll("details"), visible = (s) => s.firstChild.textContent;
    check(card.querySelector("label").firstChild.textContent === "Bike or gearing" && $("edit" + side).textContent === "Edit" && $("edit" + side).getAttribute("aria-label") === "Edit " + names[side]
      && visible(help.querySelector("summary")) === "Help me identify my gearing" && help.querySelector("summary").textContent.endsWith(" for " + names[side]) && !help.open
      && /^Verified sequence \(.+\); confirm your components\.$/.test(help.querySelector("summary + p").textContent) && !/sequence/.test(wheels.textContent)
      && visible(wheels.querySelector("summary")) === "Wheels and tires" && wheels.querySelector("summary").textContent === `Wheels and tires for ${names[side]} · ${{ A: "700×28c", B: "29×2.4 in" }[side]}` && !wheels.open
      && /^Wheel\/tire: .+Circumference \d+ mm, estimated\.$/.test(wheels.textContent.replace(/^.*?(?=Wheel\/tire)/, "")),
      `CMP-V03/CMP-V04: the "${card.querySelector("h2").textContent}" card's controls are named for ${names[side]}; the sequence status opens the help, and the wheels section has none`);
  }
  check(cards[0].textContent.includes("Shared with the other tabs.") && !cards[1].textContent.includes("Shared with") && $("copyCurrent").textContent === "Copy my bike", 'CMP-V03: "Shared with the other tabs." on your bike only; Copy my bike on the other');

  // AT-099: K1 to K5, and AT-090: J1 to J3 values
  const K = [
    ["K1", MTB, "Mountain 1×12", ["0.94", "0.63", "27% easier"], ["4.55", "3.20", "23% slower"], TRADE("23%"), note("Mountain 1×12", "wider", true, "29.3 in vs 26.7 in", 10), 27.097, -22.747],
    ["K2", "road-2x12-5034-r7100", "11–34 version", ["0.94", "1.00", "5.9% harder"], ["4.55", "4.55", "the same"], "Climbing gets harder, and the hardest gear stays the same. The steps between gears change instead.", "", -5.882, 0],
    ["K3", "gravel-2x10-4630-hg500", "Gravel 2×10", ["0.94", "0.88", "3.3% easier"], ["4.55", "4.18", "4.7% slower"], TRADE("4.7%"), note("Gravel 2×10", "wider", true, "27.6 in vs 26.7 in", 4), 3.267, -4.743],
    ["K4", "mtb-2x10-3622-1136", "Mountain 2×10", ["0.94", "0.61", "33% easier"], ["4.55", "3.27", "26% slower"], TRADE("26%"), note("Mountain 2×10", "", true, "27.5 in vs 26.7 in", 3), 33.385, -25.876],
    ["K5", null, "Road 2×12", ["0.94", "0.94", "the same"], ["4.55", "4.55", "the same"], SAME, "", 0, 0],
  ];
  for (const [id, key, name, up, fast, sentence, wheel, p, q] of K) {
    if (key) choose("setupB", key); else $("copyCurrent").click();
    const c = Engine.compareSetups(...JSON.parse(ev("JSON.stringify([state.active.data,state.comparison.B.data])")));
    const big = up[2] === "the same" ? "The same" : up[2], strip = up[2] === "the same" ? [`${name}: same easiest gear`] : [`${name}: ${up[2]}`, " in the easiest gear", " uphill"]; // LAYOUT-002: the full, then the short ending
    check(eq(row(0), up) && eq(row(1), fast) && text("compareNum") === big && d.querySelector("#compareHeadline .hl-line").textContent === big + " in the easiest gear" && text("compareTitleB") === "On the " + name
      && text("compareExplanation") === sentence && text("wheelNote") === wheel && $("wheelNote").hidden === !wheel && Math.abs(c.p - p) <= 0.01 && Math.abs(c.q - q) <= 0.01
      && eq([...d.querySelector("#compare .strip-text").childNodes].map((n) => n.textContent), strip) && text("compareLive") === `On the ${name}: ${up[2]} in the easiest gear. ${sentence}`,
      `AT-099 ${id}: On the ${text("compareTitleB").slice(7)}: ${text("compareNum")}; ${row(0).join(" / ")}; ${row(1).join(" / ")}; ${text("compareExplanation")} ${text("wheelNote") || "(no wheel note)"}`);
    // AT-103 on K1 and K5
    if (id === "K1") check(orange() === 3 && text("chartText") === "3 gears easier than anything on your bike." && !$("chartKey").hidden && d.querySelectorAll("#chartA .gear-tick").length === 24 && d.querySelectorAll("#chartB .gear-tick").length === 12 && !d.querySelector("#chartA .beyond")
      && $("chartA").getAttribute("role") === "img" && $("chartA").getAttribute("aria-label") === "Your bike: easiest gear ratio 0.94, hardest gear ratio 4.55" && $("chartB").getAttribute("aria-label") === "Mountain 1×12: easiest gear ratio 0.63, hardest gear ratio 3.20",
      "AT-103 K1: 24 and 12 ticks, 3 of them orange, the line says so, and each row has an accessible name");
    if (id === "K5") check(orange() === 0 && text("chartText") === NONE && $("chartKey").hidden, `AT-103 K5: no orange ticks or key; "${text("chartText")}"`);
  }
  check(eq(under(0), ["Lower gear ratios make climbs easier.", "Easiest gear ratio", "Easiest gear ratio", "in its easiest gear"]) && eq(under(1), ["Higher gear ratios give you more speed.", "Hardest gear ratio", "Hardest gear ratio", "in its hardest gear"])
    && eq([...$("bikeTableBody").querySelectorAll("th")].map((t) => t.firstChild.textContent), ["Up the hill", "Going fast"]), "CMP-V08: two rows with their labels and lines");
  check(text("fitLine") === "Gearing math only. Check that any new part fits your bike." && $("wheelNote").nextElementSibling === $("fitLine"), "SITE-002/CMP-V08: the fit line sits under the table and the wheel note");
  // CMP-V06: every sentence in the table, and CMP-V07's counts in the singular and both ways
  const say = (p, ps, q, qs) => ev(`compareSentence(${p},${JSON.stringify(ps)},${q},${JSON.stringify(qs)})`);
  check(eq([say(5, "5.0%", 5, "5.0%"), say(5, "5.0%", 0, null), say(-5, "5.0%", 12, "12%"), say(-5, "5.0%", -5, "5.0%"), say(0, null, 12, "12%"), say(0, null, -12, "12%")],
    ["You gain at both ends: an easier gear for hills and a harder one for speed.", "Climbing gets easier, and you keep the same hardest gear.", "Climbing gets harder. In return, the hardest gear is 12% harder, for more speed.",
      "Climbing gets harder, and the top end drops too.", "Climbing stays the same. The hardest gear is 12% harder, for more speed.", "Climbing stays the same. The hardest gear is 12% easier, so you spin out sooner."]), "CMP-V06: the other six sentences");
  const custom = (o) => ev(`state.comparison.B={data:{category:'Custom',name:'Custom',group:'Custom',sourceId:null,measuredM:null,tire:[28,622],...${JSON.stringify(o)}},fi:0,ri:0};renderCompare();`);
  custom({ front: [34, 50], rear: [10, 12, 13, 14, 15, 17, 19, 21, 24, 28, 32, 40] });
  check(text("chartText") === "1 gear easier and 2 gears harder than anything on your bike." || text("chartText") === "1 gear easier and 1 gear harder than anything on your bike.", `CMP-V07: gears beyond both ends ("${text("chartText")}")`);
  // CMP-V09 in Metric and with a measured circumference (no tire wording)
  choose("setupB", MTB); ev("state.units='metric';renderCompare()");
  const metric = text("wheelNote"); ev("state.units='imperial';state.comparison.B.data.measuredM=2.3;renderCompare()");
  check(metric === note("Mountain 1×12", "wider", true, "744 mm vs 678 mm", 10) && text("wheelNote") === note("Mountain 1×12", "", true, "28.8 in vs 26.7 in", 8) && /measured\.$/.test(text("setupWheelNoteB")), "CMP-V09: whole mm in Metric; a measured circumference drops the tire wording");

  // AT-104 and CMP-V10
  choose("setupB", MTB);
  const chip = (box, t) => [...$(box).children].find((b) => b.textContent === t + "T");
  chip("oneFront", 34).click(); chip("oneRear", 28).click();
  const NEAR = "These feel nearly identical. That’s expected, because this is the closest match. Look at the easiest and hardest gears to see the real difference.", WHEELS = " The ratios don’t line up exactly because the wheels are different sizes.";
  check($("oneGear").querySelector("p").textContent === "Pick a gear on your bike to see the closest match on the other one." && text("oneIdA") === "Small ring, gear 3 · 34 × 28" && text("oneRatioA") === "1.21" && text("oneIdB") === "Gear 5 · 32 × 28" && text("oneRatioB") === "1.14"
    && text("oneGearText") === NEAR + WHEELS && text("oneGearLive").includes("Gear 5 · 32 × 28, ratio 1.14"), `AT-104: 34 × 28 (1.21) matches ${text("oneIdB")} (${text("oneRatioB")}): "${text("oneGearText")}"`);
  check(eq([...$("oneRear").children].map((b) => parseInt(b.textContent)), [36, 32, 28, 24, 21, 19, 17, 15, 14, 13, 12, 11]) && eq([...$("oneFront").children].map((b) => b.textContent), ["34T", "50T"]) && chip("oneRear", 28).getAttribute("aria-pressed") === "true",
    "CMP-V10: chips run easier to harder, for your bike only, with the shared gear pressed");
  chip("oneFront", 50).focus(); chip("oneFront", 50).click(); chip("oneRear", 11).click();
  check(ev("state.active.fi===1&&state.active.ri===0") && text("oneGearText") === "This is the closest gear there is, and it’s still 23% easier." + WHEELS && d.activeElement === chip("oneFront", 50) && ev("numberedGears(state.comparison.B.data).at(-1).ri===state.comparison.B.ri"),
    `CMP-V10/MATCH-002: 50 × 11 changes the shared gear and keeps focus; "${text("oneGearText")}"`);
  chip("oneFront", 34).click(); chip("oneRear", 28).click();

  // AT-100: words that must not appear, in visible or accessible text, with everything open and in the Edit dialogs
  const attrs = (root) => [root, ...root.querySelectorAll("*")].flatMap((e) => ["aria-label", "title", "placeholder", "alt"].map((a) => e.getAttribute(a) || ""));
  const screen = () => $("compare").textContent + " " + attrs($("compare")).join(" ");
  const BANNED = /\b(RPM|rpm|[Ww]atts?|\d+ W|[Ww]eights?|[Gg]rade|Comparison Setup|Current Setup|[Gg]ear range)\b|\bDifference\b/; // "the real difference" is approved wording (CMP-V10); a Difference column is not
  const all = screen(), hit = all.match(BANNED);
  check(!hit, "AT-100: no RPM, watts, weight, grade, Comparison Setup, Difference or Gear range on Compare" + (hit ? ` (found "${hit[0]}")` : ""));
  $("editB").click(); const editB = text("customTitle") + " " + text("editorScope"); $("cancelCustom").click();
  $("editA").click(); const editA = text("customTitle") + " " + text("editorScope"); $("cancelCustom").click();
  check(editB === "Edit the Mountain 1×12 Changes apply only to the Mountain 1×12; cancelling keeps the original." && editA === "Edit your bike Changes update your bike in every screen; cancelling keeps the original.", "CMP-V05: the Edit dialog names each bike");
  const everywhere = [...walk(site.dir, ".js"), path.join(site.dir, "calculator/index.html")].filter((f) => !/Comparison Setup/.test(fs.readFileSync(f, "utf8")) === false).map((f) => path.relative(site.dir, f));
  check(everywhere.length === 0, "CMP-V05: \"Comparison Setup\" is in no built calculator file" + (everywhere.length ? ": " + everywhere.join(", ") : ""));

  // AT-101: swap K1 with the two dropdowns alone (SETUP-006)
  choose("setupA", MTB); choose("setupB", ROAD);
  check(eq(row(0), ["0.63", "0.94", "37% harder"]) && eq(row(1), ["3.20", "4.55", "29% faster"]) && text("compareExplanation") === "Climbing gets harder. In return, the hardest gear is 29% harder, for more speed." && text("wheelNote") === note("Road 2×12", "narrower", false, "26.7 in vs 29.3 in", 9)
    && text("chartText") === "4 gears harder than anything on your bike.", `AT-101: Mountain against Road by dropdown alone: ${row(0)[2]}, ${row(1)[2]}; ${text("wheelNote")}`);
  check(["A", "B"].every((x) => $(`setup${x}Wheel`).querySelectorAll("input").length === 2 && !$(`setup${x}Wheel`).closest("details").open) && $("setupAWheel").querySelector("input[value=keep]").parentElement.textContent === "Keep the previous wheel/tire: 700×28c (ISO 28-622)" && $("setupBWheel").querySelector("input[value=keep]").parentElement.textContent.startsWith("Keep the wheel/tire from your bike: "), "CMP-V03/SETUP-005: the wheel choice waits inside Wheels and tires, which stays closed, on both cards, each with its own wording");
  const sizes = () => ["A", "B"].map((x) => text("setupWheelSize" + x)), swapped = sizes();
  $("setupAWheel").querySelector("input[value=keep]").click();
  check(ev("current().tire.join()") === "28,622" && !$("setupBWheel").querySelector("input"), "SETUP-005: keeping the old wheel applies at once; the other card drops its offer of a wheel your bike no longer has");

  const kept = sizes(), iso = ev("tireSize({tire:[99,559]})");
  check(eq(swapped, [" · 29×2.4 in", " · 700×28c"]) && eq(kept, [" · 700×28c", " · 700×28c"]) && iso === "ISO 99-559", `CMP-V03: the closed Wheels and tires lines follow each bike (${swapped.join(",")}; after keeping the old wheel${kept.join(",")}; no familiar name: ${iso})`);

  // AT-102: the bike is shared; the bar is on every screen but Compare
  const bar = [!$("yourBike").hidden];
  for (const s of ["climb", "understanding", "explained", "start", "compare"]) { ev(`navigate('${s}')`); bar.push(!$("yourBike").hidden); if (s === "climb" || s === "understanding") check(text("setupTitle") === "Your Bike" && ev("current().sourceId") === MTB && text("bikeShort").startsWith("32T · 10–51"), `AT-102: the bike chosen on Compare is "Your Bike", 32T · 10–51, on ${s}`); }
  check(eq(bar, [false, true, true, true, true, false]), "AT-102/CMP-V02: the Your bike bar shows on Climb, Explore, Gears Explained and the start screen, not on Compare");
  $("oneFrontRow").hidden ? check(true, "CMP-V10: a 1× bike hides the front chip row") : check(false, "CMP-V10: a 1× bike hides the front chip row");

  // Reset keeps the comparison
  $("reset").click();
  check(text("status") === "Defaults restored. Units and the comparison bike are unchanged." && ev("state.comparison.B.data.sourceId") === ROAD && ![...d.querySelectorAll("#compare details")].some((x) => x.open), "FUNC-010: Reset keeps the comparison bike and closes the sections");

  // AT-108: names from Compare side by side on Climb
  ev("navigate('climb')");
  const side = (re) => { const b = [...d.querySelectorAll("#climb button.small-action")].find((x) => re.test(x.getAttribute("aria-label"))); b.click(); return [ev("state.mode"), ev("compName()"), text("compareTitleB")]; };
  const rings = side(/Smaller chainrings: 46\/30/);
  // No catalog cassette has a fit group yet (D-10.5), so the test gives two of them one.
  ev("navigate('climb');climbCandidateSource=()=>{const own=current().cassette,both={};for(const k of [own,'sram_pg1231_12_11_44'])both[k]={...catalog[k],fitGroup:'test'};return CalcEngine.climbCandidates(current(),{presetFronts:PRESET_FRONTS,catalog:both});};renderClimb()");
  const cassette = side(/11–44/);
  ev("navigate('climb')"); const other = side(/side by side: Mountain/);
  check(eq(rings, ["compare", "46/30 version", "On the 46/30 version"]) && eq(cassette, ["compare", "11–44 version", "On the 11–44 version"]) && eq(other, ["compare", "Mountain 1×12", "On the Mountain 1×12"]) && d.querySelector("#setupB").selectedOptions[0].textContent.startsWith("Mountain"),
    `AT-108: Compare side by side names a chainring change "${rings[1]}", a cassette change "${cassette[1]}", and another bike "${other[1]}"`);
  custom({ front: [30, 46], rear: [11, 12, 13, 14, 15, 17, 19, 21, 24, 27, 30, 34] }); const both = ev("compName()");
  custom({ front: [30, 46], rear: [11, 12, 13, 14, 15, 17, 19, 21, 24, 28, 32, 36], tire: [32, 622] }); const wheels = ev("compName()");
  ev(`installActive(makePreset('${MTB}'))`); custom({ front: [30], rear: [10, 12, 14, 16, 18, 21, 24, 28, 33, 39, 45, 51], tire: [61, 622] }); const one = ev("compName()");
  check(both === "Custom 2×12" && wheels === "Custom 2×12" && one === "30T version", `AT-108: two parts changed or other wheels keep the count ("${both}"); a 1× ring change is "${one}"`);
  w.close();

  // Old links: compareMode, a comparison bike weight, a chosen comparison gear, and version 7
  const Quiz = require("../../public/assets/js/quiz-engine.js");
  const u = new URL(Quiz.presetLink("used-compare"), "https://site.test"), st = JSON.parse(u.searchParams.get("state"));
  for (const [what, s, kg] of [["with compareMode and a 30 lb comparison bike (AT-052, AT-062)", { ...st, compareMode: "part", compBikeKg: 30 * 0.45359237 }, 30], ["from version 7", { ...st, v: 7 }, 22]]) {
    const L = await load("/calculator/?state=" + encodeURIComponent(JSON.stringify(s)) + "#/compare"), lw = L.dom.window, ld = lw.document;
    if (s.v === 7) lw.eval("navigate('compare')");
    check(L.errors.length === 0 && ld.getElementById("status").textContent !== "Shared settings were invalid or unsupported. Defaults are shown." && !ld.getElementById("compare").hidden && lw.eval("current().rear.at(-1)") === 28 && lw.eval("state.comparison.B.data.rear.at(-1)") === 36
      && Math.abs(lw.eval("state.comparison.bikeKg") / 0.45359237 - kg) < 1e-9 && !BANNED.test(ld.getElementById("compare").textContent) && ld.getElementById("oneIdB").textContent === "Small ring, gear 3 · 34 × 28", `an old link ${what} opens with both bikes, shows no weight, and matches the closest gear`);
    lw.close();
  }

  // The approved reference is never shipped
  const shipped = walk(site.dir, ".html").filter((f) => /reference/i.test(path.basename(f)) || /Compare Option A/.test(fs.readFileSync(f, "utf8")));
  check(shipped.length === 0, "the Compare reference HTML is not in the built site");

  console.log(`\nPassed: ${pass}  Failed: ${fail}`);
  process.exit(fail ? 1 : 0);
})();
