// Chat rooms inside a place: who may open one, who sees it, and what the boss can do.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { createChatRooms, GC } from '../src/chatroom.js';
import { cleanChat } from '../src/auth.js';
function setup(age) {
  const db = openDb(':memory:'); let t = Date.UTC(2026, 11, 29, 9); const online = new Map(), P = {}, may = new Set(['Ada', 'Bola', 'Chidi']); let room = true;
  for (const n of ['Ada', 'Bola', 'Chidi', 'Dan']) { const id = db.addUser({ name: n, salt: Buffer.alloc(16), hash: Buffer.alloc(32), now: t, cash: 0 }), C = { user: { id, name: n }, p: { in: '' }, got: [] }; online.set(id, C); P[n] = C; }
  const quiet = new Set(), nameOf = id => online.get(id).user.name;
  const G = createChatRooms({ db, now: () => t, ctx: { online, send: (C, o) => C.got.push(JSON.parse(JSON.stringify(o))), err: (C, w, m) => C.got.push({ t: 'err', w, m }), user: n => db.user(n), clean: cleanChat, take: () => room, age: age && (id => age[nameOf(id)] ?? 2), quiet: id => quiet.has(nameOf(id)), mayBeIn: (r, uid) => (/^(flat|resto|est:)/.test(r) ? (may.has(nameOf(uid)) ? 'flat' : false) : null) } });
  const go = (n, k, pb = 0) => { P[n].p.in = k; P[n].p.pb = pb; G.moved(P[n]); }, last = (n, k = 'gc') => [...P[n].got].reverse().find(o => o.t === k), do_ = (n, m) => G.handle(P[n], m);
  return { G, P, go, last, do_, db, may, quiet, skip: ms => { t += ms; }, slow: () => { room = false; } };
}
const home = 'resto@Ada', club = 'Club_ab@10,20';
test('only the owner opens a room at home; people inside join, talk, and lose it outside', () => {
  const T = setup(); T.go('Ada', home); T.go('Bola', home); assert.equal(T.last('Ada').can, 1); assert.equal(T.last('Bola').can, 0);
  T.do_('Bola', { a: 'new', n: 'My room' }); assert.match(T.last('Bola', 'err').m, /Only the owner/);
  T.do_('Ada', { a: 'new', n: 'Ada gist' }); const i = T.last('Ada').in.i; assert.equal(T.last('Ada').in.me, 1); assert.deepEqual(T.last('Bola').rooms, [{ i, n: 'Ada gist', o: 'Ada', c: 1 }]);
  T.do_('Bola', { a: 'say', m: 'hi' }); assert.match(T.last('Bola', 'err').m, /Join/); T.do_('Bola', { a: 'join', i }); assert.deepEqual(T.last('Ada').in.mem, ['Ada', 'Bola']);
  T.do_('Bola', { a: 'say', m: 'How far http://x.com' }); assert.deepEqual(T.last('Ada', 'gcsay'), { t: 'gcsay', i, n: 'Bola', m: 'How far ***' }); assert.equal(T.last('Chidi', 'gcsay'), undefined, 'nobody outside hears it');
  T.go('Bola', ''); assert.equal(T.last('Bola').at, 0); assert.deepEqual(T.last('Bola').rooms, []); assert.deepEqual(T.last('Ada').in.mem, ['Ada']); T.do_('Bola', { a: 'join', i }); assert.match(T.last('Bola', 'err').m, /inside buildings/);
  T.go('Bola', home + ''); assert.equal(T.last('Bola').rooms.length, 1, 'back inside: there again'); T.do_('Bola', { a: 'join', i }); assert.deepEqual(T.last('Bola', 'gclog').l, [{ n: 'Bola', m: 'How far ***' }]);
  T.go('Chidi', club, 20); T.do_('Chidi', { a: 'join', i }); assert.match(T.last('Chidi', 'err').m, /not here/); T.go('Dan', home); assert.equal(T.last('Dan'), undefined, 'not let in: nothing to see'); T.do_('Dan', { a: 'join', i }); assert.equal(T.last('Dan', 'gclog'), undefined);
});
test('the boss removes, blocks, unblocks and closes; nobody else can', () => {
  const T = setup(); T.go('Chidi', club, 20); T.do_('Chidi', { a: 'new', n: 'Club people' }); const i = T.last('Chidi').in.i; for (const n of ['Ada', 'Bola']) { T.go(n, club, 20); T.do_(n, { a: 'join', i }); }
  for (const a of ['kick', 'ban', 'end']) { T.do_('Ada', { a, u: 'Bola' }); assert.match(T.last('Ada', 'err').m, /Only the boss/); } assert.equal(T.last('Bola').in.mem.length, 3);
  T.do_('Chidi', { a: 'kick', u: 'Bola' }); assert.match(T.last('Bola').why || T.P.Bola.got.filter(o => o.why).pop().why, /removed/); assert.equal(T.last('Bola').in, undefined); T.do_('Bola', { a: 'join', i }); assert.match(T.last('Bola', 'err').m, /removed/); T.skip(GC.outMs + 1); T.do_('Bola', { a: 'join', i }); assert.ok(T.last('Bola').in);
  T.do_('Chidi', { a: 'ban', u: 'Bola' }); assert.deepEqual(T.last('Bola').rooms, [], 'blocked: does not see it'); assert.deepEqual(T.last('Chidi').in.ban, ['Bola']); assert.equal(T.last('Ada').in.ban, undefined); T.skip(1e6); T.do_('Bola', { a: 'join', i }); assert.match(T.last('Bola', 'err').m, /cannot join/);
  T.do_('Chidi', { a: 'unban', u: 'Bola' }); T.do_('Bola', { a: 'join', i }); assert.ok(T.last('Bola').in); T.do_('Chidi', { a: 'ban', u: 'Chidi' }); assert.ok(T.last('Chidi').in, 'the boss cannot block themself');
  T.do_('Chidi', { a: 'end' }); assert.equal(T.last('Ada').in, undefined); assert.deepEqual(T.last('Ada').rooms, []); assert.ok(T.P.Ada.got.some(o => /closed/.test(o.why || '')));
});
test('names, limits, too fast, unused rooms and lost lines', () => {
  const T = setup(); T.go('Chidi', club, 20); for (const n of ['ab', 'x'.repeat(30), 'fuck you all']) { T.do_('Chidi', { a: 'new', n }); assert.match(T.last('Chidi', 'err').m, /Name of the room/); }
  T.do_('Chidi', { a: 'new', n: 'One' }); T.go('Chidi', 'Hotel_1@5,5', 20); T.skip(GC.newCd); T.do_('Chidi', { a: 'new', n: 'Two' }); assert.match(T.last('Chidi', 'err').m, /another place/); T.go('Chidi', 'int_jet_x@Chidi'); assert.equal(T.last('Chidi').at, 0, 'no rooms where the public does not meet');
  T.go('Ada', club, 20); const i = T.last('Ada').rooms[0].i; T.do_('Ada', { a: 'join', i }); T.G.bye(T.P.Ada); assert.equal(T.P.Ada.gcIn, 0); T.go('Bola', club, 20); assert.equal(T.last('Bola').rooms[0].c, 0);
  T.do_('Bola', { a: 'join', i }); for (let n = 0; n < 40; n++) T.do_('Bola', { a: 'say', m: 'line ' + n }); T.slow(); T.do_('Bola', { a: 'say', m: 'more' }); assert.match(T.last('Bola', 'err').m, /Slow/);
  T.skip(GC.pubMs * 2); T.G.tick(); assert.equal(T.last('Bola').rooms.length, 1, 'somebody is in it: it stays'); T.go('Bola', ''); T.skip(GC.pubMs + 1); T.G.tick(); T.go('Bola', club, 20); assert.equal(T.last('Bola').rooms.length, 0);
  T.go('Ada', home); T.do_('Ada', { a: 'new', n: 'Ada home' }); T.go('Ada', ''); T.skip(864e5); T.G.tick(); T.go('Ada', home + ''); assert.equal(T.last('Ada').rooms.length, 1, 'your own room waits for you'); T.db.deleteUser(T.P.Ada.user.id); T.go('Bola', ''); T.go('Bola', home); assert.equal(T.last('Bola').rooms.length, 0);
});
test('every home has its own chat: visitors are in it at once', () => {
  const T = setup(), H = 'est:A01@Ada'; T.go('Bola', H); assert.equal(T.last('Bola').in.n, "Ada's house"); assert.equal(T.last('Bola').in.o, 'Ada'); assert.equal(T.last('Bola').in.me, 0);
  T.do_('Bola', { a: 'say', m: 'I don reach' }); T.go('Ada', 'est:A01:f1@Ada'); assert.deepEqual(T.last('Ada').in.mem, ['Bola', 'Ada']); assert.deepEqual(T.last('Ada', 'gclog').l, [{ n: 'Bola', m: 'I don reach' }]); assert.equal(T.last('Ada').in.me, 1);
  T.do_('Bola', { a: 'out' }); assert.equal(T.last('Bola').in, undefined); T.G.tick(); assert.equal(T.last('Bola').in, undefined, 'who left stays out'); T.go('Bola', ''); assert.equal(T.last('Bola').at, 0); T.go('Bola', H); assert.ok(T.last('Bola').in, 'back in the house: in again');
  T.quiet.add('Chidi'); T.go('Chidi', H); assert.equal(T.last('Chidi').in, undefined); assert.equal(T.last('Chidi').rooms.length, 1);
  T.do_('Ada', { a: 'kick', u: 'Bola' }); T.go('Bola', ''); T.go('Bola', H); assert.equal(T.last('Bola').in, undefined, 'removed: not back at once'); T.do_('Ada', { a: 'ban', u: 'Bola' }); T.skip(1e6); T.go('Bola', ''); T.go('Bola', H); assert.deepEqual(T.last('Bola').rooms, []);
  T.do_('Ada', { a: 'end' }); T.go('Ada', ''); T.go('Ada', H); assert.deepEqual(T.last('Ada').rooms, [], 'turned off stays off'); assert.equal(T.last('Ada').can, 1); T.do_('Ada', { a: 'new', n: 'Ada place' }); assert.equal(T.last('Ada').in.n, 'Ada place'); T.go('Ada', ''); T.go('Ada', H); assert.equal(T.last('Ada').in.n, 'Ada place');
  T.go('Ada', 'flat@Ada'); assert.equal(T.last('Ada').in.n, "Ada's flat"); T.go('Ada', 'let:duplex:10:20@Ada'); assert.equal(T.last('Ada').in, undefined, 'the test says that is not a home'); T.go('Ada', club, 20); assert.deepEqual(T.last('Ada').rooms, []);
});
test('a grown-up and an under-18 are not put in one home chat', () => {
  const T = setup({ Bola: 1, Chidi: 0 }), H = 'flat@Ada'; T.go('Ada', H); T.go('Bola', H); assert.deepEqual(T.last('Bola').rooms, []); assert.equal(T.last('Bola').in, undefined); T.do_('Bola', { a: 'join', i: T.last('Ada').in.i }); assert.match(T.last('Bola', 'err').m, /cannot join/);
  T.go('Chidi', H); assert.ok(T.last('Chidi').in, 'no date of birth: as before'); T.go('Bola', club, 20); T.do_('Bola', { a: 'new', n: 'Club' }); T.go('Ada', club, 20); assert.equal(T.last('Ada').rooms.length, 1, 'public places are open to all');
});
