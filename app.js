{
const E = Engine, $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf0 = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 }), nf2 = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const eur = n => { n = E.r2(Number(n) || 0); if (Object.is(n, -0)) n = 0; return (Number.isInteger(n) ? nf0 : nf2).format(n) + '\u00a0€'; };
const eur0 = n => { n = Math.round(Number(n) || 0); return nf0.format(n === 0 ? 0 : n) + '\u00a0€'; };
const inp = n => n == null || n === '' ? '' : Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ',');
const dt = ym => new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1, 1);
const mLong = ym => dt(ym).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
const mShort = ym => dt(ym).toLocaleDateString('de-DE', { month: 'short' }).replace('.', '') + ' ' + ym.slice(2, 4);
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const now = () => today().slice(0, 7);
const dayText = s => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const P = { left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>', gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', monat: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>', kosten: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9.500 8h5M9.500 12h5"/>',
  ziele: '<path d="M6 21V4M6 4h12l-3 4 3 4H6"/>', tipps: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900V15h7v-1.100A6 6 0 0 0 12 3z"/>',
  reise: '<path d="M21 4L3 11l6 3 3 6z M9 14l5-4"/>', auto: '<path d="M3 16v-4l2-5h12l3 5 1 1v3zM4 12h16"/><circle cx="7.500" cy="17" r="2"/><circle cx="16.500" cy="17" r="2"/>', freizeit: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600L7 7M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400"/>',
  notgroschen: '<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"/>', wohnen: '<path d="M4 11l8-7 8 7v9H4zM10 20v-6h4v6"/>', familie: '<circle cx="8" cy="8" r="3"/><circle cx="17" cy="10" r="2.300"/><path d="M3 20c0-4 2-6 5-6s5 2 5 6M14 15c4-1 7 1 7 5"/>', sonstiges: '<path d="M12 4l2.400 5 5.600.700-4 3.800 1 5.500-5-2.700-5 2.700 1-5.500-4-3.800 5.600-.700z"/>' };
