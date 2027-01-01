// Naija Streets characters, made in Blender from MakeHuman bodies (tools/character): Tunde, Amaka and Ada.
// One file per person: body, eyes, hair and four outfits on a mixamo-named skeleton whose rest pose is an A-pose.
// Any Mixamo move (the game's moves.glb, the new moves2.glb, the hero's clips) is fitted onto it here: every bone is turned
// so it points where the Mixamo bone points (our A-pose first lined up with Mixamo's T-pose), keeping its twist.
import * as THREE from 'three';
import { makeCoat, coatSkeleton } from './coat.js?v=d79e86e6c2';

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
// (36 to 61 are capital letters. Only recoloured uniforms, 'as' in wear.json, may have such a number: no part in any file is named so)
export const outfitChar = i => (i >= 0 && i < 36 ? i.toString(36) : i >= 36 && i < 62 ? String.fromCharCode(29 + i) : '-');
export const outfitNum = c => (/^[A-Z]$/.test(c) ? c.charCodeAt(0) - 29 : parseInt(c, 36));
// the outfits whose clothes are in this file (some files leave out what that person never wears)
const outfitsIn = root => { let s = ''; root.traverse(o => { const m = /^o([0-9a-z])~/.exec(o.name); if (m && !s.includes(m[1])) s += m[1]; }); return s; };
export const hasOutfit = (root, i) => { const s = outfitsIn(root); return !s || s.includes(outfitChar(baseFit(root, i))) || !!lateFit(root, i); };

// clothes that come in a file of their own (assets/wear), fetched the first time somebody puts them on, so nobody downloads clothes
// they never see. list: { person: [{ id, name, sw, file }] }, they come after the ones in the person's own file. load(file) -> gltf
export const WEAR = { list: {}, load: null, look: null, in: new Map() };
const lateFit = (root, i) => { const o = root.userData.outfits && root.userData.outfits[+i]; return o && o.file ? o : null; };
export function moreOutfits(tpl, id) { const L = WEAR.list[id], u = tpl.userData; if (!L || !u.outfits || u.outfits.some(o => o.file || o.as)) return 0; u.outfits.push(...L.map(o => ({ ...o }))); return L.length; }
const WEAR_IN = WEAR.in;   // file -> its parts, ready (shared by every copy of her)
async function wearParts(root, o) {
  if (WEAR_IN.has(o.file)) return WEAR_IN.get(o.file);
  const job = (async () => { const g = await WEAR.load(o.file), parts = [], ex = g.asset.extras || {}, bits = Uint8Array.from(atob(ex.hide || ''), c => c.charCodeAt(0));
    g.scene.updateMatrixWorld(true); g.scene.traverse(m => { if (m.isMesh) parts.push({ name: (m.parent && m.parent !== g.scene && m.parent.name) || m.name, geo: m.geometry, mat: m.material, at: m.matrixWorld.clone() }); });
    const mats = [...new Set(parts.map(p => p.mat))]; clothLook(mats, root.userData.aniso || 4); for (const p of parts) softShade(p.geo); if (WEAR.look) WEAR.look(mats);
    return { parts, hide: k => (bits[k >> 3] >> (k & 7)) & 1, n: ex.n || 0, noHair: !!ex.noHair }; })();
  WEAR_IN.set(o.file, job); job.catch(() => WEAR_IN.delete(o.file)); return job;
}
export async function addOutfit(root, i) {
  const o = lateFit(root, i), s = outfitChar(+i); if (!o || !WEAR.load) return false; if (outfitsIn(root).includes(s)) return true;
  const W = await wearParts(root, o); if (outfitsIn(root).includes(s)) return true;
  let body = null; root.traverse(m => { if (m.isSkinnedMesh && !body && m.geometry.userData.fits) body = m; }); if (!body) return false;
  const F = body.geometry.userData.fits, base = F.all.userData.sizeOf || F.all;   // her skin, cut for these clothes
  const cut = f => { if (f[i]) return; const g = new THREE.BufferGeometry(), ix = f.all.index.array, keep = []; for (const k in f.all.attributes) g.setAttribute(k, f.all.attributes[k]);
    for (let t = 0; t < ix.length; t += 3) if (!(W.hide(ix[t]) && W.hide(ix[t + 1]) && W.hide(ix[t + 2]))) keep.push(ix[t], ix[t + 1], ix[t + 2]);
    g.setIndex(keep); g.boundingSphere = f.all.boundingSphere; g.boundingBox = f.all.boundingBox; Object.assign(g.userData, f.all.userData); f[i] = g; for (const k in f) f[k].userData.fits = f; };
  if (base.attributes.position.count === W.n || !W.n) { cut(base.userData.fits); const M = SIZED.get(base); if (M) for (const k in M) if (M[k].userData.fits) cut(M[k].userData.fits); }
  body.updateMatrix(); const inv = body.matrix.clone().invert(), host = body.parent.parent && body.parent !== root ? body.parent.parent : body.parent;
  if (!W.sk) W.sk = W.parts.map(p => body.skeleton.boneInverses.map(b => b.clone().multiply(inv).multiply(p.at)));   // (from this cloth's own numbers to each bone)
  W.parts.forEach((p, k) => { const m = new THREE.SkinnedMesh(p.geo, p.mat); m.name = 'o' + s + '~' + p.name; p.at.decompose(m.position, m.quaternion, m.scale); m.frustumCulled = false; m.castShadow = body.castShadow; m.receiveShadow = true; m.layers.mask = body.layers.mask; m.visible = false;
    m.bind(new THREE.Skeleton(body.skeleton.bones, W.sk[k]), new THREE.Matrix4()); host.add(m); m.updateMatrixWorld(true); });
  root.traverse(q => { const m = /^hair~([0-9a-z]*)~/.exec(q.name); if (m && W.noHair && !m[1].includes(s)) q.name = 'hair~' + m[1] + s + '~' + q.name.slice(m[0].length); });
  return true;
}
// a work uniform: clothes the person already has (as: which ones), in the uniform's colours and with a name tag on the chest. It has a
// number of its own, so it is saved, sent to other players and hung in the wardrobe like any other outfit. (wear.json: as, uni)
const UNI = {
  staff: { cloth: 0x7a1f34, parts: { pshirt: 0x7a1f34, pcollar: 0x5c1426, collar: 0x5c1426, placket: 0x5c1426, btn: 0xc9a24a, ptrousers: 0x1d1c20, pskirt: 0x1d1c20, pbelt: 0x111013, buckle: 0xc9a24a, belt: 0x111013 }, hide: /~(beret|flash|star|tagp)/, tag: 'pshirt', at: [.43, .085] },
  desk: { cloth: 0x7a1f34, parts: { jacket: 0x7a1f34, blazer: 0x7a1f34, lapels: 0x66182b, flapL: 0x66182b, flapR: 0x66182b, tie: 0xc9a24a, btn: 0xc9a24a, button: 0xc9a24a, trousers: 0x1d1c20, pencil: 0x1d1c20, blouse: 0xf6efe2 }, tag: /jacket|blazer/, at: [.395, .085], atM: [.385, .152] } };
