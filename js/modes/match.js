/* Match Up: tap the right answer tile, or flip cards to find problem–answer pairs. */
(function () {
  'use strict';
  const MG = window.MG;
  const { h, art, rich, face: problemFace } = MG.ui;

  MG.play.modes.push({
    id: 'match', name: 'Match Up', blurb: 'Tap the answer, or find pairs', accent: '#2f80ed',
    style: 'choice', travel: 1.5,
    variants: [
      { id: 'tap', name: 'Tap it', how: 'Tap the tile with the right answer.' },
      { id: 'memory', name: 'Memory', how: 'Flip two cards. Match each problem with its answer.' },
    ],
    create: (g) => (g.variant === 'memory' ? memory(g) : tap(g)),
  });

  function tap(g) {
    const little = g.recipe.choices === 3;
    let learn = little, problem = null, busy = true, buttons = [], answerTile = null;
    const limit = g.recipe.timer === 'fast' ? 1 : 2; // × par: how long the bonus bar lasts
    const bar = h('i');
    const dots = h('span', { class: 'art' });
    const bulb = h('button', { class: 'round-btn', 'aria-label': 'Show dots', title: 'Show dots', onclick: () => { learn = !learn; help(); } }, art(MG.art.ui('dots')));
    const tiles = h('div', { class: 'tiles' });
    g.stage.append(...[g.recipe.timer !== 'off' && h('div', { class: 'timebar' }, bar), h('div', { class: 'learn' }, bulb, dots), tiles].filter(Boolean));

    function help() {
      const picture = problem ? MG.art.dots(problem) : '';
      bulb.setAttribute('aria-pressed', String(learn));
      bulb.style.visibility = picture ? '' : 'hidden';
      dots.innerHTML = learn ? picture : '';
      dots.style.flex = learn && picture ? '0 1 auto' : '';
      const svg = dots.firstChild;
      if (svg) svg.style.width = `${Math.min(60, svg.viewBox.baseVal.width / 4)}vw`;
    }
    function ask() {
      problem = g.round.next();
      if (!problem) return g.finish();
      g.ask(problem);
      help();
      const values = g.round.choices(problem, Math.min(4, MG.engine.choiceCount(g.recipe)));
      buttons = values.map((n) =>
        h('button', { class: 'tile', onclick: (e) => choose(e.currentTarget, n) }, rich(g.show(n))));
      answerTile = buttons[values.indexOf(problem.answer)];
      tiles.classList.toggle('three', buttons.length === 3);
      tiles.replaceChildren(...buttons);
      busy = false;
    }
    function choose(button, n) {
      if (busy || !g.live) return;
      busy = true;
      const ok = n === problem.answer;
      answerTile.classList.add('yes');
      if (ok) { g.right(problem); g.sparkleAt(button); } else { button.classList.add('no'); g.wrong(problem); }
      g.after(ok ? 0.65 : 2, ask);
    }
    ask();
    return {
      update() {
        if (!busy && problem) bar.style.transform = `scaleX(${Math.max(0, 1 - (g.time - problem.shownAt) / (problem.par * limit + 1.5))})`;
      },
      key(e) { // 1–4 pick a tile
        const b = buttons[Number(e.key) - 1];
        if (b) { b.click(); return true; }
        return false;
      },
    };
  }

  function memory(g) {
    const pairs = g.recipe.choices === 3 ? 4 : 6;
    const board = h('div', { class: 'memory', style: `--back:${MG.art.look(g.profile, 'card')};--cols:${pairs === 4 ? 2 : 3}` });
    g.stage.append(board);
    g.banner('Find the pairs', 'say');
    let up = [], dealt = [], left = 0, boards = 0, busy = false;
    const { round } = g;
    round.total = pairs * 2;
    round.minSeconds = 0;

    function deal() {
      const used = [];
      for (let i = 0; i < pairs; i++) { // every answer on the board is different, so each pair is unmistakable
        const p = round.extra((q) => !used.some((u) => MG.topics.worth(u) === MG.topics.worth(q)));
        if (p) used.push(p);
      }
      boards++;
      left = used.length;
      round.total = round.answered + used.length * (3 - boards);
      const cards = MG.engine.shuffle(Math.random, used.flatMap((p) => [{ p, sum: true, text: p.text, look: () => problemFace(p, 130) }, { p, sum: false, text: MG.topics.show(p, p.answer), look: () => rich(MG.topics.show(p, p.answer)) }]));
      cards.forEach((c, i) => {
        c.el = h('button', { class: 'flip' + (c.sum ? ' sum' : ''), 'aria-label': `Card ${i + 1}, face down`, onclick: () => flip(c, i) }, h('span', null, c.look()));
        c.name = `Card ${i + 1}`;
      });
      dealt = cards;
      board.replaceChildren(...cards.map((c) => c.el));
      g.progress();
    }
    function face(c, isUp) {
      c.el.classList.toggle('up', isUp);
      c.el.setAttribute('aria-label', isUp ? c.text : `${c.name}, face down`);
    }
    function flip(c) {
      if (busy || !g.live || c.done || up.includes(c)) return;
      face(c, true);
      MG.ui.sfx('tap');
      up.push(c);
      if (up.length < 2) return;
      const [a, b] = up;
      busy = true;
      if (a.p === b.p) {
        g.right(a.p, { timed: false });
        g.solved(a.p);
        a.done = b.done = true;
        g.sparkleAt(c.el);
        g.after(0.6, () => {
          a.el.classList.add('done'); b.el.classList.add('done');
          a.el.disabled = b.el.disabled = true;
          up = []; busy = false;
          if (--left === 0) { if (boards < 2 && !round.over) deal(); else g.finish(); }
        });
      } else {
        // Forgetting where a card was is a memory slip, not a math one: it counts only if the match had been
        // seen already, and never touches the fact map.
        if (a.sum !== b.sum && (a.seen || b.seen)) g.wrong(a.p, { timed: false, math: false });
        g.after(1.3, () => { face(a, false); face(b, false); a.seen = b.seen = true; up = []; busy = false; });
      }
    }
    deal();
    return { state: () => up, cards: () => dealt }; // for tests
  }
})();