const svg = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${P[n] || P.sonstiges}</svg>`;
const KIND = { reise: 'Reise', auto: 'Auto', freizeit: 'Freizeit', notgroschen: 'Notgroschen', wohnen: 'Wohnen', familie: 'Familie', sonstiges: 'Sonstiges' };
const PRIO = { 1: 'Sehr wichtig', 2: 'Wichtig', 3: 'Kann warten' };
const EVERY = { 1: 'jeden Monat', 3: 'alle 3 Monate', 6: 'alle 6 Monate', 12: 'einmal im Jahr' };
const CAT = ['Wohnen', 'Versicherung', 'Abo', 'Mobilität', 'Kredit', 'Sonstiges'];
const COL = ['#c60f72', '#1b7393', '#a8551b', '#47792f', '#6a4bb0', '#8a6a00', '#b3261e', '#3a5a6b'];

/* ---------- Daten ---------- */
const COLLS = ['items', 'goals', 'spends', 'deposits', 'vals', 'settings'];
const emptyData = () => Object.fromEntries(COLLS.map(c => [c, {}]));
let raw = emptyData(), db = null, demo = false, ready = {}, busy = false, status = '', S = { tab: 'monat', ym: null, sim: 0 }, sheet = null, obShown = false;
const loaded = () => demo || COLLS.every(c => ready[c]);
function data() {
  const l = c => Object.entries(raw[c]).map(([id, v]) => ({ ...v, id }));
  const s = raw.settings.main || {};
  return { settings: { a: 'Person 1', b: 'Person 2', buffer: 0, split: 'income', ...s }, items: l('items').sort((a, b) => b.amount / E.every(b) - a.amount / E.every(a)), goals: l('goals').sort((a, b) => (a.created || '') < (b.created || '') ? -1 : 1), spends: l('spends').sort((a, b) => a.date + (a.at || 0) < b.date + (b.at || 0) ? 1 : -1), deposits: l('deposits'), vals: raw.vals };
}
const clean = o => Object.fromEntries(Object.entries(o).filter(([k, v]) => v !== undefined && k !== 'id'));
const chain = {};
async function put(coll, id, body) {
  const old = raw[coll][id];
  if (demo) { body ? raw[coll][id] = clean(body) : delete raw[coll][id]; render(); react(coll, body, old); return true; }
  if (!db) { toast('Nicht gespeichert: keine Verbindung.'); return false; }
  const path = coll + '/' + id, run = () => body ? db.doc(path).set(clean(body)) : db.doc(path).delete();
  const job = (chain[path] || Promise.resolve()).catch(() => {}).then(async () => {
    try { await run(); } catch (e) { if (e?.code !== 'unavailable') throw e; await new Promise(r => setTimeout(r, 600 + Math.random() * 600)); await run(); }
  });
  chain[path] = job;
  try { await job; react(coll, body, old); return true; }
  catch (e) { toast(e?.code === 'quota_exceeded' ? 'Nicht gespeichert: Der Speicher ist voll.' : e?.code === 'invalid_argument' ? 'Nicht gespeichert: Du darfst hier nur lesen. Bitte um Bearbeiter-Zugriff.' : 'Nicht gespeichert. Bitte nochmal versuchen.'); return false; }
}
// Was Simba und Sapha zu einer Eingabe sagen
function react(coll, b, old) {
  if (!b || busy || !raw.settings.main?.ready) return;
  const d = data();
  if (coll === 'deposits' && !old) { const g = d.goals.find(x => x.id === b.goal); if (g) Cats.event('coin', E.goalState(d, g, now()).done ? `${g.name} ist geschafft!` : `${eur0(b.amount)} für ${g.name}!`); }
  else if (coll === 'vals' && b.paid && !old?.paid) { const o = E.month(d, b.ym, now()).open; Cats.event('cheer', o > .005 ? `Bezahlt! Noch ${eur0(o)} offen.` : 'Alles bezahlt!'); }
  else if (coll === 'spends' && !old) { const m = E.month(d, b.date.slice(0, 7), now()).budgets.find(x => x.item.id === b.item); if (m && m.spent > m.budget + .005) Cats.event('worry', `${m.item.name} ist über dem Budget.`); }
  else if (coll === 'goals' && !old) Cats.event('cheer', `Auf geht’s: ${b.name}!`);
}
function catLines() {
  if (!raw.settings.main?.ready) return ['Hallo! Wir helfen euch beim Sparen.'];
  const d = data(), n = now(), m = E.month(d, n, n);
  if (S.tab === 'monat') { const k = m.bills.filter(b => !b.paid).length; return [k ? (k === 1 ? 'Noch 1 Rechnung offen.' : `Noch ${k} Rechnungen offen.`) : 'Alles bezahlt. Zeit für ein Nickerchen.']; }
  if (S.tab === 'kosten') return d.items.some(i => /futter|katze/i.test(i.name)) ? ['Unser Futter ist eingeplant. Danke!'] : ['Ist unser Futter schon eingeplant?'];
  if (S.tab === 'ziele') return d.goals.length ? d.goals.map(g => { const s = E.goalState(d, g, n); return s.done ? `${g.name} ist geschafft!` : `${g.name}: ${Math.floor(s.saved / g.target * 100)} % geschafft.`; }) : ['Wohin geht die Reise?'];
  return ['Unser Tipp: mehr streicheln.', 'Kartons sind gratis und super.'];
}
Cats.lines = catLines;
async function remove(coll, id, text) {
  const old = raw[coll][id];
  if (await put(coll, id, null)) toast(text, () => put(coll, id, old));
}
async function connect() {
  const slow = setTimeout(() => { if (!loaded()) { status = 'offline'; render(); } }, 10000);
  db = await (window.claude?.use?.('db') ?? null);
  if (!db) { clearTimeout(slow); status = 'none'; render(); return; }
  for (const c of COLLS) db.collection(c).onSnapshot(s => {
    if (!s.metadata.fromCache) ready[c] = true;
    if (demo) return;
    raw[c] = Object.fromEntries(s.docs.map(d => [d.id, d.data()]));
    if (loaded()) { clearTimeout(slow); status = ''; }
    render();
  }, () => { clearTimeout(slow); if (!demo) { status = 'lost'; render(); } });
}
let tt;
function toast(text, undo) {
  const t = $('toast'); t.innerHTML = `<span>${esc(text)}</span>` + (undo ? '<button type="button">Rückgängig</button>' : '');
  (sheet ? $('sheet') : document.body).append(t); t.hidden = false; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, 6000);
  if (undo) t.querySelector('button').onclick = () => { t.hidden = true; undo(); };
}

/* ---------- Ansichten ---------- */
const btn = (act, label, attr = '', cls = '') => `<button type="button" class="btn ${cls}" data-act="${act}" ${attr}>${label}</button>`;
const color = (d, id) => COL[d.goals.findIndex(g => g.id === id) % COL.length];
const whoName = (d, w) => w === 'a' ? d.settings.a : w === 'b' ? d.settings.b : 'Gemeinsam';
const at = f => 'data-id="' + esc(f) + '"';
const head = (title, sub) => `<header><div class="w"><div class="top"><b>${title}</b><claude-share></claude-share><button class="ic" data-act="settings" aria-label="Einstellungen">${svg('gear')}</button></div>${sub}<div id="katzen"></div></div></header>`;

function vMonat(d) {
  const n = now(), ym = S.ym || n, m = E.month(d, ym, n), pl = E.plan(d, n), t = E.diff(ym, n);
  const save = t < 0 ? E.sum(d.deposits.filter(x => x.date.slice(0, 7) === ym), x => x.amount) : t === 0 ? E.sum(pl.goals, g => Math.max(g.now, g.cur)) : pl.total[t] || 0;
  const free = m.income - m.fixed - m.variable - save, max = Math.max(m.income, m.fixed + m.variable + save, 1), pc = x => Math.max(0, x / max * 100);
  const bar = (label, val, from, col, act, extra = '') => `<button type="button" data-act="${act}"><span>${label}${extra}</span><em>${eur(val)}</em><i><u style="left:${pc(from)}%;width:${pc(Math.abs(val))}%;background:${col}"></u></i></button>`;
  const buf = d.settings.buffer || 0;
  let h = `<header><div class="w"><div class="top"><button class="ic" data-act="prev" aria-label="Vorheriger Monat">${svg('left')}</button><b style="text-align:center">${mLong(ym)}</b><button class="ic" data-act="next" aria-label="Nächster Monat" ${t >= 36 ? 'disabled' : ''}>${svg('right')}</button><claude-share></claude-share><button class="ic" data-act="settings" aria-label="Einstellungen">${svg('gear')}</button></div>
  <h1 class="${free < -.005 ? 'bad' : ''}">${eur0(free)}</h1><p>${free < -.005 ? 'fehlen euch in diesem Monat' : 'bleiben übrig, wenn alles bezahlt und gespart ist'}${buf && free > 0 ? `, davon ${eur(buf)} Puffer` : ''}</p>
  <div class="fall">${bar('Einnahmen', m.income, 0, 'var(--ink)', 'go-kosten')}${bar('Fixkosten', m.fixed, m.income - m.fixed, 'var(--fix)', 'go-kosten', m.reserve > 0 ? ` <small style="font-weight:400">inkl. ${eur(m.reserve)} Rücklage</small>` : '')}${bar('Flexibel', m.variable, m.income - m.fixed - m.variable, 'var(--var)', 'go-kosten')}${bar(t < 0 ? 'Gespart' : 'Sparen', save, free, 'var(--hit)', 'go-ziele')}</div>
  ${t ? `<div class="acts">${btn('heute', 'Zurück zu ' + mLong(n), '', 's')}</div>` : ''}<div id="katzen"></div></div></header><main class="w">`;
  h += `<div class="hd"><h2>${m.open > 0 ? 'Noch zu bezahlen' : 'Alles bezahlt'}</h2><span>${eur(m.open)}</span></div><div class="list">`;
  h += [...m.bills].sort((a, b) => a.paid - b.paid || (a.item.day || 99) - (b.item.day || 99)).map(b => `<div class="row ${b.paid ? 'off' : ''}"><button class="ck" type="button" data-act="paid" ${at(b.item.id)} aria-pressed="${b.paid}" aria-label="${esc(b.item.name)} bezahlt"><i>${svg('check')}</i></button><button type="button" class="pl" data-act="over" ${at(b.item.id)}><span class="n"><b>${esc(b.item.name)}</b><small>${[b.item.day ? 'am ' + b.item.day + '.' : '', E.every(b.item) > 1 ? 'aus der Rücklage' : '', b.item.who === 'both' ? '' : esc(whoName(d, b.item.who))].filter(Boolean).join(', ')}</small></span><span class="a">${eur(b.amount)}</span></button></div>`).join('') || '<div class="empty">Für diesen Monat stehen keine Fixkosten an.</div>';
  h += '</div>';
  if (t === 0 && pl.goals.some(g => g.now > .5 || g.cur > 0)) {
    const todo = E.sum(pl.goals, g => g.todo);
    h += `<div class="hd"><h2>Zur Seite legen</h2><span>${todo > .5 ? 'noch ' + eur0(todo) : 'erledigt'}</span></div><div class="list">` + pl.goals.filter(g => g.now > .5 || g.cur > 0).map(g => `<div class="row"><span class="gi" style="background:${color(d, g.id)}">${svg(g.g.icon)}</span><span class="n"><b>${esc(g.g.name)}</b><small>${g.cur ? eur(g.cur) + ' eingezahlt' : 'noch nichts eingezahlt'}</small></span>${g.todo > .5 ? btn('deposit', eur0(g.todo), at(g.id), 's') : '<span class="a">erledigt</span>'}</div>`).join('') + '</div>';
  }
  h += `<div class="hd"><h2>Flexible Budgets</h2>${btn('add-variable', 'Neu', '', 's')}</div><div class="list">` + (m.budgets.map(b => { const o = b.spent - b.budget; return `<button type="button" class="row" data-act="over" ${at(b.item.id)}><span class="n"><b>${esc(b.item.name)}</b><span class="bar"><i style="width:${b.budget ? Math.min(100, b.spent / b.budget * 100) : b.spent ? 100 : 0}%;${o > .005 ? 'background:var(--bad)' : ''}"></i></span><small class="${o > .005 ? 'bad' : ''}">${o > .005 ? eur(o) + ' über dem Budget' : 'noch ' + eur(-o)}</small></span><span class="a">${eur(b.spent)}<small>von ${eur(b.budget)}</small></span></button>`; }).join('') || '<div class="empty">Lege Budgets an, zum Beispiel für Lebensmittel, Tanken oder Freizeit.</div>') + (m.unplanned ? `<div class="row"><span class="n"><b>Ungeplant</b></span><span class="a">${eur(m.unplanned)}</span></div>` : '') + '</div>';
  const inc = m.inc.filter(i => E.due(i, ym));
  h += `<div class="hd"><h2>Einnahmen</h2><span>${eur(m.income)}</span></div><div class="list">` + (inc.map(i => `<button type="button" class="row" data-act="over" ${at(i.id)}><span class="n"><b>${esc(i.name)}</b><small>${esc(whoName(d, i.who))}</small></span><span class="a">${eur(E.amount(d, i, ym))}</span></button>`).join('') || '<div class="empty">Noch keine Einnahmen in diesem Monat.</div>') + '</div>';
  const sp = d.spends.filter(s => s.date.slice(0, 7) === ym), name = Object.fromEntries(d.items.map(i => [i.id, i.name]));
  h += `<div class="hd"><h2>Ausgaben</h2><span>${eur(E.sum(sp, s => s.amount))}</span></div><div class="list">` + (sp.map(s => `<button type="button" class="row" data-act="spend" ${at(s.id)}><span class="n"><b>${esc(s.note || name[s.item] || 'Ungeplant')}</b><small>${dayText(s.date)}${s.note ? ', ' + esc(name[s.item] || 'Ungeplant') : ''}</small></span><span class="a">${eur(s.amount)}</span></button>`).join('') || '<div class="empty">Tippe unten auf Plus, sobald ihr etwas ausgebt.</div>') + '</div></main>';
  return h;
}

function vKosten(d) {
  const n = now(), m = E.month(d, n, n), sec = (kind, title, total) => {
    const list = d.items.filter(i => i.kind === kind && (!i.end || i.end >= n));
    return `<div class="hd"><h2>${title}</h2>${btn('add-' + kind, 'Neu', '', 's')}</div><div class="list">` + (list.map(i => `<button type="button" class="row" data-act="item" ${at(i.id)}><span class="n"><b>${esc(i.name)}</b><small>${[kind === 'fixed' ? i.cat : '', esc(whoName(d, i.who)), E.every(i) > 1 ? EVERY[i.every] + ', wieder ' + (E.nextDue(i, n) ? mShort(E.nextDue(i, n)) : '–') : '', i.start > n ? 'ab ' + mShort(i.start) : '', i.end ? 'bis ' + mShort(i.end) : ''].filter(Boolean).join(', ')}</small></span><span class="a">${eur(E.base(i, n))}${E.every(i) > 1 && kind === 'fixed' ? `<small>${eur(E.base(i, n) / E.every(i))} im Monat</small>` : ''}</span></button>`).join('') + `<div class="row"><span class="n"><b>Zusammen im Monat</b></span><span class="a">${eur(total)}</span></div>`) + '</div>';
  };
  const pl = E.plan(d, n), sp = E.split(d, n, n, E.sum(pl.goals, g => g.now)), who = (nm, x) => `<div><b>${esc(nm)}</b><strong>${eur0(x.share)}</strong><small class="mut">für Gemeinsames</small><small class="mut">${x.own ? eur0(x.own) + ' eigene Kosten' : 'keine eigenen Kosten'}</small><small class="${x.left < 0 ? 'bad' : 'mut'}">${eur0(x.left)} bleiben übrig</small></div>`;
  return head('Einnahmen und Kosten', `<h1 class="t">Von ${eur0(m.regular)} sind ${eur0(m.fixed)} jeden Monat fest verplant</h1>`) + '<main class="w">'
    + sec('income', 'Einnahmen', m.regular) + sec('fixed', 'Fixkosten', m.fixed) + sec('variable', 'Flexible Budgets', E.sum(m.budgets, b => b.budget))
    + `<div class="hd"><h2>Wer zahlt wie viel?</h2></div><div class="list"><div class="duo">${who(d.settings.a, sp.a)}${who(d.settings.b, sp.b)}</div><div class="row"><span class="n mut">Gemeinsame Kosten und Sparraten: ${eur0(sp.common)}, geteilt ${d.settings.split === 'half' ? 'halb und halb' : `nach Einkommen (${Math.round(sp.q * 100)} zu ${100 - Math.round(sp.q * 100)})`}</span>${btn('split', d.settings.split === 'half' ? 'Nach Einkommen' : 'Halb und halb', '', 's')}</div></div></main>`;
}

const finText = (x, n) => x.done ? 'geschafft' : x.finish === null ? 'so nicht erreichbar' : mLong(E.add(n, x.finish));
function route(p, col, cat) {
  // Kubische Kurve; die Markierung sitzt am Anteil des Gesparten
  const a = [[14, 46], [100, -14], [190, 86], [286, 18]], f = (t, k) => { const u = 1 - t; return u * u * u * a[0][k] + 3 * u * u * t * a[1][k] + 3 * u * t * t * a[2][k] + t * t * t * a[3][k]; };
  const pts = (e) => Array.from({ length: 41 }, (_, i) => f(i / 40 * e, 0).toFixed(1) + ' ' + f(i / 40 * e, 1).toFixed(1)).join('L');
  return `<svg class="route" viewBox="0 -4 300 66" aria-hidden="true"><path d="M${pts(1)}" fill="none" stroke="var(--line)" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 9"/>${p > 0 ? `<path d="M${pts(p)}" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round"/>` : ''}<circle cx="286" cy="18" r="7" fill="var(--card)" stroke="${col}" stroke-width="4"/><image href="${Cats.head(cat)}" x="${f(p, 0) - (cat === 'simba' ? 15 : 13)}" y="${f(p, 1) - (cat === 'simba' ? 13 : 18)}" width="${cat === 'simba' ? 30 : 26}" height="${cat === 'simba' ? 24 : 30}" style="image-rendering:pixelated"/></svg>`;
}
function vZiele(d) {
  const n = now(), pl = E.plan(d, n), tot = E.sum(pl.goals, g => g.now), late = pl.goals.filter(g => g.late);
  const title = !d.goals.length ? 'Wofür wollt ihr sparen?' : tot > .5 ? `${eur0(tot)} im Monat bringen euch ans Ziel` : pl.goals.every(g => g.done) ? 'Alle Ziele geschafft' : 'Gerade ist kein Geld zum Sparen frei';
  let h = head('Sparziele', `<h1 class="t">${title}</h1>${d.goals.length ? `<p>${late.length ? (late.length === 1 ? 'Ein Termin ist' : late.length + ' Termine sind') + ' so nicht zu halten.' : pl.goals.some(g => g.m && !g.done) ? 'Alle Termine sind zu halten.' : ''}</p>` : '<p>Mehrere Ziele laufen gleichzeitig. Die App teilt euer Geld so auf, dass möglichst alle Termine klappen.</p>'}`) + '<main class="w">';
  h += pl.goals.map((x, k) => { const c = color(d, x.id), g = x.g; return `<article class="goal"><div class="h"><span class="gi" style="background:${c}">${svg(g.icon)}</span><div><b>${esc(g.name)}</b><small class="mut">${PRIO[x.prio]}${g.mode === 'date' ? ', gebraucht im ' + mLong(g.by) : ''}</small></div>${btn('goal', 'Ändern', at(g.id), 's')}</div>${route(Math.min(1, g.target ? x.saved / g.target : 0), c, k % 2 ? 'simba' : 'sapha')}
    <div class="rate"><div><small class="mut">${eur(x.saved)} von ${eur(g.target)}</small><strong>${x.done ? 'Geschafft' : eur0(x.now) + ' <span style="font-size:16px;font-weight:600">diesen Monat</span>'}</strong>${x.done ? '' : `<span class="st ${x.late || x.finish === null ? 'bad' : ''}">${x.finish === null ? 'So nicht erreichbar' : (x.late ? 'Erst komplett im ' : 'Komplett im ') + finText(x, n)}</span>`}${!x.done && x.even && x.now + 1 < x.even ? `<small class="mut">Gleichmäßig wären es ${eur0(x.even)} im Monat.</small>` : ''}</div>${x.done ? '' : btn('deposit', 'Einzahlen', at(g.id), 'p')}</div></article>`; }).join('');
  h += `<div class="acts">${btn('add-goal', 'Neues Ziel', '', d.goals.length ? '' : 'p')}${!d.goals.length ? btn('add-thai', 'Thailand') + btn('add-auto', 'Auto') : ''}</div>`;
  if (pl.goals.some(g => !g.done)) {
    h += `<div class="hd"><h2>Was wäre, wenn?</h2></div><div class="sim"><label for="sim">Wenn ihr jeden Monat mehr oder weniger übrig hättet</label><input type="range" id="sim" min="-500" max="1000" step="25" value="${S.sim}"><div id="simout">${simOut(d)}</div></div>`;
    const k = Math.min(12, pl.total.length); 
    if (k && Math.max(...pl.total.slice(0, k)) > .5) { const mx = Math.max(...pl.total.slice(0, k)); h += `<div class="hd"><h2>Euer Fahrplan</h2></div><div class="list" style="padding:14px"><div class="fp">` + Array.from({ length: k }, (_, t) => { const ps = pl.goals.filter(g => (g.pays[t] || 0) > .5); return `<b>${mShort(E.add(n, t))}</b><span class="b">${ps.map(g => `<i style="width:${g.pays[t] / mx * 100}%;background:${color(d, g.id)}"></i>`).join('')}</span><b>${eur0(pl.total[t])}</b><span class="d">${ps.map(g => esc(g.g.name) + ' ' + eur0(g.pays[t])).join(', ') || 'nichts nötig'}</span>`; }).join('') + '</div></div>'; }
  }
  return h + '</main>';
}
function simOut(d) {
  const n = now(), a = E.plan(d, n), b = E.plan(d, n, S.sim);
  return `<output for="sim">${S.sim > 0 ? '+' : ''}${eur0(S.sim)} im Monat</output><ul>` + b.goals.filter(g => !g.done).map(g => { const o = a.goals.find(x => x.id === g.id), df = o.finish !== null && g.finish !== null ? o.finish - g.finish : 0; return `<li><span>${esc(g.g.name)}</span><span class="${g.late || g.finish === null ? 'bad' : ''}">${finText(g, n)}${df ? `<small class="mut">${Math.abs(df)} ${Math.abs(df) === 1 ? 'Monat' : 'Monate'} ${df > 0 ? 'früher' : 'später'}</small>` : g.late ? '<small class="mut">nach dem Termin</small>' : ''}</span></li>`; }).join('') + `<li><span>Bleibt frei</span><span>${eur0(b.free0)}</span></li></ul>`;
}