UNI.store = { ...UNI.staff, cloth: 0x1f4d3a, parts: { ...UNI.staff.parts, pshirt: 0x1f4d3a, pcollar: 0x15362a, collar: 0x15362a, placket: 0x15362a }, word: ['NAIJA HOME', 'STAFF'] };   // the furniture store: forest green
UNI.storesuit = { ...UNI.desk, cloth: 0x1f4d3a, parts: { ...UNI.desk.parts, jacket: 0x1f4d3a, blazer: 0x1f4d3a, lapels: 0x183e2f, flapL: 0x183e2f, flapR: 0x183e2f, pencil: 0x1f4d3a, tie: 0xb5623a }, word: ['NAIJA HOME', 'STAFF'] };
const NG = 0x2f8580, ND = 0x24686a, DW = 0xeef1ef;   // the hospital: green for the nurses, a white coat for the doctors
UNI.nurse = { cloth: NG, parts: { pshirt: NG, pcollar: ND, collar: ND, placket: ND, btn: DW, ptrousers: ND, pskirt: ND, pbelt: ND, buckle: ND, belt: ND }, hide: /~(beret|flash|star|tagp)/, tag: 'pshirt', at: [.43, .085], word: ['NURSE', 'HOSPITAL'], plate: 'white' };
UNI.doctor = { cloth: DW, parts: { jacket: DW, blazer: DW, lapels: 0xdfe5e3, flapL: 0xdfe5e3, flapR: 0xdfe5e3, tie: 0x1d4f91, btn: 0xb9c2c0, button: 0xb9c2c0, trousers: 0x26414f, pencil: 0x26414f, blouse: 0xcfe2e4 }, tag: /jacket|blazer/, at: [.395, .085], atM: [.385, .152], word: ['DOCTOR', 'HOSPITAL'], plate: 'white', coat: 1 };   // (the long coat and the stethoscope: src/coat.js)
const uniOf = (root, i) => { const o = root.userData.outfits && root.userData.outfits[+i]; return o && o.as ? o : null; };
// the security officer: sand shirt, dark brown trousers, black belt (not the police's colours), and a plate with SECURITY
UNI.guard = { cloth: 0x9a8050, parts: { pshirt: 0x9a8050, pcollar: 0x4a3a22, collar: 0x4a3a22, placket: 0x8f7849, btn: 0x2a2118, ptrousers: 0x33281b, pskirt: 0x33281b, pbelt: 0x111013, buckle: 0xb9bcc0, belt: 0x111013 }, hide: /~(beret|flash|star|tagp)/, tag: 'pshirt', at: [.43, .085], word: ['SECURITY', 'OFFICER'], plate: 'dark' };
// the club bouncer: all black, with the gold plate
UNI.bouncer = { ...UNI.desk, cloth: 0x17181c, parts: { ...UNI.desk.parts, jacket: 0x17181c, blazer: 0x17181c, lapels: 0x0e0f12, flapL: 0x0e0f12, flapR: 0x0e0f12, trousers: 0x131417, pencil: 0x131417 }, word: ['BOUNCER', 'CLUB STAFF'] };
// the work of a school certificate (src/deskjob.js): tailor plum, chef white, decorator blue-grey, developer navy; the business officer and the lawyer in a suit
const deskShirt = (c, collar, t, word, plate) => ({ cloth: c, parts: { pshirt: c, pcollar: collar, collar, placket: collar, btn: 0xd8d4c8, ptrousers: t, pskirt: t, pbelt: 0x1a1715, buckle: 0xb9bcc0, belt: 0x1a1715 }, hide: /~(beret|flash|star|tagp)/, tag: 'pshirt', at: [.43, .085], word, ...(plate ? { plate } : {}) });
const deskSuit = (c, lap, tie, t, word) => ({ ...UNI.desk, cloth: c, parts: { ...UNI.desk.parts, jacket: c, blazer: c, lapels: lap, flapL: lap, flapR: lap, tie, btn: 0x8d9094, button: 0x8d9094, trousers: t, pencil: t, blouse: 0xf4f2ec }, word });
UNI.tailor = deskShirt(0x6d3550, 0x552840, 0x2a2529, ['TAILOR', 'DESIGN HOUSE']); UNI.chef = deskShirt(0xf1f2ee, 0xdfe2dc, 0x1d1e20, ['CHEF', 'KITCHEN HALL'], 'white');
UNI.decorator = deskShirt(0x5f7f8a, 0x48636d, 0xa8926a, ['DESIGNER', 'INTERIORS'], 'white'); UNI.developer = deskShirt(0x27405c, 0x1c3046, 0x3a4a63, ['DEVELOPER', 'TECH HUB'], 'white');
UNI.business = deskSuit(0x22334d, 0x1a2839, 0x7a1f34, 0x22334d, ['BUSINESS', 'CENTRE']); UNI.lawyer = deskSuit(0x1a1a1d, 0x101012, 0xf2f0ea, 0x1a1a1d, ['LAWYER', 'CHAMBERS']);
export const baseFit = (root, i) => { const o = uniOf(root, i); return o ? root.userData.outfits.findIndex(q => o.as.includes(q.id)) : +i; };
const PLAIN = new WeakMap(), TINT = new Map(), partOf = o => { const m = /_o[0-9a-z]~([A-Za-z]\w*?)_\d+$/.exec((o.material && o.material.name) || ''); return m ? m[1] : ''; };
function tinted(m, c, plain) { const k = m.uuid + c + (plain ? 'p' : ''); let q = TINT.get(k); if (q) return q; q = m.clone(); q.name = m.name; q.onBeforeCompile = m.onBeforeCompile; q.customProgramCacheKey = m.customProgramCacheKey; if (q.emissive && m.emissive.equals(m.color)) q.emissive.set(c); q.color.set(c); if (plain && /~tie/.test(q.name)) { q.polygonOffset = true; q.polygonOffsetFactor = -1; q.polygonOffsetUnits = -200; }   // (the tie lies on the shirt made for the open coat)
  if (!plain && /trousers|skirt|pbelt|~belt|buckle/.test(q.name)) { q.polygonOffset = true; q.polygonOffsetFactor = -3; q.polygonOffsetUnits = /buckle/.test(q.name) ? -1800 : /belt/.test(q.name) ? -1200 : -600; }   // (the shirt tucked in does not peep out over the waist)
  TINT.set(k, q); if (WEAR.look) WEAR.look([q]); return q; }
// the small plate on the chest: two lines, in gold, black (the guards) or white (the hospital)
const TAGS = new Map(), PLATE = { gold: ['#d9b45a', '#5c4310', '#2a1a08'], dark: ['#15171a', '#e8c24a', '#f4efe2'], white: ['#ffffff', '#0f6b4f', '#16302a'] };
function tagMat([a, b] = ['HOTEL', 'STAFF'], look = 'gold') { const k = a + b + look; if (TAGS.has(k)) return TAGS.get(k); const [bg, edge, ink] = PLATE[look], c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, 256, 96); x.strokeStyle = edge; x.lineWidth = 6; x.strokeRect(5, 5, 246, 86); x.fillStyle = ink; x.textAlign = 'center'; x.font = `bold ${a.length > 7 ? 34 : 44}px sans-serif`; x.fillText(a, 128, 50, 232); x.font = 'bold 24px sans-serif'; x.fillText(b, 128, 78, 232);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.MeshStandardMaterial({ map: t, roughness: .6, metalness: 0, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0 }); m.name = 'uniform_tag'; TAGS.set(k, m); if (WEAR.look) WEAR.look([m]); return m; }
// the little gold plate lies on the cloth over the heart and moves with it: every corner is tied to the bones of the nearest point of the cloth
function tagOn(root, cloth, tag, pu, ps) {
  const g = cloth.geometry, P = g.attributes.position, N = g.attributes.normal, I = g.attributes.skinIndex, W = g.attributes.skinWeight, S = cloth.skeleton; if (!I || !N) return;
  const bi = re => S.bones.findIndex(b => re.test(b.name)), at = k => new THREE.Vector3().setFromMatrixPosition(S.boneInverses[k].clone().invert()).applyMatrix4(cloth.bindMatrix.clone().invert()), h = bi(/Hips$/), t = bi(/Head$/), l = bi(/LeftArm$/), r = bi(/RightArm$/); if (h < 0 || t < 0 || l < 0 || r < 0) return;
  const hip = at(h), head = at(t), u = .62 / hip.distanceTo(head), up = head.clone().sub(hip).normalize(), side = at(l).sub(at(r)); side.addScaledVector(up, -side.dot(up)).normalize(); const fw = side.clone().cross(up).normalize(), m = 1 / u;
  const spot = hip.clone().addScaledVector(up, pu * m).addScaledVector(side, ps * m), v = new THREE.Vector3(), find = p => { let b = -1, bd = 1e9; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).sub(p); const f = v.dot(fw) * u; if (f < .02) continue; const d = Math.hypot(v.dot(up), v.dot(side)) * u - f * .25; if (d < bd) { bd = d; b = i; } } return b; };
  const c = find(spot); if (c < 0) return; const n = new THREE.Vector3().fromBufferAttribute(N, c).normalize(), o = new THREE.Vector3().fromBufferAttribute(P, c).addScaledVector(n, .007 * m), x = side.clone().addScaledVector(n, -side.dot(n)).normalize(), y = n.clone().cross(x).normalize();
  const pos = [], nor = [], uv = [], si = [], sw = []; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.copy(o).addScaledVector(x, a * .034 * m).addScaledVector(y, b * .013 * m); pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); uv.push((a + 1) / 2, (b + 1) / 2); si.push(I.getX(c), I.getY(c), I.getZ(c), I.getW(c)); sw.push(W.getX(c), W.getY(c), W.getZ(c), W.getW(c)); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); q.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); q.setIndex([0, 1, 2, 0, 2, 3]); q.userData.worn = 1;
  const k = new THREE.SkinnedMesh(q, tag); k.name = 'unitag'; k.userData.worn = 1; k.position.copy(cloth.position); k.quaternion.copy(cloth.quaternion); k.scale.copy(cloth.scale); k.frustumCulled = false; k.receiveShadow = true; k.layers.mask = cloth.layers.mask; k.bindMode = cloth.bindMode; k.bind(S, cloth.bindMatrix); cloth.parent.add(k); k.updateMatrixWorld(true);
}
function uniformOff(root) { kitOff(root); coatOff(root); const gone = []; root.traverse(o => { if (o.name === 'unitag') gone.push(o); else if (o.isMesh && PLAIN.has(o)) { o.material = PLAIN.get(o); PLAIN.delete(o); } }); for (const o of gone) { if (!o.geometry.userData.keep) o.geometry.dispose(); o.removeFromParent(); } }
function uniformOn(root, i) { const U = UNI[uniOf(root, i).uni], s = outfitChar(baseFit(root, i)); let cloth = null; if (!U) return;
  if (U.kit) return kitOn(root, i, U);   // (the football kit, at the end of this file)
  root.traverse(o => { if (U.hide && o.name.startsWith('o' + s + '~') && U.hide.test(o.name)) o.visible = false; if (U.hide && o.name.startsWith('hair~') && !o.userData.hairOff) o.visible = true;   // (no beret: the hair shows)
    if (!o.isMesh || !(o.material && (o.material.name || '').includes('_o' + s + '~'))) return; const p = partOf(o), c = U.parts[p]; if (c !== undefined) { PLAIN.set(o, o.material); o.material = tinted(o.material.toneOf || o.material, c, U.coat); } if (!cloth && o.isSkinnedMesh && (U.tag.test ? U.tag.test(p) : U.tag === p)) cloth = o; });
  if (U.coat && cloth && coatOn(root, cloth, s, U)) return;
  if (cloth) try { tagOn(root, cloth, tagMat(U.word, U.plate), ...(U.atM && partOf(cloth) === 'jacket' ? U.atM : U.at)); } catch (e) { console.warn('name tag', e); } }
