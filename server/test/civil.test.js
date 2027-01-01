// The civil service on its own: fake players, a fake clock, a fake die.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { createCivil, CIVIL, GOVS, TOPG, govDay, govLevel, keepHouse, seizedLife } from '../src/civil.js';
import { createIntegrity, INTEG } from '../src/integrity.js';
import * as P from '../../src/civil.js';
const DAY = 864e5, B = CIVIL.bill;
function setup() {
  const db = openDb(':memory:'); let t = Date.UTC(2027, 0, 4, 9), die = 1; const sent = [], online = new Map(), life = new Map(), papers = new Map(), paid = {};
  const ctx = { online, send: (C, o) => sent.push([C.user.name, o]), err: (C, w, m) => sent.push([C.user.name, { t: 'err', m }]), ok: (C, w, m) => sent.push([C.user.name, { t: 'ok', m }]), give: (C, n) => { C.cash += n; }, spend: (C, n) => { if (C.cash < n) return false; C.cash -= n; return true; },
    credit: (uid, n) => { const C = online.get(uid); if (C) C.cash += n; else paid[uid] = (paid[uid] || 0) + n; }, at: (C, r) => String(C.in || '').startsWith(r), certs: uid => papers.get(uid) || [], life: uid => life.get(uid), putLife: (uid, l) => life.set(uid, l), setLife: (C, l) => life.set(C.user.id, l), prop: C => C.prop || 0, integ: (uid, k) => I.add(uid, k), user: n => { for (const C of online.values()) if (C.user.name === n) return C.user; return null; } };
  const I = createIntegrity({ db, now: () => t, ctx }), G = createCivil({ db, now: () => t, rand: () => die, ctx });
  const mk = (name, h = 1, cert = true) => { const id = db.addUser({ name, salt: Buffer.alloc(16), hash: Buffer.alloc(32), now: t, cash: 0 }), C = { user: { id, name }, cash: 0, p: { has: true }, in: `Gov@${h},0` }; online.set(id, C); life.set(id, { home: 'tent', est: [], letOwn: [], cars: [] }); if (cert) papers.set(id, [{ id: 'law', n: 'Law' }]); return C; };
  const last = (n, k) => [...sent].reverse().find(([a, o]) => a === n && o.t === k)?.[1], n = (who, k) => sent.filter(([a, o]) => a === who && o.t === k).length;
  const shift = (C, ok = 1, of = 1) => { G.handle(C, { a: 'start' }); t += 60e3; G.handle(C, { a: 'end', ok, of }); };
  const work = (C, k) => { for (let i = 0; i < k; i++) { if (i && i % 4 === 0) t += DAY; shift(C); } t += DAY; };
  return { db, G, I, mk, last, n, shift, work, life, online, paid, adv: ms => { t += ms; }, die: v => { die = v; }, get t() { return t; } }; }