/* Tipps: jede Aussage wird aus den eigenen Zahlen gerechnet. */
function tips(d) {
  const n = now(), m = E.month(d, n, n), pl = E.plan(d, n), out = [], push = (hot, t, p, acts = '') => out.push({ hot, t, p, acts });
  const rawCap = m.regular - m.fixed - m.variable, buf = d.settings.buffer || 0;
  if (!m.regular) { push(1, 'Tragt zuerst eure Einnahmen ein', 'Ohne Einnahmen kann die App nicht ausrechnen, wie viel ihr sparen könnt.', btn('add-income', 'Einnahme eintragen', '', 's')); return out; }
  if (rawCap < 0) push(1, `Ihr plant ${eur0(-rawCap)} mehr aus, als reinkommt`, 'Solange das so ist, bleibt nichts zum Sparen. Senkt zuerst ein flexibles Budget oder kündigt etwas Festes.', btn('go-kosten', 'Kosten ansehen', '', 's'));
  const late = pl.goals.filter(g => g.late), miss = late.length ? E.missing(d, n) : 0;
  if (late.length > 1) push(1, `${eur0(miss)} mehr im Monat, dann klappen alle Termine`, 'Mehrere Ziele kommen sich in die Quere. Mehr Geld im Monat hilft, oder ihr verschiebt einen Termin.');
  for (const x of late) { const alt = x.finish === null ? null : E.add(n, x.finish + 1); push(1, `${x.g.name}: ${x.g.mode === 'date' ? mLong(x.g.by) + ' ist zu früh' : 'die Wunschrate passt nicht'}`, `Bis dahin schafft ihr ${eur0(Math.min(x.byDeadline, x.g.target))} von ${eur0(x.g.target)}. ${late.length === 1 ? `Es fehlen ${eur0(miss)} im Monat.` : ''} ${alt ? `Realistisch ist ${mLong(alt)}.` : 'Mit dem jetzigen Budget ist es nicht erreichbar.'}`, (alt ? btn('move', 'Auf ' + mLong(alt) + ' verschieben', `${at(x.id)} data-v="${alt}"`, 's') : '') + btn('goal', 'Ziel ändern', at(x.id), 's')); }
  const day = +today().slice(8), dim = new Date(+n.slice(0, 4), +n.slice(5), 0).getDate();
  for (const b of m.budgets) {
    if (b.spent > b.budget + .005) push(1, `${b.item.name}: ${eur0(b.spent - b.budget)} über dem Budget`, 'Die Sparraten für diesen Monat sind schon angepasst.');
    else if (b.budget && b.spent / b.budget > day / dim + .2 && b.spent / b.budget > .5) push(0, `${b.item.name}: ${Math.round(b.spent / b.budget * 100)} % sind schon weg`, `Für die restlichen ${dim - day} Tage bleiben ${eur(b.budget - b.spent)}${dim > day ? `, also ${eur((b.budget - b.spent) / (dim - day))} am Tag` : ''}.`);
    const past = [1, 2, 3].map(k => E.add(n, -k)).filter(y => y >= (b.item.start || b.item.created || n) && d.spends.some(s => s.item === b.item.id && s.date.slice(0, 7) === y)).map(y => E.spentIn(d, y, b.item.id));
    if (past.length >= 2) { const av = E.sum(past, x => x) / past.length, v = Math.ceil(av / 10) * 10; if (av > b.budget * 1.1 || av < b.budget * .8) push(0, `${b.item.name}: ihr gebt im Schnitt ${eur0(av)} aus`, av > b.budget ? `Geplant sind ${eur0(b.budget)}. Mit einem ehrlichen Budget stimmen auch eure Sparpläne.` : `Geplant sind ${eur0(b.budget)}. Den Unterschied könnt ihr sparen.`, btn('setbudget', `Budget auf ${eur0(v)} setzen`, `${at(b.item.id)} data-v="${v}"`, 's')); }
  }
  for (const i of d.items.filter(i => i.kind === 'fixed' && E.every(i) > 1 && E.active(i, n))) {
    const nd = E.nextDue(i, n), k = nd ? E.diff(nd, i.created || n) + 1 : 99, gap = E.base(i, n) * (1 - k / E.every(i));
    if (gap > 5) push(0, `${i.name}: für ${mLong(nd)} fehlen noch ${eur0(gap)}`, `Die Rücklage von ${eur(E.base(i, n) / E.every(i))} im Monat reicht erst ab dem nächsten Mal. Legt den Rest vorher dazu, falls ihr ihn nicht schon habt.`);
  }
  if (rawCap > 0 && !d.goals.some(g => g.icon === 'notgroschen')) { const v = Math.ceil((m.fixed + m.variable) * 3 / 100) * 100; push(0, 'Euch fehlt ein Notgroschen', `Eine gängige Faustregel sind drei Monatsausgaben, bei euch rund ${eur0(v)}. Damit wirft euch eine kaputte Waschmaschine nicht aus dem Sparplan.`, btn('add-not', 'Als Ziel anlegen', `data-v="${v}"`, 's')); }
  const free = pl.free0, run = pl.goals.filter(g => !g.done && g.m !== null && g.ok).sort((a, b) => a.prio - b.prio)[0];
  if (free > 25 && run) { const k = Math.max(1, Math.ceil(run.rem / (run.now + free))), win = (run.finish ?? 0) + 1 - k; push(0, `${eur0(free)} sind diesen Monat noch frei`, win > 0 ? `Legt ihr das jeden Monat zusätzlich in ${run.g.name}, seid ihr ${win} ${win === 1 ? 'Monat' : 'Monate'} früher fertig.` : 'Ihr könnt es für euch behalten oder in ein neues Ziel stecken.', win > 0 ? btn('deposit', 'Jetzt einzahlen', `${at(run.id)} data-v="${E.r2(run.todo + free)}"`, 's') : btn('add-goal', 'Neues Ziel', '', 's')); }
  const big = [...m.budgets].sort((a, b) => b.budget - a.budget)[0];
  if (big && big.budget >= 50) { const s = big.budget * .1, q = E.plan(d, n, s), hit = q.goals.map(g => ({ g, w: (pl.goals.find(x => x.id === g.id).finish ?? 600) - (g.finish ?? 600) })).filter(x => !x.g.done && x.w > 0).sort((a, b) => b.w - a.w)[0]; push(0, `10 % weniger bei ${big.item.name} bringt ${eur0(s * 12)} im Jahr`, `Das sind ${eur0(s)} im Monat bei eurem größten flexiblen Budget.${hit ? ` ${hit.g.g.name} wäre damit ${hit.w} ${hit.w === 1 ? 'Monat' : 'Monate'} früher voll.` : ''}`); }
  const abo = d.items.filter(i => i.kind === 'fixed' && i.cat === 'Abo' && E.active(i, n)), aboM = E.sum(abo, i => E.base(i, n) / E.every(i));
  if (abo.length > 1) push(0, `Eure ${abo.length} Abos kosten ${eur0(aboM * 12)} im Jahr`, abo.map(i => `${i.name} ${eur0(E.base(i, n) / E.every(i) * 12)}`).join(', ') + '. Welches habt ihr zuletzt kaum genutzt?');
  for (const i of d.items.filter(i => i.kind === 'income' && E.every(i) > 1)) { const nd = E.nextDue(i, n); if (nd && E.diff(nd, n) <= 6) push(0, `${i.name}: ${eur0(E.base(i, nd))} kommen im ${mLong(nd)}`, 'Dieses Geld ist im Sparplan nicht eingerechnet. Zahlt ihr es in ein Ziel ein, sinken danach die Raten.'); }
  return out;
}
function vTipps(d) {
  const n = now(), m = E.month(d, n, n), t = tips(d), I = m.regular || 1, need = m.fixed + E.sum(m.budgets.filter(b => b.item.need), b => b.counts), want = m.variable - (need - m.fixed), rest = m.regular - need - want;
  const hot = t.filter(x => x.hot).length, bar = (l, v, z, c) => `<div><span><b>${l}</b><b>${Math.round(v / I * 100)} %, ${eur0(v)}</b></span><span class="bar"><i style="width:${Math.max(0, Math.min(100, v / I * 100))}%;background:${c}"></i><u style="left:${z}%"></u></span></div>`;
  return head('Tipps', `<h1 class="t">${hot ? (hot === 1 ? 'Eine Sache braucht' : hot + ' Dinge brauchen') + ' eure Aufmerksamkeit' : 'Euer Plan geht auf'}</h1>`) + '<main class="w">'
    + t.sort((a, b) => b.hot - a.hot).map(x => `<article class="tip ${x.hot ? 'hot' : ''}"><h3>${esc(x.t)}</h3><p>${esc(x.p)}</p>${x.acts ? `<div class="acts">${x.acts}</div>` : ''}</article>`).join('')
    + (m.regular ? `<div class="hd"><h2>Vergleich mit der 50-30-20-Regel</h2></div><div class="list rule">${bar('Notwendiges', need, 50, 'var(--fix)')}${bar('Wünsche', want, 30, 'var(--var)')}${bar('Sparen und frei', rest, 20, 'var(--hit)')}<span class="mut">Der senkrechte Strich zeigt den Richtwert: 50, 30 und 20 % vom Einkommen. Das ist eine grobe Faustregel. In teuren Städten liegt das Notwendige oft höher.</span></div>` : '') + '</main>';
}

