/* The police checkpoint you can see from far: a big sign over the road with blue and red lights on it, a red and white bar
   across every lane, big red STOP signs, striped barricades, four speed bumps, and the slow-down signs before you get there. And the card on the screen that counts
   the metres down. (game.js: CPB, updateRoadblocks)
   Everything is in the checkpoint's own numbers: x along the road, z into the road from the kerb (the road runs from z=.7 to z=2*hw+.7). */

// how hard they come for you: running once is one star, twice in a quarter of an hour two, after that three
export const cpLevel = n => Math.max(1, Math.min(3, n | 0));
// what running costs when they catch you: [from, to] by level (it grows with the seconds you ran)
export const CP_FINE = [null, [20000, 60000], [40000, 120000], [50000, 200000]];
export const cpFine = (lv, sec) => { const [a, b] = CP_FINE[cpLevel(lv)]; return Math.round(Math.max(a, Math.min(b, a + sec * 500)) / 500) * 500; };
// which bar is yours: near lane or far lane (a one-way road has one line for both). A: the side the near lane comes from (+1 / -1)
export const BAR = 3.6;
// the four speed bumps, metres before the middle of the checkpoint, and what each one leaves of your speed (never below 25 km/h)
export const BUMPS = [15, 20.5, 26, 31.5];
export const bumpSpeed = sp => { const a = Math.abs(sp); return a > 7 ? Math.sign(sp) * (7 + (a - 7) * .6) : sp; };
export const barX = (r, z) => (r.e.ow || z < r.e.hw + .7 ? r.A : -r.A) * BAR;

const RG = { big: [0, 0, 1024, 200], stop: [0, 200, 1024, 170], ahead: [0, 370, 640, 330], strip: [0, 700, 1024, 64], haz: [0, 770, 1024, 64], pol: [640, 370, 384, 165], white: [660, 560, 40, 40], oct: [0, 1040, 360, 360], tri: [370, 1040, 360, 360], slow: [0, 850, 640, 180], bumps: [640, 850, 384, 180] }, SH = 1536;
function sheet(THREE) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = SH; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
  const F = (px, t, w, x, y) => { do { g.font = `800 ${px}px "Barlow Condensed","Arial Narrow",Arial`; px -= 3; } while (g.measureText(t).width > w); g.fillText(t, x, y); };
  const bar = (x, y, w, h, a, b, st) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = a; g.fillRect(x, y, w, h); g.fillStyle = b; for (let i = -h; i < w + h; i += st * 2) { g.beginPath(); g.moveTo(x + i, y + h); g.lineTo(x + i + st, y + h); g.lineTo(x + i + st + h * .7, y); g.lineTo(x + i + h * .7, y); g.fill(); } g.restore(); };
  g.fillStyle = '#143a7b'; g.fillRect(0, 0, 1024, 200); g.strokeStyle = '#f4f2ea'; g.lineWidth = 8; g.strokeRect(12, 12, 1000, 176); g.fillStyle = '#f7f5ee'; F(128, 'POLICE CHECKPOINT', 930, 512, 88); F(48, 'STOP AT THE BAR · TALK TO THE OFFICER', 900, 512, 160);
  g.fillStyle = '#b8241c'; g.fillRect(0, 200, 1024, 170); g.strokeStyle = '#f4f2ea'; g.lineWidth = 9; g.strokeRect(11, 211, 1002, 148); g.fillStyle = '#f7f5ee'; F(140, 'STOP · POLICE', 940, 512, 292);
  g.fillStyle = '#e2ae1a'; g.fillRect(0, 370, 640, 330); g.strokeStyle = '#17181a'; g.lineWidth = 12; g.strokeRect(14, 384, 612, 302); g.fillStyle = '#17181a'; F(104, 'SLOW DOWN', 560, 320, 446); F(66, 'POLICE CHECKPOINT', 570, 320, 542); F(66, 'AHEAD', 560, 320, 622);
  bar(0, 700, 1024, 64, '#eeebe2', '#c3281f', 74); bar(0, 770, 1024, 64, '#dba91c', '#17181a', 60);
  g.fillStyle = '#143a7b'; g.fillRect(640, 370, 384, 165); g.fillStyle = '#f7f5ee'; F(120, 'POLICE', 340, 832, 456); g.fillStyle = '#efece3'; g.fillRect(650, 550, 80, 80);
  // the red STOP sign (cut out as an eight-sided plate) and the red triangle with the two bumps
  g.fillStyle = '#f7f5ee'; g.fillRect(0, 1040, 360, 360); const oct = R => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4; g.lineTo(180 + R * Math.cos(a), 1220 + R * Math.sin(a)); } g.closePath(); }; oct(162); g.fillStyle = '#b8241c'; g.fill(); g.fillStyle = '#f7f5ee'; F(150, 'STOP', 270, 180, 1226);
  g.fillStyle = '#b8241c'; g.fillRect(370, 1040, 360, 360); const TX = 550, TY = 1220, tr = R => { g.beginPath(); for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 3; g.lineTo(TX + R * Math.cos(a), TY + R * Math.sin(a)); } g.closePath(); }; tr(126); g.fillStyle = '#f3efe2'; g.fill();
  g.fillStyle = '#17181a'; g.beginPath(); g.moveTo(480, 1270); g.lineTo(480, 1258); for (const x of [497, 553]) { g.lineTo(x, 1258); g.bezierCurveTo(x + 12, 1206, x + 38, 1206, x + 50, 1258); } g.lineTo(620, 1258); g.lineTo(620, 1270); g.fill(); g.fillRect(543, 1140, 14, 46); g.beginPath(); g.arc(550, 1200, 8.5, 0, 7); g.fill();
  g.fillStyle = '#e2ae1a'; g.fillRect(640, 850, 384, 180); g.strokeStyle = '#17181a'; g.lineWidth = 10; g.strokeRect(652, 862, 360, 156); g.fillStyle = '#17181a'; F(92, 'SLOW DOWN', 330, 832, 912); F(56, '4 BUMPS AHEAD', 330, 832, 984);
  g.fillStyle = '#f1eee4'; F(210, 'SLOW', 620, 320, 948);   // (painted on the road, nothing behind the letters)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
