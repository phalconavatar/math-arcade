/* Jump Up: hop onto the platform with the right answer and climb from the grass to the stars. */
(function () {
  'use strict';
  const MG = window.MG;
  const HOP = 0.5, CLIMB = 0.45;
  // Sky colors on the way up: [top, bottom]
  const SKY = [['#bfe3ff', '#eaf7ff'], ['#7cc0f5', '#c9e8ff'], ['#f79d7a', '#ffe1b0'], ['#4a4fa3', '#b074c4'], ['#14204a', '#34467f']];
  const mix = (a, b, t) => {
    const p = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), A = p(a), B = p(b);
    return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
  };

  MG.play.modes.push({
    id: 'jump', name: 'Jump Up', blurb: 'Hop on the right answer', accent: '#8661c1', best: '1234', fast: true,
    style: 'choice', travel: 2.5, canvas: true,
    how: 'Jump onto the platform with the right answer to climb higher. Tap it, or choose with the arrow keys and press space.',
    create(g) {
      const slide = { off: 0.35, relaxed: 0.8, fast: 1.7 }[g.recipe.timer];
      const hero = MG.play.sprite(MG.art.avatar(g.profile.avatar));
      const clouds = Array.from({ length: 9 }, () => [Math.random(), Math.random(), 0.6 + Math.random() * 0.7]);
      let pads = [], problem = null, busy = true, climbed = 0, height = 0, focus = -1;
      let base = { x: 0.5, w: 0.5 }, hop = null, scroll = null;

      const baseY = () => g.H * 0.84, rowY = () => g.H * 0.4;
      const tall = () => Math.max(20, Math.min(34, g.H * 0.06));
      const deck = () => tall() * (g.recipe.topic === 'fractions' ? 2 : 1.5); // platforms are thicker when they hold fractions
      const who = () => Math.max(48, Math.min(84, g.H * 0.14, g.W * 0.16));
      const padX = (p) => p.x + (p.still ? 0 : Math.sin(g.time * slide + p.phase) * p.room);

      function ask() {
        problem = g.round.next();
        if (!problem) return g.finish();
        g.ask(problem);
        const values = g.round.choices(problem, Math.min(g.W < 520 ? 3 : 4, MG.engine.choiceCount(g.recipe)));
        const slot = 1 / values.length;
        pads = values.map((value, i) => ({ value, x: (i + 0.5) * slot, w: slot * 0.74, room: slot * 0.11, phase: i * 2.1, dy: (i % 2) * 0.1, broken: 0, glow: false }));
        focus = -1;
        busy = false;
      }
      function jump(p) {
        if (busy) return;
        busy = true;
        p.x = padX(p); // hold still while the jump lands
        p.still = true;
        MG.ui.sfx('shoot');
        hop = { from: base.x, to: p.x, rise: baseY() - rowY() + p.dy * g.H, t: 0, pad: p, ok: p.value === problem.answer };
      }
      function landed() {
        const { pad, ok } = hop;
        if (ok) {
          g.right(problem);
          g.sparkle(pad.x * g.W, rowY() - pad.dy * g.H);
          climbed++;
          scroll = { t: 0, pad };
          hop = null;
          g.after(CLIMB + 0.15, ask);
        } else {
          pad.broken = 0.001;
          pads.forEach((q) => { if (q.value === problem.answer) q.glow = true; });
          hop = { from: hop.to, to: base.x, rise: hop.rise, t: 0, falling: true };
          g.wrong(problem);
          g.after(2.1, ask);
        }
      }
      ask();

      return {
        update(dt) {
          for (const p of pads) if (p.broken) p.broken += dt;
          if (hop) {
            hop.t += dt / (hop.falling ? HOP * 1.3 : HOP);
            if (hop.t >= 1) { if (hop.falling) hop = null; else landed(); }
          }
          if (scroll) {
            scroll.t += dt / CLIMB;
            if (scroll.t >= 1) { base = { x: scroll.pad.x, w: scroll.pad.w }; pads = []; scroll = null; }
          }
          height += (climbed - height) * Math.min(1, dt * 4);
        },
        draw(c) {
          const w = g.W, at = Math.min(SKY.length - 1.001, height / 5), i = Math.floor(at), f = at - i;
          const sky = c.createLinearGradient(0, 0, 0, g.H);
          sky.addColorStop(0, mix(SKY[i][0], SKY[i + 1][0], f)); sky.addColorStop(1, mix(SKY[i][1], SKY[i + 1][1], f));
          c.fillStyle = sky; c.fillRect(0, 0, w, g.H);
          const night = Math.max(0, at - 2.4);
          for (const [x, y, s] of clouds) {
            const yy = ((y + height * 0.09) % 1.2 - 0.1) * g.H;
            c.globalAlpha = Math.max(0, 0.75 - night); c.fillStyle = '#fff';
            c.beginPath(); c.arc(x * w, yy, 20 * s, 0, 7); c.arc(x * w + 24 * s, yy - 9 * s, 24 * s, 0, 7); c.arc(x * w + 50 * s, yy, 19 * s, 0, 7); c.fill();
            c.globalAlpha = Math.min(1, night); c.beginPath(); c.arc((x * 1.7 % 1) * w, yy, 2.5 * s, 0, 7); c.fill();
          }
          c.globalAlpha = 1;

          const t = scroll ? Math.min(1, scroll.t) : 0, ease = t * t * (3 - 2 * t);
          const drop = scroll ? (baseY() - (rowY() - scroll.pad.dy * g.H)) * ease : 0;
          const slab = (x, y, ww, color, edge) => {
            const th = tall();
            c.fillStyle = edge; MG.play.roundRect(c, (x - ww / 2) * w, y + 6, ww * w, th, th / 2.4); c.fill();
            c.fillStyle = color; MG.play.roundRect(c, (x - ww / 2) * w, y, ww * w, th, th / 2.4); c.fill();
          };
          if (height < 2) { c.fillStyle = '#7bc950'; c.beginPath(); c.ellipse(w / 2, g.H + 10 + height * 90, w, g.H * 0.12, 0, 0, 7); c.fill(); }
          slab(base.x, baseY() + drop, base.w, '#7bc950', '#4f9a2c');

          pads.forEach((p, k) => {
            if (p.broken > 0.8) return;
            const x = padX(p), y = rowY() - p.dy * g.H + drop + (p.broken ? p.broken * p.broken * 500 : 0);
            c.globalAlpha = p.broken ? 1 - p.broken / 0.8 : busy && !p.glow && !p.still && !(scroll && scroll.pad === p) ? 0.45 : 1;
            if (p.glow || k === focus) { c.fillStyle = p.glow ? '#ffc531' : 'rgba(29,43,83,.55)'; MG.play.roundRect(c, (x - p.w / 2) * w - 6, y - 6, p.w * w + 12, deck() + 18, 14); c.fill(); }
            c.fillStyle = '#b8862f'; MG.play.roundRect(c, (x - p.w / 2) * w, y + 5, p.w * w, deck(), 12); c.fill();
            c.fillStyle = '#fff3c4'; MG.play.roundRect(c, (x - p.w / 2) * w, y, p.w * w, deck(), 12); c.fill();
            MG.play.label(c, g.show(p.value), x * w, y + deck() / 2, tall() * 1.15, '#1d2b53', p.w * w * 0.9);
            c.globalAlpha = 1;
          });

          let x = base.x, y = baseY();
          if (scroll) { x = scroll.pad.x; y = rowY() - scroll.pad.dy * g.H + drop; }
          else if (hop) {
            const k = Math.min(1, hop.t);
            x = hop.from + (hop.to - hop.from) * k;
            y = hop.falling ? baseY() - hop.rise * (1 - k * k) : baseY() - hop.rise * k - Math.sin(k * Math.PI) * g.H * 0.14;
          }
          const bob = hop || scroll ? 0 : Math.abs(Math.sin(g.time * 3)) * 4;
          MG.play.drawSprite(c, hero, x * w, y - who() * 0.45 - bob, who());
          MG.play.label(c, `${climbed}`, 34, g.H - 26, 24, night > 0.3 ? '#fff' : '#1d2b53');
          c.strokeStyle = night > 0.3 ? '#fff' : '#1d2b53'; c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round';
          c.beginPath(); c.moveTo(26, g.H - 50); c.lineTo(34, g.H - 58); c.lineTo(42, g.H - 50); c.stroke();
        },
        pointer(type, x, y) {
          if (type !== 'down') return;
          const p = pads.find((q) => Math.abs(x / g.W - padX(q)) < q.w / 2 + 0.02 && Math.abs(y - (rowY() - q.dy * g.H + deck() / 2)) < tall() * 1.7);
          if (p) jump(p);
        },
        key(e) {
          const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
          if (d) { focus = focus < 0 ? (d > 0 ? 0 : pads.length - 1) : (focus + d + pads.length) % Math.max(1, pads.length); return true; }
          if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'Enter') { if (pads[focus] && !e.repeat) jump(pads[focus]); return true; }
          return false;
        },
      };
    },
  });
})();
