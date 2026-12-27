/**
 * BikesExplained calculator engine: pure calculation functions (calculator spec v0.10 ARCH-001).
 * No DOM, animation, network, or storage. Plain JavaScript with JSDoc types, not TypeScript (a recorded
 * ARCH-001 deviation, A.5). Browser global CalcEngine; Node module for tests.
 * A setup is {front, rear, tire:[widthMm, bsdMm], measuredM}; arrays ascending.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CalcEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';
/** Standard gravity, m/s² */
const G = 9.80665;
/** Wheel circumference in m (CALC-001): measured if given, else from the ISO tire. @param {{tire:number[],measuredM?:number|null}} p */
function circumference(p){return p.measuredM ?? Math.PI*(p.tire[1]+2*p.tire[0])/1000;}
/** Every front × rear combination, sorted by ratio, numbered by ratio rank (GEAR-001). */
function numberedGears(p){return p.front.flatMap((f,fi)=>p.rear.map((r,ri)=>({f,r,fi,ri,ratio:f/r,dev:circumference(p)*f/r}))).sort((a,b)=>a.ratio-b.ratio||a.f-b.f||a.r-b.r).map((g,i)=>({...g,n:i+1}));}
/** Generic cross-chain advisory for 2× setups (GEAR-003). */
function crossChain(p,fi,ri){return p.front.length===2&&((fi===1&&ri>=p.rear.length-2)||(fi===0&&ri<=1));}
/** Ratio and development range of a setup (CMP-D). */
function summarize(p){const min=Math.min(...p.front)/Math.max(...p.rear),max=Math.max(...p.front)/Math.min(...p.rear);return {min,max,range:max/min*100,minDev:circumference(p)*min,maxDev:circumference(p)*max};}
/** How far past the other bike's range, as a fraction, a gear must sit to count as beyond it (CMP-V07: 0.05%). */
const BEYOND = 0.0005;
/**
 * Whole-setup comparison of b against a, by development, so wheel size counts (CALC-C01, CALC-C02, CMP-V07, CMP-V09).
 * @returns {{p:number, q:number, wheel:number, beyond:Array<'easier'|'harder'|null>, easier:number, harder:number}}
 *   p: lowest-gear change in % (positive is easier); q: top-gear change in % (positive is higher); wheel: circumference
 *   difference in %; beyond: for each of b's gears in numberedGears order, whether it lies outside a's range
 */
function compareSetups(a,b){
 const sa=summarize(a),sb=summarize(b);
 const beyond=numberedGears(b).map(g=>g.dev<sa.minDev*(1-BEYOND)?'easier':g.dev>sa.maxDev*(1+BEYOND)?'harder':null);
 return {p:100*(1-sb.minDev/sa.minDev),q:100*(sb.maxDev/sa.maxDev-1),wheel:100*(circumference(b)/circumference(a)-1),beyond,
  easier:beyond.filter(x=>x==='easier').length,harder:beyond.filter(x=>x==='harder').length};
}
/** Recommended gear for a climbing speed and target cadence, and the easier gears left (CALC-I06, CALC-I07). */
function recommendGear(p,speed,target){
 const rows=numberedGears(p),pool=rows.filter(g=>!crossChain(p,g.fi,g.ri)),use=pool.length?pool:rows,cad=g=>60*speed/g.dev;
 const best=Math.min(...use.map(g=>Math.abs(cad(g)-target)));
 const g=use.filter(x=>Math.abs(cad(x)-target)<=best+1e-6).sort((a,b)=>cad(b)-cad(a)||a.n-b.n)[0];
 return {fi:g.fi,ri:g.ri,cadence:cad(g),dev:g.dev,easier:pool.filter(x=>x.dev<g.dev-1e-12).length};
}
/**
 * Climbing speed and required development for a power target, with each candidate's match and recommended gear (CALC-I00 to CALC-I07, SOLVER-001).
 * The 50–500 W range is RIDE-005's entry range; pass fromEffort for a power from an effort level (CALC-I00), which only needs to be positive.
 */
function solveClimb(ride,target,cadence,candidates,fromEffort){
 if(ride.grade<0||ride.grade>20||!(target>0)||!Number.isFinite(target)||(!fromEffort&&(target<50||target>500))||cadence<60||cadence>90)throw new Error('Choose a grade from 0% to 20% and valid climbing targets.');
 const theta=Math.atan(ride.grade/100),m=ride.riderKg+ride.bikeKg;
 const power=v=>(.5*ride.rho*ride.cda*v**3+ride.crr*m*G*Math.cos(theta)*v+m*G*Math.sin(theta)*v)/ride.eff;
 let lo=0,hi=5;while(power(hi)<target&&hi<30)hi=Math.min(30,hi*2);
 if(power(hi)<target)throw new Error('Unable to calculate with these settings.');
 for(let i=0;i<100&&hi-lo>.000001;i++){const mid=(lo+hi)/2;if(power(mid)<target)lo=mid;else hi=mid;}
 const speed=(lo+hi)/2,dev=speed*60/cadence;
 return {speed,dev,matches:candidates.map(item=>{const p=item.p||item,s=summarize(p),rec=recommendGear(p,speed,cadence);return {p,key:item.key||null,min:s.min,minDev:s.minDev,cadence:60*speed/s.minDev,satisfied:s.minDev<=dev,rec};})};
}

