/* ================= the football match, only the rules (no pictures, no three.js) =================
   One match between two teams of 7 (or 5). The server runs it and decides everything: the ball, the goals, the score and every
   player's rating. The page may run the same file to guess a little ahead, or for a friendly with nobody online.
   server/src/footballsim.js is an exact copy (the server's box holds only server/src); football.test.js checks that they match.

   Metres and seconds. x runs along the pitch (goals at x = -hx and +hx), z across it, y up. Team 0 attacks +x in the first half.
   The whole match is one plain object, so it can be copied with JSON. The same seed and the same inputs give the same match
   (on the same kind of JavaScript engine: sin and exp may differ in the last digit between two browsers, so the server's word counts).

     const S = createMatch({ seed, size: 7, teams: [{ level: 40 }, { level: 40 }] });
     const i = join(S, 0, { id, name, speed, accuracy });      // a real player takes an NPC's place
     input(S, i, { x, z, k: 'pass' | 'shoot' | 'tackle', ax, az, pw });   // what they press
     step(S);                                                  // one thirtieth of a second
     leave(S, i);                                              // the NPC takes the place back                                  */

export const HZ = 30, DT = 1 / HZ;
export const PITCH = {   // gw: half the goal's width. 5 is the size of the sandlot that stands in the game already
  5: { hx: 25, hz: 15, gw: 2.5, gh: 2.1, box: 6, boxW: 5.5 },
  7: { hx: 30, hz: 19, gw: 2.5, gh: 2.1, box: 8, boxW: 9 },
};
const FORM = {   // role, place along the half (-1 own goal), place across
  5: [['gk', -.95, 0], ['def', -.58, 0], ['mid', -.15, -.55], ['mid', -.15, .55], ['fwd', .25, 0]],
  7: [['gk', -.95, 0], ['def', -.6, -.38], ['def', -.6, .38], ['mid', -.25, 0], ['wing', -.02, -.68], ['wing', -.02, .68], ['fwd', .28, 0]],
};
export const T = { half: 115, rest: 6, goal: 3.5, g: 9.81, roll: 1.7, drag: .07, reach: .85, stuck: 9 };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, hyp = (x, z) => Math.sqrt(x * x + z * z);

// ---- chance: one number that changes with every use, kept in the match
function rnd(S) { let t = S.rs = (S.rs + 0x6D2B79F5) | 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const gauss = S => (rnd(S) + rnd(S) + rnd(S) + rnd(S) - 2) * 1.73;   // about a normal spread
const pct = v => clamp(+v || 0, 0, 100) / 100;

const newStats = () => ({ goal: 0, assist: 0, shot: 0, onT: 0, pass: 0, passOk: 0, tackle: 0, tackleNo: 0, lost: 0, steal: 0, save: 0, og: 0 });
export function createMatch({ seed = 1, size = 7, teams = [{}, {}], half = T.half } = {}) {
  const S = { v: 1, size: PITCH[size] ? size : 7, rs: seed | 0, tick: 0, half: 1, halfT: half, clock: 0, phase: 'set', wait: 0, set: null, score: [0, 0], stuck: 0, mark: { x: 0, z: 0, t: 0 }, press: [-1, -1], cover: [-1, -1], P: [], ev: [],
    ball: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, own: -1, last: -1, pass: -1, to: -1, shot: 0, save: 0 }, teams: teams.map((t, i) => ({ name: t.name || (i ? 'Away' : 'Home'), level: t.level ?? 40 })) };
  for (let t = 0; t < 2; t++) FORM[S.size].forEach(([role], k) => { const L = S.teams[t].level, sk = () => clamp(Math.round(L + gauss(S) * 5), 1, 100);
    S.P.push({ i: S.P.length, t, k, role, x: 0, z: 0, vx: 0, vz: 0, f: 0, spd: sk(), acc: sk(), cd: 0, tk: 0, down: 0, act: '', actT: 0, think: 0, hold: 0, from: -1, react: 0, call: 0, mark: -1, human: null, away: false, auto: false, in: { x: 0, z: 0 }, want: null, on: 0, busy: 0, st: newStats(), own0: null }); });
  for (const p of S.P) p.npc = { spd: p.spd, acc: p.acc };
  kickoff(S, 0); return S;
}
export const attack = (S, t) => (t === 0) === (S.half === 1) ? 1 : -1;
const K = S => PITCH[S.size], ev = (S, k, o) => S.ev.push({ k, t: S.tick, ...o });
const ai = p => !p.human || p.away || p.auto;
const count = (p, k, n = 1) => { (p.human && p.away ? p.own0 : p.st)[k] += n; };   // what the NPC does for a player who is away is not theirs

