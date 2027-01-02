/* ================= THE GOVERNMENT PLACES, OUTSIDE =================
   Five compounds on the same plot, 58 m wide and 62 m deep: the building at the back, a car park with forty marked spaces (the
   middle row under a roof), a wall with iron rails to the street, a wide gate with a guard's house, flags, lamps and trees.
   Each building has its own shape: a dome, a round canopy, a clock tower, a roof like a wing, a frame of concrete.
   Plan of a plot: u to the right, v to the street, 0,0 in the middle. Metres. Everything is joined into a few pieces. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const PLOT = { w: 58, d: 62, gate: 4, bw: 2.8, bl: 4.9, back: -12.5 };   // back: where the front of the building stands
const U = PLOT.w / 2, V = PLOT.d / 2, G = PLOT.gate, F0 = PLOT.back, PI = Math.PI;
// the spaces: three rows on each side of the middle road. { u, v, back } (back: the nose to the building, else to the street)
export const BAYS = [];
for (const [v, back, n] of [[3.2, true, 7], [14.3, false, 7], [26.6, false, 6]]) for (const s of [-1, 1]) for (let i = 0; i < n; i++) BAYS.push({ u: s * (5.2 + (n === 6 ? 2.8 : 0) + PLOT.bw * (i + .5)), v, back });
export const DOOR = { u: 0, v: F0 + 5.6 };   // in front of the steps, where people go in
// the five looks: wall, lower wall, frame, accent, how many floors, the size of the main block
export const LOOKS = [
  { wall: '#efe9da', base: '#cfc6b0', trim: '#fbf8ef', ac: '#14603c', fl: 4, w: 46, d: 15, kind: 'dome' },
  { wall: '#eef3f2', base: '#9fb6b6', trim: '#ffffff', ac: '#0f6f74', fl: 4, w: 42, d: 14, kind: 'round' },
  { wall: '#b06a46', base: '#8a4f33', trim: '#f1e7d3', ac: '#1f4f8f', fl: 3, w: 44, d: 14, kind: 'tower' },
  { wall: '#d9dee4', base: '#8d99a8', trim: '#f4f6f8', ac: '#23407a', fl: 4, w: 44, d: 14, kind: 'wing' },
  { wall: '#c3bdb1', base: '#8f897d', trim: '#dcd7cc', ac: '#c2631c', fl: 5, w: 40, d: 14, kind: 'frame' }];
const FH = 3.5, BASE = .45;

const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const rng = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rgb = h => { const c = new THREE.Color(h); return c; }, css = (h, k) => '#' + rgb(h).multiplyScalar(k).getHexString();

class Bag {
  constructor(dry) { this.dry = dry; this.P = []; this.W = []; this.L = []; this.F = []; this.S = []; }
  paint(g, c, L) { const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) { a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b; } q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.deleteAttribute('uv'); L.push(q); return this; }
  add(c, g, u = 0, y = 0, v = 0, ry = 0, L = this.P) { if (this.dry) return this; if (ry) g.rotateY(ry); g.translate(u, y, v); return this.paint(g, c, L); }
  box(c, w, h, d, u, y, v, ry = 0) { return this.dry ? this : this.add(c, new THREE.BoxGeometry(w, h, d), u, y + h / 2, v, ry); }
  cyl(c, r0, r1, h, u, y, v, n = 12) { return this.dry ? this : this.add(c, new THREE.CylinderGeometry(r0, r1, h, n), u, y + h / 2, v); }
  lamp(w, h, d, u, y, v) { return this.dry ? this : this.add('#ffffff', new THREE.BoxGeometry(w, h, d), u, y + h / 2, v, 0, this.L); }
  flat(c, w, d, u, v, ry = 0, y = .052) { return this.dry ? this : this.add(c, new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), u, y, v, ry, this.F); }
  solid(u, v, hx, hz, h) { this.S.push([u, v, hx, hz, h]); return this; }
  // a wall with windows: one picture is 6 m wide (two windows) and two floors high
  win(w, h, u, y, v, ry = 0) { if (this.dry) return this; const g = new THREE.PlaneGeometry(w, h), q = g.attributes.uv, n = Math.max(1, Math.round(w / 3)) / 2; for (let i = 0; i < q.count; i++) q.setXY(i, q.getX(i) * n, q.getY(i) * h / (FH * 2)); g.rotateY(ry); g.translate(u, y + h / 2, v); this.W.push(g.toNonIndexed()); return this; }
  block(w, h, d, u, y, v, top = '#8b877d') { this.win(w, h, u, y, v + d / 2).win(w, h, u, y, v - d / 2, PI).win(d, h, u + w / 2, y, v, PI / 2).win(d, h, u - w / 2, y, v, -PI / 2); return this.box(top, w, .12, d, u, y + h - .12, v); }
}
// the picture of the wall with its windows, and which of them are lit after dark
function facade(L, i) {
  const [c, g] = cv(512, 600), [e, k] = cv(512, 600), r = rng(40 + i), glass = L.kind === 'wing', W = 256, H = 300; k.fillStyle = '#000'; k.fillRect(0, 0, 512, 600);
  g.fillStyle = L.wall; g.fillRect(0, 0, 512, 600); for (let q = 0; q < 1500; q++) { g.fillStyle = `rgba(${r() < .5 ? '60,48,34' : '255,252,244'},${r() * .07})`; const s = 1 + r() * 4; g.fillRect(r() * 512, r() * 600, s, s * (1 + r() * 3)); }
  if (L.kind === 'tower') { g.strokeStyle = 'rgba(70,32,18,.28)'; g.lineWidth = 1; for (let y = 0; y < 600; y += 7) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); for (let x = y / 7 % 2 * 9; x < 512; x += 18) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 7); g.stroke(); } } }
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { const x = a * W, y = b * H, ww = glass ? W - 10 : L.kind === 'round' ? W - 40 : 150, hh = glass ? H - 58 : 172, x0 = x + (W - ww) / 2, y0 = y + (glass ? 18 : 52), lit = r() < .42, t = g.createLinearGradient(x0, y0, x0 + ww * .7, y0 + hh);
    t.addColorStop(0, '#5d7f95'); t.addColorStop(.45, '#2f4758'); t.addColorStop(1, '#1b2a36'); g.fillStyle = L.trim; if (!glass) g.fillRect(x0 - 9, y0 - 9, ww + 18, hh + 18); g.fillStyle = t; g.fillRect(x0, y0, ww, hh); g.fillStyle = 'rgba(214,232,242,.16)'; g.beginPath(); g.moveTo(x0 + ww * .15, y0); g.lineTo(x0 + ww * .42, y0); g.lineTo(x0 + ww * .2, y0 + hh); g.lineTo(x0, y0 + hh); g.lineTo(x0, y0 + hh * .6); g.fill();
    g.fillStyle = 'rgba(232,226,208,.5)'; if (r() < .6) g.fillRect(x0 + 4, y0 + 2, ww - 8, 18 + r() * 44); g.fillStyle = glass ? '#aeb8c2' : css(L.trim, .9); const n = glass ? 3 : 2; for (let q = 1; q < n; q++) g.fillRect(x0 + ww * q / n - 2.5, y0, 5, hh); g.fillRect(x0, y0 + hh * .3, ww, 4); if (!glass) { g.fillStyle = css(L.base, 1); g.fillRect(x0 - 14, y0 + hh + 9, ww + 28, 9); g.fillStyle = 'rgba(0,0,0,.24)'; g.fillRect(x0 - 9, y0 + hh + 18, ww + 18, 8); }
    if (lit) { k.fillStyle = ['#ffdf9e', '#ffeec4', '#dcefff'][r() * 3 | 0]; k.globalAlpha = .55 + r() * .4; k.fillRect(x0 + 3, y0 + 3, ww - 6, hh - 6); k.globalAlpha = 1; k.fillStyle = '#000'; for (let q = 1; q < n; q++) k.fillRect(x0 + ww * q / n - 2.5, y0, 5, hh); }
    if (r() < .5 && !glass) { g.fillStyle = '#d9dad6'; g.fillRect(x + W - 46, y + H - 62, 38, 24); g.fillStyle = '#3c4246'; g.beginPath(); g.arc(x + W - 27, y + H - 50, 8, 0, 7); g.fill(); } }
  const T = q => { const t = new THREE.CanvasTexture(q); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
  return new THREE.MeshStandardMaterial({ map: T(c), emissive: '#ffffff', emissiveMap: T(e), emissiveIntensity: 0, roughness: glass ? .35 : .8, metalness: glass ? .2 : 0 });
}

const WALL = '#cfc9ba', CAP = '#9a968b', IRON = '#1f2326', WHITE = '#dcd9cf', STEEL = '#8a9094';
// trees, hedges
function greens(B, seed) { const r = rng(seed), GR = ['#2f5a2b', '#3d6f33', '#274c25', '#4d7f3a'];
  const leaf = (u, y, v, k, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5 * k, 0, 0, 0, -.22 * k, .1 * k, .5 * k, 0, 0, -.5 * k, 0, 0, .5 * k, 0, 0, 0, .22 * k, .1 * k], 3)); g.rotateY(r() * 6.3).rotateX((r() - .5) * 2.2); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array(6).fill([0, .8, .6]).flat(), 3)); B.add(c || GR[r() * 4 | 0], g, u, y, v); };
  const shrub = (u, v, q, fl) => { if (B.dry) return; B.add('#24451f', new THREE.IcosahedronGeometry(q * .78, 1), u, q * .9, v); for (let i = 0; i < 24; i++) { const a = r() * 6.28, h = r() * 1.5 - .35, k = Math.sqrt(Math.max(0, 1 - h * h * .8)) * q; leaf(u + Math.cos(a) * k, q * .95 + h * q * .85, v + Math.sin(a) * k, q * .62); } if (fl) for (let i = 0; i < 7; i++) { const a = r() * 6.28, k = r() * q * .8; leaf(u + Math.cos(a) * k, q * 1.6 - k * .35, v + Math.sin(a) * k, q * .36, fl); } };
  // a royal palm: a pale trunk and a crown of long leaves
  const palm = (u, v, h) => { if (B.dry) { B.solid(u, v, .22, .22, 4); return; } B.add('#b9b0a0', new THREE.CylinderGeometry(.13, .2, h, 9), u, h / 2, v); B.add('#5f8f45', new THREE.CylinderGeometry(.1, .15, .9, 9), u, h + .4, v); for (let i = 0; i < 11; i++) { const a = i * 2.399, t = .25 + (i % 3) * .28, g = new THREE.PlaneGeometry(.62, 2.5, 1, 4), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const f = (p.getY(j) + 1.25) / 2.5; p.setXYZ(j, p.getX(j) * (1 - f * .75), Math.sin(f * 2.2) * .8 * (1 - t) - f * f * 1.1 * (.4 + t), f * 2.3); } g.computeVertexNormals(); B.add(GR[i % 4], g, u, h + .75, v, a); } B.solid(u, v, .22, .22, 4); };
  return { shrub, palm }; }

// everything of one place. Gives the pieces to draw and the boxes to bump into
function make(i, dry) {
  const B = new Bag(dry), L = LOOKS[i], { shrub, palm } = greens(B, 11 + i * 7), H = L.fl * FH, bv = F0 - L.d / 2, AC = L.ac;
  // ---- the wall: solid at the sides and the back, iron rails to the street
  const pier = (u, v, h = 2.5) => { B.box(WALL, .46, h, .46, u, 0, v).box(CAP, .58, .1, .58, u, h, v); };
  const run = (u0, v0, u1, v1) => { const x = Math.abs(u1 - u0) > .1, l = Math.hypot(u1 - u0, v1 - v0), u = (u0 + u1) / 2, v = (v0 + v1) / 2, d = (a, b) => x ? [a, b] : [b, a]; for (const [c, h, t, y] of [[WALL, 2.2, .2, 0], [CAP, .09, .3, 2.2], [AC, .4, .23, 0]]) { const [a, b] = d(l, t); B.box(c, a, h, b, u, y, v); } B.solid(u, v, x ? l / 2 : .15, x ? .15 : l / 2, 2.3); };
  run(-U, -V, U, -V); run(-U, -V, -U, V); run(U, -V, U, V); for (const s of [-1, 1]) for (let q = 0; q <= 10; q++) pier(s * U, -V + q * V / 5); for (let q = 1; q < 10; q++) pier(-U + q * U / 5, -V);
  for (const s of [-1, 1]) { const a = G + .9, l = U - a, u = s * (a + l / 2); B.box(WALL, l, .8, .26, u, 0, V).box(AC, l, .16, .29, u, .62, V).box(CAP, l, .07, .36, u, .8, V); for (const y of [1, 2.1]) B.box(IRON, l, .05, .05, u, y, V); for (let q = .15; q < l; q += .19) B.box(IRON, .026, 1.4, .026, s * (a + q), .86, V); for (let q = 1; q < 6; q++) pier(s * (a + l * q / 6), V); B.solid(u, V, l / 2, .16, 2.2);
    B.box(WALL, 1, 3.6, 1, s * (G + .5), 0, V).box(AC, 1.08, 2.4, 1.08, s * (G + .5), .5, V).box(CAP, 1.2, .16, 1.2, s * (G + .5), 3.6, V).lamp(.34, .34, .34, s * (G + .5), 3.8, V).solid(s * (G + .5), V, .52, .52, 3.6); }
  // the arch over the gate carries the name (the board itself is put in by yard())
  B.box(WALL, G * 2 + 2, .4, .7, 0, 4.9, V).box(AC, G * 2 + 2.1, .12, .8, 0, 4.8, V).box(CAP, G * 2 + 2.3, .12, .9, 0, 6.5, V).box(WALL, G * 2 + 1.6, 1.2, .5, 0, 5.3, V); for (const s of [-1, 1]) B.box(WALL, .7, 1.5, .7, s * (G + .5), 3.7, V);
  // the iron gate stands open behind the wall, the barrier is up, the guard's house beside it
  { const u = -G - 1.2 - 3.8, v = V - .5; for (const y of [.12, 1.1, 2.1]) B.box(IRON, 7.6, .07, .05, u, y, v); for (let q = -3.8; q <= 3.81; q += .22) B.box(IRON, .03, 2, .03, u + q, .12, v); B.solid(u, v, 3.8, .06, 2.1); }
  { const u = G - .2, v = V - 2.6; B.box('#d9a11c', .34, 1, .34, u, 0, v); for (let q = 0; q < 10; q++) B.box(q % 2 ? '#c62f2a' : WHITE, .09, .52, .06, u, 1 + q * .52, v + .2); B.solid(u, v, .2, .2, 1.4); }
  { const u = G + 2.1, v = V - 3, w = 2, d = 2; B.box(WALL, w, .95, d, u, 0, v); for (const a of [-1, 1]) for (const b of [-1, 1]) B.box(WALL, .12, 1.5, .12, u + a * (w / 2 - .06), .95, v + b * (d / 2 - .06)); B.box('#7fa4b0', w - .18, 1.3, .03, u, .98, v + d / 2 - .07); for (const a of [-1, 1]) B.box('#7fa4b0', .03, 1.3, d - .18, u + a * (w / 2 - .07), .98, v); B.box(AC, w + .7, .18, d + .7, u, 2.45, v).box(CAP, w + .5, .07, d + .5, u, 2.63, v).lamp(.6, .03, .14, u, 2.41, v).solid(u, v, w / 2, d / 2, 2.6); }
  // ---- the car park: lines, stops, arrows; the middle row under a steel roof
  for (const b of BAYS) { const s = b.back ? -1 : 1; for (const q of [-1, 1]) B.flat(WHITE, .1, PLOT.bl, b.u + q * PLOT.bw / 2, b.v); B.flat(WHITE, PLOT.bw + .1, .1, b.u, b.v + s * PLOT.bl / 2); B.box(CAP, 1.7, .13, .16, b.u, .03, b.v + s * (PLOT.bl / 2 - .35)); }
  const arrow = (u, v, k) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.45 * k, 0, 0, .45 * k, 0, 0, 0, 0, -1.1 * k], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); B.add(WHITE, g, u, .053, v, 0, B.F); B.flat(WHITE, .22, 1.3, u, v + k * .65); };
  for (const v of [22, 9]) { arrow(1.9, v, 1); arrow(-1.9, v, -1); } for (let v = -2; v < V - 4; v += 3) B.flat(WHITE, .12, 1.6, 0, v);
  for (const s of [-1, 1]) { const w = 7 * PLOT.bw, u = s * (5.2 + w / 2), v = 14.9; for (let q = 0; q <= 4; q++) { const x = s * (5.2 + w * q / 4); B.box(STEEL, .14, 2.75, .14, x, 0, 16.9).box(STEEL, .1, .12, 5.2, x, 2.72, v).solid(x, 16.9, .1, .1, 2.8); const g = new THREE.BoxGeometry(.07, 1.5, .07).rotateX(.75); B.add(STEEL, g, x, 2.3, 16.4); } for (let q = 0; q < 14; q++) B.box(q % 2 ? '#e6e8e6' : '#cfd4d2', w / 14, .05, 5.5, s * (5.2 + w * (q + .5) / 14), 2.86, v); B.box(AC, w + .2, .24, .08, u, 2.74, v - 2.78).box(AC, w + .2, .24, .08, u, 2.74, v + 2.78); for (const q of [.2, .5, .8]) B.lamp(1.3, .03, .12, s * (5.2 + w * q), 2.69, v); }
  // ---- beds with flowers, palms along the middle road, lamps
  const bed = (u, v, w, d) => { B.box('#b9b5aa', w, .2, d, u, 0, v).box('#3c2a1c', w - .24, .03, d - .24, u, .2, v).solid(u, v, w / 2, d / 2, .3); }, FL = ['#d8356a', '#f0c030', '#f4f0e6', '#e2702c'];
  for (const s of [-1, 1]) { bed(s * 15, -.9, 19.4, 1.3); for (let q = 0; q < 15; q++) shrub(s * (6.2 + q * 1.25), -.9, .4 + (q % 2) * .1, FL[(q + i) % 4]); bed(s * (U - .85), 9.5, 1.1, 30); for (let q = 0; q < 11; q++) shrub(s * (U - .85), -3.5 + q * 2.6, .5, q % 3 ? 0 : FL[q % 4]); bed(s * 6.5, 26.6, 2.2, 4.4); for (const q of [-1.2, .2, 1.5]) shrub(s * 6.5, 26.6 + q, .45, FL[(q * 2 + 4) % 4 | 0]); palm(s * 4.55, 20.5, 6.6); palm(s * 4.55, 7.4, 6.2); palm(s * (U - .9), -6, 7); palm(s * (U - .9), 20, 6.4);
    for (const v of [9, 21]) { const u = s * (U - 1.9); B.cyl(STEEL, .06, .1, 6.6, u, 0, v).box(STEEL, 2, .07, .07, u - s * .9, 6.5, v).lamp(.7, .08, .28, u - s * 1.7, 6.42, v).solid(u, v, .12, .12, 6); }
    { const u = s * 7.2, v = 12.6; B.cyl(STEEL, .05, .08, 4.6, u, 0, v).lamp(.42, .34, .42, u, 4.6, v).box(CAP, .55, .06, .55, u, 4.94, v).solid(u, v, .1, .1, 4.6); } }
  // the three flags in front of the door, on a round bed
  for (const [u, h, k] of [[-9, 8, 1], [-10.6, 7.2, 0], [-7.4, 7.2, 0]]) { const v = -5.2; B.cyl(STEEL, .04, .07, h, u, 0, v, 8).add('#c9a24a', new THREE.SphereGeometry(.09, 8, 6), u, h + .05, v); if (k) for (let q = 0; q < 3; q++) B.box(q % 2 ? '#f4f4ef' : '#0e7a43', .55, 1.05, .02, u + .33 + q * .55, h - 1.2, v); else B.box(AC, 1.45, .95, .02, u + .78, h - 1.1, v); B.solid(u, v, .08, .08, 5); } bed(-9, -5.2, 4.6, 1.5); for (const q of [-1.7, .2, 1.7]) shrub(-9 + q, -5.2, .36, FL[(i + 1) % 4]);
  // the generator house and the water tanks at the back corners
  { const u = U - 3.6, v = -V + 3.4; B.box('#cfc8b6', 4.4, 2.6, 3.6, u, 0, v).box('#7f7a6e', 4.8, .16, 4, u, 2.6, v).box('#3a3d3f', .06, 1.6, 2, u - 2.22, .3, v).cyl('#2a2d2f', .1, .1, 1.3, u + 1, 2.7, v).solid(u, v, 2.2, 1.8, 2.7); }
  for (const q of [0, 2.1]) { const u = -U + 2.4 + q, v = -V + 2.6; for (const a of [-.75, .75]) for (const b of [-.75, .75]) B.box(STEEL, .11, 3.4, .11, u + a, 0, v + b); B.box(STEEL, 1.9, .1, 1.9, u, 3.4, v).cyl('#17191b', .85, .85, 1.8, u, 3.5, v, 18).cyl('#17191b', .25, .85, .3, u, 5.3, v, 18); } B.solid(-U + 3.4, -V + 2.6, 2, .9, 3.4);

  // ---- the building. y0: the floor inside is a little above the yard
  B.box(L.base, L.w + .5, BASE, L.d + .5, 0, 0, bv).solid(0, bv, L.w / 2 + .2, L.d / 2 + .2, H + 2);
  const roof = (w, d, v, y, u = 0) => { B.box(L.trim, w + .9, .34, d + .9, u, y, v).box(L.wall, w + .2, .7, .2, u, y + .34, v + d / 2).box(L.wall, w + .2, .7, .2, u, y + .34, v - d / 2); for (const s of [-1, 1]) B.box(L.wall, .2, .7, d, u + s * w / 2, y + .34, v); for (let q = -1; q < 2; q++) B.box('#b9bcb9', 1.5, 1, 1, u + q * w * .27, y + .34, v - d * .2); };
  // a porch: posts, a roof, two wide steps, the glass doors with light over them
  const porch = (w, d, h, n, round = 0) => { B.box(L.base, w + 1.6, .16, d + 1.6, 0, 0, F0 + d / 2).box(L.trim, w + .8, .3, d + .7, 0, 0, F0 + d / 2 - .1); for (let q = 0; q < n; q++) { const u = -w / 2 + .5 + (w - 1) * q / (n - 1); if (Math.abs(u) < 1.6) continue; if (round) B.cyl(L.trim, .36, .42, h - .3, u, .3, F0 + d - .55, 20).box(L.trim, 1.05, .22, 1.05, u, h - .2, F0 + d - .55).box(L.trim, 1.05, .2, 1.05, u, .3, F0 + d - .55); else B.box(L.trim, .5, h - .3, .5, u, .3, F0 + d - .5); B.solid(u, F0 + d - .55, .42, .42, h); } };
  const doors = (w, h) => { B.box('#16202a', w, h, .08, 0, .3, F0 + .06).box('#3f6277', w - .3, h - .3, .03, 0, .42, F0 + .1); for (let q = 0; q <= 6; q++) B.box('#c9ccc9', .08, h, .1, -w / 2 + w * q / 6, .3, F0 + .1); B.box('#c9ccc9', w, .1, .1, 0, 2.75, F0 + .1).box(AC, w + .5, .35, .3, 0, .3 + h, F0 + .12).lamp(w - .4, .05, .1, 0, .26 + h, F0 + .3); for (const s of [-.12, .12]) B.box('#e3c25c', .05, .9, .06, s, 1, F0 + .17); };
  // light posts on the front so the building is seen at night
  for (const s of [-1, 1]) for (const q of [.36, .47]) B.lamp(.5, .06, .1, s * L.w * q, .5, F0 + .9).box(CAP, .6, .3, .4, s * L.w * q, .1, F0 + 1);
  if (L.kind === 'dome') {
    B.block(L.w, H - FH, L.d, 0, BASE, bv); roof(L.w, L.d, bv, H - FH + BASE); B.block(18, H, L.d + 1.6, 0, BASE, bv + .6); roof(18, L.d + 1.6, bv + .6, H + BASE); for (const s of [-1, 1]) for (let q = 0; q < 5; q++) B.box(L.trim, .45, H - FH, .35, s * (10.4 + q * 3), BASE, F0 + .15);
    porch(16, 5, 8.2, 8, 1); B.box(L.trim, 17.4, .9, 6.2, 0, 8.2, F0 + 2.4).box(AC, 17.5, .18, 6.3, 0, 8.3, F0 + 2.4); { const s = new THREE.Shape(); s.moveTo(-8.9, 0); s.lineTo(8.9, 0); s.lineTo(0, 2.6); const g = new THREE.ExtrudeGeometry(s, { depth: 5.9, bevelEnabled: false }); B.add(L.trim, g, 0, 9.1, F0 - .5); const q = new THREE.Shape(); q.moveTo(-7.2, 0); q.lineTo(7.2, 0); q.lineTo(0, 2.05); B.add(AC, new THREE.ExtrudeGeometry(q, { depth: .06, bevelEnabled: false }), 0, 9.32, F0 + 5.4); } doors(7, 4.2);
    const y = H + BASE + .3, v = bv; B.cyl(L.trim, 7.2, 7.4, .6, 0, y, v, 40).cyl(L.wall, 6.5, 6.5, 2.6, 0, y + .6, v, 40); for (let q = 0; q < 20; q++) { const a = q * PI / 10; B.cyl(L.trim, .22, .24, 2.6, Math.cos(a) * 6.75, y + .6, v + Math.sin(a) * 6.75, 8); if (q % 2) B.add('#ffffff', new THREE.BoxGeometry(.7, 1.3, .06).rotateY(-a + PI / 2), Math.cos(a + .157) * 6.53, y + 1.9, v + Math.sin(a + .157) * 6.53, 0, B.L); } B.cyl(L.trim, 7.1, 7.1, .35, 0, y + 3.2, v, 40).cyl('#c9a24a', 6.9, 6.9, .14, 0, y + 3.55, v, 40);
    B.add('#1f7a4a', new THREE.SphereGeometry(6.5, 40, 16, 0, PI * 2, 0, PI / 2), 0, y + 3.65, v); for (let q = 0; q < 20; q++) { const a = q * PI / 10, g = new THREE.TorusGeometry(6.53, .07, 5, 18, PI / 2); B.add('#2c9a60', g, 0, y + 3.65, v, a); } B.cyl('#c9a24a', .9, 1.1, 1, 0, y + 10, v, 20).cyl('#c9a24a', .05, .9, .8, 0, y + 11, v, 20).cyl('#c9a24a', .05, .05, 2.2, 0, y + 11.6, v, 8);
  } else if (L.kind === 'round') {
    B.block(L.w, H, L.d, 0, BASE, bv); roof(L.w, L.d, bv, H + BASE); for (let q = 0; q <= 14; q++) { const u = -L.w / 2 + L.w * q / 14; if (Math.abs(u) > 7) B.box(q % 2 ? AC : L.trim, .22, H, .9, u, BASE, F0 + .45); } for (let f = 1; f < L.fl; f++) for (const s of [-1, 1]) B.box(L.trim, 13.6, .16, .9, s * 14, BASE + f * FH - .1, F0 + .45);
    B.box(AC, 13, H + 2.2, .5, 0, BASE, F0 + .2).win(10.5, H - FH, 0, BASE + FH, F0 + .48); porch(13, 5.2, 4.6, 6, 1); { const g = new THREE.CylinderGeometry(7.6, 7.6, .55, 40, 1, false, -PI / 2, PI); B.add(L.trim, g, 0, 4.85, F0 + .3).add(AC, new THREE.CylinderGeometry(7.72, 7.72, .2, 40, 1, true, -PI / 2, PI), 0, 4.95, F0 + .3); } for (const [u, v] of [[-3, 2.6], [0, 4.4], [3, 2.6]]) B.lamp(.8, .03, .8, u, 4.54, F0 + v); doors(8, 3.4);
    { const u = 15.5, y = H + BASE + 1.2; B.box('#ffffff', 3.4, 3.4, .5, u, y, F0 - .6).box('#1f9a5a', .9, 2.6, .12, u, y + .4, F0 - .3).box('#1f9a5a', 2.6, .9, .12, u, y + 1.25, F0 - .3); }
  } else if (L.kind === 'tower') {
    B.block(L.w, H, L.d, 0, BASE, bv); for (const s of [-1, 1]) for (let q = 0; q < 5; q++) B.box(L.trim, .5, H, .3, s * (7.4 + q * 3.6), BASE, F0 + .14); { const s = new THREE.Shape(); s.moveTo(-L.d / 2 - 1, 0); s.lineTo(L.d / 2 + 1, 0); s.lineTo(0, 3.6); const g = new THREE.ExtrudeGeometry(s, { depth: L.w + 1.6, bevelEnabled: false }); g.rotateY(PI / 2); B.add('#7c3524', g, -L.w / 2 - .8, H + BASE, bv); } B.box(L.trim, L.w + 1, .3, L.d + 1.4, 0, H + BASE - .2, bv);
    B.block(8, H + 7, 6, 0, BASE, F0 - 2); for (const s of [-1, 1]) B.box(L.trim, .6, H + 7, .6, s * 4, BASE, F0 + 1); B.box(L.trim, 9, .5, 7, 0, H + 7 + BASE, F0 - 2); { const g = new THREE.ConeGeometry(6, 4.2, 4).rotateY(PI / 4); B.add('#7c3524', g, 0, H + 9.6 + BASE, F0 - 2).cyl('#c9a24a', .05, .07, 1.8, 0, H + 11.6 + BASE, F0 - 2, 8); }
    { const y = H + 4.6 + BASE, v = F0 + 1.04; B.box(L.wall, 4.2, 4, .1, 0, y - 2, v - .04).add(L.trim, new THREE.CylinderGeometry(1.75, 1.75, .14, 36).rotateX(PI / 2), 0, y, v + .05).add('#ffffff', new THREE.CylinderGeometry(1.55, 1.55, .06, 36).rotateX(PI / 2), 0, y, v + .12, 0, B.L); for (let q = 0; q < 12; q++) { const a = q * PI / 6; B.add('#1b2430', new THREE.BoxGeometry(.09, q % 3 ? .18 : .32, .03), Math.sin(a) * 1.32, y + Math.cos(a) * 1.32, v + .17); } B.add('#1b2430', new THREE.BoxGeometry(.1, .95, .03).translate(0, .4, 0).rotateZ(.9), 0, y, v + .18).add('#1b2430', new THREE.BoxGeometry(.07, 1.3, .03).translate(0, .55, 0).rotateZ(-.5), 0, y, v + .2); }
    porch(11, 4.6, 4.4, 4); B.box(L.trim, 12, .5, 5.4, 0, 4.4, F0 + 2).box(AC, 12.1, .18, 5.5, 0, 4.5, F0 + 2); for (const u of [-3, 0, 3]) B.lamp(.8, .03, .3, u, 4.36, F0 + 2.4); doors(6, 3.2);
  } else if (L.kind === 'wing') {
    B.block(L.w, H, L.d, 0, BASE, bv); for (let f = 0; f <= L.fl; f++) B.box(f % 2 ? L.trim : AC, L.w + .3, .22, L.d + .3, 0, BASE + f * FH - .11, bv);
    // the roof: one long wing that rises to both ends
    { const g = new THREE.BoxGeometry(L.w + 9, .5, L.d + 7, 24, 1, 6), p = g.attributes.position; for (let q = 0; q < p.count; q++) { const x = p.getX(q) / (L.w / 2 + 4.5), z = p.getZ(q) / (L.d / 2 + 3.5), e = 1 - Math.abs(x) * .45; p.setY(q, p.getY(q) * (1 - Math.abs(x) * .7) + x * x * 3.6 + z * .7); p.setZ(q, p.getZ(q) * e); } g.computeVertexNormals(); B.add('#eef1f4', g, 0, H + BASE + 1.5, bv + .6); } for (const u of [-16, -8, 0, 8, 16]) B.cyl(STEEL, .13, .13, 2.6, u, H + BASE - .2, F0 - 1.5, 10).cyl(STEEL, .13, .13, 2.2, u, H + BASE - .2, F0 - 11, 10);
    { const g = new THREE.BoxGeometry(17, .4, 7.4, 16, 1, 2), p = g.attributes.position; for (let q = 0; q < p.count; q++) { const x = p.getX(q) / 8.5; p.setY(q, p.getY(q) * (1 - Math.abs(x) * .6) + x * x * 1.3); } g.computeVertexNormals(); B.add('#eef1f4', g, 0, 5, F0 + 2.9); } porch(13, 5.4, 4.9, 4, 1); for (const u of [-3.4, 0, 3.4]) B.lamp(1.2, .03, .2, u, 4.76, F0 + 2.8); doors(9, 3.5);
    // a little plane on a mast at the side of the door
    { const u = 10, v = -5.2, y = 5.6; B.cyl(STEEL, .1, .2, y, u, 0, v, 10).solid(u, v, .25, .25, 5); const t = (c, g, a, b, d) => B.add(c, g.rotateX(-.18), u + a, y + b, v + d); t('#ffffff', new THREE.CylinderGeometry(.34, .34, 3.4, 14).rotateX(PI / 2), 0, .2, 0); t('#ffffff', new THREE.SphereGeometry(.34, 14, 10), 0, .5, 1.68); t('#ffffff', new THREE.ConeGeometry(.34, 1, 14).rotateX(-PI / 2), 0, -.16, -2.1); t(AC, new THREE.BoxGeometry(4.6, .08, .8), 0, .12, .1); t(AC, new THREE.BoxGeometry(1.7, .06, .45), 0, -.1, -2.1); t(AC, new THREE.BoxGeometry(.07, .9, .55), 0, .35, -2.2); }
  } else {
    B.block(L.w, H, L.d, 0, BASE, bv); roof(L.w, L.d, bv, H + BASE); for (let q = 0; q <= 8; q++) { const u = -L.w / 2 + L.w * q / 8; if (Math.abs(u) > 5.5) B.box(L.trim, .7, H + .6, 1.3, u, 0, F0 + .6); } for (let f = 1; f <= L.fl; f++) for (const s of [-1, 1]) B.box(L.trim, 14.8, .45, 1, s * 12.8, BASE + f * FH - .4, F0 + .5); for (const s of [-1, 1]) B.box(AC, 14.8, .5, .14, s * 12.8, BASE + FH * L.fl - .9, F0 + 1.05);
    B.box(L.base, 10.4, H + 3, 1, 0, BASE, F0 + .1).win(8.4, H - FH, 0, BASE + FH, F0 + .62).box(AC, 10.5, .6, 1.1, 0, H + 2.6, F0 + .1); porch(11, 5, 4.3, 4); B.box(L.trim, 12.4, .7, 6, 0, 4.3, F0 + 2.2).box(AC, 12.5, .2, 6.1, 0, 4.5, F0 + 2.2); for (const u of [-3, 0, 3]) B.lamp(.9, .03, .3, u, 4.26, F0 + 2.6); doors(6.4, 3.1);
    // a road roller on a stand
    { const u = 10.2, v = -5.2; bed(u, v, 4, 1.9); const y = .25; B.add('#3a3d40', new THREE.CylinderGeometry(.62, .62, 1.2, 22).rotateX(PI / 2), u + 1.05, y + .62, v).add('#1c1d1f', new THREE.CylinderGeometry(.55, .55, 1.1, 18).rotateX(PI / 2), u - .95, y + .55, v).box('#e0a11e', 1.9, .6, .9, u - .5, y + .7, v).box('#e0a11e', 1.3, .2, 1.1, u + .7, y + 1.15, v).box('#e0a11e', 1.1, .08, 1.1, u - .6, y + 2.15, v); for (const a of [-.45, .45]) for (const b of [-.45, .45]) B.box('#1c1d1f', .06, .9, .06, u - .6 + a, y + 1.3, v + b); }
  }
  return B;
}
// the boxes people and cars bump into: [u, v, half width, half depth, height]
export const solids = i => make(i, true).S;
const join = L => mergeGeometries(L.map(q => { const g = q.index ? q.toNonIndexed() : q; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'uv'].includes(k)) g.deleteAttribute(k); return g; }));
let MT = null; const mats = () => MT || (MT = { p: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, side: THREE.DoubleSide }), f: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, transparent: true, opacity: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), n: null });
// one place, ready to put down. gap: metres from the wall to the road; top, gate: the materials of the two name boards; tar, dirt: the town's own ground
export function buildPlace(i, { gap, top, gate, lamp, shadows, tar, dirt }) {
  const B = make(i), g = new THREE.Group(), M = mats(), L = LOOKS[i], put = (geo, m, sh) => { const o = new THREE.Mesh(geo, m); o.receiveShadow = true; o.castShadow = !!sh && shadows; g.add(o); return o; };
  const y = new THREE.PlaneGeometry(PLOT.w - .3, PLOT.d - .3).rotateX(-PI / 2); { const q = y.attributes.uv; for (let k = 0; k < q.count; k++) q.setXY(k, q.getX(k) * PLOT.w / 8, q.getY(k) * PLOT.d / 8); } put(y, tar).position.y = .035;
  { const l = gap + 1.4, d = new THREE.PlaneGeometry(G * 2 + 1.4, l).rotateX(-PI / 2), q = d.attributes.uv; for (let k = 0; k < q.count; k++) q.setXY(k, q.getY(k) * l / 10, q.getX(k)); put(d, dirt).position.set(0, .03, V + l / 2 - .1); }
  put(join(B.P), M.p, 1); const w = facade(L, i); put(join(B.W), w, 1); put(join(B.F), M.f); put(join(B.L), lamp);
  const H = L.fl * FH, T = { dome: [13, 1.15, 0, 8.72, F0 + 5.56], round: [11.4, 1.5, 0, H + 1.2, F0 + .5], tower: [11.4, 1.05, 0, 5.5, F0 + 4.3], wing: [20, 1.5, 0, H - 1.35, F0 + .22], frame: [9.8, 1.5, 0, H + 1.6, F0 + .65] }[L.kind], t = put(new THREE.PlaneGeometry(T[0], T[1]), top); t.position.set(T[2], T[3], T[4]); t.castShadow = false; if (L.kind === 'tower') put(new THREE.BoxGeometry(11.8, 1.3, .12), M.p).visible = false;
  for (const s of [1, -1]) { const q = put(new THREE.PlaneGeometry(G * 2 + 1.4, 1.1), gate); q.position.set(0, 5.9, V + s * .27); if (s < 0) q.rotation.y = PI; }
  g.userData.wall = w; return g; }
export const SIGN = i => ({ dome: [13, 1.15], round: [11.4, 1.5], tower: [11.4, 1.05], wing: [20, 1.5], frame: [9.8, 1.5] })[LOOKS[i].kind];
let FM = null; export function freeMark() { if (!FM) { const [c, m] = cv(256, 448); m.fillStyle = 'rgba(34,140,84,.62)'; m.fillRect(0, 0, 256, 448); m.strokeStyle = 'rgba(240,240,232,.95)'; m.lineWidth = 12; m.strokeRect(14, 14, 228, 420); m.fillStyle = 'rgba(245,245,238,.96)'; m.textAlign = 'center'; m.font = '700 190px Oswald, Arial'; m.fillText('P', 128, 270); m.font = '600 50px Oswald, Arial'; m.fillText('FREE', 128, 352); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; FM = new THREE.Mesh(new THREE.PlaneGeometry(PLOT.bw - .3, PLOT.bl - .3).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7 })); FM.renderOrder = 2; } return FM; }
// where the five places stand (middle of the plot, the way it faces, metres from the wall to the road). Found once with openGround() on free land
export const SITES = [
  { x: -2857, z: -1060.6, ry: -.273, gap: 2.6 },  // National Assembly: Alausa, the other city
  { x: 555, z: 1339, ry: -.85, gap: 9 },          // Health: on the big road, Idi Oro
  { x: 872, z: 612, ry: .554, gap: 2.6 },         // Education: Idi Oro
  { x: 1117, z: -1688, ry: -.536, gap: 5 },       // Aviation: close to the airport
  { x: -4314, z: 1375, ry: -2.493, gap: 9 }];     // Works: Ikeja, close to the station
export const at = (S, u, v) => ({ x: S.x + Math.cos(S.ry) * u + Math.sin(S.ry) * v, z: S.z - Math.sin(S.ry) * u + Math.cos(S.ry) * v });
export const local = (S, x, z) => { const dx = x - S.x, dz = z - S.z, c = Math.cos(S.ry), n = Math.sin(S.ry); return [dx * c - dz * n, dx * n + dz * c]; };
export const inside = (S, x, z, m = 0) => { const [u, v] = local(S, x, z); return Math.abs(u) < U + m && Math.abs(v) < V + m; };
export const off = (x, z) => SITES.some(S => { if (Math.abs(x - S.x) > 60 || Math.abs(z - S.z) > 60) return false; const [u, v] = local(S, x, z); return Math.abs(u) < U + .9 && Math.abs(v) < V + .9 || Math.abs(u) < G + 2.2 && v > 0 && v < V + S.gap + 7; });
