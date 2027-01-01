// Two kinds of school: government (the ordinary fee, +30% on your pay) and private (ten times the fee, +50%). You apply
// from the phone or at the registrar; the principal (a player with two certificates, one week at a time) admits you, and
// only then you pay. When the principal is away or slow, the school board answers, so nobody waits long, and nobody is
// refused more than twice. Certificates from before the two schools keep their +50%.
// School. You pay a course once, go to class once a day (Lagos day), sit through the lesson and answer three short
// questions; two right and the class counts. All classes done: the certificate, for life. With a certificate you can do
// its work (server/src/deskjob.js: four shifts a day at the place of work; the pay and the ranks are here), your hustle pays more (the game adds that: BOOST per certificate, three count) and the Central Bank pays more to
// people who read Business or Law. The server keeps the days, the questions and the answers, so nobody can fake any of it.
import { COURSES } from './courses.js';
import { questions } from './lessons.js';
export { COURSES };
export const SCH = { classMs: 40e3, open: 15 * 60e3, ask: 3, pass: 2, again: 60e3, steps: [0, 5, 15, 30], mul: [1, 1.3, 1.7, 2.2], boost: .5, cbn: 1.5, gov: .3, vip: .5, vipFee: 10,
  prin: { certs: 2, teach: 4, insp: 2, inspPay: 20000000, inspMs: 12e3, inspOld: 10 * 60e3, clean: 60, days: 7, away: 3 * 864e5, rest: 864e5, pay: 2000000, share: .05, slow: 5 * 60e3, gone: 45e3, noMax: 2, noDay: 10, again: 10 * 60e3, letter: 7 * 864e5, list: 40 },
  why: { full: 'The class is full', busy: 'Come back with more time to study', dress: 'Dress well and come again', rude: 'Bad behaviour' } };
