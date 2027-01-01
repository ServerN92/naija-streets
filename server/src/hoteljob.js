// Working in a hotel: ten posts, from Cleaner to Hotel Manager, in the four hotels of Lagos.
//
// Anybody may apply, everybody starts as a Cleaner. A full day is four shifts; each shift pays a quarter of the post's day.
// A shift is real work in the hotel (the game gives it: mop the lobby, make rooms ready, carry bags, serve food, the front
// desk, check rooms, settle complaints). Work done badly pays less, never under 60%. Shifts bring the next post by themselves.
// Eko Grand takes nobody below Receptionist and pays half as much again.
// A manager also gets a part of every room a player books in their hotel. The game pays it: the guest loses nothing.
import { dayKey } from './banker.js';
const K = 1e3, M = 1e6;
export const HOTELJOB = {
  // name, shifts to reach it, pay for a full day, the kind of work
  posts: [['Cleaner', 0, 300 * K, 'clean'], ['Room Cleaner', 4, 400 * K, 'rooms'], ['Porter', 8, 550 * K, 'bags'], ['Room Service Waiter', 13, 750 * K, 'serve'], ['Front Desk Clerk', 19, 1.1 * M, 'desk'],
    ['Receptionist', 27, 1.6 * M, 'pay'], ['Senior Receptionist', 36, 2.4 * M, 'pay'], ['Supervisor', 46, 3.6 * M, 'check'], ['Assistant Manager', 58, 5.5 * M, 'guests'], ['Hotel Manager', 72, 9 * M, 'guests']],
  perDay: 4, minMs: 45e3, open: 30 * 60e3, grand: 5, grandPay: 1.5, low: .6, share: .05, seen: 20e3,
};
export const HOTELNAMES = ['Mushin Grand Hotel', 'Oduduwa Royal Hotel', 'Idi-Araba Suites', 'Eko Grand Hotel'];
export const inHotel = room => HOTELNAMES.some(n => String(room || '').startsWith(n));   // the lobby, the floors, the rooms and the lounge bar: people work here, so no chat, only faces
export const FACES = 4;   // laugh, smile, love, wrinkled (src/faces.js has the same order)
// what a night costs in each (the game's own prices, hoteljob.test.js): only such a payment counts for the manager's part
const ROOMS = [60, 90, 120, 250, 500, 750, 2000], near5 = k => ROOMS.map(p => Math.round(p * k / 5) * 5 * K);
export const HOTELPRICES = [near5(1), near5(1.2), near5(.8), [2.5, 4, 6.5, 10, 15, 25, 40, 80, 150, 300].map(p => p * M)];
const TOP = HOTELJOB.posts.length - 1, GRAND = 3;
export const hotelPost = sh => { let p = 0; HOTELJOB.posts.forEach(([, k], i) => { if (sh >= k) p = i; }); return p; };
export const shiftPay = (p, h, ok = 1) => Math.round(HOTELJOB.posts[p][2] / HOTELJOB.perDay * (h === GRAND ? HOTELJOB.grandPay : 1) * (HOTELJOB.low + (1 - HOTELJOB.low) * ok) / 1000) * 1000;

