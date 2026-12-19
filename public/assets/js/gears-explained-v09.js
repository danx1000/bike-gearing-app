/* BikesExplained drivetrain geometry (side view).
   Units: millimetres. Screen coordinates: x to the right (front of bike), y down.
   Drive-side view: rear axle on the left, crank on the right. */
(function (root) {
  'use strict';
  const PITCH = 12.7;                 // 1/2 inch chain pitch
  const TAU = Math.PI * 2;
  const pitchRadius = n => PITCH / (2 * Math.sin(Math.PI / n));
  const PULLEY_T = 12;                // jockey wheel teeth
  const PULLEY_R = pitchRadius(PULLEY_T);

  const FRAME = {
    axle: { x: -404, y: -70 },        // ~410 mm chainstay, ~70 mm bottom-bracket drop
    bb: { x: 0, y: 0 },
    guideAngle: (100 * Math.PI) / 180, // guide pulley sits just behind straight-down from the axle
    guideGap: 8,                      // pulley-to-cog clearance (B-gap) at the teeth
  };

  function guideCenter(Rr) {
    const d = Rr + PULLEY_R + FRAME.guideGap;
    return { x: FRAME.axle.x + d * Math.cos(FRAME.guideAngle), y: FRAME.axle.y + d * Math.sin(FRAME.guideAngle) };
  }

  // Tangent between two circles with signed radii (+1 clockwise on screen, -1 counter-clockwise),
  // chosen so the chain travels from circle a to circle b.
  function tangent(a, b) {
    const dx = b.c.x - a.c.x, dy = b.c.y - a.c.y, D = Math.hypot(dx, dy);
    const ra = a.s * a.r, rb = b.s * b.r;
    const k = (ra - rb) / D;
    if (Math.abs(k) > 1) return null;
    const alpha = Math.atan2(dy, dx), off = Math.acos(k);
    for (const beta of [alpha + off, alpha - off]) {
      const n = { x: Math.cos(beta), y: Math.sin(beta) };
      const p1 = { x: a.c.x + ra * n.x, y: a.c.y + ra * n.y };
      const p2 = { x: b.c.x + rb * n.x, y: b.c.y + rb * n.y };
      const d = { x: -n.y, y: n.x };
      if ((p2.x - p1.x) * d.x + (p2.y - p1.y) * d.y > 0) return { p1, p2 };
    }
    return null;
  }

  const ang = (c, p) => Math.atan2(p.y - c.y, p.x - c.x);
  function sweep(circle, aIn, aOut) {
    const raw = circle.s > 0 ? aOut - aIn : aIn - aOut;
    return ((raw % TAU) + TAU) % TAU;
  }

  // Chain loop in travel order: chainring -> tension pulley -> guide pulley -> cog -> chainring.
  function loop(Rf, Rr, phi, cage) {
    const g = guideCenter(Rr);
    const t = { x: g.x + cage * Math.cos(phi), y: g.y + cage * Math.sin(phi) };
    const circles = [
      { id: 'ring', c: FRAME.bb, r: Rf, s: 1 },
      { id: 'tension', c: t, r: PULLEY_R, s: 1 },
      { id: 'guide', c: g, r: PULLEY_R, s: -1 },
      { id: 'cog', c: FRAME.axle, r: Rr, s: 1 },
    ];
    const segs = [];
    for (let i = 0; i < 4; i++) {
      const tg = tangent(circles[i], circles[(i + 1) % 4]);
      if (!tg) return null;
      segs.push(tg);
    }
    // pieces: arc on circle i (from arrival of seg i-1 to departure of seg i), then straight seg i
    const pieces = [];
    let length = 0;
    for (let i = 0; i < 4; i++) {
      const c = circles[i], arrive = segs[(i + 3) % 4].p2, depart = segs[i].p1;
      const a0 = ang(c.c, arrive), a1 = ang(c.c, depart), sw = sweep(c, a0, a1);
      pieces.push({ type: 'arc', circle: c, a0, sweep: sw, len: sw * c.r });
      const L = Math.hypot(segs[i].p2.x - depart.x, segs[i].p2.y - depart.y);
      pieces.push({ type: 'line', p1: depart, p2: segs[i].p2, len: L });
      length += sw * c.r + L;
    }
    return { length, pieces, circles, guide: g, tension: t };
  }

  // Cage angle limits (direction from guide pulley to tension pulley, radians, screen coords).
  const PHI_FWD = (25 * Math.PI) / 180;   // swung forward: most chain released (big-big)
  const PHI_BACK = (172 * Math.PI) / 180; // swung back: most slack taken up (small-small)
  const BIGBIG_PHI = (38 * Math.PI) / 180; // chain sizing reference

  function solvePhi(Rf, Rr, cage, chainLen) {
    // length grows as the cage swings back (phi increases). Bisection.
    let lo = PHI_FWD, hi = PHI_BACK;
    const Llo = loop(Rf, Rr, lo, cage), Lhi = loop(Rf, Rr, hi, cage);
    if (!Llo || !Lhi) return { phi: lo, status: 'invalid' };
    if (chainLen < Llo.length) return { phi: lo, status: 'tooShort' };
    if (chainLen > Lhi.length) return { phi: hi, status: 'slack' };
    for (let i = 0; i < 50; i++) {
      const mid = (lo + hi) / 2, L = loop(Rf, Rr, mid, cage);
      if (!L) break;
      if (L.length < chainLen) lo = mid; else hi = mid;
    }
    return { phi: (lo + hi) / 2, status: 'ok' };
  }

  // Direct wrap of big ring and big cog (no derailleur): basis for chain sizing.
  function directWrap(Rf, Rr) {
    const D = Math.hypot(FRAME.axle.x - FRAME.bb.x, FRAME.axle.y - FRAME.bb.y);
    const a = Math.asin((Rf - Rr) / D);
    return 2 * D * Math.cos(a) + Math.PI * (Rf + Rr) + 2 * a * (Rf - Rr);
  }

  const CAGES = [
    { name: 'short', len: 58 },
    { name: 'medium', len: 74 },
    { name: 'long', len: 92 },
    { name: 'extra-long', len: 110 },
  ];

  /* Build the full model for a setup: chain length and cage choice, so every gear solves.
     Chain sized by the common "big ring + big cog + 2 links" rule, rounded to whole links. */
  function buildModel(front, rear) {
    const fMax = Math.max(...front), rMax = Math.max(...rear);
    const fMin = Math.min(...front), rMin = Math.min(...rear);
    let chosen = null, solved = null, chainLen = 0, links = 0;
    // Start from a cage length typical for the setup's total capacity, step up if it cannot cope.
    const capacity = (fMax - fMin) + (rMax - rMin);
    const start = capacity <= 30 ? 0 : capacity <= 38 ? 1 : capacity <= 46 ? 2 : 3;
    for (const cage of CAGES.slice(start)) {
      // Size the chain so big ring + big cog leaves the cage swung well forward but not at its stop,
      // matching the intent of the "big-big plus two links" rule. Round up to whole links.
      const ref = loop(pitchRadius(fMax), pitchRadius(rMax), BIGBIG_PHI, cage.len);
      links = Math.ceil(ref.length / PITCH / 2) * 2;
      chainLen = links * PITCH;
      const rows = [];
      let ok = true;
      for (let fi = 0; fi < front.length; fi++) {
        rows[fi] = [];
        for (let ri = 0; ri < rear.length; ri++) {
          const st = solvePhi(pitchRadius(front[fi]), pitchRadius(rear[ri]), cage.len, chainLen);
          rows[fi][ri] = st;
          if (st.status !== 'ok') ok = false;
        }
      }
      chosen = cage; solved = rows;
      if (ok) break;
    }
    return { front, rear, chainLen, links, cage: chosen, phi: solved };
  }

  // Arc lengths measured in chain pitches, so rollers land exactly on tooth spacing (2*pi/N per pitch).
  function effective(geo) {
    let total = 0;
    for (const p of geo.pieces) {
      if (p.type === 'arc') {
        const step = 2 * Math.asin(Math.min(1, PITCH / (2 * p.circle.r)));
        p.eff = (p.sweep / step) * PITCH;
      } else p.eff = p.len;
      total += p.eff;
    }
    geo.effLength = total;
    return geo;
  }

  // Point at effective distance s along the loop. Returns {x, y, piece}.
  function pointAt(geo, s) {
    const L = geo.effLength;
    s = ((s % L) + L) % L;
    for (let i = 0; i < geo.pieces.length; i++) {
      const p = geo.pieces[i];
      if (s <= p.eff) {
        if (p.type === 'line') {
          const t = p.eff ? s / p.eff : 0;
          return { x: p.p1.x + (p.p2.x - p.p1.x) * t, y: p.p1.y + (p.p2.y - p.p1.y) * t, piece: i };
        }
        const c = p.circle, frac = p.eff ? s / p.eff : 0, a = p.a0 + c.s * p.sweep * frac;
        return { x: c.c.x + c.r * Math.cos(a), y: c.c.y + c.r * Math.sin(a), piece: i, angle: a };
      }
      s -= p.eff;
    }
    return pointAt(geo, 0);
  }

  const api = { PITCH, PULLEY_R, PULLEY_T, FRAME, pitchRadius, guideCenter, loop, solvePhi, buildModel, pointAt, effective, PHI_FWD, PHI_BACK, CAGES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.DTGeometry = api;
})(typeof window !== 'undefined' ? window : globalThis);


/* BikesExplained: drivetrain side view.
   Depends on DTGeometry (geometry.js).

   Usage:
     const view = DrivetrainSideView.mount(svgElement, {
       setup: { data: { front: [34, 50], rear: [11, ..., 36], tire: [28, 622], measuredM: null }, fi: 0, ri: 8 },
       onShiftComplete(fi, ri, info) {},   // sync the calculator's selected gear here
       onPendingChange(isPending) {},      // a shift is waiting for the cranks to turn
       onFrame(info) {},                   // optional per-frame info (cage angle etc.)
     });
     view.requestShift(fi, ri);  view.setSetup(setup);  view.play();  view.pause();  view.setCadence(rpm);
     view.jumpTo(fi, ri);        // change gear instantly, no shift animation (stopped, paused, reduced motion)
     view.setCoasting(rpm);      // turn only the rear wheel at rpm (freewheeling); 0 stops it
*/
(function (root) {
  'use strict';
  const G = root.DTGeometry;
  const NS = 'http://www.w3.org/2000/svg';
  const TAU = Math.PI * 2;
  const CRANK = 172.5;
  const VIEW = { x: -610, y: -222, w: 840, h: 412 };
  const WHEEL_R = 339;

  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (parent) parent.appendChild(n);
    return n;
  };
  const f = v => (Math.round(v * 100) / 100).toString();
  const deg = r => (r * 180) / Math.PI;
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  function toothPath(n, r) {
    // Valleys (roller seats) at k*2pi/n, tips halfway between. Rounded with quadratic curves.
    const tip = r + 4.2, root = r - 3.6, step = TAU / n;
    let d = '';
    for (let k = 0; k < n; k++) {
      const a0 = k * step, a1 = a0 + step * 0.32, a2 = a0 + step * 0.5, a3 = a0 + step * 0.68;
      const P = (rad, a) => `${f(rad * Math.cos(a))} ${f(rad * Math.sin(a))}`;
      d += (k === 0 ? 'M' : 'L') + P(root, a0) + 'Q' + P(root, a1) + ' ' + P(r + 1, a1 + step * 0.06) + 'L' + P(tip, a2 - step * 0.05) + 'Q' + P(tip + 0.6, a2) + ' ' + P(tip, a2 + step * 0.05) + 'L' + P(r + 1, a3 - step * 0.06) + 'Q' + P(root, a3) + ' ' + P(root, a0 + step);
    }
    return d + 'Z';
  }

  function mount(svg, opts) {
    const o = Object.assign({ cadence: 30, autoplay: true, labels: true }, opts);
    svg.setAttribute('viewBox', `${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`);
    for (const n of [...svg.children]) if (n.tagName !== 'title' && n.tagName !== 'desc') n.remove();

    // ---------- static layers ----------
    const L = {};
    for (const name of ['wheel', 'frame', 'cassette', 'rings', 'body', 'cage', 'pulleys', 'chain', 'crank', 'overlay', 'labels'])
      L[name] = el('g', { class: 'dt-' + name }, svg);

    const A = G.FRAME.axle, B = G.FRAME.bb;
    // wheel: rim, tyre and spokes rotate with the cog
    el('circle', { cx: A.x, cy: A.y, r: WHEEL_R, class: 'dt-tyre' }, L.wheel);
    el('circle', { cx: A.x, cy: A.y, r: WHEEL_R - 22, class: 'dt-rim' }, L.wheel);
    const spokes = el('g', {}, L.wheel);
    for (let i = 0; i < 12; i++) {
      const a = (i * TAU) / 12;
      el('line', { x1: 0, y1: 0, x2: f((WHEEL_R - 24) * Math.cos(a)), y2: f((WHEEL_R - 24) * Math.sin(a)), class: 'dt-spoke' }, spokes);
    }
    el('circle', { cx: 0, cy: 0, r: 7, class: 'dt-valve' }, spokes).setAttribute('cx', f(WHEEL_R - 30));
    // frame hints: chainstay, seatstay, seat tube, dropout
    el('line', { x1: B.x, y1: B.y, x2: A.x, y2: A.y, class: 'dt-tube' }, L.frame);
    el('line', { x1: A.x, y1: A.y, x2: A.x + 300, y2: A.y - 420, class: 'dt-tube' }, L.frame);
    el('line', { x1: B.x, y1: B.y, x2: B.x - 120, y2: B.y - 470, class: 'dt-tube' }, L.frame);
    el('path', { d: `M${A.x + 18} ${A.y - 16}L${A.x - 12} ${A.y - 4}L${A.x - 8} ${A.y + 30}L${A.x + 14} ${A.y + 22}Z`, class: 'dt-dropout' }, L.frame);

    // cassette stack (unselected cogs as rings), selected cog drawn with teeth
    const cogRings = el('g', {}, L.cassette);
    const cogSel = el('path', { class: 'dt-sprocket dt-active' }, L.cassette);
    el('circle', { cx: A.x, cy: A.y, r: 9, class: 'dt-axle' }, L.cassette);
    const ringRings = el('g', {}, L.rings);
    const ringSel = el('path', { class: 'dt-sprocket dt-active' }, L.rings);

    // derailleur hanger: a fixed tab bolted to the frame at the axle; the derailleur mounts to its lower end
    const HANG = { x: A.x - 4, y: A.y + 34 };
    {
      const r1 = 15, r2 = 12, dx = HANG.x - A.x, dy = HANG.y - A.y, l = Math.hypot(dx, dy), ux = -dy / l, uy = dx / l;
      el('path', { class: 'dt-hanger', d: `M${f(A.x + ux * r1)} ${f(A.y + uy * r1)}L${f(HANG.x + ux * r2)} ${f(HANG.y + uy * r2)}A${r2} ${r2} 0 0 0 ${f(HANG.x - ux * r2)} ${f(HANG.y - uy * r2)}L${f(A.x - ux * r1)} ${f(A.y - uy * r1)}A${r1} ${r1} 0 0 0 ${f(A.x + ux * r1)} ${f(A.y + uy * r1)}Z` }, L.body);
    }
    const body = el('path', { class: 'dt-rd-body' }, L.body);
    const linkA = el('line', { class: 'dt-rd-link' }, L.body);
    const linkB = el('line', { class: 'dt-rd-link' }, L.body);
    const boltH = el('circle', { class: 'dt-bolt', r: 6 }, L.body);
    const cagePlate = el('path', { class: 'dt-cage' }, L.cage);
    const defs = el('defs', {}, svg);
    const mk = el('marker', { id: 'dtArrow', viewBox: '0 0 10 10', refX: 6, refY: 5, markerWidth: 3.2, markerHeight: 3.2, orient: 'auto-start-reverse' }, defs);
    el('path', { d: 'M0 0L10 5L0 10Z', class: 'dt-arrowhead' }, mk);
    const swingGhost = el('path', { class: 'dt-ghost' }, L.overlay);
    const swingArc = el('path', { class: 'dt-swing', 'marker-end': 'url(#dtArrow)' }, L.overlay);
    const pulleyPath = toothPath(G.PULLEY_T, G.PULLEY_R);
    const guideP = el('g', {}, L.pulleys), tensionP = el('g', {}, L.pulleys);
    for (const g of [guideP, tensionP]) {
      el('path', { d: pulleyPath, class: 'dt-pulley' }, g);
      el('circle', { cx: 0, cy: 0, r: 5, class: 'dt-bolt' }, g);
    }

    // chain: plates + rollers, rebuilt only when the link count changes
    const plates = el('g', {}, L.chain), rollers = el('g', {}, L.chain);
    let plateEls = [], rollerEls = [];

    // crank + pedal
    const crank = el('g', {}, L.crank);
    el('line', { x1: 0, y1: 0, x2: CRANK, y2: 0, class: 'dt-crank' }, crank);
    el('rect', { x: CRANK - 14, y: -10, width: 28, height: 20, rx: 5, class: 'dt-pedal' }, crank);
    el('circle', { cx: 0, cy: 0, r: 16, class: 'dt-spider' }, crank);

    // labels with leader lines
    const labelDefs = [
      ['ring', 'Chainring'], ['cog', 'Rear sprocket'], ['guide', 'Guide pulley'],
      ['tension', 'Tension pulley'], ['cage', 'Cage'], ['body', 'Derailleur'], ['hanger', 'Hanger'], ['chain', 'Chain'],
    ];
    const labels = {};
    for (const [id, text] of labelDefs) {
      const g = el('g', { class: 'dt-label' }, L.labels);
      const line = el('line', {}, g), dot = el('circle', { r: 3.5 }, g), t = el('text', {}, g);
      t.textContent = text;
      labels[id] = { g, line, dot, t };
    }

    // ---------- state ----------
    const st = {
      setup: null, model: null,
      cur: { fi: 0, ri: 0 }, target: null, from: null, progress: 1, kind: null,
      s: 0, crankA: -Math.PI / 2, wheelA: 0,
      playing: false, cadence: o.cadence, last: 0, phiShown: null, phiStart: null,
      labels: o.labels, raf: 0, coastRate: 0,
    };

    function radii(fiF, riF) {
      // fractional indices allow interpolation during a shift
      const fr = st.setup.data.front, rr = st.setup.data.rear;
      const Rf = G.pitchRadius(fr[Math.floor(fiF)]), Rf2 = G.pitchRadius(fr[Math.ceil(fiF)]);
      const Rr = G.pitchRadius(rr[Math.floor(riF)]), Rr2 = G.pitchRadius(rr[Math.ceil(riF)]);
      return { Rf: lerp(Rf, Rf2, fiF % 1), Rr: lerp(Rr, Rr2, riF % 1) };
    }

    function displayed() {
      if (!st.target) return { Rf: G.pitchRadius(st.setup.data.front[st.cur.fi]), Rr: G.pitchRadius(st.setup.data.rear[st.cur.ri]) };
      const t = ease(st.progress);
      const a = radii(st.from.fi, st.from.ri), b = radii(st.target.fi, st.target.ri);
      return { Rf: lerp(a.Rf, b.Rf, t), Rr: lerp(a.Rr, b.Rr, t) };
    }

    function rebuildStatic() {
      const p = st.setup.data;
      cogRings.innerHTML = '';
      p.rear.forEach(n => el('circle', { cx: A.x, cy: A.y, r: f(G.pitchRadius(n)), class: 'dt-stack' }, cogRings));
      ringRings.innerHTML = '';
      p.front.forEach(n => el('circle', { cx: B.x, cy: B.y, r: f(G.pitchRadius(n)), class: 'dt-stack' }, ringRings));
      plates.innerHTML = ''; rollers.innerHTML = '';
      plateEls = []; rollerEls = [];
      for (let i = 0; i < st.model.links; i++) {
        plateEls.push(el('line', { class: i % 2 ? 'dt-plate-in' : 'dt-plate-out', 'stroke-linecap': 'round' }, plates));
        rollerEls.push(el('circle', { r: 2.6, class: 'dt-roller' }, rollers));
      }
    }

    function sprocketTeeth(n) { return toothPath(n, G.pitchRadius(n)); }

    let lastTeeth = { ring: null, cog: null };
    function frame(dtSec) {
      const p = st.setup.data;
      // advance chain/crank when pedalling
      const D = displayed();
      if (st.playing && dtSec > 0) {
        const dCrank = (TAU * st.cadence / 60) * dtSec;
        st.crankA += dCrank;
        const ds = dCrank * D.Rf;          // chain travel, mm
        st.s += ds;
        st.wheelA += ds / D.Rr;
        if (st.target) {
          const span = st.kind === 'front' ? Math.PI * 1.1 : Math.PI * 0.75; // shift completes over part of a crank turn
          st.progress = Math.min(1, st.progress + dCrank / span);
          if (st.progress >= 1) finishShift();
        }
      }
      if (!st.playing && st.coastRate && dtSec > 0) st.wheelA += st.coastRate * dtSec; // freewheel: wheel turns, cranks and chain stay still
      const D2 = displayed();
      const sol = G.solvePhi(D2.Rf, D2.Rr, st.model.cage.len, st.model.chainLen);
      const geo = G.effective(G.loop(D2.Rf, D2.Rr, sol.phi, st.model.cage.len));
      st.phiShown = sol.phi;
      st.status = sol.status;

      // selected sprockets (teeth); swap path only when tooth count shown changes
      const fiShow = st.target && st.progress > 0.5 ? st.target.fi : (st.from && st.target ? st.from.fi : st.cur.fi);
      const riShow = st.target && st.progress > 0.5 ? st.target.ri : (st.from && st.target ? st.from.ri : st.cur.ri);
      const nRing = p.front[fiShow], nCog = p.rear[riShow];
      if (lastTeeth.ring !== nRing) { ringSel.setAttribute('d', sprocketTeeth(nRing)); lastTeeth.ring = nRing; }
      if (lastTeeth.cog !== nCog) { cogSel.setAttribute('d', sprocketTeeth(nCog)); lastTeeth.cog = nCog; }

      // chain rollers
      const spacing = geo.effLength / st.model.links;
      const pts = [];
      let ringA = null, cogA = null, guideA = null, tensA = null;
      for (let i = 0; i < st.model.links; i++) {
        const q = G.pointAt(geo, st.s + i * spacing);
        pts.push(q);
        const piece = geo.pieces[q.piece];
        if (piece.type === 'arc') {
          if (piece.circle.id === 'ring' && ringA === null) ringA = q.angle;
          if (piece.circle.id === 'cog' && cogA === null) cogA = q.angle;
          if (piece.circle.id === 'guide' && guideA === null) guideA = q.angle;
          if (piece.circle.id === 'tension' && tensA === null) tensA = q.angle;
        }
      }
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        const pl = plateEls[i];
        pl.setAttribute('x1', f(a.x)); pl.setAttribute('y1', f(a.y));
        pl.setAttribute('x2', f(b.x)); pl.setAttribute('y2', f(b.y));
        rollerEls[i].setAttribute('cx', f(a.x)); rollerEls[i].setAttribute('cy', f(a.y));
      }
      // keep teeth meshed with rollers
      const rot = (node, c, a) => node.setAttribute('transform', `translate(${f(c.x)} ${f(c.y)}) rotate(${f(deg(a ?? 0))})`);
      rot(ringSel, B, ringA);
      rot(cogSel, A, cogA);
      rot(guideP, geo.guide, guideA);
      rot(tensionP, geo.tension, tensA);
      crank.setAttribute('transform', `translate(${B.x} ${B.y}) rotate(${f(deg(st.crankA))})`);
      spokes.setAttribute('transform', `translate(${A.x} ${A.y}) rotate(${f(deg(st.wheelA))})`);
      // highlight ring/cog radii during a shift
      ringSel.classList.toggle('dt-changing', !!st.target && st.kind === 'front');
      cogSel.classList.toggle('dt-changing', !!st.target && st.kind === 'rear');

      // derailleur: mounting bolt on the hanger, parallelogram arm ending at the cage pivot (guide-pulley axle)
      const g = geo.guide, t = geo.tension;
      const H = HANG;
      const K = { x: g.x, y: g.y };
      const vx = K.x - H.x, vy = K.y - H.y, vl = Math.hypot(vx, vy) || 1;
      const nx = -vy / vl, ny = vx / vl, w = 20;
      body.setAttribute('d', `M${f(H.x + nx * w)} ${f(H.y + ny * w)}L${f(K.x + nx * w)} ${f(K.y + ny * w)}L${f(K.x - nx * w)} ${f(K.y - ny * w)}L${f(H.x - nx * w)} ${f(H.y - ny * w)}A${w} ${w} 0 0 1 ${f(H.x + nx * w)} ${f(H.y + ny * w)}Z`);
      for (const [ln, k] of [[linkA, 0.45], [linkB, -0.45]]) {
        ln.setAttribute('x1', f(H.x + nx * w * k)); ln.setAttribute('y1', f(H.y + ny * w * k));
        ln.setAttribute('x2', f(K.x + nx * w * k)); ln.setAttribute('y2', f(K.y + ny * w * k));
      }
      boltH.setAttribute('cx', f(H.x)); boltH.setAttribute('cy', f(H.y));
      const stadium = (p1, p2, r) => {
        const dx = p2.x - p1.x, dy = p2.y - p1.y, l = Math.hypot(dx, dy) || 1, ux = -dy / l * r, uy = dx / l * r;
        return `M${f(p1.x + ux)} ${f(p1.y + uy)}L${f(p2.x + ux)} ${f(p2.y + uy)}A${r} ${r} 0 0 0 ${f(p2.x - ux)} ${f(p2.y - uy)}L${f(p1.x - ux)} ${f(p1.y - uy)}A${r} ${r} 0 0 0 ${f(p1.x + ux)} ${f(p1.y + uy)}Z`;
      };
      const cageR = G.PULLEY_R + 8;
      cagePlate.setAttribute('d', stadium(g, t, cageR));

      // cage swing indicator: ghost of the starting position and an arrow along the tension pulley's path
      if (st.target && st.phiStart !== null && Math.abs(st.phiShown - st.phiStart) > 0.02) {
        const R = st.model.cage.len;
        const a0 = st.phiStart, a1 = st.phiShown;
        const p0 = { x: g.x + R * Math.cos(a0), y: g.y + R * Math.sin(a0) }, p1 = { x: g.x + R * Math.cos(a1), y: g.y + R * Math.sin(a1) };
        const Ro = R + cageR + 14;
        const q0 = { x: g.x + Ro * Math.cos(a0), y: g.y + Ro * Math.sin(a0) }, q1 = { x: g.x + Ro * Math.cos(a1), y: g.y + Ro * Math.sin(a1) };
        swingArc.setAttribute('d', `M${f(q0.x)} ${f(q0.y)}A${f(Ro)} ${f(Ro)} 0 0 ${a1 > a0 ? 1 : 0} ${f(q1.x)} ${f(q1.y)}`);
        swingGhost.setAttribute('d', stadium(g, p0, cageR));
        swingArc.style.display = swingGhost.style.display = '';
      } else {
        swingArc.style.display = swingGhost.style.display = 'none';
      }

      // labels
      if (st.labels) {
        const ringR = D2.Rf, cogR = D2.Rr;
        const place = (id, at, tx, ty, anchor) => {
          const l = labels[id];
          l.g.style.display = '';
          l.dot.setAttribute('cx', f(at.x)); l.dot.setAttribute('cy', f(at.y));
          l.line.setAttribute('x1', f(at.x)); l.line.setAttribute('y1', f(at.y));
          l.line.setAttribute('x2', f(tx)); l.line.setAttribute('y2', f(ty));
          l.t.setAttribute('x', f(tx + (anchor === 'end' ? -6 : 6))); l.t.setAttribute('y', f(ty + 7));
          l.t.setAttribute('text-anchor', anchor);
        };
        const top = VIEW.y + 34, left = VIEW.x + 18;
        place('ring', { x: B.x + ringR * Math.cos(-1.1), y: B.y + ringR * Math.sin(-1.1) }, VIEW.x + VIEW.w - 14, top, 'end');
        place('cog', { x: A.x + cogR * Math.cos(-2.2), y: A.y + cogR * Math.sin(-2.2) }, VIEW.x + 18, top, 'start');
        place('guide', { x: g.x + G.PULLEY_R + 2, y: g.y }, g.x + 120, g.y - 22, 'start');
        place('tension', { x: t.x + G.PULLEY_R * 0.8, y: t.y + G.PULLEY_R * 0.6 }, t.x + 110, Math.min(t.y + 58, VIEW.y + VIEW.h - 22), 'start');
        place('cage', { x: (g.x + t.x) / 2 - cageR + 2, y: (g.y + t.y) / 2 }, left, Math.min((g.y + t.y) / 2 + 40, VIEW.y + VIEW.h - 22), 'start');
        const armPt = { x: H.x + (K.x - H.x) * 0.35 - 8, y: H.y + (K.y - H.y) * 0.35 };
        place('body', armPt, left, A.y + 30, 'start');
        place('hanger', { x: A.x - 12, y: A.y + 12 }, left, A.y - 45, 'start');
        // fixed spot on the top run (cog -> chainring), so the label does not follow the moving links
        const run = geo.pieces[geo.pieces.length - 1];
        const chainPt = { x: run.p1.x + (run.p2.x - run.p1.x) * 0.45, y: run.p1.y + (run.p2.y - run.p1.y) * 0.45 };
        place('chain', chainPt, -175, top, 'start');
      } else for (const l of Object.values(labels)) l.g.style.display = 'none';

      if (o.onFrame) o.onFrame({
        phi: st.phiShown, status: st.status, pending: !!st.target && !st.playing,
        Rf: D2.Rf, Rr: D2.Rr, guide: geo.guide, tension: geo.tension, s: st.s,
        cur: { ...st.cur }, from: st.from ? { ...st.from } : null, target: st.target ? { ...st.target } : null,
        progress: st.target ? ease(st.progress) : 1, kind: st.kind, setup: st.setup,
      });
    }

    function loopRAF(ts) {
      const dt = st.last ? Math.min(0.05, (ts - st.last) / 1000) : 0;
      st.last = ts;
      frame(dt);
      const running = st.playing || st.coastRate > 0;
      st.raf = running ? requestAnimationFrame(loopRAF) : 0;
      if (!running) st.last = 0;
    }
    function kick() { if (!st.raf) { st.last = 0; st.raf = requestAnimationFrame(loopRAF); } }

    function finishShift() {
      const from = st.from, to = st.target, kind = st.kind;
      const phiBefore = st.phiStart;
      st.cur = { fi: to.fi, ri: to.ri };
      st.target = null; st.from = null; st.progress = 1; st.kind = null;
      const after = st.model.phi[to.fi][to.ri].phi;
      if (o.onShiftComplete) o.onShiftComplete(to.fi, to.ri, { from, kind, cageDeltaDeg: deg(after - phiBefore) });
      st.phiStart = null;
      if (o.onPendingChange) o.onPendingChange(false);
    }

    const api = {
      setSetup(setup) {
        st.setup = JSON.parse(JSON.stringify(setup));
        st.model = G.buildModel(st.setup.data.front, st.setup.data.rear);
        st.cur = { fi: setup.fi, ri: setup.ri };
        st.target = null; st.from = null; st.progress = 1;
        lastTeeth = { ring: null, cog: null };
        rebuildStatic();
        frame(0);
        if (st.playing) kick();
        return st.model;
      },
      requestShift(fi, ri) {
        const p = st.setup.data;
        if (fi < 0 || fi >= p.front.length || ri < 0 || ri >= p.rear.length) return false;
        const base = st.target ? { ...st.target } : { ...st.cur };
        if (fi === base.fi && ri === base.ri) return false;
        if (st.target) { // complete any shift in progress instantly, then start the new one
          st.progress = 1; finishShift();
        }
        // move one step at a time visually only for adjacent shifts; jumps are animated as one sweep
        st.from = { ...st.cur };
        st.target = { fi, ri };
        st.kind = fi !== st.cur.fi ? 'front' : 'rear';
        st.progress = 0;
        st.phiStart = st.model.phi[st.cur.fi][st.cur.ri].phi;
        if (o.onPendingChange) o.onPendingChange(!st.playing);
        frame(0);
        kick();
        return true;
      },
      jumpTo(fi, ri) {
        const p = st.setup.data;
        if (fi < 0 || fi >= p.front.length || ri < 0 || ri >= p.rear.length) return false;
        if (!st.target && st.cur.fi === fi && st.cur.ri === ri) return false;
        const hadTarget = !!st.target;
        st.cur = { fi, ri };
        st.target = null; st.from = null; st.progress = 1; st.kind = null; st.phiStart = null;
        if (hadTarget && o.onPendingChange) o.onPendingChange(false);
        frame(0);
        return true;
      },
      setCoasting(rpm) {
        st.coastRate = rpm > 0 ? (TAU * rpm) / 60 : 0;
        if (st.coastRate) kick();
      },
      play() { st.playing = true; kick(); },
      pause() { st.playing = false; },
      isPlaying: () => st.playing,
      setCadence(rpm) { st.cadence = rpm; },
      setLabels(on) { st.labels = on; frame(0); },
      pedal(turns) { // user-initiated nudge: pedal for a fixed number of crank turns
        const was = st.playing;
        st.playing = true; kick();
        const ms = (turns * 60 / st.cadence) * 1000;
        setTimeout(() => { if (!was) st.playing = false; }, ms);
      },
      model: () => st.model,
      current: () => ({ ...st.cur }),
      destroy() { cancelAnimationFrame(st.raf); for (const g of Object.values(L)) g.remove(); },
    };
    api.setSetup(o.setup);
    if (o.autoplay) api.play();
    return api;
  }

  root.DrivetrainSideView = { mount };
})(typeof window !== 'undefined' ? window : globalThis);


