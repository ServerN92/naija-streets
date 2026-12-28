/* The farmer's body at work (used by src/farm.js): hands, feet and back are steered every frame, so the hands really hold the
   can, the hoe, the basket and the cow's udder on any body, tall or short, man or woman. Laid over the walk or standing move;
   restore() puts the bones back before the next frame's move is played. */
export function createFarmBody(THREE) {
  const V = THREE.Vector3, Q = THREE.Quaternion, UP = new V(0, 1, 0), cl = (v, a, b) => Math.max(a, Math.min(b, v));
  let S = null; const cache = new WeakMap();
  const N = n => S.D.nodes.get(n), wp = b => b.getWorldPosition(new V()), wq = b => b.getWorldQuaternion(new Q());
  const add = (o, ...p) => { const r = o.clone(); for (let i = 0; i < p.length; i += 2) r.addScaledVector(p[i], p[i + 1]); return r; };
  const setQ = (b, q) => { b.quaternion.copy(wq(b.parent).invert().multiply(q)); b.updateMatrixWorld(true); };
  const turn = (n, axis, a) => { const b = N(n); if (b && a) setQ(b, wq(b).premultiply(new Q().setFromAxisAngle(axis, a))); };
  const aim = (b, c, p) => { const o = wp(b), u = wp(c).sub(o).normalize(), w = p.clone().sub(o).normalize(); setQ(b, wq(b).premultiply(new Q().setFromUnitVectors(u, w))); };
  function handInfo(side) { const h = N(side + 'Hand'), k = n => h.children.find(c => c.name.endsWith(side + 'Hand' + n)), m = k('Middle1'), i = k('Index1'), p = k('Pinky1') || k('Ring1');
    const f = m ? m.position.clone().normalize() : new V(0, 1, 0), ac = i && p ? i.position.clone().sub(p.position).normalize() : new V(side === 'Right' ? -1 : 1, 0, 0);
    const n = side === 'Right' ? ac.clone().cross(f) : f.clone().cross(ac); n.addScaledVector(f, -n.dot(f)).normalize(); const s = h.getWorldScale(new V()).x;
    const fing = []; h.traverse(c => { if (c.isBone && c !== h && /(Thumb|Index|Middle|Ring|Pinky)[123]$/.test(c.name)) fing.push(c); });
    return { h, f, n, fing, len: m ? m.position.length() * s : .09, B: new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(f, n, f.clone().cross(n))) }; }
  // take hold of a body for this frame: {obj, D (its bones), rest, yaw}
  function on(b) { S = cache.get(b.obj); if (!S || S.D !== b.D) { S = { D: b.D, all: [], rest: new Map(), saved: false, hand: {} }; b.obj.traverse(o => { if (o.isBone) { S.all.push([o, new Q(), new V()]); const r = b.rest && b.rest.get(o); S.rest.set(o, r ? r[1].clone() : o.quaternion.clone()); } });
      S.k = cl((b.D.wp.get('Head').y - b.D.wp.get('LeftFoot').y) / 1.42, .55, 1.2); S.hand.Right = handInfo('Right'); S.hand.Left = handInfo('Left'); cache.set(b.obj, S); }
    if (!S.saved) { for (const e of S.all) { e[1].copy(e[0].quaternion); e[2].copy(e[0].position); } S.saved = true; S.obj = b.obj; live.add(S); }
    b.obj.updateWorldMatrix(true, true); S.F = new V(Math.sin(b.yaw), 0, Math.cos(b.yaw)); S.R = new V(-Math.cos(b.yaw), 0, Math.sin(b.yaw)); S.P = b.obj.getWorldPosition(new V()); S.P.y = b.y || 0; return S; }
  const live = new Set(); function restore() { for (const s of live) { for (const [b, q, p] of s.all) { b.quaternion.copy(q); b.position.copy(p); } s.saved = false; } live.clear(); }
  // two bones to a point (arm or leg), the joint pushed towards pole
  function reach(a, e, h, P, pole) { const A = wp(a), l1 = A.distanceTo(wp(e)), l2 = wp(e).distanceTo(wp(h)), d = P.clone().sub(A), L = cl(d.length(), Math.abs(l1 - l2) + .02, (l1 + l2) * .995); d.normalize(); const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(); aim(a, e, add(A, d, x, p, y)); aim(e, h, add(A, d, L)); return add(A, d, L); }
  // down by h metres with the feet where they are, the back leaning forward by `lean` (radians), turned by `twist`, head up by `look`
  function bend(h, lean, twist = 0, look = .5) { h *= S.k; const feet = ['Left', 'Right'].map(s => { const f = N(s + 'Foot'); return [s, wp(f), wq(f)]; }), hip = N('Hips'), ax = UP.clone().cross(S.F);
    if (h || lean) { const w = add(wp(hip), UP, -h, S.F, -(h * .22 + Math.max(0, lean) * .16)); hip.position.copy(hip.parent.worldToLocal(w)); hip.updateMatrixWorld(true); }
    turn('Hips', ax, lean * .42); turn('Spine', ax, lean * .2); turn('Spine1', ax, lean * .2); turn('Spine2', ax, lean * .18); if (twist) { turn('Spine', UP, twist * .4); turn('Spine2', UP, twist * .6); } turn('Neck', ax, -lean * look * .5); turn('Head', ax, -lean * look * .35);
    if (h || lean) for (const [s, p, q] of feet) { const out = s === 'Left' ? -1 : 1; reach(N(s + 'UpLeg'), N(s + 'Leg'), N(s + 'Foot'), p, add(S.F, S.R, out * .28)); setQ(N(s + 'Foot'), q); } }
  // the hand: the wrist so that the palm's middle is at P, fingers along f, palm facing n
  function hand(side, P, f, n, w = 1, pole = null) { const H = S.hand[side], a = N(side + 'Arm'), e = N(side + 'ForeArm'), s = side === 'Right' ? 1 : -1, F = f.clone().normalize(), M = n.clone().addScaledVector(F, -n.dot(F)).normalize(), wr = add(P, F, -H.len * .8, M, -.028 * S.k);
    const b4 = w < 1 ? [a, e, H.h].map(b => b.quaternion.clone()) : null; reach(a, e, H.h, wr, pole || add(new V(0, -1, 0), S.R, s * .55, S.F, -.35)); setQ(H.h, new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(F, M, F.clone().cross(M))).multiply(H.B.clone().invert()));
    if (b4) { [a, e, H.h].forEach((b, i) => { b.quaternion.copy(b4[i].slerp(b.quaternion, w)); }); a.updateMatrixWorld(true); } }
  function curl(side, k, thumb = k * .5, index = 1) { const H = S.hand[side], ax = H.f.clone().cross(H.n); for (const b of H.fing) { const q0 = S.rest.get(b); if (!q0) continue; b.quaternion.copy(q0); const th = /Thumb/.test(b.name), j = +b.name.slice(-1), i = /Index/.test(b.name) ? .9 * index : /Pinky/.test(b.name) ? 1.1 : 1;
      const W = ax.clone().applyQuaternion(wq(H.h)); b.updateMatrixWorld(true); const l = W.applyQuaternion(wq(b).invert()).normalize(); b.quaternion.multiply(new Q().setFromAxisAngle(l, th ? thumb * (j === 1 ? .35 : .6) : k * i * (j === 1 ? .75 : 1))); b.updateMatrixWorld(true); } }
  const palm = side => { const H = S.hand[side], q = wq(H.h); return add(wp(H.h), H.f.clone().applyQuaternion(q), H.len * .8, H.n.clone().applyQuaternion(q), .028 * S.k); };
  const crown = () => { const h = N('Head'), top = N('HeadTop_End') || N('Head_End'); return top ? wp(top) : add(wp(h), UP, .19 * S.k); };
  return { on, restore, bend, hand, curl, palm, crown, add, get s() { return S; }, UP };
}
