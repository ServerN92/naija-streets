// The money dance: what the body does when money comes in. A happy gasp, a jelly shake, a bum wiggle, hands up, a jump.
/* Every frame is a small list of numbers (where the hips are, how the back bends, where the arms point). The legs are worked out from that,
   so the feet stay on the ground while everything else shakes. Three sizes: 1 small money, 2 good money, 3 big money. */
import * as THREE from 'three';
import * as C2 from './char2.js';

const P2 = Math.PI * 2, S = Math.sin, C = Math.cos, ease = k => k * k * (3 - 2 * k), up = k => Math.max(0, S(Math.PI * Math.min(1, Math.max(0, k))));
export const joySize = n => n >= 1e6 ? 3 : n >= 5e4 ? 2 : 1;

// the parts: [seconds, body at (t seconds in, k 0..1 of the part)]. +x the body's left, +y up, +z forward
const arm = (s, a, f, h) => ({ [s + 'A']: a, [s + 'F']: f, [s + 'H']: h || f });
const PART = {
  // both hands fly to the cheeks, knees in, the head goes back: "for me?!"
  gasp: [.55, (t, k) => ({ h: .07 * ease(Math.min(1, k * 2.4)) + .012 * S(t * 40), sz: -.03, kn: -.35, sp: -.1, hd: [.03 * S(t * 34), -.16], ...arm('L', [.62, -.6, .5], [-.62, .95, .3], [-.5, 1, .1]), ...arm('R', [-.62, -.6, .5], [.62, .95, .3], [.5, 1, .1]) })],
  // jelly: hips one way, chest the other, elbows out, hands flapping like a chicken
  jelly: [1.7, t => { const a = S(t * P2 * 3.1), b = S(t * P2 * 3.1 + 1.1), c = C(t * P2 * 6.2); return { sx: .085 * a, h: .105 + .028 * c, kn: .3 + .25 * c, hr: -.24 * a, st: .3 * a, sp: .1 + .05 * c, hd: [-.3 * b, .06], w: .03,
    ...arm('L', [.95, -.35 + .42 * b, .12], [.25, .35 - .75 * b, .95], [.35, .1 - 1 * b, .8]), ...arm('R', [-.95, -.35 - .42 * b, .12], [-.25, .35 + .75 * b, .95], [-.35, .1 + 1 * b, .8]) }; }],
  // a hop that turns him round
  turn: [.42, (t, k) => ({ yaw: Math.PI * ease(k), lift: .13 * up(k), h: .09 * (1 - up(k)), sp: .1, kn: .15, hd: [0, 0], ...arm('L', [.9, -.1 + .5 * up(k), .1], [.5, .9, .2]), ...arm('R', [-.9, -.1 + .5 * up(k), .1], [-.5, .9, .2]) })],
  // the bum wiggle: bent over, hands on the knees, then quicker and quicker
  bum: [1.75, (t, k) => { const a = S(P2 * (1.9 * t + .75 * t * t)), c = C(2 * P2 * (1.9 * t + .75 * t * t)); return { yaw: Math.PI, sx: .13 * a, sz: -.15, h: .2 + .02 * c, kn: .35, hr: -.3 * a, sp: .95, st: .1 * a, hd: [.35 * a, -.55], w: .06,
    ...arm('L', [.5, -.84, .2], [-.12, -.94, .2], [-.15, -.8, .5]), ...arm('R', [-.5, -.84, .2], [.12, -.94, .2], [.15, -.8, .5]) }; }],
  back: [.42, (t, k) => ({ ...PART.turn[1](t, k), yaw: Math.PI * (1 + ease(k)) })],
  // raise the roof, with the hips going round
  roof: [1.5, t => { const a = S(t * P2 * 1.35), b = C(t * P2 * 1.35), u = .5 - .5 * C(t * P2 * 2.7); return { sx: .09 * a, sz: .05 * b, h: .1 + .05 * (1 - u), kn: .25, hr: -.16 * a, st: -.1 * a, sp: -.04, hd: [.18 * a, -.1], w: .03,
    ...arm('L', [.8, .05 + .6 * u, .3], [.02, 1, .12], [.55, .5, .1]), ...arm('R', [-.8, .05 + .6 * u, .3], [-.02, 1, .12], [-.55, .5, .1]) }; }],
  // down, and a star jump
  jump: [1.05, (t, k) => { const q = (k - .28) / .42, air = up(q) * (q > 0 && q < 1), lo = k < .28 ? up(k / .5) : k > .7 ? up((k - .7) / .36) * .6 : 0, o = k < .22 ? 0 : 1; return { lift: .24 * air, h: .17 * lo + .012, kn: .25, w: .17 * air, sp: o ? -.08 : .3, hd: [0, o ? -.14 : .1],
    ...(o ? { ...arm('L', [.55, 1, .05], [.35, 1, .1]), ...arm('R', [-.55, 1, .05], [-.35, 1, .1]) } : { ...arm('L', [.4, -.8, -.45], [.15, -.9, .1]), ...arm('R', [-.4, -.8, -.45], [-.15, -.9, .1]) }) }; }],
};
const ROUTE = { 1: ['gasp', 'jelly', 'jump'], 2: ['gasp', 'jelly', 'turn', 'bum', 'back', 'jump'], 3: ['gasp', 'jelly', 'turn', 'bum', 'back', 'roof', 'jump'] };
const ZERO = { sx: 0, sz: 0, h: 0, lift: 0, yaw: 0, kn: 0, hr: 0, st: 0, sp: 0, w: 0, hd: [0, 0] }, mix = (a, b, k) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k;
export const joyTime = s => ROUTE[s].reduce((a, n) => a + PART[n][0], 0);
// the body at a moment; the parts melt into each other
function at(size, t) {
  const L = ROUTE[size], M = .14; let t0 = 0, i = 0; while (i < L.length - 1 && t >= t0 + PART[L[i]][0]) t0 += PART[L[i++]][0];
  const get = (j, u) => { const [d, f] = PART[L[j]]; return { ...ZERO, ...f(u, Math.max(0, Math.min(1, u / d))) }; }, now = get(i, t - t0); if (!i || t - t0 >= M) return now;
  const was = get(i - 1, PART[L[i - 1]][0] + Math.min(0, t - t0)), k = ease((t - t0) / M), o = {}; for (const q in now) o[q] = q === 'yaw' ? now[q] : mix(was[q], now[q], k); return o;
}

