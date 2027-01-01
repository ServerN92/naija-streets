// The work of the school certificates: fake players, a fake clock, the real school beside it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { createSchool, COURSES, SCH } from '../src/school.js';
import { createDeskJob, DESK, DESKS } from '../src/deskjob.js';
import * as PAGE from '../../src/deskjob.js';
const T0 = Date.UTC(2026, 11, 30, 6);
function setup(t0 = T0) {
  const db = openDb(':memory:'); let t = t0; const sent = [], online = new Map(), did = [], out = new Set(), busy = {};
  const mk = (name, certs = ['fashion']) => { const id = db.addUser({ name, salt: Buffer.alloc(16), hash: Buffer.alloc(32), now: t, cash: 0 }); const C = { user: { id, name }, cash: 0, where: '' }; online.set(id, C); sc.put(id, { ...sc.get(id), certs: Object.fromEntries(certs.map(k => [k, t])) }); return C; };
  const ctx = { online, send: (C, o) => sent.push([C.user.name, o]), err: (C, w, m) => sent.push([C.user.name, { t: 'err', w, m }]), ok: (C, w, m) => sent.push([C.user.name, { t: 'ok', w, m }]), give: (C, n, why) => { C.cash += n; C.why = why; }, at: (C, n) => C.where === n };
  const sc = createSchool({ db, now: () => t, ctx }), dc = { ...ctx, school: { certs: sc.certs, post: sc.post, day: sc.day, worked: sc.worked }, sacked: (uid, k) => out.has(uid + k), busy: uid => busy[uid] || '', worked: (C, k, p) => did.push([C.user.name, k, p]) };
  let D = createDeskJob({ db, now: () => t, ctx: dc });
  const last = (C, k) => [...sent].reverse().find(([a, o]) => a === C.user.name && o.t === k)?.[1];
  const wait = (ms, step = 2000) => { for (let n = 0; n < ms; n += step) { t += Math.min(step, ms - n); T.D.tick(); } };
  const T = { D, sc, mk, last, wait, sent, did, out, busy, online, adv: ms => { t += ms; }, restart: () => { T.D = createDeskJob({ db, now: () => t, ctx: dc }); },
    go: (C, k) => { T.D.handle(C, { a: 'join', k }); C.where = DESKS[k]; }, shift: C => { T.D.handle(C, { a: 'start' }); wait(DESK.shiftMs); } };
  return T;
}
test('a place for every course, and the page has the same places, shifts and length', () => {
  assert.deepEqual(Object.keys(DESKS), Object.keys(COURSES)); assert.deepEqual(PAGE.PLACES, DESKS); assert.equal(PAGE.PER_DAY, DESK.perDay);
  for (const n of Object.values(DESKS)) { assert.ok(n.length <= 26 && /^[A-Za-z0-9 ]+$/.test(n)); for (const o of Object.values(DESKS)) assert.ok(o === n || !o.startsWith(n)); }   // (the place check reads the start of the room's name)
  for (const [k, c] of Object.entries(COURSES)) assert.deepEqual(PAGE.TITLES[k], c.titles);
});
test('the certificate, the post and the place are needed; then four shifts pay one whole day, and no more', () => {
  const T = setup(), a = T.mk('Ada'), D = T.D; D.handle(a, { a: 'start' }); assert.match(T.last(a, 'err').m, /Take a post/); D.handle(a, { a: 'join', k: 'law' }); assert.match(T.last(a, 'err').m, /certificate/); D.handle(a, { a: 'join', k: '__proto__' }); D.handle(a, { a: 'join', k: 4 }); assert.equal(D.post(a.user.id), -1);
  D.handle(a, { a: 'join', k: 'fashion' }); assert.match(T.last(a, 'ok').m, /a Tailor/); D.handle(a, { a: 'start' }); assert.match(T.last(a, 'err').m, /Go to Ankara/); a.where = DESKS.fashion;
  D.handle(a, { a: 'start' }); assert.equal(T.last(a, 'dskrun').ms, 0); T.wait(DESK.shiftMs - 2000); assert.equal(a.cash, 0, 'not before the time'); T.wait(2000); assert.equal(a.cash, 125000); assert.equal(a.why, 'work fashion'); T.wait(DESK.shiftMs * 3); assert.equal(a.cash, 125000, 'the next one must be started');
  for (let i = 0; i < 3; i++) T.shift(a); assert.equal(a.cash, 500000); assert.equal(T.last(a, 'dskpaid').left, 0); D.handle(a, { a: 'start' }); assert.match(T.last(a, 'err').m, /over for today/); T.wait(DESK.shiftMs * 2); assert.equal(a.cash, 500000);
  assert.equal(T.sc.get(a.user.id).work.fashion, 1); assert.equal(T.last(a, 'schme').m.worked, 1); assert.deepEqual(T.did, Array(4).fill(['Ada', 'fashion', .25])); T.adv(864e5); T.shift(a); assert.equal(a.cash, 625000);
});
test('every career: the pay of a day is the old pay, and the three promotions come after 5, 15 and 30 days', () => {
  for (const [k, c] of Object.entries(COURSES)) { const T = setup(), a = T.mk('Ada', [k]), ups = []; T.go(a, k);
    for (let d = 0; d < 31; d++) { const c0 = a.cash, L = SCH.steps.filter(s => d >= s).length - 1; for (let i = 0; i < 5; i++) { T.shift(a); } const p = T.last(a, 'dskpaid'); if (p.up) ups.push([d + 1, p.up]); assert.equal(a.cash - c0, Math.round(c.pay * SCH.mul[L] / 1000) * 1000, k + ' day ' + d); T.adv(864e5); }
    assert.deepEqual(ups, SCH.steps.slice(1).map((s, i) => [s, c.titles[i + 1]]), k); assert.equal(T.D.post(a.user.id), Object.keys(DESKS).indexOf(k) * 4 + 3); }
});
test('standing up, going out, a dropped line and a restart stop the clock; the time of today stays, nothing is paid for it', () => {
  const T = setup(), a = T.mk('Ada'); T.go(a, 'fashion'); T.D.handle(a, { a: 'start' }); T.wait(30e3); T.D.handle(a, { a: 'stop' }); assert.equal(T.last(a, 'dskstop').ms, 30e3); T.wait(200e3); assert.equal(a.cash, 0);
  T.D.handle(a, { a: 'start' }); assert.equal(T.last(a, 'dskrun').ms, 30e3); T.wait(20e3); a.where = ''; T.wait(300e3); assert.equal(T.last(a, 'dskstop').why, 'out'); assert.equal(a.cash, 0); a.where = DESKS.fashion;
  T.D.handle(a, { a: 'start' }); const m0 = T.last(a, 'dskrun').ms; assert.equal(m0, 50e3); T.wait(20e3); T.adv(1000); T.D.bye(a); T.online.delete(a.user.id); T.wait(300e3); T.online.set(a.user.id, a); T.D.hello(a); assert.equal(T.last(a, 'dskme').m.ms, 71e3); assert.equal(T.last(a, 'dskme').m.run, 0);
  T.D.handle(a, { a: 'start' }); T.wait(20e3); T.restart(); T.D.handle(a, { a: 'info' }); assert.ok(T.last(a, 'dskme').m.ms >= 81e3); T.shift(a); assert.equal(a.cash, 125000);
  // the computer was asleep: one beat never adds more than a few seconds
  T.D.handle(a, { a: 'start' }); T.adv(3600e3); T.D.tick(); assert.equal(a.cash, 125000); assert.equal(T.last(a, 'dskpaid').n, 1);
});
test('a new day starts from zero; old work of the same day counts as done', () => {
  const T = setup(Date.UTC(2026, 11, 30, 22, 59)), a = T.mk('Ada'); T.go(a, 'fashion'); T.D.handle(a, { a: 'start' }); T.wait(DESK.shiftMs); assert.equal(a.cash, 0, 'midnight came: the time of yesterday does not count'); T.wait(70e3); assert.equal(a.cash, 125000); assert.equal(T.last(a, 'dskpaid').n, 1);
  const b = T.mk('Bola'), d = T.sc.get(b.user.id); T.go(b, 'fashion'); T.sc.put(b.user.id, { ...d, wday: '2026-12-31' }); T.D.handle(b, { a: 'start' }); assert.match(T.last(b, 'err').m, /over for today/);
});
test('two certificates: still four shifts a day; changing work drops the shift that is not finished', () => {
  const T = setup(), a = T.mk('Ada', ['fashion', 'law']); T.go(a, 'fashion'); T.shift(a); T.shift(a); T.D.handle(a, { a: 'start' }); T.wait(60e3); T.go(a, 'law'); T.D.handle(a, { a: 'start' }); assert.equal(T.last(a, 'dskrun').ms, 0); T.wait(DESK.shiftMs); T.shift(a); assert.equal(a.cash, 250000 + 1250000); T.shift(a); assert.equal(a.cash, 1500000);
  assert.equal(T.D.today(a.user.id, 'fashion'), 2); assert.equal(T.D.today(a.user.id, 'law'), 2); T.adv(864e5); assert.equal(T.D.today(a.user.id, 'law'), 0); T.shift(a); T.shift(a); assert.equal(T.sc.get(a.user.id).work.law, 1); assert.equal(T.sc.get(a.user.id).work.fashion, undefined);
});
test('sacked, busy at another work, and leaving', () => {
  const T = setup(), a = T.mk('Ada', ['medicine']), id = a.user.id; T.go(a, 'medicine'); T.busy[id] = 'You have worked in the hospital today.'; T.D.handle(a, { a: 'start' }); assert.match(T.last(a, 'err').m, /hospital/); T.busy[id] = ''; T.out.add(id + 'medicine'); T.D.handle(a, { a: 'start' }); assert.match(T.last(a, 'err').m, /sacked/); T.out.clear();
  T.D.handle(a, { a: 'start' }); T.wait(60e3); T.D.handle(a, { a: 'quit' }); T.wait(200e3); assert.equal(a.cash, 0); assert.equal(T.D.post(id), -1); T.D.handle(a, { a: 'join', k: 'medicine' }); assert.equal(T.last(a, 'dskme').m.ms, 60e3);
  const b = T.mk('Bola', ['medicine']); T.go(b, 'medicine'); assert.deepEqual(T.last(b, 'dskme').m.crew.map(q => q.n).sort(), ['Ada', 'Bola']);
});
