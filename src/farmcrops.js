/* The farm's living plants and soil (used by src/farm.js).
   Every plant is one mesh that GROWS in the vertex shader: each leaf, stem piece, flower and fruit knows the point it grows
   from and when it is born, so a bed goes smoothly from the first two leaves to a full ripe plant. Thirsty plants hang
   their leaves and lose colour, watered ones stand up again; everything moves in the wind; fruit goes from green to ripe
   and disappears plant by plant as it is picked. Leaves are painted here, on one picture (no files to download).
   Each plant (instance) carries A = (growth 0..1, thirst 0..1, picked 0..1, its own number). */
export const PER_ROW = { tomato: 5, pepper: 5, maize: 6, cassava: 4, yam: 4, gold: 4 };
export const ROWS = [-1.22, -.52, .52, 1.22];         // four ridges along the bed, a walking furrow in the middle
export const BED = { w: 4.0, d: 3.5 };

export function createCrops(THREE, o = {}) {
  const low = !!o.low, V3 = THREE.Vector3, wind = { value: 0 }, TAU = Math.PI * 2;
  let seed = 7; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, rr = (a, b) => a + (b - a) * R();
  const h2 = (a, b) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; };

  // ---------------------------------------------------------------- the painted leaves: 4 x 2 cells
  const CELL = { blade: [0, 0], tomato: [1, 0], pepper: [2, 0], cassava: [3, 0], yam: [0, 1], silk: [1, 1], flower: [2, 1], plain: [3, 1] };
  const TEX = (() => {
    const s = low ? 256 : 512, c = document.createElement('canvas'); c.width = s * 4; c.height = s * 2; const g = c.getContext('2d');
    const col = (h, S, l, a = 1) => `hsla(${h},${S}%,${l}%,${a})`;
    const cell = (n, f) => { const [x, y] = CELL[n]; g.save(); g.beginPath(); g.rect(x * s, y * s, s, s); g.clip(); g.translate(x * s, y * s); g.scale(s / 100, s / 100); f(); g.restore(); };
    // one leaf from its foot (0,0) going up L, half width W; prof(t) = how wide at t; the veins and a mottled face
    const leaf = (x, y, a, L, W, prof, hue, sat, lig, veins = 7, wob = 0) => { g.save(); g.translate(x, y); g.rotate(a);
      const N = 26, P = []; for (let i = 0; i <= N; i++) { const t = i / N; P.push([W * prof(t) * (1 + wob * Math.sin(t * 34)), -L * t]); }
      g.beginPath(); g.moveTo(0, 0); for (const [w, q] of P) g.lineTo(w, q); for (const [w, q] of P.slice().reverse()) g.lineTo(-w, q); g.closePath();
      const G = g.createLinearGradient(-W, 0, W, 0); G.addColorStop(0, col(hue, sat, lig * .84)); G.addColorStop(.46, col(hue, sat, lig * 1.06)); G.addColorStop(.54, col(hue, sat, lig * .92)); G.addColorStop(1, col(hue, sat, lig * 1.1)); g.fillStyle = G; g.fill(); g.save(); g.clip();
      for (let i = 0; i < 46; i++) { g.fillStyle = col(hue + Math.random() * 16 - 8, sat, lig * (.75 + Math.random() * .6), .22); g.beginPath(); g.ellipse((Math.random() * 2 - 1) * W, -Math.random() * L, W * .16, L * .05, Math.random() * 3, 0, TAU); g.fill(); }
      g.strokeStyle = col(hue - 8, sat * .8, lig * 1.5, .75); g.lineWidth = Math.max(.35, W * .035);
      for (let i = 1; i <= veins; i++) { const t = i / (veins + 1) * .92; for (const q of [-1, 1]) { g.beginPath(); g.moveTo(0, -L * t); g.quadraticCurveTo(q * W * .5, -L * (t + .06), q * W * prof(Math.min(1, t + .16)), -L * (t + .17)); g.stroke(); } }
      g.lineWidth = Math.max(.7, W * .085); g.strokeStyle = col(hue - 10, sat * .75, lig * 1.65, .95); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -L * .97); g.stroke(); g.restore(); g.restore(); };
    const oval = t => Math.pow(Math.sin(Math.PI * Math.pow(t, .72)), .8), lance = t => Math.pow(Math.sin(Math.PI * Math.pow(t, .62)), .9);
    cell('blade', () => { const G = g.createLinearGradient(0, 0, 100, 0); G.addColorStop(0, col(92, 48, 24)); G.addColorStop(.42, col(90, 52, 34)); G.addColorStop(.5, col(80, 38, 62)); G.addColorStop(.58, col(92, 50, 31)); G.addColorStop(1, col(96, 48, 23)); g.fillStyle = G; g.fillRect(0, 0, 100, 100);
      for (let i = 0; i < 70; i++) { const x = Math.random() * 100; g.strokeStyle = col(88, 45, 18 + Math.random() * 34, .3); g.lineWidth = .5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + Math.random() * 3 - 1.5, 100); g.stroke(); } });
    cell('tomato', () => { g.strokeStyle = col(92, 40, 34); g.lineWidth = 2; g.beginPath(); g.moveTo(50, 99); g.lineTo(50, 30); g.stroke();
      const toothy = t => lance(t) * (1 + .22 * Math.sin(t * 26)); for (const [y, L, W] of [[82, 26, 7], [62, 36, 10], [44, 34, 9.5]]) for (const q of [-1, 1]) leaf(50, y, q * 1.12, L, W, toothy, 104, 46, 34, 5); for (const y of [73, 53]) for (const q of [-1, 1]) leaf(50, y, q * 1.3, 10, 4, toothy, 102, 44, 36, 2); leaf(50, 40, 0, 39, 13, toothy, 104, 46, 35, 6); });
    cell('pepper', () => leaf(50, 99, 0, 97, 30, lance, 106, 52, 32, 7));
    cell('cassava', () => { for (const [a, L] of [[-2.25, 34], [2.25, 34], [-1.5, 47], [1.5, 47], [-.78, 58], [.78, 58], [0, 64]]) leaf(50, 65, a, L, 8.2, t => lance(t), 110, 44, 32, 7); g.fillStyle = col(20, 45, 36); g.beginPath(); g.arc(50, 65, 2.4, 0, TAU); g.fill(); g.strokeStyle = col(8, 48, 34); g.lineWidth = 2; g.beginPath(); g.moveTo(50, 100); g.lineTo(50, 65); g.stroke(); });
    cell('yam', () => { g.save(); g.translate(50, 84); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-14, 16, -46, 10, -42, -22); g.bezierCurveTo(-38, -52, -12, -62, 0, -82); g.bezierCurveTo(12, -62, 38, -52, 42, -22); g.bezierCurveTo(46, 10, 14, 16, 0, 0); g.clip();
      g.fillStyle = col(100, 52, 34); g.fillRect(-50, -90, 100, 120); for (let i = 0; i < 60; i++) { g.fillStyle = col(100 + Math.random() * 14, 50, 26 + Math.random() * 18, .25); g.beginPath(); g.arc(Math.random() * 100 - 50, Math.random() * 110 - 90, 5, 0, TAU); g.fill(); }
      g.strokeStyle = col(84, 42, 50, .85); for (const a of [-1.05, -.62, -.25, 0, .25, .62, 1.05]) { g.lineWidth = a ? 1.1 : 2; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(Math.sin(a) * 60, -Math.cos(a) * 36, Math.sin(a) * 26, -84 * Math.cos(a * .5)); g.stroke(); } g.restore(); });
    cell('silk', () => { for (let i = 0; i < 26; i++) { const a = (Math.random() - .5) * 1.1; g.strokeStyle = col(44 + Math.random() * 10, 55, 48 + Math.random() * 22); g.lineWidth = 2.1; g.beginPath(); g.moveTo(50 + a * 6, 100); g.quadraticCurveTo(50 + a * 18, 50, 50 + a * 82, 4 + Math.random() * 18); g.stroke(); } });
    cell('flower', () => { for (let i = 0; i < 5; i++) leaf(50, 50, i / 5 * TAU, 44, 13, oval, 52, 88, 56, 0); g.fillStyle = col(42, 90, 46); g.beginPath(); g.arc(50, 50, 9, 0, TAU); g.fill(); });
    cell('plain', () => { g.fillStyle = '#fff'; g.fillRect(0, 0, 100, 100); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .13})`; g.fillRect(Math.random() * 100, Math.random() * 100, 1 + Math.random() * 2, 3 + Math.random() * 12); } });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t._once = 1; return t; })();

  // ---------------------------------------------------------------- building a plant
  // kinds: 0 stem or leaf, 1 fruit (greens, ripens, is picked), 2 flower (comes and goes), 3 stake (there from the start)
  function PB() { const p = [], n = [], uv = [], c = [], pv = [], g = [], ix = [], lin = new THREE.Color();
    const B = { p, n, uv, c, pv, g, ix, birth: 0, span: .3, kind: 0,
      v(P, N, cell, u, w, col, piv, sway) { p.push(P.x, P.y, P.z); n.push(N.x, N.y, N.z); const [cx, cy] = CELL[cell]; uv.push((cx + .006 + u * .988) / 4, 1 - (cy + .994 - w * .988) / 2); c.push(col[0], col[1], col[2]); pv.push(piv.x, piv.y, piv.z); g.push(B.birth, B.span, sway, B.kind); return p.length / 3 - 1; },
      col(hex, k = 1) { lin.set(hex); return [lin.r * k, lin.g * k, lin.b * k]; },
      // a strip that leaves `at` going (yaw, pitch up), bends down as it goes; three points across so it folds along its rib
      card(at, yaw, pitch, L, W, cell, { bend = .8, seg = 3, fold = .25, col = [1, 1, 1], sway = [.2, 1], taper = null, roll = 0 } = {}) { const S = new V3(Math.cos(yaw), 0, -Math.sin(yaw)), q = at.clone(), rows = []; let a = pitch;
        for (let i = 0; i <= seg; i++) { const t = i / seg, F = new V3(Math.sin(yaw) * Math.cos(a), Math.sin(a), Math.cos(yaw) * Math.cos(a)), U = F.clone().cross(S).negate(); if (U.y < 0) U.negate(); const s2 = S.clone().applyAxisAngle(F, roll), u2 = U.clone().applyAxisAngle(F, roll), w = W * (taper ? taper(t) : 1), sw = sway[0] + (sway[1] - sway[0]) * t, N = u2.clone().addScaledVector(new V3(0, 1, 0), .8).normalize();
          rows.push([-1, 0, 1].map(k => B.v(q.clone().addScaledVector(s2, k * w).addScaledVector(u2, k ? fold * w : 0), N.clone().addScaledVector(s2, -k * .3).normalize(), cell, .5 + k * .5, t, col, at, sw)));
          q.addScaledVector(F, L / seg); a -= bend / seg; }
        for (let i = 0; i < seg; i++) for (let k = 0; k < 2; k++) { const [a0, b0] = [rows[i][k], rows[i][k + 1]], [a1, b1] = [rows[i + 1][k], rows[i + 1][k + 1]]; ix.push(a0, b0, b1, a0, b1, a1); } return q; },
      // a stem through points; each point has its own birth so the stem climbs as it grows
      tube(P, r0, r1, col0, col1 = col0, sides = 5, births = null, sw = [0, .5]) { const N = P.length - 1, rings = []; const b0 = B.birth;
        for (let i = 0; i <= N; i++) { const t = i / N, d = P[Math.min(N, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize(), a = Math.abs(d.y) < .9 ? new V3(0, 1, 0) : new V3(1, 0, 0), u = d.clone().cross(a).normalize(), v = d.clone().cross(u), r = r0 + (r1 - r0) * t; if (births) B.birth = births[0] + (births[1] - births[0]) * t; const piv = P[Math.max(0, i - 1)], C = col0.map((x, k) => x + (col1[k] - x) * t);
          rings.push(Array.from({ length: sides + 1 }, (_, k) => { const q = k / sides * TAU, D = u.clone().multiplyScalar(Math.cos(q)).addScaledVector(v, Math.sin(q)); return B.v(P[i].clone().addScaledVector(D, r), D, 'plain', k / sides, t, C, piv, sw[0] + (sw[1] - sw[0]) * t); })); }
        for (let i = 0; i < N; i++) for (let k = 0; k < sides; k++) ix.push(rings[i][k], rings[i][k + 1], rings[i + 1][k + 1], rings[i][k], rings[i + 1][k + 1], rings[i + 1][k]); B.birth = b0; },
      // a fruit round `at`, hanging from `piv`: profile [radius, height] pairs, top to bottom
      lathe(piv, at, prof, col, seg = 8, tilt = 0, yaw = 0, sway = .6, colB = col) { const e = new THREE.Euler(tilt, yaw, 0, 'YXZ'), rows = prof.map(([r, y], j) => Array.from({ length: seg + 1 }, (_, k) => { const a = k / seg * TAU, D = new V3(Math.cos(a), .15 + (j < prof.length / 2 ? .45 : -.45), Math.sin(a)).applyEuler(e).normalize(), t = j / (prof.length - 1); return B.v(new V3(Math.cos(a) * r, y, Math.sin(a) * r).applyEuler(e).add(at), D, 'plain', k / seg * .3, t * .3, col.map((x, i) => x + (colB[i] - x) * t), piv, sway); }));
        for (let j = 0; j < rows.length - 1; j++) for (let k = 0; k < seg; k++) ix.push(rows[j][k], rows[j][k + 1], rows[j + 1][k + 1], rows[j][k], rows[j + 1][k + 1], rows[j + 1][k]); },
      geo() { const G = new THREE.BufferGeometry(), F = (a, k) => new THREE.Float32BufferAttribute(a, k); G.setAttribute('position', F(p, 3)); G.setAttribute('normal', F(n, 3)); G.setAttribute('uv', F(uv, 2)); G.setAttribute('color', F(c, 3)); G.setAttribute('gpv', F(pv, 3)); G.setAttribute('gro', F(g, 4)); G.setIndex(ix); G.boundingSphere = new THREE.Sphere(new V3(0, 1, 0), 1.9); return G; } }; return B; }
  const v = (x, y, z) => new V3(x, y, z);
  const ball = r => [[0, r * .82], [r * .62, r * .74], [r * .98, r * .25], [r * .95, -r * .3], [r * .55, -r * .78], [0, -r * .92]];

  function maize(fine) { const B = PB(), H = 2.05, wob = rr(0, 6), P = Array.from({ length: 7 }, (_, i) => { const t = i / 6; return v(Math.sin(wob + t * 2) * .05 * t, H * t, Math.cos(wob + t * 2) * .05 * t); }), at = t => { const q = t * 6, i = Math.min(5, Math.floor(q)); return P[i].clone().lerp(P[i + 1], q - i); };
    B.span = .16; B.tube(P, .024, .011, B.col('#6f8f3a'), B.col('#9db45a'), fine ? 6 : 4, [0, .56], [0, .55]);
    const n = fine ? 12 : 8; for (let i = 0; i < n; i++) { const t = .04 + i / n * .86, y = at(t), big = Math.sin(Math.PI * (.2 + t * .75)); B.birth = i < 2 ? 0 : .07 + t * .56; B.span = .28; const dry = i < 3 && fine ? .85 : 1; B.card(y, wob + i * Math.PI + rr(-.35, .35), rr(.85, 1.1), .42 + .5 * big, .028 + .024 * big, 'blade', { bend: rr(1.5, 2.1), seg: fine ? 6 : 4, fold: .5, col: [dry * 1.05, dry, dry * .9], sway: [.15 + t * .3, .6 + t * .7], taper: q => .5 + .5 * Math.sin(Math.PI * Math.min(1, .18 + q * .82)) - (q > .8 ? (q - .8) * 2.4 : 0) }); }
    // tassel
    B.birth = .66; B.span = .16; for (let i = 0; i < (fine ? 7 : 3); i++) B.card(P[6], i * 2.4, i ? rr(.7, 1.1) : 1.5, rr(.2, .3), .012, 'plain', { bend: i ? .7 : 0, seg: 2, fold: 0, col: B.col('#d9b768'), sway: [.9, 1.3] });
    // one or two cobs in their husk; ripe, the husk dries and opens on the yellow corn
    for (let i = 0; i < 2; i++) { const t = i ? .56 : .46, a = wob + i * 2.7 + .8, y = at(t), out = v(Math.sin(a), 0, Math.cos(a)), c0 = y.clone().addScaledVector(out, .055).add(v(0, .1, 0)); B.kind = 1; B.birth = .62 + i * .04; B.span = .24;
      B.lathe(y, c0, [[0, .15], [.013, .13], [.024, .06], [.028, -.02], [.026, -.09], [.012, -.13]], B.col('#f0b92a'), fine ? 9 : 6, .26, a, .5, B.col('#e8a81c'));
      B.kind = 0; B.birth = .6 + i * .04; for (let k = 0; k < (fine ? 5 : 3); k++) B.card(y.clone().addScaledVector(out, .03), a + (k - 2) * .55 + (k > 3 ? 2.6 : 0), 1.42, .22 + (k % 2) * .04, .032, 'blade', { bend: k < 3 ? .5 : -.12, seg: 3, fold: .45, col: [1.35, 1.25, .85], sway: [.5, .55], taper: q => Math.sin(Math.PI * (.22 + q * .7)) });
      B.birth = .64; B.card(c0.clone().add(v(0, .1, 0)).addScaledVector(out, .02), a, 1.2, .1, .035, 'silk', { bend: 1.2, seg: 2, col: [1, .75, .5], sway: [.6, .8] }); }
    return B.geo(); }
  function tomato(fine) { const B = PB(), H = 1.12, w0 = rr(0, 6), P = Array.from({ length: 7 }, (_, i) => { const t = i / 6, a = w0 + t * 5; return v(Math.cos(a) * .045 * Math.min(1, t * 3), H * t, Math.sin(a) * .045 * Math.min(1, t * 3)); }), at = t => { const q = Math.min(.999, t) * 6, i = Math.floor(q); return P[i].clone().lerp(P[i + 1], q - i); };
    B.kind = 3; B.birth = 0; B.tube([v(.01, 0, 0), v(-.01, 1.32, .015)], .015, .012, B.col('#8a6a45'), B.col('#a5845a'), 5, null, [0, 0]);
    B.kind = 0; B.span = .15; B.tube(P, .013, .006, B.col('#5f7f35'), B.col('#7fa04a'), 5, [0, .5], [0, .35]);
    const n = fine ? 19 : 9; for (let i = 0; i < n; i++) { const t = .03 + i / n * .95, big = .55 + .45 * Math.sin(Math.PI * (.12 + t * .75)); B.birth = i < 2 ? 0 : .04 + t * .5; B.span = .3; B.card(at(t), w0 + i * 2.4 + rr(-.3, .3), rr(.15, .8), .42 * big, .19 * big, 'tomato', { bend: rr(.8, 1.4), seg: fine ? 4 : 2, fold: .2, col: [1, rr(.9, 1.12), 1].map(x => x * rr(.92, 1.12)), sway: [.25, .9], roll: rr(-.3, .3) }); }
    // flowers, then trusses of fruit
    for (let k = 0; k < (fine ? 5 : 3); k++) { const t = .22 + k * .15, a = w0 + k * 2.1 + 1, y = at(t), out = v(Math.sin(a), 0, Math.cos(a)), end = y.clone().addScaledVector(out, .12).add(v(0, -.03, 0)); B.kind = 0; B.birth = .42 + k * .04; B.span = .2; B.tube([y, y.clone().addScaledVector(out, .08).add(v(0, .015, 0)), end.clone().add(v(0, -.05, 0))], .004, .003, B.col('#6f8f3a'), undefined, 4, null, [.3, .6]);
      B.kind = 2; B.birth = .44 + k * .03; B.span = .1; for (let j = 0; j < 2; j++) B.card(end.clone().add(v(rr(-.03, .03), rr(-.03, .02), rr(-.03, .03))), a + j * 2, .4, .05, .025, 'flower', { bend: 0, seg: 1, fold: 0, sway: [.6, .6] });
      const m = fine ? 4 : 2; for (let j = 0; j < m; j++) { const r = rr(.03, .043), f = end.clone().add(v(Math.cos(j * 2.4) * .036, -.03 - j * .032, Math.sin(j * 2.4) * .036)); B.kind = 1; B.birth = .58 + k * .035 + j * .012; B.span = .22; const red = R() < .85 ? '#c92414' : '#e2571c'; B.lathe(f.clone().add(v(0, r, 0)), f, ball(r), B.col(red), fine ? 8 : 6, rr(-.25, .25), rr(0, 6), .6, B.col(red, .9));
        if (fine) { B.kind = 0; for (let q = 0; q < 2; q++) B.card(f.clone().add(v(0, r * .84, 0)), q * 3.1 + j, .1, .026, .009, 'pepper', { bend: .5, seg: 1, fold: 0, sway: [.6, .6] }); } } }
    return B.geo(); }
  function pepper(fine) { const B = PB(), w0 = rr(0, 6); B.span = .2; B.tube([v(0, 0, 0), v(.01, .14, 0), v(-.005, .28, .01)], .014, .01, B.col('#5b7a34'), B.col('#6f8f3a'), 5, [0, .12], [0, .15]); const tips = [];
    for (let k = 0; k < 4; k++) { const a = w0 + k * 1.57, d = v(Math.sin(a), 0, Math.cos(a)), p0 = v(-.005, .24 + k * .02, .01), p1 = p0.clone().addScaledVector(d, .11).add(v(0, .15, 0)), p2 = p1.clone().addScaledVector(d, .1).add(v(0, .2, 0)); B.birth = .16 + k * .03; B.span = .3; B.tube([p0, p1, p2], .008, .004, B.col('#66863a'), undefined, 4, [.14, .42], [.15, .5]); tips.push([p0, p1, p2, a]); }
    B.birth = 0; B.span = .3; for (let i = 0; i < 2; i++) B.card(v(0, .06, 0), w0 + i * 3.1, .5, .13, .045, 'pepper', { bend: .5, seg: 2, sway: [.1, .4] });
    const n = fine ? 15 : 7; for (const [p0, p1, p2, a] of tips) for (let i = 0; i < n; i++) { const t = i / (n - 1), y = t < .5 ? p0.clone().lerp(p1, t * 2) : p1.clone().lerp(p2, t * 2 - 1); B.birth = .1 + t * .5 + R() * .05; B.span = .28; B.card(y, a + i * 2.4 + rr(-.4, .4), rr(.1, .8), rr(.15, .23), rr(.05, .072), 'pepper', { bend: rr(.6, 1.2), seg: 2, fold: .2, col: [rr(.9, 1.1), rr(.95, 1.15), 1], sway: [.35, .9] }); }
    const m = fine ? 10 : 5; for (let i = 0; i < m; i++) { const T = tips[i % 4], y = T[1].clone().lerp(T[2], R() * .8), q = y.clone().add(v(rr(-.05, .05), -.055, rr(-.05, .05))); B.kind = 2; B.birth = .46 + R() * .08; B.span = .08; if (i % 2) B.card(y, i, .2, .035, .018, 'flower', { bend: .5, seg: 1, fold: 0, col: [1.1, 1.3, 2.2], sway: [.5, .5] });
      B.kind = 1; B.birth = .56 + R() * .14; B.span = .22; const L = rr(.045, .066), C = B.col(R() < .85 ? '#c41a10' : '#e8801a'); B.lathe(q.clone().add(v(0, L * .6, 0)), q, [[0, L * .55], [.015, L * .5], [.02, L * .15], [.016, -L * .35], [.007, -L * .85], [0, -L]], C, fine ? 7 : 5, rr(-.3, .3), rr(0, 6), .7); }
    return B.geo(); }
  function cassava(fine) { const B = PB(), w0 = rr(0, 6), stem = (P, b0, b1) => { B.span = .2; B.tube(P, .021, .012, B.col('#8a7a5e'), B.col('#7f9a4c'), 5, [b0, b1], [0, .55]); }, S0 = [v(0, 0, 0), v(.02, .4, .01), v(-.01, .8, .03), v(.015, 1.12, .02)]; stem(S0, 0, .4); const arms = [];
    for (let k = 0; k < 3; k++) { const a = w0 + k * 2.09, d = v(Math.sin(a), 0, Math.cos(a)), P = [S0[3], S0[3].clone().addScaledVector(d, .12).add(v(0, .24, 0)), S0[3].clone().addScaledVector(d, .22).add(v(0, .56, 0))]; stem(P, .4, .7); arms.push(P); }
    const lf = (y, a, b, L, up) => { const d = v(Math.sin(a), 0, Math.cos(a)), e = y.clone().addScaledVector(d, L * .8).add(v(0, L * up, 0)); B.birth = b; B.span = .25; B.tube([y, y.clone().lerp(e, .5).add(v(0, .025, 0)), e], .0045, .003, B.col('#a8432f'), undefined, 3, null, [.4, .8]); const pv = B.pv.length; B.card(e.clone().addScaledVector(d, -.1), a, rr(-.1, .25), .37, .19, 'cassava', { bend: rr(.5, 1), seg: fine ? 4 : 2, fold: .12, col: [rr(.9, 1.1), rr(.95, 1.15), 1], sway: [.7, 1.2], roll: rr(-.25, .25) }); for (let i = pv; i < B.pv.length; i += 3) { B.pv[i] = e.x; B.pv[i + 1] = e.y; B.pv[i + 2] = e.z; } };
    lf(v(0, .06, 0), w0, 0, .12, .5); lf(v(0, .09, 0), w0 + 2.6, 0, .12, .6); const n = fine ? 7 : 4;
    for (let i = 0; i < n; i++) { const t = .35 + i / n * .6; lf(S0[1].clone().lerp(S0[3], t), w0 + i * 2.4, .1 + t * .28, .26, .25); } for (const P of arms) for (let i = 0; i < n; i++) { const t = i / (n - 1); lf(P[0].clone().lerp(P[2], .15 + t * .85), w0 + i * 2.4 + P[2].x * 9, .42 + t * .3, .24 - t * .08, .3 + t * .5); }
    return B.geo(); }
  function yam(fine) { const B = PB(), H = 1.95, w0 = rr(0, 6); B.kind = 3; B.tube([v(0, 0, 0), v(.02, H + .12, .01)], .022, .016, B.col('#7a5c3c'), B.col('#9a7a50'), 6, null, [0, 0]); B.kind = 0;
    for (const s of [1, -1]) { const N = fine ? 26 : 14, P = Array.from({ length: N + 1 }, (_, i) => { const t = i / N, a = w0 + s * t * 15 + (s < 0 ? 2 : 0), r = .034 + .02 * Math.sin(t * 9); return v(Math.cos(a) * r, .02 + H * (s > 0 ? 1 : .82) * t, Math.sin(a) * r); }); B.span = .08; B.tube(P, .0065, .004, B.col('#5d7d33'), B.col('#87a84e'), 4, [0, .72], [0, .2]);
      const n = fine ? 26 : 13; for (let i = 0; i < n; i++) { const t = (i + .4) / n, p0 = P[Math.min(N, Math.round(t * N))], big = .75 + .5 * Math.sin(Math.PI * t); B.birth = i < 2 ? 0 : .03 + t * .68; B.span = .22; B.card(p0, w0 + i * 2.4 * s + rr(-.4, .4), rr(-.1, .5), .19 * big, .088 * big, 'yam', { bend: rr(.9, 1.5), seg: 2, fold: .18, col: [rr(.9, 1.1), rr(.95, 1.15), 1], sway: [.3, 1] }); } }
    return B.geo(); }
  // the secret farm's plant (src/secret.js): a tall fir-shaped bush of fingered leaves, golden heads at the end of every branch
  function gold(fine) { const B = PB(), H = 1.5, w0 = rr(0, 6), S0 = Array.from({ length: 6 }, (_, i) => v(Math.sin(i * 1.7 + w0) * .014, H * i / 5, Math.cos(i * 2.1 + w0) * .014)), at = t => { const q = t * 5, i = Math.min(4, Math.floor(q)); return S0[i].clone().lerp(S0[i + 1], q - i); };
    B.span = .16; B.tube(S0, .02, .007, B.col('#5f7d36'), B.col('#86a64e'), fine ? 6 : 4, [0, .56], [0, .5]);
    const lf = (y, a, b, L, up, k = 1) => { const d = v(Math.sin(a), 0, Math.cos(a)), e = y.clone().addScaledVector(d, L * .45).add(v(0, L * up * .5, 0)); B.kind = 0; B.birth = b; B.span = .22; const pv = B.pv.length; B.card(e.clone().addScaledVector(d, -.12 * k), a, rr(-.05, .4), .34 * k, .165 * k, 'cassava', { bend: rr(.5, 1.1), seg: fine ? 3 : 2, fold: .14, col: [rr(.78, .95), rr(1.0, 1.2), rr(.72, .92)], sway: [.5, 1.1], roll: rr(-.3, .3) }); for (let i = pv; i < B.pv.length; i += 3) { B.pv[i] = y.x; B.pv[i + 1] = y.y; B.pv[i + 2] = y.z; } };
    const head = (y, r, h, b) => { B.kind = 1; B.birth = b; B.span = .26; const P = fine ? [[0, 1], [.34, .86], [.24, .8], [.6, .64], [.46, .58], [.84, .42], [.66, .35], [1, .17], [.78, .08], [.9, -.04], [.4, -.16], [0, -.2]] : [[0, 1], [.42, .74], [.28, .66], [.82, .42], [.52, .32], [1, .1], [0, -.18]]; B.lathe(y, y.clone().add(v(0, h * .1, 0)), P.map(([a, c]) => [a * r, c * h]), B.col(['#c99a2a', '#a9a03c', '#b8892c'][Math.floor(R() * 3)]), fine ? 7 : 6, rr(-.2, .2), rr(0, 6), .7, B.col('#9a7a2a'));
      for (let j = 0; j < (fine ? 6 : 3); j++) { B.kind = 0; B.birth = b + .02; B.span = .2; B.card(y.clone().add(v(0, h * (fine ? .1 : .2) * j, 0)), j * 2.2 + w0, .8, r * 2.9, r * .62, 'pepper', { bend: .3, seg: 1, fold: 0, col: [.9, 1.1, .8], sway: [.8, 1] }); } };
    lf(v(0, .05, 0), w0, 0, .1, .8, .5); lf(v(0, .06, 0), w0 + 3.1, 0, .1, .8, .5);
    const n = fine ? 9 : 6; for (let i = 0; i < n; i++) { const t = .1 + i / n * .74, y = at(t), len = (.46 - .36 * t) * rr(.9, 1.1), b = .06 + t * .46; for (const s of [0, 1]) { const a = w0 + i * 1.57 + s * Math.PI + rr(-.2, .2), d = v(Math.sin(a), 0, Math.cos(a)), e = y.clone().addScaledVector(d, len).add(v(0, len * .62, 0));
        B.kind = 0; B.birth = b; B.span = .24; B.tube([y, y.clone().lerp(e, .55).add(v(0, -.02, 0)), e], .007, .0035, B.col('#6b8c3c'), undefined, 3, [b, b + .16], [.2, .7]); lf(y.clone().lerp(e, .45), a + rr(.7, 1.1), b + .06, .2, .4, .8); lf(y.clone().lerp(e, .5), a - rr(.7, 1.1), b + .07, .2, .4, .8); lf(e, a, b + .1, .16, .7, .85); if (fine) lf(e, a + 2.4, b + .12, .1, .9, .6);
        head(e, .034, .13, .6 + t * .1); } }
    for (let i = 0; i < 4; i++) lf(at(.9), w0 + i * 1.57, .5 + i * .02, .16, .8, .7); head(at(1), .055, .3, .62); return B.geo(); }
  const MK = { maize, tomato, pepper, cassava, yam, gold };
  // how tall and wide a plant stands at each point of its life
  const SH = 'float gz=a.x; float hs=mix(.30,1.,smoothstep(0.,.72,gz)), ws=mix(.42,1.,smoothstep(0.,.6,gz));';
  function shade(m, inst, depth) {
    m.onBeforeCompile = s => { s.uniforms.cT = wind; if (!inst) s.uniforms.cA = { value: m.userData.A };
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec3 gpv; attribute vec4 gro; uniform float cT; ${inst ? 'attribute vec4 iA;' : 'uniform vec4 cA;'} varying vec3 vCr;`)
        .replace('#include <begin_vertex>', `vec4 a=${inst ? 'iA' : 'cA'}; ${SH}
        float k=smoothstep(gro.x,gro.x+gro.y,gz); float fr=step(.5,gro.w)*step(gro.w,1.5), fl=step(1.5,gro.w)*step(gro.w,2.5), st=step(2.5,gro.w);
        k*=mix(1.,(1.-smoothstep(.15,.3,a.z+(fract(sin(dot(gpv,vec3(12.9,78.2,37.7)))*437.)-.5)*.25)),fr); k*=mix(1.,1.-smoothstep(.62,.74,gz),fl); k=mix(k,step(.12,gz),st);
        vec3 pv=gpv*vec3(ws,hs,ws); vec3 transformed=mix(pv+(position-gpv)*k*mix(vec3(ws),vec3(1.),fr), position*vec3(1.,k,1.), st);
        float sw=gro.z*(1.-st); vec3 wp=vec3(0.);
        #ifdef USE_INSTANCING
          wp=instanceMatrix[3].xyz;
        #endif
        wp+=(modelMatrix*vec4(${inst ? '0.,0.,0.' : 'position'},1.)).xyz;
        float w1=sin(cT*1.3+wp.x*.35+wp.z*.27), w2=sin(cT*3.7+wp.x*1.9+a.w*6.+position.y*4.), w3=sin(cT*7.3+position.x*21.+position.z*17.+a.w*9.);
        transformed.xz+=vec2(.045,.03)*sw*sw*(.7+w1*.8+w2*.45)*hs; transformed.y+=.008*sw*w3;
        transformed.y-=a.y*sw*.17*hs*k; transformed.xz=mix(transformed.xz,pv.xz,a.y*sw*.22*(1.-fr)); vCr=vec3(fr*(1.-smoothstep(.8,.97,gz+(fract(gpv.y*7.+a.w)-.5)*.1)),a.y*(1.-fr)*(1.-st),max(fr,st));`);
      if (depth) return;
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCr;').replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb*=mix(vec3(.88,.80,.66),vec3(1.),vCr.z); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.26,.035)*(.6+dot(diffuseColor.rgb,vec3(.5))),vCr.x); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.5,.45,.05)))*vec3(1.75,1.25,.5),vCr.y*.62);`)
        .replace('#include <normal_fragment_begin>', ONEFACE)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.32,vCr.z*(1.-vCr.y)*step(.5,vCr.z));')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*.12*(1.-vCr.z);'); };
    m.customProgramCacheKey = () => 'crop' + (inst ? 1 : 0) + (depth ? 'd' : ''); return m; }
  const ONEFACE = THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0');
  const mat = (inst, A) => { const m = new THREE.MeshStandardMaterial({ map: TEX, vertexColors: true, alphaTest: .42, side: THREE.DoubleSide, roughness: .72 }); if (A) m.userData.A = new THREE.Vector4(...A); return shade(m, inst, false); };
  const dep = (inst, A) => { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: TEX, alphaTest: .42, side: THREE.DoubleSide }); if (A) m.userData.A = new THREE.Vector4(...A); return shade(m, inst, true); };

  // where the plants of a bed stand (x along the bed, z across), from the bed's middle
  const spots = {}; function spotsOf(k) { return spots[k] || (spots[k] = ROWS.flatMap((z, r) => Array.from({ length: PER_ROW[k] }, (_, i) => ({ x: -BED.w / 2 + BED.w * (i + .5 + (r % 2 ? .12 : -.12)) / PER_ROW[k], z, y: .17, r: h2(i * 3.1 + r, r * 7.7 + i) * 6.28, s: .88 + .24 * h2(r * 5.3, i * 2.9 + 1), id: h2(i + 11, r + 5) })))); }

  // ---- your own beds: one batch for each crop, every plant with its own growth
  const LIVE = {}, _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new V3(), _s = new V3(), UP = new V3(0, 1, 0);
  function live(k, scene, beds) { if (LIVE[k]) return LIVE[k]; seed = 31 + k.length * 17; const g = MK[k](!o.lite), n = spotsOf(k).length * beds, me = new THREE.InstancedMesh(g, mat(true), n), A = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); A.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', A); me.customDepthMaterial = dep(true);
    me.castShadow = me.receiveShadow = true; me.frustumCulled = false; me.layers.set(1); me.count = 0; scene.add(me); return LIVE[k] = { me, A, n }; }
  // plants: [{x,z,y,ry,sc,g,th,pk,id,lift}] in the world, the whole list for this crop (only when something changed)
  function show(k, list, scene, beds) { if (!list.length && !LIVE[k]) return; const L = live(k, scene, beds); let i = 0; for (const p of list) { if (i >= L.n) break; L.me.setMatrixAt(i, _m.compose(_p.set(p.x, (p.y || 0) + (p.lift || 0), p.z), _q.setFromAxisAngle(UP, p.ry), _s.setScalar(p.sc))); L.A.setXYZW(i, p.g, p.th, p.pk, p.id); i++; }
    L.me.count = i; L.me.visible = i > 0; L.me.instanceMatrix.needsUpdate = true; L.A.needsUpdate = true; }

  // ---- everybody else's fields: a whole bed of one crop as one model, at a fixed age (for the game's CullSet)
  const FIELD = {};
  function field(k, g) { const key = k + g; if (FIELD[key]) return FIELD[key]; const mk = near => { seed = 97 + k.length * 13; const G = MK[k](false), P = G.attributes, fat = near === 1 ? 1 : near ? 1.45 : 2.3, S = spotsOf(k).filter((_, i) => near === 1 || (near ? i % 3 === (Math.floor(i / PER_ROW[k]) & 1) : i % 7 === 2)), nv = P.position.count, out = {}, ix = [];
      for (const n of ['position', 'normal', 'uv', 'color', 'gpv', 'gro']) out[n] = new Float32Array(P[n].array.length * S.length);
      S.forEach((s, j) => { _q.setFromAxisAngle(UP, s.r); _m.compose(_p.set(0, 0, 0), _q, _s.setScalar(1)); for (const n of ['position', 'normal', 'uv', 'color', 'gpv', 'gro']) out[n].set(P[n].array, j * P[n].array.length); for (let i = 0; i < nv; i++) for (const n of ['position', 'normal', 'gpv']) { const o2 = (j * nv + i) * 3; _p.fromArray(P[n].array, i * 3).applyMatrix4(_m); out[n][o2] = _p.x; out[n][o2 + 1] = _p.y; out[n][o2 + 2] = _p.z; } for (const q of G.index.array) ix.push(q + j * nv); });
      // grown to this age here, once: no work for the phone later
      const hs = .3 + .7 * THREE.MathUtils.smoothstep(g, 0, .72), ws = .42 + .58 * THREE.MathUtils.smoothstep(g, 0, .6); S.forEach((s, j) => { for (let i = 0; i < nv; i++) { const a = j * nv + i, b = a * 3, kd = out.gro[a * 4 + 3]; let e = THREE.MathUtils.smoothstep(g, out.gro[a * 4], out.gro[a * 4] + out.gro[a * 4 + 1]); if (kd === 2) e *= g > .7 ? 0 : 1; const f = kd === 1 ? 1 : ws;
            for (let c = 0; c < 3; c++) { const pv = out.gpv[b + c], q = out.position[b + c]; let r = kd === 3 ? (g > .12 ? q : 0) : pv * (c === 1 ? hs : ws) + (q - pv) * e * f; r *= s.s * (c === 1 ? 1 : fat); out.position[b + c] = r + (c === 0 ? s.x : c === 2 ? s.z : s.y); }
            if (kd === 1) { const u = 1 - THREE.MathUtils.smoothstep(g, .8, .97); out.color[b] += (.1 - out.color[b]) * u; out.color[b + 1] += (.26 - out.color[b + 1]) * u; out.color[b + 2] += (.035 - out.color[b + 2]) * u; } } });
      const O = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'color']) O.setAttribute(n, new THREE.BufferAttribute(out[n], 3)); O.setAttribute('uv', new THREE.BufferAttribute(out.uv, 2)); const sw = new Float32Array(nv * S.length); for (let i = 0; i < sw.length; i++) sw[i] = out.gro[i * 4 + 3] === 3 ? 0 : out.gro[i * 4 + 2]; O.setAttribute('sway', new THREE.BufferAttribute(sw, 1)); const X = out.position, keep = [], ax = new V3(), bx = new V3(), cx = new V3(); for (let i = 0; i < ix.length; i += 3) { ax.fromArray(X, ix[i] * 3); bx.fromArray(X, ix[i + 1] * 3).sub(ax); cx.fromArray(X, ix[i + 2] * 3).sub(ax); if (bx.cross(cx).lengthSq() > 1e-11) keep.push(ix[i], ix[i + 1], ix[i + 2]); }   // leaves not born yet cost nothing
      O.setIndex(keep); O.computeBoundingSphere(); return O; };
    if (!FM) { FM = new THREE.MeshStandardMaterial({ map: TEX, vertexColors: true, alphaTest: .42, side: THREE.DoubleSide, roughness: .75 }); FM.customProgramCacheKey = () => 'cropf'; FM.onBeforeCompile = s => { s.uniforms.cT = wind; s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', ONEFACE).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*.08;').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb*=mix(vec3(.88,.80,.66),vec3(1.),step(diffuseColor.g,diffuseColor.r));'); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float sway; uniform float cT;').replace('#include <begin_vertex>', `vec3 transformed=position; vec3 wp=position;
        #ifdef USE_INSTANCING
          wp+=instanceMatrix[3].xyz;
        #endif
        transformed.xz+=vec2(.045,.03)*sway*sway*(.7+sin(cT*1.3+wp.x*.35+wp.z*.27)*.8+sin(cT*3.7+wp.x*1.9+wp.y*4.)*.45);`); }; }
    return FIELD[key] = { geo: mk(1), mat: FM, geo1: mk(2), mat1: FM, geo2: mk(0) }; } let FM = null;

  // ---------------------------------------------------------------- the soil: four rough ridges with clods; water darkens it where it lands
  const soilTex = (() => { const L = new THREE.TextureLoader(), t = (f, s) => { const x = L.load(f); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 4; if (s) x.colorSpace = THREE.SRGBColorSpace; return x; }; const url = o.url || (p => p); return { c: t(url('assets/models/ground_laterite.jpg'), 1), n: t(url('assets/models/ground_laterite_n.jpg')) }; })();
  const ridge = (x, z, sd) => { const ex = Math.min(1, (BED.w / 2 + .12 + .1 * noise(z * 3 + sd, sd) - Math.abs(x)) / .34); if (ex <= 0) return 0; let h = 0; for (let r = 0; r < 4; r++) { const wob = .05 * (noise(x * 1.7 + r * 9, sd + r) - .5), d = Math.abs(z - ROWS[r] - wob) / .35; if (d < 1) h = Math.max(h, (.5 + .5 * Math.cos(Math.PI * d)) * (.17 + .06 * noise(x * 2.2 + sd, r * 3))); } return h * Math.sin(ex * Math.PI / 2); };
  let soilM = null; function soilMat() { if (soilM) return soilM; soilM = new THREE.MeshStandardMaterial({ map: soilTex.c, normalMap: soilTex.n, normalScale: new THREE.Vector2(1.5, 1.5), vertexColors: true, roughness: .97 }); soilM.customProgramCacheKey = () => 'soil';
    soilM.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float wet; varying float vWet;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vWet=wet;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vWet;').replace('#include <color_fragment>', '#include <color_fragment>\n float wk=clamp(vWet*1.15-(diffuseColor.r*.5),0.,1.)*step(.001,vWet); diffuseColor.rgb*=mix(vec3(1.),vec3(.47,.36,.29),wk);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.82,wk);'); }; return soilM; }
  function soil(sd, plain) { const nx = plain === 2 ? 10 : low || plain ? 30 : 64, nz = plain === 2 ? 18 : low || plain ? 28 : 56, w = BED.w / 2 + .3, d = BED.d / 2 + .25, p = [], c = [], uv = [], ix = [], C = new THREE.Color(), top = new THREE.Color('#a8785a'), lowc = new THREE.Color('#6a4632');
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = -w + 2 * w * i / nx, z = -d + 2 * d * j / nz, h = ridge(x, z, sd), e = Math.min(1, Math.min(w - Math.abs(x), d - Math.abs(z)) / .28), cl = (noise(x * 9 + sd, z * 9) - .5) * .035 + (noise(x * 21, z * 21 + sd) - .5) * .02; p.push(x, e <= 0 ? -.05 : h + (.012 + cl) * Math.min(1, e * 1.5) - .05 * Math.pow(1 - e, 2), z); C.copy(lowc).lerp(top, Math.min(1, h * 4.4)).multiplyScalar(.82 + .36 * noise(x * 4 + sd, z * 4)); c.push(C.r, C.g, C.b); uv.push((x + sd * 1.3) * .42, z * .42); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; ix.push(a, b, b + 1, a, b + 1, a + 1); }
    // loose clods and stones lying on it
    const ico = new THREE.IcosahedronGeometry(1, 0).attributes.position; for (let k = 0; k < (plain === 2 ? 0 : low || plain ? 20 : 90); k++) { const x = (h2(k, sd) - .5) * (BED.w - .1), z = (h2(sd, k + 3) - .5) * (BED.d - .3), y = ridge(x, z, sd), r = .018 + .04 * Math.pow(h2(k, k + sd), 2), b = p.length / 3, sh = .7 + .5 * h2(k + 5, sd); for (let i = 0; i < ico.count; i++) { p.push(x + ico.getX(i) * r * 1.2, y + r * .35 + ico.getY(i) * r * .75, z + ico.getZ(i) * r); C.copy(top).multiplyScalar(sh * (.8 + .2 * ico.getY(i))); c.push(C.r, C.g, C.b); uv.push(x + ico.getX(i) * .05, z + ico.getZ(i) * .05); ix.push(b + i); } }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); const W = new THREE.BufferAttribute(new Float32Array(p.length / 3), 1); W.setUsage(THREE.DynamicDrawUsage); G.setAttribute('wet', W); G.setIndex(ix); G.computeVertexNormals(); return G; }
  function soilMesh(sd) { const m = new THREE.Mesh(soil(sd), soilMat()); m.castShadow = false; m.receiveShadow = true; m.layers.set(1); return m; }
  // water landing at x,z (bed's own metres), r wide; or the whole bed to one wetness
  function wetAt(m, x, z, r, k) { const P = m.geometry.attributes.position, W = m.geometry.attributes.wet; for (let i = 0; i < W.count; i++) { const dx = P.getX(i) - x, dz = P.getZ(i) - z, d = dx * dx + dz * dz; if (d < r * r) W.array[i] = Math.min(1, W.array[i] + k * (1 - d / (r * r))); } W.needsUpdate = true; }
  function wetAll(m, w) { const W = m.geometry.attributes.wet; let ch = false; for (let i = 0; i < W.count; i++) if (Math.abs(W.array[i] - w) > .004) { W.array[i] = w; ch = true; } if (ch) W.needsUpdate = true; }
  let sf = null; const soilField = () => sf || (sf = { geo: soil(3, true), mat: soilMat(), geo1: soil(3, 2), mat1: soilMat() });

  return { wind, tick: dt => { wind.value += dt; }, show, field, spotsOf, soilMesh, soilField, wetAt, wetAll, ridge, tex: TEX, live: LIVE };
}
