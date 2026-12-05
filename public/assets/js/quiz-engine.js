/* Bike Finder quiz engine. Pure logic: no DOM, no storage, no network.
   Implements BikesExplained site spec v4, Sections 5.4 to 5.6, changed November 2026:
   Q5 (riding position) and Q6 (budget) removed, so the quiz has five questions.
   Internal ids stay Q1 to Q4 and Q7 (QUIZ-01 refers to Q7 by name).
   Works in the browser (window.BEQuiz) and in Node tests (module.exports). */
(function (global) {
  'use strict';

  var TYPES = {
    road:       { name: 'Road bike', slug: 'road', link: '/bikes/road/', blurb: 'Built for speed on pavement, with drop handlebars and narrower tires.' },
    endurance:  { name: 'Endurance road bike', slug: 'endurance', link: '/bikes/#endurance', blurb: 'A road bike tuned for comfort and stability, with room for wider tires.' },
    gravel:     { name: 'Gravel bike', slug: 'gravel', link: '/bikes/gravel/', blurb: 'Drop handlebars and wider tires for pavement, gravel, and dirt roads.' },
    hardtail:   { name: 'Hardtail mountain bike', slug: 'hardtail', link: '/bikes/mountain/#hardtail', blurb: 'Front suspension only: simpler, lighter, and less to maintain.' },
    fullsus:    { name: 'Full-suspension mountain bike', slug: 'full-suspension', link: '/bikes/mountain/#full-suspension', blurb: 'Front and rear suspension for control on rough, technical trails.' },
    hybrid:     { name: 'Hybrid bike', slug: 'hybrid', link: '/bikes/#hybrid', blurb: 'Flat handlebar, moderately upright position, and medium-width tires for fitness and mixed paths.' },
    city:       { name: 'City or commuter bike', slug: 'city', link: '/bikes/#city', blurb: 'Fully upright and built for getting around, often with fenders, a rack, and a chain guard.' }
  };
  var ORDER = ['road', 'endurance', 'gravel', 'hardtail', 'fullsus', 'hybrid', 'city'];
  /* Rule 4: ties break toward versatility. */
  var TIE = ['hybrid', 'gravel', 'endurance', 'hardtail', 'city', 'road', 'fullsus'];
  var SLUG_TO_TYPE = {}; ORDER.forEach(function (t) { SLUG_TO_TYPE[TYPES[t].slug] = t; });

  /* Questions and reader-facing wording (5.4). value 'ns' = Not sure. */
  var QUESTIONS = [
    { id: 'Q1', multi: 2, text: 'What will you mostly use the bike for?', hint: 'Choose up to two.', options: [
      ['a', 'Casual rides and recreation'], ['b', 'Fitness'], ['c', 'Errands and shopping'], ['d', 'Commuting to work or school'],
      ['e', 'Long day rides on roads'], ['f', 'Multi-day touring with luggage'], ['g', 'Dirt trails of moderate difficulty'],
      ['h', 'Rough or technical trails'], ['ns', 'Not sure']] },
    { id: 'Q2', text: 'Where will you ride most often?', options: [
      ['a', 'Paved roads and bike paths'], ['b', 'Mostly pavement, with some gravel or dirt paths'], ['c', 'Mostly gravel or dirt roads'],
      ['d', 'Trails with rocks, roots, or drops'], ['ns', 'Not sure']] },
    { id: 'Q3', text: 'How hilly is where you\u2019ll ride?', options: [
      ['a', 'Mostly flat'], ['b', 'Rolling hills'], ['c', 'Frequent moderate climbs'], ['d', 'Long or steep climbs'], ['ns', 'Not sure']] },
    { id: 'Q4', text: 'What matters most to you?', options: [
      ['a', 'Comfort and ease'], ['b', 'Speed'], ['c', 'Versatility: one bike for many kinds of riding'],
      ['d', 'Control and confidence on rough ground'], ['ns', 'Not sure']] },
    { id: 'Q7', multi: 4, optional: true, text: 'Anything that makes riding harder for you?', hint: 'Optional. Your answers stay on this page and are not saved or sent anywhere.', options: [
      ['a', 'Balance'], ['b', 'Joint or back discomfort'], ['c', 'Getting on and off the bike'], ['d', 'Hills or longer distances feel hard'],
      ['none', 'None of these'], ['pnts', 'Prefer not to say']], exclusive: ['none', 'pnts'] }
  ];

  /* Scoring matrix (5.5). Keys are question+option. */
  var M = {
    Q1a: { hybrid: 3, city: 2, endurance: 1, gravel: 1 }, Q1b: { endurance: 3, road: 2, gravel: 2, hybrid: 2 },
    Q1c: { city: 3, hybrid: 2 }, Q1d: { city: 3, hybrid: 2, gravel: 1, endurance: 1 },
    Q1e: { road: 3, endurance: 3, gravel: 1 }, Q1f: { gravel: 3, endurance: 1 },
    Q1g: { hardtail: 3, gravel: 2, fullsus: 1 }, Q1h: { fullsus: 3, hardtail: 2 },
    Q2a: { road: 3, endurance: 3, hybrid: 2, city: 2 }, Q2b: { gravel: 3, endurance: 2, hybrid: 2, city: 1 },
    Q2c: { gravel: 3, hardtail: 1 }, Q2d: { fullsus: 3, hardtail: 3 },
    Q3a: { city: 1, hybrid: 1 }, Q3b: {}, Q3c: { endurance: 1, gravel: 1, hardtail: 1 }, Q3d: { endurance: 1, gravel: 1, hardtail: 1, fullsus: 1 },
    Q4a: { hybrid: 2, city: 2, endurance: 2 }, Q4b: { road: 3, endurance: 1 }, Q4c: { gravel: 3, hybrid: 1 }, Q4d: { fullsus: 2, hardtail: 2, gravel: 1 },
    Q7b: { hybrid: 2, city: 2, endurance: 1 }
  };

  /* Reader-facing reasons, one per scoring answer (rule 6). */
  var REASON = {
    Q1a: 'You want a bike for casual rides.', Q1b: 'Fitness is one of your main goals.', Q1c: 'You\u2019ll use it for errands.',
    Q1d: 'You\u2019ll commute on it.', Q1e: 'You want long day rides on roads.', Q1f: 'You want to tour with luggage.',
    Q1g: 'You want to ride dirt trails of moderate difficulty.', Q1h: 'You want to ride rough or technical trails.',
    Q2a: 'You\u2019ll mostly ride paved roads and bike paths.', Q2b: 'You\u2019ll ride mostly pavement, with some gravel or dirt.',
    Q2c: 'You\u2019ll mostly ride gravel or dirt roads.', Q2d: 'You\u2019ll ride trails with rocks, roots, or drops.',
    Q3a: 'Your rides are mostly flat.', Q3c: 'You\u2019ll face frequent moderate climbs.', Q3d: 'You\u2019ll face long or steep climbs.',
    Q4a: 'Comfort and ease matter most to you.', Q4b: 'Speed matters most to you.', Q4c: 'You want one bike for many kinds of riding.',
    Q4d: 'You want control and confidence on rough ground.', Q7b: 'A more upright, comfortable position can ease joint or back discomfort.'
  };

  var NOTE = {
    hardtailValue: { title: 'A hardtail may be better value', text: 'A hardtail mountain bike usually costs less than a full-suspension bike with similar parts. If your trails aren’t very rough, it may be all you need.', link: '/bikes/mountain/', linkText: 'Compare mountain bikes' },
    ebike: { title: 'An e-bike version may be worth a look', text: 'Electric assist makes hills and longer rides easier. Most bike types come in an e-bike version.', link: '/bikes/#ebike', linkText: 'About e-bikes' },
    stepTrike: { title: 'Step-through frames and three-wheel bikes', text: 'A step-through frame makes getting on and off easier, and a three-wheel bike can help with balance.', link: '/bikes/#specialty', linkText: 'About specialty bikes' },
    stepThrough: { title: 'Look for a step-through frame', text: 'A low or open frame makes getting on and off the bike easier.', link: '/bikes/#specialty', linkText: 'About step-through frames' },
    gearing: { title: 'Gearing matters for your hills', text: 'Lower gears make climbs easier. See how gear choices change the effort on a climb.', link: '/calculator/#/climb', linkText: 'Plan a climb' },
    touring: { title: 'Touring bikes also exist', text: 'Dedicated touring bikes are built for heavy loads; gravel bikes are the most common starting point.', link: '/bikes/gravel/', linkText: 'About gravel bikes' },
    cyclocross: { title: 'How is this different from cyclocross?', text: 'Cyclocross bikes look similar but are built for short, muddy race laps.', link: '/bikes/#cyclocross', linkText: 'Gravel versus cyclocross' }
  };

  /* QUIZ-05 and SITE-001: the gearing note opens Plan a Climb with a setup for the top result,
     as an ordinary calculator share link (?state=, version 8). Gearing matches the calculator's
     presets (spec Section 3.3; sourceId is the setup ID); selected gear is the calculator's own
     starting gear (closest to 75 rpm at 7 mph). Ride values are its defaults. */
  var CLIMB_SETUP = {
    road: { sourceId: 'road-2x12-5034-hg710', front: [34, 50], rear: [11, 12, 13, 14, 15, 17, 19, 21, 24, 28, 32, 36], tire: [28, 622], sel: [34, 28] },
    gravel: { sourceId: 'gravel-2x10-4630-hg500', front: [30, 46], rear: [11, 13, 15, 17, 19, 21, 23, 26, 30, 34], tire: [40, 622], sel: [30, 26] },
    mountain: { sourceId: 'mtb-1x12-32-1051', front: [32], rear: [10, 12, 14, 16, 18, 21, 24, 28, 33, 39, 45, 51], tire: [61, 622], sel: [32, 28] },
    hybrid: { sourceId: 'hybrid-1x10-40-cues', front: [40], rear: [11, 13, 15, 17, 20, 23, 28, 34, 41, 48], tire: [38, 622], sel: [40, 34] },
    city: { sourceId: 'hybrid-1x9-40-lg300-1146', front: [40], rear: [11, 13, 15, 17, 20, 23, 28, 36, 46], tire: [35, 622], sel: [40, 36] },
    // Older road bike, for Buying used's Compare Bikes link.
    roadOld: { sourceId: 'road-2x11-5034-1128', front: [34, 50], rear: [11, 12, 13, 14, 15, 17, 19, 21, 23, 25, 28], tire: [28, 622], sel: [34, 28] }
  };
  var CLIMB_FOR = { road: 'road', endurance: 'road', gravel: 'gravel', hardtail: 'mountain', fullsus: 'mountain', hybrid: 'hybrid', city: 'city' };
  var SCREEN_HASH = { understanding: '#/explore', compare: '#/compare', climb: '#/climb' };
  function setupState(c, sel) {
    return { data: { front: c.front, rear: c.rear, tire: c.tire, measuredM: null, sourceId: c.sourceId }, selectedTeeth: sel, origin: 'manual' };
  }
  /* Any calculator preset link (SITE-001, CALC-S04): screen is understanding (Explore Gears),
     compare or climb; sel is the starting [chainring, cog]; compare and compareSel set bike B. */
  function calcLink(screen, setup, sel, compare, compareSel) {
    var LB = 0.45359237;
    var state = {
      v: 8, screen: screen, compBikeKg: compare ? 22 * LB : null, units: 'imperial', mode: 'speed', value: 7 * 0.44704,
      ride: { grade: 5, riderKg: 175 * LB, bikeKg: 22 * LB, cda: 0.4, crr: 0.005, eff: 0.97, rho: 1.225 },
      elevation: 'sea', comparison: compare ? setupState(compare, compareSel) : null, target: 180, effort: 'steady', climbCadence: 75, context: false,
      active: setupState(setup, sel)
    };
    return '/calculator/?state=' + encodeURIComponent(JSON.stringify(state)) + SCREEN_HASH[screen];
  }
  function climbLink(type) {
    var c = CLIMB_SETUP[CLIMB_FOR[type] || 'road'];
    return calcLink('climb', c, c.sel);
  }
  /* CALC-S04: content-page links, built into the pages by the calcPreset filter (eleventy.config.mjs). */
  var S = CLIMB_SETUP;
  var PRESET_LINKS = {
    'road-explore': function () { return calcLink('understanding', S.road, [50, 17]); },
    'road-climb': function () { return climbLink('road'); },
    'mountain-explore': function () { return calcLink('understanding', S.mountain, [32, 21]); },
    'used-compare': function () { return calcLink('compare', S.roadOld, [34, 28], S.road, [34, 36]); }
  };
  function presetLink(name) {
    if (!PRESET_LINKS[name]) throw new Error('Unknown calculator preset link: ' + name);
    return PRESET_LINKS[name]();
  }

  var CONFLICT = {
    surface: 'You chose rough trails as a goal but said you\u2019ll mostly ride pavement, so the result matches the surface you ride most.'
  };

  function keys(answers) {
    /* Flatten answers into scoring keys like 'Q1a', ignoring Not sure. */
    var out = [];
    QUESTIONS.forEach(function (q) {
      var v = answers[q.id];
      var list = Array.isArray(v) ? v : (v ? [v] : []);
      list.forEach(function (o) { if (o !== 'ns') out.push(q.id + o); });
    });
    return out;
  }

  function score(answers) {
    answers = answers || {};
    var k = keys(answers), s = {}, contrib = {};
    ORDER.forEach(function (t) { s[t] = 0; contrib[t] = []; });
    k.forEach(function (key, i) {
      var row = M[key]; if (!row) return;
      Object.keys(row).forEach(function (t) { s[t] += row[t]; contrib[t].push({ key: key, pts: row[t], i: i }); });
    });

    /* Rule 1: terrain gates. */
    var allowed = ORDER.slice(), gatedRough = false, gatedPaved = false;
    if (answers.Q2 === 'd') { gatedRough = true; allowed = allowed.filter(function (t) { return ['road', 'endurance', 'hybrid', 'city'].indexOf(t) < 0; }); }
    if (answers.Q2 === 'a') { gatedPaved = true; allowed = allowed.filter(function (t) { return t !== 'fullsus'; }); }

    var ranked = allowed.map(function (t) { return { type: t, score: s[t] }; })
      .sort(function (a, b) { return b.score - a.score || TIE.indexOf(a.type) - TIE.indexOf(b.type); });

    var top = ranked[0];
    var low = top.score < 5; /* Rule 5 */
    var results = [];
    if (!low) {
      results.push(top);
      var second = ranked[1];
      if (second && second.score > 0 && second.score >= 0.8 * top.score) results.push(second); /* Rule 3 */
      results.forEach(function (r) {
        r.reasons = contrib[r.type].slice().sort(function (a, b) { return b.pts - a.pts || a.i - b.i; })
          .slice(0, 2).map(function (c) { return REASON[c.key]; });
      });
    }

    /* Rule 7: conflicts. */
    var conflicts = [];
    var q1 = Array.isArray(answers.Q1) ? answers.Q1 : [];
    if (!low && gatedPaved && q1.indexOf('h') >= 0) conflicts.push(CONFLICT.surface);

    /* Rule 8: up to three notes, in priority order. */
    var q7 = Array.isArray(answers.Q7) ? answers.Q7 : [];
    var shown = results.map(function (r) { return r.type; });
    var notes = [];
    if (!low && top.type === 'fullsus') notes.push('hardtailValue');
    if (q7.indexOf('d') >= 0 || (answers.Q3 === 'd' && answers.Q4 === 'a')) notes.push('ebike');
    if (q7.indexOf('a') >= 0) notes.push('stepTrike');
    else if (q7.indexOf('c') >= 0) notes.push('stepThrough');
    if (answers.Q3 === 'c' || answers.Q3 === 'd') notes.push('gearing');
    if (q1.indexOf('f') >= 0) notes.push('touring');
    if (shown.indexOf('gravel') >= 0) notes.push('cyclocross');
    notes = notes.slice(0, 3);

    return {
      low: low,
      path: '/choose/result/' + (low ? 'start-here' : TYPES[top.type].slug) + '/',
      results: results,
      conflicts: conflicts,
      notes: notes,
      noteLinks: notes.indexOf('gearing') >= 0 ? { gearing: climbLink(low ? null : top.type) } : {},
      scores: s
    };
  }

  var api = { TYPES: TYPES, ORDER: ORDER, QUESTIONS: QUESTIONS, M: M, NOTE: NOTE, SLUG_TO_TYPE: SLUG_TO_TYPE, score: score, climbLink: climbLink, calcLink: calcLink, presetLink: presetLink, PRESET_LINKS: Object.keys(PRESET_LINKS) };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.BEQuiz = api;
})(typeof window !== 'undefined' ? window : this);
