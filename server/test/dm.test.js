// Private chat: say hi, accept, write, quiet, block, report, and grown-ups kept apart from under-18s.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { createDm, DM, HI } from '../src/dm.js';
import { createFriends } from '../src/friends.js';
import { cleanChat } from '../src/auth.js';
function setup(ages = {}) {
  const db = openDb(':memory:'); let t = Date.UTC(2026, 11, 30, 9); const online = new Map(), P = {}, age = {};
  const base = { online, send: (C, o) => C.got.push(JSON.parse(JSON.stringify(o))), err: (C, w, m) => C.got.push({ t: 'err', w, m }), ok: (C, w, m) => C.got.push({ t: 'ok', w, m }) };
  ['Ada', 'Bola', 'Chidi', 'Dan'].forEach((n, i) => { const id = db.addUser({ name: n, salt: Buffer.alloc(16), hash: Buffer.alloc(32), now: t, cash: 0 }); age[id] = ages[n] ?? 2; const C = { user: { id, name: n }, p: { id: 100 + i, has: true, x: i * 10, z: 0, in: '' }, seen: new Map(), got: [] }; online.set(id, C); P[n] = C; });
  const F = createFriends({ db, now: () => t, ctx: { ...base, refuses: (a, b) => M.refuses(a, b) } });
  const M = createDm({ db, now: () => t, ctx: { ...base, clean: cleanChat, friends: F.is, unfriend: F.cut, age: u => age[u], setDob: (u, d) => { if (d !== '2000-01-01') return false; age[u] = 2; return true; } } });
  const last = (n, k) => [...P[n].got].reverse().find(o => o.t === k), do_ = (n, a, to, o = {}) => { P[n].dmSay = P[n].hiLim = { take: () => true }; M.handle(P[n], { a, n: to, ...o }); };
  const near = n => { do_(n, 'near'); return last(n, 'dmnear'); }, clear = () => { for (const n in P) P[n].got.length = 0; };
  const meet = (a, b) => { do_(a, 'hi', b); do_(b, 'yes', a); }, pals = (a, b) => { F.handle(P[a], { a: 'add', u: b }); F.handle(P[b], { a: 'acc', u: a }); };
  return { db, M, F, P, online, last, do_, near, clear, meet, pals, id: n => P[n].user.id, skip: ms => { t += ms; } };
}
const NOT = /not taking messages now/;
test('people near: closest first, only within reach, and the same room', () => {
  const T = setup(); T.P.Dan.p.x = 90; let L = T.near('Ada'); assert.deepEqual(L.l.map(x => [x.n, x.d]), [['Bola', 10], ['Chidi', 20]]); assert.equal(L.off, 0);
  T.P.Bola.p.in = 'Club_1@1,2'; assert.deepEqual(T.near('Ada').l.map(x => x.n), ['Chidi']); T.P.Ada.p.in = 'Club_1@1,2'; assert.equal(T.near('Ada').l.length, 0, 'in a building: only who is drawn there with you'); T.P.Bola.seen.set(100, {}); assert.deepEqual(T.near('Ada').l.map(x => x.n), ['Bola']);
  T.do_('Ada', 'hi', 'Chidi'); assert.match(T.last('Ada', 'err').m, /too far/); assert.equal(T.last('Chidi', 'dmhi'), undefined);
});
test('hi, yes, and then they write; a stranger cannot send their own words', () => {
  const T = setup(); T.do_('Ada', 'say', 'Bola', { m: 'hello' }); assert.match(T.last('Ada', 'err').m, /Say hi/); assert.equal(T.P.Bola.got.length, 0);
  T.do_('Ada', 'hi', 'Bola', { g: 2, m: 'my own bad words' }); assert.deepEqual(T.last('Bola', 'dmhi'), { t: 'dmhi', n: 'Ada', i: 100, m: HI[2], d: 10 }); assert.equal(T.near('Ada').l[0].w, 1);
  T.do_('Ada', 'say', 'Bola', { m: 'x' }); assert.equal(T.last('Bola', 'dmsay'), undefined); T.do_('Bola', 'yes', 'Ada'); assert.ok(T.last('Ada', 'dmyes')); assert.deepEqual(T.last('Bola', 'dmlog').l.map(x => x.slice(0, 2)), [[0, HI[2]]]);
  T.do_('Bola', 'say', 'Ada', { m: 'I dey o www.scam.com' }); assert.equal(T.last('Ada', 'dmsay').m, 'I dey o ***'); assert.equal(T.last('Bola', 'dmsay').me, 1);
  T.do_('Ada', 'list'); assert.equal(T.last('Ada', 'dm').l[0].un, 1); T.do_('Ada', 'open', 'Bola'); T.do_('Ada', 'list'); assert.equal(T.last('Ada', 'dm').l[0].un, 0);
  T.P.Bola.p.x = 5000; T.do_('Ada', 'say', 'Bola', { m: 'far' }); assert.equal(T.last('Bola', 'dmsay').m, 'far', 'after the yes: from anywhere'); T.online.delete(T.id('Bola')); T.do_('Ada', 'say', 'Bola', { m: 'later' }); T.online.set(T.id('Bola'), T.P.Bola); T.do_('Bola', 'list'); assert.equal(T.last('Bola', 'dm').l[0].m, 'later');
  T.do_('Chidi', 'list'); assert.deepEqual(T.last('Chidi', 'dm').l, [], 'nobody else sees it');
});
test('not now: half an hour; an old hi is over; two who greet each other are in', () => {
  const T = setup(); T.do_('Bola', 'yes', 'Ada'); assert.match(T.last('Bola', 'err').m, /old/); T.do_('Ada', 'hi', 'Bola'); T.do_('Bola', 'no', 'Ada'); T.clear(); T.do_('Ada', 'hi', 'Bola'); assert.match(T.last('Ada', 'err').m, NOT); assert.equal(T.last('Bola', 'dmhi'), undefined);
  T.skip(DM.noMs + 1); T.do_('Ada', 'hi', 'Bola'); assert.ok(T.last('Bola', 'dmhi')); T.skip(DM.hiMs + 1); T.do_('Bola', 'yes', 'Ada'); assert.match(T.last('Bola', 'err').m, /old/);
  T.do_('Ada', 'hi', 'Bola'); T.do_('Bola', 'no', 'Ada'); T.do_('Bola', 'hi', 'Ada'); T.do_('Ada', 'yes', 'Bola'); T.do_('Ada', 'say', 'Bola', { m: 'ok' }); assert.equal(T.last('Bola', 'dmsay').m, 'ok', 'they came back themselves');
  T.do_('Chidi', 'hi', 'Dan'); T.do_('Dan', 'hi', 'Chidi'); assert.ok(T.last('Chidi', 'dmyes'));
});
test('friends only and quiet: who gets through', () => {
  const T = setup(); T.pals('Ada', 'Bola'); T.do_('Ada', 'who', '', { w: 1 }); T.do_('Chidi', 'hi', 'Ada'); assert.match(T.last('Chidi', 'err').m, NOT); T.do_('Bola', 'say', 'Ada', { m: 'friend' }); assert.equal(T.last('Ada', 'dmsay').m, 'friend');
  assert.deepEqual([T.near('Chidi').l.map(x => x.n), T.last('Chidi', 'dmnear').off], [['Bola', 'Dan'], 1]); T.do_('Ada', 'hi', 'Chidi'); assert.match(T.last('Ada', 'err').m, /friends only/); assert.equal(T.M.deaf(T.id('Ada'), T.id('Chidi')), false);
  T.do_('Ada', 'who', '', { w: 2 }); T.clear(); T.do_('Bola', 'say', 'Ada', { m: 'still?' }); assert.match(T.last('Bola', 'err').m, NOT); assert.equal(T.P.Ada.got.length, 0); assert.equal(T.M.deaf(T.id('Ada'), T.id('Bola')), true);
  T.F.handle(T.P.Chidi, { a: 'add', u: 'Ada' }); assert.match(T.last('Chidi', 'err').m, /not taking requests/); assert.equal(T.P.Ada.got.length, 0, 'quiet: no friend request either'); T.do_('Ada', 'say', 'Bola', { m: 'x' }); assert.match(T.last('Ada', 'err').m, /on quiet/);
  T.M.bye(T.id('Ada')); assert.equal(T.M.quiet(T.id('Ada')), true, 'kept'); T.do_('Ada', 'who', '', { w: 7 }); assert.equal(T.M.quiet(T.id('Ada')), true); T.do_('Ada', 'who', '', { w: 0 }); assert.equal(T.M.quiet(T.id('Ada')), false);
});
test('a block is for good, ends the friendship, and is not told', () => {
  const T = setup(); T.pals('Ada', 'Bola'); T.do_('Bola', 'say', 'Ada', { m: 'bad thing' }); T.do_('Ada', 'block', 'Bola'); assert.equal(T.F.is(T.id('Ada'), T.id('Bola')), false); assert.deepEqual(T.last('Ada', 'dm').blk, ['Bola']); assert.deepEqual(T.last('Ada', 'dm').l, []);
  assert.ok(!T.P.Bola.got.some(o => /block/i.test(JSON.stringify(o)))); T.skip(864e5 * 9); T.M.prune(); T.clear(); T.do_('Bola', 'say', 'Ada', { m: 'x' }); T.do_('Bola', 'hi', 'Ada'); assert.match(T.last('Bola', 'err').m, NOT); T.F.handle(T.P.Bola, { a: 'add', u: 'Ada' }); assert.match(T.last('Bola', 'err').m, /not taking/); assert.equal(T.P.Ada.got.length, 0);
  assert.ok(T.M.deaf(T.id('Ada'), T.id('Bola'))); assert.ok(!T.near('Ada').l.some(x => x.n === 'Bola')); assert.equal(T.near('Bola').off, 1); T.do_('Ada', 'hi', 'Bola'); assert.match(T.last('Ada', 'err').m, /You blocked/);
  T.do_('Ada', 'unblock', 'Bola'); T.meet('Bola', 'Ada'); T.do_('Ada', 'open', 'Bola'); assert.equal(T.last('Ada', 'dmlog').l.length, 1, 'the old lines do not come back');
});
test('grown-ups and under-18s are kept apart, even as friends; no birthday: no private chat', () => {
  const T = setup({ Bola: 1, Chidi: 0, Dan: 1 }); assert.deepEqual(T.near('Ada').l, []); assert.equal(T.last('Ada', 'dmnear').off, 3); T.do_('Ada', 'hi', 'Bola'); assert.match(T.last('Ada', 'err').m, NOT); assert.ok(!/18|\bage\b|\bold\b/.test(T.last('Ada', 'err').m));
  T.pals('Ada', 'Bola'); T.do_('Ada', 'say', 'Bola', { m: 'hey' }); assert.match(T.last('Ada', 'err').m, NOT); assert.equal(T.last('Bola', 'dmsay'), undefined); T.meet('Bola', 'Dan'); assert.ok(T.last('Bola', 'dmyes'));
  T.do_('Chidi', 'hi', 'Ada'); assert.match(T.last('Chidi', 'err').m, /date of birth/); T.do_('Chidi', 'dob', '', { dob: 'x' }); assert.match(T.last('Chidi', 'err').m, /Check/); T.do_('Chidi', 'dob', '', { dob: '2000-01-01' }); assert.deepEqual(T.last('Chidi', 'dmnear').l.map(x => x.n), ['Ada']);
});
test('a report keeps the server\'s own copy; one per player until it is read', () => {
  const T = setup(); T.do_('Ada', 'rep', 'Bola', { w: 'insult' }); assert.match(T.last('Ada', 'err').m, /not said anything/); T.M.heard(T.id('Bola'), 'loud insult'); T.meet('Bola', 'Ada'); T.do_('Bola', 'say', 'Ada', { m: 'private insult' }); T.do_('Bola', 'block', 'Ada');
  T.do_('Ada', 'rep', 'Bola', { w: 'insult', m: 'made up' }); let R = T.M.reports(); assert.equal(R.length, 1); assert.deepEqual(R[0].log.map(l => [l.w, l.m, l.p || 0]), [[1, 'loud insult', 1], [1, HI[0], 0], [1, 'private insult', 0]], 'blocking first does not hide it'); assert.equal(R[0].dname, 'Bola'); assert.equal(R[0].why, 'Insults');
  T.do_('Ada', 'rep', 'Bola', { w: 'constructor' }); T.do_('Chidi', 'rep', 'Bola', { w: 'scam' }); R = T.M.reports(); assert.equal(R.length, 2); assert.equal(R[0].times, 2); assert.equal(T.M.waiting(), 2); assert.equal(T.M.done(T.id('Bola')), 2); assert.equal(T.M.waiting(), 0);
  T.db.deleteUser(T.id('Ada')); assert.equal(T.M.reports().filter(r => !r.sname).length, 1, 'the report stays'); T.db.deleteUser(T.id('Bola')); assert.equal(T.M.reports().length, 0);
});
test('kept short and not for ever; deleting a chat clears it for you only', () => {
  const T = setup(); T.meet('Ada', 'Bola'); for (let i = 0; i < 60; i++) T.do_('Ada', 'say', 'Bola', { m: 'line ' + i }); T.do_('Bola', 'open', 'Ada'); assert.equal(T.last('Bola', 'dmlog').l.length, DM.keep); T.do_('Bola', 'del', 'Ada'); assert.deepEqual(T.last('Bola', 'dm').l, []);
  T.do_('Ada', 'open', 'Bola'); assert.equal(T.last('Ada', 'dmlog').l.length, DM.keep); T.do_('Ada', 'say', 'Bola', { m: 'x' }); assert.match(T.last('Ada', 'err').m, /Say hi/); T.skip(DM.days * 864e5 + 1); T.M.prune(); assert.equal(T.db.raw.prepare('SELECT (SELECT COUNT(*) FROM dm_msg)+(SELECT COUNT(*) FROM dm_pair) n').get().n, 0);
});
test('tap a name: one first message in their own words; a reply opens the chat, ignore and block close it', () => {
  const T = setup(); T.do_('Ada', 'tell', 'Bola', { m: 'Where una dey? www.scam.com' }); assert.deepEqual(T.last('Bola', 'dmhi'), { t: 'dmhi', n: 'Ada', i: 100, m: 'Where una dey? ***', d: 10, own: 1 }); assert.deepEqual(T.last('Ada', 'dmsent'), { t: 'dmsent', n: 'Bola', m: 'Where una dey? ***' });
  T.do_('Ada', 'tell', 'Bola', { m: 'second' }); assert.match(T.last('Ada', 'err').m, /when they reply/); T.do_('Bola', 'list'); assert.equal(T.last('Bola', 'dm').hi.length, 1);
  T.do_('Bola', 'tell', 'Ada', { m: 'By the market' }); assert.equal(T.last('Ada', 'dmsay').m, 'By the market'); assert.equal(T.last('Ada', 'dmyes'), undefined, 'the reply itself is the news'); T.do_('Ada', 'open', 'Bola'); assert.deepEqual(T.last('Ada', 'dmlog').l.map(x => x[1]), ['Where una dey? ***', 'By the market']);
  T.P.Bola.p.x = 9000; T.do_('Ada', 'tell', 'Bola', { m: 'I dey come' }); assert.equal(T.last('Bola', 'dmsay').m, 'I dey come', 'now from anywhere');
  T.do_('Chidi', 'tell', 'Bola', { m: 'far' }); assert.match(T.last('Chidi', 'err').m, /too far now\. Add them/); T.do_('Chidi', 'tell', 'Dan', { m: 'bad insult' }); T.do_('Dan', 'no', 'Chidi'); T.clear(); T.do_('Chidi', 'tell', 'Dan', { m: 'again' }); assert.match(T.last('Chidi', 'err').m, NOT); assert.equal(T.P.Dan.got.length, 0, 'ignored: nothing more for half an hour');
  T.do_('Dan', 'rep', 'Chidi', { w: 'insult' }); assert.deepEqual(T.M.reports()[0].log.map(l => [l.w, l.m, l.p || 0]), [[1, 'bad insult', 0]], 'an ignored first message can still be reported'); T.do_('Ada', 'rep', 'Chidi', {}); assert.match(T.last('Ada', 'err').m, /not said anything/, 'and nobody else learns of it');
  T.do_('Dan', 'block', 'Chidi'); T.skip(864e5); T.clear(); T.do_('Chidi', 'tell', 'Dan', { m: 'x' }); assert.equal(T.P.Dan.got.length, 0);
});
test('first messages keep to age, quiet and friends only; asking again does not pop up again', () => {
  const T = setup({ Bola: 1 }); T.do_('Ada', 'tell', 'Bola', { m: 'hey' }); assert.match(T.last('Ada', 'err').m, NOT); assert.equal(T.P.Bola.got.length, 0);
  T.do_('Chidi', 'who', '', { w: 1 }); T.do_('Ada', 'tell', 'Chidi', { m: 'hey' }); assert.match(T.last('Ada', 'err').m, NOT); T.do_('Dan', 'who', '', { w: 2 }); T.do_('Ada', 'tell', 'Dan', { m: 'hey' }); assert.match(T.last('Ada', 'err').m, NOT); assert.equal(T.P.Dan.got.filter(o => o.t !== 'dm').length, 0);
  const U = setup(), n = () => U.P.Bola.got.filter(o => o.t === 'frreq').length; for (let i = 0; i < 4; i++) { U.F.handle(U.P.Ada, { a: 'add', u: 'Bola' }); U.F.handle(U.P.Ada, { a: 'cancel', u: 'Bola' }); } assert.equal(n(), 1); U.skip(31 * 60e3); U.F.handle(U.P.Ada, { a: 'add', u: 'Bola' }); assert.equal(n(), 2);
});

test('who is online: every name, friends first, far ones without a distance; blocked ones are left out', () => {
  const T = setup({ Dan: 1 }); T.P.Chidi.p.x = 5000; T.pals('Ada', 'Chidi'); const all = n => { T.do_(n, 'all'); return T.last(n, 'dmall'); };
  let r = all('Ada'); assert.equal(r.n, 4); assert.deepEqual(r.l.map(x => [x.n, x.fr, x.d, x.s]), [['Chidi', 1, undefined, 2], ['Bola', 0, 10, 1], ['Dan', 0, 30, 0]]);
  T.do_('Bola', 'block', 'Ada'); r = all('Ada'); assert.equal(r.n, 4); assert.deepEqual(r.l.map(x => x.n), ['Chidi', 'Dan']); assert.deepEqual(all('Bola').l.map(x => x.n), ['Chidi', 'Dan'].sort((a, b) => (a === 'Dan' ? -1 : 1)));
});
