/**
 * Engine tests derived from Phase 1 Calculation and Functional Specification v0.7.
 * Test names carry the spec IDs they verify (V1.., I1.., GR1.., S1.., AT-xxx, requirement IDs).
 * Oracles: the spec's numerical fixtures (rounded display values, so tolerances are
 * half a display unit) and independent brute-force computations. Baseline setups are
 * defined here from the PRESET-001 table, NOT read from the app.
 * Scope: calculation, validation and guidance logic only. UI, layout, animation,
 * accessibility and security scenarios are not covered by this file.
 */
// The v0.7 engine, kept in src/legacy/ for these tests only; it is not served.
const E = require("../legacy/engine-v07.js");

let pass = 0, fail = 0;
const failures = [];
function check(cond, id, msg) {
  if (cond) { pass++; console.log(`✓ ${id}: ${msg}`); }
  else { fail++; failures.push(`${id}: ${msg}`); console.log(`✗ ${id}: ${msg}`); }
}
const near = (a, b, tol) => Math.abs(a - b) <= tol;
function approx(a, b, tol, id, msg) {
  check(near(a, b, tol), id, `${msg} (got ${a}, expected ${b} ±${tol})`);
}
const throws = (fn) => { try { fn(); return false; } catch (e) { return true; } };

const MPH = 0.44704, FT = 0.3048, LB = 0.45359237;

// PRESET-001 baselines, from the spec table. Prototype stores tire as [width, bead seat diameter].
const ROAD    = { front: [34, 50], rear: [11, 12, 13, 14, 15, 17, 19, 21, 24, 28, 32, 34], tire: [28, 622] };
const GRAVEL2 = { front: [30, 46], rear: [11, 13, 15, 17, 19, 21, 24, 28, 32, 36], tire: [40, 622] };
const GRAVEL1 = { front: [40], rear: [10, 12, 14, 16, 18, 21, 24, 28, 32, 38, 44], tire: [40, 622] };
const MTN     = { front: [32], rear: [10, 12, 14, 16, 18, 21, 24, 28, 33, 39, 45, 51], tire: [61, 622] };
const BASELINES = [["Road 2x12", ROAD], ["Gravel 2x10", GRAVEL2], ["Gravel 1x11", GRAVEL1], ["Mountain 1x12", MTN]];

function ride(over = {}) {
  return Object.assign(E.defaultRide(), { inputMode: "cadence" }, over);
}
function gear(front, rear, tire, extra = {}) {
  return Object.assign({ front: [front], rear: [rear], tire }, extra);
}
const mph = (v) => v / MPH;
const ftrev = (d) => d / FT;

console.log("\n=== PRESET-001 / CFG / UNIT constants ===");
for (const [name, b] of BASELINES) {
  const hit = Object.values(E.presets).some((p) =>
    JSON.stringify(p.front) === JSON.stringify(b.front) &&
    JSON.stringify(p.rear) === JSON.stringify(b.rear) &&
    JSON.stringify(p.tire) === JSON.stringify(b.tire));
  check(hit, "PRESET-001", `baseline "${name}" is shipped with the exact spec sequence and tire`);
}
check(E.LB_KG === 0.45359237 && E.MPH_MPS === 0.44704 && E.G === 9.80665, "UNIT-001", "lb, mph and g constants match the spec");
check(near(E.MAX_SPEED, 96.56064 / 3.6, 1e-9) && near(E.MAX_SPEED, 60 * MPH, 1e-12), "RIDE-007", "speed maximum is 60 mph = 96.56064 km/h");
const D = E.defaultRide();
check(D.cda === 0.4 && D.crr === 0.005 && D.rho === 1.225 && D.eff === 0.97, "ADV-001..004", "advanced defaults match the spec");
check(near(D.riderKg, 175 * LB, 1e-12) && near(D.bikeKg, 22 * LB, 1e-12), "RIDE-003/004", "default rider 175 lb and bike 22 lb");