// ---- real players
export function join(S, team, { id, name = '', speed = 30, accuracy = 30, role = '', auto = false } = {}) {
  const free = S.P.filter(p => p.t === team && !p.human && p.role !== 'gk'); if (!free.length) return -1;
  const order = ['fwd', 'mid', 'wing', 'def'], p = free.find(q => q.role === role) || free.sort((a, b) => order.indexOf(a.role) - order.indexOf(b.role) || a.i - b.i)[0];
  Object.assign(p, { human: { id, name }, away: false, auto, spd: clamp(speed, 1, 100), acc: clamp(accuracy, 1, 100), in: { x: 0, z: 0 }, want: null, on: 0, busy: 0, st: newStats(), own0: newStats() }); return p.i;
}
export function leave(S, i) { const p = S.P[i]; if (p && p.human) Object.assign(p, { human: null, away: false, auto: false, spd: p.npc.spd, acc: p.npc.acc, want: null, st: newStats() }); }
export function away(S, i, yes = true) { const p = S.P[i]; if (p && p.human) { p.away = !!yes; p.in = { x: 0, z: 0 }; p.want = null; } }   // the line dropped: the NPC plays on, the place stays theirs
// what a player presses. Nothing here can move the ball or the player by itself: it is only a wish, and bad numbers are thrown away
export function input(S, i, m) {
  const p = S.P[i]; if (!p || !p.human || p.away || !m || typeof m !== 'object') return false;
  const f = v => Number.isFinite(v) ? clamp(v, -1, 1) : 0; let x = f(m.x), z = f(m.z); const l = hyp(x, z); if (l > 1) { x /= l; z /= l; } p.in = { x, z };
  if (m.k === 'pass' || m.k === 'shoot' || m.k === 'tackle') p.want = { k: m.k, ax: f(m.ax), az: f(m.az), pw: Number.isFinite(m.pw) ? clamp(m.pw, 0, 1) : .6, till: S.tick + 10 };
  return true;
}

// ---- starts and restarts
const home = (S, p, u, v) => { const q = K(S), d = attack(S, p.t); return { x: u * q.hx * d, z: v * q.hz * d }; };
function kickoff(S, team) {
  const q = K(S); for (const p of S.P) { const [, u, v] = FORM[S.size][p.k], h = home(S, p, Math.min(-.08, u * .8 - .12), v * .9); Object.assign(p, { x: h.x, z: h.z, vx: 0, vz: 0, f: attack(S, p.t) > 0 ? 0 : Math.PI, down: 0, cd: 0, tk: 0, from: -1, want: null, act: '', react: 0 }); }
  const own = S.P.filter(p => p.t === team && p.role !== 'gk'), tk = own.find(p => p.role === 'fwd' && ai(p)) || own.filter(ai).pop() || own.at(-1); tk.x = -.5 * attack(S, team); tk.z = 0;
  restart(S, 'kickoff', team, 0, 0, tk); void q;
}
function restart(S, kind, team, x, z, taker) {
  const b = S.ball, L = S.P.filter(p => p.t === team), by = a => a.sort((m, n) => hyp(m.x - x, m.z - z) - hyp(n.x - x, n.z - z))[0];
  if (!taker) taker = kind === 'goalkick' || kind === 'drop' ? L.find(p => p.role === 'gk') : by(L.filter(p => p.role !== 'gk' && ai(p))) || by(L.filter(p => p.role !== 'gk'));
  Object.assign(b, { x, y: 0, z, vx: 0, vy: 0, vz: 0, own: -1, pass: -1, to: -1, shot: 0, save: 0, last: taker.i });
  S.phase = 'set'; S.set = { kind, team, x, z, taker: taker.i, t: 0 }; S.mark = { x, z, t: 0 }; for (const p of S.P) p.from = -1; if (kind !== 'kickoff') ev(S, kind, { team });
}

