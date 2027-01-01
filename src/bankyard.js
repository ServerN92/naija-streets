/* ================= A BANK'S COMPOUND =================
   Every one of the 20 branches stands on the same plot, 32 m wide and 38 m deep: the bank at the back, a car park with fifteen
   marked spaces in front of it, a wall with iron rails to the street, a gate with a barrier and a guard's box, lamps, flags,
   the generator and the water tank at the sides. The shapes are made once and shared by all of them; only the brand's colour
   changes. Plan of a plot: u to the right, v to the street, 0,0 in the middle. Metres. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const PLOT = { w: 32, d: 38, bankW: 20, gate: 3.3, bw: 2.8, bl: 4.9 };
const U = PLOT.w / 2, V = PLOT.d / 2, G = PLOT.gate, front = .35;   // (front: where the bank's face stands)
// the fifteen spaces: { u, v, back } (back: the nose to the bank, else to the street)
export const BAYS = [];
for (let i = 0; i < 4; i++) BAYS.push({ u: -4.3 - PLOT.bw * (i + .5), v: 15.75, back: false });
for (let i = 0; i < 3; i++) BAYS.push({ u: 6.4 + PLOT.bw * (i + .5), v: 15.75, back: false });
for (const s of [-1, 1]) for (let i = 0; i < 4; i++) BAYS.push({ u: s * (2.2 + PLOT.bw * (i + .5)), v: 4.7, back: true });
export const inBay = (u, v, m = 1.2) => BAYS.findIndex(b => Math.abs(u - b.u) < m && Math.abs(v - b.v) < m * 1.9);

const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const pic = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

let KIT = null;
function kit(T) {
  if (KIT) return KIT;
  const P = [], B = [], S = [], N = [], H = [], F = [];   // plain (own colours), brand, solid boxes for walking and driving, the numbers, the lamps
  const paint = (g, c) => { const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) { a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b; } q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.deleteAttribute('uv'); return q; };
  const add = (g, c, u, y, v, L = P) => { g.translate(u, y, v); L.push(paint(g, L === B ? 0xffffff : c)); }, box = (c, w, h, d, u, y, v, L = P) => add(new THREE.BoxGeometry(w, h, d), c, u, y + h / 2, v, L);
  const cyl = (c, r0, r1, h, u, y, v, n = 10) => add(new THREE.CylinderGeometry(r0, r1, h, n), c, u, y + h / 2, v), solid = (u, v, hx, hz, h) => S.push([u, v, hx, hz, h]);
  const flat = (c, w, d, u, v, y = .05) => add(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), c, u, y, v, F);   // F: paint on the tar
  const WALL = 0xcbc6b8, CAP = 0x98958b, IRON = 0x1f2326, WHITE = 0xc4c2b9, STEEL = 0x8a9094;
  // the wall: solid at the sides and the back, low with iron rails to the street
  const pier = (u, v, h = 2.35) => { box(WALL, .42, h, .42, u, 0, v); box(CAP, .52, .1, .52, u, h, v); };
  const run = (u0, v0, u1, v1) => { const x = Math.abs(u1 - u0) > .1, l = Math.hypot(u1 - u0, v1 - v0), u = (u0 + u1) / 2, v = (v0 + v1) / 2, d = (a, b) => x ? [a, b] : [b, a]; { const [a, b] = d(l, .2); box(WALL, a, 2.05, b, u, 0, v); } { const [a, b] = d(l, .3); box(CAP, a, .09, b, u, 2.05, v); } { const [a, b] = d(l, .23); box(0, a, .4, b, u, 0, v, B); }
    solid(u, v, x ? l / 2 : .15, x ? .15 : l / 2, 2.15); };
  run(-U, -V, U, -V); run(-U, -V, -U, V); run(U, -V, U, V); for (const s of [-1, 1]) for (let i = 0; i <= 8; i++) pier(s * U, -V + i * V / 4); for (let i = 1; i < 8; i++) pier(-U + i * U / 4, -V);
  for (const s of [-1, 1]) { const a = G + .7, l = U - a, u = s * (a + l / 2); box(WALL, l, .75, .24, u, 0, V); box(0, l, .16, .27, u, .59, V, B); box(CAP, l, .07, .32, u, .75, V); for (const y of [.95, 1.95]) box(IRON, l, .05, .05, u, y, V); for (let q = .12; q < l; q += .16) box(IRON, .025, 1.25, .025, s * (a + q), .82, V); for (let i = 1; i < 4; i++) pier(s * (a + l * i / 4), V); solid(u, V, l / 2, .16, 2.1);
    // the gate's pillars in the bank's colour
    box(WALL, .8, 3, .8, s * (G + .4), 0, V); box(0, .86, 2.1, .86, s * (G + .4), .45, V, B); box(CAP, .96, .14, .96, s * (G + .4), 3, V); add(new THREE.CylinderGeometry(.16, .2, .3, 14), 0xffffff, s * (G + .4), 3.29, V, H); solid(s * (G + .4), V, .42, .42, 3.2); }
  // the iron gate, slid open behind the wall on the left; the barrier stands up beside the guard's box
  { const u = -G - .9 - 3.2, v = V - .4; for (const y of [.12, 1.05, 1.95]) box(IRON, 6.4, .07, .05, u, y, v); for (let q = -3.2; q <= 3.21; q += .2) box(IRON, .03, 1.9, .03, u + q, .12, v); solid(u, v, 3.2, .06, 2); }
  { const u = G - .25, v = V - 2.1; box(0xd9a11c, .34, 1, .34, u, 0, v); for (let i = 0; i < 9; i++) box(i % 2 ? 0xc62f2a : WHITE, .09, .52, .06, u, 1 + i * .52, v + .2); solid(u, v, .2, .2, 1.4); }
  { const u = 5.2, v = 16.4, w = 1.5, d = 1.6; box(WALL, w, .95, d, u, 0, v); for (const a of [-1, 1]) for (const b of [-1, 1]) box(WALL, .1, 1.4, .1, u + a * (w / 2 - .05), .95, v + b * (d / 2 - .05)); box(0x8fb4c0, w - .16, 1.2, .03, u, .98, v + d / 2 - .06); for (const a of [-1, 1]) box(0x8fb4c0, .03, 1.2, d - .16, u + a * (w / 2 - .06), .98, v); box(0, w + .5, .16, d + .5, u, 2.35, v, B); box(CAP, w + .36, .06, d + .36, u, 2.51, v); solid(u, v, w / 2, d / 2, 2.5); }
  // the car park: white lines, a concrete stop at the head of every space, arrows for the way in
  for (const b of BAYS) { const s = b.back ? -1 : 1; for (const q of [-1, 1]) flat(WHITE, .1, PLOT.bl, b.u + q * PLOT.bw / 2, b.v); flat(WHITE, PLOT.bw + .1, .1, b.u, b.v + s * PLOT.bl / 2); box(CAP, 1.7, .13, .16, b.u, .03, b.v + s * (PLOT.bl / 2 - .35)); }
  const arrow = (u, v, k) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.4 * k, 0, 0, .4 * k, 0, 0, 0, 0, -k], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); add(g, WHITE, u, .052, v, F); flat(WHITE, .2, 1.1, u, v + k * .55); };
  arrow(1.5, 15.6, 1); arrow(-1.5, 15.6, -1); flat(WHITE, .1, 4.2, 0, 16.4);
  BAYS.forEach((b, i) => { const s = b.back ? 1 : -1, g = new THREE.PlaneGeometry(.95, .95).rotateX(-Math.PI / 2); if (!b.back) g.rotateY(Math.PI); const q = g.attributes.uv, c = i % 5, r = Math.floor(i / 5); for (let j = 0; j < q.count; j++) q.setXY(j, (c + q.getX(j)) / 5, 1 - (r + 1 - q.getY(j)) / 3); g.translate(b.u, .053, b.v + s * (PLOT.bl / 2 - .85)); N.push(g.toNonIndexed()); });
  // the walk to the door: the brand's edge, zebra stripes over the lane
  for (const s of [-1, 1]) box(0, .14, .06, 6.7, s * 1.75, .02, front + 3.4, B); for (let i = 0; i < 6; i++) flat(WHITE, .32, 3, -1.4 + i * .56, 9.4, .051);
  // the covered walk from the cars to the door: slim white posts, a thin roof edged in the bank's colour, lights under it
  for (const q of [-1, 1]) for (const v of [front + 3.1, front + 6.3]) { box(0x25292c, .12, 2.95, .12, q * 1.95, .05, v); solid(q * 1.95, v, .08, .08, 3); } box(0xe9e6de, 4.3, .1, 4.2, 0, 3.0, front + 4.7); for (const q of [-1, 1]) { box(0, .06, .26, 4.3, q * 2.18, 2.94, front + 4.7, B); box(0, 4.42, .26, .06, 0, 2.94, front + 4.7 + q * 2.13, B); } for (const v of [3.6, 5.8]) box(0xffffff, 1.5, .03, .14, 0, 2.97, front + v, H);
  // at the sides: hedges, bushes, the lamps, the flags, the generator and the water tank
  // leaves: small crossed cards in three greens, so a hedge and a shrub look like leaves and not like a block
  let rs = 7; const rnd = () => { rs = (rs * 16807) % 2147483647; return rs / 2147483647; }, GR = [0x2f5a2b, 0x3d6f33, 0x274c25, 0x4d7f3a];
  const leaf = (u, y, v, k, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5 * k, 0, 0, 0, -.22 * k, .1 * k, .5 * k, 0, 0, -.5 * k, 0, 0, .5 * k, 0, 0, 0, .22 * k, .1 * k], 3)); g.rotateY(rnd() * 6.3).rotateX((rnd() - .5) * 2.2); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array(6).fill([0, .8, .6]).flat(), 3)); add(g, c === undefined ? GR[rnd() * 4 | 0] : c, u, y, v); };
  const shrub = (u, v, r, fl) => { add(new THREE.IcosahedronGeometry(r * .78, 1), 0x24451f, u, r * .8, v); for (let i = 0; i < 46; i++) { const a = rnd() * 6.283, h = rnd() * 1.5 - .35, q = Math.sqrt(Math.max(0, 1 - h * h * .8)) * r; leaf(u + Math.cos(a) * q, r * .85 + h * r * .85, v + Math.sin(a) * q, r * .55); } if (fl) for (let i = 0; i < 9; i++) { const a = rnd() * 6.283, q = rnd() * r * .8; leaf(u + Math.cos(a) * q, r * 1.5 - q * .35, v + Math.sin(a) * q, r * .34, fl); } };
  // a bed with a pale kerb and dark earth
  const bed = (u, v, w, d) => { box(0xb9b5aa, w, .2, d, u, 0, v); box(0x3c2a1c, w - .24, .03, d - .24, u, .2, v); solid(u, v, w / 2, d / 2, .3); };
  for (const s of [-1, 1]) { bed(s * (U - .75), -9.6, .95, 14.2); box(0x24451f, .5, .7, 13.8, s * (U - .75), .2, -9.6); for (let i = 0; i < 330; i++) { const t = rnd() < .45, z = -9.6 + (rnd() - .5) * 13.9; leaf(s * (U - .75) + (t ? (rnd() - .5) * .55 : -s * .29), t ? .92 : .25 + rnd() * .65, z, .2); }
    bed(s * 12.6, 1.15, 5.4, 1.1); for (let i = 0; i < 5; i++) shrub(s * (10.5 + i * 1.05), 1.15, .36 + (i % 2) * .09, [0xd8356a, 0xf0c030, 0xf4f0e6][(i + (s > 0)) % 3]); bed(s * 15.1, 4.8, .9, 3.4); for (let i = 0; i < 3; i++) shrub(s * 15.1, 3.7 + i * 1.1, .38, i % 2 ? 0xd8356a : 0);
    // a bench by the walk, and a bin
    { const u = s * 5.2, v = front + 1.15; for (const q of [-.75, .75]) box(0x202427, .07, .42, .42, u + q, 0, v); for (let i = 0; i < 4; i++) box(0x8a5f3a, 1.9, .045, .1, u, .42, v - .17 + i * .115); for (let i = 0; i < 2; i++) box(0x8a5f3a, 1.9, .1, .035, u, .62 + i * .15, v - .25); for (const q of [-.75, .75]) box(0x202427, .05, .42, .04, u + q, .44, v - .28); solid(u, v, .95, .25, .9); cyl(0x202427, .17, .15, .62, u + s * 1.45, 0, v, 12); cyl(0x6b7276, .18, .18, .05, u + s * 1.45, .62, v, 12); }
    for (const v of [9.8, -4.5]) { cyl(STEEL, .05, .08, 5.4, s * (U - .55), 0, v); box(STEEL, 1.3, .06, .06, s * (U - 1.15), 5.35, v); box(0xffffff, .55, .07, .24, s * (U - 1.65), 5.29, v, H); solid(s * (U - .55), v, .1, .1, 5); } }
  { const u = -13.2, v = -14.6; box(CAP, 2.6, .18, 4, u, 0, v); box(0xd8c64a, 1.7, 1.55, 3.1, u, .18, v); for (let i = 0; i < 7; i++) box(0x3a3d3f, .03, .9, .16, u + .86, .55, v - 1.1 + i * .3); cyl(0x2a2d2f, .07, .07, .8, u - .4, 1.73, v - 1, 10); solid(u, v, 1.3, 2, 1.8); }
  { const u = 13.2, v = -15; for (const a of [-.7, .7]) for (const b of [-.7, .7]) box(STEEL, .1, 3, .1, u + a, 0, v + b); box(STEEL, 1.7, .1, 1.7, u, 3, v); cyl(0x17191b, .78, .78, 1.6, u, 3.1, v, 20); cyl(0x17191b, .22, .78, .28, u, 4.7, v, 20); solid(u, v, .85, .85, 3); }
  [[11.2, 0], [12.3, 1], [13.4, 0]].forEach(([u, k]) => { const v = -.9; cyl(STEEL, .035, .05, k ? 6.6 : 6, u, 0, v, 8); const y = (k ? 6.6 : 6) - .85; if (k) for (let i = 0; i < 3; i++) box(i % 2 ? 0xf4f4ef : 0x0e7a43, .42, .8, .02, u + .25 + i * .42, y, v); else box(0, 1.2, .75, .02, u + .64, y, v, B); solid(u, v, .08, .08, 5); });
  // the posts of the name board and of the parking sign
  for (const q of [-1.55, 1.55]) box(IRON, .1, 2.7, .1, -8.6 + q, .8, V); box(IRON, .08, 1.7, .08, 8.2, .8, V);
  const [c, g] = cv(640, 384); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#c9c7be'; g.font = '700 84px Oswald, "Arial Narrow", Arial'; for (let i = 0; i < 15; i++) g.fillText(String(i + 1), (i % 5) * 128 + 64, Math.floor(i / 5) * 128 + 68);
  const [c2, h] = cv(256, 320); h.fillStyle = '#1d4f91'; h.fillRect(0, 0, 256, 320); h.strokeStyle = '#fff'; h.lineWidth = 9; h.strokeRect(12, 12, 232, 296); h.fillStyle = '#fff'; h.textAlign = 'center'; h.textBaseline = 'middle'; h.font = '700 170px Oswald, Arial'; h.fillText('P', 128, 128); h.font = '600 44px Oswald, Arial'; h.fillText('CUSTOMERS', 128, 246); h.font = '600 30px Oswald, Arial'; h.fillText('AND STAFF', 128, 284);
  const [c3, m] = cv(256, 448); m.fillStyle = 'rgba(34,140,84,.62)'; m.fillRect(0, 0, 256, 448); m.strokeStyle = 'rgba(240,240,232,.95)'; m.lineWidth = 12; m.strokeRect(14, 14, 228, 420); m.fillStyle = 'rgba(245,245,238,.96)'; m.textAlign = 'center'; m.textBaseline = 'middle'; m.font = '700 190px Oswald, Arial'; m.fillText('P', 128, 205); m.font = '600 50px Oswald, Arial'; m.fillText('FREE', 128, 335);
  const yard = new THREE.PlaneGeometry(PLOT.w - .3, PLOT.d - .3).rotateX(-Math.PI / 2); { const q = yard.attributes.uv; for (let i = 0; i < q.count; i++) q.setXY(i, q.getX(i) * PLOT.w / 8, q.getY(i) * PLOT.d / 8); }
  return KIT = { S, yard, plain: mergeGeometries(P), paint: mergeGeometries(F.map(q => q.index ? q.toNonIndexed() : q).map(q => { q.deleteAttribute('uv'); return q; })), mF2: new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xb9b6ae, roughness: .95, transparent: true, opacity: .78, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), brand: mergeGeometries(B), lamps: mergeGeometries(H), nums: mergeGeometries(N), mP: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75 }), mN: new THREE.MeshStandardMaterial({ map: pic(c), transparent: true, depthWrite: false, roughness: .9, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7 }), mS: new THREE.MeshStandardMaterial({ map: pic(c2), roughness: .7 }), mF: new THREE.MeshBasicMaterial({ map: pic(c3), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), mB: new Map() };
}

export const solids = T => kit(T).S;
// the compound of one branch: gap = metres from the wall to the road (the drive), sign = the name board's material
// tar, dirt = the town's own worn tar and dirt road: no clean paving here (user, 2026-12-31)
export function buildYard({ T, color, gap, sign, lamp, shadows, tar, dirt }) {
  const K = kit(T), g = new THREE.Group(), put = (geo, m, sh) => { const o = new THREE.Mesh(geo, m); o.receiveShadow = true; o.castShadow = !!sh && shadows; g.add(o); return o; };
  if (!K.mB.has(color)) K.mB.set(color, new THREE.MeshStandardMaterial({ color, vertexColors: false, roughness: .65 }));
  put(K.yard, tar).position.y = .035; { const l = gap + 1.2, d = new THREE.PlaneGeometry(G * 2 + 1.2, l).rotateX(-Math.PI / 2), q = d.attributes.uv; for (let i = 0; i < q.count; i++) q.setXY(i, q.getY(i) * l / 10, q.getX(i)); put(d, dirt).position.set(0, .03, V + l / 2 - .1); }
  put(K.plain, K.mP, 1); put(K.brand, K.mB.get(color), 1); put(K.paint, K.mF2); put(K.nums, K.mN); put(K.lamps, lamp);
  const b = new THREE.BoxGeometry(4.2, 1.25, .16), o = put(b, [K.mB.get(color), K.mB.get(color), K.mB.get(color), K.mB.get(color), sign, sign], 1); o.position.set(-8.6, 3.45, V);
  const p = put(new THREE.PlaneGeometry(.8, 1), K.mS); p.position.set(8.2, 2.75, V + .06); const p2 = put(new THREE.PlaneGeometry(.8, 1).rotateY(Math.PI), K.mS); p2.position.set(8.2, 2.75, V - .06);
  return g;
}
// the green mark on the free space nearest to you while you drive
export function freeMark(T) { const o = new THREE.Mesh(new THREE.PlaneGeometry(PLOT.bw - .3, PLOT.bl - .3).rotateX(-Math.PI / 2), kit(T).mF); o.renderOrder = 2; o.visible = false; return o; }
