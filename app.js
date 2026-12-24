{
const E = Engine, $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf0 = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 }), nf2 = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const eur = n => { n = E.r2(Number(n) || 0); return (Number.isInteger(n) ? nf0 : nf2).format(n === 0 ? 0 : n) + '\u00a0€'; };
const eur0 = n => { n = Math.round(Number(n) || 0); return nf0.format(n === 0 ? 0 : n) + '\u00a0€'; };
const inp = n => n == null || n === '' ? '' : Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ',');
const dt = ym => new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1, 1);
const mLong = ym => dt(ym).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
const mTiny = ym => dt(ym).toLocaleDateString('de-DE', { month: 'short' }).replace('.', '');
const mShort = ym => mTiny(ym) + ' ' + ym.slice(2, 4);
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const now = () => today().slice(0, 7);
const dayText = s => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const calm = matchMedia('(prefers-reduced-motion:reduce)');

const P = { left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>', gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  start: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', kosten: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9.500 8h5M9.500 12h5"/>', ziele: '<path d="M6 21V4M6 4h12l-3 4 3 4H6"/>', statistik: '<path d="M5 20v-7M12 20V5M19 20v-10"/>',
  fisch: '<path d="M3 12c4-6 10-6 14 0-4 6-10 6-14 0zM17 12l4-4v8z"/><path d="M7.500 11v.1"/>', wolle: '<circle cx="12" cy="12" r="8"/><path d="M5 9c5 0 9 3 11 10M8 5c5 1 9 5 11 9M4.500 14c3 0 6 2 7 6"/>',
  reise: '<path d="M21 4L3 11l6 3 3 6z M9 14l5-4"/>', auto: '<path d="M3 16v-4l2-5h12l3 5 1 1v3zM4 12h16"/><circle cx="7.500" cy="17" r="2"/><circle cx="16.500" cy="17" r="2"/>', freizeit: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600L7 7M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400"/>',
  notgroschen: '<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"/>', wohnen: '<path d="M4 11l8-7 8 7v9H4zM10 20v-6h4v6"/>', familie: '<circle cx="8" cy="8" r="3"/><circle cx="17" cy="10" r="2.300"/><path d="M3 20c0-4 2-6 5-6s5 2 5 6M14 15c4-1 7 1 7 5"/>', sonstiges: '<path d="M12 4l2.400 5 5.600.700-4 3.800 1 5.500-5-2.700-5 2.700 1-5.500-4-3.800 5.600-.700z"/>' };
