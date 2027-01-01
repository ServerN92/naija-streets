// The workplaces: who works there, who is the boss, and how the boss's seat goes round.
//
// Every hustle and every graduate profession is a workplace with its own staff list. The work the server itself sees
// (paid trips, deliveries, sales, arrests, days of graduate work) gives points, at most WORK.dayCap a day, so nobody
// takes a seat by typing numbers or by staying awake for a week. Each week (Monday, Lagos time) the best worker of the
// week before who has the rank becomes the boss. Nobody sits more than two weeks in a row while somebody else is ready,
// and a boss who does not work or stays away loses the seat, so it goes round.
// The boss is paid once a day (on a day they worked) and may sack staff below their own rank: at most two a day, never
// a new worker, never the same person twice in a week. A sacked worker is out for a day and comes back one rank lower;
// every other hustle stays open to them. (The motor park has its own chairman: park.js. The Central Bank: cbn.js.)
import { COURSES } from './courses.js';
// works that were joined or changed name: [the work now, how many times one payment counts]. An old page still says the old name.
export const JOINED = { dispatch: ['okada', 2], water: ['resto', .2] };
export const WORK = {
  dayCap: 60, min: 20, minDays: 2, terms: 2, away: 3 * 864e5, staffDays: 14, listMax: 30,
  sackDay: 2, sackAgain: 7 * 864e5, out: 864e5, newDays: 3, gap: 1500, backRate: 60 / 3600e3,
  why: { late: 'Always late', lazy: 'Not working', rude: 'Rude to customers', money: 'Money is missing' },
};
// from: the smallest payment that counts, w: points for one, need: the rank a boss must have (0 the lowest)
export const PLACES = {
  okada: { n: 'Riders', e: '🏍️', title: 'Riders Chairman', pay: 1000000, from: 300, w: 1, need: 2 },
  resto: { n: 'Restaurants', e: '🍲', title: 'Food Chain CEO', pay: 1000000, from: 300, w: 1, need: 2 },
  farmer: { n: 'Farm Settlement', e: '🌽', title: 'Farm Director', pay: 1000000, from: 300, w: 2, need: 2 },
  cleaning: { n: 'Cleaners', e: '🧹', title: 'Cleaning Company MD', pay: 1000000, w: 5, need: 2, r: ['New cleaner', 'Cleaner', 'Senior cleaner', 'Supervisor', 'Head of cleaning'] },
  police: { n: 'Mushin Police Station', e: '👮🏾', title: 'Commissioner', pay: 2500000, w: 5, need: 2 },
};
const BOSS = { fashion: 'Fashion House CEO', catering: 'Hotel General Manager', interior: 'Design Studio CEO', computer: 'Chief Tech Officer', business: 'Managing Director', law: 'Head of Chambers', medicine: 'Chief Medical Director' };
for (const [k, c] of Object.entries(COURSES)) PLACES[k] = { n: c.n, e: c.e, title: BOSS[k] || 'Head of ' + c.n, pay: Math.round(c.pay * 1.5 / 1e5) * 1e5, w: 15, need: 1, edu: 1, r: c.titles };
const WEEK = 7 * 864e5, dayKey = t => new Date(t + 3600e3).toISOString().slice(0, 10);
export const weekOf = t => Math.floor((t + 3600e3 - 4 * 864e5) / WEEK);   // weeks start on Monday 00:00 in Lagos
export const weekEnd = w => (w + 1) * WEEK + 4 * 864e5 - 3600e3;
const has = p => typeof p === 'string' && Object.hasOwn(PLACES, p);

