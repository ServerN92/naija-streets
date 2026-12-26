/* ================= YOUR OWN PLACES: the bought flat and the starter room =================
   The flat keeps its plan, doors, kitchen and bath from room.glb (cooking, bathing, sweeping and people's own furniture all
   depend on them). flat() gives it new skins (paint, wallpaper, marble, wood), a POP ceiling with hidden light, curtains,
   pictures and the NAIJA HOME furniture; "names" ties each new piece to the part name the game looks for.
   face() builds the face-me-I-face-you room whole, with the same MARK_ names as the old one. Pictures are drawn here once. */
export function createHomeRooms(P) {
  const { THREE, Kit, S, FLOORS, T, frame, mat, tmat, tex, noise, cloth, wallPaint, piece, assemble } = P, PI = Math.PI;
  const gold = () => mat('#c9a24a', { metalness: .75, roughness: .3 }), glow = () => mat('#fff1d2', { emissive: '#ffd9a0', emissiveIntensity: 1.5 });

  // ---------------------------------------------------------------- pictures
  const paint = (key, c) => tex('hp' + key, 256, 256, (g, w, h, r) => { g.fillStyle = c; g.fillRect(0, 0, w, h); noise(g, w, h, r, 900, .035); noise(g, w, h, r, 700, .05, false); });
  const paper = () => tex('hwallpaper', 256, 256, (g, w, h, r) => { g.fillStyle = '#2a4c48'; g.fillRect(0, 0, w, h); noise(g, w, h, r, 500, .07);
    const leaf = (x, y) => { g.save(); g.translate(x, y); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { g.strokeStyle = i % 2 ? 'rgba(201,162,74,.34)' : 'rgba(126,170,160,.3)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 26 - i * 13); g.quadraticCurveTo(s * 24, 18 - i * 13, s * (26 - i * 4), -6 - i * 13); g.quadraticCurveTo(s * 6, 2 - i * 13, 0, 26 - i * 13); g.stroke(); } g.strokeStyle = 'rgba(201,162,74,.36)'; g.beginPath(); g.moveTo(0, 44); g.lineTo(0, -42); g.stroke(); g.restore(); };
    for (const [x, y] of [[64, 64], [192, 192]]) leaf(x, y); for (const [x, y] of [[192, 64], [64, 192]]) { g.fillStyle = 'rgba(201,162,74,.3)'; for (let k = 0; k < 8; k++) { g.beginPath(); g.ellipse(x + Math.cos(k * PI / 4) * 12, y + Math.sin(k * PI / 4) * 12, 7, 2.6, k * PI / 4, 0, 7); g.fill(); } } });
  const grain = (key, a, b, n) => tex('hw' + key, 512, 512, (g, w, h, r) => { g.fillStyle = a; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const y = r() * h, d = (r() - .5) * 9; g.strokeStyle = r() < .6 ? b : 'rgba(255,205,150,.07)'; g.lineWidth = .5 + r() * 1.8; g.beginPath(); for (const o of [-h, 0, h]) { g.moveTo(0, y + o); g.bezierCurveTo(w * .3, y + d + o, w * .7, y - d + o, w, y + o); } g.stroke(); } });
  const parquet = () => tex('hparquet', 512, 512, (g, w, h, r) => { const R = 8, q = h / R; for (let i = 0; i < R; i++) { const o = (i % 2 ? .5 : .2) * w; for (let k = -1; k < 2; k++) for (let s = 0; s < 2; s++) { const x = o + (k + s / 2) * w, b = .84 + ((i * 7 + s * 5) % 6) * .06; g.fillStyle = `rgb(${142 * b | 0},${92 * b | 0},${54 * b | 0})`; g.fillRect(x, i * q, w / 2, q); g.fillStyle = 'rgba(40,20,8,.6)'; g.fillRect(x, i * q, 1.5, q); }
    g.save(); g.beginPath(); g.rect(0, i * q, w, q); g.clip(); for (let k = 0; k < 16; k++) { const y = (i + r()) * q; g.strokeStyle = `rgba(52,26,10,${.08 + r() * .16})`; g.lineWidth = .6 + r(); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + 5 * r(), w * .7, y - 5 * r(), w, y); g.stroke(); } g.restore(); g.fillStyle = 'rgba(40,20,8,.6)'; g.fillRect(0, i * q, w, 1.5); } });
  const drape = (key, a, b) => tex('hdr' + key, 256, 256, (g, w, h, r) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = (i + (j % 2 ? 1 : .5)) * 64 % 256, y = j * 64 + 32; g.beginPath(); g.moveTo(x, y - 20); g.quadraticCurveTo(x + 15, y, x, y + 20); g.quadraticCurveTo(x - 15, y, x, y - 20); g.fill(); } noise(g, w, h, r, 700, .06); });
  const ART = {
    lagos: () => tex('hartL', 512, 256, (g, w, h, r) => { const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#26355e'); k.addColorStop(.5, '#d9704a'); k.addColorStop(.72, '#f5c46a'); g.fillStyle = k; g.fillRect(0, 0, w, h); g.fillStyle = '#ffe9b0'; g.beginPath(); g.arc(340, 158, 26, 0, 7); g.fill(); g.fillStyle = '#2b2338'; for (let x = 0; x < w; x += 22) { const q = 18 + r() * 74 * Math.sin(x / w * PI); g.fillRect(x, 186 - q, 19, q); } g.fillStyle = '#17324a'; g.fillRect(0, 186, w, 70); g.fillStyle = '#efe0c0'; g.fillRect(0, 196, w, 5); for (let x = 8; x < w; x += 34) g.fillRect(x, 200, 5, 26); for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(245,196,106,.35)'; g.fillRect(290 + r() * 100, 204 + r() * 50, 8 + r() * 16, 1.5); } }),
    wax: () => tex('hartW', 256, 368, (g, w, h) => { g.fillStyle = '#e8a33a'; g.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { const x = (i + .5) * w / 3, y = (j + .5) * h / 4; for (const [q, c] of [[40, '#14305a'], [32, '#f3e6c8'], [24, '#b8332a'], [13, '#14305a'], [6, '#f3e6c8']]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); } } }),
    drum: () => tex('hartD', 256, 368, (g, w, h) => { g.fillStyle = '#efe5d0'; g.fillRect(0, 0, w, h); g.fillStyle = '#c4532d'; g.beginPath(); g.arc(128, 130, 84, 0, 7); g.fill(); g.fillStyle = '#4a2716'; g.beginPath(); g.moveTo(66, 92); g.lineTo(190, 92); g.quadraticCurveTo(136, 190, 190, 292); g.lineTo(66, 292); g.quadraticCurveTo(120, 190, 66, 92); g.fill(); g.strokeStyle = '#e9c987'; g.lineWidth = 3; for (let i = 0; i < 8; i++) { const x = 72 + i * 16; g.beginPath(); g.moveTo(x, 96); g.quadraticCurveTo(128 + (x - 128) * .2, 190, x, 288); g.stroke(); } g.fillStyle = '#e9c987'; for (const y of [92, 292]) { g.beginPath(); g.ellipse(128, y, 64, 14, 0, 0, 7); g.fill(); } }),
    kente: () => tex('hartK', 256, 368, (g, w, h) => { const C = ['#1f6b4a', '#e8b53a', '#a52a24', '#17171b']; for (let j = 0; j < 12; j++) for (let i = 0; i < 8; i++) { g.fillStyle = C[(i + j * 3) % 4]; g.fillRect(i * 32, j * 31, 32, 31); g.fillStyle = C[(i + j * 3 + 2) % 4]; for (let k = 0; k < 3; k++) (i + j) % 2 ? g.fillRect(i * 32 + 4 + k * 10, j * 31 + 4, 4, 23) : g.fillRect(i * 32 + 4, j * 31 + 4 + k * 9, 24, 4); } }),
  };

  // ---------------------------------------------------------------- pieces both places use (local: against a wall, looking to +z)
  const art = (k, t, w, h, y, fr = gold()) => { k.box(fr, w + .07, h + .07, .03, 0, y - h / 2 - .035, .015); k.add(new THREE.PlaneGeometry(w, h), tmat(t, { roughness: .6 }), 0, y, .034); };
  const pleat = (w, h, n, d) => { const g = new THREE.PlaneGeometry(w, h, n * 6, 1), Q = g.attributes.position; for (let i = 0; i < Q.count; i++) Q.setZ(i, Math.sin((Q.getX(i) / w + .5) * n * PI * 2) * d); g.computeVertexNormals(); return g; };
  function curtains(k, w, y0, y1, t, side = .3) { const h = y1 - y0, c = tmat(t, { side: THREE.DoubleSide, roughness: .92 }), sh = mat('#fdf8ec', { transparent: true, opacity: .34, depthWrite: false, side: THREE.DoubleSide, roughness: 1 });
    k.add(pleat(w, h - .02, Math.round(w * 7), .015), sh, 0, y0 + h / 2, .07); for (const s of [-1, 1]) { k.add(pleat(w * side, h, Math.round(w * side * 9), .035), c, s * w * (.5 - side / 2), y0 + h / 2, .13); k.box(gold(), w * side * .8, .05, .1, s * w * (.5 - side / 2), y0 + h * .42, .13); }
    k.box(mat('#f7f2e6', { roughness: .7 }), w + .16, .16, .2, 0, y1 - .06, .12); k.box(gold(), w + .17, .018, .21, 0, y1 - .06, .12); }
  // a POP ceiling: two steps round the edge, a gold line, warm light hidden behind the lower step
  function pop(k, x0, z0, x1, z1, H, a = .55, b = .32) { const w = mat('#fbf8f1', { roughness: .85 }), ring = (m, q, y, h, o) => { const X0 = x0 + o, X1 = x1 - o, Z0 = z0 + o, Z1 = z1 - o; for (const [cx, cz, sx, sz] of [[(X0 + X1) / 2, Z0 + q / 2, X1 - X0, q], [(X0 + X1) / 2, Z1 - q / 2, X1 - X0, q], [X0 + q / 2, (Z0 + Z1) / 2, q, Z1 - Z0 - q * 2], [X1 - q / 2, (Z0 + Z1) / 2, q, Z1 - Z0 - q * 2]]) k.box(m, sx, h, sz, cx, y, cz); };
    ring(w, a, H - .2, .2, 0); ring(w, b, H - .09, .09, a); ring(glow(), .02, H - .14, .03, a); ring(gold(), .025, H - .206, .008, a - .1); }
  const medal = (k, x, z, H, r) => { const w = mat('#fbf8f1', { roughness: .85 }); k.cyl(w, r, r * .94, .05, x, H - .05, z, 40); k.cyl(w, r * .66, r * .6, .035, x, H - .085, z, 32); k.add(new THREE.TorusGeometry(r * .8, .012, 6, 44).rotateX(PI / 2), gold(), x, H - .055, z); };
  const spots = (k, L, y) => { for (const [x, z] of L) { k.cyl(mat('#f4f1ea'), .055, .055, .012, x, y - .012, z, 16); k.cyl(glow(), .038, .038, .004, x, y - .015, z, 14); } };
  const dado = (k, x0, x1, n) => { const m = mat('#fbf6ea', { roughness: .6 }), w = (x1 - x0) / n; k.box(m, x1 - x0, .045, .03, (x0 + x1) / 2, 1, .015); for (let i = 0; i < n; i++) { const c = x0 + w * (i + .5), q = w - .2; for (const y of [.24, .88]) k.box(m, q, .025, .018, c, y, .009); for (const s of [-1, 1]) k.box(m, .025, .665, .018, c + s * q / 2, .24, .009); } };

  // clothes on hangers along a rope: shirts, a gown, trousers (one picture each, cut out)
  function clothes(k) { const w = mat('#7a5230'); k.add(new THREE.CylinderGeometry(.007, .007, 1.9, 6).rotateZ(PI / 2), mat('#d8d0bc'), 0, 2, 0);
    const one = (i, c, d, kind) => tex('hclo' + i, 128, 256, (g, W, H, r) => { g.clearRect(0, 0, W, H); g.beginPath(); if (kind === 2) { g.moveTo(30, 8); g.lineTo(98, 8); g.lineTo(104, 236); g.lineTo(72, 236); g.lineTo(64, 70); g.lineTo(56, 236); g.lineTo(24, 236); } else { const L = kind === 1 ? 240 : 150; g.moveTo(48, 6); g.quadraticCurveTo(64, 20, 80, 6); g.lineTo(106, 18); g.lineTo(126, 82); g.lineTo(104, 92); g.lineTo(96, 62); g.lineTo(kind === 1 ? 116 : 98, L); g.lineTo(kind === 1 ? 12 : 30, L); g.lineTo(32, 62); g.lineTo(24, 92); g.lineTo(2, 82); g.lineTo(22, 18); } g.closePath(); g.save(); g.clip(); g.fillStyle = c; g.fillRect(0, 0, W, H); if (d) { g.fillStyle = d; for (let y = 0; y < H; y += 26) for (let x = (y / 26 % 2) * 14; x < W; x += 28) { g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); } } for (let q = 0; q < 7; q++) { g.strokeStyle = 'rgba(0,0,0,.13)'; g.lineWidth = 2 + r() * 4; const x = 26 + r() * 76; g.beginPath(); g.moveTo(x, 40); g.quadraticCurveTo(x + 8, 120, x - 4, H); g.stroke(); } g.restore(); });
    [['#e9e4d8', '', 0], ['#7a2350', '#e0a03a', 1], ['#33415c', '', 2], ['#3d6b4a', '', 0], ['#2a5a78', '#e6d3a0', 1]].forEach(([c, d, t], i) => { const x = -.74 + i * .37, g = new THREE.PlaneGeometry(.42, .84, 8, 1), Q = g.attributes.position; for (let q = 0; q < Q.count; q++) Q.setZ(q, Math.sin(Q.getX(q) * 22 + i) * .018); g.computeVertexNormals(); k.add(g, tmat(one(i, c, d, t), { alphaTest: .5, side: THREE.DoubleSide, roughness: .95 }), x, 1.5, (i % 2) * .03); k.box(w, .3, .014, .014, x, 1.915, 0); k.cyl(w, .005, .005, .08, x, 1.92, 0, 5); }); }

  // take loose pieces out of a model (test: a piece's box): the show cushions on the bed, so your face is not behind them
  function strip(o, test) { o.traverse(q => { if (!q.isMesh) return; const G = q.geometry = q.geometry.clone(), P = G.attributes.position, I = G.index, n = P.count, up = new Int32Array(n), seen = new Map(), v = new THREE.Vector3(); if (!I) return; q.updateWorldMatrix(true, false);
    const f = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, X = []; for (let i = 0; i < n; i++) { up[i] = i; v.fromBufferAttribute(P, i).applyMatrix4(q.matrixWorld); X.push([v.x, v.y, v.z]); const k = X[i].map(a => a.toFixed(3)).join(); if (seen.has(k)) up[i] = f(seen.get(k)); else seen.set(k, i); }
    for (let t = 0; t < I.count; t += 3) { const a = f(I.getX(t)); up[f(I.getX(t + 1))] = a; up[f(I.getX(t + 2))] = a; }
    const B = new Map(); for (let i = 0; i < n; i++) { const r = f(i); (B.get(r) || B.set(r, new THREE.Box3()).get(r)).expandByPoint(v.set(...X[i])); }
    const keep = []; for (let t = 0; t < I.count; t += 3) if (!test(B.get(f(I.getX(t))))) keep.push(I.getX(t), I.getX(t + 1), I.getX(t + 2)); G.setIndex(keep); }); return o; }

  // ---------------------------------------------------------------- the bought flat
  async function flat() {
    const K = new Kit(), H = 3, dr = drape('g', '#2c544c', '#3f6b60'), dc = drape('w', '#a68656', '#bb9d6c');
    pop(K, -3, 2.65, 3, 7.5, H); pop(K, -7.5, 2.65, -3, 7.5, H); pop(K, -3, -2.5, 3, 2.5, H, .42, .24); pop(K, -5, .57, -3.15, 2.5, H, .26, .12);
    medal(K, .95, 4.85, H, .62); medal(K, -5.55, 5.05, H, .5); medal(K, 0, 0, H, .42);
    spots(K, [[-2.72, 3.6], [-2.72, 6.5], [2.72, 4.2], [2.72, 6], [-.6, 7.22], [2, 7.22], [-7.22, 4], [-7.22, 6.2], [-4.4, 7.22], [-1.7, -2.29], [1, -2.29]], H - .2);
    // the sitting room light: two gold rings with small globes
    { const x = .95, z = 4.85; K.cyl(gold(), .012, .012, .5, x, 2.4, z, 8); K.cyl(gold(), .09, .09, .03, x, 2.88, z, 18); for (const [r, y, n] of [[.42, 2.36, 10], [.24, 2.56, 6]]) { K.add(new THREE.TorusGeometry(r, .014, 8, 44).rotateX(PI / 2), gold(), x, y, z); for (let i = 0; i < n; i++) { const a = i / n * PI * 2, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; K.cyl(gold(), .016, .016, .05, X, y, Z, 8); K.add(new THREE.SphereGeometry(.042, 12, 9), glow(), X, y + .085, Z); } for (let i = 0; i < 4; i++) K.at(x, z, i * PI / 2, k => k.box(gold(), r, .008, .008, r / 2, y, 0)); } }
    K.at(3, 5.1, -PI / 2, k => curtains(k, 3.3, .04, 2.66, dr, .2)).at(-5.7, 7.5, PI, k => curtains(k, 2.3, .04, 2.66, dr, .24)).at(3, 0, -PI / 2, k => curtains(k, 2.9, .8, 2.62, dc, .24));
    K.at(0, 7.5, PI, k => dado(k, -2.95, 2.2, 5)).at(-7.5, 5.05, PI / 2, k => dado(k, -2.4, 2.35, 4));
    K.at(.25, 7.5, PI, k => art(k, ART.wax(), .5, .72, 1.68)).at(1.05, 7.5, PI, k => art(k, ART.drum(), .5, .72, 1.68)).at(1.85, 7.5, PI, k => art(k, ART.kente(), .5, .72, 1.68));
    K.at(-1.75, -2.5, 0, k => art(k, ART.lagos(), 1.3, .62, 1.78)).at(-3, .35, PI / 2, k => art(k, ART.wax(), .46, .66, 1.62)).at(-5, 1.6, PI / 2, k => art(k, ART.drum(), .42, .6, 1.62));
    // a gold sun mirror over the sideboard
    K.at(-7.5, 6.7, PI / 2, k => { const m = new THREE.CylinderGeometry(.21, .21, .02, 32).rotateX(PI / 2); k.add(m, mat('#dfe9ec', { metalness: .9, roughness: .06 }), 0, 1.75, .03); k.add(new THREE.TorusGeometry(.22, .018, 8, 36), gold(), 0, 1.75, .035); for (let i = 0; i < 24; i++) { const L = i % 2 ? .1 : .17, g = new THREE.BoxGeometry(L, .012, .01); g.translate(.25 + L / 2, 0, 0); g.rotateZ(i / 24 * PI * 2); k.add(g, gold(), 0, 1.75, .025); } });
    // the bed made up: a clean sheet at the head and two soft pillows lying flat
    { const x = -1.78, z = -1.36, sh = mat('#f3efe6', { roughness: .95 }), pl = mat('#fbf8f0', { roughness: .95 }); K.box(sh, 1.93, .03, .62, x, .6, z - .69);
      const soft = (w, h, d) => { const g = new THREE.SphereGeometry(1, 28, 18), Q = g.attributes.position, e = (v, p, k) => Math.sign(v) * Math.pow(Math.abs(v), p) * k; for (let i = 0; i < Q.count; i++) Q.setXYZ(i, e(Q.getX(i), .55, w), e(Q.getY(i), .9, h), e(Q.getZ(i), .55, d)); g.computeVertexNormals(); return g; };
      for (const s of [-1, 1]) K.add(soft(.36, .065, .23), pl, x + s * .44, .67, z - .7);
      K.add(soft(.24, .07, .19).rotateX(PI / 2 - .5), mat('#c4532d', { roughness: .95 }), x - .44, .86, z - .84); }
    const F = [['sofa_leather', 1.05, 6.93, PI, 'Sofa3_Cushions'], ['sofa_leather', -1.28, 4.85, PI / 2, 'Sofa_Base'], ['armchair_ankara', 2.4, 5.2, -PI / 2, 'Armchair_Cushions'], ['coffee_marble', .95, 4.85, 0, 'CoffeeTable_Top'], ['rug_persian', .95, 4.85, 0, ''],
      ['bed_queen', -1.78, -1.36, 0, 'Fur_Bed'], ['wardrobe_4', -.3, 2.16, PI, 'Wardrobe_Body'], ['rug_beige', .35, .55, 0, '']], add = [];
    await Promise.all(F.map(async ([id, x, z, ry, name]) => { const o = (await piece(id)).clone(); if (id === 'bed_queen') strip(o, b => b.min.y > .55 && b.max.y > .85 && b.max.z > -.76 && b.max.z < 0); o.position.set(x, name ? 0 : .012, z); o.rotation.y = ry; if (id === 'rug_persian') o.scale.set(1.05, 1, 1.3); o.name = 'FUR_' + id; o.userData.part = name; add.push(o); }));
    const decor = K.done(); decor.traverse(o => { if (o.isMesh && o.material.transparent) o.renderOrder = 3; });
    return { decor, add, lamp: [.95, 2.4, 4.85, .4],
      drop: /^(Sofa|Armchair|CoffeeTable|Rug$|Rug_Sitting$|Bed_|Blanket|Mattress|Pillow_|Wardrobe_|Curtain|Art_|POP_|Chandelier|Ceiling_Lamp_Sitting|Mug$)/,
      skins: { 'Oak Floor': [parquet(), 1.8, .42], 'Walnut': [grain('wal', '#5b3520', 'rgba(38,18,8,.3)', 240), 1.3, .42], 'Floor Tile': [FLOORS.marble(), 1.4, .22, '#eee0c8'], 'Wall Plaster': [paint('cream', '#e6d8bd'), 2.4, .85], 'Accent Wall': [paper(), .8, .8] },
      tint: { 'Dining Chair': '#8a4b2c', 'Sofa Fabric': '#8a4b2c', 'Cabinet Green': '#2c5148' } };
  }

  // ---------------------------------------------------------------- the face-me-I-face-you room: small, old, but it is somebody's home
  async function face() {
    const K = new Kit(), X = 2.1, Z = 2.3, W = tmat(wallPaint('#e6d2a0', '#2f6d68', 1.4), { roughness: .85 }), cl = cloth('#1f5d50', '#f2c230', '#e9e3d2'), cur = drape('f', '#96452f', '#b0664a');
    K.floor(FLOORS.carpetR(), -X, -Z, X, Z, 1.5, 0, .85);
    K.wall(W, -X, Z, X, Z, [[.66, 1.5, 0, 2.1]]).wall(W, -X, -Z, X, -Z, [[2.88, 3.72, 0, 2.1]]).wall(W, -X, -Z, -X, Z).wall(W, X, -Z, X, Z, [[1.9, 3.1, 1, 2.05]]);
    frame(K, -1.02, Z, .84, 'x', '#7a3b22'); frame(K, 1.2, -Z, .84, 'x', '#1f5a7a');
    // window: louvres with daylight behind, iron bars, a curtain
    K.at(X, .2, -PI / 2, k => { const day = mat('#dcecf4', { emissive: '#cfe6f2', emissiveIntensity: .8, roughness: .2 }), fr = mat('#e9e4d8'), bar = mat('#2b2a28', { metalness: .5, roughness: .5 }); k.box(day, 1.2, 1.05, .02, 0, 1, -.02); for (const s of [-1, 1]) k.box(fr, .05, 1.05, T + .04, s * .6, 1, 0); for (const y of [.97, 2.03]) k.box(fr, 1.3, .05, T + .08, 0, y, 0);
      for (let i = 1; i < 6; i++) k.box(mat('#9db4be', { roughness: .15 }), 1.14, .014, .06, 0, 1 + i * .175, 0); for (let i = 1; i < 8; i++) k.box(bar, .014, 1.05, .014, -.6 + i * .15, 1, .05); });
    K.at(X - T / 2, .2, -PI / 2, k => { const c = tmat(cur, { side: THREE.DoubleSide, roughness: .95 }); k.add(new THREE.CylinderGeometry(.013, .013, 1.7, 8).rotateZ(PI / 2), mat('#b08d4a', { metalness: .6, roughness: .4 }), 0, 2.2, .08); for (const s of [-1, 1]) k.add(pleat(.42, 1.38, 4, .03), c, s * .6, 1.5, .08); });
    // ceiling boards with wooden battens and an old leak
    { const cb = tex('hceil', 512, 512, (g, w, h, r) => { g.fillStyle = '#e9e1cd'; g.fillRect(0, 0, w, h); noise(g, w, h, r, 900, .06); for (const [x, y, q] of [[390, 130, 74], [120, 380, 46]]) for (const [f, a] of [[1, .2], [.72, .16], [.4, .1]]) { const k = g.createRadialGradient(x, y, q * f * .7, x, y, q * f); k.addColorStop(0, `rgba(140,96,44,${a * .5})`); k.addColorStop(.85, `rgba(120,78,34,${a})`); k.addColorStop(1, 'rgba(120,78,34,0)'); g.fillStyle = k; g.fillRect(x - q, y - q, q * 2, q * 2); } });
      const c = new THREE.Mesh(new THREE.PlaneGeometry(X * 2, Z * 2).rotateX(PI / 2), tmat(cb, { roughness: .95 })); c.position.y = 2.88; c.userData.noCast = 1; K.g.add(c); const b = mat('#6b4a2e', { roughness: .8 }), q = new Kit(); for (const x of [-1.05, 0, 1.05]) q.box(b, .045, .02, Z * 2, x, 2.855, 0); for (const z of [-1.15, 0, 1.15]) q.box(b, X * 2, .02, .045, 0, 2.855, z); const o = q.done(); o.children.forEach(m => m.userData.noCast = 1); K.g.add(o); }
    K.lamp(0, 0, 95, 2.55); K.mark('exit', -1.02, 0, 1.68, 0).mark('spawn', -.82, 0, 1.2, PI).mark('yard', 1.2, 0, -1.68, PI);
    // the bed corner
    K.at(-1.34, -1.12, 0, k => S.bedWood(k, cl)); K.mark('bed', -.36, .3, -1.0, -PI / 2); K.at(-1.4, -Z + T / 2, 0, k => art(k, ART.lagos(), .72, .36, 1.75, mat('#5a3a22', { roughness: .6 })));
    K.add(new THREE.PlaneGeometry(.75, 1.15).rotateX(-PI / 2), tmat(cloth('#7a2d5a', '#f0c24a', '#e8e0d0'), { roughness: 1 }), -.22, .012, -.75);
    // radio on a stool, a shelf with cups over it, the fan
    K.at(-.12, -1.98, 0, k => { const w = mat('#7a5230', { roughness: .6 }), d = mat('#1d1d20', { roughness: .4 }), c = mat('#b9bcc0', { metalness: .8, roughness: .3 }); k.box(w, .42, .04, .32, 0, .5, 0); for (const x of [-.17, .17]) for (const z of [-.12, .12]) k.box(w, .04, .5, .04, x, 0, z); k.box(d, .36, .2, .12, 0, .54, 0); for (const s of [-1, 1]) k.add(new THREE.CylinderGeometry(.065, .065, .01, 18).rotateX(PI / 2), c, s * .105, .63, .062); k.box(mat('#e8c26a', { emissive: '#e8a23a', emissiveIntensity: .5 }), .09, .03, .006, 0, .69, .062); const a = new THREE.CylinderGeometry(.004, .004, .42, 5); a.rotateZ(-.5); k.add(a, c, .22, .92, -.03);
      k.box(w, .7, .025, .18, 0, 1.45, -.14); for (const [x, q] of [[-.26, '#2f6fae'], [-.12, '#e9e6dd'], [.02, '#c7432e']]) k.cyl(mat(q, { roughness: .35 }), .042, .034, .09, x, 1.475, -.14, 14); k.cyl(mat('#e3b23c', { roughness: .3 }), .035, .04, .15, .2, 1.475, -.14, 12); }).mark('radio', -.05, 0, -1.42, PI);
    // the kitchen corner, by the front wall
    K.at(1.5, 1.93, PI, k => { S.table(k, '#6d4a2c'); S.pots(k); }).at(.72, 1.95, PI, k => S.stove(k)).mark('stove', .98, .6, 1.42, 0); K.at(.2, 2.02, .1, k => S.jerry(k)).at(-.2, 2.0, 0, k => S.bucket(k, '#2f74b8'));
    // clothes on a rope, the bags, the old TV and a chair in front of it
    K.at(-X + .2, .98, PI / 2, clothes).mark('ward', -1.36, 1, .98, -PI / 2); K.at(X - .33, -1.02, -PI / 2, k => S.oldTv(k)).at(.72, -.62, 1.35, k => S.chair(k, '#e9e6dd')); K.at(X - .28, .62, PI / 2, k => S.ghana(k)); K.at(-X + .2, Z - .18, 0, k => S.broom(k));
    K.add(new THREE.PlaneGeometry(.4, .5), mat('#dfe9ec', { metalness: .9, roughness: .06 }), .55, 1.62, Z - T / 2 - .03, PI); K.box(mat('#5a3a22'), .46, .56, .02, .55, 1.34, Z - T / 2 - .012);
    K.at(.42, -Z + T / 2, 0, k => art(k, ART.wax(), .26, .37, 1.95, mat('#5a3a22', { roughness: .6 })));
    { const m = mat('#b4322c', { roughness: .6 }); for (const s of [0, .13]) { K.box(m, .085, .02, .23, -.52 + s, .01, 1.84); } }
    return assemble(K, [['standing_fan', .42, -1.9, .35]], 'face');
  }
  return { flat, face };
}