export function setOutfit(root, i) {
  uniformOff(root); if (uniOf(root, i)) { const b = baseFit(root, i); if (b >= 0 && outfitsIn(root).includes(outfitChar(b))) { const r = setOutfit(root, b); root.userData.wantFit = +i; root.userData.outfitChar = outfitChar(+i); root.userData.outfitAs = UNI[uniOf(root, i).uni].hide ? '-' : outfitChar(b); uniformOn(root, i); return r; } i = 0; } root.userData.outfitAs = null;
  const have = outfitsIn(root); let go = null; root.userData.wantFit = +i;
  if (+i >= 0 && lateFit(root, i) && !have.includes(outfitChar(+i)) && WEAR.load) {   // it is on its way: she keeps on what she wears until it comes
    const w = +i; go = addOutfit(root, w).then(ok => { if (ok && root.userData.wantFit === w) setOutfit(root, w); return ok; }).catch(e => { console.warn('clothes', e); return false; }); root.userData.fitJob = null; Object.defineProperty(root.userData, 'fitJob', { value: go, enumerable: false, configurable: true, writable: true });
    if (root.userData.outfitChar && root.userData.outfitChar !== '-') return go; } if (have && +i >= 0 && !have.includes(outfitChar(+i))) i = parseInt(have[0], 36);   // never undressed: clothes that are not in the file become the first ones that are
  const s = outfitChar(+i); root.userData.outfitChar = s;
  root.traverse(o => { const n = o.name; let m;
    if ((m = /^o([0-9a-z])~/.exec(n))) o.visible = m[1] === s;
    else if ((m = /^shoe([0-9a-z]*)~/.exec(n))) o.visible = m[1].includes(s);
    else if ((m = /^body~([0-9a-z]*)$/.exec(n))) o.visible = !m[1].includes(s);
    else if ((m = /^hair~([0-9a-z]*)~/.exec(n))) o.visible = !m[1].includes(s) && !o.userData.hairOff;   // (hairOff: a hairstyle from the salon is on instead, src/hair.js)
    if (o.isMesh && o.geometry && o.geometry.userData.fits) { const F = o.geometry.userData.fits; o.geometry = F[String(i)] || F.all; } });
  if (BUILDS[root.userData.build]) sizeMeshes(root);   // (these clothes in this person's size)
  return go || Promise.resolve(true);
}
// how many outfits a person's file has
export const outfitCount = meta => (meta && meta.outfits && meta.outfits.length) || 4;

