// Naija Streets characters, made in Blender from MakeHuman bodies (tools/character): Tunde, Amaka and Ada.
// One file per person: body, eyes, hair and four outfits on a mixamo-named skeleton whose rest pose is an A-pose.
// Any Mixamo move (the game's moves.glb, the new moves2.glb, the hero's clips) is fitted onto it here: every bone is turned
// so it points where the Mixamo bone points (our A-pose first lined up with Mixamo's T-pose), keeping its twist.
import * as THREE from 'three';

export const bname = n => n.replace(/^.*mixamorig\d*:?/, '');
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3();

// rest pose of a skeleton: world turn and place of every mixamo bone, its parent and the turn of what holds the hips
export function skeletonInfo(root) {
  root.updateMatrixWorld(true);
  const nodes = new Map(); root.traverse(o => { if (/mixamorig/.test(o.name)) { const n = bname(o.name); if (!nodes.has(n)) nodes.set(n, o); } });
  const I = { nodes, order: [], parent: new Map(), wq: new Map(), wp: new Map(), lq: new Map(), lp: new Map(), base: new Map() };
  root.traverse(o => { const n = bname(o.name); if (nodes.get(n) !== o) return;
    I.order.push(n); const p = o.parent, pn = p ? bname(p.name) : null; I.parent.set(n, pn && nodes.get(pn) === p ? pn : null);
    const q = new THREE.Quaternion(), pos = new THREE.Vector3(); o.matrixWorld.decompose(pos, q, _s); I.wq.set(n, q); I.wp.set(n, pos);
    I.lq.set(n, o.quaternion.clone()); I.lp.set(n, o.position.clone());
    if (!I.parent.get(n)) { const bq = new THREE.Quaternion(); if (p) p.matrixWorld.decompose(_v, bq, _s); I.base.set(n, bq); } });
  return I;
}
// the bone each bone points at (by Mixamo names, so extra bones such as hair or heel bones don't confuse it)
const NEXT = { Hips: 'Spine', Spine: 'Spine1', Spine1: 'Spine2', Spine2: 'Neck', Neck: 'Head', Head: 'HeadTop_End', Shoulder: 'Arm', Arm: 'ForeArm', ForeArm: 'Hand', Hand: 'HandMiddle1',
  UpLeg: 'Leg', Leg: 'Foot', Foot: 'ToeBase', ToeBase: 'Toe_End' };
function childOf(I, n) {
  const m = /^(Left|Right)(.*)$/.exec(n), side = m ? m[1] : '', base = m ? m[2] : n;
  let c = NEXT[base] ? side + NEXT[base] : null; if (!c) { const d = /^(.*?)(\d)$/.exec(n); if (d) c = d[1] + (+d[2] + 1); }   // fingers: Index1 -> Index2
  if (c && I.nodes.has(c)) return c;
  let only = null, k = 0; for (const x of I.order) if (I.parent.get(x) === n) { only = x; k++; } return k === 1 ? only : null; }

// turns that line our rest bones up with the source's rest bones (by bone direction)
function alignments(S, D) {
  const A = new Map();
  for (const n of D.order) { const a = new THREE.Quaternion();
    if (S.nodes.has(n) && !(D.elbow && /Shoulder$/.test(n))) { const c = childOf(D, n);   // (a man with real shoulders keeps their own slope)
      if (c && S.nodes.has(c)) { const dd = D.wp.get(c).clone().sub(D.wp.get(n)), ds = S.wp.get(c).clone().sub(S.wp.get(n));
        if (dd.lengthSq() > 1e-10 && ds.lengthSq() > 1e-10) a.setFromUnitVectors(dd.normalize(), ds.normalize()); } }
    A.set(n, a); }
  return A;
}

// the plain standing and walking moves hold three fingers stiff and bend only the first one: a loose, natural hand instead
const RELAXED = /^(idle_1|idle_4|idle_baba|walk)$/, CURL = { Index: [6, 14, 8], Middle: [9, 18, 10], Ring: [12, 21, 12], Pinky: [14, 23, 13] };
// the newer walks and stands close the hand into a fist (men) or bend the fingers sideways (women): open, straight fingers instead
const OPEN = /^((v2_|v3f_)(idle|walk|swagger)|hail$)/, TIPS = /^(f_)?(talk|bashful)/, STRAIGHT = { Index: [-3, 0, 0], Middle: [-5, 2, 1], Ring: [-3, 3, 1], Pinky: [-2, 4, 2] };
function relaxedFingers(D, CURL_ = CURL, key = 'relaxed') {
  if (D[key]) return D[key]; const R = D[key] = new Map(), CURL = CURL_, dir = n => D.nodes.has(n) ? D.lp.get(n).clone() : null;
  for (const s of ['Left', 'Right']) for (const f in CURL) { const N = [1, 2, 3].map(i => s + 'Hand' + f + i); if (!N.every(n => D.nodes.has(n) && D.lp.has(n)) || !D.parent.get(N[0])) continue;
    const a = dir(N[1]).applyQuaternion(D.wq.get(N[0])), b = dir(N[2]).applyQuaternion(D.wq.get(N[1])), ax = a.cross(b); if (ax.lengthSq() < 1e-14) continue; ax.normalize();
    N.forEach((n, i) => R.set(n, D.lq.get(n).clone().multiply(new THREE.Quaternion().setFromAxisAngle(ax.clone().applyQuaternion(D.wq.get(n).clone().invert()), CURL[f][i] * Math.PI / 180)))); }
  if (CURL_ === STRAIGHT) for (const s of ['Left', 'Right']) for (const i of [1, 2, 3]) { const n = s + 'HandThumb' + i; if (D.nodes.has(n) && D.lq.has(n)) R.set(n, D.lq.get(n).clone()); }
  if (CURL_ === STRAIGHT) for (const s of ['Left', 'Right']) {   // fingers side by side, the thumb beside the hand
    const h = D.wp.get(s + 'Hand'), P = n => D.wp.get(s + 'Hand' + n); if (!h || !['Index1', 'Middle1', 'Middle3', 'Pinky1', 'Thumb1', 'Thumb3'].every(P)) continue;
    const d = P('Middle1').clone().sub(h).normalize(), nrm = d.clone().cross(P('Index1').clone().sub(P('Pinky1'))).normalize(), mid = P('Middle3').clone().sub(P('Middle1')), flat = v => v.addScaledVector(nrm, -v.dot(nrm)).normalize(); flat(mid);
    for (const f of ['Index', 'Ring', 'Pinky']) { const v = flat(P(f + '3').clone().sub(P(f + '1'))), a = Math.atan2(v.clone().cross(mid).dot(nrm), v.dot(mid)); const q0 = R.get(s + 'Hand' + f + '1'); if (!q0) continue; const n = s + 'Hand' + f + '1', l = D.lq.get(n), sp = new THREE.Quaternion().setFromAxisAngle(nrm.clone().applyQuaternion(D.wq.get(n).clone().invert()), a * .6); R.set(n, l.clone().multiply(sp).multiply(l.clone().invert().multiply(q0))); }
    const n = s + 'HandThumb1', v = P('Thumb3').clone().sub(P('Thumb1')).normalize(), want = 24 * Math.PI / 180, a = v.angleTo(d); if (R.has(n) && a > want) R.set(n, D.lq.get(n).clone().multiply(new THREE.Quaternion().setFromAxisAngle(v.cross(d).normalize().applyQuaternion(D.wq.get(n).clone().invert()), a - want))); }
  return R;
}