// ---------- Plan a Climb: effort, verdicts, and card selection (v0.10 CALC-I00, CALC-I05 to CALC-I10, CLIMB-005) ----------

/** Watts per kilogram of rider for each effort level (RIDE-009, D-10.2). */
const EFFORT_WKG = Object.freeze({ easy: 1.0, steady: 1.4, hard: 1.9 });

/**
 * CALC-I00: selected climbing power in W.
 * @param {'easy'|'steady'|'hard'|'watts'} effort
 * @param {number} riderKg rider mass in kg
 * @param {number} [watts] the entered target, used only for 'watts' (RIDE-005)
 * @returns {number}
 */
function effortPower(effort, riderKg, watts) {
  if (effort === 'watts') return watts;
  if (!(effort in EFFORT_WKG)) throw new Error('Unknown effort: ' + effort);
  return EFFORT_WKG[effort] * riderKg;
}

/** Verdict labels (CALC-I09). */
const VERDICTS = Object.freeze({ low: 'Low enough', workable: 'Workable', tooHard: 'Too hard' });

/** How far below the target cadence, in RPM, an easiest gear still counts as low enough (CALC-I09, D-11.1). */
const LOW_ENOUGH_MARGIN = 3;
/**
 * CALC-I09: climb verdict from the unrounded cadence in the lowest gear. Low enough from 3 RPM below the target
 * cadence (D-11.1); Workable from 50 RPM up to there; Too hard below 50 RPM (D-10.3, matching CAD-001).
 * @param {number} lowestGearCadence RPM
 * @param {number} targetCadence RPM (RIDE-006)
 * @returns {'low'|'workable'|'tooHard'}
 */
function climbVerdict(lowestGearCadence, targetCadence) {
  if (lowestGearCadence >= targetCadence - LOW_ENOUGH_MARGIN) return 'low';
  return lowestGearCadence >= 50 ? 'workable' : 'tooHard';
}

/**
 * CALC-I05 to CALC-I07 and CALC-I09 for one setup at a solved climbing speed. "Meets" (CLIMB-005) is the Low enough verdict.
 * @param {object} p setup
 * @param {number} speed solved climbing speed, m/s (CALC-I02)
 * @param {number} targetCadence RPM
 * @returns {{minDev:number, meets:boolean, lowCadence:number, verdict:'low'|'workable'|'tooHard', rec:{fi:number,ri:number,cadence:number,dev:number,easier:number}}}
 */
function evaluateCandidate(p, speed, targetCadence) {
  const s = summarize(p), lowCadence = 60 * speed / s.minDev, verdict = climbVerdict(lowCadence, targetCadence);
  return { minDev: s.minDev, meets: verdict === 'low', lowCadence, verdict, rec: recommendGear(p, speed, targetCadence) };
}

/**
 * How many teeth the changed part differs by, for the CLIMB-005 tie-break: for a cassette, the change in the
 * largest sprocket; for chainrings, the sum of the ring changes (rings compared in ascending order).
 * @param {object} current Current Setup
 * @param {object} candidate the candidate setup
 * @param {'cassette'|'chainring'} type
 * @returns {number}
 */
function changedTeeth(current, candidate, type) {
  if (type === 'cassette') return Math.abs(Math.max(...candidate.rear) - Math.max(...current.rear));
  return candidate.front.reduce((sum, f, i) => sum + Math.abs(f - (current.front[i] ?? current.front[current.front.length - 1])), 0);
}

/**
 * CALC-I08: the alternative setups Plan a Climb considers, each derived from Current Setup by changing one part and keeping
 * the wheel/tire, measured circumference, and (outside this function) bike weight.
 * - Cassette: each catalog entry in the same fit group (CAT-006) as Current Setup's cassette, with the same speed count and a
 *   larger largest sprocket. None when Current Setup's cassette is not an unedited catalog entry or has no fit group.
 * - Chainring, 1×: rings 2 teeth smaller at a time, down to the larger of 20T and the current ring minus 8T.
 * - Chainring, 2×: each distinct two-ring front array in the preset tables (PRESET-001, PRESET-002) whose small ring is smaller
 *   than Current Setup's and whose large ring is within 8 teeth of Current Setup's, keeping the current cassette.
 * @param {{front:number[], rear:number[], tire:number[], measuredM?:number|null, cassette?:string|null}} current
 * @param {{presetFronts:number[][], catalog:Object<string,{speeds:number, teeth:number[], fitGroup?:string}>}} data
 *   presetFronts in preset table order (ascending rings); catalog in catalog order
 * @returns {Array<{type:'cassette'|'chainring', setup:object, teethChange:number, order:number, cassette?:string}>}
 *   cassettes first, then chainrings, each in catalog or preset table order (order numbers them across both)
 */
