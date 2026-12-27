/**
 * Plan a Climb engine (calculator spec v0.10): effort levels (CALC-I00), verdicts (CALC-I09), candidate
 * evaluation (CALC-I05 to CALC-I07), and card selection (CLIMB-005, CALC-I10), from public/assets/js/calc-engine.js.
 * Oracles: the spec's Section 10.1 fixtures E1–E3 and CL1–CL4 (rounded display values), plus boundary and
 * tie-break cases built here. The setups are written out from the spec's tables, not read from the app.
 */
const E = require("../../public/assets/js/calc-engine.js");

let pass = 0, fail = 0;
const check = (ok, id, msg) => { ok ? pass++ : fail++; console.log(`${ok ? "✓" : "✗"} ${id}: ${msg}`); };
const LB = 0.45359237, MPH = 0.44704;
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const round1 = (x) => Math.round(x * 10) / 10;

// GEAR-004 identifier, written here from the rule (the app's own formatter is display code).
const gearId = (p, fi, ri) => { const n = p.rear.length - ri, f = p.front[fi], r = p.rear[ri]; return p.front.length > 1 ? `${fi === 0 ? "Small" : "Large"} ring, gear ${n} · ${f} × ${r}` : `Gear ${n} · ${f} × ${r}`; };

// PRESET-001 Road baseline and the CL test candidates (Section 3.3 sequences).
const HG710 = [11, 12, 13, 14, 15, 17, 19, 21, 24, 28, 32, 36];
const R7100 = [11, 12, 13, 14, 15, 17, 19, 21, 24, 27, 30, 34];
const PG1231 = [11, 12, 13, 15, 17, 19, 21, 24, 28, 32, 38, 44];
const M8100_51 = [10, 12, 14, 16, 18, 21, 24, 28, 33, 39, 45, 51];
const road = { front: [34, 50], rear: HG710, tire: [28, 622], measuredM: null };
// E-fixture defaults: rider 175 lb, bike 22 lb, 75 RPM target, default physics.
const ride = (grade) => ({ grade, riderKg: 175 * LB, bikeKg: 22 * LB, cda: 0.4, crr: 0.005, eff: 0.97, rho: 1.225 });

console.log("\n=== CALC-I00 effort levels ===");
const rider = 175 * LB;
check(near(E.effortPower("easy", rider), 79.379, 0.001) && near(E.effortPower("steady", rider), 111.13, 0.01) && near(E.effortPower("hard", rider), 150.82, 0.01),
  "CALC-I00", "Easy, Steady, Hard are 1.0, 1.4, 1.9 W per kg of rider (79.4, 111.1, 150.8 W at 175 lb)");
check(E.effortPower("watts", rider, 180) === 180, "CALC-I00", "Enter watts uses the entered target");
let threw = false; try { E.effortPower("brisk", rider); } catch (e) { threw = true; }
check(threw, "CALC-I00", "an unknown effort is an error, not a silent default");

console.log("\n=== CALC-I09 verdicts ===");
check(E.climbVerdict(72, 75) === "low" && E.climbVerdict(71.999, 75) === "workable" && E.climbVerdict(57, 60) === "low" && E.climbVerdict(86.999, 90) === "workable" && E.climbVerdict(50, 75) === "workable" && E.climbVerdict(49.999, 75) === "tooHard",
  "CALC-I09", "Low enough from 3 RPM below the target, unrounded; Workable from 50 RPM; Too hard below 50");
check(E.VERDICTS.low === "Low enough" && E.VERDICTS.workable === "Workable" && E.VERDICTS.tooHard === "Too hard", "CALC-I09", "verdict labels");

console.log("\n=== E1–E3: effort levels on the fresh-load defaults (5%) ===");
const E_FIX = [ // effort, W, mph, m per pedal turn, recommended gear, cadence, lowest-gear cadence, verdict, easier left
  ["E1", "easy", 79.4, 3.5, 1.26, "Small ring, gear 1 · 34 × 36", 47.1, 47.1, "tooHard", 0],
  ["E2", "steady", 111.1, 4.9, 1.75, "Small ring, gear 1 · 34 × 36", 65.2, 65.2, "workable", 0],
  ["E3", "hard", 150.8, 6.5, 2.33, "Small ring, gear 2 · 34 × 32", 77.2, 86.9, "low", 1],
];
for (const [id, effort, w, mph, dev, gear, cad, low, verdict, left] of E_FIX) {
  const power = E.effortPower(effort, rider), r = E.solveClimb(ride(5), power, 75, [road]), c = E.evaluateCandidate(road, r.speed, 75);
  const got = [round1(power), round1(r.speed / MPH), Math.round(r.dev * 100) / 100, gearId(road, c.rec.fi, c.rec.ri), round1(c.rec.cadence), round1(c.lowCadence), c.verdict, c.rec.easier];
  check(JSON.stringify(got) === JSON.stringify([w, mph, dev, gear, cad, low, verdict, left]), id, `${effort}: ${got.join(" | ")}`);
}

