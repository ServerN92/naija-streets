// End to end: start the real server on a spare port with a fresh database, then talk to it like the game does.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';

let proc, port, dir; const codes = {};
const PROTO = 2;

function freePort() { return new Promise(r => { const s = net.createServer(); s.listen(0, () => { const p = s.address().port; s.close(() => r(p)); }); }); }
before(async () => {
  port = await freePort(); dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ns-'));
  proc = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', 'src/main.js'], { cwd: path.join(import.meta.dirname, '..'), env: { ...process.env, PORT: String(port), DB_PATH: path.join(dir, 't.db'), REG_PER_HOUR: '100', MAIL_DEV_LOG: '1', PARK_TEST: '1', PVP_FRESH_MS: '0', LOVE_TEST: '1', LOVE_BOND_MS: '250', LOVE_NEED: '4', LOVE_DAY_CAP: '2', LOVE_DAY_MS: '3000', YAHOO_BAIL: '2000000', POL_TEST: '1', POL_WEEK_MS: '60000', POL_MIN_AGE_MS: '0', POL_TICK_MS: '1000', POL_RANK: '2' }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((res, rej) => { proc.stdout.on('data', d => { const t = String(d); for (const m of t.matchAll(/MAILCODE (\S+) (\d{6})/g)) codes[m[1]] = m[2]; if (/listening/.test(t)) res(); }); proc.on('exit', c => rej(new Error('server exited ' + c))); });
});
after(() => { proc.kill('SIGTERM'); });

function client() {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`), got = [], waits = [];
  ws.onmessage = e => { const m = JSON.parse(e.data); got.push(m); for (const w of waits.slice()) if (w.f(m)) { waits.splice(waits.indexOf(w), 1); w.r(m); } };
  const c = {
    ws, got,
    open: new Promise((r, j) => { ws.onopen = r; ws.onerror = j; }),
    send: o => ws.send(JSON.stringify(o)),
    next(f, ms = 3000) {
      const what = String(f).slice(0, 80);
      if (typeof f === 'string') { const t = f; f = m => m.t === t; }
      const have = got.find(f); if (have) { got.splice(got.indexOf(have), 1); return Promise.resolve(have); }
      return new Promise((r, j) => { const w = { f: m => { if (f(m)) { got.splice(got.indexOf(m), 1); return true; } return false; }, r }; waits.push(w); setTimeout(() => j(new Error('no message in time: ' + what + ' got ' + JSON.stringify(got).slice(0, 300))), ms); });
    },
    close: () => ws.close(),
  };
  return c;
}
async function account(name, pass = 'secret77', extra = {}) {
  const c = client(); await c.open; c.send({ t: 'hi', v: PROTO }); await c.next('guest');
  c.send({ t: 'reg', u: name, p: pass, e: name + '@test.ng', ...extra }); const me = await c.next(m => m.t === 'me' || m.t === 'err');
  if (me.t === 'me' && me.cash && !extra.life) { c.send({ t: '$', d: -me.cash, s: 0 }); await c.next('$'); }   // the tests count from nothing (a new life starts with ₦1,000)
  return [c, me];
}

test('health', async () => {
  const r = await fetch(`http://127.0.0.1:${port}/health`); assert.equal(await r.text(), 'ok');
});

test('make an account, bad names and passwords refused, sign in again with the token and with the password', async () => {
  const c = client(); await c.open; c.send({ t: 'hi', v: PROTO }); await c.next('guest');
  for (const [u, p] of [['ab', 'secret77'], ['has space', 'secret77'], ['admin', 'secret77'], ['Tunde_1', '123'], ['Tunde_1', 'password'], ['Tunde_1', 'tunde_1']]) {
    c.send({ t: 'reg', u, p }); const e = await c.next('err'); assert.equal(e.w, 'reg', u + ' ' + p);
  }
  c.send({ t: 'reg', u: 'Tunde_1', p: 'mushin2026', e: 'Tunde@Example.com', cash: 999999, look: { c: 'p_dayo', f: 2, g: 'm' }, life: { home: 'room', rent: 3600, rented: 1, own: ['rags', 'polo'] } });
  const me = await c.next('me');
  assert.equal(me.name, 'Tunde_1'); assert.equal(me.cash, 1500000, 'guest money is capped, and the welcome package comes on top'); assert.equal(me.life.home, 'room'); assert.deepEqual(me.life.own, ['rags', 'polo']); assert.equal(me.email, 'tu***@example.com'); assert.ok(me.tok.length > 30);
  c.close();
  // the same name in other letters is taken
  const [d, e] = await account('tunde_1'); assert.equal(e.t, 'err'); assert.match(e.m, /taken/); d.close();
  // back with the token
  const t = client(); await t.open; t.send({ t: 'hi', v: PROTO, tok: me.tok }); const me2 = await t.next('me'); assert.equal(me2.name, 'Tunde_1'); assert.equal(me2.cash, 1500000); assert.deepEqual(me2.look, { c: 'p_dayo', f: 2, g: 'm', k: -1, h: '', z: '' });
  // signing in again elsewhere kicks the first one
  const w = client(); await w.open; w.send({ t: 'login', u: 'TUNDE_1', p: 'wrong-one' }); assert.equal((await w.next('err')).m, 'Wrong name or password.');
  w.send({ t: 'login', u: 'TUNDE_1', p: 'mushin2026' }); const wm = await w.next('me'); assert.equal(wm.name, 'Tunde_1');
  assert.equal((await t.next('kick')).t, 'kick');
  // sign out: that phone's token stops working (the other phone's still works)
  w.send({ t: 'out' }); await w.next('out');
  const z = client(); await z.open; z.send({ t: 'hi', v: PROTO, tok: wm.tok }); await z.next('guest');
  z.send({ t: 'hi', v: PROTO, tok: me.tok }); await z.next('me');
  for (const x of [t, w, z]) x.close();
});

test('old game version is told to reload', async () => {
  const c = client(); await c.open; c.send({ t: 'hi', v: 0 }); assert.equal((await c.next('old')).t, 'old'); c.close();
});

test('two players near each other see each other move, far ones do not; chat near and to all', async () => {
  const [a] = await account('Amaka'), [b] = await account('Bayo'), [f] = await account('Farfar');
  a.send({ t: 'look', c: 'p_amaka', f: 1, g: 'f', k: 5, z: 'curvy', d: 'empress.1.9', jw: 'pearls1-cuban0-hoops0' }); b.send({ t: 'look', c: 'p_chidi', f: 24, g: 'm', z: 'BAD <b>', d: 'empress.1.9' });
  a.send({ t: 'p', x: 10, y: 0, z: 10, r: 1.5, a: 'w', s: 1.6, v: '', q: 0 });
  b.send({ t: 'p', x: 30, y: 0, z: 20, r: 0, a: 'i', s: 0, v: '', q: 0 });
  f.send({ t: 'p', x: 2000, y: 0, z: 2000, r: 0, a: 'i', s: 0, v: '', q: 0 });
  const w = await b.next(m => m.t === 'w' && m.j && m.j.some(j => j.n === 'Amaka'));
  const ja = w.j.find(j => j.n === 'Amaka'); assert.equal(ja.c, 'p_amaka'); assert.equal(ja.g, 'f'); assert.equal(ja.k, 5); assert.equal(ja.z, 'curvy'); assert.equal(ja.d, 'empress.1.9'); assert.equal(ja.jw, 'pearls1-hoops0', 'a chain for men is dropped');   // her skin tone, body type and gown too
  const wa = await a.next(m => m.t === 'w' && m.j && m.j.some(j => j.n === 'Bayo')); assert.equal(wa.j.find(j => j.n === 'Bayo').z, '', 'a bad body type is dropped'); assert.equal(wa.j.find(j => j.n === 'Bayo').d, '', 'the gowns are for women'); assert.equal(wa.j.find(j => j.n === 'Bayo').f, 24, 'the newer clothes (numbers past 15) are passed on');
  b.send({ t: 'look', c: 'p_chidi', f: 24, g: 'm', d: 'mdiamond.2.9' }); const wb = await a.next(m => m.t === 'w' && m.j && m.j.some(j => j.n === 'Bayo' && j.d)); assert.equal(wb.j.find(j => j.n === 'Bayo').d, 'mdiamond.2.9', 'his own collection is passed on');
  const st = w.p.find(p => p[0] === ja.i); assert.deepEqual(st.slice(1, 8), [10, 0, 10, 1.5, 'w', 1.6, '']);
  // she drives off in a car
  a.send({ t: 'p', x: 12.345, y: 0.2, z: 11, r: 2, a: 'd', s: 8, v: 'sedan', vc: '#c0102c', q: 1 });
  const w2 = await b.next(m => m.t === 'w' && m.p && m.p.some(p => p[0] === ja.i && p[7] === 'sedan'));
  assert.equal(w2.p.find(p => p[0] === ja.i)[8], '#c0102c');
  // nobody far sees them
  await new Promise(r => setTimeout(r, 300));
  assert.ok(!f.got.some(m => m.t === 'w' && m.j), 'far player saw someone');
  // near chat reaches Bayo, not Farfar; all-Lagos chat reaches everyone; links are cut
  a.send({ t: 'say', m: 'How far, Bayo! see www.scam.com', ch: 'n' });
  const s = await b.next('say'); assert.equal(s.n, 'Amaka'); assert.equal(s.m, 'How far, Bayo! see ***');
  a.send({ t: 'say', m: 'Who dey Mushin?', ch: 'a' });
  assert.equal((await f.next(m => m.t === 'say' && m.ch === 'a')).m, 'Who dey Mushin?');
  assert.ok(!f.got.some(m => m.t === 'say' && m.ch === 'n'));
  // she goes inside a house: hidden, and Bayo is told she left
  a.send({ t: 'p', h: 1 });
  const l = await b.next(m => m.t === 'w' && m.l && m.l.includes(ja.i)); assert.ok(l);
  for (const x of [a, b, f]) x.close();
});

