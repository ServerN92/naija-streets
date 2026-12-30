/* The body of a pet: a dog or a cat from assets/models/pet_<kind>.glb (made by our own code, no download).
   - fur: the coat is drawn in thin layers, each a little further out, and every layer keeps fewer hairs than the one under it.
     The colour's 4th number is how long the hair is at that place. Weak phones get few layers or none.
   - moves: no recorded clips. The feet are put on the floor (or on their way through the air) and the legs are bent to reach them,
     so a pet can walk at any speed, sit, lie, sleep, eat and shake, and go smoothly from one to the other. */
export function createPetBody({ THREE }) {
  const V = THREE.Vector3, cl = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, TAU = Math.PI * 2;
  const eyeTex = {}, geoOf = new Map();
  function iris(col, cat) { const k = col + cat; if (eyeTex[k]) return eyeTex[k]; const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'), X = 64, Y = 64;   // the front of the ball is at a quarter of the picture
    g.fillStyle = cat ? '#cfc7b6' : '#8d7a68'; g.fillRect(0, 0, 256, 128); const C = new THREE.Color(col), hex = f => '#' + C.clone().multiplyScalar(f).getHexString(), R = cat ? 35 : 36;
    g.fillStyle = '#0a0706'; g.beginPath(); g.arc(X, Y, R + 4, 0, 7); g.fill(); const q = g.createRadialGradient(X, Y, 4, X, Y, R); q.addColorStop(0, hex(1.7)); q.addColorStop(.55, hex(1.1)); q.addColorStop(1, hex(.4)); g.fillStyle = q; g.beginPath(); g.arc(X, Y, R, 0, 7); g.fill();
    g.globalAlpha = .28; for (let i = 0; i < 70; i++) { const a = i / 70 * TAU, l = 10 + (i * 37 % 19); g.strokeStyle = i % 2 ? hex(2.3) : hex(.45); g.lineWidth = .8; g.beginPath(); g.moveTo(X + Math.cos(a) * 9, Y + Math.sin(a) * 9); g.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); g.stroke(); } g.globalAlpha = 1;
    g.fillStyle = '#040303'; g.beginPath(); if (cat) g.ellipse(X, Y, 10, 25, 0, 0, 7); else g.arc(X, Y, 17, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.arc(X + 9, Y - 12, 4.6, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(X - 9, Y + 11, 3.2, 0, 7); g.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return eyeTex[k] = t; }
  function coatMat(I, shells) { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: 0 }), cat = I.kind === 'cat';
    const U = m.userData.U = { uFur: { value: I.fur }, uDen: { value: (cat ? 480 : 330) / Math.sqrt(Math.max(.55, I.S)) * (I.fur > .018 ? .8 : 1) }, uWet: { value: 0 }, uDirt: { value: 0 }, uFoam: { value: 0 } };
    m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aH; uniform float uFur,uWet; varying float vH; varying vec3 vP;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vH=aH; vP=position; { float L=color.a*uFur*(1.-uWet*.55); vec3 nb=normalize(normal), cd=normalize(vec3(0.,-.62-uWet,-.85)); cd-=nb*dot(cd,nb); transformed+=nb*(aH*L*(1.-.3*aH))+cd*(aH*aH*L*1.05); }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
          varying float vH; varying vec3 vP; uniform float uDen,uWet,uDirt,uFoam;
          float ph(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
          float pn(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(ph(i),ph(i+vec3(1,0,0)),f.x),mix(ph(i+vec3(0,1,0)),ph(i+vec3(1,1,0)),f.x),f.y),mix(mix(ph(i+vec3(0,0,1)),ph(i+vec3(1,0,1)),f.x),mix(ph(i+vec3(0,1,1)),ph(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          { vec3 q=vP*uDen, i=floor(q); float r=ph(i), clump=pn(vP*uDen*.16);
            if(vH>.001){ float len=.38+.62*r; len*=mix(.72,1.08,clump); float d=length(fract(q)-.5); if(vH>len||d>.72*sqrt(max(0.,1.-vH/len))+.06) discard; }
            float t=${shells ? 'vH' : '.55+.3*r'}; diffuseColor.rgb*=mix(.5,1.12,t)*(.86+.28*r)*(.9+.2*clump);
            diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.42,.36,.28)+vec3(.035,.026,.012),uDirt*smoothstep(.32,.66,pn(vP*uDen*.045+3.)));
            diffuseColor.rgb*=1.-.42*uWet; float fo=uFoam*smoothstep(.36,.58,pn(vP*uDen*.07+9.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.97,1.),fo); diffuseColor.a=1.; }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.32,uWet);');
    }; m.customProgramCacheKey = () => 'pet' + (shells ? 1 : 0); return m; }
  const plain = a => { if (!a.isInterleavedBufferAttribute) return a.array; const s = a.data.stride, r = new a.data.array.constructor(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) r[i * a.itemSize + k] = a.data.array[i * s + a.offset + k]; return r; };
  function shellGeo(g0, n) { const key = g0.uuid + n; if (geoOf.has(key)) return geoOf.get(key); const g = new THREE.BufferGeometry(), N = g0.attributes.position.count, L = n + 1;
    for (const k of ['position', 'normal', 'color', 'skinIndex', 'skinWeight']) { const a = g0.attributes[k], src = plain(a), A = new src.constructor(src.length * L); for (let i = 0; i < L; i++) A.set(src, i * src.length); g.setAttribute(k, new THREE.BufferAttribute(A, a.itemSize, a.normalized)); }
    const H = new Float32Array(N * L); for (let i = 0; i < L; i++) H.fill(i / Math.max(1, n), i * N, (i + 1) * N); g.setAttribute('aH', new THREE.BufferAttribute(H, 1)); const ix = g0.index.array, I = new Uint32Array(ix.length * L); for (let i = 0; i < L; i++) for (let j = 0; j < ix.length; j++) I[i * ix.length + j] = ix[j] + i * N;
    g.setIndex(new THREE.BufferAttribute(I, 1)); g.boundingSphere = g0.boundingSphere; geoOf.set(key, g); return g; }

  // gltf: a loaded pet_<kind>.glb; o.shells: layers of fur; o.collar: a colour
  function make(gltf, o = {}) {
    const I = gltf.userData.pet, S = I.S, cat = I.kind === 'cat', J = I.J, root = new THREE.Group(), B = {}, shells = o.shells ?? 9; let src = null; gltf.scene.traverse(q => { if (q.isSkinnedMesh) src = q; });
    const names = src.skeleton.bones.map(b => b.name), par = {}; src.skeleton.bones.forEach(b => { par[b.name] = b.parent && b.parent.isBone ? b.parent.name : null; });
    const bones = names.map(n => { const b = new THREE.Bone(); b.name = n; const p = par[n] ? J[par[n]] : [0, 0, 0]; b.position.set(J[n][0] - p[0], J[n][1] - p[1], J[n][2] - p[2]); b.userData.p0 = b.position.clone(); return B[n] = b; }); names.forEach(n => { if (par[n]) B[par[n]].add(B[n]); });
    const mat = coatMat(I, shells), mesh = new THREE.SkinnedMesh(shellGeo(src.geometry, shells), mat); mesh.add(B.root); mesh.bind(new THREE.Skeleton(bones, src.skeleton.boneInverses.map(m => m.clone())), new THREE.Matrix4()); mesh.frustumCulled = false; mesh.castShadow = o.shadow !== false; mesh.receiveShadow = true; root.add(mesh);
    const own = [mat], std = (c, r, q = {}) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: r, ...q }); own.push(m); return m; }, at = (b, g, m, x, y, z) => { const q = new THREE.Mesh(g, m); q.position.set(x - J[b][0], y - J[b][1], z - J[b][2]); B[b].add(q); return q; };
    // eyes with lids
    const [ex, ey, ez, er] = I.eye, em = std('#ffffff', .06, { map: iris(I.iris, cat) }), lm = std(I.lid, .8), lids = [], eyes = [], yaw = cat ? .36 : .5;
    for (const s of [1, -1]) { const e = at('head', new THREE.SphereGeometry(er, 20, 14), em, ex * s, ey, ez); e.rotation.set(-.06, s * yaw, 0); eyes.push(e); e.userData.y0 = s * yaw;
      const l = new THREE.Group(); l.position.copy(e.position); l.rotation.y = s * yaw; B.head.add(l); const up = new THREE.Mesh(new THREE.SphereGeometry(er * 1.05, 18, 8, 0, TAU, 0, Math.PI / 2), lm), lo = new THREE.Mesh(up.geometry, lm); lo.rotation.x = Math.PI + .5; l.add(up, lo); lids.push([up, lo]); }
    const [nx, ny, nz, nr] = I.nose, nm = std(I.noseC, cat ? .5 : .28), nose = at('head', new THREE.SphereGeometry(nr, 16, 12), nm, nx, ny, nz); nose.scale.set(cat ? 1.25 : 1.18, cat ? .8 : .86, cat ? .7 : .8); if (!cat) for (const s of [1, -1]) { const h = new THREE.Mesh(new THREE.SphereGeometry(nr * .26, 8, 6), std('#000000', .9)); h.position.set(s * nr * .46, -nr * .1, nr * .86); nose.add(h); }
    { const w = std(cat && I.noseC === '#231c1e' ? '#55555a' : '#f4f1ea', .5), G = new THREE.CylinderGeometry(.00015 * S, (cat ? .00042 : .0005) * S, 1, 4); G.translate(0, .5, 0); const L = (cat ? .052 : .03) * S;   // whiskers
      for (const s of [1, -1]) for (let i = 0; i < (cat ? 5 : 3); i++) { const h = at('head', G, w, s * nr * (cat ? 2.4 : 1.5), ny - nr * (cat ? 1.9 : 1.1) - (i % 2) * nr * .5, nz - nr * (cat ? .9 : 1.6) - (i >> 1) * nr * .5); h.scale.set(1, L * (.75 + .25 * (i % 3)), 1); h.rotation.set(-.3 - i * .06, 0, -s * (1.32 + i * .1)); h.castShadow = false; } }
    const tm = std('#c9606a', .45), tg = at('jaw', new THREE.SphereGeometry(1, 12, 8), tm, 0, I.mouth[1] + (cat ? .001 : .001) * S, I.mouth[2] - (cat ? .006 : .03) * S); tg.scale.set(I.mouth[3] * .55, .0022 * S, (cat ? .006 : .034) * S);
    // a collar
    let collar = null; if (o.collar) { const a = J.neck, b = J.head, k = cat ? .5 : .42, d = new V(0, b[1] - a[1], b[2] - a[2]), r = (cat ? .0385 : .083) * S * (I.neck || 1); collar = new THREE.Mesh(new THREE.TorusGeometry(r + I.fur * .42, (cat ? .0036 : .0074) * S, 8, 40), std(o.collar, .55)); collar.position.set(0, d.y * k, d.z * k); collar.rotation.x = Math.atan2(-d.y, d.z); collar.scale.set(1, 1.04, 1.7); B.neck.add(collar);
      const g = new THREE.Mesh(new THREE.CylinderGeometry(.011 * (cat ? .62 : 1) * S, .011 * (cat ? .62 : 1) * S, .002 * S, 18), std('#e8b93a', .3, { metalness: .9 })); g.rotation.x = Math.PI / 2; g.position.set(0, -(r + I.fur * .42) * 1.12, 0); collar.add(g); }

    // ---- the legs: angles in the side plane (y up, z forward)
    const P2 = n => [J[n][1], J[n][2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1]], ang = v => Math.atan2(v[1], v[0]), rot = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)], len = v => Math.hypot(v[0], v[1]);
    function two(A, T, l1, l2, side) { const d = sub(T, A), D = cl(len(d), Math.abs(l1 - l2) + 1e-4, (l1 + l2) * .9995), k = Math.acos(cl((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1)), a = ang(d) + side * k, E = [A[0] + Math.cos(a) * l1, A[1] + Math.sin(a) * l1], e = [A[0] + d[0] / len(d) * D, A[1] + d[1] / len(d) * D]; return [a, ang(sub(e, E))]; }
    const front = s => { const q = { s, fu: B['fu' + s], fl: B['fl' + s], fp: B['fp' + s], u: sub(P2('fl' + s), P2('fu' + s)), l: sub(P2('fp' + s), P2('fl' + s)), j: P2('fu' + s), t: P2('fp' + s) }; return q; }, back = s => ({ s, bu: B['bu' + s], bm: B['bm' + s], bl: B['bl' + s], bp: B['bp' + s], u: sub(P2('bm' + s), P2('bu' + s)), l: sub(P2('bl' + s), P2('bm' + s)), m: sub(P2('bp' + s), P2('bl' + s)), j: P2('bu' + s), t: P2('bp' + s) });
    const F = [front('L'), front('R')], K = [back('L'), back('R')], RJ = P2('root'), CJ = P2('chest'), HJ = P2('hips'), H = I.H, legH = J.fuL[1];
    // a pose: how the body stands. dy: lower, R: nose up (-) or down, C/H: bend of the chest and the hips, n/h: neck and head, fz/fy: where the front feet go, fp: their tilt, bz/by/bm/bp: the back feet, the hock and their tilt; sp: legs apart; tail: up
    const Z = { dy: 0, dz: 0, R: 0, C: 0, H: 0, n: 0, h: 0, fz: 0, fy: 0, fp: 0, bz: 0, by: 0, bm: 0, bp: 0, sp: 0, fs: 0, tl: 0, tc: 0, lid: 0, jaw: 0 };
    const D = cat ? { sit: { dy: -.045, R: -.72, C: .06, H: .02, n: .42, h: .3, fz: -.045, bz: .115, bm: -1.05, sp: .16, tl: .55, tc: -.1 }, lie: { dy: -.13, R: -.03, n: -.12, h: .12, fz: .075, fy: -.026, fp: -1.35, bz: .105, bm: -1.42, sp: .22, fs: .05, tl: .75, tc: -.05 }, sleep: { dy: -.133, R: .02, C: .05, n: .72, h: -.45, fz: .07, fy: -.026, fp: -1.35, bz: .105, bm: -1.42, sp: .24, fs: .05, tl: .8, tc: -.05, lid: 1 }, eat: { dy: -.045, R: .14, C: .1, n: .62, h: .3, fz: .02 } }
      : { sit: { dy: -.165, R: -.7, C: .05, H: .02, n: .38, h: .3, fz: -.115, bz: .27, bm: -1.05, sp: .2, tl: .5, tc: 0 }, lie: { dy: -.318, R: -.02, n: -.02, h: .06, fz: .215, fy: -.062, fp: -1.35, bz: .25, bm: -1.42, sp: .24, fs: .07, tl: .75, tc: .05 }, sleep: { dy: -.322, R: .03, C: .06, n: .78, h: -.5, fz: .2, fy: -.062, fp: -1.35, bz: .25, bm: -1.42, sp: .26, fs: .07, tl: .8, tc: .05, lid: 1 }, eat: { dy: -.05, R: .16, C: .12, n: 1.0, h: .05, fz: .04, bz: 0 } };
    const lk = cat ? 1 : legH / (.45 * S);                                                          // short legs: the body has less far to go down
    const cur = { ...Z }, st = { pose: 'stand', v: 0, ph: 0, t: Math.random() * 9, look: null, lookY: 0, lookP: 0, wag: cat ? 0 : .5, shake: 0, chew: 0, blink: 2, bl: 0, pant: 0, low: 0, turn: 0 };
    function pose(dt) {
      st.t += dt; const G = D[st.pose] || {}, k = 1 - Math.exp(-dt * (st.pose === 'stand' ? 6 : 4.5)); for (const n in Z) cur[n] = mix(cur[n], G[n] ?? 0, k); const c = cur, mv = st.pose === 'stand' ? cl(st.v / (.25 * S * (cat ? .5 : 1)), 0, 1) : 0, still = 1 - mv;
      // steps
      const sz = H / (cat ? .205 : .49), f = 1.05 / Math.sqrt(Math.max(.2, H)) * (.75 + .55 * Math.min(2.2, st.v / (Math.sqrt(H) * 1.1))), run = cl((st.v / Math.sqrt(H) - 1.7) / 1.1, 0, 1), duty = mix(.64, .42, run), stride = st.v / f * duty; st.ph = (st.ph + dt * f * mv) % 1;
      const foot = off => { const p = (st.ph + off) % 1; if (p < duty) return [0, stride * (.5 - p / duty), 0]; const u = (p - duty) / (1 - duty); return [Math.sin(u * Math.PI) * (.05 + .06 * run) * H / .49 * (cat ? 1.6 : 1) * 1.0, stride * (u * u * (3 - 2 * u) - .5), Math.sin(u * Math.PI) * 1.0]; };
      const br = Math.sin(st.t * (st.pose === 'sleep' ? 1.5 : 2.6)) * .004 * S * (cat ? .5 : 1), bob = Math.sin(st.ph * TAU * 2) * .009 * S * (cat ? .4 : 1) * mv * (1 + run), q = cat ? S : S * 1, dy = c.dy * q * (c.dy < 0 ? lk : 1) + bob - st.low * .12 * H, sh = st.shake > 0 ? Math.sin(st.t * 34) * Math.min(1, st.shake * 3) : 0; if (st.shake > 0) st.shake -= dt;
      const R = c.R + run * Math.sin(st.ph * TAU) * .05, C = c.C + run * Math.sin(st.ph * TAU + .8) * .09, Hh = c.H - run * Math.sin(st.ph * TAU + .8) * .12, r = [RJ[0] + dy, RJ[1] + c.dz * q];
      B.root.position.set(0, r[0], r[1]); B.root.rotation.set(R, 0, sh * .16); B.chest.rotation.set(C, st.turn * .22, sh * .1); B.hips.rotation.set(Hh, -st.turn * .22, -sh * .12); B.chest.scale.setScalar(1 + br / S * 2.2);
      const cj = (() => { const a = rot(sub(CJ, RJ), R); return [r[0] + a[0], r[1] + a[1]]; })(), hj = (() => { const a = rot(sub(HJ, RJ), R); return [r[0] + a[0], r[1] + a[1]]; })(), RC = R + C, RH = R + Hh;
      F.forEach((L, i) => { const p = mv > .001 ? foot(run > .5 ? (i ? .5 : 0) + .02 : i ? .75 : .25) : [0, 0, 0], a = rot(sub(L.j, CJ), RC), A = [cj[0] + a[0], cj[1] + a[1]], T = [L.t[0] + (c.fy * q) * (cat ? 1 : 1) + p[0] * mv, L.t[1] + c.fz * q * (cat ? 1 : 1) + p[1] * mv], w = two(A, T, len(L.u), len(L.l), 1), a1 = w[0] - ang(L.u), a2 = w[1] - ang(L.l);
        L.fu.rotation.set(a1 - RC, 0, (i ? -1 : 1) * c.fs - sh * .12); L.fl.rotation.set(a2 - a1, 0, 0); L.fp.rotation.set(c.fp + p[2] * .95 * mv - a2, 0, 0); });
      K.forEach((L, i) => { const p = mv > .001 ? foot(run > .5 ? (i ? 0 : .5) : i ? .5 : 0) : [0, 0, 0], a = rot(sub(L.j, HJ), RH), A = [hj[0] + a[0], hj[1] + a[1]], m = c.bm + p[2] * .42 * mv - p[1] * .5 * mv, T = [L.t[0] + c.by * q + p[0] * mv, L.t[1] + c.bz * q + p[1] * mv], mm = rot(L.m, m), hk = [T[0] - mm[0], T[1] - mm[1]], w = two(A, hk, len(L.u), len(L.l), -1), a1 = w[0] - ang(L.u), a2 = w[1] - ang(L.l);
        L.bu.rotation.set(a1 - RH, 0, (i ? -1 : 1) * c.sp); L.bm.rotation.set(a2 - a1, 0, 0); L.bl.rotation.set(m - a2, 0, (i ? 1 : -1) * c.sp * .5); L.bp.rotation.set(c.bp + p[2] * .7 * mv - m, 0, (i ? 1 : -1) * c.sp * .5); });
      // the head: looks where it is told, chews, pants, blinks
      const lk1 = st.look && st.pose !== 'sleep' && st.pose !== 'eat' ? st.look : [0, 0]; st.lookY = mix(st.lookY, cl(lk1[0], -1.1, 1.1), 1 - Math.exp(-dt * 5)); st.lookP = mix(st.lookP, cl(lk1[1], -.75, .5), 1 - Math.exp(-dt * 5));
      const chew = st.pose === 'eat' ? st.chew : 0, nod = Math.sin(st.ph * TAU * 2 + 1) * .035 * mv; B.neck.rotation.set(c.n - C * .5 + nod + st.lookP * .3 + chew * Math.sin(st.t * 7) * .07, st.lookY * .45 + sh * .3, 0); B.head.rotation.set(c.h - c.R * .15 - nod + st.lookP * .7, st.lookY * .5 + sh * .35, sh * .5);
      B.jaw.rotation.x = c.jaw + (chew ? .1 + .1 * Math.sin(st.t * 14) : 0) + st.pant * (.2 + .05 * Math.sin(st.t * 15)); tg.position.z = I.mouth[2] - J.jaw[2] - (cat ? .006 : .03 - .016 * st.pant) * S;
      for (const s of ['L', 'R']) { const g = s === 'L' ? 1 : -1; B['ear' + s].rotation.set((I.ear === 'up' ? -run * .3 : 0) + (cat ? .04 : .05) * Math.sin(st.t * 1.3 + g) * (Math.sin(st.t * .37 + g) > .8 ? 3 : .3) - st.low * .5, 0, g * ((I.ear === 'up' ? -.0 : bob * 4 / S) - st.low * .3) + sh * .5); }
      if ((st.blink -= dt) < 0) { st.blink = 1.8 + Math.random() * 4; st.bl = 1; } st.bl = Math.max(0, st.bl - dt * 6); const shut = Math.max(c.lid, Math.sin(Math.min(1, st.bl) * Math.PI), st.low * .35); for (const [u, l] of lids) { u.rotation.x = mix(cat ? -.92 : -1.2, .55, shut); l.rotation.x = Math.PI + mix(.62, .28, shut); }
      // the tail
      const wag = st.wag * (st.pose === 'sleep' ? 0 : 1), w = cat ? Math.sin(st.t * 1.7) * .22 : Math.sin(st.t * (9 + 5 * wag)) * .42 * wag; for (let i = 0; i < 4; i++) { const n = B['t' + i]; const dn = (cat ? [-1.0, .32, .55, .6] : { down: [-.55, -.25, -.35, -.3], mid: [-.45, -.05, .05, .1], up: [0, 0, 0, 0], plume: [0, 0, 0, 0], stub: [0, 0, 0, 0] }[I.tail])[i] * c.tl * 1.33;
        n.rotation.set((i === 0 ? -(c.R + Hh) * (cat ? .6 : .5) : 0) + dn + (cat ? .1 * Math.sin(st.t * 1.1 - i * .7) : -run * .15 + (I.tail === 'down' ? .13 * wag : 0)) + st.low * (cat ? -.3 : -.12), w * (i ? .55 : .8) * (1 + (cat ? i * .4 : 0)), 0); } }
    pose(0);
    return { root, mesh, I, S, st, B, U: mat.userData.U, pose, headH: (J.head[1] + (cat ? .075 : .16) * S), dispose() { for (const m of own) m.dispose(); mesh.skeleton.dispose(); if (root.parent) root.parent.remove(root); } };
  }
  return { make };
}
