/* Keeping your house clean. Every floor of every home gathers dust, stains and rubbish while time passes. You clean it spot by
   spot: sweep the dust with a Nigerian broom, mop the stains, pick up the rubbish into a black nylon. A cleaner you hire walks
   from spot to spot and does the same with the same moves. The hands really hold the broom and the mop (src/farmbody.js).
   What is saved: only when each floor was last clean (LIFE.hc, seconds), so a floor is n spots dirty = time passed / one spot's time. */
export const FULL_H = 8;   // hours until a clean floor is as dirty as it gets
export const DIRT = [{ n: 'dust', v: 'Sweep the dust', d: 2.7 }, { n: 'stain', v: 'Mop the stain', d: 3.1 }, { n: 'rubbish', v: 'Pick up the rubbish', d: 1.9 }];

export function createTidy(A) {
  const { THREE } = A, V3 = THREE.Vector3, cl = (v, a, b) => Math.max(a, Math.min(b, v)), sm = t => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); }, sec = () => Math.floor(Date.now() / 1000);
  const B = A.body(THREE), S = { key: '', R: null, L: [], max: 8, mode: '', act: null, N: [], onDone: null, net: null, did: 0, wait: 0, fresh: 0 };
  // ---------------------------------------------------------------- the pictures of dirt, and the tools
  const cv = (w, f) => { const c = document.createElement('canvas'); c.width = c.height = w; f(c.getContext('2d'), w); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const blob = (g, x, y, r, a, c) => { const q = g.createRadialGradient(x, y, 1, x, y, r); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
  let K = null;
  function kit() {
    if (K) return K; const rn = (a, b) => a + Math.random() * (b - a), flat = t => new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, fog: false }), M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .8, ...o });
    const dust = cv(256, g => { for (let i = 0; i < 46; i++) { const a = rn(0, 6.28), d = rn(0, 74); blob(g, 128 + Math.cos(a) * d, 128 + Math.sin(a) * d, rn(16, 46), .16, i % 3 ? '112,92,68' : '88,80,72'); }
      for (let i = 0; i < 420; i++) { const a = rn(0, 6.28), d = 100 * Math.sqrt(Math.random()); g.fillStyle = ['rgba(70,54,36,.8)', 'rgba(142,120,90,.8)', 'rgba(52,46,40,.7)'][i % 3]; const s = rn(.8, 3); g.fillRect(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, s, s * rn(.5, 1.2)); }
      g.lineWidth = 1.1; for (let i = 0; i < 12; i++) { const x = rn(60, 196), y = rn(60, 196); g.strokeStyle = 'rgba(40,32,26,.55)'; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + rn(-20, 20), y + rn(-20, 20), x + rn(-30, 30), y + rn(-30, 30), x + rn(-34, 34), y + rn(-34, 34)); g.stroke(); } });
    const stain = cv(256, g => { const put = (x, y, r, n) => { g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.283, q = r * (1 + .14 * Math.sin(a * 3 + n) + .08 * Math.sin(a * 7 + n * 2)); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); };
      put(122, 130, 78, 1); g.fillStyle = 'rgba(96,44,16,.5)'; g.fill(); g.strokeStyle = 'rgba(70,28,8,.6)'; g.lineWidth = 4; g.stroke(); put(112, 122, 44, 3); g.fillStyle = 'rgba(74,30,10,.35)'; g.fill();
      for (const [x, y, r] of [[208, 78, 13], [222, 112, 6], [42, 200, 11], [190, 212, 8], [58, 52, 7]]) { put(x, y, r, r); g.fillStyle = 'rgba(92,42,14,.55)'; g.fill(); } blob(g, 104, 104, 34, .22, '255,226,190'); });
    const mats = { dust: flat(dust), stain: flat(stain) }, plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    // rubbish: a crushed can, a pure water sachet, paper, a banana skin, a biscuit pack
    const can = new THREE.CylinderGeometry(.031, .031, .11, 12, 3), cp = can.attributes.position; for (let i = 0; i < cp.count; i++) if (Math.abs(cp.getY(i)) < .03) cp.setX(i, cp.getX(i) * .66 + .008); can.rotateZ(Math.PI / 2); can.translate(0, .03, 0); can.computeVertexNormals();
    const paper = new THREE.IcosahedronGeometry(.045, 1), pp = paper.attributes.position; for (let i = 0; i < pp.count; i++) { const h = 1 + .3 * Math.sin(pp.getX(i) * 190 + pp.getY(i) * 130 + pp.getZ(i) * 170); pp.setXYZ(i, pp.getX(i) * h, pp.getY(i) * h, pp.getZ(i) * h); } paper.translate(0, .04, 0); paper.computeVertexNormals();
    const bag = (w, d, h) => { const g = new THREE.BoxGeometry(w, h, d, 5, 1, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / w * 2, z = p.getZ(i) / d * 2; p.setY(i, p.getY(i) * (1.25 - .9 * Math.max(x * x, z * z)) + .004 * Math.sin(x * 9 + z * 7)); } g.translate(0, h / 2, 0); g.computeVertexNormals(); return g; };
    const peel = new THREE.BufferGeometry(); { const P = [], I = []; for (let k = 0; k < 4; k++) { const a = k * 1.57 + .3, n = P.length / 3; for (let j = 0; j <= 5; j++) { const t = j / 5, r = t * .1, y = .03 * Math.cos(t * 2.2) + .005, w = .017 * (1 - t * .8); for (const s of [-1, 1]) P.push(Math.cos(a) * r - Math.sin(a) * w * s, Math.max(.004, y), Math.sin(a) * r + Math.cos(a) * w * s); if (j < 5) { const q = n + j * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } } peel.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); peel.setIndex(I); peel.computeVertexNormals(); }
    const junk = [[can, M(0xc9252b, { metalness: .5, roughness: .35 })], [can, M(0x1f8a4c, { metalness: .5, roughness: .35 })], [bag(.15, .1, .028), M(0xbfd9ee, { transparent: true, opacity: .75, roughness: .2 })], [paper, M(0xe9e6da)], [peel, M(0xe0b428, { side: THREE.DoubleSide })], [bag(.13, .08, .02), M(0xe07a1c, { roughness: .35, metalness: .2 })]];
    // the broom: palm sticks tied at the top, fanning out (its grip is the origin, the sticks go down -Y)
    const broom = new THREE.Group(); { const P = [], C = [], c = new THREE.Color(), one = new THREE.CylinderGeometry(.0034, .0024, .66, 4, 1); const geo = []; for (let i = 0; i < 84; i++) { const a = i * 2.4, r = Math.sqrt(i / 84), g = one.clone(); g.translate(0, -.33, 0); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const y = Math.max(0, -p.getY(k)), f = .013 + .078 * Math.pow(y / .66, 1.25); p.setX(k, p.getX(k) + Math.cos(a) * r * f * 1.5); p.setZ(k, p.getZ(k) + Math.sin(a) * r * f * .6); } geo.push([g, .8 + .4 * ((i * 37) % 10) / 10]); }
      for (const [g, k] of geo) { const q = g.toNonIndexed().attributes.position; for (let i = 0; i < q.count; i++) { P.push(q.getX(i), q.getY(i), q.getZ(i)); c.setRGB(.62 * k, .45 * k, .2 * k); C.push(c.r, c.g, c.b); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
      const tie = new THREE.Mesh(new THREE.CylinderGeometry(.021, .025, .15, 12), M(0xb3261e)); tie.position.y = -.03; broom.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: THREE.DoubleSide })), tie); }
    // the mop: a long handle and wet strings (its foot is the origin)
    const mop = new THREE.Group(), strings = new THREE.Group(); { const h = new THREE.Mesh(new THREE.CylinderGeometry(.0125, .0125, 1.3, 10), M(0x2f7fd0, { roughness: .35 })); h.position.y = .72; const hub = new THREE.Mesh(new THREE.CylinderGeometry(.03, .045, .07, 12), M(0xf2f2f2)); hub.position.y = .075; mop.add(h, hub);
      const w = M(0xe6e2d6, { roughness: 1 }); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .05 + .1 * Math.sqrt(i / 26), cu = new THREE.QuadraticBezierCurve3(new V3(Math.cos(a) * .02, .07, Math.sin(a) * .02), new V3(Math.cos(a) * r * .8, .05, Math.sin(a) * r * .8), new V3(Math.cos(a) * r, .008, Math.sin(a) * r)); strings.add(new THREE.Mesh(new THREE.TubeGeometry(cu, 5, .0075, 5), w)); } mop.add(strings); }
    const bucket = new THREE.Group(); { const b = new THREE.Mesh(new THREE.CylinderGeometry(.15, .115, .26, 24, 1, true), M(0xd8362f, { roughness: .4, side: THREE.DoubleSide })); b.position.y = .13; const w = new THREE.Mesh(new THREE.CircleGeometry(.137, 24).rotateX(-Math.PI / 2), M(0x8fb6c4, { roughness: .08, metalness: .1 })); w.position.y = .19; const f = new THREE.Mesh(new THREE.CircleGeometry(.116, 24).rotateX(Math.PI / 2), M(0xd8362f)); f.position.y = .003; const hd = new THREE.Mesh(new THREE.TorusGeometry(.15, .005, 6, 24, Math.PI), M(0xdddddd, { metalness: .6, roughness: .3 })); hd.position.y = .25; hd.rotation.x = 1.2; bucket.add(b, w, f, hd); }
    const sack = new THREE.Group(); { const g = new THREE.SphereGeometry(.13, 16, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = y > .04 ? 1 - (y - .04) * 7.5 : 1, a = Math.atan2(p.getZ(i), p.getX(i)); p.setXYZ(i, p.getX(i) * Math.max(.16, k) * (1 + .06 * Math.sin(a * 7)), y * 1.35, p.getZ(i) * Math.max(.16, k) * (1 + .06 * Math.sin(a * 7))); } g.translate(0, -.19, 0); g.computeVertexNormals(); sack.add(new THREE.Mesh(g, M(0x15161a, { roughness: .32 }))); }
    const all = [broom, mop, bucket, sack]; for (const o of all) o.traverse(q => { if (q.isMesh) { q.castShadow = true; q.receiveShadow = true; } });
    // little sparkles and dust puffs
    const dot = cv(32, g => { const q = g.createRadialGradient(16, 16, 1, 16, 16, 15); q.addColorStop(0, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 32, 32); }), star = cv(64, g => { g.translate(32, 32); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 6 : 30; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); });
    const pin = new THREE.SpriteMaterial({ map: cv(64, g => { g.fillStyle = '#F2B705'; g.beginPath(); g.moveTo(32, 58); g.lineTo(10, 24); g.lineTo(54, 24); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 4; g.lineJoin = 'round'; g.stroke(); }), transparent: true, depthTest: false, fog: false });
    return K = { mats, plane, junk, broom, mop, bucket, sack, dot, star, pin };
  }
  const toolset = () => { const k = kit(), t = { broom: k.broom.clone(true), mop: k.mop.clone(true), bucket: k.bucket.clone(true), sack: k.sack.clone(true) }; for (const n in t) t[n].visible = false; return t; };
  // bits: puffs of dust, drops, sparkles
  const BITS = [];
  function bit(kind, p, v, col, life, size) { const k = kit(); let b = BITS.find(q => !q.on); if (!b) { if (BITS.length >= 60) return; b = { s: new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, fog: false })) }; BITS.push(b); } const m = b.s.material; m.map = kind === 'star' ? k.star : k.dot; m.color.set(col); m.needsUpdate = true; if (S.R && b.s.parent !== S.R.scene) S.R.scene.add(b.s); Object.assign(b, { on: 1, kind, p: p.clone(), v: v.clone(), t: 0, life, size }); b.s.visible = true; }
  function bitsTick(dt) { for (const b of BITS) { if (!b.on) continue; b.t += dt; const k = b.t / b.life; if (k >= 1) { b.on = 0; b.s.visible = false; continue; } if (b.kind === 'drop') b.v.y -= 6 * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < .02) b.p.y = .02; b.s.position.copy(b.p); b.s.material.opacity = (b.kind === 'dust' ? .35 : .9) * (1 - k); b.s.scale.setScalar(b.size * (b.kind === 'dust' ? 1 + k * 2 : b.kind === 'star' ? Math.sin(k * 3.14) + .1 : 1)); } }
  const shine = (x, z) => { for (let i = 0; i < 6; i++) bit('star', new V3(x + (Math.random() - .5) * .6, .05 + Math.random() * .25, z + (Math.random() - .5) * .6), new V3(0, .25, 0), i % 2 ? '#fff6c8' : '#bfe9ff', .7 + Math.random() * .5, .11); };

  // ---------------------------------------------------------------- where people can stand: the floor as squares, from where you came in
  function grid(R) { const G = R.grid, C = .25, x0 = G ? G.x0 : R.bounds.x0, z0 = G ? G.z0 : R.bounds.z0, w = G ? G.gw * G.CS : R.bounds.x1 - x0, d = G ? G.gd * G.CS : R.bounds.z1 - z0, gw = Math.ceil(w / C), gd = Math.ceil(d / C), ok = new Uint8Array(gw * gd);
    for (let j = 0; j < gd; j++) for (let i = 0; i < gw; i++) if (R.free(x0 + (i + .5) * C, z0 + (j + .5) * C, .24)) ok[j * gw + i] = 1;
    const at = (x, z) => { const i = Math.floor((x - x0) / C), j = Math.floor((z - z0) / C); let best = -1, bd = 1e9; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= gw || q >= gd || !ok[q * gw + p]) continue; const e = a * a + b * b; if (e < bd) { bd = e; best = q * gw + p; } } return best; };
    const o = { gw, gd, x0, z0, C, ok, at, pt: n => ({ x: x0 + (n % gw + .5) * C, z: z0 + (Math.floor(n / gw) + .5) * C }) };
    o.flood = s => { const d = new Int32Array(gw * gd).fill(-1); if (s < 0) return d; d[s] = s; const q = [s]; for (let h = 0; h < q.length; h++) { const c = q[h], i = c % gw, j = (c - i) / gw; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const p = i + a, r = j + b; if (p < 0 || r < 0 || p >= gw || r >= gd) continue; const n = r * gw + p; if (!ok[n] || d[n] >= 0 || (a && b && (!ok[j * gw + p] || !ok[r * gw + i]))) continue; d[n] = c; q.push(n); } } o.order = q; return d; };
    o.path = (a, b) => { const s = at(a.x, a.z), e = at(b.x, b.z); if (s < 0 || e < 0) return [b]; const d = o.flood(s); if (d[e] < 0) return null; const L = []; for (let c = e; c !== s; c = d[c]) L.push(o.pt(c)); L.reverse(); const out = []; let q = a, i = 0;   // straight lines where the way is clear
      const clear = (p, r) => { const n = Math.ceil(Math.hypot(r.x - p.x, r.z - p.z) / .1); for (let k = 1; k <= n; k++) if (!R.free(p.x + (r.x - p.x) * k / n, p.z + (r.z - p.z) * k / n, .2)) return false; return true; };
      while (i < L.length) { let j = i; while (j + 1 < L.length && j - i < 24 && clear(q, L[j + 1])) j++; q = L[j]; out.push(q); i = j + 1; } return out; };
    return o; }

  // ---------------------------------------------------------------- how dirty: per floor, from the time it was last clean
  const hc = () => { const l = A.life(); return l.hc || (l.hc = {}); };
  const maxOf = area => cl(Math.round(area / 7), 4, 14), stepS = max => FULL_H * 3600 / max;
  // before a floor has ever been cleaned it is about half dirty; after that it follows the clock
  const pctOf = k => { const t = hc()[k]; return t ? Math.round(100 * (1 - cl((sec() - t) / (FULL_H * 3600), 0, 1))) : 45; };
  function setLeft(k, left, max) { hc()[k] = sec() - Math.round(left * stepS(max)); A.save(); }
  function cleanAll(keys) { for (const k of keys) hc()[k] = sec(); A.save(true); if (S.key && keys.includes(S.key) && S.mode === 'mine') { for (const s of S.L) gone(s); S.L = []; S.left0 = 0; } }

  function gone(s, sparkle) { if (s.m && s.m.parent) s.m.parent.remove(s.m); if (s.pin && s.pin.parent) s.pin.parent.remove(s.pin); s.off = true; if (S.R && S.R.spots) { const i = S.R.spots.indexOf(s.sp); if (i >= 0) S.R.spots.splice(i, 1); } if (sparkle) shine(s.x, s.z); }
  function add(x, z, k, i) { const Q = kit(), s = { x, z, k, i, w: 1 }; let m;
    if (k < 2) { m = new THREE.Mesh(Q.plane, Q.mats[k ? 'stain' : 'dust'].clone()); const q = k ? .6 + Math.random() * .3 : .8 + Math.random() * .4; m.scale.set(q, 1, q); m.position.set(x, .014 + i * .0006, z); m.rotation.y = Math.random() * 6; m.renderOrder = 1; }
    else { m = new THREE.Group(); m.position.set(x, .004, z); const n = 3, o = Math.floor(Math.random() * 6); for (let j = 0; j < n; j++) { const [g, mt] = Q.junk[(o + j * (1 + o % 2)) % Q.junk.length], q = new THREE.Mesh(g, mt), a = j * 2.1 + o; q.position.set(Math.cos(a) * .13, 0, Math.sin(a) * .13); q.rotation.y = a * 2; q.castShadow = true; q.receiveShadow = true; m.add(q); } }
    s.m = m; S.R.scene.add(m); s.sp = { x, z, r: 1.15, home: true, tidy: true, label: () => `${DIRT[k].v}${S.L.length > 1 ? ` · ${S.L.length} dirty places left` : ' · the last one'}`, act: () => start(s) }; S.L.push(s); return s; }
  const wire = () => { const P = S.R.spots || (S.R.spots = []); for (const s of S.L) if (!s.off && !P.includes(s.sp)) P.push(s.sp); };

  // you came into a house: put the dirt on the floor
  function enter(R, key, mode, n, list, ok) {
    leave(); S.key = key; S.R = R; S.mode = mode; S.did = 0; S.G = grid(R); const st = S.G.at(A.player.x, A.player.z); S.G.flood(st); const reach = S.G.order || [], area = reach.length * S.G.C * S.G.C; S.max = maxOf(area);
    if (list) { list.forEach((q, i) => { if (q) add(q[0], q[1], q[2], i); }); wire(); return; }
    if (mode === 'mine') { const t = hc()[key]; if (!t) { n = Math.round(S.max * .55); setLeft(key, n, S.max); } else n = cl(Math.floor((sec() - t) / stepS(S.max) + .02), 0, S.max); }
    let tries = 0, gap = Math.max(1, Math.sqrt(area / Math.max(1, n)) * .62), fl = 0; const near = (R.spots || []).filter(s => s.label && !s.tidy);
    while (S.L.length < n && tries++ < 900 && reach.length) { const p = S.G.pt(reach[Math.floor(Math.random() * reach.length)]), x = p.x + (Math.random() - .5) * .15, z = p.z + (Math.random() - .5) * .15; if (tries % 150 === 0) gap *= .75;
      if (!R.free(x, z, .32) || ok && !ok(x, z) || S.L.some(d => Math.hypot(d.x - x, d.z - z) < gap) || (tries < 600 && near.some(d => Math.hypot(d.x - x, d.z - z) < .95))) continue; add(Math.round(x * 100) / 100, Math.round(z * 100) / 100, fl++ % 5 === 4 ? 1 : [0, 2, 0, 1, 2][fl % 5], S.L.length); }
    wire(); S.left0 = S.L.length;
    if (mode === 'mine' && S.L.length) A.say(S.L.length >= S.max * .7 ? `Your house dirty well well! ${S.L.length} places to clean. Walk to one and press the button.` : `${S.L.length} dirty place${S.L.length > 1 ? 's' : ''} for this floor. House is ${pctOf(key)}% clean.`, 3.6);
  }
  function leave() { if (S.act) stop(); for (const n of [...S.N]) npcOff(n, true); for (const s of S.L) gone(s); S.L = []; if (S.tools) for (const n in S.tools) { const o = S.tools[n]; if (o.parent) o.parent.remove(o); } for (const b of BITS) { b.on = 0; b.s.visible = false; if (b.s.parent) b.s.parent.remove(b.s); } S.key = ''; S.R = null; S.mode = ''; S.G = null; }

  // ---------------------------------------------------------------- the moves: b is a body {obj, D, rest, yaw, y}; k the kind of dirt; t 0..1 through the work; w how much of it shows
  const Mx = new THREE.Matrix4(), v0 = new V3();
  function pose(b, T, s, t, w, clock, R) {
    for (const n in T) { T[n].visible = false; if (T[n].parent !== R.scene) R.scene.add(T[n]); }
    const s0 = B.on(b), k = s0.k, F = s0.F, Rr = s0.R, U = B.UP, AD = B.add, to = new V3(s.x, 0, s.z), at = (f, r, u) => AD(s0.P, F, f * k, Rr, r * k, U, u * k), dF = cl((to.x - s0.P.x) * F.x + (to.z - s0.P.z) * F.z, .3, 1.1) / k;
    if (s.k === 0) {   // sweeping: bent low as we do at home, the short broom swinging across, the other hand behind the back
      const a = clock * 5.4, sw = Math.sin(a), lift = Math.max(0, Math.cos(a)) * .035; B.bend(.1 * w, .95 * w, sw * .16 * w, .5); const foot = at(cl(dF, .45, .75) + .02 * Math.cos(a), sw * .3 + .06, .012 + lift), want = at(.34, .2 + sw * .1, .62);
      B.hand('Right', want, AD(v0, F, .75, Rr, -.45, U, -.25), AD(v0, Rr, -1, F, -.2), w); B.curl('Right', 1.35 * w); const grip = B.palm('Right'), L = grip.distanceTo(foot), d = grip.clone().sub(foot).normalize(), X = Rr.clone().negate(), Z = X.clone().cross(d).normalize(); X.copy(d).cross(Z).normalize();   // the broom hangs from the palm, where the hand really is
      const o = T.broom; o.visible = w > .3; o.scale.set(k, L / .63, k); o.position.copy(grip).addScaledVector(d, .03 * o.scale.y); o.quaternion.setFromRotationMatrix(Mx.makeBasis(X, d, Z)); B.hand('Left', at(-.13, -.05, .98), AD(v0, Rr, .9, U, .25), AD(v0, F, 1, U, .1), w); B.curl('Left', .5 * w);
      if (w > .7 && Math.random() < .22) bit('dust', AD(foot, Rr, sw * .06), AD(v0, Rr, sw * .5, U, .25, F, .2), '#b7a283', .8, .09); }
    else if (s.k === 1) {   // mopping: two hands on the long handle, pushing and pulling, the strings dragging behind
      const a = clock * 3.6, p = Math.sin(a), q = Math.cos(a); B.bend(.045 * w, (.3 + .13 * p) * w, .1 * q * w, .55); const foot = at(cl(dF, .55, .85) + .2 * p, .12 * Math.sin(a * .5), 0), top = at(.2 + .1 * p, .1, 1.22), d = top.clone().sub(foot).normalize(), X = Rr.clone().negate(), Z = X.clone().cross(d).normalize(); X.copy(d).cross(Z).normalize();
      const o = T.mop; o.visible = w > .3; o.position.copy(foot); o.quaternion.setFromRotationMatrix(Mx.makeBasis(X, d, Z)); o.scale.setScalar(k); const st = o.children[2]; if (st) { st.quaternion.copy(o.quaternion).invert(); st.position.set(0, 0, 0); st.scale.set(1, 1, 1 + .5 * Math.abs(q)); }
      B.hand('Right', AD(foot, d, 1.2 * k), AD(v0, Rr, -.9, F, .4), AD(v0, F, .3, Rr, -.4, U, -.6), w); B.curl('Right', 1.35 * w); B.hand('Left', AD(foot, d, .84 * k), AD(v0, Rr, .85, F, .5), AD(v0, F, .5, Rr, .5, U, -.2), w); B.curl('Left', 1.35 * w);
      const c = T.bucket; c.visible = w > .1; const bp = s.bk || (s.bk = [.62, -.62].map(r => AD(s0.P, Rr, r, F, .1)).find(p => R.free(p.x, p.z, .16)) || AD(s0.P, Rr, .55, F, -.3)); c.position.set(bp.x, 0, bp.z); c.scale.setScalar(1);
      if (w > .7 && Math.random() < .2) bit('drop', AD(foot, U, .05), AD(v0, Rr, (Math.random() - .5) * .8, U, .7, F, p * .4), '#cfeaf5', .45, .022); }
    else {   // rubbish: down to it, into the black nylon in the other hand, three times
      const n = s.m.children.length || 1, u = cl(t, 0, .999) * n, j = Math.floor(u), f = u - j, dn = f < .45 ? sm(f / .4) : 1 - sm((f - .5) / .4), it = s.m.children[j]; B.bend((.12 + .13 * dn) * w, (.5 + .55 * dn) * w, 0, .35); const sk = T.sack; sk.visible = w > .3; sk.position.copy(at(.3, -.34, .66 - .12 * dn)); sk.scale.setScalar(k * (1 + .08 * j));
      B.hand('Left', AD(sk.position, U, .02), AD(v0, F, .6, U, -.5, Rr, .3), AD(v0, Rr, .9, U, -.2), w); B.curl('Left', 1.25 * w); const ip = it ? s.m.localToWorld((it.userData.p0 || (it.userData.p0 = it.position.clone())).clone()) : to, low = AD(ip, U, .075), mouth = AD(sk.position, U, .09, Rr, .05), P = f < .45 ? mouth.clone().lerp(low, dn) : low.clone().lerp(mouth, 1 - dn); P.addScaledVector(U, .12 * Math.sin(Math.PI * dn) * (f > .45 ? 1 : .3));
      B.hand('Right', P, AD(v0, F, .5, U, -.85), AD(v0, F, -.45, U, -.4, Rr, -.4), w); B.curl('Right', f > .4 && f < .92 ? 1.0 * w : .3 * w); s.m.children.forEach((q, i) => { q.visible = i > j || (i === j && f < .9); }); if (it && f >= .42 && f < .9) { const p = B.palm('Right'); it.position.copy(s.m.worldToLocal(p.addScaledVector(U, -.05))); } }
  }
  // ---------------------------------------------------------------- you clean
  const taken = (s, me) => S.N.some(n => n !== me && n.s === s && n.st !== 'home');
  function start(s) { if (S.act || s.off || A.busy()) return; if (taken(s)) { A.say('The cleaner dey do this one already.', 2); return; } A.quiet(); if (!S.tools) S.tools = toolset();
    const p = A.player, dx = s.x - p.x, dz = s.z - p.z, d = Math.hypot(dx, dz) || 1, want = s.k === 2 ? .5 : .68; let g = null; for (const e of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1]) { const a = Math.atan2(-dx, -dz) + e, x = s.x + Math.sin(a) * want, z = s.z + Math.cos(a) * want; if (S.R.free(x, z, .24)) { g = { x, z }; break; } } void d;
    if (!g) g = { x: p.x, z: p.z }; S.act = { s, g, t: 0, w: 0, clock: 0, d: DIRT[s.k].d, st: 'go', go: 0 }; p.speed = 0; }
  function stop() { const a = S.act; if (!a) return; S.act = null; if (S.tools) for (const n in S.tools) S.tools[n].visible = false; if (!a.s.off && a.s.k === 2) a.s.m.children.forEach(q => { q.visible = true; if (q.userData.p0) q.position.copy(q.userData.p0); }); if (!a.s.off && a.s.k < 2) a.s.m.material.opacity = 1; }
  // one frame of your work (the game calls this in place of walking)
  function act(dt) { const a = S.act, p = A.player, s = a.s; const [f, r] = A.input(); if (a.st !== 'out' && a.w > .5 && Math.hypot(f, r) > .5) { a.st = 'out'; a.cut = 1; }
    const yaw = Math.atan2(s.x - p.x, s.z - p.z); let sp = 0;
    if (a.st === 'go') { a.go += dt; const dx = a.g.x - p.x, dz = a.g.z - p.z, d = Math.hypot(dx, dz); if (d < .05 || a.go > 1.6) { a.st = 'do'; } else { sp = Math.min(1.3, d * 6); const q = Math.min(d, sp * dt); p.x += dx / d * q; p.z += dz / d * q; p.yaw = A.lerpA(p.yaw, d > .25 ? Math.atan2(dx, dz) : yaw, Math.min(1, dt * 9)); } }
    if (a.st !== 'go') { p.yaw = A.lerpA(p.yaw, yaw, Math.min(1, dt * 10)); a.clock += dt; }
    if (a.st === 'do') { a.w = Math.min(1, a.w + dt * 4); if (a.w > .6) a.t += dt; if (s.k < 2) s.m.material.opacity = cl(1.12 - a.t / a.d, 0, 1); if (a.t >= a.d) { a.st = 'out'; finish(s); } } else if (a.st === 'out') { a.w -= dt * 4.5; if (a.w <= 0) { stop(); p.speed = 0; A.stand(dt, 0); return; } }
    p.speed = sp; A.stand(dt, sp); if (a.w > .01) pose(A.hero(), S.tools, s, a.t / a.d, sm(a.w), a.clock, S.R); }
  function finish(s) { gone(s, true); S.L = S.L.filter(q => q !== s); S.did++; A.beep(); const n = S.L.length;
    if (S.mode === 'mine') { setLeft(S.key, n, S.max); if (!n) A.done(S.key, S.did); else A.say(`${n} remain`, 1.3); } else if (A.spot) A.spot(S.mode, s, n); }

  // ---------------------------------------------------------------- the hired cleaner: comes in by the door, does every spot, goes
  function npcOn(team, onDone) { if (!S.R || S.N.length) return false; const R = S.R, M = R.marks || {}, sp = M.door || M.exit || M.spawn || M.up || M.lift || R.spawn || R.exit; let d = sp && Number.isFinite(sp.x) && Math.abs(sp.x) < 500 ? sp : { x: A.player.x, z: A.player.z }; const c = S.G.at(d.x, d.z); if (c >= 0) d = S.G.pt(c);
    for (const who of team) { const f = A.person(R, who, d); if (!f) continue; if (S.N.length) f.root.visible = false; S.N.push({ f, who, door: d, st: 'think', w: 0, t: 0, clock: 0, k: who.k || 1, T: toolset(), s: null, n: 0, v: 0, late: S.N.length * 1.6 }); } S.onDone = onDone; return S.N.length > 0; }
  function npcOff(n, cut) { S.N = S.N.filter(q => q !== n); for (const q in n.T) if (n.T[q].parent) n.T[q].parent.remove(n.T[q]); A.unperson(n.f); if (!S.N.length && S.onDone) { const f = S.onDone; S.onDone = null; f(!!cut); } }
  function npcTick(n, dt) { const r = n.f.root; if (n.late > 0) { n.late -= dt; if (n.late > 0) return; r.visible = true; } if (S.L.length === 0 && n.st !== 'home' && n.st !== 'out') { n.st = 'home'; n.path = null; if (n === S.N[0]) A.say(`${n.who.n}: "${n.who.f ? 'Madam' : 'Oga'} work, I don finish. Everywhere dey shine!"`.replace(/^(.*?): "(Madam|Oga) work, /, '$1: "'), 3.4); }
    if (n.st === 'think') { const from = r.position; let best = null, bd = 1e9; for (const s of S.L) { if ((S.act && S.act.s === s) || taken(s, n)) continue; const d = Math.hypot(s.x - from.x, s.z - from.z); if (d < bd) { bd = d; best = s; } } n.s = best; if (!best) { n.w = Math.max(0, n.w - dt * 5); walk(n, 0, dt); return; }
      const want = best.k === 2 ? .5 : .68, a0 = Math.atan2(from.x - best.x, from.z - best.z); let g = null; for (const e of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1]) { const x = best.x + Math.sin(a0 + e) * want, z = best.z + Math.cos(a0 + e) * want; if (S.R.free(x, z, .24)) { g = { x, z }; break; } } n.path = S.G.path(from, g || best) || [g || best]; n.st = 'go'; }
    if (n.st === 'go' || n.st === 'home') { if (n.st === 'home' && !n.path) n.path = S.G.path(r.position, n.door) || [n.door]; const g = n.path[0]; if (n.st === 'go' && n.s.off) { n.st = 'think'; return; }
      if (!g) { if (n.st === 'home') { npcOff(n); return; } n.st = 'do'; n.t = 0; n.clock = 0; } else { const dx = g.x - r.position.x, dz = g.z - r.position.z, d = Math.hypot(dx, dz), px = A.player.x - r.position.x, pz = A.player.z - r.position.z, block = Math.hypot(px, pz) < .55 && (px * dx + pz * dz) > 0, sp = block ? .35 : 1.25 * n.k; if (d < .06) n.path.shift(); else { const q = Math.min(d, sp * dt); r.position.x += dx / d * q; r.position.z += dz / d * q; r.rotation.y = A.lerpA(r.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 8)); } walk(n, sp, dt); return; } }
    if (n.st === 'do' || n.st === 'end') { const s = n.s, D = DIRT[s.k].d / n.k; r.rotation.y = A.lerpA(r.rotation.y, Math.atan2(s.x - r.position.x, s.z - r.position.z), Math.min(1, dt * 10)); n.clock += dt * n.k; walk(n, 0, dt);
      if (n.st === 'do') { n.w = Math.min(1, n.w + dt * 4); if (n.w > .6) n.t += dt; if (s.k < 2 && !s.off) s.m.material.opacity = cl(1.12 - n.t / D, 0, 1); if (n.t >= D || s.off) { n.st = 'end'; if (!s.off) { gone(s, true); S.L = S.L.filter(q => q !== s); n.n++; if (S.mode === 'mine') setLeft(S.key, S.L.length, S.max); } } } else { n.w -= dt * 4.5; if (n.w <= 0) { n.w = 0; for (const q in n.T) n.T[q].visible = false; n.st = 'think'; return; } }
      pose({ obj: n.f.inner, D: n.f.D, rest: n.f.rest, yaw: r.rotation.y, y: 0 }, n.T, s, n.t / D, sm(n.w), n.clock, S.R); } }
  function walk(n, v, dt) { n.v += ((v > .1 ? 1 : 0) - n.v) * Math.min(1, dt * 8); n.f.aw.setEffectiveWeight(n.v); n.f.ai.setEffectiveWeight(1 - n.v); n.f.aw.timeScale = v > .1 ? v / 1.25 : 1; n.f.mixer.update(dt); }

  // ---------------------------------------------------------------- every frame
  function pre() { B.restore(); }
  function tick(dt) {
    const w = A.where(); if (!w) { if (S.key) leave(); S.wait = 0; return; }
    if (w.key !== S.key || w.R !== S.R || w.mode !== S.mode) { if (A.busy()) return; if ((S.wait += dt) < .35) return; S.wait = 0; enter(w.R, w.key, w.mode, w.n, w.list, w.ok); return; }
    if ((S.fresh -= dt) < 0) { S.fresh = .5; wire(); pins(); }
    for (const n of [...S.N]) npcTick(n, dt); bitsTick(dt); const y = 0.62 + Math.sin(performance.now() / 260) * .05; for (const s of S.L) if (s.pin) s.pin.position.y = y;
  }
  // once you have started to clean, a small yellow arrow hangs over what is left
  function pins() { const on = S.did > 0 || S.mode !== 'mine'; for (const s of S.L) { if (on && !s.pin) { s.pin = new THREE.Sprite(kit().pin); s.pin.scale.set(.16, .16, 1); s.pin.position.set(s.x, .62, s.z); s.pin.renderOrder = 5; S.R.scene.add(s.pin); } if (s.pin) s.pin.visible = on && !(S.act && S.act.s === s) && !taken(s); } }
  const byIndex = i => { const s = S.L.find(q => q.i === i); if (s) { gone(s, true); S.L = S.L.filter(q => q !== s); if (S.mode === 'mine') setLeft(S.key, S.L.length, S.max); } return S.L.length; };
  return { grid, tick, pre, act, stop, busy: () => !!S.act, prompt: () => S.act ? 'Cleaning… move to stop' : '', pct: pctOf, cleanAll, npcOn, npcBusy: () => S.N.length > 0, left: () => S.L.length, spots: () => S.L.map(s => [s.x, s.z, s.k]), renumber: () => S.L.forEach((s, i) => { s.i = i; }), byIndex, key: () => S.key, mode: () => S.mode, kit, get S() { return S; } };
}
