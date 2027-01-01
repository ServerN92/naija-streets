// The security officer: a private guard (not the police) who stands at a place in Lagos and keeps it safe.
//
// Anybody may join. You pick where you are deployed: a school, the roadside, the gate of the Central Bank, the furniture shop,
// the car stand, a checkpoint or the airport. A shift is six real minutes, day or night, and a full day is four shifts.
// Shifts bring the next rank, and a higher rank is paid more. You are paid for every minute you stood there; trouble you leave
// alone makes the pay smaller, never under 60%.
// Extra credit comes from one thing only: saving somebody from kidnappers or from robbers on the road (on or off duty).
// A guard who kills an innocent person is arrested (the game does that) and is paid 30% less for the next eight shifts.
import { dayKey } from './banker.js';
const K = 1e3, M = 1e6, MIN = 60e3;
export const GUARD = {
  // name, credits to reach it (a full shift is one, a person saved is one), pay for a full day
  posts: [['Security Guard', 0, 360 * K], ['Senior Guard', 4, 500 * K], ['Patrol Officer', 10, 760 * K], ['Shift Leader', 18, 1.1 * M], ['Security Supervisor', 28, 1.7 * M], ['Operations Officer', 40, 2.6 * M], ['Security Commander', 55, 4 * M], ['Chief Security Officer', 72, 6.5 * M]],
  perDay: 4, mins: 6, full: 5, low: .6, near: 30, reach: 90, late: 5 * MIN,
  cut: .3, cutShifts: 8,
  save: { kid: .25, rob: .15 }, saveGap: 90e3, saveDay: 6,   // the part of a full day's pay for a person saved
};
// where a guard can be deployed, and where that is on the map (null: the page knows; you only have to stay where you started)
export const PLACES = [
  ['school', 'School gate', -113, 1143], ['road', 'Coker Street roadside', 1165.6, -540.3], ['cbn', 'Central Bank gate', -1273.5, 444], ['shop', 'Naija Home furniture plaza', -1866, -458],
  ['cars', 'Oluwaseun Motors car stand', -415.6, -1037.5], ['check', 'Road checkpoint', null, null], ['air', 'Airport terminal', 681.8, -2026]];
export const guardPost = n => { let p = 0; GUARD.posts.forEach(([, k], i) => { if (n >= k) p = i; }); return p; };
// m minutes of a shift, ok of the trouble handled well (0 to 1), cut: paid less after a killing
export const guardPay = (p, m = GUARD.mins, ok = 1, cut = false) => Math.round(GUARD.posts[p][2] / GUARD.perDay * m / GUARD.mins * (GUARD.low + (1 - GUARD.low) * ok) * (cut ? 1 - GUARD.cut : 1) / 500) * 500;
export const savePay = (p, k) => Math.round(GUARD.posts[p][2] * GUARD.save[k] / 1000) * 1000;

