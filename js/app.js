/* Menus: players, level path, custom builder, mode picker, results, prizes and the grown-ups' screen. */
(function () {
  'use strict';
  const MG = window.MG;
  const { h, art, sfx, toggleSound } = MG.ui;
  const { store, levels, engine } = MG;
  const A = MG.art, { solvedFace } = MG.ui;
  const app = document.getElementById('app');
  const me = () => store.current();

  // ---- Building blocks ----
  function screen(cls, ...kids) {
    const el = h('main', { class: 'screen ' + cls }, kids);
    app.replaceChildren(el);
    window.scrollTo(0, 0);
    return el;
  }
  const btn = (label, onclick, { icon, cls = '', aria } = {}) =>
    h('button', { class: 'btn ' + cls, 'aria-label': aria, onclick: () => { sfx('tap'); onclick(); } }, icon && art(A.ui(icon)), label);
  const iconBtn = (icon, aria, onclick) =>
    h('button', { class: 'round-btn', 'aria-label': aria, title: aria, onclick: () => { sfx('tap'); onclick(); } }, art(A.ui(icon)));
  const topBar = (title, back, ...extra) =>
    h('header', { class: 'top' }, back && iconBtn('back', 'Back', back), h('h1', null, title), h('div', { class: 'top-extra' }, extra));
  /** A row of either/or buttons. */
  function chips(label, options, value, onpick) {
    return h('div', { class: 'chips', role: 'group', 'aria-label': label }, options.map(([v, text]) =>
      h('button', { type: 'button', class: 'chip', 'aria-pressed': String(v === value), onclick: () => { sfx('tap'); onpick(v); } }, text)));
  }
  function dialog(title, body, buttons) {
    const was = document.activeElement;
    const close = () => { box.remove(); window.removeEventListener('keydown', esc); if (was && was.isConnected) was.focus(); };
    const esc = (e) => { if (e.key === 'Escape') close(); };
    const box = h('div', { class: 'overlay', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      h('div', { class: 'sheet' }, h('h2', null, title), body, h('div', { class: 'row' }, buttons(close))));
    window.addEventListener('keydown', esc);
    document.body.append(box);
    (box.querySelector('input') || box.querySelector('button')).focus();
    return close;
  }
  const young = (gradeId) => gradeId === 'K' || gradeId === '1';

  // ---- Players ----
  function players() {
    const list = store.data.profiles;
    if (!list.length) return newPlayer();
    screen('players',
      h('h1', { class: 'logo' }, 'Math Arcade'),
      h('h2', null, "Who's playing?"),
      h('div', { class: 'player-grid' },
        list.map((p) => h('button', { class: 'player', onclick: () => { store.data.current = p.id; store.save(); sfx('tap'); home(); } }, art(A.avatar(p.avatar)), h('b', null, p.name))),
        h('button', { class: 'player add', onclick: newPlayer }, art(A.ui('plus')), h('b', null, 'New player'))),
      h('div', { class: 'foot' }, btn('Grown-ups', () => gate(parent), { icon: 'grown', cls: 'plain small' })));
  }

  function newPlayer() {
    let avatar = store.data.profiles.length % A.AVATARS, grade = 'K';
    const name = h('input', { type: 'text', maxlength: 12, placeholder: 'Nickname', autocomplete: 'off', 'aria-label': 'Nickname' });
    const faces = h('div', { class: 'faces', role: 'group', 'aria-label': 'Pick a monster' });
    const grades = h('div');
    const paint = () => {
      faces.replaceChildren(...Array.from({ length: A.AVATARS }, (_, i) =>
        h('button', { type: 'button', class: 'face', 'aria-label': `Monster ${i + 1}`, 'aria-pressed': String(i === avatar), onclick: () => { avatar = i; paint(); } }, art(A.avatar(i)))));
      grades.replaceChildren(chips('Grade', levels.GRADES.map((g) => [g.id, g.id]), grade, (v) => { grade = v; paint(); }));
    };
    paint();
    const go = () => { store.addProfile(name.value, avatar, grade); home(); };
    name.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    screen('new-player',
      store.data.profiles.length ? topBar('New player', players) : h('h1', { class: 'logo' }, 'Math Arcade'),
      h('section', { class: 'panel' },
        h('label', null, 'Pick a monster'), faces,
        h('label', null, 'Nickname'), name,
        h('label', null, 'Grade'), grades,
        btn("Let's play", go, { icon: 'play', cls: 'big go' })),
      h('p', { class: 'note' }, 'Nicknames and progress stay on this device. Nothing is collected.'));
  }

  // ---- Home: the level path ----
  function home() {
    const p = me();
    if (!p) return players();
    const grade = levels.grade(p.topic || p.grade);
    const soundBtn = h('button', { class: 'round-btn', onclick: () => { toggleSound(); paintSound(); } });
    const paintSound = () => {
      const on = store.data.settings.sound;
      soundBtn.replaceChildren(art(A.ui(on ? 'soundOn' : 'soundOff')));
      soundBtn.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on');
    };
    paintSound();
    const open = grade.levels.filter((l) => store.isUnlocked(p, l));
    const mine = p.customs.filter((c) => c.pinned);
    const upNext = open.find((l) => !(p.levels[l.id] && p.levels[l.id].passed)) || open[open.length - 1];

    screen('home',
      h('header', { class: 'top' },
        h('button', { class: 'who', 'aria-label': `${p.name}: switch player`, onclick: players }, art(A.avatar(p.avatar)), h('b', null, p.name)),
        h('div', { class: 'top-extra' },
          h('button', { class: 'round-btn', 'aria-label': 'My facts', title: 'My facts', onclick: () => factMap(p, home) }, art(A.ui('map'))),
          h('button', { class: 'round-btn', 'aria-label': 'Prizes', title: 'Prizes', onclick: prizes }, art(A.ui('gift'))),
          soundBtn)),
      store.saveFailed && h('p', { class: 'note warn' }, "This browser isn't letting the game save, so progress will be lost when you close it."),
      chips('Grade', levels.GRADES.map((g) => [g.id, g.id]), p.topic ? null : p.grade, (v) => { p.grade = v; p.topic = null; store.save(); home(); }),
      chips('More to learn', levels.TOPICS.map((t) => [t.id, t.name]), p.topic, (v) => { p.topic = v; store.save(); home(); }),
      h('h1', null, grade.name),
      h('ol', { class: 'path' }, grade.levels.map((l, i) => {
        const unlocked = store.isUnlocked(p, l), got = p.levels[l.id];
        return h('li', null, h('button', {
          class: 'level' + (l === upNext ? ' next' : '') + (l.stretch ? ' stretch' : ''), disabled: !unlocked,
          'aria-label': `Level ${i + 1}: ${l.name}${unlocked ? '' : ' (locked)'}`,
          onclick: () => { sfx('tap'); pickMode(l); },
        },
          h('span', { class: 'level-no' }, unlocked ? String(i + 1) : art(A.ui('lock'))),
          h('span', { class: 'level-name' }, l.name, l.stretch && h('small', null, 'Stretch')),
          art(A.stars(got ? got.stars : 0))));
      })),
      mine.length > 0 && [h('h2', null, 'My levels'),
        h('div', { class: 'customs' }, mine.map((c) =>
          h('button', { class: 'level', onclick: () => { sfx('tap'); pickMode(asLevel(c)); } },
            h('span', { class: 'level-name' }, c.name, h('small', null, describe(c.recipe))),
            art(A.stars((p.levels[c.id] || { stars: 0 }).stars)))))],
      h('div', { class: 'foot' }, btn('Grown-ups', () => gate(parent), { icon: 'grown', cls: 'plain small' })));
  }
  const asLevel = (c) => ({ id: c.id, name: c.name, recipe: c.recipe, custom: c });

  function describe(recipe) {
    const r = engine.cleanRecipe(recipe), has = (...o) => r.ops.some((x) => o.includes(x));
    const signs = (...o) => r.ops.filter((x) => o.includes(x)).map((x) => engine.SIGN[x]).join(' ');
    const parts = [];
    if (has('add', 'sub')) parts.push(r.focusSum ? `${signs('add', 'sub')} make ${r.focusSum}` : `${signs('add', 'sub')} to ${engine.fmt(r.maxAnswer)}`);
    if (has('mul', 'div')) parts.push(r.focusTable ? `${signs('mul', 'div')} by ${r.focusTable}` : `${signs('mul', 'div')} to ${r.maxFactor}`);
    return parts.join(', ');
  }

  // ---- Custom level builder ----
  function builder(existing, p) {
    const done = () => parent(p.id);
    const r = engine.cleanRecipe(existing ? existing.recipe : {});
    let pinned = existing ? existing.pinned : true;
    const name = h('input', { type: 'text', maxlength: 24, placeholder: "Name it, like “My 7s”", autocomplete: 'off', value: existing ? existing.name : '', 'aria-label': 'Level name' });
    const form = h('div', { class: 'form' });
    const preview = h('div', { class: 'preview' });
    const set = (key) => (v) => { r[key] = v; paint(); };
    const row = (label, control) => h('div', { class: 'setting' }, h('label', null, label), control);
    const typed = (label, value, max, key) => {
      const i = h('input', { type: 'number', class: 'num', min: 1, max, value, 'aria-label': label });
      i.addEventListener('change', () => { r[key] = i.value; paint(); });
      return i;
    };
    const yesNo = [[true, 'Yes'], [false, 'No']];

    function paint() {
      Object.assign(r, engine.cleanRecipe(r));
      const addSub = r.ops.includes('add') || r.ops.includes('sub'), mulDiv = r.ops.includes('mul') || r.ops.includes('div');
      form.replaceChildren(...[
        row('What math?', h('div', { class: 'chips', role: 'group', 'aria-label': 'Operations' }, engine.OPS.map((op) =>
          h('button', {
            type: 'button', class: 'chip sign', 'aria-label': { add: 'Addition', sub: 'Subtraction', mul: 'Multiplication', div: 'Division' }[op], 'aria-pressed': String(r.ops.includes(op)),
            onclick: () => {
              const next = r.ops.includes(op) ? r.ops.filter((o) => o !== op) : r.ops.concat(op);
              if (next.length) { r.ops = next; paint(); } // at least one stays on
            },
          }, engine.SIGN[op])))),
        addSub && row('Biggest number for + and −', h('div', { class: 'with-num' },
          chips('Biggest number', [5, 10, 20, 50, 100, 1000].map((n) => [n, engine.fmt(n)]), r.maxAnswer, set('maxAnswer')),
          typed('Type the biggest number', r.maxAnswer, engine.MAX_ANSWER, 'maxAnswer'))),
        mulDiv && row('Times tables up to', chips('Times tables up to', [2, 5, 10, 12].map((n) => [n, String(n)]), r.maxFactor, set('maxFactor'))),
        mulDiv && row('Just one table', chips('Just one table', [[null, 'All']].concat(Array.from({ length: 12 }, (_, i) => [i + 1, `×${i + 1}`])), r.focusTable, set('focusTable'))),
        addSub && row('Just one number family', chips('Just one number family', [[null, 'All'], [5, 'Make 5'], [10, 'Make 10'], [20, 'Make 20'], [100, 'Make 100']].filter(([n]) => !n || n <= r.maxAnswer), r.focusSum, set('focusSum'))),
        row('Missing numbers, like 3 + ? = 8', chips('Missing numbers', [[false, 'Off'], [true, 'Sometimes']], r.missing, set('missing'))),
        row('Use zero', chips('Use zero', yesNo, r.allowZero, set('allowZero'))),
        row('Timer', chips('Timer', [['off', 'Off'], ['relaxed', 'Relaxed'], ['fast', 'Fast']], r.timer, set('timer'))),
        row('Keep on the home screen', chips('Keep on the home screen', yesNo, pinned, (v) => { pinned = v; paint(); })),
      ].filter(Boolean));
      const stream = new engine.ProblemStream(r), seen = new Set();
      for (let i = 0; i < 24 && seen.size < 4; i++) seen.add(stream.next().text);
      preview.replaceChildren(h('small', null, 'Problems will look like'), ...[...seen].map((t) => h('b', null, t)));
    }
    paint();

    function saved() {
      const c = existing || { id: 'c-' + store.newId() };
      // A changed recipe is a new challenge, so stars earned on the old one don't carry over.
      if (existing && JSON.stringify(existing.recipe) !== JSON.stringify(r)) { delete p.levels[c.id]; delete p.ghosts[c.id]; }
      Object.assign(c, { name: name.value.trim() || describe(r), recipe: Object.assign({}, r), pinned });
      if (!existing) p.customs.push(c);
      store.save();
      return c;
    }
    screen('builder',
      topBar(`${existing ? 'Change level' : 'Make a level'} for ${p.name}`, done),
      h('section', { class: 'panel' }, form),
      h('section', { class: 'panel' }, preview, h('label', null, 'Name'), name,
        h('div', { class: 'row' },
          btn('Save', () => { saved(); done(); }, { icon: 'check', cls: 'big go' }),
          btn('Save and play', () => { store.data.current = p.id; pickMode(asLevel(saved())); }, { cls: 'plain' }),
          existing && btn('Delete', () => {
            p.customs = p.customs.filter((c) => c !== existing);
            delete p.levels[existing.id];
            delete p.ghosts[existing.id];
            store.save();
            done();
          }, { cls: 'plain' }))));
  }

  // ---- Mode picker ----
  function pickMode(level) {
    const p = me();
    const recipe = engine.cleanRecipe(level.recipe), big = levels.isBig(recipe);
    const first = p.grade === 'K' && !level.custom ? 'match' : null;
    const cardFor = (m) => h('button', { class: 'mode', style: `--accent:${m.accent}`, onclick: () => { sfx('tap'); intro(level, m); } },
      h('span', { class: 'mode-art' + (m.dark ? ' dark' : '') , html: A.icon(m.id) }),
      h('span', { class: 'mode-text' }, h('b', null, m.name), h('small', null, m.blurb)),
      m.id === first && h('span', { class: 'tag' }, 'Start here'));
    // Modes that suit this grade come first; every mode still works at every level.
    const suits = (m) => !m.best || m.best.includes(recipe.topic ? p.grade : level.grade || p.grade);
    const modes = MG.play.modes.filter((m) => MG.topics.fits(recipe, m));
    const group = (title, list) => list.length > 0 && [h('h2', null, title),
      h('div', { class: 'mode-grid' }, list.filter(suits).concat(list.filter((m) => !suits(m))).map(cardFor))];
    screen('modes',
      topBar(level.name, home),
      group('Hands-on', modes.filter((m) => m.topic)),
      group(big ? 'Calm: best for big numbers' : 'Calm', modes.filter((m) => !m.fast && !m.topic)),
      group(big ? 'Fast: slowed down for big numbers' : 'Fast', modes.filter((m) => m.fast)));
  }

  function intro(level, mode, variantId) {
    const p = me();
    const { topic } = level.recipe, kinds = mode.variants && mode.variants.filter((v) => MG.topics.fits(level.recipe, mode, v.id));
    const variant = kinds ? kinds.find((v) => v.id === variantId) || kinds[0] : null;
    const id = variant && variant.id;
    const best = p.bests[`${mode.id}|${level.id}`];
    screen('intro',
      topBar(mode.name, () => pickMode(level)),
      h('section', { class: 'panel center' },
        variant && kinds.length > 1 && chips('Kind of game', kinds.map((v) => [v.id, v.name]), id, (v) => intro(level, mode, v)),
        art(A.demo(mode.id, id, topic), 'demo-wrap'),
        // Kindergarten and grade 1 get the picture demo alone: no reading needed.
        !young(p.grade) && h('p', null, variant ? variant.how : mode.how),
        btn('Play', () => play(level, mode, id), { icon: 'play', cls: 'huge go' }),
        best ? h('p', { class: 'note' }, `Your best: ${engine.fmt(best)}`) : null)).querySelector('.go').focus({ preventScroll: true });
  }

  function play(level, mode, variant) {
    new MG.play.Game({
      mode, variant, levelId: level.id, recipe: level.recipe, profile: me(),
      onDone: (result) => results(level, mode, variant, result),
      onQuit: home,
      onBack: () => pickMode(level),
      onRestart: () => play(level, mode, variant),
    });
  }

  // ---- Results ----
  function results(level, mode, variant, r) {
    const p = me();
    const wonBefore = store.prizeStars(p) - Math.floor(store.masteredCount(p) / 10) + Math.floor((store.masteredCount(p) - r.newlyMastered) / 10);
    const list = level.custom ? null : levels.grade(level.grade).levels;
    const next = list && list[level.index + 1];
    const wasLocked = next && !store.isUnlocked(p, next);
    const newBest = store.saveResult(p, level.id, mode.id, r);
    const opened = wasLocked && store.isUnlocked(p, next);
    const now = store.prizeStars(p);
    const prize = Object.values(A.PRIZES).flatMap((k) => k.items.map((i) => ({ need: i[0], name: i[1] }))).find((i) => i.need > wonBefore && i.need <= now);
    if (r.stars > 1) sfx('win');
    const title = r.stars === 3 ? 'Superstar!' : r.stars === 2 ? 'Great round!' : 'Good practice!';
    const stat = (value, label) => h('div', { class: 'stat' }, h('b', null, value), h('span', null, label));
    screen('results',
      h('section', { class: 'panel center' },
        h('h1', null, title),
        art(A.stars(r.stars), 'big-stars'),
        newBest && h('p', { class: 'cheer' }, 'New best score!'),
        opened && h('p', { class: 'cheer' }, `New level open: ${next.name}`),
        prize && h('p', { class: 'cheer' }, `New prize: ${prize.name}`),
        h('div', { class: 'stats' },
          stat(engine.fmt(r.score), 'points'),
          stat(`${r.right} of ${r.right + r.wrong}`, 'right'),
          stat(String(r.bestStreak), 'best streak'),
          r.avgSeconds != null && stat(`${r.avgSeconds.toFixed(1)} s`, 'per answer'),
          r.newlyMastered > 0 && stat(`+${r.newlyMastered}`, r.newlyMastered === 1 ? 'fact mastered' : 'facts mastered')),
        r.missed.length > 0 && h('div', { class: 'missed' }, h('small', null, 'Worth another look'), r.missedProblems.slice(0, 6).map((q) => h('b', null, solvedFace(q)))),
        h('div', { class: 'row' },
          opened ? btn('Next level', () => pickMode(next), { icon: 'play', cls: 'big go' }) : btn('Again', () => play(level, mode, variant), { icon: 'again', cls: 'big go' }),
          btn('Other games', () => pickMode(level), { cls: 'plain' }),
          btn('Home', home, { icon: 'home', cls: 'plain' })))).querySelector('.go').focus({ preventScroll: true });
  }

  // ---- Fact map ----
  const factTabs = [['add', '+'], ['sub', '−'], ['mul', '×'], ['div', '÷']];
  function factGrid(p, op) {
    const n = op === 'mul' || op === 'div' ? 12 : 10, from = op === 'div' ? 1 : 0;
    // Rows and columns are the two parts of the fact family, so − and ÷ fill the same shape as + and ×.
    const problem = (row, col) => op === 'add' ? engine.make('add', row, col) : op === 'sub' ? engine.make('sub', row + col, row)
      : op === 'mul' ? engine.make('mul', row, col) : engine.make('div', row * col, row);
    const cols = Array.from({ length: n + 1 }, (_, i) => i), rows = cols.slice(from);
    return h('div', { class: 'grid-scroll' }, h('table', { class: 'facts' },
      h('tr', null, h('th', null, engine.SIGN[op]), cols.map((c) => h('th', { scope: 'col' }, String(c)))),
      rows.map((r) => h('tr', null, h('th', { scope: 'row' }, String(r)), cols.map((c) => {
        const q = problem(r, c), state = store.factState(p, q.key);
        return h('td', { class: state, title: `${q.full}: ${state === 'new' ? 'not tried yet' : state}` }, String(q.c));
      })))));
  }
  function factPanel(p) {
    let op = p.grade === '3' || p.grade === '4' || p.grade === '5' ? 'mul' : 'add';
    const box = h('section', { class: 'panel' });
    const paint = () => box.replaceChildren(
      chips('Kind of fact', factTabs, op, (v) => { op = v; paint(); }),
      factGrid(p, op),
      h('div', { class: 'legend' }, [['mastered', 'Mastered'], ['practicing', 'Practicing'], ['new', 'Not tried yet']].map(([c, t]) => h('span', null, h('i', { class: c }), t))));
    paint();
    return box;
  }
  function factMap(p, back) {
    const n = store.masteredCount(p);
    screen('map', topBar('My facts', back), h('p', { class: 'lead' }, `${n} ${n === 1 ? 'fact' : 'facts'} mastered`), factPanel(p));
  }

  // ---- Prizes ----
  function prizes() {
    const p = me(), have = store.prizeStars(p);
    screen('prizes', topBar('Prizes', home, h('span', { class: 'count' }, art(A.stars(1, 1)), String(have))),
      h('p', { class: 'lead' }, 'Earn stars from levels, plus one for every 10 facts you master.'),
      Object.entries(A.PRIZES).map(([kind, k]) => h('section', { class: 'panel' }, h('h2', null, k.label, h('small', null, k.where)),
        h('div', { class: 'prize-row' }, k.items.map(([need, name, value], i) => h('button', {
          class: 'prize', disabled: have < need, 'aria-pressed': String((p.look[kind] || 0) === i),
          onclick: () => { p.look[kind] = i; store.save(); sfx('tap'); prizes(); },
        }, art(A.prizeArt(kind, value)), h('b', null, name), have < need && h('small', null, art(A.stars(1, 1)), String(need))))))));
  }

  // ---- Grown-ups ----
  /** Keeps little kids out; it is not real security. A PIN replaces the math question once set. */
  function gate(then, forgot) {
    const pin = !forgot && store.data.settings.pin;
    // A times fact is quick for a grown-up; the way around a forgotten PIN is a step harder.
    const a = forgot ? engine.int(Math.random, 12, 19) : engine.int(Math.random, 3, 9), b = engine.int(Math.random, 6, 9);
    const want = pin || String(a * b);
    const input = h('input', { type: pin ? 'password' : 'text', inputmode: 'numeric', maxlength: 5, autocomplete: 'off', 'aria-label': pin ? 'PIN' : 'Answer' });
    const note = h('p', { class: 'note' });
    let shut;
    const tryIt = () => {
      if (input.value.trim() === want) { shut(); then(); return; }
      input.value = '';
      note.textContent = "That's not it. Try again.";
      input.focus();
    };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') tryIt(); });
    shut = dialog('Grown-ups only', h('div', { class: 'gate' }, h('p', null, pin ? 'Type your PIN.' : `What is ${a} × ${b}?`), input, note),
      (close) => [btn('Go', tryIt, { cls: 'go' }), btn('Cancel', close, { cls: 'plain' }),
        pin && btn('Forgot PIN', () => { close(); gate(then, true); }, { cls: 'plain' })]);
  }

  function parent(selected) {
    const list = store.data.profiles;
    const p = list.find((x) => x.id === (selected || store.data.current)) || list[0];
    const refresh = () => parent(p && p.id);
    const pinInput = h('input', { type: 'text', inputmode: 'numeric', maxlength: 4, placeholder: '4 digits', autocomplete: 'off', class: 'num', 'aria-label': 'New PIN' });
    const pinNote = h('span', { class: 'note' });
    const opStats = (op) => {
      const f = Object.entries(p.facts).filter(([k]) => k.startsWith(op + ':')).map(([, v]) => v);
      const right = f.reduce((n, v) => n + v.right, 0), all = right + f.reduce((n, v) => n + v.wrong, 0);
      return h('tr', null, h('th', { scope: 'row' }, { add: 'Addition', sub: 'Subtraction', mul: 'Multiplication', div: 'Division' }[op]),
        h('td', null, String(f.filter((v) => v.mastered).length)), h('td', null, String(f.filter((v) => !v.mastered).length)), h('td', null, all ? `${Math.round((100 * right) / all)}%` : 'None yet'));
    };
    const weakest = p && Object.entries(p.facts).filter(([, f]) => f.wrong && !f.mastered).sort((x, y) => y[1].wrong - x[1].wrong).slice(0, 8)
      .map(([k]) => { const [op, a, b] = k.split(':'); return engine.make(op, +a, +b).full; });

    screen('parent',
      topBar('Grown-ups', () => (me() ? home() : players())),
      p && h('section', { class: 'panel' },
        list.length > 1 && chips('Player', list.map((x) => [x.id, x.name]), p.id, parent),
        h('h2', null, p.name),
        h('div', { class: 'setting' }, h('label', null, 'Grade'), chips('Grade', levels.GRADES.map((g) => [g.id, g.id]), p.grade, (v) => { p.grade = v; store.save(); refresh(); })),
        h('div', { class: 'setting' }, h('label', null, 'Open every level'), chips('Open every level', [[true, 'Yes'], [false, 'No']], p.unlockAll, (v) => { p.unlockAll = v; store.save(); refresh(); })),
        h('table', { class: 'report' },
          h('tr', null, ['Facts', 'Mastered', 'Practicing', 'Right answers'].map((t) => h('th', { scope: 'col' }, t))), engine.OPS.map(opStats)),
        weakest.length > 0 && h('div', { class: 'missed' }, h('small', null, 'Missed most'), weakest.map((t) => h('b', null, t)))),
      p && h('section', { class: 'panel' }, h('h2', null, `Levels for ${p.name}`),
        h('p', { class: 'lead' }, p.customs.length ? 'Tap a level to change it.' : 'Make a level for exactly the math you want practiced. It shows up on the home screen.'),
        h('div', { class: 'customs' },
          p.customs.map((c) => h('button', { class: 'level', 'aria-label': `Change ${c.name}`, onclick: () => builder(c, p) },
            h('span', { class: 'level-name' }, c.name, h('small', null, describe(c.recipe) + (c.pinned ? '' : ' · not on the home screen'))),
            h('span', { class: 'edit' }, 'Change'))),
          h('button', { class: 'level make', onclick: () => builder(null, p) }, art(A.ui('plus')), h('span', { class: 'level-name' }, 'Make a level')))),
      p && factPanel(p),
      h('section', { class: 'panel' }, h('h2', null, 'This device'),
        h('div', { class: 'setting' }, h('label', null, store.data.settings.pin ? 'PIN is on' : 'Use a PIN instead of the math question'),
          store.data.settings.pin
            ? btn('Remove PIN', () => { store.data.settings.pin = null; store.save(); refresh(); }, { cls: 'plain' })
            : h('div', { class: 'row left' }, pinInput, btn('Set PIN', () => {
              if (!/^\d{4}$/.test(pinInput.value)) { pinNote.textContent = 'A PIN is 4 digits.'; return; }
              store.data.settings.pin = pinInput.value;
              store.save();
              refresh();
            }, { cls: 'plain' }), pinNote)),
        p && h('div', { class: 'setting' }, h('label', null, `Delete ${p.name} and all their progress`), btn('Delete player', () =>
          dialog(`Delete ${p.name}?`, h('p', null, 'Their stars, levels and fact map will be gone for good.'),
            (close) => [btn('Delete', () => { close(); store.removeProfile(p.id); if (store.data.profiles.length) parent(); else players(); }, { cls: 'go' }), btn('Keep', close, { cls: 'plain' })]), { cls: 'plain' })),
        h('p', { class: 'note' }, 'Everything is saved only in this browser on this device. Clearing the browser’s site data erases it.')));
  }

  store.load();
  if (me()) home(); else players();
})();