console.log("\n=== Numerical fixtures V1-V7 (CADENCE mode) ===");
const V = [
  ["V1", gear(34, 34, [28, 622]), 80, 0, {}, 7.0, 6.4, 19],
  ["V2", gear(34, 28, [28, 622]), 80, 6, {}, 8.5, 7.7, 212],
  ["V3", gear(34, 34, [28, 622]), 80, 6, {}, 7.0, 6.4, 172],
  ["V4", gear(50, 11, [28, 622]), 90, 0, {}, 31.8, 32.5, 839],
  ["V5", gear(50, 11, [28, 622]), 90, -10, {}, 31.8, 32.5, 0],
  ["V6", gear(40, 44, [40, 622]), 75, 8, {}, 6.6, 5.6, 196],
  ["V7", gear(32, 51, [61, 622]), 70, 10, { bikeKg: 30 * LB }, 4.8, 3.8, 169],
];
for (const [id, p, rpm, grade, over, ft, sp, w] of V) {
  const c = E.calculate(p, 0, 0, ride(Object.assign({ cadence: rpm, grade }, over)));
  approx(ftrev(c.dev), ft, 0.05, id, "development ft/rev");
  approx(mph(c.v), sp, 0.05, id, "speed mph");
  approx(c.pedal, w, 0.5, id, "pedal power W");
}

console.log("\n=== Climb fixtures I1-I4 (CLIMB mode) ===");
const climbRide = (g) => ride({ grade: g, riderKg: 190 * LB, bikeKg: 22 * LB });
const I = [["I1", 8, 4.8, 1.72, ["Mountain 1x12"]], ["I2", 10, 3.9, 1.41, []], ["I3", 12, 3.3, 1.19, []], ["I4", 15, 2.7, 0.96, []]];
const cands = BASELINES.map(([, b]) => b);
for (const [id, g, sp, dev, expectMatch] of I) {
  const r = E.solveClimb(climbRide(g), 180, 75, cands);
  approx(mph(r.speed), sp, 0.05, id, "solved climbing speed mph");
  approx(r.dev, dev, 0.0051, id, "required development m/rev");
  const got = r.matches.map((m, i) => (m.satisfied ? BASELINES[i][0] : null)).filter(Boolean);
  check(JSON.stringify(got) === JSON.stringify(expectMatch), id, `matching baselines = [${expectMatch.join(", ") || "none"}] (got [${got.join(", ") || "none"}])`);
}
{
  const r = E.solveClimb(climbRide(10), 180, 75, cands);
  const m = r.matches[3];
  approx(m.cadence, 72, 1.0, "AT-015", "Mountain lowest-gear implied cadence about 72 RPM");
  check(m.minDev > r.dev, "AT-018", "Mountain does not match: its own-wheel minimum development exceeds the required development");
  const back = E.calculate(gear(34, 34, [28, 622]), 0, 0, climbRide(10));
  const c2 = E.calculate(gear(34, 34, [28, 622], { measuredM: 1 }), 0, 0, Object.assign(climbRide(10), { inputMode: "speed", speedMps: r.speed }));
  approx(c2.pedal, 180, 0.01, "SOLVER-001", "solved speed reproduces the 180 W target through the forward model");
  void back;
}

console.log("\n=== Climb input validation (FUNC-013, RIDE-005/006) ===");
check(throws(() => E.solveClimb(climbRide(-1), 180, 75, cands)), "FUNC-013", "negative grade does not run the solver");
check(throws(() => E.solveClimb(climbRide(20.5), 180, 75, cands)), "RIDE-002", "grade above +20% rejected for CLIMB");
check(throws(() => E.solveClimb(climbRide(8), 49, 75, cands)) && throws(() => E.solveClimb(climbRide(8), 501, 75, cands)), "RIDE-005", "power target outside 50-500 W rejected");
check(throws(() => E.solveClimb(climbRide(8), 180, 59, cands)) && throws(() => E.solveClimb(climbRide(8), 180, 91, cands)), "RIDE-006", "cadence target outside 60-90 RPM rejected");
check(!throws(() => E.solveClimb(climbRide(0), 50, 60, cands)) && !throws(() => E.solveClimb(climbRide(20), 500, 90, cands)), "RIDE-002/005/006", "range endpoints accepted");

