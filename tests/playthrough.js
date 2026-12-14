/*
 * Plays every mode start to finish in the real page, using the same clicks, taps and keys a kid would.
 * Open the game, paste this file into the browser console, then run:  await playAll()
 * It uses a throwaway player that is never saved.
 */
(function () {
  const { engine, levels, store } = MG;
  const press = (key) => window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  let game = null; // set during a time, money or fraction level: its questions can be pictures, so the bots ask the game instead
  const { topics } = MG;
  const keysFor = (p, want) => {
    const a = want ? p.answer : p.unit === 'clock' ? topics.wrap(p.answer + 60) : p.unit === 'frac' ? topics.frac(p.answer % 100, 99) : p.answer + (p.unit === 'min' ? 100 : 977);
    return p.unit === 'clock' ? topics.clockText(a).replace(':', '') : p.unit === 'frac' ? `${topics.top(a)}/${topics.bottom(a)}` : String(a);
  };
  const type = (g, want) => { (game ? keysFor(g.problem, want) : String(fact() + (want ? 0 : 977))).split('').forEach(press); press('Enter'); };
  const fact = () => { // read the question off the screen, like a player does
    if (game) return topics.show(game.problem, game.problem.answer);
    const t = document.querySelector('.banner').textContent.replace(/,/g, '');
    return solve(t);
  };
  function solve(text) {
    if (game) return text;
    const m = text.replace(/,/g, '').match(/^(\d+) ([+−×÷]) (\d+|\?)(?: = (\d+|\?))?$/);
    if (!m) return Number(text.replace(/,/g, ''));
    const [, a, op, b, c] = m, A = +a;
    if (b === '?') return { '+': c - A, '−': A - c, '×': c / A, '÷': A / c }[op];
    return { '+': A + +b, '−': A - b, '×': A * b, '÷': A / b }[op];
  }
  const tapAt = (g, x, y) => {
    const r = g.canvas.getBoundingClientRect();
    for (const t of ['pointerdown', 'pointerup']) {
      const e = new PointerEvent(t, { clientX: r.left + x, clientY: r.top + y, pointerId: 1, bubbles: true });
      g.canvas.setPointerCapture = () => {};
      g.canvas.dispatchEvent(e);
    }
  };
  /** Where the canvas writes each number, caught by watching the label helper. */
  let labels = [];
  MG.play.onLabel = (c, t, x, y) => labels.push({ t: String(t), x, y, a: c.globalAlpha });
  const see = (g) => { labels = []; g.draw(); return labels; };

  const bots = {
    match(g, want) {
      if (g.variant === 'memory') {
        const down = [...document.querySelectorAll('.flip:not(.up)')];
        const up = document.querySelector('.flip.up:not(.done)');
        if (!down.length) return;
        if (game) {
          const [c] = g.impl.state(), all = g.impl.cards();
          (c ? all.find((x) => x !== c && x.p === c.p) : all.find((x) => !x.done)).el.click();
          return;
        }
        const v = up && solve(up.textContent);
        (up ? down.find((d) => solve(d.textContent) === v) || down[0] : down[0]).click();
        return;
      }
      if (document.querySelector('.tile.yes')) return;
      const a = fact(), list = [...document.querySelectorAll('.tile')];
      (list.find((b) => (solve(b.textContent) === a) === want) || list[0]).click();
    },
    cards(g, want) {
      const hand = [...document.querySelectorAll('.hand .pcard')];
      if (!hand.length || document.querySelector('.pcard.yes')) return;
      if (game && g.variant !== 'target') {
        const { cards, lead } = g.impl.state(), w = topics.worth;
        const c = cards.find((x) => (g.variant === 'higher' ? w(x.p) > w(lead.p) : x.p.answer === lead.p.answer) === want);
        if (!c) throw new Error(`no ${want ? 'winning' : 'losing'} card`);
        c.el.click();
        return;
      }
      const v = game ? g.impl.state().cards.map((c) => c.p.answer) : hand.map((c) => solve(c.querySelector('span').textContent));
      if (g.variant === 'target') {
        const goal = game ? g.impl.state().goal : solve(document.querySelector('.goal').textContent);
        let use = v.findIndex((x) => x === goal);
        use = use >= 0 ? [use] : v.flatMap((x, i) => v.flatMap((y, j) => (i < j && x + y === goal ? [[i, j]] : [])))[0];
        if (!use) throw new Error(`target ${goal} can't be made from ${v}`);
        if (!want) use = [v.findIndex((x) => x !== goal)];
        use.forEach((i) => hand[i].click());
        document.querySelector('.table > .go').click();
        return;
      }
      const lead = solve(document.querySelector('.robo-card span').textContent);
      const ok = (x) => (g.variant === 'higher' ? x > lead : x === lead);
      const i = v.findIndex((x) => ok(x) === want);
      if (i < 0) throw new Error(`no ${want ? 'winning' : 'losing'} card: ${lead} vs ${v}`);
      hand[i].click();
    },
    picture(g, want) {
      if (!/\?|^\d+ . \d+ = \?/.test(document.querySelector('.banner').textContent)) return;
      let n = fact() + (want ? 0 : 1);
      const src = [...document.querySelectorAll('.src')].reverse();
      if (src.length === 1) for (let i = 0; i < n; i++) src[0].click();
      else src.forEach((s) => { for (let i = 0; i < n % 10; i++) s.click(); n = Math.floor(n / 10); });
      document.querySelector('.build .go').click();
    },
    balloon(g, want) {
      const a = fact(), l = see(g).filter((x) => x.a === 1);
      const hit = l.find((x) => (solve(x.t) === a) === want && x.y < g.H - 5);
      if (hit) tapAt(g, hit.x, hit.y);
    },
    asteroid(g, want) { bots.balloon(g, want); },
    snake(g, want) {
      const l = see(g).filter((x) => x.a === 1), a = fact(), f = l.find((x) => (solve(x.t) === a) === want);
      if (f) tapAt(g, f.x, f.y);
    },
    fishing(g, want) { bots.balloon(g, want); },
    mole(g, want) { bots.balloon(g, want); },
    jump(g, want) { bots.balloon(g, want); },
    tower(g, want) {
      const t = g.impl.state();
      const i = t.towers.map((lv, k) => [t.price(k), k]).filter(([cost]) => cost <= t.coins).sort((a, b) => a[0] - b[0])[0];
      if (i) t.build(i[1]);
      if (g.round.asked === g.round.answered || document.querySelector('.answers .yes')) return;
      if (g.time - (g.lastAsk || 0) < (g.slow || 0)) return;
      g.lastAsk = g.time;
      const a = fact(), list = [...document.querySelectorAll('.answers .key')];
      list.find((b) => (solve(b.textContent) === a) === want).click();
    },
    racer(g, want) {
      const t = document.querySelector('.banner').textContent;
      if (document.querySelector('.banner.reveal') || !t.includes('?')) return;
      type(g, want);
    },
    boss(g, want) {
      const open = document.querySelector('.move:not(:disabled)');
      if (open) { [...document.querySelectorAll('.move')].pop().click(); return; }
      const t = document.querySelector('.banner').textContent;
      if (!t.includes('?') || document.querySelector('.banner.reveal')) return;
      type(g, want);
    },
    drop(g, want) {
      const s = g.impl.state();
      if (!s.ready || s.busy) return;
      const pick = (ok) => s.stacks.findIndex(ok);
      let col = want ? pick((k) => k.length && s.after(k, s.block) === s.target) : pick((k) => k.length && s.after(k, s.block) > s.target);
      if (col < 0) col = pick((k) => !k.length);
      if (col < 0) col = pick((k) => s.fits(k, s.block));
      if (col < 0) throw new Error(`nowhere safe for ${s.block} in ${JSON.stringify(s.stacks)} making ${s.target}`);
      tapAt(g, s.column(col), 40);
    },
    clock(g, want) {
      const s = g.impl.state();
      if (s.busy) return;
      const goal = topics.wrap(s.problem.answer + (want ? 0 : 60)), now = () => g.impl.state().t;
      while (Math.floor(now() / 60) !== Math.floor(goal / 60)) press('ArrowUp');
      while (now() !== goal) press(now() < goal ? 'ArrowRight' : 'ArrowLeft');
      press('Enter');
    },
    shop(g, want) {
      const s = g.impl.state();
      if (s.busy) return;
      s.fewest(s.problem.answer).concat(want ? [] : 1).forEach((v) => document.querySelector(`.cash-tray [aria-label="Add a ${topics.MONEY[v][0]}"]`).click());
      document.querySelector('.maker .go').click();
    },
    pizza(g, want) {
      const s = g.impl.state();
      if (s.busy) return;
      const n = topics.top(s.goal), d = topics.bottom(s.goal), count = want ? n : n + 1;
      document.querySelector(`.cuts [value="${d}"]`).click();
      for (let i = 0; i < count; i++) document.querySelector(`[data-slice="${i}"] path`).dispatchEvent(new MouseEvent('click', { bubbles: true }));
      document.querySelector('.maker .go').click();
    },
    missile(g, want) {
      if (game) {
        const m = g.impl.state()[0];
        if (m) { keysFor(m.p, want).split('').forEach(press); press('Enter'); }
        return;
      }
      const l = see(g).filter((x) => !x.t.includes('=') || x.t.includes('?')).sort((p, q) => q.y - p.y)[0];
      if (!l) return;
      String(solve(l.t) + (want ? 0 : 977)).split('').forEach(press);
      press('Enter');
    },
  };

  window.playOne = function (mode, variant, recipe, accuracy = 1) {
    let result = null;
    const profile = store.newProfile('Bot', 0, 'K');
    const g = new MG.play.Game({ mode, variant, recipe, profile, onDone: (r) => { result = r; }, onQuit() {}, onRestart() {} });
    cancelAnimationFrame(g.frame);
    game = recipe.topic ? g : null;
    let tries = 0, nextAt = 0, n = 0, seen = 0;
    while (!result && tries++ < 20000) {
      if (g.time >= nextAt && !g.ended) {
        const before = g.round.answered;
        bots[mode.id](g, (n % 100) / 100 < accuracy || accuracy === 1);
        if (g.round.answered > before) n += 37;
        nextAt = g.time + (mode.id === 'snake' ? 0.15 : 0.8);
        seen = Math.max(seen, g.round.answered);
      }
      g.step(window.stepSize || 0.05);
    }
    return { mode: mode.id, variant, secs: Math.round(g.time), done: !!result, ...result, facts: store.masteredCount(profile), total: g.round.total };
  };
  window.playAll = function (accuracy = 1, only) {
    const out = [], bad = [];
    const recipes = levels.GRADES.concat(levels.TOPICS).flatMap((g) => g.levels).map((l) => [l.id, l.recipe]).concat([
      ['tiny', { maxAnswer: 2, allowZero: false }], ['gaps', { ops: engine.OPS, missing: true }], ['sevens', { ops: ['mul', 'div'], focusTable: 7 }], ['no timer', { timer: 'off' }]]);
    for (const [id, recipe] of recipes) for (const mode of MG.play.modes) for (const v of mode.variants || [null]) {
      if (only && only !== mode.id) continue;
      if (!topics.fits(recipe, mode, v && v.id)) continue;
      try {
        const r = window.playOne(mode, v && v.id, recipe, accuracy);
        out.push({ id, ...r });
        if (!r.done || (accuracy === 1 && r.accuracy < 1 && mode.id !== 'snake')) bad.push(JSON.stringify({ id, ...r }));
      } catch (e) { bad.push(`${id} ${mode.id} ${v && v.id}: ${e.stack.split('\n').slice(0, 3).join(' | ')}`); }
    }
    return { played: out.length, bad, secs: out.reduce((m, r) => { const k = r.mode + (r.variant ? ':' + r.variant : ''); (m[k] = m[k] || []).push(r.secs); return m; }, {}) };
  };
})();
