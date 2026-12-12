/* Go Fishing: fish swim by carrying answers; drop the line on the right one. */
(function () {
  'use strict';
  const MG = window.MG;
  const COLORS = ['#e8553a', '#2468c9', '#7a52b8', '#c23b7c', '#a8620a'];

  MG.play.modes.push({
    id: 'fishing', name: 'Go Fishing', blurb: 'Hook the right fish', accent: '#4cc3d9', best: 'K12',
    style: 'choice', travel: 5, canvas: true,
    how: 'Catch the fish with the right answer. Tap a fish, or move with the arrow keys and drop the line with space.',
    create(g) {
      const pace = { off: 0.05, relaxed: 0.085, fast: 0.15 }[g.recipe.timer]; // screen widths per second
      const me = MG.play.sprite(MG.art.avatar(g.profile.avatar));
      let fish = [], lanes = 1, problem = null, busy = true, caught = 0;
      let boat = 0.5, goal = 0.5, hook = 0, phase = 'idle', target = null, held = 0, onHook = null;
      const top = () => g.H * 0.24; // the waterline
      const rodX = () => boat * g.W + size() * 0.9;
      const size = () => Math.max(26, Math.min(54, g.W / 9, g.H * 0.075));
      const laneY = (f) => top() + (g.H - top()) * ((f.lane + 0.75) / (lanes + 0.4));

      function ask() {
        problem = g.round.next();
        if (!problem) return g.finish();
        g.ask(problem);
        const values = g.round.choices(problem, Math.min(5, MG.engine.choiceCount(g.recipe)));
        lanes = values.length;
        fish = values.map((value, lane) => ({
          value, lane, color: COLORS[lane], x: (lane * 0.37 + Math.random() * 0.2) % 1, dir: lane % 2 ? -1 : 1,
          v: pace * (0.8 + Math.random() * 0.5), glow: false, gone: false,
        }));
        onHook = null;
        busy = false;
      }
      function cast(f) {
        if (busy || phase !== 'idle') return;
        target = f;
        phase = 'down';
        hook = 0;
        MG.ui.sfx('tap');
      }
      function bite(f) {
        phase = 'up';
        busy = true;
        if (f.value === problem.answer) {
          onHook = f;
          caught++;
          g.right(problem);
          g.sparkle(f.x * g.W, laneY(f));
          g.after(1.2, ask);
        } else {
          f.gone = true; // wriggles free and swims off
          fish.forEach((q) => { if (q.value === problem.answer) q.glow = true; });
          g.wrong(problem);
          g.after(2.1, ask);
        }
      }
      ask();

      return {
        update(dt) {
          for (const f of fish) {
            if (f === onHook) continue;
            f.x += f.dir * f.v * (f.gone ? 9 : f.glow ? 0.3 : 1) * dt;
            const edge = size() * 1.5 / g.W;
            if (!f.gone) { if (f.x > 1 + edge) f.x = -edge; if (f.x < -edge) f.x = 1 + edge; }
          }
          if (held) goal = MG.engine.clamp(boat + held * 0.06, 0.05, 0.95);
          if (target && phase === 'down') goal = MG.engine.clamp(target.x - size() * 0.9 / g.W, -0.1, 1.1);
          const step = (target ? 1.6 : 0.8) * dt;
          boat += MG.engine.clamp(goal - boat, -step, step);

          if (phase === 'down') {
            if (Math.abs(goal - boat) < 0.02 || hook > 0) hook += g.H * 0.9 * dt;
            // A tapped fish is followed, so the line passes by the others; a free cast hooks whatever it meets.
            if (target) hook = Math.min(hook, laneY(target) - top());
            const tip = top() + hook;
            const hit = (target ? [target] : fish).find((f) => Math.abs(f.x * g.W - rodX()) < size() && Math.abs(laneY(f) - tip) < size() * 0.6);
            if (hit) bite(hit);
            else if (tip > g.H && !target) phase = 'up';
          } else if (phase === 'up') {
            hook -= g.H * 1.1 * dt;
            if (hook <= 0) { hook = 0; phase = 'idle'; target = null; if (onHook) { fish = fish.filter((f) => f !== onHook); onHook = null; } }
          }
        },
        draw(c) {
          const w = g.W, t = top(), s = size();
          c.fillStyle = '#e6f6ff'; c.fillRect(0, 0, w, t);
          c.fillStyle = '#ffc531'; c.beginPath(); c.arc(w * 0.9, t * 0.35, Math.min(30, t * 0.25), 0, 7); c.fill();
          const sea = c.createLinearGradient(0, t, 0, g.H);
          sea.addColorStop(0, '#8fdcf0'); sea.addColorStop(1, '#3fa3cf');
          c.fillStyle = sea; c.fillRect(0, t, w, g.H - t);
          c.fillStyle = '#e8d29a'; c.beginPath(); c.ellipse(w / 2, g.H + 8, w * 0.7, 26, 0, 0, 7); c.fill();

          const bx = boat * w, by = t - 6 + Math.sin(g.time * 1.6) * 2;
          MG.play.drawSprite(c, me, bx, by - s * 0.9, s * 1.5);
          c.fillStyle = '#c2553a';
          c.beginPath(); c.moveTo(bx - s * 1.3, by - s * 0.2); c.lineTo(bx + s * 1.3, by - s * 0.2); c.lineTo(bx + s * 0.8, by + s * 0.5); c.lineTo(bx - s * 0.8, by + s * 0.5); c.fill();
          for (let i = 0; i < Math.min(caught, 8); i++) { c.fillStyle = COLORS[i % 5]; c.beginPath(); c.ellipse(bx - s + i * s * 0.28, by - s * 0.25, s * 0.16, s * 0.1, 0.5, 0, 7); c.fill(); }
          const rx = rodX(), tip = t + hook;
          c.strokeStyle = '#6b4a2b'; c.lineWidth = 4; c.lineCap = 'round';
          c.beginPath(); c.moveTo(bx + s * 0.3, by - s * 0.5); c.lineTo(rx, by - s * 1.2); c.stroke();
          c.strokeStyle = '#1d2b53'; c.lineWidth = 2;
          c.beginPath(); c.moveTo(rx, by - s * 1.2); c.lineTo(rx, tip); c.stroke();
          c.lineWidth = 3.5; c.beginPath(); c.arc(rx - 6, tip, 6, 0, Math.PI); c.stroke();

          for (const f of fish) {
            const x = f === onHook ? rx : f.x * w, y = f === onHook ? tip + s * 0.5 : laneY(f) + Math.sin(g.time * 2 + f.lane) * 3;
            c.globalAlpha = busy && !f.glow && f !== onHook ? 0.4 : 1;
            c.save(); c.translate(x, y);
            if (f.glow) { c.fillStyle = '#ffc531'; c.beginPath(); c.ellipse(0, 0, s * 1.35, s, 0, 0, 7); c.fill(); }
            c.scale(f.dir, 1);
            c.fillStyle = f.color;
            c.beginPath(); c.moveTo(-s * 0.8, 0); c.lineTo(-s * 1.4, -s * 0.5); c.lineTo(-s * 1.4, s * 0.5); c.fill();
            c.beginPath(); c.ellipse(0, 0, s, s * 0.66, 0, 0, 7); c.fill();
            c.fillStyle = '#fff'; c.beginPath(); c.arc(s * 0.7, -s * 0.16, s * 0.14, 0, 7); c.fill();
            c.fillStyle = '#1d2b53'; c.beginPath(); c.arc(s * 0.73, -s * 0.16, s * 0.07, 0, 7); c.fill();
            c.restore();
            MG.play.label(c, MG.engine.fmt(f.value), x - f.dir * s * 0.14, y, s * 0.8, '#fff', s * 1.25);
            c.globalAlpha = 1;
          }
        },
        pointer(type, x, y) {
          if (type !== 'down' || busy || phase !== 'idle') return;
          const f = fish.find((q) => Math.abs(q.x * g.W - x) < size() * 1.3 && Math.abs(laneY(q) - y) < size());
          if (!f) goal = MG.engine.clamp((x - size() * 0.9) / g.W, 0.05, 0.95);
          if (f || y > top()) cast(f || null);
        },
        key(e) {
          const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
          if (d) {
            held = d;
            const up = (u) => { if (u.key === e.key) { if (held === d) { held = 0; goal = boat; } window.removeEventListener('keyup', up); } };
            if (!e.repeat) window.addEventListener('keyup', up);
            return true;
          }
          if (e.key === ' ' || e.key === 'ArrowDown' || e.key === 'Enter') { if (!e.repeat) { goal = boat; cast(null); } return true; }
          return false;
        },
      };
    },
  });
})();
