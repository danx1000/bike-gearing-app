/* Bike Finder acceptance tests: site spec v4, Section 5.8 personas plus rule checks.
   November 2026: Q5 and Q6 removed (five questions). Persona results updated to match,
   approved by Daniel: commuter gains Hybrid second; Fitness road rider now Endurance first
   (11-11 tie breaks toward versatility); position conflict replaced by the hardtail note.
   Run: node tests/quiz.test.js   (no dependencies) */
const assert = require('assert');
const Q = require('../../public/assets/js/quiz-engine.js');
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log('  ok  ' + name); } catch (e) { fail++; console.log('  FAIL ' + name + '\n       ' + e.message); } }
const types = r => r.results.map(x => x.type + ':' + x.score).join(' + ');

console.log('Personas (5.8)');
t('Daily commuter -> City (10) + Hybrid (8)', () => {
  const r = Q.score({ Q1: ['c', 'd'], Q2: 'a', Q3: 'b', Q4: 'a' });
  assert.strictEqual(types(r), 'city:10 + hybrid:8'); assert.strictEqual(r.path, '/choose/result/city/');
});
t('Fitness road rider -> Endurance (11) + Road (11), gearing note', () => {
  const r = Q.score({ Q1: ['b', 'e'], Q2: 'a', Q3: 'c', Q4: 'b' });
  assert.strictEqual(types(r), 'endurance:11 + road:11'); assert.strictEqual(r.path, '/choose/result/endurance/'); assert.deepStrictEqual(r.notes, ['gearing']);
});
t('Mixed-surface explorer -> Gravel (12), notes gearing, touring, cyclocross', () => {
  const r = Q.score({ Q1: ['b', 'f'], Q2: 'b', Q3: 'd', Q4: 'c' });
  assert.strictEqual(types(r), 'gravel:12'); assert.deepStrictEqual(r.notes, ['gearing', 'touring', 'cyclocross']);
});
t('Trail beginner -> Hardtail (9), gearing note', () => {
  const r = Q.score({ Q1: ['g'], Q2: 'd', Q3: 'c', Q4: 'd' });
  assert.strictEqual(types(r), 'hardtail:9'); assert.deepStrictEqual(r.notes, ['gearing']);
});
t('Conflicting answers -> Full-suspension (6) + Hardtail (5), hardtail value note, no conflict', () => {
  const r = Q.score({ Q1: ['h'], Q2: 'd', Q3: 'ns', Q4: 'b' });
  assert.strictEqual(types(r), 'fullsus:6 + hardtail:5'); assert.strictEqual(r.conflicts.length, 0);
  assert.deepStrictEqual(r.notes, ['hardtailValue']);
});
t('Unsure beginner -> low-information fallback + e-bike note', () => {
  const r = Q.score({ Q1: ['ns'], Q2: 'ns', Q3: 'ns', Q4: 'ns', Q7: ['d'] });
  assert.strictEqual(r.low, true); assert.strictEqual(r.path, '/choose/result/start-here/'); assert.deepStrictEqual(r.notes, ['ebike']);
});
t('Casual rider, balance concern -> Hybrid (8) + City (7), step-through/trike note', () => {
  const r = Q.score({ Q1: ['a'], Q2: 'a', Q3: 'a', Q4: 'a', Q7: ['a'] });
  assert.strictEqual(types(r), 'hybrid:8 + city:7'); assert.deepStrictEqual(r.notes, ['stepTrike']);
});

