/* Problem engine: turns a recipe into problems. Knows nothing about game modes or the page. */
(function (root) {
  'use strict';
  const MG = (root.MG = root.MG || {});

  const SIGN = { add: '+', sub: '−', mul: '×', div: '÷' };
  const OPS = ['add', 'sub', 'mul', 'div'];
  const MAX_ANSWER = 999999;

  const DEFAULT_RECIPE = {
    ops: ['add'],
    maxAnswer: 10, // + and −: no number in the problem goes above this
    maxFactor: 10, // × and ÷
    allowZero: true,
    missing: false, // sometimes show 3 + ? = 8
    focusTable: null, // × and ÷: practice one table
    focusSum: null, // + and −: practice one number family
    timer: 'relaxed', // off | relaxed | fast
  };
  // Grade presets may also set: minAnswer, tables [2,5,10], mulA/mulB and divB/divQ ranges [lo,hi], choices.
  // Time, money and fraction levels set topic and kind instead; see topics.js.

  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const int = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
  const pick = (rng, list) => list[Math.floor(rng() * list.length)];
  function shuffle(rng, list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  function whole(v, fallback, lo, hi) {
    const n = Math.round(Number(v));
    return v !== null && v !== '' && Number.isFinite(n) ? clamp(n, lo, hi) : fallback;
  }

  /** Fill in defaults and clamp anything out of range, so generators can trust the recipe. */
  function cleanRecipe(input) {
    const r = Object.assign({}, DEFAULT_RECIPE, input);
    r.ops = OPS.filter((op) => (r.ops || []).includes(op));
    if (!r.ops.length) r.ops = ['add'];
    r.allowZero = r.allowZero !== false;
    r.missing = !!r.missing;
    r.maxAnswer = whole(r.maxAnswer, 10, r.allowZero ? 1 : 2, MAX_ANSWER);
    r.maxFactor = whole(r.maxFactor, 10, 2, 12);
    r.focusTable = whole(r.focusTable, null, 1, 12);
    r.focusSum = whole(r.focusSum, null, r.allowZero ? 1 : 2, r.maxAnswer);
    if (!['off', 'relaxed', 'fast'].includes(r.timer)) r.timer = 'relaxed';
    return r;
  }

  function make(op, a, b, hideB) {
    const c = op === 'add' ? a + b : op === 'sub' ? a - b : op === 'mul' ? a * b : a / b;
    const s = SIGN[op];
    const p = { op, a, b, c, missing: !!hideB, answer: hideB ? b : c };
    p.text = hideB ? `${fmt(a)} ${s} ? = ${fmt(c)}` : `${fmt(a)} ${s} ${fmt(b)}`;
    p.full = `${fmt(a)} ${s} ${fmt(b)} = ${fmt(c)}`;
    p.key = factKey(op, a, b);
    p.par = par(p);
    return p;
  }

  /** Facts the fact map tracks. 3+5 and 5+3 are one fact; multi-digit problems are not facts. */
  function factKey(op, a, b) {
    if (op === 'add') return a <= 10 && b <= 10 ? `add:${Math.min(a, b)}:${Math.max(a, b)}` : null;
    if (op === 'sub') return b <= 10 && a - b <= 10 ? `sub:${a}:${b}` : null;
    if (op === 'mul') return a <= 12 && b <= 12 ? `mul:${Math.min(a, b)}:${Math.max(a, b)}` : null;
    return b <= 12 && a / b <= 12 ? `div:${a}:${b}` : null;
  }

  /** Seconds a fluent kid needs. Facts are 5 s (the 3–5 s fluency guideline); bigger work gets longer. */
  function par(p) {
    if (p.key) return 5;
    const size = Math.max(p.a, p.b, p.c);
    if (p.op === 'add' || p.op === 'sub') return size <= 20 ? 5 : size <= 100 ? 10 : size <= 1000 ? 18 : 30;
    if (p.op === 'mul') return Math.min(p.a, p.b) >= 10 ? 40 : 15;
    return 18;
  }

  /** bias: 'easy' stays in the low half of the recipe, 'hard' in the upper part. Neither leaves the recipe. */
  function span(lo, hi, bias) {
    if (bias === 'easy') return [lo, Math.max(lo, Math.ceil((lo + hi) / 2))];
    if (bias === 'hard') return [Math.max(lo, Math.ceil(lo + (hi - lo) * 0.6)), hi];
    return [lo, hi];
  }

  function generate(recipe, rng, bias) {
    if (recipe.topic) return MG.topics.generate(recipe, rng); // time, money and fractions
    const r = recipe;
    const op = pick(rng, r.ops);
    const z = r.allowZero ? 0 : 1;
    const range = (pair) => int(rng, ...span(pair[0], pair[1], bias));
    let a, b;

    if (op === 'add' || op === 'sub') {
      // Pick the total first so answers are evenly spread, then split it.
      const total = r.focusSum || range([Math.max(r.minAnswer || 1, z ? 2 : 1), r.maxAnswer]);
      const x = int(rng, z, total - z);
      [a, b] = op === 'add' ? [x, total - x] : [total, x];
    } else {
      const tables = r.focusTable ? [r.focusTable] : r.tables;
      if (op === 'mul') {
        if (r.mulA && !r.focusTable) [a, b] = [range(r.mulA), range(r.mulB)];
        else {
          a = tables ? pick(rng, tables) : range([z, r.maxFactor]);
          b = range([z, r.maxFactor]);
          if (rng() < 0.5) [a, b] = [b, a];
        }
      } else {
        const useBig = r.divB && !r.focusTable;
        b = useBig ? range(r.divB) : tables ? pick(rng, tables) : range([1, r.maxFactor]);
        a = b * (useBig ? range(r.divQ) : range([z, r.maxFactor]));
      }
    }
    // 0 × ? = 0 and 0 ÷ ? = 0 have many right answers, so those are never shown with a gap.
    const canHide = !((op === 'mul' || op === 'div') && a === 0);
    // A number family always hides a part: "3 + 7" would have the same answer every time.
    const hide = op === 'add' && r.focusSum ? true : r.missing && rng() < 0.4;
    return make(op, a, b, canHide && hide);
  }

  /** Wrong answers close enough that guessing doesn't pay: off by a little, or the wrong operation. */
  function choices(p, count, rng) {
    if (p.topic) return MG.topics.choices(p, count, rng);
    const n = p.answer;
    const near = [n + 1, n - 1];
    const tricky = [];
    if (!p.missing) {
      if (p.op === 'add') tricky.push(Math.abs(p.a - p.b));
      if (p.op === 'sub') tricky.push(p.a + p.b);
      if (p.op === 'mul') tricky.push(p.a * (p.b + 1), p.a * (p.b - 1), (p.a + 1) * p.b, (p.a - 1) * p.b, p.a + p.b);
      if (p.op === 'div') tricky.push(n + 2, n - 2, p.b);
    } else tricky.push(p.c, p.a);
    if (n >= 20) tricky.push(n + 10, n - 10);
    if (n >= 200) tricky.push(n + 100, n - 100);
    const out = [n];
    const take = (list, limit) => {
      for (const v of list) {
        if (out.length >= limit) return;
        if (v >= 0 && !out.includes(v)) out.push(v);
      }
    };
    take(shuffle(rng, near), Math.min(count, 2));
    // Times-table slips land on a neighboring fact (56 or 72 for 63), so × leans on those.
    take(shuffle(rng, tricky), Math.min(count, p.op === 'mul' && !p.missing ? 5 : 3));
    take(shuffle(rng, near.concat(tricky, [n + 2, n - 2])), count);
    for (let d = 3; out.length < count; d++) take([n + d, n - d], count);
    return shuffle(rng, out);
  }

  /** How many answers to show at once: 3 for little kids, up to 6. */
  function choiceCount(recipe) {
    if (recipe.choices) return recipe.choices;
    const addsOnly = !recipe.ops.some((o) => o === 'mul' || o === 'div');
    if (!addsOnly) return 6;
    return recipe.maxAnswer <= 5 ? 3 : recipe.maxAnswer <= 10 ? 4 : recipe.maxAnswer <= 20 ? 5 : 6;
  }

  /** A stream of problems for one round: no back-to-back repeats, missed ones return, difficulty nudges. */
  class ProblemStream {
    constructor(recipe, rng) {
      this.recipe = cleanRecipe(recipe);
      this.rng = rng || Math.random;
      this.turn = 0;
      this.last = null;
      this.comeback = []; // { due, problem }
      this.missRun = 0;
      this.hitRun = 0;
      this.easyLeft = 0;
    }

    next() {
      this.turn++;
      const due = this.comeback.findIndex((m) => m.due <= this.turn && m.problem.text !== this.last);
      let p;
      if (due >= 0) {
        p = Object.assign({}, this.comeback.splice(due, 1)[0].problem, { comeback: true });
      } else {
        let bias = null;
        if (this.easyLeft > 0) {
          this.easyLeft--;
          bias = 'easy';
        } else if (this.hitRun >= 8 && this.rng() < 0.4) bias = 'hard';
        for (let i = 0; i < 30; i++) {
          p = generate(this.recipe, this.rng, i < 15 ? bias : null);
          if (p.text !== this.last) break;
        }
      }
      this.last = p.text;
      return p;
    }

    /** Tell the stream how a problem went. */
    report(p, ok) {
      if (ok) {
        this.hitRun++;
        this.missRun = 0;
        return;
      }
      this.hitRun = 0;
      this.missRun++;
      if (!this.comeback.some((m) => m.problem.text === p.text)) {
        this.comeback.push({ due: this.turn + int(this.rng, 3, 5), problem: p.topic ? Object.assign({}, p, { comeback: false }) : make(p.op, p.a, p.b, p.missing) });
      }
      if (this.missRun >= 3) {
        this.easyLeft = 5;
        this.missRun = 0;
      }
    }
  }

  MG.engine = {
    OPS, SIGN, DEFAULT_RECIPE, MAX_ANSWER, ProblemStream,
    cleanRecipe, generate, make, factKey, choices, choiceCount, fmt, shuffle, pick, int, clamp,
  };
  if (typeof module !== 'undefined') module.exports = MG;
})(typeof globalThis !== 'undefined' ? globalThis : this);
