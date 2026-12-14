/* Sum Drop: numbered blocks fall; stack ones that add (or multiply) to the target. */
(function () {
  'use strict';
  const MG = window.MG;
  const COLS = 4;
  const COLORS = ['#e8553a', '#2468c9', '#0f8a72', '#7a52b8', '#c23b7c', '#a8620a'];

  /**
   * Any problem becomes a target with two parts from the same fact family:
   * 12 − 5 = 7 is "make 12" from 5 and 7, and 56 ÷ 8 = 7 is "make 56" from 8 and 7.
   */
  function family(p) {
    const times = p.op === 'mul' || p.op === 'div';
    const whole = p.op === 'add' || p.op === 'mul';
    return { times, target: whole ? p.c : p.a, parts: whole ? [p.a, p.b] : [p.b, p.c] };
  }

  MG.play.modes.push({
    id: 'drop', name: 'Sum Drop', blurb: 'Stack blocks to hit the target', accent: '#ff9d3b', best: '2345', fast: true,
    style: 'build', travel: 9, canvas: true, numbersOnly: true,
    how: 'Stack blocks so one column makes the target. Go over and the column tumbles. Tap a column, or use the arrow keys and space.',
    create(g) {
      const { round } = g;
      const { int, pick, fmt } = MG.engine;
      let problem, goal, stacks, block = null, next = null, busy = true, served = 0, clearing = null, hold = 0, loners = 0;
      const tell = MG.play.stepLine(g);
      const sign = () => (goal.times ? '×' : '+');
      const sum = (stack) => stack.map(fmt).join(` ${sign()} `);

      const value = (stack) => stack.reduce((n, b) => (goal.times ? n * b : n + b), goal.times ? 1 : 0);
      const after = (stack, b) => (goal.times ? value(stack) * b : value(stack) + b);
      const fits = (stack, b) => !stack.length || after(stack, b) <= goal.target;

      function ask() {
        problem = round.next();
        if (!problem) return g.finish();
        // Zeros and ones make dull stacks, so swap them for a livelier problem when the level has one.
        const least = (p) => Math.min(...family(p).parts);
        const times = problem.op === 'mul' || problem.op === 'div';
        if (least(problem) < (times ? 2 : 1)) {
          problem = round.extra((p) => family(p).times === times && least(p) >= (times ? 2 : 1)) || round.extra((p) => least(p) >= 1) || problem;
        }
        goal = family(problem);
        if (Math.random() < 0.5) goal.parts.reverse();
        stacks = Array.from({ length: COLS }, () => []);
        served = 0;
        next = null;
        clearing = null;
        loners = 0;
        g.banner(`? ${sign()} ? = ${fmt(goal.target)}`);
        tell(goal.times ? `Stack blocks that multiply to ${fmt(goal.target)}` : `Stack blocks that add up to ${fmt(goal.target)}`);
        busy = false;
        spawn();
      }
      /** What each started column still needs to hit the target. */
      const needs = () => stacks.filter((s) => s.length)
        .map((s) => (goal.times ? goal.target / value(s) : goal.target - value(s)))
        .filter((n) => Number.isInteger(n) && n >= (goal.times ? 2 : 1));
      /** First one part, then a decoy, then the other part; after that every other block finishes some column. */
      function invent() {
        served++;
        if (served === 1) return goal.parts[0];
        if (served === 3) return goal.parts[1];
        const open = needs();
        if (served % 2) return pick(Math.random, open.length ? open : goal.parts);
        // Decoys sit close to what's needed, so it takes real math to tell them apart.
        const near = pick(Math.random, open.length ? open : goal.parts) + pick(Math.random, goal.target > 60 && !goal.times ? [-10, -1, 1, 10] : [-2, -1, 1, 2]);
        const top = goal.times ? Math.min(12, goal.target - 1) : goal.target - 1;
        return MG.engine.clamp(near, Math.min(goal.times ? 2 : 1, top), Math.max(1, top));
      }
      function spawn() {
        let n = next === null ? invent() : next;
        // Never a block that has nowhere safe to go.
        for (let i = 0; i < 20 && !stacks.some((s) => fits(s, n)); i++) n = invent();
        // If every column is a dead end, sweep the tallest so the target can still be made.
        if (stacks.every((s) => s.length) && (!needs().length || !stacks.some((s) => fits(s, n)))) {
          const heights = stacks.map((s) => s.length);
          stacks[heights.indexOf(Math.max(...heights))] = [];
        }
        // Start over an empty column, or else one that doesn't win: reaching the target is the kid's move to make.
        const start = [(s) => !s.length, (s) => fits(s, n) && after(s, n) !== goal.target, (s) => after(s, n) !== goal.target, () => true]
          .map((ok) => stacks.findIndex(ok)).find((i) => i >= 0);
        block = { n, col: start, y: 0, quick: false, color: COLORS[n % COLORS.length] };
        next = invent();
        hold = 0.15;
      }
      function land() {
        const { col, n } = block, stack = stacks[col];
        stack.push(n);
        block = null;
        const total = value(stack);
        if (total === goal.target && stack.length > 1) {
          busy = true;
          clearing = { col, t: 0, ok: true };
          // Credit the fact actually used; three blocks or more is good thinking but not one fact.
          const same = stack.length === 2 && stack.slice().sort().join() === goal.parts.slice().sort().join();
          const used = same ? problem : stack.length === 2 ? MG.engine.make(goal.times ? 'mul' : 'add', stack[0], stack[1]) : null;
          if (used) { used.shownAt = problem.shownAt; g.right(used); } else g.right(problem, { math: false });
          g.banner(`${sum(stack)} = ${fmt(goal.target)}`);
          tell(`You stacked ${fmt(goal.target)}!`);
          const [x, y] = cell(col, stack.length / 2);
          g.sparkle(x, y, 26);
          g.after(1.4, ask);
        } else if (total > goal.target) {
          busy = true;
          clearing = { col, t: 0, ok: false };
          g.wrong(problem);
          g.banner(`${sum(goal.parts)} = ${fmt(goal.target)}`, 'reveal');
          tell(`Too much! ${sum(stack)} is more than ${fmt(goal.target)}`);
          g.after(2.2, ask);
        } else {
          MG.ui.sfx('tap');
          // Still lining blocks up side by side? Say how they combine.
          loners = stack.length > 1 ? -99 : loners + 1;
          if (loners === 2) tell(`Drop a block on top of another to ${goal.times ? 'multiply' : 'add'} them`);
          spawn();
        }
      }

      const board = () => { const w = Math.min(g.W - 20, g.H * 0.95, 620); return { w, x: (g.W - w) / 2, floor: g.H - 40 }; };
      const rowsShown = () => Math.max(6, ...stacks.map((s) => s.length + 2));
      const tall = () => Math.min((board().floor - 16) / rowsShown(), 74);
      const cell = (col, row) => { const b = board(); return [b.x + ((col + 0.5) * b.w) / COLS, b.floor - (row + 0.5) * tall()]; };
      const wide = () => (board().w / COLS) * 0.84;
      function brick(c, x, y, n, color) {
        const w = wide(), hh = tall() * 0.9;
        c.fillStyle = 'rgba(29,43,83,.22)'; MG.play.roundRect(c, x - w / 2, y - hh / 2 + 4, w, hh, 12); c.fill();
        c.fillStyle = color; MG.play.roundRect(c, x - w / 2, y - hh / 2, w, hh, 12); c.fill();
        MG.play.label(c, fmt(n), x, y, hh * 0.6, '#fff', w * 0.86);
      }
      /** The + or × that joins a block to the one under it. */
      function join(c, col, row) {
        const [x, y] = cell(col, row), r = Math.min(tall() * 0.2, 16);
        c.fillStyle = '#fff'; c.strokeStyle = '#1d2b53'; c.lineWidth = 2.5;
        c.beginPath(); c.arc(x, y + tall() / 2, r, 0, 7); c.fill(); c.stroke();
        MG.play.label(c, sign(), x, y + tall() / 2, r * 1.7, '#1d2b53');
      }
      function move(d) { if (block && !block.quick) block.col = (block.col + d + COLS) % COLS; }
      function drop() { if (block && !busy) block.quick = true; }
      ask();

      return {
        update(dt) {
          if (clearing) clearing.t += dt;
          if (!block || busy) return;
          hold -= dt;
          if (hold > 0) return;
          const end = board().floor - (stacks[block.col].length + 0.5) * tall();
          // With the timer off the block waits at the top until it's placed.
          const secs = { off: Infinity, relaxed: 9 + problem.par, fast: 5 + problem.par * 0.5 }[g.recipe.timer];
          block.y += dt * (block.quick ? 1500 : (board().floor - tall()) / secs);
          if (block.y + tall() * 0.5 >= end) land();
        },
        draw(c) {
          const b = board(), w = b.w / COLS, t = tall();
          for (let i = 0; i < COLS; i++) {
            const x = b.x + i * w, on = block && block.col === i;
            c.fillStyle = on ? 'rgba(255,197,49,.35)' : 'rgba(255,255,255,.75)';
            MG.play.roundRect(c, x + 4, 4, w - 8, b.floor, 14); c.fill();
            const gone = clearing && clearing.col === i ? MG.engine.clamp((clearing.t - (clearing.ok ? 0.6 : 0.5)) / 0.6, 0, 1) : 0; // a beat to see the stack first
            c.globalAlpha = 1 - gone;
            stacks[i].forEach((n, row) => {
              const [cx, cy] = cell(i, row), slip = gone && !clearing.ok ? gone * 60 * (row % 2 ? 1 : -1) : 0;
              brick(c, cx + slip, cy + (slip ? gone * 30 : 0), n, COLORS[n % COLORS.length]);
            });
            if (!gone) stacks[i].forEach((n, row) => { if (row) join(c, i, row); });
            c.globalAlpha = 1;
            // Each column spells out its own sum. Over a stack, the new block joins in but the total is the kid's to work out.
            const joining = on && !busy && stacks[i].length;
            const text = joining ? `${sum(stacks[i].concat(block.n))} = ?`
              : stacks[i].length > 1 ? `${sum(stacks[i])} = ${fmt(value(stacks[i]))}`
              : stacks[i].length ? `${fmt(stacks[i][0])} ${sign()} ?` : '';
            if (!text || gone) continue;
            // Phone columns are too narrow for a sum, so there only the column in play shows one, across the whole board.
            if (w >= 110) MG.play.label(c, text, x + w / 2, b.floor + 22, 22, joining ? '#1d2b53' : '#55618a', w * 0.94);
            else if (joining) MG.play.label(c, text, g.W / 2, b.floor + 22, 23, '#1d2b53', g.W - 24);
          }
          if (block) {
            const [x] = cell(block.col, 0), row = stacks[block.col].length, [, landing] = cell(block.col, row);
            if (block.y + t < landing - t * 0.5) { // where it will land
              c.strokeStyle = 'rgba(29,43,83,.45)'; c.lineWidth = 3; c.setLineDash([8, 7]);
              MG.play.roundRect(c, x - wide() / 2, landing - t * 0.45, wide(), t * 0.9, 12); c.stroke(); c.setLineDash([]);
              if (row) join(c, block.col, row);
            }
            brick(c, x, block.y + t * 0.5, block.n, block.color);
            c.strokeStyle = '#1d2b53'; c.lineWidth = 3;
            MG.play.roundRect(c, x - wide() / 2, block.y + t * 0.05, wide(), t * 0.9, 12); c.stroke();
            if (next !== null && g.W - b.w > 190) { // room beside the board for what's coming
              MG.play.label(c, 'Next', b.x + b.w + 52, 24, 17, '#55618a');
              c.globalAlpha = 0.75;
              c.fillStyle = COLORS[next % COLORS.length]; MG.play.roundRect(c, b.x + b.w + 14, 40, 76, 46, 12); c.fill();
              MG.play.label(c, fmt(next), b.x + b.w + 52, 63, 24, '#fff', 68);
              c.globalAlpha = 1;
            }
          }
        },
        pointer(type, x) {
          const b = board(), col = MG.engine.clamp(Math.floor(((x - b.x) / b.w) * COLS), 0, COLS - 1);
          if (!block || busy || block.quick || hold > 0) return;
          if (type === 'down' || type === 'move') { if (type === 'down') block.grabbed = true; if (block.grabbed) block.col = col; }
          else if (block.grabbed) drop(); // slide to choose, let go to drop
        },
        key(e) {
          if (e.key === 'ArrowLeft') move(-1);
          else if (e.key === 'ArrowRight') move(1);
          else if (e.key === 'ArrowDown' || e.key === ' ' || e.key === 'Enter') { if (!e.repeat) drop(); }
          else return false;
          return true;
        },
        // For tests: what is on the board.
        state: () => ({ block: block && block.n, stacks, target: goal && goal.target, fits, after, busy, ready: !!block && hold <= 0 && !block.quick, column: (i) => cell(i, 0)[0] }),
      };
    },
  });
})();