test('17 levels, from 150,000 to 50,000,000 in every place, and the places differ only a little', () => {
  assert.equal(CIVIL.posts.length, 17); assert.equal(GOVS.length, 5);
  for (let h = 0; h < 5; h++) { let was = 0; for (let p = 0; p <= TOPG; p++) { const d = govDay(p, h); assert.ok(d >= 150e3 && d <= 50e6 && d > was, `${h} ${p}`); was = d; } assert.equal(govDay(TOPG, h), 50e6); for (let p = 0; p < TOPG; p++) assert.ok(govDay(p, h) / govDay(p, 2) <= 1.14); }
  assert.equal(govDay(0, 2), 150e3);
});
test('the page has the same levels, pay and places as the server', () => {
  assert.deepEqual(P.POSTS, CIVIL.posts); assert.deepEqual(P.PLACES.map(q => [q.n, q.x]), GOVS); assert.deepEqual([P.PER_DAY, P.CERT, P.TOP, P.LOW, P.FROM, P.BACK], [CIVIL.perDay, CIVIL.cert, CIVIL.top, CIVIL.low1, B.from, B.pay]); for (let h = 0; h < 5; h++) for (let p = 0; p <= TOPG; p++) assert.equal(P.payOf(p, h), govDay(p, h));
  for (const q of P.PLACES) assert.equal(q.dep.flatMap(d => d[1]).length, 9); assert.equal(P.integWord(5), 'You no get integrity at all'); assert.equal(P.integWord(95), 'You have so much integrity');
});
test('the envelope: only a director on shift, once, and it costs integrity', () => {
  const T = setup(), a = T.mk('Ada'); T.G.handle(a, { a: 'join', h: 1 }); T.G.handle(a, { a: 'start' }); T.G.handle(a, { a: 'bribe' }); assert.equal(a.cash, 0); T.G.handle(a, { a: 'stop' }); T.G.handle(a, { a: 'cert', k: 'law' });
  const d = T.G.recOf(a.user.id); d.sh = 100; T.db.raw.prepare('UPDATE civil SET data=? WHERE uid=?').run(JSON.stringify(d), a.user.id); T.G.handle(a, { a: 'start' }); T.G.handle(a, { a: 'bribe' }); T.G.handle(a, { a: 'bribe' }); assert.equal(a.cash, 2e6); assert.equal(T.I.of(a.user.id), 46);
});
test('nobody passes Level 5 without a certificate; with it the levels come at once', () => {
  const T = setup(), a = T.mk('Ada', 1, false); T.G.handle(a, { a: 'start' }); assert.match(T.last('Ada', 'err').m, /Apply/);
  T.G.handle(a, { a: 'join', h: 1 }); T.work(a, 24); const m = T.last('Ada', 'govme').m; assert.equal(m.p, 4); assert.equal(m.stuck, 1); T.G.handle(a, { a: 'cert', k: 'law' }); assert.match(T.last('Ada', 'err').m, /do not have/);
  const b = T.mk('Bola', 1); T.G.handle(b, { a: 'join', h: 1 }); T.work(b, 24); assert.equal(T.last('Bola', 'govme').m.p, 4); T.G.handle(b, { a: 'cert', k: 'law' }); assert.equal(T.last('Bola', 'govcert').up, CIVIL.posts[6][0]); assert.equal(T.last('Bola', 'govme').m.p, 6);
});
test('four shifts a day, in your own place, never under 60%', () => {
  const T = setup(), a = T.mk('Ada', 2); T.G.handle(a, { a: 'join', h: 1 }); T.G.handle(a, { a: 'start' }); assert.match(T.last('Ada', 'err').m, /Go to the Ministry of Health/);
  a.in = 'Gov@1,1'; T.shift(a, 0, 5); assert.equal(a.cash, Math.round(govDay(0, 1) / 4 * .6 / 500) * 500); for (let i = 0; i < 3; i++) T.shift(a); T.G.handle(a, { a: 'start' }); assert.match(T.last('Ada', 'err').m, /four shifts/);
  T.adv(DAY); T.G.handle(a, { a: 'start' }); T.adv(5e3); const c = a.cash; T.G.handle(a, { a: 'end', ok: 1, of: 1 }); assert.ok(T.last('Ada', 'govwait').ms > 0); assert.equal(a.cash, c); T.adv(60e3); a.in = ''; T.G.handle(a, { a: 'end', ok: 1, of: 1 }); assert.equal(a.cash, c);
});
test('one Director General in a place; away for a week and the next one gets the seat', () => {
  const T = setup(), a = T.mk('Ada'), b = T.mk('Bola'); for (const C of [a, b]) { T.G.handle(C, { a: 'join', h: 1 }); T.G.handle(C, { a: 'cert', k: 'law' }); }
  const put = (C, sh) => { const d = T.G.recOf(C.user.id); d.sh = sh; d.t = T.t; T.db.raw.prepare('UPDATE civil SET data=? WHERE uid=?').run(JSON.stringify(d), C.user.id); }; put(a, 150); put(b, 160); T.adv(2e4); T.G.handle(a, { a: 'info' });
  assert.equal(T.G.post(b.user.id), TOPG); assert.equal(T.G.post(a.user.id), TOPG - 1); T.adv(3 * DAY); T.shift(a); assert.equal(T.G.post(a.user.id), TOPG - 1); T.adv(5 * DAY); T.shift(a); assert.equal(T.G.post(a.user.id), TOPG); assert.equal(T.G.post(b.user.id), TOPG - 1);
});
const at10 = (T, C) => { T.G.handle(C, { a: 'join', h: 1 }); T.G.handle(C, { a: 'cert', k: 'law' }); const d = T.G.recOf(C.user.id); d.sh = CIVIL.posts[9][1]; T.db.raw.prepare('UPDATE civil SET data=? WHERE uid=?').run(JSON.stringify(d), C.user.id); T.adv(2e4); };
test('the billion comes only from Level 10; returned: the highest pay for 30 days and integrity', () => {
  const T = setup(), a = T.mk('Ada'), b = T.mk('Bola'); T.die(0); T.G.handle(b, { a: 'join', h: 1 }); T.shift(b); assert.equal(T.n('Bola', 'govbill'), 0);
  at10(T, a); T.shift(a); assert.equal(T.last('Ada', 'govbill').n, 1e9); const c = a.cash; T.G.handle(a, { a: 'report' }); assert.equal(a.cash, c); assert.equal(T.I.of(a.user.id), INTEG.start + 30); assert.ok(T.last('Ada', 'govhero'));
  T.shift(a); assert.equal(a.cash - c, 50e6 / 4); assert.equal(T.n('Ada', 'govbill'), 1); T.adv(31 * DAY); T.G.handle(a, { a: 'info' }); assert.ok(T.last('Ada', 'govme').m.pay < 5e6); T.G.handle(a, { a: 'report' }); assert.equal(T.n('Ada', 'govhero'), 1);
});
test('the billion kept: the EFCC takes cash, cars and the other houses, the work is gone, and the house costs 10 million', () => {
  const T = setup(), a = T.mk('Ada'); T.die(0); at10(T, a); T.life.set(a.user.id, { home: 'room', est: ['A01', 'B02'], estAll: ['C'], estHome: 'B02', letOwn: ['zinc:1:2'], let: 'zinc:1:2', cars: [['v_gwagon', '#111111', 'G']], deco: { 'est:B02': [1] }, store: { a: [1] }, boxes: [1], own: ['rags', 'suit'], sv: 'x', vd: 90 }); a.prop = 9e8;
  T.shift(a); T.G.handle(a, { a: 'keep' }); assert.ok(a.cash >= 1e9); a.cash += 7e6; const c = a.cash; T.G.tick(); assert.equal(T.n('Ada', 'govefcc'), 0); T.adv(B.late + 1e3); T.G.tick(); assert.equal(T.n('Ada', 'govefcc'), 1);
  T.G.handle(a, { a: 'taken', w: 5e12 }); const m = T.last('Ada', 'govseized'), l = T.life.get(a.user.id); assert.equal(a.cash, c - 1e9); assert.deepEqual(l.est, ['B02']); assert.deepEqual([l.cars, l.estAll, l.letOwn, l.let, l.sv, l.vd], [[], [], [], '', 'o', 0]); assert.deepEqual(l.deco, { 'est:B02': [], B02: [] });   // (an empty list, or the house gets its first furniture again)
    assert.deepEqual(l.own, ['rags', 'suit']); assert.equal(m.homes, 2); assert.equal(m.jail, 600e3);
  assert.equal(T.G.post(a.user.id), -1); T.G.handle(a, { a: 'join', h: 1 }); assert.match(T.last('Ada', 'err').m, /does not want you/); assert.equal(T.I.of(a.user.id), 0);
  a.cash = 5e6; T.G.handle(a, { a: 'house' }); assert.match(T.last('Ada', 'err').m, /10,000,000/); a.cash = 12e6; T.G.handle(a, { a: 'house' }); assert.equal(a.cash, 2e6); T.adv(9 * DAY); T.G.tick(); assert.deepEqual(T.life.get(a.user.id).est, ['B02']); T.G.handle(a, { a: 'join', h: 1 }); assert.equal(T.G.post(a.user.id), 0);
});
test('not paid in seven days: the house is sold and half comes to the player, in the game or at home; a silent phone does not save anybody', () => {
  for (const home of [0, 1]) { const T = setup(), a = T.mk('Ada'), id = a.user.id; T.die(0); at10(T, a); T.life.set(id, { home: 'tent', est: ['A01'], estHome: 'A01', letOwn: [], cars: [] }); a.prop = 4e8; T.shift(a); T.G.handle(a, { a: 'keep' }); T.adv(B.late + 1e3); T.G.tick();
    if (home) T.G.handle(a, { a: 'taken', w: 3e8 }); else { T.adv(B.wait + 1e3); T.G.tick(); } assert.ok(T.last('Ada', 'govseized')); a.cash = 0; if (home) T.online.delete(id); T.adv(7 * DAY + 1e3); if (home) { T.G.tick(); T.G.before(id); assert.equal(T.paid[id], 1.5e8); T.online.set(id, a); T.G.hello(a); assert.equal(T.last('Ada', 'govsold').n, 1.5e8); } else { T.G.tick(); assert.equal(T.last('Ada', 'govsold').n, 0); }
    assert.deepEqual(T.life.get(id).est, []); assert.equal(T.life.get(id).estHome, ''); T.G.hello(a); assert.equal(T.n('Ada', 'govsold'), 1); }
});
test('integrity: good deeds count a few times a day, bad ones always, and only known words are believed', () => {
  const T = setup(), a = T.mk('Ada'), v = () => T.I.recOf(a.user.id).v; for (let i = 0; i < 9; i++) T.I.add(a.user.id, 'work'); assert.equal(v(), 52); T.adv(DAY); T.I.add(a.user.id, 'work'); assert.equal(v(), 52.5);
  T.I.handle(a, { a: 'did', k: 'rob' }); T.I.handle(a, { a: 'did', k: 'rob' }); assert.equal(v(), 48.5); T.I.handle(a, { a: 'did', k: 'back' }); T.I.handle(a, { a: 'did', k: 'toString' }); assert.equal(v(), 48.5); for (let i = 0; i < 20; i++) T.I.add(a.user.id, 'kid'); assert.equal(v(), 0);
  T.I.handle(a, { a: 'of', n: 'Ada' }); assert.deepEqual(T.last('Ada', 'igof'), { t: 'igof', n: 'Ada', v: 0 });
});
test('the house that stays: where they live, else the first they own', () => {
  assert.equal(keepHouse({ est: ['A01', 'B02'], estHome: 'B02' }), 'est:B02'); assert.equal(keepHouse({ est: [], letOwn: ['zinc:1:2'], let: 'zinc:1:2' }), 'let:zinc:1:2'); assert.equal(keepHouse({ flat: true }), 'flat'); assert.equal(keepHouse({ home: 'tent', est: [], letOwn: [] }), ''); assert.equal(govLevel({ sh: 999, ct: '' }), 4);
  assert.equal(seizedLife({ let: 'zinc:5:5', letOwn: [], cars: [] }, '', 0).let, 'zinc:5:5');   // (a rented room is the landlord's, not taken)
});
