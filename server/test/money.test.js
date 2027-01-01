// The big money (v10): everybody's money times ten, once, with the old amount kept; and money far past 2.1 billion stays exact.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDb } from '../src/db.js';
import { createWorld } from '../src/world.js';
import { createBiz, BUKA } from '../src/biz.js';

const person = (db, name, cash) => db.addUser({ name, salt: Buffer.from('s'), hash: Buffer.from('h'), now: 1, cash });
const file = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ns-money-')), 't.db');

test('the move to big money: times ten, once, the old amount kept, a ledger line', () => {
  const f = file(); let db = openDb(f); const a = person(db, 'Rich', 900000), b = person(db, 'Broke', 0);
  db.bizPut({ id: 'buka_1', kind: 'buka', owner: a, name: 'B', d: { pr: { jollof: 1800 } }, till: 5000, bought: 7 });
  db.raw.exec('INSERT OR IGNORE INTO gift(uid, n) SELECT id, 0 FROM users'); db.raw.exec('DROP TABLE IF EXISTS rich; DROP TABLE before10; PRAGMA user_version=9'); db.close ? db.close() : db.raw.close();
  db = openDb(f); assert.equal(db.userById(a).cash, 9000000); assert.equal(db.userById(b).cash, 0);
  assert.equal(db.raw.prepare('SELECT cash FROM before10 WHERE uid=?').get(a).cash, 900000);
  const L = db.raw.prepare("SELECT d, bal FROM ledger WHERE uid=? AND k='big money'").get(a); assert.equal(L.d, 8100000); assert.equal(L.bal, 9000000);
  const ctx = { online: () => null, send() {}, ok() {}, err() {} };
  let B = createBiz({ db, ctx }); assert.equal(B.get('buka_1').till, 50000); assert.equal(B.get('buka_1').d.pr.jollof, 9000, "the owner's own price moves with the rest");
  assert.equal(B.get('buka_1').d.pr.amala, BUKA.dishes.amala.p); B.flush();
  B = createBiz({ db, ctx }); assert.equal(B.get('buka_1').d.pr.jollof, 9000, 'only once');
  db.raw.close(); db = openDb(f); assert.equal(db.userById(a).cash, 9000000, 'only once'); db.raw.close();
});

test('billions and trillions are kept exactly', () => {
  const db = openDb(':memory:'), W = createWorld({ db }), a = person(db, 'Dangote', 2500000000);
  assert.equal(db.userById(a).cash, 2500000000);
  assert.equal(W.setCash(a, { delta: 1500000000000, why: 't' }), 1502500000000);
  assert.equal(db.userById(a).cash, 1502500000000);
  assert.equal(W.setCash(a, { delta: -2500000000, why: 't' }), 1500000000000);
  W.credit(a, 7, 't'); assert.equal(db.userById(a).cash, 1500000000007); W.stop && W.stop();
});

test('the gift from Naija Streets: ₦1,000,000 for every account, once, with a ledger line and a card until it is seen', () => {
  const f = file(); let db = openDb(f); const a = person(db, 'Ada', 250000), b = person(db, 'Bayo', 0), v = db.raw.prepare('PRAGMA user_version').get().user_version;
  db.raw.exec(`DROP TABLE gift; PRAGMA user_version=${v - 1}`); db.raw.close();   // as it was before the gift
  db = openDb(f); assert.equal(db.userById(a).cash, 1250000); assert.equal(db.userById(b).cash, 1000000); assert.deepEqual({ ...db.raw.prepare("SELECT d, bal FROM ledger WHERE uid=? AND k='gift'").get(a) }, { d: 1000000, bal: 1250000 });
  assert.deepEqual(db.giftOf(a), { n: 1000000, w: 0 }); db.giftTold(a); assert.equal(db.giftOf(a), null); assert.ok(db.giftOf(b));
  db.raw.exec(`PRAGMA user_version=${v - 1}`); db.raw.close(); db = openDb(f); assert.equal(db.userById(a).cash, 1250000, 'never twice'); const c = person(db, 'Chi', 1010000); db.giftAdd(c, 1000000); assert.deepEqual(db.giftOf(c), { n: 1000000, w: 1 });
  db.deleteUser(c); assert.equal(db.giftOf(c), null); db.raw.close();
});
