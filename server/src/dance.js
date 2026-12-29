// Dance Street: who owns which dance move, fans, battles, teaching, the king of the week.
// A move is never for sale in a shop. It is given by the owner of the game, won with fans or battles, or taught by a player who has it.
// A round is a list of beats made here; the phone sends back when the player tapped, and the points are counted here.
// 29 Dec 2026, the owner of the game: every player has all the emotes (EVERYBODY). Winning, teaching and giving moves stay closed (MOVES_OPEN), there is nothing left to win.
export const EVERYBODY = true, MOVES_OPEN = false;
const DAY = 864e5, WEEK = 7 * DAY;
// the order is the code other players see: d1 is the first, d2 the second... New moves go at the end. off: not in the game yet
export const MOVES = [
  { id: 'groove', n: 'Party Groove', free: 1 },
  { id: 'salsa', n: 'Salsa Steps', fans: 300 },
  { id: 'maca', n: 'Macarena', fans: 100 },
  { id: 'street', n: 'Street Legwork', legend: 1, wins: 15 },
  { id: 'shuffle', n: 'Quick Shuffle', wins: 5 },
  { id: 'soft', n: 'Soft Groove', fans: 1000 },
  { id: 'clean', n: 'Clean Steps', wins: 5 },
  { id: 'bigboy', n: 'Big Boy Bounce', wins: 5 },
  { id: 'smooth', n: 'Smooth Operator', wins: 5 },
  { id: 'kungfu', n: 'Kungfu Kick', wins: 5 },
  { id: 'redcap', n: 'Red Cap Hop', wins: 5 },
  { id: 'turn', n: 'Sweet Turn', wins: 5 },
  { id: 'squad', n: 'Squad Groove', wins: 5 },
  { id: 'bridge', n: 'Bridge Breeze', wins: 5 },
  { id: 'sway', n: 'Sway and Drop', wins: 5 },
  { id: 'glide', n: 'Street Glide', wins: 5 },
  { id: 'legclass', n: 'Legwork Class', wins: 5 },
];
export const DN = {
  at: [361, -1682], r: 30, hall: 'Dance Hall_', bpm: 112, len: 28, lead: 4000, late: 7000, vote: 10000, ask: 25000,
  solo: 12, dayMost: 80, clap: 2, clapMost: 20, clapPair: 3, win: 25, lose: 5, draw: 10, pairDay: 2, crowd: 25,
  npc: [{ n: 'Small Pepper', a: [38, 58], f: 6 }, { n: 'Leg Work Queen', a: [60, 78], f: 12 }, { n: 'King of Mushin', a: [80, 94], f: 20, win: 1 }],
  teach: WEEK, prices: [0, 5e5, 2e6, 1e7], beside: 6, kingLeast: 150,
};
export const TITLES = [[0, 'New Face'], [100, 'Street Dancer'], [400, 'Crowd Puller'], [1200, 'Floor Boss'], [3500, 'Dance Legend']];
const N = n => '₦' + n.toLocaleString('en-NG'), byId = id => typeof id === 'string' ? MOVES.findIndex(m => m.id === id) : -1;

