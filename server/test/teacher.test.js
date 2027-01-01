// The teacher's career on its own: fake players, a fake clock (22 October 2026 is a Thursday).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { createTeacher, TCH, CARE } from '../src/teacher.js';
import { questions, BANK, SUMS } from '../src/lessons.js';

function setup(o = {}) {
  const db = openDb(':memory:'); let t = Date.UTC(2026, 9, 22, 9, 0, 0), x = 7; const sent = [], online = new Map(), rnd = () => (x = (x * 48271) % 2147483647) / 2147483647;
  const mk = name => { const id = db.addUser({ name, salt: Buffer.alloc(16), hash: Buffer.alloc(32), now: t, cash: 0 }); const C = { user: { id, name }, cash: 0, ws: { open: true }, at: true }; online.set(id, C); return C; };
  const bank = new Map(), ctx = { online, send: (C, m) => sent.push([C.user.name, m]), err: (C, w, m) => sent.push([C.user.name, { t: 'err', w, m }]), ok: (C, w, m) => sent.push([C.user.name, { t: 'ok', w, m }]), give: (C, n) => { C.cash += n; }, credit: (u, n) => bank.set(u, (bank.get(u) || 0) + n), at: C => C.at, busy: () => '', certs: () => o.certs || [] };
  const T = createTeacher({ db, now: () => t, rnd, ctx, open: o.open }), last = (n, k) => [...sent].reverse().find(([a, m]) => a === n && m.t === k)?.[1], adv = ms => { t += ms; }, go = (C, a, p = {}) => T.handle(C, { a, ...p });
  // one lesson: how well the board, the children and the books are done (0 to 1)
  const lesson = (C, { board = 1, care = 1, book = 1, how = 0 } = {}) => {
    go(C, 'start'); const L = last(C.user.name, 'tchgo'), n = C.user.name; L.roll.forEach((k, i) => go(C, 'roll', { i, v: !L.ab.includes(k) })); let q = 0, c = 0;
    for (let s = 0; s <= TCH.teach; s += 1000) { if (q < L.q.length && s >= q * TCH.gap) { const i = q++; const good = rnd() < board; const ans = answer(L.q[i]); go(C, 'q', { i, v: good ? ans : (ans + 1) % 3 }); }
      if (c < L.need.length && s >= L.need[c].at) { const i = c++, N = L.need[i]; if (rnd() < care) go(C, 'need', { i, v: N.o.indexOf(CARE[N.K][1]) }); else if (how) go(C, 'need', { i, v: N.o.indexOf(CARE[N.K][3]) }); } adv(1000); }
    L.bk.forEach((b, i) => { const ok = b.a === right(b.q) || BANK.flat().some(q => q[0] === b.q && q[1] === b.a); go(C, 'book', { i, v: rnd() < book ? ok : !ok }); }); go(C, 'end'); return last(n, 'tchpaid'); };
  const season = (C, o2) => { for (let d = 0; d < 5; d++) { lesson(C, o2); lesson(C, o2); adv(864e5 - 2 * (TCH.teach + 1000)); while ([0, 6].includes(new Date(t).getUTCDay())) adv(864e5); } go(C, 'vote'); return last(C.user.name, 'tchvote'); };
  return { db, T, mk, last, adv, go, lesson, season, bank, sent, rec: C => T.recOf(C.user.id), me: n => last(n, 'tchme').m, set: (C, p) => { const d = { ...T.recOf(C.user.id), ...p }; db.raw.prepare('UPDATE teacher SET data=? WHERE uid=?').run(JSON.stringify(d), C.user.id); } };
}
// the right answer worked out the way a player would: from the question itself
const KEY = new Map(BANK.flat().map(q => [q[0], q]));
function right(q) {
  let m; const N = s => +s;
  if ((m = q.match(/^How many \w+\? (.+)$/u)) && !KEY.has(q)) return String([...m[1]].length);
  if ((m = q.match(/^Which letter comes after ([A-Z])\?/))) return String.fromCharCode(m[1].charCodeAt(0) + 1);
  if ((m = q.match(/^Which number comes after (\d+)\?/))) return String(N(m[1]) + 1);
  if ((m = q.match(/^(\d+) \+ (\d+) × (\d+) = \?/))) return String(N(m[1]) + N(m[2]) * N(m[3]));
  if ((m = q.match(/^(\d+) ([+−×÷]) (\d+) = \?/))) return String({ '+': N(m[1]) + N(m[3]), '−': m[1] - m[3], '×': m[1] * m[3], '÷': m[1] / m[3] }[m[2]]);
  if ((m = q.match(/^(\d+)% of (\d+) = \?/))) return String(m[1] * m[2] / 100);
  if ((m = q.match(/^1\/(\d+) of (\d+) = \?/))) return String(m[2] / m[1]);
  if ((m = q.match(/^(\d+) pens at ₦(\d+) each\. You pay ₦(\d+)/))) return '₦' + (m[3] - m[1] * m[2]);
  if ((m = q.match(/^The average of (\d+), (\d+) and (\d+)/))) return String((N(m[1]) + N(m[2]) + N(m[3])) / 3);
  if ((m = q.match(/^(\d+)x \+ (\d+) = (\d+)\./))) return String((m[3] - m[2]) / m[1]);
  return null;
}
const answer = q => { const k = right(q.q); if (k != null) return q.o.indexOf(k); const L = BANK.flat().filter(b => b[0] === q.q && q.o.includes(b[1]) && q.o.includes(b[2]) && q.o.includes(b[3])); return q.o.indexOf(L[0][1]); };

