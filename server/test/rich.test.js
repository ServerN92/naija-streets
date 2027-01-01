// The rich list: worth, titles, news, and nobody types themselves a mansion.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDb } from '../src/db.js';
import { createWorld, PROTO } from '../src/world.js';
import { tierOf, TIERS } from '../src/rich.js';
import { newToken, tokenHash } from '../src/auth.js';

const add = (db, name, cash) => db.addUser({ name, salt: Buffer.from('s'), hash: Buffer.from('h'), now: 1, cash });
async function enter(W, db, uid) {
  const got = [], on = {}, tok = newToken(); db.addSession(tokenHash(tok), uid, Date.now());
  const ws = { open: true, backlog: 0, alive: true, on: (k, f) => { on[k] = f; }, send: s => got.push(JSON.parse(s)), close() { this.open = false; }, ping() {} };
  W.join(ws, '1.1.1.1'); const say = o => on.message(JSON.stringify(o)); await say({ t: 'hi', v: PROTO, tok });
  return { say, got, last: t => got.filter(m => m.t === t).pop(), bye: () => on.close() };
}

test('the titles', () => { assert.deepEqual([0, 999999, 1e6, 5e7, 1e9, 5e10, 1e12, 9e13].map(tierOf), [0, 0, 1, 2, 3, 4, 5, 5]); assert.equal(TIERS.length, 6); });

test('worth counts what was really paid for; the news goes to everybody once; the list', async () => {
  const db = openDb(':memory:'), W = createWorld({ db }), a = add(db, 'Dangote', 2000000000), b = add(db, 'Liar', 5000);
  const B = await enter(W, db, b), A = await enter(W, db, a);
  assert.equal(A.last('rme').w, 2000000000); assert.deepEqual(B.last('rnew'), { t: 'rnew', n: 'Dangote', k: 3 });
  await B.say({ t: 'rich', a: 'own', p: 9e13 }); assert.equal(B.last('rme').w, 5000, 'a claimed mansion never paid for counts nothing'); assert.equal(B.last('rme').k, 0);
  await A.say({ t: '$', d: -1500000000, s: 1 }); await A.say({ t: 'rich', a: 'own', p: 1500000000 }); assert.equal(A.last('rme').w, 2000000000, 'a house bought is still worth');
  const news = B.got.filter(m => m.t === 'rnew').length; W.slow(); assert.equal(B.got.filter(m => m.t === 'rnew').length, news, 'told once');
  await B.say({ t: 'rich', a: 'own', p: NaN }); await B.say({ t: 'rich', a: 'own', p: -5 }); await B.say({ t: 'rich', a: 'own', p: 'x' }); assert.equal(B.last('rme').w, 5000);
  await B.say({ t: 'rich', a: 'list' }); const l = B.last('rls'); assert.deepEqual(l.l, [{ n: 'Dangote', w: 2000000000, k: 3, on: 1 }]); assert.equal(l.me, 2);
  A.bye(); await B.say({ t: 'rich', a: 'list' }); assert.equal(B.last('rls').l[0].on, 0); assert.equal(B.last('rls').l[0].w, 2000000000, 'kept after they leave');
  db.setBlock(a, true, 0, 'x'); await B.say({ t: 'rich', a: 'list' }); assert.equal(B.last('rls').l.length, 0, 'a blocked account is not shown');
  db.deleteUser(a); assert.equal(db.raw.prepare('SELECT COUNT(*) n FROM rich WHERE uid=?').get(a).n, 0); W.stop();
});

test('an old account: its old houses count, quietly, and only as far as its old earnings go', async () => {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ns-rich-')), 't.db'); let db = openDb(f); const a = add(db, 'Old', 100000);
  db.log(a, 5, 30000000, 0, 30000000, 'play'); db.raw.exec('INSERT OR IGNORE INTO gift(uid, n) SELECT id, 0 FROM users'); db.raw.exec('DROP TABLE rich; DROP TABLE before10; PRAGMA user_version=9'); db.close();
  db = openDb(f); const W = createWorld({ db }), A = await enter(W, db, a); assert.equal(A.last('rme').w, 1000000);
  await A.say({ t: 'rich', a: 'own', p: 800000000 * 2 }); assert.equal(A.last('rme').w, 1601000000); assert.equal(A.last('rme').k, 3); assert.equal(A.last('rme').up, undefined); assert.equal(A.last('rnew'), undefined, 'not news');
  await A.say({ t: 'rich', a: 'own', p: 9e13 }); assert.equal(A.last('rme').w, 3451000000, 'capped by the old earnings'); W.stop(); db.close();
});