// ---- kicks
function kick(S, p, vx, vy, vz) { const b = S.ball; Object.assign(b, { vx, vy, vz, own: -1, last: p.i, shot: 0, save: 0, pass: -1, to: -1 }); b.y = Math.max(b.y, .02); p.cd = 12; p.hold = 0; p.act = ''; if (S.phase === 'set') { S.phase = 'play'; S.set = null; } S.mark = { x: b.x, z: b.z, t: 0 }; }
const nearFoe = (S, p) => { let d = 99, f = null; for (const o of S.P) if (o.t !== p.t && !o.down) { const e = hyp(o.x - p.x, o.z - p.z); if (e < d) { d = e; f = o; } } return [d, f]; };
// how close a foe stands to the line of a ball from a to b (the foe has more time near the end)
function lane(S, t, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, L = Math.sqrt(L2); let m = 9; for (const o of S.P) { if (o.t === t || o.down) continue; const k = clamp(((o.x - ax) * dx + (o.z - az) * dz) / L2, 0, 1), d = hyp(ax + dx * k - o.x, az + dz * k - o.z) - k * L * .09; if (d < m) m = d; } return m; }
function passTo(S, p, x, z, to) {
  const b = S.ball, d0 = Math.max(1, hyp(x - b.x, z - b.z)), a = pct(p.acc), sq = nearFoe(S, p)[0] < 1.6 ? 1.35 : 1, e = gauss(S) * lerp(.15, .03, a) * sq, d = d0 * (1 + gauss(S) * lerp(.14, .03, a)), L = Math.atan2(z - b.z, x - b.x) + e;
  const high = d0 > 9 && lane(S, p.t, b.x, b.z, x, z) < .9 || d0 > 24, dec = T.roll + T.drag * 8; let v = Math.sqrt(40 + 2 * dec * d), vy = .3; if (high) { vy = clamp(3.4 + d * .1, 3.5, 6.2); v = d * .82 / (2 * vy / T.g); }
  kick(S, p, Math.cos(L) * v, vy, Math.sin(L) * v); p.act = 'pass'; p.actT = S.tick; b.pass = p.i; b.to = to; count(p, 'pass'); ev(S, 'pass', { i: p.i, to });
}
function shoot(S, p, az, pw) {   // az: -1 one post, +1 the other; pw: how hard (hard and high is harder to keep straight)
  const q = K(S), b = S.ball, d = attack(S, p.t), a = pct(p.acc), gx = q.hx * d, gz = clamp(az, -1, 1) * (q.gw - .25), dist = hyp(gx - b.x, gz - b.z), v = 13 + 11 * pw, sq = nearFoe(S, p)[0] < 1.5 ? 1.3 : 1;
  const L = Math.atan2(gz - b.z, gx - b.x) + gauss(S) * lerp(.14, .04, a) * (.75 + .5 * pw) * sq, t = dist / v, aimY = .25 + pw * 1.15 + gauss(S) * lerp(.75, .3, a) * (.5 + dist / 20), vy = (Math.max(.1, aimY) + .5 * T.g * t * t) / t;
  kick(S, p, Math.cos(L) * v, Math.min(vy, 9), Math.sin(L) * v); b.shot = p.i + 1; p.act = 'shoot'; p.actT = S.tick; count(p, 'shot'); ev(S, 'shot', { i: p.i });
  const bz = b.z + Math.tan(L) * (gx - b.x); if (Math.cos(L) * d > 0 && Math.abs(bz) < q.gw && aimY < q.gh) { count(p, 'onT'); b.save = 1; } for (const o of S.P) if (o.role === 'gk' && o.t !== p.t) o.react = Math.round(lerp(9, 4, pct(o.acc)) + rnd(S) * 4);
}
const LN = v => clamp(v, -.5, 2.2) * .55 - (v < .7 ? .6 : 0);   // a foe on the line costs much
// the best man to pass to: [score, player]
function bestPass(S, p, aim) {
  const q = K(S), d = attack(S, p.t), b = S.ball; let best = null, bs = -9;
  for (const m of S.P) { if (m.t !== p.t || m === p || m.down) continue; const lead = clamp(hyp(m.x - b.x, m.z - b.z) / 14, .1, 1), x = clamp(m.x + m.vx * lead, -q.hx + .8, q.hx - .8), z = clamp(m.z + m.vz * lead, -q.hz + .8, q.hz - .8), dx = x - b.x, dz = z - b.z, L = hyp(dx, dz); if (L < 3) continue;
    let s; if (aim) { const c = (dx * aim[0] + dz * aim[1]) / L; if (c < .6) continue; s = c * 3 - L * .025; }
    else { if (L > 27 || (m.role === 'gk' && p.role !== 'def')) continue; s = clamp(dx * d / 12, -.5, 1) * .6 + LN(lane(S, p.t, b.x, b.z, x, z)) + clamp(nearFoe(S, m)[0], 0, 5) * .13 - L * .012 - (m.role === 'gk' ? .8 : 0) + (m.call > S.tick ? .6 : 0) + (hyp(q.hx * d - x, z) < 13 ? .35 : 0) - (m.role === 'fwd' ? .15 : 0) + rnd(S) * .2; }
    if (s > bs) { bs = s; best = { p: m, x, z }; } }
  return [bs, best];
}

