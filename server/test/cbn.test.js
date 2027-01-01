// The Central Bank on its own: fake players, a fake clock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { createCbn, CBN, DESKS, blockOf, convert } from '../src/cbn.js';
import * as PAGE from '../../src/bankjob.js';
import { cleanChat } from '../src/auth.js';

function setup() {
  const db = openDb(':memory:'); let t = Date.UTC(2026, 9, 22, 9, 0, 0);
  const sent = [], online = new Map(), stars = new Map();
  const mk = name => { const id = db.addUser({ name, salt: Buffer.alloc(16), hash: Buffer.alloc(32), now: t, cash: 0 }); const C = { user: { id, name }, cash: 0, ws: { open: true } }; online.set(id, C); return C; };
  const ctx = { online, send: (C, o) => sent.push([C.user.name, o]), err: (C, w, m) => sent.push([C.user.name, { t: 'err', w, m }]), ok: (C, w, m) => sent.push([C.user.name, { t: 'ok', w, m }]),
    give: (C, n) => { C.cash += n; }, clean: cleanChat, stars: uid => stars.get(uid) || 0 };
  const cbn = createCbn({ db, now: () => t, ctx });
  const last = (name, k) => [...sent].reverse().find(([n, o]) => n === name && (!k || o.t === k))?.[1];
  const meOf = name => last(name, 'cbnme').m;
  const LETTER = 'I want to serve Nigeria at the Central Bank. I am honest, I come to work on time, I understand money and the naira, and I will work hard with the team to keep our economy strong for everybody in Lagos.';
  const shift = C => { cbn.handle(C, { a: 'start' }); t += CBN.shiftMs + 1000; cbn.handle(C, { a: 'end' }); t += 864e5; };
  const day = (C, n) => { for (let i = 0; i < n; i++) { cbn.handle(C, { a: 'start' }); t += CBN.shiftMs + 1000; cbn.handle(C, { a: 'end' }); } };
  return { day, ctx, db, cbn, mk, last, meOf, LETTER, shift, stars, adv: ms => { t += ms; } };
}

test('with no Governor the Board reads the letters: a short one is rejected, a real one accepted; shifts pay and promote', () => {
  const T = setup(), ada = T.mk('Ada'), bayo = T.mk('Bayo');
  T.cbn.hello(ada); T.cbn.hello(bayo);
  T.cbn.handle(ada, { a: 'apply', letter: 'pls' }); assert.match(T.last('Ada', 'err').m, /at least/);
  T.cbn.handle(ada, { a: 'apply', letter: T.LETTER }); assert.match(T.last('Ada', 'ok').m, /Board/);
  T.cbn.handle(ada, { a: 'apply', letter: T.LETTER }); assert.match(T.last('Ada', 'err').m, /Wait for the answer/);
  T.cbn.handle(bayo, { a: 'apply', letter: 'Give me job now now now now now now now now now now now now now now now now now now now now now now.' });
  T.cbn.tick(); assert.equal(T.meOf('Ada').on, 0, 'the Board takes its time');
  T.adv(CBN.boardWait + 1000); T.cbn.tick();
  assert.equal(T.meOf('Ada').on, 1); assert.equal(T.meOf('Ada').title, 'Clerk'); assert.match(T.last('Ada', 'note').m, /ACCEPTED/);
  assert.equal(T.meOf('Bayo').on, 0); assert.match(T.last('Bayo', 'note').m, /not accepted/);
  T.cbn.handle(bayo, { a: 'apply', letter: T.LETTER }); assert.match(T.last('Bayo', 'err').m, /again in/);
  // a shift cut short pays nothing; a full one pays the Clerk's salary, four times a day
  T.cbn.handle(ada, { a: 'start' }); T.adv(30e3); T.cbn.handle(ada, { a: 'end' }); assert.match(T.last('Ada', 'err').m, /before the shift was done/); assert.equal(ada.cash, 0);
  T.cbn.handle(ada, { a: 'start' }); T.adv(CBN.shiftMs + 1000); T.cbn.handle(ada, { a: 'end' }); assert.equal(ada.cash, 7500000);
  for (let i = 1; i < 4; i++) T.day(ada, 1); assert.equal(ada.cash, 30e6, 'a full day'); T.cbn.handle(ada, { a: 'start' }); assert.match(T.last('Ada', 'err').m, /tomorrow/);
  T.adv(864e5); T.day(ada, 4); assert.equal(T.meOf('Ada').title, 'Officer'); assert.equal(T.meOf('Ada').shifts, 8);
});

