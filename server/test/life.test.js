// Everybody starts over (v6): every account's money becomes ₦1,000 (what they had is kept), and the life record is checked.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDb } from '../src/db.js';
import { lifeOk, jobRankOf, jobBadge } from '../src/life.js';

test('the start-over: money to ₦1,000 for everybody, the old amount kept, a ledger line', () => {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ns-life-')), 'a.db');
  let db = openDb(f);
  const a = db.addUser({ name: 'Rich', salt: Buffer.from('s'), hash: Buffer.from('h'), now: 1, cash: 900000 });
  const b = db.addUser({ name: 'Poor', salt: Buffer.from('s'), hash: Buffer.from('h'), now: 1, cash: 20 });
  db.raw.exec('INSERT OR IGNORE INTO gift(uid, n) SELECT id, 0 FROM users'); db.raw.exec('DROP TABLE life; DROP TABLE before6; DROP TABLE before7; DROP TABLE bank; DROP TABLE bank_tx; DROP TABLE admin_log; ALTER TABLE users DROP COLUMN ban_until; ALTER TABLE users DROP COLUMN ban_why; ALTER TABLE users DROP COLUMN frozen; DROP TABLE IF EXISTS rich; DROP TABLE before10; PRAGMA user_version=5;'); db.close();   // as the database was before this version
  db = openDb(f);
  assert.equal(db.userById(a).cash, 10000); assert.equal(db.userById(b).cash, 10000);
  assert.equal(db.raw.prepare('SELECT cash FROM before6 WHERE uid=?').get(a).cash, 900000);
  const L = db.raw.prepare("SELECT d, bal FROM ledger WHERE uid=? AND k='start over'").get(a); assert.equal(L.d, -899000); assert.equal(L.bal, 1000);
  assert.equal(db.lifeGet(a), null);
  db.lifePut(a, lifeOk({ home: 'room', rent: 10 })); assert.equal(db.lifeGet(a).home, 'room');
  db.close();
});

test('the start-over takes back the businesses (v7): back on sale, kept in before7, the owner told once', () => {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ns-life-')), 'b.db');
  let db = openDb(f);
  const a = db.addUser({ name: 'Owner', salt: Buffer.from('s'), hash: Buffer.from('h'), now: 1, cash: 1000 });
  db.bizPut({ id: 'buka1', kind: 'buka', owner: a, name: "Owner's Buka", d: { x: 1 }, till: 5000, bought: 7 });
  db.bizPut({ id: 'pos1', kind: 'pos', owner: a, name: 'Owner POS', d: { y: 2 }, till: 300, bought: 8 });
  db.bizPut({ id: 'cut1', kind: 'barber', owner: null, name: null, d: {}, till: 0, bought: null });
  db.raw.exec('INSERT OR IGNORE INTO gift(uid, n) SELECT id, 0 FROM users'); db.raw.exec('DROP TABLE before7; DROP TABLE bank; DROP TABLE bank_tx; DROP TABLE admin_log; ALTER TABLE users DROP COLUMN ban_until; ALTER TABLE users DROP COLUMN ban_why; ALTER TABLE users DROP COLUMN frozen; DROP TABLE IF EXISTS rich; DROP TABLE before10; PRAGMA user_version=6;'); db.close();   // as the database was before this version
  db = openDb(f);
  for (const r of db.bizAll()) { assert.equal(r.owner, null); assert.equal(r.till, 0); }
  const k = db.raw.prepare('SELECT id, kind, owner, till FROM before7 ORDER BY id').all().map(r => ({ ...r }));
  assert.deepEqual(k, [{ id: 'buka1', kind: 'buka', owner: a, till: 5000 }, { id: 'pos1', kind: 'pos', owner: a, till: 300 }]);
  assert.deepEqual(db.lostBiz(a).sort(), ['buka', 'pos']); assert.deepEqual(db.lostBiz(a), []);   // told once
  db.close();
});

