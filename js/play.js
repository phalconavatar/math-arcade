/* The play screen every mode runs inside: clock, pause, problem banner, score, sounds, sparkles. */
(function () {
  'use strict';
  const MG = (window.MG = window.MG || {});

  /** Tiny DOM builder. Strings become text nodes, so names typed by people are never read as HTML. */
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === false || v == null) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'html') el.innerHTML = v; // only ever our own artwork
      else if (k === 'style') el.style.cssText = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) el.append(kid);
    return el;
  }
  const art = (html, cls = 'art') => h('span', { class: cls, html });
  const FRAC = /((?:\d+|\?)\/\d+)/;
  /** Text as page nodes, with 3/4 stacked the way it's written in school. */
  const rich = (text) => String(text).split(FRAC).filter(Boolean).map((t) => {
    if (!FRAC.test(t)) return t;
    const [top, bottom] = t.split('/');
    return h('span', { class: 'frac' }, h('b', null, top), h('i', null, '/'), h('b', null, bottom));
  });
  /** A problem as page nodes: its picture if it has one, or its text. */
  const face = (p, maxWidth) => (p.sight ? h('span', { class: 'sight', role: 'img', 'aria-label': p.sight.kind === 'clock' ? 'A clock' : p.text, html: MG.art.sight(p.sight, maxWidth).html }) : h('span', { class: 'sum-text' }, rich(p.card || p.text)));
  const solvedFace = (p) => (p.sight ? [face(p), ' = ', ...rich(MG.topics.show(p, p.answer))] : rich(p.full));

  // ---- Sound: a few soft beeps, off unless switched on ----
  let audio = null;
  function tone(freq, at, len, type = 'sine', vol = 0.12) {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at;
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g).connect(audio.destination);
    o.start(t);
    o.stop(t + len);
  }
  const SOUNDS = {
    right: () => { tone(523, 0, 0.14); tone(784, 0.09, 0.2); },
    wrong: () => tone(220, 0, 0.22, 'sine', 0.08),
    shoot: () => tone(880, 0, 0.07, 'triangle', 0.05),
    tap: () => tone(440, 0, 0.05, 'triangle', 0.05),
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.25)),
  };
  function sfx(name) {
    if (!MG.store.data.settings.sound) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      SOUNDS[name]();
    } catch (e) { /* no audio on this device */ }
  }
  function toggleSound() {
    MG.store.data.settings.sound = !MG.store.data.settings.sound;
    MG.store.save();
    sfx('tap');
  }
  const calmMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const modes = []; // filled in by js/modes/*.js, in menu order

  /** One run of one mode. Modes receive this as `g` ("game"). */
  class Game {
    constructor({ mode, variant, levelId, recipe, profile, onDone, onQuit, onBack, onRestart }) {
      Object.assign(this, { mode, variant, levelId, profile, onDone, onQuit, onBack, onRestart });
      this.time = 0;
      this.timers = [];
      this.sparks = [];
      this.paused = false;
      this.ended = false;
      this.round = new MG.Round({ recipe, mode, profile, clock: () => this.time });
      this.recipe = this.round.recipe;
      this.problem = null; // the one on screen
      this.build();
      this.impl = mode.create(this);
      this.progress();
      this.lastFrame = performance.now();
      this.frame = requestAnimationFrame((t) => this.tick(t));
    }

    build() {
      this.ui = {
        pause: h('button', { class: 'round-btn', 'aria-label': 'Pause', onclick: () => this.pause(true) }, art(MG.art.ui('pause'))),
        back: h('button', { class: 'round-btn back', 'aria-label': 'Back to games', onclick: () => { this.destroy(); this.onBack(); } }, art(MG.art.ui('back'))),
        bar: h('i'),
        score: h('b', { class: 'score' }, '0'),
        streak: h('span', { class: 'streak' }),
        banner: h('div', { class: 'banner', 'aria-live': 'polite' }),
      };
      this.stage = h('div', { class: 'stage' });
      this.fx = h('canvas', { class: 'fx' });
      this.el = h('main', { class: `play ${this.mode.dark ? 'dark' : 'light'} mode-${this.mode.id}${['read', 'oneKind', 'coins', 'cash', 'name'].includes(this.recipe.kind) && !this.mode.topic ? ' has-pic' : ''}`, style: `--accent:${this.mode.accent}` },
        h('header', { class: 'play-top' },
          h('div', { class: 'corner' }, this.ui.pause, this.ui.back),
          h('div', { class: 'head' },
            h('div', { class: 'hud' }, h('div', { class: 'bar' }, this.ui.bar), this.ui.streak, this.ui.score),
            h('div', { class: 'banner-wrap' }, this.ui.banner))), // fixed height, so the stage never jumps
        h('div', { class: 'stage-wrap' }, this.stage, this.fx));
      document.getElementById('app').replaceChildren(this.el);

      if (this.mode.canvas) {
        this.canvas = h('canvas', { class: 'board', 'aria-label': this.mode.name });
        this.stage.append(this.canvas);
        this.ctx = this.canvas.getContext('2d');
        for (const type of ['down', 'move', 'up']) {
          this.canvas.addEventListener('pointer' + type, (e) => {
            if (!this.live || !this.impl.pointer) return;
            if (type === 'down') { e.preventDefault(); this.canvas.setPointerCapture(e.pointerId); }
            const r = this.canvas.getBoundingClientRect();
            this.impl.pointer(type, e.clientX - r.left, e.clientY - r.top);
          });
        }
      }
      this.fxCtx = this.fx.getContext('2d');
      this.resize();
      this.watcher = new ResizeObserver(() => this.resize());
      this.watcher.observe(this.stage);

      this.onKey = (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
          e.preventDefault();
          this.pause(!this.paused);
        } else if (this.live && this.impl.key && this.impl.key(e)) e.preventDefault();
      };
      this.onHide = () => { if (document.hidden) this.pause(true); };
      window.addEventListener('keydown', this.onKey);
      document.addEventListener('visibilitychange', this.onHide);
    }

    resize() {
      const r = this.stage.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = Math.max(1, Math.round(r.width)), H = Math.max(1, Math.round(r.height));
      if (W === this.W && H === this.H && dpr === this.dpr) return;
      const old = { W: this.W, H: this.H };
      Object.assign(this, { W, H, dpr });
      for (const ctx of [this.ctx, this.fxCtx]) {
        if (!ctx) continue;
        ctx.canvas.width = W * dpr;
        ctx.canvas.height = H * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      if (this.impl && this.impl.resize) this.impl.resize(old);
      if (this.impl && !this.gone) this.draw(); // resizing wipes a canvas, so repaint at once
    }

    get live() { return !this.paused && !this.ended; }

    tick(now) {
      this.frame = requestAnimationFrame((t) => this.tick(t));
      const dt = Math.min(0.05, Math.max(0, (now - this.lastFrame) / 1000));
      this.lastFrame = now;
      if (!this.paused) this.step(dt);
      if (!this.gone) this.draw();
    }
    step(dt) {
      this.time += dt;
      const due = this.timers.filter((t) => t.at <= this.time);
      this.timers = this.timers.filter((t) => t.at > this.time);
      due.forEach((t) => t.fn());
      if (this.gone) return;
      if (this.impl.update && !this.ended) this.impl.update(dt);
      for (const s of this.sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 420 * dt; s.life -= dt; }
      this.sparks = this.sparks.filter((s) => s.life > 0);
    }
    draw() {
      if (this.ctx) { this.ctx.clearRect(0, 0, this.W, this.H); this.impl.draw(this.ctx); }
      const c = this.fxCtx;
      c.clearRect(0, 0, this.W, this.H);
      for (const s of this.sparks) {
        c.globalAlpha = Math.min(1, s.life * 2);
        c.fillStyle = s.color;
        c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.fill();
      }
      c.globalAlpha = 1;
    }
    /** Run fn after some seconds of unpaused play. */
    after(seconds, fn) { this.timers.push({ at: this.time + seconds, fn }); }

    // ---- What modes call ----
    banner(text, kind = '') {
      this.ui.banner.replaceChildren(...rich(text));
      this.ui.banner.className = 'banner ' + kind;
      this.ui.banner.style.setProperty('--len', Math.max(1, text.length)); // long sums shrink to fit phones
    }
    ask(p) {
      this.problem = p;
      if (p.sight) this.picture(p, '?');
      else this.banner(p.ask || (p.missing ? p.text : `${p.text} = ?`));
    }
    /** A picture question, like a clock face, in place of the text one. */
    picture(p, answer, kind = '') {
      this.banner(`= ${answer}`, 'pic ' + kind);
      this.ui.banner.prepend(face(p, 200));
    }
    /** The finished equation. */
    solved(p, kind = '') {
      if (p.sight) this.picture(p, MG.topics.show(p, p.answer), kind);
      else this.banner(p.full, kind);
    }
    /** Show the whole equation for a moment; every mode does this after a miss. */
    reveal(p) { this.solved(p, 'reveal'); }
    /** An answer to the current problem as kids read it: 7, 3:45, $1.25 or 3/4. */
    show(value) { return MG.topics.show(this.problem, value); }

    sparkle(x, y, n = 18) {
      const colors = ['#ffc531', '#ff7a59', '#3ddbb3', '#7fd4ff', '#ffffff'];
      for (let i = 0; i < (calmMotion() ? 5 : n); i++) {
        const a = Math.random() * 6.3, v = 80 + Math.random() * 220;
        this.sparks.push({
          x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80,
          r: 3 + Math.random() * 4, life: 0.5 + Math.random() * 0.4, color: colors[i % colors.length],
        });
      }
    }
    sparkleAt(el) {
      const a = el.getBoundingClientRect(), b = this.stage.getBoundingClientRect();
      this.sparkle(a.left - b.left + a.width / 2, a.top - b.top + a.height / 2);
    }
    right(p, opts) {
      this.round.answer(p, true, opts);
      sfx('right');
      this.progress();
    }
    wrong(p, opts) {
      this.round.answer(p, false, opts);
      sfx('wrong');
      if (!opts || opts.math !== false) this.reveal(p);
      this.progress();
    }
    progress() {
      const r = this.round;
      this.ui.bar.style.width = `${100 * r.progress}%`;
      this.ui.score.textContent = MG.engine.fmt(r.score);
      this.ui.streak.textContent = r.multiplier > 1 ? `×${r.multiplier}` : '';
    }
    finish(wait = 0.6) {
      if (this.ended) return;
      this.ended = true;
      const result = this.round.result();
      this.timers = [{ at: this.time + wait, fn: () => { this.destroy(); this.onDone(result); } }];
    }

    // ---- Pause ----
    pause(on) {
      if (this.gone || on === this.paused) return;
      this.paused = on;
      if (!on) { this.menu.remove(); return; }
      const sound = h('button', { class: 'btn plain', onclick: () => { toggleSound(); paint(); } });
      const paint = () => {
        const isOn = MG.store.data.settings.sound;
        sound.replaceChildren(art(MG.art.ui(isOn ? 'soundOn' : 'soundOff')), isOn ? 'Sound on' : 'Sound off');
      };
      paint();
      const resume = h('button', { class: 'btn big go', onclick: () => this.pause(false) }, art(MG.art.ui('play')), 'Keep playing');
      this.menu = h('div', { class: 'overlay', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Paused' },
        h('div', { class: 'sheet' }, h('h2', null, 'Paused'), resume,
          h('button', { class: 'btn plain', onclick: () => { this.destroy(); this.onRestart(); } }, art(MG.art.ui('again')), 'Start over'),
          sound,
          h('button', { class: 'btn plain', onclick: () => { this.destroy(); this.onQuit(); } }, art(MG.art.ui('home')), 'Stop playing')));
      this.el.append(this.menu);
      resume.focus();
    }
    destroy() {
      if (this.gone) return;
      this.gone = this.ended = true;
      cancelAnimationFrame(this.frame);
      this.watcher.disconnect();
      window.removeEventListener('keydown', this.onKey);
      document.removeEventListener('visibilitychange', this.onHide);
      MG.store.save(); // facts practiced in an unfinished round still count
    }
  }

  // ---- Canvas helpers shared by the canvas modes ----
  const FONT = 'ui-rounded, "Arial Rounded MT Bold", "Segoe UI", system-ui, sans-serif';
  /** Centered text that shrinks to fit maxWidth. */
  function label(c, text, x, y, size, color, maxWidth) {
    if (MG.play.onLabel) MG.play.onLabel(c, text, x, y); // the play-through test reads the screen here
    if (FRAC.test(text)) return fractions(c, text, x, y, size, color, maxWidth);
    c.font = `800 ${size}px ${FONT}`;
    const w = maxWidth ? c.measureText(text).width : 0;
    if (w > maxWidth) c.font = `800 ${(size * maxWidth) / w}px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = color;
    c.fillText(text, x, y + size * 0.05);
  }
  /** The same for text with fractions in it, drawn one number over the other. */
  function fractions(c, text, x, y, size, color, maxWidth) {
    const parts = text.split(FRAC).filter(Boolean), small = 0.74;
    const font = (s) => { c.font = `800 ${s}px ${FONT}`; };
    const widths = (s) => parts.map((t) => {
      if (!FRAC.test(t)) { font(s); return c.measureText(t).width; }
      font(s * small);
      return Math.max(...t.split('/').map((n) => c.measureText(n).width)) + s * 0.16;
    });
    const total = (s) => widths(s).reduce((a, b) => a + b, 0);
    if (maxWidth && total(size) > maxWidth) size *= maxWidth / total(size);
    const w = widths(size);
    let left = x - w.reduce((a, b) => a + b, 0) / 2;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = color;
    parts.forEach((t, i) => {
      const mid = left + w[i] / 2;
      if (FRAC.test(t)) {
        const [top, bottom] = t.split('/');
        font(size * small);
        c.fillText(top, mid, y - size * 0.37);
        c.fillText(bottom, mid, y + size * 0.46);
        c.fillRect(left + size * 0.03, y - size * 0.04, w[i] - size * 0.06, Math.max(1.5, size * 0.08));
      } else { font(size); c.fillText(t, mid, y + size * 0.05); }
      left += w[i];
    });
  }
  function roundRect(c, x, y, w, hh, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + hh, r);
    c.arcTo(x + w, y + hh, x, y + hh, r);
    c.arcTo(x, y + hh, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  /** Our own SVG artwork as an image a canvas can draw. */
  function sprite(svg, size = 200) {
    const img = new Image();
    img.src = 'data:image/svg+xml,' + encodeURIComponent(svg.replace('<svg', `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"`));
    return img;
  }
  /** A problem's picture for a canvas: { img, w, h }. */
  function sightSprite(p, maxWidth) {
    const s = MG.art.sight(p.sight, maxWidth), img = new Image();
    img.src = 'data:image/svg+xml,' + encodeURIComponent(s.html.replace('<svg', `<svg xmlns="http://www.w3.org/2000/svg" width="${s.w * 3}" height="${s.h * 3}"`));
    return { img, w: s.w, h: s.h };
  }
  const drawSprite = (c, img, x, y, size) => { if (img.complete && img.naturalWidth) c.drawImage(img, x - size / 2, y - size / 2, size, size); };

  /** The big number pad for Type-it modes. Also takes the keyboard: pass key events to .key(e). */
  function numberPad(g, goLabel, submit) {
    let typed = '';
    const entry = MG.topics.entry(g.recipe); // 345 can mean 345, 3:45 or $3.45
    const box = h('div', { class: 'typed', 'aria-live': 'polite' });
    const show = () => { box.textContent = typed ? entry.show(typed) : ''; };
    const digit = (d) => { if (typed.length < entry.max) { typed = typed === '0' ? d : typed + d; show(); } };
    const erase = () => { typed = typed.slice(0, -1); show(); };
    const clear = () => { typed = ''; show(); };
    const go = () => { if (!typed) return; const n = entry.value(typed); if (n === null) return shake(); clear(); submit(n); };
    const slash = () => { if (typed && !typed.includes('/')) { typed += '/'; show(); } };
    function shake() {
      box.classList.remove('no');
      void box.offsetWidth; // restarts the animation
      box.classList.add('no');
    }
    const key = (label, aria, fn, cls = '') =>
      h('button', { class: 'key ' + cls, 'aria-label': aria, tabindex: -1, onclick: () => { if (g.live) fn(); } }, label);
    const eraser = key(art(MG.art.ui('erase')), 'Erase', erase, 'erase');
    const el = h('div', { class: 'pad' },
      entry.slash ? h('div', { class: 'pad-top' }, box, eraser) : box,
      h('div', { class: 'keys' }, '123456789'.split('').map((d) => key(d, d, () => digit(d))), // laid out like a phone
        entry.slash ? key('/', 'Over', slash, 'slash') : eraser, key('0', '0', () => digit('0')), key(goLabel, goLabel, go, 'fire')));
    g.el.classList.add('has-pad');
    g.el.append(el);
    g.resize();
    return {
      clear,
      el,
      shake,
      key(e) {
        if (/^\d$/.test(e.key)) digit(e.key);
        else if (e.key === '/' && entry.slash) slash();
        else if (e.key === 'Backspace') erase();
        else if (e.key === 'Enter' || e.key === ' ') { if (!e.repeat) go(); }
        else return false;
        return true;
      },
    };
  }

  /** A one-line "what to do now" under the question. Returns a function that sets it. */
  function stepLine(g) {
    const el = h('p', { class: 'step one-line', 'aria-live': 'polite' });
    g.ui.banner.parentNode.after(el);
    g.resize();
    return (text) => {
      if (el.textContent === text) return;
      el.textContent = text;
      el.style.setProperty('--len', Math.max(1, text.length)); // shrinks to fit phones
    };
  }

  MG.ui = { h, art, rich, face, solvedFace, sfx, toggleSound };
  MG.play = { Game, modes, label, roundRect, sprite, drawSprite, sightSprite, numberPad, stepLine };
})();