/* BikesExplained: rear view and top-down chainline strip.
   Passive renderers driven by the side view's onFrame(info) callback, so all three views stay in sync.

   const linked = DrivetrainLinkedViews.mount(rearSvg, stripSvg, { isCrossChained(fi, ri) {} });
   sideView options: onFrame: info => linked.update(info)
*/
(function (root) {
  'use strict';
  const G = root.DTGeometry;
  const NS = 'http://www.w3.org/2000/svg';
  const A = G.FRAME.axle, B = G.FRAME.bb;
  const CHAINSTAY_X = B.x - A.x;                 // fore-aft distance axle to bottom bracket, mm
  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (parent) parent.appendChild(n);
    return n;
  };
  const f = v => (Math.round(v * 100) / 100).toString();
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const set = (n, attrs) => { for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, typeof v === 'number' ? f(v) : v); };

  // ---- lateral layout (mm from the wheel's centre plane; + = drive side) ----
  const COG_PITCH = { 5: 5.5, 6: 5.3, 7: 5.0, 8: 4.8, 9: 4.35, 10: 3.95, 11: 3.74, 12: 3.65, 13: 3.5 };
  const DROPOUT = 71;                            // 142 mm hub spacing
  function lateral(setup) {
    const rear = setup.data.rear, front = setup.data.front;
    const pitch = COG_PITCH[rear.length] || 3.8, centre = 44;
    const cogX = ri => centre + ((rear.length - 1) / 2) * pitch - ri * pitch; // smallest cog outboard
    const fc = front.length === 1 ? 47 : 45, spacing = front.length === 3 ? 6.5 : 7.8;
    const ringX = fi => fc + (fi - (front.length - 1) / 2) * spacing;         // biggest ring outboard
    return { cogX, ringX, pitch };
  }

  function mount(rearSvg, stripSvg, opts = {}) {
    // ================= REAR VIEW =================
    const RV = { x: -18, y: -200, w: 196, h: 380 };    // zoomed on the drivetrain; refit to each setup
    rearSvg.setAttribute('viewBox', `${RV.x} ${RV.y} ${RV.w} ${RV.h}`);
    for (const n of [...rearSvg.children]) if (n.tagName !== 'title' && n.tagName !== 'desc') n.remove();
    const R = {};
    for (const k of ['back', 'rings', 'wheel', 'frame', 'cassette', 'chainFar', 'rd', 'chain', 'labels']) R[k] = el('g', {}, rearSvg);

    // chainrings (far away, behind everything)
    const rvRings = el('g', { class: 'rv-far' }, R.rings);
    // wheel: tyre seen end-on, spokes from hub flanges to rim
    el('rect', { x: -14, y: -600, width: 28, height: 1200, rx: 14, class: 'rv-tyre' }, R.wheel);
    el('rect', { x: -9, y: -600, width: 18, height: 1200, class: 'rv-rim' }, R.wheel);
    for (const side of [-1, 1]) for (const yEnd of [A.y - 330, A.y + 330]) for (const k of [0.25, 0.75])
      el('line', { x1: side * 30, y1: A.y, x2: side * 7 * k, y2: yEnd, class: 'rv-spoke' }, R.wheel);
    el('rect', { x: -40, y: A.y - 16, width: 80, height: 32, rx: 8, class: 'rv-hub' }, R.wheel);
    for (const side of [-1, 1]) el('rect', { x: side * 30 - 2.5, y: A.y - 26, width: 5, height: 52, rx: 2, class: 'rv-hub' }, R.wheel);
    // frame: seatstays rising to the seat tube, chainstays running forward-down to the bottom bracket
    for (const side of [-1, 1]) {
      el('line', { x1: side * (DROPOUT + 4), y1: A.y - 6, x2: side * 26, y2: A.y - 165, class: 'rv-tube' }, R.frame);
      el('line', { x1: side * (DROPOUT + 4), y1: A.y + 6, x2: side * 36, y2: B.y, class: 'rv-tube rv-tube-far' }, R.frame);
      el('rect', { x: side > 0 ? DROPOUT : -DROPOUT - 9, y: A.y - 14, width: 9, height: 28, rx: 3, class: 'rv-dropout' }, R.frame);
    }
    el('rect', { x: -71, y: A.y - 4, width: 142, height: 8, class: 'rv-axle' }, R.frame);
    // hanger: tab outside the right dropout, down to the derailleur mounting bolt
    const HB = { x: DROPOUT + 13, y: A.y + 34 };
    el('path', { d: `M${DROPOUT + 8} ${A.y - 12}L${DROPOUT + 16} ${A.y - 12}L${HB.x + 6} ${HB.y + 8}L${HB.x - 6} ${HB.y + 8}Z`, class: 'rv-hanger' }, R.frame);

    const cassette = el('g', {}, R.cassette);
    // far chain runs (toward the chainrings) and the derailleur
    const topRun = el('line', { class: 'rv-chain-far' }, R.chainFar);
    const botRun = el('line', { class: 'rv-chain-far' }, R.chainFar);
    const bKnuckle = el('rect', { x: HB.x - 6, y: HB.y - 20, width: 30, height: 38, rx: 8, class: 'rv-body' }, R.rd);
    el('circle', { cx: HB.x + 2, cy: HB.y, r: 4.5, class: 'rv-bolt' }, R.rd);
    const pKnuckle = el('rect', { width: 14, height: 34, rx: 5, class: 'rv-body' }, R.rd);
    const spring = el('polyline', { class: 'rv-spring' }, R.rd);
    const linkU = el('line', { class: 'rv-link' }, R.rd), linkL = el('line', { class: 'rv-link' }, R.rd);
    const pins = [0, 1, 2, 3].map(() => el('circle', { r: 2.6, class: 'rv-pin' }, R.rd));
    const cageIn = el('rect', { width: 2.6, rx: 1.3, class: 'rv-cage' }, R.rd);
    const cageOut = el('rect', { width: 2.6, rx: 1.3, class: 'rv-cage' }, R.rd);
    const pulleyG = el('rect', { width: 7, rx: 2, class: 'rv-pulley' }, R.rd);
    const pulleyT = el('rect', { width: 7, rx: 2, class: 'rv-pulley' }, R.rd);
    // cable: housing loop into the barrel adjuster on the derailleur body, inner cable to the anchor bolt
    const BARREL = { x: HB.x + 26, y: HB.y - 34 };
    el('path', { d: `M${DROPOUT + 2} ${A.y - 80}C${DROPOUT + 70} ${A.y - 92} ${BARREL.x + 20} ${BARREL.y - 60} ${BARREL.x} ${BARREL.y - 9}`, class: 'rv-housing' }, R.rd);
    const barrel = el('g', {}, R.rd);
    el('rect', { x: BARREL.x - 6, y: BARREL.y - 11, width: 12, height: 14, rx: 3, class: 'rv-barrel' }, barrel);
    for (const yy of [-8, -4, 0]) el('line', { x1: BARREL.x - 6, y1: BARREL.y + yy, x2: BARREL.x + 6, y2: BARREL.y + yy, class: 'rv-knurl' }, barrel);
    const inner = el('line', { class: 'rv-cable' }, R.rd);
    const anchor = el('circle', { r: 3.5, class: 'rv-bolt' }, R.rd);
    const chainNear = el('polyline', { class: 'rv-chain' }, R.chain);

    const rvLabels = {};
    for (const [id, text] of [['cassette', 'Cassette'], ['hanger', 'Hanger'], ['rd', 'Derailleur'], ['cable', 'Cable'], ['barrel', 'Barrel adjuster']]) {
      const g = el('g', { class: 'dt-label rv-label' }, R.labels);
      rvLabels[id] = { line: el('line', {}, g), dot: el('circle', { r: 2.6 }, g), t: el('text', {}, g) };
      rvLabels[id].t.textContent = text;
    }
    function rvPlace(id, at, tx, ty, anchorSide) {
      const l = rvLabels[id];
      set(l.dot, { cx: at.x, cy: at.y }); set(l.line, { x1: at.x, y1: at.y, x2: tx, y2: ty });
      set(l.t, { x: tx + (anchorSide === 'end' ? -4 : 4), y: ty + 5, 'text-anchor': anchorSide });
    }

    // ================= CHAINLINE STRIP (from above) =================
    // Lengthwise matches the side view; side-to-side is stretched K times and cropped to the drivetrain.
    const K = 2;
    const SV = { x: -610, y: 0, w: 840, h: 90 };
    let LAT0 = 14;
    stripSvg.setAttribute('viewBox', `${SV.x} ${SV.y} ${SV.w} ${SV.h}`);
    for (const n of [...stripSvg.children]) if (n.tagName !== 'title' && n.tagName !== 'desc') n.remove();
    const Y = lat => (lat - LAT0) * K;
    const S = {};
    for (const k of ['parts', 'chain', 'labels']) S[k] = el('g', {}, stripSvg);
    const stCogs = el('g', {}, S.parts), stRings = el('g', {}, S.parts);
    const stChain = el('polyline', { class: 'st-chain' }, S.chain);
    const stChainHi = el('polyline', { class: 'st-chain-dash' }, S.chain);
    const stAngle = el('text', { class: 'st-angle', 'text-anchor': 'end' }, S.labels);
    const stAngleV = el('text', { class: 'st-angle-v', 'text-anchor': 'end' }, S.labels);

    // ================= state & update =================
    let last = null, lat = null, setupRef = null, tween = null, raf = 0;
    const rdPos = { x: null }, fdPos = { x: null };

    function rebuild(setup) {
      setupRef = setup; lat = lateral(setup);
      const p = setup.data;
      cassette.replaceChildren(); stCogs.replaceChildren(); stRings.replaceChildren(); rvRings.replaceChildren();
      {
        const lats = [...p.rear.map((_, ri) => lat.cogX(ri)), ...p.front.map((_, fi) => lat.ringX(fi))];
        LAT0 = Math.min(...lats) - 4;
      }
      p.rear.forEach((n, ri) => {
        const r = G.pitchRadius(n) + 3.5, x = lat.cogX(ri);
        el('rect', { x: x - 0.9, y: A.y - r, width: 1.8, height: 2 * r, rx: 0.9, class: 'rv-cog', 'data-ri': ri }, cassette);
        el('rect', { x: A.x - r, y: Y(x) - 0.75, width: 2 * r, height: 1.5, rx: 0.75, class: 'st-cog', 'data-ri': ri }, stCogs);
      });
      p.front.forEach((n, fi) => {
        const r = G.pitchRadius(n) + 3.5, x = lat.ringX(fi);
        el('rect', { x: x - 1.3, y: B.y - r, width: 2.6, height: 2 * r, rx: 1.3, class: 'rv-ring', 'data-fi': fi }, rvRings);
        el('rect', { x: B.x - r, y: Y(x) - 1.5, width: 2 * r, height: 3, rx: 1.5, class: 'st-ring', 'data-fi': fi }, stRings);
      });
      rdPos.x = null; fdPos.x = null;
      const lats = [...p.rear.map((_, ri) => lat.cogX(ri)), ...p.front.map((_, fi) => lat.ringX(fi))];
      LAT0 = Math.min(...lats) - 4;
      SV.h = (Math.max(...lats) + 4 - LAT0) * K;
      stripSvg.setAttribute('viewBox', `${SV.x} ${SV.y} ${SV.w} ${f(SV.h)}`);
      // refit the rear view to this setup's cassette and cage travel
      const m = G.buildModel(p.front, p.rear);
      let maxY = -Infinity;
      p.front.forEach((fn, fi) => p.rear.forEach((rn, ri) => {
        const gc = G.guideCenter(G.pitchRadius(rn)), ph = m.phi[fi][ri].phi;
        maxY = Math.max(maxY, gc.y + m.cage.len * Math.sin(ph));
      }));
      const top = Math.min(A.y - G.pitchRadius(Math.max(...p.rear)) - 22, A.y - 112);
      const bottom = maxY + G.PULLEY_R + 30;
      RV.y = top; RV.h = bottom - top;
      rearSvg.setAttribute('viewBox', `${RV.x} ${f(RV.y)} ${RV.w} ${f(RV.h)}`);
      if (opts.onRearAspect) opts.onRearAspect(RV.w / RV.h);
    }

    function desired(info) {
      const want = info.target || info.cur;
      return { rd: lat.cogX(want.ri), fd: lat.ringX(want.fi) };
    }

    function startTween(info) {
      // the shifter moves the derailleur at once; the chain only follows when the cranks turn
      const d = desired(info);
      if (rdPos.x === null) { rdPos.x = d.rd; fdPos.x = d.fd; return; }
      if (Math.abs(d.rd - (tween ? tween.rd1 : rdPos.x)) < 0.01 && Math.abs(d.fd - (tween ? tween.fd1 : fdPos.x)) < 0.01) return;
      tween = { t0: performance.now(), rd0: rdPos.x, rd1: d.rd, fd0: fdPos.x, fd1: d.fd };
      if (!raf) raf = requestAnimationFrame(stepTween);
    }
    function stepTween(now) {
      raf = 0;
      if (!tween) return;
      const t = Math.min(1, (now - tween.t0) / 280), e = ease(t);
      rdPos.x = lerp(tween.rd0, tween.rd1, e); fdPos.x = lerp(tween.fd0, tween.fd1, e);
      if (t >= 1) tween = null;
      draw(last);
      if (tween) raf = requestAnimationFrame(stepTween);
    }

    function draw(info) {
      if (!info) return;
      const p = info.setup.data;
      const t = info.target ? info.progress : 1;
      const from = info.from || info.cur, to = info.target || info.cur;
      const chainCog = lerp(lat.cogX(from.ri), lat.cogX(to.ri), t);
      const chainRing = lerp(lat.ringX(from.fi), lat.ringX(to.fi), t);
      const rdX = rdPos.x ?? chainCog, fdX = fdPos.x ?? chainRing;
      const cogShown = t > 0.5 ? to.ri : from.ri, ringShown = t > 0.5 ? to.fi : from.fi;
      const crossed = opts.isCrossChained ? opts.isCrossChained(ringShown, cogShown) : false;

      // --- rear view ---
      for (const n of cassette.children) n.classList.toggle('rv-on', +n.dataset.ri === cogShown);
      for (const n of rvRings.children) n.classList.toggle('rv-on', +n.dataset.fi === ringShown);
      const g = info.guide, tn = info.tension, PR = G.PULLEY_R + 3;
      // parallelogram: B pins fixed on the body, P pins on the knuckle beside the cage
      const Bu = { x: HB.x + 16, y: HB.y - 9 }, Bl = { x: HB.x + 16, y: HB.y + 11 };
      const Pu = { x: rdX + 9, y: g.y - 22 }, Pl = { x: rdX + 9, y: g.y - 2 };
      set(linkU, { x1: Bu.x, y1: Bu.y, x2: Pu.x, y2: Pu.y });
      set(linkL, { x1: Bl.x, y1: Bl.y, x2: Pl.x, y2: Pl.y });
      [Bu, Bl, Pu, Pl].forEach((q, i) => set(pins[i], { cx: q.x, cy: q.y }));
      set(pKnuckle, { x: rdX + 3, y: g.y - 28 });
      // spring across the parallelogram diagonal
      const sp = [], N = 9;
      for (let i = 0; i <= N; i++) {
        const k = i / N, x = lerp(Bu.x, Pl.x, k), y = lerp(Bu.y, Pl.y, k);
        const dx = Pl.x - Bu.x, dy = Pl.y - Bu.y, l = Math.hypot(dx, dy) || 1, o = (i % 2 ? 3.5 : -3.5) * (i > 0 && i < N ? 1 : 0);
        sp.push(`${f(x - dy / l * o)},${f(y + dx / l * o)}`);
      }
      spring.setAttribute('points', sp.join(' '));
      // cage plates and pulleys seen edge-on
      const top = g.y - PR - 6, bottom = tn.y + PR + 6;
      for (const [plate, dx] of [[cageIn, -6.5], [cageOut, 3.9]]) set(plate, { x: rdX + dx, y: top, height: bottom - top });
      set(pulleyG, { x: rdX - 3.5, y: g.y - PR, height: 2 * PR });
      set(pulleyT, { x: rdX - 3.5, y: tn.y - PR, height: 2 * PR });
      // inner cable: barrel to an anchor on a short lever beyond the upper pivot
      const ux = Pu.x - Bu.x, uy = Pu.y - Bu.y, ul = Math.hypot(ux, uy) || 1;
      const an = { x: Bu.x - (ux / ul) * 12, y: Bu.y - (uy / ul) * 12 };
      set(inner, { x1: BARREL.x, y1: BARREL.y + 3, x2: an.x, y2: an.y });
      set(anchor, { cx: an.x, cy: an.y });
      // chain: on the cog, across to the guide pulley (slanted while a shift is waiting), down through the pulleys
      const cogR = info.Rr, leave = Math.min(A.y + cogR * 0.9, g.y - PR);
      chainNear.setAttribute('points', [
        [chainCog, A.y - cogR], [chainCog, leave], [rdX, g.y - PR * 0.4], [rdX, tn.y + PR - 2],
      ].map(q => `${f(q[0])},${f(q[1])}`).join(' '));
      chainNear.style.strokeDashoffset = f(-info.s % 25.4);
      set(topRun, { x1: chainCog, y1: A.y - cogR, x2: chainRing, y2: B.y - info.Rf });
      set(botRun, { x1: rdX, y1: tn.y + PR - 2, x2: chainRing, y2: B.y + info.Rf });
      const right = RV.x + RV.w - 4;
      rvPlace('cassette', { x: lat.cogX(p.rear.length - 1) - 1, y: A.y - G.pitchRadius(p.rear[p.rear.length - 1]) + 6 }, RV.x + 4, RV.y + 14, 'start');
      rvPlace('cable', { x: DROPOUT + 40, y: A.y - 86 }, right, RV.y + 14, 'end');
      rvPlace('barrel', { x: BARREL.x + 6, y: BARREL.y - 4 }, right, BARREL.y - 34, 'end');
      rvPlace('hanger', { x: DROPOUT + 12, y: A.y + 4 }, right, HB.y + 2, 'end');
      rvPlace('rd', { x: (Bl.x + Pl.x) / 2, y: (Bl.y + Pl.y) / 2 + 3 }, right, Math.min(Math.max(bottom, HB.y + 40) + 10, RV.y + RV.h - 8), 'end');

      // --- chainline strip ---
      for (const n of stCogs.children) n.classList.toggle('st-on', +n.dataset.ri === cogShown);
      for (const n of stRings.children) n.classList.toggle('st-on', +n.dataset.fi === ringShown);
      const Rr = info.Rr, Rf = info.Rf;
      const pts = [[A.x - Rr, Y(chainCog)], [A.x + Rr * 0.2, Y(chainCog)], [B.x - Rf * 0.2, Y(chainRing)], [B.x + Rf, Y(chainRing)]];
      const pstr = pts.map(q => `${f(q[0])},${f(q[1])}`).join(' ');
      stChain.setAttribute('points', pstr); stChainHi.setAttribute('points', pstr);
      stChainHi.style.strokeDashoffset = f(-info.s % 25.4);
      stChain.classList.toggle('st-crossed', crossed);
      const ang = (Math.atan(Math.abs(chainRing - chainCog) / CHAINSTAY_X) * 180) / Math.PI;
      const xr = SV.x + SV.w - 10, ym = SV.h / 2;
      set(stAngle, { x: xr, y: ym - 4 });
      set(stAngleV, { x: xr, y: ym + 17 });
      stAngle.textContent = crossed ? 'Cross-chained' : 'Chain angle';
      stAngleV.textContent = `${ang.toFixed(1)}°${crossed ? ' bend' : ''}`;
      stAngle.classList.toggle('st-crossed', crossed);
      stAngleV.classList.toggle('st-crossed', crossed);
    }

    return {
      update(info) {
        if (!lat || info.setup !== setupRef) rebuild(info.setup);
        last = info;
        startTween(info);
        draw(info);
      },
      lateral: () => lat,
    };
  }

  root.DrivetrainLinkedViews = { mount, lateral };
})(typeof window !== 'undefined' ? window : globalThis);

