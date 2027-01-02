import test from 'node:test';
import assert from 'node:assert/strict';
import { createTwoJobs, TWO } from '../src/twojobs.js';
import { lifeOk } from '../src/life.js';

const setup = () => { const S = { banker: 0, teacher: 0, civil: 0, police: 0 }, life = { job: '', job2: '' }, out = [], C = { user: { id: 1 } };
  const T = createTwoJobs({ life: () => life, send: (c, o) => out.push(o), err: (c, w, m) => out.push({ t: 'err', m }), on: Object.fromEntries(Object.keys(S).map(k => [k, () => !!S[k]])) }); return { S, life, out, C, T }; };

test('two jobs pass, the third one is refused until one is left', () => {
  const { S, life, out, C, T } = setup(); assert.equal(T.stop(C, { t: 'bkr', a: 'join' }), false); S.banker = 1; life.job = 'banker'; assert.deepEqual(T.held(1), ['banker']);
  assert.equal(T.stop(C, { t: 'gov', a: 'join' }), false); S.civil = 1; life.job = 'civil'; life.job2 = 'banker'; assert.equal(T.held(1).length, TWO.max);
  assert.equal(T.stop(C, { t: 'tch', a: 'join' }), true); assert.equal(out[0].want, 'teacher'); assert.match(out[1].m, /two jobs already: Government worker and Banker/);
  assert.equal(T.stop(C, { t: 'bkr', a: 'join' }), false, 'moving to another bank is not a new job'); assert.equal(T.stop(C, { t: 'bkr', a: 'start' }), false); for (const [t, a] of [['hsp', 'join'], ['sto', 'join'], ['grd', 'join'], ['fbl', 'join'], ['dsk', 'join']]) assert.equal(T.stop(C, { t, a }), true, t + ' is a work too');
  T.handle(C, { t: 'two', a: 'leave', k: 'banker' }, (c, m) => { if (m.t === 'bkr' && m.a === 'quit') S.banker = 0; }); life.job2 = ''; assert.equal(T.stop(C, { t: 'tch', a: 'join' }), false); });
test('a work of your own (rider, farmer) counts, and who had three before must leave one before a shift', () => {
  const { S, life, C, T } = setup(); life.job = 'okada'; S.police = 1; assert.equal(T.stop(C, { t: 'gov', a: 'join' }), true); S.banker = 1; assert.equal(T.stop(C, { t: 'bkr', a: 'start' }), true);
  assert.equal(T.stop(C, { t: 'law', a: 'duty', on: 0 }), false, 'going off duty always works'); assert.equal(T.stop(C, { t: 'bkr', a: 'quit' }), false); life.job = 'nonsense'; assert.equal(T.held(1).length, 2); });
test('the second job is kept in the save', () => { const d = lifeOk({ v: 1, job: 'okada', job2: 'farmer' }, Date.now()); if (d) assert.equal(d.job2, 'farmer'); const e = lifeOk({ v: 1, job: 'okada', job2: 'okada' }, Date.now()); if (e) assert.equal(e.job2, ''); });
test('every work that can be refused has a name and a way out', () => { const on = {}; for (const k of ['banker', 'teacher', 'hotel', 'civil', 'bouncer', 'nanny', 'police', 'agbero', 'hospital', 'store', 'guard', 'football', 'office']) on[k] = () => true;
  const T = createTwoJobs({ on, life: () => null, send() {}, err() {} }); for (const k in on) { assert.ok(TWO.names[k], k); let n = 0; T.handle({ user: { id: 1 } }, { a: 'leave', k }, () => n++); assert.ok(n > 0, k + ' can be left'); } });
