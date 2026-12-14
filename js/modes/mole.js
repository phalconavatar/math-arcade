/* Whack-a-Mole: moles pop up holding answers; bonk the right one and leave the rest alone. */
(function () {
  'use strict';
  const MG = window.MG;
  const RISE = 0.22; // seconds to pop up or duck down

  MG.play.modes.push({
    id: 'mole', name: 'Whack-a-Mole', blurb: 'Bonk the right mole', accent: '#a8620a', best: '123', fast: true,
    style: 'choice', travel: 4, canvas: true,
    how: 'Bonk the mole with the right answer before it ducks. Tap it, or use the arrow keys and space.',
    create(g) {
      const stay = { off: 4.5, relaxed: 2.6, fast: 1.5 }[g.recipe.timer];
      // The right mole comes up several times before it counts as missed; with the timer off it never does.
      const visits = { off: Infinity, relaxed: 4, fast: 3 }[g.recipe.timer];
      let moles = [], values = [], problem = null, busy = true, seen = 0, skipped = 0, gap = 0, focus = 0, bonk = null;

      const cols = () => (g.W > g.H * 0.95 ? 3 : 2);
      const rows = () => 6 / cols();
      function spot(i) {
        const n = cols(), w = g.W / n, hh = (g.H * 0.92) / rows();
        return { x: (i % n + 0.5) * w, y: g.H * 0.08 + (Math.floor(i / n) + 0.78) * hh, r: Math.min(w * 0.3, hh * 0.33, 78) };
      }
      function ask() {
        problem = g.round.next();
        if (!problem) return g.finish();
        g.ask(problem);
        values = g.round.choices(problem);
        seen = skipped = 0;
        gap = 0.2;
        moles = [];
        busy = false;
      }
      function popUp() {
        const { shuffle } = MG.engine;
        const others = shuffle(Math.random, values.filter((v) => v !== problem.answer));
        const right = skipped > 0 || Math.random() < 0.65; // never more than one turn without the right answer
        const count = Math.min(3, values.length);
        const show = right ? [problem.answer].concat(others.slice(0, count - 1)) : others.slice(0, count);
        if (right) { seen++; skipped = 0; } else skipped++;
        const holes = shuffle(Math.random, [0, 1, 2, 3, 4, 5]);
        const up = stay + problem.par * 0.12;
        moles = show.map((value, i) => ({ value, hole: holes[i], t: 0, up, glow: false, hit: false }));
      }
      const height = (m) => (m.glow ? 1 : Math.max(0, Math.min(1, m.t / RISE, (m.up - m.t) / RISE)));
      function whack(m) {
        if (busy || m.hit) return;
        busy = true;
        m.hit = true;
        const s = spot(m.hole);
        bonk = { x: s.x, y: s.y - s.r * 1.3, t: 0 };
        if (m.value === problem.answer) { g.right(problem); g.sparkle(s.x, s.y - s.r); g.after(0.7, ask); } else miss();
      }
      function miss() {
        busy = true;
        g.wrong(problem);
        let m = moles.find((q) => q.value === problem.answer);
        if (!m) { // pop the right mole up so there is something to see
          const free = [0, 1, 2, 3, 4, 5].find((i) => !moles.some((q) => q.hole === i));
          m = { value: problem.answer, hole: free, t: 0, up: 9 };
          moles.push(m);
        }
        m.glow = true;
        g.after(2, ask);
      }
      ask();

      return {
        update(dt) {
          if (bonk && (bonk.t += dt) > 0.35) bonk = null;
          moles.forEach((m) => { m.t += dt * (m.hit ? 4 : 1); });
          if (busy) return;
          if (moles.length) {
            if (moles.every((m) => m.t >= m.up)) {
              moles = [];
              gap = 0.45;
              if (seen >= visits) miss();
            }
          } else if ((gap -= dt) <= 0) popUp();
        },
        draw(c) {
          c.fillStyle = '#a5dc86'; c.fillRect(0, 0, g.W, g.H);
          c.fillStyle = '#93cf72';
          for (let i = 0; i < 24; i++) { c.beginPath(); c.ellipse(((i * 137) % 100) / 100 * g.W, ((i * 61) % 100) / 100 * g.H, 22, 7, 0, 0, 7); c.fill(); }
          for (let i = 0; i < 6; i++) {
            const { x, y, r } = spot(i), m = moles.find((q) => q.hole === i);
            c.fillStyle = '#6b4a2b'; c.beginPath(); c.ellipse(x, y, r * 1.25, r * 0.42, 0, 0, 7); c.fill();
            if (i === focus) { c.strokeStyle = 'rgba(29,43,83,.35)'; c.lineWidth = 4; c.beginPath(); c.ellipse(x, y, r * 1.4, r * 0.52, 0, 0, 7); c.stroke(); }
            if (m && height(m) > 0) {
              c.save();
              c.beginPath(); c.rect(x - r * 2, y - r * 4, r * 4, r * 4); c.ellipse(x, y, r * 1.25, r * 0.42, 0, 0, 7); c.clip();
              const top = y - r * 1.75 * height(m) + r * 0.1;
              c.globalAlpha = busy && !m.glow && !m.hit ? 0.45 : 1;
              if (m.glow) { c.fillStyle = '#ffc531'; MG.play.roundRect(c, x - r * 1.05, top - r * 0.15, r * 2.1, r * 3, r); c.fill(); }
              c.fillStyle = '#8d5f3c'; MG.play.roundRect(c, x - r * 0.88, top, r * 1.76, r * 2.6, r * 0.85); c.fill();
              for (const side of [-1, 1]) {
                c.fillStyle = '#fff'; c.beginPath(); c.arc(x + side * r * 0.3, top + r * 0.45, r * 0.15, 0, 7); c.fill();
                c.fillStyle = '#1d2b53'; c.beginPath(); c.arc(x + side * r * 0.3, top + r * 0.47, r * 0.08, 0, 7); c.fill();
              }
              c.fillStyle = '#ff9ec4'; c.beginPath(); c.ellipse(x, top + r * 0.66, r * 0.14, r * 0.1, 0, 0, 7); c.fill();
              c.fillStyle = '#fff8ea'; c.strokeStyle = '#6b4a2b'; c.lineWidth = 3;
              const text = g.show(m.value), tall = text.includes('/'); // a fraction needs a taller sign
              MG.play.roundRect(c, x - r * 0.95, top + r * (tall ? 0.76 : 0.85), r * 1.9, r * (tall ? 1 : 0.82), r * 0.16); c.fill(); c.stroke();
              MG.play.label(c, text, x, top + r * (tall ? 1.24 : 1.26), r * (tall ? 0.58 : 0.72), '#1d2b53', r * 1.7);
              c.restore();
            }
            c.fillStyle = '#835b38'; c.beginPath(); c.ellipse(x, y + r * 0.2, r * 1.25, r * 0.34, 0, 0, Math.PI); c.fill();
          }
          if (bonk) {
            c.save(); c.translate(bonk.x + 34, bonk.y - 10); c.rotate(-1.1 + Math.min(1, bonk.t / 0.12) * 1.1 - 0.6);
            c.fillStyle = '#6b4a2b'; c.fillRect(-5, -6, 60, 11);
            c.fillStyle = '#2468c9'; MG.play.roundRect(c, -26, -30, 36, 58, 10); c.fill();
            c.restore();
          }
        },
        pointer(type, x, y) {
          if (type !== 'down') return;
          const m = moles.find((q) => { const s = spot(q.hole); return height(q) > 0.3 && Math.abs(x - s.x) < s.r * 1.2 && y < s.y + s.r * 0.5 && y > s.y - s.r * 2.1; });
          if (m) whack(m);
        },
        key(e) {
          const n = cols(), move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -n, ArrowDown: n }[e.key];
          if (move) { focus = (focus + move + 6) % 6; return true; }
          if (e.key === ' ' || e.key === 'Enter') {
            const m = moles.find((q) => q.hole === focus && height(q) > 0.3);
            if (m && !e.repeat) whack(m);
            return true;
          }
          return false;
        },
      };
    },
  });
})();
