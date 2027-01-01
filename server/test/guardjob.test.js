// The security officers on their own: fake players, a fake clock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { createGuardJob, GUARD, PLACES, guardPay, savePay } from '../src/guardjob.js';
import * as PG from '../../src/guardjob.js';

const MIN = 60e3, DAY = 120 * MIN, T0 = Math.ceil(Date.UTC(2026, 11, 30, 6) / DAY) * DAY;   // 06:00 in the game
const at = (C, c) => { C.p = { has: true, x: PLACES[c][2], z: PLACES[c][3] }; };
function setup() {
  const db = openDb(':memory:'); let t = T0; const sent = [], badges = [], worked = [];
  const mk = name => { const id = db.addUser({ name, salt: Buffer.alloc(16), hash: Buffer.alloc(32), now: t, cash: 0 }), C = { user: { id, name }, cash: 0 }; at(C, 0); return C; };
  const ctx = { send: (C, o) => sent.push([C.user.name, o]), give: (C, n) => { C.cash += n; }, badge: u => badges.push(u), worked: C => worked.push(C.user.name) };
  const G = createGuardJob({ db, now: () => t, ctx }), last = (n, k) => [...sent].reverse().find(([a, o]) => a === n && o.t === k)?.[1], count = k => sent.filter(([, o]) => o.t === k).length;
  const shift = (C, mi = GUARD.mins, ok = 1, of = 1) => { G.handle(C, { a: 'start' }); t += mi * MIN; G.handle(C, { a: 'end', ok, of }); };
  return { db, G, mk, last, count, shift, badges, worked, adv: ms => { t += ms; } };
}
const join = (T, n, c = 0) => { const C = T.mk(n); T.G.handle(C, { a: 'join', c }); at(C, c); return C; };