// ---- the heads of the players: where to run (x, z, how fast), and what to do with the ball
const go = (p, x, z, k = 1) => { const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz); p.gx = d > .05 ? dx / d * Math.min(1, d / 1.2) * k : 0; p.gz = d > .05 ? dz / d * Math.min(1, d / 1.2) * k : 0; };
function withBall(S, p) {
  const q = K(S), d = attack(S, p.t), b = S.ball, gx = q.hx * d, [fd, foe] = nearFoe(S, p), set = S.phase === 'set', dist = hyp(gx - p.x, p.z); p.hold++;
  if (p.role === 'gk') { go(p, p.x, p.z); if (p.hold < 24 && !set) return; const [, m] = bestPass(S, p); if (m) passTo(S, p, m.x, m.z, m.p.i); return; }
  if (set) { go(p, p.x, p.z); if (p.hold < 8) return; const [, m] = bestPass(S, p); if (m) passTo(S, p, m.x, m.z, m.p.i); return; }
  if (p.hold >= 7 && --p.think <= 0) { p.think = 5 + Math.floor(rnd(S) * 5);
    const ang = Math.abs(p.z) / Math.max(1, Math.abs(gx - p.x)), open = lane(S, p.t, p.x, p.z, gx, 0), good = clamp((20 - dist) / 13, 0, 1) * (ang > 1.3 ? .25 : 1) * (open < .2 ? .55 : 1);
    if (good > 0 && rnd(S) < good * good * 1.1 + (dist < 9 ? .35 : 0)) { const side = rnd(S) < .5 ? -1 : 1; return shoot(S, p, side * (.55 + rnd(S) * .4), .45 + rnd(S) * .5); }
    const [s, m] = bestPass(S, p); if (m && (s > 2.05 - Math.min(.7, p.hold * .005) || (fd < 2 && s > .8) || (fd < 1.3 && s > .25) || p.hold > 130)) return passTo(S, p, m.x, m.z, m.p.i); }
  let x = gx - p.x, z = -p.z * (dist < 18 ? 1 : .15); const l = hyp(x, z) || 1; x /= l; z /= l;   // run at goal, and go round a man in the way
  if (foe && fd < 4) { const ox = foe.x - p.x, oz = foe.z - p.z, in1 = (ox * x + oz * z) / fd; if (in1 > .2) { const side = (x * oz - z * ox) > 0 ? -1 : 1, k = (4 - fd) / 4 * 1.5; const nx = x - z * side * k, nz = z + x * side * k; x = nx; z = nz; } }
  if (Math.abs(p.z) > q.hz - 1.5 && z * p.z > 0) z = 0; if (Math.abs(p.x) > q.hx - 1.5 && x * p.x > 0) { x = 0; z = -Math.sign(p.z || 1); } const n = hyp(x, z) || 1; p.gx = x / n; p.gz = z / n;
}
function keeper(S, p) {
  const q = K(S), d = attack(S, p.t), gx = -q.hx * d, b = S.ball, loose = b.own < 0;
  if (loose && S.phase === 'play') { const to = -b.vx * d;   // the ball comes: after a moment, to the place where it will pass
    if (to > 5) { const t = (b.x - p.x) * d / to, z = b.z + b.vz * t; if (t > 0 && t < 1.6 && Math.abs(z) < q.gw + 1) { if (p.react > 0) { p.react--; p.gx = p.gz = 0; return; } const dz = z - p.z; p.gx = 0; p.gz = clamp(dz * 3, -1, 1); p.dive = 1; if (Math.abs(dz) > .7 && t < .5 && p.act !== 'dive') { p.act = 'dive'; p.actT = S.tick; } return; } }
    if (Math.abs(b.x - gx) < q.box && Math.abs(b.z) < q.boxW && S.press[p.t] === p.i) return go(p, b.x, b.z); }
  const dx = b.x - gx, D = hyp(dx, b.z) || 1, out = clamp(D * .13, .5, 3.2); go(p, gx + dx / D * out, b.z / D * out * 1.1);
}
function noBall(S, p) {
  const q = K(S), d = attack(S, p.t), b = S.ball, o = b.own >= 0 ? S.P[b.own] : null, ours = o ? o.t === p.t : b.pass >= 0 && S.P[b.pass].t === p.t, [role, fu, fv] = FORM[S.size][p.k], bu = b.x * d / q.hx;
  if (S.phase === 'play') {
    if (!o && (b.to === p.i || S.press[p.t] === p.i)) { const m = meet(S, p); return go(p, m.x, m.z); }
    if (o && o.t !== p.t && o.role !== 'gk') {
      if (S.press[p.t] === p.i) { const gx = -q.hx * d, D = hyp(gx - o.x, o.z) || 1; go(p, b.x + (gx - o.x) / D * .35 + o.vx * .12, b.z - o.z / D * .35 + o.vz * .12); if (hyp(b.x - p.x, b.z - p.z) < 1.25 && !p.tk) tackle(S, p); return; }
      if (S.cover[p.t] === p.i) { const gx = -q.hx * d, D = hyp(gx - o.x, o.z) || 1, k = Math.min(5, D * .5) / D; return go(p, o.x + (gx - o.x) * k, o.z - o.z * k); } } }
  let u = fu + bu * .5 + (ours ? .2 : -.12), v = fv * (ours ? 1 : .75) + b.z * d / q.hz * (ours ? .1 : .3); if (role === 'def') u = Math.min(u, ours ? .2 : -.2); if (ours && role === 'fwd') u = Math.max(u, Math.min(.72, bu + .25));
  if (ours && role !== 'def') { const w = Math.sin(S.tick / 47 + p.i * 2.1); v += w * .28; u += Math.cos(S.tick / 61 + p.i) * .1 + (role === 'fwd' ? 0 : .1); if (role === 'wing' && bu > .35) v *= .65; }
  const h = home(S, p, clamp(u, -.88, .86), clamp(v, -.92, .92)); let x = h.x, z = h.z;
  if (!ours && p.mark >= 0) { const m = S.P[p.mark], gx = -q.hx * d, D = hyp(gx - m.x, m.z) || 1, mx = m.x + (gx - m.x) / D * 1.5, mz = m.z - m.z / D * 1.5; x = lerp(x, mx, .5); z = lerp(z, mz, .5); }
  go(p, x, z, hyp(x - p.x, z - p.z) > 5 ? 1 : .75);
}
// where a player can meet a loose ball
function meet(S, p) { const b = S.ball, v = 5 + 2.4 * pct(p.spd), q = K(S); let x = b.x, z = b.z, vx = b.vx, vz = b.vz, t = 0; for (let i = 0; i < 18; i++) { const d = hyp(x - p.x, z - p.z); if (d / v <= t + .12) break; const s = hyp(vx, vz), n = Math.max(0, s - (b.y > .2 && t < .6 ? .1 : T.roll + T.drag * s) * .15), k = s > .01 ? n / s : 0; vx *= k; vz *= k; x += vx * .15; z += vz * .15; t += .15; } return { x: clamp(x, -q.hx, q.hx), z: clamp(z, -q.hz, q.hz), t: Math.max(t, hyp(x - p.x, z - p.z) / v) }; }
// every few beats: who goes to the ball, who stands behind him, who watches whom
function plan(S) {
  const b = S.ball, o = b.own >= 0 ? S.P[b.own] : null, q = K(S);
  for (let t = 0; t < 2; t++) { const L = S.P.filter(p => p.t === t && !p.down), d = attack(S, t), cost = p => { if (p.role === 'gk' && !(Math.abs(b.x + q.hx * d) < q.box && Math.abs(b.z) < q.boxW && !o)) return 99; if (!ai(p) && (p.in.x * (b.x - p.x) + p.in.z * (b.z - p.z)) <= 0) return 50;   // a real player who does not go for it is not waited for
      const m = o ? hyp(o.x - p.x, o.z - p.z) / 6 + ((p.x - o.x) * d > 0 ? .5 : 0) : meet(S, p).t; return m - (S.press[t] === p.i ? .15 : 0); };
    const r = L.map(p => [cost(p), p]).sort((a, c) => a[0] - c[0] || a[1].i - c[1].i); S.press[t] = o && o.t === t ? -1 : r[0][1].i; S.cover[t] = r[1] && r[1][0] < 50 ? r[1][1].i : -1;
    const foes = S.P.filter(f => f.t !== t && f.role !== 'gk' && f !== o).sort((a, c) => (a.x - c.x) * d), used = new Set(); for (const p of L) p.mark = -1;
    for (const f of foes) { if (f.x * d > q.hx * .25) continue; let m = null, md = 14; for (const p of L) { if (p.role === 'gk' || p.i === S.press[t] || p.i === S.cover[t] || used.has(p)) continue; const e = hyp(p.x - f.x, p.z - f.z); if (e < md) { md = e; m = p; } } if (m) { used.add(m); m.mark = f.i; } } }
}
function tackle(S, p) {
  const b = S.ball, o = b.own >= 0 ? S.P[b.own] : null; p.tk = 32 + Math.floor(rnd(S) * 20); if (S.phase !== 'play' || p.down) return; p.act = 'tackle'; p.actT = S.tick;
  if (!o || o.t === p.t || o.role === 'gk') return; const d = hyp(b.x - p.x, b.z - p.z); if (d > 1.7) { p.down = 14; return; }
  const sk = q => (q.spd + q.acc) / 2, ok = rnd(S) < clamp(.34 + (sk(p) - sk(o)) / 100 * .7 - Math.max(0, d - 1) * .25 + (hyp(o.vx, o.vz) < 1 ? .25 : 0), .12, .8);
  if (ok) { count(p, 'tackle'); count(o, 'lost'); o.cd = 22; o.down = 8; o.hold = 0; const a = Math.atan2(b.z - p.z, b.x - p.x) + gauss(S) * .7; kick(S, p, Math.cos(a) * 3.2, .2, Math.sin(a) * 3.2); p.cd = 4; p.act = 'tackle'; ev(S, 'tackle', { i: p.i, o: o.i }); }
  else { count(p, 'tackleNo'); p.down = 20; }
}

