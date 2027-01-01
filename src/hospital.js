/* ================= THE HOSPITALS, INSIDE AND AT THE DOOR =================
   One floor, built here with the same kit as the hotel rooms (hotel.js, lets.js): the reception hall with its ENTRANCE and EXIT,
   the pharmacy, the head doctor's office, a corridor, and along it the male ward, the female ward, the doctor's office, the
   laboratory and the surgery room. Every sign, poster and screen is one picture (one draw for all of them), so they stay sharp
   and cost a phone almost nothing. The front door is on the +z side. Metres.
   front() is the set that stands outside: the name board, ENTRANCE, EXIT, EMERGENCY and the tall sign by the road. */
export const HOSPITALS = [
  { name: 'LUTH Hospital', short: 'LUTH', where: 'Idi-Araba', main: '#0f6b4f', low: '#bcd9cf', floor: '#c9d0cd' },
  { name: 'LASUTH Hospital', short: 'LASUTH', where: 'Ikeja', main: '#1d4f91', low: '#bccfe2', floor: '#c8ced4' },
];
// the beds with a patient in them (m = male ward, f = female ward); a weak phone has the first four only
export const BEDS = ['m2', 'm3', 'f2', 'f3', 'm6', 'm5', 'f6', 'f5'];
// where the tall sign stands (from the building's middle, its front to +z); it is solid
export const tallAt = o => ({ x: -((o.kind === 'hospital' ? 14 : 9) * o.sx / 2 + 1.3), z: (o.kind === 'hospital' ? 15.3 * o.sz : 5.6 * o.sz + .2) + .6, hx: .75, hz: .25, h: 2.9 });
const C = { male: '#1f5fa8', female: '#a8326e', lab: '#8a5a10', doctor: '#33527a', surgery: '#0c6b5d', pharm: '#1c7a3c', out: '#b3261e', in: '#14743a', dark: '#22303a', pale: '#f2f5f3' };
const X0 = -10.2, X1 = 10.2, Z0 = -11, Z1 = 11, CL = .4, CR = 3.2, HZ = 4.5;   // the walls; CL, CR: the corridor; HZ: where the hall ends

