// The nannies of the schools. The children do not keep their class clean, and a dirty class makes a teacher's work harder
// (server/src/teacher.js). A nanny cleans three classes a real day: the floor, the desks, the board, new rubbish that falls
// while she works, and small things the children need (muddy hands, a lost shoe). She gets the class of a real teacher first,
// the one the Principal sent her to or else the dirtiest; when every class is clean or nobody teaches, a class of the school.
// The server makes the work, marks the help for the children and the time; what she reaches before the bell is what she is
// paid for, never under half. Good work (80% and up) brings the next post.
import { dayKey } from './banker.js';
const K = 1e3, M = 1e6;
export const NANNY = {
  back: 90e3,   // so long a class waits for a phone that lost the line
  // name, good cleanings to reach it, pay for a full day
  posts: [['Nanny Helper', 0, 300 * K], ['Nanny', 6, 700 * K], ['Senior Nanny', 18, 1.6 * M], ['Head Nanny', 39, 3.6 * M], ['School Matron', 72, 8 * M]],
  perDay: 3, good: 80, low: .5, bell: 210e3, slack: 6e3, task: 1300, care: 3, drops: 3, desks: 3, hold: 8 * 60e3,
};
// what a child needs from the nanny: [what you see, [kind and right, lazy, wrong]]. Nobody shouts at a child here.
export const NEEDS = {
  mud: ['has muddy hands', 'Wash them with soap and water', 'Wipe them on the shirt', 'Leave them like that'],
  nose: ['has a runny nose', 'Clean it with a tissue', 'Use the sleeve', 'Look away'],
  shoe: ['lost a shoe', 'Find it and help to wear it', 'Walk with one shoe', 'Say it is not your work'],
  water: ['is thirsty', 'Bring a clean cup of water', 'Wait till break time', 'Drink from the bucket'],
  knee: ['has a small cut on the knee', 'Clean it and put a plaster', 'Blow on it', 'Say it is nothing'],
  button: ['has an open button', 'Close the button gently', 'Say do it yourself', 'Laugh about it'],
};
const NK = Object.keys(NEEDS), TOP = NANNY.posts.length - 1;
export const nannyPost = sh => { let p = 0; NANNY.posts.forEach(([, k], i) => { if (sh >= k) p = i; }); return Math.min(p, TOP); };
export const nannyPay = (p, part = 1) => Math.round(NANNY.posts[p][2] / NANNY.perDay * (NANNY.low + (1 - NANNY.low) * part) / 1000) * 1000;
// how many dirty places lie on the floor of a class that is so clean (0 to 100)
export const floorOf = cl => Math.max(5, Math.min(11, Math.ceil((100 - cl) / 8)));

