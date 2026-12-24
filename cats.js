// Simba (BKH, beige) und Sapha (weiß, lange spitze Ohren, blaue Augen) als Pixelfiguren, die durch die ganze App laufen.
// Kanten zum Draufsitzen sind Elemente mit data-perch.
// Köpfe sind von Hand gesetzt, Körper werden aus einfachen Formen gebaut und automatisch umrandet.
const Cats = (() => {
  const HEAD = {
    simba: ['..oo.......oo..', '.obpo.....opbo.', '.obbbooooobbbo.', 'obbbbsbsbsbbbbo', 'obbbbbbbbbbbbbo', 'obbwkcbbbwkcbbo', 'obbckcbbbckcbbo', 'obbcccbnbcccbbo', 'ohhhbmlmlmbhhho', 'obbbblmlmlbbbbo', '.obbbblllbbbbo.', '..ooooooooooo..'],
    sapha: ['oo.........oo', 'oso.......oso', 'obo.......obo', 'obpo.....opbo', 'obppo...oppbo', 'obppbooobppbo', '.obpbbsbbpbo.', '.obbbbsbbbbo.', '.owkcbbbwkco.', '.ockcbbbckco.', '.occcbnbccco.', '.obhmbmbmhbo.', '..obbmbmbbo..', '...osbbbso...', '....ooooo....'] };
  const PAL = {
    simba: { o: '#7a5233', b: '#efd3a7', s: '#ddb680', l: '#fcefd9', p: '#f2a99f', h: '#f5b79c', n: '#d9786c', m: '#7a5233', c: '#d98a1f', k: '#3a2415', w: '#fff' },
    sapha: { o: '#6d7886', b: '#ffffff', s: '#dde2e8', l: '#ffffff', p: '#f7bcc6', h: '#fbd0d8', n: '#e88a9b', m: '#6d7886', c: '#3f9be8', k: '#17407a', w: '#fff' } };
  const ICON = {
    heart: [['.r.r.', 'rrrrr', 'rrrrr', '.rrr.', '..r..'], { r: '#e23b7c' }], z: [['zzzz', '..z.', '.z..', 'zzzz'], { z: '#5a7f93' }], 
    coin: [['.ooo.', 'oyyyo', 'oywyo', 'oyyyo', '.ooo.'], { o: '#96650a', y: '#f7c531', w: '#fff3b8' }], yarn: [['..ooo..', '.orrro.', 'orprpro', 'orrprro', 'orprpro', '.orrro.', '..ooo..'], { o: '#8f0d53', r: '#e23b7c', p: '#ff9cc5' }], fish: [['.....oo..', 'o..ooffo.', 'offfffwfo', 'offfffffo', 'o..ooffo.', '.....oo..'], { o: '#1f4a6b', f: '#6fb7e8', w: '#fff' }], note: [['ggggggggg', 'glllgllg'+'g', 'gllgdgllg', 'glllgllg'+'g', 'ggggggggg'], { g: '#1f8a4a', l: '#9be3a8', d: '#0f5c2e' }], what: [['.o.', '.o.', '.o.', '...', '.o.'], { o: '#c0392b' }] };
  const GW = 38, GH = 29, cache = {};

  function sprite(cat, pose, f, eyes) {
    const key = [cat, pose, f, eyes].join(); if (cache[key]) return cache[key];
    const g = Array.from({ length: GH }, () => Array(GW).fill('.')), S = cat === 'simba';
    const set = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < GW && y < GH) g[y][x] = c; };
    const oval = (cx, cy, rx, ry, c) => { for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) for (let x = Math.ceil(cx - rx); x <= cx + rx; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) set(x, y, c); };
    const box = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, c); };
    const tail = (pts, w) => pts.forEach(([x, y], i) => box(x, y, w, w, i > pts.length - 4 ? 's' : 'b'));
    const outline = () => { const o = []; for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (g[y][x] === '.' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !'.o'.includes(g[y + b]?.[x + a] ?? '.'))) o.push([x, y]); o.forEach(([x, y]) => g[y][x] = 'o'); };
    const head = (x, y) => { const H = HEAD[cat], last = H.findLastIndex(r => r.includes('c')); H.forEach((r, j) => [...r].forEach((c, i) => { if (c === '.') return; if (eyes && 'ckw'.includes(c)) { const mid = 'ckw'.includes(r[i - 1]) && 'ckw'.includes(r[i + 1]); c = j === (mid ? last - 1 : last) ? 'm' : 'b'; } set(x + i, y + j, c); })); };
    if (pose === 'sit') {
      const sw = [0, 1, 2, 1][f % 4];
      tail(S ? [[24, 25], [26, 25], [27, 23 - sw], [28, 21 - sw], [27, 19 - sw]] : [[22, 26], [24, 26], [26, 25], [27, 23], [28, 21 - sw], [28, 19 - sw], [27, 17 - sw], [26 + sw, 15 - sw]], S ? 3 : 2);
      oval(18, 21, S ? 8 : 5.5, 7, 'b'); if (S) oval(18, 20, 4, 4.5, 'l'); else oval(22, 23, 1.6, 2, 's');
      box(S ? 13 : 14, 25, 4, 3, 'b'); box(S ? 20 : 19, 25, 4, 3, 'b'); outline(); box(18, 24, 1, 4, 'o');
      head(S ? 11 : 12, S ? 6 : 1);
    } else if (pose === 'sleep') {
      const br = f % 2; oval(20, 22.5 - br * .5, S ? 13 : 11.5, (S ? 6 : 5) + br * .5, 'b'); if (!S) oval(26, 20, 3, 1.5, 's'); else { box(24, 18, 1, 3, 's'); box(27, 18, 1, 3, 's'); }
      tail(S ? [[30, 25], [27, 25], [24, 25], [21, 25]] : [[31, 25], [29, 26], [27, 26], [25, 26], [23, 26], [21, 26]], S ? 3 : 2); outline();
      head(S ? 4 : 5, S ? 16 : 13);
    } else { // walk, crouch
      const cr = pose === 'crouch' ? 2 : 0, p = [[0, 2, 0, 2], [1, 1, 1, 1], [2, 0, 2, 0], [1, 1, 1, 1]][f % 4], by = (S ? 20 : 19) + cr, sw = [0, 1, 0, -1][f % 4];
      tail(S ? [[4, by - 2], [3, by - 4], [2, by - 6], [2 + sw, by - 8]] : [[4, by - 2], [3, by - 4], [2, by - 6], [2, by - 8], [2 + sw, by - 10], [3 + sw, by - 12]], S ? 3 : 2);
      oval(14, by, 10, S ? 6 : 4.5, 'b'); if (S) { oval(14, by + 3, 7, 2, 'l'); [9, 12, 15].forEach(x => box(x, by - 5, 1, 3, 's')); } else oval(10, by - 2, 3, 1.4, 's');
      [6, 10, 17, 21].forEach((x, i) => box(x + p[i] - 1, by + 3, S ? 3 : 2, 28 - by - 3 - (cr ? 0 : p[i] === 1 ? 0 : i % 2), i % 2 ? 's' : 'b'));
      outline(); head(S ? 17 : 18, (S ? 7 : 2) + cr + (pose === 'walk' && f % 2 ? 1 : 0));
    }
    return cache[key] = bake(g, PAL[cat]);
  }
  function bake(rows, pal) {
    const c = document.createElement('canvas'); c.width = Math.max(...rows.map(r => r.length)); c.height = rows.length; const x = c.getContext('2d');
    rows.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(i, j, 1, 1); } }));
    return c;
  }
  const icon = n => cache['i' + n] ??= bake(...ICON[n]);
  const headURL = {}; const head = n => headURL[n] ??= bake(HEAD[n], PAL[n]).toDataURL();

  /* ---------- Welt: die Katzen stehen auf Kanten der Oberfläche ---------- */
  const PX = 2, CW = GW * PX, CH = GH * PX, FPS = 30, still = matchMedia('(prefers-reduced-motion:reduce)');
  const rnd = (a, b) => a + Math.random() * (b - a), any = a => a[Math.random() * a.length | 0], T = s => Math.round(s * FPS);
  const fx = document.createElement('canvas'), fc = fx.getContext('2d'); fx.className = 'catfx'; fx.setAttribute('aria-hidden', 'true');
  const bub = document.createElement('p'); bub.className = 'catsay'; bub.hidden = true; bub.setAttribute('aria-hidden', 'true');
  const mk = (n, name) => {
    const el = document.createElement('canvas'); el.width = GW; el.height = GH; el.className = 'cat'; el.setAttribute('role', 'img'); el.setAttribute('aria-label', name + ', antippen zum Streicheln');
    return { n, name, el, cx: el.getContext('2d'), x: 0, y: 0, dir: 1, perch: null, mode: 'new', to: null, run: false, pose: 'sit', happy: 0, hop: 0, lost: 0, off: Math.random() * 60 | 0, key: '', tf: '' };
  };
  const A = mk('simba', 'Simba'), B = mk('sapha', 'Sapha'), both = [A, B], other = c => c === A ? B : A;
  let on = true, tick = 0, bits = [], toys = [], script = null, lines = () => [], nextSay = T(3), sayT = 0, speaker = null, dirty = false, P = [], onFeed = null;

  function scan() {
    const sheet = document.querySelector('.sheet:not([hidden])'), nav = document.querySelector('nav'), floor = nav && !sheet ? nav.getBoundingClientRect().top : innerHeight;
    P = [...document.querySelectorAll(sheet ? '.sheet' : '[data-perch]:not(.sheet)')].map(e => {
      const r = e.getBoundingClientRect(), fixed = !!e.closest('.fix'), wide = 'full' in e.dataset, mid = r.left + r.width / 2;
      const a = r.width < 130 ? mid : r.left + (wide ? 34 : r.width * .42), b = r.width < 130 ? mid : r.right - 34;
      return { n: e.dataset.perch, y: r.top, a, b, fixed, w: r.width };
    }).filter(p => p.w > 0 && p.y > 62 && p.y < innerHeight && (p.fixed || p.y < floor - 8));
  }
  const at = n => P.find(p => p.n === n), clamp = (x, p) => Math.max(p.a, Math.min(p.b, x)), roomy = () => P.filter(p => p.b - p.a > 95);
  const walk = (c, x, run = false) => { const p = at(c.perch); if (!p) return; c.to = clamp(x, p); c.run = run; };
  function leap(c, p, x = rnd(p.a, p.b)) {
    if (c.mode === 'new' || still.matches) { c.perch = p.n; c.mode = 'sit'; c.x = clamp(x, p); c.y = p.y; c.to = null; return; }
    if (c.y < -20 || c.y > innerHeight + 70) { c.y = c.y < 0 ? 0 : innerHeight + 60; }
    c.from = { x: c.x, y: c.y }; c.goal = { n: p.n, x: clamp(x, p) }; c.mode = 'air'; c.t = 0; c.len = Math.max(12, Math.min(28, Math.hypot(c.goal.x - c.x, p.y - c.y) / 14)); c.dir = c.goal.x < c.x ? -1 : 1; c.to = null;
  }
  const spark = (n, x, y, o = {}) => bits.push({ n, x, y, vx: 0, vy: -.9, g: 0, t: 0, life: T(1.3), ...o });
  const love = c => { c.happy = T(1.6); for (let i = 0; i < 3; i++) spark('heart', c.x + rnd(-24, 14), c.y - CH + rnd(0, 14), { t: -i * 5 }); };
  const say = (c, t) => { if (!on) return; speaker = c; bub.textContent = t; bub.hidden = false; sayT = T(4.5); };

  const wait = function* (s) { let n = T(s); while (n-- > 0) yield; };
  const settle = function* (...cs) { let n = T(9); while (n-- > 0 && cs.some(c => c.to !== null || c.mode === 'air' || c.mode === 'held')) yield; };
  const move = (c, p, x, run) => { if (!p) return; if (c.perch === p.n && c.mode === 'sit') walk(c, x, run); else leap(c, p, x); };
  const face = () => { A.dir = A.x < B.x ? 1 : -1; B.dir = -A.dir; };
  const poses = p => both.forEach(c => c.pose = p);
  const meet = function* (gap, run) {
    const r = roomy(), p = r.find(p => p.n === A.perch) || r.find(p => p.n === B.perch) || any(r); if (!p) return false;
    const m = Math.max(p.a + gap / 2, Math.min(p.b - gap / 2, rnd(p.a, p.b))), l = A.x < B.x ? A : B;
    move(l, p, m - gap / 2, run); move(other(l), p, m + gap / 2, run); yield* settle(A, B); face(); return A.perch === B.perch ? p.n : false;
  };
  const SC = {
    *stroll() { const c = any(both), p = at(c.perch); if (p) walk(c, rnd(p.a, p.b)); yield* settle(c); yield* wait(rnd(1, 2.5)); },
    *hop() { const c = any(both), q = P.filter(p => p.n !== c.perch); if (!q.length) return; c.pose = 'crouch'; yield* wait(.5); leap(c, any(q)); yield* settle(c); yield* wait(rnd(1, 2)); if (Math.random() < .5) { const p = at(c.perch); if (p && p.b - p.a > 60) { move(other(c), p, c.x < (p.a + p.b) / 2 ? c.x + 56 : c.x - 56); yield* settle(other(c)); } } yield* wait(1.5); },
    *cuddle() { if (!(yield* meet(60))) return; poses('stand'); yield* wait(.3); walk(A, A.x + A.dir * 6); walk(B, B.x + B.dir * 6); yield* wait(.4); face(); love(A); love(B); yield* wait(1.4); poses('sit'); yield* wait(2.5); },
    *chase() {
      const c = any(both), o = other(c); say(c, any(['Fang mich nicht!', 'Hab dich gleich!', 'Fangen spielen!']));
      for (let i = 0; i < 4; i++) { const q = P.filter(p => p.n !== o.perch); if (q.length && i % 2) leap(o, any(q)); else { const p = at(o.perch); if (p) walk(o, o.x - p.a > p.b - o.x ? p.a : p.b, true); } yield* wait(.55); const g = o.mode === 'air' ? at(o.goal.n) : at(o.perch); if (g) move(c, g, o.x + (o.x > c.x ? -50 : 50), true); yield* settle(A, B); }
      love(o); yield* wait(1.5);
    },
    *yarn(x) {
      const r = roomy(), p = r.length ? (r.find(p => p.n === A.perch) || any(r)) : null; if (!p) return;
      const m = Math.max(p.a + 48, Math.min(p.b - 48, x ?? (p.a + p.b) / 2)), l = A.x < B.x ? A : B, r2 = other(l), y = { n: 'yarn', x: m, y: Math.max(20, p.y - 170), vx: 0, vy: 0, perch: p.n, life: T(15) }; toys = [y];
      move(l, p, m - 52, true); move(r2, p, m + 52, true); yield* settle(A, B); face();
      for (let i = 0; i < 5; i++) { const c = i % 2 ? r2 : l; c.pose = 'crouch'; yield* wait(.4); c.pose = 'sit'; c.hop = T(.35); y.vx = (c === l ? 1 : -1) * 1.5; y.vy = -5; yield* wait(.6); y.vx = 0; }
      love(A); love(B); yield* wait(1); toys = [];
    },
    *nap() { if (!(yield* meet(66))) return; poses('sleep'); A.dir = A.x < B.x ? -1 : 1; B.dir = -A.dir; for (let i = 0; i < 10; i++) { const c = both[i % 2]; spark('z', c.x, c.y - 42, { vx: .4, vy: -.6, life: T(1.6) }); yield* wait(1); } poses('sit'); yield* wait(.6); },
    *groom() { const c = any(both); for (let i = 0; i < 4; i++) { c.happy = T(.45); c.hop = 4; yield* wait(.7); } yield* wait(1); },
    *feed() {
      const r = roomy(), p = r.find(p => p.n === A.perch) || any(r); if (!p) return; const m = Math.max(p.a + 45, Math.min(p.b - 45, (p.a + p.b) / 2)), l = A.x < B.x ? A : B;
      toys = [-1, 1].map(s => ({ n: 'fish', x: m + s * 13, y: Math.max(10, p.y - 190), vx: 0, vy: 0, perch: p.n, life: T(12) }));
      move(l, p, m - 48, true); move(other(l), p, m + 48, true); yield* settle(A, B); face();
      for (let i = 0; i < 5; i++) { both.forEach(c => { c.pose = i % 2 ? 'stand' : 'crouch'; }); yield* wait(.25); } toys = []; poses('sit'); love(A); love(B); say(any(both), any(['Mjam!', 'Lecker, danke!', 'Mehr Fisch bitte!'])); yield* wait(2.5);
    },
    *money(text) { say(B, text); for (let i = 0; i < 16; i++) spark('note', rnd(20, innerWidth - 40), -10 - rnd(0, 160), { vx: rnd(-.5, .5), vy: rnd(2, 3.6), g: .03, life: T(5) }); for (let i = 0; i < 4; i++) { both[i % 2].hop = T(.35); love(both[i % 2]); yield* wait(.45); } yield* wait(2); },
    *cheer(text) { say(A, text); A.hop = T(.35); yield* wait(.35); B.hop = T(.35); love(B); yield* wait(2.4); },
    *worry(text) { poses('crouch'); both.forEach(c => spark('what', c.x, c.y - CH - 8)); say(B, text); yield* wait(3); poses('sit'); }
  };
  const begin = (n, a) => { toys = []; both.forEach(c => { if (c.mode === 'sit') c.to = null; c.pose = 'sit'; }); script = SC[n](a); };
  function choose() { const h = new Date().getHours(), r = Math.random(); begin((h >= 22 || h < 7) && r < .45 ? 'nap' : any(['stroll', 'stroll', 'hop', 'hop', 'hop', 'cuddle', 'chase', 'yarn', 'groom', 'nap'])); }

  function step() {
    tick++; scan(); if (!P.length) return;
    for (const c of both) if (c.mode === 'new') leap(c, any(P.filter(p => p.n !== other(c).perch)) || P[0]);
    if (!still.matches && (!script || script.next().done)) choose();
    for (const c of both) {
      if (c.hop) c.hop--; if (c.happy) c.happy--;
      if (c.mode === 'held') continue;
      if (c.mode === 'air') {
        const p = at(c.goal.n); if (!p) { c.y += 14; if (c.y > innerHeight || ++c.lost > 20) { c.lost = 0; leap(c, any(P)); } continue; }
        const u = Math.min(1, ++c.t / c.len); c.x = c.from.x + (clamp(c.goal.x, p) - c.from.x) * u; c.y = c.from.y + (p.y - c.from.y) * u - Math.sin(u * Math.PI) * Math.min(80, 34 + Math.abs(p.y - c.from.y) * .15);
        if (u === 1) { c.mode = 'sit'; c.perch = p.n; c.lost = 0; } continue;
      }
      const p = at(c.perch); if (!p) { if (++c.lost > 6) { c.lost = 0; const r = P.filter(q => q.n !== other(c).perch || q.b - q.a > 95); leap(c, any(r.length ? r : P)); } continue; }
      c.lost = 0; c.y = p.y; c.x = clamp(c.x, p);
      if (c.to !== null) { const v = c.run ? 4.2 : 1.5, d = clamp(c.to, p) - c.x; if (Math.abs(d) <= v) { c.x += d; c.to = null; } else { c.dir = d < 0 ? -1 : 1; c.x += Math.sign(d) * v; } }
    }
    for (const t of toys) { const p = at(t.perch), fl = (p ? p.y : innerHeight) - icon(t.n).height * PX; t.vy += .7; t.y += t.vy; t.x += t.vx; if (t.y > fl) { t.y = fl; t.vy *= -.4; if (Math.abs(t.vy) < 1.2) t.vy = 0; } t.life--; }
    toys = toys.filter(t => t.life > 0 && at(t.perch));
    bits = bits.filter(b => { if (b.t++ >= 0) { b.vy += b.g; b.x += b.vx; b.y += b.vy; } return b.t < b.life && b.y < innerHeight; });
    if (sayT) { if (!--sayT) bub.hidden = true; }
    else if (--nextSay <= 0) { const l = lines(); if (l.length) say(any(both), any(l)); nextSay = T(38); }
    draw();
  }
  function draw() {
    for (const c of both) {
      const walking = c.mode === 'sit' && c.to !== null, air = c.mode === 'air', sleep = c.pose === 'sleep' && !walking && !air;
      const pose = air || walking ? 'walk' : c.mode === 'held' ? 'sit' : c.pose === 'stand' ? 'walk' : c.pose, f = air ? 0 : walking ? tick >> (c.run ? 1 : 3) : sleep ? tick >> 5 : pose === 'sit' ? tick + c.off >> 4 : 1;
      const eyes = sleep || c.happy > 0 || (tick + c.off) % 120 < 5, k = sleep ? f % 2 : f % 4, key = [pose, k, eyes].join();
      if (key !== c.key) { c.key = key; c.cx.clearRect(0, 0, GW, GH); c.cx.drawImage(sprite(c.n, pose, k, eyes), 0, 0); }
      const p = at(c.perch), page = c.mode === 'sit' && p && !p.fixed, y = c.y - Math.sin(Math.min(1, c.hop / T(.35)) * Math.PI) * 18 + (c.mode === 'held' ? CH * .55 : 0);
      const tf = `translate(${Math.round(c.x - CW / 2 + (page ? scrollX : 0))}px,${Math.round(y - CH + (page ? scrollY : 0))}px) rotate(${c.mode === 'held' ? Math.round(Math.sin(tick / 4) * 9) : 0}deg) scaleX(${c.dir})`;
      if (tf !== c.tf || page !== c.page) { c.tf = tf; c.page = page; c.el.style.position = page ? 'absolute' : 'fixed'; c.el.style.zIndex = page ? 4 : 45; c.el.style.transform = tf; }
    }
    if (!bub.hidden && speaker) { const w = bub.offsetWidth, h = bub.offsetHeight; bub.style.transform = `translate(${Math.round(Math.max(8, Math.min(innerWidth - w - 8, speaker.x - w / 2)))}px,${Math.round(Math.max(8, speaker.y - CH - h - 6))}px)`; }
    if (bits.length || toys.length || dirty) {
      const w = Math.ceil(innerWidth / PX), h = Math.ceil(innerHeight / PX); if (fx.width !== w || fx.height !== h) { fx.width = w; fx.height = h; } else fc.clearRect(0, 0, w, h);
      dirty = !!(bits.length || toys.length);
      for (const t of toys) { const i = icon(t.n); fc.drawImage(i, Math.round(t.x / PX - i.width / 2), Math.round(t.y / PX)); }
      for (const b of bits) if (b.t >= 0) { fc.globalAlpha = b.life - b.t < 10 ? .5 : 1; fc.drawImage(icon(b.n), Math.round(b.x / PX), Math.round(b.y / PX)); } fc.globalAlpha = 1;
    }
  }

  /* Antippen streichelt, Ziehen hebt hoch. Liegt ein Knopf unter der Katze, geht der Tipp an den Knopf. */
  for (const c of both) {
    let d = null;
    c.el.addEventListener('pointerdown', e => { d = { x: e.clientX, y: e.clientY }; try { c.el.setPointerCapture(e.pointerId); } catch {} });
    c.el.addEventListener('pointermove', e => { if (!d) return; if (c.mode !== 'held' && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 9) { c.mode = 'held'; c.to = null; toys = []; script = wait(60); say(c, any(['Huiii!', 'Lass mich runter!', 'Ich fliege!'])); } if (c.mode === 'held') { c.x = e.clientX; c.y = e.clientY; } });
    const up = e => {
      if (!d) return; d = null;
      if (c.mode === 'held') { scan(); const q = P.filter(p => p.y >= c.y - 10).sort((a, b) => a.y - b.y)[0] || P.at(-1); c.mode = 'sit'; if (q) leap(c, q, c.x); script = null; begin('cheer', any(['Puh, geschafft.', 'Nochmal!', 'Sanfte Landung.'])); return; }
      if (e.type === 'pointercancel') return;
      const under = document.elementsFromPoint(e.clientX, e.clientY).find(x => !both.some(k => k.el === x))?.closest('button,a,input,select,textarea,label,summary');
      if (under) { /^(INPUT|SELECT|TEXTAREA)$/.test(under.tagName) && !/checkbox|radio/.test(under.type) ? under.focus() : under.click(); return; }
      say(c, c.pose === 'sleep' ? 'Nur noch fünf Minuten …' : any(['Prrrrr', 'Miau!', 'Mehr davon!', 'Genau da!', 'Mrrrau!'])); love(c); if (c.pose !== 'sleep' && c.to === null) c.hop = T(.35);
    };
    c.el.addEventListener('pointerup', up); c.el.addEventListener('pointercancel', up);
  }
  let lastT = 0;
  const loop = t => { requestAnimationFrame(loop); if (t - lastT < 1000 / FPS - 3) return; lastT = t; if (on && !document.hidden) step(); };
  function start() { document.body.append(A.el, B.el, bub, fx); requestAnimationFrame(loop); }

  /* ---------- Das Katzenzimmer auf der Startseite ---------- */
  function room(cv, fill) {
    const w = Math.max(100, Math.floor(cv.clientWidth / 3)), h = 56; cv.width = w; cv.height = h; const x = cv.getContext('2d'), R = (a, b, c, d, f) => { x.fillStyle = f; x.fillRect(Math.round(a), Math.round(b), c, d); };
    const hr = new Date().getHours(), night = hr < 6 || hr >= 21, dusk = !night && (hr < 8 || hr >= 17), o = '#4a2f1b', wood = '#b87a45', lite = '#d99a5f';
    // Fenster
    const f = 7; R(f, 5, 32, 30, o); R(f + 1, 6, 30, 28, '#fff3df'); R(f + 3, 8, 26, 24, night ? '#16204d' : dusk ? '#ff9e7a' : '#9fdcff');
    if (night) { [[4, 3], [10, 8], [20, 4], [16, 14], [6, 16], [23, 11]].forEach(([a, b]) => R(f + 3 + a, 8 + b, 1, 1, '#fff')); R(f + 20, 11, 5, 5, '#ffe9a8'); R(f + 19, 11, 3, 3, '#16204d'); }
    else { R(f + (dusk ? 12 : 20), dusk ? 21 : 11, 6, 6, '#ffe07a'); if (dusk) R(f + 3, 24, 26, 8, '#d9688a'); else { R(f + 6, 16, 9, 3, '#fff'); R(f + 8, 14, 5, 2, '#fff'); } R(f + 3, 28, 26, 4, dusk ? '#7a4a7a' : '#6cc07a'); }
    R(f + 15, 8, 2, 24, '#fff3df'); R(f + 3, 19, 26, 2, '#fff3df'); R(f - 2, 35, 36, 3, o); R(f - 1, 35, 34, 2, lite);
    // Regal mit Sparglas, der Füllstand zeigt den Fortschritt aller Ziele
    const s = Math.round(w * .42); R(s - 1, 31, 30, 4, o); R(s, 32, 28, 2, lite); R(s + 3, 14, 14, 17, o); R(s + 4, 15, 12, 15, '#dff3ff'); const l = Math.round(14 * Math.min(1, fill)); if (l) { R(s + 4, 30 - l, 12, l, '#f7b733'); for (let i = 0; i < l; i += 3) { R(s + 5 + i % 2 * 3, 30 - l + i, 3, 1, '#ffe08a'); R(s + 11 - i % 2, 31 - l + i > 29 ? 29 : 31 - l + i, 3, 1, '#c98512'); } } R(s + 2, 12, 16, 3, '#e23b7c'); R(s + 5, 17, 2, 8, '#ffffffb0');
    R(s + 21, 22, 6, 9, o); R(s + 22, 23, 4, 8, '#e2705a'); R(s + 22, 17, 2, 6, '#3f9c55'); R(s + 25, 15, 2, 8, '#57b86e');
    // Boden
    R(0, h - 8, w, 8, wood); R(0, h - 8, w, 1, o); for (let i = 0; i < w; i += 22) { R(i, h - 7, 1, 3, '#965f33'); R(i + 11, h - 4, 1, 4, '#965f33'); } R(0, h - 4, w, 1, '#a56b3a');
    // Kratzbaum
    const k = w - 33; R(k + 11, 28, 6, h - 36, o); for (let j = 29; j < h - 8; j++) R(k + 12, j, 4, 1, j % 2 ? '#f0d6a8' : '#d9b27a'); R(k - 1, 24, 30, 6, o); R(k, 25, 28, 4, '#ff8fb1'); R(k, 25, 28, 1, '#ffc2d4'); R(k + 1, h - 10, 26, 3, o); R(k + 2, h - 9, 24, 2, '#ff8fb1'); R(k + 4, 30, 1, 6, o); R(k + 3, 36, 3, 3, '#ffd34d');
  }
  return { head, start, room, event: (n, a) => { if (on && !still.matches) begin(n, a); else if (a) say(A, a); }, set lines(f) { lines = f; },
    set enabled(v) { on = v; both.forEach(c => { c.el.hidden = !v; if (v && c.mode !== 'held') c.mode = 'new'; }); if (!v) { bub.hidden = true; bits = []; toys = []; fc.clearRect(0, 0, fx.width, fx.height); } }, _: { step, scan, begin, A, B, SC, get P() { return P; } } };
})();