// ---- one thirtieth of a second
function gain(S, p) {   // the ball is his now
  const b = S.ball; if (b.shot && p.role === 'gk' && S.P[b.shot - 1].t !== p.t && b.save) { count(p, 'save'); ev(S, 'save', { i: p.i }); }
  p.from = -1; if (b.pass >= 0 && b.pass !== p.i) { const k = S.P[b.pass]; if (k.t === p.t) { count(k, 'passOk'); p.from = k.i; } else count(p, 'steal'); }
  Object.assign(b, { own: p.i, last: p.i, pass: -1, to: -1, shot: 0, save: 0, vx: 0, vy: 0, vz: 0, y: 0 }); p.hold = 0; p.think = 0;
}
function goal(S, side) {
  const t = attack(S, 0) === side ? 0 : 1, b = S.ball, l = S.P[b.shot ? b.shot - 1 : b.last]; S.score[t]++; let by = -1, as = -1;
  if (l && l.t === t) { by = l.i; count(l, 'goal'); if (l.from >= 0) { as = l.from; count(S.P[as], 'assist'); } } else if (l) count(l, 'og');
  ev(S, 'goal', { team: t, i: by, a: as, og: l && l.t !== t ? l.i : -1, s: [...S.score], m: minute(S) }); S.phase = 'goal'; S.wait = T.goal * HZ; S.next = 1 - t; b.own = -1; b.vx *= .15; b.vz *= .15; b.vy = 0;
}
function ballStep(S) {
  const b = S.ball, q = K(S);
  if (b.own >= 0) { const p = S.P[b.own], r = S.phase === 'set' ? .4 : .55, c = Math.cos(p.f), s = Math.sin(p.f); b.x += (p.x + c * r - b.x) * .5; b.z += (p.z + s * r - b.z) * .5; b.y = 0; if (p.role === 'gk') { b.x = clamp(b.x, -q.hx + .1, q.hx - .1); } }
  else { const ox = b.x, oz = b.z, oy = b.y; b.x += b.vx * DT; b.z += b.vz * DT; b.y += b.vy * DT;
    if (b.y || b.vy > 0) { b.vy -= T.g * DT; if (b.y <= 0) { b.y = 0; b.vy = b.vy < -1.2 ? -b.vy * .5 : 0; b.vx *= .88; b.vz *= .88; } } const s = hyp(b.vx, b.vz), n = Math.max(0, s - (b.y > .05 ? .15 : T.roll + T.drag * s) * DT), k = s > 1e-6 ? n / s : 0; b.vx *= k; b.vz *= k;
    if (Math.abs(b.x) > q.hx && Math.abs(ox) <= q.hx && S.phase === 'play') {   // over the goal line: between the posts and under the bar?
      const side = Math.sign(b.x), f = (q.hx - Math.abs(ox)) / Math.max(1e-6, Math.abs(b.x) - Math.abs(ox)), z = lerp(oz, b.z, f), y = lerp(oy, b.y, f);
      if (Math.abs(z) < q.gw - .06 && y < q.gh - .06) return goal(S, side);
      if ((Math.abs(Math.abs(z) - q.gw) <= .06 && y < q.gh) || (Math.abs(y - q.gh) <= .06 && Math.abs(z) < q.gw)) { b.x = side * (q.hx - .1); b.vx *= -.55; b.vz += gauss(S) * 2; ev(S, 'post', {}); return; } } }
  if (S.phase !== 'play') return;
  if (Math.abs(b.x) > q.hx + .05) { const side = Math.sign(b.x), def = attack(S, 0) === side ? 1 : 0, l = S.P[b.last]; if (b.own >= 0) S.P[b.own].hold = 0;
    return l.t === def ? restart(S, 'corner', 1 - def, side * (q.hx - .3), (b.z < 0 ? -1 : 1) * (q.hz - .3)) : restart(S, 'goalkick', def, side * (q.hx - q.box * .6), (b.z < 0 ? -1 : 1) * 2); }
  if (Math.abs(b.z) > q.hz + .05) return restart(S, 'throw', 1 - S.P[b.last].t, clamp(b.x, -q.hx + .5, q.hx - .5), Math.sign(b.z) * (q.hz - .15));
  if (b.own < 0) { let w = null, wd = 9; const sp = hyp(b.vx, b.vz);   // who gets it
    for (const p of S.P) { if (p.cd || p.down) continue; const gk = p.role === 'gk' && Math.abs(p.x + q.hx * attack(S, p.t)) < q.box && S.P[b.last].t !== p.t, r = gk ? 1.05 : b.pass >= 0 && S.P[b.pass].t !== p.t ? .62 : T.reach; if (b.y > (gk ? 2.2 : 1.25)) continue;   // (a mate's ball goes to his feet)
      const t = clamp(((p.x - b.x) * -b.vx + (p.z - b.z) * -b.vz) / (sp * sp || 1), 0, DT), d = hyp(b.x - b.vx * t - p.x, b.z - b.vz * t - p.z); if (d < r && (d < wd || (d === wd && S.tick & 1))) { wd = d; w = p; } }
    if (w) { const mine = b.to === w.i, hard = clamp((sp - 8) / 16, 0, 1); let ok;
      if (w.role === 'gk') { const hold = 1 - hard * lerp(.75, .4, pct(w.acc)) - Math.max(0, wd - .6) * .5, touch = clamp(1.16 - hard * lerp(.5, .2, pct(w.acc)) - Math.max(0, wd - .5) * .5, .2, 1); if (rnd(S) > touch) { w.cd = 10; return; } ok = rnd(S) < hold; if (!ok && b.shot && b.save) { count(w, 'save'); ev(S, 'save', { i: w.i }); } }
      else ok = rnd(S) < 1 - hard * lerp(.85, .45, pct(w.acc)) - (mine ? 0 : .08);
      if (ok) return gain(S, w);
      w.cd = 9; const a = Math.atan2(b.vz, b.vx) + (w.role === 'gk' ? Math.PI * .5 * (b.z - w.z >= 0 ? 1 : -1) * Math.sign(b.vx || 1) : gauss(S) * 1.1), v = sp * (w.role === 'gk' ? .4 : .45); Object.assign(b, { vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 1 + rnd(S) * 1.5, last: w.i, pass: -1, to: -1, shot: 0, save: 0 }); } }
}
export function step(S) {
  if (S.phase === 'end') return S; S.tick++; const q = K(S), b = S.ball;
  for (const p of S.P) { if (p.cd) p.cd--; if (p.tk) p.tk--; if (p.down) p.down--; if (p.act && S.tick - p.actT > 20) p.act = ''; p.gx = p.gz = 0; p.dive = 0; if (p.human && !p.away) { p.on++; if (p.auto || p.in.x || p.in.z || p.want) p.busy++; } }
  if (S.phase === 'goal' || S.phase === 'rest') { if (--S.wait <= 0) kickoff(S, S.next); else if (S.phase === 'goal' && b.own < 0) { ballStep(S); b.x = clamp(b.x, -q.hx - 1.1, q.hx + 1.1); } }
  else {
    S.clock += DT; if (S.clock >= S.halfT) { if (S.half === 2) { S.phase = 'end'; ev(S, 'end', { s: [...S.score] }); return S; } S.half = 2; S.clock = 0; S.phase = 'rest'; S.wait = T.rest * HZ; S.next = 1; b.own = -1; b.vx = b.vz = 0; ev(S, 'half', { s: [...S.score] }); return S; }
    if (S.tick % 4 === 0) plan(S);
    if (S.phase === 'set') { const c = S.set, k = S.P[c.taker]; c.t++;
      if (b.own < 0) { if (c.t > 105) { k.x = c.x; k.z = c.z; } if (c.t > 26 && hyp(k.x - c.x, k.z - c.z) < .9) { b.own = k.i; k.hold = 0; k.f = Math.atan2(-c.z, (c.kind === 'kickoff' || Math.abs(c.x) > q.hx - 1 ? 0 : c.x + attack(S, k.t) * 8) - c.x || .01); } } }
    const odd = S.tick & 1, N = S.P.length; for (let n = 0; n < N; n++) { const p = S.P[odd ? N - 1 - n : n], own = b.own === p.i, me = S.phase === 'set' && S.set.taker === p.i;
      if (p.down) continue;
      if (!ai(p) && !(me && b.own < 0) && !(me && S.set.t > 120)) {   // a real player
        p.gx = p.in.x; p.gz = p.in.z; if (me) { if (p.gx || p.gz) p.f = Math.atan2(p.gz, p.gx); p.gx = p.gz = 0; } const w = p.want; if (own) p.hold++;
        if (w) { if (S.tick > w.till) p.want = null;
          else if (own) { p.want = null; const l = hyp(w.ax, w.az); if (w.k === 'shoot' && !me) shoot(S, p, w.az, w.pw); else if (w.k !== 'tackle') { const c = l > .2 ? [w.ax / l, w.az / l] : [Math.cos(p.f), Math.sin(p.f)], [, m] = bestPass(S, p, c); if (m) passTo(S, p, m.x, m.z, m.p.i); else { const D = 6 + 8 * w.pw; passTo(S, p, clamp(p.x + c[0] * D, -q.hx, q.hx), clamp(p.z + c[1] * D, -q.hz, q.hz), -1); } } }
          else if (w.k === 'tackle') { p.want = null; if (!p.tk) tackle(S, p); } else if (w.k === 'pass' && b.own >= 0 && S.P[b.own].t === p.t) { p.want = null; p.call = S.tick + 45; ev(S, 'call', { i: p.i }); } } }
      else if (own) withBall(S, p); else if (me) go(p, S.set.x - Math.sign(S.set.x) * .3, S.set.z - Math.sign(S.set.z) * .3); else if (p.role === 'gk') keeper(S, p); else noBall(S, p); }
  }
  // run
  for (const p of S.P) { const own = b.own === p.i, max = (5 + 2.4 * pct(p.spd)) * (own ? .96 : 1) * (p.dive ? .8 + .35 * pct(p.acc) : 1), a = (13 + 8 * pct(p.spd)) * DT * (p.dive ? 2.2 : 1); let dx = (p.down ? 0 : p.gx) * max - p.vx, dz = (p.down ? 0 : p.gz) * max - p.vz; const l = hyp(dx, dz); if (l > a) { dx *= a / l; dz *= a / l; } p.vx += dx; p.vz += dz; p.x = clamp(p.x + p.vx * DT, -q.hx - 1.5, q.hx + 1.5); p.z = clamp(p.z + p.vz * DT, -q.hz - 1.5, q.hz + 1.5);
    if (own && S.phase === 'play' && hyp(p.vx, p.vz) < .3) { /* stands on the ball: keeps his face */ } else if (hyp(p.vx, p.vz) > .4) p.f = Math.atan2(p.vz, p.vx); else if (!own) p.f = Math.atan2(b.z - p.z, b.x - p.x); }
  for (let i = 0; i < S.P.length; i++) for (let j = i + 1; j < S.P.length; j++) { const p = S.P[i], o = S.P[j], dx = o.x - p.x, dz = o.z - p.z, d = hyp(dx, dz); if (d < .7 && d > 1e-4) { const k = (.7 - d) / 2 / d; p.x -= dx * k; p.z -= dz * k; o.x += dx * k; o.z += dz * k; } }
  if (S.phase === 'set') for (const p of S.P) if (p.t !== S.set.team) { const dx = p.x - S.set.x, dz = p.z - S.set.z, d = hyp(dx, dz) || .01; if (d < 4) { const k = Math.min(4, d + .2) / d; p.x = clamp(S.set.x + dx * k, -q.hx - 1.5, q.hx + 1.5); p.z = clamp(S.set.z + dz * k, -q.hz - 1.5, q.hz + 1.5); } }
  if (S.phase === 'play' || (S.phase === 'set' && b.own >= 0)) ballStep(S);
  // a ball that goes nowhere for long (six men round it, or a player who only stands on it): the keeper of the other side starts again
  if (S.phase === 'play') { const m = S.mark; if (hyp(b.x - m.x, b.z - m.z) > 2.5) S.mark = { x: b.x, z: b.z, t: 0 }; else if (++m.t > T.stuck * HZ) { const t = 1 - S.P[b.last].t, d = attack(S, t); S.stuck++; restart(S, 'drop', t, -(q.hx - q.box * .6) * d, 2); } }
  return S;
}
export const run = S => { while (S.phase !== 'end') { step(S); S.ev.length = 0; } return S; };
export const minute = S => Math.min(90, Math.floor((S.half - 1) * 45 + S.clock / S.halfT * 45) + 1);   // what the board shows: a match of 90 minutes

