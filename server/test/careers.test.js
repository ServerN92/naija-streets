// The owner's Careers page: first to start, first to the top, who is there now and who is next.
import test from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { createWorld } from '../src/world.js';

const D = 864e5, made = (n, t0 = Date.now()) => { const db = openDb(':memory:'), id = []; for (let i = 0; i < n; i++) id.push(Number(db.raw.prepare("INSERT INTO users(name,lname,salt,hash,created,seen) VALUES(?,?,x'00',x'00',?,?)").run('P' + i, 'p' + i, t0 - 50 * D, t0).lastInsertRowid)); return { db, id, t: t0, put: (T, u, d) => db.raw.prepare(`INSERT INTO ${T}(uid,data) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET data=excluded.data`).run(u, JSON.stringify(d)) }; };
const open = db => { const w = createWorld({ db, mail: { on: false }, log() { } }); return { w, get: c => w.careers.list().rows.find(x => x.c === c) }; };

test('what happened before is read from what the game kept, and unknown days stay unknown', () => {
  const M = made(4), { db, id, t, put } = M; open(db).w.stop(); db.raw.exec('DELETE FROM career; DELETE FROM career_from');
  const pay = (u, k, at) => db.raw.prepare('INSERT INTO ledger(uid,t,d,held,bal,k) VALUES(?,?,1,0,1,?)').run(u, at, k);
  pay(id[1], 'bank salary', t - 9 * D); pay(id[0], 'bank salary', t - 5 * D); pay(id[0], 'manager bonus', t - 4 * D); put('banker', id[0], { on: 1, sh: 9, b: 0, h: 1, t }); put('banker', id[1], { on: 1, sh: 30, b: 1, t }); put('banker', id[2], { on: 1, sh: 3, b: 1, h: 1, t });
  db.lifePut(id[3], { jp: { okada: 70 } }); put('law', id[2], { cop: 1, joined: t - 3 * D, arrests: 2 });
  const { w, get } = open(db), b = get('banker');
  assert.deepEqual(b.start.map(x => x.name), ['P1', 'P0', 'P2']); assert.equal(b.start[0].t, t - 9 * D); assert.equal(b.start0, 1); assert.equal(b.top[0].name, 'P0'); assert.equal(b.top[0].t, t - 4 * D); assert.equal(b.top0, 1);
  assert.equal(b.nowN, 2); assert.deepEqual(b.next.map(x => x.name), ['P1']);
  const o = get('okada'); assert.deepEqual(o.start.map(x => [x.name, x.t]), [['P3', null]]); assert.equal(o.tops, 0); assert.equal(get('police').start[0].t, t - 3 * D); w.stop();
});

test('from now on the day is written when it happens, and only once', () => {
  const { db, id } = made(2), { w, get } = open(db); db.lifePut(id[0], { jp: { farmer: 2, seller: 399 } }); w.careers.see(id[0]);
  const a = db.raw.prepare("SELECT t0 FROM career WHERE uid=? AND c='farmer'").get(id[0]).t0; assert.ok(Date.now() - a < 5000); w.careers.see(id[0]); assert.equal(db.raw.prepare("SELECT t0 FROM career WHERE uid=? AND c='farmer'").get(id[0]).t0, a);
  db.lifePut(id[0], { jp: { farmer: 2, seller: 400 } }); w.careers.see(id[0]); const s = get('seller'); assert.equal(s.top[0].name, 'P0'); assert.ok(s.top[0].t); assert.equal(s.now[0].name, 'P0');
  db.lifePut(id[0], { jp: {} }); w.careers.see(id[0]); assert.equal(db.raw.prepare("SELECT top FROM career WHERE uid=? AND c='seller'").get(id[0]).top, 1, 'a first stays a first'); w.stop();
});

test('the boss of a workplace, and the best worker behind', () => {
  const { db, id, t } = made(3), rec = (u, wp, days) => db.raw.prepare('INSERT INTO work(uid,p,last,data) VALUES(?,?,?,?)').run(u, 'okada', t, JSON.stringify({ days, wk: Math.floor((t + 3600e3 - 4 * D) / (7 * D)), wp, last: t, held: u === id[0] ? 1 : 0 }));
  open(db).w.stop(); db.raw.exec('DELETE FROM career; DELETE FROM career_from');
  rec(id[0], 50, 9); rec(id[1], 30, 4); rec(id[2], 35, 4); for (const u of id) db.lifePut(u, { jp: { okada: u === id[2] ? 20 : 100 } });
  db.raw.prepare("INSERT INTO work_seat(p,data) VALUES('okada',?) ON CONFLICT(p) DO UPDATE SET data=excluded.data").run(JSON.stringify({ uid: id[0], n: 'P0', since: t - D, wk: 1e9, terms: 1, sd: '', sn: 0 }));
  const { w, get } = open(db), o = get('okada'); assert.equal(o.top[0].name, 'P0'); assert.equal(o.top[0].t, t - D); assert.equal(o.now[0].name, 'P0');
  assert.deepEqual(o.next.map(x => [x.name, x.ok]), [['P1', true], ['P2', false]]); assert.match(o.next[1].x, /rank still too low/); w.stop();
});

test('teachers, hotel workers and club bouncers are on the page too', () => {
  const { db, id } = made(3), { w, get } = open(db), put = (tb, u, d) => db.raw.prepare(`INSERT INTO ${tb}(uid,data) VALUES(?,?)`).run(u, JSON.stringify(d));
  put('hoteljob', id[0], { on: 1, sh: 72 }); put('hoteljob', id[1], { on: 1, sh: 5 }); put('bouncer', id[2], { on: 1, sh: 3 }); put('teacher', id[1], { on: 1, c: 2, all: 6 }); for (const u of id) w.careers.see(u);
  const h = get('hotel'), b = get('bouncer'), t = get('teacher'); assert.equal(h.top[0].name, 'P0'); assert.equal(h.now[0].name, 'P0'); assert.deepEqual(h.next.map(x => [x.name, x.x]), [['P1', 'Room Cleaner, 5 shifts']]);
  assert.deepEqual(b.next.map(x => [x.name, x.x]), [['P2', 'Bouncer, 3 nights']]); assert.equal(b.tops, 0); assert.equal(t.next[0].name, 'P1'); w.stop();
});