export function createHospital(P) {
  const { THREE, Kit, S, T, frame, mat, tmat, tex, tiles, noise, wallPaint, shade } = P, PI = Math.PI, R = PI / 2;
  const day = new THREE.MeshStandardMaterial({ color: '#dcecf4', emissive: '#cfe6f2', emissiveIntensity: .8, roughness: .5 });   // the sky in the windows
  const night = on => { day.emissiveIntensity = on ? .06 : .8; day.color.set(on ? '#26344a' : '#dcecf4'); };

  // ---------------------------------------------------------------- the one picture with every sign
  const FONT = 'Arial, Helvetica, sans-serif';
  function words(g, w, h, t, fg, left = 0) {   // as big as fits, one to five lines
    const L = String(t).split('\n'); let s = Math.min(h * .86 / L.length / 1.12, h * .7); g.textBaseline = 'middle'; g.fillStyle = fg; g.font = `bold ${s}px ${FONT}`;
    const mx = Math.max(...L.map(q => g.measureText(q).width)), room = w * .93 - left; if (mx > room) { s *= room / mx; g.font = `bold ${s}px ${FONT}`; }
    g.textAlign = 'center'; L.forEach((q, i) => g.fillText(q, left + (w - left) / 2, h / 2 + (i - (L.length - 1) / 2) * s * 1.14 + s * .04)); }
  const cross = (g, x, y, s, c) => { g.fillStyle = c; g.fillRect(x - s * .16, y - s / 2, s * .32, s); g.fillRect(x - s / 2, y - s * .16, s, s * .32); };
  const board = (t, bg, fg = '#ffffff', o = {}) => (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.globalAlpha = .55; g.lineWidth = Math.max(1, h * .025); g.strokeRect(h * .05, h * .05, w - h * .1, h * .9); g.globalAlpha = 1; if (o.x) cross(g, h * .52, h / 2, h * .56, o.x); words(g, w, h, t, fg, o.x ? h * .86 : 0); };
  // rows of a board: [text, colour, arrow]
  const rows = (head, bg, L) => (g, w, h) => { g.fillStyle = '#f6f8f6'; g.fillRect(0, 0, w, h); const q = h / (L.length + 1.25); g.fillStyle = bg; g.fillRect(0, 0, w, q * 1.2); g.save(); g.beginPath(); g.rect(0, 0, w, q * 1.2); g.clip(); words(g, w, q * 1.2, head, '#ffffff'); g.restore();
    L.forEach(([t, c, a], i) => { const y = q * (1.25 + i); g.fillStyle = c; g.fillRect(w * .03, y + q * .1, w * .94, q * .8); g.fillStyle = '#ffffff'; g.textBaseline = 'middle'; g.textAlign = 'left'; let s = q * .5; g.font = `bold ${s}px ${FONT}`; const m = g.measureText(t).width; if (m > w * .68) { s *= w * .68 / m; g.font = `bold ${s}px ${FONT}`; } g.fillText(t, w * .08, y + q * .53); arrow(g, w * .87, y + q * .5, q * .44, a); }); };
  function arrow(g, x, y, s, a) { if (!a) return; g.save(); g.translate(x, y); g.rotate({ r: 0, d: R, l: PI, u: -R }[a]); g.fillStyle = '#ffffff'; g.fillRect(-s * .5, -s * .13, s * .6, s * .26); g.beginPath(); g.moveTo(s * .5, 0); g.lineTo(s * .02, -s * .38); g.lineTo(s * .02, s * .38); g.fill(); g.restore(); }
  const shelf = (g, w, h, r) => { g.fillStyle = '#dfe5e4'; g.fillRect(0, 0, w, h); const K = ['#ffffff', '#2f7fb5', '#d6573f', '#e6b93c', '#3d9a6a', '#8f6bb0', '#f0f0ea', '#4a5f78']; for (let j = 0; j < 5; j++) { const y1 = (j + 1) * h / 5 - 4; let x = 4; while (x < w - 10) { const a = 9 + r() * 20, b = h / 5 * (.35 + r() * .42), c = K[r() * K.length | 0]; g.fillStyle = c; g.fillRect(x, y1 - b, Math.min(a, w - 6 - x), b); g.fillStyle = 'rgba(20,30,40,.35)'; g.fillRect(x + 2, y1 - b * .6, a * .6, 2); g.fillRect(x + a, y1 - b, 1, b); x += a + 2; } g.fillStyle = '#9aa7a6'; g.fillRect(0, y1, w, 4); } };
  const heart = (g, w, h) => { g.fillStyle = '#0d1a1c'; g.fillRect(0, 0, w, h); [['#57d98a', .28], ['#58b7e0', .56], ['#e6c34f', .82]].forEach(([c, y], n) => { g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= w * .68; x++) { const p = (x % (w * .17)) / (w * .17), k = n ? Math.sin(p * 6.28) * .05 : p > .4 && p < .46 ? -.17 : p >= .46 && p < .52 ? .07 : 0; g.lineTo(x + 4, h * (y + k)); } g.stroke(); g.fillStyle = c; g.font = `bold ${h * .2}px ${FONT}`; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(['72', '98', '16'][n], w * .96, h * y); }); };
  const xray = (g, w, h) => { g.fillStyle = '#10212b'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a9c9d6'; g.lineCap = 'round'; g.lineWidth = w * .07; g.globalAlpha = .8; g.beginPath(); g.moveTo(w / 2, h * .1); g.lineTo(w / 2, h * .9); g.stroke(); g.lineWidth = w * .03; for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2, h * (.2 + i * .1)); g.quadraticCurveTo(w / 2 + s * w * .36, h * (.18 + i * .1), w / 2 + s * w * (.3 + i * .015), h * (.3 + i * .1)); g.stroke(); } g.globalAlpha = 1; };
  const poster = (t, c, icon) => (g, w, h) => { g.fillStyle = '#fbfbf7'; g.fillRect(0, 0, w, h); g.fillStyle = c; g.fillRect(0, 0, w, h * .1); g.fillRect(0, h * .9, w, h * .1); g.save(); g.translate(0, h * .58); words(g, w, h * .3, t, '#22303a'); g.restore(); icon(g, w / 2, h * .36, w * .44, c); };
  const hands = (g, x, y, s, c) => { g.fillStyle = '#8a5a3c'; for (const q of [-1, 1]) { g.beginPath(); g.ellipse(x + q * s * .2, y + s * .18, s * .17, s * .3, q * .35, 0, 7); g.fill(); } g.fillStyle = '#4aa3d1'; for (const [a, b] of [[0, -.42], [-.26, -.2], [.26, -.2]]) { g.beginPath(); g.arc(x + a * s, y + b * s, s * .09, 0, 7); g.fill(); } void c; };
  const quiet = (g, x, y, s, c) => { g.strokeStyle = c; g.lineWidth = s * .09; g.beginPath(); g.arc(x, y, s * .46, 0, 7); g.stroke(); g.fillStyle = c; g.fillRect(x - s * .05, y - s * .28, s * .1, s * .5); g.beginPath(); g.ellipse(x, y + s * .1, s * .2, s * .07, 0, 0, 7); g.fill(); };
  const eyes = (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#16202a'; g.textAlign = 'center'; g.textBaseline = 'middle'; ['E', 'F P', 'T O Z', 'L P E D', 'P E C F D'].forEach((t, i) => { g.font = `bold ${h * (.2 - i * .034)}px ${FONT}`; g.fillText(t, w / 2, h * (.15 + i * .19 - i * i * .007)); }); };
  const clock = (g, w, h) => { g.fillStyle = '#f7f8f6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#22303a'; g.lineWidth = w * .05; g.beginPath(); g.arc(w / 2, h / 2, w * .45, 0, 7); g.stroke(); for (let i = 0; i < 12; i++) { const a = i / 6 * PI; g.beginPath(); g.moveTo(w / 2 + Math.sin(a) * w * .35, h / 2 + Math.cos(a) * w * .35); g.lineTo(w / 2 + Math.sin(a) * w * .41, h / 2 + Math.cos(a) * w * .41); g.stroke(); } g.beginPath(); g.moveTo(w * .5, h * .25); g.lineTo(w / 2, h / 2); g.lineTo(w * .68, h * .58); g.stroke(); };

  // D: {name: [width, height in metres, drawing, sharpness]} -> one picture and the place of each in it
  const SHEETS = new Map();
  function sheet(key, D, W = 1024, H = 1024) {
    if (SHEETS.has(key)) return SHEETS.get(key); const L = Object.entries(D).map(([k, [w, h, draw, q = 1]]) => ({ k, w, h, draw, pw: Math.round(w * 210 * q), ph: Math.round(h * 210 * q) })).sort((a, b) => b.ph - a.ph || b.pw - a.pw), at = {}, rowsOf = []; let y = 0;
    for (const e of L) { let r = rowsOf.find(r => r.h >= e.ph && r.x + e.pw <= W); if (!r) { r = { x: 0, y, h: e.ph }; y += e.ph + 2; rowsOf.push(r); } e.x = r.x; e.y = r.y; r.x += e.pw + 2; } if (y > H) console.warn('hospital signs: the picture is full', key, y);
    const t = tex('hsp_' + key + '_'.repeat(3), W, H, (g, w, h, r) => { g.fillStyle = '#cfd6d3'; g.fillRect(0, 0, w, h); for (const e of L) { g.save(); g.translate(e.x, e.y); g.beginPath(); g.rect(0, 0, e.pw, e.ph); g.clip(); e.draw(g, e.pw, e.ph, r); g.restore(); } });
    for (const e of L) at[e.k] = { w: e.w, h: e.h, u0: (e.x + .5) / W, u1: (e.x + e.pw - .5) / W, v1: 1 - (e.y + .5) / H, v0: 1 - (e.y + e.ph - .5) / H };
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: .85, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .38 }), o = { at, m, used: y }; SHEETS.set(key, o); return o; }
  // put a sign down: y = its middle; it faces +z, turned by ry
  const sign = (K, A, k, x, y, z, ry = 0, f = 1) => { const e = A.at[k], g = new THREE.PlaneGeometry(e.w * f, e.h * f), U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) ? e.u1 : e.u0, U.getY(i) ? e.v1 : e.v0); K.add(g, A.m, x, y, z, ry); };
  // a sign on a thin board that is read from both sides, hung from the ceiling across the corridor
  const hung = (K, A, k, x, y, z) => { const e = A.at[k]; K.box(mat('#8b9793'), e.w + .04, e.h + .04, .04, x, y - e.h / 2 - .02, z); for (const s of [-1, 1]) { K.box(mat('#8b9793'), .02, 2.9 - y - e.h / 2, .02, x + s * e.w * .4, y + e.h / 2, z); sign(K, A, k, x, y, z + s * .026, s > 0 ? 0 : PI); } };

  const signs = i => { const H = HOSPITALS[i], m = H.main; return sheet('in' + i, {
    name: [3.3, .5, board(H.name.toUpperCase(), m, '#ffffff', { x: '#ffffff' })], recep: [2.5, .36, board('RECEPTION', '#ffffff', m)], ways: [2.7, .44, board('WARDS · DOCTOR · LABORATORY · SURGERY', C.dark)],
    in: [1.5, .32, board('ENTRANCE', C.in)], out: [1.5, .32, board('EXIT', C.out)], outc: [1.1, .28, board('EXIT', C.out)],
    male: [1.3, .32, board('MALE WARD', C.male)], female: [1.3, .32, board('FEMALE WARD', C.female)], lab: [1.3, .32, board('LABORATORY', C.lab)], doctor: [1.3, .32, board('DOCTOR', C.doctor)], surgery: [1.3, .32, board('SURGERY', C.surgery)],
    pharm: [1.7, .34, board('PHARMACY', C.pharm, '#ffffff', { x: '#ffffff' })], head: [1.5, .32, board('HEAD DOCTOR', m)], dir: [1.15, 1.2, rows('WHERE TO GO', m, [['Male ward', C.male, 'u'], ['Female ward', C.female, 'u'], ['Doctor', C.doctor, 'u'], ['Laboratory', C.lab, 'u'], ['Surgery', C.surgery, 'u'], ['Pharmacy', C.pharm, 'r'], ['Exit', C.out, 'd']]), 1.25],
    wait: [1.1, .26, board('WAITING AREA', C.dark)], staffo: [1.0, .24, board('STAFF ONLY', C.out)], scrub: [.8, .24, board('WASH YOUR HANDS', C.male), 1.1],
    take: [.9, .24, board('TAKE MEDICINE HERE', '#ffffff', C.pharm), 1.1], sample: [.8, .2, board('BLOOD TESTS', '#ffffff', C.lab), 1.1],
    wash: [.5, .68, poster('WASH YOUR\nHANDS', C.male, hands), 1.1], hush: [.5, .68, poster('QUIET\nPLEASE', C.surgery, quiet), 1.1], eye: [.42, .6, eyes], clock: [.36, .36, clock], heart: [.5, .36, heart, 1.1], xray: [.46, .6, xray], shelf: [1.5, 1.1, shelf, .8],
    ...Object.fromEntries(['m', 'f'].flatMap(w => [1, 2, 3, 4, 5, 6, 7, 8].map(n => [w + n, [.3, .2, board(w.toUpperCase() + n, w === 'm' ? C.male : C.female), 1]]))),
  }); };

  // ---------------------------------------------------------------- the things of a hospital. Each is made round its own middle, its front to +z
  const white = mat('#eef1ef', { roughness: .6 }), steel = mat('#b4bcbf', { metalness: .45, roughness: .5 }), dark = mat('#2a3238', { roughness: .6 }), sheetM = mat('#e9f0f2', { roughness: .95 }), wood = mat('#9a7450', { roughness: .7 }), top = mat('#dfe4e2', { roughness: .45 }), blue = mat('#3f7397', { roughness: .8 }), green = mat('#4f8f7c', { roughness: .9 }), glass = mat('#b9d5da', { transparent: true, opacity: .3, roughness: .2, depthWrite: false }), lamp = mat('#ffffff', { emissive: '#f4fbff', emissiveIntensity: .95 });
  // a ward bed, the head to -z: the blanket lies over the patient's legs when somebody is in it
  const bed = (k, full, col) => { for (const x of [-.42, .42]) for (const z of [-.88, .88]) k.box(steel, .04, .46, .04, x, 0, z); k.box(steel, .92, .06, 2.0, 0, .42, 0); k.box(sheetM, .88, .13, 1.94, 0, .48, 0); k.box(white, .6, .1, .34, 0, .6, -.74); k.box(white, .92, .5, .05, 0, .46, -1.02); k.box(white, .92, .3, .05, 0, .46, 1.02); k.box(col, .94, full ? .25 : .035, full ? 1.16 : 1.0, 0, .6, full ? .41 : .46); if (full) k.box(sheetM, .945, .02, .14, 0, .842, -.1); for (const s of [-1, 1]) k.box(steel, .025, .14, .7, s * .47, .6, -.25); k.box(mat('#c98f3d'), .24, .3, .015, 0, .5, 1.055); };
  const locker = k => { k.box(white, .42, .68, .4, 0, 0, 0); k.box(blue, .36, .2, .01, 0, .42, .205); k.box(blue, .36, .28, .01, 0, .08, .205); k.cyl(glass, .03, .03, .12, .08, .68, 0, 8); };
  const drip = k => { k.cyl(steel, .012, .012, 1.75, 0, 0, 0, 6); k.box(steel, .34, .03, .04, 0, .02, 0); k.box(steel, .04, .03, .34, 0, .02, 0); k.box(steel, .24, .02, .02, 0, 1.74, 0); k.box(mat('#d7ecef', { transparent: true, opacity: .75, roughness: .3 }), .1, .2, .04, .09, 1.5, 0); k.cyl(sheetM, .004, .004, .7, .09, .8, 0, 4); };
  const chair = (k, c = blue) => { for (const x of [-.19, .19]) for (const z of [-.18, .18]) k.box(steel, .03, .42, .03, x, 0, z); k.box(c, .44, .05, .44, 0, .42, 0); k.box(c, .44, .4, .04, 0, .52, -.2); };
  const bench = (k, n) => { const w = n * .56; for (const s of [-1, 1]) k.box(steel, .05, .4, .42, s * (w / 2 - .15), 0, 0); k.box(steel, w, .04, .05, 0, .36, 0); for (let i = 0; i < n; i++) { const x = -w / 2 + .28 + i * .56; k.box(blue, .5, .04, .44, x, .4, 0); k.box(blue, .5, .42, .04, x, .5, -.21); } };
  const desk = (k, w = 1.5) => { k.box(top, w, .05, .72, 0, .72, 0); for (const s of [-1, 1]) k.box(wood, .05, .72, .66, s * (w / 2 - .05), 0, 0); k.box(wood, w - .1, .45, .03, 0, .25, .3); };
  const pc = k => { k.box(dark, .46, .3, .03, 0, .88, 0); k.box(mat('#9cc7dd', { emissive: '#6fa9c4', emissiveIntensity: .5 }), .42, .26, .005, 0, .9, -.018); k.box(dark, .05, .12, .05, 0, .77, .02); k.box(dark, .2, .015, .14, 0, .77, .02); k.box(dark, .4, .02, .13, 0, .77, -.22); };   // the screen looks to -z: the one behind the desk reads it
  const sink = k => { k.box(white, .56, .8, .42, 0, 0, .21); k.box(steel, .44, .02, .3, 0, .8, .22); k.box(steel, .03, .22, .03, 0, .8, .06); k.box(steel, .03, .03, .16, 0, 1.0, .12); k.box(blue, .09, .2, .08, .4, 1.15, .05); };
  const trolley = k => { for (const x of [-.3, .3]) for (const z of [-.2, .2]) k.box(steel, .025, .86, .025, x, 0, z); for (const y of [.25, .84]) k.box(steel, .64, .025, .44, 0, y, 0); k.box(green, .58, .012, .38, 0, .866, 0); for (let i = 0; i < 6; i++) k.box(steel, .012, .012, .2, -.22 + i * .07, .88, .02); k.box(white, .14, .07, .1, .22, .878, -.08); k.cyl(steel, .07, .05, .05, .22, .878, .1, 12); };
  const plant = k => { k.cyl(mat('#8c5a3c'), .17, .13, .34, 0, 0, 0, 12); for (let i = 0; i < 9; i++) { const a = i * 2.4, g = new THREE.PlaneGeometry(.13, .8); g.translate(0, .4, 0); g.rotateX(.3 + (i % 3) * .2); g.rotateY(a); k.add(g, mat('#3f7a4d', { side: THREE.DoubleSide, roughness: .9 }), 0, .3, 0); } };
  const cabinet = (k, w = 1.1) => { k.box(white, w, 1.85, .4, 0, 0, 0); k.box(dark, .01, 1.7, .005, 0, .08, .203); for (const s of [-1, 1]) k.box(steel, .02, .2, .02, s * .06, .95, .21); };
  const scope = k => { k.box(dark, .18, .03, .24, 0, .9, 0); k.box(dark, .05, .3, .06, 0, .9, -.08); k.box(steel, .13, .02, .13, 0, 1.01, .02); k.cyl(steel, .025, .03, .16, 0, 1.06, .02, 10); k.cyl(dark, .03, .025, .1, 0, 1.2, .02, 10); };
  const tubes = k => { k.box(wood, .3, .03, .09, 0, .9, 0); k.box(wood, .3, .02, .09, 0, .98, 0); ['#b23a3a', '#d5a63c', '#b23a3a', '#5a86b0', '#b23a3a'].forEach((c, i) => k.cyl(mat(c, { roughness: .4 }), .013, .013, .13, -.12 + i * .06, .915, 0, 8)); };
  const counter = (k, w) => { k.box(white, w, .86, .58, 0, 0, 0); k.box(top, w + .04, .04, .64, 0, .86, 0); const n = Math.round(w / .6); for (let i = 1; i < n; i++) k.box(dark, .008, .76, .005, -w / 2 + w * i / n, .06, .292); };
  const couch = k => { for (const x of [-.28, .28]) for (const z of [-.8, .8]) k.box(steel, .04, .6, .04, x, 0, z); k.box(blue, .66, .1, 1.84, 0, .6, 0); k.box(sheetM, .5, .012, 1.8, 0, .7, 0); k.box(blue, .56, .09, .36, 0, .7, -.7); };
  // the surgery: the table with a covered patient, the big lamp, the machine that helps to breathe
  const table = k => { k.box(steel, .34, .1, .7, 0, 0, 0); k.box(steel, .22, .66, .3, 0, .1, 0); k.box(dark, .6, .09, 2.0, 0, .76, 0); k.box(green, .78, .26, 1.3, 0, .83, .32); k.box(green, .8, .5, .02, 0, .56, .97); for (const s of [-1, 1]) k.box(green, .02, .5, 1.28, s * .39, .58, .32); k.box(sheetM, .3, .012, .26, 0, 1.085, .1); };
  const bigLamp = k => { k.cyl(steel, .03, .03, .5, 0, 2.4, 0, 8); k.box(steel, .9, .04, .05, .2, 2.38, 0); for (const [x, z] of [[-.2, 0], [.62, .05]]) { k.cyl(white, .3, .34, .1, x, 2.22, z, 20); k.cyl(lamp, .25, .25, .012, x, 2.208, z, 20); } };
  const breath = (k, A) => { k.box(white, .5, 1.0, .46, 0, .06, 0); k.box(blue, .46, .18, .01, 0, .2, .235); k.box(blue, .46, .18, .01, 0, .44, .235); k.box(dark, .54, .4, .07, 0, 1.18, 0); sign(k, A, 'heart', 0, 1.38, .04); k.box(steel, .05, .14, .05, 0, 1.05, 0); k.cyl(mat('#3b6ea0'), .07, .07, .7, .34, .05, -.05, 12); k.cyl(mat('#d9dedd'), .07, .07, .7, .34, .05, .13, 12); };
  const stretcher = k => { for (const x of [-.26, .26]) for (const z of [-.75, .75]) k.cyl(dark, .05, .05, .05, x, 0, z, 10); for (const z of [-.7, .7]) for (const x of [-.26, .26]) k.box(steel, .03, .62, .03, x, .05, z); k.box(steel, .6, .04, 1.85, 0, .66, 0); k.box(sheetM, .56, .09, 1.8, 0, .7, 0); k.box(white, .44, .08, .3, 0, .79, -.7); for (const s of [-1, 1]) k.box(steel, .02, .02, 1.3, s * .31, .95, 0); };

  // a window in a wall: the sky behind it, a white frame
  const win = (K, x, z, w, along) => K.at(x, z, along === 'x' ? 0 : R, k => { k.box(day, w, 1.1, .02, 0, 1.15, 0); for (const s of [-1, 0, 1]) k.box(white, .05, 1.1, T + .03, s * (w / 2 - .02), 1.15, 0); for (const y of [1.11, 2.22]) k.box(white, w + .08, .05, T + .1, 0, y, 0); });
  const glassDoor = (K, x, w) => { K.at(x, Z1, 0, k => { for (const s of [-1, 1]) { k.box(glass, w / 2 - .04, 2.02, .02, s * w / 4, .05, 0); k.box(steel, .05, 2.1, .06, s * (w / 2 - .03), 0, 0); k.box(steel, .035, 2.1, .05, s * .02, 0, 0); k.box(steel, .03, .4, .1, s * .1, .9, 0); } k.box(steel, w, .06, .06, 0, 2.06, 0); k.box(steel, w, .05, .05, 0, 0, 0); }); };

  // ---------------------------------------------------------------- the floor
  function build(i = 0, beds = BEDS) {
    const K = new Kit(), A = signs(i), L = HOSPITALS[i], W = tmat(wallPaint('#f1f3ef', L.low, .1), { roughness: .85 }), s = (k, x, y, z, ry, f) => sign(K, A, k, x, y, z, ry, f), t2 = T / 2 + .012;
    const fl = tex('hspfloor' + L.floor, 256, 256, (g, w, h, r) => { tiles(g, w, h, r, 2, L.floor, shade(L.floor, .86), 6); noise(g, w, h, r, 260, .05); }), soft = tex('hspward' + L.low, 128, 128, (g, w, h, r) => { g.fillStyle = shade(L.floor, .97); g.fillRect(0, 0, w, h); for (let n = 0; n < 500; n++) { g.fillStyle = r() < .5 ? 'rgba(70,95,100,.16)' : 'rgba(255,255,255,.3)'; g.fillRect(r() * w, r() * h, 2, 2); } });
    K.floor(fl, X0, HZ, X1, Z1, 1.3, 0, .6).floor(fl, CL, Z0, CR, HZ, 1.3, 0, .6).floor(soft, X0, Z0, CL, HZ, 1.2, 0, .85).floor(soft, CR, Z0, X1, HZ, 1.2, 0, .85);

    // walls. openings: [from, to, foot, head], measured from the start of the wall
    const IN = -3.2, OUT = 3.6, dw = 1.9, wi = (c, w, o) => [c - w / 2 - o, c + w / 2 - o, 1.15, 2.25], dr = (c, w, o, h = 2.1) => [c - w / 2 - o, c + w / 2 - o, 0, h];
    const Wf = [-8.2, .2, 8.3], Ws = [-8.9, -5.3, -1.2, 2.5, 7.8], D = { male: .65, female: -7.1, doctor: 2.3, lab: -2.4, surgery: -7.2 }, HO = 9.4, PH = 9.6;
    K.wall(W, X0, Z1, X1, Z1, [dr(IN, dw, X0), dr(OUT, dw, X0), ...Wf.map(c => wi(c, 1.5, X0))]).wall(W, X0, Z0, X1, Z0, [-7.4, -3, 1.8, 6.7].map(c => wi(c, 1.6, X0))).wall(W, X0, Z0, X0, Z1, Ws.map(c => wi(c, 1.5, Z0))).wall(W, X1, Z0, X1, Z1, [-2.5, 2.3, 7.8].map(c => wi(c, 1.5, Z0)));
    K.wall(W, X0, HZ, X1, HZ, [[CL - X0, CR - X0, 0, 2.3]]).wall(W, CL, Z0, CL, HZ, [dr(D.male, 1.5, Z0), dr(D.female, 1.5, Z0)]).wall(W, CR, Z0, CR, HZ, [dr(D.doctor, 1.1, Z0), dr(D.lab, 1.1, Z0), dr(D.surgery, 1.6, Z0)]);
    K.wall(W, X0, -3.2, CL, -3.2).wall(W, CR, 0, X1, 0).wall(W, CR, -4.9, X1, -4.9).wall(W, -6.2, HZ, -6.2, Z1, [dr(HO, 1.0, HZ)]).wall(W, 6.4, HZ, 6.4, Z1, [[1.3, 4.1, 1.05, 2.15], dr(PH, .9, HZ)]);
    for (const c of Wf) win(K, c, Z1, 1.5, 'x'); for (const c of [-7.4, -3, 1.8, 6.7]) win(K, c, Z0, 1.6, 'x'); for (const c of Ws) win(K, X0, c, 1.5, 'z'); for (const c of [-2.5, 2.3, 7.8]) win(K, X1, c, 1.5, 'z');
    const fr = '#7f8f92'; for (const [x, z, w] of [[CL, D.male, 1.5], [CL, D.female, 1.5], [CR, D.doctor, 1.1], [CR, D.lab, 1.1], [CR, D.surgery, 1.6], [-6.2, HO, 1.0], [6.4, PH, .9]]) frame(K, x, z, w, 'z', null, fr);
    glassDoor(K, IN, dw); glassDoor(K, OUT, dw);
    // a rail along the corridor walls (broken at the doors), and soft light from flat lamps in the ceiling
    for (const [x, q, g] of [[CL + .11, 1, [D.male, D.female]], [CR - .11, -1, [D.doctor, D.lab, D.surgery]]]) { let a = Z0 + .1; for (const c of [...g].sort((m, n) => m - n).concat(HZ + .8)) { const b = c - .9; if (b - a > .3) K.box(green, .05, .09, b - a, x, .88, (a + b) / 2); a = c + .9; } void q; }
    for (const [x, z] of [[-4, 8], [-.6, 8], [2.8, 8], [-8.2, 7.8], [8.3, 7.8], [1.8, 2.6], [1.8, -1.2], [1.8, -5], [1.8, -8.8], [-7.6, .7], [-2.6, .7], [-7.6, -7.1], [-2.6, -7.1], [6.7, 2.2], [6.7, -2.4], [4.9, -8], [8.6, -8]]) { K.box(white, 1.26, .03, .36, x, 2.865, z); K.box(lamp, 1.18, .02, .28, x, 2.85, z); }
    for (const [n, x, z, p] of [['hall', -.5, 7.6, 120], ['wards', -4.6, -3.0, 130], ['rooms', 6.4, -4.6, 120]]) K.mark('light_' + n, x, 2.75, z, 0, { power: p, color: '#f2f8ff', kind: 'AREA' });   // (three lamps only: each one costs a phone)

    // ---- the hall
    K.at(-3.0, 6.25, 0, k => { k.box(white, 4.2, 1.02, .5, 0, 0, 0); k.box(top, 4.34, .05, .62, 0, 1.02, 0); k.box(mat(L.main, { roughness: .8 }), 4.2, .1, .02, 0, .06, .255); k.box(top, 4.0, .04, .5, 0, .72, -.45); });
    s('recep', -3.0, .6, 6.52, 0); K.at(-4.3, 5.85, 0, pc); K.at(-1.9, 5.85, 0, pc); s('name', -3.0, 2.2, HZ + t2, 0); s('ways', (CL + CR) / 2, 2.6, HZ + t2, 0); s('dir', 4.1, 1.55, HZ + t2, 0); s('clock', -.35, 1.9, HZ + t2, 0);
    s('in', IN, 2.42, Z1 - t2, PI); s('out', OUT, 2.42, Z1 - t2, PI); hung(K, A, 'outc', 1.8, 2.5, HZ + 1.1); s('wait', -6.2 + t2, 2.3, 6.9, R); s('wash', -1.2, 1.6, Z1 - t2, PI); s('hush', 1.5, 1.6, Z1 - t2, PI);
    K.at(.2, Z1 - .42, PI, k => bench(k, 5)); K.at(-6.2 + .42, 6.9, R, k => bench(k, 4)); K.at(1.2, 7.9, R, k => bench(k, 3)); K.at(.72, 7.9, -R, k => bench(k, 3)); K.at(5.85, 10.4, 0, plant); K.at(-5.75, 10.4, 0, plant);
    for (let n = 0; n < 5; n++) K.mark('wait_' + (n + 1), .2 + 1.12 - n * .56, .43, Z1 - .42, PI); for (let n = 0; n < 4; n++) K.mark('wait_' + (n + 6), -5.78, .43, 6.9 + .84 - n * .56, R); for (let n = 0; n < 3; n++) { K.mark('wait_' + (n + 10), 1.2, .43, 7.9 + .56 - n * .56, R); K.mark('wait_' + (n + 13), .72, .43, 7.9 + .56 - n * .56, -R); }
    // ---- the pharmacy, behind its window
    K.at(6.4, 7.2, R, k => { k.box(top, 2.86, .05, .5, 0, 1.02, 0); }); s('pharm', 6.4 - t2, 2.42, 7.2, -R); s('take', 6.4 - t2, .8, 7.2, -R); for (const z of [5.5, 7.1, 8.7]) { K.at(X1 - .27, z, -R, k => { k.box(white, 1.55, 2.0, .36, 0, 0, 0); sign(k, A, 'shelf', 0, 1.35, .19); k.box(blue, 1.4, .6, .01, 0, .12, .185); }); } K.at(8.3, HZ + .36, 0, k => counter(k, 2.6)); s('staffo', 6.4 - t2, 2.36, PH, -R, .9);
    // ---- the head doctor's office
    s('head', -6.2 + t2, 2.42, HO, R); K.at(-8.3, 7.1, 0, k => desk(k, 1.9)); K.at(-8.3, 7.0, 0, pc); K.at(-8.3, 6.25, 0, k => chair(k, dark)); for (const x of [-8.8, -7.8]) K.at(x, 8.1, PI, k => chair(k)); K.at(-9.5, HZ + .32, 0, k => cabinet(k, 1.2)); s('name', -7.9, 2.35, HZ + t2, 0, .6); K.at(-9.7, 10.45, 0, plant); K.box(mat('#7d8f8a', { roughness: 1 }), 2.6, .012, 2.6, -8.3, .002, 7.3);

    // ---- the corridor: a sign over every door and one across, so that it is read while you walk
    for (const [k, x, z, q] of [['male', CL, D.male, 1], ['female', CL, D.female, 1], ['doctor', CR, D.doctor, -1], ['lab', CR, D.lab, -1], ['surgery', CR, D.surgery, -1]]) { s(k, x + q * t2, 2.36, z, q * R); hung(K, A, k, x + q * .72, 2.52, z + 1.15); }
    K.at(CR - .48, -10, 0, stretcher); K.at(CL + .4, -10.5, 0, plant); s('wash', CL + t2, 1.6, -2.6, R); s('hush', CR - t2, 1.6, -4.6, -R);

    // ---- the wards: eight beds each, four along each wall, with a curtain between them
    for (const [w, za, zb, col] of [['m', HZ, -3.2, blue], ['f', -3.2, Z0, mat('#9a5a7c', { roughness: .95 })]]) for (let n = 0; n < 8; n++) {
      const up = n < 4, x = -9.0 + (n % 4) * 2.35, z = up ? za - T / 2 - 1.08 : zb + T / 2 + 1.08, ry = up ? PI : 0, q = up ? -1 : 1, id = w + (n + 1), full = beds.includes(id);
      K.at(x, z, ry, k => bed(k, full, col)); K.at(x + .78, z - q * .82, ry, locker); if (full && n % 2) K.at(x - .68, z - q * .75, 0, drip); s(id, x, 1.72, (up ? za : zb) + q * t2, ry);
      if (n % 4 < 3) { K.box(mat('#cfe0dc', { roughness: 1 }), .03, 1.5, 1.7, x + 1.17, .42, z - q * .18); K.box(steel, .025, .025, 2.0, x + 1.17, 1.94, z); }
      K.mark(id, x + .05, 1, z + q * 1.42, up ? 0 : PI, { bx: x, bz: z, by: .62, head: up ? 0 : PI }); }
    K.at(-9.75, .65, R, sink); K.at(-9.75, -7.1, R, sink); s('wash', X0 + t2, 1.7, .65 - .62, R, .7); s('wash', X0 + t2, 1.7, -7.72, R, .7);

    // ---- the doctor's office
    K.at(7.2, 2.5, R, k => desk(k, 1.6)); K.at(7.3, 2.5, R, pc); K.at(6.3, 1.9, R, k => chair(k)); K.at(9.55, 1.15, 0, couch); s('eye', X1 - t2, 1.65, .65, -R); s('xray', 5.9, 1.7, 0 + t2, 0); K.at(4.1, .34, 0, k => cabinet(k, 1.0)); K.at(5.1, 4.1, PI, sink); K.at(9.75, 4.0, 0, plant);
    // ---- the laboratory
    K.at(6.9, -4.5, 0, k => counter(k, 5.0)); K.at(9.8, -2.0, -R, k => counter(k, 2.9)); for (const x of [5.4, 7.2]) K.at(x, -4.5, 0, scope); for (const x of [6.0, 8.0, 8.5]) K.at(x, -4.5, 0, tubes); K.at(9.8, -1.6, -R, tubes); K.at(9.8, -2.5, -R, k => { k.cyl(white, .2, .22, .24, 0, .9, 0, 20); k.cyl(dark, .17, .17, .02, 0, 1.14, 0, 20); });
    K.at(4.0, -4.52, 0, k => { k.box(white, .66, 1.75, .6, 0, 0, 0); k.box(steel, .03, .5, .03, .26, .9, .31); k.box(dark, .6, .01, .005, 0, 1.2, .302); }); s('shelf', 6.9, 1.82, -4.9 + t2, 0, .8); s('sample', 9.8 - .31, .55, -2.0, -R); K.at(5.0, -.36, PI, k => cabinet(k, 1.1)); K.at(6.5, -.3, PI, sink); K.at(8.2, -2.6, 0, k => { k.cyl(steel, .03, .03, .5, 0, 0, 0, 8); k.cyl(blue, .18, .18, .06, 0, .5, 0, 16); k.cyl(steel, .2, .2, .02, 0, 0, 0, 14); });
    // ---- the surgery
    K.at(6.7, -8.0, 0, table); K.at(6.7, -7.9, 0, bigLamp); K.at(7.75, -9.1, -.4, k => breath(k, A)); K.at(5.55, -8.9, .2, trolley); K.at(8.1, -7.3, R, trolley); K.at(5.55, -9.45, 0, drip); K.at(4.5, -5.18, 0, sink); K.at(5.3, -5.18, 0, sink); s('scrub', 4.9, 1.75, -4.9 - t2, PI); K.at(8.9, -5.2, PI, k => cabinet(k, 1.6)); K.at(9.85, -8.6, -R, k => cabinet(k, 1.4)); s('xray', X1 - t2, 1.7, -6.9, -R); s('clock', 6.7, 2.55, Z0 + t2, 0); s('staffo', CR - t2, 2.64, D.surgery, -R, .9);

    // ---- where people stand, sit and work. yaw: the way they look
    const M = (n, x, z, yaw, y = 1, o) => K.mark(n, x, y, z, yaw, o);
    M('exit', OUT, Z1 - .75, 0); M('exit_2', IN, Z1 - .75, 0); M('spawn', IN, Z1 - 1.5, PI);
    M('desk', -3.0, 7.25, PI); M('back', -3.1, 5.2, 0); M('recep', -4.5, 5.2, 0); M('recep_2', -1.6, 5.15, 0); M('board', 5.45, HZ + .35, 0); M('board_go', 5.45, HZ + 1.2, PI);
    M('pharm', 5.75, 7.2, R); M('in', 1.8, 6.6, PI); M('pharm_man', 7.1, 7.0, -R); M('head', -7.2, 6.3, 0); M('head_man', -8.3, 6.25, 0, .43);
    M('doc', 8.0, 3.2, -R); M('doc_man', 7.95, 2.4, -R); M('doc_pt', 6.3, 1.9, R, .43); M('doc_go', 6.15, 2.95, R); M('lab', 5.4, -3.75, PI); M('lab_man', 7.2, -3.8, PI); M('scrub', 4.9, -6.05, 0); M('table', 5.95, -7.75, R); M('surgeon', 7.4, -7.95, -R); M('nurse_s', 6.0, -6.7, .6); M('theatre_pt', 6.7, -8.0, 0, .86, { bx: 6.7, bz: -8, by: .87, head: PI });
    return { scene: K.done() };
  }

  // ---------------------------------------------------------------- outside. o: the building's own size {sx, sy, sz} and its kind ('hospital' has a roof over its door)
  function front(i, o) {
    const K = new Kit(), L = HOSPITALS[i], big = o.kind === 'hospital', A = sheet('out' + i, {
      name: [4.6, .66, board(L.name.toUpperCase(), L.main, '#ffffff', { x: '#ffffff' }), .96], emer: [2.6, .5, board('EMERGENCY', C.out)], in: [1.9, .42, board('ENTRANCE', C.in)], out: [1.9, .42, board('EXIT', C.out)],
      tall: [1.3, 2.5, (g, w, h, r) => { g.fillStyle = L.main; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.fillRect(w * .28, h * .04, w * .44, w * .44); cross(g, w / 2, h * .04 + w * .22, w * .32, C.out); g.save(); g.translate(0, h * .29); words(g, w, h * .17, `${L.short}\nHOSPITAL`, '#ffffff'); g.restore(); g.save(); g.translate(0, h * .48); rows('OPEN DAY AND NIGHT', C.dark, [['Entrance', C.in, 'u'], ['Emergency', C.out, 'u'], ['Exit', C.out, 'd']])(g, w, h * .52, r); g.restore(); }],
    }, 1024, 768), B = mat('#dfe4e1', { roughness: .8 }), s = (k, x, y, z, f) => { const e = A.at[k]; K.box(B, e.w * f + .1, e.h * f + .1, .1, x, y - e.h * f / 2 - .05, z - .065); sign(K, A, k, x, y, z, 0, f); };
    const wall = (big ? 8.45 : 5.6) * o.sz, edge = big ? 15.3 * o.sz : wall + .2, W = (big ? 14 : 9) * o.sx, up = big ? 4.7 * o.sy : 3.9 * o.sy;
    const f = Math.min(1.9, W / 4.9); s('name', 0, up + (big ? .25 : .35), edge + .12, f); s('emer', 0, up - .33 * f - .36, edge + .1, 1);
    const d = Math.min(3.2, 2.5 * o.sx), y = big ? Math.min(3.55 * o.sy + .25, 3.7) : 2.75; s('in', -d, y, wall + .22, 1); s('out', d, y, wall + .22, 1);
    const { x: tx, z: tz } = tallAt(o); if (o.tall !== false) { K.box(mat('#8b9793'), 1.5, .25, .5, tx, 0, tz); K.box(B, 1.42, 2.66, .24, tx, .25, tz); sign(K, A, 'tall', tx, 1.6, tz + .126); sign(K, A, 'tall', tx, 1.6, tz - .126, PI); }
    return K.done();
  }
  return { build, front, night, signs };
}