/* ---------- Einrichtung ---------- */
const OF = [['miete', 'Miete', 'Wohnen'], ['strom', 'Strom und Gas', 'Wohnen'], ['internet', 'Internet', 'Wohnen'], ['handy', 'Handyverträge', 'Abo'], ['rundfunk', 'Rundfunkbeitrag', 'Wohnen'], ['vers', 'Versicherungen', 'Versicherung'], ['kfz', 'Auto oder Tickets', 'Mobilität'], ['streaming', 'Streaming', 'Abo'], ['sport', 'Fitnessstudio', 'Abo'], ['kredit', 'Kredite und Raten', 'Kredit']];
const OV = [['essen', 'Lebensmittel', 1], ['tanken', 'Tanken und Fahrten', 1], ['freizeit', 'Freizeit und Essen gehen', 0], ['kleidung', 'Kleidung', 0]];
const OG = [['thailand', 'Thailand', 'reise'], ['auto', 'Auto', 'auto']];
const q = (id, l, ph = '0 €') => `<label for="ob-${id}">${l}</label><input id="ob-${id}" inputmode="decimal" autocomplete="off" placeholder="${ph}">`;
const months = (from, k, sel, none) => (none ? `<option value="">${none}</option>` : '') + Array.from({ length: k }, (_, i) => E.add(from, i)).concat(sel && (sel < from || sel > E.add(from, k - 1)) ? [sel] : []).sort().map(y => `<option value="${y}" ${y === sel ? 'selected' : ''}>${mLong(y)}</option>`).join('');
function vStart() {
  return `<header><div class="w"><div class="top"><b>Unser Geldplan</b></div><h1 class="t">Einmal eintragen, danach rechnet die App</h1><p>Lasst leer, was ihr nicht habt. Alles lässt sich später ändern.</p><div class="acts">${btn('demo', 'Erst mit Beispielzahlen ansehen', '', 's')}${window.GeldplanLokal ? btn('restore', 'Kopierte Daten einfügen', '', 's') : ''}</div><div id="katzen"></div></div></header><main class="w"><form class="ob" id="ob" novalidate>
  <h2>Ihr beide</h2><div class="two"><label class="f" for="ob-na">Dein Name<input id="ob-na" autocomplete="off" maxlength="30"></label><label class="f" for="ob-nb">Name deiner Frau<input id="ob-nb" autocomplete="off" maxlength="30"></label></div><div class="q">${q('ia', 'Dein Nettoeinkommen im Monat')}${q('ib', 'Nettoeinkommen deiner Frau')}</div>
  <h2>Fixkosten im Monat</h2><p class="mut" style="margin:-10px 0 0">Jährliches wie die Kfz-Versicherung tragt ihr später unter Kosten ein.</p><div class="q">${OF.map(f => q('f-' + f[0], f[1])).join('')}</div>
  <h2>Was ihr ungefähr sonst ausgebt</h2><div class="q">${OV.map(f => q('v-' + f[0], f[1])).join('')}</div>
  <h2>Eure Ziele</h2>${OG.map(g => `<fieldset><legend>${g[1]}</legend><div class="two"><label class="f mut" for="ob-g-${g[0]}">Kosten<input id="ob-g-${g[0]}" inputmode="decimal" autocomplete="off" placeholder="0 €"></label><label class="f mut" for="ob-b-${g[0]}">Geld gebraucht im<select id="ob-b-${g[0]}">${months(E.add(now(), 1), 120, null, 'so bald wie möglich')}</select></label></div></fieldset>`).join('')}
  <p class="err" id="ob-err" role="alert"></p></form></main><div class="live"><div class="w"><div><small>Ohne Sparen bleiben</small><strong id="ob-live">0 €</strong></div><button type="submit" form="ob" class="btn p" id="ob-go">Plan starten</button></div></div>`;
}
const obIds = () => [...document.querySelectorAll('#ob input,#ob select')];
function obLive() {
  const v = id => E.parse($('ob-' + id).value) || 0;
  $('ob-live').textContent = eur(v('ia') + v('ib') - E.sum(OF, f => v('f-' + f[0])) - E.sum(OV, f => v('v-' + f[0])));
  try { localStorage.setItem('gp-start', JSON.stringify(Object.fromEntries(obIds().map(e => [e.id, e.value])))); } catch {}
}
async function obSave() {
  const err = $('ob-err'), bad = obIds().find(e => e.inputMode === 'decimal' && e.value.trim() && E.parse(e.value) === null);
  if (bad) { err.textContent = 'Bitte einen Betrag wie 49,90 eintragen.'; bad.focus(); return; }
  const v = id => E.parse($('ob-' + id).value) || 0, n = now(), a = $('ob-na').value.trim() || 'Person 1', b = $('ob-nb').value.trim() || 'Person 2', w = [];
  if (!v('ia') && !v('ib')) { err.textContent = 'Tragt mindestens ein Einkommen ein.'; $('ob-ia').focus(); return; }
  if (!db) { err.textContent = 'Keine Verbindung zum Speicher. Eure Eingaben bleiben auf diesem Gerät stehen.'; return; }
  const base = { every: 1, created: n };
  if (v('ia')) w.push(['items', 'start-ia', { ...base, kind: 'income', name: 'Gehalt ' + a, amount: v('ia'), who: 'a' }]);
  if (v('ib')) w.push(['items', 'start-ib', { ...base, kind: 'income', name: 'Gehalt ' + b, amount: v('ib'), who: 'b' }]);
  for (const [k, name, cat] of OF) if (v('f-' + k)) w.push(['items', 'start-' + k, { ...base, kind: 'fixed', name, cat, amount: v('f-' + k), who: 'both' }]);
  for (const [k, name, need] of OV) if (v('v-' + k)) w.push(['items', 'start-' + k, { ...base, kind: 'variable', name, need: !!need, amount: v('v-' + k), who: 'both' }]);
  for (const [k, name, icon] of OG) if (v('g-' + k)) { const by = $('ob-b-' + k).value; w.push(['goals', 'start-' + k, { name, icon, target: v('g-' + k), saved: 0, prio: 2, mode: by ? 'date' : 'asap', ...(by ? { by } : {}), created: today() + k }]); }
  w.push(['settings', 'main', { a, b, buffer: 0, split: 'income', ready: true }]);
  busy = true; $('ob-go').disabled = true; let ok = true;
  for (let i = 0; i < w.length && ok; i++) { $('ob-go').textContent = `Speichert ${i + 1} von ${w.length}`; ok = await put(...w[i]); }
  busy = false;
  if (ok) { try { localStorage.removeItem('gp-start'); } catch {} S.tab = 'monat'; render(); scrollTo(0, 0); }
  else { $('ob-go').disabled = false; $('ob-go').textContent = 'Nochmal versuchen'; }
}