// Pure calculation functions live in calc-engine.js (ARCH-001). solveClimb adds each match's display name here.
const {circumference,numberedGears,crossChain,summarize,recommendGear}=CalcEngine;
function solveClimb(ride,target,cadence,candidates){const r=CalcEngine.solveClimb(ride,target,cadence,candidates,climbEffort!=='watts');for(const m of r.matches)m.name=presetLabel(m.p,true);return r;}
function deepFreeze(o){for(const v of Object.values(o))if(v&&typeof v==='object')deepFreeze(v);return Object.freeze(o);}
// Builds the preset objects from PRESET_TABLE. The option text is the SETUP-001 label. It adds the cassette model when the
// cassette shares its speed count and endpoints with another catalog entry (CAT-005), and, as a fallback, wherever two
// options would still read the same (the cassette model, or the tire when the cassette is the same too).
function buildPresets(table){
 const out={};
 for(const [id,category,front,rear,tire,status] of table){const cassette=typeof rear==='string'?rear:null;
  out[id]={category,group:category,front:front.split('/').map(Number).sort((a,b)=>a-b),rear:cassette?catalog[cassette].teeth:rear,tire:tire.split('-').map(Number),status,cassette};}
 const twin=id=>{const c=catalog[id];return Object.entries(catalog).some(([k,o])=>k!==id&&o.speeds===c.speeds&&o.teeth[0]===c.teeth[0]&&o.teeth.at(-1)===c.teeth.at(-1));};
 const byName=new Map();for(const p of Object.values(out)){p.name=presetLabel(p)+(p.cassette&&twin(p.cassette)?' · '+catalog[p.cassette].short:'');byName.set(p.name,[...(byName.get(p.name)||[]),p]);}
 for(const same of byName.values())if(same.length>1){const shorts=same.map(p=>p.cassette?catalog[p.cassette].short:'own sequence'),distinct=new Set(shorts).size===same.length;same.forEach((p,i)=>{p.name+=' · '+(distinct?shorts[i]:`ISO ${p.tire[0]}-${p.tire[1]}`);});}
 return deepFreeze(out);
}
// <generated presets>
// ---------- Cassette catalog (CAT-001) and presets (PRESET-001, PRESET-002): spec Section 3.3, with V10-03 ----------
// Each cassette is defined once (CAT-002). A preset names a catalog entry, or embeds its own sequence and is Representative.
// Both tables are frozen, so nothing can change a preset after load (PRESET-003).
const catalog=deepFreeze({
 shimano_hg200_8_12_32:{name:'Shimano CS-HG200-8 12–32',short:'HG200',speeds:8,teeth:[12,14,16,18,21,24,28,32]},
 shimano_hg31_8_11_32:{name:'Shimano CS-HG31-8 11–32',short:'HG31',speeds:8,teeth:[11,13,15,18,21,24,28,32]},
 shimano_hg500_10_11_34:{name:'Shimano CS-HG500-10 11–34',short:'HG500',speeds:10,teeth:[11,13,15,17,19,21,23,26,30,34]},
 shimano_lg300_10_11_48:{name:'Shimano CUES LG300 and LG400 11–48',short:'CUES LG300/LG400',speeds:10,teeth:[11,13,15,17,20,23,28,34,41,48]},
 shimano_hg700_11_11_34:{name:'Shimano CS-HG700-11 11–34',short:'HG700',speeds:11,teeth:[11,13,15,17,19,21,23,25,27,30,34]},
 shimano_r7100_12_11_34:{name:'Shimano 105 CS-R7100-12 and Ultegra CS-R8101 11–34',short:'R7100',speeds:12,teeth:[11,12,13,14,15,17,19,21,24,27,30,34]},
 shimano_hg710_12_11_36:{name:'Shimano CS-HG710-12 11–36',short:'HG710',speeds:12,teeth:[11,12,13,14,15,17,19,21,24,28,32,36]},
 shimano_m8100_12_10_45:{name:'Shimano XT CS-M8100-12 10–45',short:'XT M8100',speeds:12,teeth:[10,12,14,16,18,21,24,28,32,36,40,45]},
 shimano_m8100_12_10_51:{name:'Shimano XT CS-M8100-12 10–51',short:'XT M8100',speeds:12,teeth:[10,12,14,16,18,21,24,28,33,39,45,51]},
 sram_pg1231_12_11_44:{name:'SRAM Apex XPLR PG-1231 11–44',short:'PG-1231',speeds:12,teeth:[11,12,13,15,17,19,21,24,28,32,38,44]},
 sram_pg1210_12_11_50:{name:'SRAM SX and NX Eagle PG-1210, NX Eagle PG-1230 11–50',short:'PG-1210',speeds:12,teeth:[11,13,15,17,19,22,25,28,32,36,42,50]},
 sram_xg1275_12_10_50:{name:'SRAM GX Eagle XG-1275 and X01 Eagle XG-1295 10–50',short:'XG-1275',speeds:12,teeth:[10,12,14,16,18,21,24,28,32,36,42,50]},
 sram_xg1275_12_10_52:{name:'SRAM GX Eagle XG-1275 10–52',short:'XG-1275',speeds:12,teeth:[10,12,14,16,18,21,24,28,32,36,42,52]},
 sram_xg1270_12_10_36:{name:'SRAM Force XG-1270 10–36',short:'XG-1270',speeds:12,teeth:[10,11,12,13,15,17,19,21,24,28,32,36]},
 sram_xplr_13_10_46:{name:'SRAM XPLR 10–46 (Rival XG-1351, Force XG-1371, Red XG-1391)',short:'XPLR',speeds:13,teeth:[10,11,12,13,15,17,19,21,24,28,32,38,46]},
 shimano_r8101_12_11_30:{name:'Shimano Ultegra CS-R8101 / R8100 11–30',short:'R8101',speeds:12,teeth:[11,12,13,14,15,16,17,19,21,24,27,30]},
 sram_xg_12_10_33:{name:'SRAM XG-1270 (Force) and XG-1290 (Red) 10–33',short:'XG-1270/XG-1290',speeds:12,teeth:[10,11,12,13,14,15,17,19,21,24,28,33]},
 sram_xs_ttype_12_10_52:{name:'SRAM Eagle Transmission (T-Type) XS-1270, XS-1275, XS-1295, XS-1297, XS-1299 10–52',short:'T-Type',speeds:12,teeth:[10,12,14,16,18,21,24,28,32,38,44,52]},
 shimano_lg400_11_11_50:{name:'Shimano CUES CS-LG400-11 / LG700-11 11–50',short:'CUES 11-speed',speeds:11,teeth:[11,13,15,17,20,23,26,30,36,43,50]},
 shimano_lg400_11_11_45:{name:'Shimano CUES CS-LG400-11 / LG700-11 11–45',short:'CUES 11-speed',speeds:11,teeth:[11,13,15,17,20,23,26,30,34,39,45]},
 shimano_lg300_9_11_46:{name:'Shimano CUES CS-LG300-9 / LG400-9 11–46',short:'CUES 9-speed',speeds:9,teeth:[11,13,15,17,20,23,28,36,46]}
});
// Setup ID, category, front as labeled (large ring first), rear (catalog ID or embedded sequence), ISO tire, status. Spec order.
const PRESET_TABLE=[
 ['road-2x12-5034-hg710','Road','50/34','shimano_hg710_12_11_36','28-622','Verified'],
 ['gravel-2x10-4630-hg500','Gravel','46/30','shimano_hg500_10_11_34','40-622','Verified'],
 ['gravel-1x12-40-apex','Gravel','40','sram_pg1231_12_11_44','40-622','Verified'],
 ['mtb-1x12-32-1051','Mountain','32','shimano_m8100_12_10_51','61-622','Verified'],
 ['road-2x12-5236-r7100','Road','52/36','shimano_r7100_12_11_34','28-622','Verified'],
 ['road-2x12-5034-r7100','Road','50/34','shimano_r7100_12_11_34','28-622','Verified'],
 ['road-2x12-4835-sram','Road','48/35','sram_xg1270_12_10_36','28-622','Verified'],
 ['road-2x11-5034-hg700','Road','50/34','shimano_hg700_11_11_34','28-622','Verified'],
 ['road-2x10-5034-hg500','Road','50/34','shimano_hg500_10_11_34','28-622','Verified'],
 ['road-2x8-5034-hg31','Road','50/34','shimano_hg31_8_11_32','28-622','Verified'],
 ['road-2x11-5034-1128','Road','50/34',[11,12,13,14,15,17,19,21,23,25,28],'28-622','Representative'],
 ['road-2x11-5034-1132','Road','50/34',[11,12,13,14,16,18,20,22,25,28,32],'28-622','Representative'],
 ['road-2x11-5236-1128','Road','52/36',[11,12,13,14,15,17,19,21,23,25,28],'28-622','Representative'],
 ['road-2x11-5339-1128','Road','53/39',[11,12,13,14,15,17,19,21,23,25,28],'25-622','Representative'],
 ['gravel-1x13-40-xplr','Gravel','40','sram_xplr_13_10_46','40-622','Verified'],
 ['gravel-1x12-40-grx1045','Gravel','40','shimano_m8100_12_10_45','40-622','Verified'],
 ['gravel-1x12-40-grx1051','Gravel','40','shimano_m8100_12_10_51','40-622','Verified'],
 ['gravel-2x12-4831-grx','Gravel','48/31','shimano_hg710_12_11_36','40-622','Verified'],
 ['gravel-2x11-4630-grx','Gravel','46/30','shimano_hg700_11_11_34','38-622','Verified'],
 ['gravel-2x10-4632-cues','Gravel','46/32',[11,13,15,17,20,23,26,30,34,39],'38-622','Representative'],
 ['gravel-1x12-42-xplr1044','Gravel','42',[10,11,12,13,15,17,19,21,24,28,36,44],'40-622','Representative'],
 ['gravel-2x10-4832-1134','Gravel','48/32',[11,13,15,17,19,21,24,27,30,34],'38-622','Representative'],
 ['gravel-1x10-42-1142','Gravel','42',[11,13,15,18,21,24,28,32,36,42],'38-622','Representative'],
 ['mtb-1x12-32-1052','Mountain','32','sram_xg1275_12_10_52','61-622','Verified'],
 ['mtb-1x12-32-1050','Mountain','32','sram_xg1275_12_10_50','60-622','Verified'],
 ['mtb-1x12-30-1150','Mountain','30','sram_pg1210_12_11_50','61-622','Verified'],
 ['mtb-1x11-30-1142','Mountain','30',[11,13,15,17,19,21,24,28,32,36,42],'57-584','Representative'],
 ['mtb-2x10-3622-1136','Mountain','36/22',[11,13,15,17,19,21,24,28,32,36],'57-584','Representative'],
 ['hybrid-1x10-40-cues','Hybrid','40','shimano_lg300_10_11_48','38-622','Verified'],
 ['hybrid-2x8-4630-hg200','Hybrid','46/30','shimano_hg200_8_12_32','38-622','Verified'],
 ['road-2x12-5236-r8101','Road','52/36','shimano_r8101_12_11_30','28-622','Verified'],
 ['road-2x12-4835-sram1033','Road','48/35','sram_xg_12_10_33','26-622','Verified'],
 ['road-2x12-4633-sram1036','Road','46/33','sram_xg1270_12_10_36','32-622','Representative'],
 ['gravel-1x12-40-sram1050','Gravel','40','sram_xg1275_12_10_50','42-622','Verified'],
 ['gravel-1x12-40-pg1230','Gravel','40','sram_pg1210_12_11_50','42-622','Verified'],
 ['gravel-1x12-42-ttype','Gravel','42','sram_xs_ttype_12_10_52','44-622','Verified'],
 ['gravel-2x12-4330-sram1036','Gravel','43/30','sram_xg1270_12_10_36','40-622','Verified'],
 ['gravel-2x12-4831-r8101','Gravel','48/31','shimano_r7100_12_11_34','40-622','Verified'],
 ['mtb-1x12-30-ttype','Mountain','30','sram_xs_ttype_12_10_52','63-622','Verified'],
 ['mtb-1x12-34-ttype','Mountain','34','sram_xs_ttype_12_10_52','60-622','Verified'],
 ['mtb-1x12-30-1052','Mountain','30','sram_xg1275_12_10_52','63-622','Verified'],
 ['mtb-1x12-30-1051-deore','Mountain','30','shimano_m8100_12_10_51','61-622','Representative'],
 ['hybrid-1x11-40-lg400-1150','Hybrid','40','shimano_lg400_11_11_50','35-622','Verified'],
 ['hybrid-1x11-42-lg400-1150','Hybrid','42','shimano_lg400_11_11_50','40-622','Verified'],
 ['hybrid-1x11-42-lg400-1145','Hybrid','42','shimano_lg400_11_11_45','40-622','Verified'],
 ['hybrid-1x10-42-lg-1148','Hybrid','42','shimano_lg300_10_11_48','40-622','Verified'],
 ['hybrid-1x12-42-apex1144','Hybrid','42','sram_pg1231_12_11_44','40-622','Verified'],
 ['hybrid-1x11-42-ms1142','Hybrid','42',[11,13,15,17,19,21,24,28,32,36,42],'40-622','Representative'],
 ['hybrid-1x12-46-pg1230','Hybrid','46','sram_pg1210_12_11_50','30-622','Verified'],
 ['hybrid-1x9-40-lg300-1146','Hybrid','40','shimano_lg300_9_11_46','35-622','Verified']
];
const presets=buildPresets(PRESET_TABLE);
// </generated presets>

