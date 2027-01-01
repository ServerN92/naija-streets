// Private yachts on their own: who may buy, the name and the colours, the trip, the jetty, and who may come on board (with visit.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { cleanChat } from '../src/auth.js';
import { createYachts, cleanYacht, YACHT } from '../src/yachts.js';
import { createVisits } from '../src/visit.js';
const P = YACHT.price, D = { n: 'Lady Ada', h: 0, c: 0, i: 0 };
function setup() {
  const db = openDb(':memory:'), sent = [], online = new Map(), fr = new Set(); let t = 1e12;
  const mk = (name, cash, tier = 3) => { const id = db.addUser({ name, salt: Buffer.alloc(16), hash: Buffer.alloc(32), now: t, cash: 0 }), C = { user: { id, name }, cash, tier, p: { in: '', hm: '' }, ws: { send() {} } }; online.set(id, C); return C; };
  const say = (C, o) => sent.push([C.user.name, o]), base = { online, clean: cleanChat, send: say, err: (C, w, m) => say(C, { t: 'err', m }), ok: (C, w, m) => say(C, { t: 'ok', m }) };
  const y = createYachts({ db, now: () => t, ctx: { ...base, tier: C => C.tier, aboard: id => v.aboard(id), close: id => v.closeHouse(id, 'yacht'), broadcast: o => sent.push(['*', o]), spend: (C, n) => (C.cash < n ? false : ((C.cash -= n), true)), give: (C, n) => { C.cash += n; } } });
  const v = createVisits({ now: () => t, ctx: { ...base, are: (a, b) => fr.has(a + ',' + b) || fr.has(b + ',' + a), user: n => db.user(n), life: () => ({}), yacht: id => y.of(id), yachtMax: YACHT.people } });
  const last = (n, k) => [...sent].reverse().find(([a, o]) => a === n && o.t === k)?.[1];
  return { db, y, v, mk, online, sent, last, friend: (a, b) => fr.add(a.user.id + ',' + b.user.id), on: (C, h, f = '') => { C.p.in = `yacht${f}@${h.user.name}`; C.p.hm = C === h ? 'yacht@' + h.user.name : ''; }, off: C => { C.p.in = C.p.hm = ''; }, pass: ms => { t += ms; },
    do: (C, a, o = {}) => y.handle(C, { a, n: P, d: D, ...o }), look: (C, h) => { v.handle(C, { a: 'look', u: h.user.name, k: 'yacht' }); return last(C.user.name, 'vslook'); }, house: { k: 'yacht', x: 1, z: 1, l: 'Yacht', e: '' } };
}
test('only a billionaire with the money buys one, at the right price, with a clean name', () => {
  const T = setup(), a = T.mk('Ada', 2 * P), b = T.mk('Bayo', 9 * P, 2), c = T.mk('Chi', 5);
  T.do(b, 'buy'); assert.match(T.last('Bayo', 'err').m, /billionaires only/); assert.equal(b.cash, 9 * P); T.do(c, 'buy'); assert.match(T.last('Chi', 'err').m, /You need/); T.do(a, 'buy', { n: 1 }); assert.match(T.last('Ada', 'err').m, /changed/);
  for (const d of [null, { ...D, n: '' }, { ...D, n: 'x'.repeat(17) }, { ...D, n: '<b>' }, { ...D, n: 'www.abc.com' }, { ...D, h: 6 }, { ...D, i: -1 }, { ...D, c: '1' }]) assert.ok(cleanYacht(d, cleanChat).err, JSON.stringify(d));
  T.do(a, 'buy', { d: { ...D, n: '  Lady   Ada ', evil: 1 } }); assert.equal(a.cash, P); assert.deepEqual(T.y.of(a.user.id), { ...D }); T.do(a, 'buy'); assert.match(T.last('Ada', 'err').m, /already/); assert.equal(T.y.worthOf(a.user.id), P * YACHT.back);
  for (const x of ['paint', 'sell', 'go', 'home', 'close']) { T.do(b, x); assert.match(T.last('Bayo', 'err').m, /no yacht/); }
  T.do(a, 'paint'); assert.match(T.last('Ada', 'err').m, /Nothing/); T.do(a, 'paint', { d: { ...D, h: 2 } }); assert.equal(a.cash, P - YACHT.paint); assert.equal(T.y.of(a.user.id).h, 2);
  T.do(a, 'sell'); assert.equal(a.cash, P - YACHT.paint + P * YACHT.back); assert.equal(T.y.of(a.user.id), null);
});
test('the trip: only from on board, home again only after she got there, and never left at sea without her owner', () => {
  const T = setup(), a = T.mk('Ada', P); T.do(a, 'buy'); T.do(a, 'go'); assert.match(T.last('Ada', 'err').m, /on board/); T.on(a, a); T.do(a, 'go'); assert.equal(T.y.list()[0].m, 1); T.do(a, 'home'); assert.equal(T.y.list()[0].m, 1);
  T.do(a, 'sell'); assert.match(T.last('Ada', 'err').m, /Leave the yacht/); T.pass(YACHT.way); T.do(a, 'home'); assert.equal(T.y.list()[0].m, 2); T.y.tick(); assert.equal(T.y.list()[0].m, 2); T.pass(YACHT.way); T.y.tick(); assert.equal(T.y.list()[0].m, 0);
  T.do(a, 'go'); T.off(a); T.y.tick(); assert.equal(T.y.list()[0].m, 0, 'the owner left her');
});
test('on board: invited people only, or everybody at a party; never more than seven; closing sends all home', () => {
  const T = setup(), a = T.mk('Ada', P), b = T.mk('Bayo', 0), c = T.mk('Chi', 0); T.do(a, 'buy'); T.friend(a, b); T.on(a, a);
  assert.equal(T.look(b, a).no, 1, 'a friend needs an invitation'); assert.equal(T.look(c, a).no, 1); T.v.handle(b, { a: 'party', h: T.house }); assert.match(T.last('Bayo', 'err').m, /your own house/, 'no yacht, no party');
  T.v.handle(a, { a: 'inv', u: 'Bayo', h: T.house }); assert.equal(T.look(b, a).yd.n, 'Lady Ada'); T.on(b, a); assert.equal(T.v.mayBeIn('yacht:f1@Ada', b.user.id), 'yacht'); assert.equal(T.v.mayBeIn('yacht@Ada', c.user.id), false);
  T.v.handle(a, { a: 'party', h: T.house, ti: 'Champagne' }); assert.ok(T.look(c, a).yd); T.on(c, a, ':f1'); const more = [1, 2, 3, 4].map(i => T.mk('G' + i, 0)); more.forEach(g => { assert.ok(T.look(g, a).yd); T.on(g, a); });
  const z = T.mk('Zed', 0); assert.equal(T.look(z, a).full, 1, 'seven are on board'); assert.ok(T.look(c, a).yd, 'who is on board stays'); T.off(c); assert.ok(T.look(z, a).yd);
  T.do(a, 'close'); for (const g of [b, ...more]) assert.equal(T.last(g.user.name, 'vsout').now, 1); assert.equal(T.look(b, a).no, 1); assert.equal(T.look(z, a).no, 1); assert.ok(!T.sent.some(([n, o]) => n === 'Ada' && o.t === 'vsout'));
});
test('the jetty: three places, a yacht keeps hers, trips and owners online come first; a deleted owner goes', () => {
  const T = setup(), L = [1, 2, 3, 4].map(i => T.mk('P' + i, P)); L.forEach(c => T.do(c, 'buy')); const at = () => Object.fromEntries(T.y.list().map(q => [q.u, q.s])); assert.deepEqual(at(), { P1: 0, P2: 1, P3: 2 });
  T.on(L[3], L[3]); T.do(L[3], 'go'); const q = at(); assert.ok(q.P4 >= 0); assert.equal(Object.keys(q).length, 3); T.db.deleteUser(L[3].user.id); assert.ok(!('P4' in at()));
});
