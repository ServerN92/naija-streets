// The footballer: the match itself (many of them), then the career with fake players and a fake clock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { openDb } from '../src/db.js';
import * as SIM from '../src/footballsim.js';
import { createFootball, FOOTBALL, dayKind, nextKick, nextTrain, matchPay, trainGain, needs, mayMoveUp, shirtName } from '../src/football.js';

// ---------------------------------------------------------------- the match
const play = (seed, a, b, o = {}) => { const S = SIM.createMatch({ seed, size: o.size || 7, teams: [{ level: a }, { level: b }] }), i = o.me ? SIM.join(S, 0, { id: 1, auto: true, ...o.me }) : -1; SIM.run(S); return { S, R: SIM.result(S), i }; };
function many(n, a, b, o = {}) { const q = { goals: 0, w: 0, d: 0, l: 0, stuck: 0, r: 0, most: 0, ms: 0 }; const t = performance.now(); for (let k = 0; k < n; k++) { const { S, R, i } = play(k * 7919 + 13 + a * 3 + b, a, b, o), [x, y] = S.score; q.goals += (x + y) / n; q.most = Math.max(q.most, x + y); q[x > y ? 'w' : x < y ? 'l' : 'd'] += 1 / n; q.stuck += S.stuck; if (i >= 0) q.r += R.P[i].r / n; } q.ms = (performance.now() - t) / n; return q; }
const say = (T, n, q) => T.diagnostic(`${n}: goals ${q.goals.toFixed(2)} (most ${q.most}), win ${(q.w * 100).toFixed(0)}% draw ${(q.d * 100).toFixed(0)}% loss ${(q.l * 100).toFixed(0)}%${q.r ? ', own rating ' + q.r.toFixed(2) : ''}, restarts for a stuck ball ${q.stuck}, ${q.ms.toFixed(0)} ms`);

