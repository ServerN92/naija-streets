/* ================= WHERE A NEW PLAYER STARTS =================
   Twenty places over the safe side of Lagos (nothing in Under Bridge, the west: robbers and no police). Each has room for so
   many players at once; the server hands out the places (server/src/starts.js keeps the same kinds and numbers, in this order).
   The first home costs nothing until the player rents or buys something better. The place in this list is saved in the
   player's life record (LIFE.sp, and LIFE.sb: which bed of a camp), so never change the order: add new ones at the end. */
const H = (t, cap) => (n, area, let_) => ({ t, cap, n, area, let: let_ }), zinc = H('zinc', 4), wood = H('wood', 4), room = H('room', 8), camp = (n, area, x, z, ry) => ({ t: 'camp', cap: 10, n, area, x, z, ry });
export const STARTS = [
  { t: 'bridge', cap: 8, n: 'Under the bridge', area: 'Agege Motor Road' },
  zinc('Blessed Hands zinc house', 'Pearl Haven', 'zinc:-1:-582'), zinc('Hallelujah zinc house', 'Mushin', 'zinc:-520:-187'), zinc('Big Mother zinc house', 'Mushin', 'zinc:-16:389'), zinc('Mama Put zinc house', 'Idi Araba', 'zinc:466:1583'), zinc('Far End zinc house', 'Idi Araba', 'zinc:-1418:1549'),
  wood('Onipanu plank house', 'Onipanu', 'wood:1198:-1139'), wood('Clinic Road plank house', 'Papa Ajao', 'wood:-431:-745'), wood('Iya Basirat plank house', 'Royal Palm', 'wood:971:1610'), wood('Zobo plank house', 'Idi Araba', 'wood:-128:1456'),
  room("God's Time rooms", 'Mushin', 'single:461:-332'), room('Police Station rooms', 'Mushin', 'single:68:-297'), room('Hospital Road rooms', 'Mushin', 'single:-734:-34'), room('Motor Park rooms', 'Fadeyi', 'single:1078:-461'), room('Royal Palm rooms', 'Royal Palm', 'single:941:939'), room('Nursing Home rooms', 'Idi Araba', 'single:-518:1170'),
  camp('Stadium camp', 'Mushin Stadium', 133, -1562, 1.571), camp('Farm camp', 'Oke-Odo Farms', 548, 784, 0), camp('Ladipo camp', 'Ladipo Market', -1073.9, -1632.3, 3.142), camp('Alhaji Musa camp', 'Alhaji Musa Farm', -1222.3, 58.2, 1.571),
];
// no server (or no answer): a fair guess, bigger places more often. Women get a house or a room first, as before.
export function startGuess(g, r = Math.random()) { const L = STARTS.map((s, i) => [i, s]).filter(([, s]) => g !== 'f' || s.let); let n = 0; for (const [, s] of L) n += s.cap; r *= n; for (const [i, s] of L) if ((r -= s.cap) < 0) return { i, b: Math.floor(Math.random() * 10) }; return { i: L[0][0], b: 0 }; }

/* ---- the net camps: ten beds in two rows, feet to the walk between them, each under its own mosquito net on four poles.
   A camp's own frame: u to its right, v to its front (ry turns it). Then the tents, the clothes line, the fire, the toilet and the stall. */
export const BED_TOP = .17;
export const campAt = (S, u, v, r = 0) => { const c = Math.cos(S.ry), s = Math.sin(S.ry); return { x: S.x + u * c + v * s, z: S.z - u * s + v * c, ry: S.ry + r }; };
export function campBeds(S) { const L = []; for (const [v, b, o] of [[-2.35, -Math.PI / 2, 1], [2.35, Math.PI / 2, -1]]) for (let i = 0; i < 5; i++) { const u = -5.6 + i * 2.8, p = campAt(S, u, v), q = campAt(S, u, v + o * 1.95, o > 0 ? 0 : Math.PI); L.push({ x: p.x, z: p.z, b: S.ry + b, y: BED_TOP, out: q }); } return L; }
export const campParts = S => ({ toilet: campAt(S, 13.6, .5, -Math.PI / 2), boutique: campAt(S, -13.6, .5, Math.PI / 2), kit: [['tent_dome', -4.2, -6], ['tent_dome', 4.2, -6], ['camp_line', 0, -5], ['camp_kitchen', 0, 6.4]].map(([k, u, v]) => ({ k, ...campAt(S, u, v) })) });

