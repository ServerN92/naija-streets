// Devices, country, the news choice and the owner's messages.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { openDb } from '../src/db.js';
import { createContacts, countryOf, cleanDev, cleanMsg, CT, GIFT } from '../src/contacts.js';
import { createControl } from '../src/control.js';
import { createAdmin } from '../src/admin.js';
import { phoneName } from '../src/models.js';
const T = 1.8e12, DAY = 864e5;
function setup() {
  const db = openDb(':memory:'), online = new Map(), clock = { t: T }, ages = {}; let n = 0;
  const c = createContacts({ db, now: () => clock.t, ctx: { online, send: (C, o) => C.got.push(o), age: id => ages[id] || 0 } });
  const mk = (name, email = '', created = T - 30 * DAY) => { const id = db.addUser({ name, salt: Buffer.from('s'), hash: Buffer.from('h'), email, now: created, cash: ++n }); return id; };
  const join = id => { const C = { user: { id }, got: [] }; online.set(id, C); c.hello(C); return C; };
  const world = { conns: 0, contacts: c, get online() { return online.size; }, get onlineIds() { return [...online.keys()]; }, isOnline: id => online.has(id) };
  return { db, c, clock, ages, mk, join, online, world, ctl: createControl({ db, world, now: () => clock.t }) };
}
const TECNO = { a: 'dev', os: 'android', dev: 'TECNO KJ5', ver: '13', br: 'Chrome', scr: '360x800@2', tz: 'Africa/Lagos' };
const IPH = { a: 'dev', os: 'ios', dev: 'iPhone', ver: '18.5', br: 'Safari', scr: '393x852@3', tz: 'Europe/London' };