const svg = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${P[n] || P.sonstiges}</svg>`;
const PAW = '<svg viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="11" cy="27" rx="7" ry="9" transform="rotate(-24 11 27)"/><ellipse cx="25" cy="13" rx="7" ry="10" transform="rotate(-7 25 13)"/><ellipse cx="40" cy="13" rx="7" ry="10" transform="rotate(7 40 13)"/><ellipse cx="54" cy="27" rx="7" ry="9" transform="rotate(24 54 27)"/><path d="M32 26c11 0 20 11 20 21 0 8-6 11-11 10-4-1-6-2-9-2s-5 1-9 2c-5 1-11-2-11-10 0-10 9-21 20-21z"/><path class="pl" d="M32 34v16M24 42h16"/></svg>';
const KIND = { reise: 'Reise', auto: 'Auto', freizeit: 'Freizeit', wohnen: 'Wohnen', familie: 'Familie', notgroschen: 'Notgroschen', sonstiges: 'Sonstiges' };
const PRIO = { 1: 'Sehr wichtig', 2: 'Wichtig', 3: 'Kann warten' }, EVERY = { 1: 'jeden Monat', 3: 'alle 3 Monate', 6: 'alle 6 Monate', 12: 'einmal im Jahr' };

/* ---------- Daten ---------- */
const COLLS = ['items', 'goals', 'spends', 'deposits', 'vals', 'settings'];
const emptyData = () => Object.fromEntries(COLLS.map(c => [c, {}]));
let raw = emptyData(), db = null, demo = false, ready = {}, busy = false, status = '', S = { tab: 'start', ym: null, sim: 0, kind: 'fixed', all: {} }, sheet = null, cur = null;
const loaded = () => demo || COLLS.every(c => ready[c]);
function data(over) {
  const l = c => { const r = over?.coll === c ? { ...raw[c], [over.id]: over.body } : raw[c]; return Object.entries(r).filter(([, v]) => v).map(([id, v]) => ({ ...v, id })); };
  return { settings: { buffer: 0, ...raw.settings.main, ...(over?.coll === 'settings' ? over.body : {}) }, items: l('items').sort((a, b) => E.base(b, now()) / E.every(b) - E.base(a, now()) / E.every(a)), goals: l('goals').sort((a, b) => (a.created || '') < (b.created || '') ? -1 : 1), spends: l('spends').sort((a, b) => a.date + (a.at || 0) < b.date + (b.at || 0) ? 1 : -1), deposits: l('deposits'), vals: over?.coll === 'vals' ? { ...raw.vals, [over.id]: over.body } : raw.vals };
}
const clean = o => Object.fromEntries(Object.entries(o).filter(([k, v]) => v !== undefined && k !== 'id'));
async function put(coll, id, body, quiet) {
  const old = raw[coll][id];
  if (demo) { body ? raw[coll][id] = clean(body) : delete raw[coll][id]; render(); if (!quiet) react(coll, body, old); return true; }
  if (!db) { toast('Nicht gespeichert.'); return false; }
  try { const d = db.doc(coll + '/' + id); await (body ? d.set(clean(body)) : d.delete()); if (!quiet) react(coll, body, old); return true; }
  catch (e) { toast(e?.code === 'quota_exceeded' ? 'Nicht gespeichert: Der Speicher ist voll.' : 'Nicht gespeichert. Bitte nochmal versuchen.'); return false; }
}
async function remove(coll, id, text) { const old = raw[coll][id]; if (await put(coll, id, null)) toast(text, () => put(coll, id, old, true)); }
async function connect() {
  db = await window.claude.use('db');
  for (const c of COLLS) db.collection(c).onSnapshot(s => { ready[c] = true; if (demo) return; raw[c] = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); render(); }, () => { status = 'lost'; render(); });
}
let tt;
function toast(text, undo) {
  const t = $('toast'); t.innerHTML = `<span>${esc(text)}</span>` + (undo ? '<button type="button">Rückgängig</button>' : '');
  t.hidden = false; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, 6000);
  if (undo) t.querySelector('button').onclick = () => { t.hidden = true; undo(); };
}

/* Eigene Kategorien. Farben gehören fest zur Kategorie, nicht zur Rangfolge. */
function cats() {
  const l = (raw.settings.kat?.list || []).map(k => ({ ...k }));
  for (const i of Object.values(raw.items)) if (i?.cat && i.kind !== 'income' && !l.some(k => k.name === i.cat)) l.push({ name: i.cat, color: freeColor(l) });
  return l;
}
const freeColor = l => { for (let k = 1; k <= 8; k++) if (!l.some(x => x.color === k)) return k; return l.length % 8 + 1; };
const catVar = n => { const k = cats().find(k => k.name === n); return k ? `var(--s${(k.color - 1 + 8) % 8 + 1})` : 'var(--none)'; };

/* Die Kernzahlen eines Monats, an einer Stelle gerechnet und überall gleich benutzt */
function overview(d, ym) {
  const n = now(), m = E.month(d, ym, n), pl = E.plan(d, n), t = E.diff(ym, n);
  const save = t < 0 ? E.sum(d.deposits.filter(x => x.date.slice(0, 7) === ym), x => x.amount) : t === 0 ? E.sum(pl.goals, g => Math.max(g.now, g.cur)) : pl.total[t] || 0;
  // Flexible Budgets zählen voll mit, bei Überschreitung die echten Ausgaben. flex: davon noch nicht ausgegeben
  return { m, pl, t, save, avail: m.income - m.fixed - m.variable - save, flex: Math.max(0, m.variable - m.spent) };
}

/* ---------- Reaktionen der Katzen ---------- */
function react(coll, b, old) {
  if (!b || busy || !raw.settings.main?.ready) return;
  const d = data(), treat = () => { const c = raw.settings.cats || {}, n = c.treats ?? 3; if (n < 20) put('settings', 'cats', { ...c, treats: n + 1 }, true); };
  if (coll === 'deposits' && !old) { const g = d.goals.find(x => x.id === b.goal); treat(); if (g) Cats.event('money', E.goalState(d, g, now()).done ? `${g.name} ist geschafft!` : `${eur0(b.amount)} für ${g.name}!`); }
  else if (coll === 'vals' && b.paid && !old?.paid) { treat(); const o = E.month(d, b.ym, now()).open; Cats.event(o > .005 ? 'cheer' : 'money', o > .005 ? `Bezahlt! Noch ${eur0(o)} offen.` : 'Alles bezahlt!'); }
  else if (coll === 'spends' && !old) { treat(); const m = E.month(d, b.date.slice(0, 7), now()).budgets.find(x => x.item.id === b.item); m && m.spent > m.budget + .005 ? Cats.event('worry', `${m.item.name} ist über dem Budget.`) : Cats.event('cheer', 'Notiert! Dafür gibt es ein Leckerli.'); }
  else if (coll === 'goals' && !old) Cats.event('cheer', `Auf geht’s: ${b.name}!`);
  else if (coll === 'items' && !old) Cats.event('cheer', `${b.name} ist eingetragen.`);
}
Cats.lines = () => {
  if (!raw.settings.main?.ready) return ['Hallo! Ich bin Simba.', 'Ich bin Sapha. Schön, dass du da bist!'];
  if (sheet) return ['Du schaffst das!', 'Ich passe hier auf.'];
  const d = data(), o = overview(d, now()), l = ['Heb mich mal hoch!'], nm = raw.settings.main.name;
  if (nm && S.tab === 'start') l.push(`Hallo ${nm}!`);
  if (S.tab === 'start') { const k = o.m.bills.filter(b => !b.paid).length; l.push(o.avail < 0 ? 'Diesen Monat wird es knapp.' : `${eur0(o.avail)} bleiben übrig.`, k ? (k === 1 ? 'Noch 1 Rechnung offen.' : `Noch ${k} Rechnungen offen.`) : 'Zeit für ein Nickerchen.'); }
  if (S.tab === 'kosten' && !d.items.some(i => /futter|katze/i.test(i.name))) l.push('Ist unser Futter schon eingeplant?');
  if (S.tab === 'ziele') d.goals.forEach(g => l.push(`${g.name}: ${Math.floor(E.goalState(d, g, now()).saved / g.target * 100)} % geschafft.`));
  return l;
};

/* ---------- Bausteine ---------- */
const btn = (act, label, attr = '', cls = '') => `<button type="button" class="btn ${cls}" data-act="${act}" ${attr}>${label}</button>`;
const at = f => 'data-id="' + esc(f) + '"';
const num = (key, v) => `<span data-n="${key}" data-v="${E.r2(v)}">${eur0(v)}</span>`;
const dot = c => `<i class="dot" style="background:${c}"></i>`;
// Balken: data-w wächst beim Zeichnen vom alten auf den neuen Wert, der Katzenkopf läuft am Ende mit
const wide = (key, pct, style, inner = '', cls = '') => `<i class="${cls}" data-w="${key}" data-p="${Math.max(0, Math.min(100, pct)).toFixed(2)}" style="width:0;${style}">${inner}</i>`;
function track(key, total, seg, cat) {
  const used = E.sum(seg, x => x.v), end = Math.min(100, used / total * 100);
  return `<div class="track"><div class="stack">${seg.map((x, i) => x.v > 0 ? wide(key + i, x.v / total * 100, `background:${x.c}`, x.done != null ? `<u class="open" style="left:${Math.min(100, x.done / x.v * 100)}%"></u>` : '', 'sg') : '').join('')}</div><img class="rider" src="${Cats.head(cat)}" alt="" data-l="${key}" data-p="${end.toFixed(2)}" style="left:0"></div>`;
}
const more = (act, t, a = '') => `<button type="button" class="row more" data-act="${act}" ${a}>${t}</button>`;
const mon = () => { const n = now(), ym = S.ym || n; return `<div class="mon"><button class="ic" data-act="prev" aria-label="Vorheriger Monat">${svg('left')}</button><button class="mt" data-act="heute" ${ym === n ? 'disabled' : ''}>${mLong(ym)}</button><button class="ic" data-act="next" aria-label="Nächster Monat" ${E.diff(ym, n) >= 24 ? 'disabled' : ''}>${svg('right')}</button></div>`; };
const gear = `<button class="ic" data-act="settings" aria-label="Einstellungen">${svg('gear')}</button>`;

/* ---------- Start ---------- */
function vStart(d) {
  const n = now(), ym = S.ym || n, o = overview(d, ym), { m, pl, t } = o, dim = new Date(+ym.slice(0, 4), +ym.slice(5), 0).getDate(), left = dim - +today().slice(8) + 1;
  const total = Math.max(m.income, m.fixed + m.variable + o.save, 1), seg = [['Fixkosten', m.fixed, 'var(--s1)', 'go-fixed'], ['Flexible Kosten', m.variable, 'var(--s2)', 'go-variable'], [t < 0 ? 'Gespart' : 'Sparen', o.save, 'var(--s3)', 'go-ziele']];
  const gt = E.sum(d.goals, g => g.target), gs = E.sum(d.goals, g => Math.min(g.target, E.goalState(d, g, n).saved)), treats = raw.settings.cats?.treats ?? 3;
  let h = `<header class="hero"><div class="w"><div class="top">${mon()}${gear}</div><p class="lab">${o.avail < 0 ? 'Du bist drüber um' : t < 0 ? 'Übrig geblieben' : 'Bleibt übrig'}</p><h1 class="big ${o.avail < 0 ? 'neg' : ''}">${num('avail', Math.abs(o.avail))}</h1><p class="sub">${o.avail < 0 ? 'Schieb etwas auf oder senke eine Rate.' : t === 0 && o.flex > .5 ? `Dazu ${eur0(o.flex)} für Flexibles, das sind ${eur0(o.flex / left)} am Tag.` : t < 0 ? 'in diesem Monat' : 'nach allen Kosten und Sparraten'}</p>
    <div class="room"><canvas id="room" data-fill="${gt ? gs / gt : 0}"></canvas><i class="p1" data-perch="kratzbaum"></i><i class="p2" data-perch="boden" data-full></i>${d.settings.cats === false ? '' : `<div class="toys"><button class="ic" data-act="feed" aria-label="Füttern, ${treats} Leckerli übrig">${svg('fisch')}<b>${treats}</b></button><button class="ic" data-act="play" aria-label="Wollknäuel werfen">${svg('wolle')}</button></div>`}</div></div></header><main class="w">
    <section class="card month"><button type="button" class="line" data-act="go-income"><span>Einnahmen</span><b>${num('inc', m.income)}</b></button>${track('st', total, seg.map((s, i) => ({ v: s[1], c: s[2], done: i === 1 ? m.spent : null })), 'sapha')}
    ${seg.map((s, i) => `<button type="button" class="line" data-act="${s[3]}">${dot(s[2])}<span>${s[0]}${i === 1 && m.variable > 0 ? `<small>${eur0(m.spent)} davon ausgegeben</small>` : ''}</span><b>${num('seg' + i, s[1])}</b></button>`).join('')}</section>`;
  const tp = t === 0 ? tips(d)[0] : null;
  if (tp?.hot) h += tipCard(tp, 'tipp', 1);
  // Offene Rechnungen und Sparraten in einer Liste
  const bills = [...m.bills].sort((a, b) => (a.item.day || 99) - (b.item.day || 99)), dep = t === 0 ? pl.goals.filter(g => g.todo > .5) : [];
  const todo = [...bills.filter(b => !b.paid || S.all.todo).map(b => `<div class="row ${b.paid ? 'off' : ''}"><button class="ck" type="button" data-act="paid" ${at(b.item.id)} aria-pressed="${b.paid}" aria-label="${esc(b.item.name)} bezahlt"><i>${svg('check')}</i></button><button type="button" class="pl" data-act="over" ${at(b.item.id)}><span class="n"><b>${esc(b.item.name)}</b>${b.item.day ? `<small>am ${b.item.day}.</small>` : ''}</span><span class="a">${eur(b.amount)}</span></button></div>`), ...dep.map(g => `<div class="row"><span class="gi">${svg(g.g.icon)}</span><span class="n"><b>${esc(g.g.name)}</b><small>zur Seite legen</small></span>${btn('deposit', eur0(g.todo), at(g.id), 's')}</div>`)];
  const paidN = m.bills.filter(b => b.paid).length;
  if (m.bills.length || dep.length) h += `<div class="hd"><h2>${todo.length && (m.open > 0 || dep.length) ? 'Noch zu erledigen' : 'Alles erledigt'}</h2></div><section class="card list" data-perch="todo">${todo.slice(0, S.all.todo ? 999 : 4).join('') || '<div class="empty">Für diesen Monat ist alles bezahlt. Schnurr!</div>'}${todo.length > 4 || paidN || S.all.todo ? more('all', S.all.todo ? 'Weniger zeigen' : `Alle zeigen${paidN ? `, ${paidN} schon bezahlt` : ''}`, 'data-v="todo"') : ''}</section>`;
  if (tp && !tp.hot) h += tipCard(tp, 'tipp', 1);
  const sp = d.spends.filter(s => s.date.slice(0, 7) === ym), it = Object.fromEntries(d.items.map(i => [i.id, i]));
  h += `<div class="hd"><h2>Ausgaben</h2></div><section class="card list" data-perch="ausgaben">${sp.slice(0, S.all.sp ? 999 : 4).map(s => `<button type="button" class="row" data-act="spend" ${at(s.id)}>${dot(catVar(it[s.item]?.cat))}<span class="n"><b>${esc(s.note || it[s.item]?.name || 'Ohne Budget')}</b><small>${dayText(s.date)}${s.note && it[s.item] ? ', ' + esc(it[s.item].name) : ''}</small></span><span class="a">${eur(s.amount)}</span></button>`).join('') || '<div class="empty">Noch nichts eingetragen. Tippe unten auf die Pfote.</div>'}${sp.length > 4 ? more('all', S.all.sp ? 'Weniger zeigen' : `Alle ${sp.length} zeigen`, 'data-v="sp"') : ''}</section></main>`;
  return h;
}
const tipCard = (x, perch, link) => `<div class="hd"></div><article class="card tip ${x.hot ? 'hot' : ''}" ${perch ? `data-perch="${perch}"` : ''}><img src="${Cats.head(x.hot ? 'sapha' : 'simba')}" alt=""><div><h3>${esc(x.t)}</h3><p>${esc(x.p)}</p><div class="acts">${x.acts}${link ? btn('go-tipps', 'Mehr Tipps', '', 's ghost') : ''}</div></div></article>`;

/* ---------- Kosten ---------- */
const KT = { fixed: 'Fixkosten', variable: 'Flexibel', income: 'Einnahmen' };
function vKosten(d) {
  const n = now(), m = E.month(d, n, n), k = S.kind, vb = m.variable, left = m.income - m.fixed - vb, T = Math.max(m.income, m.fixed + vb, 1), save = overview(d, n).save;
  const list = d.items.filter(i => i.kind === k && (!i.end || i.end >= n)), sp = Object.fromEntries(m.budgets.map(b => [b.item.id, b]));
  const row = i => { const b = sp[i.id]; return `<div class="row ${i.off ? 'out' : ''}"><button type="button" class="pl" data-act="item" ${at(i.id)}><span class="n"><b>${esc(i.name)}</b>${b ? `<span class="bar">${wide('b' + esc(i.id), b.budget ? b.spent / b.budget * 100 : b.spent ? 100 : 0, `background:${b.spent > b.budget + .005 ? 'var(--bad)' : 'var(--s2)'}`, '', 'sg')}</span><small class="${b.spent > b.budget + .005 ? 'bad' : ''}">${b.spent > b.budget + .005 ? eur(b.spent - b.budget) + ' über dem Budget' : 'noch ' + eur(b.budget - b.spent)}</small>` : ''}${E.every(i) > 1 ? `<small>${EVERY[i.every]}, wieder ${E.nextDue({ ...i, off: false }, n) ? mShort(E.nextDue({ ...i, off: false }, n)) : '–'}</small>` : ''}${i.start > n ? `<small>ab ${mShort(i.start)}</small>` : ''}${i.end ? `<small>bis ${mShort(i.end)}</small>` : ''}</span><span class="a">${eur(E.base(i, n))}</span></button><button type="button" class="sw" role="switch" aria-checked="${!i.off}" data-act="toggle" ${at(i.id)} aria-label="${esc(i.name)} mitrechnen"><i></i></button></div>`; };
  const mSum = l => E.sum(l.filter(i => E.active(i, n)), i => k === 'income' && E.every(i) > 1 ? (E.due(i, n) ? E.amount(d, i, n) : 0) : E.every(i) > 1 ? E.base(i, n) / E.every(i) : E.amount(d, i, n));
  const groups = k === 'income' ? [['', list]] : [...cats().map(c => c.name), ''].map(c => [c, list.filter(i => (i.cat || '') === c)]).filter(g => g[1].length);
  let h = `<header><div class="w"><div class="top"><b>Kosten und Einnahmen</b>${gear}</div></div></header><div class="sum" ><div class="w"><section class="card" data-perch="summe" data-full><div class="line"><span>${save > .5 ? 'Bleibt vor dem Sparen' : 'Bleibt übrig'}</span><b class="mid ${left < 0 ? 'bad' : ''}">${num('left', left)}</b></div>${track('ko', T, [{ v: m.fixed, c: 'var(--s1)' }, { v: vb, c: 'var(--s2)', done: m.spent }], 'simba')}<div class="key"><span>${dot('var(--s1)')}Fix ${eur0(m.fixed)}</span><span>${dot('var(--s2)')}Flexibel ${eur0(vb)}</span>${save > .5 ? `<span>${dot('var(--s3)')}Sparen ${eur0(save)}</span>` : ''}</div></section></div></div>
  <main class="w"><div class="seg" role="group" aria-label="Bereich">${Object.entries(KT).map(([v, l]) => `<button type="button" data-act="kind" data-v="${v}" aria-pressed="${v === k}">${l}</button>`).join('')}</div>`;
  h += groups.map(([c, l], i) => l.length || k === 'income' && list.length ? `<div class="hd"><h2>${k === 'income' ? 'Deine Einnahmen' : (c ? `${dot(catVar(c))}${esc(c)}` : 'Ohne Kategorie')}</h2></div><section class="card list" data-perch="g${i}">${l.map(row).join('')}<div class="row foot"><span class="n">Zusammen im Monat</span><span class="a">${eur(mSum(l))}</span></div></section>` : '').join('');
  if (!list.length) h += `<div class="hd"></div><section class="card empty2" data-perch="leer"><h3>${k === 'income' ? 'Was kommt rein?' : k === 'fixed' ? 'Was zahlst du regelmäßig?' : 'Wofür gibst du mal mehr, mal weniger aus?'}</h3><p>${k === 'income' ? 'Trage dein Gehalt und alles andere ein.' : 'Du bestimmst selbst, was hier steht, wie es heißt und in welche Kategorie es gehört.'}</p></section>`;
  return h + `<div class="acts mid2">${btn('add-' + k, k === 'income' ? 'Einnahme hinzufügen' : k === 'fixed' ? 'Fixkosten hinzufügen' : 'Budget hinzufügen', '', 'p')}${k === 'income' ? '' : btn('cats', 'Kategorien', '', 'ghost')}</div>${list.length ? '<p class="hint">Mit dem Schalter bestimmst du, was mitgerechnet wird.</p>' : ''}</main>`;
}

/* ---------- Ziele ---------- */
const finText = (x, n) => x.done ? 'geschafft' : x.finish === null ? 'so nicht erreichbar' : mLong(E.add(n, x.finish));
function route(p, cat) {
  const a = [[14, 46], [100, -14], [190, 86], [286, 18]], f = (t, k) => { const u = 1 - t; return u * u * u * a[0][k] + 3 * u * u * t * a[1][k] + 3 * u * t * t * a[2][k] + t * t * t * a[3][k]; };
  const pts = e => Array.from({ length: 41 }, (_, i) => f(i / 40 * e, 0).toFixed(1) + ' ' + f(i / 40 * e, 1).toFixed(1)).join('L'), s = cat === 'simba';
  return `<svg class="route" viewBox="0 -4 300 66" aria-hidden="true"><path d="M${pts(1)}" fill="none" stroke="var(--track)" stroke-width="6" stroke-linecap="round" stroke-dasharray="1 10"/>${p > 0 ? `<path class="go" pathLength="1" d="M${pts(p)}" fill="none" stroke="var(--s3)" stroke-width="6" stroke-linecap="round"/>` : ''}<path d="M286 18V-1l13 5-13 5" fill="var(--hot)" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"/><image href="${Cats.head(cat)}" x="${f(p, 0) - (s ? 15 : 13)}" y="${f(p, 1) - (s ? 13 : 18)}" width="${s ? 30 : 26}" height="${s ? 24 : 30}" style="image-rendering:pixelated"/></svg>`;
}
function vZiele(d) {
  const n = now(), pl = E.plan(d, n), tot = E.sum(pl.goals, g => g.now), late = pl.goals.filter(g => g.late);
  let h = `<header><div class="w"><div class="top"><b>Sparziele</b>${gear}</div>${d.goals.length ? `<h1 class="big">${num('rate', tot)}</h1><p class="sub">legst du diesen Monat zurück.${late.length ? ` ${late.length === 1 ? 'Ein Termin klappt' : late.length + ' Termine klappen'} so nicht.` : ''}</p>` : '<h1>Wofür willst du sparen?</h1>'}</div></header><main class="w">`;
  if (!d.goals.length) h += '<div class="hd"></div><section class="card empty2" data-perch="leer"><h3>Leg dein erstes Ziel an</h3><p>Eine Reise, ein Auto, ein Notgroschen: Du nennst Betrag und Termin, die App rechnet die Rate aus. Mehrere Ziele laufen gleichzeitig.</p></section>';
  h += pl.goals.map((x, k) => { const g = x.g; return `<div class="hd"></div><article class="card goal" data-perch="z${k}"><button type="button" class="gh" data-act="goal" ${at(g.id)}><span class="gi">${svg(g.icon)}</span><span class="n"><b>${esc(g.name)}</b><small>${eur(x.saved)} von ${eur(g.target)}</small></span><em>${Math.floor(Math.min(1, x.saved / g.target) * 100)} %</em></button>${route(Math.min(1, g.target ? x.saved / g.target : 0), k % 2 ? 'simba' : 'sapha')}<div class="rate"><div><strong>${x.done ? 'Geschafft!' : eur0(x.now) + '<small> im Monat</small>'}</strong>${x.done ? '' : `<span class="${x.late || x.finish === null ? 'bad' : ''}">${x.finish === null ? 'So nicht erreichbar' : (x.late ? 'Erst fertig im ' : 'Fertig im ') + finText(x, n)}</span>`}</div>${x.done ? '' : btn('deposit', 'Einzahlen', at(g.id), 'p')}</div></article>`; }).join('');
  h += `<div class="acts mid2">${btn('add-goal', 'Neues Ziel', '', d.goals.length ? 'ghost' : 'p')}</div>`;
  if (pl.goals.some(g => !g.done)) {
    h += `<div class="hd"><h2>Was wäre, wenn?</h2></div><section class="card sim" data-perch="sim"><label for="sim">Wenn du jeden Monat mehr oder weniger hättest</label><input type="range" id="sim" min="-500" max="1000" step="25" value="${S.sim}"><div id="simout">${simOut(d)}</div></section>`;
    const k = Math.min(12, pl.total.length); if (k) h += `<details class="card plan" ${S.all.plan ? 'open' : ''} id="plan"><summary>Fahrplan für die nächsten ${k} Monate</summary>${Array.from({ length: k }, (_, t) => `<div class="fp"><b>${mShort(E.add(n, t))}</b><span>${pl.goals.filter(g => (g.pays[t] || 0) > .5).map(g => esc(g.g.name) + ' ' + eur0(g.pays[t])).join(', ') || 'nichts nötig'}</span><b>${eur0(pl.total[t])}</b></div>`).join('')}</details>`;
  }
  return h + '</main>';
}
function simOut(d) {
  const n = now(), a = E.plan(d, n), b = E.plan(d, n, S.sim);
  return `<output for="sim">${S.sim > 0 ? '+' : ''}${eur0(S.sim)}</output><ul>` + b.goals.filter(g => !g.done).map(g => { const o = a.goals.find(x => x.id === g.id), df = o.finish !== null && g.finish !== null ? o.finish - g.finish : 0; return `<li><span>${esc(g.g.name)}</span><span class="${g.late || g.finish === null ? 'bad' : ''}">${finText(g, n)}${df ? `<small>${Math.abs(df)} ${Math.abs(df) === 1 ? 'Monat' : 'Monate'} ${df > 0 ? 'früher' : 'später'}</small>` : ''}</span></li>`; }).join('') + '</ul>';
}

