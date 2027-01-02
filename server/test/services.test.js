// Services on their own: fake players, a fake clock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { createServices, SV, SV_JOBS } from '../src/services.js';
import { lifeOk } from '../src/life.js';
function setup(db = openDb(':memory:')) {
  let t = Date.UTC(2026, 11, 27, 9); const sent = [], online = new Map(), book = new Set();
  const mk = (name, cash = 0) => { const id = db.addUser({ name, salt: Buffer.alloc(16), hash: Buffer.alloc(32), now: t, cash: 0 }); const C = { user: { id, name }, cash, p: { in: '', x: 1, z: 2 } }; online.set(id, C); return C; };
  const certs = {}, ctx = { edu: uid => 1 + .5 * (certs[uid] || 0), online, send: (C, o) => sent.push([C.user.name, o]), err: (C, w, m) => sent.push([C.user.name, { t: 'err', w, m }]), ok: (C, w, m) => sent.push([C.user.name, { t: 'ok', w, m }]),
    give: (C, n) => { C.cash += n; }, spend: (C, n) => { if (C.cash < n) return false; C.cash -= n; return true; }, credit: (uid, n) => { const C = online.get(uid); if (C) C.cash += n; else back.push([uid, n]); },
    user: n => { const u = db.user(n); return u ? { id: u.id, name: u.name } : null; }, house: (C, h) => (h && h.k ? { k: h.k, x: 0, z: 0, l: 'House', e: '' } : null), grant: (a, b) => book.add(a + ':' + b), ungrant: (a, b) => book.delete(a + ':' + b) };
  const back = []; const sv = createServices({ db, now: () => t, ctx }), last = (C, k) => [...sent].reverse().find(([n, o]) => n === C.user.name && o.t === k)?.[1];
  return { ctx, certs, sv, mk, last, online, book, back, db, adv: ms => { t += ms; } };
}
const doJob = (T, C, k, h) => { T.sv.handle(C, { a: 'take', k, h, em: 'Chief Obi' }); C.p.in = `${h}@Chief Obi`; for (let i = 0; i < SV_JOBS[k].n; i++) { T.adv(SV.spotMs); T.sv.handle(C, { a: 'sp' }); } };
test('a cleaning job pays once every spot is clean, only inside that house, not too fast', () => {
  const T = setup(), a = T.mk('Ada'), h = 'let:zinc:10:-20'; T.sv.handle(a, { a: 'take', k: 'room', h: 'est:A01' }); assert.equal(T.last(a, 'svjob'), undefined, 'the house must fit the job');
  T.sv.handle(a, { a: 'take', k: 'room', h, em: 'Chief Obi' }); T.adv(5000); T.sv.handle(a, { a: 'sp' }); assert.equal(T.last(a, 'svleft'), undefined, 'not inside the house');
  a.p.in = h + '@Chief Obi'; T.sv.handle(a, { a: 'sp' }); T.sv.handle(a, { a: 'sp' }); assert.equal(T.last(a, 'svleft').left, 3, 'two at once counts one');
  for (let i = 0; i < 3; i++) { T.adv(SV.spotMs); T.sv.handle(a, { a: 'sp' }); } assert.equal(a.cash, 50000); assert.equal(T.last(a, 'svpaid').n, 1); T.adv(5000); T.sv.handle(a, { a: 'sp' }); assert.equal(a.cash, 50000);
});
test('rich houses open with experience, and each day has an end', () => {
  const T = setup(), a = T.mk('Bayo'); T.sv.handle(a, { a: 'take', k: 'oga', h: 'est:A01' }); assert.match(T.last(a, 'err').m, /20 more jobs/); T.sv.handle(a, { a: 'take', k: '__proto__', h: 'est:A01' });
  const day = (k, h, n = 1) => { for (let i = 0; i < n; i++) { T.adv(864e5); doJob(T, a, k, h); doJob(T, a, k, h); } };
  for (let i = 0; i < 2; i++) doJob(T, a, 'room', 'let:wood:1:1'); assert.equal(a.cash, 2 * 50000); doJob(T, a, 'room', 'let:wood:1:1'); assert.equal(a.cash, 2 * 50000, 'two a day, no more'); assert.match(T.last(a, 'err').m, /tomorrow/);
  day('room', 'let:wood:1:1', 4); assert.equal(T.last(a, 'svpaid').up, 'est'); a.cash = 0; day('est', 'est:B02'); doJob(T, a, 'est', 'est:B02'); assert.equal(a.cash, 10000000, 'two a day'); T.sv.handle(a, { a: 'drop' });
  day('room', 'let:wood:1:1', 4); assert.equal(T.last(a, 'svpaid').up, 'oga'); a.cash = 0; T.adv(864e5); doJob(T, a, 'oga', 'est:A01'); assert.equal(a.cash, 20000000);
  T.sv.handle(a, { a: 'take', k: 'room', h: 'let:wood:1:1' }); T.adv(SV.takeMs + 1); T.sv.tick(); assert.equal(T.last(a, 'svme').job, null);
});
test('a player hires a player to clean: held, cleaned spot by spot, paid', () => {
  const T = setup(), e = T.mk('Emeka', 1000000), w = T.mk('Wura'), h = { k: 'flat' }; T.sv.handle(w, { a: 'on', k: 'clean', p: 500 }); assert.match(T.last(w, 'err').m, /price/); T.sv.handle(w, { a: 'on', k: 'clean', p: 400000 });
  T.sv.handle(e, { a: 'me' }); assert.deepEqual(T.last(e, 'svme').list, [{ n: 'Wura', k: 'clean', p: 400000, w: 0, g: 0, c: '' }]);
  T.sv.handle(e, { a: 'hire', u: 'Wura', k: 'clean', p: 400000, h }); assert.match(T.last(e, 'err').m, /Enter the house/); e.p.in = 'flat@Emeka'; T.sv.handle(e, { a: 'hire', u: 'Wura', k: 'clean', p: 10, h }); assert.match(T.last(e, 'err').m, /price/);
  T.sv.handle(e, { a: 'hire', u: 'Wura', k: 'clean', p: 400000, h }); const id = T.last(w, 'svask').id; assert.equal(e.cash, 1000000); T.sv.handle(w, { a: 'yes', id }); assert.equal(e.cash, 600000); assert.equal(T.book.size, 1);
  T.sv.handle(e, { a: 'spots', l: [[1, 2, 0], [3, 4, 2], ['x', 1, 0]] }); assert.equal(T.last(w, 'svspots').l.length, 2); T.adv(2000); T.sv.handle(w, { a: 'did', i: 0 }); assert.equal(T.last(e, 'svdid'), undefined, 'not in the room');
  w.p.in = 'flat@Emeka'; T.sv.handle(w, { a: 'did', i: 0 }); T.sv.handle(e, { a: 'stop' }); assert.match(T.last(e, 'err').m, /started/); T.adv(2000); T.sv.handle(w, { a: 'did', i: 0 }); T.sv.handle(w, { a: 'did', i: 1 }); assert.equal(w.cash, 400000); assert.equal(e.cash, 600000); assert.equal(T.book.size, 0); assert.equal(T.sv.deals(), 0);
});
test('other work: finished, then paid by hand or by itself; called off gives the money back', () => {
  const T = setup(), e = T.mk('Efe', 1000000), w = T.mk('Zain'); T.sv.handle(w, { a: 'on', k: 'driver', p: 300000 }); const hire = () => { T.sv.handle(e, { a: 'hire', u: 'zain', k: 'driver', p: 300000 }); T.sv.handle(w, { a: 'yes', id: T.last(w, 'svask').id }); };
  hire(); T.sv.handle(e, { a: 'stop' }); assert.equal(e.cash, 1000000); hire(); T.sv.handle(w, { a: 'fin' }); T.sv.handle(e, { a: 'stop' }); assert.equal(e.cash, 700000); T.sv.handle(e, { a: 'pay' }); T.sv.handle(e, { a: 'pay' }); assert.equal(w.cash, 300000);
  hire(); T.sv.handle(w, { a: 'fin' }); T.adv(SV.okMs + 1); T.sv.tick(); assert.equal(w.cash, 600000); hire(); T.adv(SV.dealMs + 1); T.sv.tick(); assert.equal(e.cash, 400000);
  T.sv.handle(e, { a: 'hire', u: 'Zain', k: 'driver', p: 300000 }); T.adv(SV.askMs + 1); T.sv.tick(); assert.equal(e.cash, 400000); assert.equal(T.sv.deals(), 0); T.sv.handle(e, { a: 'hire', u: 'Efe', k: 'driver', p: 300000 }); assert.match(T.last(e, 'err').m, /offline/);
});
test('a restart gives held money back', () => {
  const T = setup(), e = T.mk('Ife', 500000), w = T.mk('Yemi'); T.sv.handle(w, { a: 'on', k: 'cook', p: 200000 }); T.sv.handle(e, { a: 'hire', u: 'Yemi', k: 'cook', p: 200000 }); T.sv.handle(w, { a: 'yes', id: T.last(w, 'svask').id }); assert.equal(e.cash, 300000);
  const back = []; createServices({ db: T.db, ctx: { online: new Map(), credit: (u, n) => back.push([u, n]) } }); assert.deepEqual(back, [[e.user.id, 200000]]); back.length = 0; createServices({ db: T.db, ctx: { online: new Map(), credit: (u, n) => back.push([u, n]) } }); assert.deepEqual(back, []);
});
test('the times your floors were cleaned are kept, anything else is dropped', () => {
  const s = Math.floor(Date.now() / 1000); assert.deepEqual(lifeOk({ hc: { flat: s, 'est:A07:f3': 5, 'let:zinc:1:-2': 9, 'est:A07:f9': 4, face: s + 9999, bad: 1, 'est:A08': '4' } }).hc, { flat: s, 'est:A07:f3': 5, 'let:zinc:1:-2': 9 }); assert.deepEqual(lifeOk({}).hc, {});
});
test('graduates earn more, and an old cheap price is lifted to the lowest one allowed', () => {
  const T = setup(), a = T.mk('Ngozi'), b = T.mk('Uche'); T.certs[a.user.id] = 2; T.sv.handle(a, { a: 'me' }); assert.equal(T.last(a, 'svme').jobs[0].pay, 100000); doJob(T, a, 'room', 'let:wood:1:1'); assert.equal(a.cash, 100000); assert.equal(T.last(a, 'svpaid').pay, 100000);
  T.db.raw.prepare('INSERT INTO svc(uid,data) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET data=excluded.data').run(a.user.id, JSON.stringify({ on: 1, k: 'clean', p: 1000 })); a.svc = null; T.sv.handle(b, { a: 'me' }); assert.deepEqual(T.last(b, 'svme').list, [{ n: 'Ngozi', k: 'clean', p: SV.min, w: 0, g: 1, c: '' }]);
});
test('the ranks of the cleaners follow the finished jobs, and a sacked cleaner goes one step down', () => {
  const T = setup(), a = T.mk('Ngozi'), h = 'let:zinc:10:-20'; assert.equal(T.sv.rank(a.user.id), 0); for (let i = 0; i < 6; i++) { doJob(T, a, 'room', h); T.adv(432e5); } assert.equal(T.sv.rank(a.user.id), 2);
  T.sv.demote(a.user.id, 1); assert.equal(T.sv.rank(a.user.id), 1); assert.equal(T.last(a, 'svme').n, 2);
});
test('a food seller sets a price, works one shift at the joint of the player who hires, and is paid when it was a good shift', () => {
  const T = setup(), a = T.mk('Ada', 1e6), b = T.mk('Bola'); b.p.look = { c: 'p_kemi' }; T.sv.handle(b, { a: 'on', k: 'sell', p: 300000 }); T.sv.handle(a, { a: 'me' }); assert.deepEqual([T.last(a, 'svme').list[0].c, T.last(a, 'svme').list[0].p], ['p_kemi', 300000], 'with the picture and the price');
  T.sv.handle(a, { a: 'hire', u: 'Bola', k: 'sell', p: 300000, b: 'mama_1' }); assert.match(T.last(a, 'err').m, /your own food joint/); T.ctx.joint = (uid, id) => uid === a.user.id && id === 'mama_1' ? { id, n: "Ada's Kitchen" } : null; T.sv.handle(a, { a: 'hire', u: 'Bola', k: 'sell', p: 300000, b: 'mama_1' }); const q = T.last(b, 'svask'); assert.match(q.l, /Ada's Kitchen/); assert.equal(T.sv.job(b.user.id), null);
  T.sv.handle(b, { a: 'yes', id: q.id }); assert.equal(a.cash, 700000); assert.equal(T.last(b, 'svgo').b, 'mama_1'); assert.deepEqual(T.sv.job(b.user.id), { b: 'mama_1', e: a.user.id }); T.sv.handle(b, { a: 'fin' }); assert.equal(T.sv.job(b.user.id).b, 'mama_1', 'only the shift finishes it');
  T.sv.jobOn(b.user.id); T.sv.handle(a, { a: 'stop' }); assert.match(T.last(a, 'err').m, /serving/); T.sv.jobDone(b.user.id, 'mama_1', false); assert.equal(b.cash, 0); T.sv.jobDone(b.user.id, 'buka_1', true); assert.equal(b.cash, 0); T.sv.jobDone(b.user.id, 'mama_1', true); assert.equal(b.cash, 300000); assert.equal(T.sv.job(b.user.id), null); T.sv.jobDone(b.user.id, 'mama_1', true); assert.equal(b.cash, 300000);
});