function climbCandidates(current, data) {
  const out = [];
  const derive = (change) => ({ ...current, front: [...current.front], rear: [...current.rear], tire: [...current.tire], ...change });
  const own = current.cassette && data.catalog[current.cassette];
  if (own && own.fitGroup && own.teeth.length === current.rear.length && own.teeth.every((t, i) => t === current.rear[i])) {
    for (const [key, c] of Object.entries(data.catalog)) {
      if (key === current.cassette || c.fitGroup !== own.fitGroup || c.speeds !== own.speeds || Math.max(...c.teeth) <= Math.max(...own.teeth)) continue;
      const setup = derive({ rear: [...c.teeth], cassette: key });
      out.push({ type: 'cassette', setup, cassette: key, teethChange: changedTeeth(current, setup, 'cassette') });
    }
  }
  const fronts = [];
  if (current.front.length === 1) {
    const ring = current.front[0], floor = Math.max(20, ring - 8);
    for (let r = ring - 2; r >= floor; r -= 2) fronts.push([r]);
  } else if (current.front.length === 2) {
    const [small, large] = current.front, seen = new Set();
    for (const f of data.presetFronts) {
      if (f.length !== 2 || seen.has(f.join('/'))) continue;
      seen.add(f.join('/'));
      if (f[0] < small && Math.abs(f[1] - large) <= 8) fronts.push([...f]);
    }
  }
  for (const front of fronts) {
    const setup = derive({ front });
    out.push({ type: 'chainring', setup, teethChange: changedTeeth(current, setup, 'chainring') });
  }
  return out.map((c, order) => ({ ...c, order }));
}

const TIE = 0.000001; // m per pedal turn (CLIMB-005)

/**
 * Order candidates by minimum development (descending for 'largest', ascending for 'lowest'). Within TIE:
 * cassette before chainring, then the smaller changedTeeth, then table order.
 */
function byMinDev(direction) {
  const sign = direction === 'largest' ? -1 : 1;
  return (a, b) => {
    if (Math.abs(a.minDev - b.minDev) > TIE) return sign * (a.minDev - b.minDev);
    if (a.type !== b.type) return a.type === 'cassette' ? -1 : 1;
    return (a.teethChange - b.teethChange) || (a.order - b.order);
  };
}
const first = (list, direction) => (list.length ? [...list].sort(byMinDev(direction))[0] : null);

/**
 * CLIMB-005 and CALC-I10: which alternative cards Plan a Climb shows, in order.
 * @param {{verdict:'low'|'workable'|'tooHard'}} current CALC-I09 result for Current Setup
 * @param {Array<{type:'cassette'|'chainring', teethChange:number, order:number, minDev:number, meets:boolean}>} candidates
 *   evaluated CALC-I08 candidates (each may carry any other fields, which are passed through)
 * @returns {{case:'lowEnough'|'meets'|'closest'|'none', cards:Array<{slot:'A'|'B'|'C'|'closest', candidate:object}>, easier:object[], explain:boolean}}
 *   easier: the "See easier options" pair (lowEnough only); explain: show EXPL-008 below the cards (closest only)
 */
function selectCards(current, candidates) {
  if (current.verdict === 'low') {
    return { case: 'lowEnough', cards: [], easier: candidates.filter((c) => c.meets).sort(byMinDev('lowest')).slice(0, 2), explain: false };
  }
  if (!candidates.length) return { case: 'none', cards: [], easier: [], explain: false };
  const meeting = candidates.filter((c) => c.meets);
  if (meeting.length) {
    const a = first(meeting, 'largest'), others = candidates.filter((c) => c.type !== a.type);
    const othersMeeting = others.filter((c) => c.meets);
    const b = othersMeeting.length ? first(othersMeeting, 'largest') : first(others, 'lowest');
    const c = first(meeting, 'lowest');
    const cards = [{ slot: 'A', candidate: a }];
    if (b) cards.push({ slot: 'B', candidate: b });
    if (c !== a && c !== b) cards.push({ slot: 'C', candidate: c });
    return { case: 'meets', cards, easier: [], explain: false };
  }
  const cards = ['cassette', 'chainring'].map((type) => first(candidates.filter((c) => c.type === type), 'lowest')).filter(Boolean).map((candidate) => ({ slot: 'closest', candidate }));
  return { case: 'closest', cards, easier: [], explain: true };
}

return { G, circumference, numberedGears, crossChain, summarize, compareSetups, recommendGear, solveClimb,
  EFFORT_WKG, effortPower, VERDICTS, LOW_ENOUGH_MARGIN, climbVerdict, evaluateCandidate, changedTeeth, climbCandidates, selectCards };
});