console.log("\n=== Gear range GR1-GR4 and CMP-D (AT-016, AT-017) ===");
const GR = [
  ["GR1", { front: [34, 50], rear: [11, 34], tire: [28, 622] }, 1.0, 4.545, 455],
  ["GR2", { front: [34, 50], rear: [11, 28], tire: [28, 622] }, 1.214, 4.545, 374],
  ["GR3", { front: [40], rear: [10, 44], tire: [40, 622] }, 0.909, 4.0, 440],
  ["GR4", { front: [32], rear: [10, 51], tire: [61, 622] }, 0.627, 3.2, 510],
];
for (const [id, p, mn, mx, rg] of GR) {
  const s = E.summarize(p);
  approx(s.min, mn, 0.001, id, "minimum ratio");
  approx(s.max, mx, 0.001, id, "maximum ratio");
  approx(s.range, rg, 1, id, "gear range percent");
}
{
  const a = E.summarize(GR[0][1]), b = E.summarize(GR[1][1]);
  check(a.minDev < b.minDev && near(a.maxDev, b.maxDev, 1e-12), "AT-016", "11-34 has lower minimum development than 11-28 at equal wheels; equal maximum");
}

console.log("\n=== SPEED-mode anchors S1-S4 ===");
{
  const r5 = ride({ inputMode: "speed", speedMps: 5 });
  const s1 = E.calculate(gear(34, 34, [28, 622], { measuredM: 5 }), 0, 0, r5);
  const s2 = E.calculate(gear(34, 34, [28, 622], { measuredM: 10 }), 0, 0, r5);
  approx(s1.cadence, 60, 1e-9, "S1", "development 5 m/rev at 5 m/s gives 60 RPM");
  approx(s2.cadence, 30, 1e-9, "S2", "doubling development gives 30 RPM");
  check(Math.abs(s1.pedal - s2.pedal) <= 1e-9, "S2/TOL-008", "identical power when only development changes");
  const g = E.startingGear(ROAD, 15 * MPH);
  const cs3 = E.calculate(ROAD, g.fi, g.ri, ride({ inputMode: "speed", speedMps: 15 * MPH }));
  check(g.n === 12 && g.f === 34 && g.r === 15, "S3/AT-027", `default Road at 15 mph selects Gear 12, 34x15 (got Gear ${g.n}, ${g.f}x${g.r})`);
  approx(cs3.cadence, 83.33, 0.01, "S3", "cadence about 83.33 RPM");
  const z = E.startingGear(ROAD, 0);
  check(z.n === g.n, "FUNC-006", "zero speed falls back to the default-speed selection");
  const s4 = E.calculate(gear(50, 11, [28, 622]), 0, 0, ride({ inputMode: "speed", speedMps: 6.4 * MPH }));
  approx(s4.cadence, 17.73, 0.01, "S4/AT-047", "50x11 at 6.4 mph gives about 17.73 RPM");
  const adv = E.cadenceAdvice(s4, E.summarize(gear(50, 11, [28, 622])), "speed");
  check(adv.level === "slow" && /^Very slow pedaling\./.test(adv.text), "S4/CAD-001", "low-cadence warning applies");
  const pg = E.powerGuidance(s4, ride({ inputMode: "speed", grade: 0 }), 180, false);
  check(pg.flag === "", "S4/FLAG-001", "FLAG-001 does not apply in SPEED mode");
}