test('the climb to Governor: Director needs approval; the Governor then reads the letters and writes a message', () => {
  const T = setup(), ada = T.mk('Ada'), chi = T.mk('Chi');
  T.cbn.hello(ada); T.cbn.handle(ada, { a: 'apply', letter: T.LETTER }); T.adv(CBN.boardWait + 1000); T.cbn.tick();
  for (let i = 0; i < 80; i++) T.shift(ada);
  assert.equal(T.meOf('Ada').title, 'Assistant Director', 'Director waits for approval');
  T.adv(CBN.boardWait + 1000); T.cbn.tick(); assert.equal(T.meOf('Ada').title, 'Director');
  for (let i = 80; i < 120; i++) T.shift(ada); T.adv(CBN.boardWait + 1000); T.cbn.tick(); assert.equal(T.meOf('Ada').title, 'Deputy Governor');
  for (let i = 120; i < 180; i++) T.shift(ada); T.adv(CBN.boardWait + 1000); T.cbn.tick();
  assert.equal(T.meOf('Ada').title, 'Governor'); assert.equal(T.meOf('Ada').isGov, true);
  const c0 = ada.cash; T.shift(ada); assert.equal(ada.cash - c0, 1.25e9, 'the best-paid job in the game');
  // now Chi's letter waits for the Governor, not the Board
  T.cbn.hello(chi); T.cbn.handle(chi, { a: 'apply', letter: T.LETTER }); assert.match(T.last('Chi', 'ok').m, /Governor/);
  T.adv(CBN.boardWait * 3); T.cbn.tick(); assert.equal(T.meOf('Chi').on, 0);
  T.cbn.hello(ada); const Q = T.meOf('Ada').queue; assert.equal(Q.length, 1); assert.equal(Q[0].n, 'Chi');
  T.cbn.handle(chi, { a: 'decide', id: Q[0].id, yes: true }); assert.match(T.last('Chi', 'err').m, /Only the Governor/);
  T.cbn.handle(ada, { a: 'decide', id: Q[0].id, yes: false, msg: 'Try again with more detail about your skills.' });
  assert.match(T.last('Chi', 'note').m, /not accepted by Governor Ada.*more detail/);
  assert.equal(T.meOf('Chi').apps[0].msg, 'Try again with more detail about your skills.');
});

