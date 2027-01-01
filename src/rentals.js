/* ================= HALF THE HOUSES OF LAGOS ARE TO LET =================
   About 36,000 homes stand in the city. A fixed rule (the same on every phone and PC) makes more than half of them rentable:
   the kind of house says what is inside (a zinc house: a zinc room, a duplex: the big flat ...). Nothing is made for a
   house until you come near it: then its TO LET board, its front door and its price are there.
   One household per house: the server (server/src/homes.js) keeps who lives where; a taken house loses its board.
   An id is '<type>:<x>:<z>', the same form as the 88 houses that were there before. */
const KIND = { zinc: ['zinc'], wood: ['wood'], faceme: ['single', 'double'], bungalow: ['double', 'self', 'mini'], storey: ['self', 'mini', 'two'], house: ['two'], flats3: ['self', 'mini'], flats4: ['mini', 'two'], dup1: ['dup'], dup2: ['dup'], dup3: ['dup'], dup4: ['dup'], dup5: ['dup'] };
export const RENT_KINDS = Object.keys(KIND);
export const RENT_SHARE = .64;   // of the houses picked; with the blocked doors taken out more than half of all homes are to let
const hash = (x, z, n) => { let h = (Math.imul(Math.round(x) + 20011, 73856093) ^ Math.imul(Math.round(z) + 20021, 19349663) ^ Math.imul(n + 1, 83492791)) >>> 0; h = Math.imul(h ^ h >>> 15, 2246822519) >>> 0; h = Math.imul(h ^ h >>> 13, 3266489917) >>> 0; return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export const mayLet = (k, x, z) => k in KIND && hash(x, z, 0) < RENT_SHARE;   // (a house that is never to let can be a place of work: game.js DSK.sites)
export const rentType = (k, x, z) => { const T = KIND[k]; return T ? T[hash(x, z, 1) * T.length | 0] : ''; };

// the face of a board, 256 x 170: TO LET with the kind of house and its price, or (T null) the green RENTING of a house somebody lives in
export function boardFace(g, x, y, T, naira) {
  const line = (s, yy, px, col) => { g.fillStyle = col; g.font = `900 ${px}px Outfit, Arial, sans-serif`; const w = g.measureText(s).width; if (w > 226) g.font = `900 ${px * 226 / w}px Outfit, Arial, sans-serif`; g.fillText(s, x + 128, y + yy); }; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f3ead2'; g.fillRect(x + 2, y + 2, 252, 166);
  if (!T) { g.fillStyle = '#1f7a45'; g.fillRect(x + 8, y + 8, 240, 154); line('RENTING', 87, 50, '#fff7e6'); return; }
  g.fillStyle = '#a3201c'; g.fillRect(x + 8, y + 8, 240, 66); line('TO LET', 42, 54, '#fff7e6'); line((T.bn || T.n).toUpperCase(), 99, 30, '#2b2119'); line(naira(T.p) + ' A DAY', 139, 30, '#a3201c');
}
// where the board of a house stands: beside the house next to its wall, so the front stays open to look at; only where there is no room
// at either side it stands against the front wall at a corner. W: (across, out) of the house -> the city; u: where the door is
export function boardSpot(W, hw, hd, u, road, hit) {
  const s = u < 0 ? -1 : 1; for (const [a, b] of [[s * (hw + .8), hd - .5], [-s * (hw + .8), hd - .5], [s * (hw + .8), hd - 1.6], [-s * (hw + .8), hd - 1.6], [-s * (hw - .7), hd + .35], [s * (hw - .7), hd + .35]]) { if (Math.abs(a) < hw && Math.abs(a - u) < 1.35) continue; const q = W(a, b); if (!road(q.x, q.z, .3) && !hit(q.x, q.z, Math.abs(a) < hw ? .2 : .6)) return q; }
  return W(u < 0 ? hw - .7 : -hw + .7, hd + .35);
}
export function createRentals(A) {
  const { THREE, types: LT, doors: DO, models: MO } = A, CELL = 64, grid = new Map(), made = new Map(), occ = new Map(), R = A.low ? 62 : 92, CAP = A.low ? 48 : 90;
  let all = 0;
  const key = (a, b) => a * 4096 + b;
  function fill() { if (all) return; for (const S of A.sets()) for (const k of RENT_KINDS) for (const h of S[k] || []) { if (!MO[k] || h.off) continue; all++; const q = key(Math.floor(h.x / CELL) + 2048, Math.floor(h.z / CELL) + 2048); (grid.get(q) || grid.set(q, []).get(q)).push([k, h]); } }
  function around(x, z, r, f) { fill(); const a0 = Math.floor((x - r) / CELL), a1 = Math.floor((x + r) / CELL), b0 = Math.floor((z - r) / CELL), b1 = Math.floor((z + r) / CELL); for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) for (const q of grid.get(key(a + 2048, b + 2048)) || []) if (Math.hypot(q[1].x - x, q[1].z - z) <= r) f(q[0], q[1]); }
  // everything about one house: its door, the spot of its board, its type. null: you cannot reach its door
  function info(k, h) {
    if (made.has(h)) return made.get(h);
    const M = MO[k], t = rentType(k, h.x, h.z), T = LT[t], c = Math.cos(h.ry), s = Math.sin(h.ry), W = (u, w) => ({ x: h.x + c * u + s * w, z: h.z - s * u + c * w }), hd = M.D * h.sz / 2, hw = M.W * h.sx / 2, D = DO[k] || [0], n0 = hash(h.x, h.z, 2) * D.length | 0; let L = null;
    for (let i = 0; i < D.length && !L; i++) { const u = D[(n0 + i) % D.length] * h.sx, door = W(u, hd + .75); if (!A.land(door.x, door.z) || A.road(door.x, door.z, -.3) || A.hit(door.x, door.z, .32)) continue;
      const brd = boardSpot(W, hw, hd, u, A.road, A.hit);
      const step = W(u, hd + 1.5), wcs = []; if (T.wc) { for (const [a, b] of [[-hw - 1.7, -hd * .55], [hw + 1.7, -hd * .55], [-hw * .5, -hd - 1.7], [hw * .5, -hd - 1.7], [-hw - 1.7, 0], [hw + 1.7, 0], [-hw - 2.4, -hd - .6], [hw + 2.4, -hd - .6]]) { const q = W(a, b), f = W(a, b + 1.75); if (A.land(q.x, q.z) && !A.road(q.x, q.z, .6) && !A.hit(q.x, q.z, 1.2) && !A.hit(f.x, f.z, .4)) { wcs.push({ ...q, ry: h.ry }); break; } } }
      L = { id: `${t}:${Math.round(h.x)}:${Math.round(h.z)}`, t, T, k, h, v: hash(h.x, h.z, 3) * 3 | 0, mass: true, door, brd: { ...brd, ry: h.ry }, man: { ...step, ry: h.ry }, out: { ...(A.road(step.x, step.z, 0) ? door : step), ry: h.ry }, wcs }; A.lord(L, hash(h.x, h.z, 4)); }
    if (made.size > 1500) { const keep = new Set(near); for (const [q, l] of made) if (!l || !keep.has(l) && !A.mine(l)) made.delete(q); }
    made.set(h, L); return L;
  }
  const toLet = h => hash(h.x, h.z, 0) < RENT_SHARE && !A.skip(h);
  // the house of an id, wherever it stands (your own home far away, a friend's)
  const byId = new Map();
  function get(id) {
    const m = /^([a-z]{2,6}):(-?\d{1,5}):(-?\d{1,5})$/.exec(id); if (!m) return undefined; if (byId.has(id)) return byId.get(id) || undefined; let L = null; const x = +m[2], z = +m[3];
    around(x, z, 2, (k, h) => { if (!L && Math.round(h.x) === x && Math.round(h.z) === z && toLet(h)) { const q = info(k, h); if (q && q.id === id) L = q; } });
    if (byId.size > 400) byId.clear(); byId.set(id, L); return L || undefined;
  }
  // ---- the boards: one picture with all the kinds, one mesh, written again when you have walked some steps
  const near = []; let mesh = null, px = 1e9, pz = 1e9, t = 0, dirty = false; const UV = {}; let TPL = null;
  function kit() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'), names = [...A.boards]; g.fillStyle = '#5a4330'; g.fillRect(0, 0, 1024, 512);
    names.forEach((n, i) => { const x = i % 4 * 256, y = (i / 4 | 0) * 170; boardFace(g, x, y, LT[n], A.naira); UV[n] = [(x + 3) / 1024, 1 - (y + 167) / 512, (x + 253) / 1024, 1 - (y + 3) / 512]; });
    boardFace(g, 768, 340, null); UV.taken = [771 / 1024, 1 - 507 / 512, 1021 / 1024, 1 - 343 / 512];
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    const parts = [new THREE.BoxGeometry(.07, 1.95, .03).translate(-.52, .97, 0), new THREE.BoxGeometry(.07, 1.95, .03).translate(.52, .97, 0), new THREE.BoxGeometry(1.24, .84, .03).translate(0, 1.42, 0), new THREE.PlaneGeometry(1.18, .78).translate(0, 1.42, .026), new THREE.PlaneGeometry(1.18, .78).rotateY(Math.PI).translate(0, 1.42, -.026)].map(q => q.toNonIndexed());
    TPL = { n: 0, p: [], m: [], u: [], f: [] }; parts.forEach((q, i) => { const P = q.attributes.position; for (let j = 0; j < P.count; j++) { TPL.p.push(P.getX(j), P.getY(j), P.getZ(j)); TPL.m.push(q.attributes.normal.getX(j), q.attributes.normal.getY(j), q.attributes.normal.getZ(j)); TPL.u.push(q.attributes.uv.getX(j), q.attributes.uv.getY(j)); TPL.f.push(i > 2 ? 1 : 0); TPL.n++; } q.dispose(); });
    const N = CAP * TPL.n, G = new THREE.BufferGeometry(); for (const [a, k] of [['position', 3], ['normal', 3], ['uv', 2]]) { const q = new THREE.BufferAttribute(new Float32Array(N * k), k); q.setUsage(THREE.DynamicDrawUsage); G.setAttribute(a, q); }
    G.boundingSphere = new THREE.Sphere(new THREE.Vector3(), R + 12); mesh = new THREE.Mesh(G, new THREE.MeshStandardMaterial({ map: tx, roughness: .9 })); mesh.name = 'to_let_boards'; mesh.receiveShadow = true; A.scene.add(mesh);
  }
  const sold = L => { const o = occ.get(L.id); return A.bought(L) || !!(o && o.own); }, taken = L => occ.has(L.id) || A.mine(L);   // (a house somebody bought has no board any more)
  function draw() {
    if (!mesh) kit(); const G = mesh.geometry, P = G.attributes.position.array, N = G.attributes.normal.array, U = G.attributes.uv.array, cx = px, cz = pz; let i = 0, n = 0; mesh.position.set(cx, 0, cz);
    for (const L of near) { if (n >= CAP) break; if (sold(L) || !UV[L.t] || L.nb) continue; n++; const b = L.brd, w = L.wall ? .55 : 1, c = Math.cos(b.ry), s = Math.sin(b.ry), q = taken(L) ? UV.taken : UV[L.t], X = b.x - cx, Z = b.z - cz, y = (b.y || 0) + (L.wall ? .82 : 0);
      for (let j = 0; j < TPL.n; j++, i++) { const k = L.wall && j < 72 ? 0 : w, x = TPL.p[j * 3] * k, z = TPL.p[j * 3 + 2] * k, a = TPL.m[j * 3], d = TPL.m[j * 3 + 2], f = TPL.f[j]; P[i * 3] = X + c * x + s * z; P[i * 3 + 1] = y + TPL.p[j * 3 + 1] * k; P[i * 3 + 2] = Z - s * x + c * z; N[i * 3] = c * a + s * d; N[i * 3 + 1] = TPL.m[j * 3 + 1]; N[i * 3 + 2] = -s * a + c * d; U[i * 2] = f ? q[0] + (q[2] - q[0]) * TPL.u[j * 2] : .99; U[i * 2 + 1] = f ? q[1] + (q[3] - q[1]) * TPL.u[j * 2 + 1] : .004; } }
    G.setDrawRange(0, i); for (const a of ['position', 'normal', 'uv']) { const q = G.attributes[a]; if (q.clearUpdateRanges) { q.clearUpdateRanges(); q.addUpdateRange(0, i * q.itemSize); } q.needsUpdate = true; } mesh.visible = n > 0;
  }
  // called every frame while you walk or drive: only every .4 s does it look whether you moved
  function tick(dt, x, z) {
    if ((t -= dt) > 0 && !dirty) return; t = .4; const d = Math.hypot(x - px, z - pz); if (d < 9 && !dirty) return; dirty = false; px = x; pz = z; near.length = 0; const Q = [];
    around(x, z, R, (k, h) => { if (toLet(h)) Q.push([Math.hypot(h.x - x, h.z - z), k, h]); }); Q.sort((a, b) => a[0] - b[0]); for (const [, k, h] of Q) { const L = info(k, h); if (L) near.push(L); } for (const L of A.more(x, z, R)) near.push(L); draw(); if (d > 45) A.ask(x, z);
  }
  // the front door you stand at
  function at(x, z, y = 0) { let b = null, bd = 1.7; for (const L of near) { const d = Math.hypot(L.door.x - x, L.door.z - z); if (d < bd && Math.abs((L.door.y || 0) - y) < 1.5) { bd = d; b = L; } } return b; }
  return { tick, at, get, near, occ, sold, taken, draw: () => { dirty = true; }, toLet, info, around, count: () => { fill(); return all; }, ready: () => all > 0, mesh: () => mesh,
    share: (step = 7) => { fill(); let n = 0, ok = 0, i = 0; for (const q of grid.values()) for (const [k, h] of q) { if (i++ % step) continue; n++; if (toLet(h)) { const was = made.has(h), L = info(k, h); if (L) ok++; if (!was) made.delete(h); } } return { all, n, ok, pct: Math.round(ok / n * 1000) / 10 }; } };
}