const dayKey = t => new Date(t + 3600e3).toISOString().slice(0, 10);
export function createSchool({ db, now = () => Date.now(), rnd = Math.random, log = () => {}, ctx }) {
  const raw = db.raw;
  raw.exec('CREATE TABLE IF NOT EXISTS school(uid INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, data TEXT NOT NULL);');
  raw.exec(`CREATE TABLE IF NOT EXISTS school_app(uid INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, k TEXT NOT NULL, s TEXT NOT NULL, t INTEGER NOT NULL, st TEXT NOT NULL, why TEXT NOT NULL DEFAULT '', no INTEGER NOT NULL DEFAULT 0, by INTEGER NOT NULL DEFAULT 0);
    CREATE INDEX IF NOT EXISTS school_app_st ON school_app(st,t);
    CREATE TABLE IF NOT EXISTS school_seat(id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL);`);
  const A = { get: raw.prepare('SELECT * FROM school_app WHERE uid=?'), put: raw.prepare('INSERT INTO school_app(uid,k,s,t,st,why,no,by) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(uid) DO UPDATE SET k=excluded.k, s=excluded.s, t=excluded.t, st=excluded.st, why=excluded.why, no=excluded.no, by=excluded.by'),
    wait: raw.prepare("SELECT a.*, u.name FROM school_app a JOIN users u ON u.id=a.uid WHERE a.st='wait' ORDER BY a.t LIMIT ?"), seat: raw.prepare('SELECT data FROM school_seat WHERE id=1'), sit: raw.prepare('INSERT INTO school_seat(id,data) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data') };
  const setApp = a => A.put.run(a.uid, a.k, a.s, a.t, a.st, a.why || '', a.no | 0, a.by | 0);
  const P = { uid: 0, n: '', since: 0, seen: 0, day: '', done: 0, no: 0, paid: '', rest: {}, iday: '', in: 0, last: 0 }; try { Object.assign(P, JSON.parse(A.seat.get()?.data || '{}')); } catch (e) { /* an empty seat */ }
  const keep = () => A.sit.run(JSON.stringify(P));
  const S = { get: raw.prepare('SELECT data FROM school WHERE uid=?'), put: raw.prepare('INSERT INTO school(uid,data) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET data=excluded.data') };
  const get = uid => { let d = null; try { const r = S.get.get(uid); d = r ? JSON.parse(r.data) : null; } catch (e) { d = null; } return { c: '', n: 0, day: '', certs: {}, cs: {}, sc: '', work: {}, wday: '', ...(d || {}) }; };
  const put = (uid, d) => S.put.run(uid, JSON.stringify(d));
  const has = k => typeof k === 'string' && Object.hasOwn(COURSES, k);
  const level = n => { let r = 0; SCH.steps.forEach((s, i) => { if (n >= s) r = i; }); return r; };
  const payOf = (k, n, right) => Math.round(COURSES[k].pay * SCH.mul[level(n)] * (.4 + .2 * right) / 1000) * 1000;
  const LIST = Object.entries(COURSES).map(([id, c]) => ({ id, n: c.n, e: c.e, days: c.days, fee: c.fee, vip: c.fee * SCH.vipFee, pay: c.pay, uni: c.uni ? 1 : 0 }));
  // what the certificates add to your pay: the best three count (one from before the two schools keeps its half)
  const plus = (d, k) => d.cs[k] === 'gov' ? SCH.gov : SCH.vip;
  const sum = d => Object.keys(d.certs).filter(has).map(k => plus(d, k)).sort((a, b) => b - a).slice(0, 3).reduce((a, b) => a + b, 0);
  const mul = uid => 1 + sum(get(uid));
  const feeOf = (k, s) => COURSES[k].fee * (s === 'vip' ? SCH.vipFee : 1);
  const isSchool = s => s === 'gov' || s === 'vip';
  function appOf(uid) { const a = A.get.get(uid); return a && has(a.k) && !(a.st === 'ok' && now() - a.t > SCH.prin.letter) ? a : null; }
  // who can be the Principal: two certificates, or a teacher who has come up to Primary 4
  const fit = uid => Object.keys(get(uid).certs).filter(has).length >= SCH.prin.certs || !!ctx.teach && ctx.teach.classOf(uid) >= SCH.prin.teach, inspOf = () => P.iday === dayKey(now()) ? P.in : 0;
  const prinInfo = uid => ({ n: P.n, on: P.uid && ctx.online && ctx.online.has(P.uid) ? 1 : 0, me: P.uid === uid && uid ? 1 : 0, end: P.uid ? P.since + SCH.prin.days * 864e5 : 0, need: SCH.prin.certs, can: fit(uid) ? 1 : 0, ...(P.uid === uid && uid ? { insp: inspOf(), of: SCH.prin.insp, ipay: SCH.prin.inspPay } : {}) });
  function me(C, d = get(C.user.id)) {
    const t = now(), D = dayKey(t); ctx.send(C, { t: 'schme', m: { c: d.c, sc: d.sc, n: d.n, ap: (a => a ? { k: a.k, s: a.s, st: a.st, why: SCH.why[a.why] || '', t: a.t, wait: a.st === 'no' ? Math.max(0, a.t + SCH.prin.again - t) : 0 } : null)(appOf(C.user.id)), pr: prinInfo(C.user.id), sum: sum(d), gov: SCH.gov, vip: SCH.vip, today: d.day === D ? 1 : 0, worked: d.wday === D ? 1 : 0, boost: SCH.boost, list: LIST,
      certs: Object.keys(d.certs).filter(has).map(id => { const n = d.work[id] || 0, L = level(n); return { id, s: d.cs[id] || '', up: Math.round(plus(d, id) * 100), t: d.certs[id], n, title: COURSES[id].titles[L], pay: payOf(id, n, SCH.ask), next: SCH.steps[L + 1] || 0 }; }) } }); }
  // the graduate sign everybody sees by the name: the best title they hold, and how many certificates
  const sign = d => { const L = Object.keys(d.certs).filter(has); if (!L.length) return ''; const b = L.reduce((a, k) => { const v = level(d.work[k] || 0), w = level(d.work[a] || 0); return v > w || (v === w && COURSES[k].pay > COURSES[a].pay) ? k : a; }); return `${COURSES[b].titles[level(d.work[b] || 0)]}|${L.length}`; };
  function wear(C, d) { if (!C.p) return; const e = sign(d); if ((C.p.ed || '') !== e) { C.p.ed = e; C.p.lv++; C.p.ver++; } }
  const CUT = 'The line went away in the middle. If today is not done yet, sit down and start again.';   // (a sitting is kept with the connection)
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // one sitting: a lesson (kept with the connection: leave and it is gone)
  function sit(C, kind, k) { C.sch = { kind, k, t: now(), qs: shuffle(COURSES[k].q.map((_, i) => i)).slice(0, SCH.ask), i: -1, right: 0, o: null }; ctx.send(C, { t: 'schsit', kind, k, ms: SCH.classMs }); }
  function ask(C, again) { const s = C.sch, q = COURSES[s.k].q[s.qs[s.i]]; if (!again) s.o = shuffle([1, 2, 3]); ctx.send(C, { t: 'schq', kind: s.kind, k: s.k, i: s.i + 1, n: SCH.ask, q: q[0], o: s.o.map(j => q[j]) }); }
  function finish(C, d) {
    const s = C.sch, uid = C.user.id, t = now(), D = dayKey(t); C.sch = null; C.schEnd = t;
    if (s.kind === 'class') {
      if (d.c !== s.k || d.day === D) return me(C, d);
      if (s.right < SCH.pass) { C.schNo = t; me(C, d); return ctx.send(C, { t: 'schend', kind: 'class', k: s.k, ok: 0, right: s.right, of: SCH.ask }); }
      d.day = D; d.n++; const done = d.n >= COURSES[s.k].days; if (done) { d.certs[s.k] = t; if (d.sc) d.cs[s.k] = d.sc; else delete d.cs[s.k]; d.c = ''; d.sc = ''; d.n = 0; log('school grad', C.user.name, s.k); }
      put(uid, d); me(C, d); if (done) { wear(C, d); if (ctx.broadcast) ctx.broadcast({ t: 'schnew', n: C.user.name, c: COURSES[s.k].n }); } return ctx.send(C, { t: 'schend', kind: 'class', k: s.k, ok: 1, right: s.right, of: SCH.ask, done: done ? 1 : 0, left: done ? 0 : COURSES[s.k].days - d.n });
    }
  }
  // the work of a certificate, for its place of work (server/src/deskjob.js): the post held there, and a full day of it done
  const post = (uid, k) => { const d = get(uid), n = d.work[k] || 0, L = level(n); return { p: L, title: COURSES[k].titles[L], n, next: SCH.steps[L + 1] || 0, pay: payOf(k, n, SCH.ask) }; };
  function day(C, k, full, over) {   // full: one more day for the rank; over: the day on which the work is finished. Gives the new title, if there is one
    const d = get(C.user.id), n = d.work[k] || 0; let up = ''; if (full) { d.work[k] = n + 1; if (level(n + 1) > level(n)) up = COURSES[k].titles[level(n + 1)]; } if (over) d.wday = over;
    if (full || over) { put(C.user.id, d); me(C, d); wear(C, d); } return up; }
  // ---- the principal's office
  function office(C) { ctx.send(C, { t: 'schpr', why: SCH.why, day: { done: P.day === dayKey(now()) ? P.done : 0, no: P.day === dayKey(now()) ? P.no : 0, max: SCH.prin.noDay, paid: P.paid === dayKey(now()) ? 1 : 0, pay: SCH.prin.pay },
    list: A.wait.all(SCH.prin.list).filter(a => a.uid !== P.uid && has(a.k)).map(a => { const d = get(a.uid); return { u: a.uid, n: a.name, k: a.k, s: a.s, t: a.t, no: a.no, certs: Object.keys(d.certs).filter(has).length }; }) }); }
  const prinC = () => P.uid && ctx.online ? ctx.online.get(P.uid) : null;
  const refresh = () => { const C = prinC(); if (C && C.user) office(C); };
  function vacate(why) { const old = P.uid; if (!old) return; P.rest = { [old]: now() }; Object.assign(P, { uid: 0, n: '', since: 0, seen: 0 }); keep(); log('school principal left', old, why); if (ctx.badge) ctx.badge(old); const C = ctx.online && ctx.online.get(old); if (C && C.user) { me(C); ctx.send(C, { t: 'note', m: '🏫 ' + why }); } }
  function answer(a, ok, why, by) {
    setApp({ ...a, st: ok ? 'ok' : 'no', why: ok ? '' : why, no: ok ? 0 : a.no + 1, by, t: now() }); log('school answer', a.uid, a.k, a.s, ok ? 'yes' : 'no', by || 'board');
    const C = ctx.online && ctx.online.get(a.uid); if (C && C.user) { me(C); ctx.send(C, { t: 'schans', ok: ok ? 1 : 0, k: a.k, s: a.s, why: ok ? '' : SCH.why[why] || '', by: by ? P.n : '' }); }
  }
  function tick() {
    const t = now(), on = !!prinC();
    if (P.uid) { if (on) { if (t - P.seen > 5 * 60e3) { P.seen = t; keep(); } } if (t - P.since > SCH.prin.days * 864e5) vacate('Your week as Principal is over. Thank you! The seat is open for another graduate.'); else if (!on && t - P.seen > SCH.prin.away) vacate('You were away too long, so the Principal seat is open again.'); }
    let n = 0; for (const a of A.wait.all(200)) { if (!has(a.k)) continue; const slow = P.uid && prinC() && a.uid !== P.uid && a.no < SCH.prin.noMax ? SCH.prin.slow : SCH.prin.gone; if (t - a.t >= slow) { answer(a, true, '', 0); n++; } } if (n) refresh();
  }
  function handle(C, m) {
    const uid = C.user.id, d = get(uid), t = now(), D = dayKey(t), err = s => ctx.err(C, 'sch', s);
    switch (m.a) {
      case 'me': return me(C, d);
      case 'enrol': {
        if (!has(m.k)) return; const c = COURSES[m.k];
        if (d.c) return err(`Finish ${COURSES[d.c] ? COURSES[d.c].n : 'your course'} first.`);
        const a = appOf(uid); if (!a || a.st !== 'ok' || a.k !== m.k) return err('You must apply first. The principal has to accept you.');
        const fee = feeOf(a.k, a.s); if (!ctx.spend(C, fee, 'school ' + a.s + ' ' + m.k)) return err(`The fee is ₦${fee.toLocaleString('en-NG')}. You don't have it.`);
        d.c = m.k; d.sc = a.s; d.n = 0; put(uid, d); setApp({ ...a, st: 'in', t, no: 0 }); log('school enrol', C.user.name, m.k, a.s); me(C, d);
        if (a.by && a.by === P.uid && a.by !== uid && ctx.credit) ctx.credit(a.by, Math.round(fee * SCH.prin.share), 'principal share', `🏫 ${C.user.name} paid the fee for ${c.n}. Your share is in your bank.`);
        return ctx.ok(C, 'sch', `Welcome to ${c.n}! ${c.days} classes, one a day. Take your seat for the first one.`);
      }
      case 'apply': {
        if (!has(m.k) || !isSchool(m.s)) return; const c = COURSES[m.k], a = appOf(uid);
        if (d.c) return err(`Finish ${COURSES[d.c] ? COURSES[d.c].n : 'your course'} first.`);
        if (d.certs[m.k] && !(d.cs[m.k] === 'gov' && m.s === 'vip')) return err(`You have the ${c.n} certificate already.`);
        if (a && a.st === 'wait') return err('Your application is with the principal already.');
        if (a && a.st === 'no' && t - a.t < SCH.prin.again) return err(`You can apply again in ${Math.ceil((SCH.prin.again - t + a.t) / 60e3)} minutes.`);
        setApp({ uid, k: m.k, s: m.s, t, st: 'wait', no: a && a.st === 'no' ? a.no : 0 }); log('school apply', C.user.name, m.k, m.s); me(C, d); refresh();
        const p = prinC(); if (p && p.user && P.uid !== uid) ctx.send(p, { t: 'schnewap', n: C.user.name, k: m.k, s: m.s });
        return ctx.ok(C, 'sch', p && P.uid !== uid ? `Your application is with Principal ${P.n}. You will hear soon.` : 'Your application is in. The school board will answer in about a minute.');
      }
      case 'unapply': { const a = appOf(uid); if (!a || (a.st !== 'wait' && a.st !== 'ok')) return; setApp({ ...a, st: 'off', t }); me(C, d); refresh(); return; }
      case 'seat': {
        if (P.uid === uid) return err('You are the Principal already.');
        if (P.uid) return err(`${P.n} is the Principal now. The seat opens again when the week is over.`);
        if (!fit(uid)) return err(`A Principal needs ${SCH.prin.certs} certificates, or must be a teacher of Primary 4 and above.`);
        if (P.rest[uid] && t - P.rest[uid] < SCH.prin.rest) return err('You just left the seat. Give another graduate one day first.');
        Object.assign(P, { uid, n: C.user.name, since: t, seen: t, day: '', done: 0, no: 0 }); keep(); log('school principal', C.user.name); if (ctx.badge) ctx.badge(uid);
        if (ctx.broadcast) ctx.broadcast({ t: 'schprin', n: C.user.name }); if (ctx.online) for (const D of ctx.online.values()) { if (D.user) me(D); } else me(C, d);
        office(C); return ctx.ok(C, 'sch', 'You are the Principal of both schools for one week. Open the Principal app on your phone.');
      }
      case 'unseat': if (P.uid === uid) vacate('You left the Principal seat.'); return;
      case 'office': if (P.uid !== uid) return err('Only the Principal can open this.'); return office(C);
      case 'say': {
        if (P.uid !== uid) return err('Only the Principal can do that.');
        const a = Number.isInteger(m.u) ? A.get.get(m.u) : null; if (!a || a.st !== 'wait' || a.uid === uid || !has(a.k)) { office(C); return err('That application has an answer already.'); }
        if (P.day !== D) Object.assign(P, { day: D, done: 0, no: 0 });
        if (!m.ok) { if (!Object.hasOwn(SCH.why, String(m.why))) return err('Choose a reason.'); if (a.no >= SCH.prin.noMax) return err('This person was refused twice. The school board will admit them.'); if (P.no >= SCH.prin.noDay) return err('You have refused enough people today.'); P.no++; }
        P.done++; answer(a, !!m.ok, m.why, uid);
        if (P.paid !== D) { P.paid = D; if (ctx.credit) ctx.credit(uid, SCH.prin.pay, 'principal pay', '🏫 Your Principal pay for today is in your bank.'); }
        keep(); return office(C);
      }
      // the Principal looks at a class: the sum on the board, a book the teacher marked, the floor. What is said about the floor counts
      // for the class: "well done" makes the children a bit happier, "clean it up" sends a nanny (server/src/teacher.js)
      case 'insp': {
        if (P.uid !== uid) return err('Only the Principal can inspect a class.'); if (!ctx.teach) return; if (inspOf() >= SCH.prin.insp) return err('You have inspected your two classes today. Come back tomorrow.');
        const L = ctx.teach.classes().filter(q => q.uid !== uid), M = L.filter(q => q.uid !== P.last), q = M.length ? M[Math.floor(rnd() * M.length)] : ctx.teach.spare();
        const Q = questions(Math.min(q.c, 6), 2, rnd).map(z => { const good = rnd() < .5; return { q: z.q, a: good ? z.o[z.a] : z.o[(z.a + 1 + Math.floor(rnd() * 2)) % 3], good }; });
        C.insp = { t, u: q.uid, r: [-1, -1, -1], ok: [Q[0].good, Q[1].good, q.cl >= SCH.prin.clean] }; return ctx.send(C, { t: 'schinsp', no: inspOf() + 1, who: q.n, c: q.c, cl: q.cl, kids: q.kids, f: q.f, k: Math.floor(rnd() * 20), bd: { q: Q[0].q, a: Q[0].a }, bk: { q: Q[1].q, a: Q[1].a } }); }
      case 'inspa': {   // 0 the board, 1 the book, 2 the floor: is it good? true or false
        const I = C.insp; if (!I || P.uid !== uid || ![0, 1, 2].includes(m.i) || I.r[m.i] >= 0 || typeof m.v !== 'boolean') return; if (t - I.t > SCH.prin.inspOld || ctx.at && !ctx.at(C)) { C.insp = null; return err('You left the class. Start the visit again.'); }
        I.r[m.i] = m.v === I.ok[m.i] ? 1 : 0; if (m.i === 2) I.v = m.v; const left = I.r.filter(x => x < 0).length; ctx.send(C, { t: 'schinspr', i: m.i, ok: I.r[m.i], left }); if (left) return;
        C.insp = null; if (t - I.t < SCH.prin.inspMs) return err('That was too fast. Look at the class well.'); if (inspOf() >= SCH.prin.insp) return; if (P.iday !== D) { P.iday = D; P.in = 0; } P.in++; P.last = I.u; keep();
        const right = I.r.filter(x => x === 1).length, pay = Math.round(SCH.prin.inspPay * (.4 + .2 * right)); if (I.u && I.r[2]) ctx.teach.seen(I.u, I.v, P.n); ctx.give(C, pay, 'principal inspection'); log('school inspection', C.user.name, I.u, right, pay); if (ctx.worked) ctx.worked(C, '');
        ctx.send(C, { t: 'schinspd', pay, right, n: P.in, of: SCH.prin.insp, good: I.v ? 1 : 0, sure: I.r[2] }); return me(C, d); }
      case 'quit': if (!d.c) return; d.c = ''; d.sc = ''; d.n = 0; C.sch = null; put(uid, d); me(C, d); return ctx.ok(C, 'sch', 'You left the course.');
      case 'class':
        if (!has(d.c)) return err('Join a course at the registrar first.');
        if (d.day === D) return err('You have done today\'s class. Come back tomorrow.');
        if (C.schNo && t - C.schNo < SCH.again) return err(`Read your book small. Try again in ${Math.ceil((SCH.again - t + C.schNo) / 1000)} seconds.`);
        return sit(C, 'class', d.c);
      case 'work':
        return err('This work has its own place now. Open Office Job on your phone.');   // (a page from before the places of work)
      case 'quiz': { const s = C.sch; if (!s) return err(CUT); if (s.i >= 0) return ask(C, true); const w = t - s.t;
        if (w < SCH.classMs - 2000) return;
        if (w > SCH.open) { C.sch = null; return err('That took too long. Start again.'); }
        s.i = 0; return ask(C); }
      case 'ans': { const s = C.sch; if (!s) return C.schEnd && t - C.schEnd < 20e3 ? undefined : err(CUT); if (s.i > 0 && m.i === s.i) return ask(C, true);   // (sent twice: the question that is open now)
        if (s.i < 0 || !Number.isInteger(m.o) || m.o < 0 || m.o > 2 || m.i !== s.i + 1) return;
        const ok = s.o[m.o] === 1, q = COURSES[s.k].q[s.qs[s.i]]; if (ok) s.right++; ctx.send(C, { t: 'schr', ok: ok ? 1 : 0, right: q[1] });
        s.i++; if (s.i < SCH.ask) return ask(C); return finish(C, d); }
      case 'up': C.sch = null; C.insp = null;
    }
  }
  const rank = (uid, k) => { const d = get(uid); return d.certs[k] ? level(d.work[k] || 0) : -1; };
  function demote(uid, k, to) { const d = get(uid), n = SCH.steps[Math.max(0, Math.min(SCH.steps.length - 1, to))]; if ((d.work[k] || 0) > n) { d.work[k] = n; put(uid, d); } const C = ctx.online && ctx.online.get(uid); if (C && C.user) { wear(C, d); me(C, d); } }
  return { rank, demote, post, day, worked: (uid, D) => get(uid).wday === D, mul, tick, principal: () => P.uid, hello: C => { const d = get(C.user.id); wear(C, d); me(C, d); }, handle, get, put, certs: uid => Object.keys(get(uid).certs),
    papers: uid => { const d = get(uid); return Object.keys(d.certs).filter(has).map(id => ({ id, n: COURSES[id].n, e: COURSES[id].e, s: d.cs[id] || '', t: d.certs[id] })); } };
}
