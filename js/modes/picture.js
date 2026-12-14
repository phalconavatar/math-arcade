/* Picture Reveal: build the answer from blocks; each right answer uncovers part of a hidden picture. */
(function () {
  'use strict';
  const MG = window.MG;
  const { h, art, sfx } = MG.ui;
  const NAMES = ['Ones', 'Tens', 'Hundreds'];
  const DISC = ['', '', '', '#8661c1', '#c2553a', '#0f8a72'];
  const GRIDS = { 8: [4, 2], 9: [3, 3], 12: [4, 3] };
  let lastPicture = Math.floor(Math.random() * MG.art.PICTURES);

  /** A block worth 1, 10 or 100 drawn to scale; bigger places are labelled discs. */
  function block(place) {
    if (place === 0) return '<svg width="22" height="22" viewBox="0 0 22 22"><rect x="1.5" y="1.5" width="19" height="19" rx="4" fill="#2f80ed" stroke="#1d4f9e" stroke-width="2"/></svg>';
    if (place === 1) return `<svg width="16" height="92" viewBox="0 0 16 92"><rect x="1" y="1" width="14" height="90" rx="4" fill="#ff9d3b" stroke="#b55f0c" stroke-width="2"/><path d="${Array.from({ length: 9 }, (_, i) => `M1 ${10 + i * 9}h14`).join('')}" stroke="#b55f0c" stroke-width="1.5"/></svg>`;
    if (place === 2) return `<svg width="52" height="52" viewBox="0 0 92 92"><rect x="1" y="1" width="90" height="90" rx="5" fill="#35c69e" stroke="#0f6e5b" stroke-width="3"/><path d="${Array.from({ length: 9 }, (_, i) => `M1 ${10 + i * 9}h90M${10 + i * 9} 1v90`).join('')}" stroke="#0f6e5b" stroke-width="1.5"/></svg>`;
    return `<svg width="40" height="40" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="${DISC[place]}"/><text x="20" y="21" font-size="${place === 5 ? 12 : 14}" fill="#fff" font-weight="800" text-anchor="middle" dominant-baseline="central">${10 ** (place - 3)}k</text></svg>`;
  }

  MG.play.modes.push({
    id: 'picture', name: 'Picture Reveal', blurb: 'Build the answer with blocks', accent: '#17a589',
    style: 'build', travel: 10, numbersOnly: true,
    how: 'Drag or tap blocks to build the answer, then press Check. Each right answer uncovers a piece of the picture.',
    create(g) {
      const { round } = g;
      round.total = round.total >= 12 ? 12 : round.total >= 9 ? 9 : 8;
      round.minSeconds = 0; // one problem per piece of the picture
      const [cols, rows] = GRIDS[round.total];
      lastPicture = (lastPicture + 1) % MG.art.PICTURES;
      const pic = MG.art.picture(lastPicture);

      // Enough columns for the biggest answer this level can give, so the mat doesn't hint at the answer's size.
      let biggest = 0;
      for (let i = 0; i < 300; i++) biggest = Math.max(biggest, MG.engine.generate(g.recipe, Math.random).answer);
      const places = biggest <= 10 ? 1 : String(biggest).length;
      const cap = places === 1 ? 10 : 9;

      let count, problem, busy = true, dragged = false;
      const covers = h('div', { class: 'covers', style: `grid-template:repeat(${rows},1fr)/repeat(${cols},1fr)` }, Array.from({ length: cols * rows }, () => h('i')));
      const order = MG.engine.shuffle(Math.random, [...covers.children]);
      const mats = Array.from({ length: places }, (_, p) => h('div', { class: 'place' }, h('small', null, places > 3 ? MG.engine.fmt(10 ** p) : NAMES[p]), h('div', { class: 'pieces' })));
      const tray = Array.from({ length: places }, (_, p) => source(p));
      const found = h('p', null, 'Each right answer uncovers a piece');
      const todo = h('p', { class: 'step', 'aria-live': 'polite' });
      const sofar = h('span', { class: 'sofar', 'aria-live': 'polite' }, '0');
      const check = h('button', { class: 'btn big go', onclick: submit }, art(MG.art.ui('check')), 'Check');
      const clear = h('button', { class: 'btn plain', onclick: () => { if (!busy && g.live) { count.fill(0); paint(); } } }, 'Clear');
      g.stage.append(h('div', { class: 'reveal-game' },
        h('section', { class: 'prize-side' },
          h('h2', null, 'Mystery picture'),
          h('div', { class: 'hidden-pic' }, art(pic.html, ''), covers),
          found),
        h('section', { class: 'build' },
          todo,
          h('h2', null, 'Your answer'),
          h('div', { class: 'mat' + (places > 3 ? ' many' : '') }, mats.slice().reverse()),
          h('h2', null, places === 1 ? 'Tap the block to add one' : 'Tap a block to add it'),
          h('div', { class: 'tray' }, tray.slice().reverse()),
          h('div', { class: 'row' }, clear, sofar, check))));

      const value = () => count.reduce((s, n, p) => s + n * 10 ** p, 0);
      function paint() {
        mats.forEach((m, p) => m.lastChild.replaceChildren(...Array.from({ length: count[p] }, () =>
          h('button', { class: 'piece', 'aria-label': `Take away ${MG.engine.fmt(10 ** p)}`, onclick: () => { if (!busy && g.live) { count[p]--; paint(); } }, html: block(p) }))));
        sofar.textContent = MG.engine.fmt(value());
        if (busy) return;
        const empty = !value() && problem.answer !== 0;
        g.stage.querySelector('.tray').classList.toggle('hint', empty && round.answered === 0); // the first time, the blocks wiggle
        todo.textContent = empty ? (problem.missing ? 'Build the missing number with blocks' : `Build the answer to ${problem.text} with blocks`) : 'Keep going, or press Check when it’s right';
      }
      function add(p) {
        if (busy || !g.live) return;
        if (count[p] < cap) count[p]++;
        else if (p + 1 < places && count[p + 1] < 9) { count[p] = 0; count[p + 1]++; } // ten ones trade for a ten
        else return;
        sfx('tap');
        paint();
      }
      /** Tap adds one; dragging it onto the mat does too. */
      function source(p) {
        const b = h('button', { class: 'piece src', 'aria-label': `Add ${MG.engine.fmt(10 ** p)}`, html: p === 1 ? block(1).replace('width="16" height="92"', 'width="9" height="52"') : block(p) });
        let start = null, ghost = null;
        const overMat = (e) => mats.some((m) => { const r = m.getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; });
        const drop = () => { if (ghost) ghost.remove(); ghost = start = null; mats.forEach((m) => m.classList.remove('over')); };
        b.addEventListener('pointerdown', (e) => { if (busy || !g.live) return; start = [e.clientX, e.clientY]; dragged = false; b.setPointerCapture(e.pointerId); });
        b.addEventListener('pointermove', (e) => {
          if (!start) return;
          if (!ghost && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 10) {
            dragged = true;
            ghost = h('div', { class: 'ghost', html: block(p) });
            g.el.append(ghost); // removed with the screen if the game ends mid-drag
          }
          if (ghost) {
            ghost.style.left = `${e.clientX}px`;
            ghost.style.top = `${e.clientY}px`;
            mats[p].classList.toggle('over', overMat(e));
          }
        });
        b.addEventListener('pointerup', (e) => { if (ghost && overMat(e)) add(p); drop(); });
        b.addEventListener('pointercancel', drop);
        b.addEventListener('click', () => { if (!dragged) add(p); dragged = false; });
        return b;
      }
      function ask() {
        problem = round.next();
        if (!problem) return end();
        count = Array(places).fill(0);
        g.ask(problem);
        busy = false;
        paint();
      }
      function submit() {
        if (busy || !g.live) return;
        busy = true;
        if (value() === problem.answer) {
          g.right(problem);
          g.banner(problem.full);
          todo.textContent = 'Right! You uncovered a piece.';
          const tile = order.pop();
          if (tile) {
            found.textContent = `${cols * rows - order.length} of ${cols * rows} pieces uncovered`;
            tile.classList.add('open');
            g.sparkleAt(tile);
          }
          g.after(1, ask);
        } else {
          g.wrong(problem);
          todo.textContent = `Not quite. Here is ${MG.engine.fmt(problem.answer)} in blocks.`;
          let n = problem.answer; // show the answer in blocks
          if (places === 1) count[0] = n;
          else count = count.map(() => { const d = n % 10; n = Math.floor(n / 10); return d; });
          paint();
          g.after(2.6, ask);
        }
      }
      function end() {
        todo.textContent = '';
        order.forEach((t) => t.classList.add('open'));
        g.banner(`It's ${pic.name}!`);
        g.sparkleAt(covers);
        g.finish(2.6);
      }
      ask();
      return {
        key(e) {
          if (e.key === 'Enter' && document.activeElement === document.body) { submit(); return true; }
          return false;
        },
      };
    },
  });
})();
