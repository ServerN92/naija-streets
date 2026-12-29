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
// ---- friends who visit
import { createVisits } from '../src/visit.js';
function visit(o = {}) {
  const T = setup(o.deco), got = [], did = [], D = { user: { id: 77, name: 'Bola' }, cash: 1e6, p: { in: 'resto@Ada' } }, X = { user: { id: 78, name: 'Stranger' }, cash: 1e6, p: { in: 'resto@Ada' } }, seen = [], friends = new Set([77]);
  T.C.p.in = 'resto@Ada'; const online = new Map([[T.id, T.C], [77, D], [78, X]]); let t = Date.UTC(2026, 11, 28, 11);
  const box = c => (c === D ? got : c === X ? seen : T.sent), R = createResto({ db: T.db, now: () => t, rand: () => .5, ctx: { online, life: u => T.life[u], paid: () => RS.price, user: n => ({ Ada: { id: T.id, name: 'Ada' }, Bola: { id: 77, name: 'Bola' } })[n] || null, mayBeIn: (r, uid) => (uid === T.id || friends.has(uid) ? 'resto' : false),
    send: (c, m) => box(c).push(m), err: (c, w, m) => box(c).push({ t: 'err', m }), give: (c, n) => { c.cash += n; }, spend: (c, n) => { if (c.cash < n) return false; c.cash -= n; return true; }, did: (c, n) => did.push(n) } });
  const last = (L, k) => [...L].reverse().find(q => q.t === k), pot = k => { R.handle(T.C, { a: 'cook', k }); t += RS.cook; R.handle(T.C, { a: 'done' }); };
  return { ...T, R, D, X, got, seen, did, online, friends, last, pot, own: m => R.handle(T.C, m), bola: m => R.handle(D, { u: 'Ada', ...m }), go: s => { for (let i = 0; i < s; i++) { t += 1000; R.tick(); } } };
}
test('a friend sits, orders, pays when the plate comes; the owner gets exactly that', () => {
  const T = visit(); T.bola({ a: 'in' }); const v = T.last(T.got, 'rs'); assert.equal(v.host, 'Ada'); for (const k of ['m', 'tm', 'till', 'n']) assert.equal(v[k], undefined, 'the owner\'s money stays private: ' + k);
  T.bola({ a: 'sit', s: 0 }); assert.match(T.last(T.got, 'err').m, /closed/); T.pot('jollof'); T.own({ a: 'open', n: 4 }); T.bola({ a: 'order', k: 'jollof', p: 120000 }); assert.match(T.last(T.got, 'err').m, /Sit down/);
  T.bola({ a: 'sit', s: 2 }); assert.equal(T.last(T.got, 'rssit').s, 2); T.bola({ a: 'order', k: 'yam', p: 90000 }); assert.match(T.last(T.got, 'err').m, /finished/); T.bola({ a: 'order', k: 'jollof', p: 1 }); assert.match(T.last(T.got, 'err').m, /price/); T.bola({ a: 'order', k: '__proto__', p: 1 });
  T.bola({ a: 'order', k: 'jollof', p: 120000 }); T.bola({ a: 'order', k: 'jollof', p: 120000 }); assert.match(T.last(T.got, 'err').m, /already/); assert.equal(T.D.cash, 1e6, 'nothing is paid yet'); const g = T.last(T.sent, 'rs').g.find(q => q.f === 'Bola'); assert.equal(g.s, 2);
  T.go(4); T.own({ a: 'take' }); const was = T.C.cash; T.own({ a: 'serve', i: g.i }); T.own({ a: 'serve', i: g.i }); assert.equal(T.D.cash, 1e6 - 120000); assert.equal(T.C.cash, was + 120000); assert.equal(T.last(T.got, 'rsbill').n, 120000); assert.deepEqual(T.did, [120000]); assert.equal(T.C.rsd.st.jollof, 9); assert.equal(T.C.rsd.n, 0, 'not one of the 200 customers');
  T.go(15); assert.ok(!T.last(T.sent, 'rs').g.some(q => q.f)); assert.equal(T.D.cash, 1e6 - 120000); T.bola({ a: 'order', k: 'jollof', p: 120000 }); assert.ok(T.last(T.sent, 'rs').g.some(q => q.f), 'a second plate without standing up');
});
test('leaving, closing, no money, no service: nobody pays for nothing', () => {
  const T = visit(); T.pot('eba'); T.own({ a: 'open', n: 4 }); const order = () => { T.bola({ a: 'sit', s: 1 }); T.bola({ a: 'order', k: 'eba', p: 110000 }); return T.last(T.sent, 'rs').g.find(q => q.f); };
  let g = order(); T.go(4); T.own({ a: 'take' }); T.D.p.in = ''; T.own({ a: 'serve', i: g.i }); assert.equal(T.D.cash, 1e6); assert.equal(T.C.rsd.st.eba, 10); T.go(1); assert.equal(T.C.rs.fs.size, 0);
  T.D.p.in = 'resto@Ada'; g = order(); T.D.cash = 5; T.go(4); T.own({ a: 'take' }); T.own({ a: 'serve', i: g.i }); assert.equal(T.D.cash, 5); assert.equal(T.C.rsd.st.eba, 10); assert.match(T.last(T.got, 'err').m, /not enough/); T.D.cash = 1e6;
  order(); const rep = T.C.rsd.rep; T.C.rs.next = Infinity; for (const q of [...T.C.rs.g.values()]) if (!q.u) T.C.rs.g.delete(q.i); T.go(RS.fwait / 1000 + 1); assert.match(T.last(T.got, 'err').m, /did not pay/); assert.equal(T.C.rsd.rep, rep, 'a friend cannot spoil your name');
  order(); T.own({ a: 'close' }); assert.equal(T.D.cash, 1e6); assert.equal(T.last(T.got, 'rs').on, 0); assert.ok(T.last(T.got, 'rsoff'));
});
test('a chair has one person; strangers and unfriended people get nothing', () => {
  const T = visit(); T.pot('beans'); T.own({ a: 'open', n: 4 }); T.R.handle(T.X, { u: 'Ada', a: 'in' }); T.R.handle(T.X, { u: 'Ada', a: 'sit', s: 0 }); assert.equal(T.seen.length, 0);
  for (const s of [-1, 4, 1.5, '1', null]) T.bola({ a: 'sit', s }); assert.equal(T.C.rs.fs.size, 0); T.friends.add(78); for (let s = 0; s < 3; s++) { T.R.handle(T.X, { u: 'Ada', a: 'sit', s }); } assert.equal(T.C.rs.fs.size, 1); T.bola({ a: 'sit', s: 2 }); assert.match(T.last(T.got, 'err').m, /taken/); T.bola({ a: 'sit', s: 3 });
  T.go(80); assert.ok([...T.C.rs.g.values()].every(g => g.u || g.s < 2), 'customers do not take the friends\' chairs'); T.friends.delete(77); T.go(1); assert.equal(T.C.rs.fs.size, 1); T.bola({ a: 'up' }); T.bola({ a: 'zzz' }); T.R.handle(T.D, { u: 'Nobody', a: 'in' });
});
test('the waiter serves friends too and takes the usual share', () => {
  const T = visit(); T.C.cash = 1e8; for (const w of ['ck', 'wt']) T.own({ a: 'hire', w }); T.own({ a: 'open', n: 4 }); T.go(24); T.bola({ a: 'sit', s: 3 }); const k = Object.keys(T.C.rsd.st)[0]; T.C.rsd.st[k] = 20; T.bola({ a: 'order', k, p: RS.dishes[k] }); T.go(60); assert.equal(T.D.cash, 1e6 - RS.dishes[k]); assert.equal(T.sent.find(o => o.f === 'Bola' && o.t === 'rspay').n, RS.dishes[k] - Math.round(RS.dishes[k] * .15 / 1000) * 1000);
});
test('the door: friends may look in while the owner is there, others only at a party', () => {
  let t = 1e6; const out = [], mk = (id, name, hm) => ({ user: { id, name }, p: { hm, in: hm }, ws: { send() {} } }), A = mk(1, 'Ada', 'resto@Ada'), B = mk(2, 'Bola', ''), X = mk(3, 'Xela', ''), online = new Map([[1, A], [2, B], [3, X]]);
  const L = { 1: { resto: 1, deco: { resto: [['cooker', 0, 1, 1, 0]] }, paint: { resto: { a: 1 } } } }, V = createVisits({ now: () => t, ctx: { online, send: (c, o) => out.push([c.user.id, o]), err: () => {}, ok: () => {}, are: (a, b) => a + b === 3, user: n => [...online.values()].map(c => c.user).find(u => u.name === n) || null, life: u => L[u], clean: s => s } });
  const look = c => { V.handle(c, { a: 'look', u: 'Ada', k: 'resto' }); return out.at(-1)[1]; }; assert.equal(look(B).deco.length, 1); assert.equal(look(X).no, 1); assert.equal(V.mayBeIn('resto@Ada', 2), 'resto'); assert.equal(V.mayBeIn('resto@Ada', 3), false);
  A.p.hm = ''; assert.equal(look(B).no, 1); A.p.hm = 'resto@Ada'; V.handle(A, { a: 'party', h: { k: 'resto', x: 1, z: 1, l: 'x' } }); assert.equal(look(X).deco.length, 1); V.handle(B, { a: 'party', h: { k: 'resto', x: 1, z: 1, l: 'x' } }); assert.equal(V.houseOk(B, { k: 'resto', x: 1, z: 1 }), null);
});
test('a friend who waits is served before the customers', () => {
  const T = visit(); T.pot('jollof'); T.own({ a: 'open', n: 4 }); T.C.rs.next = Infinity; for (let i = 1; i < 4; i++) T.C.rs.g.set(100 + i, { i: 100 + i, k: 'jollof', s: i, st: 'wait', t: 0, by: Infinity, fast: 0 }); T.bola({ a: 'sit', s: 0 }); T.bola({ a: 'order', k: 'jollof', p: 120000 }); T.own({ a: 'take' }); assert.equal([...T.C.rs.g.values()].find(g => g.u).st, 'tray'); assert.equal([...T.C.rs.g.values()].filter(g => g.st === 'tray').length, 3);
});