let MATS = null;
export function cpMats(THREE) {
  if (MATS) return MATS; const map = sheet(THREE), lamp = hex => new THREE.MeshStandardMaterial({ color: hex, emissive: new THREE.Color(hex), emissiveIntensity: .2, roughness: .5 });
  return MATS = { sheet: new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: new THREE.Color(0xffffff), emissiveIntensity: .12, roughness: .9, alphaTest: .5 }), road: new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: new THREE.Color(0xffffff), emissiveIntensity: .1, roughness: .95, alphaTest: .5, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), col: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: .05 }), blue: lamp(0x2f6bff), red: lamp(0xe8342a) };
}

export function cpBuild(THREE, merge, r, free) {
  const M = cpMats(THREE), hw = r.e.hw, A = r.A, far = 2 * hw + .7, G = new THREE.Group(), C = new THREE.Color(), obs = [];
  const quad = (w, h, x, y, z, ry, k, rx = 0, rep) => { const g = new THREE.PlaneGeometry(w, h), [a, b, c, d] = RG[k], u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (a + 2 + u.getX(i) * (rep || 1) * (c - 4)) / 1024, 1 - (b + 2 + (1 - u.getY(i)) * (d - 4)) / SH); if (rx) g.rotateX(rx); g.rotateY(ry); g.translate(x, y, z); return g.toNonIndexed(); };
  const box = (w, h, d, x, y, z, hex, rz = 0, rx = 0) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); if (rz) g.rotateZ(rz); if (rx) g.rotateX(rx); g.translate(x, y, z); const n = g.attributes.position.count, a = new Float32Array(n * 3); C.set(hex); for (let i = 0; i < n; i++) a.set([C.r, C.g, C.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const poly = (n, R, x, y, z, ry, k) => { const g = new THREE.CircleGeometry(R, n, n === 8 ? Math.PI / 8 : Math.PI / 2), [a, b, c, d] = RG[k], u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (a + u.getX(i) * c) / 1024, 1 - (b + (1 - u.getY(i)) * d) / SH); g.rotateY(ry); g.translate(x, y, z); return g.toNonIndexed(); };
  const plate = (n, R, x, y, z, k, t = .04) => { T.push(poly(n, R, x + t, y, z, Math.PI / 2, k), poly(n, R, x - t, y, z, -Math.PI / 2, k)); const e = new THREE.CylinderGeometry(R, R, t * 1.6, n, 1).toNonIndexed(); e.rotateY(n === 8 ? Math.PI / 8 : 0); e.rotateZ(Math.PI / 2); if (n === 8) e.rotateX(0); else e.rotateX(-Math.PI / 2); e.translate(x, y, z); const N = e.attributes.position.count, q = new Float32Array(N * 3).fill(.55); e.setAttribute('color', new THREE.BufferAttribute(q, 3)); if (n === 8) K.push(e); };
  // a speed bump right across the lanes: a low round back, yellow and black
  const hump = (x, a, b) => { const L = b - a, g = new THREE.PlaneGeometry(L, 1, 1, 8), P = g.attributes.position, u = g.attributes.uv, [q, w, c, d] = RG.haz; for (let i = 0; i < P.count; i++) { P.setZ(i, .012 + .115 * Math.cos(P.getY(i) * Math.PI)); u.setXY(i, (q + 2 + u.getX(i) * (c - 4)) / 1024, 1 - (w + 2 + (1 - u.getY(i)) * (d - 4)) / SH); } g.rotateX(-Math.PI / 2); g.rotateY(Math.PI / 2); g.computeVertexNormals(); g.translate(x, 0, (a + b) / 2); Z.push(g.toNonIndexed()); };
  const both = (L, w, h, x, y, z, k, t = .03) => L.push(quad(w, h, x + t, y, z, Math.PI / 2, k), quad(w, h, x - t, y, z, -Math.PI / 2, k));
  const mesh = (L, m, sh = true) => { const o = new THREE.Mesh(merge(L), m); o.castShadow = sh; o.receiveShadow = true; return o; };
  const T = [], Z = [], K = [], B = [], R = [], halo = [];

  // the sign over the road
  const gx = A * 4.9, z0 = -.2, z1 = far + .95, W = z1 - z0, sw = Math.min(W - 1, 9.6);
  for (const z of [z0, z1]) { K.push(box(.24, 6.5, .24, gx, 3.25, z, '#7d8488'), box(.6, .3, .6, gx, .15, z, '#8d8a82')); both(T, .3, 1.6, gx, 1.35, z, 'haz', .125); obs.push([gx, z, .2, .2, 6]); plate(8, .78, gx, 3.35, z, 'oct', .16); }
  for (const y of [5.15, 6.45]) for (const x of [-.14, .14]) K.push(box(.07, .09, W, gx + x, y, (z0 + z1) / 2, '#7d8488'));
  for (let i = 0, n = Math.round(W / 1.3); i < n; i++) { const a = z0 + W * (i + .5) / n; K.push(box(.05, 1.72, .05, gx, 5.8, a, '#7d8488', 0, (i % 2 ? 1 : -1) * .72)); }
  K.push(box(.1, sw * .195 + .1, sw + .12, gx, 5.8, (z0 + z1) / 2, '#23262a')); both(T, sw, sw * .195, gx, 5.8, (z0 + z1) / 2, 'big', .2); K.push(box(.38, .05, sw, gx, 5.8 - sw * .0975 - .02, (z0 + z1) / 2, '#23262a'));
  for (let i = 0; i < 6; i++) { const z = (z0 + z1) / 2 + (i - 2.5) * sw / 6; (i % 2 ? R : B).push(box(.26, .2, .5, gx, 6.62, z, '#ffffff')); halo.push([gx, 6.7, z, i % 2]); }

  // the bars: one across each lane, on a striped post at the kerb
  const arms = [], arm = (near, bx) => { const z = near ? .3 : far + .4, d = near ? 1 : -1, L = hw + .28, P = new THREE.Group(), t = [], k = [];
    K.push(box(.34, 1.0, .34, bx, .5, z, '#23262a'), box(.5, .12, .5, bx, .06, z, '#8d8a82')); both(T, .3, .7, bx, .56, z, 'strip', .175); (near ? B : R).push(box(.16, .16, .16, bx, 1.24, z, '#ffffff')); halo.push([bx, 1.28, z, near ? 0 : 1]); obs.push([bx, z, .2, .2, 1.1]);
    both(t, L, .2, 0, 0, d * L / 2, 'strip', .052); k.push(box(.1, .2, L, 0, 0, d * L / 2, '#e9e6dc'), box(.2, .3, .5, 0, 0, -d * .3, '#3a3d40')); const pw = Math.min(3, L - .9); both(t, pw, pw / 6, 0, -.1 - pw / 12 - .06, d * (L * .52), 'stop', .035); k.push(box(.05, pw / 6 + .06, pw + .06, 0, -.1 - pw / 12 - .06, d * (L * .52), '#23262a'));
    P.add(mesh(t, M.sheet), mesh(k, M.col)); P.position.set(bx, 1.05, z); G.add(P); arms.push({ P, d, x: bx, near, open: 0, ai: -99, brk: -99 }); };
  arm(true, A * BAR); arm(false, r.e.ow ? A * BAR : -A * BAR);

  // the striped barricades at the edge of the road, the strips you feel under the tyres, the yellow boards
  const side = (sg, z, zb, a, b) => {   // sg: the side of the line they come from, z: the kerb on their right, zb: where the board stands, a..b: the lanes
    for (const [x, o] of [[9.5, 0], [12.5, .1]]) { const X = sg * x, Z = z + o * Math.sign(z - hw); for (const y of [.52, .92]) both(T, 1.7, .22, X, y, Z, 'strip', .045); K.push(box(.07, 1.1, .07, X, .55, Z - .72, '#5d4a33'), box(.07, 1.1, .07, X, .55, Z + .72, '#5d4a33'), box(.8, .06, .08, X, .03, Z - .72, '#5d4a33'), box(.8, .06, .08, X, .03, Z + .72, '#5d4a33')); (x < 10 ? B : R).push(box(.12, .14, .14, X, 1.18, Z, '#ffffff')); halo.push([X, 1.2, Z, x < 10 ? 0 : 1]); obs.push([X, Z, .15, .85, 1.1]); }
    for (const x of BUMPS) hump(sg * x, a, b);
    { const q = quad(.45, b - a, sg * 5.6, .055, (a + b) / 2, 0, 'white', -Math.PI / 2); if (r.e.c <= 2) { Z.push(q); const w = Math.min(4.6, b - a - 1.4); for (const x of [36.6]) { const t = quad(w, w * .62, 0, 0, 0, 0, 'slow', -Math.PI / 2); t.rotateY(sg * Math.PI / 2); t.translate(sg * x, .05, (a + b) / 2); Z.push(t); } } }
    const post = (list, f) => { for (const x of list) { const p = r.at(sg * x, zb); if (!free(p.x, p.z)) continue; f(sg * x); return x; } return 0; };
    const bx = post([60, 56, 52, 48, 45, 42, 40, 38, 36, 34, 29], x => { for (const o of [-.85, .85]) K.push(box(.08, 3.05, .08, x, 1.52, zb + o, '#7d8488')); both(T, 2.3, 1.2, x, 2.42, zb, 'ahead', .05); K.push(box(.06, 1.24, 2.34, x, 2.42, zb, '#23262a')); (sg > 0 ? B : R).push(box(.14, .16, .16, x, 3.14, zb, '#ffffff')); halo.push([x, 3.15, zb, sg > 0 ? 0 : 1]); obs.push([x, zb, .12, .95, 3]); });
    // the slow-down sign: the red triangle with the bumps on it, and what it means under it
    post([37, 36, 35, 34, 38.5, 40, 33, 29, 28, 24, 23, 18].filter(x => !bx || Math.abs(x - bx) > 2.5), x => { K.push(box(.09, 3.1, .09, x, 1.55, zb, '#7d8488')); plate(3, .98, x, 2.75, zb, 'tri', .06); both(T, 1.5, .7, x, 1.78, zb, 'bumps', .055); K.push(box(.05, .72, 1.52, x, 1.78, zb, '#23262a')); obs.push([x, zb, .1, .35, 3]); });
  };
  if (r.e.ow) side(A, -.25, -.95, .7, far); else { side(A, -.25, -.95, .7, hw + .7); side(-A, far + .95, far + 1.65, hw + .7, far); }

  G.add(mesh(T, M.sheet, false), mesh(Z, M.road, false), mesh(K, M.col), mesh(B, M.blue, false), mesh(R, M.red, false));
  return { G, arms, obs, halo };
}