function demoData() {
  const n = now(), c = E.add(n, -3), r = emptyData(), it = (id, kind, name, amount, x = {}) => r.items[id] = { kind, name, amount, every: 1, who: 'both', created: c, ...x };
  r.settings.main = { a: 'Alex', b: 'Mina', buffer: 100, split: 'income', ready: true };
  it('a', 'income', 'Gehalt Alex', 2350, { who: 'a' }); it('b', 'income', 'Gehalt Mina', 1780, { who: 'b' }); it('w', 'income', 'Bonus', 900, { every: 12, due: E.add(n, 4), who: 'a' });
  it('m', 'fixed', 'Miete', 1090, { cat: 'Wohnen', day: 1 }); it('s', 'fixed', 'Strom und Gas', 124, { cat: 'Wohnen', day: 3 }); it('i', 'fixed', 'Internet', 39.99, { cat: 'Wohnen', day: 5 }); it('h', 'fixed', 'Handyvertrag', 34.98, { cat: 'Abo', day: 12 }); it('k', 'fixed', 'Kfz-Versicherung', 540, { cat: 'Versicherung', every: 12, due: E.add(n, 2) }); it('f', 'fixed', 'Fitnessstudio', 29.9, { cat: 'Abo', day: 15, who: 'a' }); it('t', 'fixed', 'Streaming', 17.99, { cat: 'Abo', day: 20 });
  it('e', 'variable', 'Lebensmittel', 480, { need: true }); it('g', 'variable', 'Tanken', 140, { need: true }); it('z', 'variable', 'Freizeit', 260); 
  r.goals.th = { name: 'Thailand', icon: 'reise', target: 4200, saved: 900, prio: 1, mode: 'date', by: E.add(n, 8), created: '1' }; r.goals.au = { name: 'Auto', icon: 'auto', target: 12000, saved: 1500, prio: 2, mode: 'date', by: E.add(n, 14), created: '2' }; r.goals.no = { name: 'Notgroschen', icon: 'notgroschen', target: 6000, saved: 2000, prio: 3, mode: 'asap', created: '3' };
  [['e', 82.4, 'Wocheneinkauf'], ['z', 46, 'Kino und Pizza'], ['g', 61.3, ''], ['e', 23.15, 'Markt']].forEach(([item, amount, note], k) => r.spends['s' + k] = { item, amount, note, date: n + '-01', at: k });
  for (const k of [1, 2, 3]) { r.spends['p' + k] = { item: 'e', amount: 520 + k * 14, note: '', date: E.add(n, -k) + '-15', at: 0 }; r.spends['z' + k] = { item: 'z', amount: 240, note: '', date: E.add(n, -k) + '-16', at: 0 }; }
  r.vals[n + '_m'] = { ym: n, item: 'm', paid: true };
  return r;
}