// a clip made on skeleton S, rebuilt for skeleton D.  opts: {norm:true} hips positions stored as a fraction of hip height
// (moves.glb, moves2.glb), {travel:true} keep the body's travel, {hipsH: S hip height} for raw clips
// a man standing or walking at ease: the elbow a little behind him and the forearm a little forward, never a straight stick.
// a, f: the upper arm's and the forearm's turns as the move has them; gives the extra turn for each
function elbowTurn(D, side, a, f, spine, min, hang) {
  const sg = side === 'Left' ? 1 : -1, dir = (n, c, q) => D.wp.get(c).clone().sub(D.wp.get(n)).applyQuaternion(D.wq.get(n).clone().invert()).applyQuaternion(q).normalize();
  if (hang) f.premultiply(hang);
  const u = dir(side + 'Arm', side + 'ForeArm', a), v = dir(side + 'ForeArm', side + 'Hand', f), b = spine.clone().multiply(D.wq.get('Spine2').clone().invert()), fw = new THREE.Vector3(0, 0, 1).applyQuaternion(b), ou = new THREE.Vector3(sg, 0, 0).applyQuaternion(b);
  if (min < 0) return [new THREE.Quaternion().setFromUnitVectors(u, u.clone().addScaledVector(ou, .2).normalize()), new THREE.Quaternion().setFromUnitVectors(v, v.clone().addScaledVector(ou, .34).normalize())];
  const h = Math.min(1, Math.max(0, (-u.y - .8) / .15)), fl = u.angleTo(v), need = Math.max(fl, min * Math.PI / 180 * h); if (h <= 0) return null;
  const u2 = u.clone().addScaledVector(fw, -.17 * h).addScaledVector(ou, .05 * h).normalize(), fp = fw.clone().addScaledVector(ou, -.22); fp.addScaledVector(u2, -fp.dot(u2)).normalize();
  const vp = v.clone().addScaledVector(u2, -v.dot(u2)), k = Math.min(fl * 180 / Math.PI / 25, 1) * (1 - .75 * h), d = (vp.lengthSq() > 1e-10 ? vp.normalize().multiplyScalar(k) : vp.set(0, 0, 0)).addScaledVector(fp, .15 + h).normalize();
  const v2 = u2.clone().multiplyScalar(Math.cos(need)).addScaledVector(d, Math.sin(need)).normalize();
  return [new THREE.Quaternion().setFromUnitVectors(u, u2), new THREE.Quaternion().setFromUnitVectors(v, v2)];
}
export function retargetClip(clip, S, D, opts = {}) {
  const A = D.align || (D.align = new WeakMap()); let al = A.get(S); if (!al) { al = alignments(S, D); A.set(S, al); }
  const tr = new Map(); let times = null, hipsPos = null;
  for (const t of clip.tracks) { const [node, prop] = t.name.split('.'); const n = bname(node);
    if (prop === 'quaternion') { tr.set(n, t); if (!times || t.times.length > times.length) times = t.times; }
    else if (prop === 'position' && n === 'Hips') hipsPos = t; }
  if (!times) return null;
  const nT = times.length, out = new Map(), srcW = new Map(), dstW = new Map(), val = new THREE.Quaternion();
  for (const n of D.order) out.set(n, new Float32Array(nT * 4));
  const interp = new Map(); for (const [n, t] of tr) interp.set(n, t.times.length === nT ? null : t.createInterpolant());
  const sInv = new Map(); for (const n of S.order) sInv.set(n, S.wq.get(n).clone().invert());
  const relax = RELAXED.test(clip.name) ? relaxedFingers(D) : OPEN.test(clip.name) ? relaxedFingers(D, STRAIGHT, 'open') : TIPS.test(clip.name) ? new Map([...relaxedFingers(D, STRAIGHT, 'open')].filter(([n]) => /3$/.test(n))) : null;   // (while talking only the fingertips are set right: they were hooked)
  // standing: the open hands hang just clear of the thighs
  const hang = /^(v2_|v3f_)idle/.test(clip.name) ? [1, -1].map(k => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), k * 3.2 * Math.PI / 180)) : null;
  const bend = D.elbow && (/^v2_idle/.test(clip.name) ? D.elbow.idle : /^v2_(walk|swagger)/.test(clip.name) ? D.elbow.walk : /^v2_jump/.test(clip.name) ? -1 : 0);   // (-1: jumping, only the arms a little wider, clear of the thighs)
  for (let i = 0; i < nT; i++) {
    srcW.clear(); dstW.clear(); let turn = null;
    for (const n of S.order) { const t = tr.get(n); if (t) { const ip = interp.get(n); if (ip) { const r = ip.evaluate(times[i]); val.set(r[0], r[1], r[2], r[3]); } else val.fromArray(t.values, i * 4); } else val.copy(S.lq.get(n));
      const p = S.parent.get(n); const w = new THREE.Quaternion().multiplyQuaternions(p ? srcW.get(p) : S.base.get(n), val); srcW.set(n, w); }
    for (const n of D.order) {
      let w; const rq = relax && relax.get(n);
      if (rq) w = new THREE.Quaternion().multiplyQuaternions(dstW.get(D.parent.get(n)), rq);
      else if (srcW.has(n)) { w = new THREE.Quaternion().multiplyQuaternions(srcW.get(n), sInv.get(n)).multiply(al.get(n)).multiply(D.wq.get(n)); if (hang && /^(Left|Right)(Arm|ForeArm|Hand)/.test(n)) w.premultiply(hang[n[0] === 'L' ? 0 : 1]);
        if (bend) { const m = /^(Left|Right)(Arm$|ForeArm$|Hand)/.exec(n); if (m) { if (m[2] === 'Arm') turn = elbowTurn(D, m[1], w, new THREE.Quaternion().multiplyQuaternions(srcW.get(m[1] + 'ForeArm'), sInv.get(m[1] + 'ForeArm')).multiply(al.get(m[1] + 'ForeArm')).multiply(D.wq.get(m[1] + 'ForeArm')), dstW.get('Spine2'), bend, hang && hang[n[0] === 'L' ? 0 : 1]); if (turn) w.premultiply(m[2] === 'Arm' ? turn[0] : turn[1]); } } }
      else { const p = D.parent.get(n); w = new THREE.Quaternion().multiplyQuaternions(p ? dstW.get(p) : D.base.get(n), D.lq.get(n)); }
      dstW.set(n, w);
      const p = D.parent.get(n); _q.copy(p ? dstW.get(p) : D.base.get(n)).invert().multiply(w);
      const o = out.get(n); if (i) { _q2.fromArray(o, (i - 1) * 4); if (_q.dot(_q2) < 0) _q.set(-_q.x, -_q.y, -_q.z, -_q.w); } _q.toArray(o, i * 4); } }
  const tracks = [];
  for (const n of D.order) tracks.push(new THREE.QuaternionKeyframeTrack(D.nodes.get(n).name + '.quaternion', Float32Array.from(times), out.get(n)));
  if (hipsPos) { const rp = D.lp.get('Hips'), H = rp.y, v = hipsPos.values, nv = new Float32Array(v.length), sH = opts.norm ? 1 : (opts.hipsH || S.lp.get('Hips').y || 1);
    for (let i = 0; i < v.length; i += 3) { nv[i] = opts.travel ? rp.x + v[i] / sH * H : rp.x; nv[i + 1] = v[i + 1] / sH * H; nv[i + 2] = opts.travel ? rp.z + v[i + 2] / sH * H : rp.z; }
    tracks.push(new THREE.VectorKeyframeTrack(D.nodes.get('Hips').name + '.position', Float32Array.from(hipsPos.times), nv)); }
  const k = new THREE.AnimationClip(clip.name, clip.duration, tracks); return k;
}