export function createHotelJob({ db, now = () => Date.now(), log = () => {}, ctx }) {
  const raw = db.raw; raw.exec('CREATE TABLE IF NOT EXISTS hoteljob(uid INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, data TEXT NOT NULL);');
  const S = { get: raw.prepare('SELECT data FROM hoteljob WHERE uid=?'), put: raw.prepare('INSERT INTO hoteljob(uid,data) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET data=excluded.data'),
    all: raw.prepare("SELECT b.uid, b.data, u.name FROM hoteljob b JOIN users u ON u.id=b.uid WHERE json_extract(b.data,'$.on')=1 AND u.banned=0") };
  const recOf = uid => { const r = S.get.get(uid); let d = null; try { d = r ? JSON.parse(r.data) : null; } catch (e) { d = null; } return { on: 0, sh: 0, h: -1, day: '', n: 0, start: 0, earned: 0, t: 0, ...(d || {}) }; };
  let L0 = null, Lt = 0; const save = (uid, d) => { L0 = null; S.put.run(uid, JSON.stringify(d)); };
  const staff = () => { if (L0 && now() - Lt < 1e4 && now() >= Lt) return L0; const l = []; for (const r of S.all.all()) try { l.push({ uid: r.uid, n: r.name, d: { sh: 0, h: -1, t: 0, ...JSON.parse(r.data) } }); } catch (e) { /* a broken row works nowhere */ } Lt = now(); return L0 = l; };
  const err = (C, m) => ctx.err(C, 'htl', m), ok = (C, m) => ctx.ok(C, 'htl', m);
  const here = (C, h) => !ctx.at || ctx.at(C, HOTELNAMES[h]);
  function me(C) {
    const d = recOf(C.user.id), T = dayKey(now()), crew = d.on ? staff().filter(q => q.d.h === d.h && now() - q.d.t < 14 * 864e5) : [];
    ctx.send(C, { t: 'htlme', m: { on: d.on, p: hotelPost(d.sh), sh: d.sh, h: d.h, n: d.day === T ? d.n : 0, earned: d.earned,
      crew: crew.sort((a, b) => b.d.sh - a.d.sh).slice(0, 40).map(q => ({ n: q.n, p: hotelPost(q.d.sh), on: ctx.online.has(q.uid) ? 1 : 0 })) } });
  }
  // a player paid for a room: the managers of that hotel share a part of it
  function booked(C, h) {
    const n = ctx.spent ? ctx.spent(C, HOTELJOB.seen) : 0; if (!HOTELPRICES[h].includes(n)) return;
    const L = staff().filter(q => q.d.h === h && q.uid !== C.user.id && hotelPost(q.d.sh) === TOP && now() - q.d.t < 7 * 864e5); if (!L.length) return;
    const part = Math.floor(n * HOTELJOB.share / L.length / 100) * 100; if (!(part > 0)) return;
    for (const q of L) { const D = ctx.online.get(q.uid), d = recOf(q.uid); d.earned += part; save(q.uid, d); if (D && D.user) { ctx.give(D, part, 'hotel share'); ctx.send(D, { t: 'htlshare', n: C.user.name, x: part }); } else if (ctx.credit) ctx.credit(q.uid, part, 'hotel share', `Your hotel: ${C.user.name} booked a room`); }
  }
  function handle(C, m) {
    const t = now(), T = dayKey(t), uid = C.user.id, d = recOf(uid);
    switch (m.a) {
      case 'info': return me(C);
      case 'join': {
        const h = m.h; if (!Number.isInteger(h) || h < 0 || h >= HOTELNAMES.length) return; if (d.on && d.h === h) return me(C);
        const p = hotelPost(d.sh); if (h === GRAND && p < HOTELJOB.grand) return err(C, `Eko Grand takes only a ${HOTELJOB.posts[HOTELJOB.grand][0]} and above. Start in a Mushin hotel.`);
        const was = d.on, back = !d.on && d.sh > 0; Object.assign(d, { on: 1, h, start: 0, t }); save(uid, d); log('hotel join', C.user.name, h);
        ok(C, `${back ? 'Welcome back' : was ? 'You moved' : 'You got the job'}! ${HOTELNAMES[h]}. You are ${/^[AEIO]/.test(HOTELJOB.posts[p][0]) ? 'an' : 'a'} ${HOTELJOB.posts[p][0]}.`); if (ctx.badge) ctx.badge(uid); return me(C); }
      case 'start': {
        if (!d.on) return err(C, 'Apply for work in a hotel first: Hotel Job on your phone.'); if (!here(C, d.h)) return err(C, `Go to ${HOTELNAMES[d.h]} to work.`);
        if (d.day === T && d.n >= HOTELJOB.perDay) return err(C, 'You have worked your four shifts today. Come back tomorrow.');
        d.start = t; d.t = t; save(uid, d); const p = hotelPost(d.sh); return ctx.send(C, { t: 'htlshift', p, k: HOTELJOB.posts[p][3], n: (d.day === T ? d.n : 0) + 1 }); }
      case 'stop': if (d.start) { d.start = 0; save(uid, d); } return;
      case 'end': {
        if (!d.on || !d.start) return err(C, 'You have no shift running.'); const w = t - d.start;
        if (w < HOTELJOB.minMs) return ctx.send(C, { t: 'htlwait', ms: HOTELJOB.minMs - w }); d.start = 0;   // very quick: the game asks again when the time is up
        if (w > HOTELJOB.open) { save(uid, d); return err(C, 'That shift is too old. Start a new one.'); } if (!here(C, d.h)) { save(uid, d); return err(C, 'You left the hotel. That shift is not paid.'); }
        if (d.day !== T) { d.day = T; d.n = 0; } if (d.n >= HOTELJOB.perDay) { save(uid, d); return; }
        const of = Number.isInteger(m.of) && m.of > 0 && m.of <= 20 ? m.of : 1, good = Number.isInteger(m.ok) ? Math.max(0, Math.min(of, m.ok)) : 0, p0 = hotelPost(d.sh), pay = shiftPay(p0, d.h, good / of); d.n++; d.sh++; d.t = t; d.earned += pay; save(uid, d); const p1 = hotelPost(d.sh);
        ctx.give(C, pay, 'hotel wage'); ctx.send(C, { t: 'htlpaid', pay, n: d.n, ok: good, of, p: p1, up: p1 > p0 ? HOTELJOB.posts[p1][0] : '' }); log('hotel shift', C.user.name, d.sh, pay); if (ctx.worked) ctx.worked(C); if (p1 > p0 && ctx.badge) ctx.badge(uid); return me(C); }
      case 'book': { const h = m.h; if (Number.isInteger(h) && h >= 0 && h < HOTELNAMES.length) booked(C, h); return; }
      case 'quit': if (!d.on) return; Object.assign(d, { on: 0, start: 0 }); save(uid, d); log('hotel quit', C.user.name); if (ctx.badge) ctx.badge(uid); return me(C);
    }
  }
  return { handle, hello: me, recOf, post: uid => { const d = recOf(uid); return d.on ? hotelPost(d.sh) : -1; } };
}