// our people's body: per vertex, the outfits that cover it (bits in the second colour set, red = 0-7, green = 8-15, blue = 16-23). One
// geometry per outfit shares the body's points and keeps only the triangles that outfit leaves showing.
function bodyFits(mesh, n, only) {   // (only: a light street copy has just these outfits)
  const g = mesh.geometry, A = g.attributes.color_1, I = g.index; if (!A || !I) return false;
  const v = k => { const x = A.getX(k), y = A.getY(k), z = A.itemSize > 2 ? A.getZ(k) : 0; return A.normalized || x <= 1 ? Math.round(x * 255) | (Math.round(y * 255) << 8) | (Math.round(z * 255) << 16) : x | (y << 8) | (z << 16); };
  const h = new Uint32Array(A.count); for (let k = 0; k < A.count; k++) h[k] = v(k);
  g.deleteAttribute('color_1');
  if (!g.boundingSphere) g.computeBoundingSphere();
  const fits = { all: g }, ix = I.array;
  for (let o = 0; o < n; o++) { if (only && !only.includes(o)) continue; const bit = 1 << o, keep = [];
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

// what every cloth's paint needs in the game
function clothLook(ms, maxAniso) { for (const m of ms) {
  for (const k of ['map', 'normalMap']) if (m[k]) m[k].anisotropy = maxAniso;
  if (m.alphaTest > 0) { m.transparent = false; m.depthWrite = true; }
  m.emissive = m.map ? new THREE.Color(0xffffff) : m.color.clone(); m.emissiveMap = m.map || null; m.emissiveIntensity = 0; } }   // the game lifts dark bodies at night with a little emissive (plain cloth in its own colour)
// the shade painted into the folds of clothes: half as dark, or it looks like dirt under the chest
function softShade(g) { const c = g.attributes.color; if (!c || c.soft) return; c.soft = true; for (let i = 0; i < c.count; i++) c.setXYZ(i, .5 + c.getX(i) * .5, .5 + c.getY(i) * .5, .5 + c.getZ(i) * .5); }
// the character as it comes out of the file, ready for the street
export function prepChar(gltf, { maxAniso = 4, layer = 1, shadows = true } = {}) {
  const root = gltf.scene, meta = root.userData || {}, mats = [];
  root.traverse(o => { if (/mixamorig\d+:?/.test(o.name)) o.name = o.name.replace(/mixamorig\d+:?/, 'mixamorig'); });   // some Mixamo files say mixamorig9Hips: one name for every move
  try { root.userData.shoesFixed = meta.shoesFit ? 0 : fitShoes(root); } catch (e) { console.warn('shoes', e); }
  root.traverse(o => { if (o.isMesh && o.geometry && o.geometry.attributes.color_1) bodyFits(o, outfitCount(meta), meta.lite); });
  try { root.userData.jiggles = jiggleSetup(root); } catch (e) { console.warn('jiggle', e); }
  root.traverse(o => { if (!o.isMesh) return; o.frustumCulled = false; o.castShadow = shadows; o.receiveShadow = true; if (layer != null) o.layers.set(layer);
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    const nw = ms.filter(m => !mats.includes(m)); mats.push(...nw); clothLook(nw, maxAniso); });
  root.traverse(o => { if (o.isMesh && /_o\w~/.test(o.name + '|' + (o.material.name || '') + '|' + (o.parent ? o.parent.name : ''))) softShade(o.geometry); });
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
      .replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * vec3( 1., .8, .66 ) * pow( 1. - saturate( dot( normalize( normal ), normalize( vViewPosition ) ) ), 3. ) * .35;\n#ifdef USE_COLOR\noutgoingLight *= smoothstep( .05, .95, vColor.r );\n#endif\n#include <opaque_fragment>');   // (the inside of a mouth is painted dark: no shine in there either)
  };
  m.customProgramCacheKey = () => 'skinLook3'; m.needsUpdate = true;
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
// women's trousers: the cloth between the legs faces the ground, gets no light and showed as a black patch. Its light is taken from the front (or back) instead
export function softSeat(root) {
  const seen = new Set();
  root.traverse(o => {
    if (!o.isMesh || !o.material || !/~(joggers|jeans|leggings|jumpsuit)/.test(o.material.name || '')) return;
    const g = o.geometry, p = g.attributes.position, n = g.attributes.normal; if (!n || seen.has(n)) return; seen.add(n);
    const e = o.matrix.elements, z0 = e[14], v = [];
    let top = -9; for (let i = 0; i < p.count; i++) { const y = p.getY(i) * e[5] + e[13], x = Math.abs(p.getX(i) * e[0] + e[12]); if (x < .012 && n.getY(i) < -.8) v.push(y); top = Math.max(top, y); }
    if (!v.length) return; v.sort((a, b) => a - b); const c = v[v.length >> 1];   // how high the crotch is
    for (let i = 0; i < p.count; i++) {
      const ny = n.getY(i); if (ny > -.05) continue;
      const x = Math.abs(p.getX(i) * e[0] + e[12]), y = p.getY(i) * e[5] + e[13]; if (x > .15 || Math.abs(y - c) > .16) continue;
      const w = (1 - x / .15) ** .5 * Math.min(1, (.16 - Math.abs(y - c)) / .06), nx = n.getX(i); let nz = n.getZ(i);
      if (Math.abs(nz) < .5) nz += (p.getZ(i) * e[10] + z0 > -.01 ? 1 : -1) * .7 * w;
      const Y = ny * (1 - .92 * w), l = Math.hypot(nx, Y, nz) || 1; n.setXYZ(i, nx / l, Y / l, nz / l);
    }
    n.needsUpdate = true;
  });
}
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

// a man's size: one file, every size made here from it, with all his clothes on. Works like shapeBody above, but each part follows
// the bones that move it: limbs grow round their own bone, the trunk by height, the lower face a little. Metres on his own rest pose.
// arm/leg: how much thicker at [top, middle, joint, lower middle, end]; trunk rows: [height, wider, front, back]; out: arms and legs stand further apart
export const BUILDS = {
  // (as he comes, his back curves in at the waist and the stomach caved in under the chest: normal fills it, so the front comes down almost straight)
  neutral: { arm: [0, 0, 0, 0, 0], leg: [0, 0, 0, 0, 0], neck: 0, face: 0, chin: 0, out: [.004, 0],
    trunk: [[.95, 0, 0, 0], [1.04, .004, .014, 0], [1.12, .012, .028, 0], [1.2, .018, .050, .004], [1.28, .016, .050, .006], [1.37, .004, .014, .002], [1.45, 0, -.014, 0], [1.58, 0, 0, 0]] },
  slim: { arm: [-.012, -.013, -.006, -.008, -.002], leg: [-.016, -.018, -.007, -.010, -.002], neck: -.007, face: -.004, chin: 0, out: [-.012, 0],
    trunk: [[.95, -.014, -.008, -.012], [1.04, -.010, .004, -.010], [1.12, -.001, .020, -.008], [1.2, .004, .044, -.003], [1.28, .001, .042, -.002], [1.37, -.012, .000, -.008], [1.45, -.016, -.022, -.010], [1.58, -.006, -.004, -.004]] },
  muscular: { arm: [.020, .021, .006, .013, .002], leg: [.016, .022, .005, .014, .002], neck: .012, face: .001, chin: 0, out: [.020, .008],
    trunk: [[.95, .006, .004, .014], [1.04, .006, .014, .006], [1.12, .012, .028, .004], [1.2, .020, .054, .008], [1.28, .024, .056, .012], [1.37, .027, .028, .016], [1.46, .030, .014, .018], [1.58, .014, .008, .016]], pec: .007 },
  big: { arm: [.020, .022, .014, .014, .004], leg: [.026, .028, .013, .016, .004], neck: .015, face: .006, chin: .004, out: [.030, .014],
    trunk: [[.92, .026, .024, .024], [1.02, .038, .046, .020], [1.12, .050, .058, .018], [1.23, .056, .078, .018], [1.34, .042, .050, .020], [1.46, .028, .026, .020], [1.58, .010, .008, .012]] },
  fat: { arm: [.016, .030, .024, .018, .005], leg: [.044, .044, .022, .020, .006], neck: .020, face: .014, chin: .014, out: [.040, .022],
    trunk: [[.88, .034, .034, .036], [.97, .058, .092, .038], [1.06, .078, .128, .034], [1.15, .092, .158, .032], [1.25, .096, .188, .032], [1.35, .066, .126, .032], [1.47, .030, .046, .028], [1.58, .008, .008, .014]] },
  // Kola (his Normal is the body as it was made; heights are on the first man's scale, see `hy` below)
  k_slim: { arm: [-.008, -.009, -.005, -.006, -.002], leg: [-.013, -.014, -.006, -.008, -.002], neck: -.005, face: -.003, chin: 0, out: [-.008, 0],
    trunk: [[.95, -.012, -.010, -.010], [1.08, -.012, -.010, -.009], [1.2, -.011, -.006, -.008], [1.34, -.014, -.010, -.009], [1.46, -.013, -.009, -.008], [1.58, -.005, -.003, -.004]] },
  k_muscular: { arm: [.020, .021, .006, .013, .002], leg: [.016, .022, .005, .014, .002], neck: .012, face: .001, chin: 0, out: [.026, .008],
    trunk: [[.95, .006, .004, .012], [1.08, .003, .004, .005], [1.2, .006, .010, .006], [1.34, .026, .020, .014], [1.46, .030, .026, .016], [1.58, .014, .008, .014]], pec: .008 },
  k_big: { arm: [.020, .022, .014, .014, .004], leg: [.026, .028, .013, .016, .004], neck: .015, face: .006, chin: .004, out: [.040, .014],
    trunk: [[.92, .026, .022, .022], [1.02, .038, .042, .020], [1.12, .048, .062, .018], [1.23, .052, .078, .018], [1.34, .042, .052, .020], [1.46, .028, .026, .020], [1.58, .010, .008, .012]] },
  k_fat: { arm: [.016, .030, .024, .018, .005], leg: [.044, .044, .022, .020, .006], neck: .020, face: .012, chin: .012, out: [.058, .022],
    trunk: [[.88, .034, .034, .034], [.97, .058, .088, .036], [1.06, .076, .130, .034], [1.15, .088, .162, .032], [1.25, .090, .176, .032], [1.35, .066, .122, .032], [1.47, .030, .046, .028], [1.58, .008, .008, .014]] },
  // the women (heights are theirs: hips .92, neck 1.41). bust and seat: how much fuller in front and behind
  w_slim: { f: 1, arm: [-.006, -.007, -.003, -.004, -.001], leg: [-.012, -.013, -.005, -.006, -.001], neck: -.003, face: -.002, chin: 0, out: [-.006, -.002], bust: -.008, seat: -.010,
    trunk: [[.80, -.012, -.004, -.008], [.90, -.012, -.005, -.010], [1.0, -.010, -.008, -.004], [1.08, -.008, -.008, -.003], [1.2, -.006, -.004, -.003], [1.35, -.005, -.002, -.002]] },
  w_curvy: { f: 1, arm: [.002, .003, .002, .002, 0], leg: [.016, .014, .005, .006, .001], neck: 0, face: .001, chin: 0, out: [.008, .004], bust: .016, seat: .006,
    trunk: [[.80, .022, .002, .003], [.88, .026, .003, .003], [.98, .008, .002, .002], [1.06, -.004, -.003, 0], [1.2, .002, 0, 0], [1.35, 0, 0, 0]] },
  w_thick: { f: 1, arm: [.008, .011, .007, .006, .001], leg: [.032, .030, .012, .013, .002], neck: .003, face: .004, chin: .001, out: [.020, .010], bust: .024, seat: .008,
    trunk: [[.80, .042, .012, .008], [.88, .046, .016, .008], [.98, .028, .018, .010], [1.06, .012, .014, .006], [1.2, .012, .006, .008], [1.35, .005, .002, .004]] },
  w_big: { f: 1, arm: [.018, .028, .018, .014, .003], leg: [.044, .044, .020, .019, .004], neck: .012, face: .010, chin: .008, out: [.040, .018], bust: .024, seat: .004,
    trunk: [[.78, .050, .040, .018], [.87, .064, .064, .018], [.97, .062, .082, .026], [1.06, .056, .076, .024], [1.16, .044, .046, .024], [1.27, .028, .016, .020], [1.36, .010, .004, .010]] },
};
const LIMBS = [['LeftArm', 'LeftForeArm', 'LeftHand', 'arm'], ['RightArm', 'RightForeArm', 'RightHand', 'arm'], ['LeftUpLeg', 'LeftLeg', 'LeftFoot', 'leg'], ['RightUpLeg', 'RightLeg', 'RightFoot', 'leg']];
const TRIM = /~(placket|btn|n1|hemline|rib|lapels|tie|flapL|cordL|pouch|collar|pocket|belt|buckle|star|tagp|zip|efcc_\w+)$/;   // small pieces that lie on a cloth
for (const k of ['fat', 'k_slim', 'k_muscular', 'k_big', 'k_fat']) BUILDS[k].trunk.round = 1;   // one round curve through the rows (the steps below left a fold across a big belly)
BUILDS.big.soft = BUILDS.fat.soft = 1;   // (the front of the trunk bends as one curve: see softBelly)
const _slope = (T, i, c) => i <= 0 || i >= T.length - 1 ? 0 : (T[i + 1][c] - T[i - 1][c]) / (T[i + 1][0] - T[i - 1][0]);
const _lerpRow = (T, y, c) => { if (y <= T[0][0]) return T[0][c];
  if (T.round) { for (let i = 1; i < T.length; i++) if (y <= T[i][0]) { const h = T[i][0] - T[i - 1][0], t = (y - T[i - 1][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * T[i - 1][c] + (t3 - 2 * t2 + t) * h * _slope(T, i - 1, c) + (3 * t2 - 2 * t3) * T[i][c] + (t3 - t2) * h * _slope(T, i, c); } return T[T.length - 1][c]; }
  for (let i = 1; i < T.length; i++) if (y <= T[i][0]) return T[i - 1][c] + (T[i][c] - T[i - 1][c]) * _sm(T[i - 1][0], T[i][0], y); return T[T.length - 1][c]; };
// standing and walking, the hips and the chest lean back (about 19 and 13 degrees) and Spine1 between them leans forward 19: on a flat stomach that is not
// seen, but a big belly folds there. For the big sizes the front of the trunk goes slowly from the hips over Spine to Spine2, past Spine1 (skin and cloth alike, so nothing pokes through)
function softBelly(o, g, F, b, sc, tx, ty, tz, zc, hy) {
  const SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, n = SI.count, bones = o.skeleton.bones.map(q => bname(q.name)), ch = ['Hips', 'Spine', 'Spine1', 'Spine2'].map(k => bones.indexOf(k)); if (ch.includes(-1)) return;
  const I = new Uint16Array(n * 4), W = new Float32Array(n * 4); let any = 0;
  for (let i = 0; i < n; i++) { let t = 0; const w = [0, 0, 0, 0], L = [];
    for (let k = 0; k < 4; k++) { const j = SI.getComponent(i, k), q = SW.getComponent(i, k), c = ch.indexOf(j); I[i * 4 + k] = j; W[i * 4 + k] = q; if (q <= 0) continue; if (c >= 0) { t += q; w[c] += q; } else L.push([j, q]); }
    if (t < .05) continue; const y = b[i * 3 + 1] * sc + ty, z = b[i * 3 + 2] * sc + tz, Y = hy(y), f = _sm(-.05, .07, z - zc(y)) * _sm(.96, 1.04, Y) * (1 - _sm(1.42, 1.52, Y)); if (f < .01) continue;
    const h = 1 - Math.min(1, Math.max(0, (Y - .98) / .34)), c = _sm(1.2, 1.5, Y), a = [h, (1 - h) * (1 - c), 0, (1 - h) * c]; for (let k = 0; k < 4; k++) L.push([ch[k], w[k] * (1 - f) + a[k] * t * f]);
    L.sort((p, q) => q[1] - p[1]); const sum = L.slice(0, 4).reduce((a, q) => a + q[1], 0); for (let k = 0; k < 4; k++) { I[i * 4 + k] = L[k][0]; W[i * 4 + k] = L[k][1] / sum; } any = 1; }
  if (!any) return; const A = new THREE.BufferAttribute(I, 4), Z = new THREE.BufferAttribute(W, 4); for (const q of F ? [g, ...Object.values(F)] : [g]) { q.setAttribute('skinIndex', A); q.setAttribute('skinWeight', Z); }
}
// moves one mesh (his body, a cloth or a beard) to the size; J: his joints at rest, {name: [x, y, z]}
export function shapeManMesh(o, J, kind, mat) {
  const F = o.geometry && o.geometry.userData.fits, g = F ? F.all : o.geometry, B = BUILDS[kind], P = g && g.attributes.position, N = g && g.attributes.normal, SI = g && g.attributes.skinIndex, SW = g && g.attributes.skinWeight;
  if (!P || !SI || !SW || !o.skeleton) return false;
  if (!g.userData.manBase) {
    // (done at load for every size, normal too: swapping the packed positions after he has been drawn once breaks him up on the start screen)
    const n = P.count, b = new Float32Array(n * 3), nb = N ? new Float32Array(n * 3) : null;
    for (let i = 0; i < n; i++) { b[i * 3] = P.getX(i); b[i * 3 + 1] = P.getY(i); b[i * 3 + 2] = P.getZ(i); if (nb) { nb[i * 3] = N.getX(i); nb[i * 3 + 1] = N.getY(i); nb[i * 3 + 2] = N.getZ(i); } }
    g.userData.manBase = { b, nb }; g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(b), 3)); if (nb) g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(nb), 3)); if (F) for (const k in F) { F[k].setAttribute('position', g.attributes.position); if (nb) F[k].setAttribute('normal', g.attributes.normal); }   // (his skin has one cut per outfit: all of them must point at the new body)
  }
  const { b, nb } = g.userData.manBase, Q = g.attributes.position, M = g.attributes.normal, n = Q.count;
  if (!B) { Q.array.set(b); Q.needsUpdate = true; if (nb) { M.array.set(nb); M.needsUpdate = true; } g.computeBoundingSphere(); if (F) for (const k in F) F[k].boundingSphere = g.boundingSphere; return true; }
  const part = o.skeleton.bones.map(q => { const s = bname(q.name); for (let l = 0; l < 4; l++) { if (s === LIMBS[l][0]) return l * 2; if (s === LIMBS[l][1]) return l * 2 + 1; } return /^(Hips|Spine\d?|LeftShoulder|RightShoulder)$/.test(s) ? 8 : s === 'Neck' ? 9 : s === 'Head' ? 10 : 11; });
  const seg = []; for (const [a, c, e, k] of LIMBS) for (const [u, w, lo] of [[a, c, 0], [c, e, 1]]) { const A = J[u], C = J[w], d = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], L = Math.hypot(...d); seg.push({ A, d: d.map(x => x / L), L, T: B[k], lo, rho: k === 'arm' ? (lo ? .04 : .055) : (lo ? .055 : .085) }); }
  const hip = J.Hips[1], hy = B.f ? y => y : y => y < hip ? y * 1.09 / hip : 1.09 + (y - hip) * .563 / (J.Neck[1] - hip);   // (the rows are heights on the first man: a shorter man's own heights are read on that scale)
  const zc = y => y < J.Spine1[1] ? J.Hips[2] + (J.Spine1[2] - J.Hips[2]) * _sm(J.Hips[1], J.Spine1[1], y) : J.Spine1[2] + (.0 - J.Spine1[2]) * _sm(J.Spine1[1], J.Neck[1], y);
  const lift = TRIM.test(o.name) || (o.parent && TRIM.test(o.parent.name)) ? Math.max(0, _lerpRow(B.trunk, 1.2, 2)) * .055 : 0, vest = /singlet/.test(o.name + (o.parent ? o.parent.name : '')) ? { slim: .007, muscular: -.0065, big: -.0075, fat: -.0065 }[kind] || 0 : 0, belt = !B.f && /jeans/.test(o.name + (o.parent ? o.parent.name : '')) ? Math.max(0, _lerpRow(B.trunk, 1.2, 2)) * .12 : 0;   // on a round belly they sit a little further out, or the cloth swallows them
  const w = new Float64Array(12), r = [0, 0, 0], cl = (v, m) => Math.max(-1, Math.min(1, v / m));
  const move = (x, y, z) => { let dx = 0, dy = 0, dz = 0;
    for (let k = 0; k < 8; k++) { if (w[k] < .004) continue; const S = seg[k], px = x - S.A[0], py = y - S.A[1], pz = z - S.A[2], t0 = px * S.d[0] + py * S.d[1] + pz * S.d[2], t = Math.min(1, Math.max(0, t0 / S.L));
      const qx = px - S.d[0] * t0, qy = py - S.d[1] * t0, qz = pz - S.d[2] * t0, R = Math.hypot(qx, qy, qz) + 1e-9, i = S.lo * 2, a = t < .5 ? S.T[i] + (S.T[i + 1] - S.T[i]) * _sm(0, .45, t) : S.T[i + 1] + (S.T[i + 2] - S.T[i + 1]) * _sm(.5, 1, t);
      const f = w[k] * a * Math.min(1, R / S.rho) / R; dx += qx * f; dy += qy * f; dz += qz * f; }
    if (w[8] > .004) { const T = B.trunk, Y = hy(y), u = cl(x, B.f ? .1 : .115), v = z - zc(y), fr = _sm(-.05, .055, v), side = Math.max(0, 1 - (x / .24) ** 2);
      dx += w[8] * _lerpRow(T, Y, 1) * u; dz += w[8] * (fr * _lerpRow(T, Y, 2) * side - (1 - _sm(-.09, .03, v)) * _lerpRow(T, Y, 3) * Math.sqrt(side));
      if (vest) { dz += w[8] * vest * fr * _sm(1.3, 1.42, Y) * (vest < 0 ? 1 - .75 * _sm(1.44, 1.5, Y) : 1); }   // (the vest's neckline stays just on the chest when he bends: not under it, not standing off it)
      if (belt) { const R = Math.hypot(x, v) + 1e-9, q = w[8] * belt * _sm(1.08, 1.13, Y); dx -= q * x / R; dz -= q * v / R; }   // (the top of the jeans stays under the vest)
      if (lift) { const R = Math.hypot(x, v) + 1e-9; dx += w[8] * lift * x / R; dz += w[8] * lift * v / R; }
      if (B.pec) dz += w[8] * B.pec * fr * Math.exp(-(((Y - 1.45) / .06) ** 2) - ((Math.abs(x) - .085) / .06) ** 2); }
    if (B.f) { const a = 1 - Math.min(1, w[0] + w[1] + w[2] + w[3] + w[9] + w[10] + w[11]), ax = Math.abs(x);
      if (a > .004) { dz += a * B.bust * Math.exp(-(((y - J.Spine2[1] + .02) / .072) ** 2) - ((ax - .087) / .072) ** 2) * _sm(.025, .09, z);
        dz -= a * B.seat * Math.exp(-(((y - J.Hips[1] + .043) / .097) ** 2) - ((ax - .072) / .082) ** 2) * _sm(J.Hips[2] - .02, J.Hips[2] - .09, z); } }
    if (w[9] > .004) { const v = z - J.Neck[2], R = Math.hypot(x, v) + 1e-9, f = w[9] * B.neck * Math.min(1, R / .05) / R; dx += x * f; dz += v * f; }
    if (w[10] > .004) { const h = y - J.Head[1], lowf = (1 - _sm(.055, .1, h)) * _sm(-.1, 0, h), nk = 1 - _sm(-.02, .03, h), v = z - J.Head[2];
      dx += w[10] * (B.face * lowf * cl(x, .055) + B.neck * nk * .6 * cl(x, .05)); dy -= w[10] * B.chin * (1 - _sm(.0, .035, h)) * _sm(.02, .07, v) * .6; dz += w[10] * B.chin * (1 - _sm(-.01, .03, h)) * _sm(.0, .06, v) * .5; }
    r[0] = x + dx; r[1] = y + dy; r[2] = z + dz; };
  if (!mat) o.updateMatrix(); const e = (mat || o.matrix).elements, sc = Math.hypot(e[0], e[1], e[2]), tx = e[12], ty = e[13], tz = e[14], eps = .003;   // (packed files: the mesh carries one scale and a shift)
  for (let i = 0; i < n; i++) {
    w.fill(0); for (let k = 0; k < 4; k++) w[part[SI.getComponent(i, k)]] += SW.getComponent(i, k);
    const x = b[i * 3] * sc + tx, y = b[i * 3 + 1] * sc + ty, z = b[i * 3 + 2] * sc + tz;
    const wt = _sm(J.Hips[1] - .06, J.Hips[1] + .03, y); if (wt) for (let k = 4; k < 8; k++) { w[8] += w[k] * wt; w[k] *= 1 - wt; }   // (at the belt, trousers and shirt move as one)
    const wc = (B.f ? (1 - _sm(.1, .15, Math.abs(x))) * _sm(1.1, 1.17, y) : (1 - _sm(.14, .2, Math.abs(x))) * _sm(1.25, 1.33, hy(y))) * (1 - _sm(J.Neck[1] - .05, J.Neck[1], y)); if (wc) { for (const k of [0, 2, 9]) { w[8] += w[k] * wc; w[k] *= 1 - wc; } }   // (and on the chest, skin and vest)
    move(x, y, z); const X = r[0], Y = r[1], Z = r[2]; Q.array[i * 3] = (X - tx) / sc; Q.array[i * 3 + 1] = (Y - ty) / sc; Q.array[i * 3 + 2] = (Z - tz) / sc;
    if (nb) { const a = nb[i * 3], c = nb[i * 3 + 1], d = nb[i * 3 + 2]; let ux, uy, uz; if (Math.abs(a) < .8) { ux = 0; uy = d; uz = -c; } else { ux = -d; uy = 0; uz = a; } const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul; const vx = c * uz - d * uy, vy = d * ux - a * uz, vz = a * uy - c * ux;
      move(x + ux * eps, y + uy * eps, z + uz * eps); const p0 = r[0] - X, p1 = r[1] - Y, p2 = r[2] - Z; move(x + vx * eps, y + vy * eps, z + vz * eps); const q0 = r[0] - X, q1 = r[1] - Y, q2 = r[2] - Z;
      const n0 = p1 * q2 - p2 * q1, n1 = p2 * q0 - p0 * q2, n2 = p0 * q1 - p1 * q0, l = Math.hypot(n0, n1, n2) || 1; M.array[i * 3] = n0 / l; M.array[i * 3 + 1] = n1 / l; M.array[i * 3 + 2] = n2 / l; } }
  if (B.soft && !mat) softBelly(o, g, F, b, sc, tx, ty, tz, zc, hy);
  Q.needsUpdate = true; if (nb) M.needsUpdate = true; g.computeBoundingSphere(); if (F) for (const k in F) F[k].boundingSphere = g.boundingSphere; return true;
}
// Everybody of one kind shares one set of meshes (the street people, other players, you): those are never touched. A size gets meshes of its
// own, made once from the shared ones the first time somebody wears that cloth in that size, and used again by the next one of that size.
export function sizeReady(tpl, D) {   // at load, on the resting body: where the joints are, and how the arms and legs stand apart. (clones carry it along)
  const J = {}; for (const [k, v] of D.wp) J[k] = [v.x, v.y, v.z]; if (!J.LeftArm || !J.LeftLeg || !J.Spine1 || !J.Spine2 || !J.Neck || !J.Head) return false;
  const S = {}; tpl.updateMatrixWorld(true); tpl.traverse(b => { const k = b.isBone && bname(b.name); if (/^(Left|Right)(Arm|UpLeg)$/.test(k || '') && !S[k]) { const q = b.parent.getWorldQuaternion(new THREE.Quaternion()).invert(), s = b.parent.getWorldScale(new THREE.Vector3()).x, v = new THREE.Vector3(k[0] === 'L' ? 1 : -1, 0, 0).applyQuaternion(q).divideScalar(s); S[k] = [b.position.toArray(), v.toArray()]; } });
  tpl.userData.manJ = J; tpl.userData.manS = S; return true;
}
const SIZED = new WeakMap();   // shared mesh -> { size: its own mesh }
function sizedGeo(o, base, J, kind) {
  let M = SIZED.get(base); if (!M) SIZED.set(base, M = {}); if (M[kind]) return M[kind];
  const shell = g => { const n = new THREE.BufferGeometry(); n.setIndex(g.index); for (const k in g.attributes) n.setAttribute(k, g.attributes[k]); for (const r of g.groups) n.addGroup(r.start, r.count, r.materialIndex); n.morphAttributes = g.morphAttributes; n.morphTargetsRelative = g.morphTargetsRelative; return n; };   // the blink and the smile go along
  const F = base.userData.fits, n = shell(base); let N = null; if (F) { N = { all: n }; for (const k in F) if (k !== 'all') N[k] = shell(F[k]); for (const k in N) N[k].userData.fits = N; }
  for (const g of N ? Object.values(N) : [n]) g.userData.sizeOf = base;
  const was = o.geometry; o.geometry = n; const ok = shapeManMesh(o, J, kind); o.geometry = was; delete n.userData.manBase;
  return M[kind] = ok ? n : base;
}
// (worn: a gown, a suit, shoes, jewels and the skin under them are cut on the body in its size already: shaping them again pinches them, and the body stayed like that when they came off)
function sizeMeshes(root) { const J = root.userData.manJ, B = BUILDS[root.userData.build]; if (!J) return;
  root.traverse(o => { if (!o.isSkinnedMesh || o.userData.beardx || o.userData.hairx || o.userData.jewel || o.userData.worn || o.geometry.userData.worn) return; const nm = o.name + '|' + (o.parent ? o.parent.name : ''); if (/eyes/.test(nm)) return;
    if (/(^|\|)(o[0-9a-z]~|shoe)/.test(nm)) { let on = true; for (let p = o; p && p !== root; p = p.parent) if (!p.visible) on = false; if (!on && B) return; }   // clothes that are not on wait until they are
    const g = o.geometry.userData.shoeOf || o.geometry, F = g.userData.fits, base = g.userData.sizeOf || (F ? F.all : g), want = B ? sizedGeo(o, base, J, root.userData.build) : base;
    if (F) { const k = Object.keys(F).find(k => F[k] === g) || 'all', W = want.userData.fits; o.geometry = (W && W[k]) || want; } else o.geometry = want; });
}
// one person (a copy) in a size; anything that is not in BUILDS is the body as it was made
export function setSize(root, kind) { if (!root.userData.manJ) return false; manStance(root, kind); kitOff(root); coatOff(root); sizeMeshes(root); kitAgain(root); return true; }
export function manStance(root, kind) { const S = root.userData.manS, B = BUILDS[kind]; root.userData.build = B ? kind : null; if (!S) return;
  root.traverse(b => { const k = b.isBone && bname(b.name), s = k && S[k]; if (!s) return; const d = B ? B.out[/Arm/.test(k) ? 0 : 1] : 0; b.position.set(s[0][0] + s[1][0] * d, s[0][1] + s[1][1] * d, s[0][2] + s[1][2] * d); }); }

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