/* ---------- Statistik ---------- */
function vStatistik(d) {
  const n = now(), ym = S.ym || n, by = E.byCategory(d, ym), sum = E.sum(by, x => x.v), mx = by[0]?.v || 1, o = overview(d, ym);
  const hist = Array.from({ length: 6 }, (_, k) => E.add(n, k - 5)).map(y => { const m = E.month(d, y, n); return { y, inc: m.income, out: m.fixed + m.spent }; }), top = Math.max(1, ...hist.flatMap(x => [x.inc, x.out])), known = hist.filter(x => x.inc || x.out).length, q = m => o.m.income ? Math.round(m / o.m.income * 100) : 0;
  const sh = S.all.cat ? by : by.slice(0, 6), rest = E.sum(by.slice(sh.length), x => x.v);
  let h = `<header><div class="w"><div class="top">${mon()}${gear}</div><p class="lab">${o.t === 0 ? 'Fixkosten und Ausgaben bisher' : 'Kosten insgesamt'}</p><h1 class="big">${num('sum', sum)}</h1><p class="sub">${o.m.income ? `Das sind ${q(sum)} % deiner Einnahmen. ${o.save > 0 ? `${q(o.save)} % ${o.t < 0 ? 'hast du gespart' : 'gehen ins Sparen'}.` : ''}` : 'Trage Einnahmen ein, dann siehst du den Anteil.'}</p></div></header><main class="w">
  <div class="hd"><h2>Wohin das Geld geht</h2></div><section class="card cats2" data-perch="kat">${sh.map(x => `<div class="cb"><span>${dot(catVar(x.name))}${esc(x.name || 'Ohne Kategorie')}</span><b>${eur0(x.v)}</b><small>${Math.round(x.v / sum * 100)} %</small>${wide('k' + esc(x.name), x.v / mx * 100, `background:${catVar(x.name)}`, '', 'sg')}</div>`).join('') || '<div class="empty">In diesem Monat gibt es noch keine Kosten.</div>'}${rest > 0 ? more('all', `${by.length - sh.length} weitere, zusammen ${eur0(rest)}`, 'data-v="cat"') : ''}</section>
  <div class="hd"><h2>Die letzten Monate</h2></div><section class="card" data-perch="verlauf">${known > 1 ? `<div class="key"><span>${dot('var(--s1)')}Einnahmen</span><span>${dot('var(--s2)')}Kosten</span></div><div class="cols">${hist.map(x => `<button type="button" data-act="ym" data-v="${x.y}" aria-pressed="${x.y === ym}" aria-label="${mLong(x.y)}: Einnahmen ${eur0(x.inc)}, Kosten ${eur0(x.out)}"><span><i style="height:${x.inc / top * 100}%;background:var(--s1)"></i><i style="height:${x.out / top * 100}%;background:var(--s2)"></i></span>${mTiny(x.y)}</button>`).join('')}</div><p class="read">${mLong(ym)}: ${eur0(o.m.income)} rein, ${eur0(o.m.fixed + o.m.spent)} raus</p>` : '<div class="empty">Ab dem nächsten Monat siehst du hier, wie sich Einnahmen und Kosten entwickeln.</div>'}</section><span id="tipps"></span>`;
  const t = tips(d); if (t.length) h += `<div class="hd"><h2>Tipps für dich</h2></div>` + t.slice(0, S.all.tips ? 99 : 3).map((x, i) => tipCard(x, 't' + i)).join('') + (t.length > 3 && !S.all.tips ? `<div class="acts mid2">${btn('all', `${t.length - 3} weitere Tipps`, 'data-v="tips"', 'ghost')}</div>` : '');
  return h + '</main>';
}
/* Jede Aussage wird aus den eigenen Zahlen gerechnet. */
function tips(d) {
  const n = now(), m = E.month(d, n, n), pl = E.plan(d, n), out = [], push = (hot, t, p, acts = '') => out.push({ hot, t, p, acts }), cap = m.regular - m.fixed - m.variable;
  if (!m.regular) { push(1, 'Trag zuerst dein Einkommen ein', 'Dann rechnet die App aus, wie viel dir bleibt.', btn('add-income', 'Eintragen', '', 's')); return out; }
  if (cap < 0) push(1, `Du planst ${eur0(-cap)} mehr aus, als reinkommt`, 'Senke ein Budget oder schalte etwas aus.', btn('go-variable', 'Budgets ansehen', '', 's'));
  const late = pl.goals.filter(g => g.late), miss = late.length ? E.missing(d, n) : 0;
  if (late.length > 1) push(1, `${eur0(miss)} mehr im Monat, dann klappen alle Termine`, 'Oder du verschiebst einen Termin.', btn('go-ziele', 'Ziele ansehen', '', 's'));
  for (const x of late) { const alt = x.finish === null ? null : E.add(n, x.finish + 1); push(1, `${x.g.name}: der Termin ist zu früh`, `Bis dahin schaffst du ${eur0(Math.min(x.byDeadline, x.g.target))} von ${eur0(x.g.target)}.${late.length === 1 ? ` Es fehlen ${eur0(miss)} im Monat.` : ''}`, alt ? btn('move', 'Auf ' + mLong(alt) + ' verschieben', `${at(x.id)} data-v="${alt}"`, 's') : btn('goal', 'Ziel ändern', at(x.id), 's')); }
  const day = +today().slice(8), dim = new Date(+n.slice(0, 4), +n.slice(5), 0).getDate();
  for (const b of m.budgets) {
    if (b.spent > b.budget + .005) push(1, `${b.item.name}: ${eur0(b.spent - b.budget)} über dem Budget`, 'Deine Sparraten sind für diesen Monat schon angepasst.');
    else if (b.budget && b.spent / b.budget > day / dim + .2 && b.spent / b.budget > .5) push(0, `${b.item.name}: ${Math.round(b.spent / b.budget * 100)} % sind schon weg`, `Bis zum Monatsende bleiben dir ${eur(b.budget - b.spent)}.`);
    const past = [1, 2, 3].map(k => E.add(n, -k)).filter(y => y >= (b.item.start || b.item.created || n) && d.spends.some(s => s.item === b.item.id && s.date.slice(0, 7) === y)).map(y => E.spentIn(d, y, b.item.id));
    if (past.length >= 2) { const av = E.sum(past, x => x) / past.length, v = Math.ceil(av / 10) * 10; if (av > b.budget * 1.1 || av < b.budget * .8) push(0, `${b.item.name}: im Schnitt gibst du ${eur0(av)} aus`, av > b.budget ? `Geplant sind ${eur0(b.budget)}. Mit einem ehrlichen Budget stimmt auch dein Sparplan.` : `Geplant sind ${eur0(b.budget)}. Den Rest könntest du sparen.`, btn('setbudget', `Budget auf ${eur0(v)} setzen`, `${at(b.item.id)} data-v="${v}"`, 's')); }
  }
  for (const i of d.items.filter(i => i.kind === 'fixed' && E.every(i) > 1 && E.active(i, n))) { const nd = E.nextDue(i, n), k = nd ? E.diff(nd, i.created || n) + 1 : 99, gap = E.base(i, n) * (1 - k / E.every(i)); if (gap > 5) push(0, `${i.name}: für ${mLong(nd)} fehlen ${eur0(gap)}`, `Die Rücklage von ${eur(E.base(i, n) / E.every(i))} im Monat reicht erst ab dem nächsten Mal.`); }
  if (cap > 0 && !d.goals.some(g => g.icon === 'notgroschen') && m.fixed + m.variable > 0) { const v = Math.ceil((m.fixed + m.variable) * 3 / 100) * 100; push(0, 'Dir fehlt ein Notgroschen', `Als Faustregel gelten drei Monatsausgaben, bei dir rund ${eur0(v)}.`, btn('add-not', 'Als Ziel anlegen', `data-v="${v}"`, 's')); }
  const free = pl.free0, run = pl.goals.filter(g => !g.done && g.m !== null && g.ok).sort((a, b) => a.prio - b.prio)[0];
  if (free > 25 && run) { const k = Math.max(1, Math.ceil(run.rem / (run.now + free))), win = (run.finish ?? 0) + 1 - k; if (win > 0) push(0, `${eur0(free)} sind noch nicht verplant`, `Legst du das jeden Monat in ${run.g.name}, bist du ${win} ${win === 1 ? 'Monat' : 'Monate'} früher fertig.`, btn('deposit', 'Jetzt einzahlen', `${at(run.id)} data-v="${E.r2(run.todo + free)}"`, 's')); }
  const big = [...m.budgets].sort((a, b) => b.budget - a.budget)[0]; if (big && big.budget >= 50) push(0, `10 % weniger bei ${big.item.name}: ${eur0(big.budget * 1.2)} im Jahr`, `Das sind ${eur0(big.budget * .1)} im Monat bei deinem größten Budget.`);
  for (const i of d.items.filter(i => i.kind === 'income' && E.every(i) > 1 && !i.off)) { const nd = E.nextDue(i, n); if (nd && E.diff(nd, n) <= 6) push(0, `${i.name}: ${eur0(E.base(i, nd))} kommen im ${mLong(nd)}`, 'Das ist im Sparplan nicht eingerechnet. Zahlst du es in ein Ziel ein, sinken die Raten.'); }
  return out.sort((a, b) => b.hot - a.hot);
}