// how far a move sinks or lifts the feet: put them back on the floor
export function footOffset(root, D, clip) {
  const mixer = new THREE.AnimationMixer(root), a = mixer.clipAction(clip).play(), feet = ['LeftToeBase', 'RightToeBase', 'LeftFoot', 'RightFoot'].map(n => D.nodes.get(n)).filter(Boolean);
  if (!feet.length) return 0;
  root.updateMatrixWorld(true); const rest = feet.map(b => b.getWorldPosition(_v).y), lows = [];
  for (let i = 0; i < 8; i++) { mixer.setTime(clip.duration * (i + .5) / 8); root.updateMatrixWorld(true); let lo = 1e9; feet.forEach((b, j) => { lo = Math.min(lo, b.getWorldPosition(_v).y - rest[j]); }); lows.push(lo); }
  a.stop(); mixer.stopAllAction(); mixer.uncacheRoot(root);
  for (const n of D.order) { const b = D.nodes.get(n); b.quaternion.copy(D.lq.get(n)); b.position.copy(D.lp.get(n)); } root.updateMatrixWorld(true);
  lows.sort((x, y) => x - y); return Math.max(-.25, Math.min(.25, -(lows[2] + lows[3]) / 2));
}

// one of the outfits on: its clothes and shoes show, the skin under them is not drawn. The women (tools/character/women)
// have one body mesh that keeps a cut of itself per outfit (bodyFits); hair~<outfits> is hidden under those outfits (a gele).
// (outfit i is one character in a part's name, 0-9 then a-z: the men have eleven)
export const outfitChar = i => (i >= 0 && i < 36 ? i.toString(36) : '-');
// the outfits whose clothes are in this file (some files leave out what that person never wears)
const outfitsIn = root => { let s = ''; root.traverse(o => { const m = /^o([0-9a-z])~/.exec(o.name); if (m && !s.includes(m[1])) s += m[1]; }); return s; };
export const hasOutfit = (root, i) => { const s = outfitsIn(root); return !s || s.includes(outfitChar(+i)); };
export function setOutfit(root, i) {
  const have = outfitsIn(root); if (have && +i >= 0 && !have.includes(outfitChar(+i))) i = parseInt(have[0], 36);   // never undressed: clothes that are not in the file become the first ones that are
  const s = outfitChar(+i); root.userData.outfitChar = s;
  root.traverse(o => { const n = o.name; let m;
    if ((m = /^o([0-9a-z])~/.exec(n))) o.visible = m[1] === s;
    else if ((m = /^shoe([0-9a-z]*)~/.exec(n))) o.visible = m[1].includes(s);
    else if ((m = /^body~([0-9a-z]*)$/.exec(n))) o.visible = !m[1].includes(s);
    else if ((m = /^hair~([0-9a-z]*)~/.exec(n))) o.visible = !m[1].includes(s) && !o.userData.hairOff;   // (hairOff: a hairstyle from the salon is on instead, src/hair.js)
    if (o.isMesh && o.geometry && o.geometry.userData.fits) { const F = o.geometry.userData.fits; o.geometry = F[String(i)] || F.all; } });
}
// how many outfits a person's file has
export const outfitCount = meta => (meta && meta.outfits && meta.outfits.length) || 4;