// D: the rest pose of the body (char2 skeletonInfo). The clip also moves the hips, so it works for other players' bodies as well
export function joyClip(D, size, fps = 24) {
  const T = joyTime(size), N = Math.round(T * fps), v = (x, y, z) => new THREE.Vector3(x, y, z), W = n => D.wp.get(n), U = v(0, 1, 0), keys = [], pos = [], yaws = [], hips = D.nodes.get('Hips'), par = hips.parent, O = W('Hips');
  const pq = new THREE.Quaternion(), ps = v(1, 1, 1), pp = v(0, 0, 0); par.matrixWorld.decompose(pp, pq, ps); const inv = D.base.get('Hips').clone().invert(), unit = D.lp.get('Hips');
  const up0 = W('Spine').clone().sub(O).normalize(), q = new THREE.Quaternion();
  for (let i = 0; i <= N; i++) {
    const t = i / fps, b = at(size, Math.min(t, T - 1e-4)), d = {}, shift = v(b.sx, -b.h + b.lift, b.sz);
    d.Hips = [b.hr + up0.x, up0.y, up0.z + b.sp * .25]; q.setFromUnitVectors(up0, v(...d.Hips).normalize());
    for (const [s, m] of [['Left', 1], ['Right', -1]]) {
      const hip = W(s + 'UpLeg').clone().sub(O).applyQuaternion(q).add(O).add(shift), foot = W(s + 'Foot').clone().add(v(m * b.w, b.lift, 0)), r = foot.sub(hip), l1 = W(s + 'Leg').distanceTo(W(s + 'UpLeg')), l2 = W(s + 'Foot').distanceTo(W(s + 'Leg')), D1 = Math.min((l1 + l2) * .9995, r.length()), n = r.clone().normalize();
      const pole = v(m * b.kn, 0, 1).addScaledVector(n, -(m * b.kn * n.x + n.z)).normalize(), a = Math.min(1, (l1 * l1 + D1 * D1 - l2 * l2) / (2 * l1 * D1)), k = n.clone().multiplyScalar(a).addScaledVector(pole, Math.sqrt(1 - a * a)), e = n.clone().multiplyScalar(D1).addScaledVector(k, -l1).normalize();
      d[s + 'UpLeg'] = k.toArray(); d[s + 'Leg'] = e.toArray(); const f = W(s + 'ToeBase') ? W(s + 'ToeBase').clone().sub(W(s + 'Foot')) : v(0, -.45, 1); d[s + 'Foot'] = [f.x + m * b.kn * .12, f.y - (b.lift > .03 ? .5 * f.length() * Math.min(1, b.lift * 8) : 0), f.z];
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