/* ---------- Erster Start ---------- */
let ob = { step: 0, name: '', inc: [{ n: '', a: '' }], cost: [{ n: '', a: '', k: 'fixed' }] };
try { const o = JSON.parse(localStorage.getItem('gp-start2')); if (o?.inc?.length && o?.cost?.length) ob = o; } catch {}
const obKeep = () => { try { localStorage.setItem('gp-start2', JSON.stringify(ob)); } catch {} };
const obSum = () => E.sum(ob.inc, r => E.parse(r.a) || 0) - E.sum(ob.cost, r => E.parse(r.a) || 0);
function vOb() {
  const rows = (k, ph) => ob[k].map((r, i) => `<div class="or"><input id="ob-${k}-${i}-n" data-ob="${k}.${i}.n" maxlength="60" autocomplete="off" placeholder="${ph}" value="${esc(r.n)}" aria-label="Name"><input id="ob-${k}-${i}-a" data-ob="${k}.${i}.a" inputmode="decimal" autocomplete="off" placeholder="0 €" value="${esc(r.a)}" aria-label="Betrag im Monat">${ob[k].length > 1 ? `<button type="button" class="ic" data-act="obdel" data-v="${k}.${i}" aria-label="Zeile löschen">${svg('x')}</button>` : '<i></i>'}${k === 'cost' ? `<div class="seg sm">${[['fixed', 'immer gleich'], ['variable', 'schwankt']].map(([v, l]) => `<button type="button" data-act="obkind" data-v="${i}.${v}" aria-pressed="${r.k === v}">${l}</button>`).join('')}</div>` : ''}</div>`).join('') + `<button type="button" class="btn ghost2" data-act="obadd" data-v="${k}">Weitere Zeile</button>`;
  const st = [['Hallo, wir sind Simba und Sapha!', 'Wir passen auf dein Geld auf. Wie heißt du?', `<input id="ob-name" data-ob="name" maxlength="30" autocomplete="off" placeholder="Dein Name (optional)" aria-label="Dein Name" value="${esc(ob.name)}">`], ['Was kommt jeden Monat rein?', 'Dein Nettogehalt und alles andere, was regelmäßig kommt.', rows('inc', 'z. B. Gehalt')], ['Was geht jeden Monat raus?', 'Nur deine eigenen Kosten, so wie du sie nennst. Du kannst auch später weitermachen.', rows('cost', 'z. B. Miete')]][ob.step];
  return `<header><div class="w"><div class="top"><b>Geldplan</b></div><h1>${st[0]}</h1><p class="sub">${st[1]}</p></div></header><main class="w"><div class="hd"></div><form id="ob" class="card" data-perch="ob" data-full novalidate>${st[2]}<p class="err" id="ob-err" role="alert"></p>${ob.step ? `<div class="line"><span>Bleibt im Monat</span><b class="mid" id="ob-live">${eur(obSum())}</b></div>` : ''}<div class="obn">${ob.step ? btn('obback', 'Zurück', '', 'ghost2') : ''}<button class="btn p" id="ob-go">${ob.step === 2 ? 'Los geht’s' : 'Weiter'}</button></div></form>${ob.step ? '' : `<div class="acts mid2">${btn('demo', 'Erst umsehen', '', 'ghost')}${btn('restore', 'Kopierte Daten einfügen', '', 'ghost')}</div>`}</main>`;
}
async function obNext() {
  const bad = (id, t) => { $('ob-err').textContent = t; $(id)?.focus(); };
  for (const k of ob.step === 1 ? ['inc'] : ob.step === 2 ? ['cost'] : []) for (const [i, r] of ob[k].entries()) { if (r.a.trim() && E.parse(r.a) === null) return bad(`ob-${k}-${i}-a`, 'Bitte einen Betrag wie 49,90 eintragen.'); if (E.parse(r.a) && !r.n.trim()) return bad(`ob-${k}-${i}-n`, 'Gib dem Betrag bitte einen Namen.'); if (r.n.trim() && !E.parse(r.a)) return bad(`ob-${k}-${i}-a`, 'Hier fehlt noch der Betrag.'); }
  if (ob.step === 1 && !ob.inc.some(r => E.parse(r.a))) return bad('ob-inc-0-a', 'Trage mindestens eine Einnahme ein.');
  if (ob.step < 2) { ob.step++; obKeep(); last = ''; render(); scrollTo(0, 0); return; }
  busy = true; const b = { every: 1, created: now() }; let ok = true;
  for (const [k, l] of [['inc', ob.inc], ['cost', ob.cost]]) for (const [i, r] of l.entries()) if (E.parse(r.a)) ok = ok && await put('items', `neu-${k}-${i}`, { ...b, kind: k === 'inc' ? 'income' : r.k, name: r.n.trim(), amount: E.parse(r.a) });
  ok = ok && await put('settings', 'main', { name: ob.name.trim(), buffer: 0, ready: true }); busy = false;
  if (ok) { try { localStorage.removeItem('gp-start2'); } catch {} last = ''; render(); scrollTo(0, 0); Cats.event('money', 'Dein Plan steht!'); } else bad('', 'Nicht gespeichert. Bitte nochmal versuchen.');
}
function demoData() {
  const n = now(), c = E.add(n, -5), r = emptyData(), it = (id, kind, name, amount, x = {}) => r.items[id] = { kind, name, amount, every: 1, created: c, ...x };
  r.settings = { main: { name: 'Alex', buffer: 50, ready: true }, kat: { list: [{ name: 'Zuhause', color: 1 }, { name: 'Essen', color: 2 }, { name: 'Unterwegs', color: 3 }, { name: 'Spaß', color: 5 }, { name: 'Katzen', color: 7 }] }, cats: { treats: 5 } };
  it('g', 'income', 'Gehalt', 2650); it('b', 'income', 'Bonus', 800, { every: 12, due: E.add(n, 4) });
  it('m', 'fixed', 'Miete', 820, { cat: 'Zuhause', day: 1 }); it('s', 'fixed', 'Strom', 68, { cat: 'Zuhause', day: 3 }); it('h', 'fixed', 'Handy', 19.99, { cat: 'Unterwegs', day: 12 }); it('t', 'fixed', 'Bahnticket', 58, { cat: 'Unterwegs', day: 1 }); it('k', 'fixed', 'Tierversicherung', 240, { cat: 'Katzen', every: 12, due: E.add(n, 7) }); it('x', 'fixed', 'Fitnessstudio', 29.9, { cat: 'Spaß', day: 15, off: true });
  it('e', 'variable', 'Lebensmittel', 320, { cat: 'Essen' }); it('z', 'variable', 'Ausgehen', 140, { cat: 'Spaß' }); it('f', 'variable', 'Futter und Streu', 70, { cat: 'Katzen' });
  r.goals.th = { name: 'Thailand', icon: 'reise', target: 3200, saved: 900, prio: 1, mode: 'date', by: E.add(n, 8), created: '1' }; r.goals.au = { name: 'Auto', icon: 'auto', target: 9000, saved: 1200, prio: 2, mode: 'date', by: E.add(n, 15), created: '2' };
  [['e', 62.4, 'Wocheneinkauf'], ['z', 34, 'Kino'], ['f', 21.5, ''], ['e', 18.15, 'Markt'], ['z', 27.8, 'Pizza']].forEach(([item, amount, note], k) => r.spends['s' + k] = { item, amount, note, date: n + '-01', at: k });
  [1, 2, 3, 4, 5].forEach(k => { r.spends['p' + k] = { item: 'e', amount: 360 + (k * 37 % 50), note: '', date: E.add(n, -k) + '-15', at: 0 }; r.spends['q' + k] = { item: 'z', amount: 60 + (k * 53 % 120), note: '', date: E.add(n, -k) + '-16', at: 0 }; });
  r.vals[n + '_m'] = { ym: n, item: 'm', paid: true }; r.vals[n + '_t'] = { ym: n, item: 't', paid: true };
  return r;
}

