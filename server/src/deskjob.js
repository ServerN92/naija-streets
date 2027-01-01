// The work of a school certificate: a tailor, a cook, a decorator, a developer, a business officer, a lawyer, a doctor at the
// clinic's desk. One place of work for each. You go there, take your own post and start; the time of the shift runs while you
// are in the building and working, and when it is over you are paid. Nothing to answer, nothing to win.
//
// A full day is four shifts over all the careers together and pays what the certificate always paid (server/src/school.js: its
// pay and its four ranks; four shifts are one day there, so the promotions come after the same number of days as before).
// The clock is here: a beat adds the time only while the player is online, in the place and at work. Standing up, going out,
// a dropped line or a reload stop it, and the time already worked today stays. A shift that is not full pays nothing.
import { dayKey } from './banker.js';
export const DESK = { perDay: 4, shiftMs: 2 * 60e3, step: 8e3 };   // step: the longest time one beat may add
// the place of each career: its name over the door and at the start of the room's name
export const DESKS = { fashion: 'Ankara Design House', catering: 'Naija Kitchen Hall', interior: 'Homely Interiors Studio', computer: 'Naija Tech Hub', business: 'Lagos Business Centre', law: 'Justice Chambers', medicine: 'Crown Clinic Office' };
const IDS = Object.keys(DESKS), has = k => typeof k === 'string' && Object.hasOwn(DESKS, k);