test('the page and the server have the same match file', () => {
  const f = u => fs.readFileSync(new URL(u, import.meta.url), 'utf8').replace(/\r/g, ''); assert.equal(f('../../src/football/sim.js'), f('../src/footballsim.js'), 'change src/football/sim.js, then copy it to server/src/footballsim.js'); assert.doesNotMatch(f('../src/footballsim.js'), /^import /m); assert.doesNotMatch(f('../src/footballsim.js'), /Math\.random/);
});
test('the same seed gives the same match, and a copy taken in the middle goes on the same way', () => {
  const A = play(77, 50, 50).S, B = play(77, 50, 50).S; assert.deepEqual(A, B); assert.notDeepEqual(play(78, 50, 50).S.P, A.P);
  const C = SIM.createMatch({ seed: 5 }); for (let i = 0; i < 2000; i++) SIM.step(C); const D = JSON.parse(JSON.stringify(C)); SIM.run(C); SIM.run(D); assert.deepEqual(C.score, D.score); assert.deepEqual(SIM.snap(C), SIM.snap(D));
});
test('even teams: football scores, no side is favoured, no stuck ball', t => {
  for (const [lv, size, lo, hi] of [[40, 7, 1.6, 3.6], [80, 7, 1.6, 4], [40, 5, 3, 7]]) { const q = many(120, lv, lv, { size }); say(t, `${size} a side, level ${lv}`, q); assert.ok(q.goals > lo && q.goals < hi, 'goals ' + q.goals); assert.ok(Math.abs(q.w - q.l) < .22, `fair ${q.w} ${q.l}`); assert.ok(q.most <= 15); assert.ok(q.stuck <= 1, 'stuck ' + q.stuck); }
});
test('the better team wins more often, but not always when it is only a little better', t => {
  const a = many(100, 45, 40), b = many(100, 60, 40); say(t, '45 against 40', a); say(t, '60 against 40', b); assert.ok(a.w > a.l + .1); assert.ok(a.l > .05); assert.ok(b.w > .8 && b.w > a.w);
});
test('training shows: the same player with more speed and accuracy wins more and is rated higher', t => {
  const a = many(100, 40, 40, { me: { speed: 30, accuracy: 30 } }), b = many(100, 40, 40, { me: { speed: 50, accuracy: 50 } }); say(t, 'one player of 30 in team 1', a); say(t, 'one player of 50 in team 1', b); assert.ok(b.w > a.w + .05); assert.ok(b.r > a.r + .3);
  const sp = many(80, 40, 40, { me: { speed: 80, accuracy: 30 } }), ac = many(80, 40, 40, { me: { speed: 30, accuracy: 80 } }); say(t, 'only speed 80', sp); say(t, 'only accuracy 80', ac); assert.ok(sp.r > a.r && ac.r > a.r, 'each of the two helps alone');
});
test('the ball and the players stay where they should through whole matches', () => {
  for (let k = 0; k < 12; k++) { const S = SIM.createMatch({ seed: 900 + k, teams: [{ level: 50 }, { level: 50 }] }), q = SIM.PITCH[7]; let goals = 0, fast = 0; while (S.phase !== 'end') { SIM.step(S); const b = S.ball; assert.ok(Number.isFinite(b.x + b.y + b.z) && Math.abs(b.x) < q.hx + 2 && Math.abs(b.z) < q.hz + 2 && b.y >= 0 && b.y < 9, JSON.stringify(b)); fast = Math.max(fast, Math.hypot(b.vx, b.vz)); for (const p of S.P) assert.ok(Math.abs(p.x) <= q.hx + 2.2 && Math.abs(p.z) <= q.hz + 2.2 && Number.isFinite(p.f) && Math.hypot(p.vx, p.vz) < 9.5); goals += S.ev.filter(e => e.k === 'goal').length; S.ev.length = 0; } assert.equal(goals, S.score[0] + S.score[1]); assert.ok(fast < 30); assert.ok(S.tick / 30 > 230 && S.tick / 30 < 300, 'about four minutes'); }
});
// a made-up person who only has the buttons: runs to the ball, tackles, passes forward and shoots near the goal
function thumbs(S, i, send) { const p = S.P[i], b = S.ball, d = SIM.attack(S, p.t); if (S.tick % 6) return; if (b.own === i) { const x = 30 * d - p.x, L = Math.hypot(x, p.z); return send({ x: x / L, z: -p.z / L, ...(L < 13 ? { k: 'shoot', az: S.tick % 4 ? .7 : -.7, pw: .6 } : p.hold > 45 ? { k: 'pass', ax: d, az: 0 } : {}) }); }
  const ours = b.own >= 0 && S.P[b.own].t === p.t, x = (ours ? Math.max(-20, Math.min(20, b.x + 8 * d)) : b.x) - p.x, z = (ours ? -b.z * .5 : b.z) - p.z, L = Math.hypot(x, z) || 1; send({ x: x / L, z: z / L, ...(!ours && L < 1.3 ? { k: 'tackle' } : {}) }); }