'use strict';
const DEFAULT_SPEED=7*.44704,START_RPM=75;
const G = 9.80665;
const LB_KG = 0.45359237;
const $ = id => document.getElementById(id);
const copy = value => JSON.parse(JSON.stringify(value));
const defaultRide = () => ({cadence:80,grade:5,riderKg:175*LB_KG,bikeKg:22*LB_KG,cda:.4,crr:.005,eff:.97,rho:1.225});
// Pure calculation functions: no document, state, storage, or network dependency.
function calculate(p,fi,ri,ride){
 const f=p.front[fi],r=p.rear[ri],ratio=f/r,c=circumference(p),dev=c*ratio,v=ride.inputMode==='speed'?ride.speedMps:dev*ride.cadence/60,cadence=ride.inputMode==='speed'?60*v/dev:ride.cadence;
 const theta=Math.atan(ride.grade/100),m=ride.riderKg+ride.bikeKg;
 const aero=.5*ride.rho*ride.cda*v**3,rolling=ride.crr*m*G*Math.cos(theta)*v,gravity=m*G*Math.sin(theta)*v;
 const wheel=aero+rolling+gravity,pedal=Math.max(0,wheel/ride.eff);
 if(![ratio,c,dev,v,wheel,pedal].every(Number.isFinite))throw new Error('Unable to calculate with these settings.');
 return {f,r,ratio,dev,v,cadence,pedal,wheel,aero,rolling,gravity,gearInches:c/Math.PI/.0254*ratio,wheelRpm:v/c*60};
}
function parseTeeth(raw,minCount,maxCount,min,max){
 const parts=raw.split(',').map(x=>x.trim());
 if(!raw.trim()||parts.some(x=>!/^\d+$/.test(x)))throw new Error('Use comma-separated whole tooth counts only. Do not leave empty entries.');
 if(parts.length<minCount||parts.length>maxCount)throw new Error(minCount===maxCount?`Enter exactly ${minCount} tooth count${minCount===1?'':'s'} to match the chainring selector.`:`Enter ${minCount}–${maxCount} tooth counts.`);
 const values=parts.map(Number);
 if(values.some(n=>!Number.isSafeInteger(n)||n<min||n>max))throw new Error(`Each tooth count must be a whole number from ${min} to ${max}.`);
 const duplicate=values.find((n,i)=>values.indexOf(n)!==i);
 if(duplicate!==undefined)throw new Error(`Duplicate tooth count: ${duplicate}. Each value must be unique.`);
 return values.sort((a,b)=>a-b);
}
function strictNumber(raw,min,max,integer=false){
 if(!/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw.trim()))throw new Error('Enter a number. Blank, exponent, and malformed values are not accepted.');
 const n=Number(raw);if(!Number.isFinite(n)||n<min||n>max||(integer&&!Number.isInteger(n)))throw new Error(`Enter ${integer?'a whole number':'a number'} from ${min} to ${max}.`);return n;
}
let state={labelOrigin:'example',elevation:'sea',ride:defaultRide(),units:'imperial',mode:'understanding',active:makePreset('road-2x12-5034-hg710'),baseline:makePreset('road-2x12-5034-hg710'),comparison:null};
let teaching='';
let editorTarget='active',editorReturn=null,announceTimer=null;
// V10-01: the last custom setup a preset replaced, per target, and the wheel/tire choice offered after a preset loads.
const lastCustom={active:null,B:null},wheelOffer={active:null,B:null},quieted=new Map();let offerSeq=0,quietTimer=null;
// BIKE-003, BIKE-004: whether the Your bike bar is expanded; null until first render decides from the label and the width.
let bikeExpanded=false;
// INPUT-007: rider and bike weight are edited in Advanced Settings and on Plan a Climb; both pairs change the same state.
const WEIGHT_KEY={rider:'rider',bike:'bike',climbRider:'rider',climbBike:'bike'};
const current=()=>state.active.data;
const DENSITY_FACTOR=.3048**3/LB_KG, AREA_FACTOR=1/.09290304, MAX_SPEED=60*.44704;
const elevationPresets={sea:{rho:1.225,imperial:'Sea level',metric:'Sea level'},ft3000:{rho:1.121033254824899,imperial:'3,000 ft',metric:'914 m'},ft5000:{rho:1.0555847775465552,imperial:'5,000 ft',metric:'1,524 m'},ft10000:{rho:.9047733717124179,imperial:'10,000 ft',metric:'3,048 m'}};
const displayedValues={};let transferredCadence=false,transferredSpeed=false;
function boundedDisplay(value,low,high,decimals){const text=value.toFixed(decimals);return Number(text)<low||Number(text)>high?String(value):text;}
function writeValue(id,value){$(id).value=String(value);displayedValues[id]=String(value);}
function activeCalculation(){return calculate(current(),state.active.fi,state.active.ri,state.ride);}
function syncDriveInputs(writeMaster=false){
 const c=activeCalculation(),speedMode=state.ride.inputMode==='speed';
 $('speedInputGroup').hidden=!speedMode;$('cadenceInputGroup').hidden=speedMode;
 $('desiredSpeedLabel').textContent=`Desired speed (${state.units==='imperial'?'mph':'km/h'})`;
 $('desiredSpeed').max=state.units==='imperial'?'60':String(MAX_SPEED*3.6);
 if(writeMaster||!speedMode)writeValue('desiredSpeed',boundedDisplay(state.units==='imperial'?c.v/.44704:c.v*3.6,0,Number($('desiredSpeed').max),1));
 if(writeMaster||speedMode)writeValue('cadence',c.cadence.toFixed(1));
 $('toggleDrive').textContent=speedMode?'Set cadence instead':'Set speed instead';
 $('toggleDrive').setAttribute('aria-pressed',String(!speedMode));
 
}
function switchDrive(){
 const invalid=pendingErrors().filter(e=>!((transferredCadence&&e.id==='cadence'||transferredSpeed&&e.id==='desiredSpeed')&&e.value===displayedValues[e.id]));
 if(invalid.length){$('status').textContent='Correct the marked input before changing how speed and cadence are set.';return;}
 const c=activeCalculation(),toCadence=state.ride.inputMode==='speed';
 state.ride.cadence=c.cadence;state.ride.speedMps=c.v;state.ride.inputMode=toCadence?'cadence':'speed';
 transferredCadence=toCadence&&(c.cadence<30||c.cadence>130);transferredSpeed=!toCadence&&c.v>MAX_SPEED;
 setError('cadence',transferredCadence?'Calculated cadence is outside the editable 30–130 rpm range. Enter a value in range, or choose Set speed instead.':'');
 setError('desiredSpeed',transferredSpeed?'Calculated speed is outside the editable range. Enter a speed in range, or choose Set cadence instead.':'');syncDriveInputs(true);refreshInputNotice();
 teaching=toCadence?'Cadence now stays fixed when you shift, so your speed changes.':'Speed now stays fixed when you shift, so your pedaling rate changes.';
 renderMain();renderCompare();
}
function physicsFactor(id){return state.units==='imperial'?(id==='rho'?DENSITY_FACTOR:AREA_FACTOR):1;}
function syncExpertField(id){
 const factor=physicsFactor(id),decimals=id==='rho'?(state.units==='imperial'?4:3):2;
 writeValue(id,boundedDisplay(state.ride[id]*factor,fieldRules[id][0]*factor,fieldRules[id][1]*factor,decimals));
 $(id).min=String(fieldRules[id][0]*factor);$(id).max=String(fieldRules[id][1]*factor);
 $(id+'Label').textContent=id==='rho'?`Air density (${state.units==='imperial'?'lb/ft³':'kg/m³'})`:`Drag area (${state.units==='imperial'?'ft²':'m²'})`;
}
function syncElevation(){
 for(const option of $('elevation').options)if(elevationPresets[option.value])option.textContent=elevationPresets[option.value][state.units];
 $('elevation').value=state.elevation;
}

