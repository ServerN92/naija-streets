// The twenty starting places: spread out, never over the number while there is room, women under a roof.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStarts, PLACES, startOf, HOLD } from '../src/starts.js';
import { lifeOk } from '../src/life.js';
import { STARTS, campBeds, startGuess } from '../../src/starts.js';   // the page's own list: it must be on main together with this test
const setup = () => { let t = 1e6; const online = new Map(), S = createStarts({ online, now: () => t }); return { S, online, adv: ms => { t += ms; } }; };
test('the game and the server have the same list', () => { assert.equal(STARTS.length, 20); assert.deepEqual(STARTS.map(s => [s.t, s.cap]), PLACES.map(p => [p.t, p.cap])); assert.equal(new Set(STARTS.map(s => s.let || s.n)).size, 20); for (const s of STARTS) { if (s.t === 'camp') assert.equal(campBeds(s).length, 10); assert.ok(!s.let || lifeOk({ let: s.let }).let === s.let); } });
test('132 men fill every place exactly, then the camps make room', () => { const { S } = setup(), n = PLACES.map(() => 0), beds = new Set(); for (let i = 0; i < 132; i++) { const q = S.pick('m'); n[q.i]++; if (PLACES[q.i].t === 'camp') beds.add(q.i + ':' + q.b); }
  assert.deepEqual(n, PLACES.map(p => p.cap)); assert.equal(beds.size, 40); for (let i = 0; i < 8; i++) { const q = S.pick('f'); assert.equal(PLACES[q.i].t, 'camp'); } });
test('women get a house or a room while there is one', () => { const { S } = setup(); for (let i = 0; i < 84; i++) assert.ok(!['camp', 'bridge'].includes(PLACES[S.pick('f').i].t)); assert.ok(['camp', 'bridge'].includes(PLACES[S.pick('f').i].t)); });
test('the first few are spread: twenty new players go to at least twelve places', () => { const { S } = setup(), s = new Set(); for (let i = 0; i < 20; i++) s.add(S.pick('m').i); assert.ok(s.size >= 12, String(s.size)); });
test('a place not used is free again, a player online takes one, moving out frees it', () => { const { S, online, adv } = setup(); S.pick('m'); assert.equal(S.counts().n.reduce((a, b) => a + b), 1); adv(HOLD + 1); assert.equal(S.counts().n.reduce((a, b) => a + b), 0);
  const C = {}; online.set(1, C); S.seat(C, lifeOk({ home: 'room', sp: 3, sl: STARTS[3].let, let: STARTS[3].let })); assert.equal(S.counts().n[3], 1); S.seat(C, lifeOk({ home: 'room', sp: 3, sl: STARTS[3].let, let: 'zinc:5:5', rent: 900 })); assert.equal(S.counts().n[3], 0); });
test('old players: the tent under the bridge; a rented room, a flat or a house is not a start', () => { assert.equal(startOf(lifeOk({})), 0); assert.equal(startOf(lifeOk({ home: 'room', rent: 50 })), -1); assert.equal(startOf(lifeOk({ flat: true, home: 'flat' })), -1); assert.equal(startOf(lifeOk({ est: ['A01'], estHome: 'A01' })), -1); assert.equal(startOf(lifeOk({ sp: 17, sb: 4 })), 17); });
test('rubbish does not get in', () => { const d = lifeOk({ sp: 'x', sb: 1e9 }); assert.ok(!(d.sp > 19)); const e = lifeOk({ sp: 999, sb: -4, sl: '<b>' }); assert.equal(e.sp, 19); assert.equal(e.sb, 0); assert.equal(e.sl, ''); assert.equal(lifeOk({}).sp, undefined); });
test('without the server the guess is a real place too', () => { for (let i = 0; i < 200; i++) { assert.ok(STARTS[startGuess('m').i]); assert.ok(STARTS[startGuess('f').i].let); } });
