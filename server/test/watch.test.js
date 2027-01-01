// The owner's page: what happened to a player, every money change with its reason, police cases and giving the money back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { createWorld, PROTO } from '../src/world.js';
import { createAdmin } from '../src/admin.js';
import { cleanWhy, createWatch, WT } from '../src/watch.js';

const wait = ms => new Promise(r => setTimeout(r, ms));
function line() { const H = {}, got = []; return { open: true, alive: true, got, send: s => got.push(JSON.parse(s)), on: (k, f) => { (H[k] ||= []).push(f); }, close() { this.open = false; for (const f of H.close || []) f(); }, ping() { }, say: m => { for (const f of H.message || []) f(typeof m === 'string' ? m : JSON.stringify(m)); } }; }
async function city() {
  const db = openDb(':memory:'), world = createWorld({ db, mail: { on: false }, log() { } }), admin = createAdmin({ db, world, token: 'k'.repeat(20), log() { } });
  const enter = async (u, ip) => { const ws = line(); world.join(ws, ip); ws.say({ t: 'reg', u, p: 'okada-rider-7', e: u.toLowerCase() + '@example.com', dob: '1999-01-01' }); for (let i = 0; i < 60 && !ws.got.some(m => m.t === 'me'); i++) await wait(25); const me = ws.got.find(m => m.t === 'me'); assert.ok(me, JSON.stringify(ws.got)); return { ws, uid: me.uid, pid: me.id, cash: () => db.userById(me.uid).cash }; };
  const ask = (p, body, key = 'k'.repeat(20)) => new Promise(r => { const q = { headers: { authorization: 'Bearer ' + key }, method: body ? 'POST' : 'GET', on(k, f) { if (k === 'data' && body) f(JSON.stringify(body)); if (k === 'end') setTimeout(f, 0); }, destroy() { } }; let code; admin.handle(q, { writeHead: c => { code = c; }, end: s => r({ code, d: JSON.parse(s) }) }, new URL('http://x/admin/api/' + p), '9.9.9.9'); });
  return { db, world, enter, ask };
}

test('money changes carry their reason, and the lines add up to the pocket', async () => {
  const { db, world, enter, ask } = await city(), A = await enter('Amaka', '1.1.1.1'), start = A.cash(); let s = 0;
  const pay = (d, o = {}) => A.ws.say({ t: '$', d, s: ++s, e: 'x', ...o });
  pay(-1500, { w: 'MAMA PUT · Jollof rice' }); pay(-500, { w: 'MAMA PUT · Jollof rice' }); pay(-700); pay(900, { j: 'okada' }); pay(300, { w: 'Football <b>' }); world.slow();
  const L = db.raw.prepare("SELECT d, held, bal, w FROM ledger WHERE uid=? AND k='play' ORDER BY id").all(A.uid), by = w => L.filter(x => x.w === w);
  assert.equal(by('MAMA PUT · Jollof rice')[0].d, -2000); assert.equal(by('Work: okada')[0].d, 900); assert.equal(by('Football b')[0].d, 300); assert.equal(by(null)[0].d, -700);
  assert.equal(L.reduce((a, x) => a + x.d - x.held, 0), A.cash() - start); assert.equal(L[L.length - 1].bal, A.cash());
  let bal = start; for (const x of L) { bal += x.d - x.held; assert.equal(x.bal, bal); }
  pay(-1e12, { w: 'Everything' }); world.slow(); assert.equal(A.cash(), 0); assert.equal(db.raw.prepare("SELECT d FROM ledger WHERE w='Everything'").get().d, -bal, 'only what was really there');
  const r = (await ask('moves?dir=out&min=1000')).d; assert.equal(r.rows[0].w, 'Everything'); assert.equal(r.rows[0].name, 'Amaka'); assert.ok(r.rows.every(x => x.d <= -1000));
  assert.equal((await ask('moves?q=jollof')).d.rows.length, 1); world.stop();
});