console.log("\n=== CL1–CL4: card selection (test-supplied candidates, 28-622) ===");
// Cassettes on 50/34: 11–34, 11–44, 10–51. Chainrings 48/31 and 46/30 with 11–36. Table order as listed.
const CANDS = [
  ["11–34", "cassette", { front: [34, 50], rear: R7100 }], ["11–44", "cassette", { front: [34, 50], rear: PG1231 }], ["10–51", "cassette", { front: [34, 50], rear: M8100_51 }],
  ["48/31", "chainring", { front: [31, 48], rear: HG710 }], ["46/30", "chainring", { front: [30, 46], rear: HG710 }],
].map(([name, type, s], order) => ({ name, type, order, p: { ...s, tire: [28, 622], measuredM: null } }));
function scenario(effort, grade) {
  const r = E.solveClimb(ride(grade), E.effortPower(effort, rider), 75, [road]);
  const current = E.evaluateCandidate(road, r.speed, 75);
  const candidates = CANDS.map((c) => ({ ...c, teethChange: E.changedTeeth(road, c.p, c.type), ...E.evaluateCandidate(c.p, r.speed, 75) }));
  return { current, out: E.selectCards(current, candidates) };
}
const card = (c) => `${c.name}, ${E.VERDICTS[c.verdict]}, ${gearId(c.p, c.rec.fi, c.rec.ri)} at ${round1(c.rec.cadence).toFixed(1)} RPM, ${c.rec.easier} left`;
const CL = [
  ["CL1", "steady", 5, "workable", 65.2, "meets", ["A: 46/30, Low enough, Small ring, gear 1 · 30 × 36 at 73.9 RPM, 0 left", "B: 11–44, Low enough, Small ring, gear 1 · 34 × 44 at 79.7 RPM, 0 left", "C: 10–51, Low enough, Small ring, gear 3 · 34 × 39 at 70.6 RPM, 2 left"], []],
  ["CL2", "hard", 8, "workable", 58.0, "meets", ["A: 10–51, Low enough, Small ring, gear 2 · 34 × 45 at 72.6 RPM, 1 left", "B: 46/30, Workable, Small ring, gear 1 · 30 × 36 at 65.8 RPM, 0 left"], []],
  ["CL3", "hard", 5, "low", 86.9, "lowEnough", [], ["10–51", "11–44"]],
  ["CL4", "steady", 8, "tooHard", 43.0, "closest", ["closest: 10–51, Workable, Small ring, gear 1 · 34 × 51 at 60.9 RPM, 0 left", "closest: 46/30, Too hard, Small ring, gear 1 · 30 × 36 at 48.7 RPM, 0 left"], []],
];
for (const [id, effort, grade, verdict, lowCad, kase, cards, easier] of CL) {
  const { current, out } = scenario(effort, grade);
  const got = out.cards.map((x) => `${x.slot}: ${card(x.candidate)}`);
  const ok = current.verdict === verdict && round1(current.lowCadence) === lowCad && out.case === kase && JSON.stringify(got) === JSON.stringify(cards)
    && JSON.stringify(out.easier.map((c) => c.name)) === JSON.stringify(easier) && out.explain === (kase === "closest");
  check(ok, id, `${effort} at ${grade}%: ${E.VERDICTS[current.verdict]} (${round1(current.lowCadence)} RPM); ${out.case}; ${got.join(" | ") || "no cards"}${out.easier.length ? "; easier options " + out.easier.map((c) => c.name).join(" and ") : ""}`);
}
for (const effort of ["easy", "steady", "hard"]) for (const target of [60, 75, 90]) {
  const r = E.solveClimb(ride(5), E.effortPower(effort, rider), target, [road]);
  const all = CANDS.map((c) => E.evaluateCandidate(c.p, r.speed, target));
  check(all.every((c) => c.meets === (c.verdict === "low") && c.meets === (c.lowCadence >= target - 3)), "CLIMB-005", `${effort}, target ${target}: a candidate meets exactly when its verdict is Low enough`);
}
// CL3's Current Setup result also matches E3: Small ring, gear 2 · 34 × 32 at 77.2 RPM.
{ const { current } = scenario("hard", 5); check(gearId(road, current.rec.fi, current.rec.ri) === "Small ring, gear 2 · 34 × 32" && round1(current.rec.cadence) === 77.2, "CL3", "Low enough card names Small ring, gear 2 · 34 × 32 at 77.2 RPM"); }