test('the buttons work: run, pass, shoot, tackle; standing still loses', t => {
  let w = 0, l = 0, idle = 0, g = 0, r = 0, ri = 0; const st = { pass: 0, shot: 0, tackle: 0 }, n = 50; for (let k = 0; k < n; k++) { for (const lazy of [0, 1]) { const S = SIM.createMatch({ seed: 300 + k }), i = SIM.join(S, 0, { id: 1, speed: 50, accuracy: 50 }); while (S.phase !== 'end') { if (!lazy) thumbs(S, i, m => SIM.input(S, i, m)); SIM.step(S); S.ev.length = 0; } const q = SIM.result(S).P[i], won = S.score[0] > S.score[1]; if (lazy) { idle += won; ri += q.r / n; assert.equal(q.busy, 0); } else { w += won; l += S.score[0] < S.score[1]; g += q.goal; r += q.r / n; for (const a in st) st[a] += q[a]; assert.ok(q.busy > .9); } } }
  t.diagnostic(`only buttons: won ${w} lost ${l} of ${n}, ${(g / n).toFixed(2)} goals, rating ${r.toFixed(2)}; standing still: won ${idle} of ${n}, rating ${ri.toFixed(2)}`); assert.ok(g > 0 && st.pass > 0 && st.shot > 0 && st.tackle > 0); assert.ok(w > idle * 2); assert.ok(r > ri + .8); assert.ok(ri < 6.2);
});
test('bad numbers from a page do nothing; a player who goes away is played by an NPC and keeps only their own work', () => {
  const S = SIM.createMatch({ seed: 9 }), i = SIM.join(S, 0, { id: 1, speed: 1e9, accuracy: NaN }); assert.ok(S.P[i].spd <= 100); for (const m of [null, 5, {}, { x: NaN, z: Infinity }, { x: 1e9, z: 1e9 }, { x: 1, k: 'goal' }, { k: 'shoot', az: 1e9, pw: -5 }]) { SIM.input(S, i, m); SIM.step(S); assert.ok(Math.hypot(S.P[i].in.x, S.P[i].in.z) <= 1.0001); } assert.equal(SIM.input(S, 0, { x: 1 }), false, 'an NPC is not for pages'); assert.equal(SIM.input(S, 99, { x: 1 }), false);
  SIM.away(S, i); assert.equal(SIM.input(S, i, { x: 1 }), false); SIM.run(S); const q = SIM.result(S).P[i]; assert.ok(q.on < .01); assert.equal(q.pass + q.goal + q.tackle, 0); const k = SIM.createMatch({ seed: 1 }); for (let n = 0; n < 6; n++) assert.ok(SIM.join(k, 0, { id: n }) > 0); assert.equal(SIM.join(k, 0, { id: 9 }), -1, 'six real players, the keeper is an NPC');
  const sn = SIM.snap(S), u = SIM.unsnap(JSON.parse(JSON.stringify(sn))); assert.equal(u.P.length, 14); assert.ok(Math.abs(u.ball.x - S.ball.x) < .01); assert.ok(JSON.stringify(sn).length < 420);
});