/* ================= the football kit (src/footballjob.js): shirt, shorts and socks for men and women, the player's own name on the back =================
   Nothing new to download. Men: the football shirt and shorts they have. Women: the T-shirt, and the joggers cut off above the knee. The
   socks are the legs themselves, a little thicker. All of it is cut once for a body and a size, then shared by everybody in that kit. */
UNI.football = { kit: { shirt: 0xf4f6f4, trim: 0x0b7a43, shorts: 0x0b7a43, socks: 0xf4f6f4, name: '#0b5f34' }, parts: { jersey: 'shirt', tee: 'shirt', rib: 'trim', hemline: 'trim', shorts: 'shorts', joggers: 'shorts' } };
const KITCUT = new WeakMap(), KITGEO = new WeakMap(), KITMAT = new Map(), NAMEGEO = new WeakMap();   // KITCUT: mesh -> the geometry it had before
function kitOff(root) { root.traverse(o => { if (o.isMesh && KITCUT.has(o)) { o.geometry = KITCUT.get(o); KITCUT.delete(o); } }); }
function sockMat(c) { let m = KITMAT.get(c); if (!m) { KITMAT.set(c, m = new THREE.MeshStandardMaterial({ color: c, roughness: .95, metalness: 0 })); m.name = 'kit_sock'; if (WEAR.look) WEAR.look([m]); } return m; }
// how high every point of a mesh is above the hips (metres, minus: below), on the body at rest, and where the joints are
function kitFrame(o) { const S = o.skeleton, bi = re => S.bones.findIndex(b => re.test(b.name)), inv = o.bindMatrix.clone().invert(), at = k => new THREE.Vector3().setFromMatrixPosition(S.boneInverses[k].clone().invert()).applyMatrix4(inv);
  const B = { h: bi(/Hips$/), t: bi(/Head$/), al: bi(/LeftArm$/), ar: bi(/RightArm$/), ul: bi(/LeftUpLeg$/), ur: bi(/RightUpLeg$/), k: bi(/LeftLeg$/), a: bi(/LeftFoot$/) }; for (const q in B) if (B[q] < 0) return null;
  const hip = at(B.h), head = at(B.t), u = .62 / hip.distanceTo(head), up = head.clone().sub(hip).normalize(), side = at(B.al).sub(at(B.ar)); side.addScaledVector(up, -side.dot(up)).normalize(); const fw = side.clone().cross(up).normalize(), y = p => p.clone().sub(hip).dot(up) * u;
  return { B, hip, u, up, side, fw, knee: y(at(B.k)), ankle: y(at(B.a)), neck: y(head), legs: [at(B.ul), at(B.ur)], feet: [at(B.a)], at }; }
