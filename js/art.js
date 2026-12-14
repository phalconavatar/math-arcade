/* All artwork, drawn in code. No image files. */
(function () {
  'use strict';
  const MG = (window.MG = window.MG || {});
  const C = {
    ink: '#1d2b53', sun: '#ffc531', coral: '#ff7a59', teal: '#17a589', blue: '#2f80ed', sky: '#bfe3ff',
    cream: '#fff8ea', pink: '#ff9ec4', leaf: '#7bc950', grape: '#8661c1', night: '#14204a',
  };
  const svg = (vb, body, cls = '') => `<svg class="${cls}" viewBox="${vb}" aria-hidden="true" focusable="false">${body}</svg>`;
  const txt = (x, y, s, size, fill = C.ink) =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="middle" dominant-baseline="central" font-weight="800">${s}</text>`;
  const star = (cx, cy, r, fill = C.sun) => {
    const pts = Array.from({ length: 10 }, (_, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.48 : r;
      return `${(cx + q * Math.cos(a)).toFixed(1)},${(cy + q * Math.sin(a)).toFixed(1)}`;
    }).join(' ');
    return `<polygon points="${pts}" fill="${fill}" stroke="${fill}" stroke-width="${r * 0.22}" stroke-linejoin="round"/>`;
  };

  // ---- Avatars: little monsters ----
  const AV = [
    ['#ff7a59', 'round', 2], ['#17a589', 'square', 1], ['#2f80ed', 'ghost', 2], ['#ffc531', 'round', 3],
    ['#8661c1', 'square', 2], ['#ff9ec4', 'ghost', 1], ['#7bc950', 'round', 1], ['#4cc3d9', 'square', 3],
  ];
  function avatar(i) {
    const [color, shape, eyes] = AV[i % AV.length];
    const body = {
      round: `<circle cx="50" cy="54" r="36" fill="${color}"/><path d="M28 26 20 8M72 26 80 8" stroke="${color}" stroke-width="7" stroke-linecap="round"/><circle cx="20" cy="9" r="6" fill="${C.ink}"/><circle cx="80" cy="9" r="6" fill="${C.ink}"/>`,
      square: `<path d="M22 30 14 10 38 22ZM78 30 86 10 62 22Z" fill="${color}"/><rect x="14" y="20" width="72" height="70" rx="22" fill="${color}"/>`,
      ghost: `<path d="M14 92V50a36 36 0 0 1 72 0v42l-12-10-12 10-12-10-12 10-12-10Z" fill="${color}"/>`,
    }[shape];
    const xs = { 1: [50], 2: [36, 64], 3: [28, 50, 72] }[eyes];
    const r = { 1: 15, 2: 11, 3: 9 }[eyes];
    return svg('0 0 100 100', body +
      xs.map((x) => `<circle cx="${x}" cy="48" r="${r}" fill="#fff"/><circle cx="${x + 2}" cy="50" r="${r * 0.5}" fill="${C.ink}"/>`).join('') +
      `<path d="M36 70q14 13 28 0" stroke="${C.ink}" stroke-width="5" fill="none" stroke-linecap="round"/>`, 'avatar');
  }

  // ---- Pieces reused by mode icons and demos ----
  const rock = (x, y, r, fill = '#a9b4d0') =>
    `<path transform="translate(${x} ${y}) scale(${r / 20})" d="M-8-19 9-18 20-6 17 10 6 20-11 17-20 4-17-11Z" fill="${fill}"/>`;
  const balloon = (x, y, r, fill) =>
    `<path d="M${x} ${y + r * 1.15}q4 ${r * 0.5}-2 ${r}" stroke="#8a94b5" stroke-width="2" fill="none"/><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.15}" fill="${fill}"/><ellipse cx="${x - r * 0.35}" cy="${y - r * 0.45}" rx="${r * 0.18}" ry="${r * 0.28}" fill="#fff" opacity=".6"/>`;
  const card = (x, y, w, h, label, fill = '#fff', rot = 0) =>
    `<g transform="rotate(${rot} ${x + w / 2} ${y + h / 2})"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${w * 0.16}" fill="${fill}" stroke="${C.ink}" stroke-width="3"/>${txt(x + w / 2, y + h / 2, label, w * 0.42)}</g>`;
  const ship = (x, y, s, fill = C.sun, edge = '#fff') =>
    `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-18 13 14 0 7-13 14Z" fill="${fill}" stroke="${edge}" stroke-width="3" stroke-linejoin="round"/></g>`;

  const carBody = (x, y, s, fill, edge = 'none') =>
    `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-52 4-46-14-24-17-10-34H16L30-15 52-8 54 6Z" fill="${fill}" stroke="${edge}" stroke-width="2" stroke-linejoin="round"/><path d="M-16-17-6-29H13L22-16Z" fill="#dff1ff"/><circle cx="-29" cy="7" r="12" fill="${C.ink}"/><circle cx="31" cy="7" r="12" fill="${C.ink}"/><circle cx="-29" cy="7" r="4" fill="#cfd8f5"/><circle cx="31" cy="7" r="4" fill="#cfd8f5"/></g>`;

  // ---- Bosses: grumpy, never scary ----
  const face = (y, gap = 18, mouth = 'M36 72q14-10 28 0') => [50 - gap, 50 + gap].map((x, i) =>
    `<circle cx="${x}" cy="${y}" r="10" fill="#fff"/><circle cx="${x}" cy="${y + 2}" r="5" fill="${C.ink}"/><path d="M${x - 12} ${y - (i ? 8 : 16)}l24 ${i ? -8 : 8}" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/>`).join('') +
    `<path d="${mouth}" stroke="${C.ink}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  const BOSSES = [
    ['Gloop', `<path d="M10 92q-6-44 14-62 26-24 52 0 20 18 14 62-10-8-20 0-10 8-20 0-10-8-20 0-10 8-20 0Z" fill="${C.leaf}"/>${face(50)}`],
    ['Cinder', `<path d="M14 40-2 26l8 30ZM86 40l16-14-8 30Z" fill="#f0a23f"/><path d="M30 24 24 4 42 18ZM70 24 76 4 58 18Z" fill="${C.sun}"/><path d="M16 50q0-34 34-34t34 34v18q0 26-34 26T16 68Z" fill="${C.coral}"/><path d="M34 80q16 12 32 0v10q-16 8-32 0Z" fill="#ffd9a8"/>${face(46)}`],
    ['Frosty', `<path d="M12 60Q8 14 50 12t38 48l-4 32-12-8-10 10-12-9-12 9-10-10-12 8Z" fill="#d7efff" stroke="#8cc7ea" stroke-width="3"/><path d="M24 22 14 8M76 22 86 8" stroke="#8cc7ea" stroke-width="8" stroke-linecap="round"/>${face(48)}`],
    ['Inky', `<path d="M16 46a34 34 0 0 1 68 0v18q12 4 10 22-8-2-12-10-2 16-12 18-2-12-8-14-4 14-12 14t-12-14q-6 2-8 14-10-2-12-18-4 8-12 10-2-18 10-22Z" fill="${C.grape}"/>${face(46)}`],
    ['Rocko', `<path d="M18 92 8 58 20 24 46 10 78 18 94 50 84 92Z" fill="#8b96b8"/><path d="M20 24 46 34 78 18M46 34 42 10M8 58l14 6M94 50l-14 12" stroke="#6b769a" stroke-width="3" fill="none"/>${face(52)}`],
  ];
  const bossBody = (i, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${BOSSES[i % BOSSES.length][1]}</g>`;
  const boss = (i) => ({ name: BOSSES[i % BOSSES.length][0], html: svg('-6 -2 112 102', BOSSES[i % BOSSES.length][1], 'boss-art') });
  const heart = (on) => svg('0 0 24 24', `<path d="M12 21Q2 14 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2q0 6-10 13Z" fill="${on ? '#e8558a' : '#cfd3e2'}"/>`);
  const bolt = () => svg('0 0 24 24', `<path d="M14 2 5 14h6l-2 8 10-13h-6Z" fill="${C.sun}" stroke="${C.ink}" stroke-width="1.5" stroke-linejoin="round"/>`);

  // ---- Mode icons, 100 × 100 ----
  const ICONS = {
    match: card(12, 22, 36, 48, '2+1', '#fff', -6) + card(54, 30, 36, 48, '3', C.sun, 6),
    balloon: balloon(32, 40, 19, C.coral) + balloon(68, 48, 19, C.blue) + txt(32, 40, '4', 20, '#fff') + txt(68, 48, '7', 20, '#fff'),
    picture: `<rect x="12" y="18" width="76" height="64" rx="8" fill="${C.sky}"/><circle cx="68" cy="36" r="9" fill="${C.sun}"/><path d="M12 74 36 44 56 68 66 58 88 78V74q0 8-8 8H20q-8 0-8-8Z" fill="${C.leaf}"/><path d="M12 26q0-8 8-8h30v32H12ZM50 50h38v24q0 8-8 8H50Z" fill="${C.ink}" opacity=".82"/>${txt(31, 34, '?', 20, '#fff')}${txt(69, 66, '?', 20, '#fff')}`,
    cards: card(16, 26, 34, 48, '9', C.pink, -14) + card(48, 22, 34, 48, '7', '#fff', 10),
    snake: `<path d="M14 74h30q12 0 12-12t12-12h8" stroke="${C.leaf}" stroke-width="18" fill="none" stroke-linecap="round"/><circle cx="76" cy="46" r="4" fill="${C.ink}"/><circle cx="30" cy="32" r="14" fill="${C.coral}"/>${txt(30, 33, '5', 18, '#fff')}`,
    asteroid: rock(28, 30, 19) + rock(74, 36, 14) + txt(28, 31, '8', 18) + txt(74, 37, '6', 14) + ship(48, 74, 0.95),
    missile: `<path d="M20 12 46 46" stroke="${C.sun}" stroke-width="5" stroke-linecap="round" opacity=".6"/><circle cx="48" cy="48" r="9" fill="${C.coral}"/><path d="M14 88V66h14v10h10V58h16v18h10V64h18v24Z" fill="#8fb7ff"/><path d="M78 18 64 34" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
    fishing: `<path d="M4 50q12-7 23 0t23 0 23 0 23 0v32q0 12-12 12H16Q4 94 4 82Z" fill="#6cc6e6"/><path d="M22 10 58 22V56" stroke="${C.ink}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M26 72 12 60v24Z" fill="${C.coral}"/><ellipse cx="46" cy="72" rx="25" ry="16" fill="${C.coral}"/>${txt(44, 73, '6', 20, '#fff')}<circle cx="62" cy="68" r="3" fill="${C.ink}"/>`,
    boss: bossBody(0, 8, 14, 0.84) + `<path d="M58 4 42 34h14L46 60 74 24H58Z" transform="translate(22 34)" fill="${C.sun}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/>`,
    mole: `<ellipse cx="50" cy="82" rx="40" ry="12" fill="#6b4a2b"/><path d="M26 82V46a24 24 0 0 1 48 0v36Z" fill="#8d5f3c"/><circle cx="41" cy="40" r="4" fill="${C.ink}"/><circle cx="59" cy="40" r="4" fill="${C.ink}"/><ellipse cx="50" cy="47" rx="5" ry="3.5" fill="${C.pink}"/><rect x="28" y="54" width="44" height="22" rx="4" fill="${C.cream}" stroke="#6b4a2b" stroke-width="2"/>${txt(50, 66, '9', 18)}`,
    jump: `<rect x="8" y="76" width="44" height="14" rx="7" fill="${C.leaf}"/><rect x="50" y="36" width="42" height="18" rx="8" fill="${C.sun}"/>${txt(71, 45, '8', 15)}<path d="M28 70Q30 18 64 20" stroke="${C.ink}" stroke-width="3" stroke-dasharray="4 6" fill="none" stroke-linecap="round"/><circle cx="28" cy="62" r="13" fill="${C.grape}"/><circle cx="24" cy="59" r="3" fill="#fff"/><circle cx="33" cy="59" r="3" fill="#fff"/>`,
    drop: [[12, 64, C.blue, '4'], [38, 64, C.coral, '7'], [38, 38, C.teal, '3'], [64, 64, C.grape, '2'], [64, 10, '#ff9d3b', '8']].map(([x, y, f, n]) => `<rect x="${x}" y="${y}" width="24" height="24" rx="6" fill="${f}"/>${txt(x + 12, y + 13, n, 15, '#fff')}`).join('') + `<path d="M76 38v16m-6-6 6 7 6-7" stroke="${C.ink}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
    racer: `<rect x="4" y="60" width="92" height="26" rx="6" fill="#4b587f"/><path d="M12 74h14M40 74h14M68 74h14" stroke="#fff" stroke-width="4"/>${carBody(52, 58, 0.72, C.coral)}<path d="M4 34h16M0 46h14" stroke="${C.ink}" stroke-width="4" stroke-linecap="round" opacity=".5"/>`,
    tower: `<path d="M4 84h92" stroke="#e8c98c" stroke-width="18" stroke-linecap="round"/><rect x="30" y="34" width="26" height="38" rx="5" fill="#eef1fa" stroke="${C.ink}" stroke-width="2"/><circle cx="43" cy="30" r="17" fill="${C.coral}"/><circle cx="62" cy="40" r="4" fill="${C.ink}"/><circle cx="72" cy="50" r="4" fill="${C.ink}"/><path d="M72 88V78a10 10 0 0 1 20 0v10Z" fill="${C.grape}"/><circle cx="79" cy="77" r="2.6" fill="#fff"/><circle cx="86" cy="77" r="2.6" fill="#fff"/>`,
  };
  const icon = (id) => svg('0 0 100 100', ICONS[id], 'mode-icon');

  // ---- Small interface icons, 24 × 24 ----
  const line = (d) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
  const speaker = '<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5Z" fill="currentColor"/>';
  const UI = {
    pause: line('M8 5v14M16 5v14'),
    play: '<path d="M7 4.5v15l12-7.5Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    back: line('M14 5l-7 7 7 7'),
    again: line('M19 12a7 7 0 1 1-2.2-5.1M19 3v5h-5'),
    home: line('M4 11l8-7 8 7M6.5 10v9h11v-9'),
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/>' + line('M8 10V8a4 4 0 0 1 8 0v2'),
    soundOn: speaker + line('M15.5 9.5q2 2.5 0 5M18.5 7q4 5 0 10'),
    soundOff: speaker + line('M16 10l5 5M21 10l-5 5'),
    plus: line('M12 5v14M5 12h14'),
    check: line('M5 13l5 5 9-11'),
    erase: line('M9 6h11v12H9l-6-6ZM12 10l4 4M16 10l-4 4'),
    grown: '<circle cx="12" cy="7.5" r="4" fill="currentColor"/><path d="M4 21a8 8 0 0 1 16 0Z" fill="currentColor"/>',
    map: [4, 10, 16].flatMap((y) => [4, 10, 16].map((x) => `<rect x="${x}" y="${y}" width="4.5" height="4.5" rx="1.2" fill="currentColor"/>`)).join(''),
    gift: '<path d="M4 12h7v9H6a2 2 0 0 1-2-2ZM13 12h7v7a2 2 0 0 1-2 2h-5ZM3 7.5h8V11H3ZM13 7.5h8V11h-8Z" fill="currentColor"/><path d="M12 7Q5 7 6 3.5 8 1 12 7 16 1 18 3.5 19 7 12 7" fill="none" stroke="currentColor" stroke-width="2"/>',
    dots: [[6, 8], [12, 8], [18, 8], [6, 16], [12, 16]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="currentColor"/>`).join(''),
  };
  const ui = (id) => svg('0 0 24 24', UI[id], 'ui-icon');
  const stars = (n, of = 3) =>
    `<span class="stars" role="img" aria-label="${n} of ${of} stars">${Array.from({ length: of }, (_, i) =>
      svg('0 0 24 24', star(12, 13, 9, i < n ? C.sun : 'var(--star-off)'))).join('')}</span>`;

  // ---- Robo, the friendly card opponent ----
  const robo = () => svg('0 0 100 100',
    `<path d="M50 22V10" stroke="${C.ink}" stroke-width="5"/><circle cx="50" cy="9" r="6" fill="${C.coral}"/><rect x="14" y="22" width="72" height="60" rx="18" fill="#9fb8e8"/><rect x="24" y="34" width="52" height="24" rx="12" fill="${C.ink}"/><circle cx="38" cy="46" r="6" fill="#8ff0d0"/><circle cx="62" cy="46" r="6" fill="#8ff0d0"/><path d="M38 69q12 8 24 0" stroke="${C.ink}" stroke-width="5" fill="none" stroke-linecap="round"/>`, 'robo');

  // ---- Hidden pictures, 400 × 300 ----
  const hills = (a, b) => `<path d="M0 220q100-60 200 0t200-10v90H0Z" fill="${a}"/><path d="M0 255q120-40 230 0t170-5v50H0Z" fill="${b}"/>`;
  const cloud = (x, y) => `<g transform="translate(${x} ${y})" fill="#fff"><circle r="20"/><circle cx="24" cy="-10" r="24"/><circle cx="50" r="20"/><rect x="-4" width="58" height="20" rx="10"/></g>`;
  const flower = (x, y) => `<path d="M${x} ${y}v60" stroke="${C.leaf}" stroke-width="6"/>` +
    [0, 1, 2, 3, 4].map((i) => `<circle cx="${(x + 13 * Math.cos(i * 1.257)).toFixed(1)}" cy="${(y + 13 * Math.sin(i * 1.257)).toFixed(1)}" r="10" fill="${C.pink}"/>`).join('') +
    `<circle cx="${x}" cy="${y}" r="8" fill="${C.sun}"/>`;
  const PICTURES = [
    ['a rocket', `<rect width="400" height="300" fill="${C.night}"/>${[[40, 50], [110, 120], [70, 220], [330, 60], [360, 200], [290, 250], [150, 40]].map(([x, y], i) => star(x, y, 6 + (i % 3) * 3, '#ffe08a')).join('')}<circle cx="330" cy="130" r="34" fill="${C.coral}"/><ellipse cx="330" cy="130" rx="56" ry="10" fill="none" stroke="${C.sun}" stroke-width="7"/><path d="M172 215 140 262 182 246ZM228 215 260 262 218 246Z" fill="${C.coral}"/><path d="M200 34q46 60 34 192h-68q-12-132 34-192Z" fill="#f4f7ff"/><path d="M200 34q20 24 29 60h-58q9-36 29-60Z" fill="${C.coral}"/><circle cx="200" cy="132" r="20" fill="${C.blue}" stroke="${C.ink}" stroke-width="6"/><path d="M180 230h40l-20 56Z" fill="${C.sun}"/>`],
    ['a fish', `<rect width="400" height="300" fill="#7cc9f2"/><path d="M0 262q100-30 200 0t200 0v38H0Z" fill="#f3d9a0"/><path d="M50 270q-20-50 0-90t0-70M350 270q20-40 0-80t4-50" stroke="${C.teal}" stroke-width="14" fill="none" stroke-linecap="round"/><path d="M270 150 345 95v110Z" fill="${C.coral}"/><ellipse cx="190" cy="150" rx="105" ry="70" fill="${C.sun}"/><path d="M170 82q18 68 0 136M220 88q18 62 0 124" stroke="#fff" stroke-width="16" fill="none"/><circle cx="125" cy="135" r="15" fill="#fff"/><circle cx="122" cy="137" r="8" fill="${C.ink}"/><path d="M92 172q16 12 30 2" stroke="${C.ink}" stroke-width="6" fill="none" stroke-linecap="round"/><g fill="#fff" opacity=".7"><circle cx="60" cy="80" r="10"/><circle cx="76" cy="50" r="7"/><circle cx="52" cy="30" r="5"/></g>`],
    ['a house', `<rect width="400" height="300" fill="${C.sky}"/><circle cx="335" cy="60" r="32" fill="${C.sun}"/>${cloud(60, 60)}${hills('#a5dc86', C.leaf)}<rect x="130" y="135" width="150" height="120" fill="${C.cream}"/><path d="M110 140 205 62 300 140Z" fill="${C.coral}"/><rect x="186" y="190" width="40" height="65" rx="6" fill="${C.blue}"/><rect x="146" y="156" width="32" height="32" rx="4" fill="#8fd3ff"/><rect x="234" y="156" width="32" height="32" rx="4" fill="#8fd3ff"/><rect x="336" y="180" width="14" height="60" fill="#9c6b43"/><circle cx="343" cy="165" r="34" fill="${C.teal}"/>`],
    ['a cat', `<rect width="400" height="300" fill="#ffe1ec"/><circle cx="200" cy="300" r="120" fill="${C.grape}"/><path d="M118 130 108 32 182 80ZM282 130 292 32 218 80Z" fill="#f79d4d"/><path d="M124 105 120 54 162 82ZM276 105 280 54 238 82Z" fill="${C.pink}"/><ellipse cx="200" cy="150" rx="96" ry="84" fill="#f79d4d"/><ellipse cx="163" cy="140" rx="17" ry="21" fill="#fff"/><ellipse cx="237" cy="140" rx="17" ry="21" fill="#fff"/><circle cx="165" cy="143" r="9" fill="${C.ink}"/><circle cx="235" cy="143" r="9" fill="${C.ink}"/><path d="M190 172h20l-10 11Z" fill="${C.ink}"/><path d="M200 184q-12 16-28 6M200 184q12 16 28 6M130 170 80 160M130 182 82 188M270 170 320 160M270 182 318 188" stroke="${C.ink}" stroke-width="5" fill="none" stroke-linecap="round"/>`],
    ['a dinosaur', `<rect width="400" height="300" fill="#d9f2ff"/><circle cx="60" cy="60" r="28" fill="${C.sun}"/>${cloud(280, 50)}${hills('#f3d9a0', '#e8c27a')}<path d="M98 162 112 140 126 154ZM132 150 146 126 160 144ZM168 144 182 122 196 144ZM202 150 214 130 228 148Z" fill="${C.coral}"/><path d="M70 250q-10-70 60-90 60-16 90 0 20-10 22-50 0-40 44-40 46 0 46 34 0 26-40 28-12 0-16 18-6 60-36 78v34h-26v-24h-60v24h-28v-32q-30-6-56 20Z" fill="${C.teal}"/><circle cx="290" cy="96" r="8" fill="#fff"/><circle cx="292" cy="97" r="4" fill="${C.ink}"/><path d="M296 118q16 4 28-4" stroke="${C.ink}" stroke-width="4" fill="none" stroke-linecap="round"/>`],
    ['a butterfly', `<rect width="400" height="300" fill="#e7f8d8"/>${flower(50, 250)}${flower(120, 270)}${flower(290, 265)}${flower(355, 245)}<g fill="${C.blue}"><ellipse cx="135" cy="100" rx="66" ry="54" transform="rotate(24 135 100)"/><ellipse cx="265" cy="100" rx="66" ry="54" transform="rotate(-24 265 100)"/></g><g fill="${C.coral}"><circle cx="150" cy="182" r="42"/><circle cx="250" cy="182" r="42"/></g><g fill="#fff"><circle cx="125" cy="95" r="20"/><circle cx="275" cy="95" r="20"/><circle cx="150" cy="184" r="15"/><circle cx="250" cy="184" r="15"/></g><rect x="187" y="70" width="26" height="150" rx="13" fill="${C.ink}"/><path d="M196 74q-6-40-34-42M204 74q6-40 34-42" stroke="${C.ink}" stroke-width="6" fill="none" stroke-linecap="round"/>`],
  ];
  const picture = (i) => ({ name: PICTURES[i % PICTURES.length][0], html: svg('0 0 400 300', PICTURES[i % PICTURES.length][1], 'picture-art') });

  // ---- Pictures that are the question: clocks, coins and shaded shapes. They go on canvases too, so no CSS. ----
  const turn = (a, r, cx = 50, cy = 50) => [+(cx + r * Math.sin(a * 6.28319)).toFixed(2), +(cy - r * Math.cos(a * 6.28319)).toFixed(2)];
  /** A clock face in a 100 × 100 box. Short red hand for hours, long blue hand for minutes. */
  function clockBody(t) {
    const hand = (a, r, w, color) => `<path d="M50 50 ${turn(a, r).join(' ')}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;
    const ticks = Array.from({ length: 60 }, (_, i) => `M${turn(i / 60, i % 5 ? 44 : 42).join(' ')} ${turn(i / 60, 46).join(' ')}`).join('');
    return `<circle cx="50" cy="50" r="47.5" fill="#fff" stroke="${C.ink}" stroke-width="4"/><path d="${ticks}" stroke="#6f7ba6" stroke-width="1"/>` +
      Array.from({ length: 12 }, (_, i) => { const [x, y] = turn((i + 1) / 12, 36); return txt(x, y + 0.5, i + 1, 10.5); }).join('') +
      hand((t % 720) / 720, 17, 6, '#e0452b') + hand((t % 60) / 60, 28.5, 4, C.blue) + `<circle cx="50" cy="50" r="4.5" fill="${C.ink}"/>`;
  }
  const clock = (t, cls) => svg('0 0 100 100', clockBody(t), cls);

  // Sized like the real coins. The letter stands in for the portrait: Penny, Nickel, Dime, Quarter.
  const COINS = { 1: [21, 'P', '#d98a4e', '#8f4d1c'], 5: [23.5, 'N', '#d5dae6', '#76809c'], 10: [19.5, 'D', '#e6eaf2', '#76809c'], 25: [28, 'Q', '#c6cddd', '#5f6a89'] };
  /** One coin or bill as { w, h, at(x, y) }. With `worth` a coin shows its value in place of its letter. */
  function cash(v, worth) {
    if (v >= 100) {
      return {
        w: 84, h: 40,
        at: (x, y) => `<g transform="translate(${x} ${y})"><rect x="1" y="1" width="82" height="38" rx="5" fill="${v === 500 ? '#a9cfe0' : '#b7dba8'}" stroke="#3c7a4c" stroke-width="2"/><rect x="6" y="6" width="72" height="28" rx="3" fill="none" stroke="#3c7a4c" stroke-width="1"/><circle cx="42" cy="20" r="13" fill="#eef8e8"/>${txt(42, 20.5, `$${v / 100}`, 15, '#235c34')}</g>`,
      };
    }
    const [r, letter, fill, edge] = COINS[v];
    return {
      w: r * 2, h: r * 2,
      at: (x, y) => `<g transform="translate(${x + r} ${y + r})"><circle r="${r - 1.5}" fill="${fill}" stroke="${edge}" stroke-width="3"/><circle r="${r - 5.5}" fill="none" stroke="${edge}" stroke-width="1" opacity=".6"/>${txt(0, 1, worth ? `${v}¢` : letter, worth ? 14 : 19, v === 1 ? '#5a2c0b' : C.ink)}</g>`,
    };
  }
  function cashRows(list, maxWidth, worth) {
    const GAP = 5;
    let rows = [];
    for (const v of list) {
      const item = cash(v, worth), bills = v >= 100, row = rows[rows.length - 1];
      if (row && row.bills === bills && row.w + GAP + item.w <= maxWidth) {
        row.items.push(item);
        row.w += GAP + item.w;
        row.h = Math.max(row.h, item.h);
      } else rows.push({ items: [item], w: item.w, h: item.h, bills });
    }
    if (rows.length === 2 && rows[0].w + GAP + rows[1].w <= maxWidth) { // bills and coins side by side when there's room
      const [a, b] = rows;
      rows = [{ items: a.items.concat(b.items), w: a.w + GAP + b.w, h: Math.max(a.h, b.h) }];
    }
    const w = Math.max(...rows.map((r) => r.w)), h = rows.reduce((s, r) => s + r.h + GAP, -GAP);
    let y = 0, body = '';
    for (const r of rows) {
      let x = (w - r.w) / 2;
      for (const it of r.items) { body += it.at(x, y + (r.h - it.h) / 2); x += it.w + GAP; }
      y += r.h + GAP;
    }
    return { w, h, body };
  }
  /** Slice i of n in a circle of radius r around (50, 50). */
  const slice = (i, n, r) => `M50 50 ${turn(i / n, r).join(' ')}A${r} ${r} 0 0 1 ${turn((i + 1) / n, r).join(' ')}Z`;
  const part = (on) => `fill="${on ? C.coral : '#fff'}" stroke="${C.ink}" stroke-width="2.5" stroke-linejoin="round"`;
  const partsRow = (top, bottom, y = 0, w = 150, h = 46) => Array.from({ length: bottom }, (_, i) =>
    `<rect x="${(2 + (i * (w - 4)) / bottom).toFixed(2)}" y="${y + 2}" width="${((w - 4) / bottom).toFixed(2)}" height="${h - 4}" ${part(i < top)}/>`).join('');
  /** The picture a problem asks about, as { w, h, html }. */
  function sight(s, maxWidth = 320) {
    const out = (w, h, body) => ({ w, h, html: svg(`0 0 ${+w.toFixed(1)} ${+h.toFixed(1)}`, body, 'sight-art') });
    if (s.kind === 'clock') return out(100, 100, clockBody(s.t));
    if (s.kind === 'money') { const r = cashRows(s.coins, maxWidth); return out(r.w, r.h, r.body); }
    if (s.bar) return out(150, 46, partsRow(s.top, s.bottom));
    return out(100, 100, Array.from({ length: s.bottom }, (_, i) => `<path d="${slice(i, s.bottom, 47)}" ${part(i < s.top)}/>`).join(''));
  }
  /** The hint picture for a time, money or fraction problem, or '' when there's nothing to add. */
  function hint(p) {
    const frame = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" class="dots" style="max-width:${w * 1.5}px" aria-hidden="true">${body}</svg>`;
    if (p.kind === 'read') { // minutes around the outside
      return frame(140, 140, `<g transform="translate(20 20)">${clockBody(p.sight.t)}</g>` +
        Array.from({ length: 12 }, (_, i) => txt(...turn(i / 12, 59, 70, 70), `:${String(i * 5).padStart(2, '0')}`, 10, C.blue)).join(''));
    }
    if (p.sight && p.sight.kind === 'money') { const r = cashRows(p.sight.coins, 320, true); return frame(r.w, r.h, r.body); }
    const list = p.options ? p.options.slice().sort() : p.parts;
    if (!list) return '';
    const { top, bottom } = MG.topics;
    return frame(210, list.length * 34, list.map((v, i) => {
      const unknown = p.kind === 'equal' && i > 0; // the bar to fill in
      return partsRow(unknown ? 0 : top(v), bottom(v), i * 34, 150, 30) + txt(182, i * 34 + 16, `${unknown ? '?' : top(v)}/${bottom(v)}`, 18);
    }).join(''));
  }

  // ---- Things the hands-on games are made of ----
  const GOODS = [
    ['a ball', `<circle cx="50" cy="50" r="38" fill="${C.coral}"/><path d="M14 40q36 20 72 0M14 60q36-20 72 0" stroke="#fff" stroke-width="6" fill="none"/>`],
    ['a kite', `<path d="M50 6 82 44 50 82 18 44Z" fill="${C.blue}"/><path d="M50 6v76M18 44h64" stroke="#fff" stroke-width="4"/><path d="M50 82q14 8 0 16" stroke="${C.ink}" stroke-width="4" fill="none"/>`],
    ['an apple', `<path d="M50 30Q20 14 14 46q0 36 26 46 10-4 20 0 26-10 26-46-6-32-36-16Z" fill="#e0452b"/><path d="M50 30q0-14 8-22" stroke="#6b4a2b" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M56 18q18-12 24 0-12 10-24 0Z" fill="${C.leaf}"/>`],
    ['a book', `<rect x="18" y="12" width="64" height="76" rx="6" fill="${C.grape}"/><rect x="26" y="12" width="5" height="76" fill="#fff" opacity=".5"/><rect x="40" y="26" width="32" height="20" rx="4" fill="${C.sun}"/>`],
    ['a robot', `<rect x="28" y="48" width="44" height="38" rx="8" fill="#9fb8e8"/><rect x="22" y="14" width="56" height="32" rx="12" fill="#9fb8e8"/><circle cx="40" cy="30" r="6" fill="${C.ink}"/><circle cx="60" cy="30" r="6" fill="${C.ink}"/><path d="M50 14V4" stroke="${C.ink}" stroke-width="4"/><circle cx="50" cy="66" r="7" fill="${C.sun}"/>`],
  ];
  const goods = (i) => ({ name: GOODS[i % GOODS.length][0], html: svg('0 0 100 100', GOODS[i % GOODS.length][1], 'goods') });
  const money = (v) => { const c = cash(v); return svg(`0 0 ${c.w} ${c.h}`, c.at(0, 0), v >= 100 ? 'money bill' : 'money'); };
  /** A pizza cut into n slices; the ones in `on` have topping. Each can be tapped through its data-slice. */
  function pizza(n, on) {
    const spots = [[0.5, 0.62], [0.28, 0.84], [0.72, 0.84]].slice(0, n > 8 ? 1 : 3); // [part of the slice's angle, part of the radius]
    const topping = (i) => spots.map(([a, r]) => { const [x, y] = turn((i + a) / n, 44 * r); return `<circle cx="${x}" cy="${y}" r="${n > 5 ? 3.2 : 4.6}" fill="#e0452b"/>`; }).join('');
    return svg('0 0 100 100', '<circle cx="50" cy="50" r="49" fill="#d9964a"/>' + Array.from({ length: n }, (_, i) =>
      `<g data-slice="${i}" class="slice"${n > 1 ? ` role="button" tabindex="0" aria-pressed="${on.has(i)}" aria-label="Slice ${i + 1}"` : ''}><path d="${n === 1 ? 'M50 6a44 44 0 1 0 .01 0Z' : slice(i, n, 44)}" fill="${on.has(i) ? C.sun : '#fff1cf'}" stroke="#a8620a" stroke-width="1.6" stroke-linejoin="round"/>${on.has(i) ? topping(i) : ''}</g>`).join(''), 'pizza')
      .replace(' aria-hidden="true"', '');
  }

  // ---- "Learn" dots: the problem as things to count ----
  function dots(p) {
    if (p.topic) return hint(p);
    const { op, a, b, c } = p;
    const plusMinus = op === 'add' || op === 'sub';
    const n = op === 'add' || op === 'mul' ? c : a;
    if (p.missing || n === 0 || n > (plusMinus ? 20 : 100)) return '';
    const dot = (x, y, fill, crossed) => `<circle cx="${x}" cy="${y}" r="9" fill="${fill}"/>` +
      (crossed ? `<path d="M${x - 9} ${y - 9}l18 18" stroke="${C.ink}" stroke-width="3.5" stroke-linecap="round"/>` : '');
    let out = '', w = 0, h = 0;
    if (plusMinus) {
      for (let i = 0; i < n; i++) { // rows of ten, with a gap after five
        const x = 12 + (i % 10) * 24 + (i % 10 >= 5 ? 10 : 0), y = 12 + Math.floor(i / 10) * 26;
        const gone = op === 'sub' && i >= a - b;
        out += dot(x, y, gone ? '#c9d1e6' : op === 'add' && i >= a ? C.coral : C.blue, gone);
        w = Math.max(w, x + 12); h = y + 12;
      }
    } else {
      const rows = op === 'mul' ? a : b, cols = op === 'mul' ? b : c;
      for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) out += dot(12 + k * 24, 12 + r * 24, r % 2 ? C.coral : C.blue);
      w = cols * 24; h = rows * 24;
    }
    return `<svg viewBox="0 0 ${w} ${h}" class="dots" style="max-width:${w * 1.5}px" aria-hidden="true">${out}</svg>`;
  }

  Object.assign(ICONS, {
    clock: `<g transform="translate(8 8) scale(.84)">${clockBody(605)}</g>`,
    shop: `<g transform="translate(20 2) scale(.58)">${GOODS[0][1]}</g><g transform="translate(8 58) scale(.74)">${cashRows([25, 10], 200).body}</g>`,
    pizza: `<circle cx="50" cy="50" r="42" fill="#d9964a"/>${[0, 1, 2, 3].map((i) => `<path d="${slice(i, 4, 37)}" fill="${i < 3 ? C.sun : '#fff1cf'}" stroke="#a8620a" stroke-width="2.5"/>`).join('')}${[[64, 34], [66, 64], [36, 66]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#e0452b"/>`).join('')}`,
  });

  // ---- Demo animations: how to play, with no words. Timing lives in style.css (.demo). ----
  const hand = (x, y) => `<g transform="translate(${x} ${y})"><g class="demo-hand"><path d="M-3-2v-20a6 6 0 0 1 12 0v13l16 4q8 3 6 11l-4 16q-2 8-10 8H4q-6 0-9-6L-14 8q-3-8 4-9Z" transform="translate(0 22)" fill="#fff" stroke="${C.ink}" stroke-width="3.5" stroke-linejoin="round"/></g></g>`;
  const win = (x, y) => `<g class="demo-win">${star(x - 34, y - 22, 9)}${star(x + 34, y - 18, 7)}${star(x, y - 40, 8)}</g>`;
  const SAMPLE = { // [question, wrong, right, wrong] for the demos of time, money and fraction levels
    time: [`<g transform="translate(122 2) scale(.56)">${clockBody(180)}</g>`, '4:00', '3:00', '2:00'],
    money: [`<g transform="translate(112 4) scale(.8)">${cashRows([5, 1], 200).body}</g>`, '7¢', '6¢', '2¢'],
    fractions: [`<g transform="translate(95 8) scale(.74)">${partsRow(3, 4)}</g>`, '1/4', '3/4', '4/5'],
  };
  function demo(id, variant, topic) {
    const dark = id === 'asteroid' || id === 'missile';
    const sample = ['asteroid', 'balloon', 'snake', 'match', 'fishing', 'mole', 'jump', 'tower'].includes(id) && SAMPLE[topic], digits = sample ? 17 : 24;
    const ask = sample ? sample[0] : txt(150, 24, '1 + 2', 26, dark ? '#fff' : C.ink);
    const spot = [[60, 100], [150, 92], [240, 104]], nums = sample ? sample.slice(1) : [4, 3, 2];
    const three = (shape, color = '#fff') => ask +
      spot.map(([x, y], i) => `<g class="${i === 1 ? 'demo-pop' : ''}">${shape(x, y, i)}${txt(x, y + 1, nums[i], digits, color)}</g>`).join('') +
      win(150, 92) + hand(150, 98);
    const handOfCards = (top, labels) => top + card(40, 96, 54, 70, labels[0]) +
      `<g class="demo-up">${card(123, 96, 54, 70, labels[1])}</g>` + card(206, 96, 54, 70, labels[2]) + win(150, 100) + hand(150, 136);
    // Shared by the Type-it modes: a sum, three keys, and the hand pressing the right one.
    const keys = (scene) => ask + scene + [2, 3, 4].map((n, i) =>
      `<rect x="${86 + i * 46}" y="126" width="38" height="38" rx="10" fill="${n === 3 ? C.sun : '#fff'}" stroke="${C.ink}" stroke-width="2"/>${txt(105 + i * 46, 146, n, 22)}`).join('') + hand(151, 146);
    const brick = (x, y, n, fill) => `<rect x="${x}" y="${y}" width="46" height="34" rx="8" fill="${fill}"/>${txt(x + 23, y + 18, n, 20, '#fff')}`;
    const bodies = {
      clock: () => txt(62, 90, '3:00', 34) + `<g transform="translate(120 14) scale(1.5)">${clockBody(180)}</g>` + win(225, 70) + hand(246, 90),
      shop: () => `<g transform="translate(30 20) scale(.8)">${GOODS[0][1]}</g>${txt(70, 124, '6¢', 30)}<rect x="130" y="14" width="150" height="76" rx="12" fill="#fff"/>` +
        cash(5).at(150, 30) + `<g class="demo-fall">${cash(1).at(214, 32)}</g>` + cash(5).at(150, 112) + cash(1).at(214, 114) + win(235, 64) + hand(234, 136),
      pizza: () => txt(62, 90, '3/4', 38) + `<g transform="translate(120 14) scale(1.5)"><circle cx="50" cy="50" r="49" fill="#d9964a"/>${[0, 1, 2, 3].map((i) =>
        `<path d="${slice(i, 4, 44)}" fill="${i === 1 || i === 2 ? C.sun : '#fff1cf'}" stroke="#a8620a" stroke-width="1.6"/>`).join('')}<path class="demo-cube" d="${slice(0, 4, 44)}" fill="${C.sun}" stroke="#a8620a" stroke-width="1.6"/></g>` + hand(212, 62),
      fishing: () => `<path d="M0 46h300v114q0 20-20 20H20q-20 0-20-20Z" fill="#8fd6ee"/>` + three((x, y, i) => { const f = [C.coral, C.blue, C.teal][i]; return `<path d="M${x - 24} ${y}l-18-14v28Z" fill="${f}"/><ellipse cx="${x}" cy="${y}" rx="30" ry="20" fill="${f}"/><circle cx="${x + 20}" cy="${y - 5}" r="3" fill="${C.ink}"/>`; }),
      mole: () => three((x, y, i) => `<ellipse cx="${x}" cy="${y + 34}" rx="36" ry="9" fill="#6b4a2b"/><path d="M${x - 24} ${y + 34}v-44a24 24 0 0 1 48 0v44Z" fill="#8d5f3c"/><circle cx="${x - 8}" cy="${y - 18}" r="3" fill="${C.ink}"/><circle cx="${x + 8}" cy="${y - 18}" r="3" fill="${C.ink}"/>`),
      jump: () => ask + spot.map(([x, y], i) => `<rect x="${x - 34}" y="${y - 26}" width="68" height="26" rx="10" fill="${C.sun}"/>${txt(x, y - 12, nums[i], sample ? 17 : 20)}`).join('') +
        `<rect x="106" y="158" width="88" height="14" rx="7" fill="${C.leaf}"/><g class="demo-leap"><circle cx="150" cy="140" r="17" fill="${C.grape}"/><circle cx="144" cy="136" r="4" fill="#fff"/><circle cx="156" cy="136" r="4" fill="#fff"/></g>` + win(150, 62) + hand(172, 84),
      drop: () => txt(150, 24, '? + ? = 5', 24) + [40, 96, 152, 208].map((x) => `<rect x="${x}" y="44" width="52" height="128" rx="10" fill="#fff"/>`).join('') +
        brick(43, 134, 4, C.blue) + brick(155, 134, 2, C.coral) + `<g class="demo-fall">${brick(155, 98, 3, C.teal)}</g>` + win(178, 100) + hand(190, 130),
      tower: () => `<path d="M0 84h250" stroke="#e8c98c" stroke-width="26"/>` + ask + `<circle cx="266" cy="84" r="20" fill="#c98d4b"/><g class="demo-pop"><path d="M196 94V80a14 14 0 0 1 28 0v14Z" fill="${C.grape}"/><circle cx="205" cy="79" r="3" fill="#fff"/><circle cx="215" cy="79" r="3" fill="#fff"/></g><rect x="52" y="42" width="22" height="28" rx="4" fill="#eef1fa"/><circle cx="63" cy="40" r="14" fill="${C.coral}"/>` +
        nums.map((n, i) => `<rect x="${46 + i * 72}" y="122" width="60" height="42" rx="12" fill="${i === 1 ? C.sun : '#fff'}" stroke="${C.ink}" stroke-width="2"/>${txt(76 + i * 72, 144, n, digits)}`).join('') + win(210, 84) + hand(152, 146),
      racer: () => keys(`<rect x="0" y="84" width="300" height="32" fill="#4b587f"/><path d="M16 100h30M86 100h30M156 100h30M226 100h30" stroke="#fff" stroke-width="4"/><g class="demo-zoom">${carBody(80, 92, 0.7, C.coral)}</g>`),
      boss: () => keys(`<g transform="translate(34 46) scale(.7)"><circle cx="50" cy="54" r="36" fill="${C.sun}"/><circle cx="40" cy="48" r="7" fill="#fff"/><circle cx="62" cy="48" r="7" fill="#fff"/><circle cx="42" cy="49" r="3" fill="${C.ink}"/><circle cx="64" cy="49" r="3" fill="${C.ink}"/><path d="M36 68q14 12 28 0" stroke="${C.ink}" stroke-width="5" fill="none" stroke-linecap="round"/></g><g class="demo-shake">${bossBody(0, 204, 44, 0.74)}</g>` + win(240, 78)),
      asteroid: () => three((x, y) => rock(x, y, 26), C.ink) + ship(150, 160, 0.9),
      balloon: () => three((x, y, i) => balloon(x, y, 25, [C.coral, C.blue, C.teal][i])),
      snake: () => three((x, y, i) => `<circle cx="${x}" cy="${y}" r="22" fill="${[C.coral, C.blue, C.grape][i]}"/>`) +
        `<path d="M30 164h80q34 0 36-26" stroke="${C.leaf}" stroke-width="16" fill="none" stroke-linecap="round"/>`,
      match: () => variant === 'memory'
        ? card(50, 50, 54, 72, '1+2') + card(123, 50, 54, 72, '', C.grape) + card(196, 50, 54, 72, '3', C.sun) + win(223, 80) + hand(223, 90)
        : three((x, y, i) => `<rect x="${x - 34}" y="${y - 28}" width="68" height="56" rx="14" fill="${[C.coral, C.blue, C.teal][i]}"/>`),
      cards: () => variant === 'pairs' ? handOfCards(card(123, 8, 54, 62, '1+2', C.sky), ['1+1', '3+0', '4+1'])
        : variant === 'target' ? handOfCards(`<circle cx="150" cy="38" r="30" fill="${C.sun}"/>${txt(150, 39, '5', 32)}`, ['1+1', '4+1', '3+0'])
        : handOfCards(card(123, 8, 54, 62, '1+2', C.sky), ['1+1', '4+1', '2+0']),
      picture: () => ask + `<rect x="30" y="56" width="100" height="90" rx="12" fill="#fff" stroke="${C.ink}" stroke-width="3" stroke-dasharray="7 6"/>` +
        [0, 1, 2].map((i) => `<rect x="${44 + i * 26}" y="90" width="20" height="20" rx="4" fill="${C.blue}" class="demo-cube"/>`).join('') +
        `<rect x="180" y="56" width="90" height="90" rx="12" fill="${C.sky}"/>${star(225, 100, 24)}<rect x="180" y="56" width="90" height="90" rx="12" fill="${C.ink}" class="demo-pop"/>` + hand(96, 104),
      missile: () => `<g class="demo-pop"><path d="M120 0 150 40" stroke="${C.sun}" stroke-width="6" stroke-linecap="round" opacity=".6"/><rect x="114" y="36" width="72" height="32" rx="16" fill="#fff"/>${txt(150, 53, '1 + 2', 20)}</g><path d="M14 120V98h16v10h12V88h18v32ZM240 120V90h18v14h12v-8h16v24Z" fill="#8fb7ff"/>` +
        [2, 3, 4].map((n, i) => `<rect x="${86 + i * 46}" y="126" width="38" height="38" rx="10" fill="${n === 3 ? C.sun : '#fff'}"/>${txt(105 + i * 46, 146, n, 22)}`).join('') + win(150, 60) + hand(151, 146),
    };
    return svg('0 0 300 180', `<rect width="300" height="180" rx="20" fill="${dark ? C.night : '#eaf4ff'}"/>` + bodies[id](), 'demo');
  }

  // ---- Prizes: looks only, never anything that changes difficulty. [stars needed, name, value] ----
  const PRIZES = {
    ship: { label: 'Ships', where: 'Asteroid Blaster', items: [[0, 'Sunny', '#ffc531'], [4, 'Coral', '#ff7a59'], [10, 'Mint', '#3ddbb3'], [18, 'Bubblegum', '#ff9ec4'], [30, 'Comet', '#7fd4ff']] },
    card: { label: 'Card backs', where: 'Match Up and Card Clash', items: [[0, 'Grape', '#8661c1'], [6, 'Ocean', '#2f80ed'], [12, 'Forest', '#17a589'], [22, 'Sunset', '#f0763f'], [34, 'Midnight', '#1d2b53']] },
    car: { label: 'Cars', where: 'Math Racer', items: [[0, 'Cherry', '#e8553a'], [5, 'Sky', '#2f80ed'], [11, 'Lime', '#5fae2e'], [20, 'Berry', '#8661c1'], [32, 'Gold', '#e0a100']] },
    city: { label: 'Cities', where: 'Missile Defense', items: [[0, 'Downtown', 'towers'], [8, 'Castle', 'castle'], [15, 'Moon base', 'domes'], [26, 'Toy blocks', 'blocks']] },
  };
  const cityPath = { // drawn in a 60 × 44 box with the ground at y = 44
    towers: [['#8fb7ff', 'M4 44V20h14v24ZM22 44V4h16v40ZM42 44V14h14v30Z'], ['#ffe08a', 'M8 25h5v5h-5ZM27 10h6v5h-6ZM27 20h6v5h-6ZM46 20h5v5h-5Z']],
    castle: [['#c9b8ef', 'M4 44V12h5v5h4v-5h5v12h24V12h5v5h4v-5h5v32Z'], ['#ffc531', 'M24 44V32a6 6 0 0 1 12 0v12Z']],
    domes: [['#9fe8d4', 'M4 44a14 14 0 0 1 28 0ZM26 44a15 20 0 0 1 30 0Z'], ['#ffc531', 'M38 44v-8h6v8Z']],
    blocks: [['#ff7a59', 'M4 26h16v18H4Z'], ['#ffc531', 'M22 26h16v18H22Z'], ['#3ddbb3', 'M40 26h16v18H40Z'], ['#7fd4ff', 'M13 7h16v18H13ZM31 7h16v18H31Z']],
  };
  function prizeArt(kind, value) {
    if (kind === 'ship') return svg('-24 -24 48 48', ship(0, 0, 1.1, value, C.ink), 'prize-art');
    if (kind === 'car') return svg('-58 -44 116 70', carBody(0, 0, 1, value, C.ink), 'prize-art');
    if (kind === 'city') return svg('0 0 60 46', cityPath[value].map(([f, d]) => `<path d="${d}" fill="${f}" stroke="${C.ink}" stroke-width=".8"/>`).join(''), 'prize-art');
    return svg('0 0 48 48', `<rect x="9" y="3" width="30" height="42" rx="6" fill="${value}"/>${star(24, 24, 8, '#ffffff66')}`, 'prize-art');
  }
  const look = (profile, kind) => (PRIZES[kind].items[profile.look[kind]] || PRIZES[kind].items[0])[2];

  MG.art = { C, avatar, AVATARS: AV.length, icon, ui, stars, robo, picture, PICTURES: PICTURES.length, dots, demo, boss, heart, bolt, PRIZES, prizeArt, cityPath, look, sight, clock, money, goods, GOODS: GOODS.length, pizza };
})();