test('money: spending works, earning is capped by time, the server number is the real one', async () => {
  const [c, me] = await account('Cash_Man'); assert.equal(me.cash, 1010000, 'a new life starts with ₦10,000 and the welcome package'); assert.deepEqual(me.gift, { n: 1000000, w: 1 }); assert.equal(me.life, null);
  c.send({ t: '$', d: -10000, s: 0 }); assert.equal((await c.next('$')).n, 0);
  c.send({ t: '$', d: 50000, s: 1 }); assert.deepEqual(await c.next('$'), { t: '$', n: 50000, s: 1 });
  c.send({ t: '$', d: -70000, s: 2 }); assert.equal((await c.next('$')).n, 0, 'never below zero');
  c.send({ t: '$', d: 40000000, s: 3 }); const big = await c.next('$'); assert.ok(big.n <= 2501000 && big.n >= 2450000, 'held at the cap: ' + big.n);
  c.send({ t: '$', d: 10000, s: 4, e: 'page1' }); const n4 = (await c.next('$')).n;
  c.send({ t: '$', d: 10000, s: 4, e: 'page1' }); assert.equal((await c.next('$')).n, n4, 'the same message twice counts once');
  c.send({ t: '$', d: 1.5, s: 5 }); c.send({ t: '$', d: 'lots', s: 6 });
  await new Promise(r => setTimeout(r, 200)); assert.ok(!c.got.some(m => m.t === '$'), 'bad amounts are ignored');
  c.close();
  // it is saved: sign in with the password
  const d = client(); await d.open; d.send({ t: 'login', u: 'cash_man', p: 'secret77' }); const me2 = await d.next('me');
  assert.equal(me2.cash, n4); d.close();
});

test('money: a second-hand sale has its own allowance, once a day, also after signing in again', async () => {
  const [c] = await account('Tok_Seller');
  c.send({ t: '$', d: 20000000, s: 1, j: 'tok' }); assert.equal((await c.next('$')).n, 20000000, 'a piano is paid in full');
  c.send({ t: '$', d: 40000000, s: 2, j: 'tok' }); const n = (await c.next('$')).n; assert.ok(n >= 5e7 - 10000 && n <= 5e7 + 20000, 'the day has a limit: ' + n); c.close();
  const d = client(); await d.open; d.send({ t: 'login', u: 'tok_seller', p: 'secret77' }); const b = await d.next('me');
  d.send({ t: '$', d: 10000000, s: 1, j: 'tok' }); assert.ok((await d.next('$')).n < b.cash + 20000, 'signing in again gives no new allowance'); d.close();
});

test('money: a big spend (an estate house, a whole estate) counts; a big gain does not', async () => {
  const [c] = await account('Big_Spender');
  c.send({ t: '$', d: 2000000, s: 1 }); const n1 = (await c.next('$')).n; assert.ok(n1 > 0);
  c.send({ t: '$', d: -300000000, s: 2 }); assert.equal((await c.next('$')).n, 0, 'a ₦300M house takes all of it');
  c.send({ t: '$', d: -150000000000, s: 3 }); assert.equal((await c.next('$')).n, 0, 'a whole estate is not refused');
  c.send({ t: '$', d: 60000000, s: 4 }); c.send({ t: '$', d: -2e12, s: 5 });
  await new Promise(r => setTimeout(r, 200)); assert.ok(!c.got.some(m => m.t === '$'), 'out of range is ignored');
  c.close();
});

test('chat flood is slowed down; broken messages are ignored', async () => {
  const [c] = await account('Talker'); c.send({ t: 'p', x: 0, y: 0, z: 0, r: 0, a: 'i', s: 0, v: '', q: 0 });
  c.ws.send('not json'); c.ws.send('{"t":5}'); c.send({ t: 'p', x: 'a' }); c.send({ t: 'p', x: 1e9, y: 0, z: 0, r: 0, s: 0 });
  for (let i = 0; i < 8; i++) c.send({ t: 'say', m: 'spam ' + i, ch: 'n' });
  const e = await c.next('err'); assert.equal(e.w, 'say');
  const said = c.got.filter(m => m.t === 'say').length; assert.ok(said <= 4, 'said ' + said);
  c.close();
});

test('login guessing is stopped', async () => {
  const [a] = await account('Guessme'); a.close();
  const c = client(); await c.open; let stopped = false;
  for (let i = 0; i < 10 && !stopped; i++) { c.send({ t: 'login', u: 'guessme', p: 'nope' + i }); const e = await c.next('err'); if (/Too many/.test(e.m)) stopped = true; }
  assert.ok(stopped); c.close();
});

test('password change signs other phones out; reset says email is off when not set up', async () => {
  const [a, me] = await account('Changer', 'firstpass');
  a.send({ t: 'pw', old: 'bad', p: 'secondpass' }); assert.equal((await a.next('err')).w, 'pw');
  a.send({ t: 'pw', old: 'firstpass', p: 'secondpass' }); const tk = await a.next('tok'); assert.ok(tk.tok);
  const old = client(); await old.open; old.send({ t: 'hi', v: PROTO, tok: me.tok }); await old.next('guest');
  const nw = client(); await nw.open; nw.send({ t: 'hi', v: PROTO, tok: tk.tok }); assert.equal((await nw.next('me')).name, 'Changer');
  assert.equal((await a.next('kick')).t, 'kick');   // the new phone took over
  nw.send({ t: 'email', e: 'not-an-email' }); assert.equal((await nw.next('err')).w, 'email');
  nw.send({ t: 'email', e: 'changer@mail.ng' }); assert.equal((await nw.next('email')).email, 'ch*****@mail.ng');
  for (const x of [a, old, nw]) x.close();
});

test('a big message closes the line', async () => {
  const c = client(); await c.open; const closed = new Promise(r => { c.ws.onclose = e => r(e.code); });
  c.ws.send(JSON.stringify({ t: 'say', m: 'x'.repeat(40000) })); assert.equal(await closed, 1009);
});

test('forgot password: a code by email sets a new one; wrong codes run out', async () => {
  const [a] = await account('Forgetful', 'longlost1', { e: 'f@mail.ng' }); a.close();
  const c = client(); await c.open;
  c.send({ t: 'forgot', u: 'nomail' }); await c.next('ok');
  c.send({ t: 'forgot', u: 'forgetful' }); await c.next('ok');
  await new Promise(r => setTimeout(r, 200)); assert.ok(codes.Forgetful && !codes.NoMail);
  c.send({ t: 'reset', u: 'forgetful', code: '000000', p: 'newpass22' }); assert.equal((await c.next('err')).w, 'reset');
  c.send({ t: 'reset', u: 'F@mail.ng', code: codes.Forgetful, p: 'newpass22' }); assert.equal((await c.next('me')).name, 'Forgetful');
  c.send({ t: 'reset', u: 'forgetful', code: codes.Forgetful, p: 'again3333' }); assert.equal((await c.next('err')).w, 'reset', 'a code works once');
  c.close();
  const d = client(); await d.open; d.send({ t: 'login', u: 'forgetful', p: 'newpass22' }); assert.equal((await d.next('me')).name, 'Forgetful'); d.close();
});

