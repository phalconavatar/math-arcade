/* Number Snake: steer to the right answer. Right bites grow the snake, wrong ones shrink it. */
(function () {
  'use strict';
  const MG = window.MG;
  const { label } = MG.play;
  const DIRS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
  const COLORS = ['#e8553a', '#2468c9', '#7a52b8', '#c23b7c', '#a8620a', '#0f6f8a'];

  MG.play.modes.push({
    id: 'snake', best: '12345', name: 'Number Snake', blurb: 'Steer to the right answer', accent: '#7bc950', fast: true,
    style: 'choice', travel: 6, canvas: true,
    how: 'Eat the right answer to grow. Use the arrow keys, swipe, or tap where you want to go.',
    create(g) {
      const pace = { off: 0.4, relaxed: 0.29, fast: 0.19 }[g.recipe.timer];
      let cols, rows, cell, ox, oy, body, dir = [1, 0], turns = [], grow = 0, sinceStep = 0;
      let food = [], problem = null, busy = true, swipe = null;

      function layout() {
        const want = Math.max(44, Math.min(72, Math.min(g.W / 9, g.H / 7)));
        cols = Math.max(6, Math.floor(g.W / want));
        rows = Math.max(5, Math.floor(g.H / want));
        cell = Math.min(g.W / cols, g.H / rows);
        ox = (g.W - cell * cols) / 2;
        oy = (g.H - cell * rows) / 2;
      }
      layout();
      const midRow = Math.floor(rows / 2);
      body = [2, 1, 0].map((x) => ({ x, y: midRow, px: x - 1, py: midRow }));

      const gap = (a, b, n) => { const d = Math.abs(a - b); return Math.min(d, n - d); }; // the board wraps around
      function place(values) {
        const spots = [];
        const free = (x, y, room) => !body.some((s) => s.x === x && s.y === y) &&
          gap(x, body[0].x, cols) + gap(y, body[0].y, rows) >= room &&
          !spots.some((f) => Math.max(gap(x, f.x, cols), gap(y, f.y, rows)) < Math.min(2, room));
        for (const value of values) {
          for (let tries = 0; tries < 400; tries++) {
            const x = MG.engine.int(Math.random, 0, cols - 1), y = MG.engine.int(Math.random, 0, rows - 1);
            if (free(x, y, tries < 200 ? 3 : 1)) { spots.push({ x, y, value, color: COLORS[spots.length % COLORS.length] }); break; }
          }
        }
        return spots;
      }
      function ask() {
        problem = g.round.next();
        if (!problem) return g.finish();
        g.ask(problem);
        const room = cols * rows < 70 ? 4 : 6;
        const values = g.round.choices(problem, Math.min(room, MG.engine.choiceCount(g.recipe)));
        // The right answer goes down first so it always finds a spot.
        food = place([problem.answer].concat(values.filter((v) => v !== problem.answer)));
        busy = false;
      }
      function turn(d) {
        const last = turns.length ? turns[turns.length - 1] : dir;
        if ((d[0] === -last[0] && d[1] === -last[1]) || (d[0] === last[0] && d[1] === last[1])) return;
        if (turns.length < 2) turns.push(d);
      }
      function move() {
        dir = turns.shift() || dir;
        const head = body[0];
        const next = { x: (head.x + dir[0] + cols) % cols, y: (head.y + dir[1] + rows) % rows };
        const tail = body[body.length - 1];
        const end = { x: tail.x, y: tail.y, px: tail.x, py: tail.y };
        for (let i = body.length - 1; i > 0; i--) Object.assign(body[i], { px: body[i].x, py: body[i].y, x: body[i - 1].x, y: body[i - 1].y });
        Object.assign(head, { px: head.x, py: head.y, x: next.x, y: next.y });
        if (grow > 0) { grow--; body.push(end); }
        if (busy) return;
        const bite = food.find((f) => f.x === head.x && f.y === head.y);
        if (!bite) return;
        busy = true;
        if (bite.value === problem.answer) {
          food = [];
          if (body.length < 14) grow += 1;
          g.right(problem);
          g.sparkle(...center(head));
          g.after(0.5, ask);
        } else {
          food = food.filter((f) => f !== bite);
          if (body.length > 3) body.pop();
          g.wrong(problem);
          g.after(2, ask);
        }
      }
      const center = (s) => [ox + (s.x + 0.5) * cell, oy + (s.y + 0.5) * cell];
      ask();

      return {
        update(dt) {
          sinceStep += dt;
          if (sinceStep >= pace) { sinceStep -= pace; move(); }
        },
        draw(c) {
          for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
            c.fillStyle = (x + y) % 2 ? '#e3f4d4' : '#d6edc2';
            c.fillRect(ox + x * cell, oy + y * cell, cell + 0.5, cell + 0.5);
          }
          const t = Math.min(1, sinceStep / pace);
          // Slide between cells, except when a segment has just wrapped around an edge.
          const at = (s) => {
            const jump = Math.abs(s.x - s.px) > 1 || Math.abs(s.y - s.py) > 1;
            const x = jump ? s.x : s.px + (s.x - s.px) * t, y = jump ? s.y : s.py + (s.y - s.py) * t;
            return [ox + (x + 0.5) * cell, oy + (y + 0.5) * cell];
          };
          for (let i = body.length - 1; i >= 0; i--) {
            const [x, y] = at(body[i]);
            c.fillStyle = i % 2 ? '#35a06a' : '#2a8f5c';
            c.beginPath(); c.arc(x, y, cell * (i ? 0.38 : 0.46), 0, 7); c.fill();
          }
          const [hx, hy] = at(body[0]), [dx, dy] = dir;
          for (const side of [-1, 1]) {
            const ex = hx + dx * cell * 0.14 + dy * side * cell * 0.18, ey = hy + dy * cell * 0.14 + dx * side * cell * 0.18;
            c.fillStyle = '#fff'; c.beginPath(); c.arc(ex, ey, cell * 0.12, 0, 7); c.fill();
            c.fillStyle = '#1d2b53'; c.beginPath(); c.arc(ex + dx * 2, ey + dy * 2, cell * 0.06, 0, 7); c.fill();
          }
          for (const f of food) {
            const [x, y] = center(f), isAnswer = busy && f.value === problem.answer;
            c.globalAlpha = busy && !isAnswer ? 0.3 : 1;
            if (isAnswer) { c.fillStyle = '#ffc531'; c.beginPath(); c.arc(x, y, cell * 0.58, 0, 7); c.fill(); }
            c.fillStyle = f.color;
            c.beginPath(); c.arc(x, y, cell * 0.45, 0, 7); c.fill();
            label(c, MG.engine.fmt(f.value), x, y, cell * 0.5, '#fff', cell * 0.78);
            c.globalAlpha = 1;
          }
        },
        pointer(type, x, y) {
          if (type === 'down') swipe = { x, y, used: false };
          else if (swipe && type === 'move') {
            const dx = x - swipe.x, dy = y - swipe.y;
            if (Math.max(Math.abs(dx), Math.abs(dy)) > 26) {
              turn(Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]);
              swipe = { x, y, used: true };
            }
          } else if (type === 'up' && swipe) {
            if (!swipe.used) { // a tap: head that way, choosing a turn when the tap is behind
              const [hx, hy] = center(body[0]), dx = x - hx, dy = y - hy;
              const across = [Math.sign(dx) || 1, 0], down = [0, Math.sign(dy) || 1];
              if (dir[0]) turn(Math.abs(dy) > cell / 2 || Math.sign(dx) !== dir[0] ? down : dir);
              else turn(Math.abs(dx) > cell / 2 || Math.sign(dy) !== dir[1] ? across : dir);
            }
            swipe = null;
          }
        },
        key(e) {
          const d = DIRS[e.key] || DIRS[e.key.toLowerCase()];
          if (d) turn(d);
          return !!d;
        },
        resize() { // a rotated tablet changes the board: keep everything on it
          layout();
          for (const s of body) { s.x = s.px = Math.min(s.x, cols - 1); s.y = s.py = Math.min(s.y, rows - 1); }
          if (food.length && !busy) food = place(food.map((f) => f.value));
        },
      };
    },
  });
})();
