// School on its own: fake players, a fake clock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { createSchool, COURSES, SCH } from '../src/school.js';
function setup() {
  const db = openDb(':memory:'); let t = Date.UTC(2026, 11, 27, 9); const sent = [];
  const mk = (name, cash = 0) => { const id = db.addUser({ name, salt: Buffer.alloc(16), hash: Buffer.alloc(32), now: t, cash: 0 }); const C = { user: { id, name }, cash }; online.set(id, C); return C; };
  const online = new Map(), ctx = { online, credit: (uid, n) => { const C = online.get(uid); if (C) C.cash += n; }, send: (C, o) => sent.push([C.user.name, o]), err: (C, w, m) => sent.push([C.user.name, { t: 'err', w, m }]), ok: (C, w, m) => sent.push([C.user.name, { t: 'ok', w, m }]),
    give: (C, n) => { C.cash += n; }, spend: (C, n) => { if (C.cash < n) return false; C.cash -= n; return true; } };
  const sc = createSchool({ db, now: () => t, ctx }), last = (C, k) => [...sent].reverse().find(([n, o]) => n === C.user.name && o.t === k)?.[1];
  const quiz = (C, good) => { t += SCH.workMs; sc.handle(C, { a: 'quiz' }); for (let i = 1; i <= SCH.ask; i++) { const q = last(C, 'schq'), Q = COURSES[q.k].q.find(x => x[0] === q.q); assert.equal(q.i, i); const r = q.o.indexOf(Q[1]); sc.handle(C, { a: 'ans', i, o: i <= good ? r : (r + 1) % 3 }); } };
  const enrol = (C, k, s = 'gov') => { sc.handle(C, { a: 'apply', k, s }); t += SCH.prin.gone; sc.tick(); sc.handle(C, { a: 'enrol', k }); };
  return { sc, mk, last, quiz, enrol, online, adv: ms => { t += ms; } };
}
test('every question has one right answer and two different wrong ones', () => {
  for (const [k, c] of Object.entries(COURSES)) { assert.ok(c.q.length >= 9, k); assert.equal(c.titles.length, SCH.steps.length); for (const q of c.q) { assert.equal(q.length, 4, q[0]); assert.equal(new Set(q.slice(1)).size, 3, q[0]); } }
});
test('pay the fee, one class a day, two right to pass, then the certificate', () => {
  const T = setup(), a = T.mk('Ada', 100000); T.sc.hello(a);
  T.sc.handle(a, { a: 'class' }); assert.match(T.last(a, 'err').m, /Join a course/);
  T.sc.handle(a, { a: 'enrol', k: 'fashion' }); assert.match(T.last(a, 'err').m, /apply first/); T.enrol(a, 'fashion'); assert.match(T.last(a, 'err').m, /300,000/); assert.equal(a.cash, 100000);
  a.cash = 1000000; T.sc.handle(a, { a: 'enrol', k: '__proto__' }); T.sc.handle(a, { a: 'enrol', k: 'fashion' }); assert.equal(a.cash, 700000);
  T.sc.handle(a, { a: 'enrol', k: 'law' }); assert.match(T.last(a, 'err').m, /Finish/);
  T.sc.handle(a, { a: 'class' }); T.sc.handle(a, { a: 'quiz' }); assert.equal(T.last(a, 'schq'), undefined, 'the lesson must be sat through');
  T.quiz(a, 1); assert.equal(T.last(a, 'schend').ok, 0); assert.equal(T.last(a, 'schme').m.n, 0);
  T.sc.handle(a, { a: 'class' }); assert.match(T.last(a, 'err').m, /Try again/); T.adv(SCH.again);
  T.sc.handle(a, { a: 'class' }); T.quiz(a, 2); assert.equal(T.last(a, 'schme').m.n, 1); assert.equal(T.last(a, 'schend').left, 2);
  T.sc.handle(a, { a: 'class' }); assert.match(T.last(a, 'err').m, /tomorrow/);
  for (let i = 0; i < 2; i++) { T.adv(864e5); T.sc.handle(a, { a: 'class' }); T.quiz(a, 3); }
  assert.equal(T.last(a, 'schend').done, 1); assert.deepEqual(T.sc.certs(a.user.id), ['fashion']); assert.equal(T.last(a, 'schme').m.c, '');
  T.sc.handle(a, { a: 'apply', k: 'fashion', s: 'gov' }); assert.match(T.last(a, 'err').m, /already/);
});
test('work needs the certificate, pays once a day by the answers, and grows', () => {
  const T = setup(), a = T.mk('Bayo', 1000000); T.sc.handle(a, { a: 'work', k: 'fashion' }); assert.match(T.last(a, 'err').m, /certificate/);
  T.enrol(a, 'fashion'); for (let i = 0; i < 3; i++) { T.sc.handle(a, { a: 'class' }); T.quiz(a, 3); T.adv(864e5); }
  a.cash = 0; T.sc.handle(a, { a: 'work', k: 'fashion' }); T.quiz(a, 3); assert.equal(a.cash, 500000);
  T.sc.handle(a, { a: 'work', k: 'fashion' }); assert.match(T.last(a, 'err').m, /tomorrow/);
  T.adv(864e5); a.cash = 0; T.sc.handle(a, { a: 'work', k: 'fashion' }); T.quiz(a, 0); assert.equal(a.cash, 200000);
  for (let i = 0; i < 3; i++) { T.adv(864e5); T.sc.handle(a, { a: 'work', k: 'fashion' }); T.quiz(a, 3); }
  assert.equal(T.last(a, 'schend').up, 'Fashion Designer'); T.adv(864e5); a.cash = 0; T.sc.handle(a, { a: 'work', k: 'fashion' }); T.quiz(a, 3); assert.equal(a.cash, 650000);
  // an answer sent twice, or after getting up, counts for nothing
  T.adv(864e5); a.cash = 0; T.sc.handle(a, { a: 'work', k: 'fashion' }); T.sc.handle(a, { a: 'up' }); T.sc.handle(a, { a: 'quiz' }); T.sc.handle(a, { a: 'ans', i: 1, o: 0 }); assert.equal(a.cash, 0);
});
test('the graduate sign: none before, the best title and the count after, and it grows with the work', () => {
  const T = setup(), a = T.mk('Chi', 9000000); a.p = { lv: 0, ver: 0 }; T.sc.hello(a); assert.equal(a.p.ed, undefined); assert.equal(a.p.lv, 0);
  T.enrol(a, 'fashion'); for (let i = 0; i < COURSES.fashion.days; i++) { assert.equal(a.p.ed, undefined); T.sc.handle(a, { a: 'class' }); T.quiz(a, 3); T.adv(864e5); }
  assert.equal(a.p.ed, 'Tailor|1'); assert.equal(a.p.lv, 1);
  for (let i = 0; i < SCH.steps[1]; i++) { T.sc.handle(a, { a: 'work', k: 'fashion' }); T.quiz(a, 2); T.adv(864e5); } assert.equal(a.p.ed, 'Fashion Designer|1'); assert.equal(a.p.lv, 2);
  T.enrol(a, 'catering'); for (let i = 0; i < COURSES.catering.days; i++) { T.sc.handle(a, { a: 'class' }); T.quiz(a, 3); T.adv(864e5); } assert.equal(a.p.ed, 'Fashion Designer|2');
  const b = { user: a.user, p: { lv: 0, ver: 0 } }; T.sc.hello(b); assert.equal(b.p.ed, 'Fashion Designer|2', 'it is there again after signing in');
});
const study = (T, C, k, s) => { T.enrol(C, k, s); for (let i = 0; i < COURSES[k].days; i++) { T.sc.handle(C, { a: 'class' }); T.quiz(C, 3); T.adv(864e5); } };
test('two schools: the private one costs ten times more and adds half, the government one adds 30%', () => {
  const T = setup(), a = T.mk('Ada', 20000000), id = a.user.id; study(T, a, 'fashion', 'gov'); assert.equal(a.cash, 19700000); assert.equal(T.sc.mul(id), 1.3);
  study(T, a, 'fashion', 'vip'); assert.equal(a.cash, 16700000, 'a government certificate can be done again in the private school'); assert.equal(T.sc.mul(id), 1.5);
  T.sc.handle(a, { a: 'apply', k: 'fashion', s: 'vip' }); assert.match(T.last(a, 'err').m, /already/); T.sc.handle(a, { a: 'apply', k: 'catering', s: 'moon' }); assert.equal(T.last(a, 'schme').m.ap.k, 'fashion');
  study(T, a, 'catering', 'gov'); assert.equal(Math.round(T.sc.mul(id) * 100), 180);
  const d = T.sc.get(id); assert.deepEqual(d.cs, { fashion: 'vip', catering: 'gov' });
});
test('a certificate or a course from before the two schools keeps its half', () => {
  const T = setup(), a = T.mk('Old', 0), d = { ...T.sc.get(a.user.id), certs: { fashion: 5 }, c: 'catering', n: 2 }; delete d.cs; delete d.sc; T.sc.put(a.user.id, d);
  assert.equal(T.sc.mul(a.user.id), 1.5); T.sc.handle(a, { a: 'class' }); T.quiz(a, 3); assert.equal(T.sc.mul(a.user.id), 2);
});
test('the principal: two certificates, answers the letters, is paid, and nobody is stuck', () => {
  const T = setup(), p = T.mk('Prof', 5000000), s = T.mk('Sola', 9000000), say = (u, ok, why) => T.sc.handle(p, { a: 'say', u: u.user.id, ok, why });
  T.sc.handle(p, { a: 'seat' }); assert.match(T.last(p, 'err').m, /2 certificates/); T.sc.handle(s, { a: 'office' }); assert.match(T.last(s, 'err').m, /Only the Principal/);
  study(T, p, 'fashion'); study(T, p, 'catering'); T.sc.handle(p, { a: 'seat' }); assert.equal(T.sc.principal(), p.user.id); T.sc.handle(s, { a: 'seat' }); assert.match(T.last(s, 'err').m, /Prof is the Principal/);
  T.sc.handle(s, { a: 'apply', k: 'fashion', s: 'vip' }); assert.equal(T.last(p, 'schpr').list.length, 1); assert.equal(s.cash, 9000000, 'applying is free');
  T.sc.handle(s, { a: 'say', u: s.user.id, ok: 1 }); assert.equal(T.last(s, 'schme').m.ap.st, 'wait');
  const c0 = p.cash; say(s, 0, 'constructor'); assert.match(T.last(p, 'err').m, /reason/); say(s, 0, 'full'); assert.equal(T.last(s, 'schme').m.ap.st, 'no'); assert.equal(p.cash - c0, SCH.prin.pay);
  T.sc.handle(s, { a: 'apply', k: 'fashion', s: 'vip' }); assert.match(T.last(s, 'err').m, /again in/); T.adv(SCH.prin.again); T.sc.handle(s, { a: 'apply', k: 'fashion', s: 'vip' }); say(s, 0, 'rude');
  T.adv(SCH.prin.again); T.sc.handle(s, { a: 'apply', k: 'fashion', s: 'vip' }); say(s, 0, 'rude'); assert.match(T.last(p, 'err').m, /refused twice/); assert.equal(p.cash - c0, SCH.prin.pay, 'paid once a day');
  T.adv(SCH.prin.gone); T.sc.tick(); assert.equal(T.last(s, 'schme').m.ap.st, 'ok', 'the board admits after two refusals'); T.sc.handle(s, { a: 'unapply' });
  T.sc.handle(s, { a: 'apply', k: 'fashion', s: 'vip' }); T.adv(SCH.prin.gone); T.sc.tick(); assert.equal(T.last(s, 'schme').m.ap.st, 'wait', 'a principal who is here gets five minutes');
  const c1 = p.cash; say(s, 1); T.sc.handle(s, { a: 'enrol', k: 'fashion' }); assert.equal(s.cash, 6000000); assert.equal(p.cash - c1, 150000);
  T.adv(SCH.prin.days * 864e5); T.sc.tick(); assert.equal(T.sc.principal(), 0); T.sc.handle(p, { a: 'seat' }); assert.match(T.last(p, 'err').m, /one day/); T.adv(864e5); T.sc.handle(p, { a: 'seat' }); assert.equal(T.sc.principal(), p.user.id);
  T.online.delete(p.user.id); T.adv(SCH.prin.away + 6e5); T.sc.tick(); assert.equal(T.sc.principal(), 0, 'away too long');
});
test('a question asked twice is the same question, nothing counts twice, and a cut line says so', () => {
  const T = setup(), a = T.mk('Ada', 1000000), h = (C, m) => T.sc.handle(C, m); T.enrol(a, 'fashion'); h(a, { a: 'class' }); T.adv(SCH.workMs); h(a, { a: 'quiz' }); const q = T.last(a, 'schq'); h(a, { a: 'quiz' }); assert.deepEqual(T.last(a, 'schq'), q);
  const good = m => m.o.indexOf(COURSES.fashion.q.find(x => x[0] === m.q)[1]); h(a, { a: 'ans', i: 1, o: good(q) }); const q2 = T.last(a, 'schq'); assert.equal(q2.i, 2); h(a, { a: 'ans', i: 1, o: 0 }); assert.deepEqual(T.last(a, 'schq'), q2); h(a, { a: 'ans', i: 2, o: good(q2) }); h(a, { a: 'ans', i: 3, o: good(T.last(a, 'schq')) });
  assert.equal(T.last(a, 'schend').right, 3); assert.equal(T.last(a, 'schme').m.n, 1); h(a, { a: 'ans', i: 3, o: 0 }); assert.ok(!/line went/.test(T.last(a, 'err')?.m || '')); assert.equal(T.last(a, 'schme').m.n, 1);
  T.adv(864e5); h(a, { a: 'class' }); T.adv(SCH.workMs); const b = { user: a.user, cash: 0 }; h(b, { a: 'quiz' }); assert.match(T.last(b, 'err').m, /line went away/); h(b, { a: 'ans', i: 1, o: 0 }); assert.match(T.last(b, 'err').m, /line went away/);
});