// our people's body: per vertex, the outfits that cover it (bits in the second colour set, red = 0-7, green = 8-15, blue = 16-23). One
// geometry per outfit shares the body's points and keeps only the triangles that outfit leaves showing.
function bodyFits(mesh, n) {
  const g = mesh.geometry, A = g.attributes.color_1, I = g.index; if (!A || !I) return false;
  const v = k => { const x = A.getX(k), y = A.getY(k), z = A.itemSize > 2 ? A.getZ(k) : 0; return A.normalized || x <= 1 ? Math.round(x * 255) | (Math.round(y * 255) << 8) | (Math.round(z * 255) << 16) : x | (y << 8) | (z << 16); };
  const h = new Uint32Array(A.count); for (let k = 0; k < A.count; k++) h[k] = v(k);
  g.deleteAttribute('color_1');
  if (!g.boundingSphere) g.computeBoundingSphere();
  const fits = { all: g }, ix = I.array;
  for (let o = 0; o < n; o++) { const bit = 1 << o, keep = [];
    for (let t = 0; t < ix.length; t += 3) { const a = ix[t], b = ix[t + 1], c = ix[t + 2]; if (!(h[a] & h[b] & h[c] & bit)) keep.push(a, b, c); }
    const f = new THREE.BufferGeometry(); for (const k in g.attributes) f.setAttribute(k, g.attributes[k]);
    f.setIndex(g.attributes.position.count < 65536 ? keep : new THREE.BufferAttribute(Uint32Array.from(keep), 1)); f.boundingSphere = g.boundingSphere; f.boundingBox = g.boundingBox; fits[o] = f; }
  for (const k in fits) fits[k].userData.fits = fits;
  return true;
}

// the shoes and sandals: in some people's files they were made for another body, so they sat off the feet, too big or
// stretched (big, long shoes walking beside people). Each one is fitted to its own foot here: as long as the body's foot
// (a little longer, it goes round it), standing on the same ground, where the foot is in the pose the body was bound in.
const SIDE = /(Left|Right)(UpLeg|Leg|Foot|ToeBase|Toe_End)$/, FOOT = /(Left|Right)(Foot|ToeBase|Toe_End)$/;
const groupOf = (o, root) => { for (let q = o; q && q !== root; q = q.parent) if (/^(body|head|eyes|scalp|hair|shoe|o[0-9a-z]~)/.test(q.name)) return q.name; return o.name || ''; };
function fitShoes(root) {
  root.updateMatrixWorld(true);
  const v = new THREE.Vector3(), feet = { Left: new THREE.Box3(), Right: new THREE.Box3() }, shoes = [];
  const mainBone = (m, i) => { const I = m.geometry.attributes.skinIndex, W = m.geometry.attributes.skinWeight; let b = -1, w = -1; for (let k = 0; k < 4; k++) { const x = W.getComponent(i, k); if (x > w) { w = x; b = I.getComponent(i, k); } } const B = m.skeleton.bones[b]; return B ? B.name : ''; };
  root.traverse(m => { if (!m.isSkinnedMesh || !m.geometry.attributes.skinIndex) return; const g = groupOf(m, root);
    if (/^body/.test(g)) { const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const f = FOOT.exec(mainBone(m, i)); if (f) feet[f[1]].expandByPoint(v.fromBufferAttribute(P, i).applyMatrix4(m.bindMatrix)); } }
    else if (/^shoe|~.*(shoe|sandal|slipper|boot|pump|sole|heel|slide)/i.test(g)) shoes.push([g.split('~')[0], m]); });
  if (feet.Left.isEmpty() || feet.Right.isEmpty()) return 0;
  let fixed = 0;
  // the parts of one pair go together (pumps and their soles): one fit for all of them
  const sets = new Map(); for (const [k, m] of shoes) { if (!sets.has(k)) sets.set(k, []); sets.get(k).push(m); }
  for (const list of sets.values()) { const box = { Left: new THREE.Box3(), Right: new THREE.Box3() }, sides = new Map();
    for (const m of list) { const P = m.geometry.attributes.position, side = new Array(P.count);
      for (let i = 0; i < P.count; i++) { const f = SIDE.exec(mainBone(m, i)); side[i] = f ? f[1] : null; if (f) box[f[1]].expandByPoint(v.fromBufferAttribute(P, i).applyMatrix4(m.bindMatrix)); }
      sides.set(m, side); }
    const T = {};
    for (const s of ['Left', 'Right']) { const F = feet[s], S = box[s]; if (S.isEmpty()) continue;
      const fs = F.getSize(new THREE.Vector3()), ss = S.getSize(new THREE.Vector3()), fc = F.getCenter(new THREE.Vector3()), sc = S.getCenter(new THREE.Vector3());
      const fl = Math.max(fs.x, fs.z), sl = Math.max(ss.x, ss.z); if (!(fl > 0 && sl > 0)) continue;
      const k = Math.min(3, Math.max(.3, fl * 1.08 / sl)), off = Math.hypot(fc.x - sc.x, fc.z - sc.z), H = fs.y || .1;
      if (Math.abs(k - 1) < .06 && off < .025 * Math.max(1, fl / .25) && Math.abs(S.min.y - F.min.y) < H * .25) continue;   // this one fits already
      T[s] = { k, fc, sc, fy: F.min.y - H * .04, sy: S.min.y }; }
    if (!T.Left && !T.Right) continue;
    for (const m of list) { const G = m.geometry, P = G.attributes.position, side = sides.get(m), inv = new THREE.Matrix4().copy(m.bindMatrix).invert(), out = new Float32Array(P.count * 3);
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const t = T[side[i]];
        if (t) { v.applyMatrix4(m.bindMatrix); v.set(t.fc.x + (v.x - t.sc.x) * t.k, t.fy + (v.y - t.sy) * t.k, t.fc.z + (v.z - t.sc.z) * t.k); v.applyMatrix4(inv); }
        out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z; }
      G.setAttribute('position', new THREE.BufferAttribute(out, 3)); G.computeBoundingBox(); G.computeBoundingSphere(); }
    fixed++; }
  return fixed;
}