export function createGuardJob({ db, now = () => Date.now(), log = () => {}, ctx }) {
  const raw = db.raw; raw.exec('CREATE TABLE IF NOT EXISTS guardjob(uid INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, data TEXT NOT NULL);');
  const S = { get: raw.prepare('SELECT data FROM guardjob WHERE uid=?'), put: raw.prepare('INSERT INTO guardjob(uid,data) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET data=excluded.data') };
  const recOf = uid => { const r = S.get.get(uid); let d = null; try { d = r ? JSON.parse(r.data) : null; } catch (e) { d = null; } return { on: 0, sh: 0, c: -1, day: '', n: 0, start: 0, x: 0, z: 0, earned: 0, cut: 0, kt: 0, sv: 0, sday: '', sn: 0, st: 0, ...(d || {}) }; };
  const save = (uid, d) => S.put.run(uid, JSON.stringify(d)), err = (C, m) => ctx.send(C, { t: 'grderr', m }), ok = (C, m) => ctx.send(C, { t: 'grdok', m });
  const me = C => { const d = recOf(C.user.id), T = dayKey(now()); ctx.send(C, { t: 'grdme', m: { on: d.on, p: guardPost(d.sh), sh: d.sh, c: d.c, n: d.day === T ? d.n : 0, cut: d.cut, sv: d.sv, earned: d.earned, run: d.on && d.start ? Math.max(0, GUARD.mins * MIN - (now() - d.start)) : 0 } }); };
  const out = C => { const P = C.p; return P && P.has && !P.in ? P : null; };   // where the player stands, outside
  const raise = (uid, p0, d) => { const p1 = guardPost(d.sh); if (p1 > p0 && ctx.badge) ctx.badge(uid); return p1; };
  function handle(C, m) {
    const t = now(), T = dayKey(t), uid = C.user.id, d = recOf(uid), p0 = guardPost(d.sh);
    switch (m.a) {
      case 'info': return me(C);
      case 'join': {   // the first time, or a new place
        const c = m.c; if (!Number.isInteger(c) || !PLACES[c]) return; if (d.on && d.c === c) return me(C);
        if (d.start && !m.f && t - d.start < GUARD.mins * MIN) return err(C, 'Finish your shift first, then move.');
        const was = d.on; Object.assign(d, { on: 1, c, start: 0 }); save(uid, d); log('guard join', C.user.name, c);
        ok(C, `${was ? 'You are deployed to' : d.sh ? 'Welcome back! You are deployed to' : 'You are a security officer now! You are deployed to'}: ${PLACES[c][1]}.`); if (!was && ctx.badge) ctx.badge(uid); return me(C); }
      case 'start': {
        if (!d.on) return err(C, 'Ask for the work first: Guard Job on your phone.'); if (d.day === T && d.n >= GUARD.perDay) return err(C, 'You have worked your four shifts today. Come back tomorrow.');
        const P = out(C), [, name, x, z] = PLACES[d.c] || []; if (!P || !name || (x !== null && Math.hypot(P.x - x, P.z - z) > GUARD.reach)) return err(C, `Go to your post: ${name || 'pick a place first'}.`);
        Object.assign(d, { start: t, x: P.x, z: P.z }); save(uid, d); return ctx.send(C, { t: 'grdshift', ms: GUARD.mins * MIN, c: d.c, n: (d.day === T ? d.n : 0) + 1 }); }
      case 'end': {
        if (!d.on || !d.start) return err(C, 'You have no shift running.'); const s = d.start; d.start = 0;
        if (t - s > GUARD.mins * MIN + GUARD.late) { save(uid, d); return err(C, 'That shift is too old. Start a new one.'); }
        const P = out(C); if (!P || Math.hypot(P.x - d.x, P.z - d.z) > GUARD.near) { save(uid, d); return err(C, 'You left your post. This shift is not paid.'); }
        const mi = Math.min(GUARD.mins, Math.floor((t - s + 1500) / MIN)); if (mi < 1) { save(uid, d); return err(C, 'You left before the first minute was done. No pay.'); }
        if (d.day !== T) { d.day = T; d.n = 0; } if (d.n >= GUARD.perDay) { save(uid, d); return me(C); }
        const of = Number.isInteger(m.of) && m.of > 0 && m.of <= 20 ? m.of : 1, good = Number.isInteger(m.ok) ? Math.max(0, Math.min(of, m.ok)) : 0, cut = d.cut > 0, full = mi >= GUARD.full, pay = guardPay(p0, mi, good / of, cut);
        d.n++; if (full) { d.sh++; if (cut) d.cut--; } d.earned += pay; save(uid, d); const p1 = raise(uid, p0, d);
        ctx.give(C, pay, 'guard wage'); ctx.send(C, { t: 'grdpaid', pay, mi, n: d.n, ok: good, of, full: full ? 1 : 0, cut: cut ? 1 : 0, left: d.cut, p: p1, up: p1 > p0 ? GUARD.posts[p1][0] : '' });
        log('guard shift', C.user.name, d.sh, pay); if (ctx.worked) ctx.worked(C); return me(C); }
      case 'save': {   // somebody saved from kidnappers ('kid') or from robbers on the road ('rob')
        if (!d.on || !Object.hasOwn(GUARD.save, m.k) || !out(C)) return; if (t - d.st < GUARD.saveGap) return;
        if (d.sday !== T) { d.sday = T; d.sn = 0; } if (d.sn >= GUARD.saveDay) return;
        const pay = savePay(p0, m.k); d.st = t; d.sn++; d.sv++; d.sh++; d.earned += pay; save(uid, d); const p1 = raise(uid, p0, d);
        ctx.give(C, pay, 'guard rescue'); ctx.send(C, { t: 'grdsaved', k: m.k, pay, p: p1, up: p1 > p0 ? GUARD.posts[p1][0] : '' }); log('guard rescue', C.user.name, m.k, pay); return me(C); }
      case 'kill': {   // an innocent person is dead: the shift is over without pay, and the pay is cut
        if (!d.on || t - d.kt < 10e3) return; Object.assign(d, { kt: t, start: 0, cut: GUARD.cutShifts }); save(uid, d); log('guard killed', C.user.name); ctx.send(C, { t: 'grdcut', n: d.cut }); return me(C); }
      case 'quit': if (!d.on) return; Object.assign(d, { on: 0, start: 0 }); save(uid, d); if (ctx.badge) ctx.badge(uid); return me(C);
    }
  }
  return { handle, hello: me, recOf, post: uid => { const d = recOf(uid); return d.on ? guardPost(d.sh) : -1; } };
}