const kitShare = g => { const n = new THREE.BufferGeometry(); for (const k in g.attributes) n.setAttribute(k, g.attributes[k]); n.morphAttributes = g.morphAttributes; n.morphTargetsRelative = g.morphTargetsRelative; n.boundingSphere = g.boundingSphere; n.boundingBox = g.boundingBox; return n; };
const kitIndex = (g, L) => g.setIndex(g.attributes.position.count < 65536 ? L : new THREE.BufferAttribute(Uint32Array.from(L), 1));
function kitOnce(g, k, make) { let M = KITGEO.get(g); if (!M) KITGEO.set(g, M = {}); if (M[k] === undefined) { try { M[k] = make() || null; } catch (e) { console.warn('football kit', e); M[k] = null; } } return M[k]; }
const SHORTS = .115, SOCK = .07;   // the shorts end this far above the knee, the socks this far below it
function shortsOf(o) { const g = o.geometry, F = kitFrame(o), P = g.attributes.position, X = g.index; if (!F || !X) return null; const cut = F.knee + SHORTS, v = new THREE.Vector3(), n = P.count, h = new Float32Array(n); for (let i = 0; i < n; i++) h[i] = v.fromBufferAttribute(P, i).sub(F.hip).dot(F.up) * F.u;
  const L = [], low = new Set(); for (let t = 0; t < X.count; t += 3) { const a = X.getX(t), b = X.getX(t + 1), c = X.getX(t + 2); if (h[a] < cut && h[b] < cut && h[c] < cut) continue; L.push(a, b, c); for (const q of [a, b, c]) if (h[q] < cut) low.add(q); }
  const q = kitShare(g), np = new Float32Array(n * 3), I = g.attributes.skinIndex, W = g.attributes.skinWeight, ni = new Uint16Array(n * 4), nw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i); const s = v.clone().sub(F.hip).dot(F.side) > 0 ? 0 : 1, c = F.legs[s], on = low.has(i); if (on) v.addScaledVector(F.up, (cut - h[i]) / F.u);
    const fl = Math.max(0, 1 - ((on ? cut : h[i]) - cut) / .14) * .09; if (fl && h[i] < F.knee + .3) { const d = v.clone().sub(c); d.addScaledVector(F.up, -d.dot(F.up)); v.addScaledVector(d, fl); }   // a little room at the hem
    np[i * 3] = v.x; np[i * 3 + 1] = v.y; np[i * 3 + 2] = v.z; for (let k = 0; k < 4; k++) { ni[i * 4 + k] = on ? (k ? 0 : F.B[s ? 'ur' : 'ul']) : I.getComponent(i, k); nw[i * 4 + k] = on ? (k ? 0 : 1) : W.getComponent(i, k); } }
  q.setAttribute('position', new THREE.BufferAttribute(np, 3)); q.setAttribute('skinIndex', new THREE.BufferAttribute(ni, 4)); q.setAttribute('skinWeight', new THREE.BufferAttribute(nw, 4)); q.morphAttributes = {}; kitIndex(q, L); q.userData.shoeOf = g; return q; }