console.log("\n=== Operating-point behavior (AT-003/004/009/028/029/045/046) ===");
{
  const p = gear(34, 28, [28, 622]);
  const a = E.calculate(p, 0, 0, ride({ cadence: 80 })), b = E.calculate(p, 0, 0, ride({ cadence: 90 }));
  approx(b.v / a.v, 1.125, 1e-12, "AT-003", "cadence 80 to 90 RPM raises speed 12.5%");
  const flat = E.calculate(p, 0, 0, ride({ cadence: 80, grade: 0 })), hill = E.calculate(p, 0, 0, ride({ cadence: 80, grade: 6 }));
  check(flat.v === hill.v && flat.ratio === hill.ratio && hill.pedal > flat.pedal, "AT-004", "6% grade keeps ratio and speed, raises power");
  const sp = ride({ inputMode: "speed", speedMps: 15 * MPH });
  const s28 = E.calculate(gear(34, 28, [28, 622]), 0, 0, sp), s34 = E.calculate(gear(34, 34, [28, 622]), 0, 0, sp);
  approx(s34.cadence / s28.cadence, 34 / 28, 1e-12, "AT-045", "34x28 to 34x34 at fixed speed raises cadence by 34/28");
  check(Math.abs(s34.pedal - s28.pedal) <= 1e-9 && s34.v === s28.v, "AT-045/TOL-008", "speed and power unchanged by the shift");
  const f15 = E.calculate(p, 0, 0, ride({ inputMode: "speed", speedMps: 15 * MPH })), f18 = E.calculate(p, 0, 0, ride({ inputMode: "speed", speedMps: 18 * MPH }));
  approx(f18.cadence / f15.cadence, 1.2, 1e-12, "AT-046", "15 to 18 mph raises cadence 20% with gear held");
  check(f18.pedal > f15.pedal, "AT-046", "flat-ground power rises with speed");
  const wide = gear(50, 11, [28, 622]), narrow = gear(34, 34, [26, 559]);
  const sa = E.calculate(wide, 0, 0, sp), sb = E.calculate(narrow, 0, 0, sp);
  check(Math.abs(sa.pedal - sb.pedal) <= 1e-9, "AT-029/TOL-008", "fixed-speed power invariant across gearing and wheel changes");
  const v5 = E.calculate(gear(50, 11, [28, 622]), 0, 0, ride({ cadence: 90, grade: -10 }));
  check(v5.pedal === 0 && v5.wheel < 0, "AT-009/V5", "moving descent: zero pedal power, negative net wheel power");
  const z = E.calculate(p, 0, 0, ride({ inputMode: "speed", speedMps: 0 }));
  check(z.v === 0 && z.cadence === 0 && z.pedal === 0, "GUIDE-004", "zero speed gives zero cadence and zero power");
  const sw = E.calculate(p, 0, 0, ride({ inputMode: "speed", speedMps: 6.1234567 }));
  const back = E.calculate(p, 0, 0, ride({ inputMode: "cadence", cadence: sw.cadence }));
  check(near(back.v, sw.v, 1e-12) && near(back.pedal, sw.pedal, 1e-9), "FUNC-015/AT-028", "switching SPEED to CADENCE preserves speed and power at full precision");
  const lo = E.calculate(p, 0, 0, ride({ cadence: 80, rho: 1.225 })), hi = E.calculate(p, 0, 0, ride({ cadence: 80, rho: 0.9 }));
  check(lo.v === hi.v && lo.rolling === hi.rolling && lo.gravity === hi.gravity && lo.aero !== hi.aero && lo.pedal !== hi.pedal, "AT-023", "density changes only aerodynamic and total power");
}

console.log("\n=== Air density and unit conversion (AT-019..022, INPUT-004) ===");
{
  const table = [[3000, 1.121033], [5000, 1.055585], [10000, 0.904773]];
  for (const [ft, rho] of table) approx(E.densityFromElevation(ft * FT), rho, 1e-6, "AT-022", `${ft} ft density matches spec table`);
  approx(E.densityFromElevation(0), 1.225, 1e-9, "AT-022", "sea level density");
  for (const [k, ft] of [["ft3000", 3000], ["ft5000", 5000], ["ft10000", 10000]]) approx(E.elevationPresets[k].rho, E.densityFromElevation(ft * FT), 1e-6, "AT-022", `app preset ${k} within the spec tolerance (1e-6 kg/m3) of the INPUT-004 formula`);
  check((1.225 * E.DENSITY_FACTOR).toFixed(4) === "0.0765" && (0.4 * E.AREA_FACTOR).toFixed(2) === "4.31", "AT-019", "defaults display as 0.0765 lb/ft^3 and 4.31 ft^2");
  approx(0.076474251706 / E.DENSITY_FACTOR, 1.225, 1e-6, "AT-021", "equivalent density entry converts to default");
  approx(4.305564166684 / E.AREA_FACTOR, 0.4, 1e-6, "AT-021", "equivalent drag-area entry converts to default");
  let x = 1.225, y = 0.4; for (let i = 0; i < 100; i++) { x = (x * E.DENSITY_FACTOR) / E.DENSITY_FACTOR; y = (y * E.AREA_FACTOR) / E.AREA_FACTOR; }
  check(near(x, 1.225, 1e-12) && near(y, 0.4, 1e-12), "AT-020", "100 unit round trips show no drift");
}

