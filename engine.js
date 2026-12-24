// Rechenkern: reine Funktionen, keine Oberfläche. Monate sind Texte wie "2027-07", Beträge Euro.
const Engine = (() => {
  const EPS = 0.005;
  const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100;
  const idx = ym => { const [y, m] = ym.split('-').map(Number); return y * 12 + m - 1; };
  const ymOf = i => Math.floor(i / 12) + '-' + String(i % 12 + 1).padStart(2, '0');
  const add = (ym, n) => ymOf(idx(ym) + n);
  const diff = (a, b) => idx(a) - idx(b);
  const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);

  // "1.234,56", "1234.5", "1.200", "49,90 €" -> Zahl; ungültig -> null
  function parse(t) {
    let s = String(t ?? '').replace(/[\s€'\u00a0]/g, '');
    if (!s) return null;
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    return /^\d+(\.\d*)?$|^\.\d+$/.test(s) ? r2(Number(s)) : null;
  }

  const every = i => Number(i.every) || 1;
  const active = (i, ym) => ym >= (i.start || i.created || '0') && (!i.end || ym <= i.end);
  const due = (i, ym) => active(i, ym) && (every(i) === 1 || (((diff(ym, i.due || ym) % every(i)) + every(i)) % every(i)) === 0);
  // Preisänderungen gelten ab dem Monat der Änderung; ältere Monate behalten den alten Betrag.
  function base(i, ym) {
    const h = (i.hist || []).filter(x => ym <= x.until).sort((a, b) => a.until < b.until ? -1 : 1)[0];
    return Number(h ? h.amount : i.amount) || 0;
  }
  const valOf = (d, ym, id) => d.vals[ym + '_' + id] || {};
  function amount(d, i, ym) { const v = valOf(d, ym, i.id).amount; return v == null ? base(i, ym) : v; }
  const spentIn = (d, ym, id) => sum(d.spends.filter(s => s.date.slice(0, 7) === ym && s.item === id), s => s.amount);

  function month(d, ym, now) {
    const on = k => d.items.filter(i => i.kind === k && active(i, ym));
    const inc = on('income'), fix = on('fixed'), vr = on('variable');
    const regular = sum(inc.filter(i => every(i) === 1), i => amount(d, i, ym));
    const special = sum(inc.filter(i => every(i) > 1 && due(i, ym)), i => amount(d, i, ym));
    const monthlyFix = sum(fix.filter(i => every(i) === 1), i => amount(d, i, ym));
    const reserve = sum(fix.filter(i => every(i) > 1), i => base(i, ym) / every(i));
    const ids = new Set(vr.map(i => i.id));
    const ms = d.spends.filter(s => s.date.slice(0, 7) === ym);
    const budgets = vr.map(i => {
      const budget = amount(d, i, ym), spent = spentIn(d, ym, i.id);
      return { item: i, budget, spent, counts: ym < now && ms.length ? spent : Math.max(budget, spent) };
    });
    const unplanned = sum(ms.filter(s => !ids.has(s.item)), s => s.amount);
    const variable = sum(budgets, b => b.counts) + unplanned;
    const fixed = monthlyFix + reserve;
    const bills = fix.filter(i => due(i, ym)).map(i => ({ item: i, amount: amount(d, i, ym), paid: !!valOf(d, ym, i.id).paid }));
    return { inc, regular, special, income: regular + special, monthlyFix, reserve, fixed, budgets, unplanned, variable, bills,
      open: sum(bills.filter(b => !b.paid), b => b.amount) };
  }
  // Was in einem Monat zum Sparen da ist. Sondereinnahmen zählen bewusst nicht mit.
  function capacity(d, ym, now) {
    const m = month(d, ym, now);
    return m.regular - m.fixed - m.variable - (d.settings.buffer || 0);
  }

  function goalState(d, g, now) {
    const deps = d.deposits.filter(x => x.goal === g.id);
    const before = (g.saved || 0) + sum(deps.filter(x => x.date.slice(0, 7) < now), x => x.amount);
    const cur = sum(deps.filter(x => x.date.slice(0, 7) >= now), x => x.amount);
    return { saved: before + cur, before, cur, rem: Math.max(0, g.target - before), done: before + cur >= g.target - EPS };
  }

  /* Sparfahrplan für alle Ziele gleichzeitig.
     1. Nach Priorität wird geprüft, welche Termine zusammen haltbar sind: für jeden Termin muss die
        Summe aller bis dahin nötigen Beträge in das bis dahin verfügbare Geld passen.
     2. Haltbare Ziele bekommen gleichmäßige Raten, mehr nur, wenn sonst ein späterer Termin reißt.
     3. Der Rest geht an Ziele ohne Termin und an nicht haltbare Ziele, höchste Priorität zuerst. */
  function plan(d, now, extra = 0) {
    const H = 600, cache = [];
    const C = t => cache[t] ??= Math.max(0, capacity(d, add(now, t), now) + extra);
    const cum = [0]; const F = m => { while (cum.length <= m) cum.push(cum[cum.length - 1] + C(cum.length - 1)); return cum[m]; };
    const gs = d.goals.map(g => {
      const s = goalState(d, g, now);
      let m = null;
      if (g.mode === 'date') m = Math.max(1, diff(g.by, now));
      if (g.mode === 'rate' && g.rate > 0) m = Math.max(1, Math.ceil(s.rem / g.rate - 1e-9));
      if (m !== null) m = Math.min(m, H);
      return { g, id: g.id, ...s, left: s.rem, m, prio: g.prio || 2, finish: s.done ? -1 : null, pays: [], ok: false };
    });
    const open = gs.filter(x => !x.done);
    const byDue = (a, b) => a.m - b.m || a.prio - b.prio || (a.id < b.id ? -1 : 1);
    const fits = set => { let r = 0; return [...set].sort(byDue).every(x => (r += x.rem) <= F(x.m) + EPS); };
    let sure = [];
    for (const x of open.filter(x => x.m !== null).sort((a, b) => a.prio - b.prio || byDue(a, b)))
      if (fits([...sure, x])) { sure.push(x); x.ok = true; }
    sure.sort(byDue);
    const flex = open.filter(x => !x.ok);
    const total = [];
    for (let t = 0; t < H && open.some(x => x.left > EPS); t++) {
      let left = C(t), R = 0, given = 0;
      for (const x of sure) {
        if (x.left <= EPS) continue;
        R += x.left;
        const even = x.g.mode === 'rate' ? x.g.rate : x.left / Math.max(1, x.m - t);
        const need = R - (F(x.m) - F(t + 1)) - given;
        const p = Math.min(x.left, left, Math.max(even, need));
        x.pays[t] = p; left -= p; given += p;
      }
      for (const pr of [1, 2, 3]) {
        let grp = flex.filter(x => x.prio === pr && x.left > EPS);
        const w = new Map(grp.map(x => [x, x.left / (x.m === null ? 12 : Math.max(1, x.m - t))]));
        while (left > EPS && grp.length) {
          const W = sum(grp, x => w.get(x)), pot = left; 
          for (const x of grp) { const p = Math.min(x.left - (x.pays[t] || 0), pot * w.get(x) / W); x.pays[t] = (x.pays[t] || 0) + p; left -= p; }
          grp = grp.filter(x => x.left - x.pays[t] > EPS);
        }
      }
      total[t] = 0;
      for (const x of open) {
        const p = x.pays[t] || 0; total[t] += p;
        if (x.left > EPS) { x.left -= t === 0 ? Math.max(p, x.cur) : p; if (x.left <= EPS) { x.left = 0; x.finish = t; } }
      }
    }
    for (const x of gs) {
      x.now = x.pays[0] || 0;
      x.todo = x.done ? 0 : Math.max(0, r2(x.now - x.cur));
      x.even = x.m === null ? null : x.rem / x.m;
      x.late = !x.done && x.m !== null && !x.ok && !(x.finish !== null && x.finish < x.m);
      x.byDeadline = x.m === null ? null : x.before + sum(x.pays.slice(0, x.m), p => p || 0);
    }
    return { goals: gs, total, free0: C(0) - (total[0] || 0), cap: C };
  }

  // Kleinster zusätzlicher Monatsbetrag, mit dem alle Termine klappen
  function missing(d, now) {
    const all = x => plan(d, now, x).goals.every(g => g.done || g.m === null || g.ok);
    if (all(0)) return 0;
    let lo = 0, hi = 100; while (!all(hi) && hi < 1e7) hi *= 2;
    for (let i = 0; i < 40 && hi - lo > 0.5; i++) { const mid = (lo + hi) / 2; all(mid) ? hi = mid : lo = mid; }
    return Math.ceil(hi);
  }

  // Wer zahlt was: gemeinsame Posten nach Einkommen oder halb/halb
  function split(d, ym, now, saving) {
    const m = month(d, ym, now), who = (list, f) => ({
      a: sum(list.filter(x => x.w === 'a'), f), b: sum(list.filter(x => x.w === 'b'), f), both: sum(list.filter(x => x.w !== 'a' && x.w !== 'b'), f) });
    const inc = who(m.inc.filter(i => every(i) === 1).map(i => ({ w: i.who, v: amount(d, i, ym) })), x => x.v);
    const A = inc.a + inc.both / 2, B = inc.b + inc.both / 2;
    const fix = d.items.filter(i => i.kind === 'fixed' && active(i, ym)).map(i => ({ w: i.who, v: every(i) === 1 ? amount(d, i, ym) : base(i, ym) / every(i) }));
    const cost = who([...fix, ...m.budgets.map(b => ({ w: b.item.who, v: b.counts })), { w: 'both', v: m.unplanned + saving }], x => x.v);
    const q = d.settings.split === 'half' || A + B <= 0 ? .5 : A / (A + B);
    return { q, common: cost.both, a: { income: A, own: cost.a, share: cost.both * q, left: A - cost.a - cost.both * q },
      b: { income: B, own: cost.b, share: cost.both * (1 - q), left: B - cost.b - cost.both * (1 - q) } };
  }

  function nextDue(i, now) { for (let k = 0; k < 24; k++) if (due(i, add(now, k))) return add(now, k); return null; }
  return { r2, idx, add, diff, sum, parse, every, active, due, base, amount, spentIn, month, capacity, goalState, plan, missing, split, nextDue };
})();
if (typeof module !== 'undefined') module.exports = Engine;
