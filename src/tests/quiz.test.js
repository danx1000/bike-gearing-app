/* Bike Finder acceptance tests: site spec v4, Section 5.8 personas plus rule checks.
   Run: node tests/quiz.test.js   (no dependencies) */
const assert = require('assert');
const Q = require('../../public/assets/js/quiz-engine.js');
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log('  ok  ' + name); } catch (e) { fail++; console.log('  FAIL ' + name + '\n       ' + e.message); } }
const types = r => r.results.map(x => x.type + ':' + x.score).join(' + ');

console.log('Personas (5.8)');
t('Daily commuter -> City (13) only', () => {
  const r = Q.score({ Q1: ['c', 'd'], Q2: 'a', Q3: 'b', Q4: 'a', Q5: 'a', Q6: 'b2' });
  assert.strictEqual(types(r), 'city:13'); assert.strictEqual(r.path, '/choose/result/city/');
});
t('Fitness road rider -> Road (14) + Endurance (12), gearing note', () => {
  const r = Q.score({ Q1: ['b', 'e'], Q2: 'a', Q3: 'c', Q4: 'b', Q5: 'c', Q6: 'b4' });
  assert.strictEqual(types(r), 'road:14 + endurance:12'); assert.deepStrictEqual(r.notes, ['gearing']);
});
t('Mixed-surface explorer -> Gravel (14), notes gearing, touring, cyclocross', () => {
  const r = Q.score({ Q1: ['b', 'f'], Q2: 'b', Q3: 'd', Q4: 'c', Q5: 'b', Q6: 'b3' });
  assert.strictEqual(types(r), 'gravel:14'); assert.deepStrictEqual(r.notes, ['gearing', 'touring', 'cyclocross']);
});
t('Trail beginner -> Hardtail (11), gearing note', () => {
  const r = Q.score({ Q1: ['g'], Q2: 'd', Q3: 'c', Q4: 'd', Q5: 'b', Q6: 'b2' });
  assert.strictEqual(types(r), 'hardtail:11'); assert.deepStrictEqual(r.notes, ['gearing']);
});
t('Conflicting answers -> Full-suspension (6) + Hardtail (5), position conflict note', () => {
  const r = Q.score({ Q1: ['h'], Q2: 'd', Q3: 'ns', Q4: 'b', Q5: 'c', Q6: 'ns' });
  assert.strictEqual(types(r), 'fullsus:6 + hardtail:5'); assert.strictEqual(r.conflicts.length, 1);
  assert.ok(/more upright/.test(r.conflicts[0]));
});
t('Unsure beginner -> low-information fallback + e-bike note', () => {
  const r = Q.score({ Q1: ['ns'], Q2: 'ns', Q3: 'ns', Q4: 'ns', Q5: 'ns', Q6: 'ns', Q7: ['d'] });
  assert.strictEqual(r.low, true); assert.strictEqual(r.path, '/choose/result/start-here/'); assert.deepStrictEqual(r.notes, ['ebike']);
});
t('Casual rider, balance concern -> Hybrid (10) + City (10), step-through/trike note', () => {
  const r = Q.score({ Q1: ['a'], Q2: 'a', Q3: 'a', Q4: 'a', Q5: 'a', Q6: 'b2', Q7: ['a'] });
  assert.strictEqual(types(r), 'hybrid:10 + city:10'); assert.deepStrictEqual(r.notes, ['stepTrike']);
});

console.log('Rules (5.6)');
t('Rough-trail gate removes road, endurance, hybrid, city', () => {
  const r = Q.score({ Q1: ['a', 'e'], Q2: 'd', Q4: 'b', Q5: 'c' });
  r.results.forEach(x => assert.ok(['hardtail', 'fullsus', 'gravel'].includes(x.type), x.type));
});
t('Paved gate removes full-suspension and notes the surface conflict', () => {
  const r = Q.score({ Q1: ['h'], Q2: 'a', Q4: 'd', Q5: 'b' });
  r.results.forEach(x => assert.notStrictEqual(x.type, 'fullsus')); assert.ok(r.conflicts.some(c => /surface you ride most/.test(c)));
});
t('Second result needs at least 80% of the top score', () => {
  const r = Q.score({ Q1: ['c', 'd'], Q2: 'a', Q3: 'b', Q4: 'a', Q5: 'a' }); /* hybrid 10 of 13 = 77% */
  assert.strictEqual(r.results.length, 1);
});
t('Never more than three notes', () => {
  const r = Q.score({ Q1: ['f', 'b'], Q2: 'b', Q3: 'd', Q4: 'a', Q5: 'b', Q6: 'b1', Q7: ['a', 'd'] });
  assert.ok(r.notes.length <= 3); assert.deepStrictEqual(r.notes, ['used', 'ebike', 'stepTrike']);
});
t('Hardtail value note when full-suspension tops a low budget', () => {
  const r = Q.score({ Q1: ['h'], Q2: 'd', Q4: 'd', Q5: 'ns', Q6: 'b2' });
  assert.strictEqual(r.results[0].type, 'fullsus'); assert.ok(r.notes.includes('hardtailValue'));
});
t('Each shown type has one or two reasons', () => {
  const r = Q.score({ Q1: ['b', 'e'], Q2: 'a', Q3: 'c', Q4: 'b', Q5: 'c' });
  r.results.forEach(x => assert.ok(x.reasons.length >= 1 && x.reasons.length <= 2));
});
t('Result path carries only the bike type (no Q7 answers)', () => {
  const r = Q.score({ Q1: ['a'], Q2: 'a', Q3: 'a', Q4: 'a', Q5: 'a', Q7: ['b', 'c'] });
  assert.ok(/^\/choose\/result\/[a-z-]+\/$/.test(r.path));
});
t('Matrix matches spec table (spot checks)', () => {
  assert.deepStrictEqual(Q.M.Q2d, { fullsus: 3, hardtail: 3 }); assert.deepStrictEqual(Q.M.Q7b, { hybrid: 2, city: 2, endurance: 1 });
});

console.log(`\nPassed: ${pass}  Failed: ${fail}`);
process.exit(fail ? 1 : 0);