// the beats of one round: [seconds, lane 0-3]
export function beats(rand, len = DN.len, bpm = DN.bpm) {
  const b = 60 / bpm, L = []; let last = -1, same = 0; const put = t => { let k = Math.min(3, Math.floor(rand() * 4)); if (k === last && ++same > 1) { k = (k + 1 + Math.min(2, Math.floor(rand() * 3))) % 4; } if (k !== last) same = 0; last = k; L.push([Math.round(t * 1000) / 1000, k]); };
  for (let i = 4; i * b < len - .6; i++) { const p = i * b / len; if (i % 4 === 0 || rand() < .55 + p * .35) put(i * b); if (p > .4 && rand() < (p - .3) * .45) put((i + .5) * b); }
  return L;
}
// how well the taps [seconds, lane] fit the beats, 0 to 100. Every tap counts for one beat only; wild tapping costs points
export function judge(notes, taps) {
  if (!Array.isArray(taps)) return 0; const T = taps.slice(0, notes.length * 3).filter(q => Array.isArray(q) && Number.isFinite(q[0]) && Number.isInteger(q[1])).map(q => [q[0], q[1], 0]); let s = 0;
  for (const [t, k] of notes) { let b = null, bd = .161; for (const q of T) { if (q[2] || q[1] !== k) continue; const d = Math.abs(q[0] - t); if (d < bd) { bd = d; b = q; } } if (b) { b[2] = 1; s += bd <= .06 ? 1 : bd <= .11 ? .75 : .45; } }
  return Math.max(0, Math.min(100, Math.round((s - T.filter(q => !q[2]).length * .3) / notes.length * 100)));
}

