/* Balloon Pop: pop the balloon with the right answer before it drifts off. */
(function () {
  'use strict';
  const MG = window.MG;
  const COLORS = ['#e8553a', '#2468c9', '#0f8a72', '#7a52b8', '#c23b7c', '#a8620a'];

  MG.play.modes.push({
    id: 'balloon', best: 'K1', name: 'Balloon Pop', blurb: 'Pop the right balloon', accent: '#ff7a59',
    style: 'choice', travel: 2.5, canvas: true,
    how: 'Pop the balloon with the right answer before it floats away. Tap it, or use the arrow keys and space.',
    create(g) {
      let balloons = [], problem = null, busy = true, focus = -1;

      function ask() {
        problem = g.round.next();
        if (!problem) return g.finish();
        g.ask(problem);
        const values = g.round.choices(problem);
        const slot = g.W / values.length, r = Math.max(26, Math.min(62, slot * 0.4, g.H * 0.13));
        const colors = MG.engine.shuffle(Math.random, COLORS);
        // With the timer off balloons rise slowly and come around again instead of drifting off for good.
        const rise = { off: 22, relaxed: 12 + problem.par * 1.2, fast: 6 + problem.par * 0.9 }[g.recipe.timer];
        balloons = values.map((value, i) => ({
          value, r, color: colors[i % colors.length], fx: (i + 0.5) / values.length,
          y: g.H * (0.72 + 0.3 * ((i * 2) % 3) / 2), v: (g.H + r * 2) / rise, sway: Math.random() * 6, popped: false, glow: false,
        }));
        focus = -1;
        busy = false;
      }
      const pos = (b) => [b.fx * g.W + Math.sin(g.time * 1.3 + b.sway) * Math.min(12, b.r * 0.2), b.y];

      function pop(b) {
        if (busy) return;
        busy = true;
        b.popped = true;
        g.sparkle(...pos(b));
        if (b.value === problem.answer) { g.right(problem); g.after(0.7, ask); } else miss();
      }
      function miss() {
        busy = true;
        g.wrong(problem);
        balloons.forEach((b) => { if (b.value === problem.answer) { b.glow = true; b.y = Math.max(b.y, b.r * 1.6); } });
        g.after(2, ask);
      }
      ask();

      return {
        update(dt) {
          for (const b of balloons) {
            if (!b.glow) b.y -= b.v * dt;
            if (b.y < -b.r * 1.3 && !b.popped && !busy) {
              if (g.recipe.timer === 'off') b.y = g.H + b.r * 1.3;
              else if (b.value === problem.answer) miss();
            }
          }
        },
        draw(c) {
          balloons.forEach((b, i) => {
            if (b.popped) return;
            const [x, y] = pos(b), r = b.r;
            c.globalAlpha = busy && !b.glow ? 0.35 : 1;
            c.strokeStyle = '#8a94b5'; c.lineWidth = 2.5;
            c.beginPath(); c.moveTo(x, y + r * 1.15); c.quadraticCurveTo(x + 8, y + r * 1.6, x - 3, y + r * 2.1); c.stroke();
            if (b.glow || i === focus) {
              c.fillStyle = '#ffc531';
              c.beginPath(); c.ellipse(x, y, r + 8, r * 1.15 + 8, 0, 0, 7); c.fill();
            }
            c.fillStyle = b.color;
            c.beginPath(); c.ellipse(x, y, r, r * 1.15, 0, 0, 7); c.fill();
            c.fillStyle = 'rgba(255,255,255,.45)';
            c.beginPath(); c.ellipse(x - r * 0.42, y - r * 0.6, r * 0.14, r * 0.22, 0.5, 0, 7); c.fill();
            MG.play.label(c, MG.engine.fmt(b.value), x, y, r * 0.95, '#fff', r * 1.6);
            c.globalAlpha = 1;
          });
        },
        pointer(type, x, y) {
          if (type !== 'down') return;
          const hit = balloons.filter((b) => !b.popped).map((b) => { const [bx, by] = pos(b); return { b, d: Math.hypot(x - bx, (y - by) / 1.15) }; })
            .sort((p, q) => p.d - q.d)[0];
          if (hit && hit.d < hit.b.r + 12) pop(hit.b);
        },
        key(e) {
          const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
          if (step) {
            focus = focus < 0 ? (step > 0 ? 0 : balloons.length - 1) : (focus + step + balloons.length) % balloons.length;
            return true;
          }
          if (e.key === ' ' || e.key === 'Enter') { if (balloons[focus]) pop(balloons[focus]); return true; }
          return false;
        },
        resize(old) { balloons.forEach((b) => { b.y *= g.H / old.H; b.v *= g.H / old.H; b.r = Math.max(26, Math.min(62, (g.W / balloons.length) * 0.4, g.H * 0.13)); }); },
      };
    },
  });
})();