console.log("\n=== Gear identity, overlap, cross-chain, matching (GEAR-001..003, MATCH-001) ===");
{
  const rows = E.numberedGears(GRAVEL2);
  check(rows.length === 20 && rows[0].n === 1 && rows[19].n === 20, "GEAR-001", "Gravel 2x10 has 20 contiguous gear numbers");
  check(rows[19].f === 46 && rows[19].r === 11, "GEAR-001", "Gear 20 is 46 x 11");
  const ordered = rows.every((g, i) => i === 0 || g.ratio > rows[i - 1].ratio || (g.ratio === rows[i - 1].ratio && (g.f > rows[i - 1].f || (g.f === rows[i - 1].f && g.r > rows[i - 1].r))));
  check(ordered, "GEAR-001", "sorted by ratio, then front, then rear");
  const ov = [{ ratio: 1 }, { ratio: 1.0299 }, { ratio: 1.2 }];
  check(E.nearOverlap(ov, 0) && E.nearOverlap(ov, 1) && !E.nearOverlap(ov, 2), "GEAR-002", "near-duplicate within 3% flagged, others not");
  const ov2 = [{ ratio: 1 }, { ratio: 1.0301 }];
  check(!E.nearOverlap(ov2, 0), "GEAR-002", "just over 3% is not flagged");
  const n = ROAD.rear.length;
  check(E.crossChain(ROAD, 1, n - 1) && E.crossChain(ROAD, 1, n - 2) && !E.crossChain(ROAD, 1, n - 3), "GEAR-003", "large front: two largest rear sprockets advised");
  check(E.crossChain(ROAD, 0, 0) && E.crossChain(ROAD, 0, 1) && !E.crossChain(ROAD, 0, 2), "GEAR-003", "small front: two smallest rear sprockets advised");
  check(!E.crossChain(GRAVEL1, 0, 0) && !E.crossChain(GRAVEL1, 0, GRAVEL1.rear.length - 1) && !E.crossChain(MTN, 0, 0), "GEAR-003", "never advised for 1x setups");

  const current = E.numberedGears(GRAVEL2).find((g) => g.n === 20);
  const targetDev = current.dev;
  for (const [name, b] of BASELINES) {
    const c = E.closestGear(b, targetDev);
    const all = E.numberedGears(b);
    const best = Math.min(...all.map((g) => Math.abs(g.dev - targetDev)));
    check(near(Math.abs(c.dev - targetDev), best, 1e-6), "AT-038/MATCH-001", `closest development in ${name} (Gear ${c.n}, ${c.f}x${c.r})`);
  }
  const top = E.closestGear(ROAD, 99), bot = E.closestGear(ROAD, 0.01), allR = E.numberedGears(ROAD);
  check(top.n === allR.length && bot.n === 1, "MATCH-001", "out-of-range target chooses the nearest endpoint");
}

