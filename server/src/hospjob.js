// Doctor and nurse, one career: ten posts, from Nursing Aide to Head Doctor, in the two hospitals of Lagos.
//
// Anybody may apply, everybody starts as a Nursing Aide. A full day is four shifts; each shift pays a quarter of the post's day.
// A shift is real work in the hospital (the game gives it: temperature, sending people to the right place, medicine, bandages,
// blood tests, finding out what is wrong, the ward round, helping in surgery, surgery, running the hospital). Work done badly
// pays less, never under 60%. Shifts bring the next post by themselves. The pay is decided here and nowhere else.
import { dayKey } from './banker.js';
const K = 1e3, M = 1e6;
export const HOSPJOB = {
  // name, shifts to reach it, pay for a full day, the kind of work
  posts: [['Nursing Aide', 0, 400 * K, 'temp'], ['Student Nurse', 4, 600 * K, 'triage'], ['Staff Nurse', 9, 900 * K, 'medicine'], ['Senior Nurse', 15, 1.4 * M, 'bandage'], ['Laboratory Scientist', 22, 2.1 * M, 'lab'],
    ['House Doctor', 30, 3.2 * M, 'diagnose'], ['Ward Doctor', 40, 4.8 * M, 'round'], ['Senior Doctor', 52, 7 * M, 'assist'], ['Surgeon', 66, 10 * M, 'surgery'], ['Head Doctor', 82, 14.5 * M, 'run']],
  perDay: 4, minMs: 45e3, open: 30 * 60e3, low: .6,
};
export const HOSPNAMES = ['LUTH Hospital', 'LASUTH Hospital'];
export const hospPost = sh => { let p = 0; HOSPJOB.posts.forEach(([, k], i) => { if (sh >= k) p = i; }); return p; };
export const hospPay = (p, ok = 1) => Math.round(HOSPJOB.posts[p][2] / HOSPJOB.perDay * (HOSPJOB.low + (1 - HOSPJOB.low) * Math.max(0, Math.min(1, ok))) / 1000) * 1000;

