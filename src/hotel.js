/* ================= THE HOTELS, INSIDE =================
   The rooms, the corridors and the lift of the three hotels in Mushin (and the corridor and lift of Eko Grand), built here
   from plans with the same kit as the houses to let (lets.js). Every hotel has its own colours, so the same kind of room is
   never the same room twice. The front door is on the +z side, the big window at the back. Metres. */
export const HOTEL_LOOKS = [
  { top: '#efe2c8', low: '#6b1f2a', panel: '#7c2632', panel2: '#c8a878', wood: '#4b2c1a', gold: '#c9a24a', cl: ['#6b1f2a', '#d9b25a', '#efe2c8'], cur: '#6b1f2a', carpet: ['#5a1a24', '#c79a4a', '#3a1118'], floor: 'wood' },
  { top: '#e3e8ee', low: '#1f3d6b', panel: '#24508a', panel2: '#8fa6bd', wood: '#33302f', gold: '#c7ccd2', cl: ['#1c3a68', '#dfe9f5', '#6f9ed0'], cur: '#1f3d6b', carpet: ['#1a3157', '#9db7d6', '#0f2140'], floor: 'marble' },
  { top: '#f0ead6', low: '#2f6a48', panel: '#2f6a48', panel2: '#d08a3a', wood: '#8a5a32', gold: '#d3a24a', cl: ['#d9682c', '#f6d25a', '#1f5d43'], cur: '#c8602a', carpet: ['#1f4a35', '#e0a040', '#143325'], floor: 'terrazzo' },
  { top: '#f4eee2', low: '', panel: '#2a2420', panel2: '#b89a6a', wood: '#2f2219', gold: '#d8b25c', cl: ['#2a2420', '#d8b25c', '#f4eee2'], cur: '#8a7450', carpet: ['#2c2420', '#d8b25c', '#171210'], floor: 'marble' },
];
// what stands on the price list: f = floor, d = its doors on that floor
export const HOTEL_KINDS = {
  single: { name: 'Single Room', what: 'Single bed, desk, shower and toilet', f: 1, d: [1, 2] },
  twin:   { name: 'Twin Room', what: 'Two beds, TV, shower and toilet', f: 1, d: [3, 4] },
  std:    { name: 'Standard Room', what: 'Queen bed, TV, shower and toilet', f: 1, d: [5, 8] },
  deluxe: { name: 'Deluxe Room', what: 'King bed, bathtub, sofa, minibar', f: 2, d: [1, 8] },
  exec:   { name: 'Executive Suite', what: 'Bedroom and parlour, bathtub, bar', f: 3, d: [1, 8] },
  family: { name: 'Family Suite', what: 'Two bedrooms, parlour, small kitchen', f: 4, d: [1, 8] },
  royal:  { name: 'Royal Suite', what: 'Grand parlour, piano, pool table, bar', f: 5, d: [1, 2] },
};

