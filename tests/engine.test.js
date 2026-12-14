// Run with: node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const MG = require('../js/engine.js');
require('../js/topics.js'); require('../js/levels.js'); require('../js/store.js'); require('../js/round.js');
const { engine, levels, store, Round } = MG;

function seeded(seed) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const many = (recipe, n = 3000) => {
  const rng = seeded(7), r = engine.cleanRecipe(recipe);
  return Array.from({ length: n }, (_, i) => engine.generate(r, rng, [null, 'easy', 'hard'][i % 3]));
};

test('max answer 10 never shows a number above 10, and every total turns up', () => {
  const ps = many({ ops: ['add', 'sub'], maxAnswer: 10, missing: true });
  for (const p of ps) assert.ok(Math.max(p.a, p.b, p.c) <= 10 && Math.min(p.a, p.b, p.c) >= 0, p.full);
  assert.equal(new Set(ps.filter((p) => p.op === 'add').map((p) => p.c)).size, 10);
});
test('addition answers are evenly spread', () => {
  const rng = seeded(3), r = engine.cleanRecipe({}), n = Array(11).fill(0);
  for (let i = 0; i < 10000; i++) n[engine.generate(r, rng).c]++;
  for (let v = 1; v <= 10; v++) assert.ok(n[v] > 850 && n[v] < 1150, `${v}: ${n[v]}`);
});
test('division is a whole-number reversed times fact with no zero divisor', () => {
  for (const p of many({ ops: ['div'], maxFactor: 12, missing: true })) {
    assert.ok(p.b > 0 && Number.isInteger(p.c) && p.c <= 12 && p.b <= 12, p.full);
    if (p.missing) assert.ok(p.a > 0);
  }
});
test('no zeros when zero is off', () => {
  for (const p of many({ ops: engine.OPS, allowZero: false, maxAnswer: 2, maxFactor: 2 }))
    assert.ok(p.a > 0 && p.b > 0 && p.c > 0, p.full);
});
test('focus table and number family', () => {
  for (const p of many({ ops: ['mul'], focusTable: 7 })) assert.ok(p.a === 7 || p.b === 7);
  for (const p of many({ ops: ['add'], focusSum: 10 })) assert.ok(p.c === 10 && p.missing);
});
test('every answer is the only right one for its text', () => {
  for (const p of many({ ops: engine.OPS, missing: true }))
    if (p.missing) assert.equal({ add: p.a + p.answer, sub: p.a - p.answer, mul: p.a * p.answer, div: p.a / p.answer }[p.op], p.c);
});
test('bad recipes are cleaned', () => {
  const r = engine.cleanRecipe({ ops: ['nope'], maxAnswer: 'abc', maxFactor: 999, timer: 'x', focusTable: '' });
  assert.deepEqual([r.ops, r.maxAnswer, r.maxFactor, r.timer, r.focusTable], [['add'], 10, 12, 'relaxed', null]);
  assert.equal(engine.cleanRecipe({ maxAnswer: 1e12 }).maxAnswer, 999999);
});
test('choices are distinct, non-negative and include the answer', () => {
  const rng = seeded(1);
  for (const g of levels.GRADES) for (const l of g.levels) for (const p of many(l.recipe, 300)) for (const n of [3, 4, 6]) {
    const c = engine.choices(p, n, rng);
    assert.equal(new Set(c).size, n);
    assert.ok(c.includes(p.answer) && c.every((v) => v >= 0 && Number.isInteger(v)), p.full + c);
  }
});
test('grade levels stay in range', () => {
  const max = (id) => Math.max(...many(levels.level(id).recipe).flatMap((p) => [p.a, p.b, p.c]));
  assert.equal(max('K-1'), 5); assert.equal(max('1-4'), 20); assert.equal(max('3-4'), 100); assert.equal(max('3-5'), 1000);
  assert.ok(max('4-4') <= 999999);
});
test('stream: no back-to-back repeats, misses return in 3–5 turns, three misses ease off', () => {
  const s = new engine.ProblemStream({ maxAnswer: 100 }, seeded(5));
  let last = '';
  for (let i = 0; i < 500; i++) { const p = s.next(); assert.notEqual(p.text, last); last = p.text; s.report(p, i % 4 !== 0); }
  const t = new engine.ProblemStream({ maxAnswer: 100 }, seeded(9));
  const miss = t.next(); t.report(miss, false);
  let gap = 0, p; do { p = t.next(); gap++; t.report(p, true); } while (!p.comeback);
  assert.equal(p.text, miss.text); assert.ok(gap >= 3 && gap <= 6, gap);
  const u = new engine.ProblemStream({ maxAnswer: 100 }, seeded(2));
  for (let i = 0; i < 3; i++) u.report(u.next(), false);
  assert.equal(u.easyLeft, 5);
});
test('a recipe with one possible problem does not hang', () => {
  const s = new engine.ProblemStream({ maxAnswer: 2, allowZero: false }, seeded(1));
  for (let i = 0; i < 10; i++) assert.equal(s.next().full, '1 + 1 = 2');
});
test('mastery: once when typed, three quick in a row when choosing, lost on a miss', () => {
  const p = store.newProfile('a', 0, 'K');
  store.recordFact(p, 'add:1:2', true, { style: 'type', fast: false });
  assert.equal(store.factState(p, 'add:1:2'), 'mastered');
  store.recordFact(p, 'add:1:2', false, { style: 'type' });
  assert.equal(store.factState(p, 'add:1:2'), 'practicing');
  const c = (fast) => store.recordFact(p, 'add:2:2', true, { style: 'choice', fast });
  c(true); c(true); c(false); c(true); c(true);
  assert.equal(store.factState(p, 'add:2:2'), 'practicing');
  c(true);
  assert.equal(store.factState(p, 'add:2:2'), 'mastered');
});
function play(accuracy, secs) {
  let t = 0; const r = new Round({ recipe: {}, mode: { style: 'choice', travel: 0 }, profile: store.newProfile('a', 0, 'K'), clock: () => t, rng: seeded(4) });
  let p, i = 0; while ((p = r.next())) { t += secs; r.answer(p, Math.floor((i + 1) * accuracy + 1e-9) > Math.floor(i * accuracy + 1e-9)); i++; }
  return r.result();
}
test('stars: accuracy plus speed; 70% at an easy pace passes', () => {
  assert.equal(play(1, 3).stars, 3); assert.equal(play(1, 8).stars, 2);
  assert.equal(play(1, 14.5).passed, true);
  const slow = play(1, 16); assert.equal(slow.stars, 1); assert.equal(slow.passed, false);
  assert.equal(play(0.75, 8).passed, true); assert.equal(play(0.6, 8).passed, false);
});
test('levels unlock in order', () => {
  const p = store.newProfile('a', 0, 'K'), [l1, l2] = levels.grade('K').levels;
  assert.ok(store.isUnlocked(p, l1) && !store.isUnlocked(p, l2));
  store.saveResult(p, l1.id, 'x', { stars: 2, passed: true, score: 5 });
  assert.ok(store.isUnlocked(p, l2));
});

