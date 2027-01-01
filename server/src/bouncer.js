// The club bouncer: a security man at the gate of a night club. Only at night.
//
// A night in the game runs from 20:00 to 05:00, about eight real minutes, and comes every two hours. You stand at the gate
// until the shift is over and are paid for every full hour you stood. Six hours or more count as a night's work, and nights
// bring the next post. People who make trouble and are sent away give a little more. Four nights a day, no more.
import { dayKey } from './banker.js';
import { DAY_MINUTES } from './clock.js';
const K = 1e3, M = 1e6, DAY = DAY_MINUTES * 60e3;
export const BOUNCER = {
  // name, nights to reach it, pay for a full night
  posts: [['New Guard', 0, 300 * K], ['Bouncer', 3, 450 * K], ['Senior Bouncer', 8, 650 * K], ['Head Bouncer', 15, 950 * K], ['Chief of Security', 25, 1.4 * M]],
  hours: 9, full: 6, perDay: 4, extra: .1, most: 3, near: 15, gbedu: 2,
};
export const CLUBS = ['Club Gbedu', 'Owambe Lounge'];   // the same order as in the game
const FROM = 108 * 60e3, TO = 116 * 60e3, HOUR = (TO - FROM) / BOUNCER.hours;   // 20:00 and 05:00 in a game day that starts at 06:00 (clock.js)
const inDay = t => ((t % DAY) + DAY) % DAY;
export const isNight = t => inDay(t) >= FROM && inDay(t) < TO, tillNight = t => { const m = inDay(t); return m < FROM ? FROM - m : m < TO ? 0 : DAY - m + FROM; }, tillDawn = t => isNight(t) ? TO - inDay(t) : 0;
export const bouncerPost = n => { let p = 0; BOUNCER.posts.forEach(([, k], i) => { if (n >= k) p = i; }); return p; };

export function createBouncer({ db, now = () => Date.now(), log = () => {}, ctx }) {
  const raw = db.raw; raw.exec('CREATE TABLE IF NOT EXISTS bouncer(uid INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, data TEXT NOT NULL);');
  const S = { get: raw.prepare('SELECT data FROM bouncer WHERE uid=?'), put: raw.prepare('INSERT INTO bouncer(uid,data) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET data=excluded.data') };
  const recOf = uid => { const r = S.get.get(uid); let d = null; try { d = r ? JSON.parse(r.data) : null; } catch (e) { d = null; } return { on: 0, sh: 0, c: -1, day: '', n: 0, night: 0, start: 0, x: 0, z: 0, earned: 0, ...(d || {}) }; };
  const save = (uid, d) => S.put.run(uid, JSON.stringify(d)), err = (C, m) => ctx.err(C, 'bnc', m), ok = (C, m) => ctx.ok(C, 'bnc', m), nightNo = t => Math.floor(t / DAY);
  const me = C => { const d = recOf(C.user.id), t = now(); ctx.send(C, { t: 'bncme', m: { on: d.on, p: bouncerPost(d.sh), sh: d.sh, c: d.c, n: d.day === dayKey(t) ? d.n : 0, done: isNight(t) && d.night === nightNo(t) ? 1 : 0, earned: d.earned } }); };
  function handle(C, m) {
    const t = now(), T = dayKey(t), uid = C.user.id, d = recOf(uid), p0 = bouncerPost(d.sh);
    switch (m.a) {
      case 'info': return me(C);
      case 'join': { const c = m.c; if (c !== 0 && c !== 1) return; if (d.on && d.c === c) return me(C); if (c === 0 && p0 < BOUNCER.gbedu) return err(C, `Club Gbedu takes only a ${BOUNCER.posts[BOUNCER.gbedu][0]} and above. Start at ${CLUBS[1]}.`);
        Object.assign(d, { on: 1, c, start: 0 }); save(uid, d); log('bouncer join', C.user.name, c); ok(C, `You got the job at ${CLUBS[c]}. Come at night, from 8 pm.`); if (ctx.badge) ctx.badge(uid); return me(C); }
      case 'start': {
        if (!d.on) return err(C, 'Ask for the work first: Security Job on your phone.'); if (!isNight(t)) return err(C, `The club opens at night. Come back in ${Math.max(1, Math.ceil(tillNight(t) / 60e3))} minutes.`);
        if (d.night === nightNo(t)) return err(C, 'Your work for this night is done. Come back next night.'); if (d.day === T && d.n >= BOUNCER.perDay) return err(C, 'You have worked four nights today. Rest and come back tomorrow.');
        if (tillDawn(t) < HOUR) return err(C, 'The night is nearly over. Come back next night.'); const P = C.p; if (!P || !P.has || P.in) return err(C, 'Stand at the gate of your club.');
        Object.assign(d, { start: t, x: P.x, z: P.z }); save(uid, d); return ctx.send(C, { t: 'bncshift', ms: tillDawn(t), hour: HOUR }); }
      case 'end': {
        if (!d.on || !d.start) return err(C, 'You have no shift running.'); const s = d.start; d.start = 0;
        if (nightNo(t) !== nightNo(s) && inDay(t) > 30 * 60e3) { save(uid, d); return err(C, 'That night is long past.'); }
        const P = C.p; if (!P || P.in || Math.hypot(P.x - d.x, P.z - d.z) > BOUNCER.near) { save(uid, d); return err(C, 'You were not at the gate. This night is not paid.'); }
        const dawn = s + tillDawn(s), h = Math.min(BOUNCER.hours, Math.floor((Math.min(t, dawn) - s + 1500) / HOUR)); if (h < 1) { save(uid, d); return err(C, 'You left before the first hour was done. No pay.'); }
        if (d.day !== T) { d.day = T; d.n = 0; } const k = Number.isInteger(m.k) ? Math.max(0, Math.min(BOUNCER.most, m.k)) : 0, pay = Math.round(BOUNCER.posts[p0][2] * h / BOUNCER.hours * (1 + BOUNCER.extra * k) / 1000) * 1000, night = h >= BOUNCER.full;
        d.night = nightNo(s); d.n++; if (night) d.sh++; d.earned += pay; save(uid, d); const p1 = bouncerPost(d.sh);
        ctx.give(C, pay, 'bouncer wage'); ctx.send(C, { t: 'bncpaid', pay, h, k, night: night ? 1 : 0, p: p1, up: p1 > p0 ? BOUNCER.posts[p1][0] : '' }); log('bouncer night', C.user.name, d.sh, pay); if (ctx.worked) ctx.worked(C); if (p1 > p0 && ctx.badge) ctx.badge(uid); return me(C); }
      case 'quit': if (!d.on) return; Object.assign(d, { on: 0, start: 0 }); save(uid, d); if (ctx.badge) ctx.badge(uid); return me(C);
    }
  }
  return { handle, hello: me, recOf, post: uid => { const d = recOf(uid); return d.on ? bouncerPost(d.sh) : -1; } };
}