test('phone names: shop names, short lists for iPhones, the code when nobody knows it', () => {
  assert.equal(phoneName('android', 'TECNO KJ5'), 'Tecno Spark 20'); assert.equal(phoneName('android', 'SM-A155F'), 'Samsung Galaxy A15'); assert.equal(phoneName('android', 'SM-A155M'), 'Samsung Galaxy A15');
  assert.equal(phoneName('android', 'NEWPHONE 1'), 'NEWPHONE 1'); assert.equal(phoneName('android', 'K'), 'Android phone'); assert.equal(phoneName('android', ''), 'Android phone'); assert.equal(phoneName('android', '__proto__'), '__proto__');
  assert.equal(phoneName('ios', 'iPhone', '393x852@3', '18.5'), 'iPhone 14 Pro, 15, 15 Pro or 16'); assert.equal(phoneName('ios', 'iPhone', '414x896@2', '26.1'), 'iPhone 11'); assert.equal(phoneName('ios', 'iPhone', '1x1@1'), 'iPhone'); assert.equal(phoneName('ios', 'iPad'), 'iPad');
  assert.equal(phoneName('windows'), 'Windows computer'); assert.equal(phoneName('constructor'), 'Other device');
});
test('country from the clock setting, and nothing for made-up ones', () => {
  assert.equal(countryOf('Africa/Lagos'), 'Nigeria'); assert.equal(countryOf('Africa/Accra'), 'Ghana'); assert.equal(countryOf('Europe/London'), 'United Kingdom'); assert.equal(countryOf('Asia/Kolkata'), 'India'); assert.equal(countryOf('America/New_York'), 'United States');
  for (const z of ['UTC', '', null, {}, 'Africa/Nowhere', '<b>/x', 'Etc/GMT-1', 'A'.repeat(500)]) assert.equal(countryOf(z), '');
});
test('only known, short and clean things about a device are kept', () => {
  const d = cleanDev({ os: 'evil', dev: '<img src=x>' + 'a'.repeat(99), ver: 13, br: '"x"', scr: 'big', tz: 'x', ip: '1.2.3.4', gps: [6, 3] });
  assert.deepEqual(Object.keys(d), ['os', 'code', 'ver', 'br', 'scr', 'ct']); assert.equal(d.os, 'other'); assert.ok(d.code.length <= 32 && !/[<>=]/.test(d.code)); assert.equal(d.scr, ''); assert.equal(cleanDev(null), null);
});
test('the newest device is the one shown; old ones stay in the list, five at most', () => {
  const { c, clock, mk, join, ctl } = setup(), a = mk('Ada', 'ada@x.test');
  c.handle(join(a), TECNO); clock.t += 1000; const C = join(a); c.handle(C, IPH); c.handle(C, TECNO);   // the second word in one visit does not count
  assert.deepEqual(c.devs(a).map(d => [d.name, d.ct]), [['iPhone 14 Pro, 15, 15 Pro or 16', 'United Kingdom'], ['Tecno Spark 20', 'Nigeria']]);
  assert.equal(ctl.players({ os: 'ios' }).n, 1); assert.equal(ctl.players({ os: 'android' }).n, 0); assert.equal(ctl.players({ ct: 'United Kingdom' }).n, 1); assert.equal(ctl.players({ ct: 'Nigeria' }).n, 0); assert.equal(ctl.players({ os: '__proto__' }).n, 1);
  for (let i = 0; i < 9; i++) { clock.t += 1000; c.handle(join(a), { ...TECNO, dev: 'PHONE ' + i }); } assert.equal(c.devs(a).length, CT.devs); assert.equal(c.devs(a)[0].name, 'PHONE 8');
  clock.t += 1000; c.handle(join(a), { ...TECNO, dev: 'PHONE 6' }); assert.equal(c.devs(a)[0].name, 'PHONE 6'); assert.equal(c.devs(a).length, CT.devs); assert.equal(ctl.players({}).n, 1);
});
test('news: asked once, only with an email, never under 18; the list holds only those who said yes', () => {
  const { c, ages, mk, join, ctl } = setup(), a = mk('Ada', 'ada@x.test'), b = mk('Bola'), y = mk('Young', 'y@x.test'), n = mk('New1', 'n@x.test', T - 1000); ages[y] = 1;
  const A = join(a); assert.equal(A.got[0].ask, 1); assert.equal(A.got[0].fresh, undefined); assert.equal(join(b).got[0].ask, undefined); assert.equal(join(n).got[0].fresh, 1);
  const Y = join(y); assert.equal(Y.got[0].ask, undefined); assert.equal(Y.got[0].no, 1); c.handle(Y, { a: 'news', on: true }); assert.equal(c.news(y), 0);
  c.handle(A, { a: 'news', on: true }); assert.equal(join(a).got[0].ask, undefined); c.handle(join(b), { a: 'news', on: true });
  c.handle(join(n), { a: 'news', on: 'yes' }); assert.equal(c.news(n), 0); assert.equal(c.want(), 1); assert.deepEqual(ctl.players({ group: 'news' }).rows.map(u => u.name), ['Ada']); assert.equal(ctl.groups().find(g => g.k === 'news').n, 1); assert.equal(ctl.groups().find(g => g.k === 'email').n, 3);
  c.handle(join(a), { a: 'news', on: false }); assert.equal(c.want(), 0);
});
test('a message to everybody: now for those online, later for the others, once each, for seven days', () => {
  const { c, clock, mk, join } = setup(), a = mk('Ada'), b = mk('Bola'), d = mk('Dayo'); const A = join(a); c.post('  Big \n\n party\u202e tonight ', 'all'); const id = A.got[1].n[0].id;
  assert.equal(A.got[1].n[0].m, 'Big party tonight'); assert.equal(join(b).got[0].n.length, 1); c.handle(A, { a: 'ok', id }); c.handle(A, { a: 'ok', id }); c.handle(A, { a: 'ok', id: 999 }); c.handle(A, { a: 'ok', id: 'x' });
  assert.equal(join(a).got[0].n.length, 0); assert.equal(c.list()[0].seen, 1); assert.equal(c.list()[0].sent, 3);
  const e = mk('Late', '', clock.t + 5); assert.equal(join(e).got[0].n.length, 0);   // joined after it was sent
  clock.t += 8 * DAY; assert.equal(join(d).got[0].n.length, 0); assert.equal(c.list()[0].live, false);
});
test('a message to those online is not kept for the others; a stopped one disappears', () => {
  const { c, mk, join } = setup(), a = mk('Ada'), b = mk('Bola'), A = join(a), x = c.post('Restart at 11', 'online'), B = join(b); assert.equal(B.got[0].n.length, 0); c.handle(B, { a: 'ok', id: x }); assert.equal(c.list()[0].seen, 0); c.handle(A, { a: 'ok', id: x }); assert.equal(c.list()[0].seen, 1);
  const y = c.post('Oops', 'all'); assert.equal(c.stop(y), true); assert.equal(A.got.at(-1).x, y); assert.equal(c.stop(y), false); assert.equal(join(b).got[0].n.length, 0);
  for (const [m, w] of [['', 'all'], [' \u200b ', 'all'], ['x'.repeat(CT.msg + 1), 'all'], ['hi', 'me'], [{}, 'all']]) assert.throws(() => c.post(m, w), e => typeof e === 'string'); assert.equal(cleanMsg('a\u0000b'), 'a b');
});
test('a deleted account takes its devices, its choice and its reads along', () => {
  const { db, c, mk, join } = setup(), a = mk('Ada', 'a@x.test'), A = join(a); c.handle(A, TECNO); c.handle(A, { a: 'news', on: true }); const id = c.post('Hi', 'all'); c.handle(A, { a: 'ok', id }); db.raw.prepare('DELETE FROM users WHERE id=?').run(a);
  for (const t of ['udev', 'unews', 'notice_seen']) assert.equal(db.raw.prepare(`SELECT COUNT(*) n FROM ${t}`).get().n, 0, t);
});
test('the owner reads the list and writes messages; nobody else can; it is all in the history', async () => {
  const { db, c, mk, join, world } = setup(), a = mk('Ada', 'ada@x.test'), A = join(a); mk('Bola'); c.handle(A, TECNO);
  const admin = createAdmin({ db, world: { ...world, onlineIds: [a], isOnline: () => false, biz: { all: () => [] }, park: { state: null } }, token: 'a-long-test-token' });
  const srv = http.createServer((q, r) => { if (!admin.handle(q, r, new URL(q.url, 'http://x'), '9')) r.end(); }); await new Promise(r => srv.listen(0, '127.0.0.1', r)); const at = `http://127.0.0.1:${srv.address().port}/admin/api/`, H = { Authorization: 'Bearer a-long-test-token' };
  try {
    for (const p of ['list', 'notices', 'users']) assert.equal((await fetch(at + p)).status, 401); assert.equal((await fetch(at + 'notice', { method: 'POST', body: '{"m":"x","who":"all"}' })).status, 401); assert.equal(c.list().length, 0);
    const L = await (await fetch(at + 'list?group=email', { headers: H })).json(); assert.equal(L.rows.length, 1); assert.deepEqual([L.rows[0].email, L.rows[0].dev.name, L.rows[0].dev.ct, L.rows[0].news], ['ada@x.test', 'Tecno Spark 20', 'Nigeria', 0]); assert.ok(!/hash|salt/.test(JSON.stringify(L)));
    const U = await (await fetch(at + 'users?os=android&ct=Nigeria', { headers: H })).json(); assert.equal(U.n, 1); assert.equal(U.rows[0].dev.name, 'Tecno Spark 20'); assert.deepEqual(U.lands, [{ ct: 'Nigeria', n: 1 }]); assert.ok(!/"hash"|"salt"/.test(JSON.stringify(U)));
    const post = b => fetch(at + 'notice', { method: 'POST', headers: H, body: JSON.stringify(b) }); assert.equal((await post({ m: 'Hello Lagos', who: 'all' })).status, 200); assert.equal((await post({ m: '', who: 'all' })).status, 400); assert.equal((await post({ stop: 'x' })).status, 400);
    const N = await (await fetch(at + 'notices', { headers: H })).json(); assert.equal(N.rows[0].m, 'Hello Lagos'); assert.equal(N.all, 2); assert.equal((await post({ stop: N.rows[0].id })).status, 200); assert.equal((await post({ stop: N.rows[0].id })).status, 400);
    const G = (await (await fetch(at + 'log', { headers: H })).json()).rows.map(x => x.a + ': ' + x.detail); assert.deepEqual(G, ['unnotice: message 1', 'notice: to everybody: Hello Lagos', 'list: 1 player']);
  } finally { srv.close(); }
});
test('money from the owner comes with a message: at once when they play, or when they come back, until they say OK', () => {
  const s = setup(), a = s.mk('Ada'), b = s.mk('Bola'), A = s.join(a); A.got.length = 0;
  assert.equal(s.c.giftText('  '), GIFT); assert.equal(s.c.giftText('Well\n done!'), 'Well done!'); assert.throws(() => s.c.giftText('x'.repeat(CT.msg + 1)));
  const g = s.c.gift(a, 50000, GIFT); assert.deepEqual(A.got, [{ t: 'nw', g: [{ id: g, n: 50000, m: GIFT }] }]);
  { const z = s.c.gift(a, 0, 'Hello, only you'); assert.deepEqual(A.got.pop(), { t: 'nw', g: [{ id: z, n: 0, m: 'Hello, only you' }] }); assert.equal(s.c.ones()[0].m, 'Hello, only you'); }
  s.c.gift(b, 700, 'For you'); s.clock.t += 40 * DAY; let B = s.join(b); assert.equal(B.got[0].g.length, 1); assert.equal(B.got[0].g[0].n, 700);
  s.c.handle(A, { a: 'got', id: B.got[0].g[0].id }); assert.equal(s.c.gifts(b)[0].seen, null, 'nobody else can press OK for them');
  s.c.handle(B, { a: 'got', id: B.got[0].g[0].id }); assert.equal(s.c.gifts(b)[0].seen, s.clock.t); B = s.join(b); assert.equal(B.got[0].g.length, 0);
});