export function createWork({ db, now = () => Date.now(), log = () => {}, ctx }) {
  const raw = db.raw;
  raw.exec(`CREATE TABLE IF NOT EXISTS work(uid INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, p TEXT NOT NULL, last INTEGER NOT NULL, data TEXT NOT NULL, PRIMARY KEY(uid,p));
    CREATE INDEX IF NOT EXISTS work_p ON work(p,last);
    CREATE TABLE IF NOT EXISTS work_seat(p TEXT PRIMARY KEY, data TEXT NOT NULL);`);
  const q = s => raw.prepare(s), S = {
    get: q('SELECT data FROM work WHERE uid=? AND p=?'), put: q('INSERT INTO work(uid,p,last,data) VALUES(?,?,?,?) ON CONFLICT(uid,p) DO UPDATE SET last=excluded.last, data=excluded.data'),
    mine: q('SELECT p, data FROM work WHERE uid=?'), staff: q('SELECT w.uid, w.last, w.data, u.name FROM work w JOIN users u ON u.id=w.uid WHERE w.p=? AND w.last>? AND u.banned=0'),
    seats: q('SELECT p, data FROM work_seat'), seat: q('INSERT INTO work_seat(p,data) VALUES(?,?) ON CONFLICT(p) DO UPDATE SET data=excluded.data'), user: q('SELECT id FROM users WHERE id=?'),
  };
  const parse = s => { try { return JSON.parse(s) || {}; } catch (e) { return {}; } };
  const fill = d => ({ days: 0, day: '', dp: 0, wk: 0, wp: 0, lw: 0, lp: 0, last: 0, held: 0, paid: '', sk: null, ...d });
  const recOf = (uid, p) => { const r = S.get.get(uid, p); return fill(r ? parse(r.data) : {}); };
  const save = (uid, p, d) => S.put.run(uid, p, d.last, JSON.stringify(d));
  const SEAT = {}; for (const p of Object.keys(PLACES)) SEAT[p] = { uid: 0, n: '', since: 0, wk: 0, terms: 0, sd: '', sn: 0 };
  for (const r of S.seats.all()) if (has(r.p)) Object.assign(SEAT[r.p], parse(r.data));
  const keep = p => S.seat.run(p, JSON.stringify(SEAT[p]));
  const pts = (d, w) => d.wk === w ? d.wp : d.lw === w ? d.lp : 0;
  const rank = (p, uid) => ctx.rank(p, uid) | 0;
  const seatOf = uid => { for (const p in SEAT) if (SEAT[p].uid === uid) return p; return ''; };
  const sacked = (uid, p) => { const s = has(p) && recOf(uid, p).sk; return s && s.until > now() ? s.until : 0; };
  const staff = p => S.staff.all(p, now() - WORK.staffDays * 864e5).map(r => ({ uid: r.uid, n: r.name, last: r.last, d: fill(parse(r.data)) }));

  function give(p, uid, n, terms) {   // the seat changes hands
    const s = SEAT[p], old = s.uid; Object.assign(s, { uid, n: n || '', since: now(), wk: weekOf(now()), terms: uid ? terms : 0, sd: '', sn: 0 }); keep(p);
    if (uid) { const d = recOf(uid, p); d.held = (d.held | 0) + 1; save(uid, p, d); }
    if (old && old !== uid) ctx.badge(old); if (uid) ctx.badge(uid);
    if (old !== uid) { log('work seat', p, n || 'empty'); if (uid) ctx.broadcast({ t: 'wknew', p, n, title: PLACES[p].title, e: PLACES[p].e });
      if (old) { const C = ctx.online.get(old); if (C && C.user) ctx.send(C, { t: 'note', m: uid ? `${PLACES[p].e} Your time as ${PLACES[p].title} is over. ${n} has the seat now. Work well and it comes back to you.` : `${PLACES[p].e} You lost the ${PLACES[p].title} seat: a boss must work and be around.` }); } }
    for (const C of ctx.online.values()) if (C.user) me(C);
  }
  const fit = (p, x, w) => pts(x.d, w) >= WORK.min && x.d.days >= WORK.minDays && !(x.d.sk && x.d.sk.until > now()) && rank(p, x.uid) >= PLACES[p].need && (!seatOf(x.uid) || seatOf(x.uid) === p);
  function week(p) {   // a new week: the best of last week
    const s = SEAT[p], w = weekOf(now()); if (!s.uid || s.wk === w) return;
    const L = staff(p).filter(x => fit(p, x, w - 1)).sort((a, b) => pts(b.d, w - 1) - pts(a.d, w - 1) || b.d.days - a.d.days || a.uid - b.uid);
    const next = L.find(x => x.uid !== s.uid || s.terms < WORK.terms) || L[0];
    give(p, next ? next.uid : 0, next ? next.n : '', next && next.uid === s.uid ? s.terms + 1 : 1);
  }
  function tick() {
    const t = now();
    for (const p in SEAT) { const s = SEAT[p]; if (!s.uid) continue;
      if (!S.user.get(s.uid)) { give(p, 0, '', 0); continue; }
      week(p); if (SEAT[p].uid && !ctx.online.has(SEAT[p].uid) && t - Math.max(recOf(SEAT[p].uid, p).last, SEAT[p].since) > WORK.away) give(p, 0, '', 0); }
  }
  // work the server saw: a payment for a hustle (n naira), an arrest, a day of graduate work
  function did(C, p, n = 0, k = 1) {   // k: how many pieces of work are in it (a shift of ten customers)
    if (!has(p) || !C.user) return; const P = PLACES[p]; if (P.from && !(n >= P.from)) return;
    const uid = C.user.id, t = now(), D = dayKey(t), w = weekOf(t), d = recOf(uid, p); if (d.sk && d.sk.until > t) return;
    C.wkT = C.wkT || {}; if (P.from && t - (C.wkT[p] || 0) < WORK.gap) return; C.wkT[p] = t;
    if (d.wk !== w) { d.lw = d.wk; d.lp = d.wp; d.wk = w; d.wp = 0; } if (d.day !== D) { d.day = D; d.dp = 0; d.days++; }
    const add = Math.min(P.w * k, WORK.dayCap - d.dp), was = Math.floor(d.wp); if (add > 0) { d.dp = Math.round((d.dp + add) * 10) / 10; d.wp = Math.round((d.wp + add) * 10) / 10; }
    d.last = t; save(uid, p, d);
    if (!SEAT[p].uid && fit(p, { uid, d }, w)) return give(p, uid, C.user.name, 1);   // nobody on the seat: the first who earns it sits down
    if (Math.floor(d.wp) !== was || d.days === 1) me(C);
  }
  // the game keeps the points of a hustle: after a sack they may not jump back (one rank lower, then what an hour of work gives)
  const capOf = (d, t) => d.sk && Number.isFinite(d.sk.cap) ? Math.floor(d.sk.cap + Math.max(0, t - d.sk.until) * WORK.backRate) : Infinity;
  function fixLife(uid, life) {
    if (!life) return life; const t = now();
    for (const r of S.mine.all(uid)) { if (!has(r.p) || !PLACES[r.p].from) continue; const d = fill(parse(r.data)); if (!d.sk) continue;
      if (d.sk.until > t && life.job === r.p) { life.job = ''; life.tk = 0; life.tkn = 0; } const c = capOf(d, t); if (life.jp && life.jp[r.p] > c) life.jp[r.p] = c; }
    return life;
  }
  function me(C) {
    const uid = C.user.id, t = now(), w = weekOf(t), my = {}, caps = {}, out = {};
    for (const r of S.mine.all(uid)) { if (!has(r.p)) continue; const d = fill(parse(r.data)); my[r.p] = { pts: Math.floor(pts(d, w)), today: d.day === dayKey(t) ? Math.floor(d.dp) : 0, days: d.days, held: d.held | 0, paid: d.paid === dayKey(t) ? 1 : 0 };
      if (d.sk) { if (d.sk.until > t) out[r.p] = { until: d.sk.until, by: d.sk.by, why: WORK.why[d.sk.why] || '' }; const c = capOf(d, t); if (c < 1e4) caps[r.p] = c; } }
    ctx.send(C, { t: 'wkme', m: { ends: weekEnd(w), min: WORK.min, minDays: WORK.minDays, cap: WORK.dayCap, terms: WORK.terms, boss: seatOf(uid), my, caps, out, why: WORK.why,
      places: Object.entries(PLACES).map(([id, P]) => ({ id, n: P.n, e: P.e, title: P.title, pay: P.pay, need: P.need, edu: P.edu || 0, ...(P.r ? { r: P.r } : {}), b: SEAT[id].n, bs: SEAT[id].since, bt: SEAT[id].terms, bo: SEAT[id].uid && ctx.online.has(SEAT[id].uid) ? 1 : 0 })) } });
  }
  function list(C, p) {
    const t = now(), w = weekOf(t), s = SEAT[p], mine = s.uid === C.user.id, r0 = mine ? rank(p, C.user.id) : 0;
    const L = staff(p).map(x => { const r = rank(p, x.uid); return { n: x.n, r, pts: Math.floor(pts(x.d, w)), days: x.d.days, on: ctx.online.has(x.uid) ? 1 : 0, b: x.uid === s.uid ? 1 : 0, out: x.d.sk && x.d.sk.until > t ? 1 : 0, can: mine && !noSack(x, s, r, r0, t) ? 1 : 0 }; })
      .sort((a, b) => b.b - a.b || b.pts - a.pts || b.r - a.r || b.days - a.days).slice(0, WORK.listMax);
    ctx.send(C, { t: 'wkls', p, staff: L, left: mine ? WORK.sackDay - (s.sd === dayKey(t) ? s.sn : 0) : 0 });
  }
  function noSack(x, s, r, r0, t) {   // why this person cannot be sacked ('' = can)
    if (x.uid === s.uid) return 'You cannot sack yourself.';
    if (r >= r0) return `${x.n} is not below your rank.`;
    if (x.d.days < WORK.newDays) return `${x.n} is new. Give a new worker at least ${WORK.newDays} days.`;
    if (x.d.sk && t - x.d.sk.t < WORK.sackAgain) return `${x.n} was sacked this week already.`;
    return '';
  }
  function handle(C, m) {
    const p = m.p, t = now(), D = dayKey(t), uid = C.user.id, err = s => ctx.err(C, 'wk', s);
    if (m.a === 'me') return me(C);
    if (!has(p)) return; const P = PLACES[p], s = SEAT[p];
    if (m.a === 'list') return list(C, p);
    if (s.uid !== uid) return err(`Only the ${P.title} can do that.`);
    if (m.a === 'pay') {
      const d = recOf(uid, p); if (d.paid === D) return err('You have taken your boss pay today. Come back tomorrow.');
      if (d.day !== D || !(d.dp > 0)) return err('A boss must work too. Do some of the work today, then take your pay.');
      d.paid = D; save(uid, p, d); ctx.give(C, P.pay, 'boss ' + p); log('work pay', C.user.name, p, P.pay); me(C); return ctx.ok(C, 'wk', `${P.title}: ₦${P.pay.toLocaleString('en-NG')} boss pay for today.`);
    }
    if (m.a === 'sack') {
      if (!Object.hasOwn(WORK.why, String(m.why))) return err('Give a reason.');
      if (s.sd === D && s.sn >= WORK.sackDay) return err(`You can sack ${WORK.sackDay} people a day, no more.`);
      const x = staff(p).find(y => y.n === m.n); if (!x) return err('That person does not work here.');
      const r = rank(p, x.uid), no = noSack(x, s, r, rank(p, uid), t); if (no) return err(no);
      if (s.sd !== D) { s.sd = D; s.sn = 0; } s.sn++; keep(p);
      const to = Math.max(0, r - 1), until = t + WORK.out, cap = ctx.demote(p, x.uid, to, until);
      x.d.sk = { t, until, by: C.user.name, why: m.why, ...(Number.isFinite(cap) ? { cap } : {}) }; x.d.wk = weekOf(t); x.d.wp = 0; save(x.uid, p, x.d);
      const T = ctx.online.get(x.uid); if (T && T.user) { me(T); ctx.send(T, { t: 'wkout', p, by: C.user.name, title: P.title, why: WORK.why[m.why], until }); }
      log('work sack', p, C.user.name, '->', x.n, m.why); list(C, p); return ctx.ok(C, 'wk', `You sacked ${x.n}. They are out for a day.`);
    }
  }
  // for the owner's page: who sits there, and the best workers of this week behind them
  function board(p) { const w = weekOf(now()), s = SEAT[p], x0 = staff(p).filter(x => x.uid !== s.uid).map(x => ({ uid: x.uid, n: x.n, rank: rank(p, x.uid), pts: Math.floor(pts(x.d, w)), days: x.d.days, ok: fit(p, x, w) }));
    return { seat: s.uid ? { uid: s.uid, n: s.n, since: s.since } : null, need: PLACES[p].need, min: WORK.min, next: x0.sort((a, b) => b.ok - a.ok || b.pts - a.pts || b.rank - a.rank || b.days - a.days).slice(0, 3) }; }
  return { hello: me, board, handle, did, tick, sacked, fixLife, seatOf, recOf, seat: p => ({ ...SEAT[p] }) };
}