export function createNanny({ db, now = () => Date.now(), rnd = Math.random, log = () => {}, ctx }) {
  const raw = db.raw; raw.exec('CREATE TABLE IF NOT EXISTS nanny(uid INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, data TEXT NOT NULL);');
  const S = { get: raw.prepare('SELECT data FROM nanny WHERE uid=?'), put: raw.prepare('INSERT INTO nanny(uid,data) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET data=excluded.data') };
  // sh: good cleanings (they bring the post), all: every cleaning
  const recOf = uid => { const r = S.get.get(uid); let d = null; try { d = r ? JSON.parse(r.data) : null; } catch (e) { d = null; } return { on: 0, sh: 0, all: 0, day: '', n: 0, earned: 0, ...(d || {}) }; };
  const save = (uid, d) => S.put.run(uid, JSON.stringify(d)), err = (C, m) => ctx.err(C, 'nny', m), ok = (C, m) => ctx.ok(C, 'nny', m);
  const shuffle = l => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const live = new Map();   // nanny -> the class she cleans now
  // a phone that loses the line for a moment (a tunnel, a call, the screen off) keeps its class for this long
  const tidyUp = () => { for (const [u, L] of live) if (L.gone && now() - L.gone > NANNY.back) live.delete(u); };
  function hello(C) { tidyUp(); const L = C.user && live.get(C.user.id); if (L) L.gone = 0; return me(C); }
  const taken = uid => { for (const L of live.values()) if (L.u && L.u === uid && now() - L.t0 < NANNY.hold) return true; return false; };
  function me(C) {
    const d = recOf(C.user.id), T = dayKey(now());
    ctx.send(C, { t: 'nnyme', m: { on: d.on, w: live.has(C.user.id) ? 1 : 0, p: nannyPost(d.sh), sh: d.sh, all: d.all, n: d.day === T ? d.n : 0, earned: d.earned, wait: ctx.teach.dirty().filter(q => q.uid !== C.user.id && !taken(q.uid)).slice(0, 5).map(q => ({ n: q.n, c: q.c, cl: q.cl, fl: q.fl })) } });
  }
  function handle(C, m) {
    const uid = C.user.id, t = now(), T = dayKey(t), d = recOf(uid), L = live.get(uid); if (L) L.gone = 0;
    switch (m.a) {
      case 'info': return me(C);
      case 'join': { if (d.on) return me(C); const b = ctx.busy && ctx.busy(uid); if (b) return err(C, b); d.on = 1; save(uid, d); log('nanny join', C.user.name);
        ok(C, d.all ? `Welcome back! You are ${nannyPost(d.sh) ? 'a ' + NANNY.posts[nannyPost(d.sh)][0] : 'a Nanny Helper'}.` : 'You got the job! Go to any school. The children need a clean class.'); if (ctx.badge) ctx.badge(uid); return me(C); }
      case 'quit': if (!d.on) return; live.delete(uid); d.on = 0; save(uid, d); log('nanny quit', C.user.name); if (ctx.badge) ctx.badge(uid); return me(C);
      case 'start': {
        if (!d.on) return err(C, 'Become a nanny first: School Nanny on your phone.'); if (ctx.school && !ctx.school(C)) return err(C, 'Go to a school to work.');
        if (d.day === T && d.n >= NANNY.perDay) return err(C, 'You have cleaned your three classes today. Come back tomorrow.');
        live.delete(uid); tidyUp(); const q = ctx.teach.dirty().find(x => x.uid !== uid && !taken(x.uid)) || ctx.teach.spare(), s = floorOf(q.cl), kid = shuffle(Array.from({ length: 20 }, (_, i) => i)), kinds = shuffle(NK);
        const N = { u: q.uid, c: q.c, t0: t, work: s + NANNY.drops + NANNY.desks + 1, need: kid.slice(0, NANNY.care).map((k, i) => ({ k, K: kinds[i], o: shuffle([0, 1, 2]), r: -1 })) }; live.set(uid, N);
        return ctx.send(C, { t: 'nnygo', no: (d.day === T ? d.n : 0) + 1, who: q.n, c: q.c, cl: q.cl, fl: q.fl, kids: q.kids, f: q.f, s, drops: NANNY.drops, dk: kid.slice(8, 8 + NANNY.desks), bell: NANNY.bell, need: N.need.map(n => ({ k: n.k, K: n.K, x: NEEDS[n.K][0], o: n.o.map(i => NEEDS[n.K][1 + i]) })) }); }
      case 'need': { const n = L && Number.isInteger(m.i) ? L.need[m.i] : null; if (!n || ![0, 1, 2].includes(m.v)) return; if (n.r < 0) n.r = n.o[m.v];   /* (asked again after a lost line: the first answer stays) */ return ctx.send(C, { t: 'nnyr', i: m.i, ok: n.r }); }
      case 'stop': live.delete(uid); return me(C);
      case 'end': {
        if (!L) return err(C, 'You have no class to clean now.'); live.delete(uid); const w = t - L.t0;
        if (w > NANNY.hold || ctx.at && !ctx.at(C)) { err(C, 'You left the class. That cleaning is not paid.'); return me(C); }
        if (d.day !== T) { d.day = T; d.n = 0; } if (!d.on || d.n >= NANNY.perDay) return me(C);
        const most = Math.floor(w / NANNY.task), did = Number.isInteger(m.ok) ? Math.max(0, Math.min(L.work, most, m.ok)) : 0, kind = L.need.reduce((s, n) => s + (n.r === 0 ? 1 : n.r === 1 ? .4 : 0), 0), part = (did + kind) / (L.work + L.need.length), pc = Math.round(part * 100), p0 = nannyPost(d.sh);
        if (pc < 10) { err(C, 'You did not clean anything. Nothing is paid.'); return me(C); }
        const pay = nannyPay(p0, part), good = pc >= NANNY.good; d.n++; d.all++; if (good) d.sh++; d.earned += pay; save(uid, d); const p1 = nannyPost(d.sh), cl = L.u ? ctx.teach.cleaned(L.u, did / L.work, C.user.name) : -1;
        ctx.give(C, pay, 'nanny wage'); log('nanny class', C.user.name, L.u, pc, pay); ctx.send(C, { t: 'nnypaid', pay, n: d.n, pc, good: good ? 1 : 0, did, of: L.work, kind: L.need.filter(n => n.r === 0).length, p: p1, up: p1 > p0 ? NANNY.posts[p1][0] : '', cl });
        if (ctx.worked) ctx.worked(C); if (p1 > p0 && ctx.badge) ctx.badge(uid); return me(C); }
    }
  }
  return { handle, hello, bye: C => { const L = C.user && live.get(C.user.id), o = L && ctx.online.get(C.user.id); if (L && (!o || o === C)) L.gone = now(); }, recOf, post: uid => { const d = recOf(uid); return d.on ? nannyPost(d.sh) : -1; } };
}