// bust and bum that move with her: spring bones (jiggle_*, tools/character/replica/jiggle.py) hold a share of that skin and
// the clothes over it. Each spring follows the bone it hangs from as the moves play (the hips' bob and sway in a walk), it
// lags, overshoots and settles; the character walking or turning as a whole does not drive it (the springs live in the
// character's own space). It runs as the skeleton is drawn, so every game loop gets it with no call of its own.
export const JIGGLE = { Breast: { k: 40, c: 7, max: .008, gain: .45 }, Butt: { k: 34, c: 6.5, max: .008, gain: .4 } };   // slow and soft: felt more than seen
const _jt = new THREE.Vector3(), _jo = new THREE.Vector3(), _jm = new THREE.Matrix4(), _ji = new THREE.Matrix4(), _jq = new THREE.Quaternion(), _js = new THREE.Vector3(), _jp = new THREE.Vector3();
function jiggleSetup(root) {
  const J = [];
  root.traverse(o => { const m = /^jiggle_(Breast|Butt)/.exec(o.name); if (m && o.parent) J.push({ b: o, p: o.parent, rest: o.position.clone(), cfg: JIGGLE[m[1]], x: null, v: new THREE.Vector3() }); });
  if (!J.length) return 0;
  let last = 0;
  const step = () => {
    const now = (JIGGLE.clock ? JIGGLE.clock() : performance.now()) / 1000, dt = Math.min(last ? now - last : 0, .05); if (last && now - last < 1e-4) return; last = now; if (dt <= 0) return;
    _ji.copy(root.matrixWorld).invert();
    for (const j of J) { const C = j.cfg;
      _jm.multiplyMatrices(_ji, j.p.matrixWorld); _jm.decompose(_jp, _jq, _js); const sc = _js.x || 1;
      _jt.copy(j.rest).applyMatrix4(_jm);                                   // where the bone sits with no jiggle, in her own space
      if (!j.x || j.x.distanceTo(_jt) > .4 * sc) { j.x = _jt.clone(); j.v.set(0, 0, 0); }
      const n = Math.ceil(dt * 240), h = dt / n;
      for (let i = 0; i < n; i++) { _jo.subVectors(_jt, j.x).multiplyScalar(C.k).addScaledVector(j.v, -C.c); j.v.addScaledVector(_jo, h); j.x.addScaledVector(j.v, h); }
      _jo.subVectors(j.x, _jt).multiplyScalar(C.gain); const L = _jo.length(), M = C.max * sc; if (L > M) _jo.multiplyScalar(M / L);
      _jo.applyQuaternion(_jq.invert()).divideScalar(sc);
      j.b.position.copy(j.rest).add(_jo); j.b.updateMatrix(); j.b.matrixWorld.multiplyMatrices(j.p.matrixWorld, j.b.matrix); } };
  const seen = new Set();
  root.traverse(o => { const k = o.isSkinnedMesh && o.skeleton; if (!k || seen.has(k) || !k.bones.some(b => b.name.startsWith('jiggle_'))) return; seen.add(k);
    const up = k.update.bind(k); k.update = () => { step(); up(); }; });
  return J.length;
}

// the character as it comes out of the file, ready for the street
export function prepChar(gltf, { maxAniso = 4, layer = 1, shadows = true } = {}) {
  const root = gltf.scene, meta = root.userData || {}, mats = [];
  root.traverse(o => { if (/mixamorig\d+:?/.test(o.name)) o.name = o.name.replace(/mixamorig\d+:?/, 'mixamorig'); });   // some Mixamo files say mixamorig9Hips: one name for every move
  try { root.userData.shoesFixed = meta.shoesFit ? 0 : fitShoes(root); } catch (e) { console.warn('shoes', e); }
  root.traverse(o => { if (o.isMesh && o.geometry && o.geometry.attributes.color_1) bodyFits(o, outfitCount(meta)); });
  try { root.userData.jiggles = jiggleSetup(root); } catch (e) { console.warn('jiggle', e); }
  root.traverse(o => { if (!o.isMesh) return; o.frustumCulled = false; o.castShadow = shadows; o.receiveShadow = true; if (layer != null) o.layers.set(layer);
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of ms) { if (mats.includes(m)) continue; mats.push(m);
      for (const k of ['map', 'normalMap']) if (m[k]) m[k].anisotropy = maxAniso;
      if (m.alphaTest > 0) { m.transparent = false; m.depthWrite = true; }
      m.emissive = m.map ? new THREE.Color(0xffffff) : m.color.clone(); m.emissiveMap = m.map || null; m.emissiveIntensity = 0; } });   // the game lifts dark bodies at night with a little emissive (plain cloth in its own colour)
  root.traverse(o => { const c = o.isMesh && /_o\w~/.test(o.name + '|' + (o.material.name || '') + '|' + (o.parent ? o.parent.name : '')) && o.geometry.attributes.color; if (!c || c.soft) return; c.soft = true;   // the shade painted into the folds of clothes: half as dark, or it looks like dirt under the chest
    for (let i = 0; i < c.count; i++) c.setXYZ(i, .5 + c.getX(i) * .5, .5 + c.getY(i) * .5, .5 + c.getZ(i) * .5); });
  root.traverse(o => { if (!o.isMesh) return; const m = o.material; if (!m || Array.isArray(m)) return;
    if (SKIN.test(m.name)) skinLook(m); else if (SCALP.test(m.name)) capLook(o); });
  const info = skeletonInfo(root); info.elbow = meta.elbow || null;   // (people made with a natural arm: how far the elbow stays bent standing and walking, degrees)
  return { root, meta, mats, info };
}

