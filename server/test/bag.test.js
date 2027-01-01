// The bag and the cash in it, on its own: fake players, a fake clock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { createBag, BAG, feeOf, TAKE, HOMEFOOD, HOMEDAY } from '../src/bag.js';
const M = 1e6;
function setup() {
  let t = Date.UTC(2026, 11, 28, 9); const db = openDb(':memory:'), sent = [], online = new Map(), fees = []; let shut = null;
  const mk = (name, tier, cash) => { const id = db.addUser({ name, salt: Buffer.alloc(16), hash: Buffer.alloc(32), now: t, cash: 0 }); const C = { user: { id, name }, cash, k: tier, p: { id: id * 7, x: 0, z: 0, has: true, in: '', v: '', lv: 0, ver: 0 } }; online.set(id, C); return C; };
  const ctx = { online, send: (C, o) => sent.push([C.user.name, o]), err: (C, w, m) => sent.push([C.user.name, { t: 'err', w, m }]), spend: (C, n) => { if (C.cash < n) return false; C.cash -= n; return true; }, give: (C, n) => { C.cash += n; }, tier: C => C.k, pos: () => shut, posFee: (C, id, n) => fees.push([id, n]),
    near: (C, o) => { for (const D of online.values()) if (D !== C) sent.push([D.user.name, o]); }, beside: (C, i, r) => [...online.values()].find(D => D !== C && D.p.id === i && Math.hypot(D.p.x - C.p.x, D.p.z - C.p.z) <= r) || null };
  const T = { mk, sent, fees, adv: ms => { t += ms; }, shut: v => { shut = v; }, go: (C, a, o = {}) => T.b.handle(C, { a, ...o }), hand: C => T.b.cash(C.user.id), err: C => { const e = [...sent].reverse().find(([n, o]) => n === C.user.name && o.t === 'err'); return e ? e[1].m : ''; }, last: (C, k) => [...sent].reverse().find(([n, o]) => n === C.user.name && o.t === k)?.[1] };
  T.again = () => { T.b = createBag({ db, now: () => t, ctx }); }; T.again(); return T;
}
test('cash comes out of the bank up to the limit of the title, with a charge, and goes back in free', () => {
  const T = setup(), a = T.mk('Ada', 2, 100 * M); T.go(a, 'out', { n: 50 * M, at: 'atm' }); assert.equal(T.hand(a), 50 * M); assert.equal(a.cash, 50 * M - 100); T.go(a, 'out', { n: 1000, at: 'atm' }); assert.match(T.err(a), /at most/); assert.equal(T.hand(a), 50 * M);
  T.again(); assert.equal(T.hand(a), 50 * M, 'kept'); T.go(a, 'in', { n: 20 * M }); assert.equal(a.cash, 70 * M - 100); T.go(a, 'in', { n: 31 * M }); assert.match(T.err(a), /do not have/); T.go(a, 'in', { n: 'all' }); assert.equal(T.hand(a), 0); assert.equal(a.cash, 100 * M - 100);
  const p = T.mk('Poor', 0, 5000); T.go(p, 'out', { n: 5000, at: 'atm' }); assert.match(T.err(p), /charge/); assert.equal(p.cash, 5000);
});
test('people near see somebody use the ATM, but never the amount', () => {
  const T = setup(), a = T.mk('Ada', 2, 10 * M), b = T.mk('Bola', 0, 0); T.go(a, 'atm', { s: 1 }); assert.deepEqual(T.last(b, 'bgatm'), { t: 'bgatm', i: a.p.id, s: 1 }); T.go(a, 'out', { n: 1 * M, at: 'atm' }); assert.deepEqual(T.last(b, 'bgatm'), { t: 'bgatm', i: a.p.id, s: 2 }); assert.equal(T.last(b, 'bgout'), undefined);
  const n = T.sent.length; T.go(a, 'out', { n: 1 * M, at: 'pos', id: 'pos_1' }); assert.ok(!T.sent.slice(n).some(([, o]) => o.t === 'bgatm')); a.p.v = 'okada'; const k = T.sent.length; T.go(a, 'atm', { s: 1 }); assert.equal(T.sent.length, k);
});
test('odd numbers and unknown places change nothing', () => {
  const T = setup(), a = T.mk('Ada', 2, 10 * M); for (const n of [0, -5000, 1500.5, NaN, Infinity, '5000', 2 ** 60, null]) for (const x of ['out', 'in', 'spray', 'give', 'lose']) T.go(a, x, { n, at: 'atm', i: 1 }); for (const at of ['x', '__proto__', 'constructor', undefined]) T.go(a, 'out', { n: 5000, at }); for (const k of ['x', '__proto__', 'constructor']) { T.go(a, 'kind', { k }); T.go(a, 'buy', { k }); T.go(a, 'eat', { k }); }
  assert.equal(a.cash, 10 * M); assert.equal(T.hand(a), 0); assert.deepEqual(T.b.of(a.user.id).it, {});
});
test('a POS takes 1% for its owner, and says no when it is closed', () => {
  const T = setup(), a = T.mk('Ada', 2, 100 * M); T.go(a, 'out', { n: 2 * M, at: 'pos', id: 'pos_1' }); assert.deepEqual(T.fees, [['pos_1', 20000]]); assert.equal(a.cash, 98 * M - 20000); T.shut('closed'); T.go(a, 'out', { n: 2 * M, at: 'pos', id: 'pos_1' }); assert.match(T.err(a), /closed/); assert.equal(T.hand(a), 2 * M);
  assert.equal(feeOf('pos', 1000), 100); assert.equal(feeOf('pos', 9e8), 100000); assert.equal(feeOf('club', 1 * M), 20000);
});
test('spraying uses only the cash in hand, the people near see it, not from a motor and not too fast', () => {
  const T = setup(), a = T.mk('Ada', 2, 90 * M), b = T.mk('Bola', 0, 0); T.go(a, 'spray', { n: 1 * M }); assert.match(T.err(a), /Withdraw/); T.go(a, 'out', { n: 10 * M, at: 'atm' }); T.go(a, 'spray', { n: 3 * M }); assert.equal(T.hand(a), 7 * M); assert.deepEqual(T.last(b, 'bgspray'), { t: 'bgspray', i: a.p.id, n: 3 * M }); assert.equal(T.hand(b), 0); assert.equal(b.cash, 0);
  T.go(a, 'spray', { n: 3 * M }); assert.equal(T.hand(a), 7 * M, 'too fast'); T.adv(3000); a.p.v = 'okada'; T.go(a, 'spray', { n: 3 * M }); assert.match(T.err(a), /motor/); assert.equal(T.hand(a), 7 * M);
});
test('giving cash: next to you, what they can carry, and a limit for the day', () => {
  const T = setup(), a = T.mk('Ada', 2, 200 * M), b = T.mk('Bola', 0, 0), r = T.mk('Rich', 5, 0), i = b.p.id; T.go(a, 'out', { n: 50 * M, at: 'atm' }); b.p.x = 9; T.go(a, 'give', { i, n: 1000 }); assert.match(T.err(a), /next to/); b.p.x = 2; T.go(a, 'give', { i, n: 6e5 }); assert.match(T.err(a), /cannot carry/); T.go(a, 'give', { i, n: 5e5 }); assert.equal(T.hand(b), 5e5); assert.equal(T.last(b, 'bggot').from, 'Ada');
  T.go(a, 'give', { i: a.p.id, n: 1000 }); assert.equal(T.hand(a), 49.5 * M); T.go(a, 'give', { i: r.p.id, n: 49.5 * M }); T.go(a, 'out', { n: 50 * M, at: 'atm' }); T.go(a, 'give', { i: r.p.id, n: 1000 }); assert.match(T.err(a), /Today/); T.adv(864e5); T.go(a, 'give', { i: r.p.id, n: 1000 }); assert.equal(T.hand(r), 49.5 * M + 1000);
});
test('robbers get only what is in the hand', () => {
  const T = setup(), a = T.mk('Ada', 2, 100 * M), b = T.mk('Bola', 1, 9 * M); assert.equal(T.b.rob(b, a), 0); T.go(a, 'out', { n: 8 * M, at: 'atm' }); const bank = a.cash; assert.equal(T.b.rob(b, a), 2 * M); assert.equal(T.hand(a), 6 * M); assert.equal(T.hand(b), 2 * M); assert.equal(a.cash, bank); T.go(b, 'out', { n: 3 * M, at: 'atm' }); T.b.rob(b, a); assert.equal(T.hand(b), 5 * M, 'no more than they can carry');
  T.go(a, 'lose', { n: 99 * M }); assert.equal(T.hand(a), 0); assert.equal(a.cash, bank);
});
test('three bags: bought once, each with its room, seen by the others, and food for later', () => {
  const T = setup(), a = T.mk('Ada', 1, 1.5 * M); T.b.hello(a); assert.equal(a.p.bg, 'p0'); T.go(a, 'kind', { k: 'purse', c: 2 }); assert.equal(a.p.bg, 'm2'); assert.equal(a.cash, .5 * M); T.go(a, 'kind', { k: 'pack' }); T.go(a, 'kind', { k: 'purse', c: 1 }); assert.equal(a.cash, .5 * M, 'paid once'); T.go(a, 'buy', { k: 'water' }); T.go(a, 'buy', { k: 'pie' }); T.go(a, 'buy', { k: 'pie' }); assert.match(T.err(a), /full/); assert.equal(a.cash, .5 * M - 2500);
  T.go(a, 'eat', { k: 'pie' }); assert.equal(T.last(a, 'bgeat').k, 'pie'); const n = T.sent.filter(([, o]) => o.t === 'bgeat').length; T.go(a, 'eat', { k: 'pie' }); assert.equal(T.sent.filter(([, o]) => o.t === 'bgeat').length, n, 'only what is there'); T.go(a, 'kind', { k: 'pack' }); for (let i = 0; i < 5; i++) T.go(a, 'buy', { k: 'water' }); T.go(a, 'kind', { k: 'purse' }); assert.match(T.err(a), /holds 2/); T.go(a, 'kind', { k: 'hand' }); assert.equal(a.p.bg, 'h0'); T.go(a, 'wear', { on: 0 }); assert.equal(a.p.bg, '');
});
test('every place sells its own food to carry, at its own price; a bag that is full takes no more; the page and the server have the same list', async () => {
  const { MENU, TAKE } = await import('../src/bag.js'), F = await import('../../src/food.js'); assert.deepEqual(MENU, F.MENU); assert.deepEqual(TAKE, Object.keys(F.FOOD).filter(F.canBag)); for (const L of Object.values(MENU)) for (const k of Object.keys(L)) assert.ok(F.FOOD[k], k);
  const T = setup(), a = T.mk('Ada', 1, 1e6), b = T.mk('Bola', 1, 0); T.go(a, 'buy', { k: 'suya', at: 'street' }); assert.equal(a.cash, 988000); T.go(a, 'buy', { k: 'suya', at: 'mama' }); T.go(a, 'buy', { k: 'beer', at: 'bar' }); T.go(a, 'buy', { k: 'toString', at: 'bar' }); T.go(a, 'buy', { k: 'pie', at: '__proto__' }); assert.equal(a.cash, 988000, 'not sold there, or no open bottle in a bag');
  T.go(a, 'eat', { k: 'suya' }); assert.equal(T.last(a, 'bgeat').k, 'suya'); assert.equal(T.last(b, 'bgmunch').k, 'suya', 'people near see you eat'); assert.equal(T.last(a, 'bg').it.suya, undefined, 'finished');
  for (let i = 0; i < 25; i++) T.go(a, 'buy', { k: 'water', at: 'canteen' }); assert.equal(T.last(a, 'bg').it.water, BAG.kinds.pack.room); assert.match(T.err(a), /full/); assert.equal(T.b.full(a), true); assert.equal(T.b.add(a, 'yamegg'), false); T.go(a, 'drop', { k: 'water' }); assert.equal(T.b.add(a, 'yamegg'), true); assert.equal(T.b.add(b, 'champagne'), false); T.again(); T.go(a, 'me'); assert.equal(T.last(a, 'bg').it.yamegg, 1, 'kept');
});
test('a plate from your own kitchen goes in the bag: only home dishes, only when there is room, and so many in a day', () => {
  const T = setup(), a = T.mk('Ada', 0, 0), it = () => T.b.of(a.user.id).it, sum = () => Object.values(it()).reduce((x, y) => x + y, 0);
  for (const k of HOMEFOOD) assert.ok(TAKE.includes(k), k); for (const k of ['champagne', 'suya', '__proto__', 'constructor', null, 7, undefined]) T.go(a, 'home', { k }); assert.deepEqual(it(), {});
  T.go(a, 'home', { k: 'jolplate' }); assert.deepEqual(it(), { jolplate: 1 }); assert.deepEqual(T.last(a, 'bggot2'), { t: 'bggot2', k: 'jolplate', h: 1 }); assert.equal(a.cash, 0);
  for (let i = 1; i < HOMEDAY; i++) { T.go(a, 'home', { k: 'yamegg' }); if (sum() > 3) T.go(a, 'eat', { k: 'yamegg' }); } const n = sum(); T.go(a, 'home', { k: 'yamegg' }); assert.match(T.err(a), /tomorrow/); assert.equal(sum(), n);
  T.adv(864e5); T.go(a, 'home', { k: 'eba' }); T.go(a, 'home', { k: 'ebafish' }); assert.equal(sum(), n + 1, 'a new day');
  const b = T.mk('Bola', 2, 5e6); T.go(b, 'kind', { k: 'purse', c: 0 }); for (let i = 0; i < 4; i++) T.go(b, 'home', { k: 'noodles' }); assert.deepEqual(T.b.of(b.user.id).it, { noodles: BAG.kinds.purse.room }); assert.match(T.err(b), /full/);
});
