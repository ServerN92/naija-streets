// Private jets on their own: who may buy, the paint and the name, selling, who is parked at the airport.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { cleanChat } from '../src/auth.js';
import { createJets, cleanDesign, JETS, JET, PLAIN } from '../src/jets.js';
const P = JETS.swift.price, D = { ...PLAIN, n: 'Ada One' };
function setup() {
  const db = openDb(':memory:'); let t = 1e12; const sent = [], online = new Map();
  const mk = (name, cash, tier = 3) => { const id = db.addUser({ name, salt: Buffer.alloc(16), hash: Buffer.alloc(32), now: t, cash: 0 }); const C = { user: { id, name }, cash, tier }; online.set(id, C); return C; };
  const make = () => createJets({ db, now: () => ++t, ctx: { online, clean: cleanChat, tier: C => C.tier, send: (C, o) => sent.push([C.user.name, o]), err: (C, w, m) => sent.push([C.user.name, { t: 'err', m }]), ok: (C, w, m) => sent.push([C.user.name, { t: 'ok', m }]),
    broadcast: o => sent.push(['*', o]), spend: (C, n) => { if (C.cash < n) return false; C.cash -= n; return true; }, give: (C, n) => { C.cash += n; } } });
  const j = make(); return { db, j, make, mk, online, sent, last: (n, k) => [...sent].reverse().find(([a, o]) => a === n && o.t === k)?.[1], do: (C, a, o = {}) => j.handle(C, { a, k: 'swift', n: P, d: D, ...o }) };
}
test('only a billionaire with the money buys, at the right price, one of each', () => {
  const T = setup(), a = T.mk('Ada', 3 * P), b = T.mk('Bayo', 9 * P, 2), c = T.mk('Chi', 5);
  T.do(b, 'buy'); assert.match(T.last('Bayo', 'err').m, /billionaires only/); assert.equal(b.cash, 9 * P); T.do(c, 'buy'); assert.match(T.last('Chi', 'err').m, /You need/); T.do(a, 'buy', { n: 1 }); assert.match(T.last('Ada', 'err').m, /changed/);
  T.do(a, 'buy', { k: 'constructor' }); T.do(a, 'buy', { k: 7 }); assert.equal(a.cash, 3 * P); T.do(a, 'buy'); assert.equal(a.cash, 2 * P); T.do(a, 'buy'); assert.match(T.last('Ada', 'err').m, /already/); assert.equal(a.cash, 2 * P);
  assert.equal(T.last('*', 'jtnew').j, 'Ada One'); assert.equal(T.last('*', 'jtall').l[0].u, 'Ada'); assert.equal(T.make().mine(a.user.id)[0].d.n, 'Ada One', 'kept after a restart'); assert.equal(T.j.worthOf(a.user.id), P * JET.back);
  for (const x of ['paint', 'sell']) { T.do(b, x); assert.match(T.last('Bayo', 'err').m, /not yours/); }
});
test('the design: only what the paint shop has, and a clean name', () => {
  const ok = o => cleanDesign({ ...D, ...o }, cleanChat);
  assert.equal(ok({ n: '  Big   Oga 1 ' }).d.n, 'Big Oga 1'); assert.equal(ok({ n: 'Ọlá & Sons' }).d.n, 'Ọlá & Sons');
  for (const o of [{ n: '' }, { n: '...' }, { n: 'x'.repeat(17) }, { n: '<b>hi</b>' }, { n: 'www.abc.com' }, { n: 5 }, { n: 'fuck you' }, { f: 8 }, { f: -1 }, { f: 1.5 }, { ts: '1' }, { sh: 9 }, { b: 'red' }, { b: '#FFF' }, { tc: 'url(x)' }, { a: null }, { i: 4 }, { s: NaN }]) assert.ok(ok(o).err, JSON.stringify(o));
  assert.ok(cleanDesign(null, cleanChat).err); assert.deepEqual(Object.keys(ok({ evil: 1 }).d).sort(), Object.keys(PLAIN).sort(), 'nothing else is kept');
});
test('new paint costs money, the same paint is refused, selling gives a part back', () => {
  const T = setup(), a = T.mk('Ada', P + JET.paint); T.do(a, 'buy'); T.do(a, 'paint'); assert.match(T.last('Ada', 'err').m, /Nothing has changed/); T.do(a, 'paint', { d: { ...D, b: '#111111' } }); assert.equal(a.cash, 0); assert.equal(T.j.mine(a.user.id)[0].d.b, '#111111');
  T.do(a, 'paint', { d: D }); assert.match(T.last('Ada', 'err').m, /New paint costs/); T.do(a, 'sell'); assert.equal(a.cash, P * JET.back); assert.equal(T.j.mine(a.user.id).length, 0); assert.equal(T.last('*', 'jtall').l.length, 0); T.do(a, 'sell'); assert.equal(a.cash, P * JET.back);
});
test('parked at the airport: owners online first, then the dearest, never more than the stands; banned and deleted ones go', () => {
  const T = setup(), L = []; for (let i = 0; i < 8; i++) { const c = T.mk('P' + i, 1e13); L.push(c); T.do(c, 'buy'); } T.do(L[7], 'buy', { k: 'palace', n: JETS.palace.price });
  T.online.delete(L[7].user.id); let l = T.j.parked(); assert.equal(l.length, JET.show); assert.ok(l.every(x => x.on)); T.j.tick(); T.j.hello(L[0]); assert.equal(T.last('P0', 'jtall').l.length, JET.show);
  T.online.clear(); l = T.j.parked(); assert.equal(l[0].k, 'palace'); T.db.deleteUser(L[7].user.id); assert.ok(T.j.parked().every(x => x.u !== 'P7'));
});