// ---------------------------------------------------------------- the career
const H2 = 120 * 60e3, D0 = Date.UTC(2026, 11, 30), MATCH = [0, 1].map(i => D0 + i * H2).find(t => dayKind(t) === 'match'), TRAIN = [0, 1].map(i => D0 + i * H2).find(t => dayKind(t) === 'train');
function setup() {
  const db = openDb(':memory:'), sent = [], online = new Map(), paid = {}; let t = MATCH, sd = 100;
  const mk = (name, sex = 'm') => { const id = db.addUser({ name, salt: Buffer.alloc(16), hash: Buffer.alloc(32), now: t, cash: 0 }), C = { user: { id, name }, cash: 0, sex, p: { has: true, x: 10, z: 10, id } }; online.set(id, C); return C; };
  const ctx = { online, send: (C, o) => sent.push([C.user.name, o]), err: (C, w, m) => sent.push([C.user.name, { t: 'err', m }]), ok: (C, w, m) => sent.push([C.user.name, { t: 'ok', m }]), give: (C, n) => { C.cash += n; }, credit: (uid, n) => { paid[uid] = (paid[uid] || 0) + n; }, sex: C => C.sex };
  const F = createFootball({ db, now: () => t, ctx, seed: () => ++sd }), last = (n, k) => [...sent].reverse().find(([a, o]) => a === n && o.t === k)?.[1];
  // to the next kick-off and through the match, beat by beat; each(S, sec) moves the players
  const match = each => { t = nextKick(t) + 10; F.tick(); const G = [...F.live]; for (let n = 0; F.live.size && n < 12000; n++) { t += 33; if (each) for (const g of G) each(g, n); F.tick(); if (sent.length > 4000) sent.splice(0, 2000); } assert.equal(F.live.size, 0); return G; };
  const train = (C, k, good = 1) => { F.handle(C, { a: 'train', k }); t += 61e3; F.handle(C, { a: 'end', ok: good * 10, of: 10 }); };
  const put = (C, o) => { const d = F.recOf(C.user.id); Object.assign(d, o); db.raw.prepare('INSERT INTO football(uid,data) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET data=excluded.data').run(C.user.id, JSON.stringify(d)); };
  const bot = L => (g) => { for (const C of L) { const h = g.H.find(x => x.uid === C.user.id); if (h && !h.left && g.S.phase !== 'end') thumbs(g.S, h.i, m => F.press(C, m)); } };
  return { db, F, mk, last, sent, online, paid, match, train, put, bot, adv: ms => { t += ms; }, set: v => { t = v; }, get t() { return t; } };
}
test('match days and training days take turns, and change places every day', () => {
  for (let i = 0; i < 48; i++) { const a = D0 + i * H2; assert.notEqual(dayKind(a) === dayKind(a + 864e5), true, 'the same hour tomorrow is the other kind'); if (i % 12 < 11) assert.notEqual(dayKind(a), dayKind(a + H2)); assert.ok(nextKick(a) > a && dayKind(nextKick(a)) === 'match'); assert.equal(dayKind(nextTrain(a)), 'train'); }
  assert.equal(nextKick(MATCH) - MATCH, 5 * 60e3); assert.equal(nextKick(MATCH + 5 * 60e3) - MATCH, 15 * 60e3); for (let k = nextKick(MATCH), n = 0; n < 40; n++, k = nextKick(k)) assert.ok((k % H2) + 5 * 60e3 <= H2, 'every match ends in its own day');
});
test('the pay of every team', () => {
  assert.deepEqual([0, 1, 2].map(i => matchPay(i, 2, 1)), [500000, 800000, 1200000]); assert.deepEqual([0, 1, 2].map(i => matchPay(i, 1, 1)), [225000, 360000, 900000]); assert.deepEqual([0, 1, 2].map(i => matchPay(i, 0, 1)), [100000, 100000, 900000]);
});
test('join, sign up, play, and be paid by the score of the server only', () => {
  const T = setup(), a = T.mk('Ada', 'f'); T.F.handle(a, { a: 'in' }); assert.match(T.last('Ada', 'err').m, /Join a team/); a.sex = ''; T.F.handle(a, { a: 'join' }); assert.match(T.last('Ada', 'err').m, /Pick your person/); a.sex = 'f'; T.F.handle(a, { a: 'join' }); assert.match(T.last('Ada', 'ok').m, /Mushin Stars Ladies/); assert.equal(T.last('Ada', 'fblme').m.shirt, 'ADA');
  const pays = new Set(); for (let n = 0; n < 4; n++) { const c = a.cash; T.F.handle(a, { a: 'in', role: 'fwd' }); assert.ok(T.last('Ada', 'fblme').m.q > 0); const [G] = T.match(T.bot([a])), e = T.last('Ada', 'fblend'), want = matchPay(0, G.S.score[0], G.S.score[1]); assert.equal(G.S.teams[0].name, 'Mushin Stars Ladies'); assert.equal(e.pay, want); assert.equal(a.cash - c, want); assert.ok(e.r >= 3 && e.r <= 10); pays.add(want); }
  const m = T.last('Ada', 'fblme').m; assert.equal(m.cur.m, 4); assert.equal(m.cur.w + m.cur.d + m.cur.l, 4); T.F.handle(a, { a: 'in' }); assert.match(T.last('Ada', 'err').m, /four matches today/); const c = a.cash; for (const k of ['end', 'settle', 'win', 'goal', 'pay']) T.F.handle(a, { a: k, s: [9, 0], pay: 1e9, r: 10 }); assert.equal(a.cash, c, 'no word from a page pays');
  const go = T.sent.find(([, o]) => o.t === 'fblgo')?.[1]; if (go) { assert.equal(go.P.length, 14); assert.ok(!JSON.stringify(go).includes('"n"'), 'no names on the pitch'); }
});
test('real players of one team play together, men and women apart, the seventh stands on the other side, the thirteenth in another match', () => {
  const T = setup(), L = []; for (let i = 0; i < 13; i++) { const C = T.mk('Man' + String.fromCharCode(65 + i)); L.push(C); T.F.handle(C, { a: 'join' }); T.F.handle(C, { a: 'in' }); } const w = T.mk('Bola', 'f'); T.F.handle(w, { a: 'join' }); T.F.handle(w, { a: 'in' });
  const G = T.match(T.bot([...L, w])); assert.equal(G.length, 3); assert.deepEqual(G.map(g => g.H.length).sort((x, y) => x - y), [1, 1, 12]); const big = G.find(g => g.H.length === 12); assert.equal(big.H.filter(h => big.S.P[h.i].t === 0).length, 6); assert.equal(G.find(g => g.side === 'f').H[0].name, 'Bola');
  for (const h of big.H) { const C = L.find(x => x.user.id === h.uid), t = big.S.P[h.i].t; assert.equal(C.cash, matchPay(0, big.S.score[t], big.S.score[1 - t])); }
});
test('who stands still, leaves or is away too long is not paid; a short break is forgiven', () => {
  const T = setup(), [a, b, c, d] = ['Ada', 'Bayo', 'Chi', 'Dan'].map(n => T.mk(n)); for (const C of [a, b, c, d]) { T.F.handle(C, { a: 'join' }); T.F.handle(C, { a: 'in' }); }
  T.match((g, n) => { T.bot([b, c, d])(g, n); if (n === 500) T.F.handle(b, { a: 'out' }); if (n === 1000) { T.online.delete(c.user.id); T.F.bye(c.user.id); } if (n === 2000) { T.online.set(c.user.id, c); T.F.hello(c); T.F.handle(c, { a: 'back' }); } if (n === 2500) { T.online.delete(d.user.id); T.F.bye(d.user.id); } });
  assert.equal(a.cash, 0); assert.equal(T.last('Ada', 'fblend').why, 'idle'); assert.equal(b.cash, 0); assert.equal(T.last('Bayo', 'fblend').why, 'left'); assert.ok(c.cash >= 100000, 'back in time'); assert.ok(!T.paid[d.user.id], 'gone after a third'); assert.equal(T.F.recOf(a.user.id).cur.m, 0); assert.equal(T.F.recOf(a.user.id).n, 1, 'it was one of the four');
  T.F.handle(c, { a: 'in' }); T.match((g, n) => { T.bot([c])(g, n); if (n === 6000) { T.online.delete(c.user.id); T.F.bye(c.user.id); } }); assert.ok(T.paid[c.user.id] >= 100000, 'the line dropped near the end: the pay comes to the account');
});
test('training: only on a training day, on the pitch, one minute, two of each a day, and never over the level of the team', () => {
  const T = setup(), a = T.mk('Ada'); T.F.handle(a, { a: 'join' }); T.F.handle(a, { a: 'train', k: 'speed' }); assert.match(T.last('Ada', 'err').m, /match day/); T.set(TRAIN); T.F.handle(a, { a: 'in' }); assert.match(T.last('Ada', 'err').m, /for training/); T.F.handle(a, { a: 'train', k: 'strength' }); assert.equal(T.F.recOf(a.user.id).start, 0);
  T.F.handle(a, { a: 'train', k: 'speed' }); T.adv(5e3); T.F.handle(a, { a: 'end', ok: 10, of: 10 }); assert.equal(T.last('Ada', 'fblwait').ms, 55e3); T.adv(56e3); T.F.handle(a, { a: 'end', ok: 999, of: 10 }); const one = T.F.recOf(a.user.id).sp; assert.ok(Math.abs(one - 30 - trainGain(30)) < .02); T.F.handle(a, { a: 'end', ok: 10, of: 10 }); assert.equal(T.F.recOf(a.user.id).sp, one, 'not twice');
  T.F.handle(a, { a: 'train', k: 'speed' }); T.adv(61e3); a.p.x = 500; T.F.handle(a, { a: 'end', ok: 1, of: 1 }); assert.match(T.last('Ada', 'err').m, /left the training/); a.p.x = 10; T.train(a, 'speed', 0); const two = T.F.recOf(a.user.id).sp; assert.ok(Math.abs(two - one - trainGain(one, 0)) < .02, 'bad training gives half'); T.F.handle(a, { a: 'train', k: 'speed' }); assert.match(T.last('Ada', 'err').m, /two times today/); T.train(a, 'accuracy'); assert.ok(T.F.recOf(a.user.id).ac > 31); assert.equal(T.F.recOf(a.user.id).cur.tr, 3);
  T.put(a, { sp: 49.8, ts: 0 }); T.train(a, 'speed'); assert.equal(T.F.recOf(a.user.id).sp, 50, 'team 1 teaches up to 50'); assert.equal(T.last('Ada', 'fbldone').top, 1); T.put(a, { ts: 0 }); T.train(a, 'speed'); assert.equal(T.F.recOf(a.user.id).sp, 50);
  T.adv(3 * 864e5); assert.equal(T.F.recOf(a.user.id).sp, 50, 'three days of rest are free'); T.adv(4 * 864e5); assert.equal(T.F.recOf(a.user.id).sp, 48); T.adv(90 * 864e5); assert.equal(T.F.recOf(a.user.id).sp, 40, 'ten points at most'); T.F.handle(a, { a: 'quit' }); T.F.handle(a, { a: 'join' }); assert.equal(T.F.recOf(a.user.id).sp, 40, 'looking and saving does not slip it twice'); T.set(nextTrain(T.t)); T.train(a, 'speed'); assert.ok(T.F.recOf(a.user.id).sp > 40);
});
test('moving up needs all of it; a great defender goes up without goals', () => {
  const d = { tm: 0, sp: 45, ac: 45, cur: { m: 12, w: 6, tr: 16, g: 5, a: 3 }, rt: Array(10).fill(7) }; assert.ok(mayMoveUp(d)); for (const [k, v] of [['sp', 44.9], ['ac', 30], ['rt', Array(9).fill(9)], ['rt', Array(10).fill(6.9)]]) assert.ok(!mayMoveUp({ ...d, [k]: v }), k); for (const k of ['m', 'w', 'tr', 'g']) assert.ok(!mayMoveUp({ ...d, cur: { ...d.cur, [k]: d.cur[k] - 1 } }), k);
  assert.ok(mayMoveUp({ ...d, cur: { ...d.cur, g: 0, a: 0 }, rt: Array(10).fill(7.3) }), 'performance in place of goals'); assert.equal(needs({ ...d, tm: 2 }), null); assert.ok(!mayMoveUp({ ...d, tm: 2 }));
  const T = setup(), a = T.mk('Ada'); T.F.handle(a, { a: 'join' }); T.put(a, { sp: 46, ac: 46, td: '2026-12-30', cur: { m: 11, w: 6, d: 0, l: 5, tr: 16, g: 8, a: 0 }, rt: Array(10).fill(9) }); T.F.handle(a, { a: 'in' }); T.match(T.bot([a])); const q = T.F.recOf(a.user.id); assert.equal(q.tm, 1); assert.equal(T.last('Ada', 'fblend').up, 'Surulere Rangers'); assert.equal(q.cur.m, 0, 'the count starts again'); assert.equal(T.F.post(a.user.id), 1);
  T.F.handle(a, { a: 'in' }); const c = a.cash, [G] = T.match(T.bot([a])); assert.equal(G.tm, 1); assert.equal(a.cash - c, matchPay(1, ...G.S.score));
});
test('the whole way up with the buttons, four matches and four trainings a day: weeks, not days', t => {
  const T = setup(), a = T.mk('Ada'); T.F.handle(a, { a: 'join' }); const when = []; let day = 0, n = 0; for (; day < 70 && T.F.recOf(a.user.id).tm < 2; day++) { const tm = T.F.recOf(a.user.id).tm, d0 = D0 + day * 864e5, tr = nextTrain(d0); T.set(tr); for (const k of ['speed', 'speed', 'accuracy', 'accuracy']) T.train(a, k, .8); T.set(tr + H2); for (let i = 0; i < 4; i++) { T.F.handle(a, { a: 'in', role: 'fwd' }); T.match(T.bot([a])); n++; } if (T.F.recOf(a.user.id).tm > tm) when.push(day + 1); }
  const d = T.F.recOf(a.user.id); t.diagnostic(`team 2 after ${when[0]} days, team 3 after ${when[1]} days, ${n} matches (${d.all.w} won, ${d.all.d} drawn, ${d.all.l} lost), ${d.all.g} goals, skills ${d.sp} and ${d.ac}, earned ${d.earned.toLocaleString('en')}`); assert.ok(when[0] >= 5, 'not in a few days: ' + when); assert.ok(!when[1] || when[1] >= when[0] + 8);
});
test('the shirt: a name made by the player, letters only, no bad words, free to change', () => {
  for (const [a, b] of [['Chidi', 'CHIDI'], [" o'neil ", "O'NEIL"], ['Ada  B.', 'ADA B.'], ['Jay-Jay', 'JAY-JAY'], ['Chidi10', ''], ['x', ''], ['Abcdefghijklm', ''], ['f.u c k', ''], ['shit', ''], ['<b>', ''], ['', ''], [null, '']]) assert.equal(shirtName(a), b, String(a));
  const T = setup(), a = T.mk('ada_22'); T.F.handle(a, { a: 'shirt', n: 'ADA' }); assert.match(T.last('ada_22', 'err').m, /Join/); T.F.handle(a, { a: 'join' }); assert.match(T.last('ada_22', 'ok').m, /write your name/); T.F.handle(a, { a: 'shirt', n: 'Ada 9' }); assert.match(T.last('ada_22', 'err').m, /no numbers/); T.F.handle(a, { a: 'shirt', n: 'Ada' }); assert.equal(T.F.recOf(a.user.id).shirt, 'ADA'); T.F.handle(a, { a: 'shirt', n: 'Queen' }); assert.equal(T.F.recOf(a.user.id).shirt, 'QUEEN');
});
test('the phone page shows the pay and the teams of the server', async () => {
  const J = await import('../../src/footballjob.js'); assert.deepEqual(J.TEAMS, FOOTBALL.teams.map(x => [x.name, x.win, x.draw, x.loss])); assert.equal(J.PER_DAY, FOOTBALL.perDay); assert.equal(J.DRILLS, FOOTBALL.drills);
});
test('another work in the middle of a match ends the football work; a dropped line before kick-off keeps the place', () => {
  const T = setup(), a = T.mk('Ada'), b = T.mk('Bayo'); for (const C of [a, b]) { T.F.handle(C, { a: 'join' }); T.F.handle(C, { a: 'in' }); }
  T.online.delete(b.user.id); T.F.bye(b.user.id); T.online.set(b.user.id, b); T.F.hello(b);
  const G = T.match((g, n) => { T.bot([a, b])(g, n); if (n === 500) { T.F.handle(a, { a: 'quit' }); assert.equal(T.F.recOf(a.user.id).on, 0); } });
  assert.ok(G.some(g => g.H.some(h => h.uid === b.user.id)), 'the place was kept'); assert.ok(!a.cash); assert.equal(T.F.recOf(a.user.id).on, 0); assert.ok(b.cash > 0);
});
test('the whole training pitch counts: it is longer than 80 m from the gate', () => assert.ok(FOOTBALL.near >= 130));