console.log("\n=== Cadence guidance thresholds (CAD-001..004, GUIDE-002/003, AT-030/041) ===");
{
  const s = E.summarize(ROAD);
  const mid = (s.minDev + s.maxDev) / 2;
  const c = (cad, o = {}) => Object.assign({ v: 1, wheel: 1, cadence: cad, dev: mid }, o);
  const lv = (cad, mode = "speed", o) => E.cadenceAdvice(c(cad, o), s, mode).level;
  check(lv(49.99) === "slow" && lv(50) === "none" && lv(100) === "none", "AT-030", "below 50 warns; 50 and 100 do not");
  check(lv(100.01) === "fast" && lv(120) === "fast" && lv(120.01) === "strong", "AT-030", "above 100 fast; above 120 very high");
  check(E.cadenceAdvice(c(49), s, "speed").text.startsWith("Very slow pedaling."), "CAD-001", "heading text");
  check(E.cadenceAdvice(c(110), s, "speed").text.startsWith("Fast pedaling."), "CAD-003", "heading text");
  check(E.cadenceAdvice(c(125), s, "speed").text.startsWith("Very high cadence."), "CAD-004", "heading text");
  check(/Increase the entered cadence/.test(E.cadenceAdvice(c(40), s, "cadence").text), "GUIDE-003", "CADENCE mode low advice changes entered cadence");
  check(/Lower the entered cadence/.test(E.cadenceAdvice(c(110), s, "cadence").text), "GUIDE-003", "CADENCE mode high advice changes entered cadence");
  check(/Choose a lower gear/.test(E.cadenceAdvice(c(40), s, "speed").text), "GUIDE-002", "SPEED mode low advice with a lower gear available");
  check(/already in its lowest gear/.test(E.cadenceAdvice(c(40, { dev: s.minDev }), s, "speed").text), "GUIDE-002", "SPEED mode low advice at the lowest gear");
  check(/Choose a higher gear or reduce your target speed/.test(E.cadenceAdvice(c(110), s, "speed").text), "GUIDE-002", "SPEED mode high advice with a higher gear available");
  check(/already in its highest gear/.test(E.cadenceAdvice(c(110, { dev: s.maxDev }), s, "speed").text), "GUIDE-002", "SPEED mode high advice at the highest gear");
  check(lv(10, "speed", { v: 0 }) === "none" && lv(10, "speed", { wheel: -5 }) === "none", "GUIDE-004", "no warnings while stopped or coasting");
}

console.log("\n=== Power context bands and flags (BAND-001..005, FLAG-001..003, AT-013/014) ===");
{
  const T = 180;
  const band = (pct) => E.powerGuidance({ v: 1, wheel: 1, pedal: (T * pct) / 100 }, ride({ inputMode: "speed", grade: 1 }), T, true).band;
  check(band(74.99) === "Well below selected climbing target", "BAND-001", "below 75%");
  check(band(75) === "Below selected climbing target" && band(89.99) === "Below selected climbing target", "BAND-002", "75% to below 90%");
  check(band(90) === "Near selected climbing target" && band(110) === "Near selected climbing target", "BAND-003", "90% through 110%");
  check(band(110.01) === "Above selected climbing target" && band(130) === "Above selected climbing target", "BAND-004", "above 110% through 130%");
  check(band(130.01) === "Well above selected climbing target", "BAND-005", "above 130% (nonzero grade, no FLAG-002)");
  check(E.powerGuidance({ v: 1, wheel: 1, pedal: 100 }, ride({ inputMode: "speed", grade: 1 }), T, false).band === "", "AT-013", "no band when target context is disabled");


  // Exact-boundary sweep: every target 50-500 W at each band boundary (floating-point regression guard).
  {
    let bad = 0, n = 0;
    const want = { 75: "Below selected climbing target", 90: "Near selected climbing target", 110: "Near selected climbing target", 130: "Above selected climbing target" };
    for (let t = 50; t <= 500; t++) for (const pct of [75, 90, 110, 130]) {
      n++;
      const got = E.powerGuidance({ v: 1, wheel: 1, pedal: (t * pct) / 100 }, ride({ inputMode: "speed", grade: 1 }), t, true).band;
      if (got !== want[pct]) bad++;
    }
    check(bad === 0, "AT-013", `exact band boundaries classified correctly for all ${n} target/boundary pairs (${bad} wrong)`);
    let bad2 = 0;
    for (let t = 50; t <= 500; t++) {
      const at = E.powerGuidance({ v: 5, wheel: 1, pedal: (t * 130) / 100 }, ride({ inputMode: "speed", grade: 0 }), t, true).id;
      const over = E.powerGuidance({ v: 5, wheel: 1, pedal: (t * 130.01) / 100 }, ride({ inputMode: "speed", grade: 0 }), t, true).id;
      if (at === "FLAG-002" || over !== "FLAG-002") bad2++;
    }
    check(bad2 === 0, "FLAG-002", `exactly 130% does not trigger; just above does (${bad2} wrong over 451 targets)`);
  }

  const f2s = E.powerGuidance({ v: 5, wheel: 1, pedal: 300 }, ride({ inputMode: "speed", grade: 0 }), T, true);
  const f2c = E.powerGuidance({ v: 5, wheel: 1, pedal: 300 }, ride({ inputMode: "cadence", grade: 0 }), T, true);
  check(f2s.id === "FLAG-002" && f2c.id === "FLAG-002" && f2s.flag !== f2c.flag && f2s.band === "", "FLAG-002", "above 130% at 0% grade: mode-specific text, BAND-005 text omitted");
  const up = E.powerGuidance({ v: 2, wheel: 1, pedal: 30 }, ride({ inputMode: "speed", grade: 4 }), T, false);
  const upc = E.powerGuidance({ v: 2, wheel: 1, pedal: 30 }, ride({ inputMode: "cadence", grade: 4 }), T, false);
  check(up.id === "FLAG-003" && upc.id === "FLAG-003" && up.flag !== upc.flag, "FLAG-003", "grade above 3% and power below 40 W: mode-specific text");
  check(E.powerGuidance({ v: 2, wheel: 1, pedal: 30 }, ride({ inputMode: "cadence", grade: 3 }), T, false).id !== "FLAG-003", "FLAG-003", "grade exactly 3% does not trigger");
  const v1 = E.calculate(gear(34, 34, [28, 622]), 0, 0, ride({ cadence: 80, grade: 0 }));
  const v1c = E.powerGuidance(v1, ride({ inputMode: "cadence", grade: 0 }), T, false);
  const v1s = E.powerGuidance(v1, ride({ inputMode: "speed", grade: 0 }), T, false);
  check(v1c.id === "FLAG-001" && v1s.id === "", "AT-014", "V1 low-speed copy appears only in CADENCE mode");
  const v4 = E.calculate(gear(50, 11, [28, 622]), 0, 0, ride({ cadence: 90, grade: 0 }));
  check(E.powerGuidance(v4, ride({ inputMode: "cadence", grade: 0 }), T, true).id === "FLAG-002", "AT-014", "V4 triggers FLAG-002 against a 180 W target");
  check(E.powerGuidance({ v: 0, wheel: 0, pedal: 0 }, ride({ grade: 0 }), T, true).id === "" && E.powerGuidance({ v: 5, wheel: -10, pedal: 0 }, ride({ grade: 0 }), T, true).id === "", "GUIDE-001", "flags suppressed when stopped or coasting");
  const both = E.powerGuidance({ v: 5, wheel: 1, pedal: 300 }, ride({ inputMode: "cadence", grade: 0 }), T, true);
  check(both.id === "FLAG-002", "GUIDE-001", "FLAG-002 takes priority over FLAG-001");
}

