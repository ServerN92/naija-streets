// The royal collection in the saved life: only whole, sensible numbers are kept, and she can only wear a colour she owns.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lifeOk, MEN_WEAR } from '../src/life.js';
import { GOWNS } from '../../src/gowns.js';

test('gowns: colours owned are kept, bad ones are dropped, a gown she does not own cannot be worn', () => {
  const L = lifeOk({ own: ['rags'], gw: { empress: 5, swan: 64, eko: 'x', 'BAD<b>': 1, ice: 63 }, gu: { empress: 2 }, gon: 'empress.2.1' });
  assert.deepEqual(L.gw, { empress: 5, ice: 63 }); assert.deepEqual(L.gu, { empress: 2 }); assert.equal(L.gon, 'empress.2.1');
  assert.equal(lifeOk({ gw: { empress: 5 }, gon: 'empress.1.1' }).gon, '', 'the blue one is not hers');
  assert.equal(lifeOk({ gw: { empress: 5 }, gon: '<script>' }).gon, '');
  const N = lifeOk({ gw: [1, 2], gu: null }); assert.deepEqual([N.gw, N.gu, N.gon], [{}, {}, '']);
});

test('the men\'s outfits: the server knows the same ones as the game, a man can own and wear them', () => {
  assert.deepEqual([...MEN_WEAR].sort(), GOWNS.filter(g => g.man).map(g => g.id).sort()); assert.equal(MEN_WEAR.size, 29);
  for (const g of GOWNS) { assert.match(g.id, /^[a-z]{3,12}$/); assert.equal(g.cols.length, 6); assert.ok(g.price >= 3e6 && g.price <= 40e6); }
  const L = lifeOk({ gw: { mdiamond: 3, diamond: 1 }, gu: {}, gf: { mdiamond: 1, 'x<': 1 }, gon: 'mdiamond.1.1' });
  assert.deepEqual(L.gw, { mdiamond: 3, diamond: 1 }); assert.equal(L.gon, 'mdiamond.1.1'); assert.deepEqual(L.gf, { mdiamond: 1 });
  assert.equal('gf' in lifeOk({ gw: {} }), false, 'a life from before the levels stays without the mark');
  const all = Object.fromEntries(GOWNS.map(g => [g.id, 63])); assert.deepEqual(lifeOk({ gw: all }).gw, all, 'room for the whole collection');
});