/* ---------- Eingabeblätter ---------- */
const F = (id, label, html) => `<label class="f" for="${id}">${label}${html}</label>`;
const money = (id, v, big) => `<input id="${id}" class="${big ? 'amt' : ''}" inputmode="decimal" autocomplete="off" placeholder="0 €" value="${inp(v)}">`;
const slide = v => { const mx = Math.max(100, Math.ceil((v || 0) * 2 / 50) * 50); return `<input type="range" id="x-slide" min="0" max="${mx}" step="${mx > 1000 ? 10 : mx > 300 ? 5 : 1}" value="${v || 0}" aria-label="Betrag schieben">`; };
const text = (id, v, ph = '') => `<input id="${id}" autocomplete="off" maxlength="60" value="${esc(v)}" placeholder="${ph}">`;
const opts = (o, sel) => Object.entries(o).map(([k, v]) => `<option value="${esc(k)}" ${String(sel) === k ? 'selected' : ''}>${esc(v)}</option>`).join('');
const months = (from, k, sel, none) => (none ? `<option value="">${none}</option>` : '') + Array.from({ length: k }, (_, i) => E.add(from, i)).concat(sel && (sel < from || sel > E.add(from, k - 1)) ? [sel] : []).sort().map(y => `<option value="${y}" ${y === sel ? 'selected' : ''}>${mLong(y)}</option>`).join('');
const chips = (name, o, sel, legend) => `<fieldset><legend>${legend}</legend><div class="chips">${o.map(([k, v, c], i) => `<label><input type="radio" name="${name}" id="${name}-${i}" value="${esc(k)}" ${k === sel ? 'checked' : ''}><span>${c ? dot(c) : ''}${esc(v)}</span></label>`).join('')}</div></fieldset>`;
const val = id => $(id)?.value.trim() ?? '', pick = n => document.querySelector(`#sheet input[name=${n}]:checked`)?.value;
const need = (id, msg = 'Bitte einen Betrag eintragen, zum Beispiel 49,90.', zero) => { const v = E.parse(val(id)); if (v === null || (!zero && v <= 0)) throw { id, msg }; return v; };
const opt = id => val(id) ? need(id, undefined, true) : 0;
const reqText = (id, msg) => { if (!val(id)) throw { id, msg }; return val(id); };