test('a life record is cleaned: unknown homes, bad clothes, numbers out of range', () => {
  assert.equal(lifeOk(null), null); assert.equal(lifeOk([1]), null); assert.equal(lifeOk('x'), null);
  const L = lifeOk({ home: 'palace', rent: -5, rented: 2.7, flat: 'yes', own: ['senator', 'senator', '<b>', 'x'], ease: -1, t: 1e15 }, 1000);
  assert.equal(L.home, 'tent'); assert.equal(L.rent, 0); assert.equal(L.rented, 2); assert.equal(L.flat, false);
  assert.deepEqual(L.own, ['rags', 'senator']); assert.equal(L.ease, 0); assert.ok(L.t <= 1000 + 864e5);
});

test('estate houses in the life record: good ids kept, bad ones dropped, home only where you own', () => {
  const L = lifeOk({ est: ['A07', 'A07', 'B27', 'E01', 'A28', 'A00', 5], estAll: ['C', 'Z', 'CC'], estHome: 'C14' });
  { const v = lifeOk({ sv: 'k', vd: 63.7 }); assert.equal(v.sv, 'k'); assert.equal(v.vd, 63); assert.equal(lifeOk({ sv: 'zz' }).sv, undefined); assert.equal(lifeOk({ vd: 900 }).vd, 99); }   // the starter vehicle and its damage
  assert.deepEqual(L.est, ['A07', 'B27']); assert.deepEqual(L.estAll, ['C']); assert.equal(L.estHome, 'C14');
  assert.equal(lifeOk({ est: ['A07'], estHome: 'B01' }).estHome, '');
  assert.equal(lifeOk({ est: ['A07'], estHome: 'A07' }).estHome, 'A07');
  const N = lifeOk({}); assert.deepEqual(N.est, []); assert.deepEqual(N.estAll, []); assert.equal(N.estHome, '');
});

test('street cred: kept, cannot jump, a guest brings at most a little', async () => {
  const { credCap, CRED_GUEST, CRED_SLACK } = await import('../src/life.js');
  const d = lifeOk({ cr: 999999, cx: { play: 3, BAD: 1 }, cs: 4 }, 1000);
  assert.deepEqual(d.cx, { play: 3 }); assert.equal(d.cs, 4);
  assert.equal(credCap({ ...d }, null, 1000).cr, CRED_GUEST);
  const prev = { cr: 5000, st: 1000 };
  assert.equal(credCap(lifeOk({ cr: 999999 }, 1000), prev, 1000).cr, 5000 + CRED_SLACK);            // no time passed: only the slack
  assert.ok(credCap(lifeOk({ cr: 999999 }, 1000), prev, 1000 + 3600e3).cr <= 5000 + CRED_SLACK + 1500);   // an hour: at most 1500 more
  assert.equal(credCap(lifeOk({ cr: 10 }, 1000), prev, 2000).cr, 5000);                              // never goes down
});

test('life: where you left off, your hustle points and the oga badge are kept, cleaned', () => {
  const t = 1.8e12;
  const d = lifeOk({ job: 'okada', jp: { okada: 170.25, bad: 'x', 'NO': 3, water: -4, farmer: 5e9 }, pos: { x: 12.345, z: -99999, r: 9, t: t + 5e6, st: 7, car: 1 }, kf: 30, seen: 1 }, t);
  assert.deepEqual(d.jp, { okada: 170.3, water: 0, farmer: 1e6 });
  assert.deepEqual(d.pos, { x: 12.3, z: -9000, r: 7, t: t + 60000, st: 5, car: 1, hp: 100, in: null });
  const inn = q => lifeOk({ ...d, pos: { ...d.pos, hp: 250, in: q } }, t).pos;   // the house you were inside: only a real house and a plain name
  for (const k of ['yacht', 'yacht:f1']) assert.equal(inn({ k, n: 'Ada', x: 1, z: 2, r: 0 }).in.k, k); assert.ok(!inn({ k: 'yacht:f2', n: '', x: 1, z: 2, r: 0 }).in);   // on board a yacht, on deck or in the saloon
  assert.deepEqual(inn({ k: 'resto', n: 'Bola_x', x: 1, z: 2, r: 0 }).in, { k: 'resto', n: 'Bola_x', x: 1, z: 2, r: 0 });   // a friend's restaurant too
  assert.deepEqual(inn({ k: 'est:A05:f1', n: 'Ada_1', x: 500, z: 2, r: 1, more: 1 }).in, { k: 'est:A05:f1', n: 'Ada_1', x: 99, z: 2, r: 1 }); assert.equal(inn(null).hp, 100);
  assert.equal(inn({ k: 'bank', n: '', x: 1, z: 1 }).in, null); assert.equal(inn({ k: 'flat', n: '<b>x</b>', x: 1, z: 1 }).in.n, '');
  assert.equal(d.kf, 9); assert.equal(d.seen, 1);
  assert.equal(lifeOk({ pos: { x: 'a', z: 1 } }, t).pos, null);
  assert.equal(jobRankOf({ okada: 170 }, 'okada'), 3); assert.equal(jobRankOf({}, 'okada'), 0);
  assert.equal(jobBadge(d), 'okada:3'); assert.equal(jobBadge({ job: 'police', jp: {} }), ''); assert.equal(jobBadge({ job: '' }), '');
});

