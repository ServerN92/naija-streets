// The royal collection in the saved life: only whole, sensible numbers are kept, and she can only wear a colour she owns.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lifeOk } from '../src/life.js';

test('gowns: colours owned are kept, bad ones are dropped, a gown she does not own cannot be worn', () => {
  const L = lifeOk({ own: ['rags'], gw: { empress: 5, swan: 64, eko: 'x', 'BAD<b>': 1, ice: 63 }, gu: { empress: 2 }, gon: 'empress.2.1' });
  assert.deepEqual(L.gw, { empress: 5, ice: 63 }); assert.deepEqual(L.gu, { empress: 2 }); assert.equal(L.gon, 'empress.2.1');
  assert.equal(lifeOk({ gw: { empress: 5 }, gon: 'empress.1.1' }).gon, '', 'the blue one is not hers');
  assert.equal(lifeOk({ gw: { empress: 5 }, gon: '<script>' }).gon, '');
  const N = lifeOk({ gw: [1, 2], gu: null }); assert.deepEqual([N.gw, N.gu, N.gon], [{}, {}, '']);
});