/* ---------- Eingabeblätter ---------- */
const F = (id, label, html) => `<label class="f" for="${id}">${label}${html}</label>`;
const money = (id, v, big) => `<input id="${id}" class="${big ? 'big' : ''}" inputmode="decimal" autocomplete="off" placeholder="0 €" value="${inp(v)}">`;
const text = (id, v, ph = '') => `<input id="${id}" autocomplete="off" maxlength="60" value="${esc(v)}" placeholder="${ph}">`;
const opts = (o, sel) => Object.entries(o).map(([k, v]) => `<option value="${esc(k)}" ${String(sel) === k ? 'selected' : ''}>${esc(v)}</option>`).join('');
const chips = (name, o, sel, legend) => `<fieldset><legend>${legend}</legend><div class="chips">${o.map(([k, v], i) => `<label><input type="radio" name="${name}" id="${name}-${i}" value="${esc(k)}" ${k === sel ? 'checked' : ''}><span>${esc(v)}</span></label>`).join('')}</div></fieldset>`;
const val = id => $(id)?.value.trim() ?? '', pick = n => document.querySelector(`#sheet input[name=${n}]:checked`)?.value;
const need = (id, msg = 'Bitte einen Betrag eintragen, zum Beispiel 49,90.', zero) => { const v = E.parse(val(id)); if (v === null || (!zero && v <= 0)) throw { id, msg }; return v; };
const opt = (id) => val(id) ? need(id, undefined, true) : 0;
const reqText = (id, msg) => { if (!val(id)) throw { id, msg }; return val(id); };