const distance=m=>state.units==='imperial'?(m/.3048).toFixed(1)+' ft':m.toFixed(2)+' m';
const roadSpeed=v=>state.units==='imperial'?(v/.44704).toFixed(1)+' mph':(v*3.6).toFixed(1)+' km/h';
const weight=kg=>state.units==='imperial'?(kg/LB_KG).toFixed(0):kg.toFixed(1);
function tireLabel(p){
 const [w,b]=p.tire;const named={'63,622':'29×2.5 in','61,622':'29×2.4 in','60,622':'29×2.35 in','61,584':'27.5×2.4 in','57,584':'27.5×2.25 in','50,559':'26×2.0 in','54,559':'26×2.1 in'};
 let name=named[p.tire.join(',')]||(b===622&&w<=50?`700×${w}c`:b===584&&w<=50?`650B×${w}`:'Custom tire');
 return `${name} (ISO ${w}-${b})`;
}
function el(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;}
function setError(id,message){$(id).setAttribute('aria-invalid',message?'true':'false');$(id+'Error').textContent=message;}
function pendingErrors(){return [...document.querySelectorAll('#understanding input[aria-invalid="true"], #climb input[aria-invalid="true"]')];}
function refreshInputNotice(){ $('inputNotice').textContent=pendingErrors().length?'Correct the marked input. Results keep the last valid value for that field.':''; }
function announce(){clearTimeout(announceTimer);announceTimer=setTimeout(()=>{const c=calculate(current(),state.active.fi,state.active.ri,state.ride);$('liveResults').textContent=`${$('headlineLabel').textContent} ${$('headlineValue').textContent}. ${$('explainText').textContent} ${$('selected').textContent}. Gear ratio ${c.ratio.toFixed(2)}. Distance per pedal turn ${distance(c.dev)}. ${$('enteredLabel').textContent} ${$('enteredValue').textContent}. Estimated power ${Math.round(c.pedal)} watts. ${$('cadenceGuidance').textContent} ${$('advisory').textContent}`.replace(/\s+/g,' ').trim();},180);}
function fillPresetPicker(select,setup){
 const groups=new Map();select.replaceChildren();Object.entries(presets).forEach(([key,p])=>{if(!groups.has(p.group)){const group=el('optgroup');group.label=p.group;groups.set(p.group,group);select.append(group);}const option=el('option',p.name);option.value=key;groups.get(p.group).append(option);});
 const target=state.comparison&&setup===state.comparison.B?'B':'active';
 if(!setup.data.sourceId){const option=el('option',customLabel(setup.data));option.value='saved-custom';select.append(option);}
 else if(lastCustom[target]){const option=el('option',customLabel(lastCustom[target].data));option.value='last-custom';select.append(option);}
 const custom=el('option','Custom drivetrain…');custom.value='edit-custom';select.append(custom);select.value=setup.data.sourceId||'saved-custom';
}
function createGearControls(){
 const p=current();$('frontGears').replaceChildren();$('rearGears').replaceChildren();
 [['front',p.front],['rear',p.rear]].forEach(([part,teeth])=>teeth.forEach((t,i)=>{const b=el('button',`${t}T`,'gearbtn');b.id=`${part}-${i}`;b.addEventListener('click',()=>shift(part==='front'?i:state.active.fi,part==='rear'?i:state.active.ri));$(part+'Gears').append(b);}));
 buildGearList();
}
function renderMain(){
 try{
 const p=current(),a=state.active,c=calculate(p,a.fi,a.ri,state.ride),s=summarize(p);
 $('selected').textContent=`Selected: ${gearId(p,a.fi,a.ri)}`;
 $('dev').textContent=distance(c.dev);$('power').textContent=Math.round(c.pedal)+' W';$('rangePct').textContent=Math.round(s.range)+'%';$('ratio').textContent=c.ratio.toFixed(2);$('gearInches').textContent=c.gearInches.toFixed(1)+' in';$('wheelRpm').textContent=c.wheelRpm.toFixed(0);
 syncDriveInputs();
 // UX-001, LAYOUT-003: the headline is the cadence in SPEED mode and the speed in CADENCE mode; the entered value is a secondary result.
 const speedMode=state.ride.inputMode==='speed',rpm=Math.round(c.cadence)+' RPM';
 $('headlineLabel').textContent=speedMode?(state.ride.grade<0?'Cadence to pedal at this speed':'Required cadence'):'Speed at your cadence';$('headlineValue').textContent=speedMode?rpm:roadSpeed(c.v);
 $('enteredLabel').textContent=speedMode?'Speed (you set this)':'Cadence (you set this)';$('enteredValue').textContent=speedMode?roadSpeed(c.v):rpm;
 setStrip('headlineValue',speedMode?`${rpm} at ${roadSpeed(c.v)}`:`${roadSpeed(c.v)} at ${rpm}`);
 $('cadenceMeaning').textContent=c.v===0?'Stopped; no pedaling required.':state.ride.grade<0?'Cadence is pedal revolutions per minute; you may coast instead.':'Cadence is pedal revolutions per minute (rpm).';
 const guidance=cadenceAdvice(c);$('cadenceGuidance').hidden=!guidance.text;$('cadenceGuidance').className='cadence-guidance '+guidance.level;
 $('cadenceGuidance').textContent=guidance.text?guidance.text:'';
 $('setupDetails').textContent=describe(p);$('explainText').textContent=teaching;
 const notices=[];if(c.v>0&&c.wheel<=0)notices.push('Gravity can sustain or increase this speed. No pedal power is needed; coasting or braking may be required.');
 $('advisory').replaceChildren(...notices.map(t=>el('p',t)));if(crossChain(p,a.fi,a.ri))$('advisory').append(crossChainNote());
 [['front',p.front,a.fi],['rear',p.rear,a.ri]].forEach(([part,teeth,index])=>teeth.forEach((t,i)=>{const b=$(`${part}-${i}`);b.setAttribute('aria-pressed',String(index===i));b.setAttribute('aria-label',`${t}T ${part==='front'?'front chainring':'rear sprocket'}`);}));
 $('frontSmaller').hidden=$('frontLarger').hidden=p.front.length===1;
 $('frontSmaller').disabled=a.fi===0;$('frontLarger').disabled=a.fi===p.front.length-1;$('rearSmaller').disabled=a.ri===0;$('rearLarger').disabled=a.ri===p.rear.length-1;
 shiftLabel('frontSmaller','Easier gear','Smaller front chainring',a.fi>0?p.front[a.fi-1]:null);shiftLabel('frontLarger','Harder gear','Larger front chainring',a.fi<p.front.length-1?p.front[a.fi+1]:null);shiftLabel('rearLarger','Easier gear','Larger rear sprocket',a.ri<p.rear.length-1?p.rear[a.ri+1]:null);shiftLabel('rearSmaller','Harder gear','Smaller rear sprocket',a.ri>0?p.rear[a.ri-1]:null);
 updateGearList();announce();
 }catch(error){['dev','headlineValue','enteredValue','power','rangePct'].forEach(id=>$(id).textContent='Unavailable');$('advisory').textContent='Unable to calculate with these settings.';console.error(error);}
}
function keepGearInView(){if(!$('allGears').open)return;const row=$(`gear-${state.active.fi}-${state.active.ri}`),box=$('gearList'),top=row.offsetTop-box.offsetTop;const r=row.getBoundingClientRect(),b=box.getBoundingClientRect();if(r.top<b.top)box.scrollTop-=b.top-r.top;else if(r.bottom>b.bottom)box.scrollTop+=r.bottom-b.bottom;}
function initialLesson(){return state.ride.inputMode==='speed'?'At the same speed, an easier gear makes you pedal faster with less force on each stroke. Estimated power stays the same in this model.':'At the same pedaling pace, an easier gear makes you go slower and need less power.';}
function explainShift(prev,next){
 if(prev.f===next.f&&prev.r===next.r)return 'This gear is already selected, so the results stay the same.';
 const change=next.ratio/prev.ratio-1;
 if(Math.abs(change)<=.01)return 'Nearly the same gear: the overall ratio barely changed.';
 const easier=change<0;
 if(state.ride.inputMode==='speed')return easier?'Easier gear: you pedal faster, with less force on each stroke. At the same speed, power stays the same.':'Harder gear: you pedal slower, with more force on each stroke. At the same speed, power stays the same.';
 const zero=prev.pedal===0&&next.pedal===0;
 return easier?`Easier gear: at the same pedaling pace, you go slower${zero?'.':' and need less power.'}`:`Harder gear: at the same pedaling pace, you go faster${zero?'.':' and need more power.'}`;
}
function shift(fi,ri){const p=current();if(fi<0||fi>=p.front.length||ri<0||ri>=p.rear.length)return;const previous=calculate(p,state.active.fi,state.active.ri,state.ride);state.active.fi=fi;state.active.ri=ri;teaching=explainShift(previous,calculate(p,fi,ri,state.ride));renderMain();renderCompare();keepGearInView();}
function installActive(setup,resetBaseline=true){state.active=copy(setup);if(resetBaseline)state.baseline=copy(setup);if(state.comparison)state.comparison.A=state.active;fillPresetPicker($('preset'),state.active);if($('gxPreset'))fillPresetPicker($('gxPreset'),state.active);renderWheelLines();createGearControls();renderMain();renderCompare();keepGearInView();}
function renderRange(id,label,s,max){const container=$(id);container.replaceChildren();container.append(el('p',`${label}: ${distance(s.minDev)} to ${distance(s.maxDev)} per pedal turn`,'range-caption'));const track=el('div',undefined,'range-track'),segment=el('div',undefined,'range-segment');track.setAttribute('aria-hidden','true');segment.style.left=s.minDev/max*100+'%';segment.style.width=(s.maxDev-s.minDev)/max*100+'%';track.append(segment);container.append(track);}
function renderCombined(A,B){
 const ga=numberedGears(A.data),gb=numberedGears(B.data),body=$('combinedBody');body.replaceChildren();
 for(let i=0;i<Math.max(ga.length,gb.length);i++){
  const tr=el('tr');
  for(const [list,setup] of [[ga,A],[gb,B]]){
   const g=list[i];if(!g){for(let j=0;j<3;j++){const td=el('td','—');td.setAttribute('aria-label','No combination');tr.append(td);}continue;}
   const chosen=g.fi===setup.fi&&g.ri===setup.ri;
   const name=el('td',gearId(setup.data,g.fi,g.ri)),ratio=el('td',g.ratio.toFixed(2)),dist=el('td',distance(g.dev));
   if(chosen){name.append(el('small','Selected'));for(const cell of [name,ratio,dist])cell.className='chosen';}
   const note=crossChain(setup.data,g.fi,g.ri)?'Cross-chained':nearOverlap(list,i)?'Near overlap':'';
   if(note)name.append(el('small',note));tr.append(name,ratio,dist);
  }body.append(tr);
 }
}
function renderCompare(){if(!state.comparison)return;state.comparison.A=state.active;
 const {A,B}=state.comparison,a=A.data,b=B.data,sa=summarize(a),sb=summarize(b);
 if($('setupA'))fillPresetPicker($('setupA'),A);fillPresetPicker($('setupB'),B);renderWheelLines();$('setupADetail').textContent=describe(a,false);$('setupACompact').textContent=compactSetup(a);$('setupBDetail').textContent=describe(b);
 const rows=[['Lowest distance per pedal turn',distance(sa.minDev),distance(sb.minDev)],['Highest distance per pedal turn',distance(sa.maxDev),distance(sb.maxDev)],['Gear range',Math.round(sa.range)+'%',Math.round(sb.range)+'%'],['Lowest gear ratio',sa.min.toFixed(2),sb.min.toFixed(2)]];
 $('compareBody').replaceChildren();rows.forEach(values=>{const tr=el('tr'),th=el('th',values[0]);th.scope='row';tr.append(th,el('td',values[1]),el('td',values[2]));$('compareBody').append(tr);});
 renderCompareHeadline(sa,sb);
 renderCombined(A,B);const max=Math.max(sa.maxDev,sb.maxDev)*1.05;renderRange('rangeA',bikeLabel(),sa,max);renderRange('rangeB','Comparison Setup',sb,max);$('rangeScale').replaceChildren(el('span','0'),el('span',distance(max)+' per pedal turn'));
 for(const side of ['A','B']){
  const setup=state.comparison[side],select=$('compareGear'+side);select.replaceChildren();
  fillGearSelect(select,setup.data);
  select.value=setup.fi+':'+setup.ri;
 }
 const ca=calculate(a,A.fi,A.ri,state.ride),cb=calculate(b,B.fi,B.ri,compRide());
 $('compareConditions').textContent=`${state.ride.inputMode==='speed'?'Fixed speed '+roadSpeed(ca.v):'Fixed cadence '+ca.cadence.toFixed(1)+' rpm'} · Grade ${state.ride.grade}% · Rider ${weight(state.ride.riderKg)} ${state.units==='imperial'?'lb':'kg'} (shared) · Bikes: Current ${weight(state.ride.bikeKg)}, Comparison ${weight(state.comparison.bikeKg)} ${state.units==='imperial'?'lb':'kg'}.`;
 renderScenario(ca,cb);
 for(const [side,c] of [['A',ca],['B',cb]]){const note=cadenceAdvice(c),coast=state.ride.grade<0?' Coasting does not require this cadence.':'';$('compareCadence'+side).textContent=(note.text?`${side==='A'?bikeLabel():'Comparison Setup'}: ${note.text}`:'')+coast;$('compareCadence'+side).className=note.level==='strong'?'cadence-guidance strong':'notice';}
 $('compareLive').textContent=`Comparison updated. ${bikeLabel()} lowest ${distance(sa.minDev)}, range ${Math.round(sa.range)} percent. Comparison Setup lowest ${distance(sb.minDev)}, range ${Math.round(sb.range)} percent. Selected cadence for ${bikeLabel()} ${ca.cadence.toFixed(1)}, Comparison Setup ${cb.cadence.toFixed(1)} revolutions per minute. ${$('compareExplanation').textContent}`;
}
function syncRideInputs(){
 for(const key of ['grade','crr','eff'])writeValue(key,state.ride[key]);
 syncDriveInputs(true);syncExpertField('cda');syncExpertField('rho');syncElevation();
 for(const [id,key] of Object.entries(WEIGHT_KEY)){const low=key==='rider'?80:10,high=key==='rider'?350:80;writeValue(id,weight(state.ride[key+'Kg']));$(id).min=state.units==='imperial'?low:(low*LB_KG).toFixed(1);$(id).max=state.units==='imperial'?high:(high*LB_KG).toFixed(1);$(id).step=state.units==='imperial'?'1':'.1';$(id+'Label').textContent=`${key==='rider'?'Rider':'Bike'} weight (${state.units==='imperial'?'lb':'kg'})`;}
 $('units').value=state.units;syncPhysicsPickers();
}
function syncPhysicsPickers(){for(const [select,key] of [['aero','cda'],['rolling','crr'],['condition','eff']]){const match=[...$(select).options].find(o=>o.value!=='expert'&&Number(o.value)===state.ride[key]);$(select).value=match?match.value:'expert';}}
const fieldRules={cadence:[30,130,false],desiredSpeed:[0,MAX_SPEED,false],grade:[-10,20,false],cda:[.15,.8,false],crr:[.0015,.02,false],eff:[.85,1,false],rho:[.9,1.35,false]};
function updateRide(id){
 if(id==='cadence'&&state.ride.inputMode==='speed'||id==='desiredSpeed'&&state.ride.inputMode!=='speed')return;
 if($(id).value===displayedValues[id]&&$(id).getAttribute('aria-invalid')!=='true')return;
 try{let n;
 if(WEIGHT_KEY[id]){const imperial=state.units==='imperial',min=Number($(id).min),max=Number($(id).max),key=WEIGHT_KEY[id];n=strictNumber($(id).value,min,max);state.ride[key+'Kg']=imperial?n*LB_KG:n;
  for(const [other,k] of Object.entries(WEIGHT_KEY))if(other!==id&&k===key){writeValue(other,$(id).value);setError(other,'');}}
 else if(id==='rho'||id==='cda'){
  const factor=physicsFactor(id),[low,high]=fieldRules[id];
  n=strictNumber($(id).value,low*factor,high*factor)/factor;
  if(n<low-1e-12||n>high+1e-12)throw new Error('Value is outside the supported physical range.');
  state.ride[id]=Math.min(high,Math.max(low,n));
  if(id==='rho'){state.elevation='custom';syncElevation();}
 }else if(id==='desiredSpeed'){const factor=state.units==='imperial'?1/.44704:3.6;n=strictNumber($(id).value,0,MAX_SPEED*factor)/factor;state.ride.speedMps=n;}
 else{n=strictNumber($(id).value,...fieldRules[id]);state.ride[id]=n;}
 displayedValues[id]=$(id).value;setError(id,'');if(id==='cadence')transferredCadence=false;if(id==='desiredSpeed')transferredSpeed=false;refreshInputNotice();syncPhysicsPickers();
 teaching=id==='desiredSpeed'?'Cadence and power changed to reflect the new speed.':id==='cadence'?'Changing your pedaling rate changes speed and power while the gear stays the same.':id==='grade'?'Changing the slope changes required power while gearing, speed, and cadence stay the same.':WEIGHT_KEY[id]?'Changing weight can change required power while gearing, speed, and cadence stay the same.':'Changing this model setting can change power while gearing, speed, and cadence stay the same.';renderMain();renderCompare();renderSettingsSummary();
 }catch(error){setError(id,error.message);refreshInputNotice();}
}
function openEditor(target,returnFocus){if(target==='A')target='active';editorTarget=target;editorReturn=returnFocus;const setup=target==='active'?state.active:state.comparison[target],p=setup.data;$('customTitle').textContent=target==='active'?'Edit '+bikeLabel():'Edit Comparison Setup';$('frontCount').value=p.front.length;$('customFront').value=p.front.join(',');$('customRear').value=p.rear.join(',');$('customWidth').value=p.tire[0];$('customBSD').value=p.tire[1];$('measured').value=p.measuredM?Math.round(p.measuredM*1000):'';const match=[...$('commonTire').options].find(o=>o.value===p.tire.join(','));$('commonTire').value=match?match.value:'custom';tireInputMode();for(const id of ['customFront','customRear','customWidth','customBSD','measured'])setError(id,'');$('customError').textContent='';$('editorScope').textContent=target==='active'?'Changes update '+bikeLabel()+' in every screen; cancelling keeps the original.':'Changes apply only to Comparison Setup; cancelling keeps the original.';renderCassettePicker();$('cassetteLive').textContent='';$('customEditor').showModal();$('frontCount').focus();}
function closeEditor(){$('customEditor').close();if(editorReturn)editorReturn.focus();}
function tireInputMode(){const custom=$('commonTire').value==='custom';$('customWidth').disabled=$('customBSD').disabled=!custom;}
// Wire controls once. Re-rendering results never replaces the focused input or gear button.
$('units').addEventListener('change',()=>{if(pendingErrors().length){$('units').value=state.units;$('status').textContent='Correct the marked input before switching units, so your typed value keeps its meaning.';return;}state.units=$('units').value;syncRideInputs();renderMain();renderCompare();renderSettingsSummary();});
$('reset').addEventListener('click',resetActive);
$('toggleDrive').addEventListener('click',switchDrive);
$('elevation').addEventListener('change',()=>{
 const key=$('elevation').value;state.elevation=key;
 if(key==='custom'){$('expertDetails').open=true;$('rho').focus();return;}
 state.ride.rho=elevationPresets[key].rho;syncExpertField('rho');setError('rho','');refreshInputNotice();
 teaching='Changing elevation changes air resistance while gearing, speed, and cadence stay the same.';renderMain();renderCompare();
});
$('editRideConditions').addEventListener('click',()=>{navigate('understanding');$(state.ride.inputMode==='speed'?'desiredSpeed':'cadence').focus();});
for(const side of ['A','B'])$('compareGear'+side).addEventListener('change',()=>{const [fi,ri]=$('compareGear'+side).value.split(':').map(Number);state.comparison[side].fi=fi;state.comparison[side].ri=ri;if(side==='A'){teaching='Your selected current gear is shared across both screens.';renderMain();}renderCompare();});
$('preset').addEventListener('change',()=>{const key=$('preset').value;if(key==='edit-custom'){fillPresetPicker($('preset'),state.active);openEditor('active',$('preset'));}else if(presets[key]){teaching='Select a gear to explore this setup at your chosen ride conditions.';installActive(makePreset(key));}});
for(const id of [...Object.keys(fieldRules),...Object.keys(WEIGHT_KEY)])$(id).addEventListener('input',()=>updateRide(id));
for(const [select,key] of [['aero','cda'],['rolling','crr'],['condition','eff']])$(select).addEventListener('change',()=>{if($(select).value==='expert'){$('expertDetails').open=true;$(key).focus();return;}state.ride[key]=Number($(select).value);if(key==='cda')syncExpertField(key);else writeValue(key,state.ride[key]);setError(key,'');refreshInputNotice();teaching='This model setting changes power while gearing and speed stay the same.';renderMain();renderCompare();});
$('frontSmaller').addEventListener('click',()=>shift(state.active.fi-1,state.active.ri));$('frontLarger').addEventListener('click',()=>shift(state.active.fi+1,state.active.ri));$('rearSmaller').addEventListener('click',()=>shift(state.active.fi,state.active.ri-1));$('rearLarger').addEventListener('click',()=>shift(state.active.fi,state.active.ri+1));
$('editCustom').addEventListener('click',()=>openEditor('active',$('editCustom')));$('customForm').addEventListener('submit',applyCustom);$('cancelCustom').addEventListener('click',closeEditor);$('closeCustom').addEventListener('click',closeEditor);$('customEditor').addEventListener('cancel',event=>{event.preventDefault();closeEditor();});
$('commonTire').addEventListener('change',()=>{if($('commonTire').value!=='custom'){const [w,b]=$('commonTire').value.split(',');$('customWidth').value=w;$('customBSD').value=b;setError('customWidth','');setError('customBSD','');}tireInputMode();});
for(const side of ['A','B'].filter(s=>$('setup'+s))){
 $('setup'+side).addEventListener('change',()=>{const key=$('setup'+side).value;if(key==='edit-custom'){fillPresetPicker($('setup'+side),state.comparison[side]);openEditor(side,$('setup'+side));}else if(presets[key]){if(side==='A'){teaching=bikeLabel()+' changed, so the gearing results update in both screens.';installActive(makePreset(key));}else{state.comparison.B=makePreset(key);renderCompare();}}});
 $('edit'+side).addEventListener('click',()=>openEditor(side,$('edit'+side)));
}
// v0.7 behavior additions. All numerical helpers are pure and operate on arguments.
function presetLabel(p,compact=false){const cat=p.category||p.name.split(' ')[0]||'Custom';return `${cat} · ${p.front.length}×${p.rear.length}${compact?'':` · Front ${[...p.front].reverse().join('/')} · Rear ${p.rear[0]}–${p.rear.at(-1)}`}`;}
function closestGear(p,target){const rows=numberedGears(p),best=Math.min(...rows.map(g=>Math.abs(g.dev-target)));return rows.filter(g=>Math.abs(g.dev-target)<=best+1e-6).sort((a,b)=>Number(crossChain(p,a.fi,a.ri))-Number(crossChain(p,b.fi,b.ri))||a.n-b.n)[0];}
function startingGear(p,speed){const v=speed>0?speed:DEFAULT_SPEED,rows=numberedGears(p),best=Math.min(...rows.map(g=>Math.abs(60*v/g.dev-START_RPM)));return rows.filter(g=>Math.abs(60*v/g.dev-START_RPM)<=best+1e-6).sort((a,b)=>Number(crossChain(p,a.fi,a.ri))-Number(crossChain(p,b.fi,b.ri))||a.n-b.n)[0];}
function makePreset(key){const p=copy(presets[key]);p.sourceId=key;const g=startingGear(p,DEFAULT_SPEED);return {data:p,fi:g.fi,ri:g.ri};}
function startSpeedInput(){state.ride.inputMode='speed';state.ride.speedMps=DEFAULT_SPEED;const g=startingGear(current(),state.ride.speedMps);state.active.fi=g.fi;state.active.ri=g.ri;}
// SETUP-003: status, and the cassette model when the preset names a catalog entry.
function presetStatus(p){const q=p.sourceId&&presets[p.sourceId];if(!q)return 'Custom sequence; component fit is not assessed.';return `${q.status} sequence${q.cassette?` (${catalog[q.cassette].name})`:''}; confirm your components.`;}
// SETUP-001: the sequence status line belongs only to an expanded setup control group or the Edit dialog, never a collapsed card.
function describe(p,withStatus=true){return `Front: ${[...p.front].reverse().join('/')} teeth · Rear: ${p.rear[0]}–${p.rear.at(-1)} teeth · ${p.rear.length} rear sprockets. ${tireLabel(p)}; ${p.measuredM?'measured':'estimated'} circumference ${(circumference(p)*1000).toFixed(0)} mm.${withStatus?' '+presetStatus(p):''}`;}
function cadenceAdvice(c,setup,mode){
 if(c.v===0||c.wheel<=0)return {level:'none',text:''};
 const input=mode||state.ride.inputMode,st=setup||state.active,s=summarize(st.data),low=c.cadence<50,high=c.cadence>100;
 if(!low&&!high)return {level:'none',text:''};
 const heading=low?'Very slow pedaling.':c.cadence>120?'Very high cadence.':'Fast pedaling.';
 let text;
 if(input==='cadence')text=low?'Increase the entered cadence if you want to pedal faster.':'Lower the entered cadence if you want to pedal more slowly.';
 else if(low)text=c.dev<=s.minDev+1e-9?'This setup is already in its easiest gear. A higher target speed would increase cadence, but would also change estimated power.':'Choose an easier gear to pedal faster at your selected speed.';
 else text=c.dev>=s.maxDev-1e-9?'This setup is already in its hardest gear. A lower target speed would reduce cadence.':'Choose a harder gear or reduce your target speed.';
 return {level:c.cadence>120?'strong':low?'slow':'fast',text:heading+' '+text};
}
function powerGuidance(c,ride,target,enabled){
 if(c.v<=0||c.wheel<=0)return {band:'',flag:'',id:''};
 let band='';const pct=enabled?c.pedal/target*100:0;
 if(enabled)band=pct<75?'Well below selected climbing target':pct<90?'Below selected climbing target':pct<=110?'Near selected climbing target':pct<=130?'Above selected climbing target':'Well above selected climbing target';
 if(enabled&&ride.grade===0&&pct>130)return {band:'',id:'FLAG-002',flag:ride.inputMode==='speed'?'Your selected speed requires substantially more estimated power than the selected climbing target. Reducing speed would lower the estimate.':'The speed produced by this gear at your entered cadence requires substantially more estimated power than the selected climbing target. An easier gear or lower cadence would reduce speed and the estimate.'};
 if(ride.grade>3&&c.pedal<40)return {band,id:'FLAG-003',flag:ride.inputMode==='speed'?'Your selected speed gives a low estimated climbing power. Check that the speed matches the climb you want to explore.':'This gear at your entered cadence gives a low estimated climbing speed and power. Check that the cadence matches the climb you want to explore.'};
 if(ride.inputMode==='cadence'&&ride.grade===0&&c.v<8*.44704)return {band,id:'FLAG-001',flag:'At your entered cadence, this gear produces a low road speed. Select a harder gear or increase cadence if you want to go faster.'};
 return {band,flag:'',id:''};
}
function seedComparison(){if(!state.comparison){state.comparison={B:makePreset('mtb-1x12-32-1051'),bikeKg:state.ride.bikeKg};matchComparison();}if(state.comparison.bikeKg==null)state.comparison.bikeKg=state.ride.bikeKg;state.comparison.A=state.active;}
function matchComparison(){const B=state.comparison.B,g=closestGear(B.data,activeCalculation().dev);B.fi=g.fi;B.ri=g.ri;B.origin='match';}
function setMode(mode){if(!SCREENS.includes(mode))return;const leaving=state.mode;if(leaving!==mode&&bikeExpanded)closeBike(false);if(leaving==='explained'&&mode!=='explained')leaveGX();state.mode=mode;for(const m of SCREENS)$(m).hidden=mode!==m;document.querySelectorAll('nav a[data-mode]').forEach(b=>{if(b.dataset.mode===mode&&b.classList.contains('task'))b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});/* NAV-001: only tasks show as selected */document.title=TITLES[mode];if(sideView)syncDrivetrain(activeCalculation());syncGXMotion();$('status').textContent='';if(mode==='compare'){seedComparison();renderCompare();}if(mode==='climb')renderClimb();if(mode==='explained')renderGX();updateStrips();}
function resetActive(){
 state.labelOrigin='example';if(bikeExpanded)closeBike(false);
 wheelOffer.active=wheelOffer.B=null;lastCustom.active=lastCustom.B=null;
 state.ride=defaultRide();state.elevation='sea';transferredCadence=false;transferredSpeed=false;state.active=makePreset('road-2x12-5034-hg710');state.baseline=copy(state.active);climbTarget=180;climbCadence=75;climbEffort='steady';targetEnabled=false;$('targetContext').checked=false;
 startSpeedInput();teaching=initialLesson();
 for(const input of document.querySelectorAll('input[aria-invalid="true"]')){input.setAttribute('aria-invalid','false');const e=$(input.id+'Error');if(e)e.textContent='';}
 for(const detail of document.querySelectorAll('details'))detail.open=false;
 $('climbError').textContent='';refreshInputNotice();syncRideInputs();installActive(state.active,false);renderClimb();$('status').textContent='Defaults restored. Units and Comparison Setup preserved.';
}
function applyCustom(event){
 event.preventDefault();const errors=[],values={},previous=editorTarget==='active'?state.active:state.comparison.B,old=calculate(previous.data,previous.fi,previous.ri,state.ride);
 const validate=(id,fn)=>{try{values[id]=fn();setError(id,'');}catch(e){setError(id,e.message);errors.push(id);}};
 const count=Number($('frontCount').value);
 validate('customFront',()=>{if(count!==1&&count!==2)throw Error('Choose one or two chainrings.');return parseTeeth($('customFront').value,count,count,20,60);});
 validate('customRear',()=>parseTeeth($('customRear').value,5,13,9,60));validate('customWidth',()=>strictNumber($('customWidth').value,10,150));validate('customBSD',()=>strictNumber($('customBSD').value,100,800));validate('measured',()=>$('measured').value===''?null:strictNumber($('measured').value,500,4000)/1000);
 if(errors.length){$('customError').textContent='Correct the marked fields. No setup changes have been applied.';$(errors[0]).focus();return;}
 const wheelChanged=values.customWidth!==previous.data.tire[0]||values.customBSD!==previous.data.tire[1];
 if(wheelChanged&&values.measured===previous.data.measuredM&&values.measured&&!$('confirmMeasured').checked){setError('measured','Confirm the measurement still applies to the changed wheel, or clear it.');$('measured').focus();return;}
 const data={category:'Custom',name:'Custom',group:'Custom',sourceId:null,front:values.customFront,rear:values.customRear,tire:[values.customWidth,values.customBSD],measuredM:values.measured};data.name=presetLabel(data);
 const f=data.front.indexOf(old.f),r=data.rear.indexOf(old.r),g=f>=0&&r>=0?{fi:f,ri:r}:closestGear(data,editorTarget==='active'?old.dev:activeCalculation().dev);
 const setup={data,fi:g.fi,ri:g.ri,origin:f>=0&&r>=0?previous.origin:editorTarget==='active'?'edit':'match'};
 if(editorTarget==='active'){state.labelOrigin='user';teaching='Your updated components determine the distance traveled per pedal turn.';installActive(setup);}else{state.comparison.B=setup;renderCompare();}closeEditor();renderClimb();$('status').textContent='Components updated; selected tooth pair preserved where available.';
}

// Runtime additions, installed after the original controls are wired.
let climbTarget=180,climbCadence=75,targetEnabled=false,climbEffort='steady';
// CALC-I00: the climbing power for the chosen effort (RIDE-009); climbTarget is the Enter watts value (RIDE-005).
const EFFORTS=['easy','steady','hard','watts'];
function climbPower(){return CalcEngine.effortPower(climbEffort,state.ride.riderKg,climbTarget);}
const baseRenderMain=renderMain,baseRenderCompare=renderCompare,baseSyncDrive=syncDriveInputs,baseSyncRide=syncRideInputs,baseOpenEditor=openEditor;
renderMain=function(){baseRenderMain();if(!teaching)$('explainText').textContent=initialLesson();$('frontGears').hidden=$('frontLabel').hidden=current().front.length===1;const c=activeCalculation();$('powerFlag').textContent='';const guidance=powerGuidance(c,state.ride,climbPower(),targetEnabled);$('powerFlag').textContent=guidance.flag;$('powerFlag').dataset.flag=guidance.id;$('powerBand').textContent=guidance.band;
 $('pedalingState').textContent=c.v===0?'Stopped':c.wheel<=0?'Coasting or braking':'Pedaling at the selected speed';
 if(c.v===0&&teaching!=='Cadence and power changed to reflect the new speed.')$('explainText').textContent='The bike is stopped, so road speed, cadence, and estimated power are zero.';
 else if(c.wheel<=0&&teaching!=='Cadence and power changed to reflect the new speed.')$('explainText').textContent='Gravity can sustain or increase this speed, so coasting or braking may be needed.';
 $('gradeSlider').value=String(state.ride.grade);renderPowerMessage(c);renderEasierLink(c);syncDrivetrain(c);renderClimb();renderGX();};
