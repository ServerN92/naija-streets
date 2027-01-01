// The furniture store workers on their own: fake players, a fake clock; and the page's own side of every kind of shift.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { openDb } from '../src/db.js';
import { createStoreJob, STOREJOB, STORENAMES, GOODS, shiftPay, storePost, commission } from '../src/storejob.js';
import * as PS from '../../src/storejob.js';

const T0 = Date.UTC(2026, 11, 30, 9), CAT = JSON.parse(readFileSync(new URL('../../assets/models/furniture.json', import.meta.url))).items, BY = Object.fromEntries(CAT.map(q => [q.id, q]));
function setup() {
  const db = openDb(':memory:'); let t = T0; const sent = [], online = new Map(), paid = {};
  const mk = name => { const id = db.addUser({ name, salt: Buffer.alloc(16), hash: Buffer.alloc(32), now: t, cash: 0 }); const C = { user: { id, name }, cash: 0, where: STORENAMES[0] }; online.set(id, C); return C; };
  const ctx = { online, send: (C, o) => sent.push([C.user.name, o]), err: (C, w, m) => sent.push([C.user.name, { t: 'err', w, m }]), ok: (C, w, m) => sent.push([C.user.name, { t: 'ok', w, m }]), give: (C, n) => { C.cash += n; }, credit: (uid, n) => { paid[uid] = (paid[uid] || 0) + n; }, at: (C, n) => C.where === n, spent: C => { const n = C.sp || 0; C.sp = 0; return n; } };
  const H = createStoreJob({ db, now: () => t, ctx }), last = (n, k) => [...sent].reverse().find(([a, o]) => a === n && o.t === k)?.[1];
  const shift = (C, o = { ok: 1, of: 1, s: 15 }) => { H.handle(C, { a: 'start' }); t += 60e3; H.handle(C, { a: 'end', ...o }); };
  const rise = (C, sh) => { H.handle(C, { a: 'join', s: 0 }); while (H.recOf(C.user.id).sh < sh) { for (let i = 0; i < 4 && H.recOf(C.user.id).sh < sh; i++) shift(C); t += 864e5; } };
  return { H, mk, last, paid, online, shift, rise, adv: ms => { t += ms; } };
}
test('the page and the server have the same posts, pay, places and prices', () => {
  assert.deepEqual(PS.POSTS, STOREJOB.posts); assert.deepEqual(PS.NAMES, STORENAMES); assert.equal(PS.PER_DAY, STOREJOB.perDay); assert.equal(PS.CAP, STOREJOB.cap);
  for (let i = 1; i < PS.POSTS.length; i++) assert.ok(PS.POSTS[i][1] > PS.POSTS[i - 1][1] && PS.POSTS[i][2] > PS.POSTS[i - 1][2], PS.POSTS[i][0]);
  for (const k in GOODS) assert.equal(GOODS[k], BY[k] && BY[k].price, k); assert.deepEqual(Object.keys(PS.WANT).sort(), Object.keys(GOODS).sort());
  assert.deepEqual(['Cleaner', 'Receptionist', 'Salesperson', 'Store Manager'].map(n => PS.POSTS.findIndex(p => p[0] === n)), [0, 2, 4, 7]);
});
test('everybody starts as a cleaner; four shifts a day; only in the store; bad work pays less; never twice', () => {
  const T = setup(), a = T.mk('Ada'); T.H.handle(a, { a: 'start' }); assert.match(T.last('Ada', 'err').m, /Apply/); T.H.handle(a, { a: 'join', s: 5 }); T.H.handle(a, { a: 'join', s: '0' }); assert.equal(T.H.post(a.user.id), -1);
  T.H.handle(a, { a: 'join', s: 0 }); assert.match(T.last('Ada', 'ok').m, /a Cleaner/); a.where = 'street'; T.H.handle(a, { a: 'start' }); assert.match(T.last('Ada', 'err').m, /Go to NAIJA HOME/); a.where = STORENAMES[0];
  T.H.handle(a, { a: 'start' }); assert.equal(T.last('Ada', 'stoshift').k, 'clean'); T.adv(5e3); T.H.handle(a, { a: 'end', ok: 1, of: 1 }); assert.equal(a.cash, 0); assert.equal(T.last('Ada', 'stowait').ms, STOREJOB.minMs - 5e3); T.adv(STOREJOB.minMs); T.H.handle(a, { a: 'end', ok: 1, of: 1 }); assert.equal(a.cash, 75000);
  T.H.handle(a, { a: 'end', ok: 1, of: 1 }); assert.equal(a.cash, 75000, 'not twice'); T.shift(a, { ok: 0, of: 4 }); assert.equal(a.cash, 120000, 'never under 60%');
  T.H.handle(a, { a: 'start' }); a.where = 'street'; T.adv(6e4); T.H.handle(a, { a: 'end', ok: 1, of: 1 }); assert.match(T.last('Ada', 'err').m, /left the store/); assert.equal(a.cash, 120000); a.where = STORENAMES[0];
  T.H.handle(a, { a: 'start' }); T.adv(STOREJOB.open + 1); T.H.handle(a, { a: 'end', ok: 1, of: 1 }); assert.match(T.last('Ada', 'err').m, /too old/);
  T.shift(a); T.shift(a, { ok: 99, of: 4, s: 15 }); assert.equal(a.cash, 270000, 'no commission for a cleaner'); assert.equal(T.last('Ada', 'stopaid').up, 'Stock Assistant'); T.H.handle(a, { a: 'start' }); assert.match(T.last('Ada', 'err').m, /tomorrow/); T.shift(a); assert.equal(a.cash, 270000);
});
test('a salesperson gets a part of what the server itself asked for, one bit for each customer', () => {
  const T = setup(), a = T.mk('Ada'); T.rise(a, 26); assert.equal(storePost(26), 4); const c = a.cash; T.H.handle(a, { a: 'start' }); const w = T.last('Ada', 'stoshift').w; assert.equal(w.length, 4); assert.equal(new Set(w).size, 4); assert.ok(w.every(id => GOODS[id]));
  T.adv(6e4); T.H.handle(a, { a: 'end', ok: 99, of: 1, s: 0b0101, w: ['piano', 'piano', 'piano', 'piano'] }); const q = T.last('Ada', 'stopaid'); assert.equal(q.ok, 2); assert.equal(q.of, 4); assert.equal(q.pay, shiftPay(4, .5)); assert.equal(q.com, commission(4, [w[0], w[2]])); assert.equal(a.cash - c, q.pay + q.com);
  assert.equal(commission(4, ['sofa_grey']), 45000); assert.equal(commission(5, ['piano']), STOREJOB.cap, 'never more than the cap'); assert.equal(commission(0, ['piano']), 0);
  const c2 = a.cash; T.H.handle(a, { a: 'start' }); T.adv(6e4); T.H.handle(a, { a: 'end', s: 'x', ok: 4, of: 4 }); assert.equal(a.cash - c2, shiftPay(4, 0), 'rubbish sells nothing');
});
test('from cleaner to manager; the post stays after leaving', () => {
  const T = setup(), a = T.mk('Ada'); T.rise(a, 65); assert.equal(T.H.post(a.user.id), 7); const c = a.cash; T.shift(a); assert.equal(a.cash - c, 2e6); T.H.handle(a, { a: 'quit' }); assert.equal(T.H.post(a.user.id), -1); T.H.handle(a, { a: 'join', s: 0 }); assert.match(T.last('Ada', 'ok').m, /Welcome back.*Store Manager/);
});
test('when a player really buys, the manager and the salesperson at work get a part; the buyer never does', () => {
  const T = setup(), a = T.mk('Ada'), b = T.mk('Bola'), d = T.mk('Dayo'); T.rise(d, 26); T.rise(a, 65); const ca = a.cash, cd = d.cash;
  T.H.handle(b, { a: 'sold', s: 0 }); assert.equal(a.cash, ca, 'nothing paid'); b.sp = 123456; T.H.handle(b, { a: 'sold', s: 0 }); assert.equal(a.cash, ca, 'not a price of ours');
  b.sp = 4.5e6; T.H.handle(b, { a: 'sold', s: 0 }); assert.equal(a.cash - ca, 225000); assert.equal(d.cash, cd, 'not at work'); T.H.handle(b, { a: 'sold', s: 0 }); assert.equal(a.cash - ca, 225000, 'one payment, one part');
  T.H.handle(d, { a: 'start' }); b.sp = 4.5e6; T.H.handle(b, { a: 'sold', s: 0 }); assert.equal(d.cash - cd, 135000); a.sp = 4.5e6; T.H.handle(a, { a: 'sold', s: 0 }); assert.equal(a.cash - ca, 450000, 'not for what you buy yourself');
  T.online.delete(a.user.id); b.sp = 4.5e6; T.H.handle(b, { a: 'sold', s: 0 }); assert.equal(T.paid[a.user.id], 225000, 'away from the game');
});
// the page: a pretend player who does every step of a shift, always answering right or always wrong
function play(kind, right) {
  const out = [], said = []; let menu = null, dirt = 6, g = null, J; const ids = Object.keys(GOODS), p = PS.POSTS.findIndex(q => q[3] === kind), m = { on: 1, p, sh: PS.POSTS[p][1], s: 0, n: 0, earned: 0, com: 0, crew: [] };
  J = PS.createStoreJob({ signed: () => true, naira: n => '₦' + n, toast: t => said.push(t), send: o => out.push(o), beep() {}, changed() {}, paid() {}, promoted() {}, openMenu: (t, n, rows) => { menu = { t, n, rows }; }, closeMenu: () => { menu = null; }, fade: f => f(), stores: () => [{ name: 'NAIJA HOME', door: { x: 0, z: 0 } }], pos: () => ({ x: 0, z: 0 }), cur: () => 'NAIJA HOME', item: id => BY[id], has: id => !!BY[id], dirtLeft: () => dirt, guest: w => (g = { here: false, away: 0, where: w }) });
  J.on({ t: 'stome', m }); assert.equal(J.step(), null); J.board().act(); assert.deepEqual(out.pop(), { a: 'start' }); const w = ['sofa_grey', 'piano', 'fridge', 'bean_bag']; J.on({ t: 'stoshift', p, k: kind, n: 1, ...(kind === 'sell' ? { w } : {}) });
  for (let i = 0; i < 400 && J.W.on && !J.W.sent; i++) { J.tick(.5); if (g && !g.away) { g.here = true; if (g.to) g.to = ''; } assert.ok(J.goal().t.length > 5); const s = J.step(); if (!s) continue; assert.ok(s.to && s.txt); if (s.to === 'dirt') { dirt = Math.max(0, J.dirt() - 1); J.spot(dirt); continue; } assert.ok(s.label); s.act();
    if (menu) { assert.ok(menu.rows.length >= 2 && new Set(menu.rows.map(r => r.name)).size === menu.rows.length, menu.n + JSON.stringify(menu.rows.map(r => r.name))); const L = menu.rows; const r = L.find(x => isRight(x, menu, kind, J) === right); assert.ok(r, menu.n); r.act(); } }
  assert.ok(J.W.sent, kind + ' came to its end'); return { end: out.at(-1), of: J.W.of };
}
// the right answer is found again from the words, without looking into the page
function isRight(r, menu, kind, J) {
  const q = J.W.L[J.W.i], num = s => +s.replace('₦', '');
  if (kind === 'greet' || kind === 'sell' && !J.W.st) return r.name === BY[q.id].name; if (kind === 'check') { const [a, b] = menu.n.match(/₦\d+/g).map(num); return (r.name === 'The tag is right') === (a === b); }
  if (kind === 'till') { const v = menu.n.match(/₦\d+/g).map(num); return num(r.name) === (/together/.test(menu.n) ? v[0] + v[1] : v[1] - v[0]); }
  return !/people will|^"(Take it|If you|Carry|That is|Send it|Only cash|Just pay|Break|Then |They are|Does|Buy it|Keep your|I don|It is your|Manage|Looking)|^(Tell them|Say (they|blue|the (cust|machine)|no|twenty)|Put off|Charge|Keep it and|Shout|Film|Look inside|Throw|Jump|Insult|Lock|Make|Close|Use|Sell them|Leave it|Put more|Take the lamp)/.test(r.name); }
for (const kind of Object.keys(PS.WORKS)) test(`a shift of "${kind}" goes from start to end, well done and badly done`, () => {
  for (let i = 0; i < 12; i++) { const { end, of } = play(kind, true); assert.equal(end.a, 'end'); assert.equal(end.ok, of); assert.equal(end.of, of); if (kind === 'sell') assert.equal(end.s, 15); }
  if (!['clean', 'stock'].includes(kind)) for (let i = 0; i < 12; i++) { const { end } = play(kind, false); assert.equal(end.ok, 0); if (kind === 'sell') assert.equal(end.s, 0); }
});
test('uniforms: capital letters after 36, and only recoloured clothes may stand there; the list keeps its order', () => {
  const W = JSON.parse(readFileSync(new URL('../../assets/wear/wear.json', import.meta.url))), own = { p_halima: 19 };
  for (const [id, L] of Object.entries(W)) { for (const k of ['store', 'storesuit']) assert.ok(L.some(o => o.id === k && o.as && o.uni === k), id); const n = (own[id] || 18) + L.length; assert.ok(n <= 62, id); L.forEach((o, i) => { if ((own[id] || 18) + i >= 36) assert.ok(o.as, `${id} ${o.id}: clothes with a file of their own must stand under 36`); }); }
});
test('the board takes you on without a phone; a lost line at the end does not lose the pay', () => {
  const out = [], said = []; let on = true, menu = null; const J = PS.createStoreJob({ signed: () => on, naira: n => '₦' + n, toast: t => said.push(t), send: o => on && out.push(o), beep() {}, changed() {}, paid() {}, hired() {}, openMenu: (t, n, rows) => { menu = rows; }, closeMenu: () => { menu = null; }, fade: f => f(), stores: () => [{ name: 'NAIJA HOME', door: { x: 0, z: 0 } }], pos: () => ({ x: 0, z: 0 }), cur: () => 'NAIJA HOME', item: id => BY[id], has: () => true, dirtLeft: () => 0, guest: () => ({ here: false }), join: s => out.push({ a: 'join', s }) });
  const me = o => J.on({ t: 'stome', m: { on: 0, p: 0, sh: 0, s: -1, n: 0, earned: 0, com: 0, crew: [], ...o } }); me(); J.board().act(); assert.equal(menu.length, 2); menu[0].act(); assert.deepEqual(out.pop(), { a: 'join', s: 0 }); assert.equal(menu, null);
  me({ on: 1, s: 0 }); J.on({ t: 'stoshift', p: 0, k: 'clean', n: 1 }); J.spot(0); on = false; for (let i = 0; i < 3; i++) J.step().act(); assert.equal(J.W.sent, true); assert.equal(out.length, 0); for (let i = 0; i < 100; i++) J.tick(.1); on = true; for (let i = 0; i < 100 && !out.length; i++) J.tick(.1); assert.deepEqual(out.pop(), { a: 'end', ok: 4, of: 4 });
  J.on({ t: 'stopaid', pay: 1, com: 0, n: 1, ok: 4, of: 4, p: 0, up: '' }); on = false; J.board().act(); assert.match(said.at(-1), /line is bad/);
});