export function createDance({ db, now = () => Date.now(), log = () => {}, rand = Math.random, open = MOVES_OPEN, all = EVERYBODY, ctx }) {
  const raw = db.raw; raw.exec('CREATE TABLE IF NOT EXISTS dancer(uid INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, fans INTEGER NOT NULL DEFAULT 0, week INTEGER NOT NULL DEFAULT 0, wf INTEGER NOT NULL DEFAULT 0, wins INTEGER NOT NULL DEFAULT 0, data TEXT NOT NULL); CREATE TABLE IF NOT EXISTS danceking(week INTEGER PRIMARY KEY, uid INTEGER, name TEXT, fans INTEGER)');
  const S = { get: raw.prepare('SELECT * FROM dancer WHERE uid=?'), put: raw.prepare('INSERT INTO dancer(uid,fans,week,wf,wins,data) VALUES(?,?,?,?,?,?) ON CONFLICT(uid) DO UPDATE SET fans=excluded.fans,week=excluded.week,wf=excluded.wf,wins=excluded.wins,data=excluded.data'),
    top: raw.prepare('SELECT d.uid,d.wf,d.fans,u.name FROM dancer d JOIN users u ON u.id=d.uid WHERE d.week=? AND d.wf>0 ORDER BY d.wf DESC,d.fans DESC,d.uid LIMIT 8'), king: raw.prepare('SELECT * FROM danceking WHERE week=?'), crown: raw.prepare('INSERT OR IGNORE INTO danceking(week,uid,name,fans) VALUES(?,?,?,?)') };
  const D = new Map(), slots = new Map(), asks = new Map(), offers = new Map();
  const wk = () => Math.floor((now() + 3 * DAY) / WEEK), dy = () => Math.floor(now() / DAY);   // the week turns on a Monday
  const fresh = () => ({ fans: 0, week: 0, wf: 0, wins: 0, own: {}, day: 0, df: 0, pair: {}, clap: {}, taught: 0, boss: 0 });
  function get(uid) { let d = D.get(uid); if (!d) { const r = S.get.get(uid); let x = {}; try { x = r ? JSON.parse(r.data) : {}; } catch (e) {} d = { ...fresh(), ...x }; if (r) Object.assign(d, { fans: r.fans, week: r.week, wf: r.wf, wins: r.wins }); D.set(uid, d); }
    if (d.day !== dy()) Object.assign(d, { day: dy(), df: 0, pair: {}, clap: {}, boss: 0 }); if (d.week !== wk()) { d.week = wk(); d.wf = 0; } return d; }
  const put = (uid, d) => { const { fans, week, wf, wins, ...x } = d; S.put.run(uid, fans, week, wf, wins, JSON.stringify(x)); };
  const has = (d, i) => !!MOVES[i] && !MOVES[i].off && !!(MOVES[i].free || all || open && Object.hasOwn(d.own, MOVES[i].id)), count = d => MOVES.filter((m, i) => has(d, i)).length;
  const title = d => { let t = TITLES[0][1]; for (const [n, w] of TITLES) if (d.fans >= n) t = w; return t; };
  const send = (C, o) => ctx.send(C, { t: 'dn', ...o }), err = (C, s) => ctx.err(C, 'dn', s), kingNow = () => S.king.get(wk() - 1);
  // where somebody can dance for people: the ground outside, or the hall (each copy of the hall is its own place)
  const venue = C => { const P = C.p; if (!P || !P.has || P.v) return ''; if (P.in) return P.in.startsWith(DN.hall) ? 'ha' + (P.gn | 0) : ''; return Math.hypot(P.x - DN.at[0], P.z - DN.at[1]) <= DN.r ? 'st' : ''; };
  const here = k => [...ctx.online.values()].filter(C => C.user && venue(C) === k), tell = (k, o) => { for (const C of here(k)) send(C, o); };
  function me(C) {
    const uid = C.user.id, d = get(uid), K = kingNow(); send(C, { a: 'me', fans: d.fans, wf: d.wf, wins: d.wins, ti: title(d), df: d.df, most: DN.dayMost, king: !!K && K.uid === uid, taught: d.taught + DN.teach > now() ? d.taught + DN.teach - now() : 0,
      mv: MOVES.filter(m => open || all || m.free).map((m, i) => ({ id: m.id, n: m.n, own: has(d, i) ? (m.free || all ? 'free' : d.own[m.id]) : '', fans: m.fans || 0, wins: m.wins || 0, legend: m.legend || 0, off: m.off || 0 })), prices: DN.prices, npc: DN.npc.map(q => ({ n: q.n, f: q.f, win: q.win || 0 })), boss: d.boss });
  }
  function board(C) { const K = kingNow(); send(C, { a: 'top', l: S.top.all(wk()).map(r => ({ n: r.name, f: r.wf })), king: K && K.uid ? { n: K.name, f: K.fans } : null }); }
  function give(uid, i, how) { const m = MOVES[i], d = get(uid); if (!open || !m || m.free || m.off || has(d, i)) return false; d.own[m.id] = how; put(uid, d); const C = ctx.online.get(uid); if (C && C.user) { send(C, { a: 'new', id: m.id, n: m.n, how }); me(C); } log('move', uid, m.id, how); return true; }
  // new fans: how many really count today, and the moves they open
  function fans(uid, n, capped = true) { const d = get(uid); if (capped) { n = Math.max(0, Math.min(n, DN.dayMost - d.df)); d.df += n; } d.fans += n; d.wf += n; put(uid, d); opens(uid); return n; }
  function opens(uid) { if (!open) return; const d = get(uid); MOVES.forEach((m, i) => { if (!m.off && !has(d, i) && ((m.fans && d.fans >= m.fans) || (m.wins && d.wins >= m.wins))) give(uid, i, 'won'); }); }
  const nm = C => ({ i: C.p.id, n: C.user.name });

  function start(k, kind, A, B, lv) {
    const L = beats(rand), s = { k, kind, A, B, lv, L, t0: now() + DN.lead, taps: new Map(), claps: new Set(), votes: new Map(), st: 'dance', end: 0, lt: new Map() }; s.end = s.t0 + DN.len * 1000 + DN.late; slots.set(k, s);
    const o = { a: 'go', kind, A: nm(A), B: B ? nm(B) : kind === 'npc' ? { i: 0, n: DN.npc[lv].n } : null, lv: lv | 0, in: DN.lead, len: DN.len, bpm: DN.bpm };
    for (const C of here(k)) send(C, C === A || C === B ? { ...o, me: C === A ? 1 : 2, L } : o); return s;
  }
  const slotOf = C => { for (const s of slots.values()) if (s.A === C || s.B === C) return s; return null; };
  const gone = (s, C) => !!C && (!C.user || ctx.online.get(C.user.id) !== C || venue(C).slice(0, 2) !== s.k.slice(0, 2));
  function stop(s, why) { slots.delete(s.k); tell(s.k, { a: 'stop', why }); for (const C of [s.A, s.B]) if (C && C.user && gone(s, C)) send(C, { a: 'stop', why }); }
  function finish(s) {
    slots.delete(s.k); const acc = C => s.taps.get(C) || 0, a = acc(s.A), dA = get(s.A.user.id);
    if (s.kind === 'solo') { const base = a < 30 ? 0 : Math.round(a / 100 * DN.solo * Math.min(1.5, 1 + .1 * (all ? 0 : count(dA) - 1))), f = fans(s.A.user.id, base), c = a < 30 ? 0 : Math.min(DN.clapMost, s.claps.size * DN.clap); if (c) fans(s.A.user.id, c, false); tell(s.k, { a: 'end', kind: 'solo', A: nm(s.A), sa: a, fa: f + c, claps: s.claps.size }); return me(s.A); }
    if (s.kind === 'npc') { const Q = DN.npc[s.lv], b = Q.a[0] + Math.round(rand() * (Q.a[1] - Q.a[0])), w = a > b ? 1 : a < b ? 2 : 0; let f = 0, won = 0; if (w === 1) { if (Q.win && !dA.boss) { dA.boss = 1; dA.wins++; won = 1; } f = fans(s.A.user.id, Q.f); } tell(s.k, { a: 'end', kind: 'npc', A: nm(s.A), B: { i: 0, n: Q.n }, sa: a, sb: b, w, fa: f, won }); return me(s.A); }
    const b = acc(s.B), dB = get(s.B.user.id), V = [...s.votes.values()], share = V.length ? V.filter(v => v === 1).length / V.length : .5, ta = Math.round(a + DN.crowd * share), tb = Math.round(b + DN.crowd * (1 - share)), w = ta > tb ? 1 : ta < tb ? 2 : 0, ua = s.A.user.id, ub = s.B.user.id;
    const n = dA.pair[ub] | 0, ok = n < DN.pairDay && (dB.pair[ua] | 0) < DN.pairDay && Math.min(a, b) >= 20; dA.pair[ub] = n + 1; dB.pair[ua] = (dB.pair[ua] | 0) + 1; let fa = 0, fb = 0;
    if (ok) { if (w === 1) dA.wins++; if (w === 2) dB.wins++; fa = w === 1 ? DN.win : w === 2 ? DN.lose : DN.draw; fb = w === 2 ? DN.win : w === 1 ? DN.lose : DN.draw; } put(ua, dA); put(ub, dB); if (ok) { fans(ua, fa, false); fans(ub, fb, false); }
    tell(s.k, { a: 'end', kind: 'duel', A: nm(s.A), B: nm(s.B), sa: ta, sb: tb, w, fa, fb, votes: V.length, again: !ok }); log('battle', s.A.user.name, ta, s.B.user.name, tb); me(s.A); me(s.B);
  }
  function danced(s) { if (s.kind !== 'duel') return finish(s); if (!s.taps.has(s.A) && !s.taps.has(s.B)) return stop(s, 'none'); s.st = 'vote'; s.end = now() + DN.vote; tell(s.k, { a: 'vote', A: nm(s.A), B: nm(s.B), ms: DN.vote }); }

  function handle(C, m) {
    const uid = C.user.id, t = now(), k = venue(C), d = get(uid); if (!open && (m.a === 'teach' || m.a === 'learn')) return;
    switch (m.a) {
      case 'me': return me(C);
      case 'clk': return send(C, { a: 'clk', c: Number.isFinite(m.c) ? m.c : 0, s: t });   // the shared clock: friends who dance together are on the same beat
      case 'top': return board(C);
      case 'solo': case 'npc': { if (!k) return err(C, 'Come to Dance Street first.'); if (slots.has(k)) return err(C, 'Somebody is on the floor now. Cheer them, your turn is next.'); if (slotOf(C)) return; const lv = m.lv; if (m.a === 'npc' && !DN.npc[Number.isInteger(lv) ? lv : -1]) return; start(k, m.a, C, null, lv); return; }
      case 'ask': {
        if (!k) return err(C, 'Battles are at Dance Street and in the Dance Hall.'); const E = here(k).find(E => E !== C && E.p.id === m.i); if (!E) return err(C, 'That dancer is not here.'); if (slots.has(k)) return err(C, 'Wait for this dance to finish.'); if (C.dnA && t - C.dnA < 5000) return; C.dnA = t;
        asks.set(E.user.id, { by: C, till: t + DN.ask }); send(E, { a: 'ask', ...nm(C), ms: DN.ask, fans: d.fans, ti: title(d) }); return send(C, { a: 'asked', n: E.user.name });
      }
      case 'yes': { const q = asks.get(uid); asks.delete(uid); if (!q || q.till < t) return err(C, 'That call is over.'); if (!k || gone({ k }, q.by) || venue(q.by) !== k) return err(C, 'The other dancer has left.'); if (slots.has(k)) return err(C, 'Wait for this dance to finish.'); if (slotOf(C) || slotOf(q.by)) return; start(k, 'duel', q.by, C); return; }
      case 'no': { const q = asks.get(uid); asks.delete(uid); if (q && q.by.user) send(q.by, { a: 'no', n: C.user.name }); return; }
      case 'end': { const s = slotOf(C); if (!s || s.st !== 'dance' || s.taps.has(C) || t < s.t0 + DN.len * 1000 - 1500) return; s.taps.set(C, judge(s.L, m.l)); if (s.taps.size >= (s.B ? 2 : 1)) danced(s); return; }
      case 'quit': { const s = slotOf(C); if (s) stop(s, 'quit'); return; }
      case 'live': { const s = slotOf(C); if (!s || s.st !== 'dance' || t - (s.lt.get(C) || 0) < 900) return; s.lt.set(C, t); const p = Math.max(0, Math.min(100, m.p | 0)), c = Math.max(0, Math.min(99, m.c | 0)); for (const E of here(s.k)) if (E !== C) send(E, { a: 'live', i: C.p.id, n: C.user.name, p, c, kind: s.kind }); return; }
      case 'clap': { const s = slots.get(k); if (!s || s.st !== 'dance' || s.A === C || s.B === C || s.claps.has(uid)) return; s.claps.add(uid); if (s.kind === 'solo') { const q = s.A.user.id, n = d.clap[q] | 0; if (n >= DN.clapPair) s.claps.delete(uid); else { d.clap[q] = n + 1; put(uid, d); } } tell(s.k, { a: 'clap', i: C.p.id, n: C.user.name, c: s.claps.size }); return; }
      case 'vote': { const s = slots.get(k); if (!s || s.st !== 'vote' || s.A === C || s.B === C || (m.w !== 1 && m.w !== 2)) return; s.votes.set(uid, m.w); return send(C, { a: 'voted' }); }
      // one dancer shows another: in the hall, side by side, once a week for each teacher
      case 'teach': {
        const i = byId(m.id), M = MOVES[i]; if (!M || M.free || !DN.prices.includes(m.p)) return; if (!C.p.in.startsWith(DN.hall)) return err(C, 'Teaching happens inside the Dance Hall.'); if (!has(d, i)) return err(C, 'You do not have that move yourself.');
        if (d.taught + DN.teach > t) return err(C, 'You already taught somebody this week.'); const E = ctx.beside(C, m.i, DN.beside); if (!E) return err(C, 'Stand next to your student.'); if (has(get(E.user.id), i)) return err(C, `${E.user.name} already knows that move.`);
        offers.set(E.user.id, { by: C, i, p: m.p, till: t + DN.ask }); send(E, { a: 'offer', n: C.user.name, id: M.id, m: M.n, p: m.p, ms: DN.ask }); return send(C, { a: 'offered', n: E.user.name });
      }
      case 'learn': {
        const q = offers.get(uid); offers.delete(uid); if (!q || q.till < t) return err(C, 'That lesson is over.'); const T = q.by, M = MOVES[q.i]; if (!T.user || ctx.online.get(T.user.id) !== T || !T.p || !ctx.beside(C, T.p.id, DN.beside) || !C.p.in.startsWith(DN.hall)) return err(C, 'Your teacher has left.'); const e = get(T.user.id); if (e.taught + DN.teach > t || !has(e, q.i) || has(d, q.i)) return err(C, 'That lesson is over.');
        if (q.p && !ctx.spend(C, q.p, 'dance lesson')) return err(C, `The lesson is ${N(q.p)}. You do not have it.`); if (q.p) ctx.give(T, q.p, 'dance lesson'); e.taught = t; put(T.user.id, e); give(uid, q.i, 'by ' + T.user.name); log('taught', T.user.name, C.user.name, M.id, q.p); send(T, { a: 'taught', n: C.user.name, m: M.n, p: q.p }); return me(T);
      }
      case 'nolearn': { const q = offers.get(uid); offers.delete(uid); if (q && q.by.user) send(q.by, { a: 'nolearn', n: C.user.name }); return; }
    }
  }
  let kw = -1;
  function tick() {
    const t = now(); for (const s of [...slots.values()]) { if (gone(s, s.A) || gone(s, s.B)) { stop(s, 'left'); continue; } if (t < s.end) continue; if (s.st === 'vote') finish(s); else if (!s.taps.size) stop(s, 'none'); else danced(s); }
    for (const M of [asks, offers]) for (const [u, q] of M) if (q.till < t) M.delete(u);
    // Monday: the best dancer of last week is king for a week, and gets a legend move
    if (kw !== wk()) { kw = wk(); const w = kw - 1; if (!S.king.get(w)) { const b = S.top.all(w)[0]; if (b && b.wf >= DN.kingLeast) { S.crown.run(w, b.uid, b.name, b.wf); const d = get(b.uid), i = MOVES.findIndex((m, i) => m.legend && !m.off && !has(d, i)); if (i >= 0) give(b.uid, i, 'king'); log('dance king', b.name, b.wf); } else S.crown.run(w, 0, '', 0); } }
  }
  // the dancer who gets the money somebody sprays here
  function star(C) { const s = slots.get(venue(C)); if (!s) return null; const L = [s.A, s.B].filter(E => E && E !== C && E.user && E.p); if (!L.length || s.A === C || s.B === C) return null; return L.sort((a, b) => Math.hypot(a.p.x - C.p.x, a.p.z - C.p.z) - Math.hypot(b.p.x - C.p.x, b.p.z - C.p.z))[0]; }
  // the owner's Control Room: give or take a move
  function admin(uid, id, on) { if (!open) throw 'The dance moves are not open yet.'; const i = byId(id), m = MOVES[i]; if (!m || m.free) throw 'Unknown move.'; if (m.off) throw 'That move is not in the game yet.'; const d = get(uid); if (on) { if (!give(uid, i, 'chosen')) throw 'They already have it.'; } else { if (!has(d, i)) throw 'They do not have it.'; delete d.own[m.id]; put(uid, d); const C = ctx.online.get(uid); if (C && C.user) me(C); } return list(uid); }
  const list = uid => { const d = get(uid); return !open ? [] : MOVES.map((m, i) => ({ id: m.id, n: m.n, own: has(d, i) ? m.free ? 'free' : d.own[m.id] : '', off: m.off || 0 })); };
  const may = (uid, a) => { const i = +String(a).slice(1) - 1; return !!MOVES[i] && has(get(uid), i); };   // may this player be seen doing d1, d2...
  return { handle, hello: C => { opens(C.user.id); me(C); }, tick, star, admin, list, may, of: get, slots, stat: uid => { const d = get(uid); return { fans: d.fans, wins: d.wins, title: title(d) }; } };
}
