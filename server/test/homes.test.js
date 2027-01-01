// Who lives in which house, families, the look outside: fake players, a fake clock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { openDb } from '../src/db.js';
import { createHomes, outOk, homesOf, shared, HM } from '../src/homes.js';
import { lifeOk } from '../src/life.js';
function setup() {
  let t = Date.UTC(2026, 11, 31, 9); const db = openDb(':memory:'), sent = [], online = new Map(), life = {}, fr = new Set();
  const mk = (name, l = {}) => { const id = db.addUser({ name, salt: Buffer.alloc(16), hash: Buffer.alloc(32), now: t, cash: 0 }), C = { user: { id, name }, p: { x: 0, z: 0 } }; online.set(id, C); life[id] = l; return C; };
  const H = createHomes({ db, now: () => t, ctx: { online, life: uid => life[uid], user: n => db.user(n), are: (a, b) => fr.has(a + ':' + b), send: (C, o) => sent.push([C.user.name, o]), err: (C, w, m) => sent.push([C.user.name, { t: 'err', w, m }]), ok: (C, w, m) => sent.push([C.user.name, { t: 'ok', w, m }]), nameOf: id => (db.userById(id) || {}).name } });
  const T = { H, mk, online, life, adv: ms => { t += ms; }, go: (C, a, o = {}) => H.handle(C, { a, ...o }), last: (C, k) => [...sent].reverse().find(([n, o]) => n === C.user.name && o.t === k)?.[1], friends: (a, b) => { fr.add(a.user.id + ':' + b.user.id); fr.add(b.user.id + ':' + a.user.id); }, save: (C, l) => { Object.assign(life[C.user.id], l); H.sync(C.user.id, life[C.user.id]); } }; return T;
}
test('the shared first homes are those of src/starts.js', () => {
  const ids = [...readFileSync(new URL('../../src/starts.js', import.meta.url), 'utf8').matchAll(/'((?:zinc|wood|single|double):-?\d+:-?\d+)'/g)].map(m => m[1]); assert.ok(ids.length >= 15); for (const k of ids) assert.ok(shared(k), k); assert.ok(!shared('zinc:5:5'));
});
test('one household per house; the house is free again when the rent is over', () => {
  const T = setup(), a = T.mk('Ada'), b = T.mk('Bayo'), k = 'wood:100:-200'; T.go(a, 'take', { k }); assert.equal(T.last(a, 'hmtake').r, 'ok'); T.go(b, 'take', { k }); assert.deepEqual([T.last(b, 'hmtake').r, T.last(b, 'hmtake').n], ['taken', 'Ada']);
  T.save(a, { let: k, rent: 100 }); T.adv(HM.grace + 1); T.save(a, {}); assert.equal(T.H.holder(k).name, 'Ada'); T.save(a, { rent: 0, ntc: 50 }); assert.ok(T.H.holder(k), 'the notice still runs'); T.save(a, { let: '', ntc: 0 }); assert.equal(T.H.holder(k), null);
  T.go(b, 'take', { k }); assert.equal(T.last(b, 'hmtake').r, 'ok'); T.save(b, { letOwn: [k] }); assert.equal(T.H.holder(k).own, 1); T.adv(400 * 864e5); T.H.prune(); assert.ok(T.H.holder(k), 'bought: never taken back');
  T.go(a, 'take', { k: 'self:1:1' }); T.adv(20 * 864e5); T.H.prune(); assert.equal(T.H.holder('self:1:1'), null, 'a tenant who never came back');
});
test('a house paid for just now is not lost to a late save, and the free homes have no holder', () => {
  const T = setup(), a = T.mk('Ada'), b = T.mk('Bayo'); T.go(a, 'take', { k: 'zinc:9:9' }); T.save(a, { let: '' }); assert.ok(T.H.holder('zinc:9:9')); for (const C of [a, b]) { T.go(C, 'take', { k: 'zinc:-1:-582' }); assert.equal(T.last(C, 'hmtake').r, 'ok'); } assert.equal(T.H.holder('zinc:-1:-582'), null);
  T.go(a, 'take', { k: 'bad key' }); T.go(a, 'take', {}); T.life[b.user.id] = { let: 'zinc:9:9', rent: 50 }; T.H.hello(b); assert.deepEqual(T.last(b, 'hmme').gone, ['zinc:9:9']);
});
test('who lives near, and the twenty flats of a compound', () => {
  const T = setup(), a = T.mk('Ada'), b = T.mk('Bayo'); for (const [C, k] of [[a, 'wood:100:-200'], [b, 'fmb:3:11'], [b, 'wood:900:900']]) T.go(C, 'take', { k }); T.go(a, 'near', { x: 50, z: -150, f: ['fmb3'] }); assert.deepEqual(T.last(a, 'hmnear').L.map(r => [r[0], r[1]]), [['wood:100:-200', 'Ada'], ['fmb:3:11', 'Bayo']]);
  T.go(a, 'near', { x: NaN, z: 0 }); T.go(a, 'near', { x: 0, z: 0, f: ['x'] }); assert.ok(T.last(a, 'hmnear'));
});
test('rented, bought, given up: the people near see the board change', () => {
  const T = setup(), a = T.mk('Ada', { let: 'zinc:50:60', rent: 9 }), b = T.mk('Bayo'), k = 'zinc:50:60'; T.go(a, 'take', { k }); assert.deepEqual([T.last(b, 'hmone').n, T.last(b, 'hmone').own], ['Ada', 0]); T.save(a, { letOwn: [k] }); assert.deepEqual([T.last(b, 'hmone').n, T.last(b, 'hmone').own], ['Ada', 1]);
  T.adv(HM.grace + 5); T.save(a, { letOwn: [], let: '', rent: 0 }); assert.deepEqual([T.last(b, 'hmone').k, T.last(b, 'hmone').n], [k, '']);
});
test('the outside: only your own house, checked, and seen by the people near', () => {
  const T = setup(), a = T.mk('Ada', { let: 'wood:10:20', letOwn: ['wood:10:20'], est: ['A07'] }), b = T.mk('Bayo'), c = T.mk('Chi', { let: 'zinc:50:60', rent: 9 }); T.H.hello(a); T.H.hello(c); T.go(c, 'out', { k: 'let:zinc:50:60', d: { w: 'ff8800' } }); assert.match(T.last(c, 'err').m, /Only its owner/); T.go(a, 'out', { k: 'let:wood:10:20', d: { w: 'ff8800', b: 'zz', it: [['pool', 6, -9, 1.5], ['<x>', 1, 1, 1], ['plant', 1e9, 0, 0]] } });
  assert.deepEqual(T.last(b, 'hmone').d, { w: 'ff8800', it: [['pool', 6, -9, 1.5], ['plant', 45, 0, 0]] }); T.go(b, 'near', { x: 0, z: 0 }); assert.equal(T.last(b, 'hmnear').L[0][3].w, 'ff8800'); T.go(b, 'out', { k: 'let:wood:10:20', d: { w: '000000' } }); assert.match(T.last(b, 'err').m, /not yours/);
  T.go(a, 'out', { k: 'est:A07', d: { it: [['pool', 1, 1, 0]] } }); T.go(a, 'out', { k: 'est:B01', d: {} }); T.H.hello(a); assert.deepEqual(Object.keys(T.last(a, 'hmme').outs).sort(), ['est:A07', 'let:wood:10:20']); assert.equal(outOk([]), null); assert.equal(outOk({ it: Array(90).fill(['pool', 1, 1, 1]) }).it.length, HM.items);
});
test('family: a friend moves in, goes in alone, the owner takes them out', () => {
  const T = setup(), a = T.mk('Ada'), b = T.mk('Bayo'), c = T.mk('Chi'), id = C => C.user.id; T.go(a, 'fadd', { u: 'Bayo' }); assert.match(T.last(a, 'err').m, /friends/); T.friends(a, b); T.friends(a, c); T.friends(b, c); T.go(a, 'fadd', { u: 'Bayo' }); assert.match(T.last(a, 'err').m, /home of your own/);
  T.save(a, { let: 'two:5:5', rent: 99 }); T.go(a, 'fadd', { u: 'Bayo' }); assert.equal(T.last(b, 'hmask').n, 'Ada'); assert.ok(!T.H.kin(id(a), id(b))); T.go(b, 'fyes', { u: 'Ada' }); assert.ok(T.H.kin(id(a), id(b), 'let:two:5:5')); assert.ok(!T.H.kin(id(a), id(b), 'let:two:6:6')); assert.ok(!T.H.kin(id(b), id(a)));
  assert.deepEqual(T.last(b, 'hmfam').at, { n: 'Ada', k: 'let:two:5:5', on: 1 }); T.save(a, { estHome: 'A07', est: ['A07'] }); assert.equal(T.last(b, 'hmfam').at.k, 'est:A07', 'the family moves with the owner');
  T.go(c, 'fadd', { u: 'Bayo' }); T.save(c, { flat: true }); T.go(c, 'fadd', { u: 'Bayo' }); assert.match(T.last(c, 'err').m, /already lives/); T.go(b, 'frm', { u: 'Ada' }); assert.ok(T.H.kin(id(a), id(b)), 'only the owner takes people out');
  T.go(a, 'frm', { u: 'Bayo' }); assert.ok(!T.H.kin(id(a), id(b))); assert.equal(T.last(b, 'hmout').n, 'Ada'); T.go(b, 'fyes', { u: 'Ada' }); assert.match(T.last(b, 'err').m, /over/);
  T.adv(20e3); T.go(a, 'fadd', { u: 'Chi' }); T.go(c, 'fno', { u: 'Ada' }); T.go(c, 'fyes', { u: 'Ada' }); assert.ok(!T.H.kin(id(a), id(c))); T.go(a, 'fadd', { u: 'Chi' }); T.go(c, 'fyes', { u: 'Ada' }); T.go(c, 'fleave', { u: 'Ada' }); assert.ok(!T.H.kin(id(a), id(c)));
  T.go(a, 'fadd', { u: 'Bayo' }); T.go(b, 'fyes', { u: 'Ada' }); T.H.unfriend(id(b), id(a)); assert.ok(!T.H.kin(id(a), id(b)));
});
test('a family is at most six people, and the life record keeps the flag', () => {
  const T = setup(), a = T.mk('Ada', { flat: true }); for (let i = 0; i <= HM.famMax; i++) { const q = T.mk('M' + i); T.friends(a, q); T.go(a, 'fadd', { u: 'M' + i }); T.go(q, 'fyes', { u: 'Ada' }); } assert.equal(T.last(a, 'hmfam').own.length, HM.famMax); assert.match(T.last(a, 'err').m, /family is you/);
  assert.equal(lifeOk({ v: 1, fh: 1 }).fh, 1); assert.equal(lifeOk({ v: 1, let: 'fmb:3:11', rent: 5 }).let, 'fmb:3:11'); assert.equal(homesOf({ let: 'a', rent: 5 }).at, '');
});
