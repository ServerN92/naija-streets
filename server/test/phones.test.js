// The phone report: what is let in, what is never kept, the flood guard, and what the owner sees.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { openDb } from '../src/db.js';
import { createPhones, clean, PH } from '../src/phones.js';
import { createAdmin } from '../src/admin.js';
const good = { k: 'run', os: 'ios', ver: '17.5', dev: 'iPhone', gpu: 'Apple GPU', mem: 0, scr: '390x844@3', br: 'Safari', ed: 'iphone', lvl: 'low', auto: 1, ease: 1, fps: 28.44, m: 2, p: 'Oja Market', b: 'ba93b6b742' };
test('only known fields come in, short and clean; a name or anything else sent along is dropped', () => {
  const c = clean({ ...good, name: 'Tunde', email: 'a@b.c', dev: '<img src=x onerror=1>' + 'x'.repeat(200), p: 'a@b.com <b>', scr: 'x"y' }); assert.equal(c.name, undefined); assert.equal(c.email, undefined);
  assert.ok(c.dev.length <= 32 && !/[<>=]/.test(c.dev)); assert.ok(!/[@<>]/.test(c.p)); assert.equal(c.scr, ''); assert.equal(c.fps, 28.4);
  for (const bad of [null, 5, 'x', [], {}, { k: '__proto__' }, { k: 'toString' }, { ...good, k: 'other' }]) assert.equal(clean(bad), null); const w = clean({ k: 'closed', fps: 'NaN', m: 1e9, ease: -4 }); assert.equal(w.fps, null); assert.equal(w.m, 1440); assert.equal(w.ease, 0);
});
test('the table has no place for a name, an account or an address; one address cannot flood it; old reports go', () => {
  const db = openDb(':memory:'); let t = 1e12; const P = createPhones({ db, now: () => t }); const cols = db.raw.prepare('PRAGMA table_info(phone_rep)').all().map(c => c.name); for (const no of ['ip', 'uid', 'name', 'email', 'user', 'ua']) assert.ok(!cols.includes(no), no);
  let n = 0; for (let i = 0; i < 300; i++) if (P.add(good, '1.1.1.1')) n++; assert.ok(n >= 60 && n < 70, 'got ' + n); assert.equal(P.add(good, '2.2.2.2'), true); t += PH.keep + 1; for (let i = 0; i < 400; i++) P.add({ ...good, k: 'closed' }, 'ip' + i); assert.equal(db.raw.prepare('SELECT COUNT(*) n FROM phone_rep WHERE t < ?').get(t - PH.keep).n, 0);
});
test('over the web: good ones stored, strangers and big ones refused; only the owner can read them', async () => {
  const db = openDb(':memory:'), P = createPhones({ db }), world = { isOnline: () => false, online: 0, park: { state: null }, biz: { all: () => [] } }, admin = createAdmin({ db, world, token: 'test-owner-key', phones: P });
  const srv = http.createServer((q, r) => { const u = new URL(q.url, 'http://x'); if (u.pathname.startsWith('/admin') && admin.handle(q, r, u, 'ip')) return; P.handle(q, r, 'ip', q.headers.origin !== 'https://evil.example'); }); await new Promise(f => srv.listen(0, '127.0.0.1', f)); const U = `http://127.0.0.1:${srv.address().port}`;
  try { const post = (body, h = {}) => fetch(U + '/phone', { method: 'POST', body, headers: { 'Content-Type': 'text/plain', ...h } }).then(r => r.status, () => 'cut');
    assert.equal(await post(JSON.stringify(good)), 204); assert.equal(await post(JSON.stringify({ ...good, k: 'closed', m: 6, p: 'Oja Market' })), 204); assert.equal(await post('not json'), 204); assert.equal(await post(JSON.stringify(good), { Origin: 'https://evil.example' }), 403); assert.ok([413, 'cut'].includes(await post('x'.repeat(9000)))); assert.equal((await fetch(U + '/phone')).status, 405);
    assert.equal(db.raw.prepare('SELECT COUNT(*) n FROM phone_rep').get().n, 2); assert.equal((await fetch(U + '/admin/api/phones')).status, 401); const r = await (await fetch(U + '/admin/api/phones?days=7', { headers: { Authorization: 'Bearer test-owner-key' } })).json();
    assert.equal(r.sum[0].runs, 1); assert.equal(r.sum[0].closed, 1); assert.equal(r.place[0].p, 'Oja Market'); assert.equal(r.last.length, 1); const page = await (await fetch(U + '/admin')).text(); assert.match(page, /api\('phones\?days=/);
    const js = page.match(/<script>([\s\S]*)<\/script>/)[1]; new Function(js);   // (the page's own code must at least read)
  } finally { srv.close(); srv.closeAllConnections(); }
});