test('wall colours and second-hand listings in the life record are checked', () => {
  const now = 1e12;
  const L = lifeOk({ paint: { A07: { '0:lv': 'efe8dc0', '1:b1:N': '24463a5', '0:lv:X': 'efe8dc0', '9:lv': 'efe8dc0', '0:lv:S': '<script>', '0:st': 'EFE8DC0', '0:kt': 'efe8dc9' }, hack: { '0:lv': 'efe8dc0' }, flat: [] },
    tok: [['sofa_grey', 100.4, now + 5], ['<b>', 1, 1], ['tv_55', 'x', 1], ['fridge', 9e9, 9e15]], tokb: ['123:sofa_grey', 'x', 5] }, now);
  assert.deepEqual(L.paint, { A07: { '0:lv': 'efe8dc0', '1:b1:N': '24463a5' } });
  assert.deepEqual(L.tok, [['sofa_grey', 100, now + 5], ['fridge', 2e8, now + 864e5]]);
  assert.deepEqual(L.tokb, ['123:sofa_grey']);
  const N = lifeOk({}); assert.deepEqual([N.paint, N.tok, N.tokb], [{}, [], []]);
});

test('furniture in the life record: placed pieces, the store and boxes are checked', () => {
  const now = 1e12;
  const L = lifeOk({ deco: { A07: [['sofa_grey', 0, 1.234, -2, 1.5708], ['<b>', 0, 1, 1, 0], ['tv_55', 1, 'x', 0, 0]], Z99: [['sofa_grey', 0, 0, 0, 0]], flat: [['rug_beige', 0, 99, 0, 0]] },
    store: { A07: ['bed_king', 7, 'bad id!'], hack: ['x'] }, boxes: [['fridge', 'A07', now + 60000, 'door'], ['fridge', 'A07', now, 'roof'], ['fridge', 'Q1', now, 'in']] }, now);
  assert.deepEqual(L.deco, { A07: [['sofa_grey', 0, 1.23, -2, 1.571]], flat: [['rug_beige', 0, 60, 0, 0]] });
  assert.deepEqual(L.store, { A07: ['bed_king'] });
  assert.deepEqual(L.boxes, [['fridge', 'A07', now + 60000, 'door']]);
  const N = lifeOk({}); assert.deepEqual(N.deco, {}); assert.deepEqual(N.store, {}); assert.deepEqual(N.boxes, []);
});

test('the pool style built at a house is kept, anything else is dropped', () => {
  assert.deepEqual(lifeOk({ pool: { A07: 3, D27: 0, A08: 9, B01: '2', C02: 1.5, hack: 1, __proto__x: 2 } }).pool, { A07: 3, D27: 0 });
  assert.deepEqual(lifeOk({}).pool, {}); assert.deepEqual(lifeOk({ pool: [1, 2] }).pool, {});
});

