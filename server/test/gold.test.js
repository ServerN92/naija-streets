// The secret farm on its own: fake players, a fake clock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { createGold, GW } from '../src/gold.js';
function setup(db = openDb(':memory:'), t = Date.UTC(2026, 11, 27, 9), rand = () => .5) {
  const sent = [], online = new Map(), life = {};
  const mk = (name, cash = 1e9, pts = 20) => { const id = db.addUser({ name, salt: Buffer.alloc(16), hash: Buffer.alloc(32), now: t, cash: 0 }); const C = { user: { id, name }, cash, p: { in: '', x: 100, z: 200, has: true } }; online.set(id, C); life[id] = { jp: { farmer: pts } }; return C; };
  const mkG = () => createGold({ db, now: () => t, rand, ctx: { online, life: uid => life[uid], send: (C, o) => sent.push([C.user.name, o]), err: (C, w, m) => sent.push([C.user.name, { t: 'err', w, m }]), spend: (C, n) => { if (C.cash < n) return false; C.cash -= n; return true; } } });
  const T = { g: mkG(), mk, online, life, db, sent, last: (C, k) => [...sent].reverse().find(([n, o]) => n === C.user.name && o.t === k)?.[1], adv: ms => { for (let n = ms; n > 0; n -= 5000) { t += Math.min(5000, n); T.g.tick(); } }, jump: ms => { t += ms; }, again: () => { T.g = mkG(); } };
  T.go = (C, a, o = {}) => T.g.handle(C, { a, ...o }); T.c = C => T.g.crop(C.user.id); T.plant = C => T.go(C, 'start', { x: C.p.x, z: C.p.z });
  T.next = C => { for (let i = 0; i < 60 && T.c(C) && !T.c(C).ask && !T.c(C).dead; i++) T.adv(5000); return T.c(C).ask; }; return T;
}
test('a careful farmer who stays gets the full harvest', () => {
  const T = setup(), a = T.mk('Ada'); T.plant(a); assert.equal(a.cash, 1e9 - GW.seed); let n = 0, k; while ((k = T.next(a)) !== 'cut') { T.adv(10e3); T.go(a, 'care', { k: k === 'water' ? 'bugs' : 'water' }); assert.equal(T.c(a).k, n, 'the wrong care does nothing'); T.go(a, 'care', { k }); assert.equal(T.c(a).k, ++n); T.go(a, 'care', { k }); assert.equal(T.c(a).k, n, 'once each time'); }
  assert.equal(n, GW.asks); T.go(a, 'cut'); assert.equal(T.last(a, 'gwcut').n, GW.max); assert.equal(T.g.bags(a.user.id), GW.max); T.go(a, 'cut'); assert.equal(T.g.bags(a.user.id), GW.max); assert.equal(T.c(a), null);
  assert.equal(T.g.take(a.user.id, 11), false); assert.equal(T.g.take(a.user.id, -3), false); assert.equal(T.g.take(a.user.id, 4), true); assert.equal(T.g.bags(a.user.id), 6);
});
test('slow hands get fewer bags', () => {
  const T = setup(), a = T.mk('Ada'); T.plant(a); let k; while ((k = T.next(a)) !== 'cut') { T.adv(75e3); T.go(a, 'care', { k }); } T.go(a, 'cut'); const n = T.last(a, 'gwcut').n; assert.ok(n >= GW.min && n < 7, String(n));
});
test('no water, no spray, no harvest in time: all is lost', () => {
  const T = setup(), a = T.mk('Ada'); T.plant(a); assert.equal(T.next(a), 'water'); T.adv(GW.win + GW.slack + 6000); assert.equal(T.c(a).dead, 'dry'); T.go(a, 'care', { k: 'water' }); T.go(a, 'cut'); assert.equal(T.g.bags(a.user.id), 0);
  T.plant(a); assert.match(T.last(a, 'err').m, /Dig out/); T.go(a, 'dig'); T.plant(a); let k; while ((k = T.next(a)) !== 'cut') T.go(a, 'care', { k }); T.adv(GW.cut + GW.slack + 6000); assert.equal(T.c(a).dead, 'late');
});
test('the farmer has to be there: away two minutes, or offline, loses it; a short walk does not', () => {
  const T = setup(), a = T.mk('Ada'); T.plant(a); a.p.x += 500; T.adv(60e3); assert.ok(T.c(a).away >= 55e3); assert.ok(!T.c(a).dead); a.p.x -= 500; T.adv(5000); assert.equal(T.c(a).away, 0);
  a.p.in = 'flat@Ada'; T.adv(GW.away + 5000); assert.equal(T.c(a).dead, 'away'); a.p.in = ''; T.go(a, 'dig'); T.plant(a); T.online.delete(a.user.id); T.adv(GW.away + 5000); assert.equal(T.c(a).dead, 'away');
});
test('who may plant: real farmers with money, by the beds, one farmer in a place, three times a day', () => {
  const T = setup(), a = T.mk('Ada'), b = T.mk('Bayo'), c = T.mk('Chi', 1e9, 3), p = T.mk('Poor', 10); T.plant(c); assert.match(T.last(c, 'err').m, /farmers/); T.plant(p); assert.match(T.last(p, 'err').m, /cost/); assert.equal(T.c(p), null);
  T.go(a, 'start', { x: 900, z: 900 }); assert.match(T.last(a, 'err').m, /Stand/); T.go(a, 'start', { x: 'x', z: null }); T.go(a, 'start', { x: NaN, z: 1 }); assert.equal(T.c(a), null); T.plant(a); T.plant(b); assert.match(T.last(b, 'err').m, /Another farmer/); assert.equal(b.cash, 1e9);
  T.adv(5000); const o = T.last(b, 'gwo'); assert.equal(o.l.length, 1); assert.equal(o.l[0].n, 'Ada'); assert.equal(T.last(a, 'gwo'), undefined); b.p.x += 400; T.adv(5000); assert.equal(T.last(b, 'gwo').l.length, 0); T.plant(b); assert.ok(T.c(b));
  T.go(a, 'care', { k: 'water' }); assert.equal(T.c(a).k, 0, 'not before it asks'); for (let i = 0; i < 2; i++) { T.go(a, 'dig'); T.plant(a); } T.go(a, 'dig'); T.plant(a); assert.match(T.last(a, 'err').m, /tomorrow/); T.adv(5000); T.jump(864e5); T.plant(a); assert.ok(T.c(a));
});
test('care only counts beside the plants, and a server restart is forgiven', () => {
  const T = setup(), a = T.mk('Ada'); T.plant(a); T.next(a); a.p.x += 40; T.go(a, 'care', { k: 'water' }); assert.equal(T.c(a).k, 0); a.p.x -= 40; T.jump(3600e3); T.again(); T.adv(20e3); assert.ok(!T.c(a).dead); T.go(a, 'care', { k: 'water' }); assert.equal(T.c(a).k, 1);
  const v = T.last(a, 'gw').c; assert.equal(v.plan, undefined, 'the phone is not told what comes next'); assert.ok(v.g2 > v.g);
});