const heights = (o, F) => { const P = o.geometry.attributes.position, v = new THREE.Vector3(), h = new Float32Array(P.count); for (let i = 0; i < P.count; i++) h[i] = v.fromBufferAttribute(P, i).sub(F.hip).dot(F.up) * F.u; return h; };
// the legs that the joggers covered, from under the shorts to the shoes
function legsOf(o) { const g = o.geometry, F = kitFrame(o), all = g.userData.fits && g.userData.fits.all; if (!F || !all || !all.index || !g.index) return null; const h = heights(o, F), top = F.knee + SHORTS + .04, lo = F.ankle + .005, X = all.index, has = new Set(), key = (a, b, c) => a + ',' + b + ',' + c, L = Array.from(g.index.array);
  for (let t = 0; t < L.length; t += 3) has.add(key(L[t], L[t + 1], L[t + 2])); for (let t = 0; t < X.count; t += 3) { const a = X.getX(t), b = X.getX(t + 1), c = X.getX(t + 2), hi = Math.max(h[a], h[b], h[c]); if (hi < lo || hi > top || has.has(key(a, b, c))) continue; L.push(a, b, c); }
  const q = kitShare(g); kitIndex(q, L); q.userData.shoeOf = g; return q; }
function socksOf(o) { const g = o.geometry, F = kitFrame(o), all = (g.userData.fits && g.userData.fits.all) || g; if (!F || !all.index) return null; const P = g.attributes.position, N = g.attributes.normal, I = g.attributes.skinIndex, W = g.attributes.skinWeight, h = heights(o, F), top = F.knee - SOCK, lo = F.ankle - .005, X = all.index, map = new Map(), L = [], pos = [], nor = [], si = [], sw = [], v = new THREE.Vector3(), n = new THREE.Vector3();
  const put = i => { let k = map.get(i); if (k !== undefined) return k; map.set(i, k = map.size); v.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i).normalize(); if (h[i] > top) v.addScaledVector(F.up, (top - h[i]) / F.u); v.addScaledVector(n, (.004 + .003 * Math.max(0, 1 - (top - Math.min(h[i], top)) / .03)) / F.u); pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); for (let q = 0; q < 4; q++) { si.push(I.getComponent(i, q)); sw.push(W.getComponent(i, q)); } return k; };
  for (let t = 0; t < X.count; t += 3) { const a = X.getX(t), b = X.getX(t + 1), c = X.getX(t + 2); if (Math.min(h[a], h[b], h[c]) > top || Math.max(h[a], h[b], h[c]) < lo) continue; L.push(put(a), put(b), put(c)); } if (!L.length) return null;
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); q.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); q.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); q.setIndex(L); q.userData.worn = 1; return q; }
// the cloth of the upper back again, a few millimetres out, with a picture of the name laid flat on it
function backOf(o) { const g = o.geometry, F = kitFrame(o), P = g.attributes.position, N = g.attributes.normal, I = g.attributes.skinIndex, W = g.attributes.skinWeight, X = g.index; if (!F || !X || !N) return null; const v = new THREE.Vector3(), n = new THREE.Vector3(), shoulder = F.at(F.B.al).sub(F.hip).dot(F.up) * F.u, half = .165, y1 = shoulder - .005, y0 = y1 - .1, q = [];
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).sub(F.hip); n.fromBufferAttribute(N, i).normalize(); q.push([v.dot(F.side) * F.u, v.dot(F.up) * F.u, v.dot(F.fw) * F.u, n.dot(F.fw)]); }
  const map = new Map(), L = [], pos = [], nor = [], uv = [], si = [], sw = [], put = i => { let k = map.get(i); if (k !== undefined) return k; map.set(i, k = map.size); v.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i).normalize(); v.addScaledVector(n, .004 / F.u); pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); uv.push(.5 - q[i][0] / half / 2, (q[i][1] - y0) / (y1 - y0)); for (let c = 0; c < 4; c++) { si.push(I.getComponent(i, c)); sw.push(W.getComponent(i, c)); } return k; };
  for (let t = 0; t < X.count; t += 3) { const T = [X.getX(t), X.getX(t + 1), X.getX(t + 2)], m = k => (q[T[0]][k] + q[T[1]][k] + q[T[2]][k]) / 3, lo = k => Math.min(q[T[0]][k], q[T[1]][k], q[T[2]][k]), hi = k => Math.max(q[T[0]][k], q[T[1]][k], q[T[2]][k]); if (m(3) > -.25 || m(2) > .03 || lo(1) > y1 || hi(1) < y0 || lo(0) > half || hi(0) < -half) continue; L.push(put(T[0]), put(T[1]), put(T[2])); } if (!L.length) return null;
  const z = new THREE.BufferGeometry(); z.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); z.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); z.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); z.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); z.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); z.setIndex(L); z.userData.worn = 1; return z; }