// skin that reads as skin, not plastic: light wraps softly round the form with a warm glow where it turns away (what light
// under real skin does), and a soft warm rim at the edges. One extra line of maths per light: cheap on phones.
const SKIN = /_(body|head)_\d*$/, SCALP = /_scalp_\d*$/;
function skinLook(m) {
  if (m.userData.skinLook) return; m.userData.skinLook = 1;
  m.roughness = Math.max(m.roughness, .58);
  m.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;',
        'vec3 irradiance = dotNL * directLight.color; float nlw = dot( geometryNormal, directLight.direction ); vec3 irrW = ( vec3( saturate( ( nlw + .3 ) / 1.3 ) ) + vec3( .17, .04, .0 ) * ( 1. - abs( nlw ) ) ) * directLight.color;')
        .replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', 'reflectedLight.directDiffuse += irrW * BRDF_Lambert( material.diffuseColor );'))   // (the wrap is for the skin's colour only: the shine keeps the true light angle, or edges glow white)
      .replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * vec3( 1., .8, .66 ) * pow( 1. - saturate( dot( normalize( normal ), normalize( vViewPosition ) ) ), 3. ) * .35;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'skinLook2'; m.needsUpdate = true;
}

// a cut-low haircut cap: fine stubble grain instead of flat paint, and a hairline that fades into the skin instead of a
// hard edge (each vertex's distance from the cap's edge, in rings, sets how much of it shows; alpha-hash = no sorting)
function capLook(o) {
  const g = o.geometry, m = o.material; if (!g || !g.index || m.userData.capLook) return; m.userData.capLook = 1;
  const P = g.attributes.position, n = P.count, I = g.index.array, key = new Map(), id = new Int32Array(n);
  for (let i = 0; i < n; i++) { const k = P.getX(i).toFixed(5) + ',' + P.getY(i).toFixed(5) + ',' + P.getZ(i).toFixed(5); if (!key.has(k)) key.set(k, key.size); id[i] = key.get(k); }   // weld seams: a uv seam is not the cap's edge
  const E = new Map(), nb = Array.from({ length: key.size }, () => new Set());
  for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) { const a = id[I[t + e]], b = id[I[t + (e + 1) % 3]]; if (a === b) continue; const k = a < b ? a + '_' + b : b + '_' + a; E.set(k, (E.get(k) || 0) + 1); nb[a].add(b); nb[b].add(a); }
  const ring = new Float32Array(key.size).fill(99), q = [];
  for (const [k, c] of E) if (c === 1) for (const v of k.split('_').map(Number)) if (ring[v] !== 0) { ring[v] = 0; q.push(v); }
  for (let h = 0; h < q.length; h++) { const v = q[h]; if (ring[v] >= 3) continue; for (const w of nb[v]) if (ring[w] > ring[v] + 1) { ring[w] = ring[v] + 1; q.push(w); } }
  const A = new Float32Array(n); for (let i = 0; i < n; i++) A[i] = Math.min(1, ring[id[i]] / 3);
  g.setAttribute('capEdge', new THREE.BufferAttribute(A, 1));
  m.alphaHash = true; m.transparent = false; m.depthWrite = true; m.roughness = .9;
  g.computeBoundingBox(); const sz = g.boundingBox.getSize(new THREE.Vector3()), capK = 900 * .22 / Math.max(1e-6, sz.x, sz.y, sz.z);   // (a cap is about 22 cm across, whatever units the packed file uses)
  m.onBeforeCompile = sh => {
    sh.uniforms.capK = { value: capK };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float capEdge; varying float vCapEdge; varying vec3 vCapP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCapEdge = capEdge; vCapP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCapEdge; varying vec3 vCapP; uniform float capK;')
      .replace('#include <alphahash_fragment>', 'float capN = fract( sin( dot( floor( vCapP * capK ), vec3( 12.9898, 78.233, 37.719 ) ) ) * 43758.5453 );\n'
        + 'diffuseColor.rgb *= .75 + .7 * capN; diffuseColor.a *= smoothstep( .0, 1., vCapEdge ) * ( .78 + .22 * capN );\n#include <alphahash_fragment>');
  };
  m.customProgramCacheKey = () => 'capLook1'; m.needsUpdate = true;
}