const SHEETS = {
  add: () => ({ title: 'Was möchtest du eintragen?', body: `<div class="menu">${btn('spend', 'Ausgabe', '', 'p')}${btn('add-fixed', 'Fixkosten', '', 'ghost2')}${btn('add-variable', 'Flexibles Budget', '', 'ghost2')}${btn('add-income', 'Einnahme', '', 'ghost2')}${btn('add-goal', 'Sparziel', '', 'ghost2')}</div>` }),
  spend(d, a) {
    const s = raw.spends[a.id] || { amount: null, item: '', note: '', date: today() }, isNew = !raw.spends[a.id], t0 = today(), v = d.items.filter(i => i.kind === 'variable' && (E.active(i, s.date.slice(0, 7)) || i.id === s.item));
    return { title: isNew ? 'Ausgabe' : 'Ausgabe ändern', focus: isNew && 'x-amount', live: 'avail', del: !isNew && (() => remove('spends', a.id, 'Ausgabe gelöscht')),
      body: F('x-amount', 'Betrag', money('x-amount', s.amount, true)) + (v.length ? chips('x-item', [...v.map(i => [i.id, i.name, catVar(i.cat)]), ['', 'Ohne Budget']], isNew ? v[0].id : v.some(i => i.id === s.item) ? s.item : '', 'Wofür?') : '') + `<div class="two">${F('x-note', 'Notiz', text('x-note', s.note, 'optional'))}${F('x-date', 'Datum', `<input type="date" id="x-date" value="${s.date}">`)}</div>`,
      read: () => { const amount = need('x-amount'), date = val('x-date'); return ['spends', a.id || a.nid, { ...s, amount, item: pick('x-item') || null, note: val('x-note'), date: isNew && (date === t0 || !date) ? today() : date || s.date, at: s.at || Date.now() }]; } };
  },
  item(d, a) {
    const o = raw.items[a.id], n = now(), i = o || { kind: a.kind, name: '', amount: null, every: 1, created: n }, inc = i.kind === 'income', kl = cats(), adv = E.every(i) > 1 || i.day || i.start || i.end;
    return { title: o ? o.name : { income: 'Neue Einnahme', fixed: 'Neue Fixkosten', variable: 'Neues Budget' }[i.kind], focus: !o && 'x-name', live: 'left', del: o && (() => remove('items', a.id, `${o.name} gelöscht`)),
      body: F('x-name', 'Name', text('x-name', i.name, 'So, wie du es nennst')) + F('x-amount', 'Betrag', money('x-amount', i.amount, true)) + slide(i.amount)
        + (inc ? '' : chips('x-kind', [['fixed', 'Immer gleich'], ['variable', 'Schwankt']], i.kind, 'Art') + chips('x-cat', [...kl.map(k => [k.name, k.name, catVar(k.name)]), ['', 'Ohne'], ['+neu', '+ Neue']], i.cat && kl.some(k => k.name === i.cat) ? i.cat : '', 'Kategorie') + `<div id="x-newb" hidden>${F('x-new', 'Name der neuen Kategorie', text('x-new', ''))}</div>`)
        + `<details ${adv ? 'open' : ''} id="x-adv"><summary>Mehr Optionen</summary><div class="two"><div id="x-everyb">${F('x-every', 'Wie oft', `<select id="x-every">${opts(EVERY, i.every)}</select>`)}</div><div id="x-dueb">${F('x-due', 'Nächstes Mal', `<select id="x-due">${months(n, 12, E.every(i) > 1 ? E.nextDue({ ...i, off: false }, n) || n : n)}</select>`)}</div>${inc ? '' : `<div id="x-dayb">${F('x-day', 'Abbuchung am', `<select id="x-day"><option value="">egal</option>${Array.from({ length: 31 }, (_, x) => `<option value="${x + 1}" ${i.day === x + 1 ? 'selected' : ''}>${x + 1}.</option>`).join('')}</select>`)}</div>`}${F('x-start', 'Gilt ab', `<select id="x-start">${months(n, 60, i.start, o ? 'schon jetzt' : 'sofort')}</select>`)}${F('x-end', 'Zuletzt im', `<select id="x-end">${months(n, 120, i.end, 'unbegrenzt')}</select>`)}</div></details>`,
      wire() { const k = inc ? 'income' : pick('x-kind'); $('x-everyb').hidden = k === 'variable'; $('x-dueb').hidden = k === 'variable' || val('x-every') === '1'; if ($('x-dayb')) $('x-dayb').hidden = k === 'variable'; if ($('x-newb')) $('x-newb').hidden = pick('x-cat') !== '+neu'; },
      read() {
        const kind = inc ? 'income' : pick('x-kind'), name = reqText('x-name', 'Bitte einen Namen eintragen.'), amount = need('x-amount', undefined, kind === 'variable'), ev = kind === 'variable' ? 1 : +val('x-every'), start = val('x-start') || undefined, end = val('x-end') || undefined;
        if (start && end && end < start) throw { id: 'x-end', msg: 'Das Ende liegt vor dem Beginn.' };
        const b = { ...i, kind, name, amount, every: ev, start, end, due: ev > 1 ? val('x-due') : undefined, day: kind === 'fixed' ? +val('x-day') || undefined : undefined };
        if (!inc) b.cat = pick('x-cat') === '+neu' ? reqText('x-new', 'Wie soll die Kategorie heißen?') : pick('x-cat') || undefined;
        if (o && amount !== o.amount && (o.start || o.created || n) < n) b.hist = [...(o.hist || []).filter(h => h.until < E.add(n, -1)), { until: E.add(n, -1), amount: E.base(o, E.add(n, -1)) }];
        return ['items', a.id || a.nid, b];
      },
      async save(r) { const l = cats(), c = r[2].cat; if (c && !l.some(k => k.name === c)) await put('settings', 'kat', { list: [...l, { name: c, color: freeColor(l) }] }, true); return put(...r); } };
  },
  over(d, a) {
    const i = d.items.find(x => x.id === a.id); if (!i) return null; const ym = a.ym, id = ym + '_' + i.id, v = raw.vals[id] || {};
    return { title: i.name, live: 'avail', body: F('x-amount', `Betrag nur im ${mLong(ym)}`, money('x-amount', E.amount(d, i, ym), true)) + slide(E.amount(d, i, ym)) + `<p class="mut">Normal sind ${eur(E.base(i, ym))}.${E.every(i) > 1 && i.kind === 'fixed' ? ' Die monatliche Rücklage bleibt gleich.' : ''}</p><div>${btn('item', 'Dauerhaft ändern', at(i.id), 's ghost2')}</div>`,
      read: () => { const x = val('x-amount') ? need('x-amount', undefined, true) : null, b = { ...v, ym, item: i.id }; if (x === null || x === E.base(i, ym)) delete b.amount; else b.amount = x; return ['vals', id, b]; } };
  },
  goal(d, a) {
    const o = raw.goals[a.id], n = now(), g = o || { name: '', icon: 'reise', target: null, saved: 0, prio: 2, mode: 'date', by: E.add(n, 12), ...a.pre }, deps = d.deposits.filter(x => x.goal === a.id).sort((x, y) => x.date < y.date ? 1 : -1);
    return { title: o ? o.name : 'Neues Sparziel', focus: !o && (g.name ? 'x-target' : 'x-name'), live: 'goal', del: o && (() => remove('goals', a.id, `${o.name} gelöscht`)),
      body: F('x-name', 'Name', text('x-name', g.name, 'z. B. Thailand')) + `<div class="two">${F('x-target', 'Kostet insgesamt', money('x-target', g.target))}${F('x-saved', 'Schon gespart', money('x-saved', g.saved || null))}</div>` + chips('x-mode', [['date', 'Bis zu einem Termin'], ['rate', 'Feste Rate'], ['asap', 'So bald wie möglich']], g.mode, 'Wie willst du sparen?')
        + `<div id="x-byb">${F('x-by', 'Geld gebraucht im', `<select id="x-by">${months(E.add(n, 1), 240, g.by || E.add(n, 12))}</select>`)}</div><div id="x-rateb">${F('x-rate', 'Rate im Monat', money('x-rate', g.rate))}</div>` + chips('x-prio', Object.entries(PRIO), String(g.prio || 2), 'Wie wichtig ist es?') + `<details id="x-adv"><summary>Symbol ändern</summary>${chips('x-icon', Object.entries(KIND), g.icon, 'Symbol')}</details>`
        + (deps.length ? `<details id="x-deps"><summary>${deps.length} ${deps.length === 1 ? 'Einzahlung' : 'Einzahlungen'}</summary>${deps.map(x => `<div class="row"><span class="n">${dayText(x.date)} ${x.date.slice(0, 4)}</span><span class="a">${eur(x.amount)}</span><button type="button" class="ic" data-act="deldep" ${at(x.id)} aria-label="Einzahlung löschen">${svg('x')}</button></div>`).join('')}</details>` : ''),
      wire() { $('x-byb').hidden = pick('x-mode') !== 'date'; $('x-rateb').hidden = pick('x-mode') !== 'rate'; },
      read() { const mode = pick('x-mode'), b = { ...g, name: reqText('x-name', 'Bitte einen Namen eintragen.'), icon: pick('x-icon'), target: need('x-target', 'Bitte eintragen, was es kostet.'), saved: opt('x-saved'), mode, prio: +pick('x-prio'), created: g.created || today() + Date.now() }; delete b.by; delete b.rate; if (mode === 'date') b.by = val('x-by'); if (mode === 'rate') b.rate = need('x-rate', 'Bitte die monatliche Rate eintragen.'); return ['goals', a.id || a.nid, b]; } };
  },
  deposit(d, a) {
    const x = E.plan(d, now()).goals.find(g => g.id === a.id); if (!x) return null; const v = a.v != null ? +a.v : x.todo || null;
    return { title: 'In ' + x.g.name + ' einzahlen', label: 'Einzahlen', live: 'goal', body: F('x-amount', 'Betrag', money('x-amount', v, true)) + slide(v) + '<p class="mut">Trag ein, was du wirklich zur Seite gelegt hast. Die App bewegt kein Geld.</p>', read: () => ['deposits', a.nid, { goal: a.id, amount: need('x-amount'), date: today() }] };
  },
  cats() {
    return { title: 'Deine Kategorien', body: `<div id="x-cats">${cats().map(catRow).join('')}</div><div>${btn('catadd', 'Kategorie hinzufügen', '', 's ghost2')}</div><p class="mut">Tippe auf den Punkt, um die Farbe zu wechseln. Gelöschte Kategorien entfernen keine Kosten.</p>`,
      async save() {
        const rows = [...document.querySelectorAll('#x-cats .cr')].map(e => ({ old: e.dataset.old, name: e.querySelector('input').value.trim(), color: +e.dataset.color })).filter(r => r.name);
        if (new Set(rows.map(r => r.name)).size < rows.length) throw { msg: 'Zwei Kategorien heißen gleich.' };
        const map = Object.fromEntries(rows.filter(r => r.old).map(r => [r.old, r.name])); let ok = await put('settings', 'kat', { list: rows.map(({ name, color }) => ({ name, color })) }, true);
        for (const [id, i] of Object.entries(raw.items)) if (ok && i.cat && map[i.cat] !== i.cat) ok = await put('items', id, { ...i, cat: map[i.cat] }, true); return ok;
      } };
  },
  restore: () => ({ title: 'Daten einfügen', label: 'Ersetzen und laden', body: F('x-data', 'Kopierter Text', '<input id="x-data" autocomplete="off">') + '<p class="mut">Das ersetzt alles, was auf diesem Gerät im Geldplan steht.</p>',
    save: async () => { if (!window.GeldplanLokal.restore(val('x-data'))) throw { id: 'x-data', msg: 'Das ist kein vollständiger Geldplan-Text. Bitte alles kopieren und nochmal einfügen.' }; location.reload(); return true; } }),
  reset: () => ({ title: 'Wirklich neu anfangen?', label: 'Alles löschen', body: `<p class="mut">Alle Kosten, Ausgaben und Ziele auf diesem Gerät werden gelöscht. Das lässt sich nicht rückgängig machen. Sichere vorher am besten eine Kopie.</p><div>${btn('copy', 'Vorher kopieren', '', 's ghost2')}</div>`, save: async () => { window.GeldplanLokal.reset(); location.reload(); return true; } }),
  settings(d) {
    return { title: 'Einstellungen', body: F('x-buffer', 'Puffer im Monat', money('x-buffer', d.settings.buffer || null)) + `<p class="mut">Dieser Betrag wird nie für Ziele verplant.</p><label class="chk"><input type="checkbox" id="x-cats2" ${d.settings.cats === false ? '' : 'checked'}>Simba und Sapha laufen durch die App</label><div class="menu">${btn('cats', 'Kategorien bearbeiten', '', 'ghost2')}${btn('copy', 'Sicherung: alle Daten kopieren', '', 'ghost2')}${demo ? '' : btn('restore', 'Sicherung einfügen', '', 'ghost2') + btn('reset', 'Neu anfangen', '', 'ghost2')}</div>`,
      save: () => put('settings', 'main', { ...raw.settings.main, buffer: opt('x-buffer'), cats: $('x-cats2').checked }) };
  }
};
const catRow = k => `<div class="cr" data-old="${esc(k.old === undefined ? k.name : k.old)}" data-color="${k.color}"><button type="button" class="ic" data-act="catcolor" aria-label="Farbe wechseln"><i class="dot xl" style="background:var(--s${k.color})"></i></button><input value="${esc(k.name)}" maxlength="40" autocomplete="off" aria-label="Name der Kategorie"><button type="button" class="ic" data-act="catdel" aria-label="Kategorie löschen">${svg('x')}</button></div>`;

