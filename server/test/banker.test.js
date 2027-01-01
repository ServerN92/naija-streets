// The banker's career on its own: fake players, a fake clock (22 October 2026 is a Thursday).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { createBanker, CERT, BANKER, BRANCHES, missed, desksOf, floorOf } from '../src/banker.js';
import { CBN } from '../src/cbn.js';

function setup() {
  const db = openDb(':memory:'); let t = Date.UTC(2026, 9, 22, 9, 0, 0); const sent = [], online = new Map();
  const mk = name => { const id = db.addUser({ name, salt: Buffer.alloc(16), hash: Buffer.alloc(32), now: t, cash: 0 }); const C = { user: { id, name }, cash: 0, ws: { open: true }, at: true }; online.set(id, C); return C; };
  const ctx = { online, send: (C, o) => sent.push([C.user.name, o]), err: (C, w, m) => sent.push([C.user.name, { t: 'err', w, m }]), ok: (C, w, m) => sent.push([C.user.name, { t: 'ok', w, m }]), give: (C, n) => { C.cash += n; }, at: C => C.at };
  const bk = createBanker({ db, now: () => t, ctx }), last = (name, k) => [...sent].reverse().find(([n, o]) => n === name && o.t === k)?.[1], adv = ms => { t += ms; };
  const shift = C => { bk.handle(C, { a: 'start' }); adv(BANKER.shiftMs + 1000); bk.handle(C, { a: 'end' }); }, day = (C, n = 4) => { for (let i = 0; i < n; i++) shift(C); };
  const boss = (...B) => B.map(b => { const C = mk('Boss' + b); bk.handle(C, { a: 'join', b }); return C; });
  return { db, ctx, bk, mk, boss, last, adv, shift, day, me: n => last(n, 'bkrme').m };
}
test('twenty branches, fifteen posts, and the pay only ever goes up, all the way to the Governor', () => {
  assert.equal(BRANCHES.length, 20); assert.equal(new Set(BRANCHES).size, 20); assert.equal(BANKER.posts.length, 15); assert.equal(CBN.ranks.at(-1)[2], 5e9);
  const road = [...BANKER.posts, ...CBN.ranks]; for (let i = 1; i < road.length; i++) assert.ok(road[i][2] > road[i - 1][2], road[i][0]);
  for (const L of [BANKER.posts, CBN.ranks]) for (let i = 1; i < L.length; i++) assert.ok(L[i][1] > L[i - 1][1], L[i][0]); assert.ok(BANKER.out > BANKER.posts.at(-1)[1]);
});
test('join, sit, get paid, four shifts a day; only at the desk', () => {
  const T = setup(), a = T.mk('Ada'); T.bk.hello(a); assert.equal(T.me('Ada').on, 0); assert.deepEqual(T.me('Ada').free, BRANCHES.map((_, b) => desksOf(b)));
  T.bk.handle(a, { a: 'start' }); assert.match(T.last('Ada', 'err').m, /Join a bank/); T.boss(3); T.bk.handle(a, { a: 'join', b: 3 }); assert.equal(T.me('Ada').d, 2); assert.equal(T.me('Ada').free[3], 48); assert.match(T.last('Ada', 'ok').m, /an Office Assistant/);
  a.at = false; T.bk.handle(a, { a: 'start' }); assert.match(T.last('Ada', 'err').m, /your desk/); a.at = true;
  T.bk.handle(a, { a: 'start' }); T.adv(30e3); T.bk.handle(a, { a: 'end' }); assert.equal(a.cash, 0);
  T.day(a); assert.equal(a.cash, 400000); assert.equal(T.me('Ada').p, 1); assert.equal(T.last('Ada', 'bkrpaid').up, 'Customer Greeter'); T.bk.handle(a, { a: 'start' }); assert.equal(a.cash, 400000); assert.match(T.last('Ada', 'err').m, /tomorrow/);
  T.adv(864e5); T.day(a); assert.equal(a.cash, 900000);
});
test('missed work days cut the pay for one day; the weekend is free; leaving and coming back is not a missed day', () => {
  assert.equal(missed('2026-10-22', '2026-10-23'), 0); assert.equal(missed('2026-10-23', '2026-10-26'), 0, 'Friday to Monday'); assert.equal(missed('2026-10-22', '2026-10-26'), 1); assert.equal(missed('', '2026-10-26'), 0);
  const T = setup(), a = T.mk('Ada'); T.boss(0, 1); T.bk.handle(a, { a: 'join', b: 0 }); T.day(a); T.adv(4 * 864e5); T.bk.handle(a, { a: 'info' }); assert.equal(T.me('Ada').cut, .1, 'Friday missed'); let c = a.cash; T.day(a); assert.equal(a.cash - c, 450000);
  T.adv(864e5); c = a.cash; T.day(a); assert.equal(a.cash - c, 650000, 'full again'); T.adv(30 * 864e5); T.bk.handle(a, { a: 'info' }); assert.equal(T.me('Ada').cut, .5, 'half at most');
  T.bk.handle(a, { a: 'quit' }); assert.equal(T.me('Ada').on, 0); T.adv(5 * 864e5); T.bk.handle(a, { a: 'join', b: 1 }); assert.equal(T.me('Ada').cut, 0); assert.equal(T.bk.recOf(a.user.id).sh, 12, 'the shifts stay');
});
test('every desk of a branch; a full branch sends you on; when all are full two share; a desk nobody uses is free again', () => {
  const was = [BANKER.desks, BANKER.big]; assert.deepEqual([desksOf(0), desksOf(10), floorOf(15), floorOf(16), floorOf(50), floorOf(51), floorOf(100)], [50, 100, 0, 1, 1, 2, 3]); BANKER.desks = BANKER.big = 15;   // (small banks, to fill them quickly)
  const T = setup(), P = Array.from({ length: 16 }, (_, i) => T.mk('P' + i)); P.slice(0, 15).forEach(C => T.bk.handle(C, { a: 'join', b: 5 })); assert.deepEqual(P.slice(0, 15).map(C => T.bk.recOf(C.user.id).d), [...Array(15)].map((_, i) => i + 1));
  T.bk.handle(P[15], { a: 'join', b: 5 }); assert.match(T.last('P15', 'err').m, /taken/); T.bk.handle(P[15], { a: 'join', b: 6 }); assert.equal(T.me('P15').b, 6);
  T.bk.handle(P[2], { a: 'quit' }); T.bk.handle(P[15], { a: 'join', b: 5 }); assert.equal(T.me('P15').d, 3);
  T.adv(BANKER.hold + 1000); T.bk.handle(P[2], { a: 'join', b: 5 }); assert.equal(T.me('P2').d, 1, 'they stayed away two weeks'); T.shift(P[0]); assert.equal(T.me('P0').d, 2);
  const L = Array.from({ length: 300 }, (_, i) => T.mk('Q' + i)); L.forEach((C, i) => T.bk.handle(C, { a: 'join', b: i % 20 })); const x = T.mk('Last'); let b = 0; while (!T.last('Last', 'bkrme')?.m.on && b < 20) T.bk.handle(x, { a: 'join', b: b++ }); assert.equal(T.me('Last').on, 1); [BANKER.desks, BANKER.big] = was;
});
test('the first to join is the Branch Manager; workers climb to Assistant Manager; the office goes to the best worker', () => {
  const T = setup(), a = T.mk('Ada'), z = T.mk('Zed'), y = T.mk('Yemi'); T.bk.handle(a, { a: 'join', b: 2 }); assert.equal(T.me('Ada').p, 14); assert.equal(T.me('Ada').h, 1); assert.match(T.last('Ada', 'ok').m, /first one here/); assert.equal(T.me('Ada').mgr[2], 'Ada');
  T.bk.handle(z, { a: 'join', b: 2 }); T.bk.handle(y, { a: 'join', b: 2 }); assert.equal(T.me('Zed').p, 0); assert.equal(T.me('Zed').chief, 'Ada'); T.day(a); assert.equal(a.cash, 16e6); T.shift(z); assert.equal(a.cash, 16e6 + 2e5, 'the bonus for a worker who came'); T.shift(z); assert.equal(a.cash, 16e6 + 2e5, 'once a day'); assert.equal(T.me('Ada').came, 1); T.adv(864e5);
  for (let i = 0; i < 25; i++) { T.shift(a); T.day(z); T.adv(864e5); } assert.equal(T.me('Zed').p, 13, 'one manager in a branch'); assert.equal(T.me('Zed').chief, 'Ada'); assert.equal(T.bk.ready(z.user.id), true); assert.equal(T.bk.ready(a.user.id), false);
  T.bk.hired(a.user.id); T.bk.handle(z, { a: 'info' }); assert.equal(T.me('Zed').chief, 'Zed'); assert.equal(T.me('Zed').p, 14); assert.deepEqual(T.last('Zed', 'bkrboss'), { t: 'bkrboss', b: 2 }); T.bk.handle(a, { a: 'join', b: 2 }); assert.equal(T.me('Ada').h, 0, 'the seat is gone'); assert.equal(T.me('Ada').p, 6);
  T.ctx.cbn = u => u === z.user.id; T.bk.handle(z, { a: 'quit' }); T.bk.handle(z, { a: 'join', b: 2 }); assert.match(T.last('Zed', 'err').m, /Central Bank/); T.bk.handle(a, { a: 'info' }); assert.equal(T.me('Ada').h, 1);
});
test('a manager who stays away a week loses the office, but not when there is nobody else; moving gives it up', () => {
  const T = setup(), a = T.mk('Ada'), z = T.mk('Zed'); T.bk.handle(a, { a: 'join', b: 4 }); T.adv(8 * 864e5); T.bk.handle(a, { a: 'info' }); assert.equal(T.me('Ada').h, 1); T.bk.handle(z, { a: 'join', b: 4 }); assert.equal(T.me('Zed').h, 1); T.bk.handle(a, { a: 'info' }); assert.equal(T.me('Ada').h, 0);
  T.bk.handle(z, { a: 'join', b: 5 }); assert.equal(T.me('Zed').h, 1, 'first in the new one'); T.bk.handle(a, { a: 'info' }); assert.equal(T.me('Ada').h, 1); assert.deepEqual(T.me('Ada').mgr.slice(4, 6), ['Ada', 'Zed']);
});
test('only the manager invites; the player says yes or no; nobody is asked twice or against their will', () => {
  const T = setup(), a = T.mk('Ada'), z = T.mk('Zed'), y = T.mk('Yemi'), w = T.mk('Wale'); T.bk.handle(z, { a: 'invite', n: 'Yemi' }); assert.match(T.last('Zed', 'err').m, /Only the Branch Manager/); T.bk.handle(a, { a: 'join', b: 7 }); T.bk.handle(z, { a: 'join', b: 7 }); T.bk.handle(z, { a: 'find' }); assert.match(T.last('Zed', 'err').m, /Only/);
  T.ctx.refuses = (u, who) => u === w.user.id; T.bk.handle(a, { a: 'find' }); assert.deepEqual(T.last('Ada', 'bkrfind').l, [{ n: 'Yemi', f: 0, a: 0 }]); T.bk.handle(a, { a: 'invite', n: 'Wale' }); assert.match(T.last('Ada', 'err').m, /not taking/); T.bk.handle(a, { a: 'invite', n: 'Zed' }); assert.match(T.last('Ada', 'err').m, /already/);
  T.bk.handle(a, { a: 'invite', n: 'yemi' }); assert.deepEqual(T.last('Yemi', 'bkrinv'), { t: 'bkrinv', n: 'Ada', b: 7 }); assert.deepEqual(T.me('Yemi').inv, [{ n: 'Ada', b: 7 }]); T.bk.handle(a, { a: 'invite', n: 'Yemi' }); assert.match(T.last('Ada', 'err').m, /already today/);
  T.bk.handle(y, { a: 'no', b: 7 }); assert.deepEqual(T.me('Yemi').inv, []); T.bk.handle(a, { a: 'invite', n: 'Yemi' }); assert.match(T.last('Ada', 'err').m, /already today/); T.adv(864e5 + 1000); T.bk.handle(a, { a: 'invite', n: 'Yemi' }); assert.equal(T.me('Yemi').inv.length, 1); T.bk.handle(y, { a: 'join', b: 7 }); assert.equal(T.me('Yemi').p, 0); assert.equal(T.me('Yemi').chief, 'Ada');
});

