// The restaurant on its own: fake players, a fake clock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { createResto, RS } from '../src/resto.js';
function setup(deco = [['cooker', 0, 0, 0, 0], ['cafe_set', 0, 1, 1, 0]], paid = RS.price) {
  const db = openDb(':memory:'); let t = Date.UTC(2026, 11, 28, 11); const sent = [], online = new Map(), life = {};
  const id = db.addUser({ name: 'Ada', salt: Buffer.alloc(16), hash: Buffer.alloc(32), now: t, cash: 0 }), C = { user: { id, name: 'Ada' }, cash: 1e7, p: { in: 'Your restaurant_ab@0,0' } }; online.set(id, C); life[id] = { resto: 1, deco: { resto: deco } };
  const R = createResto({ db, now: () => t, rand: () => .5, ctx: { online, life: u => life[u], paid: () => paid, send: (_, o) => sent.push(o), err: (_, w, m) => sent.push({ t: 'err', m }), give: (c, n) => { c.cash += n; }, spend: (c, n) => { if (c.cash < n) return false; c.cash -= n; return true; } } });
  const last = k => [...sent].reverse().find(o => o.t === k), pot = k => { R.handle(C, { a: 'cook', k }); t += RS.cook; R.handle(C, { a: 'done' }); };
  return { R, C, sent, last, pot, life, id, db, skip: ms => { t += ms; }, go: s => { for (let i = 0; i < s; i++) { t += 1000; R.tick(); } } };
}
test('cook, open, serve, get paid', () => {
  const T = setup(); T.R.handle(T.C, { a: 'open', n: 4 }); assert.match(T.last('err').m, /Cook a pot/);
  T.pot('jollof'); assert.equal(T.C.cash, 1e7 - 360000); assert.equal(T.last('rs').st.jollof, 10);
  T.R.handle(T.C, { a: 'open', n: 40 }); assert.equal(T.last('rs').on, 1); assert.equal(T.C.rs.seat.length, 4, 'no more seats than the room has');
  T.go(3); const g = T.last('rs').g[0]; assert.equal(g.k, 'jollof'); T.R.handle(T.C, { a: 'serve', i: g.i }); assert.equal(T.last('rs').g[0].st, 'wait', 'the plate must be fetched first');
  T.go(3); T.R.handle(T.C, { a: 'take' }); T.R.handle(T.C, { a: 'serve', i: g.i }); assert.equal(T.last('rs').g[0].st, 'eat'); const was = T.C.cash; T.R.handle(T.C, { a: 'serve', i: g.i });
  T.go(16); assert.equal(T.last('rspay').n, 120000 + 18000); assert.equal(T.C.cash, was + 138000); assert.equal(T.last('rs').st.jollof, 9); assert.equal(T.last('rs').rep, 52); assert.equal(T.last('rs').n, 1);
});
test('a pot needs its time, the money and room; a left pot is not paid twice', () => {
  const T = setup(); T.R.handle(T.C, { a: 'cook', k: 'yam' }); T.R.handle(T.C, { a: 'done' }); assert.equal(T.last('rs').st.yam, undefined); const c = T.C.cash;
  T.R.handle(T.C, { a: 'cook', k: 'beans' }); assert.match(T.last('err').m, /Finish/); T.pot('yam'); assert.equal(T.C.cash, c); assert.equal(T.last('rs').st.yam, 10); T.R.handle(T.C, { a: 'done' }); assert.equal(T.last('rs').st.yam, 10);
  T.pot('yam'); T.R.handle(T.C, { a: 'cook', k: 'yam' }); assert.match(T.last('err').m, /Plenty/); T.C.cash = 5; T.R.handle(T.C, { a: 'cook', k: 'eba' }); assert.match(T.last('err').m, /330,000/); T.R.handle(T.C, { a: 'cook', k: '__proto__' }); assert.equal(T.C.cash, 5);
});
test('nobody waits for ever, and leaving closes the door', () => {
  const T = setup(); T.pot('eba'); T.R.handle(T.C, { a: 'open', n: 1 }); T.go(3); const cash = T.C.cash; T.go(RS.walk / 1000 + RS.wait / 1000 + 1); assert.ok(T.sent.some(o => o.t === 'rsgo')); assert.ok(T.C.rsd.rep < 50); assert.equal(T.C.rsd.st.eba, 10); assert.equal(T.C.cash, cash);
  T.C.p.in = ''; T.go(25); assert.equal(T.C.rs, null); assert.match(T.last('rsoff').why, /left/);
});
test('only the real owner, with a cooker and chairs; 200 a day; it is kept', () => {
  let T = setup(undefined, 1000); T.R.handle(T.C, { a: 'cook', k: 'yam' }); assert.match(T.last('err').m, /not yours/);
  T = setup([['cafe_set', 0, 0, 0, 0]]); T.R.handle(T.C, { a: 'cook', k: 'yam' }); assert.match(T.last('err').m, /cooker/); T = setup([['cooker', 0, 0, 0, 0]]); T.pot('yam'); T.R.handle(T.C, { a: 'open', n: 4 }); assert.match(T.last('err').m, /table/);
  T = setup(); T.pot('yam'); T.C.rsd.n = RS.day - 1; T.R.handle(T.C, { a: 'open', n: 4 }); T.go(60); assert.equal(T.C.rs.g.size, 1, 'the last customer of the day'); T.R.handle(T.C, { a: 'take' }); T.R.handle(T.C, { a: 'serve', i: 1 }); T.go(20); assert.equal(T.last('rs').n, RS.day); T.go(60); assert.equal(T.C.rs.g.size, 0);
  T.R.handle(T.C, { a: 'close' }); T.R.handle(T.C, { a: 'open', n: 4 }); assert.match(T.last('err').m, /tomorrow/); T.C.rsd = null; T.R.handle(T.C, { a: 'me' }); assert.equal(T.last('rs').n, RS.day); assert.equal(T.last('rs').st.yam, 9);
});
test('a cook and a waiter do the work and take their share', () => {
  const T = setup(); T.C.cash = 1e6; T.R.handle(T.C, { a: 'hire', w: 'ck' }); assert.match(T.last('err').m, /5,000,000/); T.C.cash = 1e8; for (const w of ['ck', 'wt', 'ck', '__proto__']) T.R.handle(T.C, { a: 'hire', w }); assert.equal(T.C.cash, 1e8 - 8e6, 'paid once each');
  T.R.handle(T.C, { a: 'open', n: 4 }); assert.equal(T.last('rs').on, 1, 'no food needed: the cook starts'); T.go(2); assert.equal(T.last('rs').pot, 'jollof'); assert.equal(T.C.cash, 1e8 - 8e6 - 360000); T.go(21); assert.equal(T.C.rsd.st.jollof, 10);
  T.go(60); const p = T.last('rspay'); assert.ok(p, 'served without the owner'); assert.ok([120000, 130000, 110000, 90000, 80000, 70000].some(k => p.n === k + Math.round(k * .05 / 1000) * 1000 - Math.round(k * .15 / 1000) * 1000), 'small tip, less the shares: ' + p.n);
  T.go(300); assert.ok(T.C.rsd.n > 10); assert.ok(!T.sent.some(o => o.t === 'rsgo'), 'nobody waits too long'); assert.ok(Object.values(T.C.rsd.st).every(n => n >= 0 && n <= RS.cap));
  const g = [...T.C.rs.g.values()].find(g => g.w && g.st === 'tray'); if (g) { T.R.handle(T.C, { a: 'serve', i: g.i }); assert.equal(g.st, 'tray', 'the plates of the waiter are not yours'); } T.R.handle(T.C, { a: 'fire', w: 'wt' }); assert.ok(![...T.C.rs.g.values()].some(g => g.st === 'tray')); assert.equal(T.last('rs').wt, 0);
});
test('they sell while you are away, for some hours, and the till keeps it', () => {
  const T = setup(); T.C.cash = 1e8; T.go(2); T.R.handle(T.C, { a: 'hire', w: 'ck' }); T.C.p.in = ''; T.go(3); T.skip(36e5); T.R.handle(T.C, { a: 'me' }); assert.equal(T.last('rs').till, 0, 'a cook alone cannot');
  T.C.p.in = 'Your restaurant_ab@0,0'; T.go(2); T.R.handle(T.C, { a: 'hire', w: 'wt' }); T.go(2); const cash = T.C.cash; T.C.p.in = ''; T.go(2); assert.match(T.last('rsoff').why, /carry on/); T.skip(36e5); T.R.handle(T.C, { a: 'me' }); const one = T.last('rs').till; assert.ok(one > 5e5 && one < 6e6, 'an hour: ' + one); assert.equal(T.C.cash, cash);
  T.R.handle(T.C, { a: 'till' }); assert.match(T.last('err').m, /till/); T.R.handle(T.C, { a: 'me' }); T.R.handle(T.C, { a: 'me' }); assert.equal(T.last('rs').till, one, 'asking again brings nothing');
  T.R.hello(T.C); assert.equal(T.last('rswait').n, one, 'kept, and told when you come back'); T.skip(20 * 36e5); T.R.handle(T.C, { a: 'me' }); const all = T.last('rs').till; T.skip(20 * 36e5); T.R.handle(T.C, { a: 'me' }); assert.equal(T.last('rs').till, all, 'only the first hours'); assert.ok(all < 2e7, 'a day: ' + all);
  T.C.p.in = 'Your restaurant_ab@0,0'; T.go(2); T.R.handle(T.C, { a: 'till' }); assert.equal(T.C.cash, cash + all); assert.equal(T.last('rs').till, 0); T.go(3000); assert.equal(T.last('rs').till, 0, 'inside and closed: nothing sells');
  T.R.hello(T.C); T.skip(36e5); T.R.handle(T.C, { a: 'me' }); assert.ok(T.last('rs').till > 0, 'the game was closed inside the restaurant: they carry on too'); T.R.handle(T.C, { a: 'away' }); const k = T.last('rs').till; T.skip(36e5); T.R.handle(T.C, { a: 'me' }); assert.equal(T.last('rs').till, k);
});