export function createHospJob({ db, now = () => Date.now(), log = () => {}, ctx }) {
  const raw = db.raw; raw.exec('CREATE TABLE IF NOT EXISTS hospjob(uid INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, data TEXT NOT NULL);');
  const S = { get: raw.prepare('SELECT data FROM hospjob WHERE uid=?'), put: raw.prepare('INSERT INTO hospjob(uid,data) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET data=excluded.data'),
    all: raw.prepare("SELECT b.uid, b.data, u.name FROM hospjob b JOIN users u ON u.id=b.uid WHERE json_extract(b.data,'$.on')=1 AND u.banned=0") };
  const recOf = uid => { const r = S.get.get(uid); let d = null; try { d = r ? JSON.parse(r.data) : null; } catch (e) { d = null; } return { on: 0, sh: 0, h: -1, day: '', n: 0, start: 0, earned: 0, t: 0, ...(d || {}) }; };
  let L0 = null, Lt = 0; const save = (uid, d) => { L0 = null; S.put.run(uid, JSON.stringify(d)); };
  const staff = () => { if (L0 && now() - Lt < 1e4 && now() >= Lt) return L0; const l = []; for (const r of S.all.all()) try { l.push({ uid: r.uid, n: r.name, d: { sh: 0, h: -1, t: 0, ...JSON.parse(r.data) } }); } catch (e) { /* a broken row works nowhere */ } Lt = now(); return L0 = l; };
  const err = (C, m) => ctx.err(C, 'hsp', m), ok = (C, m) => ctx.ok(C, 'hsp', m);
  const here = (C, h) => !ctx.at || ctx.at(C, HOSPNAMES[h]);
  function me(C) {
    const d = recOf(C.user.id), T = dayKey(now()), crew = d.on ? staff().filter(q => q.d.h === d.h && now() - q.d.t < 14 * 864e5) : [];
    ctx.send(C, { t: 'hspme', m: { on: d.on, p: hospPost(d.sh), sh: d.sh, h: d.h, n: d.day === T ? d.n : 0, earned: d.earned,
      crew: crew.sort((a, b) => b.d.sh - a.d.sh).slice(0, 40).map(q => ({ n: q.n, p: hospPost(q.d.sh), on: ctx.online.has(q.uid) ? 1 : 0 })) } });
  }
  function handle(C, m) {
    const t = now(), T = dayKey(t), uid = C.user.id, d = recOf(uid);
    switch (m.a) {
      case 'info': return me(C);
      case 'join': {
        const h = m.h; if (!Number.isInteger(h) || h < 0 || h >= HOSPNAMES.length) return; if (d.on && d.h === h) return me(C);
        const p = hospPost(d.sh), was = d.on, back = !d.on && d.sh > 0; Object.assign(d, { on: 1, h, start: 0, t }); save(uid, d); log('hospital join', C.user.name, h);
        ok(C, `${back ? 'Welcome back' : was ? 'You moved' : 'You got the job'}! ${HOSPNAMES[h]}. You are ${p === HOSPJOB.posts.length - 1 ? 'the' : 'a'} ${HOSPJOB.posts[p][0]}.`); if (ctx.badge) ctx.badge(uid); return me(C); }
      case 'start': {
        if (!d.on) return err(C, 'Apply for work in a hospital first: Hospital Job on your phone.'); if (!here(C, d.h)) return err(C, `Go to ${HOSPNAMES[d.h]} to work.`);
        if (d.day === T && d.n >= HOSPJOB.perDay) return err(C, 'You have worked your four shifts today. Come back tomorrow.');
        d.start = t; d.t = t; save(uid, d); const p = hospPost(d.sh); return ctx.send(C, { t: 'hspshift', p, k: HOSPJOB.posts[p][3], n: (d.day === T ? d.n : 0) + 1 }); }
      case 'stop': if (d.start) { d.start = 0; save(uid, d); } return;
      case 'end': {
        if (!d.on || !d.start) return err(C, 'You have no shift running.'); const w = t - d.start;
        if (w < HOSPJOB.minMs) return ctx.send(C, { t: 'hspwait', ms: HOSPJOB.minMs - w }); d.start = 0;   // very quick: the game asks again when the time is up
        if (w > HOSPJOB.open) { save(uid, d); return err(C, 'That shift is too old. Start a new one.'); } if (!here(C, d.h)) { save(uid, d); return err(C, 'You left the hospital. That shift is not paid.'); }
        if (d.day !== T) { d.day = T; d.n = 0; } if (d.n >= HOSPJOB.perDay) { save(uid, d); return err(C, 'You have worked your four shifts today. Come back tomorrow.'); }
        const of = Number.isInteger(m.of) && m.of > 0 && m.of <= 20 ? m.of : 1, good = Number.isInteger(m.ok) ? Math.max(0, Math.min(of, m.ok)) : 0, p0 = hospPost(d.sh), pay = hospPay(p0, good / of); d.n++; d.sh++; d.t = t; d.earned += pay; save(uid, d); const p1 = hospPost(d.sh);
        ctx.give(C, pay, 'hospital wage'); ctx.send(C, { t: 'hsppaid', pay, n: d.n, ok: good, of, p: p1, up: p1 > p0 ? HOSPJOB.posts[p1][0] : '' }); log('hospital shift', C.user.name, d.sh, pay); if (ctx.worked) ctx.worked(C); if (p1 > p0 && ctx.badge) ctx.badge(uid); return me(C); }
      case 'quit': if (!d.on) return; Object.assign(d, { on: 0, start: 0 }); save(uid, d); log('hospital quit', C.user.name); if (ctx.badge) ctx.badge(uid); return me(C);
    }
  }
  return { handle, hello: me, recOf, post: uid => { const d = recOf(uid); return d.on ? hospPost(d.sh) : -1; } };
}