console.log("\n=== CLIMB-005 edge cases ===");
const mk = (name, type, minDev, meets, teethChange = 0, order = 0) => ({ name, type, minDev, meets, teethChange, order });
check(E.selectCards({ verdict: "workable" }, []).case === "none" && E.selectCards({ verdict: "tooHard" }, []).cards.length === 0, "CLIMB-005", "no candidates: no cards (the screen shows the Compare Bikes message)");
{ const o = E.selectCards({ verdict: "workable" }, [mk("x", "cassette", 1.5, true, 0, 0), mk("y", "cassette", 1.4, true, 0, 1)]);
  check(JSON.stringify(o.cards.map((c) => c.slot + c.candidate.name)) === '["Ax","Cy"]', "CLIMB-005", "only cassettes: A and C, no B"); }
{ const o = E.selectCards({ verdict: "workable" }, [mk("only", "chainring", 1.5, true)]);
  check(o.case === "meets" && o.cards.length === 1 && o.cards[0].slot === "A", "CLIMB-005", "one meeting candidate: A only (C would equal A)"); }
{ const o = E.selectCards({ verdict: "tooHard" }, [mk("c1", "cassette", 2.0, false), mk("c2", "cassette", 1.9, false)]);
  check(o.case === "closest" && o.cards.length === 1 && o.cards[0].candidate.name === "c2" && o.explain, "CLIMB-005", "nothing meets, one type: one Closest available card (lowest minimum development) and EXPL-008"); }
{ const o = E.selectCards({ verdict: "low" }, [mk("a", "cassette", 1.5, true), mk("b", "cassette", 1.2, true), mk("c", "chainring", 1.3, true)]);
  check(o.case === "lowEnough" && o.cards.length === 0 && JSON.stringify(o.easier.map((c) => c.name)) === '["b","c"]', "CLIMB-005", "Low enough: no cards; See easier options holds the two lowest meeting candidates"); }
// Ties within 0.000001 m: cassette first, then the smaller tooth change, then table order.
{ const o = E.selectCards({ verdict: "workable" }, [mk("ring", "chainring", 1.5, true, 4, 0), mk("cas", "cassette", 1.5 + 5e-7, true, 8, 1)]);
  check(o.cards[0].candidate.name === "cas", "CLIMB-005", "tie within 0.000001 m: the cassette candidate wins A"); }
{ const o = E.selectCards({ verdict: "workable" }, [mk("big", "cassette", 1.5, true, 10, 0), mk("small", "cassette", 1.5, true, 6, 1)]);
  check(o.cards[0].candidate.name === "small", "CLIMB-005", "tie, same type: the smaller tooth change wins"); }
{ const o = E.selectCards({ verdict: "workable" }, [mk("first", "cassette", 1.5, true, 6, 0), mk("second", "cassette", 1.5, true, 6, 1)]);
  check(o.cards[0].candidate.name === "first", "CLIMB-005", "tie, same change: table order wins"); }
{ const o = E.selectCards({ verdict: "workable" }, [mk("a", "cassette", 1.5, true), mk("b", "cassette", 1.5 + 2e-6, true)]);
  check(o.cards[0].candidate.name === "b", "CLIMB-005", "a difference above 0.000001 m is not a tie"); }

console.log("\n=== changedTeeth (CLIMB-005 tie-break measure) ===");
check(E.changedTeeth(road, { front: [34, 50], rear: M8100_51 }, "cassette") === 15 && E.changedTeeth(road, { front: [34, 50], rear: PG1231 }, "cassette") === 8,
  "CLIMB-005", "cassette: change in the largest sprocket (36 to 51 is 15; 36 to 44 is 8)");
check(E.changedTeeth(road, { front: [30, 46], rear: HG710 }, "chainring") === 8 && E.changedTeeth({ front: [32], rear: M8100_51 }, { front: [28], rear: M8100_51 }, "chainring") === 4,
  "CLIMB-005", "chainring: sum of ring changes (50/34 to 46/30 is 8; 32T to 28T is 4)");

