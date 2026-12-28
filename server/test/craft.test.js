// Customer orders and the daily gifts on their own: fake players, a fake clock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { createCraft, CR, starsOf, levelOf } from '../src/craft.js';
import { createDaily, DY, TASKS, tasksFor } from '../src/daily.js';
function setup() {
  const db = openDb(':memory:'); let t = Date.UTC(2026, 11, 27, 9), s = 5; const sent = [], online = new Map(), certs = {}, rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const mk = name => { const id = db.addUser({ name, salt: Buffer.alloc(16), hash: Buffer.alloc(32), now: t, cash: 0 }); const C = { user: { id, name }, cash: 0, p: { in: '', x: 0, z: 0, r: 0 } }; online.set(id, C); return C; };
  const base = { online, send: (C, o) => sent.push([C.user.name, o]), err: (C, w, m) => sent.push([C.user.name, { t: 'err', w, m }]), give: (C, n) => { C.cash += n; } };
  const daily = createDaily({ db, now: () => t, ctx: base }), craft = createCraft({ db, now: () => t, rand, ctx: { ...base, cert: (uid, k) => (certs[uid] || []).includes(k), did: (C, c, st, n) => daily.order(C, c, st, n) } });
  const last = (C, k) => [...sent].reverse().find(([n, o]) => n === C.user.name && o.t === k)?.[1];
  return { db, mk, daily, craft, certs, last, online, adv: ms => { t += ms; } };
}
const go = (T, C, c, { wrong = 0, h = 5, ask = 0 } = {}) => {
  T.craft.handle(C, { a: 'me' }); const o = T.last(C, 'crme').offers.find(q => q.c === c); T.craft.handle(C, { a: 'take', id: o.id, x: C.p.x + 200, z: 0, l: 'Mushin' }); C.p.x += 200; T.craft.handle(C, { a: 'meet' });
  if (ask) T.craft.handle(C, { a: 'again' }); T.adv(CR.workMs); const w = T.last(C, 'crmeet').w; T.craft.handle(C, { a: 'done', p: w.map((v, i) => i < wrong ? (v + 1) % 4 : v), h }); return T.last(C, 'crdone'); };

