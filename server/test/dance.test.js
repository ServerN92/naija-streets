// Dance Street on its own: fake players, a fake clock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { createDance, DN, MOVES, beats, judge } from '../src/dance.js';
import { createBag } from '../src/bag.js';
const M = 1e6, I = id => MOVES.findIndex(m => m.id === id);
function setup(open = true, all = false) {
  let t = Date.UTC(2026, 11, 29, 9), rnd = () => .5; const db = openDb(':memory:'), sent = [], online = new Map();
  const mk = (name, cash = 0) => { const id = db.addUser({ name, salt: Buffer.alloc(16), hash: Buffer.alloc(32), now: t, cash: 0 }), C = { user: { id, name }, cash, p: { id: id * 7, x: DN.at[0], z: DN.at[1], has: true, in: '', v: '', gn: 0 } }; online.set(id, C); return C; };
  const ctx = { online, send: (C, o) => sent.push([C.user.name, o]), err: (C, w, m) => sent.push([C.user.name, { t: 'err', w, m }]), spend: (C, n) => { if (C.cash < n) return false; C.cash -= n; return true; }, give: (C, n) => { C.cash += n; }, near() {}, tier: () => 3,
    beside: (C, i, r) => [...online.values()].find(D => D !== C && D.p.id === i && (D.p.in || '') === (C.p.in || '') && Math.hypot(D.p.x - C.p.x, D.p.z - C.p.z) <= r) || null };
  const T = { mk, sent, online, db, adv: ms => { t += ms; T.d.tick(); }, rnd: f => { rnd = f; }, go: (C, a, o = {}) => T.d.handle(C, { a, ...o }), of: C => T.d.of(C.user.id), all: (C, a) => sent.filter(([n, o]) => n === C.user.name && o.a === a).map(q => q[1]), last: (C, a) => T.all(C, a).at(-1), err: C => (sent.filter(([n, o]) => n === C.user.name && o.t === 'err').at(-1) || [0, { m: '' }])[1].m };
  T.again = () => { T.d = createDance({ db, now: () => t, rand: () => rnd(), open, all, ctx }); T.bag = createBag({ db, now: () => t, ctx: { ...ctx, star: C => T.d.star(C) } }); T.d.tick(); }; T.again();
  T.play = (C, good = true) => { const L = T.all(C, 'go').at(-1).L; T.go(C, 'end', { l: good ? L.map(q => [q[0] + .02, q[1]]) : [] }); };
  T.wait = () => T.adv(DN.lead + DN.len * 1000);
  return T;
}
test('beats: enough of them, in order, inside the round', () => {
  for (let k = 0; k < 20; k++) { const L = beats(Math.random); assert.ok(L.length > 25 && L.length < 90, String(L.length)); assert.ok(L.every((q, i) => q[1] >= 0 && q[1] < 4 && q[0] < DN.len && (!i || q[0] > L[i - 1][0]))); }
});
test('points: right on the beat is 100, nothing is 0, wild tapping and rubbish do not pay', () => {
  const L = beats(Math.random); assert.equal(judge(L, L), 100); assert.equal(judge(L, []), 0); assert.ok(judge(L, L.map(q => [q[0] + .09, q[1]])) < 80);
  const wild = []; for (let t = 0; t < DN.len; t += .1) wild.push([t, Math.floor(t * 10) % 4]); assert.ok(judge(L, wild) < 45, String(judge(L, wild)));
  for (const x of [null, 5, 'x', {}, [null, 3, [NaN, 1], ['a', 'b'], [1]]]) assert.equal(judge(L, x), 0);
});
test('everybody starts with one move only, and it cannot be bought or faked', () => {
  const T = setup(), a = T.mk('Ada', 900 * M); assert.ok(T.d.may(a.user.id, 'd1')); for (const x of ['d2', 'd3', 'd4', 'd9', 'd0', 'd']) assert.ok(!T.d.may(a.user.id, x), x);
  for (const x of ['give', 'new', 'constructor', '__proto__', 'admin']) T.go(a, x, { id: 'salsa' }); assert.deepEqual(T.of(a).own, {});
});
test('a solo: only at Dance Street, one at a time, fans for good dancing and real claps', () => {
  const T = setup(), a = T.mk('Ada'), b = T.mk('Bola'); a.p.x += 90; T.go(a, 'solo'); assert.match(T.err(a), /Dance Street/); a.p.x -= 90; T.go(a, 'solo'); assert.ok(T.last(a, 'go').L); assert.ok(!T.last(b, 'go').L, 'the beats go to the dancer only');
  T.go(b, 'solo'); assert.match(T.err(b), /on the floor/); T.go(b, 'clap'); T.go(b, 'clap'); T.go(a, 'clap'); T.play(a); assert.equal(T.of(a).fans, 0, 'too early: not counted'); T.wait(); T.play(a); assert.equal(T.of(a).fans, DN.solo + DN.clap); assert.equal(T.last(b, 'end').sa, 100);
  T.go(a, 'solo'); T.wait(); T.play(a, false); assert.equal(T.of(a).fans, DN.solo + DN.clap); for (let i = 0; i < 12; i++) { T.go(a, 'solo'); T.wait(); T.play(a); } assert.equal(T.of(a).fans, DN.dayMost + DN.clap, 'a limit for the day');
  assert.ok(T.d.may(a.user.id, 'd1') && !T.d.may(a.user.id, 'd3')); T.adv(864e5); for (let i = 0; i < 2; i++) { T.go(a, 'solo'); T.wait(); T.play(a); } assert.ok(T.d.may(a.user.id, 'd3'), '100 fans open Macarena'); assert.equal(T.last(a, 'new').id, 'maca'); T.again(); assert.ok(T.d.may(a.user.id, 'd3'), 'kept');
});
test('a battle: ask, dance, the people vote, the better one wins', () => {
  const T = setup(), a = T.mk('Ada'), b = T.mk('Bola'), c = T.mk('Chi'); T.go(a, 'ask', { i: b.p.id }); assert.equal(T.last(b, 'ask').n, 'Ada'); T.go(b, 'yes'); const L = T.last(a, 'go').L; assert.deepEqual(L, T.last(b, 'go').L, 'the same beats'); T.wait();
  T.go(a, 'end', { l: L }); T.go(b, 'end', { l: L.slice(0, L.length >> 1) }); assert.ok(T.last(c, 'vote')); T.go(a, 'vote', { w: 1 }); T.go(c, 'vote', { w: 2 }); T.go(c, 'vote', { w: 9 }); T.adv(DN.vote); const e = T.last(c, 'end'); assert.equal(e.w, 1); assert.equal(e.sa, 100); assert.ok(e.sb >= 70 && e.sb <= 80); assert.equal(e.votes, 1);
  assert.equal(T.of(a).wins, 1); assert.equal(T.of(b).wins, 0); assert.equal(T.of(a).fans, DN.win); assert.equal(T.of(b).fans, DN.lose);
  for (let i = 0; i < 3; i++) { T.adv(6000); T.go(a, 'ask', { i: b.p.id }); T.go(b, 'yes'); T.wait(); T.play(a); T.go(b, 'end', { l: T.last(b, 'go').L.slice(0, 20) }); T.adv(DN.vote); } assert.equal(T.of(a).wins, DN.pairDay, 'the same two cannot farm wins');
  T.adv(6000); T.go(a, 'ask', { i: b.p.id }); T.go(b, 'no'); assert.equal(T.last(a, 'no').n, 'Bola'); T.go(b, 'yes'); assert.match(T.err(b), /over/);
});
test('somebody leaves or never answers: the floor is free again', () => {
  const T = setup(), a = T.mk('Ada'), b = T.mk('Bola'); T.go(a, 'solo'); a.p.x += 200; T.adv(1000); assert.equal(T.d.slots.size, 0); assert.equal(T.last(b, 'stop').why, 'left'); T.go(b, 'solo'); T.adv(60000); assert.equal(T.d.slots.size, 0); T.go(b, 'solo'); T.online.delete(b.user.id); T.adv(1000); assert.equal(T.d.slots.size, 0);
});
test('street dancers: a harder one brings more, the king counts as a win once a day', () => {
  const T = setup(), a = T.mk('Ada'); T.go(a, 'npc', { lv: 7 }); T.go(a, 'npc', { lv: '0' }); assert.equal(T.d.slots.size, 0); for (let i = 0; i < 2; i++) { T.go(a, 'npc', { lv: 2 }); T.wait(); T.play(a); } assert.equal(T.of(a).wins, 1); assert.equal(T.of(a).fans, 2 * DN.npc[2].f); T.go(a, 'npc', { lv: 0 }); T.wait(); T.play(a, false); assert.equal(T.last(a, 'end').w, 2);
});
test('the owner gives and takes moves; the ones that are not ready stay out', () => {
  const T = setup(), a = T.mk('Ada'); T.d.admin(a.user.id, 'salsa', true); assert.ok(T.d.may(a.user.id, 'd2')); assert.equal(T.last(a, 'new').how, 'chosen'); assert.throws(() => T.d.admin(a.user.id, 'salsa', true)); T.d.admin(a.user.id, 'salsa', false); assert.ok(!T.d.may(a.user.id, 'd2')); for (const x of ['groove', 'zz', '__proto__', null]) assert.throws(() => T.d.admin(a.user.id, x, true));
});
test('teaching: in the hall, side by side, paid at once, one student a week', () => {
  const T = setup(), a = T.mk('Ada'), b = T.mk('Bola', 3 * M), c = T.mk('Chi', 9 * M); T.d.admin(a.user.id, 'salsa', true); const o = { id: 'salsa', p: 2 * M, i: b.p.id }; T.go(a, 'teach', o); assert.match(T.err(a), /inside/); for (const q of [a, b, c]) { q.p.in = 'Dance Hall_tyfa@347,-1694'; q.p.x = q.p.z = 0; }
  T.go(b, 'teach', { ...o, i: a.p.id }); assert.match(T.err(b), /do not have/); T.go(a, 'teach', { ...o, p: 5 }); assert.ok(!T.last(b, 'offer')); T.go(a, 'teach', o); assert.equal(T.last(b, 'offer').p, 2 * M); T.go(b, 'learn'); assert.ok(T.d.may(b.user.id, 'd2')); assert.equal(b.cash, M); assert.equal(a.cash, 2 * M); assert.equal(T.of(b).own.salsa, 'by Ada');
  T.go(a, 'teach', { ...o, i: c.p.id }); assert.match(T.err(a), /this week/); T.adv(DN.teach); T.go(a, 'teach', { ...o, p: 1e7, i: c.p.id }); T.go(c, 'learn'); assert.match(T.err(c), /do not have it/); assert.equal(c.cash, 9 * M); assert.ok(!T.d.may(c.user.id, 'd2'));
});
test('money sprayed on a dancer is theirs, inside the day limit; without a dancer it is just gone', () => {
  const T = setup(), a = T.mk('Ada'), b = T.mk('Bola', 400 * M); T.bag.handle(b, { a: 'out', n: 200 * M, at: 'atm' }); T.bag.handle(b, { a: 'spray', n: 5 * M }); assert.equal(a.cash, 0); T.go(a, 'solo'); T.adv(3000); T.bag.handle(b, { a: 'spray', n: 5 * M }); assert.equal(a.cash, 5 * M); assert.equal(T.last(a, 'tip').from, 'Bola'); assert.equal(T.bag.cash(b.user.id), 190 * M);
});
test('Monday: the best dancer of the week is king', () => {
  const T = setup(), a = T.mk('Ada'), b = T.mk('Bola'); const d = T.of(a); for (let i = 0; i < 3; i++) { for (let k = 0; k < 8; k++) { T.go(a, 'solo'); T.wait(); T.play(a); } T.adv(864e5 - 8 * (DN.lead + DN.len * 1000)); } assert.ok(d.wf >= DN.kingLeast, String(d.wf)); T.go(b, 'top'); assert.equal(T.last(b, 'top').l[0].n, 'Ada'); assert.equal(T.last(b, 'top').king, null);
  T.adv(7 * 864e5); T.go(b, 'top'); assert.equal(T.last(b, 'top').king.n, 'Ada'); assert.equal(T.last(b, 'top').l.length, 0); T.go(a, 'me'); assert.equal(T.last(a, 'me').king, true); assert.equal(T.last(a, 'me').wf, 0);
});
test('every player has every emote (29 Dec 2026), only the ones that exist, and the shared clock answers', () => {
  const T = setup(false, true), a = T.mk('Ada'); for (let i = 1; i <= MOVES.length; i++) assert.ok(T.d.may(a.user.id, 'd' + i), 'd' + i); for (const x of ['d0', 'd', 'd' + (MOVES.length + 1), 'd999', 'd-1']) assert.ok(!T.d.may(a.user.id, x), x);
  assert.equal(MOVES.length, 17); T.go(a, 'me'); assert.ok(T.last(a, 'me').mv.length === 17 && T.last(a, 'me').mv.every(m => m.own === 'free')); T.go(a, 'clk', { c: 5 }); assert.deepEqual(T.last(a, 'clk'), { t: 'dn', a: 'clk', c: 5, s: Date.UTC(2026, 11, 29, 9) }); T.go(a, 'clk', { c: 'x' }); assert.equal(T.last(a, 'clk').c, 0);
  T.go(a, 'solo'); T.wait(); T.play(a); assert.equal(T.of(a).fans, DN.solo, 'having them all does not bring more fans'); assert.ok(!T.last(a, 'new'));
});
test('while the moves are closed: people dance and win fans, but nobody can win, learn, get or see a move', () => {
  const T = setup(false), a = T.mk('Ada'), b = T.mk('Bola'); T.of(a).fans = 5000; T.of(a).own.salsa = 'won'; T.go(a, 'solo'); T.wait(); T.play(a); assert.equal(T.of(a).fans, 5000 + DN.solo); assert.ok(!T.last(a, 'new'));
  assert.ok(T.d.may(a.user.id, 'd1')); for (const x of ['d2', 'd3', 'd4']) assert.ok(!T.d.may(a.user.id, x)); T.go(a, 'me'); assert.deepEqual(T.last(a, 'me').mv.map(m => m.id), ['groove']);
  assert.throws(() => T.d.admin(a.user.id, 'maca', true)); assert.deepEqual(T.d.list(a.user.id), []); for (const q of [a, b]) q.p.in = DN.hall + 'x'; T.go(a, 'teach', { id: 'salsa', p: 0, i: b.p.id }); assert.ok(!T.last(b, 'offer'));
});
