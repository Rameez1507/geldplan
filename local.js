// Speicher auf dem Gerät: gleiche Schnittstelle wie der Online-Speicher, aber alles bleibt in diesem Browser.
{
  const KEY = 'geldplan-daten', COLLS = ['items', 'goals', 'spends', 'deposits', 'vals', 'settings'], subs = {};
  const read = () => { const t = localStorage.getItem(KEY); return t ? JSON.parse(t) : {}; };
  let D = {}, broken = false;
  try { D = read(); } catch { broken = true; } // beschädigte Daten nie überschreiben
  const snap = c => ({ metadata: { fromCache: false }, docs: Object.entries(D[c] || {}).map(([id, v]) => ({ id, data: () => v })) });
  const save = (c, id, v) => {
    if (broken) throw { code: 'broken' };
    const n = { ...read() }; n[c] = { ...n[c] }; v ? n[c][id] = JSON.parse(JSON.stringify(v)) : delete n[c][id];
    try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { throw { code: 'quota_exceeded' }; }
    D = n; subs[c]?.(snap(c));
  };
  const db = { collection: c => ({ onSnapshot(f, err) { subs[c] = f; setTimeout(() => broken ? err() : f(snap(c))); }, get: async () => snap(c) }),
    doc: p => { const [c, id] = p.split('/'); return { set: async v => save(c, id, v), delete: async () => save(c, id, null) }; } };
  addEventListener('storage', e => { if (e.key === KEY) { try { D = read(); COLLS.forEach(c => subs[c]?.(snap(c))); } catch {} } });
  window.claude = { use: async n => n === 'db' ? db : null };
  window.GeldplanLokal = { restore(text) {
    let o; try { o = JSON.parse(text); } catch { return false; }
    const obj = x => x && typeof x === 'object' && !Array.isArray(x);
    if (!obj(o) || !o.settings?.main?.ready || !COLLS.every(c => obj(o[c] ?? {}) && Object.values(o[c] ?? {}).every(obj))) return false;
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(COLLS.map(c => [c, o[c] ?? {}])))); return true;
  }, reset() { localStorage.removeItem(KEY); } };
  navigator.storage?.persist?.().catch(() => {});
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