/* Live-Vorschau: rechnet bei jeder Eingabe den ganzen Plan mit dem ungespeicherten Stand durch */
function preview() {
  const el = $('x-live'); if (!cur?.live || !el) return; let r; try { r = cur.read(); } catch { el.innerHTML = '<span>Hier siehst du sofort, was sich ändert.</span>'; return; }
  const n = now(), ym = cur.live === 'avail' && r[2].ym || n, a = data(), b = data({ coll: r[0], id: r[1], body: r[2] }), oa = overview(a, ym), ob2 = overview(b, ym), L = d => { const m = E.month(d, n, n); return m.income - m.fixed - m.variable; };
  const line = (t, x, y) => `<span>${t}</span><b>${Math.round(x) !== Math.round(y) ? `<s>${eur0(x)}</s> ` : ''}<em class="${y < -.5 ? 'bad' : ''}">${eur0(y)}</em></b>`;
  let h = cur.live === 'goal' ? '' : cur.live === 'left' ? line(ob2.save > .5 ? 'Bleibt vor dem Sparen' : 'Bleibt übrig', L(a), L(b)) : line('Bleibt übrig', oa.avail, ob2.avail);
  if (cur.live === 'avail') { const mb = r[0] === 'spends' ? r[2].date.slice(0, 7) : ym, rest = d => Object.fromEntries(E.month(d, mb, n).budgets.map(x => [x.item.id, x.budget - x.spent])), x = rest(a), y = rest(b); for (const i of b.items) if (y[i.id] !== undefined && Math.abs((x[i.id] ?? 0) - y[i.id]) > .005) h = line(`${esc(i.name)}: noch`, x[i.id] ?? 0, y[i.id]) + h; }
  const gid = r[0] === 'goals' ? r[1] : r[0] === 'deposits' ? r[2].goal : null, sh = ob2.pl.goals.filter(g => { const o = oa.pl.goals.find(x => x.id === g.id); return g.id === gid || !o || o.finish !== g.finish || o.late !== g.late; });
  h += sh.slice(0, 3).map(g => `<span>${esc(g.g.name)}</span><b class="${g.late || (!g.done && g.finish === null) ? 'bad' : ''}">${g.id === gid && !g.done && r[0] === 'goals' ? eur0(g.now) + ', ' : ''}${g.late ? 'erst ' : ''}${finText(g, n)}</b>`).join('');
  el.innerHTML = h;
}
function openSheet(type, args = {}) {
  args = { nid: newId(), ...args }; const c = SHEETS[type](data(), args); if (!c) return; cur = c; sheet = { type, args };
  const el = $('sheet'); el.innerHTML = `<form novalidate><div class="sh"><h2 id="sheet-title">${esc(c.title)}</h2><button type="button" class="ic" data-act="close" aria-label="Schließen">${svg('x')}</button></div>${c.body}${c.live ? '<div class="live" id="x-live" role="status"></div>' : ''}<p class="err" id="x-err" role="alert"></p>${c.save || c.read ? `<button class="btn p" id="x-save">${c.label || 'Speichern'}</button>` : ''}${c.del ? btn('del', 'Löschen', '', 'ghost2') : ''}</form>`;
  c.wire?.(); preview(); if (el.hidden) back = document.activeElement; el.hidden = $('back').hidden = false; $('app').inert = true; document.body.classList.add('lock'); el.scrollTop = 0;
  if (c.focus) $(c.focus)?.focus(); else el.querySelector('.sh button').focus({ preventScroll: true });
}
let back = null;
function closeSheet() { if ($('sheet').hidden) return; $('sheet').hidden = $('back').hidden = true; $('sheet').innerHTML = ''; $('app').inert = false; document.body.classList.remove('lock'); sheet = cur = null; if (back?.isConnected) back.focus({ preventScroll: true }); render(); }
$('back').addEventListener('click', closeSheet);
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
$('sheet').addEventListener('input', e => { if (e.target.id === 'x-slide') $('x-amount').value = inp(+e.target.value); else if (e.target.id === 'x-amount' && $('x-slide')) { const v = E.parse(e.target.value) || 0, s = $('x-slide'); if (v > +s.max) s.max = Math.ceil(v * 1.5 / 50) * 50; s.value = v; } cur?.wire?.(); $('x-err').textContent = ''; preview(); });
$('sheet').addEventListener('submit', async e => {
  e.preventDefault(); const c = cur, b = $('x-save'); if (!c || !b || b.disabled) return; b.disabled = true;
  try { const r = c.read?.(), ok = await (c.save ? c.save(r) : put(...r)); if (cur !== c) return; if (ok) closeSheet(); else b.disabled = false; }
  catch (x) { b.disabled = false; if (!x.msg) throw x; $('x-err').textContent = x.msg; $(x.id)?.focus(); }
});
if (window.visualViewport) { const k = () => { const v = visualViewport; document.documentElement.style.setProperty('--kb', Math.max(0, innerHeight - v.height - v.offsetTop) + 'px'); document.documentElement.style.setProperty('--vh', v.height + 'px'); }; visualViewport.addEventListener('resize', k); visualViewport.addEventListener('scroll', k); k(); }