const SHEETS = {
  add: () => ({ title: 'Was möchtest du eintragen?', body: `<div class="acts" style="display:grid">${btn('spend', 'Ausgabe', '', 'p')}${btn('add-fixed', 'Fixkosten')}${btn('add-variable', 'Flexibles Budget')}${btn('add-income', 'Einnahme')}${btn('add-goal', 'Sparziel')}</div>` }),
  spend(d, a) {
    const s = raw.spends[a.id] || { amount: null, item: '', note: '', date: today() }, isNew = !raw.spends[a.id], t0 = today(), v = d.items.filter(i => i.kind === 'variable' && (E.active(i, s.date.slice(0, 7)) || i.id === s.item));
    return { title: isNew ? 'Ausgabe eintragen' : 'Ausgabe ändern', focus: isNew && 'x-amount', del: !isNew && (() => remove('spends', a.id, 'Ausgabe gelöscht')),
      body: F('x-amount', 'Betrag', money('x-amount', s.amount, true)) + chips('x-item', [...v.map(i => [i.id, i.name]), ['', 'Ungeplant']], isNew ? v[0]?.id ?? '' : v.some(i => i.id === s.item) ? s.item : '', 'Wofür?') + F('x-note', 'Notiz (optional)', text('x-note', s.note)) + F('x-date', 'Datum', `<input type="date" id="x-date" value="${s.date}">`),
      save: () => { const amount = need('x-amount'), date = val('x-date'); return put('spends', a.id || a.nid, { ...s, amount, item: pick('x-item') || null, note: val('x-note'), date: isNew && (date === t0 || !date) ? today() : date || s.date, at: s.at || Date.now() }); } };
  },
  item(d, a) {
    const o = raw.items[a.id], n = now(), i = o || { kind: a.kind, name: '', amount: null, every: 1, who: 'both', cat: 'Wohnen', created: n }, k = i.kind;
    const T = { income: ['Einnahme', 'z. B. Gehalt'], fixed: ['Fixkosten', 'z. B. Miete'], variable: ['Flexibles Budget', 'z. B. Lebensmittel'] }[k];
    return { title: o ? T[0] + ' ändern' : T[0] + ' eintragen', focus: !o && 'x-name', del: o && (() => remove('items', a.id, `${o.name} gelöscht`)),
      body: F('x-name', 'Name', text('x-name', i.name, T[1])) + F('x-amount', k === 'variable' ? 'Budget im Monat' : 'Betrag', money('x-amount', i.amount, true))
        + (k !== 'variable' ? `<div class="two">${F('x-every', 'Wie oft', `<select id="x-every">${opts(EVERY, i.every)}</select>`)}<div id="x-duebox" ${E.every(i) > 1 ? '' : 'hidden'}>${F('x-due', 'Nächstes Mal', `<select id="x-due">${months(n, 12, E.every(i) > 1 ? E.nextDue(i, n) || n : n)}</select>`)}</div></div>` : `<label class="chk"><input type="checkbox" id="x-need" ${i.need ? 'checked' : ''}>Notwendig, wie Lebensmittel oder Tanken</label>`)
        + (k === 'fixed' ? `<div class="two">${F('x-cat', 'Bereich', `<select id="x-cat">${opts(Object.fromEntries(CAT.map(c => [c, c])), i.cat)}</select>`)}${F('x-day', 'Abbuchung am', `<select id="x-day"><option value="">egal</option>${Array.from({ length: 31 }, (_, x) => `<option value="${x + 1}" ${i.day === x + 1 ? 'selected' : ''}>${x + 1}.</option>`).join('')}</select>`)}</div>` : '')
        + chips('x-who', [['both', 'Gemeinsam'], ['a', d.settings.a], ['b', d.settings.b]], i.who, k === 'income' ? 'Wer bekommt es?' : 'Wer zahlt es?')
        + `<div class="two">${F('x-start', 'Gilt ab', `<select id="x-start">${months(n, 60, i.start, o ? 'schon jetzt' : 'sofort')}</select>`)}${F('x-end', 'Zuletzt im', `<select id="x-end">${months(n, 120, i.end, 'unbegrenzt')}</select>`)}</div>` + (o ? '<p class="mut" style="margin:0">Ein neuer Betrag gilt ab diesem Monat. Frühere Monate bleiben, wie sie waren.</p>' : ''),
      wire: () => $('x-every')?.addEventListener('change', e => $('x-duebox').hidden = e.target.value === '1'),
      save: () => {
        const name = reqText('x-name', 'Bitte einen Namen eintragen.'), amount = need('x-amount', undefined, k === 'variable'), ev = k === 'variable' ? 1 : +val('x-every'), start = val('x-start') || undefined, end = val('x-end') || undefined;
        if (start && end && end < start) throw { id: 'x-end', msg: 'Das Ende liegt vor dem Beginn.' };
        const b = { ...i, name, amount, every: ev, who: pick('x-who') || 'both', start, end };
        if (k === 'variable') b.need = $('x-need').checked; else b.due = ev > 1 ? val('x-due') : undefined;
        if (k === 'fixed') { b.cat = val('x-cat'); b.day = +val('x-day') || undefined; }
        if (o && amount !== o.amount && (o.start || o.created || n) < n) b.hist = [...(o.hist || []).filter(h => h.until < E.add(n, -1)), { until: E.add(n, -1), amount: E.base(o, E.add(n, -1)) }];
        return put('items', a.id || a.nid, b);
      } };
  },
  over(d, a) {
    const i = d.items.find(x => x.id === a.id); if (!i) return null;
    const ym = a.ym, id = ym + '_' + i.id, v = raw.vals[id] || {};
    return { title: i.name, focus: null, body: F('x-amount', `Betrag nur im ${mLong(ym)}`, money('x-amount', E.amount(d, i, ym), true)) + `<p class="mut" style="margin:0">Normal sind ${eur(E.base(i, ym))}. Leer lassen setzt den Monat zurück.${E.every(i) > 1 && i.kind === 'fixed' ? ' Die monatliche Rücklage ändert sich dadurch nicht.' : ''}</p><div>${btn('item', 'Dauerhaft ändern', at(i.id), 's')}</div>`,
      save: () => { const x = val('x-amount') ? need('x-amount', undefined, true) : null, b = { ...v, ym, item: i.id }; if (x === null || x === E.base(i, ym)) delete b.amount; else b.amount = x; return put('vals', id, b); } };
  },
  goal(d, a) {
    const o = raw.goals[a.id], n = now(), g = o || { name: '', icon: 'reise', target: null, saved: 0, prio: 2, mode: 'date', by: E.add(n, 12), ...a.pre }, deps = d.deposits.filter(x => x.goal === a.id).sort((x, y) => x.date < y.date ? 1 : -1);
    return { title: o ? 'Ziel ändern' : 'Neues Sparziel', focus: !o && (g.name ? 'x-target' : 'x-name'), del: o && (() => remove('goals', a.id, `${o.name} gelöscht`)),
      body: F('x-name', 'Name', text('x-name', g.name, 'z. B. Thailand')) + chips('x-icon', Object.entries(KIND), g.icon, 'Art') + `<div class="two">${F('x-target', 'Kosten insgesamt', money('x-target', g.target))}${F('x-saved', 'Schon gespart', money('x-saved', g.saved || null))}</div>`
        + chips('x-mode', [['date', 'Bis zu einem Termin'], ['rate', 'Feste Rate'], ['asap', 'So bald wie möglich']], g.mode, 'Wie wollt ihr sparen?')
        + `<div id="x-byb" ${g.mode === 'date' ? '' : 'hidden'}>${F('x-by', 'Geld gebraucht im', `<select id="x-by">${months(E.add(n, 1), 240, g.by || E.add(n, 12))}</select>`)}</div><div id="x-rateb" ${g.mode === 'rate' ? '' : 'hidden'}>${F('x-rate', 'Rate im Monat', money('x-rate', g.rate))}</div>`
        + chips('x-prio', Object.entries(PRIO), String(g.prio || 2), 'Wie wichtig ist es?') + '<p class="st" id="x-prev" role="status" style="margin:0"></p>'
        + (deps.length ? `<h2>Einzahlungen</h2><div class="list">${deps.map(x => `<div class="row"><span class="n">${dayText(x.date)} ${x.date.slice(0, 4)}</span><span class="a">${eur(x.amount)}</span><button type="button" class="ic" data-act="deldep" ${at(x.id)} aria-label="Einzahlung löschen">${svg('x')}</button></div>`).join('')}</div>` : ''),
      read: () => { const mode = pick('x-mode'); const b = { ...g, name: reqText('x-name', 'Bitte einen Namen eintragen.'), icon: pick('x-icon'), target: need('x-target', 'Bitte eintragen, was es kostet.'), saved: opt('x-saved'), mode, prio: +pick('x-prio'), created: g.created || today() + Date.now() }; delete b.by; delete b.rate; if (mode === 'date') b.by = val('x-by'); if (mode === 'rate') b.rate = need('x-rate', 'Bitte die monatliche Rate eintragen.'); return b; },
      wire() { const up = () => { $('x-byb').hidden = pick('x-mode') !== 'date'; $('x-rateb').hidden = pick('x-mode') !== 'rate'; const p = $('x-prev'); try { const b = this.read(), dd = data(), gid = a.id || a.nid; dd.goals = dd.goals.filter(x => x.id !== gid).concat({ ...b, id: gid }); const pl = E.plan(dd, now()), x = pl.goals.find(x => x.id === gid), others = pl.goals.filter(y => y.late && y.id !== gid); p.classList.toggle('bad', !!(x.late || others.length || (!x.done && x.finish === null))); p.textContent = x.done ? 'Das habt ihr schon zusammen.' : (x.finish === null ? 'Mit eurem jetzigen Budget nicht erreichbar.' : x.late ? `Zu knapp: Realistisch ist ${finText(x, now())}.` : `Diesen Monat ${eur0(x.now)}, komplett im ${finText(x, now())}.`) + (others.length ? ` Nicht zu halten: ${others.map(y => y.g.name).join(', ')}.` : ''); } catch { p.textContent = ''; } }; $('sheet').querySelector('form').addEventListener('input', up); up(); },
      save() { return put('goals', a.id || a.nid, this.read()); } };
  },
  deposit(d, a) {
    const x = E.plan(d, now()).goals.find(g => g.id === a.id); if (!x) return null;
    return { title: 'In ' + x.g.name + ' einzahlen', focus: 'x-amount', label: 'Einzahlen', body: F('x-amount', 'Betrag', money('x-amount', a.v != null ? +a.v : x.todo || null, true)) + `<p class="mut" style="margin:0">Haltet hier fest, was ihr wirklich aufs Sparkonto überwiesen habt. Die App selbst bewegt kein Geld. Es fehlen noch ${eur(Math.max(0, x.g.target - x.saved))}.</p>`,
      save: () => put('deposits', a.nid, { goal: a.id, amount: need('x-amount'), date: today() }) };
  },
  restore: () => ({ title: 'Daten einfügen', label: 'Ersetzen und laden', focus: 'x-data', body: F('x-data', 'Kopierter Text', '<input id="x-data" autocomplete="off">') + '<p class="mut" style="margin:0">Achtung: Das ersetzt alles, was auf diesem iPhone im Geldplan steht.</p>',
    save: async () => { if (!window.GeldplanLokal.restore(val('x-data'))) { $('x-err').textContent = 'Das ist kein vollständiger Geldplan-Text. Bitte alles kopieren und nochmal einfügen.'; return false; } location.reload(); return true; } }),
  settings(d) {
    return { title: 'Einstellungen', body: `<div class="two">${F('x-a', 'Person 1', text('x-a', d.settings.a))}${F('x-b', 'Person 2', text('x-b', d.settings.b))}</div>` + F('x-buffer', 'Puffer im Monat', money('x-buffer', d.settings.buffer || null)) + '<p class="mut" style="margin:0">Dieser Betrag bleibt immer frei und wird nie für Ziele verplant.</p>' + `<div>${btn('copy', 'Alle Daten als Text kopieren', '', 's')}${window.GeldplanLokal ? btn('restore', 'Kopierte Daten einfügen', '', 's') : ''}</div>`,
      save: () => put('settings', 'main', { ...raw.settings.main, a: val('x-a') || 'Person 1', b: val('x-b') || 'Person 2', buffer: opt('x-buffer') }) };
  }
};
let cur = null;
function openSheet(type, args = {}, values) {
  args = { nid: newId(), ...args };
  const c = SHEETS[type](data(), args); if (!c) return;
  cur = c; sheet = { type, args };
  const el = $('sheet');
  if ($('toast').parentNode === el) document.body.append($('toast'));
  el.innerHTML = `<form novalidate><div class="sh"><h2 id="sheet-title">${esc(c.title)}</h2><button type="button" class="ic" data-act="close" aria-label="Schließen">${svg('x')}</button></div>${c.body}<p class="err" id="x-err" role="alert"></p>${c.save ? `<button class="btn p" id="x-save">${c.label || 'Speichern'}</button>` : ''}${c.del ? btn('del', 'Löschen') : ''}</form>`;
  if (values) for (const [id, v] of Object.entries(values)) { const e = $(id); if (e) typeof v === 'boolean' ? e.checked = v : e.value = v; }
  c.wire?.(); if (values) $('x-every')?.dispatchEvent(new Event('change'));
  if (!el.open) el.showModal(); el.scrollTop = 0;
  if (c.focus) $(c.focus)?.focus(); else el.querySelector('h2').scrollIntoView?.({ block: 'nearest' });
}
function closeSheet() { const el = $('sheet'); if (el.open) el.close(); }
$('sheet').addEventListener('close', () => { document.body.append($('toast')); sheet = cur = null; render(); });
$('sheet').addEventListener('click', e => { if (e.target === $('sheet')) closeSheet(); });
$('sheet').addEventListener('submit', async e => {
  e.preventDefault(); const c = cur, b = $('x-save'); if (!c?.save || b.disabled) return;
  $('x-err').textContent = ''; let p;
  try { p = c.save(); } catch (x) { if (!x.msg) throw x; $('x-err').textContent = x.msg; $(x.id)?.focus(); return; }
  b.disabled = true; const ok = await p; if (cur !== c) return;
  if (ok) closeSheet(); else b.disabled = false;
});

