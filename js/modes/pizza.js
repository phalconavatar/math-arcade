/* Pizza Parts: cut a pizza into equal slices, then put topping on a fraction of it. */
(function () {
  'use strict';
  const MG = window.MG;
  const { h, art, rich, sfx } = MG.ui;
  const CUTS = [2, 3, 4, 5, 6, 8, 10, 12];

  MG.play.modes.push({
    id: 'pizza', name: 'Pizza Parts', blurb: 'Cut it, then top a fraction of it', accent: '#ff7a59', topic: 'fractions',
    style: 'build', travel: 7,
    how: 'Choose how many slices to cut. Then tap slices to add topping, and press Serve.',
    create(g) {
      const { top, bottom, frac, same } = MG.topics;
      const text = (v) => `${top(v)}/${bottom(v)}`;
      let n = 1, on = new Set(), problem = null, goal = 0, busy = true;
      const pie = h('div', { class: 'pie' });
      const step = h('p', { class: 'step', 'aria-live': 'polite' });
      const cuts = h('div', { class: 'cuts', role: 'group', 'aria-label': 'How many slices' });
      g.stage.append(h('div', { class: 'maker' }, step, pie, cuts,
        h('button', { class: 'btn big go', onclick: submit }, art(MG.art.ui('check')), 'Serve')));
      pie.addEventListener('click', (e) => { const s = e.target.closest('[data-slice]'); if (s) tap(Number(s.dataset.slice)); });

      function paint() {
        pie.innerHTML = MG.art.pizza(n, on);
        [...cuts.children].forEach((b) => b.setAttribute('aria-pressed', String(Number(b.value) === n)));
        if (!busy) step.textContent = n === 1 ? 'First, pick how many equal slices' : 'Now tap slices to add topping';
      }
      function tap(i) {
        if (busy || !g.live) return;
        if (n === 1) { step.textContent = 'Pick a number of slices first!'; return; }
        if (on.has(i)) on.delete(i); else on.add(i);
        sfx('tap');
        paint();
      }
      function cut(to) {
        if (busy || !g.live) return;
        n = to;
        on.clear();
        sfx('tap');
        paint();
      }
      function ask() {
        problem = g.round.next();
        if (!problem) return g.finish(1);
        goal = problem.goal || problem.answer;
        if (problem.sight) { g.problem = problem; g.banner(`Top ${text(goal)} of the pizza`); } else g.ask(problem);
        // Five ways to cut it, always with the one that fits.
        const others = MG.engine.shuffle(Math.random, CUTS.filter((c) => c !== bottom(goal))).slice(0, 4);
        cuts.replaceChildren(...others.concat(bottom(goal)).sort((a, b) => a - b).map((c) =>
          h('button', { class: 'chip', value: c, 'aria-label': `Cut into ${c} slices`, onclick: () => cut(c) }, String(c))));
        n = 1;
        on = new Set();
        busy = false;
        paint();
      }
      function submit() {
        if (busy || !g.live) return;
        if (!on.size) { step.textContent = n === 1 ? 'Pick a number of slices first!' : 'Tap some slices first!'; return; }
        busy = true;
        const mine = frac(on.size, n);
        // An equal fraction is just as right, unless the question named the number of slices.
        if (same(mine, goal) && (!problem.goal || n === bottom(goal))) {
          g.right(problem);
          if (problem.sight) g.banner(mine === goal ? `Yes, ${text(goal)}!` : `Yes, ${text(mine)} = ${text(goal)}!`);
          else g.solved(problem);
          step.textContent = '';
          g.sparkleAt(pie);
          g.after(1.3, ask);
        } else {
          g.wrong(problem);
          if (problem.sight) g.banner(`This is ${text(goal)}`, 'reveal');
          step.replaceChildren('Yours was ', ...rich(text(mine)));
          n = bottom(goal);
          on = new Set(Array.from({ length: top(goal) }, (_, i) => i));
          paint();
          g.after(2.8, ask);
        }
      }
      ask();
      return {
        key(e) {
          const s = document.activeElement.closest('[data-slice]');
          if (s && (e.key === 'Enter' || e.key === ' ')) {
            const i = s.dataset.slice;
            tap(Number(i));
            pie.querySelector(`[data-slice="${i}"]`).focus(); // repainting replaced it
            return true;
          }
          if (e.key === 'Enter' && document.activeElement.tagName !== 'BUTTON') { if (!e.repeat) submit(); return true; }
          return false;
        },
        state: () => ({ busy, problem, goal }), // for tests
      };
    },
  });
})();