// ---- Time, money and fractions ----
const { topics } = MG;
const topicLevels = levels.TOPICS.flatMap((t) => t.levels);
test('topic problems: distinct legal choices, one right answer, a varied supply', () => {
  const rng = seeded(11);
  for (const l of topicLevels) {
    const ps = many(l.recipe, 1500);
    assert.ok(new Set(ps.map((p) => p.text)).size >= 17, l.name);
    for (const p of ps) {
      assert.ok(Number.isInteger(p.answer) && p.par > 0 && Number.isFinite(p.hard) && !/undefined|NaN/.test(p.text + p.full), p.full);
      const c = engine.choices(p, 4, rng);
      assert.equal(c.length, 4, `${p.full}: ${c}`);
      assert.equal(new Set(c.map((v) => topics.show(p, v))).size, 4);
      assert.equal(c.filter((v) => topics.isRight(p, v)).length, 1, `${p.full}: ${c.map((v) => topics.show(p, v))}`);
    }
  }
});
test('time, money and fraction answers are right', () => {
  const mins = (t) => { const [h, m] = t.split(':').map(Number); return (h % 12) * 60 + m; };
  for (const p of many({ topic: 'time', kind: 'later' })) { const [t, g] = p.text.split(' + '); assert.equal((mins(t) + parseInt(g, 10)) % 720, p.answer); }
  for (const p of many({ topic: 'time', kind: 'between' })) { const [a, b] = p.text.split(' to ').map(mins); assert.equal((b - a + 720) % 720, p.answer); }
  for (const p of many({ topic: 'money', kind: 'change' })) { const [a, b] = p.text.split(' − ').map((x) => Math.round(Number(x.slice(1)) * 100)); assert.equal(a - b, p.answer); }
  for (const kind of ['oneKind', 'coins', 'cash']) for (const p of many({ topic: 'money', kind })) assert.equal(p.sight.coins.reduce((a, b) => a + b), p.answer);
  for (const mixed of [false, true]) for (const p of many({ topic: 'fractions', kind: 'sum', mixed })) {
    const [x, s, y] = p.text.split(' '), n = (f) => f.split('/')[0] / f.split('/')[1];
    assert.ok(Math.abs((s === '+' ? n(x) + n(y) : n(x) - n(y)) - topics.worth(p)) < 1e-9, p.full);
  }
  for (const p of many({ topic: 'fractions', kind: 'equal' })) assert.ok(topics.same(...p.parts), p.full);
  for (const p of many({ topic: 'fractions', kind: 'biggest' })) assert.ok(p.wrongs.every((w) => topics.size(w) < topics.worth(p)), p.text);
});
test('what typed digits mean', () => {
  const v = (kind, topic, t) => topics.entry({ topic, kind }).value(t);
  assert.deepEqual(['345', '1230', '3', '12', '399', '1300', '0'].map((t) => v('read', 'time', t)), [225, 30, 180, 0, null, null, null]);
  assert.deepEqual(['3/4', '3', '3/', '3/0'].map((t) => v('name', 'fractions', t)), [304, null, null, null]);
  assert.equal(topics.entry({ topic: 'money', kind: 'coins' }).show('125'), '$1.25');
  assert.ok(topics.isRight({ unit: 'frac', answer: 204 }, 102));
});
test('missed topic problems come back', () => {
  const s = new engine.ProblemStream({ topic: 'time', kind: 'read', step: 5 }, seeded(3)), miss = s.next();
  s.report(miss, false);
  const seen = Array.from({ length: 6 }, () => s.next());
  assert.ok(seen.some((p) => p.comeback && p.text === miss.text));
});
