/*
 * Time, money and fraction problems. Like engine.js, this knows nothing about game modes or the page.
 *
 * Every answer is one whole number, so the modes can compare answers without caring what they mean. `unit` says how:
 *   clock: minutes after 12:00     min: minutes      cents: cents      frac: top × 100 + bottom
 * `sight` describes a picture that is the question; js/art.js draws it.
 */
(function (root) {
  'use strict';
  const MG = (root.MG = root.MG || {});
  const { int, pick, shuffle, fmt } = MG.engine;
  const HALF_DAY = 720;

  // ---- Fractions as one number ----
  const frac = (top, bottom) => top * 100 + bottom;
  const top = (v) => Math.floor(v / 100), bottom = (v) => v % 100;
  const size = (v) => top(v) / bottom(v);
  const same = (a, b) => top(a) * bottom(b) === top(b) * bottom(a);
  const fracText = (v) => `${top(v)}/${bottom(v)}`;

  const wrap = (t) => ((t % HALF_DAY) + HALF_DAY) % HALF_DAY;
  const clockText = (t) => `${Math.floor(wrap(t) / 60) || 12}:${String(wrap(t) % 60).padStart(2, '0')}`;
  const dollars = (c) => `$${fmt(Math.floor(c / 100))}.${String(c % 100).padStart(2, '0')}`;
  const moneyText = (c) => (c < 100 ? `${c}¢` : dollars(c));

  const SHOW = { clock: clockText, min: (v) => `${v} min`, cents: moneyText, frac: fracText };
  const MONEY = { 1: ['penny', 'pennies'], 5: ['nickel', 'nickels'], 10: ['dime', 'dimes'], 25: ['quarter', 'quarters'], 100: ['$1 bill', '$1 bills'], 500: ['$5 bill', '$5 bills'] };

  // ---- Problems ----
  const problem = (p) => Object.assign({ key: null, missing: false, full: `${p.text} = ${SHOW[p.unit] ? SHOW[p.unit](p.answer) : p.answer}` }, p);
  function coinProblem(list, par) {
    const coins = list.slice().sort((a, b) => b - a), answer = coins.reduce((a, b) => a + b, 0);
    const kinds = [...new Set(coins)].map((v) => [v, coins.filter((c) => c === v).length]);
    const count = (swap) => coins.reduce((s, c) => s + (swap[c] || c), 0);
    return problem({
      text: kinds.map(([v, n]) => `${n} ${MONEY[v][n > 1 ? 1 : 0]}`).join(' + '), answer, unit: 'cents', par, hard: coins.length * 10 + kinds.length * 5 + answer / 1000,
      sight: { kind: 'money', coins },
      // Mixing up nickels and dimes, or counting coins instead of cents.
      wrongs: [count({ 5: 10, 10: 5 }), count({ 5: 10 }), count({ 10: 5 }), count({ 25: 10 }), answer < 100 ? coins.length : answer + 100, answer + 10, answer - 10, answer + 5, answer - 5, answer + 1, answer - 1, answer + 25, answer + 20, answer + 15],
    });
  }

  const KINDS = {
    // Time
    read(r, rng) {
      const t = int(rng, 0, HALF_DAY / r.step - 1) * r.step, h = Math.floor(t / 60), m = t % 60;
      return problem({
        text: `Clock at ${clockText(t)}`, full: `The clock says ${clockText(t)}`, answer: t, unit: 'clock', par: r.step >= 30 ? 5 : r.step >= 5 ? 8 : 12, hard: m,
        sight: { kind: 'clock', t },
        // Hands swapped, the next hour, or the big hand's number read as minutes.
        wrongs: [Math.floor(m / 5) * 60 + h * 5, t + 60, t - 60, h * 60 + Math.floor(m / 5), t + r.step, t - r.step, t + 30, t + r.step * 2, t - r.step * 2, t + 120, t - 120],
      });
    },
    between(r, rng) {
      const gap = int(rng, 1, 11) * 5, t = int(rng, 0, 143) * 5;
      return problem({
        text: `${clockText(t)} to ${clockText(t + gap)}`, ask: `${clockText(t)} to ${clockText(t + gap)}: how long?`, answer: gap, unit: 'min', par: 12, hard: gap + ((t % 60) + gap > 60 ? 60 : 0),
        wrongs: [60 - gap, gap + 5, gap - 5, gap + 10, gap - 10, gap + 15, gap + 20, gap + 25],
      });
    },
    later(r, rng) {
      const gap = int(rng, 1, 11) * 5, t = int(rng, 0, 143) * 5, end = wrap(t + gap);
      return problem({
        text: `${clockText(t)} + ${gap} min`, answer: end, unit: 'clock', par: 14, hard: gap + ((t % 60) + gap >= 60 ? 60 : 0),
        wrongs: [end - 60, end + 60, end + 5, end - 5, end + 10, end - 10, end + 30, end + 15, end - 15], // the hour not moved on, or miscounted fives
      });
    },
    // Money
    oneKind(r, rng) {
      const coin = pick(rng, [1, 5, 10, 25]), n = int(rng, 1, coin === 25 ? 4 : 5);
      return coinProblem(Array(n).fill(coin), 4 + n * 0.6);
    },
    coins(r, rng) {
      for (;;) {
        const list = Array.from({ length: int(rng, 2, 5) }, () => pick(rng, [1, 5, 10, 25]));
        if (new Set(list).size > 1 && list.reduce((a, b) => a + b, 0) <= 100) return coinProblem(list, 5 + list.length * 1.5);
      }
    },
    cash(r, rng) {
      const bills = rng() < 0.3 ? [500].concat(Array(int(rng, 0, 2)).fill(100)) : Array(int(rng, 1, 3)).fill(100);
      const list = bills.concat(Array.from({ length: int(rng, 1, 4) }, () => pick(rng, [1, 5, 10, 25])));
      return coinProblem(list, 7 + list.length * 1.5);
    },
    change(r, rng) {
      const paid = pick(rng, [100, 500, 500, 1000]), step = paid === 100 ? 5 : 25;
      const left = int(rng, 1, Math.min(paid, 700) / step - 1) * step, cost = paid - left;
      return problem({
        text: `${dollars(paid)} − ${dollars(cost)}`, ask: `Pay ${dollars(paid)} for ${dollars(cost)}: change?`, answer: left, unit: 'cents', par: paid === 100 ? 12 : 18, hard: paid + (cost % 100 ? 50 : 0),
        wrongs: [left + 100, left - 100, left + 10, left - 10, left + 50, left - 50, cost, left + 25, left - 25, left + 5, left - 5, left + 200],
      });
    },
    // Fractions
    name(r, rng) {
      const b = pick(rng, [2, 3, 4, 4, 6, 8]), a = int(rng, 1, b - 1);
      return problem({
        text: `${a} of ${b} parts`, answer: frac(a, b), unit: 'frac', par: 6, hard: b,
        sight: { kind: 'parts', top: a, bottom: b, bar: rng() < 0.5 },
        // The white parts, or colored parts over white parts.
        wrongs: [frac(b - a, b), frac(a, b - a), frac(a, b + 1), frac(a + 1, b), frac(a - 1, b), frac(1, b), frac(a, b + 2), frac(b - 1, b), frac(1, b + 1), frac(2, b + 3), frac(3, b + 4), frac(1, b + 5)],
      });
    },
    biggest(r, rng) {
      const way = int(rng, 0, 2), b = pick(rng, [5, 6, 8, 10]), a = pick(rng, [1, 2, 3]);
      const pool = way === 0 ? Array.from({ length: b - 1 }, (_, i) => frac(i + 1, b)) // same bottoms
        : way === 1 ? [2, 3, 4, 5, 6, 8, 10].filter((d) => d > a).map((d) => frac(a, d)) // same tops
          : [frac(1, 2), frac(1, 3), frac(2, 3), frac(1, 4), frac(3, 4), frac(1, 6), frac(5, 6), frac(1, 8), frac(3, 8), frac(5, 8), frac(7, 8)];
      const four = shuffle(rng, pool).slice(0, 4).sort((x, y) => size(y) - size(x));
      return problem({
        text: `Biggest of ${four.map(fracText).sort().join(', ')}`, ask: 'Which is the biggest?', full: `${fracText(four[0])} is the biggest`, card: fracText(four[0]),
        answer: four[0], unit: 'frac', par: 9, hard: way, wrongs: four.slice(1), options: four,
      });
    },
    equal(r, rng) {
      const [a, b] = pick(rng, [[1, 2], [1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [1, 6]]);
      const k = int(rng, 2, Math.floor(12 / b)), n = a * k, d = b * k;
      return problem({
        text: `${a}/${b} = ?/${d}`, full: `${a}/${b} = ${n}/${d}`, answer: n, missing: true, par: 10, hard: d + a, goal: frac(n, d), parts: [frac(a, b), frac(n, d)],
        wrongs: [a + d - b, a, d, b, n + 1, n - 1, k, n + 2, n - 2, n + 3, n + 4, n + 5], // adding the same amount instead of multiplying
      });
    },
    sum(r, rng) {
      for (;;) {
        let x, y;
        const plus = rng() < 0.5;
        if (r.mixed) {
          const [b, d] = pick(rng, [[2, 4], [2, 6], [2, 8], [3, 6], [4, 8], [2, 10], [5, 10], [3, 12], [4, 12], [2, 3], [3, 4]]);
          x = frac(int(rng, 1, b - 1), b); y = frac(int(rng, 1, d - 1), d);
          if (size(y) > size(x)) [x, y] = [y, x];
        } else {
          const d = pick(rng, [3, 4, 5, 6, 8, 10, 12]);
          x = frac(int(rng, 1, d - 1), d); y = frac(int(rng, 1, plus ? d - 1 : top(x)), d);
        }
        const d = [2, 3, 4, 5, 6, 8, 10, 12].find((n) => n % bottom(x) === 0 && n % bottom(y) === 0);
        const tx = (top(x) * d) / bottom(x), ty = (top(y) * d) / bottom(y), n = plus ? tx + ty : tx - ty;
        if (n < 1 || n >= d) continue; // stay between 0 and 1
        return problem({
          text: `${fracText(x)} ${plus ? '+' : '−'} ${fracText(y)}`, answer: frac(n, d), unit: 'frac', par: r.mixed ? 22 : 9, hard: d + n / 100, parts: [x, y],
          // Adding the bottoms too is the classic slip.
          wrongs: [frac(plus ? top(x) + top(y) : Math.abs(top(x) - top(y)), bottom(x) + bottom(y)), frac(n, d * 2), frac(plus ? Math.abs(tx - ty) : tx + ty, d), frac(n + 1, d), frac(n - 1, d), frac(n, d + 1), frac(n + 2, d), frac(1, d), frac(d - 1, d), frac(1, d + 1), frac(2, d + 3)],
        });
      }
    },
  };
  const UNIT = { read: 'clock', later: 'clock', between: 'min', oneKind: 'cents', coins: 'cents', cash: 'cents', change: 'cents', name: 'frac', biggest: 'frac', sum: 'frac' };
  const legal = (p, v) => (p.unit === 'frac' ? top(v) > 0 && bottom(v) > 1 && top(v) < bottom(v) : v > 0);

  /** The right answer plus wrong ones kids really pick, most tempting first in the problem's `wrongs`. */
  function choices(p, count, rng) {
    const out = [p.answer];
    const clash = (v) => out.some((o) => (p.unit === 'frac' ? same(o, v) : o === v)); // 2/4 can't stand next to 1/2
    const tidy = (v) => (p.unit === 'clock' ? wrap(v) : v);
    const take = (list, limit) => { for (const v of list.map(tidy)) if (out.length < limit && (p.unit === 'clock' || legal(p, v)) && !clash(v)) out.push(v); };
    take(shuffle(rng, p.wrongs.slice(0, 4)), Math.min(count, 3));
    take(p.wrongs, count);
    return shuffle(rng, out);
  }

  // ---- Typing: what the digits on the number pad mean ----
  const ENTRY = {
    // 345 is 3:45, and a bare 3 is 3:00. null means "that isn't an answer yet", which costs nothing.
    clock: {
      max: 4, show: (t) => (t.length > 2 ? `${t.slice(0, -2)}:${t.slice(-2)}` : t),
      value(t) {
        const h = Number(t.length > 2 ? t.slice(0, -2) : t), m = t.length > 2 ? Number(t.slice(-2)) : 0;
        return h >= 1 && h <= 12 && m < 60 ? (h % 12) * 60 + m : null;
      },
    },
    min: { max: 3, show: (t) => `${t} min`, value: Number },
    cents: { max: 5, show: (t) => moneyText(Number(t)), value: Number },
    frac: {
      max: 5, slash: true, show: (t) => t,
      value(t) { const m = t.match(/^(\d{1,2})\/(\d{1,2})$/); return m && Number(m[2]) ? frac(Number(m[1]), Number(m[2])) : null; },
    },
    number: { max: 7, show: (t) => fmt(t), value: Number },
  };

  /** Which games can play a level. Some are built around whole numbers, and some questions can't be typed or matched. */
  function fits(recipe, mode, variant) {
    const { topic, kind } = recipe;
    if (!topic) return !mode.topic;
    if (mode.topic) return mode.topic === topic && kind !== 'between' && kind !== 'biggest';
    if (mode.numbersOnly) return false;
    if (kind === 'biggest' && mode.style === 'type') return false;
    if (variant === 'memory') return kind !== 'biggest';
    if (variant === 'higher') return topic === 'money' || (topic === 'fractions' && kind !== 'equal');
    if (variant === 'target') return topic === 'money';
    if (variant === 'pairs') return kind !== 'biggest';
    return true;
  }

  MG.topics = {
    generate: (r, rng) => Object.assign(KINDS[r.kind](r, rng), { topic: r.topic, kind: r.kind }),
    choices, fits, frac, top, bottom, size, same, clockText, moneyText, wrap, MONEY,
    entry: (recipe) => ENTRY[(recipe.topic && UNIT[recipe.kind]) || 'number'],
    show: (p, v) => (p && SHOW[p.unit] ? SHOW[p.unit](v) : fmt(v)),
    /** How big an answer really is, for comparing cards. */
    worth: (p, v = p.answer) => (p.unit === 'frac' ? size(v) : v),
    isRight: (p, v) => (p.unit === 'frac' ? bottom(v) > 0 && same(p.answer, v) : p.answer === v), // 1/2 is fine for 2/4
  };
  if (typeof module !== 'undefined') module.exports = MG;
})(typeof globalThis !== 'undefined' ? globalThis : this);
