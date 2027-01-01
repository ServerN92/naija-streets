// The hotel workers and the bouncers on their own: fake players, a fake clock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { createHotelJob, HOTELJOB, HOTELNAMES, shiftPay } from '../src/hoteljob.js';
import { createBouncer, BOUNCER, CLUBS, isNight, tillNight, tillDawn } from '../src/bouncer.js';
import { gameHour } from '../src/clock.js';
import * as PH from '../../src/hoteljob.js';
import * as PB from '../../src/bouncer.js';

const DAY = 120 * 60e3, T0 = Math.ceil(Date.UTC(2026, 11, 30, 6) / DAY) * DAY;   // 06:00 in the game
function setup() {
  const db = openDb(':memory:'); let t = T0; const sent = [], online = new Map();
  const mk = name => { const id = db.addUser({ name, salt: Buffer.alloc(16), hash: Buffer.alloc(32), now: t, cash: 0 }); const C = { user: { id, name }, cash: 0, p: { has: true, x: 10, z: 10 }, where: HOTELNAMES[0] }; online.set(id, C); return C; };
  const ctx = { online, send: (C, o) => sent.push([C.user.name, o]), err: (C, w, m) => sent.push([C.user.name, { t: 'err', m }]), ok: (C, w, m) => sent.push([C.user.name, { t: 'ok', m }]), give: (C, n) => { C.cash += n; }, credit: (uid, n) => { paid[uid] = (paid[uid] || 0) + n; }, at: (C, n) => C.where === n, spent: C => { const n = C.sp || 0; C.sp = 0; return n; } }, paid = {};
  const H = createHotelJob({ db, now: () => t, ctx }), B = createBouncer({ db, now: () => t, ctx }), last = (n, k) => [...sent].reverse().find(([a, o]) => a === n && o.t === k)?.[1];
  const shift = (C, ok = 1, of = 1) => { H.handle(C, { a: 'start' }); t += 60e3; H.handle(C, { a: 'end', ok, of }); };
  return { db, H, B, mk, last, paid, online, shift, adv: ms => { t += ms; }, set: v => { t = v; }, get t() { return t; } };
}
test('the page and the server have the same posts, pay and places', () => {
  assert.deepEqual(PH.POSTS, HOTELJOB.posts); assert.deepEqual(PH.NAMES, HOTELNAMES); assert.equal(PH.PER_DAY, HOTELJOB.perDay); assert.equal(PH.GRAND, HOTELJOB.grand); assert.equal(PH.GRAND_PAY, HOTELJOB.grandPay);
  assert.deepEqual(PB.POSTS, BOUNCER.posts); assert.deepEqual(PB.CLUBS, CLUBS); assert.equal(PB.GBEDU, BOUNCER.gbedu);
  for (const L of [HOTELJOB.posts, BOUNCER.posts]) for (let i = 1; i < L.length; i++) assert.ok(L[i][1] > L[i - 1][1] && L[i][2] > L[i - 1][2], L[i][0]);
  for (let m = 0; m < 120; m++) { const t = T0 + m * 60e3 + 1000, h = gameHour(t); assert.equal(isNight(t), h >= 20 || h < 5, String(m)); assert.equal(PB.tillNight(t), tillNight(t)); assert.equal(PB.tillDawn(t), tillDawn(t)); }
});
test('everybody starts as a cleaner; four shifts a day; only in the hotel; bad work pays less', () => {
  const T = setup(), a = T.mk('Ada'); T.H.handle(a, { a: 'start' }); assert.match(T.last('Ada', 'err').m, /Apply/); T.H.handle(a, { a: 'join', h: 3 }); assert.match(T.last('Ada', 'err').m, /Receptionist and above/);
  T.H.handle(a, { a: 'join', h: 0 }); assert.match(T.last('Ada', 'ok').m, /a Cleaner/); a.where = 'street'; T.H.handle(a, { a: 'start' }); assert.match(T.last('Ada', 'err').m, /Go to Mushin Grand/); a.where = HOTELNAMES[0];
  T.H.handle(a, { a: 'start' }); assert.equal(T.last('Ada', 'htlshift').k, 'clean'); T.adv(5e3); T.H.handle(a, { a: 'end', ok: 1, of: 1 }); assert.equal(a.cash, 0); assert.equal(T.last('Ada', 'htlwait').ms, HOTELJOB.minMs - 5e3); T.adv(HOTELJOB.minMs); T.H.handle(a, { a: 'end', ok: 1, of: 1 }); assert.equal(a.cash, 75000);
  T.H.handle(a, { a: 'end', ok: 1, of: 1 }); assert.equal(a.cash, 75000, 'not twice'); T.shift(a, 0, 4); assert.equal(a.cash, 75000 + 45000, 'never under 60%'); T.shift(a); T.shift(a, 99, 4); assert.equal(a.cash, 270000); assert.equal(T.last('Ada', 'htlpaid').up, 'Room Cleaner'); T.H.handle(a, { a: 'start' }); assert.match(T.last('Ada', 'err').m, /tomorrow/); T.shift(a); assert.equal(a.cash, 270000);
});
test('from cleaner to manager; Eko Grand pays half more; the post stays after leaving', () => {
  const T = setup(), a = T.mk('Ada'); T.H.handle(a, { a: 'join', h: 0 }); const seen = [T.last('Ada', 'htlme').m.p]; for (let d = 0; d < 18; d++) { for (let i = 0; i < 4; i++) T.shift(a); T.adv(864e5); seen.push(T.last('Ada', 'htlme').m.p); } assert.equal(seen.at(-1), 9); assert.ok(seen.every((p, i) => !i || p >= seen[i - 1]));
  T.H.handle(a, { a: 'join', h: 3 }); a.where = HOTELNAMES[3]; const c = a.cash; T.shift(a); assert.equal(a.cash - c, 9e6 / 4 * 1.5); T.H.handle(a, { a: 'quit' }); assert.equal(T.H.post(a.user.id), -1); T.H.handle(a, { a: 'join', h: 1 }); assert.equal(T.H.post(a.user.id), 9); assert.equal(shiftPay(0, 0), 75000);
});
test('a manager gets a part when a player books, only for money really paid, and not for their own room', () => {
  const T = setup(), a = T.mk('Ada'), b = T.mk('Bola'); T.H.handle(a, { a: 'join', h: 0 }); for (let d = 0; d < 18; d++) { for (let i = 0; i < 4; i++) T.shift(a); T.adv(864e5); } const c = a.cash;
  T.H.handle(b, { a: 'book', h: 0 }); assert.equal(a.cash, c, 'nothing paid'); b.sp = 120000; T.H.handle(b, { a: 'book', h: 0 }); assert.equal(a.cash - c, 6000); T.H.handle(b, { a: 'book', h: 0 }); assert.equal(a.cash - c, 6000, 'one payment, one part');
  b.sp = 120000; T.H.handle(b, { a: 'book', h: 1 }); assert.equal(a.cash - c, 6000, 'another hotel'); a.sp = 2e6; T.H.handle(a, { a: 'book', h: 0 }); assert.equal(a.cash - c, 6000); T.online.delete(a.user.id); b.sp = 120000; T.H.handle(b, { a: 'book', h: 0 }); assert.equal(T.paid[a.user.id], 6000, 'away from the game');
});
test('the bouncer works at night only, at the gate, and is paid by the hour', () => {
  const T = setup(), a = T.mk('Ada'); T.B.handle(a, { a: 'join', c: 0 }); assert.match(T.last('Ada', 'err').m, /Senior Bouncer/); T.B.handle(a, { a: 'join', c: 1 }); T.B.handle(a, { a: 'start' }); assert.match(T.last('Ada', 'err').m, /opens at night/);
  T.set(T0 + 108 * 60e3); T.B.handle(a, { a: 'start' }); assert.equal(T.last('Ada', 'bncshift').ms, 8 * 60e3); T.adv(8 * 60e3); T.B.handle(a, { a: 'end', k: 0 }); assert.equal(a.cash, 300000); assert.equal(T.last('Ada', 'bncpaid').h, 9); assert.equal(T.last('Ada', 'bncme').m.sh, 1);
  T.set(T0 + DAY + 108 * 60e3); T.B.handle(a, { a: 'start' }); T.adv(3 * 8 / 9 * 60e3); T.B.handle(a, { a: 'end', k: 50 }); assert.equal(a.cash, 300000 + 130000, 'three hours and three troubles'); assert.equal(T.last('Ada', 'bncme').m.sh, 1, 'too short to count'); T.B.handle(a, { a: 'start' }); assert.match(T.last('Ada', 'err').m, /done/);
  T.set(T0 + 2 * DAY + 108 * 60e3); T.B.handle(a, { a: 'start' }); T.adv(8 * 60e3); a.p.x = 200; T.B.handle(a, { a: 'end' }); assert.match(T.last('Ada', 'err').m, /not at the gate/); assert.equal(a.cash, 430000); a.p.x = 10;
  T.set(T0 + 3 * DAY + 115.5 * 60e3); T.B.handle(a, { a: 'start' }); assert.match(T.last('Ada', 'err').m, /nearly over/);
});
test('nights bring the next post, and the big club opens to a senior', () => {
  const T = setup(), a = T.mk('Ada'); T.B.handle(a, { a: 'join', c: 1 }); for (let i = 0; i < 24; i++) { T.set(T0 + i * DAY + 108 * 60e3); T.B.handle(a, { a: 'start' }); T.adv(8 * 60e3 + 2000); T.B.handle(a, { a: 'end' }); } const n = T.last('Ada', 'bncme').m; assert.ok(n.sh >= 8 && n.sh <= 12, 'four nights a day at most: ' + n.sh); assert.equal(n.p, 2); T.B.handle(a, { a: 'join', c: 0 }); assert.equal(T.B.recOf(a.user.id).c, 0);
});

test('hotel: no chat rooms and no talking inside, only faces; the floors count as the hotel too', async () => {
  const { inHotel, FACES } = await import('../src/hoteljob.js');
  for (const r of ['Mushin Grand Hotel_ab12@1,2', 'Mushin Grand Hotel floor 3_ab12@1,2', 'Eko Grand Hotel_zz@0,0']) assert.ok(inHotel(r)); for (const r of ['', undefined, 'VELVET Eko Grand Hotel_a@0,0', 'Gbedu Club_a@1,1']) assert.ok(!inHotel(r)); assert.equal(FACES, 4);
});