// ---- how well somebody played, 3 to 10. Goals count most, but a player who passes, tackles and saves gets there too; small things
// have a limit, so nobody climbs by passing the ball to and fro
export function rating(S, i) {
  const p = S.P[i], s = p.st, us = S.score[p.t], them = S.score[1 - p.t], back = p.role === 'gk' || p.role === 'def', bad = s.pass - s.passOk;
  let r = 6 + Math.min(3, s.goal * .8) + Math.min(1.8, s.assist * .6) + Math.min(.5, Math.max(0, s.onT - s.goal) * .12) - Math.min(.4, (s.shot - s.onT) * .05)
    + clamp(s.passOk * .045 - bad * .05, -.6, .8) + Math.min(1.4, s.tackle * .16 + s.steal * .1) - Math.min(.5, s.tackleNo * .04) - Math.min(.7, s.lost * .06) + Math.min(2.2, s.save * .32) - s.og * .8;
  r += us > them ? .3 : us < them ? -.3 : 0; if (back) r += .85 + (them === 0 ? .5 : -Math.min(.9, them * .15)); return Math.round(clamp(r, 3, 10) * 10) / 10;
}
export const result = S => ({ score: [...S.score], stuck: S.stuck, P: S.P.map(p => ({ i: p.i, t: p.t, role: p.role, human: p.human ? p.human.id : null, on: p.on / Math.max(1, S.tick), busy: p.on ? p.busy / p.on : 0, r: rating(S, p.i), ...p.st })) });

// ---- what goes over the line ten times a second: whole centimetres and hundredths, about 350 letters for 14 players
const ACT = ['', 'pass', 'shoot', 'tackle', 'dive'], cm = v => Math.round(v * 100);
export const PHASES = ['play', 'set', 'goal', 'rest', 'end'];
export const snap = S => [S.tick, PHASES.indexOf(S.phase), S.half, Math.round(S.clock * 10), S.score[0], S.score[1], cm(S.ball.x), cm(S.ball.y), cm(S.ball.z), S.ball.own, S.P.flatMap(p => [cm(p.x), cm(p.z), cm(p.f), ACT.indexOf(p.act) + (p.down ? 8 : 0)])];
export function unsnap(a) { const P = []; for (let i = 0; i < a[10].length; i += 4) P.push({ x: a[10][i] / 100, z: a[10][i + 1] / 100, f: a[10][i + 2] / 100, act: ACT[a[10][i + 3] & 7] || '', down: !!(a[10][i + 3] & 8) }); return { tick: a[0], phase: PHASES[a[1]], half: a[2], clock: a[3] / 10, score: [a[4], a[5]], ball: { x: a[6] / 100, y: a[7] / 100, z: a[8] / 100, own: a[9] }, P }; }
