// The police online on their own: fake players, the real player fights, a fake clock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { createLaw, LAW } from '../src/law.js';
import { createPvp, PVP } from '../src/pvp.js';

function setup() {
  const db = openDb(':memory:'); let t = Date.UTC(2026, 9, 17, 12, 0, 0), pid = 1;
  const sent = [], online = new Map(), badges = new Map();
  const mk = (name, cash, x = 0, z = 0, r = 0) => {
    const id = db.addUser({ name, salt: Buffer.alloc(16), hash: Buffer.alloc(32), now: t, cash });
    const C = { user: { id, name }, cash, ws: { open: true }, p: { id: pid++, name, has: true, h: 0, v: '', x, y: 0, z, r, lv: 0, ver: 0 } }; online.set(id, C); return C;
  };
  const ctx = { online, send: (C, o) => sent.push([C.user.name, o]), err: (C, w, m) => sent.push([C.user.name, { t: 'err', w, m }]), ok: (C, w, m) => sent.push([C.user.name, { t: 'ok', w, m }]),
    give: (C, n) => { C.cash += n; }, spend: (C, n) => { if (C.cash < n) return false; C.cash -= n; return true; }, badge: uid => { const C = online.get(uid); badges.set(uid, C.law && C.law.duty ? 'p' : ''); } };
  const law = createLaw({ db, now: () => t, ctx });
  const pvp = createPvp({ now: () => t, rand: () => .5, ctx: { ...ctx, onKo: (A, D) => law.ko(A, D), onHit: (A, D) => law.hit(A, D), noRob: A => law.noRob(A) } });
  const last = (name, k) => [...sent].reverse().find(([n, o]) => n === name && (!k || o.t === k))?.[1];
  const beat = (A, D, k = 'heavy') => { for (let i = 0; i < 14 && !last(D.user.name, 'pko'); i++) { t += 400; pvp.hit(A, { i: D.p.id, k }); } };
  return { db, law, pvp, mk, sent, last, badges, beat, adv: ms => { t += ms; }, now: () => t };
}

test('a robber gets a star for a knock-out, a police officer on duty knocks him down and arrests him, and is paid', () => {
  const T = setup(), ola = T.mk('Ola', 300000, 0, 0, 0), bisi = T.mk('Bisi', 200000, 0, 1.2, Math.PI), cop = T.mk('Officer_K', 0, 0, -1.2, 0);
  for (const C of [ola, bisi, cop]) { T.law.hello(C); T.pvp.hello(C); }
  T.adv(PVP.fresh + 1000);
  // the cop joins and goes on duty
  T.law.handle(cop, { a: 'duty', on: true }); assert.match(T.last('Officer_K', 'err').m, /Join the force/);
  T.law.handle(cop, { a: 'join' }); T.law.handle(cop, { a: 'duty', on: true }); assert.equal(T.badges.get(cop.user.id), 'p'); assert.equal(T.last('Officer_K', 'lawme').m.rank, 'Constable');
  // Bisi knocks out Ola: one star, and everybody sees it
  T.beat(bisi, ola); assert.equal(T.law.stars(bisi), 1); assert.equal(bisi.p.ws, 1);
  T.law.tick(); const W = T.last('Officer_K', 'wanted').l; assert.deepEqual(W.map(w => [w[1], w[2]]), [['Bisi', 1]]);
  // the cop cannot arrest her standing; knocks her down (no pocket money taken) and arrests her
  T.law.handle(cop, { a: 'arrest', i: bisi.p.id }); assert.match(T.last('Officer_K', 'err').m, /Knock Bisi down/);
  cop.p.r = 0; bisi.p.z = 0; bisi.p.x = 0; cop.p.z = -1.1; const b0 = bisi.cash;
  T.beat(cop, bisi, 'kick'); assert.equal(T.last('Bisi', 'pko').took, 0); assert.equal(bisi.cash, b0);
  assert.ok(T.last('Officer_K', 'lawcuff')); assert.equal(T.law.stars(cop), 0, 'no stars for the police doing their job');
  T.law.handle(cop, { a: 'arrest', i: bisi.p.id });
  assert.equal(T.last('Bisi', 'arrested').by, 'Officer_K'); assert.equal(T.law.stars(bisi), 0); assert.equal(bisi.p.ws, 0);
  const ok = T.last('Officer_K', 'arrestok'); assert.equal(ok.reward, LAW.reward.srv); assert.equal(cop.cash, LAW.reward.srv);
  // arresting her again soon pays nothing
  T.law.handle(bisi, { a: 'stars', n: 2 }); T.law.handle(bisi, { a: 'surrender' }); T.law.handle(cop, { a: 'arrest', i: bisi.p.id }); assert.equal(T.last('Officer_K', 'arrestok').reward, 0);
});

test('stars wear off, street stars count, a bad cop is suspended and wanted, wanted people cannot join or go on duty', () => {
  const T = setup(), a = T.mk('Ade', 0, 0, 0, 0), b = T.mk('Bayo', 0, 0, 1.2, Math.PI);
  for (const C of [a, b]) { T.law.hello(C); T.pvp.hello(C); }
  T.adv(PVP.fresh + 1);
  T.law.handle(b, { a: 'stars', n: 3 }); assert.equal(T.law.stars(b), 3);
  T.law.handle(b, { a: 'join' }); assert.match(T.last('Bayo', 'err').m, /wanted/);
  T.law.handle(b, { a: 'stars', n: 0 });
  T.law.handle(a, { a: 'join' }); T.law.handle(a, { a: 'duty', on: true });
  T.beat(a, b); assert.match(T.last('Ade', 'note').m, /suspended/); assert.equal(T.law.stars(a), LAW.badCopStars); assert.equal(T.badges.get(a.user.id), '');
  T.law.handle(a, { a: 'stars', n: 0 }); T.adv(LAW.decay * 2 + 1000); assert.equal(T.law.stars(a), 0, 'the stars wore off');
  T.law.handle(a, { a: 'duty', on: true }); assert.match(T.last('Ade', 'err').m, /suspended/);
  // hitting a police officer on duty is a crime
  T.adv(LAW.ban + 1000); T.law.handle(a, { a: 'duty', on: true }); assert.equal(T.badges.get(a.user.id), 'p');
  T.adv(PVP.guard); T.pvp.hit(b, { i: a.p.id, k: 'jab' }); assert.equal(T.law.stars(b), 1);
});

