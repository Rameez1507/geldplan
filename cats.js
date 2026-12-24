// Simba (BKH, beige) und Sapha (weiß, lange spitze Ohren, blaue Augen) als Pixelfiguren.
// Köpfe sind von Hand gesetzt, Körper werden aus einfachen Formen gebaut und automatisch umrandet.
const Cats = (() => {
  const HEAD = {
    simba: ['..oo.......oo..', '.obpo.....opbo.', '.obbbooooobbbo.', 'obbbbsbsbsbbbbo', 'obbbbbbbbbbbbbo', 'obbwkcbbbwkcbbo', 'obbckcbbbckcbbo', 'obbcccbnbcccbbo', 'ohhhbmlmlmbhhho', 'obbbblmlmlbbbbo', '.obbbblllbbbbo.', '..ooooooooooo..'],
    sapha: ['oo.........oo', 'oso.......oso', 'obo.......obo', 'obpo.....opbo', 'obppo...oppbo', 'obppbooobppbo', '.obpbbsbbpbo.', '.obbbbsbbbbo.', '.owkcbbbwkco.', '.ockcbbbckco.', '.occcbnbccco.', '.obhmbmbmhbo.', '..obbmbmbbo..', '...osbbbso...', '....ooooo....'] };
  const PAL = {
    simba: { o: '#7a5233', b: '#efd3a7', s: '#ddb680', l: '#fcefd9', p: '#f2a99f', h: '#f5b79c', n: '#d9786c', m: '#7a5233', c: '#d98a1f', k: '#3a2415', w: '#fff' },
    sapha: { o: '#6d7886', b: '#ffffff', s: '#dde2e8', l: '#ffffff', p: '#f7bcc6', h: '#fbd0d8', n: '#e88a9b', m: '#6d7886', c: '#3f9be8', k: '#17407a', w: '#fff' } };
  const ICON = {
    heart: [['.r.r.', 'rrrrr', 'rrrrr', '.rrr.', '..r..'], { r: '#e23b7c' }], z: [['zzzz', '..z.', '.z..', 'zzzz'], { z: '#5a7f93' }], note: [['..tt', '..t.', '..t.', 'tt..', 'tt..'], { t: '#c60f72' }],
    coin: [['.ooo.', 'oyyyo', 'oywyo', 'oyyyo', '.ooo.'], { o: '#96650a', y: '#f7c531', w: '#fff3b8' }], yarn: [['..ooo..', '.orrro.', 'orprpro', 'orrprro', 'orprpro', '.orrro.', '..ooo..'], { o: '#8f0d53', r: '#e23b7c', p: '#ff9cc5' }], what: [['.o.', '.o.', '.o.', '...', '.o.'], { o: '#c0392b' }] };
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

  /* ---------- Bühne ---------- */
  const H = 38, PX = 3, still = matchMedia('(prefers-reduced-motion:reduce)');
  const box = document.createElement('div'); box.className = 'cats'; box.setAttribute('role', 'img'); box.setAttribute('aria-label', 'Eure Katzen Simba und Sapha. Antippen zum Streicheln.');
  box.innerHTML = '<canvas></canvas><p hidden></p>';
  const cv = box.firstChild, bub = box.lastChild, cx = cv.getContext('2d');
  const mk = (n, x) => ({ n, x, dir: 1, to: null, run: false, pose: 'sit', hop: 0, happy: 0, off: Math.random() * 40 | 0 });
  const A = mk('simba', 30), B = mk('sapha', 80), both = [A, B];
  let W = 120, tick = 0, bits = [], toy = null, script = null, seen = true, pending = null, lines = () => [], nextSay = 45, sayT = 0, speaker = null;
  const rnd = (a, b) => a + Math.random() * (b - a), lim = x => Math.max(17, Math.min(W - 17, x)), other = c => c === A ? B : A;
  const spark = (n, x, y, vx = 0) => bits.push({ n, x, y, vx, t: 0 });
  const love = c => { c.happy = 35; for (let i = 0; i < 3; i++) setTimeout(() => spark('heart', c.x + rnd(-10, 6), 12), i * 180); };
  const say = (c, t) => { speaker = c; bub.textContent = (c === A ? 'Simba: ' : 'Sapha: ') + t; bub.hidden = false; sayT = 75; place(); };
  function place() { const w = bub.offsetWidth, m = box.clientWidth - w; bub.style.left = Math.max(0, Math.min(m, speaker.x * PX - w / 2)) + 'px'; }
  const walk = (c, x, run = false) => { c.to = lim(x); c.run = run; c.pose = 'walk'; };
  const there = () => both.every(c => c.to === null);
  const face = () => { A.dir = A.x < B.x ? 1 : -1; B.dir = -A.dir; };

  // Jede Szene ist ein Generator; yield wartet einen Takt.
  const wait = function* (n) { while (n-- > 0) yield; }, arrive = function* () { let n = 400; while (!there() && n--) yield; };
  const meet = function* (gap, run) { const m = Math.max(17 + gap / 2, Math.min(W - 17 - gap / 2, (A.x + B.x) / 2)), l = A.x < B.x ? A : B; walk(l, m - gap / 2, run); walk(other(l), m + gap / 2, run); yield* arrive(); face(); };
  const SC = {
    *stroll() { const c = Math.random() < .5 ? A : B; walk(c, rnd(17, W - 17)); yield* wait(15); if (Math.random() < .6) walk(other(c), rnd(17, W - 17)); yield* arrive(); yield* wait(rnd(30, 70)); },
    *cuddle() { yield* meet(30); both.forEach(c => c.pose = 'walk'); yield* wait(6); A.x += A.dir * 2; B.x += B.dir * 2; love(A); love(B); yield* wait(22); both.forEach(c => c.pose = 'sit'); yield* wait(50); },
    *chase() { const r = Math.random() < .5, c = r ? A : B, o = other(c); for (let i = 0; i < 3; i++) { const x = o.x < W / 2 ? W - 20 : 20; walk(o, x, true); yield* wait(7); walk(c, x + (x > W / 2 ? -28 : 28), true); yield* arrive(); } c.hop = 10; yield* wait(8); love(o); yield* wait(35); },
    *yarn(x) {
      const l = A.x < B.x ? A : B, r = other(l); toy = { n: 'yarn', x: x ?? W / 2, y: 4, vy: 0, vx: 0 }; const m = Math.max(48, Math.min(W - 48, toy.x)); 
      walk(l, m - 28, true); walk(r, m + 28, true); yield* arrive(); face(); toy.vx = (m - toy.x) / 8; yield* wait(8); toy.vx = 0;
      for (let i = 0; i < 5; i++) { const c = i % 2 ? r : l, d = c === l ? 1 : -1; c.pose = 'crouch'; yield* wait(9); c.hop = 7; toy.vx = d * 1.7; toy.vy = -1.6; yield* wait(12); toy.vx = -d * .4; yield* wait(4); toy.vx = 0; c.pose = 'sit'; toy.x = m + d * 7; }
      love(l); yield* wait(10); love(r); yield* wait(25); toy = null;
    },
    *sleep() { yield* meet(33); both.forEach(c => c.pose = 'sleep'); A.dir = A.x < B.x ? -1 : 1; B.dir = -A.dir; for (let i = 0; i < 9; i++) { spark('z', both[i % 2].x + 3, 16, .25); yield* wait(24); } both.forEach(c => c.pose = 'sit'); yield* wait(20); },
    *coin(text) { const m = Math.max(48, Math.min(W - 48, W / 2)); toy = { n: 'coin', x: m, y: -4, vy: 0, vx: 0 }; const l = A.x < B.x ? A : B; walk(l, m - 25, true); walk(other(l), m + 25, true); yield* arrive(); face(); say(Math.random() < .5 ? A : B, text); for (let i = 0; i < 3; i++) { both.forEach(c => c.hop = 8); love(both[i % 2]); yield* wait(14); } yield* wait(40); toy = null; },
    *cheer(text) { say(A, text); A.hop = 8; yield* wait(8); B.hop = 8; spark('note', B.x + 8, 8, .2); yield* wait(40); },
    *worry(text) { both.forEach(c => { c.pose = 'crouch'; c.to = null; spark('what', c.x, 4); }); say(B, text); yield* wait(60); both.forEach(c => c.pose = 'sit'); yield* wait(20); }
  };
  const begin = (n, a) => { toy = null; both.forEach(c => { c.to = null; c.pose = 'sit'; }); script = SC[n](a); };
  function pickScene() {
    const h = new Date().getHours(), night = h >= 22 || h < 7, r = Math.random();
    begin(night && r < .5 ? 'sleep' : r < .3 ? 'stroll' : r < .5 ? 'cuddle' : r < .66 ? 'chase' : r < .84 ? 'yarn' : 'sleep');
  }
  function step() {
    tick++;
    if (pending) { const p = pending; pending = null; if (Date.now() - p.at < 20000) begin(p.n, p.a); }
    if (!script || script.next().done) pickScene();
    for (const c of both) {
      if (c.to !== null) { const v = c.run ? 2 : .8, d = c.to - c.x; c.pose = 'walk'; c.dir = d < 0 ? -1 : 1; if (Math.abs(d) <= v) { c.x = c.to; c.to = null; c.pose = 'sit'; } else c.x += Math.sign(d) * v; }
      if (c.hop) c.hop--; if (c.happy) c.happy--;
    }
    if (toy) { toy.vy += .35; toy.y += toy.vy; toy.x += toy.vx; const fl = H - (toy.n === 'coin' ? 5 : 7); if (toy.y > fl) { toy.y = fl; toy.vy *= -.45; if (Math.abs(toy.vy) < .5) toy.vy = 0; } }
    bits = bits.filter(b => (b.t++, b.y -= .35, b.x += b.vx, b.t < 34));
    if (sayT) { if (!--sayT) bub.hidden = true; else if (speaker.to !== null) place(); }
    else if (--nextSay <= 0) { const l = lines(); if (l.length) say(both[tick % 2], l[Math.floor(Math.random() * l.length)]); nextSay = 330; }
    draw();
  }
  function draw() {
    cx.clearRect(0, 0, W, H); cx.imageSmoothingEnabled = false;
    for (const c of c2()) {
      const f = c.pose === 'walk' && c.to !== null ? (tick >> (c.run ? 1 : 2)) : c.pose === 'sleep' ? tick >> 4 : c.pose === 'sit' ? tick + c.off >> 3 : 1, blink = (tick + c.off) % 62 < 3;
      const s = sprite(c.n, c.pose, c.pose === 'sleep' ? f % 2 : f % 4, c.pose === 'sleep' || c.happy > 0 || blink), y = H - GH - Math.round(Math.sin(Math.min(c.hop, 10) / 10 * Math.PI) * 5);
      const ax = c.pose === 'sit' ? 18 : 19; cx.save(); cx.translate(Math.round(c.x), y); if (c.dir < 0) cx.scale(-1, 1); cx.drawImage(s, -ax, 0); cx.restore();
    }
    if (toy) { const i = icon(toy.n); cx.drawImage(i, Math.round(toy.x - i.width / 2), Math.round(toy.y)); }
    for (const b of bits) { cx.globalAlpha = b.t > 24 ? .5 : 1; cx.drawImage(icon(b.n), Math.round(b.x), Math.round(b.y)); } cx.globalAlpha = 1;
  }
  const c2 = () => A.pose === 'sleep' ? [B, A] : both;
  function size() { const w = Math.floor(box.clientWidth / PX); if (!w || w === W && cv.width === w) return; W = w; cv.width = W; cv.height = H; cv.style.width = W * PX + 'px'; both.forEach(c => { c.x = lim(c.x); if (c.to !== null) c.to = lim(c.to); }); if (Math.abs(A.x - B.x) < 28) { A.x = lim(W / 2 - 20); B.x = lim(W / 2 + 20); } draw(); }
  const ro = new ResizeObserver(size); ro.observe(box);
  const io = new IntersectionObserver(e => seen = e.at(-1).isIntersecting); io.observe(box);
  setInterval(() => {
    if (document.hidden || !box.isConnected || !seen || document.querySelector('dialog[open]')) return;
    if (still.matches) { if (pending) { say(A, pending.a); pending = null; } else if (sayT && !--sayT) bub.hidden = true; return; }
    step();
  }, 60);
  box.addEventListener('click', e => {
    const x = (e.clientX - cv.getBoundingClientRect().left) / PX, c = both.find(c => Math.abs(c.x - x) < 14);
    if (c) { const zz = c.pose === 'sleep'; say(c, zz ? 'Nur noch fünf Minuten …' : ['Prrrrr', 'Miau!', 'Mehr davon!', 'Genau da!'][Math.random() * 4 | 0]); if (!still.matches) { love(c); if (!zz && c.to === null) c.hop = 8; } }
    else if (!still.matches) begin('yarn', x);
  });
  return { head, mount(el) { if (el && box.parentNode !== el) { el.append(box); size(); } }, set lines(f) { lines = f; }, tab() { sayT = 0; bub.hidden = true; nextSay = 20; },
    event(n, a) { pending = { n, a, at: Date.now() }; }, _: { sprite, begin, step, A, B, SC } };
})();