renderCompare=function(){baseRenderCompare();if(!state.comparison)return;const {A,B}=state.comparison,ca=activeCalculation(),cb=calculate(B.data,B.fi,B.ri,compRide()),g=closestGear(B.data,ca.dev),s=summarize(B.data),actual=numberedGears(B.data).find(x=>x.fi===B.fi&&x.ri===B.ri);
 const closest=Math.abs(actual.dev-ca.dev)<=Math.abs(g.dev-ca.dev)+1e-6;
 if(!closest)B.origin=B.origin==='match'?'preserved':B.origin;
 $('matchBadge').hidden=B.origin!=='match'||!closest;$('matchOutside').textContent=B.origin==='match'&&(ca.dev<s.minDev||ca.dev>s.maxDev)?`Nearest available endpoint; this setup cannot match the distance per pedal turn on ${bikeLabel()} exactly.`:'';
 for(const [side,c,setup] of [['A',ca,A],['B',cb,B]]){const a=cadenceAdvice(c,setup);$('compareCadence'+side).textContent=a.text;$('compareCadence'+side).className='cadence-guidance '+a.level;$('compareCadence'+side).hidden=!a.text;const p=powerGuidance(c,side==='A'?state.ride:compRide(),climbPower(),targetEnabled);$('powerContext'+side).textContent=[p.band,p.flag,c.v>0&&c.wheel<=0?'Coasting or braking; no pedal power needed.':''].filter(Boolean).join(' ');}
 renderCompareExtras(ca,cb);const rangeDiff=summarize(B.data).range-summarize(A.data).range;$('rangeDifference').textContent=`Comparison Setup gear range difference: ${rangeDiff>=0?'+':''}${rangeDiff.toFixed(1)} percentage points.`;
 // TASK-005: the announcement reads the headline and its sentence.
 $('compareLive').textContent=`${$('compareLow').textContent}. ${$('compareTop').textContent}. ${$('compareExplanation').textContent}${$('matchBadge').hidden?'':' '+$('matchBadge').textContent+'.'}`;
};
syncDriveInputs=function(writeMaster=false){baseSyncDrive(writeMaster);const speed=state.ride.inputMode==='speed',value=speed?(state.units==='imperial'?activeCalculation().v/.44704:activeCalculation().v*3.6):activeCalculation().cadence;
 const slider=$('rideSlider');slider.min=speed?'0':'30';slider.max=speed?String(state.units==='imperial'?60:MAX_SPEED*3.6):'130';slider.step=speed?'any':'1';slider.value=String(Math.min(Number(slider.max),Math.max(Number(slider.min),value)));slider.setAttribute('aria-label',speed?`Desired speed in ${state.units==='imperial'?'miles':'kilometres'} per hour`:'Cadence in revolutions per minute');
 $('sliderNote').textContent=value<Number(slider.min)||value>Number(slider.max)?'Inherited value is outside this slider’s range. Edit the number or switch input mode; the calculation is preserved.':'';
 $('desiredSpeed').step='.1';$('cadence').step='1';
};
syncRideInputs=function(){baseSyncRide();for(const [id,key] of Object.entries(WEIGHT_KEY)){const min=key==='rider'?80:10,max=key==='rider'?350:80;$(id).min=String(state.units==='imperial'?min:min*LB_KG);$(id).max=String(state.units==='imperial'?max:max*LB_KG);}renderClimb();};
openEditor=function(target,focus){baseOpenEditor(target,focus);$('confirmMeasured').checked=false;};
function loadPresetFor(target,key,keepWheel){
 const setup=makePreset(key);if(keepWheel){const own=state.active.data;setup.data.tire=[...own.tire];setup.data.measuredM=own.measuredM??null;}
 if(target==='active'){const g=state.ride.inputMode==='speed'?startingGear(setup.data,state.ride.speedMps):closestGear(setup.data,activeCalculation().dev);setup.fi=g.fi;setup.ri=g.ri;teaching='Your selected setup determines distance per pedal turn; the active ride input determines cadence or speed.';installActive(setup);}
 else{seedComparison();state.comparison.B=setup;matchComparison();renderCompare();}renderGX();
 renderClimb();
}
// v0.8: drive-side drivetrain view (DrivetrainSideView). It consumes calculated state and never supplies numbers.
let sideView=null,motionPaused=false,shownSetupKey='',exploreRear=null,lastExploreFrame=null;
const VISUAL_SPEED=.3; // ANIM-004: pedaling is drawn at about 30% of real cadence so individual chain links stay readable
function visualRates(c){
 let cadence=Math.min(30,Math.max(10,c.cadence*VISUAL_SPEED));
 cadence=Math.min(cadence,100/c.ratio); // keep the drawn wheel under about 100 rpm so the spokes do not strobe
 return {cadence,wheel:Math.min(40,Math.max(4,c.wheelRpm*VISUAL_SPEED))};
}
function syncDrivetrain(c){
 const svg=$('dt');if(!svg)return;
 const a=state.active,p=a.data,key=p.front.join('/')+'|'+p.rear.join('/');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches,visible=state.mode==='understanding'&&!document.hidden;
 const pedaling=c.v>0&&c.wheel>0,coasting=c.v>0&&c.wheel<=0,animate=!reduce&&!motionPaused&&visible,rates=visualRates(c);
 if(!sideView){
  sideView=DrivetrainSideView.mount(svg,{setup:{data:p,fi:a.fi,ri:a.ri},autoplay:false,labels:false,cadence:rates.cadence,onFrame:info=>{lastExploreFrame=info;if(state.explorerView==='behind'&&exploreRear)exploreRear.update(info);}});
  exploreRear=DrivetrainLinkedViews.mount($('rvx'),document.createElementNS('http://www.w3.org/2000/svg','svg'),{isCrossChained:(fi,ri)=>crossChain(current(),fi,ri)});
  if(lastExploreFrame)exploreRear.update(lastExploreFrame);
  shownSetupKey=key;
 }else if(key!==shownSetupKey){sideView.setSetup({data:p,fi:a.fi,ri:a.ri});shownSetupKey=key;}
 sideView.setCadence(rates.cadence);
 // ANIM-005/006: pedaling animates the shift; otherwise the drawing changes gear at once so it matches the numbers.
 if(animate&&pedaling){sideView.play();sideView.requestShift(a.fi,a.ri);}else{sideView.pause();sideView.jumpTo(a.fi,a.ri);}
 sideView.setCoasting(animate&&coasting?rates.wheel:0);
 const desc=`Chain on the ${c.f}-tooth chainring and the ${c.r}-tooth rear cog. One pedal turn turns the rear wheel ${c.ratio.toFixed(2)} times. ${c.v===0?'Stopped.':coasting?'Coasting.':'Pedaling.'}`;
 $('dtDesc').textContent=desc;$('rvxDesc').textContent=desc;
 const toggle=$('motionToggle');toggle.hidden=reduce||c.v===0;toggle.textContent=motionPaused?'Resume motion':'Pause motion';toggle.setAttribute('aria-pressed',String(motionPaused));
 $('motionNote').textContent=reduce?'Reduced motion is on, so the drawing stays still. Numbers update live.':c.v===0?'Stopped.':motionPaused?'Motion paused. Gear changes still show in the drawing.':coasting?'Coasting: the wheel turns while the cranks and chain stay still.':'Pedaling is slowed down so you can follow the chain.';
}
function renderClimb(){if(!$('climb'))return;const active=document.activeElement?.id;for(const [id,val] of [['climbGrade',state.ride.grade],['climbPower',climbTarget],['climbCadence',climbCadence]])if(id!==active&&$(id).getAttribute('aria-invalid')!=='true')$(id).value=String(val);
 $('contextTargetLabel').textContent=`Compare with selected climbing target (${Math.round(climbPower())} W)`;
 for(const r of document.querySelectorAll('input[name="climbEffort"]'))r.checked=r.value===climbEffort;$('climbPowerField').hidden=climbEffort!=='watts';
 if(state.ride.grade<0){showClimb(false);$('climbError').textContent='Choose a grade from 0% to 20% for the climbing calculation.';return;}
 if(![...document.querySelectorAll('#climb input')].some(i=>i.getAttribute('aria-invalid')==='true'))$('climbError').textContent='';
 try{const r=solveClimb(state.ride,climbPower(),climbCadence,[{p:current(),key:null}]);lastClimb=r;
 showClimb(true);$('climbSpeed').textContent=roadSpeed(r.speed);$('climbDevelopment').textContent=distance(r.dev);renderClimbCards(r);renderClimbTarget();
 }catch(e){showClimb(false);$('climbError').textContent=e.message;}
}
/** The results column and the full table (CLIMB-007, below both columns) show or hide together. */
function showClimb(on){$('climbResult').hidden=!on;$('climbAll').hidden=!on;updateStrips();}
function updateClimb(id){try{const n=strictNumber($(id).value,...(id==='climbGrade'?[0,20]:id==='climbPower'?[50,500]:[60,90]));if(id==='climbGrade'){state.ride.grade=n;writeValue('grade',n);setError('grade','');}if(id==='climbPower')climbTarget=n;if(id==='climbCadence')climbCadence=n;$(id).setAttribute('aria-invalid','false');$('climbError').textContent='';renderMain();renderCompare();renderClimb();}catch(e){$(id).setAttribute('aria-invalid','true');$('climbError').textContent=e.message+' Results retain the last valid settings.';}}
function nearOverlap(rows,i){return (i>0&&rows[i].ratio/rows[i-1].ratio-1<=.03)||(i<rows.length-1&&rows[i+1].ratio/rows[i].ratio-1<=.03);}

// Validated URL sharing. State remains local and is never uploaded by this file.
function serialSetup(s){return {...s,selectedTeeth:[s.data.front[s.fi],s.data.rear[s.ri]]};}
function serializeState(){return {v:8,labelOrigin:state.labelOrigin,screen:state.mode,compBikeKg:state.comparison?state.comparison.bikeKg:null,units:state.units,mode:state.ride.inputMode,value:state.ride.inputMode==='speed'?state.ride.speedMps:state.ride.cadence,ride:state.ride,elevation:state.elevation,active:serialSetup(state.active),comparison:state.comparison?serialSetup(state.comparison.B):null,target:climbTarget,effort:climbEffort,climbCadence,context:targetEnabled};}
function validatedSetup(s){if(!s||typeof s!=='object'||!s.data)throw Error('Invalid setup');const p=s.data;const front=parseTeeth((p.front||[]).join(','),1,2,20,60),rear=parseTeeth((p.rear||[]).join(','),5,13,9,60);if(!Array.isArray(p.tire)||p.tire.length!==2)throw Error('Invalid tire');const num=(v,lo,hi)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<lo||v>hi)throw Error('Invalid number');return v;};const tire=[num(p.tire[0],10,150),num(p.tire[1],100,800)],measuredM=p.measuredM==null?null:num(p.measuredM,.5,4);if(!Array.isArray(s.selectedTeeth)||s.selectedTeeth.length!==2)throw Error('Invalid selected tooth pair');const fi=front.indexOf(s.selectedTeeth[0]),ri=rear.indexOf(s.selectedTeeth[1]);if(fi<0||ri<0)throw Error('Selected tooth pair not in setup');if(!Number.isInteger(fi)||!Number.isInteger(ri))throw Error('Invalid selected gear');const sourceId=typeof p.sourceId==='string'&&presets[p.sourceId]&&JSON.stringify(presets[p.sourceId].front)===JSON.stringify(front)&&JSON.stringify(presets[p.sourceId].rear)===JSON.stringify(rear)&&JSON.stringify(presets[p.sourceId].tire)===JSON.stringify(tire)?p.sourceId:null;const data={front,rear,tire,measuredM,sourceId,category:sourceId?presets[sourceId].category:'Custom',group:'Custom',name:'Custom'};data.name=presetLabel(data);return {data,fi,ri,origin:['manual','match','preserved','copy'].includes(s.origin)?s.origin:'manual'};}
function loadShared(){const raw=new URLSearchParams(location.search).get('state');if(!raw)return;try{if(new TextEncoder().encode(raw).length>8192)throw Error('Oversized');const q=JSON.parse(raw);if(![7,8].includes(q.v)||!['speed','cadence'].includes(q.mode)||!['imperial','metric'].includes(q.units))throw Error('Version or mode');const num=(v,lo,hi)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<lo||v>hi)throw Error('Invalid ride');return v;};const ride=defaultRide();for(const [k,lo,hi] of [['grade',-10,20],['riderKg',80*LB_KG,350*LB_KG],['bikeKg',10*LB_KG,80*LB_KG],['cda',.15,.8],['crr',.0015,.02],['eff',.85,1],['rho',.9,1.35]])ride[k]=num(q.ride?.[k],lo,hi);ride.inputMode=q.mode;if(q.mode==='speed')ride.speedMps=num(q.value,0,MAX_SPEED);else ride.cadence=num(q.value,30,130);const active=validatedSetup(q.active),comparison=q.comparison?validatedSetup(q.comparison):null,target=q.target===undefined?180:num(q.target,50,500),cad=num(q.climbCadence,60,90);if(q.effort!==undefined&&!EFFORTS.includes(q.effort))throw Error('Effort');const effort=q.effort??(q.target===undefined?'steady':'watts');state.ride=ride;state.units=q.units;state.active=active;state.labelOrigin=['example','user'].includes(q.labelOrigin)?q.labelOrigin:active.data.sourceId?'example':'user';state.comparison=comparison?{A:active,B:comparison,bikeKg:q.v===8&&typeof q.compBikeKg==='number'&&q.compBikeKg>=10*LB_KG-1e-9&&q.compBikeKg<=80*LB_KG+1e-9?q.compBikeKg:ride.bikeKg}:null;climbTarget=target;climbCadence=cad;climbEffort=effort;targetEnabled=q.context===true;$('targetContext').checked=targetEnabled;state.elevation=elevationPresets[q.elevation]&&Math.abs(elevationPresets[q.elevation].rho-ride.rho)<1e-9?q.elevation:'custom';teaching='Shared setup loaded; select a gear to explore.';syncRideInputs();installActive(active);navigate(q.v===8&&SCREENS.includes(q.screen)?q.screen:'understanding');$('status').textContent='Shared setup loaded.';}catch{ $('status').textContent='Shared settings were invalid or unsupported. Defaults are shown.';}}