test('a buka over the line: the boards come at sign-in, buying takes the money, the owner sees the till', async () => {
  const [o, me] = await account('Iya_Buka');
  const bz = await o.next(m => m.t === 'bz' && m.all); assert.equal(bz.s.length, 25); assert.equal(bz.rules.price, 500000);
  o.send({ t: 'bz', a: 'buy', id: 'buka_5' }); assert.match((await o.next('err')).m, /enough money/);
  o.send({ t: '$', d: 2000000, s: 1, e: 'pg' }); await o.next('$');
  o.send({ t: 'bz', a: 'buy', id: 'buka_5' }); assert.equal((await o.next('$')).n, 1500000); await o.next('ok');
  o.send({ t: 'bz', a: 'cook', id: 'buka_5', k: 'jollof', n: 20 }); assert.equal((await o.next('$')).n, 1500000 - 60000);
  const d = await o.next(m => m.t === 'bzd' && m.b.st.jollof === 20, 8000); assert.equal(d.b.n, "Iya_Buka's Buka");
  const [e] = await account('Hungry_Man');
  const pub = await e.next(m => m.t === 'bz' && m.all); assert.equal(pub.s.find(x => x.id === 'buka_5').o, 'Iya_Buka');
  e.send({ t: 'bz', a: 'eat', id: 'buka_5', k: 'jollof' }); assert.match((await e.next('err')).m, /closed|enough money/i);
  o.send({ t: 'bz', a: 'here', id: 'buka_5' }); await new Promise(r => setTimeout(r, 100));
  e.send({ t: '$', d: 30000, s: 1, e: 'pg2' }); await e.next('$');
  e.send({ t: 'bz', a: 'eat', id: 'buka_5', k: 'jollof' }); assert.equal((await e.next('bzate')).k, 'jollof');
  const till = await o.next(m => m.t === 'bzd' && m.b.till === 7500, 8000); assert.equal(till.b.today.sold, 1);
  e.send({ t: 'bz', a: 'cook', id: 'buka_5', k: 'jollof', n: 5 }); assert.match((await e.next('err')).m, /not your/);
  o.close(); e.close();
});

test('the motor park over the line: the board at sign-in, join in the yard, a danfo loads, collect the ticket, the badge shows', async () => {
  const [o] = await account('Agbero_One');
  const pk = await o.next('pk'); assert.equal(pk.p.ch, 'Chairman Kasali'); assert.equal(pk.rules.join, 50000); assert.ok(pk.p.next > 0);
  assert.equal((await o.next('pkme')).m.on, false);
  o.send({ t: 'pk', a: 'join' }); assert.match((await o.next(m => m.t === 'err' && m.w === 'pk')).m, /union office/);
  o.send({ t: '$', d: 200000, s: 1, e: 'pk1' }); await o.next('$');
  o.send({ t: 'p', x: 1010, y: 0, z: -513, r: 0, a: 'i', s: 0, v: '', q: 0 }); await new Promise(r => setTimeout(r, 200));
  o.send({ t: 'pk', a: 'join' }); assert.equal((await o.next('$')).n, 150000); assert.equal((await o.next('pkme')).m.on, true);
  const [w] = await account('Watcher');
  w.send({ t: 'p', x: 1012, y: 0, z: -512, r: 0, a: 'i', s: 0, v: '', q: 0 });
  const j = await w.next(m => m.t === 'w' && m.j && m.j.some(x => x.n === 'Agbero_One')); assert.equal(j.j.find(x => x.n === 'Agbero_One').b, 'a');
  const d = await o.next(m => m.t === 'pkd' && m.l.some(x => !x[4]), 9000), L = d.l.find(x => !x[4]);
  const bays = [[986.51, -511.04], [993.64, -513.87], [1000.76, -516.7], [1007.89, -519.53], [1015.02, -522.36], [1022.14, -525.19], [1029.27, -528.02]];
  o.send({ t: 'p', x: bays[L[1]][0] + 1, y: 0, z: bays[L[1]][1], r: 0, a: 'i', s: 0, v: '', q: 0 }); await new Promise(r => setTimeout(r, 200));
  o.send({ t: 'pk', a: 'ticket', id: L[0] }); const tk = await o.next('pkt'); assert.equal(tk.got, 1500);
  assert.equal((await o.next('$')).n, 151500);
  const seen = await w.next(m => m.t === 'pkd' && m.l.some(x => x[0] === L[0] && x[4] === 'Agbero_One'), 4000); assert.ok(seen);
  o.close(); w.close();
});

test('players fight over the line: a blow in reach lands and the other is told; far ones do not; a knock-out takes from the pocket', async () => {
  const [a] = await account('Fighter_A'), [b, bme] = await account('Fighter_B');
  b.send({ t: '$', d: 100000, s: 1, e: 'pv1' }); await b.next('$'); b.send({ t: 'bg', a: 'out', n: 40000, at: 'atm' }); await b.next('bgout');   // a robber gets a part of the cash in the hand
  a.send({ t: 'p', x: 50, y: 0, z: 50, r: 0, a: 'i', s: 0, v: '', q: 0 }); b.send({ t: 'p', x: 50, y: 0, z: 51.2, r: Math.PI, a: 'i', s: 0, v: '', q: 0 });
  await new Promise(r => setTimeout(r, 250));
  a.send({ t: 'hit', i: bme.id, k: 'jab' }); const h = await b.next('hurt'); assert.equal(h.n, 'Fighter_A'); assert.ok(h.d >= 8 && h.d <= 10);
  assert.equal((await a.next('hitok')).i, bme.id);
  b.send({ t: 'p', x: 50, y: 0, z: 60, r: Math.PI, a: 'i', s: 0, v: '', q: 0 }); await new Promise(r => setTimeout(r, 250));
  a.send({ t: 'hit', i: bme.id, k: 'kick' }); await new Promise(r => setTimeout(r, 300)); assert.ok(!b.got.some(m => m.t === 'hurt'), 'too far');
  b.send({ t: 'p', x: 50, y: 0, z: 51.2, r: Math.PI, a: 'i', s: 0, v: '', q: 0 }); await new Promise(r => setTimeout(r, 250));
  for (let i = 0; i < 12 && !b.got.some(m => m.t === 'pko'); i++) { a.send({ t: 'hit', i: bme.id, k: 'heavy' }); await new Promise(r => setTimeout(r, 300)); }
  const ko = await b.next('pko'); assert.equal(ko.took, 10000); assert.equal((await a.next('pkowin')).took, 10000);
  a.close(); b.close();
});

test('the police over the line: join, go on duty, the wanted list comes with the stars a player carries', async () => {
  const [c, cme] = await account('Officer_Ojo'), [r, rme] = await account('Robber_Tee');
  assert.equal((await c.next('lawme')).m.cop, false);
  c.send({ t: 'law', a: 'join' }); await c.next(m => m.t === 'lawme' && m.m.cop);
  c.send({ t: 'law', a: 'duty', on: true }); await c.next(m => m.t === 'lawme' && m.m.duty);
  r.send({ t: 'p', x: 100, y: 0, z: 100, r: 0, a: 'i', s: 0, v: '', q: 0 }); c.send({ t: 'p', x: 105, y: 0, z: 100, r: 0, a: 'i', s: 0, v: '', q: 0 });
  r.send({ t: 'law', a: 'stars', n: 2 });
  const w = await c.next(m => m.t === 'wanted' && m.l.some(x => x[1] === 'Robber_Tee'), 5000); assert.equal(w.l.find(x => x[1] === 'Robber_Tee')[2], 2);
  const j = await c.next(m => m.t === 'w' && m.j && m.j.some(x => x.n === 'Robber_Tee' && x.w === 2), 5000); assert.ok(j);
  c.send({ t: 'law', a: 'arrest', i: rme.id }); assert.match((await c.next(m => m.t === 'err' && m.w === 'law')).m, /Knock/);
  r.send({ t: 'law', a: 'surrender' }); await r.next('lawhands');
  c.send({ t: 'p', x: 101.5, y: 0, z: 100, r: 0, a: 'i', s: 0, v: '', q: 0 }); await new Promise(res => setTimeout(res, 250));
  c.send({ t: 'law', a: 'arrest', i: rme.id }); assert.equal((await r.next('arrested')).by, 'Officer_Ojo');
  assert.equal((await c.next('arrestok')).reward, 30000);
  // wanted again: this time he settles the officer (the money moves on the server)
  r.send({ t: '$', d: 50000, s: 1 }); const r0 = (await r.next('$')).n;
  r.send({ t: 'law', a: 'stars', n: 1 }); await c.next(m => m.t === 'wanted' && m.l.some(x => x[1] === 'Robber_Tee'), 5000);
  r.send({ t: 'law', a: 'settle', i: cme.id, n: 20000 }); const rr = await r.next(m => (m.t === 'err' || m.t === 'ok') && m.w === 'law'); assert.match(rr.m, /You offered/, rr.m); const ask = await c.next('settleask'); assert.equal(ask.amt, 20000);
  c.send({ t: 'law', a: 'settleok', i: ask.i }); const st = await r.next('settled'); assert.equal(st.amt, 20000);
  await r.next(m => m.t === '$' && m.n === r0 - 20000, 5000);   // he paid
  void cme; c.close(); r.close();
});

