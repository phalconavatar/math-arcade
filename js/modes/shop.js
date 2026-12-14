/* Coin Shop: put down exactly the right money. */
(function () {
  'use strict';
  const MG = window.MG;
  const { h, art, sfx } = MG.ui;
  const MOST = 16; // pieces that fit on the counter

  MG.play.modes.push({
    id: 'shop', name: 'Coin Shop', blurb: 'Put down the exact money', accent: '#17a589', topic: 'money',
    style: 'build', travel: 8,
    how: 'Tap money to put it on the counter. Tap it there to take it back. When the amount is exactly right, press the yellow button.',
    create(g) {
      const { moneyText, MONEY } = MG.topics;
      const giving = g.recipe.kind === 'change', bills = giving || g.recipe.kind === 'cash';
      const KINDS = (bills ? [500, 100] : []).concat([25, 10, 5, 1]);
      let placed = [], problem = null, busy = true, sold = Math.floor(Math.random() * MG.art.GOODS);
      const item = h('div', { class: 'item' });
      const step = h('p', { class: 'step', 'aria-live': 'polite' });
      const counter = h('div', { class: 'counter', role: 'group', 'aria-label': 'Counter' });
      const tray = h('div', { class: 'cash-tray' }, KINDS.map((v) =>
        h('button', { class: 'cash', 'aria-label': `Add a ${MONEY[v][0]}`, onclick: () => add(v), html: MG.art.money(v) })));
      g.stage.append(h('div', { class: 'maker shop' }, h('div', { class: 'shop-top' }, item, counter), step, tray,
        h('div', { class: 'row' }, h('button', { class: 'btn plain', onclick: () => { if (!busy && g.live) { placed = []; paint(); } } }, 'Clear'),
          h('button', { class: 'btn big go', onclick: submit }, art(MG.art.ui('check')), giving ? 'Give' : 'Pay'))));

      function paint() {
        placed.sort((a, b) => b - a);
        counter.replaceChildren(...placed.map((v, i) => h('button', {
          class: 'cash', 'aria-label': `Take back a ${MONEY[v][0]}`, html: MG.art.money(v),
          onclick: () => { if (!busy && g.live) { placed.splice(i, 1); paint(); } },
        })));
      }
      function add(v) {
        if (busy || !g.live) return;
        if (placed.length >= MOST) { step.textContent = 'The counter is full. Try bigger coins!'; return; }
        placed.push(v);
        sfx('tap');
        paint();
      }
      /** The fewest pieces that make an amount. */
      function fewest(n) {
        const out = [];
        for (const v of KINDS) while (n >= v) { out.push(v); n -= v; }
        return out;
      }
      function ask() {
        problem = g.round.next();
        if (!problem) return g.finish(1);
        sold++;
        const thing = MG.art.goods(sold);
        item.replaceChildren(art(thing.html, ''), h('b', null, giving ? 'Sold!' : moneyText(problem.answer)));
        if (giving) g.ask(problem);
        else { g.problem = problem; g.banner(`Buy ${thing.name} for ${moneyText(problem.answer)}`); }
        step.textContent = giving ? 'Give back the change' : 'Tap coins to pay';
        placed = [];
        busy = false;
        paint();
      }
      function submit() {
        if (busy || !g.live) return;
        if (!placed.length) { step.textContent = 'Tap some money first!'; return; }
        busy = true;
        const mine = placed.reduce((a, b) => a + b, 0), best = fewest(problem.answer);
        if (mine === problem.answer) {
          g.right(problem);
          g.banner(giving ? problem.full : `Yes, ${moneyText(mine)}!`);
          step.textContent = placed.length > best.length ? `You can also do it with just ${best.length}!` : '';
          g.sparkleAt(item);
          g.after(1.5, ask);
        } else {
          step.textContent = `You put down ${moneyText(mine)}`;
          g.wrong(problem);
          g.banner(giving ? problem.full : `This is ${moneyText(problem.answer)}`, 'reveal');
          placed = best;
          paint();
          g.after(3, ask);
        }
      }
      ask();
      return {
        key(e) {
          if (e.key === 'Backspace') { if (!busy) { placed.pop(); paint(); } return true; }
          if (e.key === 'Enter' && document.activeElement.tagName !== 'BUTTON') { if (!e.repeat) submit(); return true; }
          return false;
        },
        state: () => ({ busy, problem, fewest }), // for tests
      };
    },
  });
})();
