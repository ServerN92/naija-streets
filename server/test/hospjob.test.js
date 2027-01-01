// Doctors and nurses on their own: fake players, a fake clock, and the game's own side of the work played through.
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { createHospJob, HOSPJOB, HOSPNAMES, hospPay } from '../src/hospjob.js';
import * as PH from '../../src/hospjob.js';
import { HOSPITALS, BEDS } from '../../src/hospital.js';

const T0 = Date.UTC(2026, 11, 30, 6);
function setup() {
  const db = openDb(':memory:'); let t = T0; const sent = [], online = new Map();
  const mk = name => { const id = db.addUser({ name, salt: Buffer.alloc(16), hash: Buffer.alloc(32), now: t, cash: 0 }); const C = { user: { id, name }, cash: 0, where: HOSPNAMES[0] }; online.set(id, C); return C; };
  const ctx = { online, send: (C, o) => sent.push([C.user.name, o]), err: (C, w, m) => sent.push([C.user.name, { t: 'err', w, m }]), ok: (C, w, m) => sent.push([C.user.name, { t: 'ok', w, m }]), give: (C, n) => { C.cash += n; }, at: (C, n) => C.where === n };
  const H = createHospJob({ db, now: () => t, ctx }), last = (n, k) => [...sent].reverse().find(([a, o]) => a === n && o.t === k)?.[1];
  const shift = (C, ok = 1, of = 1) => { H.handle(C, { a: 'start' }); t += 60e3; H.handle(C, { a: 'end', ok, of }); };
  return { H, mk, last, shift, sent, adv: ms => { t += ms; } };
}
test('the page and the server have the same posts, pay and places; ten posts from 400,000 to 14,500,000', () => {
  assert.deepEqual(PH.POSTS, HOSPJOB.posts); assert.deepEqual(PH.NAMES, HOSPNAMES); assert.deepEqual(HOSPITALS.map(h => h.name), HOSPNAMES); assert.equal(PH.PER_DAY, HOSPJOB.perDay);
  assert.equal(HOSPJOB.posts.length, 10); assert.equal(HOSPJOB.posts[0][2], 4e5); assert.equal(HOSPJOB.posts[9][2], 14.5e6);
  for (let i = 1; i < 10; i++) assert.ok(HOSPJOB.posts[i][1] > HOSPJOB.posts[i - 1][1] && HOSPJOB.posts[i][2] > HOSPJOB.posts[i - 1][2], HOSPJOB.posts[i][0]);
  for (const n of HOSPNAMES) { assert.ok(n.length <= 26 && /^[A-Za-z0-9 ]+$/.test(n)); for (const o of HOSPNAMES) assert.ok(o === n || !o.startsWith(n)); }   // (the place check reads the start of the room's name)
});
test('everybody starts as a nursing aide; only in the hospital; four shifts a day; bad work pays less, never under 60%', () => {
  const T = setup(), a = T.mk('Ada'); T.H.handle(a, { a: 'start' }); assert.match(T.last('Ada', 'err').m, /Apply/); T.H.handle(a, { a: 'join', h: 7 }); T.H.handle(a, { a: 'join', h: '0' }); assert.equal(T.H.post(a.user.id), -1);
  T.H.handle(a, { a: 'join', h: 0 }); assert.match(T.last('Ada', 'ok').m, /a Nursing Aide/); a.where = HOSPNAMES[1]; T.H.handle(a, { a: 'start' }); assert.match(T.last('Ada', 'err').m, /Go to LUTH/); a.where = HOSPNAMES[0];
  T.H.handle(a, { a: 'end', ok: 1, of: 1 }); assert.equal(a.cash, 0, 'no shift, no pay'); T.H.handle(a, { a: 'start' }); assert.equal(T.last('Ada', 'hspshift').k, 'temp'); T.adv(5e3); T.H.handle(a, { a: 'end', ok: 1, of: 1 }); assert.equal(a.cash, 0); assert.equal(T.last('Ada', 'hspwait').ms, HOSPJOB.minMs - 5e3);
  T.adv(HOSPJOB.minMs); T.H.handle(a, { a: 'end', ok: 1, of: 1 }); assert.equal(a.cash, 100000); T.H.handle(a, { a: 'end', ok: 1, of: 1 }); assert.equal(a.cash, 100000, 'not twice'); T.shift(a, 0, 4); assert.equal(a.cash, 160000, '60%'); T.shift(a, 99, 4); T.shift(a, -5, 1e9); assert.equal(a.cash, 320000);
  assert.equal(T.last('Ada', 'hsppaid').up, 'Student Nurse'); T.H.handle(a, { a: 'start' }); assert.match(T.last('Ada', 'err').m, /tomorrow/); T.shift(a); assert.equal(a.cash, 320000); T.adv(864e5); T.shift(a); assert.equal(a.cash, 320000 + 150000);
});
test('leaving the hospital or a very old shift is not paid', () => {
  const T = setup(), a = T.mk('Ada'); T.H.handle(a, { a: 'join', h: 1 }); a.where = HOSPNAMES[1]; T.H.handle(a, { a: 'start' }); T.adv(60e3); a.where = 'street'; T.H.handle(a, { a: 'end', ok: 1, of: 1 }); assert.match(T.last('Ada', 'err').m, /left the hospital/); a.where = HOSPNAMES[1]; T.H.handle(a, { a: 'end', ok: 1, of: 1 }); assert.equal(a.cash, 0);
  T.H.handle(a, { a: 'start' }); T.adv(HOSPJOB.open + 1); T.H.handle(a, { a: 'end', ok: 1, of: 1 }); assert.match(T.last('Ada', 'err').m, /too old/); T.H.handle(a, { a: 'start' }); T.H.handle(a, { a: 'stop' }); T.adv(60e3); T.H.handle(a, { a: 'end', ok: 1, of: 1 }); assert.equal(a.cash, 0);
});
test('from nursing aide to head doctor; no day pays more than the top; the post stays after leaving', () => {
  const T = setup(), a = T.mk('Ada'), b = T.mk('Bola'); T.H.handle(a, { a: 'join', h: 0 }); const seen = [0]; let top = 0; for (let d = 0; d < 24; d++) { const c = a.cash; for (let i = 0; i < 6; i++) T.shift(a); top = Math.max(top, a.cash - c); T.adv(864e5); T.H.handle(a, { a: 'info' }); seen.push(T.last('Ada', 'hspme').m.p); }
  assert.equal(seen.at(-1), 9); assert.ok(seen.every((p, i) => !i || p >= seen[i - 1])); assert.equal(top, 14.5e6); assert.equal(hospPay(9, 99), 3625000); T.H.handle(b, { a: 'join', h: 0 }); assert.deepEqual(T.last('Bola', 'hspme').m.crew.map(q => q.n), ['Ada', 'Bola']);
  T.H.handle(a, { a: 'quit' }); assert.equal(T.H.post(a.user.id), -1); T.H.handle(a, { a: 'join', h: 1 }); assert.equal(T.H.post(a.user.id), 9); assert.match(T.last('Ada', 'ok').m, /the Head Doctor/);
});
test('every kind of work can be finished from start to pay, right or wrong, and every step has a place', () => {
  const marks = new Set(['back', 'pharm', 'lab', 'doc', 'scrub', 'table', 'head', ...['m', 'f'].flatMap(w => [1, 2, 3, 4, 5, 6, 7, 8].map(n => w + n))]);
  for (const [, , , k] of HOSPJOB.posts) for (let run = 0; run < 60; run++) {
    const sent = []; let menu = null, here = NAMES0; const J = PH.createHospJob({ naira: n => 'N' + n, pos: () => ({ x: 0, z: 0 }), toast: () => {}, beep: () => {}, changed: () => {}, paid: () => {}, promoted: () => {}, hired: () => {}, send: o => sent.push(o), sites: () => HOSPNAMES.map(name => ({ name, x: 0, z: 0, where: '' })), cur: () => here, beds: () => run % 2 ? BEDS : BEDS.slice(0, 4), openMenu: (t, n, rows) => { menu = rows; assert.ok(n.length < 150, n); }, closeMenu: () => { menu = null; }, caller: () => ({ here: true, away: 0 }) });
    J.on({ t: 'hspme', m: { on: 1, p: 0, sh: 0, h: 0, n: 0, earned: 0, crew: [] } }); assert.ok(J.at('board')); J.on({ t: 'hspshift', p: 0, k, n: 1 }); let wrong = 0, n = 0; const bad = run % 3 === 0;
    while (!sent.length && n++ < 60) { J.tick(.1); const g = J.guide(); assert.ok(marks.has(g.to), g.to); assert.ok(J.goal().t && g.txt); const w = J.at(g.to); assert.ok(w && w.label); assert.equal(J.at('nowhere'), null); w.act(); assert.equal(menu.length, 3); assert.equal(new Set(menu.map(r => r.name)).size, 3, k + ': the same answer twice'); const q = J.W.L[J.W.i][J.W.s]; assert.ok(menu.some(r => r.name === q.right)); const r = menu.find(r => bad ? r.name !== q.right : r.name === q.right); if (bad) wrong++; r.act(); }
    assert.equal(sent.length, 1, k); assert.equal(sent[0].a, 'end'); assert.equal(sent[0].ok, bad ? 0 : sent[0].of); assert.ok(sent[0].of >= 3 && sent[0].of <= 6); J.on({ t: 'hsppaid', pay: 1, n: 1, ok: 1, of: 1, p: 0, up: '' }); assert.equal(J.W.on, false); here = ''; void wrong; }
});
const NAMES0 = HOSPNAMES[0];
test('every person has every work uniform once, always in the same order', () => {
  const L = JSON.parse(readFileSync(new URL('../../assets/wear/wear.json', import.meta.url), 'utf8')), U = ['hotel', 'hoteldesk', 'store', 'storesuit', 'guard', 'nurse', 'doctor', 'bouncer', 'football'];
  for (const k in L) assert.deepEqual(L[k].filter(o => o.uni).map(o => o.id).slice(0, U.length), U, k);
});