test('a life over the line: kept with the account, checked for sense, back at the next sign-in', async () => {
  const [c, me] = await account('Life_Man'); assert.equal(me.life, null);
  c.send({ t: 'life', d: { home: 'flat', flat: true, rent: 7200, rented: 3, own: ['rags', 'suit', 'BAD ONE', 7], ease: 5, t: 1 } });
  c.send({ t: 'life', d: 'nonsense' });
  await new Promise(r => setTimeout(r, 200)); c.close();
  const d = client(); await d.open; d.send({ t: 'login', u: 'life_man', p: 'secret77' }); const me2 = await d.next('me');
  assert.equal(me2.life.home, 'flat'); assert.equal(me2.life.flat, true); assert.equal(me2.life.rented, 3); assert.deepEqual(me2.life.own, ['rags', 'suit']); assert.equal(me2.life.ease, 1);
  d.close();
});

test('the first home over the line: a life with a starting place keeps it, even when an old page does not know it', async () => {
  const [c] = await account('Start_Man'); c.send({ t: 'life', d: { home: 'room', sp: 3, sb: 2, sl: 'zinc:-16:389', let: 'zinc:-16:389', t: 1 } }); c.send({ t: 'life', d: { home: 'tent', t: 2 } });
  await new Promise(r => setTimeout(r, 200)); c.close(); const d = client(); await d.open; d.send({ t: 'login', u: 'start_man', p: 'secret77' }); const me = await d.next('me');
  assert.equal(me.life.sp, 3); assert.equal(me.life.sb, 2); assert.equal(me.life.sl, 'zinc:-16:389'); d.close();
});

test('a big life over the line: a house full of furniture (more than 4 KB) is kept', async () => {
  const [c] = await account('Deco_Man');
  const deco = { A07: Array.from({ length: 150 }, (_, i) => ['sofa_grey', i % 2, i / 10, -i / 10, 1.571]) };
  c.send({ t: 'life', d: { home: 'tent', est: ['A07'], estHome: 'A07', deco, store: { A07: ['bed_king'] }, boxes: [['fridge', 'A07', Date.now() + 60000, 'door']], t: 1 } });
  await new Promise(r => setTimeout(r, 250)); c.close();
  const d = client(); await d.open; d.send({ t: 'login', u: 'deco_man', p: 'secret77' }); const me = await d.next('me');
  assert.equal(me.life.deco.A07.length, 150); assert.deepEqual(me.life.store.A07, ['bed_king']); assert.equal(me.life.boxes[0][0], 'fridge');
  d.close();
});

test('the bank over the line: an account at sign-in, whose account, a transfer arrives with a credit alert', async () => {
  const [a] = await account('Bank_Ada'); const [b] = await account('Bank_Tunde');
  a.send({ t: 'bk', a: 'me' }); const A = (await a.next('bk')).me; b.send({ t: 'bk', a: 'me' }); const B = (await b.next('bk')).me;
  assert.match(A.acct, /^\d{10}$/); assert.notEqual(A.acct, B.acct); assert.equal(B.name, 'Bank_Tunde');
  a.send({ t: '$', d: 200000, s: 1 }); await a.next(m => m.t === '$' && m.n === 200000);
  a.send({ t: 'bk', a: 'name', acct: B.acct, bank: B.bank }); assert.equal((await a.next('bkname')).name, 'Bank_Tunde');
  a.send({ t: 'bk', a: 'send', acct: B.acct, bank: B.bank, n: 50000, note: 'chop money', q: 'test-0001' });
  const s = await a.next('bksent'); const fee = A.bank === B.bank ? 0 : 100; assert.equal(s.tx.d, -50000); assert.equal(s.tx.fee, fee);
  assert.equal((await a.next(m => m.t === '$' && m.n === 150000 - fee)).n, 150000 - fee);
  assert.equal((await b.next(m => m.t === '$' && m.n === 50000)).n, 50000);
  assert.match((await b.next('note')).m, /Credit alert! ₦50,000 from Bank_Ada/); assert.equal((await b.next('bktx')).tx.note, 'chop money');
  a.close(); b.close();
});

test('the oga takes a part of the work money of his hustle near him, nothing from far away or other money', async () => {
  const [o] = await account('ogaman'), [b] = await account('okadaboy'), [f] = await account('faraway');
  o.send({ t: 'life', d: { job: 'okada', jp: { okada: 170 }, t: Date.now() } }); b.send({ t: 'life', d: { job: 'okada', jp: { okada: 3 }, t: Date.now() } }); f.send({ t: 'life', d: { job: 'okada', jp: { okada: 1 }, t: Date.now() } });
  o.send({ t: 'p', x: 100, y: 0, z: 100, r: 0, a: 'i', s: 0, v: '', q: 0 }); b.send({ t: 'p', x: 300, y: 0, z: 100, r: 0, a: 'i', s: 0, v: '', q: 0 }); f.send({ t: 'p', x: 1500, y: 0, z: 100, r: 0, a: 'i', s: 0, v: '', q: 0 });
  await new Promise(r => setTimeout(r, 300));
  b.send({ t: '$', d: 10000, s: 1, j: 'okada' });
  const cut = await b.next('oga'); assert.deepEqual([cut.n, cut.c], ['ogaman', 1000]);
  assert.equal((await b.next(m => m.t === '$' && m.s === 1)).n, 9000);
  const got = await o.next('ogaget'); assert.deepEqual([got.n, got.c], ['okadaboy', 1000]);
  b.send({ t: '$', d: 10000, s: 2 }); assert.equal((await b.next(m => m.t === '$' && m.s === 2)).n, 19000, 'money that is not from the work: no cut');
  f.send({ t: '$', d: 10000, s: 1, j: 'okada' }); assert.equal((await f.next(m => m.t === '$' && m.s === 1)).n, 10000, 'too far from the oga: no cut');
  o.send({ t: '$', d: 10000, s: 5, j: 'okada' }); assert.equal(o.got.some(m => m.t === 'oga'), false, 'the oga pays nobody');
  o.close(); b.close(); f.close();
});

test('a player who smells: everybody near sees it (sm in the player list), and it clears after a bath', async () => {
  const [a] = await account('stinker'), [b] = await account('nose');
  a.send({ t: 'p', x: 50, y: 0, z: 50, r: 0, a: 'i', s: 0, v: '', q: 0 }); b.send({ t: 'p', x: 55, y: 0, z: 50, r: 0, a: 'i', s: 0, v: '', q: 0 });
  a.send({ t: 'life', d: { dirt: 1, t: Date.now() } });
  const w = await b.next(m => m.t === 'w' && m.j && m.j.some(j => j.n === 'stinker' && j.sm === 1), 5000); assert.ok(w);
  await new Promise(r => setTimeout(r, 2100)); a.send({ t: 'life', d: { dirt: 0, t: Date.now() } });
  const w2 = await b.next(m => m.t === 'w' && m.j && m.j.some(j => j.n === 'stinker' && j.sm === 0), 5000); assert.ok(w2);
  a.close(); b.close();
});

