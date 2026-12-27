// School on its own: fake players, a fake clock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { createSchool, COURSES, SCH } from '../src/school.js';
function setup() {
  const db = openDb(':memory:'); let t = Date.UTC(2026, 11, 27, 9); const sent = [];
  const mk = (name, cash = 0) => { const id = db.addUser({ name, salt: Buffer.alloc(16), hash: Buffer.alloc(32), now: t, cash: 0 }); return { user: { id, name }, cash }; };
  const ctx = { send: (C, o) => sent.push([C.user.name, o]), err: (C, w, m) => sent.push([C.user.name, { t: 'err', w, m }]), ok: (C, w, m) => sent.push([C.user.name, { t: 'ok', w, m }]),
    give: (C, n) => { C.cash += n; }, spend: (C, n) => { if (C.cash < n) return false; C.cash -= n; return true; } };
  const sc = createSchool({ db, now: () => t, ctx }), last = (C, k) => [...sent].reverse().find(([n, o]) => n === C.user.name && o.t === k)?.[1];
  const quiz = (C, good) => { t += SCH.workMs; sc.handle(C, { a: 'quiz' }); for (let i = 1; i <= SCH.ask; i++) { const q = last(C, 'schq'), Q = COURSES[q.k].q.find(x => x[0] === q.q); assert.equal(q.i, i); const r = q.o.indexOf(Q[1]); sc.handle(C, { a: 'ans', i, o: i <= good ? r : (r + 1) % 3 }); } };
  return { sc, mk, last, quiz, adv: ms => { t += ms; } };
}
test('every question has one right answer and two different wrong ones', () => {
  for (const [k, c] of Object.entries(COURSES)) { assert.ok(c.q.length >= 9, k); assert.equal(c.titles.length, SCH.steps.length); for (const q of c.q) { assert.equal(q.length, 4, q[0]); assert.equal(new Set(q.slice(1)).size, 3, q[0]); } }
});
test('pay the fee, one class a day, two right to pass, then the certificate', () => {
  const T = setup(), a = T.mk('Ada', 100000); T.sc.hello(a);
  T.sc.handle(a, { a: 'class' }); assert.match(T.last(a, 'err').m, /Join a course/);
  T.sc.handle(a, { a: 'enrol', k: 'fashion' }); assert.match(T.last(a, 'err').m, /300,000/); assert.equal(a.cash, 100000);
  a.cash = 1000000; T.sc.handle(a, { a: 'enrol', k: '__proto__' }); T.sc.handle(a, { a: 'enrol', k: 'fashion' }); assert.equal(a.cash, 700000);
  T.sc.handle(a, { a: 'enrol', k: 'law' }); assert.match(T.last(a, 'err').m, /Finish/);
  T.sc.handle(a, { a: 'class' }); T.sc.handle(a, { a: 'quiz' }); assert.equal(T.last(a, 'schq'), undefined, 'the lesson must be sat through');
  T.quiz(a, 1); assert.equal(T.last(a, 'schend').ok, 0); assert.equal(T.last(a, 'schme').m.n, 0);
  T.sc.handle(a, { a: 'class' }); assert.match(T.last(a, 'err').m, /Try again/); T.adv(SCH.again);
  T.sc.handle(a, { a: 'class' }); T.quiz(a, 2); assert.equal(T.last(a, 'schme').m.n, 1); assert.equal(T.last(a, 'schend').left, 2);
  T.sc.handle(a, { a: 'class' }); assert.match(T.last(a, 'err').m, /tomorrow/);
  for (let i = 0; i < 2; i++) { T.adv(864e5); T.sc.handle(a, { a: 'class' }); T.quiz(a, 3); }
  assert.equal(T.last(a, 'schend').done, 1); assert.deepEqual(T.sc.certs(a.user.id), ['fashion']); assert.equal(T.last(a, 'schme').m.c, '');
  T.sc.handle(a, { a: 'enrol', k: 'fashion' }); assert.match(T.last(a, 'err').m, /already/);
});
test('work needs the certificate, pays once a day by the answers, and grows', () => {
  const T = setup(), a = T.mk('Bayo', 1000000); T.sc.handle(a, { a: 'work', k: 'fashion' }); assert.match(T.last(a, 'err').m, /certificate/);
  T.sc.handle(a, { a: 'enrol', k: 'fashion' }); for (let i = 0; i < 3; i++) { T.sc.handle(a, { a: 'class' }); T.quiz(a, 3); T.adv(864e5); }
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
  T.sc.handle(a, { a: 'enrol', k: 'fashion' }); for (let i = 0; i < COURSES.fashion.days; i++) { assert.equal(a.p.ed, undefined); T.sc.handle(a, { a: 'class' }); T.quiz(a, 3); T.adv(864e5); }
  assert.equal(a.p.ed, 'Tailor|1'); assert.equal(a.p.lv, 1);
  for (let i = 0; i < SCH.steps[1]; i++) { T.sc.handle(a, { a: 'work', k: 'fashion' }); T.quiz(a, 2); T.adv(864e5); } assert.equal(a.p.ed, 'Fashion Designer|1'); assert.equal(a.p.lv, 2);
  T.sc.handle(a, { a: 'enrol', k: 'catering' }); for (let i = 0; i < COURSES.catering.days; i++) { T.sc.handle(a, { a: 'class' }); T.quiz(a, 3); T.adv(864e5); } assert.equal(a.p.ed, 'Fashion Designer|2');
  const b = { user: a.user, p: { lv: 0, ver: 0 } }; T.sc.hello(b); assert.equal(b.p.ed, 'Fashion Designer|2', 'it is there again after signing in');
});
