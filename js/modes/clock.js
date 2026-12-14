/* Set the Clock: turn the hands to show a time. */
(function () {
  'use strict';
  const MG = window.MG;
  const { h, art, sfx } = MG.ui;

  MG.play.modes.push({
    id: 'clock', name: 'Set the Clock', blurb: 'Turn the hands to the right time', accent: '#2f80ed', topic: 'time',
    style: 'build', travel: 7,
    how: 'Drag the long blue hand for the minutes and the short red hand for the hour, then press Check.',
    create(g) {
      const { wrap, clockText } = MG.topics;
      const jump = g.recipe.step || 5, snap = Math.min(5, jump); // minutes per button press, and what the dragged hand clicks to
      let t = 0, problem = null, busy = true, held = null;
      const face = h('div', { class: 'big-clock' });
      const step = h('p', { class: 'step', 'aria-live': 'polite' });
      const move = (by, label) => h('button', { class: 'btn plain', 'aria-label': label, onclick: () => nudge(by) }, by < 0 ? '−' : '+');
      g.stage.append(h('div', { class: 'maker' }, step, face,
        h('div', { class: 'dials' },
          h('div', { class: 'dial hour' }, move(-60, 'Hour back'), h('b', null, 'Hour'), move(60, 'Hour forward')),
          h('div', { class: 'dial minute' }, move(-jump, 'Minutes back'), h('b', null, 'Minutes'), move(jump, 'Minutes forward'))),
        h('button', { class: 'btn big go', onclick: submit }, art(MG.art.ui('check')), 'Check')));

      function paint() { face.innerHTML = MG.art.clock(t, 'clock-art'); }
      function nudge(by) {
        if (busy || !g.live) return;
        t = wrap(t + by);
        sfx('tap');
        paint();
      }

      // Dragging: the nearer hand follows the finger, and passing 12 carries the hour along, like a real clock.
      const turnOf = (e) => {
        const r = face.getBoundingClientRect();
        return (Math.atan2(e.clientX - r.left - r.width / 2, r.top + r.height / 2 - e.clientY) / (Math.PI * 2) + 1) % 1;
      };
      const apart = (a, b) => { const d = Math.abs(a - b) % 1; return Math.min(d, 1 - d); };
      function follow(e) {
        const a = turnOf(e);
        let to;
        if (held === 'minute') {
          const now = (Math.round((a * 60) / snap) * snap) % 60;
          to = wrap(t + ((now - (t % 60) + 90) % 60) - 30); // the short way round
        } else to = ((Math.round(a * 12 - (t % 60) / 60) + 12) % 12) * 60 + (t % 60);
        if (to !== t) { t = to; paint(); }
      }
      face.addEventListener('pointerdown', (e) => {
        if (busy || !g.live) return;
        e.preventDefault();
        const r = face.getBoundingClientRect(), a = turnOf(e);
        const far = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) / r.width;
        const toMinute = apart(a, (t % 60) / 60), toHour = apart(a, t / 720);
        // When the hands overlap, the outer part of the clock means the long one.
        held = Math.abs(toMinute - toHour) < 0.03 ? (far > 0.22 ? 'minute' : 'hour') : toMinute < toHour ? 'minute' : 'hour';
        try { face.setPointerCapture(e.pointerId); } catch (err) { /* the finger is already up */ }
      });
      face.addEventListener('pointermove', (e) => { if (held && !busy && g.live) follow(e); });
      for (const type of ['pointerup', 'pointercancel']) face.addEventListener(type, () => { held = null; });

      function ask() {
        problem = g.round.next();
        if (!problem) return g.finish(1);
        if (problem.sight) { g.problem = problem; g.banner(`Set it to ${clockText(problem.answer)}`); } else g.ask(problem);
        if (t === problem.answer) t = wrap(t + 180); // never start on the answer
        step.textContent = problem.sight ? 'Turn the hands, then press Check' : 'Set the clock to the answer';
        held = null;
        busy = false;
        paint();
      }
      function submit() {
        if (busy || !g.live) return;
        busy = true;
        if (t === problem.answer) {
          g.right(problem);
          g.banner(problem.sight ? `Yes, ${clockText(t)}!` : problem.full);
          g.sparkleAt(face);
          step.textContent = '';
          g.after(1.1, ask);
        } else {
          step.textContent = `Yours said ${clockText(t)}`;
          g.wrong(problem);
          g.banner(problem.sight ? `This is ${clockText(problem.answer)}` : problem.full, 'reveal');
          t = problem.answer;
          paint();
          g.after(2.8, ask);
        }
      }
      ask();
      return {
        key(e) {
          const by = { ArrowLeft: -jump, ArrowRight: jump, ArrowUp: 60, ArrowDown: -60 }[e.key];
          if (by) { nudge(by); return true; }
          if (e.key === 'Enter' && document.activeElement.tagName !== 'BUTTON') { if (!e.repeat) submit(); return true; }
          return false;
        },
        state: () => ({ t, busy, problem }), // for tests
      };
    },
  });
})();
