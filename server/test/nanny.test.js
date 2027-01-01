// The nannies, the dirty classes and the Principal's visits: fake players, a fake clock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { createTeacher, TCH } from '../src/teacher.js';
import { createNanny, NANNY, NEEDS, nannyPost, nannyPay, floorOf } from '../src/nanny.js';
import { createSchool, SCH } from '../src/school.js';
import * as PN from '../../src/nanny.js';   // (the page's own file: it goes online together with the server part, or this test cannot run)

function setup() {
  const db = openDb(':memory:'); let t = Date.UTC(2026, 9, 22, 9), x = 11; const sent = [], online = new Map(), rnd = () => (x = (x * 48271) % 2147483647) / 2147483647;
  const mk = name => { const id = db.addUser({ name, salt: Buffer.alloc(16), hash: Buffer.alloc(32), now: t, cash: 0 }), C = { user: { id, name }, cash: 0, at: true }; online.set(id, C); return C; };
  const ctx = { online, send: (C, m) => sent.push([C.user.name, m]), err: (C, w, m) => sent.push([C.user.name, { t: 'err', w, m }]), ok: (C, w, m) => sent.push([C.user.name, { t: 'ok', w, m }]), give: (C, n) => { C.cash += n; }, credit: (u, n) => { const C = online.get(u); if (C) C.cash += n; }, at: C => C.at, spend: () => true };
  const now = () => t, T = createTeacher({ db, now, rnd, ctx }), N = createNanny({ db, now, rnd, ctx: { ...ctx, teach: T, school: C => C.at } }), P = createSchool({ db, now, rnd, ctx: { ...ctx, teach: T } });
  const last = (C, k) => [...sent].reverse().find(([a, m]) => a === C.user.name && m.t === k)?.[1], adv = ms => { t += ms; };
  const put = (C, p) => db.raw.prepare('INSERT INTO teacher(uid,data) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET data=excluded.data').run(C.user.id, JSON.stringify({ ...T.recOf(C.user.id), ...p }));
  // one class cleaned: how much of the floor work, how well the children are helped
  const clean = (C, part = 1, v = 0) => { N.handle(C, { a: 'start' }); const g = last(C, 'nnygo'); adv(100e3); g.need.forEach((n, i) => N.handle(C, { a: 'need', i, v: n.o.indexOf(NEEDS[n.K][1 + v]) })); N.handle(C, { a: 'end', ok: Math.round((g.s + g.drops + g.dk.length + 1) * part) }); return [g, last(C, 'nnypaid')]; };
  const lesson = C => { T.handle(C, { a: 'start' }); const L = last(C, 'tchgo'); L.roll.forEach((k, i) => T.handle(C, { a: 'roll', i, v: !L.ab.includes(k) })); for (let i = 0; i < 5; i++) { T.handle(C, { a: 'q', i, v: 0 }); adv(TCH.gap); } adv(20e3); T.handle(C, { a: 'end' }); return last(C, 'tchpaid'); };
  return { db, T, N, P, mk, last, adv, put, clean, lesson, sent, rec: C => T.recOf(C.user.id) };
}

