/* Card Clash: a turn-based card game against Robo. Never timed. */
(function () {
  'use strict';
  const MG = window.MG;
  const { h, art } = MG.ui;

  MG.play.modes.push({
    id: 'cards', name: 'Card Clash', blurb: 'Outsmart Robo, no rush', accent: '#ff9ec4',
    style: 'choice', travel: 8,
    variants: [
      { id: 'higher', name: 'Higher', how: "Play a card whose answer beats Robo's card." },
      { id: 'target', name: 'Target', how: 'Pick one card, or a few that add up, to hit the target.' },
      { id: 'pairs', name: 'Pairs', how: "Find the card with the same answer as Robo's card." },
    ],
    create(g) {
      const { round, variant } = g;
      const { shuffle, int } = MG.engine, { worth } = MG.topics;
      let unit; // what this hand's answers are: plain numbers, cents, clock times or fractions
      const fmt = (n) => MG.topics.show({ unit }, n);
      let busy = true, mine = 0, robos = 0, hand = [], picked = new Set(), lead = null, goal = 0;
      const top = h('div', { class: 'robo-side' });
      const row = h('div', { class: 'hand' });
      const go = h('button', { class: 'btn big go', onclick: playTarget }, art(MG.art.ui('check')), 'Play');
      const you = h('span'), robo = h('span');
      const back = MG.art.look(g.profile, 'card');
      g.stage.append(h('div', { class: 'table', style: `--back:${back}` }, h('div', { class: 'tally' }, you, robo), top, row, variant === 'target' && go));

      const plain = (n) => ({ plain: true, unit, text: fmt(n), answer: n, full: fmt(n), key: null, par: 5, shownAt: g.time });
      /** A problem that passes the test, or a plain number card when the level is too small to have one. */
      const draw = (wanted, fallback) => round.extra(wanted) || plain(fallback());
      function unused(taken) { let n = 1; while (taken.includes(n)) n++; return n; }
      function tally() { you.textContent = `You ${mine}`; robo.textContent = `Robo ${robos}`; }

      function face(p, cls, onclick) {
        return h(onclick ? 'button' : 'div', { class: 'pcard ' + cls, 'aria-pressed': onclick && variant === 'target' ? 'false' : null, onclick }, h('span', null, MG.ui.face(p, 130)));
      }
      const showAnswer = (c) => { if (!c.p.plain && !c.p.card && !c.el.querySelector('em')) c.el.append(h('em', null, MG.ui.rich(fmt(c.p.answer)))); };

      function deal() {
        const first = round.next();
        if (!first) return end();
        picked.clear();
        unit = first.unit;
        const distinct = (count, start) => {
          const list = start.slice();
          while (list.length < count) { const t = list.map((p) => p.answer), w = list.map((p) => worth(p)); list.push(draw((q) => !w.includes(worth(q)), () => unused(t))); }
          return list;
        };
        let cards, robosCard = null;
        if (variant === 'higher') {
          const four = distinct(4, [first]).sort((a, b) => worth(a) - worth(b));
          robosCard = four.splice(int(Math.random, 1, 2), 1)[0]; // always at least one card that wins and one that doesn't
          cards = four;
          g.banner('Play a higher card', 'say');
        } else if (variant === 'pairs') {
          const twin = draw((q) => q.answer === first.answer && q.text !== first.text && !q.sight, () => first.answer);
          robosCard = first;
          cards = [twin].concat(distinct(4, [first]).slice(1));
          g.banner('Find the card that matches', 'say');
        } else {
          cards = distinct(4, [first]);
          const second = cards[1];
          const combine = g.recipe.maxAnswer > 5 && first.par <= 10 && second.answer > 0 && first.answer > 0 && Math.random() < 0.5;
          goal = first.answer + (combine ? second.answer : 0);
          g.banner('Hit the target', 'say');
        }
        lead = robosCard && { p: robosCard, el: face(robosCard, 'robo-card') };
        hand = shuffle(Math.random, cards).map((p) => { const c = { p }; c.el = face(p, '', () => choose(c)); return c; });
        const text = fmt(goal);
        top.replaceChildren(art(MG.art.robo()), lead ? lead.el : h('div', { class: 'goal' + (text.length > 5 ? ' long' : '') }, text));
        row.classList.toggle('long', hand.some((c) => c.p.text.length > 9));
        row.replaceChildren(...hand.map((c) => c.el));
        go.disabled = true;
        busy = false;
      }

      function choose(c) {
        if (busy || !g.live) return;
        if (variant === 'target') {
          if (picked.has(c)) picked.delete(c); else picked.add(c);
          c.el.setAttribute('aria-pressed', String(picked.has(c)));
          go.disabled = !picked.size;
          MG.ui.sfx('tap');
          return;
        }
        const good = (x) => (variant === 'higher' ? worth(x.p) > worth(lead.p) : x.p.answer === lead.p.answer);
        finishTurn(good(c), [c], hand.filter(good), variant === 'pairs' || c.p.plain ? lead.p : c.p);
      }
      function playTarget() {
        if (busy || !g.live || !picked.size) return;
        const list = [...picked], sum = list.reduce((s, c) => s + c.p.answer, 0);
        let best = hand.filter((c) => c.p.answer === goal);
        if (!best.length) for (const a of hand) for (const b of hand) if (a !== b && a.p.answer + b.p.answer === goal) best = [a, b];
        finishTurn(sum === goal, list, best, (list.find((c) => !c.p.plain) || list[0]).p);
      }
      function finishTurn(ok, played, solution, p) {
        busy = true;
        go.disabled = true;
        if (lead) showAnswer(lead);
        hand.forEach(showAnswer);
        hand.forEach((c) => { if (!(ok ? played : solution).includes(c)) c.el.classList.add('dim'); });
        (ok ? played : solution).forEach((c) => c.el.classList.add('yes'));
        p.shownAt = Math.max(p.shownAt, 0);
        // A wrong play can come from misjudging any card on the table, so it doesn't mark a single fact as missed.
        if (ok) { mine++; g.right(p); g.sparkleAt(played[0].el); g.banner('You win this one!', 'say'); }
        else {
          robos++;
          g.wrong(p, { math: variant === 'pairs' });
          played.forEach((c) => { if (!solution.includes(c)) c.el.classList.add('no'); });
          const answers = solution.map((c) => c.p);
          g.banner(variant === 'higher' ? `${fmt(lead.p.answer)} is less than ${fmt(answers[0].answer)}`
            : variant === 'pairs' ? `Both are ${fmt(lead.p.answer)}` : answers.length > 1 ? `${answers.map((x) => fmt(x.answer)).join(' + ')} = ${fmt(goal)}` : answers[0].full, 'reveal');
        }
        tally();
        g.after(ok ? 1.5 : 3, deal);
      }
      function end() {
        g.banner(mine > robos ? 'You beat Robo!' : mine === robos ? "It's a tie!" : 'Robo wins. Good game!', 'say');
        g.finish(1.6);
      }
      tally();
      deal();
      return {
        key(e) {
          const c = hand[Number(e.key) - 1];
          if (c) { choose(c); return true; }
          if (e.key === 'Enter' && variant === 'target' && document.activeElement !== go && picked.size) { playTarget(); return true; }
          return false;
        },
        state: () => ({ cards: hand, lead, goal }), // for tests
      };
    },
  });
})();