console.log('Rules (5.6)');
t('Rough-trail gate removes road, endurance, hybrid, city', () => {
  const r = Q.score({ Q1: ['e', 'g'], Q2: 'd', Q4: 'b' }); /* Q1e and Q4b favor road and endurance */
  assert.ok(r.results.length > 0, 'expected a result, not the fallback');
  r.results.forEach(x => assert.ok(['hardtail', 'fullsus', 'gravel'].includes(x.type), x.type));
});
t('Paved gate removes full-suspension and notes the surface conflict', () => {
  const r = Q.score({ Q1: ['h', 'b'], Q2: 'a', Q4: 'd' });
  assert.ok(r.results.length > 0, 'expected a result, not the fallback');
  r.results.forEach(x => assert.notStrictEqual(x.type, 'fullsus')); assert.ok(r.conflicts.some(c => /surface you ride most/.test(c)));
});
t('Second result needs at least 80% of the top score', () => {
  const r = Q.score({ Q1: ['e'], Q2: 'a', Q4: 'b' }); /* road 9, endurance 7 = 78% */
  assert.strictEqual(types(r), 'road:9');
});
t('Never more than three notes', () => {
  const r = Q.score({ Q1: ['f', 'b'], Q2: 'b', Q3: 'd', Q4: 'a', Q7: ['a', 'd'] });
  assert.ok(r.notes.length <= 3); assert.deepStrictEqual(r.notes, ['ebike', 'stepTrike', 'gearing']);
});
t('Hardtail value note on every full-suspension top result, and only then', () => {
  const r = Q.score({ Q1: ['h'], Q2: 'd', Q4: 'd' });
  assert.strictEqual(r.results[0].type, 'fullsus'); assert.ok(r.notes.includes('hardtailValue'));
  const second = Q.score({ Q1: ['g', 'h'], Q2: 'd', Q4: 'd' }); /* hardtail first, full-suspension second */
  assert.strictEqual(types(second), 'hardtail:10 + fullsus:9'); assert.ok(!second.notes.includes('hardtailValue'));
});
t('Each shown type has one or two reasons', () => {
  const r = Q.score({ Q1: ['b', 'e'], Q2: 'a', Q3: 'c', Q4: 'b' });
  r.results.forEach(x => assert.ok(x.reasons.length >= 1 && x.reasons.length <= 2));
});
t('Result path carries only the bike type (no Q7 answers)', () => {
  const r = Q.score({ Q1: ['a'], Q2: 'a', Q3: 'a', Q4: 'a', Q7: ['b', 'c'] });
  assert.ok(/^\/choose\/result\/[a-z-]+\/$/.test(r.path));
});
t('Five questions: Q1 to Q4 and Q7; no Q5, Q6, used-bike note or position conflict', () => {
  assert.deepStrictEqual(Q.QUESTIONS.map(q => q.id), ['Q1', 'Q2', 'Q3', 'Q4', 'Q7']);
  assert.ok(!Object.keys(Q.M).some(k => /^Q[56]/.test(k))); assert.ok(!('used' in Q.NOTE));
  assert.ok(/costs less than a full-suspension bike/.test(Q.NOTE.hardtailValue.text)); assert.strictEqual(Q.NOTE.hardtailValue.link, '/bikes/mountain/');
});
t('QUIZ-05: Hybrid and City climb links open Plan a Climb with their Hybrid presets', () => {
  for (const [type, id, sel] of [['hybrid', 'hybrid-1x10-40-cues', [40, 34]], ['city', 'hybrid-1x9-40-lg300-1146', [40, 36]]]) {
    const u = new URL(Q.climbLink(type), 'https://site.test'), st = JSON.parse(u.searchParams.get('state'));
    assert.strictEqual(u.hash, '#/climb'); assert.strictEqual(st.screen, 'climb');
    assert.strictEqual(st.active.data.sourceId, id); assert.deepStrictEqual(st.active.selectedTeeth, sel);
  }
});
t('QUIZ-05: hilly answers link the gearing note to Plan a Climb with the top type\'s setup', () => {
  const r = Q.score({ Q1: ['g'], Q2: 'd', Q3: 'c', Q4: 'd' }); /* hardtail, frequent climbs */
  const u = new URL(r.noteLinks.gearing, 'https://site.test');
  assert.strictEqual(u.pathname, '/calculator/'); assert.strictEqual(u.hash, '#/climb');
  const st = JSON.parse(u.searchParams.get('state'));
  assert.strictEqual(st.screen, 'climb'); assert.strictEqual(st.active.data.sourceId, 'mtb-1x12-32-1051');
  assert.ok(!/\/gears\//.test(r.noteLinks.gearing));
  const flat = Q.score({ Q1: ['g'], Q2: 'd', Q3: 'a', Q4: 'd' });
  assert.ok(!flat.notes.includes('gearing')); assert.deepStrictEqual(flat.noteLinks, {});
});
t('Matrix matches spec table (spot checks)', () => {
  assert.deepStrictEqual(Q.M.Q2d, { fullsus: 3, hardtail: 3 }); assert.deepStrictEqual(Q.M.Q7b, { hybrid: 2, city: 2, endurance: 1 });
});

console.log(`\nPassed: ${pass}  Failed: ${fail}`);
process.exit(fail ? 1 : 0);
