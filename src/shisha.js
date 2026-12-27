/* Shisha: the pot, and everybody who smokes it (you, your friends in the game, other players, people in the clubs).
   All built here, so nothing is downloaded. Every smoker has their own pipe on their own hose: the hand brings it to the
   mouth, the coal glows while they pull, then the smoke leaves the mouth and drifts away.
   Works on any body after its normal moves (any mixer): smoker.post(dt). Smoke is a small pool of sprites with a cap for phones. */
export function createShisha(A) {
  const { THREE, room } = A, V = THREE.Vector3, Q = THREE.Quaternion, PI = Math.PI, UP = new V(0, 1, 0), v3 = (x, y, z) => new V(x, y, z);
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), ss = u => { u = cl(u, 0, 1); return u * u * (3 - 2 * u); };
  const add = (o, ...p) => { const r = o.clone(); for (let i = 0; i < p.length; i += 2) r.addScaledVector(p[i], p[i + 1]); return r; }, dirOf = (...p) => add(new V(), ...p).normalize();
  const wp = b => b.getWorldPosition(new V()), wq = b => b.getWorldQuaternion(new Q());
  const SEAT_Y = .43, PORT_Y = .3, MAXP = 3;
  // one, two or three pipes: a pouf for each pipe. pot: where the pot stands on the piece, seats: the poufs [x, z], rug: its size
  const ring3 = [0, 1, 2].map(i => [Math.sin(i * PI * 2 / 3) * .95, Math.cos(i * PI * 2 / 3) * .95 - .2]);
  const SETS = { shisha_1: { pot: [0, -.52], seats: [[0, .43]], rug: 0, glass: 0x6a1fa8, water: 0x3a1266 }, shisha_2: { pot: [0, 0], seats: [[0, .95], [0, -.95]], rug: .56, glass: 0x0f8a5a, water: 0x06402a }, shisha_3: { pot: [0, -.2], seats: ring3, rug: 1.0, glass: 0xb3142c, water: 0x5a0814 } };
  const FLAV = [['Mint', 0xffffff], ['Double apple', 0xffc9c2], ['Blueberry', 0xb9c8ff], ['Zobo', 0xf3a8d8], ['Owambe gold', 0xffe08a]];

  // ---------------------------------------------------------------- the model
  const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const lathe = (P, n = 28) => new THREE.LatheGeometry(P.map(p => new THREE.Vector2(p[0], p[1])), n);
  function merge(L) { const P = [], N = [], U = []; for (let g of L) { if (g.index) g = g.toNonIndexed(); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); U.push(...g.attributes.uv.array); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return g; }
  let K = null; const kit = () => K || (K = (() => {
    const std = (color, roughness, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });
    // ankara cloth for the poufs: orange suns on deep blue
    const cloth = cv(1024, 256, (g, w, h) => { g.fillStyle = '#16356e'; g.fillRect(0, 0, w, h); const sun = (x, y, r) => { for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI; g.fillStyle = i % 2 ? '#f08a1c' : '#f7c948'; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, a, a + PI / 8); g.fill(); } for (const [q, c] of [[.62, '#16356e'], [.48, '#c8372d'], [.3, '#f7e6c4'], [.14, '#16356e']]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r * q, 0, 7); g.fill(); } };
      for (let i = 0; i < 8; i++) sun((i + .5) * w / 8, h * .62, 50); g.fillStyle = '#c8372d'; g.fillRect(0, 0, w, h * .34); g.fillStyle = '#f7c948'; g.fillRect(0, h * .34, w, 6); g.fillRect(0, h * .92, w, 6); g.strokeStyle = 'rgba(247,201,72,.75)'; g.lineWidth = 5; for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo((i + .5) * w / 16, 0); g.lineTo((i + .5) * w / 16, h * .34); g.stroke(); } });
    const rug = cv(512, 512, (g, w) => { const c = w / 2, ring = (r, col) => { g.fillStyle = col; g.beginPath(); g.arc(c, c, r, 0, 7); g.fill(); }; ring(256, '#c9a24a'); ring(244, '#5a1220'); for (let i = 0; i < 36; i++) { const a = i / 36 * 2 * PI; g.fillStyle = i % 2 ? '#d9b25c' : '#e9dcc0'; g.save(); g.translate(c + Math.cos(a) * 218, c + Math.sin(a) * 218); g.rotate(a + PI / 4); g.fillRect(-9, -9, 18, 18); g.restore(); } ring(192, '#d9b25c'); ring(186, '#1c2440');
      for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; g.save(); g.translate(c, c); g.rotate(a); g.fillStyle = i % 2 ? '#a8323a' : '#c9a24a'; g.beginPath(); g.ellipse(112, 0, 58, 19, 0, 0, 7); g.fill(); g.fillStyle = '#1c2440'; g.beginPath(); g.ellipse(112, 0, 38, 9, 0, 0, 7); g.fill(); g.restore(); } ring(56, '#d9b25c'); ring(48, '#5a1220');
      const d = g.getImageData(0, 0, w, w), p = d.data; for (let i = 0; i < p.length; i += 4) { const n = (Math.random() - .5) * 26; p[i] += n; p[i + 1] += n; p[i + 2] += n; } g.putImageData(d, 0, 0); });
    const M = { gold: std(0xd9a441, .24, { metalness: .85 }), glass: std(0xffffff, .06, { metalness: .15, transparent: true, opacity: .62, depthWrite: false, side: THREE.DoubleSide }), water: std(0xffffff, .12), clay: std(0x8a4524, .75), foil: std(0xd6dade, .32, { metalness: .7 }),
      coal: std(0x2a1a14, .9, { emissive: 0xff4a10, emissiveIntensity: 1.1 }), hose: std(0x6d1326, .5), grip: std(0x1b1512, .4), cloth: std(0xffffff, .82, { map: cloth }), rug: std(0xffffff, .95, { map: rug, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }) };
    const ports = n => Array.from({ length: n }, (_, i) => { const d = portDir(i, n); return new THREE.CylinderGeometry(.011, .013, .05, 10).rotateZ(PI / 2).translate(.045, 0, 0).rotateY(Math.atan2(-d.z, d.x)).translate(0, PORT_Y, 0); });
    const metal = n => merge([lathe([[.05, .225], [.055, .235], [.05, .25], [.028, .262], [.034, .285], [.036, .3], [.034, .315], [.018, .33], [.016, .36], [.03, .385], [.034, .4], [.03, .415], [.016, .44], [.014, .475], [.026, .492], [.026, .505], [.014, .52], [.014, .545], [.05, .552], [.118, .562], [.128, .572], [.126, .576], [.115, .57], [.045, .561], [.018, .565], [.016, .6], [.026, .612], [.024, .625], [.0, .627]], 32), lathe([[.104, .0], [.108, .012], [.102, .018], [.0, .018]], 32), ...ports(n)]);
    const glass = lathe([[.098, .016], [.122, .04], [.132, .08], [.124, .12], [.095, .16], [.062, .19], [.046, .21], [.048, .235]], 32), water = lathe([[0, .02], [.092, .02], [.116, .042], [.125, .08], [.118, .115], [0, .117]], 28);
    const bowl = lathe([[.018, .622], [.03, .632], [.052, .66], [.058, .69], [.052, .692], [0, .688]], 24), foil = lathe([[.0, .7], [.05, .698], [.0595, .692], [.06, .678]], 24);
    const coals = merge([[.02, .004, .3], [-.018, .016, 1.1], [-.004, -.022, 2.0]].map(([x, z, a]) => new THREE.BoxGeometry(.028, .02, .028).rotateY(a).translate(x, .711, z)));
    // the pipe: the mouth end at 0, the hose end at y = PIPE
    const pipe = merge([lathe([[.0, .0], [.0055, .0], [.0065, .02], [.0062, .05]], 10), lathe([[.009, .05], [.011, .056], [.009, .064]], 10), lathe([[.009, .24], [.0125, .25], [.0125, .262], [.0085, .285]], 10)]), grip = lathe([[.0085, .064], [.0115, .1], [.0105, .15], [.0115, .2], [.009, .24]], 12);
    const pouf = lathe([[0, .44], [.09, .438], [.19, .425], [.245, .39], [.268, .3], [.272, .2], [.262, .09], [.235, .02], [.2, .0]], 28), pf = pouf.attributes.uv; for (let i = 0; i < pf.count; i++) pf.setY(i, 1 - [0, .1, .22, .3, .36, .6, .84, .95, 1][i % 9]);   // the red lid with its seams on top, the suns round the side
    { const n = pouf.attributes.normal; if (n.getY(1) < 0) { for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); const ix = pouf.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } } }
    const poufs = L => merge(L.map(([x, z], i) => pouf.clone().rotateY(i * 1.3).translate(x, 0, z)));
    return { M, metal, glass, water, bowl, foil, coals, pipe, grip, poufs, rug: r => new THREE.CircleGeometry(r, 56).rotateX(-PI / 2) };
  })());
  const PIPE = .285, mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; if (name) o.name = name; return o; };
  const portDir = (i, n) => { const a = i * 2 * PI / n; return v3(Math.sin(a), 0, Math.cos(a)); };
  const pipeMesh = () => { const k = kit(), g = new THREE.Group(); g.add(mesh(k.pipe, k.M.gold), mesh(k.grip, k.M.grip)); return g; };
  const setPipe = (g, tip, d) => { g.position.copy(tip); g.quaternion.setFromUnitVectors(UP, d); };
  const TPL = {};
  function model(id) {
    if (TPL[id]) return TPL[id]; const k = kit(), M = k.M, L = SETS[id], n = L.seats.length, g = new THREE.Group(), pot = new THREE.Group(); g.name = id; pot.name = 'sh_pot'; pot.position.set(L.pot[0], 0, L.pot[1]); g.add(pot);
    const tint = (m, c) => { m = m.clone(); m.color.set(c); return m; };
    pot.add(mesh(k.metal(n), M.gold), mesh(k.water, tint(M.water, L.water)), mesh(k.bowl, M.clay), mesh(k.foil, M.foil), mesh(k.coals, M.coal, 'sh_coal')); const gl = mesh(k.glass, tint(M.glass, L.glass)); gl.castShadow = false; gl.renderOrder = 2; pot.add(gl);
    for (let i = 0; i < n; i++) { const h = new THREE.Group(), d = portDir(i, n), s = v3(d.z, 0, -d.x), at = (r, y, u = 0) => add(new V(), d, r, UP, y, s, u);   // the hoses nobody holds: down to the ground, round, and the pipe leaning on the tray
      const tail = at(.215, .33, .03), tip = at(.135, .6, .03), c = new THREE.CatmullRomCurve3([at(.06, PORT_Y), at(.13, .27), at(.2, .1), at(.25, .02, -.06), at(.33, .015, .0), at(.3, .05, .06), at(.25, .2, .04), tail]); h.name = 'sh_hose' + i;
      const p = pipeMesh(); setPipe(p, tip, tail.clone().sub(tip).normalize()); h.add(mesh(new THREE.TubeGeometry(c, 30, .0085, 6), M.hose), p); pot.add(h); }
    g.add(mesh(k.poufs(L.seats), M.cloth)); if (L.rug) { const r = mesh(k.rug(L.rug), M.rug); r.position.y = .024; r.castShadow = false; g.add(r); }
    return TPL[id] = g;
  }

  // ---------------------------------------------------------------- the pots in the rooms ("hubs") and who sits where
  const hubs = [], smokers = new Set();
  // seats: [{x,z,y,yaw}] in the room. model: the pot drawn by us (it can be moved); a club's own pot has only a place
  function hub(scene, o) { const h = { scene, model: o.model || null, x: o.x, y: o.y || 0, z: o.z, ry: o.ry || 0, port: o.port || PORT_Y, coalY: o.coalY || .712, seats: o.seats || [], n: o.seats ? o.seats.length : 0, flav: 0, guests: [], glow: 0, pull: 0, hoses: [], id: o.id || '' };
    if (h.model) { h.model.traverse(c => { if (c.name === 'sh_coal') { h.coal = c.material = c.material.clone(); } else if (/^sh_hose/.test(c.name)) h.hoses[+c.name.slice(-1)] = c; }); place(h); } hubs.push(h); return h; }
  function place(h) { if (!h.model) return; const p = h.model.position, r = h.model.rotation.y; if (h.px === p.x && h.pz === p.z && h.ry === r && h.n) return; if (h.guests.length) setGuests(h, 0);
    const L = SETS[h.id], c = Math.cos(r), s = Math.sin(r), W = (x, z) => ({ x: p.x + x * c + z * s, z: p.z - x * s + z * c }), o = W(...L.pot); h.px = p.x; h.pz = p.z; h.ry = r; h.y = p.y; h.x = o.x; h.z = o.z; h.n = L.seats.length;
    h.seats = L.seats.map(q => { const w = W(...q), dx = w.x - o.x, dz = w.z - o.z, d = Math.hypot(dx, dz); return { ...w, y: SEAT_Y, yaw: Math.atan2(-dx, -dz), out: { x: w.x + dx / d * .62, z: w.z + dz / d * .62 } }; }); }
  const alive = h => !h.model || !!h.model.parent;
  function near(x, z, max = 2.4) { let b = null, bd = max; const S = room(); for (const h of hubs) if (h.scene === S && alive(h)) { const d = Math.hypot(h.x - x, h.z - z); if (d < bd) { bd = d; b = h; } } return b; }
  const here = () => hubs.filter(h => h.scene === room() && alive(h));
  const mask = h => (h ? h.guests.reduce((m, g, i) => m | (g ? 1 << i : 0), 0) : 0);
  // friends from the game on some of the seats (a bit for each seat); A.guest makes the body, A.guestOff takes it away
  function setGuests(h, m, seed = '') { for (let i = 0; i < MAXP; i++) { const on = !!(m >> i & 1) && !!h.seats[i], g = h.guests[i];
      if (on && !g) { const f = A.guest(h, h.seats[i], i, seed); if (f) { h.guests[i] = f; f.sm = smoker({ inner: f.inner, rest: f.rest, root: f.root, hub: h, seed: i * 2.7 + 1.3 }); } }
      else if (!on && g) { g.sm.end(); A.guestOff(g); h.guests[i] = null; } } if (!m) h.guests.length = 0; }

  // ---------------------------------------------------------------- smoke
  const puffs = []; let smokeT = null, glowT = null;
  const soft = () => smokeT || (smokeT = cv(128, 128, g => { for (let i = 0; i < 30; i++) { const a = Math.random() * 6.3, q = Math.random() * 30, x = 64 + Math.cos(a) * q, y = 64 + Math.sin(a) * q, r = 10 + Math.random() * 20, G = g.createRadialGradient(x, y, 1, x, y, r); G.addColorStop(0, 'rgba(255,255,255,.26)'); G.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = G; g.fillRect(0, 0, 128, 128); } }));
  function puff(p, v, o) { let q = puffs.find(q => !q.on); if (!q) { if (puffs.length >= A.cap()) return; q = { s: new THREE.Sprite(new THREE.SpriteMaterial({ map: soft(), transparent: true, depthWrite: false, opacity: 0, fog: false })), v: new V(), p: new V() }; q.s.renderOrder = 7; puffs.push(q); }
    if (q.s.parent !== room()) room().add(q.s); q.on = 1; q.t = 0; q.p.copy(p); q.v.copy(v); q.r = Math.random() * 6.3; q.vr = (Math.random() - .5) * .8; q.ph = Math.random() * 6.3; Object.assign(q, o); q.s.visible = true; q.s.material.opacity = 0; q.s.material.color.set(o.color || 0xffffff).multiplyScalar(.7 + Math.random() * .22); }   // (a little grey, so it also shows in front of a white wall)
  // a smoke ring: it flies from the lips, opens and fades
  const rings = []; let ringT = null;
  function ring(p, d, color) { let q = rings.find(q => !q.on); if (!q) { if (rings.length >= 6) return; ringT = ringT || cv(128, 128, g => { for (let i = 0; i < 90; i++) { const a = i / 90 * 2 * PI, r = 44 + Math.random() * 5, x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r, G = g.createRadialGradient(x, y, 0, x, y, 12); G.addColorStop(0, 'rgba(255,255,255,.3)'); G.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = G; g.fillRect(0, 0, 128, 128); } });
      q = { m: new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: ringT, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false })) }; q.m.renderOrder = 7; rings.push(q); }
    room().add(q.m); q.on = 1; q.t = 0; q.d = d.clone(); q.m.position.copy(p); q.m.lookAt(add(p, d, 1)); q.m.material.color.set(color).multiplyScalar(.8); q.m.visible = true; q.m.material.opacity = 0; q.m.scale.setScalar(.03); }
  function ringTick(dt) { for (const q of rings) { if (!q.on) continue; q.t += dt; const k = q.t / 2.6; if (k >= 1 || q.m.parent !== room()) { q.on = 0; q.m.visible = false; continue; } q.m.position.addScaledVector(q.d, dt * .42 * Math.exp(-q.t * .7)); q.m.scale.setScalar(.05 + .42 * Math.pow(k, .7)); q.m.material.opacity = .8 * Math.min(1, k * 8) * Math.pow(1 - k, 1.2); } }
  function smokeTick(dt) { for (const q of puffs) { if (!q.on) continue; q.t += dt; const k = q.t / q.life; if (k >= 1 || q.s.parent !== room()) { q.on = 0; q.s.visible = false; continue; }
      const drag = Math.exp(-1.7 * dt); q.v.x *= drag; q.v.z *= drag; q.v.y += (.1 - q.v.y) * Math.min(1, dt * 1.5); q.p.addScaledVector(q.v, dt); q.r += q.vr * dt; const w = k * .05;
      q.s.position.set(q.p.x + Math.sin(q.t * 1.7 + q.ph) * w, q.p.y, q.p.z + Math.cos(q.t * 1.4 + q.ph) * w); const s = q.s0 + (q.s1 - q.s0) * Math.pow(k, .7); q.s.scale.set(s, s, 1); q.s.material.rotation = q.r; q.s.material.opacity = q.a * Math.min(1, k * 9) * Math.pow(1 - k, 1.4); } }

  // ---------------------------------------------------------------- one person and their pipe
  const T_ = { up: 1.1, pull: 1.35, down: 3.5, out: 4.3, end: 6.9 };   // the pipe goes up, they pull, it comes down, the smoke goes out (seconds)
  const NAMES = ['Hips', 'Spine1', 'Spine2', 'Neck', 'Head', 'RightArm', 'RightForeArm', 'RightHand', 'LeftFoot'];
  function smoker({ inner, rest, root, hub: h, seed = 0 }) {
    const N = {}, fing = []; inner.traverse(b => { if (!b.isBone) return; for (const n of NAMES) if (!N[n] && b.name.endsWith(n) && !/(Left|Right)$/.test(b.name.slice(0, -n.length))) N[n] = b; if (/Right(Hand)(Thumb|Index|Middle|Ring|Pinky)[123]$/.test(b.name)) fing.push(b); });
    if (NAMES.some(n => !N[n])) return { post() {}, end() {}, hub: h, dead: 1 };
    // the body as it was made: which way the head, the hand and the fingers look
    const keep = new Map(); inner.traverse(b => { if (b.isBone) { keep.set(b, b.quaternion.clone()); const r = rest && rest.get(b); if (r) b.quaternion.copy(r[1]); } }); root.updateMatrixWorld(true);
    const headQ = wq(root).invert().multiply(wq(N.Head)).invert(), S = cl((wp(N.Head).y - wp(N.LeftFoot).y) / 1.42, .55, 1.15), H = N.RightHand, kid = n => fing.find(b => b.name.endsWith('Hand' + n)), m1 = kid('Middle1'), i1 = kid('Index1'), p1 = kid('Pinky1') || kid('Ring1');
    const hf = m1 ? m1.position.clone().normalize() : v3(0, 1, 0), ac = i1 && p1 ? i1.position.clone().sub(p1.position).normalize() : v3(-1, 0, 0), hn = ac.clone().cross(hf); hn.addScaledVector(hf, -hn.dot(hf)).normalize();
    const hB = new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(hf, hn, hf.clone().cross(hn))).invert(), curlAx = hf.clone().cross(hn), fr = fing.map(b => { const r = rest && rest.get(b); return r ? r[1].clone() : b.quaternion.clone(); });
    for (const [b, q] of keep) b.quaternion.copy(q); root.updateMatrixWorld(true);
    const th = [1, 2, 3].map(i => kid('Thumb' + i)), my = [N.Spine1, N.Spine2, N.Neck, N.Head, N.RightArm, N.RightForeArm, H, ...fing], pre = new Map(), out = new Map();
    const setQ = (b, q) => { b.quaternion.copy(wq(b.parent).invert().multiply(q)); b.updateMatrixWorld(true); }, turn = (n, ax, a) => { if (a) setQ(N[n], wq(N[n]).premultiply(new Q().setFromAxisAngle(ax, a))); };
    const aim = (b, c, p) => { const o = wp(b), u = wp(c).sub(o).normalize(), w = p.clone().sub(o).normalize(); setQ(b, wq(b).premultiply(new Q().setFromUnitVectors(u, w))); };
    function arm(wrist, pole, F, M) { const a = N.RightArm, e = N.RightForeArm, A0 = wp(a), l1 = A0.distanceTo(wp(e)), l2 = wp(e).distanceTo(wp(H)), d = wrist.clone().sub(A0), L = cl(d.length(), Math.abs(l1 - l2) + .02, (l1 + l2) * .995); d.normalize();
      const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)), p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(); aim(a, e, add(A0, d, x, p, y)); aim(e, H, add(A0, d, L)); setQ(H, new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(F, M, F.clone().cross(M))).multiply(hB)); }
    function fist(k) { const W = curlAx.clone().applyQuaternion(wq(H)); fing.forEach((b, i) => { b.quaternion.copy(fr[i]); const th = /Thumb/.test(b.name), j = +b.name.slice(-1); b.updateMatrixWorld(true); const l = W.clone().applyQuaternion(wq(b).invert()).normalize(); b.quaternion.multiply(new Q().setFromAxisAngle(l, th ? k * (j === 1 ? .45 : .75) : k * (j === 1 ? .8 : 1.05))); b.updateMatrixWorld(true); }); }
    // the pipe and its hose
    const pipe = pipeMesh(), SEG = 20, SID = 6, geo = new THREE.BufferGeometry(), P = new Float32Array((SEG + 1) * SID * 3), Nn = new Float32Array(P.length), ix = []; for (let i = 0; i < SEG; i++) for (let j = 0; j < SID; j++) { const a = i * SID + j, b = i * SID + (j + 1) % SID; ix.push(a, a + SID, b, b, a + SID, b + SID); }
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); geo.setIndex(ix); const hose = mesh(geo, kit().M.hose); hose.frustumCulled = false; hose.castShadow = false; let port = -1, on = false;
    function show() { if (on) return; on = true; room().add(pipe, hose); if (h.hoses.length) { let b = -9; const d = wp(N.Hips).sub(v3(h.x, 0, h.z)).setY(0).normalize(); for (let i = 0; i < h.hoses.length; i++) { if (!h.hoses[i].visible) continue; const k = portDir(i, h.hoses.length).applyAxisAngle(UP, h.ry).dot(d); if (k > b) { b = k; port = i; } } if (port >= 0) h.hoses[port].visible = false; } }
    function hide() { if (!on) return; on = false; pipe.removeFromParent(); hose.removeFromParent(); if (port >= 0 && h.hoses[port]) h.hoses[port].visible = true; port = -1; }
    const _t = new V(), _s = new V(), _b = new V(), _p = new V();
    function drawHose(tail, d) { const o = port >= 0 ? portDir(port, h.hoses.length).applyAxisAngle(UP, h.ry) : v3(tail.x - h.x, 0, tail.z - h.z).normalize(), a = v3(h.x, h.y + h.port, h.z).addScaledVector(o, .065), far = Math.hypot(tail.x - a.x, tail.z - a.z), b = add(a, o, .16 + far * .25, UP, -.12), c = add(tail, d, .22, UP, -.3 - Math.max(0, far - .5) * .2), side = _b.set(tail.z - a.z, 0, a.x - tail.x).normalize().clone();
      for (let i = 0; i <= SEG; i++) { const t = i / SEG, u = 1 - t; _p.set(0, 0, 0).addScaledVector(a, u * u * u).addScaledVector(b, 3 * u * u * t).addScaledVector(c, 3 * u * t * t).addScaledVector(tail, t * t * t); _t.set(0, 0, 0).addScaledVector(b, u * u).addScaledVector(a, -u * u).addScaledVector(c, 2 * u * t).addScaledVector(b, -2 * u * t).addScaledVector(tail, t * t).addScaledVector(c, -t * t).normalize();
        _p.y = Math.max(h.y + .022, _p.y); _s.copy(side).addScaledVector(_t, -side.dot(_t)).normalize(); _b.crossVectors(_t, _s); for (let j = 0; j < SID; j++) { const q = j / SID * 2 * PI, x = Math.cos(q), y = Math.sin(q), n = (i * SID + j) * 3; for (const [e, k] of [['x', 0], ['y', 1], ['z', 2]]) { const nv = _s[e] * x + _b[e] * y; Nn[n + k] = nv; P[n + k] = _p[e] + nv * .0085; } } }
      geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true; }
    const me = { hub: h, t: -.6 - seed % 3, w: 0, idle: 0, n: 0, pull: 0, seed, post, end, inner, get phase() { return me.t; } }; let gap = 1.6 + seed % 1.7, em = 0;
    function post(dt, off = false) {
      if (me.dead) return; me.idle = 0; for (const b of my) { const o = out.get(b), p = pre.get(b); if (o && p && o.equals(b.quaternion)) b.quaternion.copy(p); else if (p) p.copy(b.quaternion); else pre.set(b, b.quaternion.clone()); }
      root.updateMatrixWorld(true); me.w = cl(me.w + (off ? -dt / .26 : dt / .5), 0, 1); if (me.w <= 0) { hide(); me.pull = 0; return; } show();
      me.t += dt; if (me.t > T_.end + gap) { me.t = 0; me.n++; gap = 1.2 + ((seed * 7.3 + me.n * 3.1) % 1) * 3.4; if (me.onPull) me.pd = 0; }
      const t = me.t, yaw = Math.atan2(...(() => { const f = v3(0, 0, 1).applyQuaternion(wq(root)); return [f.x, f.z]; })()), fw = v3(Math.sin(yaw), 0, Math.cos(yaw)), lf = v3(fw.z, 0, -fw.x), rt = lf.clone().negate(), T0 = performance.now() / 1000 + seed * 5;
      const up = ss(t / T_.up) * (1 - ss((t - T_.down + .1) / .9)), pull = ss((t - T_.pull) / .35) * (1 - ss((t - T_.down + .35) / .3)), breath = ss((t - T_.pull) / 1.8) * (1 - ss((t - T_.out) / 2.2)), blow = ss((t - T_.out) / .25) * (1 - ss((t - T_.end + .7) / .7)); me.pull = pull * me.w; if (me.onPull && pull > .3 && !me.pd) { me.pd = 1; me.onPull(); }
      const look = Math.sin(T0 * .43) * .3 * (1 - up) * (1 - blow);
      turn('Spine1', lf, .07 + .05 * up - .05 * blow); turn('Spine2', lf, -.05 * breath + .02); turn('Neck', lf, .05 + .06 * up - .1 * blow); turn('Head', lf, .06 + .05 * up - .24 * blow + Math.sin(T0 * 1.1) * .015); turn('Neck', UP, look * .5); turn('Head', UP, look * .7 + blow * Math.sin(seed * 3 + me.n) * .25);
      const hq = wq(N.Head).multiply(headQ), hf2 = v3(0, 0, 1).applyQuaternion(hq), hu = UP.clone().applyQuaternion(hq), mouth = add(wp(N.Head), hu, .014 * S, hf2, .126 * S), hip = wp(N.Hips);
      // the pipe: on the thigh, or at the lips (it swings a little forward on the way, so it does not cut through the chest)
      const low = add(hip, fw, .27 * S, rt, .15 * S, UP, .3 * S + Math.sin(T0 * 1.3) * .004), dl = dirOf(fw, .62, UP, -.62, rt, .3), dm = dirOf(hf2, .74, UP, -.62, rt, .26), tip = low.clone().lerp(add(mouth, hf2, .004), up).addScaledVector(fw, .07 * Math.sin(up * PI)), d = dl.clone().lerp(dm, up).normalize();
      const nn = lf.clone().addScaledVector(d, -lf.dot(d)).normalize(), F = d.clone().cross(nn).normalize(), g = add(tip, d, .155); arm(add(g, F, -.088 * S, nn, -.026 * S), dirOf(rt, .75, UP, -.85, fw, -.15), F, nn); fist(1.02);
      if (th[0] && th[1]) { const on = add(tip, d, .112, nn, -.012); aim(th[0], th[1], add(on, d, .03, F, -.02)); aim(th[1], th[2] || th[1].children[0] || th[1], on); }   // the thumb lies along the pipe
      if (me.w < 1) { const w = ss(me.w); for (const b of my) b.quaternion.slerpQuaternions(pre.get(b), b.quaternion.clone(), w); } for (const b of my) { let o = out.get(b); if (!o) out.set(b, o = new Q()); o.copy(b.quaternion); } root.updateMatrixWorld(true);
      setPipe(pipe, tip, d); drawHose(add(tip, d, PIPE - .004), d);
      const col = FLAV[h.flav] ? FLAV[h.flav][1] : 0xffffff, trick = me.n % 3 === 2;   // every third time: smoke rings
      if (trick && blow > .3 && me.w > .8) { if ((me.rg = (me.rg || 0) - dt) <= 0) { me.rg = .6; ring(add(mouth, hf2, .03), hf2, col); } } else if (blow > .05 && me.w > .8) { em += dt * (A.cap() > 24 ? 24 : 11) * blow; while (em >= 1) { em--; const j = () => (Math.random() - .5) * .13; puff(add(mouth, hf2, .012), (() => { const q = .45 + Math.random() * .55; return v3(hf2.x * q + j(), hf2.y * q * .6 + j() * .6, hf2.z * q + j()); })(), { s0: .05, s1: .55 + Math.random() * .3, a: A.cap() > 24 ? .5 : .58, color: col, life: 2.4 + Math.random() * 1.3 }); } }
    }
    function end() { if (me.dead) return; me.dead = 1; hide(); geo.dispose(); smokers.delete(me); for (const b of my) { const o = out.get(b); if (o && o.equals(b.quaternion)) b.quaternion.copy(pre.get(b)); } }
    smokers.add(me); return me;
  }

  // every frame, after the bodies moved
  function tick(dt) {
    const S = room(); for (let i = hubs.length - 1; i >= 0; i--) { const h = hubs[i]; if (!alive(h)) { setGuests(h, 0); if (h.gs) h.gs.removeFromParent(); hubs.splice(i, 1); continue; } if (h.scene !== S) { if (h.guests.length) setGuests(h, 0); continue; } place(h); h.pull = 0;
      for (const f of h.guests) if (f) { f.mixer.update(dt); f.sm.post(dt); } }
    for (const m of smokers) { m.idle += dt; if (m.idle > .4) m.end(); else m.hub.pull = Math.max(m.hub.pull, m.pull); }   // (nobody moves them any more: gone)
    for (const h of hubs) { if (h.scene !== S) continue; h.glow += (h.pull - h.glow) * Math.min(1, dt * 5); const f = 1 + Math.sin(performance.now() * .011 + h.x) * .08; if (h.coal) h.coal.emissiveIntensity = (1 + h.glow * 4) * f;
      if (h.glow > .02 || h.gs) { if (!h.gs) { glowT = glowT || cv(64, 64, g => { const G = g.createRadialGradient(32, 32, 1, 32, 32, 31); G.addColorStop(0, 'rgba(255,150,60,1)'); G.addColorStop(.3, 'rgba(255,90,20,.45)'); G.addColorStop(1, 'rgba(255,60,0,0)'); g.fillStyle = G; g.fillRect(0, 0, 64, 64); }); h.gs = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); h.gs.scale.set(.26, .26, 1); S.add(h.gs); } h.gs.position.set(h.x, h.y + h.coalY + .01, h.z); h.gs.material.opacity = h.glow * .85 * f; h.gs.visible = h.glow > .02;
        if (h.glow > .25 && Math.random() < dt * 2.5) puff(v3(h.x, h.y + h.coalY + .02, h.z), v3(0, .16, 0), { s0: .03, s1: .22, a: .2, life: 1.6 }); } }
    smokeTick(dt); ringTick(dt);
  }
  return { model, SETS, FLAV, hub, near, here, mask, setGuests, smoker, tick, get hubs() { return hubs; }, get smokers() { return smokers; }, get puffs() { return puffs.reduce((n, p) => n + p.on, 0); } };
}