// the bed and its net (the bed lies along x, the pillow at -x, like the carton bed)
export function bedParts(THREE, merge) {
  const C = new THREE.Color(), tint = (g, hex) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, a = new Float32Array(n * 3); C.set(hex); for (let i = 0; i < n; i++) a.set([C.r, C.g, C.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
  const box = (w, h, d, x, y, z, hex) => tint(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), hex), P = [];
  P.push(box(2.3, .015, 1.5, .05, 0, 0, '#a98f5e')); for (const z of [-.36, 0, .36]) P.push(box(1.98, .045, .1, 0, .015, z, '#6b4a2b'));   // a mat, three planks
  P.push(box(1.95, .1, .88, 0, .06, 0, '#b9c7a2'), box(1.0, .022, .9, .46, .155, 0, '#2f5d8c'), box(.1, .024, .905, .2, .155, 0, '#e6dcc0'), box(.1, .024, .905, .66, .155, 0, '#e6dcc0'));   // the foam, the wrapper over the foot end
  P.push(tint(new THREE.SphereGeometry(.2, 10, 6).scale(.85, .32, 1.5).translate(-.78, .19, 0), '#ece6d6'), box(.34, .26, .24, -.72, .015, .82, '#7d3b32'), box(.26, .05, .09, .95, .015, .66, '#2b2b2f'), box(.26, .05, .09, .95, .015, .78, '#2b2b2f'));
  for (const x of [-1.08, 1.08]) for (const z of [-.62, .62]) P.push(tint(new THREE.CylinderGeometry(.022, .028, 2.2, 6).translate(x, 1.1, z), '#7a5a36'));
  for (const z of [-.62, .62]) P.push(tint(new THREE.CylinderGeometry(.007, .007, 2.16, 4).rotateZ(Math.PI / 2).translate(0, 2.16, z), '#d8d2c0')); for (const x of [-1.08, 1.08]) P.push(tint(new THREE.CylinderGeometry(.007, .007, 1.24, 4).rotateX(Math.PI / 2).translate(x, 2.16, 0), '#d8d2c0'));
  // the net: hangs from the strings, wider at the ground, soft folds, the roof sags a little
  const N = [], U = [], q = (a, b, c, d, ua, ub, uc, ud) => { N.push(...a, ...b, ...c, ...a, ...c, ...d); U.push(...ua, ...ub, ...uc, ...ua, ...uc, ...ud); }, ring = (t, v) => { const g = Math.sin(Math.PI * v), W = 1.04 + .16 * v * v - .07 * g, D = .58 + .2 * v * v - .06 * g, e = t * 4, s = Math.floor(e) % 4, f = e - Math.floor(e), k = f * 2 - 1, w = .045 * v * Math.sin(t * 2 * Math.PI * 13), y = 2.13 - 2.1 * v - .05 * (1 - k * k) * (1 - v); return s === 0 ? [k * W, y, D + w] : s === 1 ? [W + w, y, -k * D] : s === 2 ? [-k * W, y, -D - w] : [-W - w, y, k * D]; };
  const nt = 48, nv = 5; for (let i = 0; i < nt; i++) for (let j = 0; j < nv; j++) { if (i > 14 && i < 21 && j) continue;   /* open at the feet: the way in */ const a = i / nt, b = (i + 1) / nt, u = j / nv, v = (j + 1) / nv; q(ring(a, v), ring(b === 1 ? .99999 : b, v), ring(b === 1 ? .99999 : b, u), ring(a, u), [a * 26, v * 9], [b * 26, v * 9], [b * 26, u * 9], [a * 26, u * 9]); }
  const top = (a, b) => [a * 1.04, 2.13 - .09 * (1 - a * a) * (1 - b * b) - .05 * (Math.abs(a) === 1 ? 1 - b * b : Math.abs(b) === 1 ? 1 - a * a : 0), b * .58]; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const a = i / 3 - 1, b = (i + 1) / 3 - 1, c = j / 2 - 1, d = (j + 1) / 2 - 1; q(top(a, d), top(b, d), top(b, c), top(a, c), [i, j + 1], [i + 1, j + 1], [i + 1, j], [i, j]); }
  const ng = new THREE.BufferGeometry(); ng.setAttribute('position', new THREE.Float32BufferAttribute(N, 3)); ng.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); ng.computeVertexNormals();
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = 'rgba(255,255,255,.34)'; g.fillRect(0, 0, 64, 64); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.6; for (let i = 0; i <= 64; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 64); g.moveTo(0, i); g.lineTo(64, i); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return { bed: merge(P), bedMat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), net: ng, netMat: new THREE.MeshStandardMaterial({ map: t, transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false, roughness: 1 }) };
}
// the name board by the way in: planks on two posts, painted by hand
export function campBoard(THREE, S) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 192; const g = c.getContext('2d'); g.fillStyle = '#c9b48a'; g.fillRect(0, 0, 512, 192); for (let i = 0; i < 3; i++) { g.fillStyle = ['#c4ad80', '#cfbb93', '#bfa87a'][i]; g.fillRect(0, i * 64, 512, 61); g.fillStyle = 'rgba(70,45,20,.35)'; g.fillRect(0, i * 64 + 61, 512, 3); }
  g.fillStyle = '#24402f'; g.textAlign = 'center'; g.textBaseline = 'middle'; const T = S.n.toUpperCase(); let z = 62; do { g.font = `800 ${z}px "Barlow Condensed","Arial Narrow",Arial`; z -= 2; } while (g.measureText(T).width > 470); g.fillText(T, 256, 76); g.font = '600 32px "Barlow Condensed","Arial Narrow",Arial'; g.fillStyle = '#5a3d22'; g.fillText('10 beds · mosquito nets · free', 256, 140);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const G = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0x6b4a2b, roughness: 1 }), b = new THREE.Mesh(new THREE.BoxGeometry(2, .75, .05), [wood, wood, wood, wood, new THREE.MeshStandardMaterial({ map: t, roughness: 1 }), wood]); b.position.y = 1.55; b.castShadow = true; G.add(b);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.04, .05, 2, 6), wood); p.position.set(s * .82, 1, -.05); p.castShadow = true; G.add(p); } const q = campAt(S, -5.2, 7.2, .25); G.position.set(q.x, 0, q.z); G.rotation.y = q.ry; return G;
}
export const NET_COLS = ['#ffffff', '#d5e6f5', '#dcefdc', '#ffffff', '#f3e3ea'];
