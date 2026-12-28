/* Things in the farmer's hands and on the shelves (used by src/farm.js): raffia baskets heaped with each crop, milk churns,
   egg trays, the watering can, hoe, milking pail, grain bowl, and one pool of flying bits (water, soil, seed, grain, milk).
   All made here in code, one small painted picture for the weave: nothing to download. */
export const UNIT = { tomato: 6, pepper: 6, maize: 8, cassava: 6, yam: 5, milk: 2, egg: 12, gold: 10 };   // how much one basket / churn / tray holds

export function createKit(THREE, scene, low) {
  const V3 = THREE.Vector3, TAU = Math.PI * 2; let sd = 5; const R = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, rr = (a, b) => a + (b - a) * R();
  const TEX = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#6d4d26'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const l = 44 + Math.random() * 20, q = (x + y) % 2; g.fillStyle = `hsl(${34 + Math.random() * 8},${40 + Math.random() * 14}%,${q ? l : l * .8}%)`; if (g.roundRect) { g.beginPath(); g.roundRect(x * 16 + (q ? -2 : 3), y * 16 + (q ? 2 : -1), q ? 20 : 10, q ? 12 : 18, 4); g.fill(); } else g.fillRect(x * 16 + 1, y * 16 + 1, 14, 14); }
    g.fillStyle = '#fff'; g.fillRect(256, 0, 256, 256); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .12})`; g.fillRect(258 + Math.random() * 252, Math.random() * 256, 1 + Math.random() * 3, 1 + Math.random() * 3); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })();
  const MAT = new THREE.MeshStandardMaterial({ map: TEX, vertexColors: true, roughness: .72, side: THREE.DoubleSide }), METAL = new THREE.MeshStandardMaterial({ map: TEX, vertexColors: true, roughness: .34, metalness: .55, side: THREE.DoubleSide });
  // gather many little shapes into one geometry; weave: the raffia half of the picture, else the plain half
  function Pack() { const p = [], n = [], uv = [], c = [], ix = [], C = new THREE.Color(), m3 = new THREE.Matrix3(), v = new V3(); return {
    add(g, col, M = null, weave = 0, shade = null) { const b = p.length / 3, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv; if (M) m3.getNormalMatrix(M); C.set(col);
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const k = shade ? shade(v) : 1; if (M) v.applyMatrix4(M); p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i); if (M) v.applyMatrix3(m3).normalize(); n.push(v.x, v.y, v.z); const a = U ? U.getX(i) : 0, d = U ? U.getY(i) : 0; uv.push(weave ? (a * weave % 1) * .49 + .004 : .52 + (a % 1) * .45, d * .97 + .01); c.push(C.r * k, C.g * k, C.b * k); }
      if (g.index) for (const q of g.index.array) ix.push(b + q); else for (let i = 0; i < P.count; i++) ix.push(b + i); return this; },
    geo() { const G = new THREE.BufferGeometry(), F = (a, k) => new THREE.Float32BufferAttribute(a, k); G.setAttribute('position', F(p, 3)); G.setAttribute('normal', F(n, 3)); G.setAttribute('uv', F(uv, 2)); G.setAttribute('color', F(c, 3)); G.setIndex(ix); G.computeBoundingSphere(); return G; } }; }
  const lathe = (pts, s = 20) => new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), s), at = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new V3(sx, sy, sz));
  const S8 = new THREE.SphereGeometry(1, low ? 6 : 9, low ? 4 : 6), CONE = lathe([[0, 1], [.5, .82], [.62, .3], [.42, -.4], [.12, -1], [0, -1.05]], 6), TUB = lathe([[0, 1], [.5, .86], [.86, .4], [1, -.1], [.8, -.7], [.35, -1], [0, -1.04]], 8), LEAF = new THREE.PlaneGeometry(1, 1, 1, 3);
  // ---- the raffia basket and what is heaped in it (full: a high heap, else just over the rim)
  const HB = .25, RT = .275;
  function basket(p) { const N = 28, g = lathe([[0, .012], [.17, .012], [.2, .02], [.235, .1], [.262, .18], [RT, HB], [RT + .008, HB + .008], [RT - .012, HB + .004], [.248, .17], [.21, .06], [0, .03]], N); p.add(g, '#ffffff', null, 6, v => v.y < .05 ? .7 : Math.hypot(v.x, v.z) < RT - .02 && v.y < HB - .02 ? .8 : 1);
    p.add(new THREE.TorusGeometry(RT, .013, 6, N).rotateX(Math.PI / 2), '#a8824c', at(0, HB, 0), 8); p.add(new THREE.TorusGeometry(.245, .009, 5, N).rotateX(Math.PI / 2), '#7d5a30', at(0, .12, 0), 8); }
  const dome = (i, n, top) => { const a = i * 2.39996, q = Math.sqrt((i + .5) / n) * (RT - .045); return [Math.cos(a) * q, HB - .02 + top * (1 - Math.pow(q / RT, 2)), Math.sin(a) * q]; };
  const HEAP = {
    gold(p, t) { const n = low ? 20 : 40; for (let i = 0; i < n; i++) { const [x, y, z] = dome(i, n, t); p.add(CONE, ['#8f9a3a', '#c9a632', '#6f8a34'][i % 3], at(x, y, z, rr(-1, 1), rr(0, 6), rr(-1, 1), rr(.026, .034), rr(.05, .07), rr(.026, .034))); } },
    tomato(p, t) { const n = low ? 24 : 44; for (let i = 0; i < n; i++) { const [x, y, z] = dome(i, n, t), r = rr(.034, .044); p.add(S8, R() < .84 ? '#c22616' : '#dc6a22', at(x, y, z, R(), R() * 6, 0, r, r * .84, r)); if (!low) p.add(CONE, '#4f7a2a', at(x, y + r * .8, z, 0, 0, 0, .012, .006, .012)); } },
    pepper(p, t) { p.add(S8, '#8f1a10', at(0, HB - .03, 0, 0, 0, 0, RT - .04, t * .9 + .02, RT - .04)); const n = low ? 40 : 92; for (let i = 0; i < n; i++) { const [x, y, z] = dome(i, n, t); p.add(CONE, ['#c41c10', '#d42a14', '#e0861c', '#a81610', '#5d8a2a'][Math.floor(R() * 4.3)], at(x, y + rr(-.004, .012), z, rr(.9, 2.2), R() * 6.3, 0, .024, .046, .024)); } },
    maize(p, t) { p.add(S8, '#9aa04a', at(0, HB - .03, 0, 0, 0, 0, RT - .05, t * .7 + .02, RT - .05)); const n = low ? 9 : 14; for (let i = 0; i < n; i++) { const [x, y, z] = dome(i, n, t), a = rr(0, 6.3); p.add(TUB, '#e9b530', at(x * .8, y + .012, z * .8, 1.45 + rr(-.2, .2), a, 0, .03, .105, .03)); for (let k = 0; k < 3; k++) p.add(LEAF, k ? '#a9b765' : '#c6c987', at(x * .8 - Math.sin(a) * .05, y + .002 + k * .006, z * .8 - Math.cos(a) * .05, 1.4 + k * .1, a + (k - 1) * .35, 0, .055, .17, 1)); } },
    cassava(p, t) { p.add(S8, '#4a3222', at(0, HB - .04, 0, 0, 0, 0, RT - .05, t * .7 + .02, RT - .05)); const n = low ? 9 : 13; for (let i = 0; i < n; i++) { const [x, y, z] = dome(i, n, t), a = rr(0, 6.3); p.add(TUB, ['#7a5236', '#8a6242', '#6a4630'][i % 3], at(x * .75, y + .01, z * .75, 1.5 + rr(-.25, .25), a, 0, rr(.03, .042), rr(.12, .17), rr(.03, .042))); p.add(S8, '#efe3cf', at(x * .75 + Math.sin(a) * .12, y + .015, z * .75 + Math.cos(a) * .12, 0, a, 0, .014, .014, .006)); } },
    yam(p, t) { const n = 5; for (let i = 0; i < n; i++) { const a = i * 1.26 + .4, q = i ? .1 : 0; p.add(TUB, ['#6b4a30', '#7b583a', '#5e3f28'][i % 3], at(Math.cos(a) * q, HB - .02 + t * .5 + (i ? 0 : .06), Math.sin(a) * q, 1.45 + rr(-.12, .12), rr(-.35, .35) + (i % 2) * .4, 0, rr(.055, .072), rr(.2, .26), rr(.055, .072))); } } };
  const G = {};
  function shape(k, lvl) { const key = k + lvl; if (G[key]) return G[key]; sd = 11 + k.length * 7 + lvl; const p = Pack();
    if (HEAP[k]) { basket(p); if (lvl) HEAP[k](p, lvl > 1 ? .13 : .035); }
    else if (k === 'milk') { p.add(lathe([[0, 0], [.12, 0], [.13, .01], [.132, .24], [.12, .29], [.075, .33], [.072, .36], [.088, .38], [.09, .39], [0, .4]], 20), '#c9ced2'); p.add(lathe([[0, .43], [.05, .425], [.094, .405], [.096, .385]], 20), '#aeb4b9'); for (const s of [-1, 1]) p.add(new THREE.TorusGeometry(.038, .007, 6, 10), '#9aa0a5', at(s * .125, .29, 0)); for (const y of [.06, .22]) p.add(new THREE.TorusGeometry(.133, .005, 5, 20).rotateX(Math.PI / 2), '#a4aab0', at(0, y, 0)); }
    else if (k === 'egg') { const n = lvl; p.add(new THREE.BoxGeometry(.36, .03, .27), '#a79a86', at(0, .015, 0)); for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) p.add(CONE, '#b7ab97', at(-.144 + i * .072, .034, -.1 + j * .068, 0, 0, 0, .012, .012, .012));
      for (let i = 0; i < 12; i++) if (i < n) p.add(S8, ['#e9d2b0', '#f1e6d4', '#d9b48c'][(i * 5) % 3], at(-.108 + (i % 4) * .072, .052, -.068 + Math.floor(i / 4) * .068, rr(-.1, .1), 0, rr(-.1, .1), .024, .031, .024)); }
    return G[key] = p.geo(); }
  const level = (k, n) => k === 'egg' ? Math.max(0, Math.min(12, n)) : k === 'milk' ? 1 : n <= 0 ? 0 : n > UNIT[k] * .5 ? 2 : 1;
  function mk(g, m = MAT) { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.layers.set(1); return o; }
  function container(k, n) { const o = mk(shape(k, level(k, n)), k === 'milk' ? METAL : MAT); o.userData.k = k; o.userData.n = n; return o; }
  function set(o, k, n) { if (o.userData.k === k && o.userData.n === n) return; o.geometry = shape(k, level(k, n)); o.material = k === 'milk' ? METAL : MAT; o.userData.k = k; o.userData.n = n; }
  // split goods into baskets, churns and trays: [{k,n}]
  function split(load) { const out = []; for (const [k, n0] of Object.entries(load || {})) for (let n = n0; n > 0; n -= UNIT[k] || 6) out.push({ k, n: Math.min(n, UNIT[k] || 6) }); return out; }

  // ---- tools (the farmer's front is +Z)
  const T = {};
  const tool = { can() { const p = Pack(), c = '#2f7f56', d = '#256646'; p.add(lathe([[0, 0], [.125, 0], [.13, .012], [.118, .22], [.122, .235], [.112, .235], [.108, .02], [0, .02]], 20), c); p.add(new THREE.CylinderGeometry(.013, .024, .36, 10), d, at(0, .2, .235, .82)); p.add(lathe([[0, .012], [.05, .008], [.052, 0], [.016, -.05], [.014, -.05]], 16), '#c9a53a', at(0, .335, .375, .95));
      p.add(new THREE.TorusGeometry(.1, .011, 7, 16, Math.PI).rotateY(Math.PI / 2), d, at(0, .23, 0)); p.add(new THREE.TorusGeometry(.075, .01, 7, 14, Math.PI).rotateY(Math.PI / 2).rotateX(-Math.PI / 2), d, at(0, .12, -.115)); p.add(new THREE.CircleGeometry(.109, 18).rotateX(-Math.PI / 2), '#7fb6cf', at(0, .19, 0)); return p.geo(); },
    hoe() { const p = Pack(); p.add(new THREE.CylinderGeometry(.014, .017, 1.08, 8), '#8d6238', at(0, .54, 0)); p.add(new THREE.CylinderGeometry(.026, .026, .05, 10), '#4d4f52', at(0, 1.05, 0)); const b = new THREE.BoxGeometry(.17, .008, .2, 1, 1, 4), P = b.attributes.position; for (let i = 0; i < P.count; i++) { const z = P.getZ(i) + .1; P.setZ(i, z); P.setY(i, P.getY(i) - z * z * 1.2); P.setX(i, P.getX(i) * (.7 + z * 1.6)); } b.computeVertexNormals(); p.add(b, '#6d6a66', at(0, 1.05, .015), 0, v => v.z > .15 ? 1.5 : 1); return p.geo(); },
    pail() { const p = Pack(); p.add(lathe([[0, 0], [.1, 0], [.105, .01], [.135, .24], [.142, .245], [.132, .24], [.1, .015], [0, .015]], 22), '#b9bfc4'); p.add(new THREE.TorusGeometry(.137, .004, 5, 20, Math.PI), '#8d9398', at(0, .235, 0, 1.25)); return p.geo(); },
    bowl() { const p = Pack(); p.add(lathe([[0, 0], [.09, 0], [.15, .05], [.17, .095], [.163, .095], [.14, .055], [0, .02]], 20), '#c8432e'); p.add(S8, '#e5b13c', at(0, .055, 0, 0, 0, 0, .145, .045, .145)); return p.geo(); },
    pouch() { const p = Pack(); p.add(S8, '#c9b185', at(0, 0, 0, 0, 0, 0, .085, .09, .06)); p.add(new THREE.TorusGeometry(.05, .012, 6, 12).rotateX(Math.PI / 2), '#a48a5c', at(0, .075, 0)); return p.geo(); } };
  function get(n, id = '') { const key = n + id; if (T[key]) return T[key]; const o = mk(tool[n](), n === 'pail' ? METAL : MAT); o.visible = false; scene.add(o); if (n === 'pail') { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#fbf7ec', roughness: .25 })); m.layers.set(1); m.receiveShadow = true; o.add(m); o.userData.milk = m; } o.userData.id = id; return T[key] = o; }
  const hideAll = () => { for (const k in T) if (!T[k].userData.id) T[k].visible = false; };

  // ---- bits that fly: water, clods, seed, grain, milk
  const NB = low ? 90 : 170, B = Array.from({ length: NB }, () => ({ on: false, p: new V3(), v: new V3(), s: 1, l: 1, t: 0, land: null })), bm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#fff', roughness: .25, transparent: true, opacity: .86 }), NB);
  bm.frustumCulled = false; bm.layers.set(1); bm.count = 0; bm.visible = false; bm.setColorAt(0, new THREE.Color('#fff')); scene.add(bm); let bi = 0; const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new V3(), _d = new V3(), UP = new V3(0, 1, 0), COL = {};
  function bit(p, v, size, col, o = {}) { const b = B[bi = (bi + 1) % NB]; b.on = true; b.p.copy(p); b.v.copy(v); b.s = size; b.t = 0; b.l = o.life || 1.6; b.land = o.land || null; b.g = o.g ?? 9.8; b.floor = o.floor ?? .06; b.st = o.stretch ?? 0; b.c = COL[col] || (COL[col] = new THREE.Color(col)); }
  function tick(dt) { let n = 0; for (const b of B) { if (!b.on) continue; b.t += dt; b.v.y -= b.g * dt; b.p.addScaledVector(b.v, dt); if (b.p.y <= b.floor && b.v.y < 0) { b.on = false; if (b.land) b.land(b.p); continue; } if (b.t > b.l) { b.on = false; continue; }
      const sp = b.v.length(); _q.setFromUnitVectors(UP, _d.copy(b.v).multiplyScalar(1 / Math.max(.01, sp))); bm.setMatrixAt(n, _m.compose(b.p, _q, _s.set(b.s, b.s * (1 + b.st * sp), b.s))); bm.setColorAt(n, b.c); n++; }
    if (n || bm.count) { bm.count = n; bm.visible = n > 0; bm.instanceMatrix.needsUpdate = true; bm.instanceColor.needsUpdate = true; } }
  return { container, set, split, get, hideAll, bit, tick, mat: MAT };
}