test('the street police: what it cost is counted by the server, and the owner gives it back once', async () => {
  const { world, enter, ask } = await city(), A = await enter('Bisi', '1.1.1.2'), start = A.cash();
  A.ws.say({ t: 'ev', a: 'jail', s: 2, m: 'made up', n: 999999999 }); assert.equal((await ask('police?days=1')).d.took, 0, 'the phone cannot name a price');
  A.ws.say({ t: '$', d: -40000, s: 1, e: 'x', w: 'Police fine · arrested' }); A.ws.say({ t: 'ev', a: 'jail', s: 3, m: 'Ran a police checkpoint' }); A.ws.say({ t: 'ev', a: 'free' }); world.slow();
  const p = (await ask('police?days=7')).d; assert.equal(p.n, 2); assert.equal(p.took, 40000); assert.equal(p.who, 1); const c = p.rows.find(x => x.n); assert.equal(c.m, 'Ran a police checkpoint'); assert.equal(c.s, 3);
  const st = (await ask(`story?id=${A.uid}&kind=police`)).d.rows; assert.deepEqual(st.map(x => x.k).sort(), ['free', 'jail', 'jail']);
  const u = (await ask('user?id=' + A.uid)).d; assert.equal(u.sums.arrests, 2); assert.equal(u.sums.took, 40000);
  assert.equal((await ask('act', { id: A.uid, a: 'refund', ev: c.id })).code, 200); assert.equal(A.cash(), start); assert.ok(A.ws.got.some(m => m.t === 'nw' && m.g && m.g[0] && m.g[0].n === 40000), 'the player is told');
  assert.equal((await ask('act', { id: A.uid, a: 'refund', ev: c.id })).code, 400); assert.equal(A.cash(), start, 'never twice');
  const B = await enter('Chidi', '1.1.1.3'), C2 = (await ask('police?days=7')).d.rows[0]; assert.equal((await ask('act', { id: B.uid, a: 'refund', ev: C2.id })).code, 400, 'not for another player'); world.stop();
});

test('an officer who is a player: one case, with the officer’s name', async () => {
  const { world, enter, ask } = await city(), A = await enter('Dayo', '1.1.1.4'), C = [...world.contacts && [world]][0];
  for (const D of C.watch.live(0).p) assert.equal(D[1], 'Dayo');
  const conn = { user: { id: A.uid, name: 'Dayo' }, cash: 0 }; C.watch.arrested(conn, 'Officer_Emeka', 2); C.watch.paid(conn, 'Police fine · arrested', -5000); C.watch.handle(conn, { a: 'jail', s: 2, m: 'Caught while wanted' });
  const r = (await ask('police?days=1')).d; assert.equal(r.n, 1); assert.equal(r.rows[0].k, 'arrest'); assert.equal(r.rows[0].m, 'Officer_Emeka'); assert.equal(r.rows[0].n, 5000); world.stop();
});

test('coming and going, a dropped line is one visit, who is playing now, and nothing without the key', async () => {
  const { world, enter, ask, db } = await city(), A = await enter('Femi', '1.1.1.5'); A.ws.say({ t: 'p', x: 12.4, y: 0, z: -30.2, r: 0, a: 'i', s: 0 });
  const l = (await ask('live')).d; assert.equal(l.p.length, 1); assert.equal(l.p[0][1], 'Femi'); assert.equal(l.p[0][2], 12); assert.equal(l.p[0][3], -30); assert.equal(l.ev[0].k, 'in');
  const tok = A.ws.got.find(m => m.t === 'me').tok; A.ws.close(); await wait(20); assert.equal((await ask('live')).d.p.length, 0);
  const again = line(); world.join(again, '1.1.1.5'); again.say({ t: 'hi', v: PROTO, tok }); for (let i = 0; i < 40 && !again.got.some(m => m.t === 'me'); i++) await wait(20);
  assert.deepEqual(db.raw.prepare('SELECT k FROM ev WHERE uid=? ORDER BY id').all(A.uid).map(x => x.k), ['in']);
  for (const p of ['story?id=1', 'moves', 'police', 'live', 'map']) assert.equal((await ask(p, null, 'wrong')).code, 401); world.stop();
});

test('pages of the story never lose or repeat a line; old lines go after 90 days', async () => {
  const { world, enter, db } = await city(), A = await enter('Gbenga', '1.1.1.6'), W = world.watch, add = db.raw.prepare("INSERT INTO ledger(uid,t,d,held,bal,k,w) VALUES(?,?,1,0,1,'play','x')"), T = Date.now() - 1e6;
  for (let i = 0; i < 180; i++) add.run(A.uid, T - Math.floor(i / 3) * 1000); const seen = new Set(); let b = 0, n = 0;
  do { const r = W.story(A.uid, 'money', b); for (const x of r.rows) { assert.ok(!seen.has(x.id)); seen.add(x.id); } b = r.next; } while (b && ++n < 20);
  assert.equal(seen.size, db.raw.prepare('SELECT COUNT(*) n FROM ledger WHERE uid=?').get(A.uid).n);
  db.raw.prepare("INSERT INTO ev(uid,t,k) VALUES(?,?,'in')").run(A.uid, Date.now() - (WT.keep + 1) * 864e5); W.prune(); assert.equal(db.raw.prepare('SELECT COUNT(*) n FROM ev').get().n, 1);
  assert.equal(cleanWhy('<img src=x onerror=1>‮ ok'), 'img srcx onerror1 ok'); world.stop();
});

