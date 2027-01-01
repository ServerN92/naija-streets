// Rooms that never get too crowded: friends always see each other, the space left goes to new people.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRooms, YARD, ydOf } from '../src/rooms.js';

const CAP = 10;
function town(n, friends = [], room = 'Club_x@1,2') {
  const all = Array.from({ length: n }, (_, i) => ({ user: { id: i + 1 }, p: { id: i + 1, has: true, h: 0, in: room, pb: CAP } }));
  const F = new Set(friends.flatMap(([a, b]) => [`${a}-${b}`, `${b}-${a}`]));
  const R = createRooms({ mayBeIn: () => null });
  return { all, sort: () => R.sort(all, (a, b) => F.has(`${a}-${b}`)), C: id => all[id - 1] };
}
const with_ = (m, C) => (m.get(C.p) ? m.get(C.p).list.map(D => D.user.id) : []);

test('rooms: people fill one copy, the next ones get another, and it is always both ways', () => {
  const T = town(23), m = T.sort();
  assert.deepEqual(with_(m, T.C(1)), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.deepEqual(with_(m, T.C(23)), [21, 22, 23]);
  for (const A of T.all) { assert.ok(with_(m, A).length <= CAP); for (const id of with_(m, A)) assert.ok(with_(m, T.C(id)).includes(A.user.id)); }
});
test('rooms: a newcomer goes where their friends are when there is space', () => {
  const T = town(16, [[13, 17], [14, 17]]); T.sort();
  T.all.push({ user: { id: 17 }, p: { id: 17, has: true, h: 0, in: 'Club_x@1,2', pb: CAP } });
  T.all.splice(1, 1);   // a space opens in the first copy too
  assert.ok(with_(T.sort(), T.all.at(-1)).includes(13));
});
test('rooms: nobody jumps about, and half-empty copies come together', () => {
  const T = town(14); const a = with_(T.sort(), T.C(12)); assert.deepEqual(with_(T.sort(), T.C(12)), a);
  T.all.splice(0, 8);   // two are left in the first copy, four in the second
  const m = T.sort(); assert.equal(with_(m, T.all[0]).length, 6);
});
test('rooms: a room that is not public, a hidden player and a house you may not enter keep strangers apart', () => {
  const T = town(3); T.C(1).p.pb = 0; T.C(2).p.h = 1; const m = T.sort(); assert.deepEqual([with_(m, T.C(1)), with_(m, T.C(2)), with_(m, T.C(3))], [[], [], [3]]);
  const all = [1, 2, 3].map(i => ({ user: { id: i }, p: { id: i, has: true, h: 0, in: 'flat@Ada', pb: 50 } }));
  const R = createRooms({ mayBeIn: (r, uid) => (uid === 3 ? false : 'flat') }), h = R.sort(all, () => false);
  assert.deepEqual(with_(h, all[0]), [1, 2]); assert.deepEqual(with_(h, all[2]), []);
});
test('rooms: the yard of a church or a mosque opens another copy when it is full, and friends stay together', () => {
  const all = Array.from({ length: YARD + 2 }, (_, i) => ({ user: { id: i + 1 }, p: { id: i + 1, has: true, h: 0, in: '', yd: 1 } })); all.push({ user: { id: 99 }, p: { id: 99, has: true, h: 0, in: '', yd: 2 } }, { user: { id: 100 }, p: { id: 100, has: true, h: 0, in: '', yd: 0 } });
  const R = createRooms({ mayBeIn: () => null }), f = (a, b) => [a, b].includes(YARD + 2) && [a, b].includes(50), m = R.sort(all, f);
  assert.equal(with_(m, all[0]).length, YARD); assert.deepEqual(with_(m, all[YARD]), [YARD + 1, YARD + 2]); assert.deepEqual(with_(m, all[YARD + 2]), [99]); assert.equal(m.get(all[YARD + 3].p), undefined);
  all.splice(2, 1); all.push({ user: { id: 50 }, p: { id: 50, has: true, h: 0, in: '', yd: 1 } });   // space in the first copy, a friend in the second
  assert.ok(with_(R.sort(all, f), all.at(-1)).includes(YARD + 2));
  assert.deepEqual([ydOf(3), ydOf(0), ydOf(99), ydOf('3'), ydOf(1.5)], [3, 0, 0, 0, 0]);
});
test('rooms: a thousand people in one club are sorted quickly', () => {
  const T = town(1000); T.sort(); const t = performance.now(); for (let i = 0; i < 50; i++) T.sort(); const ms = (performance.now() - t) / 50; assert.ok(ms < 25, `took ${ms} ms`);
});
