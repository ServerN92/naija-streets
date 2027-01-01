// The money dance: what the body does when money comes in. A happy gasp, a jelly shake, a penguin turn, a bum wiggle, hands up, a jump.
/* Every frame is a small list of numbers (where the hips are, how the back bends, where the arms point). The legs are worked out from that,
   so the feet stay on the ground while everything else shakes. Three sizes: 1 small money, 2 good money, 3 big money. */
import * as THREE from 'three';
import * as C2 from './char2.js';

const P2 = Math.PI * 2, S = Math.sin, C = Math.cos, ease = k => k * k * (3 - 2 * k), up = k => Math.max(0, S(Math.PI * Math.min(1, Math.max(0, k))));
export const joySize = n => n >= 1e6 ? 3 : n >= 5e4 ? 2 : 1;

// the parts: [seconds, body at (t seconds in, k 0..1 of the part)]. +x the body's left, +y up, +z forward. fl/fr: that foot off the ground
// Nothing shakes faster than about 2 times a second and nothing starts or stops at once: quicker than that looks like a fault, not a dance
const arm = (s, a, f, h) => ({ [s + 'A']: a, [s + 'F']: f, [s + 'H']: h || f }), both = (a, f, h) => { const m = v => [-v[0], v[1], v[2]]; return { ...arm('L', a, f, h), ...arm('R', m(a), m(f), m(h || f)) }; };
const span = (t, a, b) => ease(Math.min(1, Math.max(0, (t - a) / (b - a)))), lerp3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
// a penguin turn on the spot: small steps, rocking from foot to foot
const waddle = (t, k) => { const a = S(t * P2 * 2), on = S(Math.PI * k); return { yaw: Math.PI * ease(k), sx: .05 * a * on, h: .07, kn: .2, hr: -.14 * a * on, st: .12 * a * on, sp: .06, fl: .075 * Math.max(0, -a) * on, fr: .075 * Math.max(0, a) * on, hd: [.14 * a * on, 0], ...both([.9, -.3, .15], [.75, .35, .3], [.8, .5, .2]) }; };
const PART = {
  rest: [.16, () => ({ h: .03, kn: .1, ...both([.24, -1, .04], [.1, -1, .22], [.06, -1, .2]) })],
  // both hands come up to the cheeks, knees in, the head goes back, two happy little bounces: "for me?!"
  gasp: [1.05, t => ({ h: .07 + .035 * C(t * P2 * 1.9), sz: -.03, kn: -.3, sp: -.1, hd: [.05 * S(t * P2 * .95), -.15], ...both([.62, -.6, .5], [-.62, .95, .3], [-.5, 1, .1]) })],
  // jelly: hips one way, chest a little later the other way, elbows out, hands flapping like a chicken
  jelly: [2.4, t => { const w = P2 * 1.6, a = S(t * w), b = S(t * w - .9), d = S(t * w - 1.5), c = C(t * w * 2); return { sx: .1 * a, h: .1 + .035 * c, kn: .3 + .2 * c, hr: -.26 * a, st: .3 * b, sp: .1 + .05 * c, hd: [-.28 * b, .05], w: .03,
    ...arm('L', [.95, -.35 + .36 * b, .12], [.3, .35 - .65 * d, .95], [.35, .1 - .85 * d, .85]), ...arm('R', [-.95, -.35 - .36 * b, .12], [-.3, .35 + .65 * d, .95], [-.35, .1 + .85 * d, .85]) }; }],
  turn: [1, waddle],
  // the bum wiggle: bent over, hands on the knees, slow and wide first, then a bit quicker
  bum: [2.5, t => { const p = P2 * (1.25 * t + .16 * t * t), a = S(p), b = S(p - .7), c = C(2 * p); return { yaw: Math.PI, sx: .135 * a, sz: -.15, h: .2 + .025 * c, kn: .35, hr: -.3 * a, sp: .95, st: .12 * b, hd: [.32 * b, -.5], w: .06, ...both([.5, -.84, .2], [-.12, -.94, .2], [-.15, -.8, .5]) }; }],
  back: [1, (t, k) => ({ ...waddle(t, k), yaw: Math.PI * (1 + ease(k)) })],
  // raise the roof, with the hips going round
  roof: [2, t => { const w = P2, a = S(t * w), b = C(t * w), u = .5 - .5 * C(t * w * 2); return { sx: .1 * a, sz: .05 * b, h: .1 + .05 * (1 - u), kn: .25, hr: -.18 * a, st: -.12 * a, sp: -.04, hd: [.18 * a, -.1], w: .03, ...both([.8, .1 + .5 * u, .3], [.06, 1, .2], [.45, .7, .15]) }; }],
  // down with the arms back, up into a star, land soft, stand there with the arms up
  jump: [1.75, t => { const q = (t - .55) / .46, air = q > 0 && q < 1 ? 4 * q * (1 - q) : 0, lo = span(t, 0, .36) * (1 - span(t, .36, .6)), ld = span(t, .92, 1.1) * (1 - span(t, 1.1, 1.5)), o = span(t, .3, .66); return { lift: .23 * air, h: .035 + .15 * lo + .1 * ld, kn: .25, w: .15 * span(t, .55, .78) * (1 - span(t, .8, 1.01)), sp: .3 * lo - .08 * o, hd: [0, .1 * lo - .14 * o],
    ...both(lerp3([.45, -.8, -.4], [.6, 1, .08], o).map((v, i) => v + 4 * o * (1 - o) * [.5, 0, .35][i]), lerp3([.2, -.9, .15], [.4, 1, .12], o).map((v, i) => v + 4 * o * (1 - o) * [.3, 0, .8][i])) }; }],
};
const ROUTE = { 1: ['rest', 'gasp', 'jelly', 'jump', 'rest'], 2: ['rest', 'gasp', 'jelly', 'turn', 'bum', 'back', 'jump', 'rest'], 3: ['rest', 'gasp', 'jelly', 'turn', 'bum', 'back', 'roof', 'jump', 'rest'] };
const ZERO = { sx: 0, sz: 0, h: 0, lift: 0, yaw: 0, kn: 0, hr: 0, st: 0, sp: 0, w: 0, fl: 0, fr: 0, hd: [0, 0] }, END = .3, unit3 = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
export const joyTime = s => ROUTE[s].reduce((a, n) => a + PART[n][0], 0) + END;
// from one part to the next: an arm that has to go right round swings out to the front, never through the body
const mix = (a, b, k, q) => { if (!Array.isArray(a)) return a + (b - a) * k; if (a.length < 3) return a.map((v, i) => v + (b[i] - v) * k); const x = unit3(a), y = unit3(b), d = x[0] * y[0] + x[1] * y[1] + x[2] * y[2], g = 4 * k * (1 - k) * Math.max(0, .5 - d) * .6; return [x[0] + (y[0] - x[0]) * k + (q[0] === 'L' ? g * .6 : -g * .6), x[1] + (y[1] - x[1]) * k, x[2] + (y[2] - x[2]) * k + g]; };
// the body at a moment; each part runs on for M seconds while the next one comes in, so they melt into each other
function at(size, t) {
  const L = ROUTE[size], M = .42; let t0 = 0, i = 0; while (i < L.length - 1 && t >= t0 + PART[L[i]][0]) t0 += PART[L[i++]][0];
  const get = (j, u) => { const [d, f] = PART[L[j]]; return { ...ZERO, ...f(u, Math.max(0, Math.min(1, u / d))) }; }, now = get(i, t - t0); if (!i || t - t0 >= M) return now;
  const was = get(i - 1, PART[L[i - 1]][0] + t - t0), k = ease((t - t0) / M), o = {}; while (now.yaw - was.yaw < -3.2) now.yaw += P2; for (const q in now) o[q] = mix(was[q], now[q], k, q); return o;
}
// the whole dance as a row of bodies, then every number is smoothed over about a tenth of a second: no corner can be left in it
function row(size, N, fps) {
  const R = [], K = 3, f = fps * K, n = N * K; let y = 0; for (let i = 0; i <= n; i++) { const b = at(size, i / f); while (b.yaw - y > 3.2) b.yaw -= P2; while (b.yaw - y < -3.2) b.yaw += P2; y = b.yaw; R.push(b); }
  const sg = .05 * f, w = Math.ceil(sg * 3), G = []; let sum = 0; for (let j = -w; j <= w; j++) { const g = Math.exp(-j * j / (2 * sg * sg)); G.push(g); sum += g; }
  const out = []; for (let i = 0; i <= n; i += K) { const o = {}; for (const q in R[0]) { const arr = Array.isArray(R[0][q]), a = arr ? R[0][q].map(() => 0) : [0]; for (let j = -w; j <= w; j++) { const v = R[Math.max(0, Math.min(n, i + j))][q], g = G[j + w] / sum; if (arr) for (let z = 0; z < a.length; z++) a[z] += v[z] * g; else a[0] += v * g; } o[q] = arr ? a : a[0]; } out.push(o); } return out;
}