test('luxury bathrooms, wall writing and the restaurant are kept, and cleaned', () => {
  const d = lifeOk({ bath: { A04: { w: 2, b: 1, s: 9, x: 2 }, nope: { w: 2 } }, words: { A04: [[0, 1, 1.5, 2, 'N', 'Jollof is life', 'ffffff', 0, 1, 1], [0, 1, 1.5, 2, 'N', 'f.u.c.k NEPA', 'ffffff', 0, 1, 0]] }, resto: 1 });
  assert.deepEqual(d.bath, { A04: { w: 2, b: 1 } });
  assert.equal(d.words.A04.length, 1); assert.equal(d.words.A04[0][5], 'Jollof is life');
  assert.equal(d.resto, 1);
});
test('pets: known kinds, five at most, clean names, safe numbers', () => {
  const p = (k, n, ...r) => [k, n, ...r], d = lifeOk({ pets: [p('bingo', ' <b>Jack</b>\\ & Rose of Lagos ', 2, -1, 1, 'flat', 0, 1.239, 500), p('dragon', 'X'), 'x', p('persian', '<>', NaN, .5, 0, 'est:A04', 9, 'a', 2), p('tabby', 'Olúfẹ́mi', .2, .3, 0, 'nope', 1, 1, 1), p('ginger', 'A', 0, 0, 1), p('siamese', 'B', 0, 0, 1), p('golden', 'C', 0, 0, 1)], petb: [500, -3, 9] });
  assert.equal(d.pets.length, 5); assert.deepEqual(d.pets[0], ['bingo', 'bJackb Rose of'.slice(0, 14).trim(), 1, 0, 1, 'flat', 0, 1.24, 99, '']);
  assert.deepEqual(d.pets[1], ['persian', 'Pet', 0, .5, 0, 'est:A04', 3, 0, 2, '']); assert.equal(d.pets[2][1], 'Olúfẹ́mi'.normalize('NFC')); assert.equal(d.pets[2][5], ''); assert.deepEqual(d.petb, [99, 0]);
  assert.deepEqual(lifeOk({}).pets, []); assert.deepEqual(lifeOk({ pets: { 0: 1 }, petb: 'x' }).petb, [0, 0]); assert.deepEqual(lifeOk(JSON.parse(JSON.stringify(d))).pets, d.pets);
});
test('pet clothes: only what exists and what you own, one thing for each place', () => {
  const p = (k, w) => [k, 'A', 0, 0, 1, '', 0, 0, 0, w], d = lifeOk({ petw: ['ankara', 'crown', 'crown', 'nope', 7, '__proto__', 'chain', 'royal'], pets: [p('goat', 'ankara1,crown2,shades0,royal0'), p('chicken', 'ankara9,chain1'), p('parrot', { a: 1 }), p('monkey', 'constructor0,crown0,crown1')] });
  assert.deepEqual(d.petw, ['ankara', 'crown', 'chain', 'royal']); assert.deepEqual(d.pets.map(q => q[0]), ['goat', 'chicken', 'parrot', 'monkey']); assert.deepEqual(d.pets.map(q => q[9]), ['ankara1,crown2', 'chain1', '', 'crown0']);
  assert.deepEqual(lifeOk({}).petw, []); assert.deepEqual(lifeOk({ petw: 'crown', pets: [p('goat', 'crown0')] }).pets[0][9], ''); assert.deepEqual(lifeOk(JSON.parse(JSON.stringify(d))).pets, d.pets);
});

test('furniture in a house you rent: kept under its TO LET name, nothing else gets through', () => {
  const k = 'let:self:-120:455', L = lifeOk({ deco: { [k]: [['bed_queen', 0, 1, 2, 0]], 'let:<b>:1:2': [['bed_queen', 0, 1, 2, 0]], 'let:self:1': [['bed_queen', 0, 1, 2, 0]] }, store: { [k]: ['tv_55'] }, boxes: [['tv_55', k, 5, 'door']] });
  assert.deepEqual(L.deco, { [k]: [['bed_queen', 0, 1, 2, 0]] }); assert.deepEqual(L.store, { [k]: ['tv_55'] }); assert.equal(L.boxes.length, 1);
});
test('cooked plates in your kitchen are kept: known dishes, whole plates, nine at most', async () => {
  assert.deepEqual(lifeOk({ plates: { jollof: 2, eba: 40, yam: 1.9, noodles: 0, beans: '3', gold: 5, __proto__: { ofada: 3 } } }).plates, { jollof: 2, eba: 9, yam: 1 }); assert.deepEqual(lifeOk({ plates: [1, 2] }).plates, {}); assert.deepEqual(lifeOk({}).plates, {});
  const { HOMEFOOD } = await import('../src/bag.js'), { DISH_PIC } = await import('../../src/food.js'); assert.deepEqual([...HOMEFOOD].sort(), Object.values(DISH_PIC).sort(), 'the kitchen and the bag know the same dishes');
});