test('wanted players cannot apply', () => {
  const T = setup(), w = T.mk('Wale'); T.stars.set(w.user.id, 2); T.cbn.hello(w);
  T.cbn.handle(w, { a: 'apply', letter: T.LETTER }); assert.match(T.last('Wale', 'err').m, /police/);
});
test('the Governor may sack staff, and after two weeks the seat goes round', () => {
  const T = setup(), put = (C, o) => T.db.raw.prepare('INSERT INTO cbn(uid,data) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET data=excluded.data').run(C.user.id, JSON.stringify({ on: 1, earned: 0, day: '', start: 0, joined: 1, ...o }));
  const g = T.mk('Gov'), d = T.mk('Dep'), k = T.mk('Kemi'), n = T.mk('Nuru'); put(g, { v: 2, rank: 7, shifts: 220 }); put(d, { v: 2, rank: 6, shifts: 181 }); put(k, { v: 2, rank: 3, shifts: 40 }); put(n, { v: 2, rank: 0, shifts: 1 }); for (const C of [g, d, k, n]) T.cbn.hello(C);
  T.cbn.handle(d, { a: 'sack', n: 'Kemi', why: 'late' }); assert.match(T.last('Dep', 'err').m, /Only the Governor/);
  T.cbn.handle(g, { a: 'sack', n: 'Nuru', why: 'late' }); assert.match(T.last('Gov', 'err').m, /new/); T.cbn.handle(g, { a: 'sack', n: 'Kemi', why: 'late' }); assert.equal(T.meOf('Kemi').on, 0); assert.match(T.last('Kemi', 'note').m, /Always late/);
  T.cbn.handle(k, { a: 'apply', letter: T.LETTER }); assert.match(T.last('Kemi', 'err').m, /sacked/); T.adv(864e5 + 1000); T.cbn.handle(k, { a: 'apply', letter: T.LETTER }); T.cbn.handle(g, { a: 'info' });
  T.cbn.handle(g, { a: 'decide', id: T.meOf('Gov').queue[0].id, yes: true }); assert.equal(T.meOf('Kemi').title, 'Senior Officer');
  T.cbn.tick(); T.adv(13 * 864e5); T.cbn.tick(); assert.equal(T.cbn.governor().name, 'Gov'); T.adv(2 * 864e5); T.cbn.tick(); assert.equal(T.cbn.governor().name, 'Dep'); assert.equal(T.meOf('Dep').isGov, true); assert.equal(T.meOf('Gov').title, 'Deputy Governor');
});
test('bankers only; the Governor is always paid five billion a day; old staff keep their place on the road', () => {
  const T = setup(), a = T.mk('Ada'); let ready = false; const hired = []; T.ctx.ready = () => ready; T.ctx.hired = uid => hired.push(uid); T.ctx.edu = () => 1.5; T.cbn.hello(a);
  T.cbn.handle(a, { a: 'apply', letter: T.LETTER }); assert.match(T.last('Ada', 'err').m, /bankers only/); assert.equal(T.meOf('Ada').may, 0);
  ready = true; T.cbn.handle(a, { a: 'apply', letter: T.LETTER }); T.adv(CBN.boardWait + 1000); T.cbn.tick(); assert.equal(T.meOf('Ada').on, 1); assert.deepEqual(hired, [a.user.id]);
  const set = o => T.db.raw.prepare('UPDATE cbn SET data=? WHERE uid=?').run(JSON.stringify({ ...T.cbn.recOf(a.user.id), ...o }), a.user.id);
  T.day(a, 1); assert.equal(a.cash, 30e6 / 4 * 1.5, 'a certificate pays'); T.adv(7 * 864e5); a.cbn = null; let c = a.cash; T.day(a, 1); assert.equal(a.cash - c, 30e6 / 4 * 1.5 * .6, 'four work days missed: 40% less');
  set({ rank: 7, shifts: 200 }); a.cbn = null; T.adv(6 * 864e5); c = a.cash; T.day(a, 4); assert.equal(a.cash - c, 5e9);
  assert.deepEqual([0, 5, 12, 22, 35, 50, 70, 100].map(convert), CBN.ranks.map(r => r[1])); assert.equal(convert(60), 100);
});
test('no letter without the school certificate in the file; staff without it get 30% less', () => {
  const T = setup(), a = T.mk('Ada'); let p = false; T.ctx.paper = () => p; T.ctx.held = () => p ? 0 : .3; T.cbn.hello(a); assert.equal(T.meOf('Ada').paper, 0);
  T.cbn.handle(a, { a: 'apply', letter: T.LETTER }); assert.match(T.last('Ada', 'err').m, /certificate/); p = true; T.cbn.handle(a, { a: 'apply', letter: T.LETTER }); T.adv(CBN.boardWait + 1000); T.cbn.tick(); assert.equal(T.meOf('Ada').on, 1);
  T.day(a, 1); assert.equal(a.cash, 30e6 / 4); p = false; T.day(a, 1); assert.equal(a.cash, 30e6 / 4 * 1.7); assert.equal(T.last('Ada', 'cbnpaid').hold, .3);
});
test('a letter the Governor leaves for two days goes to the Board', () => {
  const T = setup(), g = T.mk('Gov'), a = T.mk('Ada'); T.db.raw.prepare('INSERT INTO cbn(uid,data) VALUES(?,?)').run(g.user.id, JSON.stringify({ v: 2, on: 1, rank: 7, shifts: 200, day: '', earned: 0, start: 0, joined: 1 }));
  T.cbn.hello(g); T.cbn.hello(a); T.cbn.handle(a, { a: 'apply', letter: T.LETTER }); T.adv(47 * 36e5); T.cbn.tick(); assert.equal(T.meOf('Ada').on, 0); T.adv(2 * 36e5); T.cbn.tick(); assert.equal(T.meOf('Ada').on, 1);
});
test('120 desks in five blocks: your own desk, blocks fill in order, long away frees it, the Governor sits upstairs', () => {
  const T = setup(), put = (C, o) => T.db.raw.prepare('INSERT INTO cbn(uid,data) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET data=excluded.data').run(C.user.id, JSON.stringify({ on: 1, v: 2, rank: 0, shifts: 1, earned: 0, day: '', start: 0, joined: 1, ...o }));
  assert.equal(DESKS, 120); assert.deepEqual([PAGE.CB.per, PAGE.CB.blocks.length], [CBN.per, CBN.blocks]); for (const k of [1, 24, 25, 120]) assert.equal(PAGE.cbBlock(k), blockOf(k));
  let room = ''; const asked = []; T.ctx.at = (C, b) => { asked.push(b); return room === '' || room === b; };
  const P = []; for (let i = 0; i < 26; i++) { const C = T.mk('Worker' + String.fromCharCode(65 + i)); put(C, {}); T.cbn.hello(C); P.push(C); }
  assert.deepEqual(P.map(C => T.meOf(C.user.name).k), P.map((_, i) => i + 1), 'one after the other, nobody twice');
  assert.equal(T.meOf('WorkerZ').b, 1); T.cbn.handle(P[0], { a: 'info' }); const m = T.meOf('WorkerA'); assert.deepEqual(m.took, [24, 2, 0, 0, 0]); assert.equal(m.crew.length, 24);
  T.cbn.handle(P[0], { a: 'block', b: 1 }); assert.deepEqual(T.last('WorkerA', 'cbnblk').l.map(q => q.n).sort(), ['WorkerY', 'WorkerZ']);
  T.cbn.handle(P[0], { a: 'block', b: 9 }); T.cbn.handle(P[0], { a: 'block', b: 'x' }); assert.equal(T.last('WorkerA', 'cbnblk').b, 1);
  // work only in your own block
  room = 0; T.cbn.handle(P[25], { a: 'start' }); assert.match(T.last('WorkerZ', 'err').m, /own desk/); room = 1; T.day(P[25], 1); assert.equal(P[25].cash, 7.5e6);
  // away for more than two weeks: the next person gets the desk, the old owner a new one and the same position
  T.ctx.online.delete(P[2].user.id); T.adv(15 * 864e5); const n = T.mk('Newman'); put(n, {}); T.cbn.hello(n); assert.equal(T.meOf('Newman').k, 3);
  T.ctx.online.set(P[2].user.id, P[2]); T.cbn.hello(P[2]); assert.equal(T.meOf('WorkerC').k, 27); assert.equal(T.meOf('WorkerC').title, 'Clerk');
  // the Governor has the office upstairs and leaves the desk to others
  put(P[5], { rank: 7, shifts: 200, k: 6 }); T.cbn.hello(P[5]); assert.deepEqual([T.meOf('WorkerF').k, T.meOf('WorkerF').b], [0, -1]); room = -1; T.day(P[5], 1); assert.equal(asked.at(-1), -1); assert.equal(P[5].cash, 1.25e9);
  const o = T.mk('Other'); put(o, {}); T.cbn.hello(o); assert.equal(T.meOf('Other').k, 6);
});
test('a full house: nobody is refused, two people share a desk', () => {
  const T = setup(), put = (C, k) => T.db.raw.prepare('INSERT INTO cbn(uid,data) VALUES(?,?)').run(C.user.id, JSON.stringify({ on: 1, v: 2, rank: 0, shifts: 1, earned: 0, day: '', start: 0, joined: 1, k }));
  for (let i = 1; i <= DESKS; i++) put(T.mk('W' + i), i); const x = T.mk('Late'), y = T.mk('Later'); put(x, 0); put(y, 0); T.cbn.hello(x); T.cbn.hello(y);
  assert.equal(T.meOf('Late').k, 1); assert.equal(T.meOf('Later').k, 2); T.cbn.hello(x); assert.equal(T.meOf('Late').k, 1, 'and it stays'); assert.deepEqual(T.meOf('Later').took, [24, 24, 24, 24, 24]);
});
