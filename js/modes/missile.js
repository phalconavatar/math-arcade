/* Missile Defense: type the answer to a falling problem to shoot it down before it reaches a city. */
(function () {
  'use strict';
  const MG = window.MG;
  const WAVE = 4;       // missiles per wave
  const BLAST = 0.35;   // seconds for an interceptor to arrive
  const DIVE = 1.6;     // seconds for a missed missile to come down, long enough to read its answer

  MG.play.modes.push({
    id: 'missile', name: 'Missile Defense', blurb: 'Type answers, save the cities', accent: '#ff7a59', fast: true, dark: true,
    style: 'type', travel: 3, canvas: true,
    how: 'Type the answer to a falling problem, then press Fire. A wrong answer lets the missile land!',
    create(g) {
      const { round } = g;
      const style = MG.art.look(g.profile, 'city');
      const parts = MG.art.cityPath[style].map(([fill, d]) => [fill, new Path2D(d)]);
      const little = g.recipe.choices === 3 || (g.recipe.maxAnswer <= 10 && g.recipe.ops.every((o) => o === 'add' || o === 'sub'));
      const sky = Array.from({ length: 60 }, () => [Math.random(), Math.random() * 0.8, 0.6 + Math.random() * 1.2]);
      const cities = Array.from({ length: 4 }, () => ({ up: true, smoke: 0 }));
      let missiles = [], beams = [], wave = 0, toSpawn = 0, wait = 1.2, last = null;

      const pad = MG.play.numberPad(g, 'Fire', fire);

      const groundY = () => g.H - 8;
      const cityX = (i) => ((i + 0.5) / cities.length) * g.W;
      const cityScale = () => Math.min(1.5, g.W / 360, g.H / 260);
      const alive = () => missiles.filter((m) => m.state === 'falling');

      function nextWave() {
        wave++;
        toSpawn = WAVE;
        g.banner(`Wave ${wave}`, 'say');
        const lost = cities.find((c) => !c.up);
        if (wave > 1 && lost) lost.up = true; // one city is rebuilt between waves
      }
      /** More missiles at once, and faster, as waves go by. */
      const atOnce = () => (g.recipe.timer === 'off' || little ? Math.min(2, Math.ceil(wave / 2)) : Math.min(3, Math.ceil(wave / 1.5)));
      function spawn() {
        const p = round.next();
        if (!p) { toSpawn = 0; return; }
        const taken = missiles.filter((m) => m.state !== 'hit').map((m) => m.city);
        const open = cities.map((_, i) => i).filter((i) => cities[i].up);
        const city = MG.engine.pick(Math.random, open.filter((i) => !taken.includes(i)).concat(open.every((i) => taken.includes(i)) ? open : []));
        const base = { off: 45 + p.par * 3, relaxed: 13 + p.par * 2.2, fast: 8 + p.par * 1.5 }[g.recipe.timer];
        const fall = (base * (1 + 0.3 * (atOnce() - 1))) / (1 + 0.07 * (wave - 1));
        missiles.push({ p, city, fall, t: 0, pic: p.sight && MG.play.sightSprite(p, 200), fromX: cityX(city) / g.W + (Math.random() - 0.5) * 0.16, state: 'falling' });
        toSpawn--;
        wait = Math.max(1.6, p.par * 0.5);
      }
      function at(m) {
        const k = Math.min(1, m.t / m.fall), top = 18, bottom = groundY() - 34 * cityScale();
        const fx = MG.engine.clamp(m.fromX, 0.05, 0.95) * g.W;
        return [fx + (cityX(m.city) - fx) * k, top + (bottom - top) * k];
      }

      function fire(n) {
        const targets = alive().sort((a, b) => at(b)[1] - at(a)[1]);
        if (!targets.length) return;
        const m = targets.find((x) => MG.topics.isRight(x.p, n));
        if (m) {
          m.state = 'hit';
          beams.push({ m, t: 0 });
          MG.ui.sfx('shoot');
          g.right(m.p);
        } else {
          pad.shake();
          giveUp(targets[0]);
        }
        settle();
      }
      /** A miss shows the answer on the missile while it dives onto its city. */
      function giveUp(m) {
        m.state = 'diving';
        m.dive = Math.max(1, (m.fall - m.t) / DIVE); // how many times faster than before it falls
        miss(m);
      }
      function miss(m) {
        g.wrong(m.p);
        last = m.p;
        g.after(2, () => { if (last === m.p) g.banner(''); });
      }
      /** Kids take missiles one at a time, so the clock for the others starts over after each answer. */
      function settle() { alive().forEach((m) => { m.p.shownAt = Math.max(m.p.shownAt, g.time); }); }
      function land(m) {
        missiles = missiles.filter((x) => x !== m);
        cities[m.city].up = false;
        cities[m.city].smoke = 1.5;
        if (m.state === 'falling') { miss(m); settle(); } // a diving one was already counted as a miss
        // Anything still heading for that city picks another one.
        if (!cities.some((c) => c.up)) g.finish(2);
        else missiles.forEach((x) => { if (x.state !== 'hit' && !cities[x.city].up) x.city = cities.findIndex((c) => c.up); });
      }
      nextWave();

      return {
        update(dt) {
          wait -= dt;
          for (const c of cities) c.smoke = Math.max(0, c.smoke - dt);
          for (const m of missiles.slice()) {
            if (m.state === 'hit') continue;
            m.t += dt * (m.dive || 1);
            if (m.t >= m.fall) { land(m); if (g.ended) return; }
          }
          for (const b of beams) {
            b.t += dt;
            if (b.t >= BLAST && !b.done) {
              b.done = true;
              g.sparkle(...at(b.m));
              missiles = missiles.filter((m) => m !== b.m);
            }
          }
          beams = beams.filter((b) => !b.done);
          if (toSpawn > 0 && wait <= 0 && alive().length < atOnce()) spawn();
          if (!toSpawn && !missiles.length) {
            if (round.over) g.finish();
            else { nextWave(); wait = 1.2; }
          }
        },
        draw(c) {
          c.fillStyle = '#6f82bd';
          for (const [x, y, r] of sky) { c.beginPath(); c.arc(x * g.W, y * g.H, r, 0, 7); c.fill(); }
          c.fillStyle = '#2a3b78';
          c.fillRect(0, groundY(), g.W, 8);
          const s = cityScale();
          cities.forEach((city, i) => {
            c.save();
            c.translate(cityX(i) - 30 * s, groundY() - 44 * s);
            c.scale(s, s);
            if (city.up) parts.forEach(([fill, path]) => { c.fillStyle = fill; c.fill(path); });
            else {
              c.fillStyle = '#44558f';
              c.beginPath(); c.moveTo(4, 44); c.lineTo(14, 34); c.lineTo(24, 40); c.lineTo(36, 32); c.lineTo(56, 44); c.fill();
            }
            if (city.smoke) { c.globalAlpha = city.smoke / 2; c.fillStyle = '#cfd8f5'; for (const k of [14, 30, 46]) { c.beginPath(); c.arc(k, 30 - (1.5 - city.smoke) * 16, 9, 0, 7); c.fill(); } }
            c.restore();
          });
          for (const b of beams) {
            const [x, y] = at(b.m), k = Math.min(1, b.t / BLAST), bx = g.W / 2, by = groundY();
            c.strokeStyle = '#8ff0d0'; c.lineWidth = 5; c.lineCap = 'round';
            c.beginPath(); c.moveTo(bx + (x - bx) * Math.max(0, k - 0.4), by + (y - by) * Math.max(0, k - 0.4)); c.lineTo(bx + (x - bx) * k, by + (y - by) * k); c.stroke();
          }
          const size = Math.max(19, Math.min(30, g.W / 22));
          for (const m of missiles) {
            const [x, y] = at(m);
            const diving = m.state === 'diving';
            const text = m.pic ? (diving ? `= ${MG.topics.show(m.p, m.p.answer)}` : '') : diving ? m.p.full : m.p.text;
            c.font = `800 ${size}px sans-serif`;
            const ph = m.pic ? Math.min(g.H * 0.3, 96, (g.W * 0.36 * m.pic.h) / m.pic.w) : 0, pw = m.pic ? (ph * m.pic.w) / m.pic.h : 0;
            const tw = text ? c.measureText(text).width + size * 1.5 : 16, w = tw + pw, hh = m.pic ? ph + 12 : size * (text.includes('/') ? 2.1 : 1.6);
            const lx = MG.engine.clamp(x, w / 2 + 4, g.W - w / 2 - 4);
            const grad = c.createLinearGradient(x, y, x, y - 70);
            grad.addColorStop(0, '#ffc531'); grad.addColorStop(1, 'rgba(255,197,49,0)');
            c.strokeStyle = grad; c.lineWidth = 7; c.lineCap = 'round';
            c.beginPath(); c.moveTo(x, y); c.lineTo(m.fromX * g.W * 0.15 + x * 0.85, y - 70); c.stroke();
            c.fillStyle = diving ? '#ffc531' : '#fff';
            MG.play.roundRect(c, lx - w / 2, y - hh / 2, w, hh, Math.min(hh / 2, 26)); c.fill();
            if (m.pic && m.pic.img.complete) c.drawImage(m.pic.img, lx - w / 2 + 8, y - ph / 2, pw, ph);
            if (text) MG.play.label(c, text, lx + pw / 2, y, size, '#14204a', tw - size * 0.8);
          }
        },
        key: pad.key,
        state: alive, // for tests
      };
    },
  });
})();
