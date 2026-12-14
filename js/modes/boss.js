/* Boss Battle: pick an attack, type the answer. Harder problems hit harder; a miss lets the boss swing. */
(function () {
  'use strict';
  const MG = window.MG;
  const { h, art, face } = MG.ui;
  const HEARTS = 5;

  MG.play.modes.push({
    id: 'boss', name: 'Boss Battle', blurb: 'Take turns, pick your attack', accent: '#8661c1', best: '2345',
    style: 'type', travel: 3,
    how: 'Pick an attack, then type the answer. The harder one hits twice as hard. A miss lets the boss swing.',
    create(g) {
      const { round } = g;
      let bossNo = 0, full = 0, hp = 0, hearts = HEARTS, beaten = 0, offers = [], chosen = null, busy = true, focus = 0;

      const hero = h('div', { class: 'fighter hero' }, art(MG.art.avatar(g.profile.avatar)), h('div', { class: 'life', role: 'img' }));
      const boss = h('div', { class: 'fighter boss' }, h('span', { class: 'art' }), h('b'), h('div', { class: 'hp' }, h('i')));
      const moves = h('div', { class: 'moves' });
      const step = h('p', { class: 'step', 'aria-live': 'polite' });
      const hitNote = h('div', { class: 'hit-note', 'aria-hidden': 'true' });
      g.stage.append(h('div', { class: 'arena' }, h('div', { class: 'ring' }, hero, hitNote, boss), step, moves));
      const pad = MG.play.numberPad(g, 'Attack', attack);
      // Until an attack is picked the pad is dimmed, and touching it points back at the two attacks.
      pad.el.addEventListener('click', (e) => {
        if (chosen || busy || !g.live) return;
        e.stopPropagation();
        pickFirst();
      }, true);
      function pickFirst() { act(step, 'nudge'); act(moves, 'lunge'); }
      function picking(on) {
        pad.el.classList.toggle('waiting', on);
        moves.classList.toggle('picking', on);
        step.textContent = on ? 'Pick one of these first!' : 'Now type the answer and press Attack';
      }

      function paint() {
        hero.lastChild.setAttribute('aria-label', `${hearts} of ${HEARTS} hearts`);
        hero.lastChild.innerHTML = Array.from({ length: HEARTS }, (_, i) => MG.art.heart(i < hearts)).join('');
        boss.lastChild.firstChild.style.width = `${(100 * Math.max(0, hp)) / full}%`;
      }
      function meet() {
        const b = MG.art.boss(bossNo);
        full = hp = 5 + bossNo * 2;
        boss.firstChild.innerHTML = b.html;
        boss.children[1].textContent = b.name;
        boss.className = 'fighter boss enter';
        paint();
      }
      /** How hard a problem is next to another from the same level. */
      const weight = (p) => p.topic ? p.hard : p.par * 1000 + (p.op === 'mul' || p.op === 'div' ? Math.max(p.a, p.b) + Math.min(p.a, p.b) * 12 : Math.max(p.a, p.c) + Math.min(p.b, p.c));

      function turn() {
        pad.clear();
        const p = round.next();
        if (!p) return end();
        const other = round.extra((q) => q.full !== p.full && weight(q) !== weight(p));
        offers = [p, other].filter(Boolean).sort((a, b) => weight(a) - weight(b)).map((q, i) => ({ p: q, power: i + 1 }));
        chosen = null;
        focus = 0;
        g.banner('Pick your attack', 'say');
        picking(true);
        moves.replaceChildren(...offers.map((o, i) => h('button', { class: 'move', onclick: () => choose(i) },
          h('b', null, face(o.p, 200)), h('span', { 'aria-hidden': 'true', html: MG.art.bolt().repeat(o.power) }), h('small', null, `Hits for ${o.power}`))));
        busy = false;
      }
      function choose(i) {
        if (busy || chosen || !g.live) return;
        chosen = offers[i];
        offers.forEach((o) => { if (o !== chosen) round.putBack(o.p); });
        chosen.p.shownAt = g.time;
        [...moves.children].forEach((b, k) => { b.classList.add(k === i ? 'on' : 'off'); b.disabled = true; });
        picking(false);
        g.ask(chosen.p);
      }
      function act(el, cls) {
        el.classList.remove('enter', 'lunge', 'ouch', 'nudge');
        void el.offsetWidth; // restarts the animation
        el.classList.add(cls);
      }
      function say(text) { hitNote.textContent = text; act(hitNote, 'ouch'); }

      function attack(n) {
        if (busy) return;
        if (!chosen) return;
        busy = true;
        step.textContent = '';
        const { p, power } = chosen;
        if (MG.topics.isRight(p, n)) {
          hp -= power;
          g.right(p);
          g.solved(p);
          act(hero, 'lunge'); act(boss, 'ouch');
          say(`−${power}`);
          g.sparkleAt(boss.firstChild);
          paint();
          if (hp <= 0) {
            beaten++;
            bossNo++;
            boss.classList.add('down');
            g.banner('Boss beaten!', 'say');
            hearts = Math.min(HEARTS, hearts + 1);
            g.after(1.4, () => { if (round.over) end(); else { meet(); g.after(0.6, turn); } });
          } else g.after(1.1, turn);
        } else {
          hearts--;
          pad.shake();
          g.wrong(p);
          g.after(0.5, () => { act(boss, 'lunge'); act(hero, 'ouch'); paint(); });
          g.after(2.3, hearts > 0 ? turn : end);
        }
      }
      function end() {
        busy = true;
        step.textContent = '';
        moves.replaceChildren();
        g.banner(beaten ? `${beaten} ${beaten === 1 ? 'boss' : 'bosses'} beaten!` : hearts > 0 ? 'The boss ran away!' : 'Good fight! Try again?', 'say');
        g.finish(1.8);
      }
      meet();
      turn();

      return {
        key(e) {
          if (!chosen && !busy) {
            const d = { ArrowLeft: 0, ArrowRight: 1 }[e.key];
            if (d !== undefined) { focus = Math.min(d, offers.length - 1); moves.children[focus].focus(); return true; }
            if (e.key === 'Enter' || e.key === ' ') { if (!e.repeat) choose(focus); return true; }
            if (/^\d$/.test(e.key)) { pickFirst(); return true; }
            return false;
          }
          return pad.key(e);
        },
      };
    },
  });
})();
