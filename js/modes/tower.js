/* Tower Defense: right answers earn coins; coins build towers that stop critters from reaching the cookies. */
(function () {
  'use strict';
  const MG = window.MG;
  const { h, rich } = MG.ui;
  const PATH = [[-0.05, 0.17], [0.88, 0.17], [0.88, 0.5], [0.12, 0.5], [0.12, 0.83], [0.93, 0.83]];
  const SPOTS = [[0.26, 0.335], [0.5, 0.335], [0.73, 0.335], [0.27, 0.665], [0.5, 0.665], [0.74, 0.665]];
  const COOKIES = 10, PAY = 10;
  const KINDS = {
    pop: { name: 'Popper', cost: 20, color: '#e8553a', reload: 0.75, power: [1, 2, 3.5] },
    ice: { name: 'Freezer', cost: 30, color: '#2f9fd0', reload: 1, power: [0.4, 0.8, 1.2], slow: [1.6, 2.2, 3] },
  };
  const price = (kind, level) => [KINDS[kind].cost, KINDS[kind].cost + 10, KINDS[kind].cost + 30][level];
  const CRITTERS = ['#8661c1', '#c23b7c', '#0f8a72', '#a8620a'];

  MG.play.modes.push({
    id: 'tower', name: 'Tower Defense', blurb: 'Earn coins, guard the cookies', accent: '#7bc950', best: '345', fast: true,
    style: 'choice', travel: 2.5, canvas: true,
    how: 'Right answers earn coins. Tap a + to build a tower, and it zaps any critter that walks through its circle. Tap a tower to make it stronger.',
    create(g) {
      let problem = null, busy = true, buttons = [], values = [], coins = 20, kind = 'pop', cookies = COOKIES, focus = -1;
      let towers = SPOTS.map(() => null), critters = [], shots = [], wave = 0, toCome = 0, wait = 6, nope = null;
      let stopped = 0, news = '', newsLeft = 0, ouch = 0;
      const tell = MG.play.stepLine(g);

      const purse = h('b', { class: 'coins', 'aria-live': 'polite' });
      const picks = Object.entries(KINDS).map(([id, k]) =>
        h('button', { class: 'key pick', onclick: () => { if (g.live) choose(id); } }, h('i', { style: `background:${k.color}` }), k.name, h('small', null, String(k.cost))));
      const row = h('div', { class: 'answers' });
      // The problem sits with its answers, away from the map; the shared banner just moves down here.
      g.el.append(h('div', { class: 'pad' }, h('div', { class: 'pad-top' }, purse, picks), g.ui.banner.parentNode, row));
      g.resize();

      function choose(id) { kind = id; Object.keys(KINDS).forEach((k, i) => picks[i].setAttribute('aria-pressed', String(k === id))); }
      function paintCoins() { purse.textContent = String(coins); }
      choose('pop');
      paintCoins();

      // ---- Math: a steady stream of questions along the bottom ----
      /** Bigger problems take longer, so everything else slows down to match. */
      let ease = 1;
      function ask() {
        problem = g.round.next();
        if (!problem) return end(`${cookies} ${cookies === 1 ? 'cookie' : 'cookies'} saved!`);
        ease += ((problem.par + 3) / 8 - ease) * 0.5;
        g.ask(problem);
        values = g.round.choices(problem, Math.min(4, MG.engine.choiceCount(g.recipe)));
        buttons = values.map((n) =>
          h('button', { class: 'key', onclick: (e) => answer(e.currentTarget, n) }, h('span', null, rich(g.show(n)))));
        row.replaceChildren(...buttons);
        busy = false;
      }
      function answer(button, n) {
        if (busy || !g.live) return;
        busy = true;
        const ok = n === problem.answer;
        buttons[values.indexOf(problem.answer)].classList.add('yes');
        if (ok) { coins += PAY; paintCoins(); g.right(problem); } else { button.classList.add('no'); g.wrong(problem); }
        g.after(ok ? 0.45 : 1.8, ask);
      }
      function end(message) {
        busy = true;
        g.banner(message, 'say');
        g.finish(2);
      }

      // ---- The map ----
      const px = ([x, y]) => [x * g.W, y * g.H];
      const unit = () => Math.min(g.W / 9, g.H / 6.2);
      /**
       * Far enough to cover the same stretch of path on any screen. Towers stand between two rows, and on a tall
       * phone those rows are far apart, so the reach has to grow with the gap or the tower can't touch either one.
       */
      const ROW_GAP = SPOTS[0][1] - PATH[0][1];
      const reach = (t) => Math.hypot(ROW_GAP * g.H, (0.12 + t.level * 0.02) * g.W);
      const affords = (i) => coins >= (towers[i] ? (towers[i].level < 2 ? price(towers[i].kind, towers[i].level + 1) : Infinity) : price(kind, 0));
      function headline(text, secs) { news = text; newsLeft = secs; }
      function guide() {
        if (newsLeft > 0) return news;
        if (!towers.some(Boolean)) return 'Tap a + to build a tower';
        if (SPOTS.some((_, i) => affords(i))) return 'Tap a + or a tower to spend your coins';
        return 'Right answers earn coins for towers';
      }
      function along(d) { // 0 to 1 along the path, measured in pixels so corners don't change speed
        const pts = PATH.map(px), legs = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
        let left = d * legs.reduce((a, b) => a + b, 0);
        for (let i = 0; i < legs.length; i++) {
          if (left <= legs[i] || i === legs.length - 1) {
            const k = Math.min(1, left / legs[i]);
            return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k];
          }
          left -= legs[i];
        }
      }
      function build(i) {
        const t = towers[i], cost = t ? (t.level < 2 ? price(t.kind, t.level + 1) : Infinity) : price(kind, 0);
        if (coins < cost) { nope = { i, t: 0.5 }; return; }
        coins -= cost;
        paintCoins();
        if (t) t.level++; else towers[i] = { kind, level: 0, wait: 0, kick: 0 };
        MG.ui.sfx('tap');
        g.sparkle(...px(SPOTS[i]), 8);
      }
      const cross = () => ({ off: 48, relaxed: 30, fast: 21 }[g.recipe.timer]) * ease;
      ask();

      return {
        update(dt) {
          if (nope && (nope.t -= dt) <= 0) nope = null;
          newsLeft -= dt;
          ouch = Math.max(0, ouch - dt);
          tell(guide());
          wait -= dt;
          if (wait <= 0) {
            if (!toCome) { if (!critters.length) { wave++; toCome = 3 + Math.min(7, wave); headline(`Wave ${wave}: here they come!`, 2.5); } }
            if (toCome) {
              const hp = 4 + (wave - 1) * 3.6 + (wave - 1) ** 2 * 0.8; // tuned so careful play keeps most cookies
              critters.push({ d: 0, hp, full: hp, slow: 0, hurt: 0, look: wave % CRITTERS.length, step: Math.random() * 6 });
              toCome--;
              wait = toCome ? 1.7 * ease : 5 * ease;
            }
          }
          for (const q of critters) {
            q.slow = Math.max(0, q.slow - dt);
            q.hurt = Math.max(0, q.hurt - dt);
            q.d += (dt / cross()) * (q.slow ? 0.45 : 1);
            if (q.d >= 1) { q.hp = 0; cookies--; ouch = 0.6; MG.ui.sfx('wrong'); headline('A critter got a cookie!', 2); }
          }
          towers.forEach((t, i) => {
            if (t) t.kick = Math.max(0, t.kick - dt);
            if (!t || (t.wait -= dt) > 0) return;
            const [x, y] = px(SPOTS[i]), k = KINDS[t.kind];
            const near = critters.filter((q) => { const [a, b] = along(q.d); return q.hp > 0 && Math.hypot(a - x, b - y) < reach(t); });
            // Aim at the leader; freezers prefer one that isn't frozen yet.
            const q = near.sort((a, b) => (t.kind === 'ice' ? (a.slow > 0) - (b.slow > 0) : 0) || b.d - a.d)[0];
            if (!q) return;
            t.wait = k.reload;
            t.kick = 0.18;
            q.hurt = 0.15;
            q.hp -= k.power[t.level];
            if (k.slow) q.slow = k.slow[t.level];
            const to = along(q.d);
            shots.push({ from: [x, y - unit() * 0.3], to, t: 0, color: k.color });
            if (q.hp <= 0) {
              stopped++;
              g.sparkle(...to, 16);
              if (stopped === 1) headline('Your tower stopped a critter!', 2.5);
              else if (stopped % 5 === 0) headline(`Your towers stopped ${stopped} critters!`, 2.5);
            }
          });
          shots.forEach((s) => { s.t += dt * 4.5; });
          shots = shots.filter((s) => s.t < 1);
          critters = critters.filter((q) => q.hp > 0);
          if (cookies <= 0) { cookies = 0; end('The cookies are all gone. Good try!'); }
        },
        draw(c) {
          const u = unit();
          c.fillStyle = '#bfe8a3'; c.fillRect(0, 0, g.W, g.H);
          c.lineJoin = 'round'; c.lineCap = 'round';
          for (const [color, wide] of [['#d9b97a', 0.86], ['#f0d9a4', 0.7]]) {
            c.strokeStyle = color; c.lineWidth = u * wide; c.beginPath();
            PATH.map(px).forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.stroke();
          }
          // Each tower's reach, so it's plain which stretch of path it guards.
          SPOTS.forEach((s, i) => {
            if (!towers[i]) return;
            const [x, y] = px(s);
            c.fillStyle = towers[i].kind === 'ice' ? 'rgba(47,159,208,.14)' : 'rgba(232,85,58,.12)';
            c.beginPath(); c.arc(x, y, reach(towers[i]), 0, 7); c.fill();
          });
          SPOTS.forEach((s, i) => {
            const [x, y] = px(s), t = towers[i], shake = nope && nope.i === i ? Math.sin(nope.t * 50) * 5 : 0;
            if (i === focus) { c.strokeStyle = '#2468c9'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, u * 0.62, 0, 7); c.stroke(); }
            if (!t) {
              const can = affords(i), big = u * (can ? 0.44 + Math.sin(g.time * 5) * 0.05 : 0.4); // pulses when it can be built
              c.globalAlpha = can ? 1 : 0.55;
              c.fillStyle = '#fff'; c.beginPath(); c.arc(x + shake, y, big, 0, 7); c.fill();
              MG.play.label(c, '+', x + shake, y, u * 0.6, '#4f7a2c');
              c.globalAlpha = 1;
              return;
            }
            const k = KINDS[t.kind], w = u * (0.5 + t.level * 0.08);
            c.fillStyle = 'rgba(29,43,83,.18)'; c.beginPath(); c.ellipse(x, y + u * 0.34, w * 0.9, u * 0.16, 0, 0, 7); c.fill();
            c.fillStyle = '#eef1fa'; MG.play.roundRect(c, x - w / 2 + shake, y - u * 0.3, w, u * 0.68, u * 0.1); c.fill();
            c.fillStyle = k.color; c.beginPath(); c.arc(x + shake, y - u * 0.3, w * (0.6 + t.kick * 1.2), 0, 7); c.fill();
            for (let n = 0; n <= t.level; n++) { c.fillStyle = '#ffc531'; c.beginPath(); c.arc(x + shake + (n - t.level / 2) * u * 0.17, y + u * 0.2, u * 0.065, 0, 7); c.fill(); }
            if (t.level < 2 && coins >= price(t.kind, t.level + 1)) { // an upgrade is affordable
              c.fillStyle = '#1d2b53'; MG.play.roundRect(c, x + w * 0.45, y - u * 0.75, u * 0.62, u * 0.36, u * 0.1); c.fill();
              MG.play.label(c, `+${price(t.kind, t.level + 1)}`, x + w * 0.45 + u * 0.31, y - u * 0.57, u * 0.25, '#fff');
            }
          });
          for (const q of critters) {
            const [x, y] = along(q.d), r = u * 0.27, bob = Math.abs(Math.sin(g.time * 7 + q.step)) * 4;
            c.fillStyle = q.hurt ? '#fff' : q.slow ? '#7fd4ff' : CRITTERS[q.look];
            c.beginPath(); c.arc(x, y - bob, r, Math.PI, 0); c.lineTo(x + r, y - bob + r * 0.8); c.lineTo(x - r, y - bob + r * 0.8); c.fill();
            for (const s of [-1, 1]) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x + s * r * 0.38, y - bob - r * 0.1, r * 0.28, 0, 7); c.fill(); c.fillStyle = '#1d2b53'; c.beginPath(); c.arc(x + s * r * 0.38 + 1, y - bob - r * 0.05, r * 0.13, 0, 7); c.fill(); }
            if (q.hp < q.full) { c.fillStyle = 'rgba(29,43,83,.35)'; c.fillRect(x - r, y - r * 1.75 - bob, r * 2, 5); c.fillStyle = '#17a589'; c.fillRect(x - r, y - r * 1.75 - bob, r * 2 * (q.hp / q.full), 5); }
          }
          for (const s of shots) {
            c.globalAlpha = 0.5 * (1 - s.t); c.strokeStyle = s.color; c.lineWidth = u * 0.12;
            c.beginPath(); c.moveTo(...s.from); c.lineTo(...s.to); c.stroke(); c.globalAlpha = 1;
            c.fillStyle = s.color; c.beginPath(); c.arc(s.from[0] + (s.to[0] - s.from[0]) * s.t, s.from[1] + (s.to[1] - s.from[1]) * s.t, u * 0.15, 0, 7); c.fill();
          }
          let [cx, cy] = px([0.93, 0.83]);
          cx += Math.sin(ouch * 40) * ouch * 12;
          c.fillStyle = '#c98d4b'; c.beginPath(); c.arc(cx, cy, u * 0.5, 0, 7); c.fill();
          c.fillStyle = '#6b4a2b'; for (const [a, b] of [[-0.25, -0.2], [0.22, -0.28], [0.3, 0.12], [-0.05, 0.32], [-0.32, 0.16]]) { c.beginPath(); c.arc(cx + a * u, cy + b * u, u * 0.07, 0, 7); c.fill(); }
          MG.play.label(c, String(cookies), cx, cy, u * 0.5, '#fff');
          MG.play.label(c, 'Cookies', Math.min(cx, g.W - Math.max(34, u * 0.65)), cy + u * 0.74, Math.max(14, u * 0.28), '#1d2b53');
        },
        pointer(type, x, y) {
          if (type !== 'down') return;
          const i = SPOTS.findIndex((s) => { const [a, b] = px(s); return Math.hypot(a - x, b - y) < Math.max(30, unit() * 0.7); });
          if (i >= 0) build(i);
        },
        key(e) {
          const b = buttons[Number(e.key) - 1];
          if (b) { b.click(); return true; }
          const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 }[e.key];
          if (d) { focus = focus < 0 ? 0 : (focus + d + SPOTS.length) % SPOTS.length; return true; }
          if (e.key === ' ' && focus >= 0) { if (!e.repeat) build(focus); return true; }
          if (e.key === 't' || e.key === 'T') { choose(kind === 'pop' ? 'ice' : 'pop'); return true; }
          return false;
        },
        // For tests: how the game stands.
        state: () => ({ stopped, coins, cookies, wave, towers: towers.map((t) => t && t.level), build, price: (i) => (towers[i] ? (towers[i].level < 2 ? price(towers[i].kind, towers[i].level + 1) : Infinity) : price(kind, 0)) }),
      };
    },
  });
})();
