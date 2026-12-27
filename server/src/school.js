// School. You pay a course once, go to class once a day (Lagos day), sit through the lesson and answer three short
// questions; two right and the class counts. All classes done: the certificate, for life. With a certificate you can do
// one day of professional work a day (three small cases to decide; it pays by your answers and by how long you have done
// it), your hustle pays more (the game adds that: BOOST per certificate, three count) and the Central Bank pays more to
// people who read Business or Law. The server keeps the days, the questions and the answers, so nobody can fake any of it.
import { COURSES } from './courses.js';
export { COURSES };
export const SCH = { classMs: 40e3, workMs: 60e3, open: 15 * 60e3, ask: 3, pass: 2, again: 60e3, steps: [0, 5, 15, 30], mul: [1, 1.3, 1.7, 2.2], boost: .5, cbn: 1.5 };
const dayKey = t => new Date(t + 3600e3).toISOString().slice(0, 10);
export function createSchool({ db, now = () => Date.now(), rnd = Math.random, log = () => {}, ctx }) {
  const raw = db.raw;
  raw.exec('CREATE TABLE IF NOT EXISTS school(uid INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, data TEXT NOT NULL);');
  const S = { get: raw.prepare('SELECT data FROM school WHERE uid=?'), put: raw.prepare('INSERT INTO school(uid,data) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET data=excluded.data') };
  const get = uid => { let d = null; try { const r = S.get.get(uid); d = r ? JSON.parse(r.data) : null; } catch (e) { d = null; } return { c: '', n: 0, day: '', certs: {}, work: {}, wday: '', ...(d || {}) }; };
  const put = (uid, d) => S.put.run(uid, JSON.stringify(d));
  const has = k => typeof k === 'string' && Object.hasOwn(COURSES, k);
  const level = n => { let r = 0; SCH.steps.forEach((s, i) => { if (n >= s) r = i; }); return r; };
  const payOf = (k, n, right) => Math.round(COURSES[k].pay * SCH.mul[level(n)] * (.4 + .2 * right) / 1000) * 1000;
  const LIST = Object.entries(COURSES).map(([id, c]) => ({ id, n: c.n, e: c.e, days: c.days, fee: c.fee, pay: c.pay, uni: c.uni ? 1 : 0 }));
  function me(C, d = get(C.user.id)) {
    const t = now(), D = dayKey(t); ctx.send(C, { t: 'schme', m: { c: d.c, n: d.n, today: d.day === D ? 1 : 0, worked: d.wday === D ? 1 : 0, boost: SCH.boost, list: LIST,
      certs: Object.keys(d.certs).filter(has).map(id => { const n = d.work[id] || 0, L = level(n); return { id, t: d.certs[id], n, title: COURSES[id].titles[L], pay: payOf(id, n, SCH.ask), next: SCH.steps[L + 1] || 0 }; }) } }); }
  // the graduate sign everybody sees by the name: the best title they hold, and how many certificates
  const sign = d => { const L = Object.keys(d.certs).filter(has); if (!L.length) return ''; const b = L.reduce((a, k) => { const v = level(d.work[k] || 0), w = level(d.work[a] || 0); return v > w || (v === w && COURSES[k].pay > COURSES[a].pay) ? k : a; }); return `${COURSES[b].titles[level(d.work[b] || 0)]}|${L.length}`; };
  function wear(C, d) { if (!C.p) return; const e = sign(d); if ((C.p.ed || '') !== e) { C.p.ed = e; C.p.lv++; C.p.ver++; } }
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // one sitting: a lesson or a day of work (kept with the connection: leave and it is gone)
  function sit(C, kind, k) { C.sch = { kind, k, t: now(), qs: shuffle(COURSES[k].q.map((_, i) => i)).slice(0, SCH.ask), i: -1, right: 0, o: null }; ctx.send(C, { t: 'schsit', kind, k, ms: kind === 'class' ? SCH.classMs : SCH.workMs }); }
  function ask(C) { const s = C.sch, q = COURSES[s.k].q[s.qs[s.i]]; s.o = shuffle([1, 2, 3]); ctx.send(C, { t: 'schq', kind: s.kind, k: s.k, i: s.i + 1, n: SCH.ask, q: q[0], o: s.o.map(j => q[j]) }); }
  function finish(C, d) {
    const s = C.sch, uid = C.user.id, t = now(), D = dayKey(t); C.sch = null;
    if (s.kind === 'class') {
      if (d.c !== s.k || d.day === D) return me(C, d);
      if (s.right < SCH.pass) { C.schNo = t; me(C, d); return ctx.send(C, { t: 'schend', kind: 'class', k: s.k, ok: 0, right: s.right, of: SCH.ask }); }
      d.day = D; d.n++; const done = d.n >= COURSES[s.k].days; if (done) { d.certs[s.k] = t; d.c = ''; d.n = 0; log('school grad', C.user.name, s.k); }
      put(uid, d); me(C, d); if (done) { wear(C, d); if (ctx.broadcast) ctx.broadcast({ t: 'schnew', n: C.user.name, c: COURSES[s.k].n }); } return ctx.send(C, { t: 'schend', kind: 'class', k: s.k, ok: 1, right: s.right, of: SCH.ask, done: done ? 1 : 0, left: done ? 0 : COURSES[s.k].days - d.n });
    }
    if (!d.certs[s.k] || d.wday === D) return me(C, d);
    const n = d.work[s.k] || 0, pay = payOf(s.k, n, s.right), up = level(n + 1) > level(n) ? COURSES[s.k].titles[level(n + 1)] : '';
    d.wday = D; d.work[s.k] = n + 1; put(uid, d); ctx.give(C, pay, 'work ' + s.k); log('school work', C.user.name, s.k, pay); me(C, d); wear(C, d);
    if (ctx.worked) ctx.worked(C, s.k);
    ctx.send(C, { t: 'schend', kind: 'work', k: s.k, ok: 1, right: s.right, of: SCH.ask, pay, up });
  }
  function handle(C, m) {
    const uid = C.user.id, d = get(uid), t = now(), D = dayKey(t), err = s => ctx.err(C, 'sch', s);
    switch (m.a) {
      case 'me': return me(C, d);
      case 'enrol': {
        if (!has(m.k)) return; const c = COURSES[m.k];
        if (d.certs[m.k]) return err(`You have the ${c.n} certificate already.`);
        if (d.c) return err(`Finish ${COURSES[d.c] ? COURSES[d.c].n : 'your course'} first.`);
        if (!ctx.spend(C, c.fee, 'school ' + m.k)) return err(`The fee is ₦${c.fee.toLocaleString('en-NG')}. You don't have it.`);
        d.c = m.k; d.n = 0; put(uid, d); log('school enrol', C.user.name, m.k); me(C, d);
        return ctx.ok(C, 'sch', `Welcome to ${c.n}! ${c.days} classes, one a day. Take your seat for the first one.`);
      }
      case 'quit': if (!d.c) return; d.c = ''; d.n = 0; C.sch = null; put(uid, d); me(C, d); return ctx.ok(C, 'sch', 'You left the course.');
      case 'class':
        if (!has(d.c)) return err('Join a course at the registrar first.');
        if (d.day === D) return err('You have done today\'s class. Come back tomorrow.');
        if (C.schNo && t - C.schNo < SCH.again) return err(`Read your book small. Try again in ${Math.ceil((SCH.again - t + C.schNo) / 1000)} seconds.`);
        return sit(C, 'class', d.c);
      case 'work':
        if (!has(m.k) || !d.certs[m.k]) return err('You need the certificate for that work.');
        if (d.wday === D) return err('You have worked today. Come back tomorrow.');
        if (ctx.sacked && ctx.sacked(uid, m.k)) return err('The boss sacked you from that work. You can come back tomorrow.');
        return sit(C, 'work', m.k);
      case 'quiz': { const s = C.sch; if (!s || s.i >= 0) return; const w = t - s.t;
        if (w < (s.kind === 'class' ? SCH.classMs : SCH.workMs) - 2000) return;
        if (w > SCH.open) { C.sch = null; return err('That took too long. Start again.'); }
        s.i = 0; return ask(C); }
      case 'ans': { const s = C.sch; if (!s || s.i < 0 || !Number.isInteger(m.o) || m.o < 0 || m.o > 2 || m.i !== s.i + 1) return;
        const ok = s.o[m.o] === 1, q = COURSES[s.k].q[s.qs[s.i]]; if (ok) s.right++; ctx.send(C, { t: 'schr', ok: ok ? 1 : 0, right: q[1] });
        s.i++; if (s.i < SCH.ask) return ask(C); return finish(C, d); }
      case 'up': C.sch = null;
    }
  }
  const rank = (uid, k) => { const d = get(uid); return d.certs[k] ? level(d.work[k] || 0) : -1; };
  function demote(uid, k, to) { const d = get(uid), n = SCH.steps[Math.max(0, Math.min(SCH.steps.length - 1, to))]; if ((d.work[k] || 0) > n) { d.work[k] = n; put(uid, d); } const C = ctx.online && ctx.online.get(uid); if (C && C.user) { wear(C, d); me(C, d); } }
  return { rank, demote, hello: C => { const d = get(C.user.id); wear(C, d); me(C, d); }, handle, get, certs: uid => Object.keys(get(uid).certs) };
}
