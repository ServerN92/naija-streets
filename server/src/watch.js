// What happens to the players, for the owner's page: who came and went, who was arrested and what it cost them, who was wanted,
// and every change of their money with its reason. Kept for 90 days. The owner's page reads it (admin.js); players never see it.
// An arrest by the street police happens on the player's phone, so the phone reports it; the money that left is counted by the server.
import { Bucket } from './auth.js';

export const WT = { keep: 90, drop: 120e3, page: 50, fine: 15e3, same: 25e3, star: 60e3, moves: 60000 };
const LAGOS = 36e5, dayStart = t => Math.floor((t + LAGOS) / 864e5) * 864e5 - LAGOS;   // midnight in Lagos (one hour before London's clock, all year)
const DAY = 864e5, POLICE = ['jail', 'arrest', 'settle'];
const MORE = { police: [...POLICE, 'star', 'crime', 'free', 'cuff', 'settleget'], visits: ['in', 'out'], hurt: ['down', 'died'] };
// words that come from a phone: short, one line, no signs that mean something in a page
export const cleanWhy = (s, n = 60) => (typeof s === 'string' ? s.normalize('NFC').replace(/[^\p{L}\p{N} ·.,:()+\-/&'₦%!?]/gu, '').replace(/ {2,}/g, ' ').trim().slice(0, n) : '');

export function watchTables(raw) {
  raw.exec(`CREATE TABLE IF NOT EXISTS ev(id INTEGER PRIMARY KEY, uid INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, t INTEGER NOT NULL, k TEXT NOT NULL, m TEXT, n INTEGER NOT NULL DEFAULT 0, s INTEGER NOT NULL DEFAULT 0, x INTEGER, z INTEGER, back INTEGER);
    CREATE INDEX IF NOT EXISTS ev_uid ON ev(uid, t); CREATE INDEX IF NOT EXISTS ev_k ON ev(k, t); CREATE INDEX IF NOT EXISTS ev_t ON ev(t);`);
  if (!raw.prepare('PRAGMA table_info(ledger)').all().some(c => c.name === 'w')) raw.exec('ALTER TABLE ledger ADD COLUMN w TEXT');   // w: the reason in words
}

export function createWatch({ db, online, stars = () => 0, duty = () => false, now = () => Date.now() }) {
  const raw = db.raw; watchTables(raw);
  const made = new Map(), q = s => { let p = made.get(s); if (!p) made.set(s, p = raw.prepare(s)); return p; };
  // where in the city: inside a building the numbers are the room's own, so the door they went in by counts (or the place in the room's name)
  const spot = C => { const P = C && C.p; if (!P || !P.has) return [null, null]; if (!P.in) return [Math.round(P.x), Math.round(P.z)];
    if (P.ox != null) return [Math.round(P.ox), Math.round(P.oz)]; const m = /:(-?\d{1,5}):(-?\d{1,5})/.exec(P.in); return m ? [+m[1], +m[2]] : [null, null]; };
  // n: naira · s: stars or minutes
  function add(uid, k, m = '', n = 0, s = 0, C = online.get(uid)) {
    const [x, z] = spot(C); return Number(q('INSERT INTO ev(uid,t,k,m,n,s,x,z) VALUES(?,?,?,?,?,?,?,?)').run(uid, now(), k, m || null, Math.round(n) || 0, s | 0, x, z).lastInsertRowid);
  }
  const mine = C => C.watch || (C.watch = { t0: now(), lim: new Bucket(6, .1), fine: 0, fineT: 0, arr: 0, arrT: 0, star: 0, starT: 0, sum: new Map() });
  const gone = new Map();   // account -> the visit that just ended: a line that drops and comes back is one visit, not two
  function hello(C) {
    C.watch = null; const w = mine(C), g = gone.get(C.user.id); gone.delete(C.user.id);
    if (g && now() - g.t < WT.drop) { w.t0 = g.t0; q('DELETE FROM ev WHERE id=?').run(g.id); } else add(C.user.id, 'in', '', 0, 0, null);
  }
  function bye(C) { const w = mine(C), t = now(); gone.set(C.user.id, { t, t0: w.t0, id: add(C.user.id, 'out', '', C.cash, Math.round((t - w.t0) / 6e4), C) }); }

  // ---- money: each reason gets its own line; what has no reason stays one line, as before
  function paid(C, why, d, held = 0) {
    why = cleanWhy(why); if (!why || (!d && !held)) return; const w = mine(C);
    if (d < 0 && /^Police fine/.test(why)) { w.fine = (now() - w.fineT < WT.fine ? w.fine : 0) - d; w.fineT = now(); }
    if (!w.sum.has(why) && w.sum.size >= 12) return;
    const r = w.sum.get(why) || [0, 0]; r[0] += d; r[1] += held; w.sum.set(why, r);
  }
  function flush(C, t) {   // writes the lines of one player's last seconds; C.dsum and C.held are the whole of it
    const L = [...mine(C).sum], log = q("INSERT INTO ledger(uid,t,d,held,bal,k,w) VALUES(?,?,?,?,?,'play',?)"); C.watch.sum.clear();
    const d = L.reduce((a, [, r]) => a + r[0] + r[1], 0), h = L.reduce((a, [, r]) => a + r[1], 0);
    if (C.dsum - d || C.held - h || !L.length) L.unshift([null, [C.dsum - d - (C.held - h), C.held - h]]);
    let bal = C.cash - L.reduce((a, [, r]) => a + r[0], 0);
    for (const [w, [real, held]] of L) { bal += real; log.run(C.user.id, t, real + held, held, bal, w); }
  }

  // ---- what the phone tells: caught by the street police, out of the cell, dead
  function handle(C, m) {
    const w = mine(C), t = now(); if (!w.lim.take()) return; const s = Number.isInteger(m.s) ? Math.max(0, Math.min(5, m.s)) : 0;
    if (m.a === 'jail') {
      const n = t - w.fineT < WT.fine ? w.fine : 0; w.fine = 0; w.fineT = 0;
      if (w.arr && t - w.arrT < WT.same) { q('UPDATE ev SET n = n + ? WHERE id=?').run(n, w.arr); w.arr = 0; }   // the officer was a player: one arrest, not two
      else add(C.user.id, 'jail', cleanWhy(m.m, 90), n, s, C);
    } else if (m.a === 'free') add(C.user.id, 'free', '', 0, 0, C);
    else if (m.a === 'died') add(C.user.id, 'died', cleanWhy(m.m, 40), 0, 0, C);
  }
  function arrested(D, by, s) { const w = mine(D); w.arr = add(D.user.id, 'arrest', by, 0, s, D); w.arrT = now(); }
  function wanted(C, n) { const w = mine(C), t = now(); if (n > w.star && t - w.starT > WT.star) { w.starT = t; add(C.user.id, 'star', '', 0, n, C); } w.star = n; }

  // ---- what the owner's page asks
  const marks = L => L.map(() => '?').join();
  // one player's story: events, money and the owner's own actions in one list, newest first
  function story(uid, kind, before) {
    const t = Number.isSafeInteger(+before) && +before > 0 ? +before : now() + 1, N = WT.page, out = [];
    const ks = MORE[kind], all = !ks && kind !== 'money';
    if (ks || all) for (const e of q(`SELECT id, t, k, m, n, s, x, z, back FROM ev WHERE uid=? AND t<?${ks ? ` AND k IN (${marks(ks)})` : ''} ORDER BY t DESC, id DESC LIMIT ${N + 40}`).all(uid, t, ...(ks || []))) out.push({ ...e, e: 1 });
    if (all || kind === 'money') for (const l of q(`SELECT id, t, d - held d, held, bal, k, w FROM ledger WHERE uid=? AND t<? ORDER BY t DESC, id DESC LIMIT ${N + 40}`).all(uid, t)) out.push({ ...l, l: 1 });
    if (all) for (const a of q(`SELECT id, t, a, detail FROM admin_log WHERE uid=? AND t<? ORDER BY id DESC LIMIT ${N + 40}`).all(uid, t)) out.push({ ...a, o: 1 });
    out.sort((a, b) => b.t - a.t || (b.id - a.id));
    let L = out.slice(0, N); const more = out.length > N;
    if (more) { const last = L[N - 1].t; L = L.concat(out.slice(N).filter(x => x.t === last)); }   // (the same moment is never cut in two)
    return { rows: L, next: more ? L[L.length - 1].t : 0 };
  }
  // the last 30 days of one player in four numbers
  function sums(uid) {
    const t = now() - 30 * DAY, r = q(`SELECT COUNT(*) n, COALESCE(SUM(n),0) took, MAX(t) last FROM ev WHERE uid=? AND t>=? AND k IN (${marks(POLICE)})`).get(uid, t, ...POLICE);
    const v = q("SELECT COUNT(*) n, COALESCE(SUM(s),0) m FROM ev WHERE uid=? AND t>=? AND k='out'").get(uid, t);
    return { arrests: r.n, took: r.took, last: r.last, visits: v.n, mins: v.m };
  }
  // time played, from the visits ('out' holds the minutes) and the visit going on now. A day is a day in Lagos; a visit over midnight counts in both
  const since0 = () => q("SELECT MIN(t) t FROM ev WHERE k IN ('in', 'out')").get().t || 0;
  function played(uid) {
    const t = now(), from = dayStart(t) - 29 * DAY, ms = Array(30).fill(0), C = online.get(uid);
    const V = q("SELECT t - s * 60000 a, t b FROM ev WHERE uid=? AND k='out' AND t>=?").all(uid, from); if (C && C.user) V.push({ a: mine(C).t0, b: t });
    for (const v of V) for (let i = Math.max(0, Math.floor((v.a - from) / DAY)); i < 30 && from + i * DAY < v.b; i++) ms[i] += Math.max(0, Math.min(v.b, from + (i + 1) * DAY) - Math.max(v.a, from + i * DAY));
    const sum = n => Math.round(ms.slice(-n).reduce((a, x) => a + x, 0) / 6e4);
    return { day: sum(1), week: sum(7), month: sum(30), days: ms.map(x => Math.round(x / 6e4)), from, first: since0() };
  }
  // who played the most today, in 7 days and in 30 days; counted again every 20 s
  let top = null, topT = -1e9;
  function active() {
    const t = now(); if (top && t - topT < 20e3) return top; topT = t; const d0 = dayStart(t), out = { first: since0() };
    for (const [k, n] of [['day', 1], ['week', 7], ['month', 30]]) {
      const from = d0 - (n - 1) * DAY, M = new Map();
      for (const r of q("SELECT e.uid id, u.name, SUM(e.t - MAX(e.t - e.s * 60000, ?)) ms, COUNT(*) v FROM ev e JOIN users u ON u.id=e.uid WHERE e.k='out' AND e.t>=? GROUP BY e.uid").all(from, from)) M.set(r.id, { ...r });
      for (const C of online.values()) if (C.user) { const r = M.get(C.user.id) || { id: C.user.id, name: C.user.name, ms: 0, v: 0 }; r.ms += t - Math.max(from, mine(C).t0); r.v++; M.set(r.id, r); }
      const L = [...M.values()].map(r => ({ id: r.id, name: r.name, m: Math.round(r.ms / 6e4), v: r.v })).filter(r => r.m > 0).sort((a, b) => b.m - a.m || a.id - b.id);
      out[k] = { n: L.length, all: L.reduce((a, r) => a + r.m, 0), rows: L.slice(0, 10) };
    }
    return top = out;
  }
  // every money change in the city, newest first
  function moves({ dir, min, why, before }) {
    const top = q('SELECT COALESCE(MAX(id),0) m FROM ledger').get().m, id = Number.isSafeInteger(+before) && +before > 0 ? +before : top + 1, low = Math.max(0, id - WT.moves), m = Math.max(0, Math.min(1e15, Math.floor(+min) || 0)), s = String(why || '').trim().toLowerCase().slice(0, 40);
    const W = ['l.id < ?', 'l.id > ?'], A = [id, low];
    if (dir === 'in') W.push('l.d - l.held > 0'); else if (dir === 'out') W.push('l.d - l.held < 0'); else if (dir === 'owner') W.push("l.k LIKE 'admin%'"); else if (dir === 'police') W.push("(l.w LIKE 'Police%' OR l.k LIKE 'settle%')");
    if (m) { W.push('ABS(l.d - l.held) >= ?'); A.push(m); }
    if (s) { W.push("instr(lower(u.name || ' ' || COALESCE(l.w, '') || ' ' || COALESCE(l.k, '')), ?) > 0"); A.push(s); }
    const rows = q(`SELECT l.id, l.uid, u.name, l.t, l.d - l.held d, l.held, l.bal, l.k, l.w FROM ledger l JOIN users u ON u.id = l.uid WHERE ${W.join(' AND ')} ORDER BY l.id DESC LIMIT ${WT.page}`).all(...A);
    return { rows, next: rows.length === WT.page ? rows[rows.length - 1].id : low > 0 ? low + 1 : 0 };
  }
  // the police page: how many cases, what they cost, who lost the most, and the newest ones
  function police(days, before) {
    days = [1, 7, 30].includes(+days) ? +days : 7; const t = now(), from = t - days * DAY, b = Number.isSafeInteger(+before) && +before > 0 ? +before : t + 1, K = marks(POLICE);
    const sum = q(`SELECT k, COUNT(*) n, COALESCE(SUM(n),0) took FROM ev WHERE k IN (${K}) AND t>=? GROUP BY k`).all(...POLICE, from);
    const most = q(`SELECT e.uid id, u.name, COUNT(*) n, SUM(e.n) took, MAX(e.t) t FROM ev e JOIN users u ON u.id=e.uid WHERE e.k IN (${K}) AND e.t>=? GROUP BY e.uid ORDER BY took DESC, n DESC LIMIT 10`).all(...POLICE, from);
    const rows = q(`SELECT e.id, e.uid, u.name, e.t, e.k, e.m, e.n, e.s, e.x, e.z, e.back FROM ev e JOIN users u ON u.id=e.uid WHERE e.k IN (${K}) AND e.t>=? AND e.t<? ORDER BY e.t DESC LIMIT ${WT.page}`).all(...POLICE, from, b);
    const first = q('SELECT MIN(t) t FROM ev').get().t;
    return { days, n: sum.reduce((a, r) => a + r.n, 0), took: sum.reduce((a, r) => a + r.took, 0), who: q(`SELECT COUNT(DISTINCT uid) n FROM ev WHERE k IN (${K}) AND t>=?`).get(...POLICE, from).n, most, rows, next: rows.length === WT.page ? rows[rows.length - 1].t : 0, first };
  }
  // who is playing at this moment and where, and what just happened
  function live(since) {
    const P = [];
    for (const C of online.values()) {
      if (!C.user || !C.p) continue; const p = C.p;
      P.push([C.user.id, C.user.name, ...spot(C), p.hm ? 1 : 0, p.in ? cleanWhy(String(p.in), 24) : '', p.v || '', stars(C), duty(C) ? 1 : 0, C.cash, Math.round((now() - mine(C).t0) / 6e4)]);
    }
    const id = Number.isSafeInteger(+since) && +since > 0 ? +since : 0, L = 'SELECT e.id, e.uid, u.name, e.t, e.k, e.m, e.n, e.s, e.x, e.z FROM ev e JOIN users u ON u.id=e.uid WHERE e.id>? ORDER BY e.id DESC LIMIT 30';
    return { now: now(), p: P, ev: q(L).all(id) };
  }
  const one = id => q('SELECT * FROM ev WHERE id=?').get(id) || null;
  const gaveBack = id => q('UPDATE ev SET back=? WHERE id=? AND back IS NULL').run(now(), id).changes > 0;
  const prune = () => { for (const [u, g] of gone) if (now() - g.t > WT.drop) gone.delete(u); q('DELETE FROM ev WHERE id IN (SELECT id FROM ev WHERE t < ? ORDER BY t LIMIT 2000)').run(now() - WT.keep * DAY); };
  return { add, hello, bye, paid, flush, handle, arrested, wanted, story, sums, played, active, moves, police, live, one, gaveBack, prune };
}