console.log("\n=== CALC-I08: alternative candidates ===");
{
  // The real catalog and preset table, read from the calculator script's generated block (data, not code: ARCH-001).
  const src = require("fs").readFileSync(require("path").join(__dirname, "../../public/assets/js/gears-explained-v09.js"), "utf8");
  const block = (start, end) => { const i = src.indexOf(start); if (i < 0) throw Error("missing " + start); return src.slice(i + start.length, src.indexOf(end, i)); };
  const catalog = require("vm").runInNewContext("(" + block("const catalog=deepFreeze(", "});") + "})");
  const table = require("vm").runInNewContext("[" + block("const PRESET_TABLE=[", "\n];") + "]");
  const presetFronts = table.filter((r) => /\//.test(r[2])).map((r) => r[2].split("/").map(Number).sort((a, b) => a - b));
  const data = { presetFronts, catalog };
  const roadSetup = { ...road, cassette: "shimano_hg710_12_11_36" };
  const c = E.climbCandidates(roadSetup, data), names = c.map((x) => x.setup.front.slice().reverse().join("/"));
  const want = ["48/31", "48/32", "46/30", "46/32", "46/33", "43/30"];
  check(c.every((x) => x.type === "chainring") && names.length === want.length && want.every((w) => names.includes(w)),
    "CALC-I08", `Road baseline 50/34 (HG710): chainring candidates ${names.join(", ")} in preset table order (spec list ${want.join(", ")}); no cassettes`);
  check(c.every((x) => x.setup.rear.join() === HG710.join() && x.setup.tire.join() === "28,622" && x.setup.measuredM === null && x.setup.cassette === roadSetup.cassette)
    && c.find((x) => x.setup.front.join() === "30,46").teethChange === 8 && c.map((x) => x.order).join() === c.map((_, i) => i).join(),
    "CALC-I08", "each chainring candidate keeps the cassette, wheel/tire and measured circumference; 46/30 changes 8 teeth; order numbers follow the list");
  check(!Object.values(catalog).some((x) => "fitGroup" in x), "CAT-006, D-10.5", "no catalog entry has a fit group yet, so no preset gets cassette alternatives (AT-085)");
  const ones = (ring) => E.climbCandidates({ ...road, front: [ring], rear: M8100_51 }, data).map((x) => x.setup.front[0]).join(",");
  check(ones(40) === "38,36,34,32" && ones(26) === "24,22,20" && ones(21) === "" && ones(20) === "", "CALC-I08",
    `1×: 40T gives ${ones(40)}; 26T gives ${ones(26)} (20T floor); 21T and 20T give none`);
  check(E.climbCandidates({ ...road, front: [22, 36], rear: M8100_51 }, data).length === 0, "CALC-I08, CLIMB-005", "a 2× setup with no smaller small ring in the tables gets no candidates");
  // Fit groups (test data only): same group, same speed count, larger largest sprocket.
  const fit = { a: { speeds: 12, teeth: R7100, fitGroup: "g" }, b: { speeds: 12, teeth: HG710, fitGroup: "g" }, c: { speeds: 12, teeth: M8100_51, fitGroup: "h" },
    d: { speeds: 11, teeth: [11, 12, 13, 14, 16, 18, 20, 22, 25, 28, 40], fitGroup: "g" }, e: { speeds: 12, teeth: [11, 12, 13, 14, 15, 16, 17, 19, 21, 23, 25, 28], fitGroup: "g" } };
  const withFit = E.climbCandidates({ ...road, rear: R7100, cassette: "a" }, { presetFronts, catalog: fit });
  check(withFit[0].type === "cassette" && withFit[0].cassette === "b" && withFit.filter((x) => x.type === "cassette").length === 1 && withFit[0].setup.front.join() === "34,50"
    && withFit[0].teethChange === 2 && withFit.slice(1).every((x) => x.type === "chainring"),
    "CALC-I08", "cassettes: only the same fit group and speed count with a larger largest sprocket, listed before the chainrings, keeping the chainrings");
  check(E.climbCandidates({ ...road, rear: R7100, cassette: null }, { presetFronts, catalog: fit }).every((x) => x.type === "chainring")
    && E.climbCandidates({ ...road, rear: HG710, cassette: "a" }, { presetFronts, catalog: fit }).every((x) => x.type === "chainring"),
    "CALC-I08, AT-085", "a custom cassette, or one edited away from its catalog entry, gets chainring candidates only");
}

// An effort level's power is not a RIDE-005 entry: an 80 lb rider on Easy (36.3 W) solves; an entered 36 W does not.
{
  const light = { ...ride(5), riderKg: 80 * LB }, w = E.effortPower("easy", light.riderKg);
  let entered = false; try { E.solveClimb(light, w, 75, [road]); } catch { entered = true; }
  check(E.solveClimb(light, w, 75, [road], true).speed > 0 && entered, "CALC-I00", `effort power below 50 W (${w.toFixed(1)} W) solves; the 50–500 W range applies to entered watts only`);
}

console.log(`\nPassed: ${pass}  Failed: ${fail}`);
process.exit(fail ? 1 : 0);
