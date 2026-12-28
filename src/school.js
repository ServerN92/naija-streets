/* ================= THE TWO BIG SCHOOLS, OUTSIDE =================
   The two school compounds with a playing field were on the map already. Here they get their own look:
   - vip: the private school. Every building stands where it stood, rebuilt in cream and navy with gold; a grand gate, a paved
     court with a fountain, lawns, hedges, lamps, flags.
   - gov: the government school. The sand stays; an assembly ground with the flag, whitewashed stones along the way in, a tap
     stand, benches, a notice board, a wall painting.
   Built here, nothing to download. Metres. at() turns places of the map; every block looks to +z before it is turned. */
export const VIP_NAME = 'GehGeh School of Wisdom and Understanding', GOV_NAME = 'Mushin Community Government School';

export function createCampus({ THREE, merge, grass, aniso = 4 }) {
  const PI = Math.PI, NAVY = '#16284f', GOLD = '#d2a544', CREAM = '#cbb88e';
  const M = {}, mat = (c, o = {}) => { const k = c + JSON.stringify(o); return M[k] || (M[k] = new THREE.MeshStandardMaterial({ color: c, roughness: .75, ...o })); };
  const gold = mat(GOLD, { metalness: .85, roughness: .28 }), white = mat('#e4dcc8', { roughness: .6 }), navy = mat(NAVY, { roughness: .5 }), roof = mat('#1d3058', { roughness: .6, side: THREE.DoubleSide }), stone = mat('#cfc6b4', { roughness: .85 }), dark = mat('#15181d', { roughness: .4, metalness: .5 });
  const lampM = new THREE.MeshStandardMaterial({ color: '#fff6de', emissive: '#ffdf9e', emissiveIntensity: 0 });
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tex = (w, h, draw, rep = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const speck = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '70,56,36' : '255,250,235'},${a * rnd()})`; const s = 1 + rnd() * 4; g.fillRect(rnd() * w, rnd() * h, s, s); } };

  // one bay of a front, 3 m wide and one storey high: a tall window in a white frame. lit: the same bay at night
  const bay = lit => tex(512, 256, (g, w, h) => { g.fillStyle = lit ? '#000' : CREAM; g.fillRect(0, 0, w, h); if (!lit) speck(g, w, h, 500, .07);
    for (let q = 0; q < 2; q++) { const x = q * 256; if (lit) { if (q) { const k = g.createLinearGradient(0, 40, 0, 200); k.addColorStop(0, '#ffdf9a'); k.addColorStop(1, '#c98f3e'); g.fillStyle = k; g.fillRect(x + 78, 44, 100, 150); } continue; }
      g.fillStyle = '#e9e1cd'; g.fillRect(x + 62, 26, 132, 186); g.fillRect(x + 54, 208, 148, 12); g.fillStyle = GOLD; g.fillRect(x + 118, 18, 20, 16); g.fillStyle = NAVY; g.fillRect(x + 72, 38, 112, 162);
      const k = g.createLinearGradient(x + 78, 44, x + 170, 200); k.addColorStop(0, '#9fc3d8'); k.addColorStop(.45, '#5f8199'); k.addColorStop(.5, '#7fa3b8'); k.addColorStop(1, '#33485a'); g.fillStyle = k; g.fillRect(x + 78, 44, 100, 150);
      g.fillStyle = NAVY; g.fillRect(x + 125, 44, 6, 150); g.fillRect(x + 78, 92, 100, 6); g.fillStyle = '#e9e1cd'; g.fillRect(x, 0, 14, h); g.fillRect(x + 242, 0, 14, h); g.fillStyle = 'rgba(60,46,28,.18)'; g.fillRect(x + 14, 0, 3, h); g.fillRect(x + 62, 220, 132, 4); }
    if (!lit) { g.fillStyle = '#e9e1cd'; g.fillRect(0, 238, w, 18); g.fillStyle = 'rgba(60,46,28,.2)'; g.fillRect(0, 235, w, 3); } });
  let wallM = null; const front = () => wallM || (wallM = new THREE.MeshStandardMaterial({ map: bay(0), emissiveMap: bay(1), emissive: '#ffffff', emissiveIntensity: 0, roughness: .7 }));
  // the court: cream slabs with navy and gold stars; the paths: small blocks with a navy border
  const court = () => tex(512, 512, (g, w) => { const q = w / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 158 + rnd() * 20; g.fillStyle = `rgb(${v},${v - 8},${v - 26})`; g.fillRect(i * q + 1, j * q + 1, q - 2, q - 2); } speck(g, w, w, 2600, .14);
    const star = (x, y, r0, r1, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * PI / 8, r = i % 2 ? r1 : r0; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); }; star(w / 2, w / 2, 122, 54, NAVY); star(w / 2, w / 2, 62, 28, GOLD); for (const [x, y] of [[0, 0], [w, 0], [0, w], [w, w]]) star(x, y, 60, 26, '#2a2f3a'); });
  const blocks = () => tex(256, 256, (g, w) => { g.fillStyle = '#8f8674'; g.fillRect(0, 0, w, w); for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) { const v = 136 + rnd() * 34, x = i * 64 + (j % 2) * 32; g.fillStyle = `rgb(${v},${v - 9},${v - 28})`; g.fillRect(x + 1.5, j * 32 + 1.5, 61, 29); } speck(g, w, w, 900, .16); });
  const sign = (t, bg, fg, w, h, o = {}) => new THREE.MeshStandardMaterial({ roughness: .55, map: tex(1024, Math.round(1024 * h / w), (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); if (o.edge) { g.strokeStyle = o.edge; g.lineWidth = 8; g.strokeRect(12, 12, W - 24, H - 24); }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; const L = t.split('\n'); L.forEach((s, i) => { let f = H / L.length * .62 * (i && !o.even ? .62 : 1); do { g.font = `700 ${f}px ${o.font || 'Georgia,serif'}`; f *= .95; } while (g.measureText(s).width > W * .9); g.fillText(s, W / 2, H * (i + .5) / L.length + (i ? -H * .03 : H * .02)); }); }, false) });

  function maker() {   // parts by material; put() turns a thing made round 0,0 and sets it on the map
    const by = new Map(), add = (m, g) => { const q = g.index ? g.toNonIndexed() : g; (by.get(m) || by.set(m, []).get(m)).push(q); return q; };
    const K = { by, add, box: (m, w, h, d, x, y, z, ry = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y + h / 2, z); add(m, g); }, cyl: (m, r0, r1, h, x, y, z, s = 14) => add(m, new THREE.CylinderGeometry(r0, r1, h, s).translate(x, y + h / 2, z)), ball: (m, r, x, y, z) => add(m, new THREE.SphereGeometry(r, 14, 10).translate(x, y, z)),
      put(x, z, ry, f) { const k = maker(); f(k); for (const [m, L] of k.by) for (const q of L) { q.rotateY(ry); q.translate(x, 0, z); add(m, q); } },
      done() { const G = new THREE.Group(); for (const [m, L] of by) { const o = new THREE.Mesh(merge(L, false), m); o.castShadow = m !== lampM && !m.userData.flat; o.receiveShadow = true; G.add(o); } return G; } };
    return K; }

  // a building of the private school: bays of windows, white corners, a gold line, a navy roof
  function block(k, w, d, n, o = {}) { const H = 3.5, h = n * H, by = .35, W = front();
    k.box(stone, w + .3, by, d + .3, 0, 0, 0);
    for (const [L, x, z, r] of [[w, 0, d / 2, 0], [w, 0, -d / 2, PI], [d, w / 2, 0, PI / 2], [d, -w / 2, 0, -PI / 2]]) { const g = new THREE.PlaneGeometry(L, h), u = g.attributes.uv, c = Math.max(1, Math.round(L / 3)) / 2; for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) * c, u.getY(i) * n); g.rotateY(r); g.translate(x, by + h / 2, z); k.add(W, g); }
    for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) k.box(white, .5, h, .5, x, by, z);
    k.box(white, w + .7, .34, d + .7, 0, by + h, 0); k.box(gold, w + .74, .07, d + .74, 0, by + h - .1, 0);
    const y0 = by + h + .34, e = .5, rh = Math.min(2.6, d * .24), X = w / 2 + e, Z = d / 2 + e, r = Math.max(0, X - Z), P = [[-X, y0, Z], [X, y0, Z], [X, y0, -Z], [-X, y0, -Z], [-r, y0 + rh, 0], [r, y0 + rh, 0]], T = [[0, 1, 5], [0, 5, 4], [1, 2, 5], [2, 3, 4], [2, 4, 5], [3, 0, 4]], v = [];
    for (const t of T) for (const i of t) v.push(...P[i]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(v.length / 3 * 2), 2)); g.computeVertexNormals(); k.add(roof, g);
    if (!o.main) { const dz = d / 2 + .03; k.box(white, 1.9, 2.7, .1, 0, by, dz); k.box(navy, 1.5, 2.4, .12, 0, by, dz + .02); k.box(gold, .04, .5, .16, .12, by + 1, dz + .02); k.box(gold, .04, .5, .16, -.12, by + 1, dz + .02); if (w > 7) { k.box(white, 3, .16, 1.3, 0, by + 2.9, d / 2 + .6); k.box(gold, 3.04, .05, 1.34, 0, by + 2.87, d / 2 + .6); k.box(stone, 2.6, .18, 1.1, 0, 0, d / 2 + .7); } return; }
    // the main hall: a porch of six columns, a gable with the crest, glass doors
    const pd = 3, pw = Math.min(15, w * .5), ph = 2 * H, pz = d / 2; k.box(stone, pw + 1, by, pd + .8, 0, 0, pz + pd / 2 + .2); k.box(stone, pw + 1.8, by * .5, .5, 0, 0, pz + pd + .85);
    for (let i = 0; i < 6; i++) { const x = (i - 2.5) * (pw - 1) / 5; k.cyl(white, .27, .33, ph, x, by, pz + pd - .4, 20); k.cyl(gold, .4, .36, .16, x, by + ph - .3, pz + pd - .4, 20); k.box(white, .84, .22, .84, x, by, pz + pd - .4); }
    k.box(white, pw + .8, .9, pd + .4, 0, by + ph, pz + pd / 2); k.box(gold, pw + .86, .08, pd + .46, 0, by + ph, pz + pd / 2);
    { const s = new THREE.Shape(); s.moveTo(-pw / 2 - .6, 0); s.lineTo(pw / 2 + .6, 0); s.lineTo(0, 2.5); s.closePath(); const q = new THREE.ExtrudeGeometry(s, { depth: pd + .5, bevelEnabled: false }); q.translate(0, by + ph + .9, pz - .05); k.add(white, q); k.add(gold, new THREE.TorusGeometry(.72, .09, 10, 32).translate(0, by + ph + 1.85, pz + pd + .5)); k.add(navy, new THREE.CircleGeometry(.68, 28).translate(0, by + ph + 1.85, pz + pd + .49)); for (let i = 0; i < 5; i++) { const a = (i - 2) * .3; k.box(gold, .1, .34 + .14 * (i % 2 ? 0 : 1), .05, a, by + ph + 1.72, pz + pd + .52); } k.box(gold, .74, .12, .06, 0, by + ph + 1.6, pz + pd + .52); }
    k.add(sign(VIP_NAME.toUpperCase(), '#fbf8ef', NAVY, pw * .86, .7), new THREE.PlaneGeometry(pw * .86, .7).translate(0, by + ph + .46, pz + pd + .23));
    k.box(navy, 4.4, 3.1, .12, 0, by, pz + .06); k.add(mat('#bfe0ee', { roughness: .08, metalness: .2, emissive: '#ffe2a8', emissiveIntensity: .18 }), new THREE.PlaneGeometry(4.1, 2.9).translate(0, by + 1.5, pz + .14)); for (const x of [-2.05, -1, 0, 1, 2.05]) k.box(gold, .07, 2.95, .1, x, by, pz + .15); k.box(gold, 4.2, .07, .1, 0, by + 2.3, pz + .15); for (const x of [-.14, .14]) k.cyl(gold, .025, .025, .9, x, by + .7, pz + .24, 8); }

  const lamp = (k, x, z) => { k.cyl(dark, .1, .14, .3, x, 0, z, 10); k.cyl(dark, .045, .055, 3.1, x, .3, z, 8); k.box(gold, .3, .05, .3, x, 3.38, z); k.ball(lampM, .17, x, 3.62, z); k.cyl(dark, .02, .2, .1, x, 3.79, z, 10); };
  const bench = (k, x, z, ry, c = white) => k.put(x, z, ry, q => { q.box(c, 1.7, .07, .42, 0, .42, 0); q.box(c, 1.7, .36, .06, 0, .52, -.2); for (const s of [-.7, .7]) q.box(dark, .08, .42, .4, s, 0, 0); });
  const hedgeM = mat('#ffffff'); const hedge = (k, x0, z0, x1, z1, h = .7) => { const L = Math.hypot(x1 - x0, z1 - z0); if (L < .6) return; if (!hedgeM.map) { hedgeM.map = tex(128, 128, (g, w) => { g.fillStyle = '#29471f'; g.fillRect(0, 0, w, w); for (let i = 0; i < 900; i++) { const v = rnd(); g.fillStyle = `rgb(${34 + v * 44 | 0},${68 + v * 66 | 0},${26 + v * 26 | 0})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * w, 3.4, 1.8, rnd() * 6, 0, 7); g.fill(); } }); hedgeM.roughness = 1; }
    const g = new THREE.BoxGeometry(L, h, .6, Math.max(1, Math.round(L)), 1, 1), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * L / 1.2, u.getY(i) * .7); g.rotateY(-Math.atan2(z1 - z0, x1 - x0)); g.translate((x0 + x1) / 2, h / 2, (z0 + z1) / 2); k.add(hedgeM, g); };
  const flowers = (k, x, z, r, n) => { const C = ['#d8344e', '#f2c230', '#f4f0f4', '#b23fa0']; for (let i = 0; i < n; i++) { const a = rnd() * 6.28, q = Math.sqrt(rnd()) * r; k.add(mat(C[i % 4], { roughness: .9 }), new THREE.IcosahedronGeometry(.09 + rnd() * .05, 0).translate(x + Math.cos(a) * q, .3 + rnd() * .14, z + Math.sin(a) * q)); } };
  const flagTex = c => tex(192, 96, (g, w, h) => { if (c) { g.fillStyle = NAVY; g.fillRect(0, 0, w, h); g.fillStyle = GOLD; g.fillRect(0, h * .44, w, 9); g.beginPath(); g.arc(w / 2, h / 2, 22, 0, 7); g.fill(); } else { g.fillStyle = '#f5f5f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#0e7a43'; g.fillRect(0, 0, w / 3, h); g.fillRect(w * 2 / 3, 0, w / 3, h); } }, false);
  const flagM = [0, 1].map(() => null), flag = (k, x, z, c, h = 7) => { const m = flagM[c] || (flagM[c] = new THREE.MeshStandardMaterial({ map: flagTex(c), side: THREE.DoubleSide, roughness: .9 })); k.cyl(mat('#dfe2e4', { metalness: .6, roughness: .35 }), .04, .06, h, x, 0, z, 10); k.ball(gold, .09, x, h + .05, z); const g = new THREE.PlaneGeometry(1.8, .95, 16, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 4.4) * .12); g.computeVertexNormals(); k.add(m, g.translate(x + .94, h - .55, z)); };
  // flat things on the ground: a ground picture that goes with the place on the map, so pieces meet without a seam
  const ground = (k, m, pts, y, s) => { const C = pts.map(p => new THREE.Vector2(p[0], p[1])), P = [], U = []; for (const t of THREE.ShapeUtils.triangulateShape(C, [])) { let [a, b, c] = t.map(i => pts[i]); if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) [b, c] = [c, b]; for (const q of [a, b, c]) { P.push(q[0], y, q[1]); U.push(q[0] / s, -q[1] / s); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); k.add(m, g); };
  const flat = (o, lift) => { const m = new THREE.MeshStandardMaterial({ roughness: .95, polygonOffset: true, polygonOffsetFactor: -lift, polygonOffsetUnits: -lift * 2, ...o }); m.userData.flat = 1; return m; };
  const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

  // the wall round a compound, leaving the gap of the gate
  function wall(k, pts, gate, gap, open) { for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 1) continue; const ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L, r = -Math.atan2(uz, ux);
      for (const [a, b] of gate.i === i ? [[0, L / 2 - gap], [L / 2 + gap, L]] : [[0, L]]) for (let t = a; t < b - .2; t += 4) { const e = Math.min(b, t + 4), m = (t + e) / 2, x = p[0] + ux * m, z = p[1] + uz * m; if (!open(x, z)) continue; const w = e - t;
        k.put(x, z, r, c => { c.box(mat(CREAM), w, 1.1, .22, 0, 0, 0); c.box(navy, w, .16, .26, 0, 1.1, 0); for (let s = -w / 2 + .3; s < w / 2; s += .4) { c.box(dark, .04, 1.1, .04, s, 1.26, 0); c.box(gold, .05, .12, .05, s, 2.3, 0); } c.box(dark, w, .05, .05, 0, 2.1, 0); c.box(mat(CREAM), .5, 2.5, .5, -w / 2, 0, 0); c.box(white, .62, .12, .62, -w / 2, 2.5, 0); }); } } }

  /* the private school. S: {pts, gate:{i,mx,mz,ry}, blds:[{x,z,ry,w,d}], door block first; court, paths: rectangles; fountain:[x,z]} */
  function vip(S, open) { const k = maker();
    const lawn = flat({ map: grass, color: '#a39a78' }, 1), pave = flat({ map: court(), roughness: .5 }, 3), path = flat({ map: blocks(), roughness: .85 }, 2);
    ground(k, lawn, S.pts, .018, 6); for (const r of S.paths) ground(k, path, rect(...r), .026, 1.6); ground(k, pave, rect(...S.court), .032, 3.2); wall(k, S.pts, S.gate, 4.6, open);
    S.blds.forEach((b, i) => k.put(b.x, b.z, b.ry, q => block(q, b.w, b.d, i ? b.w * b.d > 95 ? 2 : 1 : 3, { main: !i })));
    // the gate: two towers, a beam with the name, the leaves standing open, the guard's house
    k.put(S.gate.mx, S.gate.mz, S.gate.ry, q => { for (const s of [-1, 1]) { q.box(mat(CREAM), 1.5, 5.2, 1.5, s * 4.35, 0, 0); q.box(navy, 1.56, .9, 1.56, s * 4.35, 0, 0); for (const [y, h, w] of [[.9, .08, 1.62], [4.5, .1, 1.62], [5.2, .22, 1.8]]) q.box(y === 5.2 ? white : gold, w, h, w, s * 4.35, y, 0); q.cyl(roof, .02, 1.15, 1.3, s * 4.35, 5.42, 0, 4); q.ball(gold, .16, s * 4.35, 6.8, 0); q.ball(lampM, .2, s * 4.35, 3.4, .86); q.box(gold, .16, .1, .2, s * 4.35, 3.1, .82);
        q.put(s * 3.5, -.1, s * -1.25, g => { for (let i = 0; i < 12; i++) { const x = -s * (.15 + i * .27), h = 2.2 + Math.sin(i / 11 * PI / 2) * .5; g.box(dark, .05, h, .05, x, .12, 0); g.add(gold, new THREE.ConeGeometry(.05, .16, 6).translate(x, h + .2, 0)); } for (const y of [.2, 1.1, 2.1]) g.box(dark, 3.1, .07, .06, -s * 1.6, y, 0); g.add(gold, new THREE.TorusGeometry(.34, .04, 8, 24).translate(-s * 1.6, 1.62, .03)); }); }
      q.box(white, 7.4, 1.15, .6, 0, 4.35, 0); q.box(gold, 7.4, .09, .7, 0, 4.3, 0); q.box(gold, 7.4, .09, .7, 0, 5.46, 0); const n = sign(VIP_NAME.toUpperCase() + '\nKNOWLEDGE IS WEALTH', NAVY, '#f0cf7c', 6.9, .95, { edge: GOLD }); q.add(n, new THREE.PlaneGeometry(6.9, .95).translate(0, 4.93, .31)); q.add(n, new THREE.PlaneGeometry(6.9, .95).rotateY(PI).translate(0, 4.93, -.31)); });
    k.put(...S.guard, q => { q.box(mat(CREAM), 2.4, 2.6, 2.4, 0, 0, 0); q.box(navy, 2.46, .7, 2.46, 0, 0, 0); q.box(mat('#9cc4d6', { roughness: .1, metalness: .3 }), 1.6, 1, 2.46, 0, 1.15, 0); q.box(white, 3, .18, 3, 0, 2.6, 0); q.cyl(roof, .02, 2, .9, 0, 2.78, 0, 4); });
    // the fountain: two basins, water, a gold open book on top
    { const [x, z] = S.fountain, water = mat('#6fb6cf', { roughness: .08, metalness: .25, transparent: true, opacity: .86 }); k.cyl(white, 2.7, 2.8, .5, x, 0, z, 40); k.cyl(gold, 2.74, 2.74, .06, x, .47, z, 40); k.cyl(water, 2.4, 2.4, .05, x, .5, z, 36); k.cyl(white, .3, .45, 1.2, x, .4, z, 18); k.cyl(white, 1.15, .4, .36, x, 1.5, z, 28); k.cyl(water, 1.02, 1.02, .04, x, 1.84, z, 24); k.cyl(gold, .12, .2, .7, x, 1.8, z, 14); for (const s of [-1, 1]) k.add(gold, new THREE.BoxGeometry(.62, .06, .8).rotateZ(s * .35).translate(x + s * .3, 2.62, z));
      const jet = mat('#e8f6fb', { transparent: true, opacity: .5, roughness: .2 }); for (let i = 0; i < 12; i++) { const a = i * PI / 6, c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x + Math.cos(a) * 1.05, 1.86, z + Math.sin(a) * 1.05), new THREE.Vector3(x + Math.cos(a) * 1.6, 2.15, z + Math.sin(a) * 1.6), new THREE.Vector3(x + Math.cos(a) * 2, .55, z + Math.sin(a) * 2)); k.add(jet, new THREE.TubeGeometry(c, 8, .035, 5)); } }
    for (const [x, z, c] of S.flags) flag(k, x, z, c); for (const h of S.hedges) hedge(k, ...h); for (const [x, z] of S.lamps) if (open(x, z)) lamp(k, x, z); for (const b of S.benches) bench(k, ...b); for (const [x, z, r] of S.beds) { k.cyl(stone, r + .15, r + .2, .2, x, 0, z, 26); k.cyl(mat('#3d5a26', { roughness: 1 }), r, r, .1, x, .16, z, 26); flowers(k, x, z, r * .9, Math.round(r * 34)); }
    return k.done(); }

  /* the government school: the ground stays as it is */
  function gov(S, open) { const k = maker(), blue = mat('#2f62a8', { roughness: .8 }), lime = mat('#eeebe0', { roughness: 1 }), wood = mat('#7a5a38', { roughness: .9 }), conc = mat('#a9a294', { roughness: .95 });
    // whitewashed and blue stones along the way from the gate to the classrooms
    for (let i = 0; i < S.way.length - 1; i++) { const [a, b] = S.way[i], [c, d] = S.way[i + 1], L = Math.hypot(c - a, d - b), ux = (c - a) / L, uz = (d - b) / L; for (let t = .8, n = 0; t < L; t += 1.7, n++) for (const s of [-1, 1]) { const x = a + ux * t - uz * s * 1.9, z = b + uz * t + ux * s * 1.9; if (open(x, z)) k.add(n % 2 ? blue : lime, new THREE.DodecahedronGeometry(.2 + rnd() * .05, 0).scale(1.2, .85, 1).rotateY(rnd() * 6).translate(x, .09, z)); } }
    // the assembly ground: a worn slab, lines to stand on, the flag on its step
    k.put(S.hall[0], S.hall[1], S.hall[2], q => { q.box(conc, 16, .06, 9, 0, 0, 0); for (let i = -3; i <= 3; i++) q.box(lime, .09, .065, 7.4, i * 2.1, 0, .5); q.box(conc, 2.4, .3, 1.6, 0, 0, -5.4); q.box(blue, 2.44, .08, 1.64, 0, .24, -5.4); flag(q, 0, -5.4, 0, 7.5); q.put(3.2, -5.4, 0, b => { for (const s of [-1.3, 1.3]) b.box(blue, .08, 2.2, .08, s, 0, 0); b.box(blue, 2.8, 1.36, .07, 0, .9, -.01); b.add(sign('ASSEMBLY 7:45 AM\nBe early. Be neat. Greet your teachers.', '#1d3b30', '#f1efe2', 2.6, 1.2, { font: '"Segoe Print","Comic Sans MS",cursive' }), new THREE.PlaneGeometry(2.6, 1.2).translate(0, 1.58, .04)); }); });
    // the painted name board by the gate, the tank with its taps, benches
    k.put(...S.board, q => { q.box(conc, 5.2, 2.1, .25, 0, 0, 0); q.box(blue, 5.3, .16, .32, 0, 2.1, 0); q.add(sign(GOV_NAME.toUpperCase() + '\nMotto: Education is light', '#f1eee2', '#1d4a94', 5, 1.8, { edge: '#1d4a94', font: 'Arial,sans-serif' }), new THREE.PlaneGeometry(5, 1.8).translate(0, 1.1, .14)); });
    k.put(...S.tank, q => { for (const x of [-.8, .8]) for (const z of [-.8, .8]) q.box(blue, .1, 3, .1, x, 0, z); q.box(blue, 1.9, .1, 1.9, 0, 3, 0); q.cyl(mat('#20242a', { roughness: .6 }), .85, .9, 1.5, 0, 3.1, 0, 20); q.cyl(mat('#20242a', { roughness: .6 }), .3, .7, .22, 0, 4.6, 0, 16); q.box(conc, 2.6, .5, .5, 0, 0, 1.5); for (const x of [-.9, -.3, .3, .9]) { q.box(gold, .04, .04, .2, x, .85, 1.42); q.box(gold, .04, .1, .04, x, .77, 1.52); } q.box(mat('#9aa0a4', { metalness: .6, roughness: .4 }), 2.4, .06, .06, 0, .85, 1.32); });
    for (const [x, z, r] of S.benches) if (open(x, z)) bench(k, x, z, r, wood);
    // two goals of knowledge on the classroom wall: ABC and a map of the words, painted by the pupils
    for (const [x, z, r, t, c] of S.murals) k.put(x, z, r, q => q.add(sign(t, c, '#fffbe8', 4.4, 1.3, { font: '"Segoe Print","Comic Sans MS",cursive', edge: '#f2c230' }), new THREE.PlaneGeometry(4.4, 1.3).translate(0, 1.7, .05)));
    return k.done(); }

  return { vip, gov, lampOn: v => { lampM.emissiveIntensity = v > 0 ? 3 : 0; if (wallM) wallM.emissiveIntensity = v > 0 ? .75 : 0; } };
}