test('fourteen classes, the pay only goes up, from 300,000 to 30 million a day', () => {
  assert.equal(TCH.classes.length, 14); assert.equal(TCH.classes[0][1], 300000); assert.equal(TCH.classes.at(-1)[1], 30e6); for (let i = 1; i < 14; i++) assert.ok(TCH.classes[i][1] > TCH.classes[i - 1][1]); assert.ok(BANK.length >= TCH.open && SUMS.length >= TCH.open);
});
test('every question has three different answers, and the sums are right', () => {
  for (const [c, L] of BANK.entries()) { assert.ok(L.length >= 24, 'class ' + c); for (const q of L) { assert.equal(q.length, 4, q[0]); assert.equal(new Set(q.slice(1)).size, 3, q[0]); } assert.equal(new Set(L.map(q => q[0] + q[1])).size, L.length); }
  for (let c = 0; c < BANK.length; c++) for (let n = 0; n < 400; n++) for (const q of questions(c, 9)) { assert.equal(q.o.length, 3); assert.equal(new Set(q.o).size, 3, q.q + ' ' + q.o); const k = right(q.q); if (k != null) assert.equal(q.o[q.a], k, q.q); for (const o of q.o) assert.ok(o && !/NaN|undefined|-/.test(o) || /^-?\d|^[A-Za-z]/.test(o), q.q + ' ' + o); }
});
test('join, teach, get paid twice a day; only in the class, never faster than a lesson', () => {
  const T = setup(), a = T.mk('Ada'); T.go(a, 'start'); assert.match(T.last('Ada', 'err').m, /Become a teacher/); T.go(a, 'join'); assert.equal(T.me('Ada').kids.length, 20); assert.equal(T.me('Ada').kids.filter(k => k[1]).length, 10); assert.equal(new Set(T.me('Ada').kids.map(k => k[0])).size, 20);
  a.at = false; T.go(a, 'start'); assert.match(T.last('Ada', 'err').m, /your class/); a.at = true;
  T.go(a, 'start'); const L = T.last('Ada', 'tchgo'); assert.ok(!JSON.stringify(L).includes('"good"') && !('a' in L.q[0])); L.roll.forEach((k, i) => T.go(a, 'roll', { i, v: true })); for (let i = 0; i < 5; i++) T.go(a, 'q', { i, v: 0 }); assert.equal(T.sent.filter(([, m]) => m.t === 'tchr' && m.w === 'q').length, 1, 'one question at a time'); T.go(a, 'book', { i: 0, v: true }); T.go(a, 'end'); assert.equal(a.cash, 0);
  const p = T.lesson(a); assert.equal(p.pay, 150000); assert.equal(p.score, 100); T.lesson(a); assert.equal(a.cash, 300000); T.go(a, 'start'); assert.match(T.last('Ada', 'err').m, /tomorrow/); assert.equal(T.rec(a).l, 2);
});
test('a good teacher goes up, a careless one teaches the class again', () => {
  const T = setup(), g = T.mk('Good'), c = T.mk('Cold'), b = T.mk('Bad'); for (const C of [g, c, b]) T.go(C, 'join'); T.go(g, 'vote'); assert.match(T.last('Good', 'err').m, /after 10/);
  const v = T.season(g); assert.equal(v.yes, 20); assert.equal(v.pass, 1); assert.equal(T.rec(g).c, 1); assert.equal(T.rec(g).l, 0); assert.ok(T.me('Good').f.every(x => x === 1), 'a new class does not know you yet');
  const w = T.season(c, { care: 0 }); assert.ok(w.yes < 11, 'nobody was helped: ' + w.yes); assert.equal(w.pass, 0); assert.equal(T.rec(c).c, 0); assert.equal(T.rec(c).s, 2); assert.ok(w.why.some(q => /did not answer/.test(q))); w.y.forEach((q, i) => assert.equal(!q, !!w.why[i]));
  const k = T.season(b, { care: 0, how: 1, board: .3 }); assert.equal(k.pass, 0); assert.ok(k.why.some(q => /shouted/.test(q)));
});
test('how hard it is: about three good answers in four to the children are needed', () => {
  const run = (care, board) => { let n = 0; for (let i = 0; i < 12; i++) { const T = setup(), a = T.mk('A'); for (let j = 0; j < i; j++) T.go(a, 'info'); T.go(a, 'join'); for (let j = 0; j < i * 3; j++) T.T.handle(a, { a: 'info' }); n += T.season(a, { care: care + i * 1e-6, board }).pass; } return n; };
  if (process.env.SHOW) for (const c of [1, .9, .8, .7, .6, .5, .4]) console.log(c, [1, .8, .6].map(b => run(c, b)));
  assert.ok(run(.9, .95) >= 11); assert.ok(run(.4, 1) <= 4); assert.ok(run(.5, .8) <= 1);
});
test('ten yes and ten no is not enough; eleven is', () => {
  const T = setup(), a = T.mk('Ada'); T.go(a, 'join'); const m = n => Array.from({ length: 20 }, (_, i) => i < n ? 5 : -2);
  T.set(a, { l: 10, m: m(10) }); T.go(a, 'vote'); assert.equal(T.last('Ada', 'tchvote').pass, 0); assert.equal(T.rec(a).c, 0); T.set(a, { l: 10, m: m(11) }); T.go(a, 'vote'); assert.equal(T.last('Ada', 'tchvote').pass, 1); assert.equal(T.rec(a).c, 1); T.go(a, 'vote'); assert.equal(T.rec(a).c, 1);
});
test('walking out leaves only the bad things, pays nothing, and is no way to win the children', () => {
  const T = setup(), a = T.mk('Ada'); T.go(a, 'join'); const s0 = T.rec(a).m.reduce((x, y) => x + y, 0);
  for (let n = 0; n < 5; n++) { T.go(a, 'start'); const L = T.last('Ada', 'tchgo'); L.roll.forEach((k, i) => T.go(a, 'roll', { i, v: !L.ab.includes(k) })); T.adv(8000); T.go(a, 'need', { i: 0, v: L.need[0].o.indexOf(CARE[L.need[0].K][1]) }); T.adv(40e3); n % 2 ? T.go(a, 'stop') : T.T.bye(a); }
  assert.ok(T.rec(a).m.reduce((x, y) => x + y, 0) < s0); assert.equal(a.cash, 0); assert.equal(T.rec(a).l, 0); assert.equal(T.rec(a).n, 0);
  T.go(a, 'start'); const L = T.last('Ada', 'tchgo'); L.roll.forEach((k, i) => T.go(a, 'roll', { i, v: true })); T.adv(TCH.teach + 30e3); T.go(a, 'end'); assert.equal(a.cash, 0, 'standing there is not teaching'); assert.match(T.last('Ada', 'err').m, /did not teach/);
});
test('missed work days are noticed once; the weekend is free', () => {
  const T = setup(), a = T.mk('Ada'); T.go(a, 'join'); T.lesson(a); T.adv(4 * 864e5); const b = T.rec(a).m; T.go(a, 'start'); assert.equal(T.last('Ada', 'tchgo').gone, 1); T.rec(a).m.forEach((x, i) => assert.ok(Math.abs(x - (b[i] - 1)) < .01)); T.go(a, 'start'); assert.equal(T.last('Ada', 'tchgo').gone, 0);
});
test('the last open class keeps you there; the university asks for a certificate', () => {
  const T = setup(), a = T.mk('Ada'), all = Array(20).fill(9); T.go(a, 'join'); T.set(a, { c: 6, l: 10, m: all }); T.go(a, 'vote'); assert.equal(T.last('Ada', 'tchvote').last, 1); assert.equal(T.rec(a).c, 6); assert.equal(T.rec(a).l, 0);
  for (const [certs, c] of [[[], 12], [[{ id: 'law' }], 13]]) { const U = setup({ open: 14, certs }), b = U.mk('Uni'); U.go(b, 'join'); U.set(b, { c: 12, l: 10, m: all }); U.go(b, 'vote'); assert.equal(U.rec(b).c, c); assert.equal(U.last('Uni', 'tchvote').cert, c === 12 ? 1 : 0); }
});
test('Teacher of the Week: the best of the week, paid once, at home too', () => {
  const T = setup(), a = T.mk('Ada'), b = T.mk('Bola'); for (const C of [a, b]) T.go(C, 'join'); for (let d = 0; d < 2; d++) { T.lesson(a); T.lesson(a); T.lesson(b, { board: .2, care: .2 }); T.lesson(b, { board: .2, care: .2 }); T.adv(864e5 - 4 * (TCH.teach + 1000)); }
  assert.deepEqual(T.me('Bola').star, null); const cash = a.cash; T.adv(3 * 864e5); T.T.tick(); T.T.tick(); assert.equal(a.cash, cash + TCH.star); assert.equal(T.T.star(a.user.id), true); T.go(b, 'info'); assert.equal(T.me('Bola').star.n, 'Ada'); T.adv(7 * 864e5); T.T.tick(); assert.equal(T.T.star(a.user.id), false);
});
test('no answer is met with silence: twice is the same answer, a wrong moment says where the lesson is', () => {
  const T = setup(), a = T.mk('Ada'), n = () => T.sent.length; T.go(a, 'join'); T.go(a, 'start'); const L = T.last('Ada', 'tchgo'); T.go(a, 'start'); assert.deepEqual(T.last('Ada', 'tchgo').roll, L.roll, 'pressed twice: the same lesson');
  T.go(a, 'q', { i: 0, v: 0 }); assert.equal(T.last('Ada', 'tchsync').T, -1); L.roll.forEach((k, i) => { T.go(a, 'roll', { i, v: true }); const m = T.last('Ada', 'tchr'), c = n(); T.go(a, 'roll', { i, v: false }); assert.equal(n(), c + 1); assert.deepEqual(T.last('Ada', 'tchr'), m); });
  T.go(a, 'q', { i: 0, v: 0 }); const q = T.last('Ada', 'tchr'); T.go(a, 'q', { i: 0, v: 1 }); assert.deepEqual(T.last('Ada', 'tchr'), q, 'the first answer stays'); T.go(a, 'q', { i: 1, v: 0 }); assert.equal(T.last('Ada', 'tchsync').qa, 1); for (const [k, p] of [['need', { i: 9, v: 0 }], ['book', { i: 0, v: true }], ['end', {}], ['q', { i: 1, v: 7 }]]) { const c = n(); T.go(a, k, p); assert.equal(n(), c + 1, k); }
});
test('a dropped line: the lesson waits with its clock stopped, goes on, and is paid once', () => {
  const T = setup(), a = T.mk('Ada'); T.go(a, 'join'); T.go(a, 'start'); const L = T.last('Ada', 'tchgo'); L.roll.forEach((k, i) => T.go(a, 'roll', { i, v: !L.ab.includes(k) })); T.go(a, 'q', { i: 0, v: answer(L.q[0]) }); T.adv(10e3); T.T.bye(a); T.adv(60e3); T.T.tick(); T.T.hello(a);
  assert.equal(T.me('Ada').ls, 1); const s = T.last('Ada', 'tchsync'); assert.deepEqual([s.T, s.ro, s.qa, s.ba], [10e3, 5, 1, 0]); for (let i = 1; i < 5; i++) { T.adv(TCH.gap); T.go(a, 'q', { i, v: answer(L.q[i]) }); } T.adv(TCH.teach); L.bk.forEach((b, i) => T.go(a, 'book', { i, v: true }));
  T.T.bye(a); T.T.hello(a); a.at = false; T.go(a, 'end'); assert.equal(T.last('Ada', 'tchsync').ba, 4, 'just back: not thrown away'); assert.equal(a.cash, 0); a.at = true;
  T.go(a, 'end'); assert.equal(a.cash, 150000); const p = T.last('Ada', 'tchpaid'); T.T.bye(a); T.T.hello(a); assert.equal(T.me('Ada').ls, 0); const c = T.sent.length; T.go(a, 'end'); assert.equal(T.sent[c][1], p, 'the slip comes again'); assert.equal(a.cash, 150000, 'the money does not'); assert.equal(T.rec(a).n, 1);
});
test('away too long is walking out; a second sign in does not stop the lesson of the first', () => {
  const T = setup(), a = T.mk('Ada'); T.go(a, 'join'); const s0 = T.rec(a).m.reduce((x, y) => x + y, 0); T.go(a, 'start'); const L = T.last('Ada', 'tchgo'); L.roll.forEach((k, i) => T.go(a, 'roll', { i, v: !L.ab.includes(k) })); T.T.bye({ user: a.user }); T.adv(TCH.hold + 1000); T.T.tick(); T.T.hello(a); assert.equal(T.me('Ada').ls, 1);
  T.T.bye(a); T.adv(TCH.hold + 1000); T.T.tick(); assert.ok(T.rec(a).m.reduce((x, y) => x + y, 0) < s0); T.T.hello(a); assert.equal(T.me('Ada').ls, 0); T.go(a, 'q', { i: 0, v: 0 }); assert.equal(a.cash, 0);
});