function installV07(){
 // Replace preset listeners rather than letting the prior arbitrary selection run.
 for(const [id,target] of [['preset','active'],['setupA','active'],['setupB','B'],['gxPreset','active']].filter(([id])=>$(id))){const old=$(id),select=old.cloneNode(true);old.replaceWith(select);select.addEventListener('change',()=>pickFromList(select,target));}
 for(const side of ['A','B']){const old=$('compareGear'+side),select=old.cloneNode(true);old.replaceWith(select);select.addEventListener('change',()=>{const [fi,ri]=select.value.split(':').map(Number);if(side==='A')shift(fi,ri);else{state.comparison.B.fi=fi;state.comparison.B.ri=ri;state.comparison.B.origin='manual';renderCompare();}});}
 $('rideSlider').addEventListener('input',()=>{const id=state.ride.inputMode==='speed'?'desiredSpeed':'cadence',sl=$('rideSlider'),v=Number(sl.value),max=Number(sl.max);$(id).value=String(id==='desiredSpeed'?(v>=max-.25?max:Math.round(v*2)/2):v);updateRide(id);});
 $('rideSlider').addEventListener('keydown',e=>{if(state.ride.inputMode!=='speed'||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;e.preventDefault();const sl=$('rideSlider'),max=Number(sl.max),v=Number(sl.value);$('desiredSpeed').value=String(e.key==='Home'?0:e.key==='End'?max:Math.max(0,Math.min(max,v+(['ArrowLeft','ArrowDown'].includes(e.key)?-.5:.5))));updateRide('desiredSpeed');});
 $('gradeSlider').addEventListener('input',()=>{$('grade').value=$('gradeSlider').value;updateRide('grade');});
 $('matchCurrent').addEventListener('click',()=>{matchComparison();renderCompare();});$('copyCurrent').addEventListener('click',()=>{wheelOffer.B=null;seedComparison();state.comparison.B=copy(state.active);state.comparison.B.origin='copy';state.comparison.bikeKg=state.ride.bikeKg;renderCompare();$('status').textContent=bikeLabel()+' copied. You can now edit Comparison Setup independently.';});
 for(const id of ['climbGrade','climbPower','climbCadence'])$(id).addEventListener('input',()=>updateClimb(id));
 for(const r of document.querySelectorAll('input[name="climbEffort"]'))r.addEventListener('change',()=>{if(!r.checked)return;climbEffort=r.value;if(climbEffort!=='watts'&&$('climbPower').getAttribute('aria-invalid')==='true'){$('climbPower').setAttribute('aria-invalid','false');$('climbError').textContent='';}renderMain();renderCompare();renderClimb();});
 $('targetContext').addEventListener('change',()=>{targetEnabled=$('targetContext').checked;renderMain();renderCompare();});$('editTarget').addEventListener('click',()=>{navigate('climb');$('climbPower').focus();});
 // Share settings removed from the header (interim; FUNC-011 deferred to the redesign). ?state= links still load (loadShared).
 matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',()=>syncDrivetrain(activeCalculation()));
 // FUNC-014 (v0.11): the {label} card comes first at every width, in the page order itself, so nothing moves it.
 $('motionToggle').addEventListener('click',()=>{motionPaused=!motionPaused;syncDrivetrain(activeCalculation());});
 document.addEventListener('visibilitychange',()=>syncDrivetrain(activeCalculation()));
}



// ===================== v0.9 additions: spec v0.8 =====================
const SCREENS=['start','explained','understanding','compare','climb'];
const ROUTES={start:'#/',explained:'#/gears',understanding:'#/explore',compare:'#/compare',climb:'#/climb'};
// NAV-003 document titles.
const TITLES={start:'Calculator | BikesExplained',explained:'How Gears Work | BikesExplained',understanding:'Explore My Gears | BikesExplained',compare:'Compare Two Setups | BikesExplained',climb:'Make Climbing Easier | BikesExplained'};
state.explorerView='side';state.gearSort='ring';
let lastClimb=null,routeNotice='';

// ---------- routing (NAV-002; prototype uses hash routes, production uses paths) ----------
function routeMode(initial){
 const h=location.hash||'#/';
 const hit=Object.entries(ROUTES).find(([,r])=>r===h||(r==='#/'&&(h==='#'||h==='')));
 if(hit)return hit[0];
 routeNotice='That page was not found, so the start screen is shown.'; // ERR-009
 if(initial)history.replaceState(null,'',location.pathname+location.search+'#/');
 return 'start';
}
function navigate(mode,opts={}){
 if(!SCREENS.includes(mode))mode='start';
 if(location.hash!==ROUTES[mode])history.pushState(null,'',location.pathname+location.search+ROUTES[mode]);
 setMode(mode);
 if(opts.focus){const t=$(opts.focus);if(t){t.scrollIntoView({block:'center',behavior:'auto'});}}
 else window.scrollTo(0,0);
}
window.addEventListener('popstate',()=>{const m=routeMode(false);setMode(m);if(routeNotice){$('status').textContent=routeNotice;routeNotice='';}});

// ---------- gear identity (GEAR-004) ----------
function gearId(p,fi,ri){
 const n=p.rear.length-ri,f=p.front[fi],r=p.rear[ri];
 return p.front.length>1?`${fi===0?'Small':'Large'} ring, gear ${n} · ${f} × ${r}`:`Gear ${n} · ${f} × ${r}`;
}
function ringName(p,fi){return p.front.length>1?(fi===0?'Small ring':'Large ring'):'';}
function fillGearSelect(select,p){
 select.replaceChildren();
 p.front.forEach((f,fi)=>{const parent=p.front.length>1?el('optgroup'):select;if(p.front.length>1){parent.label=`${ringName(p,fi)} (${f}T)`;select.append(parent);}
  for(let ri=p.rear.length-1;ri>=0;ri--){const o=el('option',gearId(p,fi,ri)+(crossChain(p,fi,ri)?' (cross-chained)':''));o.value=fi+':'+ri;parent.append(o);}});
}

// ---------- View all gears (GEAR-005) ----------
function buildGearList(){
 const p=current(),box=$('gearList');box.replaceChildren();
 const rows=numberedGears(p);
 const makeRow=g=>{const b=el('button',undefined,'gearrow');b.type='button';b.id=`gear-${g.fi}-${g.ri}`;b.dataset.fi=g.fi;b.dataset.ri=g.ri;b.addEventListener('click',()=>shift(g.fi,g.ri));return b;};
 if(state.gearSort==='ratio'||p.front.length===1){rows.forEach(g=>box.append(makeRow(g)));}
 else p.front.forEach((f,fi)=>{box.append(el('div',`${ringName(p,fi)} · ${f}T`,'gearhead'));for(let ri=p.rear.length-1;ri>=0;ri--)box.append(makeRow(rows.find(g=>g.fi===fi&&g.ri===ri)));});
 for(const id of ['sortRing','sortRatio'])$(id).setAttribute('aria-pressed',String((id==='sortRatio')===(state.gearSort==='ratio')));
 $('gearSortGroup').hidden=p.front.length===1;
 updateGearList();
}
function updateGearList(){
 const p=current(),a=state.active,rows=numberedGears(p),box=$('gearList'),scroll=box.scrollTop;
 rows.forEach((g,i)=>{const row=$(`gear-${g.fi}-${g.ri}`);if(!row)return;const chosen=a.fi===g.fi&&a.ri===g.ri,cross=crossChain(p,g.fi,g.ri),overlap=nearOverlap(rows,i);
  const n=p.rear.length-g.ri,name=el('span',`Gear ${n}`);
  if(state.gearSort==='ratio'&&p.front.length>1)name.append(el('small',ringName(p,g.fi)));
  if(chosen)name.append(el('small','Selected'));
  const teeth=el('span',`${g.f} × ${g.r}`),ratio=el('span',g.ratio.toFixed(2));ratio.prepend(el('small','Ratio'));
  const dist=el('span',distance(g.dev));dist.append(el('small',cross?'Cross-chained':overlap?'Near overlap':'per pedal turn',cross?'tag-cross':''));
  row.replaceChildren(name,teeth,ratio,dist);row.setAttribute('aria-pressed',String(chosen));
  row.setAttribute('aria-label',`${gearId(p,g.fi,g.ri)}, ratio ${g.ratio.toFixed(2)}, ${distance(g.dev)} per pedal turn${cross?', cross-chained':''}${overlap?', near-overlap ratio':''}${chosen?', selected':''}`);});
 box.scrollTop=scroll;
}

// ---------- shift buttons (FUNC-002) ----------
function shiftLabel(id,primary,secondary,teeth){const b=$(id);b.replaceChildren(el('b',primary),el('small',teeth?`${secondary} · ${teeth}T`:secondary));b.disabled=!teeth;}

// ---------- cross-chained note and links (GEAR-003, EXPL-007, LINK-002) ----------
function crossChainNote(){
 const p=el('p',undefined,'cross-note');p.append(el('strong','Cross-chained. '),'The chain runs at an extreme sideways angle, which may increase noise, friction, or wear. This rule is generic, and manufacturer guidance varies. ');
 const a=el('a','Why?');a.href='#/';a.addEventListener('click',e=>{e.preventDefault();navigate('explained',{focus:'st2'});});p.append(a);return p;
}
function renderEasierLink(c){
 const link=$('easierLink'),s=summarize(current());
 link.hidden=!(state.ride.inputMode==='speed'&&c.v>0&&c.wheel>0&&c.cadence<50&&c.dev>s.minDev+1e-9);
}

// ---------- power messages (POWER-003) ----------
function powerTier(pedal,riderKg){
 if(!(pedal>0))return null;const x=pedal/riderKg;
 if(x<1.2)return null;
 if(x<1.6)return {level:'info',text:'Steady effort for many newer riders',phrase:'a steady effort for many newer riders'};
 if(x<2.2)return {level:'caution',text:'Hard: near the most many newer riders can hold for an hour',phrase:'hard: near the most many newer riders can hold for an hour'};
 if(x<=3.0)return {level:'warn',text:'Very hard for most recreational riders',phrase:'very hard for most recreational riders on a sustained climb'};
 return {level:'strong',text:'Beyond most recreational riders except for short efforts',phrase:'beyond most recreational riders except for short efforts'};
}
function tierNode(t,tag='p'){const n=el(tag,t.text,'pwr pwr-'+t.level);return n;}
function renderPowerMessage(c){
 const box=$('pwrMsg');box.replaceChildren();
 if(targetEnabled||c.v===0||c.wheel<=0)return;
 const t=powerTier(c.pedal,state.ride.riderKg);if(t)box.append(tierNode(t,'span'));
}

// ---------- Compare Bikes (RIDE-008, CMP-S01, CMP-S03, EXPL-011) ----------
/** DISPLAY-001, CALC-N04: a percent change shown as whole percent from 10% and one decimal below; null when it rounds to 0 ("the same"). */
function pctChange(x){const a=Math.abs(x),t=a>=10?a.toFixed(0):a.toFixed(1);return Number(t)===0?null:t+'%';}
/** CALC-C01, CALC-C02, CMP-S04, EXPL-009: lowest-gear change p and top-gear change q from {label} (A) to Comparison Setup (B), by development, so wheel size counts. */
function compareHeadline(sa,sb){const p=100*(1-sb.minDev/sa.minDev),q=100*(sb.maxDev/sa.maxDev-1),ps=pctChange(p),qs=pctChange(q);
 return {p,q,low:ps?{num:ps,word:p>0?'easier':'harder'}:{num:'the same',word:''},top:qs?{num:qs,word:q>0?'higher':'lower'}:{num:'the same',word:''},
  sentence:ps?`${p>0?'Comparison Setup':bikeLabel()} has the easier lowest gear. Distance per pedal turn includes wheel size, so this holds even when the wheels differ.`:'Both have the same lowest gear.'};}
function renderCompareHeadline(sa,sb){const h=compareHeadline(sa,sb);
 $('compareLowNum').textContent=h.low.num;$('compareLowRest').textContent=h.low.word?` ${h.low.word} on Comparison Setup`:'';
 $('compareTop').textContent=`Top gear: ${h.top.num}${h.top.word?' '+h.top.word:''}`;$('compareExplanation').textContent=h.sentence;
 setStrip('compareLowNum',`Lowest gear ${h.low.num}${h.low.word?' '+h.low.word:''} · Top gear ${h.top.num}${h.top.word?' '+h.top.word:''}`);return h;}
function compRide(){return {...state.ride,bikeKg:state.comparison&&state.comparison.bikeKg!=null?state.comparison.bikeKg:state.ride.bikeKg};}
function renderScenario(ca,cb){
 const sgn=(x,d,u)=>{const r=Number(x.toFixed(d));return Math.abs(r)<Math.pow(10,-d)/2?`0${u}`:(r>0?'+':'−')+Math.abs(r).toFixed(d)+u;};
 const speedU=state.units==='imperial'?' mph':' km/h',sv=v=>state.units==='imperial'?v/.44704:v*3.6;
 const rows=[['Gear ratio',ca.ratio.toFixed(2),cb.ratio.toFixed(2),''],['Distance per pedal turn',distance(ca.dev),distance(cb.dev),''],['Speed',roadSpeed(ca.v),roadSpeed(cb.v),sgn(sv(cb.v)-sv(ca.v),1,speedU)],[state.ride.grade<0?'Cadence to pedal at this speed':'Pedal cadence',Math.round(ca.cadence)+' RPM',Math.round(cb.cadence)+' RPM',sgn(Math.round(cb.cadence)-Math.round(ca.cadence),0,' RPM')],['Estimated power needed',Math.round(ca.pedal)+' W',Math.round(cb.pedal)+' W',sgn(Math.round(cb.pedal)-Math.round(ca.pedal),0,' W')]];
 $('scenarioBody').replaceChildren();const pwrRow=[];
 rows.forEach((row,i)=>{const tr=el('tr'),th=el('th',row[0]);th.scope='row';const tdA=el('td',row[1]),tdB=el('td',row[2]);
  if(i===4&&!targetEnabled){const ta=ca.v>0&&ca.wheel>0?powerTier(ca.pedal,state.ride.riderKg):null,tb=cb.v>0&&cb.wheel>0?powerTier(cb.pedal,state.ride.riderKg):null;if(ta)tdA.append(tierNode(ta,'small'));if(tb)tdB.append(tierNode(tb,'small'));
   for(const [name,t] of [[bikeLabel(),ta],['Comparison Setup',tb]])if(t){const item=el('span',undefined,'pwr-item');item.append(el('strong',name+':'),' ',tierNode(t,'span'));pwrRow.push(item);}}
  tr.append(th,tdA,tdB,el('td',row[3]));$('scenarioBody').append(tr);});
 $('comparePwrRow').replaceChildren(...pwrRow);
}
function renderCompareExtras(ca,cb){
 const input=$('compBike'),unit=state.units==='imperial'?'lb':'kg';$('compBikeLabel').textContent=`Bike weight (${unit})`;
 input.min=String(state.units==='imperial'?10:10*LB_KG);input.max=String(state.units==='imperial'?80:80*LB_KG);input.step=state.units==='imperial'?'1':'.1';
 if(document.activeElement!==input&&input.getAttribute('aria-invalid')!=='true')writeValue('compBike',weight(state.comparison.bikeKg));
 const dW=Math.round(cb.pedal)-Math.round(ca.pedal),raw=cb.pedal-ca.pedal,dKg=state.comparison.bikeKg-state.ride.bikeKg,wDiff=Math.abs(dKg)>1e-9;
 const wTxt=`${weight(Math.abs(dKg))} ${unit} ${dKg>0?'heavier':'lighter'}`,more=raw>0?'more':'less',speedDiff=Math.abs(cb.v-ca.v)>1e-9;
 let t;
 if(state.ride.inputMode==='speed'){
  if(!wDiff)t='Power is the same: same speed, slope, and weights. Gearing does not change power at the same speed.';
  else if(dW===0)t=`About the same power: the Comparison bike is ${wTxt}, which changes power by less than 1 W here. Gearing does not change power at the same speed.`;
  else t=`Comparison Setup needs ${Math.abs(dW)} W ${more} because its bike is ${wTxt}. Gearing does not change power at the same speed.`;
 }else{
  if(dW===0&&(wDiff||speedDiff))t='About the same power at the same cadence.';
  else if(dW===0)t='Power is the same: same speed, slope, and weights.';
  else t=`Comparison Setup needs ${Math.abs(dW)} W ${more} because this gear makes it go ${cb.v>ca.v?'faster':'slower'} at the same cadence${wDiff?`, and its bike is ${wTxt}`:''}.`;
 }
 $('powerDiff').textContent=t;
}
function updateCompBike(){
 const input=$('compBike');
 try{const imperial=state.units==='imperial',n=strictNumber(input.value,Number(input.min),Number(input.max));seedComparison();state.comparison.bikeKg=imperial?n*LB_KG:n;displayedValues.compBike=input.value;setError('compBike','');renderCompare();}
 catch(e){setError('compBike',e.message);}
}

// ---------- Plan a Climb (CALC-I05 to CALC-I10, CLIMB-002 to CLIMB-008, EXPL-008, A11Y-009) ----------
// Candidates come from the engine (CALC-I08); tests may replace this source with a fixed list (CL1–CL4).
const PRESET_FRONTS=PRESET_TABLE.filter(r=>r[2].includes('/')).map(r=>r[2].split('/').map(Number).sort((a,b)=>a-b));
const BASELINES=['road-2x12-5034-hg710','gravel-2x10-4630-hg500','gravel-1x12-40-apex','mtb-1x12-32-1051'];
let climbCandidateSource=()=>CalcEngine.climbCandidates(current(),{presetFronts:PRESET_FRONTS,catalog});
const CARD_HEADS={A:'A. Smallest change that works',B:'B. Another way',C:'C. Most room to spare',closest:'Closest available'};
const FIT_PAGE=null; // "Will it fit my bike?" (SITE-002): plain text until the page exists, then its path.
let lastCards=null;
/** What a candidate changes and what it keeps (CLIMB-006). */
function climbChange(c){const p=c.setup,one=p.front.length===1;
 if(c.type==='cassette'){const name=catalog[c.cassette]?catalog[c.cassette].name:`Rear ${p.rear[0]}–${p.rear.at(-1)}`;return {change:`Bigger cassette: ${name}`,stays:`Keeps your ${one?'chainring':'chainrings'} and wheels`};}
 return {change:one?`Smaller chainring: ${p.front[0]}T`:`Smaller chainrings: ${[...p.front].reverse().join('/')}`,stays:'Keeps your cassette and wheels'};}
function verdictLine(v){const p=el('p','','verdict v-'+v),s=el('span','','sev');s.setAttribute('aria-hidden','true');p.append(s,document.createTextNode(CalcEngine.VERDICTS[v]));return p;}
function climbFacts(dl,setup,ev,withLowest){dl.replaceChildren();const add=(t,d,cls)=>{dl.append(el('dt',t),el('dd',d,cls));};
 add('Recommended gear',`${gearId(setup,ev.rec.fi,ev.rec.ri)} at about ${Math.round(ev.rec.cadence)} RPM`);add('Easier gears left',String(ev.rec.easier));
 if(withLowest)add('Cadence in lowest gear',Math.round(ev.lowCadence)+' RPM','secondary');}
/** One alternative card (CLIMB-006): heading, change and what stays, verdict, gear, note, Compare side by side. */
function altCard(head,c,id,headIsChange){const li=el('li'),art=el('article','', 'card climb-card'),h=el('h3',head);h.id=id;art.setAttribute('aria-labelledby',id);const ch=climbChange(c);
 art.append(h);if(!headIsChange)art.append(el('p',ch.change,'climb-change'));art.append(el('p',ch.stays,'small climb-stays'),verdictLine(c.verdict));
 const dl=el('dl','','climb-facts');climbFacts(dl,c.setup,c,false);art.append(dl);
 const note=el('p','Gearing calculation only. Check that your derailleur, chain length, and crank work with this part. ','small fit-note');
 if(FIT_PAGE){const a=el('a','Will it fit my bike?');a.href=FIT_PAGE;note.append(a);}else note.append(el('span','Will it fit my bike?','fit-link'));
 const b=el('button','Compare side by side','small-action');b.type='button';b.setAttribute('aria-label','Compare side by side: '+ch.change);b.addEventListener('click',()=>compareCandidate(c));
 art.append(note,b);li.append(art);return li;}
function renderClimbCards(r){
 const cur=CalcEngine.evaluateCandidate(current(),r.speed,r.dev,climbCadence);
 const cands=climbCandidateSource().map(c=>({...c,...CalcEngine.evaluateCandidate(c.setup,r.speed,r.dev,climbCadence)}));
 const sel=CalcEngine.selectCards(cur,cands);lastCards={cur,cands,sel};
 $('climbOwnVerdict').replaceWith(Object.assign(verdictLine(cur.verdict),{id:'climbOwnVerdict'}));const lowEnough=cur.verdict==='low';$('climbOwnFacts').hidden=!lowEnough;$('climbOwnRec').hidden=lowEnough;
 if(lowEnough){climbFacts($('climbOwnFacts'),current(),cur,false);$('climbOwnRec').replaceChildren();}else{$('climbOwnFacts').replaceChildren();$('climbOwnRec').replaceChildren('Use your easiest gear: ',el('strong',gearId(current(),cur.rec.fi,cur.rec.ri)));}$('climbHeadlineNum').textContent=Math.round(cur.lowCadence)+' RPM';$('climbTarget').textContent=`Target ${climbCadence} RPM`;
 setStrip('climbHeadlineNum',`${CalcEngine.VERDICTS[cur.verdict]} · ${Math.round(cur.lowCadence)} RPM in easiest gear`,cur.verdict);
 const sentence=climbSentence(cur);$('climbSentence').textContent=sentence;$('climbSentence').hidden=false;
 $('tryClimbGear').onclick=()=>tryClimbGear({rec:cur.rec},r);$('tryClimbGear').setAttribute('aria-label',`Try this gear: ${gearId(current(),cur.rec.fi,cur.rec.ri)}, in Explore Gears`);
 const list=$('climbCards');while(list.children.length>1)list.lastElementChild.remove();
 sel.cards.forEach(({slot,candidate},i)=>list.append(altCard(CARD_HEADS[slot],candidate,'climbAlt'+i,false)));
 $('climbEasier').hidden=!sel.easier.length;$('climbEasierList').replaceChildren(...sel.easier.map((c,i)=>altCard(climbChange(c).change,c,'climbEasy'+i,true)));
 $('climbExplain').hidden=sel.case!=='closest';
 if(sel.case==='closest')$('climbExplain').textContent=`None of these changes gets you to ${climbCadence} RPM. Even in its easiest gear, ${bikeLabel()} needs about ${Math.round(cur.lowCadence)} RPM on this climb. Bigger rear sprockets, smaller chainrings, an easier effort, or a lower target cadence would help.`;
 $('climbNone').hidden=sel.case!=='none';
 renderClimbTable(r,cur,cands);
 $('climbLive').textContent=`${climbSentence(cur,true)} ${climbOutcome(sel)}`;
}
/** TASK-005, EXPL-013: the sentence that answers Plan a Climb. A grade keeps its half step (5.5%); "an" before 8, 11 and 18; one easier gear is "1 easier gear left".
    For Workable and Too hard the screen has no second sentence (the headline gives the cadence); the announcement (spoken) still adds it. */
function climbSentence(cur,spoken=false){const effort=climbEffort==='watts'?`at ${climbTarget} W`:`at ${climbEffort==='easy'?'an easy':climbEffort==='steady'?'a steady':'a hard'} effort`;
 const g=String(+state.ride.grade.toFixed(1)),article=/^(8|11|18)(\.|$)/.test(g)?'an':'a';
 const first=`${bikeLabel()}: ${CalcEngine.VERDICTS[cur.verdict].toLowerCase()} on ${article} ${g}% climb ${effort}.`;
 if(cur.verdict!=='low')return spoken?`${first} Your easiest gear needs about ${Math.round(cur.lowCadence)} RPM.`:first;
 const k=cur.rec.easier;return `${first} Your recommended gear is ${gearId(current(),cur.rec.fi,cur.rec.ri)} at about ${Math.round(cur.rec.cadence)} RPM, with ${k} easier ${k===1?'gear':'gears'} left.`;}
/** The short outcome in the polite announcement (CLIMB-008). */
function climbOutcome(sel){const n=sel.cards.length,s=n===1?'':'s';return sel.case==='meets'?`${n} suggested change${s}.`:sel.case==='closest'?`No change gets you to ${climbCadence} RPM. ${n===1?'Showing the closest option.':`Showing the ${n} closest options.`}`:sel.case==='lowEnough'?'No change needed.':'No suggested change.';}
/** CLIMB-007: every setup compared, in row groups. */
function renderClimbTable(r,cur,cands){
 const body=$('climbBody');body.replaceChildren();
 const group=label=>{const tr=el('tr','','group'),th=el('th',label);th.colSpan=7;th.scope='colgroup';tr.append(th);body.append(tr);};
 const row=(name,detail,setup,ev,action,actionLabel,onClick)=>{const tr=el('tr'),th=el('th',name);th.scope='row';if(detail)th.append(el('small',detail));
  const b=el('button',action,'small-action');b.type='button';b.setAttribute('aria-label',actionLabel);b.addEventListener('click',onClick);const td=el('td');td.append(b);
  tr.append(th,el('td',gearId(setup,ev.rec.fi,ev.rec.ri)),el('td',Math.round(ev.rec.cadence)+' RPM'),el('td',String(ev.rec.easier)),el('td',CalcEngine.VERDICTS[ev.verdict]),el('td',Math.round(ev.lowCadence)+' RPM','secondary'),td);body.append(tr);};
 const detail=p=>`${tireLabel(p)} · Front ${[...p.front].reverse().join('/')} · Rear ${p.rear[0]}–${p.rear.at(-1)}`;
 row(bikeLabel(),detail(current()),current(),cur,'Try this gear',`Try this gear: ${gearId(current(),cur.rec.fi,cur.rec.ri)}, in Explore Gears`,()=>tryClimbGear({rec:cur.rec},r));
 for(const [type,label] of [['cassette','Bigger cassettes'],['chainring','Smaller chainrings']]){const g=cands.filter(c=>c.type===type);if(!g.length)continue;group(label);
  for(const c of g){const ch=climbChange(c);row(ch.change,ch.stays,c.setup,c,'Compare side by side','Compare side by side: '+ch.change,()=>compareCandidate(c));}}
 group('Other bike types, for reference');
 for(const key of BASELINES){const p=presets[key],ev=CalcEngine.evaluateCandidate(p,r.speed,r.dev,climbCadence);row(p.name,detail(p),p,ev,'Compare side by side','Compare side by side: '+p.name,()=>compareClimbSetup({key}));}
 $('climbAllSummary').textContent=`Show all ${body.querySelectorAll('tr:not(.group)').length} setups compared`;
}
/** Compare side by side for a candidate (CLIMB-006): it becomes Comparison Setup at its recommended gear, with your wheel and bike weight. Your bike is unchanged. */
function compareCandidate(c){
 seedComparison();const p=c.setup,data={category:'Custom',name:'',group:'Custom',sourceId:null,front:[...p.front],rear:[...p.rear],tire:[...current().tire],measuredM:current().measuredM??null};data.name=presetLabel(data);
 state.comparison.B={data,fi:c.rec.fi,ri:c.rec.ri,origin:'manual'};state.comparison.bikeKg=state.ride.bikeKg;renderCompare();
 navigate('compare');$('status').textContent=`Comparison Setup set to ${climbChange(c).change}, at its recommended climbing gear, ${gearId(data,c.rec.fi,c.rec.ri)}.`;
}
function tryClimbGear(m,r){
 const prev=activeCalculation();state.active.fi=m.rec.fi;state.active.ri=m.rec.ri;
 state.ride.inputMode='speed';state.ride.speedMps=r.speed;transferredSpeed=r.speed>MAX_SPEED;transferredCadence=false;setError('cadence','');setError('desiredSpeed',transferredSpeed?'Calculated speed is outside the editable range. Enter a speed in range, or choose Set cadence instead.':'');
 syncDriveInputs(true);teaching='Recommended climbing gear selected at your climbing speed and grade.';renderMain();renderCompare();keepGearInView();
 navigate('understanding');$('status').textContent=`Selected ${gearId(current(),m.rec.fi,m.rec.ri)} and set desired speed to ${roadSpeed(r.speed)}, the estimated climbing speed.`;
}
function compareClimbSetup(m){
 seedComparison();const setup=makePreset(m.key);const sameCategory=setup.data.category===current().category;
 if(sameCategory){setup.data.tire=[...current().tire];setup.data.measuredM=current().measuredM??null;}
 const r=lastClimb,rec=r?recommendGear(setup.data,r.speed,climbCadence):{fi:setup.fi,ri:setup.ri};
 setup.fi=rec.fi;setup.ri=rec.ri;setup.origin='manual';state.comparison.B=setup;renderCompare();
 navigate('compare');$('status').textContent=`Comparison Setup set to ${presetLabel(setup.data,true)} at its recommended climbing gear, ${gearId(setup.data,rec.fi,rec.ri)}.`;
}
function renderClimbTarget(){
 const t=climbEffort==='watts'&&powerTier(climbTarget,state.ride.riderKg);
 $('climbPowerMsg').replaceChildren();if(t)$('climbPowerMsg').append(el('span',`${climbTarget} W is ${t.phrase}.`,'pwr pwr-'+t.level));
}

// ---------- V10-01: preset picker control group (SETUP-002, SETUP-005, SETUP-006, A11Y-003) ----------
// Picking a preset loads it at once. Focus stays on the dropdown, and one polite status message says what changed.
const WHEEL_LINES=[['presetWheel','active'],['setupBWheel','B']];
function targetSetup(target){return target==='active'?state.active:state.comparison&&state.comparison.B;}
// LABEL-001 to LABEL-003, STATE-016: the interface never says "Current Setup". Until the user picks or edits the bike it is
// "Example {Category} Bike"; after that, "Your Bike".
function bikeLabel(){if(state.labelOrigin==='user')return 'Your Bike';const p=presets[current().sourceId];return `Example ${p?p.category:'Road'} Bike`;}
function renderLabels(){const label=bikeLabel();renderSettingsSummary();renderBikeBar();for(const e of document.querySelectorAll('[data-label]')){const t=e.dataset.label.replace('{label}',label);if(e.textContent!==t)e.textContent=t;}for(const e of document.querySelectorAll('[data-label-aria]'))e.setAttribute('aria-label',e.dataset.labelAria.replace('{label}',label));}
// LABEL-002: "This is my bike" makes the example the user's bike, collapses the bar, and moves focus to the chip's button (BIKE-003).
function claimBike(){state.labelOrigin='user';closeBike(true);sayOnce('This bike is now Your Bike.',()=>{renderWheelLines();renderCompare();renderClimb();renderGX();});}
/** SETUP-001 compact form: "50/34 · 11–36" for 2×, "40T · 11–44" for 1×. */
function compactSetup(p){return `${p.front.length>1?[...p.front].reverse().join('/'):p.front[0]+'T'} · ${p.rear[0]}–${p.rear.at(-1)}`;}
// BIKE-001 to BIKE-004: the Your bike bar. A one-line chip (label, compact setup, tire from 600 px, one button) that starts
// collapsed at every width. From 600 px it expands in place; below 600 px its body moves into the full-screen "Your bike"
// dialog and moves back when the dialog closes. The weights are not here (INPUT-007).
// Below 420 px the button's example wording shortens to "Set up"; the button keeps its wording while the bar is open.
const BIKE_SHORT_BUTTON=matchMedia('(max-width: 419.98px)');BIKE_SHORT_BUTTON.addEventListener('change',()=>renderBikeBar());
function renderBikeBar(){
 if(!$('yourBike'))return;
 const p=current(),q=presets[p.sourceId];$('bikeShort').replaceChildren(el('span',compactSetup(p),'bike-setup'),el('span',` · ${tireLabel(p)}`,'bike-tire'));$('bikeDetail').textContent=describe(p);
 const inDialog=$('bikeDialog').open;$('bikeBody').hidden=!bikeExpanded;const t=$('bikeToggle');t.setAttribute('aria-expanded',String(bikeExpanded));t.textContent=state.labelOrigin==='example'?(BIKE_SHORT_BUTTON.matches?'Set up':'Set up my bike'):'Change';
 $('bikeNotice').hidden=state.labelOrigin==='user';$('bikeNoticeText').textContent=`We’re using an example ${(q?q.category:'Road').toLowerCase()} bike. Set up your bike to get answers about yours.`;
 if(!inDialog&&$('bikeBody').parentElement!==$('yourBike'))$('yourBike').append($('bikeBody'));
}
function openBike(){bikeExpanded=true;if(window.innerWidth<600){$('bikeDialogSlot').append($('bikeBody'));$('bikeDialog').showModal();renderBikeBar();$('bikeDone').focus();}else renderBikeBar();}
function closeBike(refocus){bikeExpanded=false;if($('bikeDialog').open)$('bikeDialog').close();renderBikeBar();if(refocus)$('bikeToggle').focus();}
if($('bikeToggle'))$('bikeToggle').addEventListener('click',()=>bikeExpanded?closeBike(true):openBike());
if($('bikeDone'))$('bikeDone').addEventListener('click',()=>closeBike(true));
if($('bikeDialog'))$('bikeDialog').addEventListener('cancel',e=>{e.preventDefault();closeBike(true);});
if($('thisIsMyBike'))$('thisIsMyBike').addEventListener('click',claimBike);
// TASK-004, INPUT-003: one line per task names the settings it doesn't ask about; "Change" opens one Advanced Settings dialog.
let advancedOpener=null;
function renderSettingsSummary(){const pick=id=>{const s=$(id);return s&&s.selectedOptions[0]?s.selectedOptions[0].textContent:'';};const t=[pick('elevation'),pick('rolling'),pick('aero')].filter(Boolean).join(' · '),u=state.units==='imperial'?'lb':'kg',w=`Rider ${weight(state.ride.riderKg)} ${u} · Bike ${weight(state.ride.bikeKg)} ${u} · `;for(const e of document.querySelectorAll('[data-settings]')){const v=('weights' in e.dataset?w:'')+t;if(e.textContent!==v)e.textContent=v;}}
function closeAdvanced(){$('advancedDialog').close();renderSettingsSummary();if(advancedOpener)advancedOpener.focus();}
for(const b of document.querySelectorAll('.open-advanced'))b.addEventListener('click',()=>{advancedOpener=b;$('advancedDialog').showModal();$('closeAdvanced').focus();});
if($('advancedDialog')){$('closeAdvanced').addEventListener('click',closeAdvanced);$('advancedDialog').addEventListener('cancel',e=>{e.preventDefault();closeAdvanced();});}
function customLabel(d){return presetLabel({...d,category:'Custom'});}
function sameTire(a,b){return a[0]===b[0]&&a[1]===b[1];}
// The offer stays while the target still holds that preset with one of the two offered wheels.
function liveOffer(target){const o=wheelOffer[target],s=targetSetup(target),p=o&&presets[o.key];if(!o||!s||!p||s.data.sourceId!==o.key)return null;if(s.data.front.join()!==p.front.join()||s.data.rear.join()!==p.rear.join())return null;return sameTire(s.data.tire,o.keepTire)||sameTire(s.data.tire,o.presetTire)?o:null;}
function renderWheelLines(){
 renderLabels();
 for(const [id,target] of WHEEL_LINES){const box=$(id);if(!box)continue;const s=targetSetup(target);if(!s){box.replaceChildren();delete box.dataset.offer;continue;}
  const o=liveOffer(target);
  if(!o){const text=`Wheel/tire: ${tireLabel(s.data)}${s.data.measuredM?', measured':''}`;if(box.dataset.offer||box.textContent!==text){delete box.dataset.offer;box.replaceChildren(el('p',text));}continue;}
  const offerKey=o.id+'|'+bikeLabel();if(box.dataset.offer!==offerKey){box.dataset.offer=offerKey;const set=el('fieldset',undefined,'wheel-choice');set.append(el('legend','Wheel and tire'));
   for(const [value,text] of [['keep',`Keep the wheel/tire from ${bikeLabel()}: ${tireLabel({tire:o.keepTire})}${o.keepMeasured?', measured':''}`],['typical',`Use this bike’s typical wheel/tire: ${tireLabel({tire:o.presetTire})}`]]){const label=el('label',undefined,'radio'),input=el('input');input.type='radio';input.name=id+'Pick';input.value=value;input.addEventListener('change',()=>{if(input.checked)chooseWheel(target,value);});label.append(input,el('span',text));set.append(label);}
   set.append(el('p','A larger wheel travels farther per pedal turn, so using the wrong size misstates distance, speed, and cadence.','hint'));box.replaceChildren(set);}
  const typical=sameTire(s.data.tire,o.presetTire)&&s.data.measuredM==null;for(const input of box.querySelectorAll('input'))input.checked=(input.value==='typical')===typical;
 }
}
// One announcement per change (A11Y-003): the other live regions are muted while the change renders.
function sayOnce(message,fn){
 for(const r of document.querySelectorAll('[aria-live]')){if(r.id==='status'||quieted.has(r))continue;quieted.set(r,r.getAttribute('aria-live'));r.setAttribute('aria-live','off');}
 try{fn();}finally{clearTimeout(announceTimer);$('status').textContent=message;clearTimeout(quietTimer);quietTimer=setTimeout(()=>{for(const [r,v] of quieted)r.setAttribute('aria-live',v);quieted.clear();},600);}
}
function showSetup(target,setup){if(target==='active')installActive(setup);else{state.comparison.B=setup;renderCompare();}renderGX();renderClimb();}
function pickFromList(select,target){
 const key=select.value;if(target==='B')seedComparison();const setup=targetSetup(target);
 if(key==='edit-custom'){fillPresetPicker(select,setup);openEditor(target,select);return;}
 if(target==='active'&&(key==='last-custom'||presets[key]))state.labelOrigin='user'; // LABEL-002
 const forB=target==='B'?' as Comparison Setup':'';
 if(key==='last-custom'&&lastCustom[target]){const saved=lastCustom[target];lastCustom[target]=null;sayOnce(`Loaded ${customLabel(saved.data)}${forB}.`,()=>showSetup(target,saved));return;}
 const p=presets[key];if(!p)return;
 if(!setup.data.sourceId)lastCustom[target]=copy(setup);
 const own=current(),same=sameTire(own.tire,p.tire)&&!own.measuredM,keep=!same&&(target==='active'||p.category===own.category);
 wheelOffer[target]=same?null:{id:++offerSeq,key,keepTire:[...own.tire],keepMeasured:own.measuredM??null,presetTire:[...p.tire]};
 const wheel=same?'':` Wheel/tire: ${tireLabel({tire:keep?own.tire:p.tire})}${keep&&own.measuredM?', measured':''}.`;
 sayOnce(`Loaded ${p.name}${forB}.${wheel}`,()=>loadPresetFor(target,key,keep));
}
// ---------- V10-03: Edit dialog cassette picker (CAT-001) ----------
// Lists catalog cassettes with as many sprockets as the rear field holds (all of them, by speed, when it holds no valid count).
// Choosing one fills the rear field; the setup is still a custom setup once applied (CAT-003).
function rearCount(){const n=$('customRear').value.split(',').map(s=>s.trim()).filter(Boolean);return n.length>=5&&n.length<=13&&n.every(x=>/^\d+$/.test(x))?n.length:0;}
function renderCassettePicker(){
 const select=$('customCassette'),count=rearCount(),entered=$('customRear').value.split(',').map(s=>Number(s.trim())).join(',');
 const list=Object.entries(catalog).filter(([,c])=>!count||c.speeds===count).sort(([,a],[,b])=>a.speeds-b.speeds||a.teeth[0]-b.teeth[0]||a.teeth.at(-1)-b.teeth.at(-1));
 const first=el('option',list.length?'Choose a cassette to fill in the sprockets':'No cassette in the list has that many sprockets');first.value='';select.replaceChildren(first);
 let speeds=null,group=select;for(const [id,c] of list){if(!count&&c.speeds!==speeds){speeds=c.speeds;group=el('optgroup');group.label=speeds+'-speed';select.append(group);}const o=el('option',c.name);o.value=id;group.append(o);}
 const match=list.find(([,c])=>c.teeth.join(',')===entered);select.value=match?match[0]:'';
 $('cassetteNote').textContent=count?`Showing ${count}-speed cassettes, to match the ${count} sprockets entered.`:'Showing every cassette. Enter your sprockets to show only cassettes with the same number.';
}
$('customRear').addEventListener('input',renderCassettePicker);
$('customCassette').addEventListener('change',()=>{const c=catalog[$('customCassette').value];if(!c)return;$('customRear').value=c.teeth.join(',');setError('customRear','');renderCassettePicker();$('cassetteLive').textContent=`Rear sprockets filled in from ${c.name}: ${c.teeth.join(', ')}.`;});
function chooseWheel(target,value){
 const o=liveOffer(target);if(!o)return;const s=copy(targetSetup(target));if(target==='active')state.labelOrigin='user';
 if(value==='keep'){s.data.tire=[...o.keepTire];s.data.measuredM=o.keepMeasured;}else{s.data.tire=[...o.presetTire];s.data.measuredM=null;}
 sayOnce(`Wheel/tire set to ${tireLabel(s.data)}${s.data.measuredM?', measured':''}.`,()=>showSetup(target,s));
}

// ---------- theme (THEME-001, FUNC-012) ----------
function applyTheme(t){document.documentElement.dataset.theme=t;const b=$('themeToggle');b.textContent=t==='dark'?'Light theme':'Dark theme';b.setAttribute('aria-label',t==='dark'?'Switch to light theme':'Switch to dark theme');}
function toggleTheme(){const t=document.documentElement.dataset.theme==='light'?'dark':'light';try{localStorage.setItem('be-theme',t);}catch{}applyTheme(t);}

// ---------- Explore view toggle (EXP-003) ----------
function setExplorerView(v){
 state.explorerView=v;$('viewSide').setAttribute('aria-pressed',String(v==='side'));$('viewBehind').setAttribute('aria-pressed',String(v==='behind'));
 $('dt').classList.toggle('is-hidden',v!=='side');$('rvx').classList.toggle('is-hidden',v!=='behind');
 if(v==='behind'&&exploreRear&&lastExploreFrame)exploreRear.update(lastExploreFrame);
}

// ================= Gears Explained (GX-001..006) =================
let gxView=null,gxLinked=null,gxSetupKey='',gxPending=null,gxGoals=new Set(),gxPrev=null,gxLastCage=null,gxWasPlaying=!matchMedia('(prefers-reduced-motion: reduce)').matches,gxLastInfo=null;
const gxReduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function gxSay(html){$('gxMsg').innerHTML=html;}
function gxTick(goal){if(gxGoals.has(goal))return;gxGoals.add(goal);const li=document.querySelector(`#gxGoals [data-goal="${goal}"]`);if(li){li.classList.add('done');li.querySelector('.sr-only').textContent=' (seen)';}}
function gxNumbers(fi,ri){const p=current(),c=calculate(p,fi,ri,state.ride);return c;}
function ensureGX(){
 if(gxView)return;
 const a=state.active;
 gxLinked=DrivetrainLinkedViews.mount($('rv2'),$('st2'),{isCrossChained:(fi,ri)=>crossChain(current(),fi,ri),onRearAspect:r=>$('gxViews').style.setProperty('--rear-col',(r*412).toFixed(1)+'fr')});
 gxView=DrivetrainSideView.mount($('dt2'),{setup:{data:a.data,fi:a.fi,ri:a.ri},autoplay:!gxReduce(),cadence:Number($('gxSpeed').value),labels:true,
  onFrame:info=>{gxLastInfo=info;gxLinked.update(info);},
  onPendingChange:on=>{gxPending=on?gxRequested:null;$('gxPendingBox').hidden=!on;if(on){gxSay('<p><strong>Shift waiting. The chain moves when you pedal.</strong> In the view from behind, the derailleur has already moved sideways. Press Pedal or Play.</p><p>On the road, keep pedaling lightly while you shift, and shift before a climb gets steep.</p>');}},
  onShiftComplete:(fi,ri,info)=>gxCommit(fi,ri,info)});
 gxSetupKey=a.data.front.join('/')+'|'+a.data.rear.join('/');
 $('gxPlay').textContent=gxReduce()?'Play':'Pause';
}
function gxCommit(fi,ri,info){
 const p=current();if(fi>=p.front.length||ri>=p.rear.length)return;
 const before=gxNumbers(info.from.fi,info.from.ri),after=gxNumbers(fi,ri);
 gxPending=null;$('gxPendingBox').hidden=true;
 if(gxGoalsPedal)gxTick('pedal');
 const prevCalc=activeCalculation();state.active.fi=fi;state.active.ri=ri;teaching=explainShift(prevCalc,activeCalculation());
 gxPrev=before;gxLastCage=info.cageDeltaDeg;gxExplain(before,after,info);
 renderMain();renderCompare();keepGearInView();
}
let gxGoalsPedal=false,gxRequested=null;
function gxExplain(b,a,info){
 const p=current(),out=[],easier=a.ratio<b.ratio;
 const turns=`One pedal turn now turns the rear wheel <strong>${a.ratio.toFixed(2)}</strong> times instead of ${b.ratio.toFixed(2)}, so you travel ${distance(a.dev)} per pedal turn instead of ${distance(b.dev)}.`;
 if(info.kind==='rear'){const bigger=a.r>b.r;out.push(`<p><strong>${easier?'Easier':'Harder'} gear.</strong> The chain moved from the ${b.r}-tooth rear sprocket to the ${a.r}-tooth sprocket, which is ${bigger?'bigger':'smaller'}. ${turns} ${easier?'Less distance per pedal turn takes less force on each stroke, which is what makes it easier.':'More distance per pedal turn takes more force on each stroke, but you go faster at the same pedaling pace.'}</p>`);if(bigger)gxTick('bigger-cog');}
 else{const bigger=a.f>b.f;out.push(`<p><strong>${easier?'Easier':'Harder'} gear.</strong> The front works the opposite way from the rear: the ${a.f}-tooth chainring is ${bigger?'bigger, so each pedal turn pulls more chain':'smaller, so each pedal turn pulls less chain'}. ${turns}</p>`);gxTick('front-opposite');}
 const dc=info.cageDeltaDeg;
 if(Math.abs(dc)>=1){out.push(`<p>Watch the cage: it swung <strong>${dc>0?'back':'forward'}</strong> ${dc>0?'to take up slack, because the smaller sprocket uses less chain':'to let out chain, because the bigger sprocket wraps more of it'}.</p>`);gxTick('cage');}
 if(info.kind==='rear')out.push('<p>In the view from behind, the derailleur moved <em>sideways</em> to line the chain up with the new sprocket.</p>');
 if(crossChain(p,state.active.fi,state.active.ri)){const big=state.active.fi===1;out.push(`<p><strong>Cross-chained:</strong> ${a.f} × ${a.r} pairs the ${big?'large ring with a large sprocket':'small ring with a small sprocket'}. The view from above shows the chain bending sideways, which is noisier and wears parts faster. Most riders shift the front chainring instead.</p>`);gxTick('cross');}
 gxSay(out.join(''));
}
function renderGX(){
 if(!$('explained'))return;
 const p=current(),a=state.active,c=activeCalculation(),rows=numberedGears(p);
 $('gxSetupName').textContent=`Setup shown: ${bikeLabel()} · ${presetLabel(p,true)} · ${tireLabel(p)}`;renderWheelLines();
 $('gxGearChip').textContent=gearId(p,a.fi,a.ri);
 if(state.mode!=='explained'&&!gxView)return;
 ensureGX();
 const key=p.front.join('/')+'|'+p.rear.join('/');
 if(key!==gxSetupKey){gxView.setSetup({data:p,fi:a.fi,ri:a.ri});gxSetupKey=key;gxPrev=null;gxLastCage=null;gxSay(`<p>Now showing <strong>${presetLabel(p,true)}</strong>. Try the easiest gear and the hardest gear, and watch how far the cage swings between them.</p>`);}
 else if(!gxPending){const cur=gxView.current();if(cur.fi!==a.fi||cur.ri!==a.ri)gxView.jumpTo(a.fi,a.ri);}
 // numbers (GX-003)
 $('gxRatio').textContent=c.ratio.toFixed(2);$('gxDist').textContent=distance(c.dev);
 $('gxSpeedOut').textContent=roadSpeed(c.v);$('gxCad').textContent=Math.round(c.cadence)+' RPM';
 $('gxSpeedKey').textContent=state.ride.inputMode==='speed'?'Speed (you set this)':'Speed at your cadence';
 $('gxCadKey').textContent=state.ride.inputMode==='speed'?'Cadence at this speed':'Cadence (you set this)';
 const m=gxView.model(),phi=m.phi[a.fi][a.ri].phi,all=m.phi.flat().map(x=>x.phi),lo=Math.min(...all),hi=Math.max(...all),pos=hi===lo?.5:(phi-lo)/(hi-lo);
 $('gxCage').textContent=pos>.66?'Swung back':pos<.34?'Swung forward':'Middle';
 const b=gxPrev,d=(now,before,fmt)=>!before?'':Math.abs(now-before)<1e-6?'':(now>before?'▲ ':'▼ ')+fmt(Math.abs(now-before))+' vs. before';
 $('gxRatioD').textContent=d(c.ratio,b&&b.ratio,x=>x.toFixed(2));$('gxDistD').textContent=d(c.dev,b&&b.dev,x=>distance(x));
 $('gxCageD').textContent=gxLastCage==null||Math.abs(gxLastCage)<1?'':`${gxLastCage>0?'Moved back':'Moved forward'} ${Math.abs(gxLastCage).toFixed(0)}°`;
 // shifters (FUNC-002 labels)
 shiftLabel('gxFrontEasier','Easier gear','Smaller front chainring',a.fi>0?p.front[a.fi-1]:null);
 shiftLabel('gxFrontHarder','Harder gear','Larger front chainring',a.fi<p.front.length-1?p.front[a.fi+1]:null);
 shiftLabel('gxRearEasier','Easier gear','Larger rear sprocket',a.ri<p.rear.length-1?p.rear[a.ri+1]:null);
 shiftLabel('gxRearHarder','Harder gear','Smaller rear sprocket',a.ri>0?p.rear[a.ri-1]:null);
 $('gxFrontShifter').hidden=p.front.length===1;
 gxChips('gxFrontChips',p.front,a.fi,i=>gxShift(i,a.ri),'chainring');
 gxChips('gxRearChips',p.rear,a.ri,i=>gxShift(a.fi,i),'rear sprocket');
 $('dt2Desc').textContent=`Chain on the ${c.f}-tooth chainring and the ${c.r}-tooth rear sprocket. One pedal turn turns the rear wheel ${c.ratio.toFixed(2)} times.`;
}
function gxChips(id,list,active,onPick,what){
 const box=$(id);box.replaceChildren();
 list.forEach((t,i)=>{const b=el('button',String(t));b.type='button';b.setAttribute('aria-pressed',String(i===active));b.setAttribute('aria-label',`${t}-tooth ${what}${i===active?', selected':''}`);b.addEventListener('click',()=>onPick(i));box.append(b);});
}
function gxShift(fi,ri){
 const p=current();if(fi<0||ri<0||fi>=p.front.length||ri>=p.rear.length)return;
 ensureGX();
 if(gxReduce()){const info={from:{...gxView.current()},kind:fi!==state.active.fi?'front':'rear',cageDeltaDeg:0};const m=gxView.model();info.cageDeltaDeg=(m.phi[fi][ri].phi-m.phi[info.from.fi][info.from.ri].phi)*180/Math.PI;gxView.jumpTo(fi,ri);gxCommit(fi,ri,info);return;}
 if(!gxView.isPlaying())gxGoalsPedal=true;
 gxRequested={fi,ri};gxView.requestShift(fi,ri);
}
function leaveGX(){
 if(!gxView)return;
 if(gxPending){const t={...gxPending};const from={...gxView.current()},m=gxView.model();gxView.jumpTo(t.fi,t.ri);gxPending=null;$('gxPendingBox').hidden=true;gxCommit(t.fi,t.ri,{from,kind:t.fi!==from.fi?'front':'rear',cageDeltaDeg:(m.phi[t.fi][t.ri].phi-m.phi[from.fi][from.ri].phi)*180/Math.PI});}
}
function syncGXMotion(){
 if(!gxView)return;
 const visible=state.mode==='explained'&&!document.hidden;
 if(!visible){if(gxView.isPlaying())gxView.pause();}
 else if(gxWasPlaying&&!gxReduce())gxView.play();
}

// ---------- More menu (NAV-001): a disclosure holding How gears work (below 600 px), All tasks, Units, Theme, Reset ----------
// Escape or a second press closes it and returns focus to More; choosing an item closes it too. A click outside closes it.
function setMore(open,refocus){const b=$('moreButton');b.setAttribute('aria-expanded',String(open));$('morePanel').hidden=!open;if(!open&&refocus)b.focus();}
function installMore(){
 const b=$('moreButton'),panel=$('morePanel'),isOpen=()=>b.getAttribute('aria-expanded')==='true';
 b.addEventListener('click',()=>setMore(!isOpen(),true));
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&isOpen()){e.preventDefault();setMore(false,true);}});
 document.addEventListener('click',e=>{if(isOpen()&&!e.target.closest('.more'))setMore(false,false);});
 panel.addEventListener('click',e=>{if(e.target.closest('a,button'))setMore(false,true);});
 $('units').addEventListener('change',()=>setMore(false,true));
}