test('a wanted player settles an officer: the money goes, the stars go; a refused offer changes nothing', () => {
  const T = setup(), w = T.mk('Wale', 300000, 0, 0, 0), k = T.mk('Officer_B', 0, 0, 3, Math.PI);
  for (const C of [w, k]) { T.law.hello(C); T.pvp.hello(C); }
  T.law.handle(k, { a: 'join' }); T.law.handle(k, { a: 'duty', on: true });
  T.law.handle(w, { a: 'settle', i: k.p.id, n: 50000 }); assert.match(T.last('Wale', 'err').m, /not wanted/);
  T.law.handle(w, { a: 'stars', n: 2 });
  T.law.handle(w, { a: 'settle', i: k.p.id, n: 5000 }); assert.match(T.last('Wale', 'err').m, /Settle with/);
  T.law.handle(w, { a: 'settle', i: k.p.id, n: 60000 }); assert.equal(T.last('Officer_B', 'settleask').amt, 60000);
  T.law.handle(k, { a: 'settleno', i: w.p.id }); assert.equal(T.last('Wale', 'settled').no, 1); assert.equal(T.law.stars(w), 2); assert.equal(w.cash, 300000);
  T.law.handle(w, { a: 'settle', i: k.p.id, n: 60000 });
  const rnd = Math.random; Math.random = () => .5;   // the X-Squad was not watching
  T.law.handle(k, { a: 'settleok', i: w.p.id }); Math.random = rnd;
  assert.equal(w.cash, 240000); assert.equal(k.cash, 60000); assert.equal(T.law.stars(w), 0); assert.equal(T.last('Wale', 'settled').amt, 60000);
  // caught by the X-Squad: the officer loses the money and his duty
  T.law.handle(w, { a: 'stars', n: 1 }); T.law.handle(w, { a: 'settle', i: k.p.id, n: 30000 });
  Math.random = () => .01; T.law.handle(k, { a: 'settleok', i: w.p.id }); Math.random = rnd;
  assert.equal(k.cash, 60000); assert.equal(w.cash, 210000); assert.match(T.last('Officer_B', 'note').m, /X-Squad/); assert.equal(T.badges.get(k.user.id), '');
  // an old offer is gone
  T.law.handle(k, { a: 'join' }); T.adv(LAW.settle.ban + 1); T.law.handle(k, { a: 'duty', on: true });
  T.law.handle(w, { a: 'stars', n: 1 }); T.law.handle(w, { a: 'settle', i: k.p.id, n: 30000 }); T.adv(LAW.settle.wait + 1);
  T.law.handle(k, { a: 'settleok', i: w.p.id }); assert.match(T.last('Officer_B', 'err').m, /gone/);
});

test('an officer whose line drops comes back on duty for a few minutes, never when off duty, wanted or suspended', () => {
  const T = setup(), k = T.mk('Officer_D', 0); T.law.hello(k); T.law.handle(k, { a: 'join' }); T.law.handle(k, { a: 'duty', on: true }); T.law.tick();
  T.adv(60e3); T.law.hello(k); assert.equal(T.law.onDuty(k), true); assert.equal(T.last('Officer_D', 'lawme').m.duty, true); assert.equal(T.badges.get(k.user.id), 'p');
  T.adv(LAW.back + 1); T.law.hello(k); assert.equal(T.law.onDuty(k), false);   // too long away
  T.law.handle(k, { a: 'duty', on: true }); T.law.tick(); T.law.handle(k, { a: 'duty', on: false }); T.law.tick(); T.law.hello(k); assert.equal(T.law.onDuty(k), false);
  T.law.handle(k, { a: 'duty', on: true }); T.law.tick(); T.law.admin(k.user.id, { banHours: 1 }); T.law.hello(k); assert.equal(T.law.onDuty(k), false);
});

test('the officer near a wanted player who puts up their hands is told, and can arrest at once', () => {
  const T = setup(), w = T.mk('Wanted_W', 0, 0, 0), k = T.mk('Officer_E', 0, 0, 1.5), far = T.mk('Officer_F', 0, 400, 0);
  for (const C of [w, k, far]) T.law.hello(C); for (const C of [k, far]) { T.law.handle(C, { a: 'join' }); T.law.handle(C, { a: 'duty', on: true }); }
  T.law.handle(w, { a: 'stars', n: 2 }); T.law.handle(w, { a: 'surrender' });
  assert.equal(T.last('Officer_E', 'lawcuff').up, 1); assert.equal(T.last('Officer_E', 'lawcuff').i, w.p.id); assert.equal(T.last('Officer_F', 'lawcuff'), undefined);
  T.law.handle(k, { a: 'arrest', i: w.p.id }); assert.ok(T.last('Officer_E', 'arrestok')); assert.equal(T.law.stars(w), 0);
});
