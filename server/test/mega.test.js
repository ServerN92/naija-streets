// The huge businesses on their own: fake players, a fake clock, chosen luck.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { createMega, MEGA, FIRMS } from '../src/mega.js';
const DAY = 864e5, W = FIRMS.water.price;
function setup() {
  const db = openDb(':memory:'); let t = Date.UTC(2026, 11, 28, 9), luck = 0; const sent = [], online = new Map(), may = new Set(), late = [];
  const mk = (name, cash = 0, ...by) => { const id = db.addUser({ name, salt: Buffer.alloc(16), hash: Buffer.alloc(32), now: t, cash: 0 }); const C = { user: { id, name }, cash }; online.set(id, C); for (const b of by) may.add(id + b); return C; };
  const give = (C, n) => { C.cash += n; }, make = () => createMega({ db, now: () => t, rand: () => luck, ctx: { online, send: (C, o) => sent.push([C.user.name, o]), err: (C, w, m) => sent.push([C.user.name, { t: 'err', m }]), ok: (C, w, m) => sent.push([C.user.name, { t: 'ok', m }]), note: () => {}, badge: () => {}, broadcast: o => sent.push(['*', o]),
    give, spend: (C, n) => { if (C.cash < n) return false; C.cash -= n; return true; }, credit: (uid, n) => { const C = online.get(uid); if (C) give(C, n); else late.push([uid, n]); }, may: (uid, b) => may.has(uid + b), user: uid => db.userById(uid) } });
  const mg = make(), last = (n, k) => [...sent].reverse().find(([a, o]) => a === n && o.t === k)?.[1], see = (C, k) => { mg.handle(C, { a: 'me' }); return last(C.user.name, 'mgme').m.l.find(x => x.k === k); };
  return { db, mg, make, mk, last, see, online, late, adv: ms => { t += ms; }, luck: v => { luck = v; }, do: (C, a, o = {}) => mg.handle(C, { a, k: 'water', ...o }) };
}
test('only a boss of that work buys, at the right price, one owner each', () => {
  const T = setup(), a = T.mk('Ada', 3 * W, 'resto'), b = T.mk('Bayo', 9 * W, 'okada'), c = T.mk('Chi', 100, 'resto');
  T.do(b, 'buy', { n: W }); assert.match(T.last('Bayo', 'err').m, /been the boss/); T.do(c, 'buy', { n: W }); assert.match(T.last('Chi', 'err').m, /You need/); T.do(a, 'buy', { n: 5 }); assert.match(T.last('Ada', 'err').m, /price has changed/); T.do(a, 'buy', { k: '__proto__', n: W });
  T.do(a, 'buy', { n: W }); assert.equal(a.cash, 2 * W); assert.equal(T.last('*', 'mgnew').n, 'Ada'); c.cash = 9 * W; T.do(c, 'buy', { n: W }); assert.match(T.last('Chi', 'err').m, /not for sale/); assert.equal(T.see(c, 'water').box, undefined, 'the profit is the owner\'s secret');
  for (const x of ['take', 'gov', 'ask', 'meet', 'debt']) T.do(b, x, { n: W, plan: 'bold' }); assert.match(T.last('Bayo', 'err').m, /not yours/); assert.equal(T.mg.worthOf(a.user.id), W); assert.equal(T.make().mine(a.user.id)[0], 'water', 'kept after a restart');
});
test('profit: slow without a meeting, by the plan after it, at most three days wait', () => {
  const T = setup(), a = T.mk('Ada', W, 'resto'), d = W * MEGA.rate; T.do(a, 'buy', { n: W }); T.adv(DAY); assert.equal(T.see(a, 'water').box, Math.floor(d * MEGA.slow)); T.do(a, 'take'); assert.equal(a.cash, Math.floor(d * MEGA.slow)); a.cash = 0; T.do(a, 'take'); assert.equal(a.cash, 0);
  T.luck(.1); T.do(a, 'meet', { plan: 'bold' }); assert.equal(T.last('Ada', 'mgmeet').mul, 2.2); T.do(a, 'meet', { plan: 'steady' }); assert.match(T.last('Ada', 'err').m, /tomorrow/); T.do(a, 'meet', { plan: 'constructor' });
  T.adv(2 * DAY); assert.equal(T.see(a, 'water').box, Math.floor(d * (2.2 + MEGA.slow))); T.adv(9 * DAY); assert.ok(Math.abs(T.see(a, 'water').box - d * (2.2 + 2 * MEGA.slow)) < 2); assert.equal(T.see(a, 'water').full, 1);
  T.do(a, 'take'); a.cash = 0; T.luck(.9); T.do(a, 'meet', { plan: 'bold' }); assert.equal(T.last('Ada', 'mgmeet').mul, .4); T.adv(DAY); T.do(a, 'take'); assert.ok(Math.abs(a.cash - d * .4) < 2);
});
test('with the bank: a quarter now, half of the profit pays the debt, one debt at a time', () => {
  const T = setup(), a = T.mk('Ada', W, 'resto', 'okada'); T.do(a, 'buy', { n: W, loan: 1 }); assert.equal(a.cash, W * .75); const D0 = Math.ceil(W * .75 * 1.1); assert.equal(T.see(a, 'water').debt, D0); a.cash = 9e9; T.do(a, 'buy', { k: 'okada', n: FIRMS.okada.price, loan: 1 }); assert.match(T.last('Ada', 'err').m, /debt/);
  T.adv(DAY); const b = T.see(a, 'water').box; a.cash = 0; T.do(a, 'take'); assert.equal(a.cash, b - Math.floor(b / 2)); assert.equal(T.see(a, 'water').debt, D0 - Math.floor(b / 2));
  a.cash = 0; T.do(a, 'gov'); assert.equal(a.cash, 0, 'selling early: the bank takes its money first'); assert.equal(T.mg.mine(a.user.id).length, 0);
  const z = T.mk('Zed', W, 'resto'); T.do(z, 'buy', { n: W, loan: 1 }); T.do(z, 'debt'); assert.equal(z.cash, W * .75); z.cash = W; T.do(z, 'debt'); assert.equal(z.cash, W - D0); assert.equal(T.see(z, 'water').debt, 0);
});
test('selling: to the government or to another boss; then it is gone, and not back for 30 days', () => {
  const T = setup(), a = T.mk('Ada', W, 'resto'), b = T.mk('Bayo', 2 * W, 'resto'); T.do(a, 'buy', { n: W }); T.do(a, 'ask', { n: W * 9 }); assert.match(T.last('Ada', 'err').m, /Pick a price/); T.do(a, 'ask', { n: NaN }); T.do(a, 'ask', { n: W * 1.2 }); assert.equal(T.see(b, 'water').ask, W * 1.2);
  T.do(b, 'buy', { n: W }); assert.match(T.last('Bayo', 'err').m, /changed/); T.do(b, 'buy', { n: W * 1.2 }); assert.equal(b.cash, W * .8); assert.equal(a.cash, W * 1.2); assert.equal(T.see(b, 'water').mine, 1);
  T.do(a, 'take'); assert.match(T.last('Ada', 'err').m, /not yours/); T.do(b, 'gov'); assert.equal(b.cash, W * 1.6); T.do(a, 'buy', { n: W }); assert.match(T.last('Ada', 'err').m, /30 days/); T.adv(31 * DAY); T.do(a, 'buy', { n: W }); assert.equal(T.see(a, 'water').mine, 1);
});
test('a loan on a dear asking price covers only the real value; three businesses at most', () => {
  const T = setup(), a = T.mk('Ada', W, 'resto'), b = T.mk('Bayo', 2 * W, 'resto'); T.do(a, 'buy', { n: W }); T.do(a, 'ask', { n: W * 1.5 }); T.do(b, 'buy', { n: W * 1.5, loan: 1 }); assert.equal(b.cash, 2 * W - (W * 1.5 - W * .75)); assert.equal(a.cash, W * 1.5);
  const r = T.mk('Rich', 1e13, 'okada', 'fashion', 'dispatch', 'farmer'); for (const k of ['okada', 'fashion', 'dispatch', 'farmer']) T.do(r, 'buy', { k, n: FIRMS[k].price }); assert.equal(T.mg.mine(r.user.id).length, 3); assert.match(T.last('Rich', 'err').m, /no more/); assert.equal(T.mg.badgeOf(r.user.id), 'dispatch');
});
test('an owner away for two weeks is paid out; a deleted account leaves it to the government', () => {
  const T = setup(), a = T.mk('Ada', W, 'resto'), b = T.mk('Bayo', 9 * W, 'okada'); T.do(a, 'buy', { n: W }); T.do(b, 'buy', { k: 'okada', n: FIRMS.okada.price }); T.adv(20 * DAY); T.mg.tick(); assert.equal(T.see(a, 'water').mine, 1, 'online: stays');
  T.online.delete(a.user.id); T.adv(13 * DAY); T.mg.tick(); assert.equal(T.mg.mine(a.user.id).length, 1); T.adv(1.1 * DAY); T.mg.tick(); assert.equal(T.mg.mine(a.user.id).length, 0); assert.equal(T.late.length, 1); assert.ok(T.late[0][1] >= W * .8);
  T.db.deleteUser(b.user.id); T.mg.tick(); assert.equal(T.mg.firm('okada').uid, 0);
});