/* ---------- Bedienung ---------- */
const go = (t, k) => { closeSheet(); S.tab = t; if (k) S.kind = k; render(); scrollTo(0, 0); };
const ACT = {
  prev() { S.ym = E.add(S.ym || now(), -1); render(); }, next() { S.ym = E.add(S.ym || now(), 1); render(); }, heute() { S.ym = null; render(); }, ym(b) { S.ym = b.dataset.v === now() ? null : b.dataset.v; render(); },
  tab: b => go(b.dataset.v), 'go-fixed': () => go('kosten', 'fixed'), 'go-variable': () => go('kosten', 'variable'), 'go-income': () => go('kosten', 'income'), 'go-ziele': () => go('ziele'), 'go-tipps': () => { go('statistik'); $('tipps').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }); }, kind(b) { S.kind = b.dataset.v; render(); }, all(b) { S.all[b.dataset.v] = !S.all[b.dataset.v]; render(); }, close: closeSheet,
  add: () => openSheet('add'), restore: () => openSheet('restore'), reset: () => openSheet('reset'), settings: () => openSheet('settings'), cats: () => openSheet('cats'),
  spend: b => openSheet('spend', { id: b.dataset.id }), item: b => openSheet('item', { id: b.dataset.id }), goal: b => openSheet('goal', { id: b.dataset.id }), over: b => openSheet('over', { id: b.dataset.id, ym: S.ym || now() }), deposit: b => openSheet('deposit', { id: b.dataset.id, v: b.dataset.v }),
  'add-income': () => openSheet('item', { kind: 'income' }), 'add-fixed': () => openSheet('item', { kind: 'fixed' }), 'add-variable': () => openSheet('item', { kind: 'variable' }), 'add-goal': () => openSheet('goal'), 'add-not': b => openSheet('goal', { pre: { name: 'Notgroschen', icon: 'notgroschen', target: +b.dataset.v, mode: 'asap', prio: 1 } }),
  del: () => { const f = cur?.del; closeSheet(); f?.(); }, async deldep(b) { const id = b.dataset.id, old = raw.deposits[id]; if (await put('deposits', id, null)) { b.closest('.row').remove(); toast('Einzahlung gelöscht', () => { put('deposits', id, old, true); closeSheet(); }); } },
  toggle(b) { const i = raw.items[b.dataset.id]; put('items', b.dataset.id, { ...i, off: i.off ? undefined : true }, true); },
  paid(b) { const ym = S.ym || now(), id = ym + '_' + b.dataset.id, v = raw.vals[id] || {}; put('vals', id, { ...v, ym, item: b.dataset.id, paid: !v.paid }); },
  async move(b) { const old = raw.goals[b.dataset.id], g = { ...old, mode: 'date', by: b.dataset.v }; delete g.rate; if (await put('goals', b.dataset.id, g)) toast('Termin verschoben', () => put('goals', b.dataset.id, old, true)); },
  async setbudget(b) { const i = raw.items[b.dataset.id], n = now(), p = E.add(n, -1), x = { ...i, amount: +b.dataset.v }; if ((i.start || i.created || n) < n) x.hist = [...(i.hist || []).filter(h => h.until < p), { until: p, amount: E.base(i, p) }]; if (await put('items', b.dataset.id, x)) toast('Budget angepasst', () => put('items', b.dataset.id, i, true)); },
  copy: async () => { try { await navigator.clipboard.writeText(JSON.stringify(raw, null, 1)); toast('Kopiert. Füge den Text zum Beispiel in eine Notiz ein.'); } catch { toast('Kopieren wurde vom Browser abgelehnt.'); } },
  feed() { const c = raw.settings.cats || {}, n = c.treats ?? 3; if (!n) { Cats.event('worry', 'Leer! Trag etwas ein, dann gibt es Leckerli.'); return; } put('settings', 'cats', { ...c, treats: n - 1 }, true); Cats.event('feed'); }, play: () => Cats.event('yarn'),
  catcolor(b) { const r = b.closest('.cr'), c = +r.dataset.color % 8 + 1; r.dataset.color = c; b.firstChild.style.background = `var(--s${c})`; }, catdel: b => b.closest('.cr').remove(), catadd() { const l = [...document.querySelectorAll('#x-cats .cr')].map(e => ({ color: +e.dataset.color })); $('x-cats').insertAdjacentHTML('beforeend', catRow({ name: '', old: '', color: freeColor(l) })); $('x-cats').lastElementChild.querySelector('input').focus(); },
  obadd(b) { ob[b.dataset.v].push({ n: '', a: '', k: 'fixed' }); obDraw(); $(`ob-${b.dataset.v}-${ob[b.dataset.v].length - 1}-n`).focus(); }, obdel(b) { const [k, i] = b.dataset.v.split('.'); ob[k].splice(+i, 1); obDraw(); }, obkind(b) { const [i, v] = b.dataset.v.split('.'); ob.cost[+i].k = v; obDraw(); }, obback() { ob.step--; obDraw(); },
  demo() { demo = true; raw = demoData(); S = { tab: 'start', ym: null, sim: 0, kind: 'fixed', all: {} }; render(); scrollTo(0, 0); }, undemo: () => location.reload()
};
const obDraw = () => { obKeep(); last = ''; render(); };
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) ACT[b.dataset.act]?.(b); });
document.addEventListener('input', e => { const k = e.target.dataset?.ob; if (e.target.id === 'sim') { S.sim = +e.target.value; $('simout').innerHTML = simOut(data()); } else if (k) { const [a, i, f] = k.split('.'); i === undefined ? ob[a] = e.target.value : ob[a][+i][f] = e.target.value; obKeep(); if ($('ob-live')) $('ob-live').textContent = eur(obSum()); $('ob-err').textContent = ''; } });
document.addEventListener('submit', e => { if (e.target.id === 'ob') { e.preventDefault(); if (!busy) obNext(); } });
document.addEventListener('toggle', e => { if (e.target.id === 'plan') S.all.plan = e.target.open; }, true);

/* ---------- Zeichnen ---------- */
let last = '', dragging = false; const seen = {};
document.addEventListener('pointerdown', e => dragging = e.target.id === 'sim'); for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, () => { if (dragging) { dragging = false; render(); } });
function count() { // große Zahlen laufen weich auf den neuen Wert
  for (const e of $('app').querySelectorAll('[data-n]')) { const k = e.dataset.n, to = +e.dataset.v, from = seen[k]; seen[k] = to; if (from === undefined || from === to || calm.matches) continue; const t0 = performance.now(), f = t => { if (!e.isConnected) return; const u = Math.min(1, (t - t0) / 450); e.textContent = eur0(from + (to - from) * (1 - (1 - u) ** 3)); if (u < 1) requestAnimationFrame(f); }; e.textContent = eur0(from); requestAnimationFrame(f); }
}
const seenW = {};
function grow(fresh) {
  const l = [...$('app').querySelectorAll('[data-w],[data-l]')]; if (fresh) for (const k in seenW) delete seenW[k];
  const set = (e, p) => e.dataset.l ? e.style.left = `clamp(13px, ${p}%, calc(100% - 13px))` : e.style.width = p + '%', key = e => e.dataset.l ? 'l' + e.dataset.l : 'w' + e.dataset.w;
  for (const e of l) { e.style.transition = 'none'; set(e, calm.matches ? e.dataset.p : seenW[key(e)] ?? 0); seenW[key(e)] = e.dataset.p; }
  if (calm.matches || !l.length) return; void $('app').offsetWidth; for (const e of l) { e.style.transition = ''; set(e, e.dataset.p); }
}
let lastTab = '';
function room() { const c = $('room'); if (c) Cats.room(c, +c.dataset.fill); }
function render() {
  if (busy || dragging) return;
  const note = demo ? '<div class="w"><span>Beispielzahlen, nichts wird gespeichert</span><button type="button" data-act="undemo">Beenden</button></div>' : status ? '<div class="w"><span>Deine gespeicherten Daten lassen sich nicht lesen. Es wird nichts überschrieben.</span></div>' : '';
  if ($('note').innerHTML !== note) $('note').innerHTML = note;
  const has = !!raw.settings.main?.ready; if (!loaded()) return;
  const want = raw.settings.main?.cats !== false; if (want !== catsOn) { catsOn = want; Cats.enabled = want; }
  let h;
  if (!has) h = vOb();
  else { const tb = (k, l) => `<button type="button" data-act="tab" data-v="${k}" ${S.tab === k ? 'aria-current="page"' : ''}>${svg(k)}${l}</button>`; h = { start: vStart, kosten: vKosten, ziele: vZiele, statistik: vStatistik }[S.tab](data()) + `<nav class="fix" data-perch="leiste" data-full aria-label="Bereiche"><div>${tb('start', 'Start')}${tb('kosten', 'Kosten')}<button type="button" class="paw" data-act="add" aria-label="Eintragen">${PAW}</button>${tb('ziele', 'Ziele')}${tb('statistik', 'Statistik')}</div></nav>`; }
  if (h === last) return; last = h;
  const f = document.activeElement, key = f?.dataset?.act && !f.closest('.sheet') ? `[data-act="${f.dataset.act}"]` + (f.dataset.id ? `[data-id="${CSS.escape(f.dataset.id)}"]` : '') + (f.dataset.v ? `[data-v="${CSS.escape(f.dataset.v)}"]` : '') : f?.id === 'sim' ? '#sim' : null;
  $('app').innerHTML = h; if (key) $('app').querySelector(key)?.focus({ preventScroll: true }); room(); count();
  const fresh = lastTab !== S.tab; lastTab = S.tab; $('app').classList.toggle('fresh', fresh); grow(fresh);
}
let catsOn = true, wt; addEventListener('resize', () => { clearTimeout(wt); wt = setTimeout(room, 150); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { last = ''; if (!sheet && raw.settings.main?.ready) render(); } });
connect(); Cats.start();
}
