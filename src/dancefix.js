// Dance moves made from videos: takes out the faults of the recordings when a move is fitted to a body.
/* 1 a foot or a hand that jumps to another place between two pictures becomes a quick, real step; 2 the end flows into the beginning, so nothing jumps
   when the dance starts again; 3 raise(): the shoes stand on the floor, not in it. */
import * as THREE from 'three';

const LEG = s => new RegExp(s + '(UpLeg|Leg|Foot)\\.quaternion$'), ARM = s => new RegExp(s + '(Shoulder|Arm|ForeArm|Hand)\\.quaternion$');
// move: [which bones, the seconds where they jump]
const JUMPS = {
  dance_redcap: [[LEG('Right'), [8.23, 13.27, 14.4, 14.87, 16.23, 16.7, 17.2, 19.13, 21.9]], [LEG('Left'), [6.33, 10.5, 15.73, 16.4, 17.7]]],
  dance_cowprint: [[ARM('Right'), [1]]],
  dance_street2: [[LEG('Right'), [9.37, 12.27]]],
  dance_variations: [[LEG('Left'), [24.7, 25.17, 28.73]], [LEG('Right'), [19.93]]],
  dance_street: [[LEG('Left'), [8.43, 21.8]], [LEG('Right'), [26.6]]],
  dance_shuffle: [[LEG('Left'), [8.07]]],
  dance_blue: [[ARM('Left'), [9.13]], [ARM('Right'), [18.93]]],
  dance_spin: [[LEG('Right'), [9.7]]],
  dance_sway: [[LEG('Right'), [12.97]]],
};
const soft = k => k * k * (3 - 2 * k), A = new THREE.Quaternion(), B = new THREE.Quaternion(), ONE = new THREE.Quaternion();

function calmTrack(t, at, R = 7, sg = 2.3) {
  const T = t.times, n = T.length, v = t.values, src = Float32Array.from(v), W = new Float32Array(n);
  for (const s of at) { let c = 1; while (c < n - 1 && T[c] < s - .008) c++; c -= .5; for (let i = Math.max(0, Math.ceil(c - R)); i <= Math.min(n - 1, c + R); i++) W[i] = Math.max(W[i], soft(Math.min(1, 1.6 * (1 - Math.abs(i - c) / R)))); }
  for (let i = 0; i < n; i++) { if (!W[i]) continue; let x = 0, y = 0, z = 0, w = 0; B.fromArray(src, i * 4);
    for (let j = Math.max(0, i - 6); j <= Math.min(n - 1, i + 6); j++) { A.fromArray(src, j * 4); const g = Math.exp(-((j - i) ** 2) / (2 * sg * sg)) * (A.dot(B) < 0 ? -1 : 1); x += A.x * g; y += A.y * g; z += A.z * g; w += A.w * g; }
    B.slerp(A.set(x, y, z, w).normalize(), W[i]).toArray(v, i * 4); }
}
function closeLoop(clip, s = .45) {
  for (const t of clip.tracks) { const T = t.times, n = T.length, v = t.values, end = T[n - 1]; if (n < 8) continue;
    if (/\.quaternion$/.test(t.name)) { const d = new THREE.Quaternion().fromArray(v, (n - 1) * 4).invert().multiply(A.fromArray(v, 0)); if (d.w < 0) d.set(-d.x, -d.y, -d.z, -d.w);
      for (let i = n - 1; i > 0 && T[i] > end - s; i--) B.fromArray(v, i * 4).multiply(A.slerpQuaternions(ONE, d, soft(1 - (end - T[i]) / s))).toArray(v, i * 4); }
    else if (/\.position$/.test(t.name)) { const d = [0, 1, 2].map(k => v[k] - v[(n - 1) * 3 + k]); for (let i = n - 1; i > 0 && T[i] > end - s; i--) { const k = soft(1 - (end - T[i]) / s); for (let j = 0; j < 3; j++) v[i * 3 + j] += d[j] * k; } } }
}
// clip: already fitted to a body, its own copy
export function mendDance(clip, name) {
  for (const [re, at] of JUMPS[name] || []) for (const t of clip.tracks) if (re.test(t.name)) calmTrack(t, at);
  closeLoop(clip); return clip;
}
// the same move with the whole body higher by off (in the units of root, the body it is for); the turning of the bones is shared with the old one
export function raise(clip, root, off) {
  if (!clip || !off) return clip; let hips = null; root.traverse(o => { if (!hips && /^mixamorig.*Hips$/.test(o.name)) hips = o; }); if (!hips) return clip;
  const a = new THREE.Vector3(), b = new THREE.Vector3(); root.updateWorldMatrix(true, false); hips.parent.updateWorldMatrix(true, false); hips.parent.getWorldScale(a); root.getWorldScale(b); const d = off * (b.y || 1) / (a.y || 1);
  const k = new THREE.AnimationClip(clip.name, clip.duration, clip.tracks.map(t => { if (!/Hips\.position$/.test(t.name)) return t; const q = t.clone(); for (let i = 1; i < q.values.length; i += 3) q.values[i] += d; return q; }), clip.blendMode); return k;
}