// body shape for a woman: 0 slim (as she comes) .. 1 thick. Bust forward, hips wider, a fuller bottom and thighs. Works on the
// rest pose (T-pose) and moves the clothes with the body, so they stay on top. The geometry is shared by every copy of her.
const _sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function shapeBody(root, D, k = 1) {
  const J = n => D.wp.get(n), H = J('Hips'), S1 = J('Spine1'), S2 = J('Spine2'), N = J('Neck'), UL = J('LeftUpLeg'), LL = J('LeftLeg'), SH = J('LeftShoulder');
  if (!H || !S2 || !UL || !LL || !N) return false;
  const height = N.y - LL.y, s = height / .95;   // proportions of this body (about 1 for a 1.7 m woman)
  const yB = S2.y - .02 * s, yG = H.y - .045 * s, yHip = H.y - .1 * s, legX = Math.abs(UL.x - H.x), shoulder = SH ? Math.abs(SH.x - H.x) + .05 : .2;
  const zB = (S1 ? (S1.z + S2.z) / 2 : S2.z), zH = H.z;
  const v = new THREE.Vector3(), inv = new THREE.Matrix4();
  root.updateMatrixWorld(true);
  root.traverse(o => { if (!o.isMesh || !o.geometry) return; const g = o.geometry, P = g.attributes.position; if (!P) return;
    if (!g.userData.base) { const b = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { b[i * 3] = P.getX(i); b[i * 3 + 1] = P.getY(i); b[i * 3 + 2] = P.getZ(i); } g.userData.base = b;
      if (!(P.array instanceof Float32Array) || P.isInterleavedBufferAttribute) g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(b), 3)); }   // packed integer positions can't grow past their box
    const B = g.userData.base, Q = g.attributes.position;
    inv.copy(o.matrixWorld).invert(); const m = o.matrixWorld;
    for (let i = 0; i < P.count; i++) {
      v.set(B[i * 3], B[i * 3 + 1], B[i * 3 + 2]).applyMatrix4(m); const x = v.x - H.x, ax = Math.abs(x), y = v.y, z = v.z;
      let dx = 0, dz = 0;
      if (k > 0 && ax < shoulder) {
        // bust: two rounded mounds in front of the chest
        const wb = Math.exp(-(((y - yB) / (.075 * s)) ** 2)) * Math.exp(-(((ax - .09 * s) / (.075 * s)) ** 2)) * _sm(zB + .02 * s, zB + .09 * s, z);
        dz += .06 * s * k * wb; dx += Math.sign(x) * .01 * s * k * wb;
        // bottom: two mounds behind the hips
        const wg = Math.exp(-(((y - yG) / (.1 * s)) ** 2)) * Math.exp(-(((ax - .075 * s) / (.085 * s)) ** 2)) * _sm(zH - .0, zH - .08 * s, z);
        dz -= .075 * s * k * wg;
        // hips and thighs: wider at the sides, fuller all round down to the knee
        const wh = Math.exp(-(((y - yHip) / (.11 * s)) ** 2)) * _sm(.07 * s, .15 * s, ax);
        dx += Math.sign(x) * .05 * s * k * wh;
        if (y < H.y && y > LL.y) { const t = (H.y - y) / (H.y - LL.y), lx = Math.sign(x) * legX, wl = (1 - t) * (1 - t) * _sm(.0, .03, ax) * .14 * k;
          dx += (x - lx) * wl; dz += (z - zH) * wl; }
      }
      v.x += dx; v.z += dz; v.applyMatrix4(inv); Q.setXYZ(i, v.x, v.y, v.z); }
    Q.needsUpdate = true; g.computeBoundingSphere(); });
  return true;
}

// a pose made from where the bones point, in the body's own space (+Z forward, +Y up, +X the body's left), so it fits
// any Mixamo skeleton whatever its rest pose (T or A). keys: [{t, d:{Bone:[x,y,z], ...}}]; bones without a direction keep
// the turn of their parent. Several keys make a looping move (the first key is repeated at the end).
export function poseClip(D, name, keys, { loop = true, dur = null } = {}) {
  const ks = loop && keys.length > 1 ? [...keys, { ...keys[0], t: dur || (keys[keys.length - 1].t + (keys[1].t - keys[0].t)) }] : keys;
  const out = new Map(); for (const n of D.order) out.set(n, []);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), S = new THREE.Quaternion();
  for (const k of ks) {
    const acc = new Map(), W = new Map();
    for (const n of D.order) {
      const p = D.parent.get(n), Ap = p ? acc.get(p) : new THREE.Quaternion(); let A = Ap.clone(); const tg = k.d[n];
      if (tg) { const c = childOf(D, n); if (c) { a.copy(D.wp.get(c)).sub(D.wp.get(n)).normalize().applyQuaternion(Ap); b.set(tg[0], tg[1], tg[2]).normalize(); S.setFromUnitVectors(a, b); A = S.clone().multiply(Ap); } }
      acc.set(n, A); const w = A.clone().multiply(D.wq.get(n)); W.set(n, w);
      const l = (p ? W.get(p) : D.base.get(n)).clone().invert().multiply(w); const arr = out.get(n);
      if (arr.length >= 4) { const q0 = new THREE.Quaternion(arr[arr.length - 4], arr[arr.length - 3], arr[arr.length - 2], arr[arr.length - 1]); if (q0.dot(l) < 0) l.set(-l.x, -l.y, -l.z, -l.w); }
      arr.push(l.x, l.y, l.z, l.w); } }
  const times = Float32Array.from(ks.map(k => k.t)), tracks = [];
  for (const n of D.order) tracks.push(new THREE.QuaternionKeyframeTrack(D.nodes.get(n).name + '.quaternion', times, Float32Array.from(out.get(n))));
  return new THREE.AnimationClip(name, ks[ks.length - 1].t || 1, tracks);
}
// mirror a pose spec: left <-> right (x flips)
export function mirrorDirs(d) { const o = {}; for (const k in d) { const v = d[k]; const n = k.startsWith('Left') ? 'Right' + k.slice(4) : k.startsWith('Right') ? 'Left' + k.slice(5) : k; o[n] = [-v[0], v[1], v[2]]; } return o; }