test('the page shows the same posts, pay and rules', () => {
  assert.deepEqual(PN.POSTS, NANNY.posts); assert.deepEqual([PN.PER_DAY, PN.GOOD, PN.LOW, PN.BELL], [NANNY.perDay, NANNY.good, NANNY.low, NANNY.bell]); assert.deepEqual(Object.keys(PN.SIGNS).sort(), Object.keys(NEEDS).sort());
  for (let i = 1; i < NANNY.posts.length; i++) assert.ok(NANNY.posts[i][1] > NANNY.posts[i - 1][1] && NANNY.posts[i][2] > NANNY.posts[i - 1][2]); assert.equal(nannyPost(0), 0); assert.equal(nannyPost(999), 4); assert.equal(nannyPay(0, 1) * 3, 3e5); assert.equal(nannyPay(4, 0), 1333000);
});
test('lessons make the class dirty, a dirty class costs points and the children say it', () => {
  const S = setup(), a = S.mk('Ada'); S.T.handle(a, { a: 'join' }); assert.equal(S.last(a, 'tchme').m.cl, 70); const p1 = S.lesson(a); assert.equal(p1.cl, 35); assert.equal(p1.dirt, 0); const p2 = S.lesson(a); assert.equal(p2.dirt, 2); assert.equal(p2.cl, 0);
  S.adv(864e5); S.T.handle(a, { a: 'info' }); assert.equal(S.last(a, 'tchme').m.cl, 60, 'the children sweep in the morning');
  // the same lesson in a clean and in a dirty class
  const two = cl => { const Q = setup(), b = Q.mk('Bola'); Q.T.handle(b, { a: 'join' }); Q.put(b, { cl, cd: '2026-10-22' }); const m0 = Q.rec(b).m, r = Q.lesson(b), d = Q.rec(b); return [r.score, d.m.reduce((x, y) => x + y, 0) - m0.reduce((x, y) => x + y, 0)]; }, c = two(95), d = two(10); assert.ok(d[0] < c[0], `${d} ${c}`); assert.ok(d[1] < c[1] - 6);
});
test('the teacher can clean the class alone, one place after the other, for no money', () => {
  const S = setup(), a = S.mk('Ada'); S.T.handle(a, { a: 'join' }); S.put(a, { cl: 20, cd: '2026-10-22', fl: 1 }); for (let i = 0; i < 20; i++) { S.T.handle(a, { a: 'tidy' }); S.T.handle(a, { a: 'tidy' }); if (!i) assert.equal(S.rec(a).cl, 28, 'not two at once'); S.adv(2000); }
  assert.equal(S.rec(a).cl, 100); assert.equal(S.rec(a).fl, 0); assert.equal(a.cash, 0); S.put(a, { cl: 20 }); a.at = false; S.adv(9000); S.T.handle(a, { a: 'tidy' }); assert.equal(S.rec(a).cl, 20, 'only inside the class');
});
test('a nanny gets the class that needs it most, is paid by what is done, and the teacher hears of it', () => {
  const S = setup(), a = S.mk('Ada'), b = S.mk('Bayo'), n = S.mk('Ngozi'); for (const C of [a, b]) S.T.handle(C, { a: 'join' }); S.put(a, { cl: 30, cd: '2026-10-22', last: '2026-10-22' }); S.put(b, { cl: 50, cd: '2026-10-22', last: '2026-10-22', fl: 1 });
  S.N.handle(n, { a: 'start' }); assert.match(S.last(n, 'err').m, /Become a nanny/); S.N.handle(n, { a: 'join' }); n.at = false; S.N.handle(n, { a: 'start' }); assert.match(S.last(n, 'err').m, /Go to a school/); n.at = true;
  let [g, p] = S.clean(n); assert.equal(g.who, 'Bayo', 'the one the Principal sent'); assert.equal(p.pay, 1e5); assert.equal(p.pc, 100); assert.equal(S.rec(b).cl, 100); assert.equal(S.rec(b).fl, 0); assert.match(S.last(b, 'tchnote').m, /Ngozi cleaned your class/);
  [g, p] = S.clean(n, .5, 2); assert.equal(g.who, 'Ada'); assert.ok(p.pay >= 5e4 && p.pay < 8e4); assert.equal(p.good, 0); assert.ok(S.rec(a).cl > 60 && S.rec(a).cl < 70); assert.equal(S.last(n, 'nnyme').m.sh, 1, 'bad work brings no post');
  S.clean(n); S.N.handle(n, { a: 'start' }); assert.match(S.last(n, 'err').m, /three classes/); assert.equal(S.last(n, 'nnyme').m.n, 3); S.adv(864e5); S.N.handle(n, { a: 'info' }); assert.equal(S.last(n, 'nnyme').m.n, 0);
});
test('nobody cheats the clock, leaves the class or takes the class of another nanny', () => {
  const S = setup(), a = S.mk('Ada'), n = S.mk('Ngozi'), o = S.mk('Oge'); S.T.handle(a, { a: 'join' }); S.put(a, { cl: 30, cd: '2026-10-22', last: '2026-10-22' }); for (const C of [n, o]) S.N.handle(C, { a: 'join' });
  S.N.handle(n, { a: 'start' }); assert.equal(S.last(n, 'nnygo').who, 'Ada'); S.N.handle(o, { a: 'start' }); assert.equal(S.last(o, 'nnygo').who, '', 'a class of the school'); S.N.handle(n, { a: 'end', ok: 99 }); assert.match(S.last(n, 'err').m, /did not clean/); assert.equal(n.cash, 0);
  S.N.handle(o, { a: 'end', ok: 99 }); S.N.handle(n, { a: 'end', ok: 99 }); assert.match(S.last(n, 'err').m, /no class/); S.N.handle(n, { a: 'start' }); S.adv(60e3); n.at = false; S.N.handle(n, { a: 'end', ok: 9 }); assert.match(S.last(n, 'err').m, /left the class/); assert.equal(n.cash, 0); assert.ok(floorOf(0) === 11 && floorOf(100) === 5);
});
test('the Principal: a teacher of Primary 4 may sit, two visits a day, and the word counts for the class', () => {
  const S = setup(), a = S.mk('Ada'), p = S.mk('Prof'); S.P.handle(p, { a: 'seat' }); assert.match(S.last(p, 'err').m, /Primary 4/); S.T.handle(p, { a: 'join' }); S.put(p, { c: SCH.prin.teach }); S.P.handle(p, { a: 'seat' }); assert.equal(S.P.principal(), p.user.id);
  S.T.handle(a, { a: 'join' }); S.put(a, { cl: 20, cd: '2026-10-22', last: '2026-10-22' }); S.P.handle(a, { a: 'insp' }); assert.match(S.last(a, 'err').m, /Only the Principal/);
  const visit = (floor, slow = 20e3) => { S.P.handle(p, { a: 'insp' }); const m = S.last(p, 'schinsp'); S.adv(slow); for (const [i, v] of [[0, true], [1, true], [2, floor]]) S.P.handle(p, { a: 'inspa', i, v }); return m; };
  const c0 = p.cash; let m = visit(false); assert.equal(m.who, 'Ada'); assert.equal(S.rec(a).fl, 1); assert.match(S.last(a, 'tchnote').m, /dirty/); let d = S.last(p, 'schinspd'); assert.equal(d.pay, [8e6, 12e6, 16e6, 20e6][d.right]); assert.equal(p.cash - c0, d.pay);
  m = visit(true); assert.equal(m.who, '', 'not the same class again'); assert.equal(S.last(p, 'schinspd').n, 2); S.P.handle(p, { a: 'insp' }); assert.match(S.last(p, 'err').m, /two classes today/);
  S.adv(864e5); S.put(a, { cl: 95, cd: '2026-10-23', last: '2026-10-23', fl: 0 }); const was = S.rec(a).m[3]; m = visit(true); assert.equal(m.who, 'Ada'); assert.ok(S.rec(a).m[3] > was); assert.match(S.last(a, 'tchnote').m, /Well done/); const c1 = p.cash; S.P.handle(p, { a: 'insp' }); S.P.handle(p, { a: 'inspa', i: 0, v: true }); S.P.handle(p, { a: 'inspa', i: 1, v: true }); S.P.handle(p, { a: 'inspa', i: 2, v: true }); assert.match(S.last(p, 'err').m, /too fast/); assert.equal(p.cash, c1);
});
test('a phone that loses the line for a moment keeps its class and its lesson; away too long and it is over', () => {
  const S = setup(), n = S.mk('Ngozi'); S.N.handle(n, { a: 'join' }); S.N.handle(n, { a: 'start' }); const g = S.last(n, 'nnygo'); S.adv(60e3); S.N.bye(n); S.adv(20e3); S.N.hello(n); assert.equal(S.last(n, 'nnyme').m.w, 1);
  S.N.handle(n, { a: 'need', i: 0, v: g.need[0].o.indexOf(NEEDS[g.need[0].K][1]) }); assert.equal(S.last(n, 'nnyr').ok, 0); S.N.handle(n, { a: 'need', i: 0, v: (g.need[0].o.indexOf(NEEDS[g.need[0].K][1]) + 1) % 3 }); assert.equal(S.last(n, 'nnyr').ok, 0, 'the first answer stays');
  S.adv(40e3); S.N.handle(n, { a: 'end', ok: g.s + g.drops + g.dk.length + 1 }); assert.ok(S.last(n, 'nnypaid').pay > 0); assert.equal(S.last(n, 'nnyme').m.w, 0); const c = n.cash;
  S.N.handle(n, { a: 'start' }); S.N.bye(n); S.adv(NANNY.back + 1000); S.N.hello(n); assert.equal(S.last(n, 'nnyme').m.w, 0); S.N.handle(n, { a: 'end', ok: 9 }); assert.match(S.last(n, 'err').m, /no class/); assert.equal(n.cash, c);
  const a = S.mk('Ada'); S.T.handle(a, { a: 'join' }); S.T.handle(a, { a: 'start' }); S.T.bye(a); S.adv(15e3); S.T.hello(a); assert.equal(S.last(a, 'tchme').m.w, 1); const L = S.last(a, 'tchgo'); L.roll.forEach((k, i) => S.T.handle(a, { a: 'roll', i, v: !L.ab.includes(k) })); for (let i = 0; i < 5; i++) { S.T.handle(a, { a: 'q', i, v: 0 }); S.adv(TCH.gap); } S.adv(20e3); S.T.handle(a, { a: 'end' }); assert.ok(S.last(a, 'tchpaid').pay > 0);
  const b = S.mk('Bayo'); S.T.handle(b, { a: 'join' }); S.T.handle(b, { a: 'start' }); S.T.bye(b); S.adv(TCH.back + 1000); S.T.classes(); S.T.hello(b); assert.equal(S.last(b, 'tchme').m.w, 0);
  // an old line that closes after the new one is open changes nothing
  const d = S.mk('Dayo'); S.N.handle(d, { a: 'join' }); S.N.handle(d, { a: 'start' }); S.N.bye({ ...d }); S.adv(NANNY.back + 5000); S.N.hello(d); assert.equal(S.last(d, 'nnyme').m.w, 1);
});