// the plan of the private school on the map (the buildings themselves come from the city: main hall first)
export const VIP_PLAN = {
  main: [-133.3, 1164.3], court: [-128, 1133, -110.6, 1181], fountain: [-116.9, 1165.2], guard: [-113.2, 1142.8, Math.PI / 2],
  paths: [[-240, 1131.6, -128, 1135.6], [-184, 1135.6, -180, 1262], [-180, 1192.4, -112, 1196], [-120, 1181, -115.4, 1192.4], [-180, 1254.4, -141, 1257.6]],
  flags: [[-122.4, 1153.2, 0], [-122.4, 1175.4, 1]],
  hedges: [[-126.6, 1137, -126.6, 1146.4], [-238, 1130.4, -231, 1130.4], [-195, 1130.4, -130, 1130.4], [-178.6, 1137.4, -178.6, 1190.6], [-185.6, 1137.4, -185.6, 1190], [-113.6, 1183, -113.6, 1191], [-160, 1197.4, -170, 1197.4], [-185.2, 1246, -185.2, 1256]],
  lamps: [[-112.4, 1158], [-112.4, 1173], [-126.6, 1147.4], [-126.6, 1180], [-141, 1130.9], [-156, 1130.9], [-174, 1130.9], [-190, 1130.9], [-178.8, 1136.6], [-179, 1152], [-179, 1170], [-179, 1190], [-185.4, 1206], [-179, 1222], [-185.4, 1244], [-142, 1191.8], [-160, 1191.8], [-121.4, 1187]],
  benches: [[-114.2, 1171.6, -Math.PI / 2], [-114.2, 1160, -Math.PI / 2], [-186.4, 1150, -Math.PI / 2], [-186.4, 1176, -Math.PI / 2], [-150, 1197.6, 0]],
  beds: [[-119, 1138.4, 1.6], [-124, 1178, 1.1], [-196, 1150, 2.2], [-196, 1176, 2.2]],
};
export const GOV_PLAN = {
  main: [-163.3, 134.1], way: [[-260.6, 105.2], [-240, 112], [-197, 116.6], [-172.6, 131]], hall: [-184, 151, Math.PI / 2 + .1], board: [-249, 101.2, -Math.PI / 2 + .06], tank: [-208, 101, 0],
  benches: [[-191, 108.5, 0], [-216, 104, 0], [-232, 102.4, 0], [-205, 121.6, Math.PI]], murals: [],
};