/* ---------- Bedienung ---------- */
const go = t => { closeSheet(); if (S.tab !== t) Cats.tab(); S.tab = t; render(); scrollTo(0, 0); };
const ACT = {
  prev() { S.ym = E.add(S.ym || now(), -1); render(); }, next() { S.ym = E.add(S.ym || now(), 1); render(); }, heute() { S.ym = null; render(); },
  tab: b => go(b.dataset.v), 'go-kosten': () => go('kosten'), 'go-ziele': () => go('ziele'), close: closeSheet,
  add: () => openSheet('add'), restore: () => openSheet('restore'), settings: () => openSheet('settings'),
  spend: b => openSheet('spend', { id: b.dataset.id }), item: b => openSheet('item', { id: b.dataset.id }), goal: b => openSheet('goal', { id: b.dataset.id }),
  over: b => openSheet('over', { id: b.dataset.id, ym: S.ym || now() }), deposit: b => openSheet('deposit', { id: b.dataset.id, v: b.dataset.v }),
  'add-income': () => openSheet('item', { kind: 'income' }), 'add-fixed': () => openSheet('item', { kind: 'fixed' }), 'add-variable': () => openSheet('item', { kind: 'variable' }),
  'add-goal': () => openSheet('goal'), 'add-thai': () => openSheet('goal', { pre: { name: 'Thailand', icon: 'reise' } }), 'add-auto': () => openSheet('goal', { pre: { name: 'Auto', icon: 'auto' } }),
  'add-not': b => openSheet('goal', { pre: { name: 'Notgroschen', icon: 'notgroschen', target: +b.dataset.v, mode: 'asap', prio: 1 } }),
  del: () => { const f = cur?.del; closeSheet(); f?.(); },
  async deldep(b) { const s = { ...sheet }; const id = b.dataset.id, old = raw.deposits[id]; if (await put('deposits', id, null)) { b.closest('.row').remove(); toast('Einzahlung gelöscht', () => { put('deposits', id, old); closeSheet(); }); } },
  paid(b) { const ym = S.ym || now(), id = ym + '_' + b.dataset.id, v = raw.vals[id] || {}; put('vals', id, { ...v, ym, item: b.dataset.id, paid: !v.paid }); },
  split() { put('settings', 'main', { ...raw.settings.main, split: data().settings.split === 'half' ? 'income' : 'half' }); },
  async move(b) { const old = raw.goals[b.dataset.id], g = { ...old, mode: 'date', by: b.dataset.v }; delete g.rate; if (await put('goals', b.dataset.id, g)) toast('Termin verschoben', () => put('goals', b.dataset.id, old)); },
  async setbudget(b) { const i = raw.items[b.dataset.id], n = now(), p = E.add(n, -1), x = { ...i, amount: +b.dataset.v }; if ((i.start || i.created || n) < n) x.hist = [...(i.hist || []).filter(h => h.until < p), { until: p, amount: E.base(i, p) }]; if (await put('items', b.dataset.id, x)) toast('Budget angepasst', () => put('items', b.dataset.id, i)); },
  copy: async () => { try { await navigator.clipboard.writeText(JSON.stringify(raw, null, 1)); toast('Kopiert. Füge den Text zum Beispiel in eine Notiz ein.'); } catch { toast('Kopieren wurde vom Browser abgelehnt.'); } },
  demo() { demo = true; raw = demoData(); S = { tab: 'monat', ym: null, sim: 0 }; render(); scrollTo(0, 0); },
  async undemo() { demo = false; closeSheet(); raw = emptyData(); S = { tab: 'monat', ym: null, sim: 0 }; obShown = false; if (db) { try { for (const c of COLLS) { const s = await db.collection(c).get(); raw[c] = Object.fromEntries(s.docs.map(x => [x.id, x.data()])); } } catch { status = 'lost'; } } render(); scrollTo(0, 0); }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) ACT[b.dataset.act]?.(b); });
document.addEventListener('input', e => { if (e.target.id === 'sim') { S.sim = +e.target.value; $('simout').innerHTML = simOut(data()); } else if (e.target.closest('#ob')) obLive(); });
document.addEventListener('submit', e => { if (e.target.id === 'ob') { e.preventDefault(); if (!busy) obSave(); } });

let last = '', dragging = false;
document.addEventListener('pointerdown', e => dragging = e.target.id === 'sim');
for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, () => { if (dragging) { dragging = false; render(); } });
function render() {
  if (busy || dragging) return;
  const N = { offline: 'Keine Verbindung zum Speicher. Die Anzeige kann veraltet sein.', lost: 'Verbindung zum Speicher verloren. Bitte die Seite neu öffnen.', none: 'Speichern geht hier nicht. Öffne die App angemeldet bei Claude.' };
  const note = demo ? '<div class="w"><span>Beispielzahlen, nichts wird gespeichert</span><button type="button" data-act="undemo">Beenden</button></div>' : status ? `<div class="w"><span>${N[status]}</span></div>` : '';
  if ($('note').innerHTML !== note) $('note').innerHTML = note;
  const has = !!raw.settings.main?.ready;
  if (!has && !loaded() && status !== 'none') return;
  if (!has) {
    if (obShown) return; obShown = true; last = ''; $('app').innerHTML = vStart(); Cats.mount($('katzen'));
    let s = hot?.ob; if (!s) try { s = JSON.parse(localStorage.getItem('gp-start')); } catch {}
    for (const [id, v] of Object.entries(s || {})) if ($(id)) $(id).value = v;
    obLive(); return;
  }
  obShown = false;
  const d = data(), T = { monat: vMonat, kosten: vKosten, ziele: vZiele, tipps: vTipps }, tb = (k, l) => `<button type="button" data-act="tab" data-v="${k}" ${S.tab === k ? 'aria-current="page"' : ''}>${svg(k)}${l}</button>`;
  const h = T[S.tab](d) + `<nav aria-label="Bereiche"><div class="w">${tb('monat', 'Monat')}${tb('kosten', 'Kosten')}<button type="button" class="plus" data-act="add" aria-label="Eintragen">${svg('plus')}</button>${tb('ziele', 'Ziele')}${tb('tipps', 'Tipps')}</div></nav>`;
  if (h === last) return; last = h;
  const f = document.activeElement, key = f?.dataset?.act && !f.closest('dialog') ? `[data-act="${f.dataset.act}"]` + (f.dataset.id ? `[data-id="${CSS.escape(f.dataset.id)}"]` : '') + (f.dataset.v ? `[data-v="${CSS.escape(f.dataset.v)}"]` : '') : f?.id === 'sim' ? '#sim' : null;
  $('app').innerHTML = h; Cats.mount($('katzen')); if (key) $('app').querySelector(key)?.focus({ preventScroll: true });
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });

let hot = null;
function start(h) {
  hot = h || {}; if (hot.S) S = hot.S; if (hot.demo) { demo = true; raw = hot.demo; }
  render(); connect();
  if (hot.sheet) { let k = 0; const iv = setInterval(() => { if (raw.settings.main?.ready) { clearInterval(iv); try { openSheet(hot.sheet.type, hot.sheet.args, hot.sheet.values); } catch {} } else if (++k > 40) clearInterval(iv); }, 250); }
}
window.claude?.hot?.snapshot?.(() => ({ S, demo: demo ? raw : null, ob: $('ob') ? Object.fromEntries(obIds().map(e => [e.id, e.value])) : null,
  sheet: sheet ? { ...sheet, values: Object.fromEntries([...$('sheet').querySelectorAll('input,select')].map(e => [e.id, /radio|checkbox/.test(e.type) ? e.checked : e.value])) } : null }));
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