test('the page and the server have the same ranks, pay and places', () => {
  assert.deepEqual(PG.POSTS, GUARD.posts); assert.deepEqual(PG.PLACES.map(p => p.slice(0, 2)), PLACES.map(p => p.slice(0, 2))); assert.deepEqual(PG.SAVE, GUARD.save);
  assert.deepEqual([PG.PER_DAY, PG.MINS, PG.CUT, PG.CUT_SHIFTS], [GUARD.perDay, GUARD.mins, GUARD.cut, GUARD.cutShifts]);
  GUARD.posts.forEach((p, i, L) => i && assert.ok(p[1] > L[i - 1][1] && p[2] > L[i - 1][2], p[0]));
  for (const [, , E] of PG.PLACES) for (const e of E) assert.ok(e[0] && e[1]);
});
test('a shift: only at the post, paid once, four a day, bad work never under 60%', () => {
  const T = setup(), a = T.mk('Ada'); T.G.handle(a, { a: 'start' }); assert.match(T.last('Ada', 'grderr').m, /Ask for the work/);
  for (const c of [-1, 7, 1.5, '0', undefined]) T.G.handle(a, { a: 'join', c }); assert.equal(T.G.post(a.user.id), -1);
  T.G.handle(a, { a: 'join', c: 2 }); assert.match(T.last('Ada', 'grdok').m, /Central Bank gate/); T.G.handle(a, { a: 'start' }); assert.match(T.last('Ada', 'grderr').m, /Go to your post: Central Bank/);
  at(a, 2); a.p.in = 'int_cbn_hall'; T.G.handle(a, { a: 'start' }); assert.equal(T.count('grdshift'), 0, 'not inside a building'); a.p.in = '';
  T.shift(a); assert.equal(a.cash, 90000); T.G.handle(a, { a: 'end', ok: 1, of: 1 }); assert.equal(a.cash, 90000, 'not twice');
  T.shift(a, 6, 0, 3); assert.equal(a.cash, 144000); T.shift(a, 6, 99, 4); T.shift(a, 6, 'x', 'y'); assert.equal(a.cash, 144000 + 90000 + 54000);
  T.G.handle(a, { a: 'start' }); assert.match(T.last('Ada', 'grderr').m, /four shifts/); assert.equal(T.worked.length, 4); T.adv(864e5); T.G.handle(a, { a: 'start' }); assert.equal(T.last('Ada', 'grdshift').n, 1);
});
test('leaving the post, leaving early and old shifts', () => {
  const T = setup(), a = join(T, 'Ada'); T.G.handle(a, { a: 'start' }); T.adv(6 * MIN); a.p.x += GUARD.near + 5; T.G.handle(a, { a: 'end', ok: 1, of: 1 }); assert.equal(a.cash, 0); assert.match(T.last('Ada', 'grderr').m, /left your post/); at(a, 0);
  T.G.handle(a, { a: 'start' }); T.adv(20e3); T.G.handle(a, { a: 'end', ok: 1, of: 1 }); assert.equal(a.cash, 0);
  T.shift(a, 2); assert.equal(a.cash, guardPay(0, 2)); assert.equal(T.last('Ada', 'grdme').m.sh, 0, 'a short one is no credit'); T.shift(a, 5); assert.equal(T.last('Ada', 'grdme').m.sh, 1);
  T.shift(a, 20); assert.match(T.last('Ada', 'grderr').m, /too old/); assert.equal(a.cash, guardPay(0, 2) + guardPay(0, 5));
});
test('the checkpoint may be anywhere, but you stay where you started; no moving during a shift', () => {
  const T = setup(), a = T.mk('Ada'); T.G.handle(a, { a: 'join', c: 5 }); a.p = { has: true, x: 5000, z: 77 }; T.G.handle(a, { a: 'start' }); assert.equal(T.count('grdshift'), 1);
  T.G.handle(a, { a: 'join', c: 1 }); assert.match(T.last('Ada', 'grderr').m, /Finish your shift/); T.adv(6 * MIN); T.G.handle(a, { a: 'end', ok: 1, of: 1 }); assert.equal(a.cash, 90000); T.G.handle(a, { a: 'join', c: 1 }); assert.equal(T.last('Ada', 'grdme').m.c, 1);
});
test('from guard to chief; the rank stays after leaving', () => {
  const T = setup(), a = join(T, 'Ada'), seen = new Set([0]); for (let d = 0; d < 18; d++) { for (let i = 0; i < 4; i++) { T.shift(a); seen.add(T.last('Ada', 'grdme').m.p); } T.adv(864e5); }
  assert.deepEqual([...seen], [0, 1, 2, 3, 4, 5, 6, 7]); assert.equal(T.last('Ada', 'grdpaid').up, 'Chief Security Officer'); const c = a.cash; T.shift(a); assert.equal(a.cash - c, 6.5e6 / 4);
  T.G.handle(a, { a: 'quit' }); assert.equal(T.G.post(a.user.id), -1); T.G.handle(a, { a: 'join', c: 0 }); assert.equal(T.G.post(a.user.id), 7); assert.ok(T.badges.length >= 9);
});
test('an innocent person killed: the shift is lost and the pay is 30% less for eight shifts', () => {
  const T = setup(), a = join(T, 'Ada'); T.G.handle(a, { a: 'start' }); T.adv(3 * MIN); T.G.handle(a, { a: 'kill' }); T.G.handle(a, { a: 'kill' }); assert.equal(T.count('grdcut'), 1); T.adv(3 * MIN); T.G.handle(a, { a: 'end', ok: 1, of: 1 }); assert.equal(a.cash, 0);
  for (let i = 0; i < 8; i++) { const p = T.last('Ada', 'grdme').m.p, c = a.cash; T.shift(a); assert.equal(a.cash - c, guardPay(p, 6, 1, true)); assert.ok(a.cash - c <= GUARD.posts[p][2] / 4 * .7 + 500); if (i % 4 === 3) T.adv(864e5); }
  const c = a.cash, p = T.last('Ada', 'grdme').m.p; T.shift(a); assert.equal(a.cash - c, guardPay(p), 'full pay again');
  const b = T.mk('Bola'); T.G.handle(b, { a: 'kill' }); assert.equal(T.last('Bola', 'grdcut'), undefined, 'not a guard');
});
test('a person saved: pay and one credit, on or off duty, not too often; nothing for other things', () => {
  const T = setup(), a = join(T, 'Ada'); for (const k of ['bag', 'constructor', '__proto__', null, 5]) T.G.handle(a, { a: 'save', k }); assert.equal(a.cash, 0);
  T.G.handle(a, { a: 'save', k: 'kid' }); assert.equal(a.cash, savePay(0, 'kid')); T.G.handle(a, { a: 'save', k: 'rob' }); assert.equal(T.count('grdsaved'), 1, 'too soon');
  for (let i = 0; i < 9; i++) { T.adv(GUARD.saveGap + 1); T.G.handle(a, { a: 'save', k: 'rob' }); } assert.equal(T.count('grdsaved'), GUARD.saveDay); assert.equal(T.last('Ada', 'grdme').m.sv, 6); assert.equal(T.last('Ada', 'grdme').m.p, 1);
  const b = T.mk('Bola'); T.G.handle(b, { a: 'save', k: 'kid' }); assert.equal(b.cash, 0);
});
test('the page: a shift from start to pay, trouble handled, leaving the post', () => {
  const sent = [], log = []; let pos = { x: 0, z: 0 }, danger = false; const A = { signed: () => true, naira: n => 'N' + n, send: o => sent.push(o), spot: () => ({ x: 0, z: 0 }), near: () => 0, pos: () => pos, onFoot: () => true, key: () => 'Press E', danger: () => danger, trouble: () => log.push('trouble'), calm() {}, duty: on => log.push(on ? 'on' : 'off'), toast() {}, beep() {}, changed() {}, paid() {}, saved() {}, cut() {}, promoted: n => log.push(n), hired: (m, p) => log.push(p.name) };
  const J = PG.createGuardJob(A), me = o => J.on({ t: 'grdme', m: { on: 1, p: 0, sh: 0, c: 2, n: 0, cut: 0, sv: 0, earned: 0, ...o } }); me(); assert.equal(J.rank().n, 'Security Guard · N360000 a day'); J.act(); assert.deepEqual(sent.pop(), { a: 'start' });
  J.S.go = 4; J.on({ t: 'grdok', m: 'x' }); assert.equal(log.pop(), 'Oluwaseun Motors car stand');
  const go = () => J.on({ t: 'grdshift', ms: 360e3, c: 2, n: 1 }); go(); let seen = 0; for (let i = 0; i < 4000 && !sent.length; i++) { J.tick(.1); if (J.W.bad) { seen++; J.act(); } assert.ok(J.goal()); }
  assert.ok(seen >= 3); assert.deepEqual(sent.pop(), { a: 'end', ok: seen, of: seen }); J.on({ t: 'grdpaid', pay: 1, mi: 6, n: 1, p: 1, up: 'Senior Guard', full: 1 }); assert.equal(J.W.on, false); assert.equal(log.pop(), 'Senior Guard');
  go(); pos = { x: 60, z: 0 }; for (let i = 0; i < 200 && !sent.length; i++) J.tick(.1); assert.equal(sent.pop()?.a, 'end'); J.stop();
  pos = { x: 0, z: 0 }; go(); J.tick(.1); danger = true; pos = { x: 60, z: 0 }; for (let i = 0; i < 600; i++) J.tick(.1); assert.equal(sent.length, 0, 'time to save somebody'); pos = { x: 0, z: 0 }; J.tick(.1); assert.equal(J.W.far, 0);
  assert.equal(J.killed(), true); J.saved('bag'); J.saved('kid'); assert.deepEqual(sent, [{ a: 'kill' }, { a: 'save', k: 'kid' }]); me({ cut: 8 }); assert.match(J.rank().n, /N252000/);
});
test('the page: the line drops at the end of a shift, or the page is opened again in the middle of one', () => {
  const sent = [], said = []; let on = true; const A = { signed: () => on, naira: n => 'N' + n, send: o => on && sent.push(o), spot: () => ({ x: 0, z: 0 }), near: () => 0, pos: () => ({ x: 0, z: 0 }), onFoot: () => true, key: () => 'E', danger: () => false, trouble() {}, calm() {}, duty() {}, toast: t => said.push(t), beep() {}, changed() {}, paid() {}, promoted() {} };
  const J = PG.createGuardJob(A), me = o => J.on({ t: 'grdme', m: { on: 1, p: 0, sh: 0, c: 2, n: 0, cut: 0, sv: 0, earned: 0, ...o } }); me({ run: 200e3 }); J.tick(.1); assert.equal(J.W.on, true, 'the shift goes on'); assert.ok(J.W.left > 190 && J.W.left < 201);
  on = false; for (let i = 0; i < 2600; i++) { J.tick(.1); if (J.W.bad) J.act(); } assert.equal(J.W.sent, true); assert.equal(sent.length, 0); on = true; for (let i = 0; i < 120 && !sent.length; i++) J.tick(.1); assert.equal(sent.pop().a, 'end');
  J.on({ t: 'grdpaid', pay: 1, mi: 6, n: 1, full: 1, p: 0, up: '' }); assert.equal(J.W.on, false); assert.equal(J.W.sent, false, 'the button for the next shift is there again'); J.on({ t: 'grdshift', ms: 360e3, c: 2, n: 2 });
  me({ on: 0 }); assert.equal(J.W.on, false, 'another work ends the shift'); on = false; me(); J.act(); assert.match(said.at(-1), /line is bad/);
});
test('a running shift is told to a page that opens again, and another place can be picked when no page runs it', () => {
  const T = setup(), a = T.mk('Ada'); T.G.handle(a, { a: 'join', c: 5 }); a.p = { has: true, x: 5000, z: 77 }; T.G.handle(a, { a: 'start' }); T.adv(2 * MIN); T.G.handle(a, { a: 'info' }); assert.equal(T.last('Ada', 'grdme').m.run, 4 * MIN);
  T.G.handle(a, { a: 'join', c: 1, f: 1 }); assert.equal(T.last('Ada', 'grdme').m.c, 1); assert.equal(T.last('Ada', 'grdme').m.run, 0); T.G.handle(a, { a: 'end' }); assert.equal(a.cash, 0, 'the lost shift pays nothing');
});
