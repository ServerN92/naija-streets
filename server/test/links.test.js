// Password links: they work once, for a day, for one player; nobody can read them back; and a changed password signs everybody else out.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import { openDb } from '../src/db.js';
import { createLinks, LINK } from '../src/links.js';
import { createAdmin } from '../src/admin.js';
import { hashPass, checkPass, newToken, tokenHash } from '../src/auth.js';
async function setup() {
  const db = openDb(':memory:'), kicked = [], clock = { t: 1.8e12 }, none = () => [];
  const world = { online: 0, conns: 0, onlineIds: [], isOnline: () => false, kick: (id, why) => { kicked.push([id, why]); return true; }, park: { state: null }, biz: { all: none }, law: { info: () => ({ cop: false, arrests: 0 }) }, dance: { list: none } };
  const mk = async name => db.addUser({ name, ...await hashPass('old-pass-1'), email: '', now: clock.t, cash: 0 });
  return { db, kicked, clock, world, mk, L: createLinks({ db, world, now: () => clock.t }), can: async (id, p) => { const u = db.userById(id); return checkPass(p, u.salt, u.hash); } };
}
test('a link sets the password once, signs the other phones out and is written in the history without its secret', async () => {
  const { db, L, mk, can, kicked, clock } = await setup(), a = await mk('Ada'), b = await mk('Bola'); db.addSession(tokenHash(newToken()), a, clock.t); db.addSession(tokenHash(newToken()), b, clock.t);
  const { k } = L.make(a); assert.equal(L.whose(k).name, 'Ada'); assert.ok(await can(a, 'old-pass-1'), 'the old password works until a new one is saved');
  for (const bad of ['', 'short', '123456', 'ada', 'x'.repeat(73)]) assert.ok((await L.save(k, bad)).e, bad); assert.ok(L.of(a), 'a refused password does not use the link up');
  assert.deepEqual(await L.save(k, 'new-pass-2'), { ok: 1, name: 'Ada' }); assert.ok(await can(a, 'new-pass-2')); assert.ok(!await can(a, 'old-pass-1')); assert.ok(await can(b, 'old-pass-1'));
  assert.deepEqual(db.raw.prepare('SELECT uid FROM sessions').all().map(x => x.uid), [b]); assert.equal(kicked[0][0], a);
  assert.ok((await L.save(k, 'thief-pass-3')).old); assert.ok(await can(a, 'new-pass-2')); const log = db.raw.prepare('SELECT * FROM admin_log').all(); assert.equal(log[0].a, 'newpass'); assert.ok(!JSON.stringify(log).includes(k) && !JSON.stringify(log).includes('new-pass-2'));
});
test('two phones pressing Save at the same moment: only one wins', async () => {
  const { L, mk, can } = await setup(), a = await mk('Ada'), { k } = L.make(a), r = await Promise.all([L.save(k, 'first-pass'), L.save(k, 'second-pass')]);
  assert.equal(r.filter(x => x.ok).length, 1); assert.equal(await can(a, r[0].ok ? 'first-pass' : 'second-pass'), true);
});
test('too old, replaced, cancelled, made up, or the password changed another way: the link is dead', async () => {
  const { db, L, mk, clock } = await setup(), a = await mk('Ada'); const one = L.make(a).k, two = L.make(a).k; assert.equal(L.whose(one), null); assert.ok(L.whose(two));
  assert.equal(L.drop(a), true); assert.equal(L.drop(a), false); assert.equal(L.whose(two), null);
  const three = L.make(a).k; clock.t += LINK.life - 1; assert.ok(L.whose(three)); clock.t += 1; assert.equal(L.whose(three), null); assert.ok((await L.save(three, 'late-pass')).old); assert.equal(L.list().length, 0);
  const four = L.make(a).k, h = await hashPass('changed-it-myself'); db.setPass(a, h.salt, h.hash); assert.equal(L.whose(four), null);
  for (const bad of [null, undefined, 5, {}, [], '', 'x', 'a'.repeat(43), "' OR 1=1 --".padEnd(43, 'x')]) assert.equal(L.whose(bad), null);
  const five = L.make(a).k; db.deleteUser(a); assert.equal(L.whose(five), null); assert.equal(db.raw.prepare('SELECT COUNT(*) n FROM pass_link').get().n, 0);
});
test('the database never holds a working link', async () => {
  const { db, L, mk } = await setup(), a = await mk('Ada'), { k } = L.make(a), row = db.raw.prepare('SELECT * FROM pass_link').get(); assert.equal(Buffer.from(row.th).length, 32); assert.ok(!Buffer.from(row.th).toString('latin1').includes(k)); assert.equal(L.whose(Buffer.from(row.th).toString('base64url')), null);
});
test('over the web: the owner makes one, the player uses it; strangers cannot make, list or flood', async () => {
  const { db, L, world, mk, can } = await setup(), a = await mk('Ada'), admin = createAdmin({ db, world, token: 'test-owner-key', links: L, site: 'https://game.example/' });
  const srv = http.createServer((q, r) => { const u = new URL(q.url, 'http://x'); if (u.pathname.startsWith('/admin') && admin.handle(q, r, u, 'ip')) return; L.handle(q, r, q.headers['x-ip'] || 'ip', q.headers.origin !== 'https://evil.example'); }); await new Promise(f => srv.listen(0, '127.0.0.1', f));
  const U = `http://127.0.0.1:${srv.address().port}`, H = { Authorization: 'Bearer test-owner-key' }, act = (b, h = H) => fetch(U + '/admin/api/act', { method: 'POST', headers: h, body: JSON.stringify(b) });
  const post = (o, h = {}) => fetch(U + '/newpass', { method: 'POST', headers: { 'Content-Type': 'text/plain', ...h }, body: typeof o === 'string' ? o : JSON.stringify(o) });
  try {
    assert.equal((await act({ id: a, a: 'link' }, {})).status, 401); assert.equal((await fetch(U + '/admin/api/links')).status, 401); assert.equal(L.of(a), null);
    const r = await (await act({ id: a, a: 'link' })).json(), k = r.link.split('#')[1]; assert.equal(r.link, 'https://game.example/reset/#' + k); assert.ok(r.user.link.exp > 0); assert.ok(!JSON.stringify(r.user).includes(k));
    const l = await (await fetch(U + '/admin/api/links', { headers: H })).text(); assert.ok(l.includes('"Ada"') && !l.includes(k)); assert.ok(!(await (await fetch(U + '/admin/api/log', { headers: H })).text()).includes(k)); assert.equal((await (await fetch(U + '/admin/api/stats', { headers: H })).json()).links, 1);
    assert.equal((await post({ k }, { Origin: 'https://evil.example' })).status, 403); assert.equal((await fetch(U + '/newpass')).status, 405); for (const bad of ['', 'null', '[]', '{', '{"k":5}', { k: 'nope' }]) assert.equal((await post(bad)).status, 400, JSON.stringify(bad));
    assert.equal(await post('x'.repeat(5000)).then(x => x.status, () => 413), 413); assert.deepEqual(await (await post({ k })).json(), { name: 'Ada' }); assert.equal((await post({ k, p: ['a'] })).status, 400); assert.equal((await post({ k, p: null })).status, 400);
    assert.deepEqual(await (await post({ k, p: 'brand-new-9' })).json(), { ok: 1, name: 'Ada' }); assert.ok(await can(a, 'brand-new-9')); assert.equal((await post({ k })).status, 400);
    let last; for (let i = 0; i < 45; i++) last = (await post({ k: 'x' }, { 'x-ip': 'flood' })).status; assert.equal(last, 429); await act({ id: a, a: 'link' }); assert.equal((await (await act({ id: a, a: 'unlink' })).json()).user.link, null);
  } finally { srv.close(); srv.closeAllConnections(); }
});
test('the page players see: its code reads, and it may talk only to the game server', () => {
  const s = fs.readFileSync(new URL('../../reset/index.html', import.meta.url), 'utf8'); new Function('return async()=>{' + s.match(/<script>([\s\S]*)<\/script>/)[1] + '}'); assert.match(s, /connect-src https:\/\/game\.naijastreet\.app http:\/\/localhost:8080 http:\/\/127\.0\.0\.1:8080;/); assert.match(s, /name="referrer" content="no-referrer"/);
});
