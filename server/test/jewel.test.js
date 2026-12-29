// Watches and jewellery in the saved life: the server knows the same pieces as the game, only owned metals can be worn, one of each kind.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lifeOk, JEWELS as SRV, jewelsWorn, SHOES as SSH, shoeWorn, LOOKS as SLK, lookWorn } from '../src/life.js';
import { JEWELS, jewelClean, jewelParse } from '../../src/jewels.js';
import { SHOES, shoeClean } from '../../src/shoes.js';
import { LOOKS, lookFix } from '../../src/looks.js';
import { NSHAPES, NPOLISH, nailClean } from '../../src/nails.js';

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

test('nails: owned shapes and designs are kept, what is not owned cannot be worn, the free ones always can', () => {
  for (const f of [lifeOk, nailClean]) {
    let r = f({ ns: 8, nf: 1 << 13, non: '3.13' }); assert.deepEqual([r.ns, r.nf, r.non], [8, 8192, '3.13']);
    assert.equal(f({ non: '0.9' }).non, '0.9', 'short and plain is free'); assert.equal(f({ non: '3.0' }).non, ''); assert.equal(f({ ns: 8, non: '3.12' }).non, '');
    for (const bad of ['5.1', '0.16', '<b>', 7, null, '0.01']) assert.equal(f({ ns: 31, nf: 65535, non: bad }).non, '');
    r = f({ ns: 999, nf: 1e9 }); assert.ok(r.ns <= 31 && r.nf <= 65535);
  }
  assert.equal(NSHAPES.length, 5); assert.equal(NPOLISH.length, 16);
});

test('shoes: the server knows the same pairs, owned colours are kept, what is not owned cannot be worn', () => {
  assert.deepEqual([...SSH].map(([id, x]) => [id, x.who, x.n]), SHOES.map(x => [x.id, x.who, x.cols.length])); for (const x of SHOES) assert.ok(x.price >= 1e5 && x.price <= 1e7);
  for (const f of [lifeOk, shoeClean]) {
    const r = f({ sh: { stiletto: 5, slides: 99, nothing: 1, 'BAD<b>': 1, palm: 'x' }, son: 'stiletto2' }); assert.deepEqual(r.sh, { stiletto: 5, slides: 3 }); assert.equal(r.son, 'stiletto2');
    assert.equal(f({ sh: { stiletto: 5 }, son: 'stiletto1' }).son, '', 'the red ones are not theirs'); for (const bad of ['stiletto9', 'x', '<b>', 5, null, 'constructor0']) assert.equal(f({ sh: { stiletto: 31 }, son: bad }).son, '');
    const n = f({}); assert.deepEqual([n.sh, n.son], [{}, '']); assert.deepEqual(f({ sh: [1] }).sh, {});
  }
  assert.equal(shoeWorn('stiletto0', 'm'), ''); assert.equal(shoeWorn('stiletto0', 'f'), 'stiletto0'); assert.equal(shoeWorn('runner4', 'm'), 'runner4'); assert.equal(shoeWorn({}, 'f'), '');
});

test('eyebrows and glasses: the server knows the same styles, and only what is owned can be worn, by the right person', () => {
  assert.deepEqual([...SLK].map(([id, x]) => [id, x.who, x.n]), LOOKS.map(x => [x.id, x.who, x.cols.length])); for (const x of LOOKS) assert.ok(x.price >= 1e5 && x.price <= 1e7);
  for (const f of [lifeOk, lookFix]) {
    const r = f({ fx: { arch: 31, captain: 5, slim: 99, nothing: 1, '<b>': 1, racer: 'x' }, bon: 'arch3', eon: 'captain2' }); assert.deepEqual(r.fx, { arch: 31, captain: 5, slim: 3 }); assert.deepEqual([r.bon, r.eon], ['arch3', 'captain2']);
    assert.equal(f({ fx: { captain: 5 }, eon: 'captain1' }).eon, '', 'that colour is not his'); assert.equal(f({ fx: { arch: 31 }, eon: 'arch0' }).eon, '', 'a brow is not a pair of glasses');
    for (const bad of ['arch9', 'x', '<b>', 5, null, 'constructor0']) assert.equal(f({ fx: { arch: 31 }, bon: bad }).bon, ''); const n = f({}); assert.deepEqual([n.fx, n.bon, n.eon], [{}, '', '']);
  }
  assert.equal(lookWorn('arch0', 'm'), ''); assert.equal(lookWorn('arch0', 'f'), 'arch0'); assert.equal(lookWorn('racer3', 'm'), 'racer3'); assert.equal(lookWorn({}, 'f'), '');
});