// LAYOUT-001: from 1024 px a task's results column sticks 16 px from the top of the viewport while it fits there;
// a taller one scrolls with the page, so none of it is ever out of reach.
const WIDE=matchMedia('(min-width: 1024px)');
function fitResults(){for(const col of document.querySelectorAll('.task-results'))col.classList.toggle('is-sticky',WIDE.matches&&col.offsetHeight>0&&col.offsetHeight+16<=innerHeight);}
// LAYOUT-002: below 1024 px a one-line result strip sticks to the top of the viewport while the task's headline number is out of
// view. It hides once the whole number shows (Daniel, December 19, 2026: a sliver of the number at the edge can't be read, AT-088).
// An IntersectionObserver watches each headline number; nothing polls the scroll position.
const headlineSeen=new Map();
function updateStrips(){for(const s of document.querySelectorAll('.result-strip')){const hl=$(s.dataset.headline),sec=s.closest('main > section');s.classList.toggle('is-on',!!sec&&!sec.hidden&&hl.getClientRects().length>0&&headlineSeen.get(hl.id)!==true&&!!s.textContent);}}
function setStrip(id,text,verdict){const s=document.querySelector(`.result-strip[data-headline="${id}"]`);if(!s)return;s.querySelector('.strip-text').textContent=text;
 if(verdict){s.classList.remove('v-low','v-workable','v-tooHard');s.classList.add('v-'+verdict);}updateStrips();}
function installStrips(){if(typeof IntersectionObserver!=='function')return;const io=new IntersectionObserver(es=>{for(const e of es)headlineSeen.set(e.target.id,e.isIntersecting&&e.intersectionRatio>=.99);updateStrips();},{threshold:[0,1]});for(const s of document.querySelectorAll('.result-strip'))io.observe($(s.dataset.headline));}
function installResultsFit(){WIDE.addEventListener('change',fitResults);addEventListener('resize',fitResults);if(typeof ResizeObserver==='function'){const ro=new ResizeObserver(fitResults);for(const col of document.querySelectorAll('.task-results'))ro.observe(col);}fitResults();}

function installV09(){
 applyTheme(document.documentElement.dataset.theme==='light'?'light':'dark');$('themeToggle').addEventListener('click',toggleTheme);
 for(const id of ['sortRing','sortRatio'])$(id).addEventListener('click',()=>{state.gearSort=id==='sortRatio'?'ratio':'ring';buildGearList();});
 $('viewSide').addEventListener('click',()=>setExplorerView('side'));$('viewBehind').addEventListener('click',()=>setExplorerView('behind'));
 $('compBike').addEventListener('input',updateCompBike);
 for(const a of document.querySelectorAll('a[data-nav]'))a.addEventListener('click',e=>{e.preventDefault();navigate(a.dataset.nav,{focus:a.dataset.focus});});
 for(const a of document.querySelectorAll('nav a[data-mode]'))a.addEventListener('click',e=>{e.preventDefault();navigate(a.dataset.mode);});
 installMore();installResultsFit();installStrips();
 $('gxFrontEasier').addEventListener('click',()=>gxShift(state.active.fi-1,state.active.ri));
 $('gxFrontHarder').addEventListener('click',()=>gxShift(state.active.fi+1,state.active.ri));
 $('gxRearEasier').addEventListener('click',()=>gxShift(state.active.fi,state.active.ri+1));
 $('gxRearHarder').addEventListener('click',()=>gxShift(state.active.fi,state.active.ri-1));
 $('gxPedal').addEventListener('click',()=>{gxGoalsPedal=true;gxView&&gxView.pedal(1);});
 $('gxPlay').addEventListener('click',()=>{ensureGX();if(gxView.isPlaying()){gxView.pause();$('gxPlay').textContent='Play';gxWasPlaying=false;}else{gxView.play();$('gxPlay').textContent='Pause';gxWasPlaying=true;}});
 $('gxSpeed').addEventListener('input',e=>{gxView&&gxView.setCadence(+e.target.value);});
 document.addEventListener('visibilitychange',syncGXMotion);
 gxSay('<p>Press a shifter. Watch three things: the chain moving to a new sprocket, the rear wheel speeding up or slowing down, and the derailleur cage swinging.</p>');
}

installV07();installV09();
startSpeedInput();teaching=initialLesson();syncRideInputs();installActive(state.active);setMode(routeMode(true));
loadShared();if(routeNotice){$('status').textContent=routeNotice;routeNotice='';}