/* ---- the card on the screen: a slim dark band with the metres */
const CSS = `#cpw{position:absolute;left:50%;top:23vh;transform:translate(-50%,-8px);display:flex;align-items:center;gap:12px;padding:9px 18px 9px 11px;border-radius:14px;background:rgba(14,16,21,.88);color:#f6f3ea;box-shadow:inset 0 0 0 1px rgba(255,255,255,.1),0 8px 24px rgba(0,0,0,.3);opacity:0;transition:opacity .25s,transform .25s,background .25s;pointer-events:none;z-index:44;max-width:min(520px,calc(100vw - 28px))}
#cpw[hidden]{display:none}#cpw.on{opacity:1;transform:translate(-50%,0)}#cpw.hot{background:rgba(146,28,22,.93)}#cpw.ok{background:rgba(18,82,50,.93)}
#cpw svg{flex:none;width:46px;height:46px}#cpw i[hidden],#cpw svg[hidden]{display:none}#cpw i{flex:none;width:44px;height:44px;border-radius:50%;background:#143a7b;box-shadow:inset 0 0 0 3px #f6f3ea;display:grid;place-items:center;font:800 12px/1 "Barlow Condensed","Arial Narrow",Arial;font-style:normal;letter-spacing:.03em}
#cpw b{display:block;font:800 21px/1.1 "Barlow Condensed","Arial Narrow",Arial;letter-spacing:.02em}#cpw span{display:block;font:600 14.5px/1.25 "Barlow Semi Condensed",Barlow,Arial;opacity:.92}
#cpw em{flex:none;font:800 27px/1 "Barlow Condensed","Arial Narrow",Arial;font-style:normal;margin-left:6px;min-width:58px;text-align:right}
#cpw u{position:absolute;left:12px;right:12px;bottom:4px;height:3px;border-radius:2px;background:rgba(255,255,255,.16);overflow:hidden;text-decoration:none}#cpw u s{display:block;height:100%;background:#f6f3ea;width:0}
@media (max-height:440px){#cpw{top:27vh;padding:6px 13px 7px 8px;gap:9px}#cpw i{width:34px;height:34px;font-size:9.5px}#cpw svg{width:36px;height:36px}#cpw b{font-size:17px}#cpw span{font-size:12.5px}#cpw em{font-size:21px;min-width:44px}}`;
export function cpCard(host) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st); const e = document.createElement('div'); e.id = 'cpw'; e.hidden = true; e.setAttribute('role', 'status'); e.innerHTML = '<svg class="tri" viewBox="0 0 48 48" hidden><path d="M24 5 45 42H3Z" fill="#f3efe2" stroke="#c3281f" stroke-width="5" stroke-linejoin="round"/><path d="M12 37h3c2-9 7-9 9 0 2-9 7-9 9 0h3v2H12Z" fill="#17181a"/><path d="M22.6 15h2.8v7h-2.8zM22.6 23.6h2.8v2.8h-2.8z" fill="#17181a"/></svg><svg class="oct" viewBox="0 0 48 48" hidden><path d="M15 2h18l13 13v18L33 46H15L2 33V15Z" fill="#c3281f" stroke="#f6f3ea" stroke-width="2.6"/><text x="24" y="29.5" text-anchor="middle" font-family="Barlow Condensed,Arial Narrow,Arial" font-weight="800" font-size="15.5" fill="#f6f3ea">STOP</text></svg><i>POLICE</i><div><b></b><span></span></div><em></em><u hidden><s></s></u>'; host.append(e);
  const [b, s, m, u, f] = ['b', 'span', 'em', 'u', 's'].map(q => e.querySelector(q)); const I = { tri: e.querySelector('.tri'), oct: e.querySelector('.oct'), pol: e.querySelector('i') }; let key = '', off = 0;
  return { el: e, show(o) { clearTimeout(off); off = 0; if (e.hidden) { e.hidden = false; void e.offsetWidth; } e.classList.add('on'); e.classList.toggle('hot', !!o.hot); e.classList.toggle('ok', !!o.ok); const ic = o.ic || 'pol', k = o.t + '|' + o.s + ic; if (k !== key) { key = k; for (const q in I) I[q].toggleAttribute('hidden', q !== ic); b.textContent = o.t; s.textContent = o.s; } const d = o.m || ''; if (m.textContent !== d) { m.textContent = d; m.hidden = !d; } u.hidden = o.k == null; if (o.k != null) f.style.width = Math.round(Math.max(0, Math.min(1, o.k)) * 100) + '%'; },
    hide() { if (e.hidden || off) return; e.classList.remove('on'); key = ''; off = setTimeout(() => { e.hidden = true; off = 0; }, 260); } };
}