// D: the rest pose of the body (char2 skeletonInfo). The clip also moves the hips, so it works for other players' bodies as well
export function joyClip(D, size, fps = 30) {
  const T = joyTime(size), N = Math.round(T * fps), B = row(size, N, fps), v = (x, y, z) => new THREE.Vector3(x, y, z), W = n => D.wp.get(n), U = v(0, 1, 0), keys = [], pos = [], yaws = [], hips = D.nodes.get('Hips'), par = hips.parent, O = W('Hips');
  const pq = new THREE.Quaternion(), ps = v(1, 1, 1), pp = v(0, 0, 0); par.matrixWorld.decompose(pp, pq, ps); const inv = D.base.get('Hips').clone().invert(), unit = D.lp.get('Hips');
  const up0 = W('Spine').clone().sub(O).normalize(), q = new THREE.Quaternion();
  for (let i = 0; i <= N; i++) {
    const t = i / fps, b = B[i], d = {}, shift = v(b.sx, -b.h + b.lift, b.sz);
    d.Hips = [b.hr + up0.x, up0.y, up0.z + b.sp * .25]; q.setFromUnitVectors(up0, v(...d.Hips).normalize());
    for (const [s, m] of [['Left', 1], ['Right', -1]]) {
      const hip = W(s + 'UpLeg').clone().sub(O).applyQuaternion(q).add(O).add(shift), foot = W(s + 'Foot').clone().add(v(m * b.w, b.lift + (m > 0 ? b.fl : b.fr), 0)), r = foot.sub(hip), l1 = W(s + 'Leg').distanceTo(W(s + 'UpLeg')), l2 = W(s + 'Foot').distanceTo(W(s + 'Leg')), D1 = Math.min((l1 + l2) * .9995, r.length()), n = r.clone().normalize();
      const pole = v(m * b.kn, 0, 1).addScaledVector(n, -(m * b.kn * n.x + n.z)).normalize(), a = Math.min(1, (l1 * l1 + D1 * D1 - l2 * l2) / (2 * l1 * D1)), k = n.clone().multiplyScalar(a).addScaledVector(pole, Math.sqrt(1 - a * a)), e = n.clone().multiplyScalar(D1).addScaledVector(k, -l1).normalize();
      d[s + 'UpLeg'] = k.toArray(); d[s + 'Leg'] = e.toArray(); const f = W(s + 'ToeBase') ? W(s + 'ToeBase').clone().sub(W(s + 'Foot')) : v(0, -.45, 1); d[s + 'Foot'] = [f.x + m * b.kn * .12, f.y - .45 * f.length() * span(b.lift + (m > 0 ? b.fl : b.fr), 0, .17), f.z];
      const c = m > 0 ? 'L' : 'R'; d[s + 'Arm'] = b[c + 'A']; d[s + 'ForeArm'] = b[c + 'F']; d[s + 'Hand'] = b[c + 'H'];
    }
    d.Spine = [b.st * .5, 1, b.sp * .7]; d.Spine1 = [b.st * .9, 1, b.sp * .95]; d.Spine2 = [b.st * 1.1, 1, b.sp]; d.Neck = [b.st * .5 + b.hd[0] * .6, 1, b.sp * .55 + b.hd[1] * .6 + .08]; d.Head = [b.hd[0], 1, b.sp * .25 + b.hd[1]];
    keys.push({ t, d }); yaws.push(b.yaw); pos.push(shift);
  }
  const clip = C2.poseClip(D, 'joy' + size, keys, { loop: false }), tr = clip.tracks.find(x => x.name === hips.name + '.quaternion'), ry = new THREE.Quaternion(), l = new THREE.Quaternion(), P = new Float32Array(pos.length * 3), scale = ps.x || 1;
  for (let i = 0; i < yaws.length; i++) {   // the hips carry the whole body: turn them, then put them where they belong
    ry.setFromAxisAngle(U, yaws[i]); l.fromArray(tr.values, i * 4); l.premultiply(inv.clone().multiply(ry).multiply(D.base.get('Hips'))).toArray(tr.values, i * 4);
    if (i) { let s = 0; for (let j = 0; j < 4; j++) s += tr.values[i * 4 + j] * tr.values[i * 4 - 4 + j]; if (s < 0) for (let j = 0; j < 4; j++) tr.values[i * 4 + j] *= -1; }
    const w = O.clone().add(pos[i]).applyQuaternion(ry).sub(O).applyQuaternion(inv).divideScalar(scale).add(unit); w.toArray(P, i * 3);
  }
  clip.tracks.push(new THREE.VectorKeyframeTrack(hips.name + '.position', Float32Array.from(keys.map(k => k.t)), P)); return clip;
}