console.log("\n=== Input validation (ERR-001..003, AT-010, AT-048) ===");
{
  const front = (raw) => E.parseTeeth(raw, 1, 2, 20, 60), rear = (raw) => E.parseTeeth(raw, 5, 13, 9, 60);
  check(JSON.stringify(front("50, 34")) === "[34,50]", "CFG-001", "fronts accepted and sorted ascending");
  check(throws(() => front("")) && throws(() => front("50,,34")) && throws(() => front("50,")), "ERR-001", "blank and missing entries rejected");
  check(throws(() => front("50,50")) && throws(() => rear("11,12,13,14,14")), "ERR-002", "duplicate tooth counts rejected");
  check(throws(() => rear("11,12,13,14.5,15")) && throws(() => rear("11,12,13,14,x")), "AT-010", "fractional and non-numeric teeth rejected");
  check(throws(() => front("19,34")) && throws(() => front("50,61")) && !throws(() => front("20,60")), "CFG-001", "front range 20-60 inclusive");
  check(throws(() => rear("8,12,13,14,15")) && throws(() => rear("11,12,13,14,61")) && !throws(() => rear("9,12,13,14,60")), "CFG-002", "rear range 9-60 inclusive");
  check(throws(() => rear("11,12,13,14")) && throws(() => rear("11,12,13,14,15,16,17,18,19,20,21,22,23,24")) && !throws(() => rear("11,12,13,14,15,16,17,18,19,20,21,22,23")), "CFG-002", "rear count 5-13");
  check(throws(() => front("50,40,34")), "CFG-001", "more than two fronts rejected");

  const mphMax = (raw) => E.strictNumber(raw, 0, 60);
  check(mphMax("0") === 0 && mphMax("60") === 60 && mphMax("15.5") === 15.5, "AT-048", "zero and exact maximum accepted");
  check(throws(() => mphMax("60.01")) && throws(() => mphMax("-0.1")), "AT-048", "beyond the maximum and negative rejected");
  check(E.strictNumber("96.56064", 0, 96.56064) === 96.56064 && throws(() => E.strictNumber("96.5607", 0, 96.56064)), "AT-048", "Metric bound 96.56064 km/h exact endpoint accepted");
  for (const bad of ["", " ", "abc", "1e3", "Infinity", "NaN", "1,5", "--1", "1.2.3", "0x10"]) check(throws(() => E.strictNumber(bad, -1e9, 1e9)), "ERR-003", `rejects "${bad}"`);
  for (const good of [".5", "5.", "12.25", "-3"]) check(!throws(() => E.strictNumber(good, -10, 100)), "ERR-003", `accepts "${good}"`);
  check(throws(() => E.strictNumber("5.5", 0, 10, true)) && E.strictNumber("5", 0, 10, true) === 5, "ERR-003", "integer mode");
}

