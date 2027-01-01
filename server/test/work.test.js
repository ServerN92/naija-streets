// The workplaces on their own: fake players, a fake clock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { createWork, JOINED, WORK, PLACES, weekOf, weekEnd } from '../src/work.js';
const DAY = 864e5;
function setup() {
  const db = openDb(':memory:'); let t = Date.UTC(2026, 11, 28, 9); const sent = [], online = new Map(), ranks = {}, demoted = [];   // a Monday
  const mk = (name, r = 3) => { const id = db.addUser({ name, salt: Buffer.alloc(16), hash: Buffer.alloc(32), now: t, cash: 0 }); const C = { user: { id, name }, cash: 0 }; online.set(id, C); ranks[id] = r; return C; };
  const mkWork = () => createWork({ db, now: () => t, ctx: { online, send: (C, o) => sent.push([C.user.name, o]), err: (C, w, m) => sent.push([C.user.name, { t: 'err', m }]), ok: (C, w, m) => sent.push([C.user.name, { t: 'ok', m }]),
    give: (C, n) => { C.cash += n; }, badge: () => {}, broadcast: o => sent.push(['*', o]), rank: (p, uid) => ranks[uid], demote: (p, uid, to) => { demoted.push([uid, to]); ranks[uid] = to; return [0, 15, 60, 160, 400][to]; } } });
  const wk = mkWork(), last = (n, k) => [...sent].reverse().find(([a, o]) => a === n && o.t === k)?.[1];
  const trips = (C, n, p = 'okada', pay = 1000) => { for (let i = 0; i < n; i++) { t += 2000; wk.did(C, p, pay); } };
  return { db, wk, mk, mkWork, last, trips, ranks, demoted, online, sent, adv: ms => { t += ms; }, now: () => t };
}
test('weeks start on Monday 00:00 in Lagos', () => {
  const mon = Date.UTC(2026, 11, 27, 23); assert.equal(weekOf(mon), weekOf(mon - 1) + 1); assert.equal(weekEnd(weekOf(mon)), mon + 7 * DAY);
});
test('work counts once per payment, up to the day\'s limit; small change and unknown places count nothing', () => {
  const T = setup(), a = T.mk('Ada'); T.wk.did(a, 'okada', 100); T.wk.did(a, '__proto__', 5000); T.wk.did(a, 'tok', 5000); assert.equal(T.wk.recOf(a.user.id, 'okada').dp, 0);
  T.wk.did(a, 'okada', 1000); T.wk.did(a, 'okada', 1000); assert.equal(T.wk.recOf(a.user.id, 'okada').dp, 1, 'two at once is one trip');
  T.trips(a, 100); assert.equal(T.wk.recOf(a.user.id, 'okada').dp, WORK.dayCap); assert.equal(T.wk.seat('okada').uid, 0, 'one day is not enough for the seat');
});
test('an empty seat goes to the first who earns it; the rank is needed; the pay is once a day and only for a boss who works', () => {
  const T = setup(), a = T.mk('Ada', 1), b = T.mk('Bayo', 2); T.trips(a, 30); T.trips(b, 25); T.adv(DAY); T.trips(a, 30); assert.equal(T.wk.seat('okada').uid, 0, 'Ada has no rank for it');
  T.trips(b, 1); assert.equal(T.wk.seat('okada').n, 'Bayo'); assert.equal(T.last('*', 'wknew').title, 'Riders Chairman'); assert.equal(T.last('Bayo', 'wkme').m.boss, 'okada');
  T.wk.handle(a, { a: 'pay', p: 'okada' }); assert.match(T.last('Ada', 'err').m, /Only the Riders Chairman/);
  T.wk.handle(b, { a: 'pay', p: 'okada' }); assert.equal(b.cash, PLACES.okada.pay); T.wk.handle(b, { a: 'pay', p: 'okada' }); assert.equal(b.cash, PLACES.okada.pay); assert.match(T.last('Bayo', 'err').m, /tomorrow/);
  T.adv(DAY); T.wk.handle(b, { a: 'pay', p: 'okada' }); assert.match(T.last('Bayo', 'err').m, /must work/); T.trips(b, 1); T.wk.handle(b, { a: 'pay', p: 'okada' }); assert.equal(b.cash, 2 * PLACES.okada.pay);
  assert.equal(T.mkWork().seat('okada').n, 'Bayo', 'the seat is still there after a restart');
});
test('the seat goes round: best of last week, at most two weeks in a row, and a boss who stops working loses it', () => {
  const T = setup(), a = T.mk('Ada'), b = T.mk('Bayo'), wk = (x, y) => { for (let d = 0; d < 7; d++) { if (x) T.trips(a, x); if (y) T.trips(b, y); T.adv(DAY - 2000 * (x + y)); } T.wk.tick(); };
  wk(20, 10); assert.equal(T.wk.seat('okada').n, 'Ada'); assert.equal(T.wk.seat('okada').terms, 2, 'took it in the week, and won the next');
  wk(20, 10); assert.equal(T.wk.seat('okada').n, 'Bayo', 'two weeks are up: the next one sits'); assert.match(T.last('Ada', 'note').m, /is over/);
  wk(20, 10); assert.equal(T.wk.seat('okada').n, 'Ada'); wk(20, 0); assert.equal(T.wk.seat('okada').terms, 2); wk(20, 0); assert.equal(T.wk.seat('okada').n, 'Ada', 'nobody else is ready: she stays');
  wk(0, 0); assert.equal(T.wk.seat('okada').uid, 0); assert.ok(T.wk.recOf(a.user.id, 'okada').held >= 2);
});
test('a boss who stays away loses the seat, and nobody holds two', () => {
  const T = setup(), a = T.mk('Ada'); T.trips(a, 25); T.trips(a, 25, 'resto', 500); T.trips(a, 25, 'farmer'); T.adv(DAY); T.trips(a, 1); assert.equal(T.wk.seatOf(a.user.id), 'okada');
  T.trips(a, 10, 'farmer'); assert.equal(T.wk.seat('farmer').uid, 0); T.online.delete(a.user.id); T.adv(2 * DAY); T.wk.tick(); assert.equal(T.wk.seat('okada').n, 'Ada'); T.adv(1.1 * DAY); T.wk.tick(); assert.equal(T.wk.seat('okada').uid, 0);
});
test('sacking: a reason, below your rank, not new, two a day, one rank lower, out for a day, the points stay down', () => {
  const T = setup(), a = T.mk('Ada', 3), L = ['Bayo', 'Chi', 'Dan', 'Efe'].map(n => T.mk(n, 2)), [b, c, d, e] = L, n = T.mk('Newman', 1); T.ranks[e.user.id] = 3;
  for (let i = 0; i < 3; i++) { T.trips(a, 25); for (const x of L) T.trips(x, 5); T.adv(DAY - 1e5); } T.trips(n, 3);
  assert.equal(T.wk.seat('okada').n, 'Ada'); const sack = (C, who, why = 'late') => T.wk.handle(C, { a: 'sack', p: 'okada', n: who, why });
  sack(b, 'Chi'); assert.match(T.last('Bayo', 'err').m, /Only the/); sack(a, 'Bayo', 'x'); assert.match(T.last('Ada', 'err').m, /reason/); sack(a, 'Ada'); assert.match(T.last('Ada', 'err').m, /yourself/);
  sack(a, 'Efe'); assert.match(T.last('Ada', 'err').m, /below/); sack(a, 'Newman'); assert.match(T.last('Ada', 'err').m, /new/); sack(a, 'Nobody'); assert.match(T.last('Ada', 'err').m, /not work here/);
  T.wk.handle(a, { a: 'list', p: 'okada' }); assert.deepEqual(T.last('Ada', 'wkls').staff.filter(x => x.can).map(x => x.n).sort(), ['Bayo', 'Chi', 'Dan']); assert.equal(T.last('Ada', 'wkls').left, 2);
  sack(a, 'Bayo'); assert.deepEqual(T.demoted, [[b.user.id, 1]]); const o = T.last('Bayo', 'wkout'); assert.equal(o.by, 'Ada'); assert.equal(o.why, 'Always late'); assert.ok(T.last('Bayo', 'wkme').m.out.okada);
  const F = T.wk.fixLife(b.user.id, { job: 'okada', tk: 2, tkn: 1, jp: { okada: 900, resto: 50 } }); assert.deepEqual([F.job, F.jp.okada, F.jp.resto], ['', 15, 50]);
  assert.equal(T.wk.fixLife(b.user.id, { job: 'resto', jp: {} }).job, 'resto', 'other work stays open'); const p0 = T.wk.recOf(b.user.id, 'okada').days; T.trips(b, 3); assert.equal(T.wk.recOf(b.user.id, 'okada').dp <= 5 && T.wk.recOf(b.user.id, 'okada').days === p0, true);
  sack(a, 'Bayo'); assert.match(T.last('Ada', 'err').m, /this week already/); sack(a, 'Chi'); sack(a, 'Dan'); assert.match(T.last('Ada', 'err').m, /2 people a day/);
  T.adv(DAY + 2 * 36e5); assert.equal(T.wk.sacked(b.user.id, 'okada'), 0); assert.equal(T.wk.fixLife(b.user.id, { job: 'okada', jp: { okada: 900 } }).job, 'okada'); const g = T.wk.fixLife(b.user.id, { job: 'okada', jp: { okada: 900 } }).jp.okada; assert.ok(g > 15 && g < 200, String(g));
});
test('a shift of ten customers counts for more than one payment, and the old names of joined works still lead somewhere', () => {
  const T = setup(), a = T.mk('Ada'); T.wk.did(a, 'resto', 5000, 5); assert.equal(T.wk.recOf(a.user.id, 'resto').dp, 5); T.adv(5000); T.wk.did(a, 'resto', 5000, 500); assert.equal(T.wk.recOf(a.user.id, 'resto').dp, WORK.dayCap, 'never over the day');
  for (const [old, [j, k]] of Object.entries(JOINED)) { assert.ok(!PLACES[old], old + ' is gone'); assert.ok(PLACES[j]); assert.ok(k > 0); }
});