export function createDeskJob({ db, now = () => Date.now(), log = () => {}, ctx }) {
  const raw = db.raw; raw.exec('CREATE TABLE IF NOT EXISTS deskjob(uid INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, data TEXT NOT NULL);');
  const S = { get: raw.prepare('SELECT data FROM deskjob WHERE uid=?'), put: raw.prepare('INSERT INTO deskjob(uid,data) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET data=excluded.data'),
    all: raw.prepare("SELECT b.uid, b.data, u.name FROM deskjob b JOIN users u ON u.id=b.uid WHERE json_extract(b.data,'$.on')=1 AND u.banned=0") };
  // on, k: the career; day, n: shifts finished that day (by: for each career); ms: time worked in the shift that is not finished; rem: shifts since the last full day, for each career
  const recOf = uid => { const r = S.get.get(uid); let d = null; try { d = r ? JSON.parse(r.data) : null; } catch (e) { d = null; } return { on: 0, k: '', day: '', n: 0, ms: 0, earned: 0, t: 0, ...(d || {}), rem: { ...((d && d.rem) || {}) } }; };
  let L0 = null, Lt = 0; const save = (uid, d) => { L0 = null; S.put.run(uid, JSON.stringify(d)); };
  const staff = () => { if (L0 && now() - Lt < 1e4 && now() >= Lt) return L0; const l = []; for (const r of S.all.all()) try { l.push({ uid: r.uid, n: r.name, d: { t: 0, ...JSON.parse(r.data) } }); } catch (e) { /* a broken row works nowhere */ } Lt = now(); return L0 = l; };
  const run = new Map();   // uid -> { last, kept }: whose clock is running now (never written down: after a restart they start again with the time they had)
  const err = (C, m) => ctx.err(C, 'dsk', m), ok = (C, m) => ctx.ok(C, 'dsk', m);
  const here = (C, k) => ctx.at(C, DESKS[k]);
  const fresh = (d, T) => { if (d.day !== T) { d.day = T; d.n = 0; d.ms = 0; d.by = {}; } return d; };
  const doneOf = (uid, d, T) => (d.day === T ? d.n : 0) >= DESK.perDay || ((d.day !== T || !d.n) && ctx.school.worked(uid, T));   // (worked: the old one-hour work of this same day, from before the shifts)
  function me(C, d = recOf(C.user.id)) {
    const uid = C.user.id, T = dayKey(now()), own = ctx.school.certs(uid).filter(has), on = d.on && own.includes(d.k) ? 1 : 0, crew = on ? staff().filter(q => q.d.k === d.k && now() - q.d.t < 14 * 864e5) : [];
    ctx.send(C, { t: 'dskme', m: { on, k: d.k, n: doneOf(uid, d, T) ? DESK.perDay : d.day === T ? d.n : 0, ms: d.day === T ? d.ms : 0, run: run.has(uid) ? 1 : 0, len: DESK.shiftMs, earned: d.earned,
      own: own.map(k => { const i = ctx.school.post(uid, k); return { k, title: i.title, p: i.p, days: i.n, next: i.next, rem: d.rem[k] | 0, pay: i.pay, out: ctx.sacked && ctx.sacked(uid, k) ? 1 : 0 }; }),
      crew: crew.map(q => ({ n: q.n, p: ctx.school.post(q.uid, q.d.k).p, title: ctx.school.post(q.uid, q.d.k).title, on: ctx.online.has(q.uid) ? 1 : 0 })).sort((a, b) => b.p - a.p).slice(0, 40) } });
  }
  function halt(uid, d) { if (run.delete(uid) && d) save(uid, d); }
  // the time since the last beat; a full shift is paid at once
  function beat(C, d, gone = false) {
    const uid = C.user.id, r = run.get(uid); if (!r) return d; const t = now(), T = dayKey(t); if (d.day !== T) { fresh(d, T); r.last = t; save(uid, d); }   // (midnight: a new day, a new first shift)
    if (!gone && !here(C, d.k)) { halt(uid, d); ctx.send(C, { t: 'dskstop', ms: d.ms, why: 'out' }); return d; }
    d.ms = Math.min(DESK.shiftMs, d.ms + Math.max(0, Math.min(DESK.step, t - r.last))); r.last = t; if (d.ms >= DESK.shiftMs) pay(C, d, T); else if (t - r.kept >= 1e4) { r.kept = t; save(uid, d); } else r.d = d;
    return d;
  }
  function pay(C, d, T) {
    const uid = C.user.id, k = d.k, i = ctx.school.post(uid, k), n = Math.round(i.pay / DESK.perDay); run.delete(uid); d.ms = 0; d.n++; d.by = { ...d.by, [k]: ((d.by || {})[k] | 0) + 1 }; d.t = now(); d.earned += n; d.rem[k] = (d.rem[k] | 0) + 1; const full = d.rem[k] >= DESK.perDay; if (full) d.rem[k] = 0; save(uid, d);
    const up = ctx.school.day(C, k, full, d.n >= DESK.perDay ? T : ''); ctx.give(C, n, 'work ' + k); log('desk shift', C.user.name, k, n); if (ctx.worked) ctx.worked(C, k, 1 / DESK.perDay);
    ctx.send(C, { t: 'dskpaid', k, pay: n, n: d.n, left: DESK.perDay - d.n, up }); if (up && ctx.badge) ctx.badge(uid); me(C, d);
  }
  const now_ = uid => { const r = run.get(uid); return (r && r.d) || recOf(uid); };   // the record with the seconds of this shift in it
  function handle(C, m) {
    const uid = C.user.id, t = now(), T = dayKey(t); let d = now_(uid);
    switch (m.a) {
      case 'info': if (run.has(uid)) d = beat(C, d); return me(C, d);
      case 'join': {
        if (!has(m.k)) return; if (!ctx.school.certs(uid).includes(m.k)) return err(C, 'You need the school certificate for that work. Apply at any school.');
        if (ctx.sacked && ctx.sacked(uid, m.k)) return err(C, 'The boss sacked you from that work. You can come back tomorrow.');
        if (d.on && d.k === m.k) return me(C, d); if (run.has(uid)) { d = beat(C, d); halt(uid, d); }
        if (d.k !== m.k) d.ms = 0; Object.assign(d, { on: 1, k: m.k, t }); save(uid, d); log('desk join', C.user.name, m.k); const i = ctx.school.post(uid, m.k);
        ok(C, `You have a post at ${DESKS[m.k]}. You are ${/^[aeiou]/i.test(i.title) ? 'an' : 'a'} ${i.title}.`); if (ctx.badge) ctx.badge(uid); return me(C, d); }
      case 'start': {
        if (!d.on || !ctx.school.certs(uid).includes(d.k)) return err(C, 'Take a post first: Office Job on your phone.'); if (!here(C, d.k)) return err(C, `Go to ${DESKS[d.k]} to work.`);
        if (run.has(uid)) { d = beat(C, d); if (run.has(uid)) ctx.send(C, { t: 'dskrun', k: d.k, ms: d.ms, n: d.n + 1 }); return; }
        if (ctx.sacked && ctx.sacked(uid, d.k)) return err(C, 'The boss sacked you from this work. You can come back tomorrow.');
        if (doneOf(uid, d, T)) return err(C, 'Work is over for today. Come back tomorrow.'); const b = ctx.busy ? ctx.busy(uid, d.k) : ''; if (b) return err(C, b);
        fresh(d, T); d.t = t; save(uid, d); run.set(uid, { last: t, kept: t, d }); return ctx.send(C, { t: 'dskrun', k: d.k, ms: d.ms, n: d.n + 1 }); }
      case 'stop': if (!run.has(uid)) return; d = beat(C, d); if (run.has(uid)) { halt(uid, d); ctx.send(C, { t: 'dskstop', ms: d.ms, why: 'up' }); } return me(C, d);
      case 'quit': if (!d.on) return; if (run.has(uid)) { d = beat(C, d); run.delete(uid); } Object.assign(d, { on: 0 }); save(uid, d); log('desk quit', C.user.name); if (ctx.badge) ctx.badge(uid); return me(C, d);
    }
  }
  function tick() { for (const uid of [...run.keys()]) { const C = ctx.online.get(uid); if (!C || !C.user) { halt(uid, now_(uid)); continue; } beat(C, now_(uid)); } }
  // the line dropped: what was worked up to now stays, the clock stops
  function bye(C) { const uid = C.user.id; if (run.has(uid)) { const d = beat(C, now_(uid), true); halt(uid, d); } }
  return { handle, hello: C => me(C), tick, bye, recOf, today: (uid, k) => { const d = recOf(uid); return d.day === dayKey(now()) ? ((d.by || {})[k] | 0) : 0; },   // (shifts of one career today)
    post: uid => { const d = recOf(uid); return d.on && has(d.k) && ctx.school.certs(uid).includes(d.k) ? IDS.indexOf(d.k) * 4 + Math.max(0, ctx.school.post(uid, d.k).p) : -1; } };
}
