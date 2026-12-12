/* Asteroid Blaster: turn the ship and shoot the rock with the right answer. */
(function () {
  'use strict';
  const MG = window.MG;

  MG.play.modes.push({
    id: 'asteroid', name: 'Asteroid Blaster', blurb: 'Shoot the right rock', accent: '#ffc531', fast: true, dark: true,
    style: 'choice', travel: 2.5, canvas: true,
    how: 'Shoot the rock with the right answer. Tap a rock, or turn with the arrow keys and fire with space.',
    create(g) {
      const speed = { off: 9, relaxed: 20, fast: 42 }[g.recipe.timer];
      const color = MG.art.look(g.profile, 'ship');
      const sky = Array.from({ length: 70 }, () => [Math.random(), Math.random(), 0.6 + Math.random() * 1.4]);
      let rocks = [], chips = [], shots = [], angle = -Math.PI / 2, aim = null, problem = null, busy = true, cooling = 0;
      const held = new Set();
      const ship = () => [g.W / 2, g.H / 2];
      const size = (n) => Math.max(26, Math.min(56, Math.min(g.W, g.H) * (n > 4 ? 0.095 : 0.115)));

      function outline() {
        return Array.from({ length: 10 }, (_, i) => [(i / 10) * Math.PI * 2, 0.86 + Math.random() * 0.22]);
      }
      function ask() {
        problem = g.round.next();
        if (!problem) return g.finish();
        g.ask(problem);
        const values = g.round.choices(problem), r = size(values.length), turn = Math.random() * 6.3;
        rocks = values.map((value, i) => {
          const a = turn + (i / values.length) * Math.PI * 2, way = Math.random() * 6.3;
          return {
            value, r, shape: outline(), spin: Math.random() * 6, turn: (Math.random() - 0.5) * 0.6, fade: 1, glow: false,
            x: g.W / 2 + Math.cos(a) * (g.W / 2 - r * 1.3), y: g.H / 2 + Math.sin(a) * (g.H / 2 - r * 1.2),
            vx: Math.cos(way) * speed, vy: Math.sin(way) * speed,
          };
        });
        shots = [];
        busy = false;
      }
      function fire(target) {
        if (busy || cooling > 0) return;
        cooling = 0.22;
        const [x, y] = ship();
        MG.ui.sfx('shoot');
        shots.push({ x, y, a: angle, target });
      }
      function hit(rock, shot) {
        busy = true;
        shots = [];
        g.sparkle(rock.x, rock.y);
        if (rock.value === problem.answer) {
          rocks = rocks.filter((r) => r !== rock);
          rocks.forEach((r) => { r.leaving = true; });
          g.right(problem);
          g.after(0.7, ask);
        } else {
          rocks = rocks.filter((r) => r !== rock);
          for (const side of [-1, 1]) { // a wrong hit splits the rock in two
            const a = shot.a + side * 0.9;
            chips.push({ x: rock.x, y: rock.y, r: rock.r * 0.55, shape: outline(), spin: 0, turn: side * 2, vx: Math.cos(a) * 70, vy: Math.sin(a) * 70, fade: 1 });
          }
          rocks.forEach((r) => { if (r.value === problem.answer) r.glow = true; });
          g.wrong(problem);
          g.after(2, ask);
        }
      }
      /** Keep rocks on screen, off the ship and off each other, so every answer stays readable. */
      function drift(dt) {
        const [sx, sy] = ship();
        for (const r of rocks) {
          r.x += r.vx * dt; r.y += r.vy * dt; r.spin += r.turn * dt;
          if (r.leaving) r.fade = Math.max(0, r.fade - dt * 2);
          if (r.x < r.r && r.vx < 0 || r.x > g.W - r.r && r.vx > 0) r.vx *= -1;
          if (r.y < r.r && r.vy < 0 || r.y > g.H - r.r && r.vy > 0) r.vy *= -1;
          push(r, sx, sy, r.r + 44);
        }
        for (let i = 0; i < rocks.length; i++) for (let j = i + 1; j < rocks.length; j++) {
          const a = rocks[i], b = rocks[j], d = Math.hypot(a.x - b.x, a.y - b.y) || 1, over = a.r + b.r + 4 - d;
          if (over > 0) {
            const nx = (a.x - b.x) / d, ny = (a.y - b.y) / d;
            a.x += nx * over / 2; a.y += ny * over / 2; b.x -= nx * over / 2; b.y -= ny * over / 2;
            [a.vx, b.vx] = [b.vx, a.vx]; [a.vy, b.vy] = [b.vy, a.vy];
          }
        }
        for (const r of rocks) { r.x = MG.engine.clamp(r.x, r.r * 0.9, g.W - r.r * 0.9); r.y = MG.engine.clamp(r.y, r.r * 0.9, g.H - r.r * 0.9); }
      }
      function push(r, x, y, min) {
        const dx = r.x - x, dy = r.y - y, d = Math.hypot(dx, dy) || 1;
        if (d >= min) return;
        r.x = x + (dx / d) * min; r.y = y + (dy / d) * min;
        const into = (r.vx * dx + r.vy * dy) / d;
        if (into < 0) { r.vx -= 2 * into * dx / d; r.vy -= 2 * into * dy / d; }
      }
      function drawRock(c, r, fill) {
        c.globalAlpha = r.fade;
        if (r.glow) { c.fillStyle = '#ffc531'; c.beginPath(); c.arc(r.x, r.y, r.r * 1.25, 0, 7); c.fill(); }
        c.fillStyle = fill;
        c.beginPath();
        r.shape.forEach(([a, k], i) => c[i ? 'lineTo' : 'moveTo'](r.x + Math.cos(a + r.spin) * r.r * k, r.y + Math.sin(a + r.spin) * r.r * k));
        c.closePath(); c.fill();
      }
      ask();

      return {
        update(dt) {
          cooling -= dt;
          if (held.has('ArrowLeft')) angle -= 2.8 * dt;
          if (held.has('ArrowRight')) angle += 2.8 * dt;
          if (aim) angle = Math.atan2(aim.y - g.H / 2, aim.x - g.W / 2);
          drift(dt);
          for (const k of chips) { k.x += k.vx * dt; k.y += k.vy * dt; k.spin += k.turn * dt; k.fade -= dt * 0.6; }
          chips = chips.filter((k) => k.fade > 0);
          for (const s of shots.slice()) {
            const t = s.target;
            if (t) s.a = Math.atan2(t.y - s.y, t.x - s.x); // a tap picks one rock, so the shot passes by the others
            for (let i = 0; i < 3 && shots.includes(s); i++) {
              s.x += Math.cos(s.a) * 300 * dt; s.y += Math.sin(s.a) * 300 * dt;
              const r = (t ? [t] : rocks).find((q) => Math.hypot(q.x - s.x, q.y - s.y) < q.r);
              if (r && !busy) hit(r, s);
            }
            if (s.x < -20 || s.y < -20 || s.x > g.W + 20 || s.y > g.H + 20) shots = shots.filter((q) => q !== s);
          }
        },
        draw(c) {
          c.fillStyle = '#6f82bd';
          for (const [x, y, r] of sky) { c.beginPath(); c.arc(x * g.W, y * g.H, r, 0, 7); c.fill(); }
          chips.forEach((k) => drawRock(c, k, '#7886ac'));
          for (const r of rocks) {
            if (busy && !r.glow && !r.leaving) r.fade = 0.4;
            drawRock(c, r, '#b9c4e0');
            MG.play.label(c, MG.engine.fmt(r.value), r.x, r.y, r.r * 0.95, '#14204a', r.r * 1.55);
          }
          c.globalAlpha = 1;
          c.fillStyle = '#ffe08a';
          for (const s of shots) { c.beginPath(); c.arc(s.x, s.y, 6, 0, 7); c.fill(); }
          const [x, y] = ship();
          c.strokeStyle = 'rgba(143,183,255,.35)'; c.lineWidth = 3;
          c.beginPath(); c.arc(x, y, 38, 0, 7); c.stroke();
          c.save();
          c.translate(x, y); c.rotate(angle + Math.PI / 2);
          c.setLineDash([3, 12]); c.strokeStyle = 'rgba(255,255,255,.4)';
          c.beginPath(); c.moveTo(0, -44); c.lineTo(0, -110); c.stroke(); c.setLineDash([]);
          c.fillStyle = color; c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineJoin = 'round';
          c.beginPath(); c.moveTo(0, -27); c.lineTo(19, 20); c.lineTo(0, 10); c.lineTo(-19, 20); c.closePath(); c.fill(); c.stroke();
          c.restore();
        },
        pointer(type, x, y) {
          if (type === 'up') return;
          aim = { x, y };
          angle = Math.atan2(y - g.H / 2, x - g.W / 2);
          if (type === 'down') fire(rocks.find((r) => Math.hypot(r.x - x, r.y - y) < r.r + 10));
        },
        key(e) {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            aim = null;
            held.add(e.key);
            const up = (u) => { if (u.key === e.key) { held.delete(e.key); window.removeEventListener('keyup', up); } };
            if (!e.repeat) window.addEventListener('keyup', up);
            return true;
          }
          if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'Enter') { if (!e.repeat) fire(null); return true; }
          return false;
        },
        resize(old) {
          const r = size(rocks.length);
          rocks.forEach((k) => { k.x *= g.W / old.W; k.y *= g.H / old.H; k.r = r; });
        },
      };
    },
  });
})();