// the house moves, until real ones arrive: where each bone points (+Z forward, +Y up, +X the body's left)
const LEGS_SIT = { LeftUpLeg: [.14, -.06, 1], RightUpLeg: [-.14, -.06, 1], LeftLeg: [.02, -1, .12], RightLeg: [-.02, -1, .12], LeftFoot: [.05, -.45, 1], RightFoot: [-.05, -.45, 1] };
const ARMS_LAP = { LeftArm: [.22, -.92, .3], LeftForeArm: [.02, -.42, 1], LeftHand: [0, -.35, 1], RightArm: [-.22, -.92, .3], RightForeArm: [-.02, -.42, 1], RightHand: [0, -.35, 1] };
const UP = (f = 0, s = 0) => [s, 1, f];
export const POSES = {
  sit: [{ t: 0, d: { ...LEGS_SIT, ...ARMS_LAP, Spine: UP(-.18), Spine1: UP(-.12), Spine2: UP(-.08), Neck: UP(.12), Head: UP(.06) } },
        { t: 2, d: { ...LEGS_SIT, ...ARMS_LAP, Spine: UP(-.2), Spine1: UP(-.14), Spine2: UP(-.06), Neck: UP(.14), Head: UP(.1) } }],
  sofa: [{ t: 0, d: { ...LEGS_SIT, LeftForeArm: [.06, -.72, .7], RightForeArm: [-.06, -.72, .7], LeftArm: [.26, -.96, -.02], RightArm: [-.26, -.96, -.02], LeftHand: [.05, -.8, .6], RightHand: [-.05, -.8, .6],
          Spine: UP(-.42), Spine1: UP(-.22), Spine2: UP(-.1), Neck: UP(.3), Head: UP(.28) } },
        { t: 2.2, d: { ...LEGS_SIT, LeftForeArm: [.06, -.7, .72], RightForeArm: [-.06, -.72, .7], LeftArm: [.26, -.96, -.02], RightArm: [-.26, -.96, -.02], LeftHand: [.05, -.8, .6], RightHand: [-.05, -.8, .6],
          Spine: UP(-.45), Spine1: UP(-.24), Spine2: UP(-.08), Neck: UP(.32), Head: UP(.3, .04) } }],
  eat: [{ t: 0, d: { ...LEGS_SIT, Spine: UP(.08), Spine1: UP(.1), Spine2: UP(.1), Neck: UP(.25), Head: UP(.3), LeftArm: [.18, -.75, .62], LeftForeArm: [-.3, -.25, 1], LeftHand: [-.3, -.3, 1],
          RightArm: [-.16, -.72, .66], RightForeArm: [.2, -.35, 1], RightHand: [.1, -.5, 1] } },
        { t: .9, d: { ...LEGS_SIT, Spine: UP(.1), Spine1: UP(.12), Spine2: UP(.1), Neck: UP(.2), Head: UP(.15), LeftArm: [.18, -.75, .62], LeftForeArm: [-.3, -.25, 1], LeftHand: [-.3, -.3, 1],
          RightArm: [-.12, -.62, .78], RightForeArm: [.45, .85, .3], RightHand: [.4, .5, -.2] } },
        { t: 1.5, d: { ...LEGS_SIT, Spine: UP(.1), Spine1: UP(.12), Spine2: UP(.1), Neck: UP(.2), Head: UP(.15), LeftArm: [.18, -.75, .62], LeftForeArm: [-.3, -.25, 1], LeftHand: [-.3, -.3, 1],
          RightArm: [-.12, -.62, .78], RightForeArm: [.45, .85, .3], RightHand: [.4, .5, -.2] } },
        { t: 2.4, d: { ...LEGS_SIT, Spine: UP(.08), Spine1: UP(.1), Spine2: UP(.1), Neck: UP(.25), Head: UP(.3), LeftArm: [.18, -.75, .62], LeftForeArm: [-.3, -.25, 1], LeftHand: [-.3, -.3, 1],
          RightArm: [-.16, -.72, .66], RightForeArm: [.2, -.35, 1], RightHand: [.1, -.5, 1] } }],
  cook: [0, 1, 2, 3].map(i => { const a = i * Math.PI / 2; return { t: i * .3, d: { Spine: UP(.12), Spine1: UP(.1), Spine2: UP(.06), Neck: UP(.3), Head: UP(.35),
          LeftArm: [.3, -.78, .55], LeftForeArm: [-.35, -.35, .85], LeftHand: [-.2, -.4, 1],
          RightArm: [-.24, -.74, .62], RightForeArm: [-.05 + .18 * Math.cos(a), -.7 + .12 * Math.sin(a), .7], RightHand: [0, -.85, .5] } }; }),
  sweep: [0, 1].map(i => { const s = i ? 1 : -1; return { t: i * .55, d: { Spine: UP(.3, .05 * s), Spine1: UP(.22), Spine2: UP(.12), Neck: UP(.2), Head: UP(.4),
          LeftArm: [.05 + .2 * s, -.8, .45], LeftForeArm: [-.3 + .35 * s, -.55, .75], LeftHand: [.2 * s, -.7, .6],
          RightArm: [-.15 + .2 * s, -.85, .3], RightForeArm: [-.15 + .35 * s, -.75, .55], RightHand: [.2 * s, -.8, .4] } }; }),
  bath: [{ t: 0, d: { Head: UP(-.25), Neck: UP(-.1), LeftArm: [.55, .35, .45], LeftForeArm: [-.45, .7, .1], LeftHand: [-.6, .5, -.3], RightArm: [-.45, -.6, .55], RightForeArm: [.55, .35, .75], RightHand: [.6, .2, .3] } },
         { t: .8, d: { Head: UP(-.25, .05), Neck: UP(-.1), LeftArm: [.45, -.6, .55], LeftForeArm: [-.55, .35, .75], LeftHand: [-.6, .2, .3], RightArm: [-.55, .35, .45], RightForeArm: [.45, .7, .1], RightHand: [.6, .5, -.3] } }],
};