test('inside a building the map shows the door, not the numbers of the room', async () => {
  const { world, enter, ask } = await city(), A = await enter('Halima', '1.1.1.9'), at = async () => (await ask('live')).d.p[0].slice(2, 6), go = (x, z, inn) => A.ws.say({ t: 'p', x, y: 0, z, r: 0, s: 0, a: 'i', ...(inn ? { in: inn } : {}) });
  go(2, -1, 'let:zinc:-31:-582Halima'); assert.deepEqual((await at()).slice(0, 2), [-31, -582]); go(140, 77); assert.deepEqual((await at()).slice(0, 2), [140, 77]);
  go(3, 4, 'mall'); const q = await at(); assert.deepEqual(q.slice(0, 2), [140, 77]); assert.ok(q[3]); world.stop();
});

test('time played: today, 7 and 30 days in Lagos days, a visit over midnight in both days, and the visit going on now', () => {
  const db = openDb(':memory:'), on = new Map(), H = 36e5, D = 864e5, MID = Date.UTC(2027, 0, 9, 23), t = MID + 10 * H;   // 10 in the morning of 10 January in Lagos
  const id = ['Ada', 'Bola', 'Chi', 'Dayo'].map(name => db.addUser({ name, salt: Buffer.from('s'), hash: Buffer.from('h'), email: '', now: t, cash: 0 })), w = createWatch({ db, online: on, now: () => t });
  const out = (u, end, m) => db.raw.prepare("INSERT INTO ev(uid,t,k,s) VALUES(?,?,'out',?)").run(u, end, m);
  out(id[0], MID + H, 120); out(id[0], MID - 6 * D + 2 * H, 30); out(id[0], MID - 7 * D + 2 * H, 50); out(id[0], MID - 29 * D + H, 90); out(id[0], MID - 40 * D, 600); out(id[1], MID + 3 * H, 45); out(id[2], MID + H, 0);
  const a = w.played(id[0]); assert.deepEqual([a.day, a.week, a.month], [60, 150, 260]); assert.equal(a.days.length, 30); assert.deepEqual([a.days[29], a.days[28], a.days[23], a.days[22], a.days[0]], [60, 60, 30, 50, 60]);
  on.set(id[3], { user: { id: id[3], name: 'Dayo' }, watch: { t0: t - 2 * H } }); assert.equal(w.played(id[3]).day, 120);
  const r = w.active(); assert.deepEqual(r.day.rows.map(x => [x.name, x.m, x.v]), [['Dayo', 120, 1], ['Ada', 60, 1], ['Bola', 45, 1]]); assert.equal(r.day.n, 3); assert.equal(r.day.all, 225);
  assert.deepEqual(r.week.rows.map(x => [x.name, x.m]), [['Ada', 150], ['Dayo', 120], ['Bola', 45]]); assert.equal(r.month.rows[0].m, 260); assert.deepEqual([w.played(id[2]).month, r.month.n], [0, 3]);
});

test('the owner sees the time and the gender on a player, and the most active list; nobody else does', async () => {
  const { db, world, enter, ask } = await city(), A = await enter('Amaka', '1.1.1.1'); A.ws.say({ t: 'look', c: 'p_ada', f: 1, g: 'f' }); db.raw.prepare("INSERT INTO ev(uid,t,k,s) VALUES(?,?,'out',5)").run(A.uid, Date.now() - 1);
  const u = (await ask('user?id=' + A.uid)).d; assert.equal(u.sx, 'f'); assert.equal(u.played.month, 5); assert.equal((await ask('active')).d.month.rows[0].sx, 'f'); assert.equal((await ask('active', null, 'wrong')).code, 401);
  const s = (await ask('stats')).d; assert.equal(s.sexes.all.f, 1); assert.equal(s.active.month.rows[0].name, 'Amaka'); assert.equal((await ask('list?sx=f')).d.rows[0].sx, 'f'); world.stop();
});