test('romance between players: 18+ only, opt-in, ask/accept, kiss seen by people near, no/block, end', async () => {
  const M = { look: { c: 'p_dayo', g: 'm' } }, F = { look: { c: 'p_dayo', g: 'f' } };
  const [a] = await account('lover_a', 'secret77', M), [b] = await account('lover_b', 'secret77', F), [k] = await account('kid_c', 'secret77', F), [w] = await account('kiss_watch'), [d] = await account('lover_d', 'secret77', M);
  d.send({ t: 'rom', a: 'age', dob: '1997-03-03' }); await d.next(m => m.t === 'romme' && m.m.known); d.send({ t: 'rom', a: 'on', on: true }); await d.next(m => m.t === 'romme' && m.m.on);
  a.send({ t: 'rom', a: 'age', dob: '1998-05-01' }); assert.equal((await a.next(m => m.t === 'romme' && m.m.known)).m.adult, true);
  b.send({ t: 'rom', a: 'age', dob: '1999-11-20' }); await b.next(m => m.t === 'romme' && m.m.known);
  const kidYear = new Date().getUTCFullYear() - 15; k.send({ t: 'rom', a: 'age', dob: `${kidYear}-01-01` }); assert.equal((await k.next(m => m.t === 'romme' && m.m.known)).m.adult, false);
  a.send({ t: 'rom', a: 'age', dob: '1980-01-01' }); assert.match((await a.next(m => m.t === 'err' && m.w === 'rom')).m, /set already/);
  k.send({ t: 'rom', a: 'on', on: true }); assert.match((await k.next(m => m.t === 'err' && m.w === 'rom')).m, /18\+/);
  for (const [c, x] of [[a, 100], [b, 102], [k, 104], [w, 110], [d, 101]]) c.send({ t: 'p', x, y: 0, z: 100, r: 0, a: 'i', s: 0, v: '', q: 0 });
  await new Promise(r => setTimeout(r, 300));
  const pid = async (c, name) => { for (let i = 0; i < 20; i++) { const j = c.got.flatMap(m => m.t === 'w' && m.j ? m.j : []).find(j => j.n === name); if (j) return j.i; await new Promise(r => setTimeout(r, 150)); } return null; };
  const bId = await pid(a, 'lover_b'), kId = await pid(a, 'kid_c'), aId = await pid(b, 'lover_a');
  a.send({ t: 'rom', a: 'ask', i: bId }); assert.match((await a.next(m => m.t === 'err' && m.w === 'rom')).m, /Turn on romance/);
  a.send({ t: 'rom', a: 'on', on: true }); b.send({ t: 'rom', a: 'on', on: true }); await a.next(m => m.t === 'romme' && m.m.on); await b.next(m => m.t === 'romme' && m.m.on);
  a.send({ t: 'rom', a: 'ask', i: kId }); assert.match((await a.next(m => m.t === 'err' && m.w === 'rom')).m, /can't take requests/);
  const dId = await pid(a, 'lover_d'); a.send({ t: 'rom', a: 'ask', i: dId }); assert.match((await a.next(m => m.t === 'err' && m.w === 'rom')).m, /a man and a woman/);
  a.send({ t: 'rom', a: 'ask', i: bId }); const ask = await b.next('romask'); assert.deepEqual([ask.k, ask.n], ['rel', 'lover_a']);
  b.send({ t: 'rom', a: 'yes', i: ask.i }); assert.equal((await a.next('romok')).n, 'lover_b'); await b.next('romok');
  // the talking stage: no kiss yet; time close together makes them partners (2 points a "day", 4 needed)
  a.send({ t: 'rom', a: 'kiss', i: bId }); assert.match((await a.next(m => m.t === 'err' && m.w === 'rom')).m, /still talking/);
  const capped = await a.next(m => m.t === 'romme' && m.m.bond >= 2, 4000); assert.equal(capped.m.stage, 'talk');
  assert.ok(a.got.every(m => m.t !== 'romme' || m.m.today <= 2), 'the day limit holds');
  assert.equal((await a.next('rompart', 9000)).n, 'lover_b'); await b.next('rompart', 3000); assert.ok(a.got.every(m => m.t !== 'romme' || m.m.today <= 2), 'the day limit holds');
  a.send({ t: 'rom', a: 'kiss', i: bId }); const kq = await b.next(m => m.t === 'romask' && m.k === 'kiss');
  b.send({ t: 'rom', a: 'yes', i: kq.i }); 
  const fx = await w.next('kissfx'); assert.deepEqual(fx.n, ['lover_a', 'lover_b']);
  const tag = await w.next(m => m.t === 'w' && m.j && m.j.some(j => j.n === 'lover_a' && j.pt === 'lover_b'), 4000); assert.ok(tag);
  b.send({ t: 'rom', a: 'end' }); assert.equal((await a.next('romend')).n, 'lover_b');
  for (const c of [a, b, k, w, d]) c.close();
});

test('bank loan: take one, the work cut pays it back, repay from the app, one at a time', async () => {
  const [c] = await account('loan_lady', 'secret77', { look: { c: 'p_dayo', g: 'f' } });
  c.send({ t: 'bk', a: 'me' }); const bk = await c.next('bk'); assert.deepEqual(bk.rules.loan, [1000000, 2500000, 5000000]); assert.equal(bk.loan, null);
  c.send({ t: 'bk', a: 'loan', n: 70000 }); assert.match((await c.next(m => m.t === 'err' && m.w === 'bk')).m, /1,000,000/);
  c.send({ t: 'bk', a: 'loan', n: 1000000 }); const tk = await c.next('bkloan'); assert.equal(tk.k, 'take'); assert.equal(tk.loan.left, 1200000);
  assert.equal((await c.next(m => m.t === '$' && m.n === 1000000)).n, 1000000);
  c.send({ t: 'bk', a: 'loan', n: 1000000 }); assert.match((await c.next(m => m.t === 'err' && m.w === 'bk')).m, /still owe/);
  c.send({ t: 'p', x: 50, y: 0, z: 50, r: 0, a: 'i', s: 0, v: '', q: 0 });
  c.send({ t: '$', d: 20000, s: 1, j: 'okada' }); const cut = await c.next(m => m.t === 'bkloan' && m.k === 'work'); assert.equal(cut.n, 3000); assert.equal(cut.loan.left, 1197000);
  c.send({ t: 'bk', a: 'repay', n: 17000 }); const p1 = await c.next(m => m.t === 'bkloan' && m.k === 'pay'); assert.equal(p1.loan.left, 1180000); await c.next(m => m.t === 'ok' && m.w === 'bk');
  c.send({ t: 'bk', a: 'repay', n: 'all' }); const ok = await c.next(m => m.t === 'ok' && m.w === 'bk'); assert.match(ok.m, /still owe ₦180,000/);   // (₦1,000,000 on hand: not enough for all)
  c.send({ t: 'bk', a: 'me' }); const b2 = await c.next(m => m.t === 'bk' && m.loan && m.loan.paid > 0); assert.equal(b2.loan.left, 180000); assert.equal(b2.loan.paid, 1020000);
  c.close();
});

test('yahoo: men only, the fee, lessons one a day, graduation money, cash-outs, caught by the EFCC, bail by a friend', async () => {
  const M = { look: { c: 'p_dayo', g: 'm' } }, F = { look: { c: 'p_dayo', g: 'f' } };
  const [a] = await account('yahoo_a', 'secret77', M), [f] = await account('yahoo_f', 'secret77', F), [b] = await account('yahoo_b', 'secret77', M);
  for (const c of [a, f, b]) c.send({ t: 'p', x: 10, y: 0, z: 10, r: 0, a: 'i', s: 0, v: '', q: 0 });
  await new Promise(r => setTimeout(r, 300));
  f.send({ t: 'yh', a: 'start' }); assert.match((await f.next(m => m.t === 'err' && m.w === 'yh')).m, /for men/);
  a.send({ t: 'yh', a: 'start' }); assert.match((await a.next(m => m.t === 'err' && m.w === 'yh')).m, /2,000,000/);
  a.send({ t: '$', d: 2500000, s: 1 }); await a.next('$');
  a.send({ t: 'yh', a: 'start' }); const st = await a.next(m => m.t === 'yhme' && m.m.st === 'learn'); assert.equal(st.m.days, 0);
  a.send({ t: 'yh', a: 'lesson' }); assert.equal((await a.next(m => m.t === 'yhme' && m.m.days === 1)).m.st, 'learn');
  a.send({ t: 'yh', a: 'lesson' }); assert.match((await a.next(m => m.t === 'err' && m.w === 'yh')).m, /tomorrow/);
  a.send({ t: 'yh', a: 'cash' }); assert.match((await a.next(m => m.t === 'err' && m.w === 'yh')).m, /never graduate/);
  // the EFCC get him while learning: the money goes, custody; a friend bails him
  a.send({ t: 'yh', a: 'caught' }); const c = await a.next('yhcaught'); assert.equal(c.n, 500000); assert.equal((await a.next(m => m.t === '$' && m.n === 0)).n, 0);
  b.send({ t: 'yh', a: 'bail', n: 'yahoo_a' }); assert.match((await b.next(m => m.t === 'err' && m.w === 'yh')).m, /2,000,000/);
  b.send({ t: '$', d: 2500000, s: 1 }); await b.next('$');
  b.send({ t: 'yh', a: 'bail', n: 'yahoo_a' }); assert.equal((await a.next('yhbail')).n, 'yahoo_b'); assert.match((await b.next(m => m.t === 'ok' && m.w === 'yh')).m, /free/);
  for (const c of [a, f, b]) c.close();
});

test('politics: the tax purse, declaring for a seat, voting on the day, the count, the title on the tag', async () => {
  const M = { look: { c: 'p_dayo', g: 'm' } };
  const [a] = await account('pol_a', 'secret77', { ...M, life: { cr: 1500 } }), [b] = await account('pol_b', 'secret77', M), [c] = await account('pol_c', 'secret77', M);
  for (const x of [a, b, c]) x.send({ t: 'p', x: 20, y: 0, z: 20, r: 0, a: 'i', s: 0, v: '', q: 0 });
  await new Promise(r => setTimeout(r, 300));
  const st = async x => { for (let i = x.got.length - 1; i >= 0; i--) if (x.got[i].t === 'polme') x.got.splice(i, 1); x.send({ t: 'pol', a: 'me' }); return (await x.next('polme')).m; };
  let m = await st(a); const purse0 = m.purse; assert.equal(m.seats.length, 10); assert.ok(m.rank >= 2, 'rank from the life record: ' + m.rank);
  a.send({ t: '$', d: 2000, s: 1, j: 'okada' }); await a.next('$'); m = await st(a); assert.equal(m.purse, purse0 + 100, '5% tax into the purse');
  // wait for the declaring phase with time to spare
  const until = async (x, ph, maxF) => { for (let i = 0; i < 70; i++) { m = await st(x); const left = m.endAt - Date.now(); if (m.phase === ph && left > (maxF || 0)) return m; await new Promise(r => setTimeout(r, 1000)); } throw new Error('phase ' + ph + ' never came: ' + m.phase); };
  await until(a, 'declare', 8000);
  b.send({ t: 'pol', a: 'declare', seat: 'c_mushin' }); assert.match((await b.next(m => m.t === 'err' && m.w === 'pol')).m, /higher rank/);
  a.send({ t: 'pol', a: 'declare', seat: 'iya' }); assert.match((await a.next(m => m.t === 'err' && m.w === 'pol')).m, /for women/);
  a.send({ t: '$', d: 1000, s: 7, j: 'water' }); await a.next('$'); m = await st(a); assert.equal(m.market, 50, 'the market levy on pure water money'); assert.equal(m.seats.length, 10);
  a.send({ t: '$', d: 600000, s: 2 }); await a.next('$');
  a.send({ t: 'pol', a: 'declare', seat: 'c_mushin' }); assert.match((await a.next(m => m.t === 'ok' && m.w === 'pol')).m, /on the ballot/); assert.match((await c.next('note')).m, /running for Councillor, Mushin/);
  a.send({ t: 'pol', a: 'vote', seat: 'c_mushin', c: 'pol_a' }); assert.match((await a.next(m => m.t === 'err' && m.w === 'pol')).m, /Saturday/);
  await until(a, 'vote', 2000);
  for (const x of [a, b, c]) { x.send({ t: 'pol', a: 'vote', seat: 'c_mushin', c: 'pol_a' }); assert.match((await x.next(m => m.t === 'ok' && m.w === 'pol')).m, /counted/); }
  b.send({ t: 'pol', a: 'vote', seat: 'c_mushin', c: 'pol_a' }); assert.match((await b.next(m => m.t === 'err' && m.w === 'pol')).m, /already/);
  const win = await c.next(m => m.t === 'note' && /wins Councillor, Mushin/.test(m.m), 40000); assert.match(win.m, /pol_a wins .* 3 votes/);
  m = await until(a, 'done'); const seat = m.seats.find(s => s.id === 'c_mushin'); assert.equal(seat.holder.name, 'pol_a'); assert.equal(m.title, 'Hon.');
  const tag = await b.next(m => m.t === 'w' && m.j && m.j.some(j => j.n === 'pol_a' && j.po === 'Hon.'), 5000); assert.ok(tag);
  for (const x of [a, b, c]) x.close();
});

test('bandit convoy reward: ₦3,000,000 once, then not again so soon', async () => {
  const [a] = await account('bnd_a', 'secret77', { look: { c: 'p_dayo', g: 'm' } });
  a.send({ t: '$', d: -1000000000, s: 1 }); await a.next(m => m.t === '$' && m.n === 0);
  a.send({ t: 'bnd' }); assert.equal((await a.next(m => m.t === '$' && m.n > 0)).n, 3000000);
  a.send({ t: 'bnd' }); assert.match((await a.next('note')).m, /processed/);
  a.close();
});

test('friends: request by username, accept, always seen far away, ride in a friend\'s motor, together inside a building', async () => {
  const [a] = await account('Fr_Ada'), [b] = await account('Fr_Bisi'), [s] = await account('Fr_Stranger');
  for (const c of [a, b, s]) await c.next('frme');
  a.send({ t: 'fr', a: 'add', u: 'nobody_here' }); assert.match((await a.next(m => m.t === 'err' && m.w === 'fr')).m, /No player/);
  a.send({ t: 'fr', a: 'add', u: 'Fr_Ada' }); assert.match((await a.next(m => m.t === 'err' && m.w === 'fr')).m, /na you/);
  a.send({ t: 'fr', a: 'add', u: 'fr_bisi' }); await a.next(m => m.t === 'ok' && m.w === 'fr');
  assert.equal((await b.next('frreq')).n, 'Fr_Ada');
  const bl = await b.next(m => m.t === 'frme' && m.in.length); assert.deepEqual(bl.in, ['Fr_Ada']);
  b.send({ t: 'fr', a: 'acc', u: 'Fr_Ada' }); await b.next(m => m.t === 'ok' && m.w === 'fr');
  const al = await a.next(m => m.t === 'frme' && m.f.length); assert.equal(al.f[0].n, 'Fr_Bisi'); assert.equal(al.f[0].on, 1);
  // far apart (1.5 km): friends still see each other, the stranger near Ada does not see Bisi
  a.send({ t: 'p', x: 100, y: 0, z: 100, r: 0, a: 'i', s: 0, v: '', q: 0 });
  s.send({ t: 'p', x: 110, y: 0, z: 100, r: 0, a: 'i', s: 0, v: '', q: 0 });
  b.send({ t: 'p', x: 1600, y: 0, z: 100, r: 0, a: 'd', s: 5, v: 'sedan', vc: '', q: 0 });
  const w = await a.next(m => m.t === 'w' && m.j && m.j.some(j => j.n === 'Fr_Bisi')); const bid = w.j.find(j => j.n === 'Fr_Bisi').i;
  await new Promise(r => setTimeout(r, 300)); assert.ok(!s.got.some(m => m.t === 'w' && m.j && m.j.some(j => j.n === 'Fr_Bisi')), 'stranger saw a far player');
  // Ada rides in Bisi's motor: everybody near sees her as Bisi's passenger; the stranger cannot claim a ride
  a.send({ t: 'p', x: 1600, y: 0, z: 100, r: 0, a: 'd', s: 5, v: 'sedan', vc: '', q: 1, rd: bid });
  const wb = await b.next(m => m.t === 'w' && m.p && m.p.some(p => p[10] === bid)); assert.ok(wb);
  const sw = await s.next(m => m.t === 'w' && m.j && m.j.some(j => j.n === 'Fr_Ada')); const aid = sw.j.find(j => j.n === 'Fr_Ada').i;
  s.send({ t: 'p', x: 1600, y: 0, z: 100, r: 0, a: 'd', s: 5, v: 'sedan', vc: '', q: 0, rd: bid });
  await new Promise(r => setTimeout(r, 300));
  // inside the same buka: friends see each other, the stranger in there sees neither
  a.send({ t: 'p', x: 1, y: 0, z: 2, r: 0, a: 'i', s: 0, v: '', q: 0, in: 'Buka@10,20' });
  b.send({ t: 'p', x: 2, y: 0, z: 2, r: 0, a: 'w', s: 1, v: '', q: 0, in: 'Buka@10,20' });
  s.send({ t: 'p', x: 3, y: 0, z: 2, r: 0, a: 'i', s: 0, v: '', q: 0, in: 'Buka@10,20' });
  await b.next(m => m.t === 'w' && m.p && m.p.some(p => p[0] === aid && p[11] === 'Buka@10,20'));
  await s.next(m => m.t === 'w' && m.l && m.l.includes(aid));
  await new Promise(r => setTimeout(r, 300)); s.got.length = 0; await new Promise(r => setTimeout(r, 300));
  assert.ok(!s.got.some(m => m.t === 'w' && m.j), 'a stranger saw people in the room');
  // Ada is home in her own house: Bisi hears it (and the stranger does not); she goes out: Bisi hears that too
  s.got.length = 0; a.send({ t: 'p', x: 1, y: 0, z: 1, r: 0, a: 'si', s: 0, v: '', q: 0, in: 'let:h12', hm: 1 });
  const hm = await b.next('frhm'); assert.equal(hm.n, 'Fr_Ada'); assert.equal(hm.h, 'let:h12');
  b.send({ t: 'fr', a: 'list' }); assert.equal((await b.next(m => m.t === 'frme' && m.f.length && m.f[0].h)).f[0].h, 'let:h12');
  await new Promise(r => setTimeout(r, 1100)); a.send({ t: 'p', x: 5, y: 0, z: 5, r: 0, a: 'i', s: 0, v: '', q: 0 });
  assert.equal((await b.next(m => m.t === 'frhm' && !m.h)).n, 'Fr_Ada'); assert.ok(!s.got.some(m => m.t === 'frhm'), 'a stranger heard who is home');
  // unfriend
  a.send({ t: 'fr', a: 'rm', u: 'Fr_Bisi' }); await a.next(m => m.t === 'frme' && !m.f.length);
  for (const x of [a, b, s]) x.close();
});

test('visits: invite a friend, knock at the gate, the owner\'s furniture, an open party for strangers, sent out', async () => {
  let [a, aMe] = await account('Vs_Ada'); const [b] = await account('Vs_Bisi'), [s] = await account('Vs_Stranger');
  const wait = ms => new Promise(r => setTimeout(r, ms)), H = { k: 'est:A05', x: 240, z: -900, l: 'Glass Modern, house A05', e: 'Pearl Haven Estate' };
  const at = (c, x, inn, hm) => c.send({ t: 'p', x, y: 0, z: 1, r: 0, a: 'i', s: 0, v: '', q: 0, ...(inn ? { in: inn } : {}), ...(hm ? { hm: 1 } : {}) });
  a.send({ t: 'fr', a: 'add', u: 'Vs_Bisi' }); await b.next('frreq'); b.send({ t: 'fr', a: 'acc', u: 'Vs_Ada' }); await a.next(m => m.t === 'frme' && m.f.length);
  // no house yet: no invitation; strangers are never invited
  a.send({ t: 'vs', a: 'inv', u: 'Vs_Bisi', h: H }); assert.match((await a.next(m => m.t === 'err' && m.w === 'vs')).m, /own house/);
  a.send({ t: 'life', d: { v: 1, home: 'tent', est: ['A05'], deco: { A05: [['sofa_x', 0, 1, 2, 0]] }, paint: { A05: { '0:living': 'aabbcc1' } }, petw: ['crown'], pets: [['persian', 'Queen', .1, .2, 0, 'est:A05', 0, 1, 2, 'crown1,royal0']] } }); await wait(150);
  a.send({ t: 'vs', a: 'inv', u: 'Vs_Stranger', h: H }); assert.match((await a.next(m => m.t === 'err' && m.w === 'vs')).m, /only your friends/);
  // Bisi knocks, Ada hears it and invites
  b.send({ t: 'vs', a: 'knock', u: 'Vs_Ada', e: 'Pearl Haven Estate' }); assert.equal((await a.next('vsknock')).n, 'Vs_Bisi');
  s.send({ t: 'vs', a: 'knock', u: 'Vs_Ada', e: 'x' }); assert.match((await s.next(m => m.t === 'err' && m.w === 'vs')).m, /no sabi/);
  a.send({ t: 'vs', a: 'inv', u: 'Vs_Bisi', h: H }); assert.equal((await b.next('vsin')).k, 'est:A05');
  assert.equal((await b.next(m => m.t === 'vs' && m.inv.length)).inv[0].n, 'Vs_Ada');
  // the furniture: only while Ada is home, only for the invited
  b.send({ t: 'vs', a: 'look', u: 'Vs_Ada', k: 'est:A05' }); assert.equal((await b.next('vslook')).no, 1);
  at(a, 1, 'est:A05:f0@Vs_Ada', 1); assert.equal((await b.next(m => m.t === 'frhm' && m.h)).h, 'est:A05@Vs_Ada'); await b.next(m => m.t === 'vs' && m.inv.length && m.inv[0].hm === 1);
  b.send({ t: 'vs', a: 'look', u: 'Vs_Ada', k: 'est:A05' }); const lk = await b.next(m => m.t === 'vslook' && !m.no); assert.equal(lk.deco[0][0], 'sofa_x'); assert.equal(lk.paint['0:living'], 'aabbcc1'); assert.equal(lk.pets.length, 1); assert.equal(lk.pets[0][0], 'persian'); assert.equal(lk.pets[0][1], 'Queen'); assert.equal(lk.pets[0][9], 'crown1');
  s.send({ t: 'vs', a: 'look', u: 'Vs_Ada', k: 'est:A05' }); assert.equal((await s.next('vslook')).no, 1);
  // before the party a stranger in the room sees nobody; at the party they do
  at(s, 3, 'est:A05:f0@Vs_Ada'); await wait(350); assert.ok(!s.got.some(m => m.t === 'w' && m.j && m.j.some(j => j.n === 'Vs_Ada')), 'a stranger saw into the house');
  a.send({ t: 'vs', a: 'party', h: H, ti: 'Owambe' }); assert.equal((await s.next('vsparty')).ti, 'Owambe'); assert.equal((await s.next(m => m.t === 'vs' && m.pt.length)).pt[0].k, 'est:A05');
  await s.next(m => m.t === 'w' && m.j && m.j.some(j => j.n === 'Vs_Ada'));
  s.send({ t: 'vs', a: 'look', u: 'Vs_Ada', k: 'est:A05' }); assert.equal((await s.next(m => m.t === 'vslook' && !m.no)).deco.length, 1);
  // sent out: gone from their eyes, and the party is off their list
  s.got.length = 0; a.send({ t: 'vs', a: 'kick', u: 'Vs_Stranger' }); await s.next('vsout'); assert.equal((await s.next('vs')).pt.length, 0); await s.next(m => m.t === 'w' && m.l && m.l.length);
  a.send({ t: 'vs', a: 'end' }); await b.next(m => m.t === 'vs' && !m.pt.length);
  // Ada refreshes the page in the house: her guest keeps the invitation and still sees the house, before and after she is back
  a.send({ t: 'vs', a: 'inv', u: 'Vs_Bisi', h: H }); await b.next(m => m.t === 'vs' && m.inv.length && m.inv[0].hm === 1);
  const life = { v: 1, home: 'tent', est: ['A05'], pos: { x: 1, z: 2, r: 0, t: 5, st: 0, car: 0, hp: 60, in: { k: 'est:A05:f1', n: '', x: 2.5, z: -3, r: 1 } } }; a.send({ t: 'life', d: life }); await wait(150);
  a.close(); await b.next(m => m.t === 'frme' && m.f.some(f => f.n === 'Vs_Ada' && !f.on)); b.got.length = 0; b.send({ t: 'vs', a: 'list' }); const w1 = await b.next('vs'); assert.equal(w1.inv.length, 1); assert.equal(w1.inv[0].hm, 1);
  const a2 = client(); await a2.open; a2.send({ t: 'hi', v: PROTO, tok: aMe.tok }); const me2 = await a2.next('me'); assert.deepEqual(me2.life.pos.in, life.pos.in); assert.equal(me2.life.pos.hp, 60);
  b.got.length = 0; b.send({ t: 'vs', a: 'list' }); assert.equal((await b.next('vs')).inv[0].hm, 1); b.send({ t: 'vs', a: 'look', u: 'Vs_Ada', k: 'est:A05' }); await b.next(m => m.t === 'vslook' && !m.no); a = a2;
  // no more friends: no more invitation
  a.send({ t: 'fr', a: 'rm', u: 'Vs_Bisi' }); await b.next(m => m.t === 'vs' && !m.inv.length);
  for (const x of [a, b, s]) x.close();
});

test('rooms: in a full club strangers stop at the number, a friend is still seen; chat and blows stay in the room', async () => {
  const N = 8, CLUB = 'Club Test_ab12@50,60', L = (await Promise.all(Array.from({ length: N }, (_, i) => account('Rm_' + i)))).map(x => x[0]);
  const at = (c, i, pb, room = CLUB) => c.send({ t: 'p', x: i * .5, y: 0, z: 1, r: 0, a: 'i', s: 0, v: '', q: 0, in: room, pb });
  const names = c => { const s = new Map(); for (const m of c.got) if (m.t === 'w') { for (const j of m.j || []) s.set(j.i, j.n); for (const i of m.l || []) s.delete(i); } return [...s.values()].sort(); };
  // the first and the last are friends
  L[0].send({ t: 'fr', a: 'add', u: 'Rm_7' }); await L[7].next('frreq'); L[7].send({ t: 'fr', a: 'acc', u: 'Rm_0' }); await L[7].next(m => m.t === 'ok' && m.w === 'fr');
  for (let i = 0; i < N; i++) { at(L[i], i, 4); await new Promise(r => setTimeout(r, 130)); }
  await new Promise(r => setTimeout(r, 400));
  assert.deepEqual(names(L[1]), ['Rm_0', 'Rm_2', 'Rm_3'], 'the first copy');
  assert.ok(names(L[0]).includes('Rm_7'), 'the friend from the other copy'); assert.equal(names(L[0]).length, 3);
  assert.ok(names(L[7]).includes('Rm_0')); assert.ok(!names(L[4]).includes('Rm_1'));
  // near chat: those who see you hear you, the others in the club do not, and nobody in another building
  at(L[6], 6, 4, 'Bank_zz@1,1'); await new Promise(r => setTimeout(r, 400)); for (const c of L) c.got.length = 0;
  L[1].send({ t: 'say', m: 'how una dey', ch: 'n' }); await new Promise(r => setTimeout(r, 300));
  const heard = L.map((c, i) => (c.got.some(m => m.t === 'say') ? i : -1)).filter(i => i >= 0); assert.ok(heard.includes(1) && heard.includes(2)); assert.ok(!heard.includes(4) && !heard.includes(6), 'heard: ' + heard);
  for (const c of L) c.close();
});

test('hotel: twelve real workers all see each other, nobody can chat there, and a face reaches everybody inside', async () => {
  const N = 12, H = 'Mushin Grand Hotel_ab12@50,60', L = (await Promise.all(Array.from({ length: N + 1 }, (_, i) => account('Ht_' + i)))).map(x => x[0]);
  for (let i = 0; i <= N; i++) L[i].send({ t: 'p', x: i * .5, y: 0, z: 1, r: 0, a: 'i', s: 0, v: '', q: 0, in: i < N ? H : 'Gbedu_zz@1,1', pb: 30 });
  await new Promise(r => setTimeout(r, 700));
  const seen = c => { const s = new Set(); for (const m of c.got) if (m.t === 'w') for (const j of m.j || []) s.add(j.n); return s.size; }; for (let i = 0; i < N; i++) assert.equal(seen(L[i]), N - 1, 'player ' + i);
  for (const c of L) c.got.length = 0; L[1].send({ t: 'say', m: 'how una dey', ch: 'n' }); L[2].send({ t: 'say', m: 'hello Lagos', ch: 'a' }); L[3].send({ t: 'gc', a: 'new', n: 'Hotel gist' }); L[4].send({ t: 'face', k: 2 }); L[5].send({ t: 'face', k: 9 }); L[N].send({ t: 'face', k: 1 }); await new Promise(r => setTimeout(r, 400));
  assert.ok(L.every(c => !c.got.some(m => m.t === 'say' || m.t === 'gclog'))); assert.ok(L[1].got.some(m => m.t === 'err' && /No chat/.test(m.m))); assert.ok(L[3].got.some(m => m.t === 'err' && m.w === 'gc'));
  L.forEach((c, i) => assert.deepEqual(c.got.filter(m => m.t === 'face').map(m => m.k), i < N && i !== 4 ? [2] : [], 'face at ' + i));
  for (let i = 0; i < 20; i++) L[6].send({ t: 'face', k: 0 }); await new Promise(r => setTimeout(r, 300)); assert.ok(L[7].got.filter(m => m.t === 'face' && m.k === 0).length <= 6, 'not too many');
  for (const c of L) c.close();
});

test('private chat over the line: near list, hi, yes, words, and quiet hears nobody', async () => {
  const [a] = await account('dm_ada', 'secret77', { dob: '1995-05-05' }), [b] = await account('dm_bola', 'secret77', { dob: '1996-05-05' });
  a.send({ t: 'p', x: 7000, y: 0, z: 7000, r: 0, a: 'i', s: 0 }); b.send({ t: 'p', x: 7010, y: 0, z: 7000, r: 0, a: 'i', s: 0 }); await a.next('w');
  a.send({ t: 'dm', a: 'near' }); const L = await a.next('dmnear'); assert.deepEqual(L.l.map(x => [x.n, x.d]), [['dm_bola', 10]]);
  a.send({ t: 'dm', a: 'hi', n: 'dm_bola', g: 1 }); assert.equal((await b.next('dmhi')).n, 'dm_ada'); b.send({ t: 'dm', a: 'yes', n: 'dm_ada' }); await a.next('dmyes');
  b.send({ t: 'dm', a: 'say', n: 'dm_ada', m: 'how you dey' }); assert.equal((await a.next(m => m.t === 'dmsay' && !m.me)).m, 'how you dey');
  b.send({ t: 'dm', a: 'who', w: 2 }); await b.next(m => m.t === 'dm' && m.who === 2); for (const ch of ['n', 'a']) a.send({ t: 'say', m: 'anybody there ' + ch, ch }); await a.next(m => m.t === 'say' && m.ch === 'a');
  b.send({ t: 'say', m: 'I talk', ch: 'n' }); assert.match((await b.next(m => m.t === 'err' && m.w === 'say')).m, /quiet/); assert.ok(!b.got.some(m => m.t === 'say'), 'quiet hears nobody');
  a.close(); b.close();
});

test('every account has an email, one each, and you can sign in with it', async () => {
  const c = client(); await c.open; c.send({ t: 'hi', v: PROTO }); await c.next('guest');
  const reg = o => c.send({ t: 'reg', u: 'Mail_Ada', p: 'secret77', ...o }), bad = async f => { const e = await c.next('err'); assert.equal(e.w, 'reg'); assert.equal(e.f, f, e.m); };
  reg({}); await bad('e'); reg({ e: 'not-one' }); await bad('e'); reg({ e: 'ada@mail.ng', p: '123' }); await bad('p');
  c.send({ t: 'chk', e: 'ada@mail.ng' }); assert.equal((await c.next('chk')).ok, 1);
  reg({ e: 'Ada@Mail.ng' }); assert.equal((await c.next('me')).name, 'Mail_Ada');
  const d = client(); await d.open; d.send({ t: 'hi', v: PROTO }); await d.next('guest');
  d.send({ t: 'chk', e: 'ADA@mail.ng' }); assert.equal((await d.next('chk')).used, 1);
  d.send({ t: 'chk', u: 'mail_ada' }); const k = await d.next('chk'); assert.ok(!k.ok && k.s.length === 3 && k.s.every(n => n.length <= 16), JSON.stringify(k));
  d.send({ t: 'chk', u: 'Mail_Bisi' }); assert.equal((await d.next('chk')).ok, 1);
  d.send({ t: 'reg', u: 'Mail_Bisi', p: 'secret77', e: 'ada@mail.ng' }); assert.equal((await d.next('err')).f, 'e');
  d.send({ t: 'reg', u: 'Mail_Bisi', p: 'secret77', e: 'bisi@mail.ng' }); await d.next('me');
  d.send({ t: 'email', e: 'ada@mail.ng' }); assert.equal((await d.next('err')).w, 'email', 'not the email of somebody else');
  d.send({ t: 'email', e: '' }); assert.equal((await d.next('err')).w, 'email', 'it cannot be taken off');
  const e = client(); await e.open; e.send({ t: 'login', u: 'ada@MAIL.ng', p: 'wrong-one' }); assert.match((await e.next('err')).m, /Wrong email/);
  e.send({ t: 'login', u: ' ada@MAIL.ng ', p: 'secret77' }); assert.equal((await e.next('me')).name, 'Mail_Ada');
  for (const x of [c, d, e]) x.close();
});