export function createHotelRooms(P) {
  const { THREE, Kit, S, FLOORS, H, T, frame, mat, tmat, tex, tiles, noise, cloth, wallPaint, shade, pick, assemble } = P;
  const glow = (c, k = 1.4) => mat('#fff6e0', { emissive: c, emissiveIntensity: k });
  const lit = new Map(), picture = t => { if (!lit.has(t)) lit.set(t, new THREE.MeshStandardMaterial({ color: '#000000', emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .9, roughness: .4 })); return lit.get(t); };

  // ---------------------------------------------------------------- pictures
  // Lagos through the window: towers, the long bridge, the lagoon, palms
  const skyline = night => tex('sky' + night, 1024, 512, (g, w, h, r) => {
    const k = g.createLinearGradient(0, 0, 0, h * .66); if (night) { k.addColorStop(0, '#071026'); k.addColorStop(1, '#2b3a63'); } else { k.addColorStop(0, '#5f9fd4'); k.addColorStop(1, '#dbe8ea'); } g.fillStyle = k; g.fillRect(0, 0, w, h);
    if (night) for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${r() * .8})`; g.fillRect(r() * w, r() * h * .4, 1.5, 1.5); } else for (let i = 0; i < 9; i++) { const x = r() * w, y = 30 + r() * h * .3; for (let q = 0; q < 9; q++) { g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.ellipse(x + (r() - .5) * 130, y + (r() - .5) * 18, 34 + r() * 30, 9 + r() * 9, 0, 0, 7); g.fill(); } }
    for (const [n, lo, hi, c] of [[30, .12, .3, night ? '#1b2747' : '#a9bcc8'], [22, .06, .2, night ? '#111a33' : '#7d929f']]) for (let i = 0; i < n; i++) { const x = r() * w, bw = 16 + r() * 34, bh = h * (lo + r() * (hi - lo)); g.fillStyle = c; g.fillRect(x, h * .62 - bh, bw, bh); for (let y = h * .62 - bh + 5; y < h * .6; y += 8) for (let q = x + 4; q < x + bw - 4; q += 7) if (r() < (night ? .5 : .7)) { g.fillStyle = night ? `rgba(255,${200 + r() * 40 | 0},130,${.4 + r() * .6})` : 'rgba(60,84,100,.4)'; g.fillRect(q, y, 3.4, 4); } }
    const l = g.createLinearGradient(0, h * .62, 0, h); if (night) { l.addColorStop(0, '#1d2b4c'); l.addColorStop(1, '#0a1122'); } else { l.addColorStop(0, '#8db2bd'); l.addColorStop(1, '#4b7784'); } g.fillStyle = l; g.fillRect(0, h * .62, w, h);
    for (let i = 0; i < 160; i++) { g.fillStyle = night ? 'rgba(255,214,140,.12)' : 'rgba(255,255,255,.14)'; g.fillRect(r() * w, h * (.63 + r() * .36), 12 + r() * 46, 1.4); }
    g.fillStyle = night ? '#313c58' : '#c3c6c2'; g.fillRect(0, h * .655, w, 6); for (let x = 0; x < w; x += 26) { g.fillRect(x, h * .655, 5, 24); if (night) { g.fillStyle = '#ffd98a'; g.fillRect(x + 1, h * .64, 3, 3); g.fillStyle = '#313c58'; } }
    for (let i = 0; i < 26; i++) { g.fillStyle = pick(i, '#e8b21e', '#c43b32', '#f0f0ee', '#2b3f5a'); g.fillRect(r() * w, h * .643, 8, 5); }
    for (let i = 0; i < 9; i++) { const x = r() * w, y = h, t = h * (.16 + r() * .14); g.strokeStyle = night ? '#0a1210' : '#5b4a34'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 6, y - t / 2, x + 2, y - t); g.stroke(); g.strokeStyle = night ? '#10221a' : '#2f6b3c'; g.lineWidth = 5; for (let q = 0; q < 9; q++) { const a = -Math.PI + q / 8 * Math.PI; g.beginPath(); g.moveTo(x + 2, y - t); g.quadraticCurveTo(x + Math.cos(a) * 26, y - t + Math.sin(a) * 22 - 8, x + Math.cos(a) * 48, y - t + Math.sin(a) * 12 + 14); g.stroke(); } }
  });
  // paintings: a danfo at sunset, a mask, palm-wine calabashes, adire circles
  const art = i => tex('art' + i, 256, 192, (g, w, h, r) => {
    if (i === 0) { const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#d9482b'); k.addColorStop(.6, '#f3b13c'); k.addColorStop(1, '#5a2a1c'); g.fillStyle = k; g.fillRect(0, 0, w, h); g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(188, 74, 24, 0, 7); g.fill(); g.fillStyle = '#4a1f1a'; for (let x = 0; x < w; x += 22) g.fillRect(x, 96 - r() * 40, 19, 60); g.fillStyle = '#f4c21a'; g.fillRect(48, 104, 120, 44); g.fillStyle = '#111'; g.fillRect(48, 126, 120, 6); for (let q = 0; q < 4; q++) g.fillRect(56 + q * 28, 109, 21, 13); for (const x of [74, 142]) { g.beginPath(); g.arc(x, 150, 12, 0, 7); g.fill(); } }
    else if (i === 1) { g.fillStyle = '#20403a'; g.fillRect(0, 0, w, h); g.fillStyle = '#8a4e24'; g.beginPath(); g.ellipse(128, 98, 46, 74, 0, 0, 7); g.fill(); g.fillStyle = '#d9a441'; g.beginPath(); g.ellipse(128, 44, 46, 18, 0, 0, 7); g.fill(); g.fillStyle = '#1a0f0a'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(128 + s * 18, 90, 11, 5, 0, 0, 7); g.fill(); } g.fillRect(124, 92, 8, 34); g.beginPath(); g.ellipse(128, 142, 14, 6, 0, 0, 7); g.fill(); g.strokeStyle = '#efd9a0'; g.lineWidth = 3; for (const s of [-1, 1]) for (let q = 0; q < 3; q++) { g.beginPath(); g.moveTo(128 + s * 24, 106 + q * 8); g.lineTo(128 + s * 40, 102 + q * 8); g.stroke(); } }
    else if (i === 2) { g.fillStyle = '#efe0c0'; g.fillRect(0, 0, w, h); g.fillStyle = '#b8552c'; g.fillRect(0, 130, w, 62); for (const [x, y, q, c] of [[80, 118, 38, '#8a4a22'], [146, 124, 30, '#a8652c'], [194, 128, 22, '#5c2f18']]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); g.fillRect(x - q * .22, y - q * 1.7, q * .44, q); g.strokeStyle = '#f0d9a4'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, q * .7, .2, 2.9); g.stroke(); } }
    else { g.fillStyle = '#14305c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#dbe7f4'; g.lineWidth = 2; for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) for (let q = 5; q < 30; q += 6) { g.beginPath(); g.arc(32 + a * 64, 32 + b * 64, q, 0, 7); g.stroke(); } }
  });
  const carpet = (c, big) => tex('hcar' + c.join('') + big, 256, 256, (g, w, h, r) => { g.fillStyle = shade(c[0], .8); g.fillRect(0, 0, w, h); const q = w / 2, dim = shade(c[1], .68); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const x = (i + .5) * q, y = (j + .5) * q; g.strokeStyle = dim; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y - q * .42); g.lineTo(x + q * .42, y); g.lineTo(x, y + q * .42); g.lineTo(x - q * .42, y); g.closePath(); g.stroke(); g.fillStyle = c[2]; g.beginPath(); g.arc(x, y, q * .2, 0, 7); g.fill(); g.fillStyle = dim; g.beginPath(); g.arc(x, y, q * .07, 0, 7); g.fill(); } g.fillStyle = dim; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) g.fillRect(i * q - 3, j * q - 3, 6, 6); noise(g, w, h, r, 1500, .2); });
  // hotel marble: warm slabs with grey and brown veins, a little dull where people walk, small dark squares at the corners
  const marble = () => tex('hmarble', 512, 512, (g, w, h, r) => { const q = w / 2; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const b = 196 + r() * 14; g.fillStyle = `rgb(${b | 0},${b * .945 | 0},${b * .85 | 0})`; g.fillRect(i * q, j * q, q, q); g.save(); g.beginPath(); g.rect(i * q, j * q, q, q); g.clip(); for (let k = 0; k < 13; k++) { g.strokeStyle = k % 3 ? `rgba(112,96,80,${.12 + r() * .25})` : `rgba(150,108,66,${.15 + r() * .25})`; g.lineWidth = .7 + r() * 2.4; let x = i * q + r() * q, y = j * q + r() * q; const a = r() * 6.28; g.beginPath(); g.moveTo(x, y); for (let n = 0; n < 9; n++) { x += Math.cos(a) * 22 + (r() - .5) * 26; y += Math.sin(a) * 22 + (r() - .5) * 26; g.lineTo(x, y); } g.stroke(); } for (let k = 0; k < 7; k++) { g.fillStyle = `rgba(96,84,70,${.03 + r() * .05})`; g.beginPath(); g.ellipse(i * q + r() * q, j * q + r() * q, 20 + r() * 50, 14 + r() * 30, r() * 3, 0, 7); g.fill(); } g.restore(); } g.fillStyle = 'rgba(80,68,54,.7)'; for (const k of [0, q]) { g.fillRect(k, 0, 2, h); g.fillRect(0, k, w, 2); } g.fillStyle = '#4a3428'; for (const x of [0, q, w]) for (const y of [0, q, h]) { g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillRect(-13, -13, 26, 26); g.restore(); } noise(g, w, h, r, 2600, .07); });
  const floorOf = L => L.floor === 'marble' ? marble() : FLOORS[L.floor]();
  const linen = c => tex('lin' + c, 128, 128, (g, w, h, r) => { g.fillStyle = c; g.fillRect(0, 0, w, h); for (let i = 0; i < 128; i += 2) { g.fillStyle = `rgba(255,255,255,${r() * .07})`; g.fillRect(i, 0, 1, h); g.fillStyle = `rgba(0,0,0,${r() * .08})`; g.fillRect(0, i, w, 1); } });

  // ---------------------------------------------------------------- fittings
  // the big window: Lagos behind the glass, thin white curtains, heavy ones at the sides
  function glass(K, x, z, w, along, L, inward, night, y0 = .35, y1 = 2.4) {
    const h = y1 - y0, fr = mat('#2b2927', { metalness: .4, roughness: .5 });
    K.at(x, z, along === 'x' ? (inward > 0 ? 0 : Math.PI) : (inward > 0 ? Math.PI / 2 : -Math.PI / 2), k => {
      k.add(new THREE.PlaneGeometry(w, h), picture(skyline(night)), 0, y0 + h / 2, -.03); const n = Math.max(2, Math.round(w / 1.1)); for (let i = 0; i <= n; i++) k.box(fr, .05, h, .07, -w / 2 + w * i / n, y0, 0); for (const y of [y0 - .04, y1 - .01]) k.box(fr, w + .05, .05, .1, 0, y, 0);
      k.box(mat('#e9e4da', { roughness: .4 }), w + .3, .04, .22, 0, y0 - .06, .1); k.box(mat(L.wood, { roughness: .5 }), w + .9, .1, .12, 0, y1 + .12, T / 2 + .1);
      for (const s of [-1, 1]) for (const [cw, m, d, off] of [[w * .17, mat('#fbf8f2', { side: THREE.DoubleSide, transparent: true, opacity: .55, roughness: 1 }), .09, .28], [Math.min(.62, w * .22), tmat(linen(L.cur), { side: THREE.DoubleSide, roughness: .95 }), .16, .47]]) {
        const g = new THREE.PlaneGeometry(cw, y1 + .12, 18, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 46) * .035); g.computeVertexNormals(); k.add(g, m, s * (w * off + .04), (y1 + .12) / 2 + .02, T / 2 + d); } });
  }
  // a soft panel behind the bed's head, on the +x wall, with two reading lamps
  const headwall = (K, x, z, w, L, v) => { const m = tmat(linen(v % 2 ? L.panel2 : L.panel), { roughness: .9 }), n = Math.round(w / .5); for (let i = 0; i < n; i++) for (const y of [.5, 1.12]) K.box(m, .05, .58, w / n - .025, x - T / 2 - .03, y, z - w / 2 + w / n * (i + .5)); K.box(mat(L.gold, { metalness: .7, roughness: .3 }), .06, .025, w, x - T / 2 - .03, 1.72, z); };
  const fit = (K, x, z, power, big, L) => { K.mark('light_' + (++K.n), x, H - .3, z, 0, { power, color: '#ffe2b4' }); const g = mat(L.gold, { metalness: .75, roughness: .3 });
    if (!big) { K.cyl(g, .25, .25, .04, x, H - .045, z, 28); K.cyl(glow('#ffe3b0', 1.25), .22, .2, .05, x, H - .09, z, 28); return; }
    K.cyl(g, .012, .012, .26, x, H - .27, z, 6); for (const [R0, y, n] of [[.44, H - .42, 10], [.26, H - .3, 6]]) { K.add(new THREE.TorusGeometry(R0, .014, 6, 36).rotateX(Math.PI / 2), g, x, y, z); for (let i = 0; i < n; i++) { const a = i / n * 6.283, X = x + Math.cos(a) * R0, Z = z + Math.sin(a) * R0; K.cyl(glow('#ffe0a6', 1.7), .018, .022, .09, X, y + .01, Z, 8); K.add(new THREE.OctahedronGeometry(.026), mat('#e9f2f6', { roughness: .05, metalness: .3 }), X, y - .05, Z); } } K.add(new THREE.SphereGeometry(.05, 12, 8), g, x, H - .44, z); };
  const hang = (K, i, x, y, z, ry, L, w = .95) => K.at(x, z, ry, k => { k.box(mat(L.gold, { metalness: .6, roughness: .35 }), w + .08, w * .75 + .08, .03, 0, y - w * .375 - .04, .012); k.add(new THREE.PlaneGeometry(w, w * .75), tmat(art(i % 4), { roughness: .6 }), 0, y, .03); });
  const ac = (K, x, z, ry) => K.at(x, z, ry, k => { k.box(mat('#f6f5f1', { roughness: .3 }), .92, .28, .2, 0, 2.38, .1); k.box(mat('#c9ccca'), .84, .03, .02, 0, 2.41, .205); k.box(glow('#6fe08a', 1.5), .03, .015, .01, .36, 2.52, .203); });
  const minibar = (K, x, z, ry, L) => K.at(x, z, ry, k => { const m = mat(L.wood, { roughness: .4 }); k.box(m, .62, .92, .5, 0, 0, 0); k.box(mat('#1b1c1f', { roughness: .15, metalness: .3 }), .5, .7, .02, 0, .08, .255); k.box(mat('#e9e4da', { roughness: .2 }), .66, .035, .54, 0, .92, 0); [['#2f6b3a', .3], ['#7a1f2a', .27], ['#d8b25c', .22], ['#e9e9ea', .2]].forEach(([c, h], i) => k.cyl(mat(c, { roughness: .15 }), .02, .034, h, -.2 + i * .1, .955, -.08, 10)); for (const s of [0, .1]) k.cyl(mat('#dfe8ea', { roughness: .05, transparent: true, opacity: .5 }), .03, .025, .1, .1 + s, .955, .1, 10); });
  const luggage = (K, x, z, ry, L) => K.at(x, z, ry, k => { const m = mat(L.wood, { roughness: .5 }); for (const a of [-.32, .32]) for (const b of [-.18, .18]) k.box(m, .035, .42, .035, a, 0, b); k.box(mat('#3a3230'), .72, .03, .42, 0, .42, 0); k.box(mat(L.cl[0], { roughness: .5 }), .58, .26, .36, 0, .45, 0); k.box(mat('#c9ccd0', { metalness: .8 }), .14, .03, .02, 0, .71, 0); });
  const tub = k => { const m = mat('#f7f6f2', { roughness: .1 }); for (const s of [-1, 1]) { k.box(m, .07, .58, 1.65, s * .355, 0, 0); k.box(m, .64, .58, .07, 0, 0, s * .79); } k.box(m, .64, .2, 1.52, 0, 0, 0); k.box(mat('#a9d3dc', { roughness: .05, transparent: true, opacity: .75 }), .64, .01, 1.52, 0, .42, 0); for (let i = 0; i < 16; i++) k.add(new THREE.SphereGeometry(.04 + (i % 4) * .014, 8, 6), mat('#ffffff', { roughness: .4 }), -.22 + (i * 37 % 45) / 100, .44, -.66 + (i * 53 % 60) / 100); const c = mat('#c9ccd0', { metalness: .9, roughness: .2 }); k.cyl(c, .016, .016, .24, 0, .58, -.78, 8); k.box(c, .03, .025, .16, 0, .8, -.71); };
  // the bathroom: tiles, toilet, basin with a lit mirror, shower or tub. The fittings stand along z0 and x1; its door is on the x0 side
  function bath(K, L, v, x0, z0, x1, z1, big) {
    const w = x1 - x0, d = z1 - z0, c = big ? pick(v, '#efe9dd', '#e3e8ea', '#e9e2d2') : pick(v, '#e8efee', '#dfe9ef', '#f0eadf'), tl = tmat(tex('hbt' + c, 256, 256, (g, a, b, r) => tiles(g, a, b, r, big ? 2 : 4, c, '#b9beba', 5)), { roughness: .18 });
    K.floor(big ? marble() : FLOORS.bath(), x0, z0, x1, z1, 1.2, .012, .25);
    const pn = (len, x, z, ry) => { const g = new THREE.PlaneGeometry(len, 2.3), U = g.attributes.uv; for (let i = 0; i < 4; i++) U.setXY(i, U.getX(i) * len / 1.2, U.getY(i) * 2.3 / 1.2); K.add(g, tl, x, 1.15, z, ry); };
    pn(w - T, (x0 + x1) / 2, z0 + T / 2 + .012, 0); pn(d - T, x1 - T / 2 - .012, (z0 + z1) / 2, -Math.PI / 2); pn(w - T, (x0 + x1) / 2, z1 - T / 2 - .012, Math.PI);
    if (big) { K.at(x1 - .5, z0 + .95, 0, tub); K.mark('bath', x1 - .95, .1, Math.min(z1 - .45, z0 + 2.0), Math.PI, { tub: 1 }); } else { K.at(x1 - .55, z0 + .55, 0, k => S.shower(k)); K.mark('bath', x1 - .7, .1, Math.min(z1 - .4, z0 + 1.25), Math.PI); }
    const wx = big ? x1 - 1.35 : x1 - 1.38, bx = wx - .72; K.at(wx, z0 + .4, 0, k => S.wc(k)); K.mark('toilet', wx - .05, .4, z0 + 1.1, Math.PI); K.at(bx, z0 + .3, 0, k => S.basin(k)); K.box(glow('#fff0d0', 1.3), .5, .03, .03, bx, 1.92, z0 + .11);
    K.at(wx, z1 - .13, Math.PI, k => { const r = mat('#c9ccd0', { metalness: .9, roughness: .2 }); k.box(r, .6, .02, .02, 0, 1.45, .06); for (const s of [-1, 1]) k.box(mat(s < 0 ? '#ffffff' : L.cl[1], { roughness: 1 }), .24, .5, .05, s * .15, .97, .06); });
    fit(K, (x0 + x1) / 2, (z0 + z1) / 2, 60, false, L);
  }
  const ceil = (K, x0, z0, x1, z1, L) => { const w = mat('#fbf8f1'), g = mat(L.gold, { metalness: .7, roughness: .3 }), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = x1 - x0, D = z1 - z0; for (const [x, z, a, b] of [[x0 + .3, cz, .46, D - .14], [x1 - .3, cz, .46, D - .14], [cx, z0 + .3, W - .14, .46], [cx, z1 - .3, W - .14, .46]]) { K.box(w, a, .14, b, x, H - .15, z); K.box(g, a + .01, .018, b + .01, x, H - .165, z); } for (const [x, z, a, b] of [[x0 + .55, cz, .03, D - 1.1], [x1 - .55, cz, .03, D - 1.1], [cx, z0 + .55, W - 1.1, .03], [cx, z1 - .55, W - 1.1, .03]]) K.box(glow('#ffdf9e', 1.1), a, .02, b, x, H - .05, z); };

  // ---------------------------------------------------------------- the rooms
  function room(kind, look, v, night) {
    const K = new Kit(), L = HOTEL_LOOKS[look], F = [], fur = (id, x, z, ry = 0) => F.push([id, x, z, ry]), PI = Math.PI, R = PI / 2;
    const W = tmat(wallPaint(L.top, kind === 'royal' ? '' : L.low, .15), { roughness: .75 }), fl = floorOf(L), soft = carpet(L.carpet, 0), leaf = L.wood;
    const exit = (x, z) => { K.mark('exit', x, 1, z - .5, 0); K.mark('spawn', x, 0, z - 1.0, PI); };
    if (kind === 'single' || kind === 'twin' || kind === 'std' || kind === 'deluxe') {
      const dl = kind === 'deluxe', X = { single: 2.0, twin: 2.3, std: 2.3, deluxe: 2.85 }[kind], Zb = { single: -3.0, twin: -4.2, std: -3.9, deluxe: -4.2 }[kind], zb = { single: .7, twin: .8, std: .8, deluxe: 1.0 }[kind], Zf = zb + (dl ? 2.3 : 1.95), hx = -X + 1.3, dx = -X + .66, w = dl ? 3.4 : 2.3, bz = { single: -1.5, twin: -2.2, std: -1.85, deluxe: -1.55 }[kind];
      K.floor(soft, -X, Zb, X, zb, 1.05, 0, .95).floor(fl, -X, zb, hx, Zf, 1.4, 0, .35);
      K.wall(W, -X, Zf, X, Zf, [[dx + X - .45, dx + X + .45, 0, 2.1]]).wall(W, -X, Zb, X, Zb, [[X - w / 2, X + w / 2, .35, 2.4]]).wall(W, -X, Zb, -X, Zf).wall(W, X, Zb, X, Zf).wall(W, hx, zb, hx, Zf, [[dl ? 1.3 : 1.05, dl ? 2.1 : 1.81, 0, 2.1]]).wall(W, hx, zb, X, zb);
      frame(K, dx, Zf, .9, 'x', leaf, L.wood); frame(K, hx, zb + (dl ? 1.7 : 1.43), .78, 'z', null, L.wood); glass(K, 0, Zb, w, 'x', L, 1, night); exit(dx, Zf);
      bath(K, L, v, hx, zb, X, Zf, dl); fit(K, 0, bz, 100, false, L); fit(K, -X + .7, (zb + Zf) / 2, 40, false, L); ac(K, -X + T / 2, Zb + 1.0, R);
      const tvz = bz; fur('tv_55', -X + .36, tvz, R); K.mark('tv', -X + 1.05, 1, tvz, -R); hang(K, v, hx + (X - hx) * .32, 1.75, zb - T / 2, PI, L, .8);
      if (kind === 'single') { headwall(K, X, bz, 1.6, L, v); fur('bed_single', X - 1.2, bz, -R); K.mark('bed', X - 1.5, .4, bz + 1.0, PI); fur('nightstand', X - .32, bz - .92, -R); fur('wardrobe_2', X - .82, zb - .42, PI); K.mark('ward', X - .95, 1, zb - 1.0, 0); luggage(K, -X + .5, Zb + .4, 0, L); }
      if (kind === 'twin') { for (const s of [-1, 1]) { headwall(K, X, bz + s * 1.0, 1.5, L, v); fur('bed_single', X - 1.2, bz + s * 1.0, -R); } K.mark('bed', X - 2.5, .4, bz + .8, R); fur('nightstand', X - .32, bz, -R); fur('wardrobe_2', X - .82, zb - .42, PI); K.mark('ward', X - 1.1, 1, zb - 1.05, 0); luggage(K, -X + .5, Zb + .4, 0, L); }
      if (kind === 'std') { headwall(K, X, bz, 3.2, L, v); fur('bed_queen', X - 1.2, bz, -R); K.mark('bed', X - 2.55, .4, bz + .5, R); for (const s of [-1, 1]) fur('nightstand', X - .32, bz + s * 1.36, -R); fur('wardrobe_2', X - 1.55, zb - .42, PI); K.mark('ward', X - 1.75, 1, zb - 1.0, 0); fur(pick(v, 'armchair_ankara', 'armchair_leather', 'armchair_royal'), -X + .75, Zb + .8, .6); luggage(K, -X + .42, .15, R, L); }
      if (dl) { headwall(K, X, bz, 3.7, L, v); fur('bed_king', X - 1.2, bz, -R); K.mark('bed', X - 2.6, .4, bz + .5, R); for (const s of [-1, 1]) fur('nightstand', X - .32, bz + s * 1.55, -R); fur('wardrobe_2', X - 1.75, zb - .42, PI); K.mark('ward', X - 1.9, 1, zb - 1.0, 0); fur(pick(v, 'loveseat', 'loveseat', 'armchair_royal'), .1, Zb + .75, 0); K.mark('sofa', .1, .4, Zb + 1.4, 0); fur('side_table', -1.0, Zb + .6, 0); minibar(K, -X + .4, .25, R, L); K.mark('bar', -X + .95, 1, .25, -R); fur('rug_beige', -.5, -1.5, R); luggage(K, -X + .45, Zb + .45, 0, L); }
      return [K, F];
    }
    if (kind === 'exec') {
      const X = 4.4, Zb = -3.6, Zf = 3.4, zb = 1.0, m = .1, dx = -1.2, sofa = pick(v, 'sofa_leather', 'sofa_navy', 'sofa_emerald');
      K.floor(fl, -X, Zb, m, Zf, 1.5, 0, .3).floor(soft, m, Zb, X, zb, 1.05, 0, .95);
      K.wall(W, -X, Zf, X, Zf, [[dx + X - .5, dx + X + .5, 0, 2.1]]).wall(W, -X, Zb, X, Zb, [[.9, 3.5, .35, 2.4], [5.5, 8.1, .35, 2.4]]).wall(W, -X, Zb, -X, Zf).wall(W, X, Zb, X, Zf).wall(W, m, Zb, m, Zf, [[3.42, 4.32, 0, 2.1], [6.1, 6.9, 0, 2.1]]).wall(W, m, zb, X, zb);
      frame(K, dx, Zf, 1.0, 'x', leaf, L.wood); frame(K, m, .27, .9, 'z', null, L.wood); frame(K, m, 2.9, .8, 'z', null, L.wood); glass(K, -2.2, Zb, 2.6, 'x', L, 1, night); glass(K, 2.4, Zb, 2.6, 'x', L, 1, night); exit(dx, Zf); ceil(K, -X, Zb, m, Zf, L);
      bath(K, L, v, m, zb, X, Zf, true); fit(K, -2.1, -.9, 115, true, L); fit(K, -2.1, 2.2, 60, false, L); fit(K, 2.0, -1.4, 95, false, L); ac(K, 2.6, zb - T / 2, PI);
      fur(sofa, -X + .62, -1.2, R); K.mark('sofa', -X + 1.35, .4, -1.2, R); fur(pick(v, 'coffee_marble', 'coffee_round', 'coffee_wood'), -X + 2.25, -1.2, R); fur(pick(v, 'rug_persian', 'rug_grey', 'rug_persian'), -X + 2.0, -1.2, R); fur('tv_75', m - .36, -1.5, -R); K.mark('tv', m - 1.1, 1, -1.5, R); fur('armchair_royal', -X + 1.0, .95, 2.5); hang(K, v, -X + T / 2, 1.85, -1.2, R, L, 1.3);
      minibar(K, m - .36, 1.6, -R, L); K.mark('bar', m - 1.0, 1, 1.6, R); fur('plant_big', -X + .75, Zb + .8, .3); fur('desk_set', -X + 1.15, Zf - .72, 0); K.mark('desk', -X + 1.25, 1, Zf - 1.6, 0);
      headwall(K, X, -1.5, 3.7, L, v); fur('bed_king', X - 1.2, -1.5, -R); K.mark('bed', X - 2.6, .4, -1.0, R); for (const s of [-1, 1]) fur('nightstand', X - .32, -1.5 + s * 1.55, -R); fur('wardrobe_2', X - 1.75, zb - .42, PI); K.mark('ward', X - 1.9, 1, zb - 1.0, 0); hang(K, v + 1, m + T / 2, 1.75, -1.6, R, L, 1.0);
      return [K, F];
    }
    // two wings round a parlour: the family suite; the royal suite is the same idea, much bigger
    const Y = kind === 'royal', X = Y ? 7.0 : 5.5, a = Y ? -3.0 : -2.0, b = Y ? 2.7 : 1.9, Zb = Y ? -4.6 : -3.7, Zf = Y ? 4.4 : 3.6, zb = Y ? 1.7 : 1.2, zk = Y ? -.4 : -.1, dx = 0, cx = (a + b) / 2;
    K.floor(Y ? marble() : fl, a, Zb, b, Zf, 1.6, 0, .18).floor(soft, b, Zb, X, zb, 1.05, 0, .95).floor(Y ? FLOORS.wood() : soft, -X, Zb, a, Y ? Zf : zk, 1.05, 0, Y ? .4 : .95); if (!Y) K.floor(FLOORS.tileC(), -X, zk, a, Zf, 1.2, 0, .3);
    const D1 = Y ? 1.0 : .9, md = zb - .75, bd = (zb + Zf) / 2 + .55, kd = zk - .75;
    K.wall(W, -X, Zf, X, Zf, [[X - .55, X + .55, 0, 2.1]]).wall(W, -X, Zb, X, Zb, [[(a - X) / 2 + X - 1.2, (a - X) / 2 + X + 1.2, .35, 2.4], [cx + X - (Y ? 2.2 : 1.5), cx + X + (Y ? 2.2 : 1.5), .35, 2.4], [(b + X) / 2 + X - 1.3, (b + X) / 2 + X + 1.3, .35, 2.4]]).wall(W, -X, Zb, -X, Zf).wall(W, X, Zb, X, Zf);
    K.wall(W, b, Zb, b, Zf, [[md - Zb - D1 / 2, md - Zb + D1 / 2, 0, 2.1], [bd - Zb - .4, bd - Zb + .4, 0, 2.1]]).wall(W, b, zb, X, zb);
    frame(K, dx, Zf, 1.1, 'x', leaf, L.wood); frame(K, b, md, D1, 'z', null, L.wood); frame(K, b, bd, .8, 'z', null, L.wood); exit(dx, Zf);
    glass(K, (a - X) / 2, Zb, 2.4, 'x', L, 1, night); glass(K, cx, Zb, Y ? 4.4 : 3.0, 'x', L, 1, night); glass(K, (b + X) / 2, Zb, 2.6, 'x', L, 1, night); bath(K, L, v, b, zb, X, Zf, true); ceil(K, a, Zb, b, Zf, L);
    fit(K, cx, Zb + 2.3, 120, true, L); fit(K, cx, Zf - 1.6, 75, Y, L); fit(K, (b + X) / 2, -1.4, 95, false, L); fit(K, (a - X) / 2, Zb + 1.9, 90, false, L); fit(K, (a - X) / 2, Zf - 1.8, 80, false, L);
    headwall(K, X, -1.6, 3.7, L, v); fur('bed_king', X - 1.2, -1.6, -R); K.mark('bed', X - 2.6, .4, -1.0, R); for (const s of [-1, 1]) fur('nightstand', X - .32, -1.6 + s * 1.55, -R); fur(Y ? 'wardrobe_4' : 'wardrobe_2', X - (Y ? 1.7 : 1.4), zb - .42, PI); K.mark('ward', X - (Y ? 1.9 : 1.6), 1, zb - 1.05, 0); ac(K, X - 1.6, zb - T / 2, PI);
    if (!Y) {
      K.wall(W, a, Zb, a, Zf, [[kd - Zb - .45, kd - Zb + .45, 0, 2.1], [zk - Zb + .75, Zf - Zb - .5, 0, 2.3]]).wall(W, -X, zk, a, zk); frame(K, a, kd, .9, 'z', null, L.wood);
      fur('sofa_L', a + 1.75, Zb + 2.05, R); K.mark('sofa', a + 1.75, .4, Zb + 2.4, R); fur('tv_75', b - .36, Zb + 1.75, -R); K.mark('tv', b - 1.05, 1, Zb + 1.6, R); fur('dining_4', a + 1.2, 1.55, 0); K.mark('dine', a + 2.2, 1, 1.55, -R); hang(K, v, b - T / 2, 1.8, 1.45, -R, L, .8);
      for (const s of [0, 1]) { fur('bed_single', -X + 1.2, Zb + .85 + s * 1.75, R); headwall(K, -X + T + .06, Zb + .85 + s * 1.75, 1.4, L, v + 1); } fur('nightstand', -X + .32, Zb + 1.72, R);
      K.at(-X + .4, 1.75, R, k => S.counter(k, 2.4, L.wood, '#e9e4da')); fur('fridge', -X + .5, .5, R); K.mark('bar', -X + 1.15, 1, 1.7, -R); hang(K, v + 2, (a - X) / 2, 1.8, zk + T / 2, 0, L, .9);
    } else {
      K.wall(W, a, Zb, a, Zf, [[zk - Zb - .9, zk - Zb + .9, 0, 2.35]]);
      fur(pick(v, 'sofa_emerald', 'sofa_navy', 'sofa_leather'), a + .65, Zb + 2.0, R); K.mark('sofa', a + 1.45, .4, Zb + 2.6, R); fur('coffee_marble', a + 2.1, Zb + 2.0, R); fur('rug_persian', a + 2.15, Zb + 2.0, R); fur('tv_75', b - .36, Zb + 2.0, -R); K.mark('tv', b - 1.1, 1, Zb + 2.0, R); fur('armchair_royal', a + 1.5, Zb + .7, .3); fur('armchair_royal', a + 2.6, Zb + .7, -.3); fur('dining_6', a + 1.35, 2.35, 0); K.mark('dine', a + 2.75, 1, 2.35, -R); fur('plant_big', a + .75, Zf - .68, .4);
      fur('piano', -X + 1.2, Zf - 1.75, .3); K.mark('piano', -X + 1.55, 1, Zf - 3.5, 0); fur('pool_table', (a - X) / 2 - .1, Zb + 1.9, 0); K.mark('pool', (a - X) / 2, 1, Zb + 3.0, PI); fur('home_bar', a - .7, Zf - 1.0, -R); K.mark('bar', a - .95, 1, Zf - 2.45, 0); fur('aquarium', -X + .33, -.5, R); hang(K, v, a + T / 2, 1.85, 2.4, R, L, 1.2); hang(K, v + 1, -X + T / 2, 1.85, Zb + 1.9, R, L, 1.2); luggage(K, X - 3.6, zb - .4, 0, L);
    }
    return [K, F];
  }

  // ---------------------------------------------------------------- upstairs: the lift hall and the corridor with eight doors
  function corridor(look, night) {
    const K = new Kit(), L = HOTEL_LOOKS[look], F = [], PI = Math.PI, R = PI / 2, W = tmat(wallPaint(L.top, L.low, .1), { roughness: .75 }), w = 1.35, Zb = -19.4, hw = 2.9, Zf = 4.6, DZ = [-2.4, -6.8, -11.2, -15.6], g = mat(L.gold, { metalness: .75, roughness: .3 }), st = mat('#b9bdc0', { metalness: .85, roughness: .28 });
    K.floor(marble(), -hw, 0, hw, Zf, 1.6, 0, .18).floor((L.floor === 'marble' ? marble() : FLOORS.wood()), -w, Zb, w, 0, 1.6, 0, .35).floor(carpet(L.carpet, 1), -.85, Zb + .3, .85, -.1, 1.7, .015, .95); for (const s of [-1, 1]) K.box(g, .03, .012, -Zb - .4, s * .87, .01, Zb / 2);
    const op = DZ.map(z => [z - Zb - .46, z - Zb + .46, 0, 2.1]);
    K.wall(W, -w, Zb, -w, 0, op).wall(W, w, Zb, w, 0, op).wall(W, -w, Zb, w, Zb, [[.45, 2.25, .35, 2.4]]).wall(W, -hw, 0, -w, 0).wall(W, w, 0, hw, 0).wall(W, -hw, 0, -hw, Zf).wall(W, hw, 0, hw, Zf).wall(W, -hw, Zf, hw, Zf);
    glass(K, 0, Zb, 1.8, 'x', L, 1, night); let n = 0;
    for (const z of DZ) for (const s of [-1, 1]) { n++; frame(K, s * w, z, .92, 'z', L.wood, shade(L.wood, .8)); K.mark('door_' + n, s * .8, 1, z, s * R); K.mark('plate_' + n, s * (w - T / 2 - .025), 1.62, z + .74, -s * R, { w: .34, h: .19 }); K.box(mat('#1c1c1e'), .03, .16, .07, s * (w - .09), .95, z + .56); K.box(glow('#57e07a', 2), .01, .02, .02, s * (w - .108), 1.06, z + .56); }
    for (let i = 0; i < 5; i++) { const z = -.5 - i * 4.4; for (const s of [-1, 1]) { if (i) { K.box(g, .05, .1, .1, s * (w - .1), 1.68, z + .3); K.add(new THREE.CylinderGeometry(.09, .065, .2, 14, 1, true), mat('#fff3da', { emissive: '#ffd590', emissiveIntensity: 1.2, side: THREE.DoubleSide }), s * (w - .19), 1.88, z + .3); } } K.box(glow('#fff0cf', 1.2), .5, .02, 1.3, 0, H - .03, z - 1.8); }
    for (const z of [-3.4, -10.2, -17]) K.mark('light_c' + (-z | 0), 0, H - .2, z, 0, { power: 105, color: '#ffe0ae' }); K.mark('light_h', 0, H - .2, 2.3, 0, { power: 130, color: '#ffe6bd' }); ceil(K, -hw, 0, hw, Zf, L);
    DZ.slice(0, 3).forEach((z, i) => { hang(K, i, -w + T / 2, 1.75, z - 2.2, R, L, .8); hang(K, i + 1, w - T / 2, 1.75, z - 2.2, -R, L, .8); });
    // two lifts side by side, with their buttons and little screens
    for (const s of [-1, 1]) K.at(s * 1.35, Zf - T / 2, PI, k => { k.box(g, 1.34, 2.3, .05, 0, 0, .02); for (const q of [-1, 1]) k.box(st, .535, 2.12, .03, q * .272, .02, .05); k.box(mat('#111214'), .012, 2.12, .034, 0, .02, .05); k.box(mat('#101113'), .4, .13, .03, 0, 2.42, .03); k.box(glow('#ff8a3a', 1.6), .1, .07, .01, 0, 2.45, .05); });
    K.box(mat('#222426'), .11, .26, .03, 0, 1.0, Zf - .09); for (const y of [1.06, 1.16]) K.box(glow('#ffd27a', 1.6), .04, .04, .012, 0, y, Zf - .11);
    K.mark('lift', -1.35, 1, Zf - .75, 0); K.mark('lift_2', 1.35, 1, Zf - .75, 0); K.mark('spawn', -1.35, 0, Zf - 1.0, PI); K.mark('sign_floor', 0, 1.95, Zf - T / 2 - .03, PI, { w: 1.05, h: .55 });
    F.push(['armchair_royal', -hw + .7, 1.1, R], ['armchair_royal', hw - .7, 1.1, -R], ['side_table', hw - .55, 1.95, 0], ['plant_big', -hw + .72, 2.35, .5]);
    // the housekeeper's trolley by a door: towels, bin bag, sprays
    K.at(.98, -9.0, 0, k => { const m = mat('#c9ccd0', { metalness: .7, roughness: .35 }); for (const y of [.18, .55, .92]) k.box(m, .42, .025, .8, 0, y, 0); for (const x of [-.2, .2]) for (const z of [-.38, .38]) k.box(m, .025, .95, .025, x, .02, z); for (let i = 0; i < 3; i++) { k.box(mat('#ffffff', { roughness: 1 }), .34, .09, .24, 0, .945 + i * .092, -.2); k.box(mat(L.cl[1], { roughness: 1 }), .34, .08, .24, 0, .575 + i * .082, .2); } for (let i = 0; i < 3; i++) k.cyl(mat(pick(i, '#2f7fc4', '#3aa35a', '#e8e2d2')), .035, .035, .2, -.1 + i * .1, .945, .16, 10); k.box(mat('#2f6b46', { roughness: .9 }), .38, .7, .26, 0, .1, .56); });
    return [K, F];
  }

  // ---------------------------------------------------------------- inside the lift: mirror and rail, the buttons, two doors that slide
  function lift(look) {
    const K = new Kit(), L = typeof look === 'object' ? look : HOTEL_LOOKS[look], PI = Math.PI, R = PI / 2, X = 1.15, Zd = -1.15, Zb = 1.35, h = 2.55, st = mat('#aeb2b5', { metalness: .8, roughness: .3 }), g = mat(L.gold, { metalness: .8, roughness: .25 }), pn = mat(L.wood, { roughness: .35 });
    K.floor(marble(), -X, Zd - .1, X, Zb, 1.2, 0, .15); K.wall(pn, -X, Zd, -X, Zb).wall(pn, X, Zd, X, Zb).wall(st, -X, Zd, X, Zd, [[.55, 1.75, 0, 2.15]]);
    for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) K.box(tmat(linen(L.panel2), { roughness: .8 }), .02, 1.2, .7, s * (X - .085), 1.1, Zd + .45 + i * .78); K.box(g, .05, .05, 2.1, s * (X - .15), .92, .1); K.box(g, .02, .03, 2.3, s * (X - .09), 2.36, .1); }
    K.box(mat('#e8eaec', { roughness: .3 }), X * 2, .05, Zb - Zd, 0, h, (Zb + Zd) / 2); for (const x of [-.55, .55]) for (const z of [-.6, .6]) K.cyl(glow('#fff2d4', 1.7), .1, .1, .015, x, h - .02, z, 18);
    K.box(mat('#17181a', { roughness: .3 }), .3, .8, .03, .82, .95, Zd + .09); for (let i = 0; i < 6; i++) K.add(new THREE.CylinderGeometry(.034, .034, .02, 14).rotateX(R), i === 2 ? glow('#ffb347', 2) : mat('#d9dcde', { metalness: .6, roughness: .3 }), .75 + (i % 2) * .13, 1.1 + (i >> 1) * .16, Zd + .115);
    K.mark('light_1', 0, h - .1, .2, 0, { power: 95, color: '#fff0d2' }); K.mark('spawn', 0, 0, .15, PI); K.mark('sign_lift', 0, 2.34, Zd + .1, 0, { w: .78, h: .26 });
    const root = K.done(), door = m => { const o = new THREE.Mesh(new THREE.BoxGeometry(.6, 2.15, .04), m); o.geometry.translate(0, 1.075, 0); return o; };
    for (const s of [-1, 1]) { const o = door(mat('#c3c7ca', { metalness: .85, roughness: .22 })); o.name = 'LIFTDOOR_' + (s < 0 ? 'l' : 'r'); o.position.set(s * .3, 0, Zd - .03); root.add(o); }
    const hall = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.4), new THREE.MeshStandardMaterial({ color: L.top, emissive: '#ffe2b0', emissiveIntensity: .35 })); hall.name = 'HALL'; hall.position.set(0, 1.2, Zd - .5); root.add(hall);
    const seam = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .16), new THREE.MeshBasicMaterial({ color: '#ffe9bd' })); seam.name = 'SEAM'; seam.position.set(0, 0, Zd - .12); root.add(seam);
    return root;
  }
  return { room: (kind, look, v, night) => assemble(...room(kind, look, v, night), 'hotel ' + kind), corridor: (look, night) => assemble(...corridor(look, night), 'corridor'), lift: look => ({ scene: lift(look) }),
    bits: { glass, glow, marble, carpet, hang, ac, ceil, lift } };   // (the offices in work.js use these too)
}