const NAMEM = new Map();
function nameMat(t, col) { const k = t + '|' + col; let m = NAMEM.get(k); if (m) { NAMEM.delete(k); NAMEM.set(k, m); return m; } const c = document.createElement('canvas'); c.width = 256; c.height = 80; const x = c.getContext('2d'); x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; let fs = 66; do x.font = `900 ${fs}px "Arial Narrow", Arial, sans-serif`; while (x.measureText(t).width > 236 && --fs > 20); x.fillText(t, 128, 42);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; m = new THREE.MeshStandardMaterial({ map: tx, transparent: true, alphaTest: .05, depthWrite: false, roughness: .9, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -40 }); m.name = 'kit_name'; if (WEAR.look) WEAR.look([m]); NAMEM.set(k, m);
  if (NAMEM.size > 40) NAMEM.delete(NAMEM.keys().next().value);   // (the oldest one goes when nobody draws it any more)
  return m; }
function kitAdd(o, geo, mat) { const k = new THREE.SkinnedMesh(geo, mat); geo.userData.keep = 1; k.name = 'unitag'; k.userData.worn = 1; k.position.copy(o.position); k.quaternion.copy(o.quaternion); k.scale.copy(o.scale); k.frustumCulled = false; k.receiveShadow = true; k.layers.mask = o.layers.mask; k.bindMode = o.bindMode; k.bind(o.skeleton, o.bindMatrix); o.parent.add(k); k.updateMatrixWorld(true); return k; }
function kitOn(root, i, U) {
  const s = outfitChar(baseFit(root, i)), K = { ...U.kit, ...(root.userData.kit || {}) }; let cloth = null, body = null, shorts = null;
  root.traverse(o => { if (o.name.startsWith('o' + s + '~n1')) o.visible = false; if (!o.isSkinnedMesh) return; const nm = o.name + '|' + (o.parent ? o.parent.name : ''); if (/(^|\|)body/.test(nm) && o.geometry.userData.fits) body = o; if (!(o.material && (o.material.name || '').includes('_o' + s + '~'))) return;
    const p = partOf(o), c = U.parts[p]; if (c === undefined) return; PLAIN.set(o, o.material); const k = o.material.uuid + K[c]; let m = KITMAT.get(k); if (!m) { m = tinted(o.material.toneOf || o.material, K[c]).clone(); m.name = o.material.name; m.map = null; m.color.set(K[c]); m.roughness = .9; m.metalness = 0; KITMAT.set(k, m); if (WEAR.look) WEAR.look([m]); } o.material = m; if (c === 'shirt') cloth = o; if (p === 'joggers') shorts = o; });
  if (shorts) { const g = kitOnce(shorts.geometry, 'shorts', () => shortsOf(shorts)), l = body && kitOnce(body.geometry, 'legs', () => legsOf(body)); if (g && l) { KITCUT.set(shorts, shorts.geometry); shorts.geometry = g; KITCUT.set(body, body.geometry); body.geometry = l; } }
  if (body) { const g = body.geometry.userData.shoeOf || body.geometry, q = kitOnce(g, 'socks', () => socksOf({ geometry: g, skeleton: body.skeleton, bindMatrix: body.bindMatrix })); if (q) kitAdd(body, q, sockMat(K.socks)); }
  const t = root.userData.shirtName; if (cloth && t) { const q = kitOnce(cloth.geometry, 'back', () => backOf(cloth)); if (q) kitAdd(cloth, q, nameMat(t, K.name)).renderOrder = 1; } }
/* ================= the doctor's coat (src/coat.js) ================= */
const COATGEO = new WeakMap(), COATMAT = {};   // jacket geometry -> its coat; freed when the last one who wears it takes it off
function coatMat(k) { let m = COATMAT[k]; if (m) return m; m = COATMAT[k] = k === 'coat' ? new THREE.MeshStandardMaterial({ color: 0xdde0de, roughness: .95, metalness: 0, vertexColors: true, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .5, metalness: .2, vertexColors: true });
  m.emissive = m.color.clone(); if (k !== 'coat') m.emissive.set(0x222222); m.emissiveIntensity = 0; m.name = 'uniform_' + k; if (WEAR.look) WEAR.look([m]); return m; }
function coatOn(root, jacket, s, U) { const g = jacket.geometry, own = {}, hid = []; let C = COATGEO.get(g);
  root.traverse(o => { if (o.isSkinnedMesh && (o.material.name || '').includes('_o' + s + '~')) own[partOf(o)] = o; else if (o.isSkinnedMesh && o.geometry.userData.fits && !own.skin) own.skin = o; else if (o.isSkinnedMesh && /_head_/.test(o.material.name || '')) own.head = o; });
  if (!C) { try { C = makeCoat({ jacket, inner: own.shirt || own.blouse, legs: [own.trousers || own.pencil].filter(Boolean), tie: own.tie, skin: own.skin && { geometry: own.skin.geometry.userData.fits.all, skeleton: own.skin.skeleton, bindMatrix: own.skin.bindMatrix }, frame: kitFrame, f: !!own.pencil }); } catch (e) { console.warn('coat', e); } if (!C) return false; C.n = 0; COATGEO.set(g, C); }
  let host = jacket.parent; while (host !== root && /^o\w~/.test(host.name)) host = host.parent;   // (its own group is put out of sight)
  const S = coatSkeleton(jacket, C), add = (geo, mat) => { const k = new THREE.SkinnedMesh(geo, mat); k.name = 'unitag'; k.userData.worn = 1; geo.userData.keep = 1; k.frustumCulled = false; k.castShadow = jacket.castShadow; k.receiveShadow = true; k.layers.mask = jacket.layers.mask; k.bind(S, new THREE.Matrix4()); host.add(k); k.updateMatrixWorld(true); return k; };
  C.n++; add(C.coat, coatMat('coat')); add(C.steth, coatMat('steth')); if (C.shirt) { const q = own.shirt || own.blouse; add(C.shirt, coatShirt(q.material)); }
  Object.defineProperty(root.userData, 'coat', { value: { C, S, g, hid }, enumerable: false, configurable: true, writable: true });
  root.traverse(o => { if (o.visible && o.name.startsWith('o' + s + '~') && /~(jacket|blazer|lapels|flap[LR]?|btn|button)/.test(o.name)) { o.visible = false; hid.push(o); } });
  if (!own.pencil) for (const b of [own.skin, own.head]) { const q = b && kitOnce(b.geometry, 'coat', () => coatSkin(b)); if (q) { KITCUT.set(b, b.geometry); b.geometry = q; } }
  if (C.tag) add(C.tag, tagMat(U.word, U.plate)).castShadow = false;
  return true; }
// a man's skin under shirt and coat is left out: it came through beside his collar
function coatSkin(o) { const F = kitFrame(o), g = o.geometry, X = g.index; if (!F || !X) return null; const P = g.attributes.position, v = new THREE.Vector3(), top = F.at(F.B.al).sub(F.hip).dot(F.up) * F.u + .05, in_ = i => { v.fromBufferAttribute(P, i).sub(F.hip); const y = v.dot(F.up) * F.u, x = Math.abs(v.dot(F.side) * F.u); return y > 0 && y < top + (x > .062 ? .08 : 0) && x < .22; }, L = [];
  for (let t = 0; t < X.count; t += 3) { const a = X.getX(t), b = X.getX(t + 1), c = X.getX(t + 2); if (!(in_(a) && in_(b) && in_(c))) L.push(a, b, c); } const q = kitShare(g); kitIndex(q, L); const w = kitShare(g); w.setIndex(X); Object.assign(w.userData, g.userData); Object.assign(q.userData, g.userData, { shoeOf: w }); return q; }   // (w: not g itself, so bought shoes see that the skin changed and cut the feet again)
// the shirt's own cloth, without its picture of folds (the new piece has no places for it)
function coatShirt(m) { const k = 'sh' + m.uuid; let q = KITMAT.get(k); if (!q) { q = new THREE.MeshStandardMaterial({ color: m.color, roughness: m.roughness, metalness: 0 }); q.emissive = m.color.clone(); q.emissiveIntensity = 0; q.name = 'uniform_shirt'; KITMAT.set(k, q); if (WEAR.look) WEAR.look([q]); } return q; }
function coatOff(root) { const W = root.userData.coat; if (!W) return; root.userData.coat = null; for (const b of W.S.coat) b.removeFromParent(); for (const o of W.hid) o.visible = true; const gone = []; root.traverse(o => { if (o.skeleton === W.S) gone.push(o); }); for (const o of gone) o.removeFromParent(); W.S.dispose(); if (--W.C.n <= 0) { for (const k of ['coat', 'steth', 'shirt', 'tag']) if (W.C[k]) W.C[k].dispose(); COATGEO.delete(W.g); } }
const kitIs = root => { const i = root.userData.wantFit, o = i >= 0 && uniOf(root, i); return o && (o.uni === 'football' || UNI[o.uni] && UNI[o.uni].coat) ? i : -1; };
function kitAgain(root) { const i = kitIs(root); if (i < 0) return; uniformOff(root); uniformOn(root, i); }
// the name on the back, and the kit's colours ({ shirt, trim, shorts, socks, name }; null: the player's own club). Works before or after the kit is put on
export function setShirt(root, name, kit) { const d = root.userData, n = name || ''; if ((d.shirtName || '') === n && kit === undefined) return; d.shirtName = n; if (kit !== undefined) d.kit = kit; kitAgain(root); }