test('from 26 shifts the pay is cut 30% until a school certificate is uploaded; uploading gives one post up, once', () => {
  const T = setup(), a = T.mk('Ada'), P = {}; T.boss(0); T.ctx.certs = uid => P[uid] || []; const id = a.user.id, set = sh => T.db.raw.prepare('UPDATE banker SET data=? WHERE uid=?').run(JSON.stringify({ ...T.bk.recOf(id), sh }), id);
  T.bk.handle(a, { a: 'cert', k: 'law' }); assert.match(T.last('Ada', 'err').m, /Finish school/); T.bk.handle(a, { a: 'join', b: 0 }); set(25); T.bk.handle(a, { a: 'info' }); assert.equal(T.me('Ada').hold, 0);
  T.day(a, 1); assert.equal(a.cash, 1.4e6 / 4, 'full up to 26'); assert.equal(T.me('Ada').hold, CERT.cut); let c = a.cash; T.day(a, 1); assert.equal(a.cash - c, 1.8e6 / 4 * .7); assert.equal(T.last('Ada', 'bkrpaid').hold, .3); assert.equal(T.bk.paper(id), false);
  T.bk.handle(a, { a: 'cert', k: 'fashion' }); assert.match(T.last('Ada', 'err').m, /do not have/); assert.equal(T.bk.recOf(id).ct, '');
  P[id] = [{ id: 'fashion', n: 'Fashion Design' }]; T.bk.handle(a, { a: 'info' }); assert.equal(T.me('Ada').hold, .3, 'having it is not enough'); T.bk.handle(a, { a: 'cert', k: 'fashion' });
  assert.equal(T.last('Ada', 'bkrcert').up, 'Account Officer'); assert.deepEqual([T.me('Ada').hold, T.me('Ada').ct, T.me('Ada').p, T.me('Ada').sh], [0, 'fashion', 7, 32]); c = a.cash; T.day(a, 1); assert.equal(a.cash - c, 2.3e6 / 4);
  T.bk.handle(a, { a: 'cert', k: 'fashion' }); assert.match(T.last('Ada', 'err').m, /already/); assert.equal(T.me('Ada').p, 7); T.bk.handle(a, { a: 'quit' }); T.bk.handle(a, { a: 'join', b: 0 }); assert.equal(T.me('Ada').ct, 'fashion');
});
test('the certificate at the Central Bank: staff are cut too, the Governor never', () => {
  const T = setup(), a = T.mk('Ada'); let r = 0; const filed = []; T.ctx.certs = () => [{ id: 'law' }]; T.ctx.rank = () => r; T.ctx.cbn = () => r >= 0; T.ctx.filed = C => filed.push(C.user.name);
  assert.equal(T.bk.held(a.user.id), .3); r = 7; assert.equal(T.bk.held(a.user.id), 0); r = 3; T.bk.handle(a, { a: 'cert', k: 'law' }); assert.equal(T.bk.held(a.user.id), 0); assert.equal(T.last('Ada', 'bkrcert').up, ''); assert.deepEqual(filed, ['Ada']);
});
// (the page is read here, so a push that changes both must carry src/bankjob.js and server/ together)
test('the page shows the same posts, pay and branches as the server', async () => {
  const P = await import('../../src/bankjob.js'); const { CBN } = await import('../src/cbn.js');
  assert.deepEqual(P.POSTS, BANKER.posts); assert.deepEqual(P.BRANCHES.map(b => b.name), BRANCHES); assert.ok(P.BRANCHES.every(b => b.brand));
  assert.deepEqual(P.CBN_POSTS, CBN.ranks.map(r => r.slice(0, 3))); assert.deepEqual([P.OUT, P.PER_DAY, P.HALL, P.UP, P.BONUS], [BANKER.out, BANKER.perDay, BANKER.hall, BANKER.up, BANKER.bonus]);
  assert.deepEqual(P.CERT, CERT); for (let b = 0; b < 20; b++) assert.equal(P.desksOf(b), desksOf(b)); for (let d = 1; d <= 100; d++) assert.equal(P.floorOf(d), floorOf(d));
});
