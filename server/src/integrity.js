// Integrity: how honoured, respectful and kind a player is, 0 to 100, for everybody to see on the profile.
// Everybody starts in the middle. Good deeds lift it slowly (each kind counts only a few times a day), bad deeds pull it
// down at once. Some deeds the server sees itself (work, the police, the billion); the rest the game tells, and only the
// kinds in TELL are believed.
import { dayKey } from './banker.js';
export const INTEG = { start: 50, gap: 8e3, slow: { fight: 6e4 },   // (one fight counts once a minute)
 
  // kind: [points, how often a day it counts (0: always), the words]
  deeds: {
    work: [.5, 4, 'You did honest work'], pray: [1, 1, 'You took time to pray'], gift: [1, 2, 'You gave somebody money'], help: [1, 3, 'You helped somebody'], nobribe: [1, 4, 'You refused a bribe'], free: [.5, 1, 'A whole day without trouble'],
    back: [30, 0, 'You gave the government its money back'], debt: [5, 0, 'You paid what you owe'],
    fight: [-1, 0, 'You beat somebody'], ko: [-2, 0, 'You knocked somebody out'], rob: [-4, 0, 'You robbed somebody'], steal: [-3, 0, 'You took a car that is not yours'], kill: [-5, 0, 'You killed somebody'], kid: [-10, 0, 'You kidnapped somebody'],
    drugs: [-2, 0, 'You sold illegal things'], bribe: [-4, 0, 'You took a bribe'], settle: [-2, 0, 'You paid the police to let you go'], jail: [-5, 0, 'You were arrested'], yahoo: [-15, 0, 'You joined the yahoo boys'], keep: [-20, 0, 'You kept government money'], caught: [-40, 0, 'EFCC caught you with government money'] } };
export const TELL = new Set(['pray', 'help', 'nobribe', 'fight', 'rob', 'steal', 'kill', 'kid', 'drugs', 'settle', 'jail']);

export function createIntegrity({ db, now = () => Date.now(), log = () => {}, ctx }) {
  const raw = db.raw; raw.exec('CREATE TABLE IF NOT EXISTS integrity(uid INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, v REAL NOT NULL, data TEXT NOT NULL);');
  const S = { get: raw.prepare('SELECT v, data FROM integrity WHERE uid=?'), put: raw.prepare('INSERT INTO integrity(uid,v,data) VALUES(?,?,?) ON CONFLICT(uid) DO UPDATE SET v=excluded.v, data=excluded.data') };
  const recOf = uid => { const r = S.get.get(uid); let d = {}; try { d = r ? JSON.parse(r.data) : {}; } catch (e) { d = {}; } return { v: r && Number.isFinite(r.v) ? r.v : INTEG.start, day: '', c: {}, l: [], ...d }; };
  const of = uid => Math.round(recOf(uid).v);
  const me = C => { const d = recOf(C.user.id); ctx.send(C, { t: 'igme', v: Math.round(d.v), l: d.l }); };
  // one deed of a player (at home too). Gives back how much it moved
  function add(uid, k) {
    const D = Object.hasOwn(INTEG.deeds, k) ? INTEG.deeds[k] : null; if (!D) return 0; const [n, most, why] = D, d = recOf(uid), T = dayKey(now()), t = now();
    if (d.day !== T) { d.day = T; d.c = {}; } if (most && (d.c[k] | 0) >= most) return 0; if (most) d.c[k] = (d.c[k] | 0) + 1;
    const was = d.v, v = Math.max(0, Math.min(100, Math.round((was + n) * 10) / 10)), by = Math.round((v - was) * 10) / 10;
    const last = d.l[0]; if (last && last.k === k && t - last.t < 36e5) { last.n = Math.round((last.n + n) * 10) / 10; last.t = t; } else d.l.unshift({ k, n, t, m: why });
    d.l = d.l.slice(0, 8); S.put.run(uid, v, JSON.stringify({ day: d.day, c: d.c, l: d.l }));
    const C = ctx.online.get(uid); if (C && C.user) { ctx.send(C, { t: 'igd', k, d: by, v: Math.round(v), m: why }); me(C); } if (Math.abs(n) >= 10) log('integrity', uid, k, v); return by; }
  function handle(C, m) {
    if (m.a === 'me') return me(C);
    if (m.a === 'did' && TELL.has(m.k)) { const t = now(), L = C.igT || (C.igT = {}); if (L[m.k] && t - L[m.k] < (INTEG.slow[m.k] || INTEG.gap)) return; L[m.k] = t; add(C.user.id, m.k); return; }
    if (m.a === 'of' && typeof m.n === 'string' && m.n.length < 41) { const u = ctx.user(m.n); if (u) ctx.send(C, { t: 'igof', n: u.name, v: of(u.id) }); } }
  return { add, of, handle, hello: me, recOf };
}
