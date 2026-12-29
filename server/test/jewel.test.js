// Watches and jewellery in the saved life: the server knows the same pieces as the game, only owned metals can be worn, one of each kind.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lifeOk, JEWELS as SRV, jewelsWorn } from '../src/life.js';
import { JEWELS, jewelClean, jewelParse } from '../../src/jewels.js';

test('jewellery: the server and the game have the same 40 pieces', () => {
  assert.equal(JEWELS.length, 40); assert.deepEqual([...SRV].map(([id, x]) => [id, x.kind, x.who]).sort(), JEWELS.map(x => [x.id, x.kind, x.who]).sort());
  for (const x of JEWELS) { assert.match(x.id, /^[a-z]{3,12}$/); assert.equal(x.metals.length, 3); assert.ok(x.price >= 2e6 && x.price <= 40e6); assert.equal(x.lv, x.price >= 40e6 ? 9 : x.price >= 30e6 ? 8 : x.price >= 22e6 ? 7 : x.price >= 14e6 ? 6 : x.price >= 9e6 ? 5 : x.price >= 6e6 ? 4 : 0); }
});

test('jewellery: owned metals are kept, bad ones are dropped, what is not owned cannot be worn', () => {
  const L = lifeOk({ own: ['rags'], jw: { iced: 1, cuban: 4, studs: 8, nothing: 1, 'BAD<b>': 1, band: 'x' }, jon: 'iced0-cuban2-studs0' });
  assert.deepEqual(L.jw, { cuban: 4, iced: 1 }); assert.equal(L.jon, 'iced0-cuban2');
  assert.equal(lifeOk({ jw: { iced: 1 }, jon: 'iced1' }).jon, '', 'the rose one is not his');
  assert.equal(lifeOk({ jw: { iced: 1, classic: 1 }, jon: 'iced0-classic0' }).jon, 'iced0', 'one watch at a time');
  const N = lifeOk({}); assert.deepEqual([N.jw, N.jon], [{}, '']); assert.equal(lifeOk({ jw: [1], jon: 5 }).jon, ''); assert.equal(lifeOk({ jw: { iced: 1 }, jon: '<script>-iced0' }).jon, 'iced0');
  const all = Object.fromEntries(JEWELS.map(x => [x.id, 7])), on = 'iced0-cuban2-studs0-band1-tennis2'; for (const f of [lifeOk, jewelClean]) { const r = f({ jw: all, jon: on }); assert.deepEqual(r.jw, all); assert.equal(r.jon, on); }
  assert.equal(jewelParse(on).length, 5);
});

test('jewellery: others see only pieces made for that person', () => {
  const may = g => (id, m, J) => J.who === 'b' || J.who === g;
  assert.equal(jewelsWorn('cuban0-hoops0-iced1', may('m')), 'cuban0-iced1'); assert.equal(jewelsWorn('cuban0-hoops0-iced1', may('f')), 'hoops0-iced1'); assert.equal(jewelsWorn({}), '');
});