console.log("\n=== Exact endpoints and bound messages (UNIT-002, AT-048, ERR-003) ===");
{
  const KMH_MAX = E.MAX_SPEED * 3.6, accepts = (raw, lo, hi) => !throws(() => E.strictNumber(raw, lo, hi));
  check(accepts("96.56064", 0, KMH_MAX), "AT-048", "60 mph equals 96.56064 km/h exactly and is accepted");
  check(accepts("36.2873896", 80 * E.LB_KG, 350 * E.LB_KG) && accepts("158.7573295", 80 * E.LB_KG, 350 * E.LB_KG), "UNIT-002", "80 lb and 350 lb rider bounds accepted at their exact kg values");
  check(accepts("4.5359237", 10 * E.LB_KG, 80 * E.LB_KG) && accepts("36.2873896", 10 * E.LB_KG, 80 * E.LB_KG), "UNIT-002", "10 lb and 80 lb bike bounds accepted at their exact kg values");
  check(!accepts("96.5607", 0, KMH_MAX) && !accepts("36.287", 80 * E.LB_KG, 350 * E.LB_KG) && !accepts("158.76", 80 * E.LB_KG, 350 * E.LB_KG), "AT-048", "values genuinely outside the range (by 1e-4 or more) are still rejected");
  check(E.withinBounds(1, 1, 2) && E.withinBounds(2, 1, 2) && !E.withinBounds(0.999999, 1, 2) && !E.withinBounds(NaN, 1, 2) && !E.withinBounds(Infinity, 1, 2), "ERR-003", "withinBounds: inclusive, finite only, tolerance far below any real input");
  const msg = (lo, hi) => { try { E.strictNumber("-9999", lo, hi); } catch (e) { return e.message; } return ""; };
  check(msg(0, KMH_MAX) === "Enter a number from 0 to 96.56064.", "UNIT-002", "error shows 96.56064, not 96.56063999999999 (" + msg(0, KMH_MAX) + ")");
  const bounds = [[0, KMH_MAX], [80 * E.LB_KG, 350 * E.LB_KG], [10 * E.LB_KG, 80 * E.LB_KG], [0.15 * E.AREA_FACTOR, 0.8 * E.AREA_FACTOR], [0.9 * E.DENSITY_FACTOR, 1.35 * E.DENSITY_FACTOR]];
  const unusable = bounds.filter(([lo, hi]) => { const n = msg(lo, hi).match(/-?\d+(?:\.\d+)?/g); return !(accepts(n[0], lo, hi) && accepts(n[1], lo, hi)); });
  check(unusable.length === 0, "UNIT-002/AT-026", "the two bounds quoted in each error message are themselves accepted (5 unit-converted ranges)");
}

console.log("\n=== Finite-result guard (ERR-006) ===");
check(throws(() => E.calculate(gear(34, 34, [28, 622], { measuredM: Infinity }), 0, 0, ride())), "ERR-006", "non-finite inputs raise 'Unable to calculate'");

console.log("\n=== SUMMARY ===");
console.log(`Passed: ${pass}  Failed: ${fail}`);
if (fail) { console.log("\nFailures:"); failures.forEach((f) => console.log("  ✗ " + f)); process.exit(1); }
