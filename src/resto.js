/* ================= YOUR OWN RESTAURANT, AND WRITING ON WALLS =================
   - RESTO: the plan of the restaurant in the shape of int_est.json, so src/interior.js paints and lights it and src/home.js lets you
     order things for it, put them where you like, paint its walls and write on them. It comes empty: a big hall, kitchen, store, toilet.
   - shell(): its walls. front(): the food plaza building on the street (every owner has their own room behind that door).
   - Wall writing: your own words or a design, kept in your life record: words {house: [[floor, x, y, z, side, text, colour, letters, size, light]]}.
     A design is written "@crown". The server checks the words again (server/src/life.js).
   Built here, nothing to download. Metres. */
export const RESTO_PRICE = 500e6;
export const RESTO = {
  key: 'RESTO', floors: 1, stairs: [], lifts: {},
  rooms: [[0, 'rs', 'dining', -8.5, -1.6, 8.5, 7.5], [0, 'kt', 'kitchen', -8.5, -7.5, 1.6, -1.6], [0, 'st', 'store', 1.6, -7.5, 5.2, -1.6], [0, 'wc', 'toilet', 5.2, -7.5, 8.5, -1.6]],
  open: [[0, 'x', 7.5, -1.1, 1.1, 0, 2.6, 'main', 1, [['rs', 'S']]], [0, 'x', 7.5, -7.9, -1.7, .15, 2.9, 'glass', 1, [['rs', 'S']]], [0, 'x', 7.5, 1.7, 7.9, .15, 2.9, 'glass', 1, [['rs', 'S']]],
    [0, 'x', -1.6, -5.2, -2.2, 0, 2.6, 'arch', 0, [['rs', 'N'], ['kt', 'S']]], [0, 'x', -1.6, 6.3, 7.3, 0, 2.4, 'door', 0, [['wc', 'S'], ['rs', 'N']]], [0, 'z', 1.6, -5.2, -4.2, 0, 2.4, 'door', 0, [['st', 'W'], ['kt', 'E']]],
    [0, 'x', -7.5, -6.6, -4.2, 1.2, 2.4, 'win', 1, [['kt', 'N']]]],
};
export function restoShell(THREE, merge) {
  const g = new THREE.Group(), wm = new THREE.MeshStandardMaterial({ color: 0xefeeea }), gm = new THREE.MeshStandardMaterial({ color: 0xcfe2ea, transparent: true, opacity: .16 }), fm = new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: .5, metalness: .5 }); wm.name = 'R_Wall_x'; gm.name = 'Glass'; let n = 0; const H = 3.6;
  const bx = (m, w, h, d, x, y, z, name) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); if (name) q.name = name; g.add(q); return q; };
  const wall = (ax, c, a, b, T) => { const L = [], put = (u0, u1, y0, y1) => { if (u1 - u0 < .02 || y1 - y0 < .02) return; const w = u1 - u0, q = new THREE.BoxGeometry(ax === 'x' ? w : T, y1 - y0, ax === 'x' ? T : w); q.translate(ax === 'x' ? (u0 + u1) / 2 : c, (y0 + y1) / 2, ax === 'x' ? c : (u0 + u1) / 2); L.push(q); };
    let p = a; for (const o of RESTO.open.filter(o => o[1] === ax && Math.abs(o[2] - c) < .01 && o[3] >= a - .01 && o[4] <= b + .01).sort((p, q) => p[3] - q[3])) { const um = (o[3] + o[4]) / 2, w = o[4] - o[3], h = o[6] - o[5];
      put(p, o[3], 0, H); put(o[3], o[4], 0, o[5]); put(o[3], o[4], o[6], H); p = o[4]; if (!o[8]) continue;
      const at = (m, u, y, wu, hy, t, nm) => bx(m, ax === 'x' ? wu : t, hy, ax === 'x' ? t : wu, ax === 'x' ? u : c, y, ax === 'x' ? c : u, nm); at(gm, um, o[5] + h / 2, w, h, .03, 'PANE');
      for (const y of [o[5] + .025, o[6] - .025]) at(fm, um, y, w, .05, .09); const k = o[7] === 'main' ? 2 : Math.max(2, Math.round(w / 1.5)); for (let i = 0; i <= k; i++) at(fm, o[3] + w * i / k, o[5] + h / 2, .05, h, .09); if (o[7] === 'main') for (const s of [-1, 1]) at(fm, um + s * .12, 1.1, .03, .7, .2); }
    put(p, b, 0, H); const o = new THREE.Mesh(merge(L, false), wm); o.name = 'WALL_' + (n++); g.add(o); };
  wall('x', 7.5, -8.6, 8.6, .25); wall('x', -7.5, -8.6, 8.6, .25); wall('z', -8.5, -7.5, 7.5, .25); wall('z', 8.5, -7.5, 7.5, .25); wall('x', -1.6, -8.5, 8.5, .15); wall('z', 1.6, -7.5, -1.6, .15); wall('z', 5.2, -7.5, -1.6, .15);
  bx(new THREE.MeshStandardMaterial({ color: 0xe5dfd2, roughness: .8 }), 17.4, .02, 15.4, 0, -.03, 0);
  { const w = new THREE.MeshStandardMaterial({ color: 0xfafaf7, roughness: .2 }), c = new THREE.MeshStandardMaterial({ color: 0xd8dcdf, roughness: .15, metalness: 1 });   // the toilet has its fittings: a bowl and a basin
    bx(w, .4, .4, .5, 7.7, .2, -6.95); bx(w, .44, .42, .2, 7.7, .6, -7.25); bx(w, .43, .05, .52, 7.7, .43, -6.94); bx(w, .6, .16, .44, 5.75, .84, -7.14); bx(w, .16, .76, .16, 5.75, .38, -7.2); bx(c, .03, .2, .03, 5.75, 1.0, -7.28); bx(c, .03, .03, .16, 5.75, 1.09, -7.22); bx(new THREE.MeshStandardMaterial({ color: 0xdfe6ea, roughness: .03, metalness: 1 }), .6, .8, .02, 5.75, 1.65, -7.36); }
  const mark = (k, x, y, z, u = {}) => { const o = new THREE.Object3D(); o.name = 'MARK_' + k; o.position.set(x, y, z); o.userData = u; g.add(o); };
  mark('door', 0, 0, 6.6, { yaw: Math.PI }); for (const [k, x, z, p] of [['a', -5.2, 3, 80], ['b', 0, 3, 80], ['c', 5.2, 3, 80], ['k', -3.4, -4.5, 90], ['s', 3.4, -4.5, 45], ['w', 6.8, -4.5, 45]]) mark('light_' + k, x, 3.0, z, { color: '#ffe6c2', power: p, kind: 'AREA' });
  return { scene: g };
}
/* the food plaza on the street: 13 m wide, 7 m deep, its front to +z */
export function restoFront(THREE, merge) {
  const by = new Map(), col = {}, M = (k, o) => col[k] || (col[k] = new THREE.MeshStandardMaterial(o)), add = (m, geo, x, y, z, ry = 0, rx = 0) => { const q = (geo.index ? geo.toNonIndexed() : geo).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0)), new THREE.Vector3(1, 1, 1))); (by.get(m) || by.set(m, []).get(m)).push(q); }, box = (m, w, h, d, x, y, z, ry, rx) => add(m, new THREE.BoxGeometry(w, h, d), x, y, z, ry, rx);
  const tex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const wall = M('wall', { color: 0xe9e2d4, roughness: .9 }), dark = M('dark', { color: 0x26282c, roughness: .5, metalness: .4 }), wood = M('wood', { color: 0x8a5a34, roughness: .65 }), stone = M('stone', { color: 0xa9a49a, roughness: .9 }), green = M('green', { color: 0x0f6b3c, roughness: .6 }), leaf = M('leaf', { color: 0x3f7a35, roughness: .9 }), white = M('white', { color: 0xf5f2ea, roughness: .7 });
  box(wall, 13, 4.7, 6.6, 0, 2.35, -.2); box(dark, 13.3, .35, 7, 0, 4.75, -.2); box(stone, 13.4, .22, 8.2, 0, .08, .4); for (const x of [-6.35, -1.55, 1.55, 6.35]) box(wood, .42, 4.5, .4, x, 2.3, 3.2);
  // the glass front with the warm room behind it
  const inn = tex(1024, 256, (g, w, h) => { const G = g.createLinearGradient(0, 0, 0, h); G.addColorStop(0, '#ffe3ae'); G.addColorStop(.55, '#d99a5a'); G.addColorStop(1, '#5d3b22'); g.fillStyle = G; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { const x = 60 + i * 113; g.strokeStyle = '#3a281a'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 46); g.stroke(); g.fillStyle = '#fff6da'; g.beginPath(); g.arc(x, 58, 15, 0, 7); g.fill(); g.fillStyle = 'rgba(255,240,200,.18)'; g.beginPath(); g.arc(x, 58, 46, 0, 7); g.fill(); }
    for (let i = 0; i < 8; i++) { const x = 40 + i * 125; g.fillStyle = '#4b2d18'; g.fillRect(x, 176, 74, 8); g.fillRect(x + 33, 184, 8, 60); g.fillStyle = i % 2 ? '#1f7a4a' : '#8d2430'; g.fillRect(x - 16, 158, 12, 66); g.fillRect(x + 78, 158, 12, 66); } });
  const lit = new THREE.MeshStandardMaterial({ map: inn, emissive: 0xffffff, emissiveMap: inn, emissiveIntensity: .35, roughness: .12, metalness: .1 }); for (const x of [-3.95, 3.95]) { add(lit, new THREE.PlaneGeometry(4.4, 2.7), x, 1.75, 3.12); box(dark, 4.5, .1, .12, x, 3.12, 3.14); box(dark, 4.5, .1, .12, x, .38, 3.14); for (const u of [-1.46, 0, 1.46]) box(dark, .06, 2.7, .1, x + u, 1.75, 3.14); }
  add(lit, new THREE.PlaneGeometry(2.6, 2.7), 0, 1.55, 3.12); for (const x of [-1.28, 0, 1.28]) box(dark, .08, 2.7, .12, x, 1.55, 3.15); box(dark, 2.7, .1, .12, 0, 2.92, 3.15); for (const x of [-.14, .14]) box(M('brass', { color: 0xcaa24a, roughness: .3, metalness: 1 }), .035, .8, .05, x, 1.2, 3.26);
  for (let i = 0; i < 26; i++) box(i % 2 ? green : white, .5, .04, 1.5, -6.25 + i * .5, 3.35, 3.85, 0, .33); for (let i = 0; i < 26; i++) box(i % 2 ? green : white, .5, .22, .03, -6.25 + i * .5, 3.0, 4.55);   // the striped shade
  for (const x of [-5.9, 5.9]) { box(wood, .8, .6, .8, x, .45, 4.0); for (let i = 0; i < 9; i++) add(leaf, new THREE.SphereGeometry(.24, 6, 5), x + Math.cos(i * 2.4) * .22, .95 + (i % 3) * .2, 4.0 + Math.sin(i * 2.4) * .22); }
  const sign = tex(1024, 160, (g, w, h) => { g.fillStyle = '#0f3d26'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f2b705'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#fff6dc'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 84px "Barlow Semi Condensed", system-ui, sans-serif'; g.fillText('EKO FOOD PLAZA', w / 2, 66); g.fillStyle = '#f2b705'; g.font = '600 32px "Barlow Semi Condensed", system-ui, sans-serif'; g.fillText('OWN YOUR RESTAURANT HERE', w / 2, 128); });
  add(new THREE.MeshStandardMaterial({ map: sign, emissive: 0xffffff, emissiveMap: sign, emissiveIntensity: .45, roughness: .5 }), new THREE.PlaneGeometry(7.6, 1.18), 0, 4.0, 3.44); box(dark, 7.8, 1.3, .14, 0, 4.0, 3.35);
  const g = new THREE.Group(); for (const [m, L] of by) { const q = new THREE.Mesh(merge(L, false), m); q.castShadow = q.receiveShadow = true; q.layers.set(1); g.add(q); } return g;
}

/* ---------------------------------------------------------------- the writing */
export const WLET = [['Bold', '800 100px "Barlow Semi Condensed",Impact,sans-serif'], ['Classic', '700 96px Georgia,"Times New Roman",serif'], ['Hand', 'italic 700 96px "Segoe Script","Brush Script MT","Dancing Script",cursive'], ['Blocks', '900 92px Bungee,"Arial Black",Impact,sans-serif']];
export const WSIZE = [['Small', .22], ['Medium', .42], ['Big', .75], ['Very big', 1.2]];
export const WMAX = 24, WLEN = 40;
const poly = (g, P) => { g.beginPath(); P.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.fill(); };
// each design in a 200 x 200 square, in the colour picked (c)
export const DESIGNS = {
  crown: (g, c) => { poly(g, [[20, 60], [60, 105], [100, 35], [140, 105], [180, 60], [165, 150], [35, 150]]); g.fillRect(35, 158, 130, 16); for (const [x, y] of [[20, 50], [100, 25], [180, 50]]) { g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); } },
  star: g => poly(g, [...Array(10)].map((_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 36 : 90; return [100 + Math.cos(a) * r, 104 + Math.sin(a) * r]; })),
  heart: g => { g.beginPath(); g.moveTo(100, 176); g.bezierCurveTo(-10, 100, 20, 18, 74, 28); g.quadraticCurveTo(94, 34, 100, 56); g.quadraticCurveTo(106, 34, 126, 28); g.bezierCurveTo(180, 18, 210, 100, 100, 176); g.fill(); },
  flag: g => { g.fillStyle = '#0b7a3e'; g.fillRect(12, 45, 59, 112); g.fillRect(129, 45, 59, 112); g.fillStyle = '#fbfbf7'; g.fillRect(71, 45, 58, 112); },
  palm: g => { g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(92, 186); g.quadraticCurveTo(112, 130, 104, 78); g.stroke(); g.lineWidth = 9; for (const [x, y, q, r] of [[20, 92, 50, 40], [38, 46, 70, 30], [100, 20, 96, 40], [164, 44, 134, 28], [184, 92, 154, 40], [60, 122, 70, 74], [146, 122, 136, 74]]) { g.beginPath(); g.moveTo(104, 78); g.quadraticCurveTo(q, r, x, y); g.stroke(); } },
  plate: g => { g.lineWidth = 9; g.beginPath(); g.arc(100, 100, 52, 0, 7); g.stroke(); g.beginPath(); g.arc(100, 100, 33, 0, 7); g.fill(); g.lineWidth = 10; g.lineCap = 'round'; for (const x of [20, 180]) { g.beginPath(); g.moveTo(x, 72); g.lineTo(x, 170); g.stroke(); } for (const x of [8, 20, 32]) { g.fillRect(x - 3, 28, 6, 42); } g.fillRect(6, 64, 28, 10); poly(g, [[174, 28], [192, 50], [192, 104], [174, 104]]); },
  sun: g => { g.beginPath(); g.arc(100, 100, 40, 0, 7); g.fill(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, p = (r, o) => [100 + Math.cos(a + o) * r, 100 + Math.sin(a + o) * r]; poly(g, [p(50, -.16), p(50, .16), p(i % 2 ? 76 : 92, 0)]); } },
  flower: (g, c) => { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.beginPath(); g.ellipse(100 + Math.cos(a) * 46, 100 + Math.sin(a) * 46, 38, 23, a, 0, 7); g.fill(); } g.fillStyle = c === 'f2cf63' ? '#7a3b1c' : '#f2cf63'; g.beginPath(); g.arc(100, 100, 21, 0, 7); g.fill(); },
};
// the words that may not go on a wall (the server has the same rule and the last word): spaces, dots and numbers used as letters are seen through
const BAD = ['fuck', 'nigger', 'nigga', 'cunt', 'ashawo', 'olosho', 'pussy', 'whore', 'bitch', 'faggot', 'rapist', 'oloshi'], WHOLE = ['shit', 'dick', 'rape', 'sex', 'cock', 'penis', 'slut', 'hitler', 'nazi', 'isis', 'porn'];
export function badWall(s) {
  const l = String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[0134578@$!|]/g, c => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's', '!': 'i', '|': 'i' })[c]);
  // (pieces of a word spelled out with spaces or dots are put together first; "Nigeria", "rabbit chops" and "who remembers" stay fine)
  const T = []; let last = 0; for (const x of l.split(/[^a-z]+/)) { if (!x) continue; if (T.length && (x.length === 1 || last === 1 || (x.length < 3 && last < 3))) T[T.length - 1] += x; else T.push(x); last = x.length; }
  const hit = x => BAD.some(b => x.includes(b) || x.replace(/(.)\1{2,}/g, '$1$1').includes(b) || (!/(.)\1/.test(b) && x.replace(/(.)\1+/g, '$1').includes(b))) || WHOLE.some(b => x === b || x === b + 's' || x.replace(/(.)\1+/g, '$1') === b);
  return T.some(hit) || l.split(/[^a-z]+/).some(hit) || /https?:|www\.|\.(com|net|org|ng|io|xyz|me)\b/i.test(s);
}
export const cleanWall = s => String(s || '').replace(/[^\p{L}\p{N} .,!?&'"₦%+:;()\/#*-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, WLEN);
export function wordTex(THREE, text, colour, font, glow) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), D = /^@([a-z]+)$/.exec(text), d = D && DESIGNS[D[1]]; let w = 256, h = 256;
  if (!d) { g.font = (WLET[font] || WLET[0])[1]; const m = g.measureText(text); w = Math.min(2048, Math.ceil(m.width) + 50); h = 160; }
  c.width = w; c.height = h; const ink = () => { g.fillStyle = g.strokeStyle = '#' + colour; }; ink(); if (glow) { g.shadowColor = '#' + colour; g.shadowBlur = 18; }
  if (d) { g.translate(28, 28); d(g, colour); } else { g.font = (WLET[font] || WLET[0])[1]; g.textAlign = 'center'; g.textBaseline = 'middle'; const k = Math.min(1, (w - 40) / Math.max(1, g.measureText(text).width)); g.translate(w / 2, h / 2 + 4); g.scale(k, 1); g.fillText(text, 0, 0); if (glow) { g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,255,.55)'; g.fillText(text, 0, 0); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { t, k: w / h };
}
