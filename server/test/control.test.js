// The owner's page: groups, search, the city's money, the server's health; and that none of it opens without the key.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { openDb } from '../src/db.js';
import { createControl, GROUPS } from '../src/control.js';
import { createAdmin } from '../src/admin.js';
const T = 1.8e12, DAY = 864e5;
function setup() {
  const db = openDb(':memory:'), on = []; const world = { online: 0, conns: 0, get onlineIds() { return on; }, isOnline: id => on.includes(id) };
  const mk = (name, created, seen, cash = 0, email = '') => { const id = db.addUser({ name, salt: Buffer.from('s'), hash: Buffer.from('h'), email, now: T - created * DAY, cash }); db.seen(id, T - seen * DAY); return id; };
  return { db, on, world, mk, c: createControl({ db, world, now: () => T }) };
}
const names = r => r.rows.map(u => u.name).sort();
test('each player falls in the right groups, and the counts agree with the lists', () => {
  const { db, on, mk, c } = setup(); const a = mk('Ada', 0.5, 0), b = mk('Bola', 3, 2), d = mk('Dayo', 100, 40), e = mk('Efe', 90, 60);
  on.push(a); db.setBlock(b, 1, 0, 'x'); db.setBlock(d, 0, T + DAY, 'y'); db.setBlock(e, 0, T - 1, 'over'); db.setFrozen(e, true);
  const want = { all: ['Ada', 'Bola', 'Dayo', 'Efe'], online: ['Ada'], new1: ['Ada'], new7: ['Ada', 'Bola'], active7: ['Ada', 'Bola'], email: [], news: [], quiet: ['Dayo', 'Efe'], blocked: ['Bola', 'Dayo'], frozen: ['Efe'] };
  assert.deepEqual(Object.keys(want), Object.keys(GROUPS));
  for (const g of c.groups()) { assert.deepEqual(names(c.players({ group: g.k })), want[g.k], g.k); assert.equal(g.n, want[g.k].length, g.k); }
  assert.equal(c.players({ group: '__proto__', sort: 'constructor' }).n, 4);
});
test('counts are zero, not empty, when nobody has signed up', () => { for (const g of setup().c.groups()) assert.equal(g.n, 0); });
test('men and women: counted from the character they chose, and the filter gives the same people', () => {
  const { db, on, mk, c } = setup(); const a = mk('Ada', 0.5, 0), b = mk('Bola', 3, 2), d = mk('Dayo', 100, 40), e = mk('Efe', 90, 60), g = mk('Gozi', 1, 1); mk('Hauwa', 50, 1);
  for (const [id, look] of [[a, '{"c":"p_ada","g":"f"}'], [b, '{"c":"p_dayo","g":"m"}'], [d, '{"c":"p_dayo","g":"m"}'], [e, 'not json'], [g, '{"c":"p_dayo","g":"x"}']]) db.setLook(id, look); on.push(a);
  assert.deepEqual(c.sexes(), { all: { m: 2, f: 1, none: 3 }, online: { m: 0, f: 1, none: 0 }, week: { m: 1, f: 1, none: 2 }, new7: { m: 1, f: 1, none: 1 } });
  assert.deepEqual(names(c.players({ sx: 'm' })), ['Bola', 'Dayo']); assert.deepEqual(names(c.players({ sx: 'f' })), ['Ada']); assert.deepEqual(names(c.players({ sx: 'none' })), ['Efe', 'Gozi', 'Hauwa']);
  assert.deepEqual(names(c.players({ sx: 'm', group: 'active7', text: 'bo' })), ['Bola']); assert.equal(c.players({ sx: 'constructor' }).n, 6);
  assert.deepEqual(c.everyone({ sx: 'f' }).map(u => [u.name, u.sx]), [['Ada', 'f']]); assert.deepEqual([a, b, e].map(c.sexOf), ['f', 'm', '']);
  assert.deepEqual(setup().c.sexes().all, { m: 0, f: 0, none: 0 });
});
test('search: part of a name (with _), an email, a number; signs mean nothing special', () => {
  const { mk, c } = setup(); const a = mk('Tunde_1', 1, 1, 5, 'tunde@mail.test'); mk('Tundex1', 1, 1); mk('Bola', 1, 1);
  const f = text => names(c.players({ text }));
  assert.deepEqual(f('tunde_1'), ['Tunde_1']); assert.deepEqual(f('TUNDE'), ['Tunde_1', 'Tundex1']); assert.deepEqual(f('@mail.test'), ['Tunde_1']); assert.deepEqual(f('#' + a), ['Tunde_1']); assert.deepEqual(f('#abc'), []); assert.deepEqual(f('%'), []); assert.deepEqual(f("' OR 1=1 --"), []);
});
test('worth sorts the list; pages do not repeat anybody', () => {
  const { db, mk, c } = setup(); const a = mk('Ada', 1, 1, 10), b = mk('Bola', 1, 1, 500); mk('Chi', 1, 1, 90); db.raw.prepare('INSERT INTO rich(uid, worth) VALUES(?, ?)').run(a, 9000);
  assert.deepEqual(c.players({ sort: 'worth' }).rows.map(u => [u.name, u.worth]), [['Ada', 9000], ['Bola', 500], ['Chi', 90]]);
  assert.equal(new Set([0, 1, 2].map(page => c.players({ sort: 'worth', page, per: 1 }).rows[0].name)).size, 3); assert.ok(b);
});
test('the money page counts what really moved, and lists who claimed too much', () => {
  const { db, mk, c } = setup(); const a = mk('Ada', 9, 0), b = mk('Bola', 9, 0);
  db.log(a, T - 3 * DAY, 700, 0, 700, 'gift'); db.log(a, T - 1000, 1000, 900, 100, 'play'); db.log(a, T - 900, -40, 0, 60, 'play'); db.log(b, T - 800, 300, 0, 300, 'gift');
  const d = c.money(1), w = c.money('7'); assert.equal(c.heldCount(), 1); assert.deepEqual(d.held.map(x => [x.name, x.d, x.n]), [['Ada', 900, 1]]); assert.deepEqual(d.gain.map(x => [x.name, x.d]), [['Bola', 300], ['Ada', 60]]);
  assert.deepEqual(d.kinds.map(x => [x.k, x.i, x.o, x.n]).sort(), [['gift', 300, 0, 1], ['play', 100, 40, 2]]); assert.equal(w.gain[0].d, 760); assert.equal(d.cut, false);
});
test('only the owner reads it; the page itself can be read by a browser; a profile never carries the password', async () => {
  const { db, mk } = setup(); const a = mk('Ada', 1, 1, 50), none = () => [];
  const world = { online: 0, conns: 0, onlineIds: [], isOnline: () => false, park: { state: null }, biz: { all: none }, law: { info: () => ({ cop: false, arrests: 0 }) }, dance: { list: none } };
  const admin = createAdmin({ db, world, token: 'test-owner-key' }), srv = http.createServer((q, r) => { if (!admin.handle(q, r, new URL(q.url, 'http://x'), 'ip')) r.end(); }); await new Promise(f => srv.listen(0, '127.0.0.1', f));
  try { const U = `http://127.0.0.1:${srv.address().port}/admin`, H = { headers: { Authorization: 'Bearer test-owner-key' } };
    for (const p of ['stats', 'users', 'money', 'server', 'links', 'log', 'user?id=' + a]) { assert.equal((await fetch(U + '/api/' + p)).status, 401, p); const r = await fetch(U + '/api/' + p, H), txt = await r.text(); assert.equal(r.status, 200, p); assert.ok(!/"(salt|hash|th)"/.test(txt), p); }
    const l = await (await fetch(U + '/api/users?page=-3&group=nope&sort=nope', H)).json(); assert.equal(l.rows[0].name, 'Ada'); assert.equal(l.groups.length, Object.keys(GROUPS).length);
    const sw = await fetch(U + '-sw.js'); assert.equal(sw.status, 200); assert.match(sw.headers.get('content-type'), /javascript/); new Function(await sw.text());
    for (let i = 0; i < 40; i++) mk('Extra_' + i, 1, 1); const big = await fetch(U + '/api/users', { headers: { ...H.headers, 'Accept-Encoding': 'br' } }); assert.equal(big.headers.get('content-encoding'), 'br'); assert.equal((await big.json()).rows.length, 41); assert.ok(!(await (await fetch(U)).text()).includes('__MAPV__')); const mj = await fetch(U + '/map.json?v=1'); assert.equal(mj.status, 200); assert.ok((await mj.json()).areas.length);
    const page = await (await fetch(U)).text(); new Function(page.match(/<script>([\s\S]*)<\/script>/)[1]);
  } finally { srv.close(); srv.closeAllConnections(); }
});
