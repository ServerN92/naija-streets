// A live place in a chat: who sees it, when it ends, and hearts on messages.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { createDm, DM } from '../src/dm.js';
import { createGroups } from '../src/groups.js';
import { createMeet, LIVE } from '../src/meet.js';
import { cleanChat } from '../src/auth.js';
function setup() {
  const db = openDb(':memory:'); let t = Date.UTC(2026, 11, 30, 9); const online = new Map(), P = {}, age = {}, pals = new Set(), base = { online, send: (C, o) => C.got.push(JSON.parse(JSON.stringify(o))), err: (C, w, m) => C.got.push({ t: 'err', w, m }), ok: () => {} };
  ['Ada', 'Bola', 'Chidi'].forEach((n, i) => { const id = db.addUser({ name: n, salt: Buffer.alloc(16), hash: Buffer.alloc(32), now: t, cash: 0 }); age[id] = 2; const C = { user: { id, name: n }, p: { id: 100 + i, has: true, x: i * 10, z: 5, ox: i * 10, oz: 5, in: '' }, got: [], seen: new Map() }; online.set(id, C); P[n] = C; });
  const id = n => P[n].user.id, is = (a, b) => pals.has(Math.min(a, b) + ':' + Math.max(a, b)), clean = cleanChat, face = u => (u === id('Ada') ? 'p_ada' : '');
  const G = createGroups({ db, now: () => t, ctx: { ...base, face, clean, friends: is, age: u => age[u], quiet: u => M.quiet(u), deaf: (a, b) => M.deaf(a, b), blocked: (a, b) => M.blocked(a, b), refuses: (a, b) => M.refuses(a, b) } });
  const M = createDm({ db, now: () => t, ctx: { ...base, face, clean, friends: is, unfriend: () => {}, age: u => age[u], setDob: () => true } });
  const L = createMeet({ db, now: () => t, ctx: { ...base, to: (u, o) => { const C = online.get(u); if (C) C.got.push(JSON.parse(JSON.stringify(o))); }, talks: M.talks, stop: M.stop, may: M.may, line: M.line, members: G.members, groupName: G.nameOf, groupLine: G.line } });
  const last = (n, k) => [...P[n].got].reverse().find(o => o.t === k), lo = (n, o) => { P[n].loLim = { take: () => true }; L.handle(P[n], o); }, dm = (n, a, to, o = {}) => { P[n].dmSay = P[n].hiLim = P[n].dmHeart = { take: () => true }; M.handle(P[n], { a, n: to, ...o }); };
  return { db, M, G, L, P, id, last, lo, dm, online, age, pal: (a, b) => pals.add(Math.min(id(a), id(b)) + ':' + Math.max(id(a), id(b))), clear: () => { for (const n in P) P[n].got.length = 0; }, skip: ms => { t += ms; } };
}
test('a live place: only to who you chat with; it moves, shows the door from inside, and ends', () => {
  const T = setup(); T.lo('Ada', { a: 'on', n: 'Bola' }); assert.match(T.last('Ada', 'err').m, /when you and Bola chat/); assert.equal(T.last('Bola', 'lop'), undefined);
  T.pal('Ada', 'Bola'); T.lo('Ada', { a: 'on', n: 'Bola', min: 15 }); let o = T.last('Bola', 'lop'); assert.deepEqual([o.n, o.x, o.z, o.i, o.e - o.s], ['Ada', 0, 5, 0, 15 * 60e3]); assert.equal(T.last('Chidi', 'lop'), undefined, 'nobody else');
  assert.equal(T.last('Bola', 'dmsay').k, 1); assert.equal(T.last('Bola', 'dmsay').c, 'p_ada'); assert.equal(T.last('Ada', 'lome').l[0].n, 'Bola');
  T.clear(); T.L.tick(); assert.equal(T.last('Bola', 'lop'), undefined, 'stood still: nothing is sent'); T.P.Ada.p.ox = 50; T.L.tick(); assert.equal(T.last('Bola', 'lop').x, 50);
  Object.assign(T.P.Ada.p, { in: 'Club_1', x: 2, z: 2 }); T.L.tick(); o = T.last('Bola', 'lop'); assert.deepEqual([o.x, o.i], [50, 1]);
  T.skip(15 * 60e3 + 1); T.L.tick(); assert.equal(T.last('Bola', 'lop').e, 0); assert.deepEqual(T.last('Ada', 'lome').l, []); T.clear(); T.P.Ada.p.ox = 90; T.L.tick(); assert.equal(T.last('Bola', 'lop'), undefined);
});
test('a live place stops at once: by hand, after a block, on quiet, and when they are long gone', () => {
  const T = setup(); T.pal('Ada', 'Bola'); const on = () => { T.clear(); T.lo('Ada', { a: 'on', n: 'Bola', min: 60 }); assert.ok(T.last('Bola', 'lop').e > 0); };
  on(); T.lo('Ada', { a: 'off', n: 'Bola' }); assert.equal(T.last('Bola', 'lop').e, 0); on(); T.lo('Ada', { a: 'off' }); assert.equal(T.last('Bola', 'lop').e, 0);
  on(); T.dm('Bola', 'who', '', { w: 2 }); T.L.tick(); assert.equal(T.last('Bola', 'lop').e, 0); T.dm('Bola', 'who', '', { w: 0 }); on(); T.dm('Bola', 'block', 'Ada'); T.L.tick(); assert.equal(T.last('Bola', 'lop').e, 0); T.dm('Bola', 'unblock', 'Ada');
  on(); T.online.delete(T.id('Ada')); T.L.tick(); assert.ok(T.last('Bola', 'lop').e > 0, 'a short cut in the line does not end it'); T.skip(LIVE.gone + 5000); T.L.tick(); T.skip(LIVE.gone + 5000); T.L.tick(); assert.equal(T.last('Bola', 'lop').e, 0);
  T.online.set(T.id('Ada'), T.P.Ada); T.age[T.id('Bola')] = 1; T.clear(); T.lo('Ada', { a: 'on', n: 'Bola' }); assert.equal(T.last('Bola', 'lop'), undefined, 'grown-ups and under-18s never'); assert.ok(T.last('Ada', 'err'));
});
test('a live place in a group: the members only, and who leaves sees no more', () => {
  const T = setup(); T.pal('Ada', 'Bola'); T.G.handle(T.P.Ada, { a: 'new', n: 'Mushin padi', u: ['Bola'] }); const g = T.last('Ada', 'grlog').i;
  T.lo('Bola', { a: 'on', g }); assert.match(T.last('Bola', 'err').m, /cannot share/); T.lo('Ada', { a: 'on', g }); assert.equal(T.last('Bola', 'lop'), undefined, 'asked, but not in yet');
  T.G.handle(T.P.Bola, { a: 'yes', g }); T.L.tick(); assert.equal(T.last('Bola', 'lop').n, 'Ada'); assert.equal(T.last('Chidi', 'lop'), undefined); T.lo('Ada', { a: 'on', g }); assert.equal(T.last('Bola', 'grsay').k, 1);
  T.G.handle(T.P.Bola, { a: 'out', g }); T.L.tick(); assert.equal(T.last('Bola', 'lop').e, 0); T.lo('Chidi', { a: 'on', g }); assert.equal(T.last('Chidi', 'lome'), undefined);
});
test('a heart: only on a message of the other one, on and off, and it is still there later', () => {
  const T = setup(); T.pal('Ada', 'Bola'); T.dm('Ada', 'say', 'Bola', { m: 'Party don start' }); const i = T.last('Bola', 'dmsay').id; assert.ok(i > 0);
  T.dm('Ada', 'heart', 'Bola', { i, h: 1 }); assert.equal(T.last('Ada', 'dmheart'), undefined, 'not on your own'); T.dm('Chidi', 'heart', 'Ada', { i, h: 1 }); assert.equal(T.last('Chidi', 'dmheart'), undefined);
  T.dm('Bola', 'heart', 'Ada', { i, h: 1 }); assert.deepEqual(T.last('Ada', 'dmheart'), { t: 'dmheart', n: 'Bola', i, h: 1, me: 1 }); T.dm('Ada', 'open', 'Bola'); assert.equal(T.last('Ada', 'dmlog').l[0][4], 1);
  T.dm('Bola', 'heart', 'Ada', { i, h: 0 }); T.dm('Bola', 'open', 'Ada'); assert.equal(T.last('Bola', 'dmlog').l[0][4], 0); assert.equal(T.last('Bola', 'dmlog').c, 'p_ada');
});
