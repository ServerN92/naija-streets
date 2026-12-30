// Group chats of friends: ask, yes, write, quiet, block, leave, and who may do what.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { createDm } from '../src/dm.js';
import { createGroups, GR } from '../src/groups.js';
import { createFriends } from '../src/friends.js';
import { cleanChat } from '../src/auth.js';
function setup(ages = {}) {
  const db = openDb(':memory:'); let t = Date.UTC(2026, 11, 30, 9); const online = new Map(), P = {}, age = {}, free = { take: () => true };
  const base = { online, send: (C, o) => C.got.push(JSON.parse(JSON.stringify(o))), err: (C, w, m) => C.got.push({ t: 'err', w, m }), ok: (C, w, m) => C.got.push({ t: 'ok', w, m }) };
  ['Ada', 'Bola', 'Chidi', 'Dan'].forEach((n, i) => { const id = db.addUser({ name: n, salt: Buffer.alloc(16), hash: Buffer.alloc(32), now: t, cash: 0 }); age[id] = ages[n] ?? 2; const C = { user: { id, name: n }, p: { id: 100 + i, has: true, x: 0, z: 0, in: '' }, seen: new Map(), got: [], grNew: free, grSay: free, dmSay: free }; online.set(id, C); P[n] = C; });
  const F = createFriends({ db, now: () => t, ctx: base }), M = createDm({ db, now: () => t, ctx: { ...base, clean: cleanChat, friends: F.is, unfriend: F.cut, group: (a, b) => G.said(a, b), age: u => age[u], setDob: () => false } });
  const G = createGroups({ db, now: () => t, ctx: { ...base, clean: cleanChat, friends: F.is, age: u => age[u], quiet: M.quiet, deaf: M.deaf, blocked: M.blocked, refuses: M.refuses } });
  const last = (n, k) => [...P[n].got].reverse().find(o => o.t === k), do_ = (n, a, o = {}) => G.handle(P[n], { a, ...o }), list = n => { do_(n, 'list'); return last(n, 'gr'); };
  for (const n of ['Bola', 'Chidi']) { F.handle(P.Ada, { a: 'add', u: n }); F.handle(P[n], { a: 'acc', u: 'Ada' }); }
  const make = (u = ['Bola', 'Chidi']) => { do_('Ada', 'new', { n: 'Lekki girls', u }); const g = last('Ada', 'grlog').i; for (const n of u) do_(n, 'yes', { g }); return g; };
  return { db, M, G, F, P, online, last, do_, list, make, age, id: n => P[n].user.id, skip: ms => { t += ms; }, clear: () => { for (const n in P) P[n].got.length = 0; } };
}
test('make a group, ask friends, they say yes, and all of them read it', () => {
  const T = setup(); T.do_('Ada', 'new', { n: 'Lekki girls', u: ['Bola', 'Dan'] }); const g = T.last('Ada', 'grlog').i; assert.deepEqual(T.last('Bola', 'grask'), { t: 'grask', i: g, n: 'Lekki girls', by: 'Ada' }); assert.equal(T.last('Dan', 'grask'), undefined, 'only friends');
  assert.match(T.last('Ada', 'ok').m, /1 friend was asked/); T.do_('Ada', 'say', { g, m: 'before you came' }); assert.equal(T.last('Bola', 'grsay'), undefined); T.do_('Bola', 'say', { g, m: 'x' }); assert.equal(T.last('Ada', 'grsay').m, 'before you came', 'not in yet: cannot write');
  T.do_('Bola', 'yes', { g }); assert.deepEqual(T.last('Bola', 'grlog').l, [], 'they read from now on'); assert.deepEqual(T.last('Ada', 'grmem').mem, [{ n: 'Ada', on: 1, w: 0 }, { n: 'Bola', on: 1, w: 0 }], 'the boss sees them come in'); T.do_('Bola', 'say', { g, m: 'I dey www.scam.com' }); assert.deepEqual([T.last('Ada', 'grsay').n, T.last('Ada', 'grsay').m, T.last('Ada', 'grsay').me], ['Bola', 'I dey ***', 0]);
  let L = T.list('Ada').l[0]; assert.deepEqual([L.c, L.un, L.by, L.o], [2, 1, 'Bola', 1]); T.do_('Ada', 'open', { g }); assert.equal(T.list('Ada').l[0].un, 0); T.do_('Dan', 'open', { g }); assert.match(T.last('Dan', 'err').m, /not there/); assert.equal(T.last('Dan', 'grlog'), undefined);
  T.do_('Dan', 'yes', { g }); T.do_('Dan', 'say', { g, m: 'let me in' }); assert.equal(T.last('Ada', 'grsay').m, 'I dey ***');
});
test('no means no for a day; only the boss adds, removes and deletes', () => {
  const T = setup(); T.do_('Ada', 'new', { n: 'Gist', u: ['Bola'] }); const g = T.last('Ada', 'grlog').i; T.do_('Bola', 'no', { g }); assert.deepEqual(T.list('Bola').ask, []); T.do_('Ada', 'add', { g, n: 'Bola' }); assert.match(T.last('Ada', 'err').m, /not taking/); T.skip(GR.noMs); T.do_('Ada', 'add', { g, n: 'Bola' }); assert.equal(T.list('Bola').ask.length, 1);
  T.do_('Bola', 'yes', { g }); for (const [a, o] of [['add', { n: 'Chidi' }], ['kick', { n: 'Ada' }], ['end', {}]]) { T.do_('Bola', a, { g, ...o }); assert.match(T.last('Bola', 'err').m, /Only the boss/); }
  T.do_('Ada', 'add', { g, n: 'Dan' }); assert.match(T.last('Ada', 'err').m, /Only friends/); T.do_('Ada', 'kick', { g, n: 'Bola' }); assert.deepEqual(T.list('Bola').l, []); T.do_('Bola', 'say', { g, m: 'x' }); assert.match(T.last('Bola', 'err').m, /not there/);
  T.do_('Ada', 'add', { g, n: 'Bola' }); T.do_('Bola', 'yes', { g }); T.do_('Ada', 'end', { g }); assert.deepEqual(T.list('Bola').l, []); assert.equal(T.db.raw.prepare('SELECT COUNT(*) n FROM grp_mem').get().n, 0);
});
test('the boss leaves: the oldest member is the boss; the last one out ends it; a deleted account leaves the group to the others', () => {
  const T = setup(); let g = T.make(); T.do_('Ada', 'out', { g }); assert.equal(T.list('Bola').l[0].o, 1); assert.match(T.last('Bola', 'note').m, /You are the boss/); T.do_('Bola', 'out', { g }); T.do_('Chidi', 'out', { g }); assert.equal(T.db.raw.prepare('SELECT COUNT(*) n FROM grp').get().n, 0);
  g = T.make(); T.db.deleteUser(T.id('Ada')); T.online.delete(T.id('Ada')); T.G.prune(); assert.equal(T.list('Bola').l[0].o, 1);
});
test('quiet and blocked: nothing reaches them, and a request is refused without a reason', () => {
  const T = setup(), g = T.make(); T.M.handle(T.P.Bola, { a: 'who', w: 2 }); T.clear(); T.do_('Ada', 'say', { g, m: 'hello' }); assert.equal(T.last('Bola', 'grsay'), undefined); assert.ok(T.last('Chidi', 'grsay')); T.do_('Bola', 'say', { g, m: 'x' }); assert.match(T.last('Bola', 'err').m, /on quiet/);
  T.M.handle(T.P.Bola, { a: 'who', w: 0 }); assert.equal(T.list('Bola').l[0].un, 1, 'it waited for them'); T.M.handle(T.P.Chidi, { a: 'block', n: 'Bola' }); T.clear(); T.do_('Bola', 'say', { g, m: 'bad' }); assert.equal(T.last('Chidi', 'grsay'), undefined); T.do_('Chidi', 'open', { g }); assert.ok(!T.last('Chidi', 'grlog').l.some(x => x[1] === 'bad')); assert.ok(T.last('Ada', 'grsay'));
  T.M.handle(T.P.Chidi, { a: 'who', w: 2 }); T.do_('Ada', 'kick', { g, n: 'Chidi' }); T.do_('Ada', 'add', { g, n: 'Chidi' }); assert.equal(T.last('Ada', 'err').m, 'Chidi is not taking group requests now.');
});
test('grown-ups and under-18s are never in one group', () => {
  const T = setup({ Bola: 1, Ada: 1 }); T.do_('Ada', 'new', { n: 'School', u: ['Bola', 'Chidi'] }); const g = T.last('Ada', 'grlog').i; assert.equal(T.last('Chidi', 'grask'), undefined); T.do_('Ada', 'add', { g, n: 'Chidi' }); assert.equal(T.last('Ada', 'err').m, 'Chidi is not taking group requests now.');
  T.do_('Bola', 'yes', { g }); T.age[T.id('Ada')] = 2; T.do_('Ada', 'say', { g, m: 'I am 18 now' }); assert.equal(T.last('Bola', 'grsay'), undefined); assert.deepEqual(T.list('Ada').l, []); assert.equal(T.list('Bola').l[0].o, 1);
  T.age[T.id('Dan')] = 0; T.do_('Dan', 'new', { n: 'No age' }); assert.match(T.last('Dan', 'err').m, /date of birth/);
});
test('names, limits, old lines, and a report takes what they wrote in the group', () => {
  const T = setup(); for (const n of ['ab', 'x'.repeat(30), 'fuck you all', undefined]) { T.do_('Ada', 'new', { n }); assert.match(T.last('Ada', 'err').m, /Name of the group/); } const g = T.make(['Bola']); for (let i = 0; i < GR.keep + 9; i++) T.do_('Bola', 'say', { g, m: 'line ' + i }); T.do_('Ada', 'open', { g }); assert.equal(T.last('Ada', 'grlog').l.length, GR.keep);
  T.M.handle(T.P.Ada, { a: 'rep', n: 'Bola', w: 'insult' }); const R = T.M.reports()[0]; assert.equal(R.log.length, 15); assert.ok(R.log.every(x => x.g && x.w)); T.M.handle(T.P.Dan, { a: 'rep', n: 'Bola', w: 'insult' }); assert.match(T.last('Dan', 'err').m, /not said anything/);
  for (let i = 1; i < GR.own; i++) T.do_('Ada', 'new', { n: 'Group ' + i }); T.do_('Ada', 'new', { n: 'One more' }); assert.match(T.last('Ada', 'err').m, /groups already/); T.skip(31 * 864e5); T.G.prune(); T.do_('Ada', 'open', { g }); assert.deepEqual(T.last('Ada', 'grlog').l, []); T.skip(90 * 864e5); T.G.prune(); assert.deepEqual(T.list('Ada').l, []);
});
