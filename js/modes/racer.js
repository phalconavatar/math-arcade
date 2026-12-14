/* Math Racer: every right answer is a burst of speed. Race a ghost of your own best lap. */
(function () {
  'use strict';
  const MG = window.MG;
  const LAP = 100;     // lap length
  const MARK = 0.5;    // seconds between recorded ghost positions
  const CRUISE = 2.2;  // speed with no answers at all

  MG.play.modes.push({
    id: 'racer', name: 'Math Racer', blurb: 'Type fast, beat your ghost', accent: '#2f80ed', best: '2345', fast: true,
    style: 'type', travel: 2, canvas: true,
    how: 'Type the answer for a burst of speed. After your first lap, race the ghost of your best one.',
    create(g) {
      const color = MG.art.look(g.profile, 'car');
      const key = g.levelId || 'practice';
      let best = g.profile.ghosts[key] || null; // { secs, marks: distance every half second }
      let problem = null, busy = true, speed = CRUISE, boost = 0, far = 0, spin = 0;
      let lap = 1, dist = 0, lapTime = 0, marks = [0], note = null;
      const pad = MG.play.numberPad(g, 'Go', enter);

      function ask() {
        problem = g.round.next();
        if (!problem) return g.finish(1);
        g.ask(problem);
        busy = false;
      }
      function enter(n) {
        if (busy) return;
        busy = true;
        if (MG.topics.isRight(problem, n)) {
          // Harder problems take longer, so each one pushes the car farther.
          boost = Math.min(9, boost + 3.4 + problem.par * 0.16);
          g.right(problem);
          g.sparkle(carX() - 40, roadY() + 10, 10);
          g.after(0.35, ask);
        } else {
          spin = 0.6;
          pad.shake();
          g.wrong(problem);
          g.after(2, ask);
        }
      }
      /** Where the ghost was at this moment of its lap. */
      function ghostAt(t) {
        const i = Math.floor(t / MARK), m = best.marks;
        if (i >= m.length - 1) return LAP;
        return m[i] + (m[i + 1] - m[i]) * (t / MARK - i);
      }
      function finishLap() {
        const secs = Math.round(lapTime * 10) / 10, won = !best || secs < best.secs;
        note = { text: `Lap ${lap}: ${secs.toFixed(1)} s${won ? (best ? ', new best!' : '') : ''}`, t: 2.6 };
        if (won) {
          best = { secs, marks: marks.concat(LAP).map((d) => Math.round(d * 10) / 10) };
          g.profile.ghosts[key] = best;
        }
        lap++;
        dist -= LAP;
        lapTime = 0;
        marks = [0];
      }
      const carX = () => g.W * 0.36, roadY = () => g.H * 0.7;
      const scale = () => Math.min(1.3, g.W / 520, g.H / 260);
      ask();

      function car(c, x, y, fill, alpha) {
        const s = scale();
        c.save(); c.globalAlpha = alpha; c.translate(x, y); c.scale(s, s);
        c.fillStyle = fill;
        c.beginPath(); c.moveTo(-52, 4); c.lineTo(-46, -14); c.lineTo(-24, -17); c.lineTo(-10, -34); c.lineTo(16, -34); c.lineTo(30, -15); c.lineTo(52, -8); c.lineTo(54, 6); c.closePath(); c.fill();
        c.fillStyle = '#dff1ff'; c.beginPath(); c.moveTo(-16, -17); c.lineTo(-6, -29); c.lineTo(13, -29); c.lineTo(22, -16); c.closePath(); c.fill();
        for (const wx of [-29, 31]) {
          c.fillStyle = '#1d2b53'; c.beginPath(); c.arc(wx, 7, 12, 0, 7); c.fill();
          c.save(); c.translate(wx, 7); c.rotate(far * 1.4); c.fillStyle = '#cfd8f5'; c.fillRect(-7, -2, 14, 4); c.restore();
        }
        c.restore();
      }

      return {
        update(dt) {
          // Boosts fade faster on quick levels, so a steady rhythm always matters.
          const fade = { off: 0.16, relaxed: 0.22, fast: 0.3 }[g.recipe.timer] * (8 / ((problem ? problem.par : 5) + 3));
          boost *= Math.exp(-fade * dt);
          speed += (CRUISE + boost - speed) * Math.min(1, dt * 5);
          dist += speed * dt;
          far += speed * dt;
          lapTime += dt;
          spin = Math.max(0, spin - dt);
          while (marks.length * MARK <= lapTime) marks.push(Math.min(LAP, dist));
          if (dist >= LAP) finishLap();
          if (note && (note.t -= dt) <= 0) note = null;
        },
        draw(c) {
          const w = g.W, y = roadY(), s = scale();
          c.fillStyle = '#bfe3ff'; c.fillRect(0, 0, w, g.H);
          const hill = (base, size, gap, shift, fill) => {
            c.fillStyle = fill;
            for (let x = -((far * shift) % gap) - gap; x < w + gap; x += gap) { c.beginPath(); c.ellipse(x, base, gap * 0.62, size, 0, 0, 7); c.fill(); }
          };
          hill(y, g.H * 0.36, 260, 4, '#a5dc86');
          hill(y, g.H * 0.2, 170, 10, '#7bc950');
          for (let x = -((far * 24) % 210); x < w + 60; x += 210) { // trees
            c.fillStyle = '#8d5f3c'; c.fillRect(x - 4, y - 48 * s, 8, 30 * s);
            c.fillStyle = '#0f8a72'; c.beginPath(); c.arc(x, y - 58 * s, 22 * s, 0, 7); c.fill();
          }
          c.fillStyle = '#4b587f'; c.fillRect(0, y - 20 * s, w, 62 * s);
          c.fillStyle = '#7bc950'; c.fillRect(0, y + 42 * s, w, g.H);
          c.fillStyle = '#fff';
          for (let x = -((far * 40) % 90); x < w; x += 90) c.fillRect(x, y + 10 * s, 46, 5);
          // The finish line slides in as the lap ends.
          const line = carX() + (LAP - dist) * 40;
          if (line < w + 40) for (let r = 0; r < 6; r++) for (let k = 0; k < 2; k++) { c.fillStyle = (r + k) % 2 ? '#1d2b53' : '#fff'; c.fillRect(line + k * 12, y - 20 * s + r * 10.3 * s, 12, 10.5 * s); }

          if (best) {
            const gap = ghostAt(lapTime) - dist, gx = carX() + gap * 14;
            if (gx > -70 && gx < w + 70) car(c, gx, y - 4, '#8693bd', 0.5);
          }
          if (boost > 2.5) { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 4; c.lineCap = 'round'; for (const k of [-24, -8, 8]) { const x = carX() - 64 * s - Math.random() * 12; c.beginPath(); c.moveTo(x, y + k * s); c.lineTo(x - boost * 7, y + k * s); c.stroke(); } }
          car(c, carX() + Math.sin(spin * 40) * spin * 8, y + 18 * s, color, 1);

          // Lap strip: you and the ghost from start to finish.
          const left = 22, wide = w - 44, ty = 22;
          c.strokeStyle = 'rgba(29,43,83,.25)'; c.lineWidth = 10; c.lineCap = 'round';
          c.beginPath(); c.moveTo(left, ty); c.lineTo(left + wide, ty); c.stroke();
          if (best) { c.fillStyle = '#6f7ba6'; c.beginPath(); c.arc(left + (wide * ghostAt(lapTime)) / LAP, ty, 8, 0, 7); c.fill(); }
          c.fillStyle = color; c.strokeStyle = '#1d2b53'; c.lineWidth = 3;
          c.beginPath(); c.arc(left + (wide * Math.min(LAP, dist)) / LAP, ty, 11, 0, 7); c.fill(); c.stroke();
          const text = note ? note.text : best ? `Lap ${lap} · best ${best.secs.toFixed(1)} s` : `Lap ${lap}`;
          MG.play.label(c, text, w / 2, ty + 32, 19, '#1d2b53', w - 40);
        },
        key: pad.key,
      };
    },
  });
})();
