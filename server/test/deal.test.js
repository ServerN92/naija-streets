// The seller of the gold on its own: fake players, a fake clock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { createGold, SITES, GW } from '../src/gold.js';
import { createDeal, DL, SPOTS, TRUST } from '../src/deal.js';
function setup(db = openDb(':memory:')) {
  let t = Date.UTC(2026, 11, 28, 9), rnd = .5; const sent = [], online = new Map(), life = {}, out = {};
  const mk = (name, job, cash = 1e9) => { const id = db.addUser({ name, salt: Buffer.alloc(16), hash: Buffer.alloc(32), now: t, cash: 0 }); const C = { user: { id, name }, cash, p: { in: '', v: '', x: 0, z: 0, has: true } }; online.set(id, C); life[id] = { job, jp: { farmer: 20 } }; return C; };
  const ctx = { online, life: uid => life[uid], send: (C, o) => sent.push([C.user.name, o]), err: (C, w, m) => sent.push([C.user.name, { t: 'err', w, m }]), spend: (C, n) => { if (C.cash < n) return false; C.cash -= n; return true; }, give: (C, n) => { C.cash += n; }, credit: (uid, n) => { const C = online.get(uid); if (C) C.cash += n; else out[uid] = (out[uid] || 0) + n; } };
  const T = { mk, online, life, sent, out, db, rnd: v => { rnd = v; }, adv: ms => { t += ms; T.d.tick(); }, last: (C, k) => [...sent].reverse().find(([n, o]) => n === C.user.name && o.t === k)?.[1], go: (C, a, o = {}) => T.d.handle(C, { a, ...o }), at: (C, q) => { [C.p.x, C.p.z] = q; } };
  T.again = () => { T.g = createGold({ db, now: () => t, rand: () => rnd, ctx }); T.d = createDeal({ db, gold: T.g, now: () => t, rand: () => rnd, ctx }); }; T.again(); T.of = C => T.d.of(C.user.id); return T;
}
const M = 1e6;
function ready(bags = 10, cash = 1e9) { const T = setup(), f = T.mk('Ada', 'farmer', 0), s = T.mk('Sule', 'seller', cash); T.g.add(f.user.id, bags); T.at(f, SITES[0]); T.go(s, 'join'); return { T, f, s }; }
test('the side bag costs money, and only a seller can have one', () => {
  const T = setup(), a = T.mk('Ada', 'farmer'), p = T.mk('Poor', 'seller', 10), s = T.mk('Sule', 'seller'); T.go(a, 'join'); assert.match(T.last(a, 'err').m, /Only a seller/); T.go(p, 'join'); assert.match(T.last(p, 'err').m, /cost/); assert.equal(T.of(p).in, 0);
  T.go(p, 'take', { id: 1 }); assert.match(T.last(p, 'err').m, /side bag/); T.go(s, 'join'); T.go(s, 'join'); assert.equal(s.cash, 1e9 - DL.join); assert.equal(T.last(s, 'dl').of.length, DL.offers);
});
test('a farmer leaves bags at the hidden place, a seller goes there, the farmer is paid at once', () => {
  const { T, f, s } = ready(); T.go(f, 'post', { n: 11, p: 10 * M }); assert.match(T.last(f, 'err').m, /that many/); T.go(f, 'post', { n: 8, p: 7 }); T.go(f, 'post', { n: -2, p: 10 * M }); T.go(f, 'post', { n: 1.5, p: 10 * M }); assert.equal(T.g.bags(f.user.id), 10);
  T.go(f, 'post', { n: 8, p: 10 * M }); assert.equal(T.g.bags(f.user.id), 2); assert.equal(T.last(s, 'dlnew').n, 8); assert.equal(T.last(s, 'dl').fs[0].n, 8); T.go(f, 'post', { n: 1, p: 10 * M }); assert.match(T.last(f, 'err').m, /already/);
  const c0 = s.cash, u = f.user.id; T.go(s, 'buy', { u, n: 3, p: 10 * M }); assert.match(T.last(s, 'err').m, /hidden place/); T.at(s, SITES[0]); T.go(s, 'buy', { u, n: 3, p: 1 }); assert.match(T.last(s, 'err').m, /price/); for (const n of [0, -1, 1.5, NaN, '3']) T.go(s, 'buy', { u, n, p: 10 * M }); T.go(s, 'buy', { u, n: 9, p: 10 * M }); assert.match(T.last(s, 'err').m, /Only 8/); assert.equal(s.cash, c0);
  T.go(s, 'buy', { u, n: 3, p: 10 * M }); assert.equal(s.cash, c0 - 30 * M); assert.equal(f.cash, 30 * M); assert.equal(T.of(s).bags, 3); T.online.delete(u); T.go(s, 'buy', { u, n: 5, p: 10 * M }); assert.equal(T.out[u], 50 * M, 'paid while away'); T.go(s, 'buy', { u, n: 1, p: 10 * M }); assert.match(T.last(s, 'err').m, /gone/); assert.equal(T.of(s).bags, 8);
});
test('the side bag gets full, an empty pocket buys nothing, own bags and other people cannot be used', () => {
  const { T, f, s } = ready(20, DL.join + 25 * M), u = f.user.id; T.go(f, 'post', { n: 20, p: 10 * M }); T.at(s, SITES[0]); T.go(s, 'buy', { u, n: 3, p: 10 * M }); assert.match(T.last(s, 'err').m, /do not have it/); assert.equal(T.last(s, 'dl').fs[0].n, 20); s.cash = 1e9; T.go(s, 'buy', { u, n: 13, p: 10 * M }); assert.match(T.last(s, 'err').m, /holds 12/); T.go(s, 'buy', { u, n: 12, p: 10 * M }); assert.equal(T.of(s).bags, 12);
  T.life[u].job = 'seller'; f.cash = 1e9; T.go(f, 'join'); T.go(f, 'buy', { u, n: 1, p: 10 * M }); assert.match(T.last(f, 'err').m, /your own/); T.go(f, 'back'); assert.equal(T.g.bags(u), 8); T.go(f, 'back'); assert.equal(T.g.bags(u), 8, 'taken back once');
  T.at(f, [5, 5]); T.go(f, 'post', { n: 1, p: 10 * M }); assert.match(T.last(f, 'err').m, /hiding hole/);
});
test('an order: take it, go there, hand over, get paid once', () => {
  const { T, f, s } = ready(), u = f.user.id; T.go(f, 'post', { n: 10, p: 10 * M }); T.at(s, SITES[0]); T.go(s, 'buy', { u, n: 5, p: 10 * M }); const o = T.last(s, 'dl').of[0]; T.go(s, 'give'); assert.match(T.last(s, 'err').m, /No client/); T.go(s, 'take', { id: o.id }); T.go(s, 'take', { id: T.last(s, 'dl').of[0].id }); assert.match(T.last(s, 'err').m, /Finish/);
  const c0 = s.cash; T.go(s, 'give'); assert.match(T.last(s, 'err').m, /Stand/); T.at(s, SPOTS[o.s]); s.p.v = 'sedan'; T.go(s, 'give'); assert.match(T.last(s, 'err').m, /motor/); s.p.v = ''; s.p.in = 'flat@x'; T.go(s, 'give'); s.p.in = ''; assert.equal(s.cash, c0); T.go(s, 'give'); assert.equal(s.cash, c0 + o.n * o.p); assert.equal(T.of(s).bags, 5 - o.n); T.go(s, 'give'); assert.equal(s.cash, c0 + o.n * o.p); assert.equal(T.of(s).sold, o.n);
});
test('too late, too few bags, given up; and nothing is lost when the server restarts', () => {
  const { T, s } = ready(); const o = T.last(s, 'dl').of[0]; T.go(s, 'take', { id: o.id }); T.at(s, SPOTS[o.s]); T.go(s, 'give'); assert.match(T.last(s, 'err').m, /wants/); T.again(); T.go(s, 'me'); assert.equal(T.last(s, 'dl').job.n, o.n); T.adv(DL.time + DL.slack + 1000); assert.equal(T.of(s).job, null); assert.equal(T.last(s, 'dlend').k, 'late'); assert.equal(T.of(s).late, 1);
  T.go(s, 'me'); const l = T.last(s, 'dl').of; assert.equal(l.length, DL.offers); assert.equal(new Set(l.map(q => q.s)).size, DL.offers, 'three different places'); T.go(s, 'take', { id: l[0].id }); T.go(s, 'quit'); assert.equal(T.of(s).late, 2); T.go(s, 'take', { id: 99999 }); assert.match(T.last(s, 'err').m, /somebody else/);
});
test('trust brings bigger orders, up to more than a billion, and each always pays more than the farmer', () => {
  const { T, s } = ready(); const d = T.of(s); for (const [i, q] of TRUST.entries()) for (const r of [0, .999]) { d.sold = q.at; d.of = []; T.rnd(r); T.go(s, 'me'); const o = T.last(s, 'dl').of[0]; assert.equal(T.last(s, 'dl').tr, i); assert.equal(o.n, q.n[r ? 1 : 0]); assert.equal(o.p, q.p[r ? 1 : 0] * M); assert.ok(o.n <= DL.bag); assert.ok(o.p > Math.max(...DL.prices)); }
  assert.ok(TRUST[4].n[1] * TRUST[4].p[1] * M > 1e9);
});
test('the farm tells where others are growing now', () => {
  const T = setup(), a = T.mk('Ada', 'farmer'), b = T.mk('Bayo', 'farmer'); T.at(a, SITES[2]); T.g.handle(a, { a: 'start', x: SITES[2][0], z: SITES[2][1] }); T.g.handle(b, { a: 'me' }); assert.deepEqual(T.last(b, 'gw').full, [2]); T.g.handle(a, { a: 'me' }); assert.deepEqual(T.last(a, 'gw').full, []); assert.ok(GW.seed > 0);
});