test('an order: far customer, what they want only when you meet, not too fast, paid once with stars', () => {
  const T = setup(), a = T.mk('Ada'); T.craft.hello(a); const m = T.last(a, 'crme'), o = m.offers[0]; assert.equal(m.offers.length, 5); assert.equal(o.w, undefined);
  T.craft.handle(a, { a: 'take', id: o.id, x: 5, z: 5 }); assert.match(T.last(a, 'err').m, /No customer/); T.craft.handle(a, { a: 'take', id: 999, x: 200, z: 0 }); assert.match(T.last(a, 'err').m, /don go/); T.craft.handle(a, { a: 'take', id: o.id, x: NaN, z: 0 });
  T.craft.handle(a, { a: 'take', id: o.id, x: 200, z: 0, l: 'Mushin<b>' }); assert.equal(T.last(a, 'crme').job.l, 'Mushinb'); assert.equal(T.last(a, 'crme').job.w, undefined);
  T.craft.handle(a, { a: 'meet' }); assert.match(T.last(a, 'err').m, /stand with/); T.craft.handle(a, { a: 'done', p: [0, 0, 0], h: 5 }); assert.match(T.last(a, 'err').m, /Take your time/);
  a.p.x = 195; T.craft.handle(a, { a: 'meet' }); const w = T.last(a, 'crmeet').w; T.craft.handle(a, { a: 'done', p: w, h: 5 }); assert.equal(a.cash, 0, 'too fast'); T.adv(CR.workMs); a.p.x = 0; T.craft.handle(a, { a: 'done', p: w, h: 5 }); assert.equal(a.cash, 0, 'walked away');
  a.p.x = 195; T.craft.handle(a, { a: 'done', p: w, h: 5 }); assert.equal(a.cash, 75000); assert.equal(T.last(a, 'crdone').st, 5); T.craft.handle(a, { a: 'done', p: w, h: 5 }); assert.equal(a.cash, 75000);
});
test('stars, levels, the certificate, ten orders a day, an order left too long', () => {
  assert.deepEqual([starsOf(3, 5, 0), starsOf(3, 5, 1), starsOf(3, 3, 0), starsOf(2, 5, 0), starsOf(0, 0, 1), starsOf(3, 99, 0)], [5, 4, 4, 4, 1, 5]); assert.deepEqual([0, 4, 5, 15, 70, 999].map(levelOf), [0, 0, 1, 2, 4, 4]);
  const T = setup(), a = T.mk('Bayo'); T.certs[a.user.id] = ['fashion']; assert.equal(go(T, a, 'fashion').pay, 60000 * 1.5 * 1.25); assert.equal(go(T, a, 'photo', { ask: 1 }).pay, 60000); assert.equal(go(T, a, 'photo', { wrong: 3, h: 0 }).pay, 18000); assert.equal(T.last(a, 'crme').x.photo, 1, 'bad work does not count');
  for (let i = 0; i < 4; i++) go(T, a, 'photo'); assert.equal(T.last(a, 'crdone').up, 1); for (let i = 0; i < 3; i++) go(T, a, 'mech'); assert.equal(T.last(a, 'crme').left, 0); const c = a.cash; T.craft.handle(a, { a: 'take', id: T.last(a, 'crme').offers[0].id, x: a.p.x + 200, z: 0 }); assert.match(T.last(a, 'err').m, /tomorrow/); assert.equal(a.cash, c);
  T.adv(864e5); T.craft.handle(a, { a: 'me' }); const o = T.last(a, 'crme').offers[0]; T.craft.handle(a, { a: 'take', id: o.id, x: a.p.x + 200, z: 0 }); T.craft.handle(a, { a: 'take', id: o.id, x: a.p.x + 200, z: 0 }); assert.match(T.last(a, 'err').m, /Finish/); T.adv(CR.takeMs + 1); T.craft.handle(a, { a: 'me' }); assert.equal(T.last(a, 'crme').job, null); assert.match(T.last(a, 'note').m, /too long/);
});
const play = (T, C, n) => { for (let i = 0; i <= n; i++) { C.p.x += 5; T.daily.tick(); T.adv(6e4); } };
test('the daily gift: five real minutes first, once a day, bigger each day, a missed day starts again', () => {
  const T = setup(), a = T.mk('Ada'); T.daily.hello(a); T.daily.handle(a, { a: 'gift' }); assert.match(T.last(a, 'err').m, /5 more minutes/); for (let i = 0; i < 9; i++) T.daily.tick(); assert.equal(T.last(a, 'dyme').wait, 5, 'standing still is not play');
  for (let day = 0; day < 8; day++) { a.cash = 0; play(T, a, 5); if (!day) assert.equal(T.last(a, 'dyopen').n, 20000); T.daily.handle(a, { a: 'gift' }); T.daily.handle(a, { a: 'gift' }); assert.equal(a.cash, DY.gifts[day % 7]); T.adv(864e5 - 6 * 6e4); }
  T.daily.bye(a); T.adv(864e5); a.cash = 0; T.daily.hello(a); assert.equal(T.last(a, 'dyme').run, 0); play(T, a, 5); T.daily.handle(a, { a: 'gift' }); assert.equal(a.cash, 20000);
  T.daily.bye(a); T.daily.hello(a); T.daily.handle(a, { a: 'gift' }); assert.equal(a.cash, 20000, 'signing in again does not open it again');
});
test('three tasks a day, each paid once, then the bonus', () => {
  const T = setup(), a = T.mk('Efe'); T.daily.hello(a); const L = T.last(a, 'dyme').tasks.map(q => q.k), day = Math.floor((Date.UTC(2026, 11, 27, 9) + 36e5) / 864e5); assert.deepEqual(L, tasksFor(a.user.id, day)); assert.equal(new Set(L).size, 3);
  T.daily.handle(a, { a: 'task', k: L[0] }); assert.match(T.last(a, 'err').m, /Finish/); T.daily.handle(a, { a: 'task', k: '__proto__' }); T.daily.handle(a, { a: 'all' }); assert.equal(a.cash, 0);
  play(T, a, 20); for (let i = 0; i < 3; i++) for (const c of ['fashion', 'food', 'paint', 'mech', 'photo']) T.daily.order(a, c, 5, 90000); for (const k of L) { T.daily.handle(a, { a: 'task', k }); T.daily.handle(a, { a: 'task', k }); } assert.equal(a.cash, 3 * DY.task); T.daily.handle(a, { a: 'all' }); T.daily.handle(a, { a: 'all' }); assert.equal(a.cash, 3 * DY.task + DY.all);
  T.adv(864e5); T.daily.handle(a, { a: 'me' }); assert.ok(T.last(a, 'dyme').tasks.every(q => !q.got && !q.h)); for (let u = 1; u < 40; u++) for (let d = 0; d < 9; d++) for (const k of tasksFor(u, d)) assert.ok(TASKS[k]);
});
