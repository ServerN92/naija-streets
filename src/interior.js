/* ================= THE INSIDE OF YOUR HOUSE: floors, ceilings, doors, curtains, lights and the colour of the walls =================
   The estate houses come as bare walls (int_est_<type>_<floor>.glb) with their plan (int_est.json: rooms, and "open": every door and
   window). This file dresses them from the plan, so all ten house types on every floor get the same care:
   - wall paint: one material for all walls that looks up, in a small picture of the plan, which room it stands in: its colour and its
     finish (paint, tiles, wood slats, panels, wallpaper, brick). Changing a colour only rewrites that small picture.
   - floors per kind of room (marble, wood planks, small tiles, carpet), ceilings with a raised middle and hidden warm light,
     spotlights, door leaves and frames, curtains, chandeliers, ceiling fans (they turn), AC units, pictures (int_fix.glb).
   Kept in your life record: paint {house: {"<floor>:<room>" or "<floor>:<room>:<side>": "rrggbb<finish>"}}. */
export const PAINTS = [['Warm white', 'f4efe6'], ['Pure white', 'fbfbf9'], ['Cream', 'efe2c6'], ['Sand', 'd9c3a0'], ['Greige', 'c9bfb2'], ['Light grey', 'c8ccd0'], ['Charcoal', '3c4046'], ['Black', '1d1e21'],
  ['Terracotta', 'b8623c'], ['Clay pink', 'd8a28c'], ['Blush', 'edc9c2'], ['Wine', '6b1f2e'], ['Mustard', 'd2a03a'], ['Sun yellow', 'f2cf63'], ['Orange', 'e07b32'], ['Red', 'b5302a'],
  ['Sage', 'a9b79a'], ['Naija green', '1f7a4a'], ['Forest', '24463a'], ['Mint', 'c4e2d1'], ['Sky', 'a9cfe4'], ['Ocean', '2f7290'], ['Navy', '22304f'], ['Royal blue', '3150b8'],
  ['Lavender', 'c9bfe0'], ['Purple', '5b3b82'], ['Chocolate', '5a3d2b'], ['Gold', 'b8924a'], ['Rose pink', 'e79ab8'], ['Hot pink', 'dc4f8c']];
export const FINISHES = ['Smooth', 'Panels', 'Wood slats', 'Tiles', 'Wallpaper', 'Brick'];
const WET = { bath: 1, toilet: 1, laundry: 1 }, SIDES = ['N', 'S', 'W', 'E'];
// what a room looks like before you touch it: [wall colour, finish]
const BASE = { living: 'efe8dc0', dining: 'e3d9c90', kitchen: 'eef0ee0', foyer: 'f1ebe00', stair: 'f1ebe00', hall: 'f1ebe00', bed: 'dcd6cb0', master: 'cfc6ba0', walkin: 'e8e0d40', bath: 'e6e4df3', toilet: 'd5dcd93', laundry: 'eef0ef3', store: 'e9e4da0',
  gym: 'c8ccd00', study: '3f4f4a1', family: 'e2dccf0', lounge: 'e2d5c30', cinema: '2a2733' + '1', bar: '3a2d28' + '1', void: 'efe8dc0' };
const FEATURE = { living: ['9a7350', 2], master: ['7d6a58', 1], dining: ['24463a', 1], lounge: ['9a7350', 2], family: ['a9b79a', 1], bed: ['a88f78', 1] };   // the longest clean wall
const FLOOR = { living: 'marble', dining: 'marble', foyer: 'marble', stair: 'marble', hall: 'marble', lounge: 'wood', family: 'wood', bed: 'wood', master: 'wood', study: 'wood', walkin: 'wood', kitchen: 'stone', gym: 'rubber', cinema: 'carpet', bar: 'wood', bath: 'tile', toilet: 'tile', laundry: 'tile', store: 'tile' };
const CLOTH = { living: 0xcdbb9d, dining: 0x6f7f6d, family: 0xb9895f, lounge: 0xb08a5e, bed: 0x8fa0ab, master: 0x6d5a4c, study: 0x3a4b46, foyer: 0xd9cbb2, cinema: 0x4a1f2a, bar: 0x5a3b28 };

export function createInterior(A) {
  const { THREE } = A, TEX = {}; let fixP = null;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  function fix() { if (!fixP) { fixP = A.glb('int_fix').then(g => { const F = {}; g.scene.updateMatrixWorld(true); g.scene.traverse(o => { const m = /^FIX_([a-z0-9]+)/.exec(o.name || ''); if (m && !F[m[1]]) F[m[1]] = o; }); return F; }); fixP.catch(() => { fixP = null; }); } return fixP; }
  const rnd = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

  // ---------------------------------------------------------------- floor pictures, drawn once
  function floorTex(k) {
    if (TEX[k]) return TEX[k]; const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), R = rnd(k.length * 97 + 11); let size = 2.4;
    const speck = (n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${R() > .5 ? '255,255,255' : '0,0,0'},${a * R()})`; g.fillRect(R() * N, R() * N, 1 + R() * 2, 1 + R() * 2); } };
    if (k === 'marble' || k === 'stone') { const n = 2, t = N / n, b = k === 'marble' ? [216, 205, 188] : [158, 153, 145]; size = k === 'marble' ? 2.4 : 1.6;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const d = (R() - .5) * 8; g.save(); g.beginPath(); g.rect(i * t, j * t, t, t); g.clip(); g.fillStyle = `rgb(${b.map(v => v + d | 0)})`; g.fillRect(i * t, j * t, t, t);
          for (let q = 0; q < 26; q++) { const x = i * t + R() * t, y = j * t + R() * t, r = 30 + R() * 70, G = g.createRadialGradient(x, y, 0, x, y, r), w = R() > .5; G.addColorStop(0, w ? 'rgba(255,252,246,.22)' : 'rgba(150,138,120,.12)'); G.addColorStop(1, 'rgba(200,190,170,0)'); g.fillStyle = G; g.fillRect(x - r, y - r, r * 2, r * 2); }
          for (let q = 0; q < (k === 'marble' ? 7 : 3); q++) { let x = i * t + R() * t, y = j * t + R() * t, a = R() * 6.28; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 22; s++) { a += (R() - .5) * .9; x += Math.cos(a) * 14; y += Math.sin(a) * 14; g.lineTo(x, y); } g.strokeStyle = `rgba(${q % 3 ? '122,106,88' : '168,118,56'},${.2 + R() * .32})`; g.lineWidth = .6 + R() * 1.6; g.stroke(); }
          g.restore(); g.strokeStyle = 'rgba(120,110,98,.55)'; g.lineWidth = 1.4; g.strokeRect(i * t, j * t, t, t); } }
    else if (k === 'wood') { size = 3; const rows = 16, h = N / rows; for (let j = 0; j < rows; j++) { let x = -R() * 240; while (x < N) { const w = 200 + R() * 150, s = .9 + R() * .18, b = [146 * s, 104 * s, 70 * s]; for (const ox of [0, N]) { g.fillStyle = `rgb(${b.map(v => v | 0)})`; g.fillRect(x + ox - (x + ox > N ? N : 0), j * h, w, h); }
            g.save(); g.beginPath(); g.rect(x, j * h, w, h); g.clip(); for (let q = 0; q < 16; q++) { const y = j * h + R() * h; g.strokeStyle = `rgba(${R() > .4 ? '70,42,22' : '214,168,116'},${.08 + R() * .2})`; g.lineWidth = .5 + R() * 1.8; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + w * .3, y + (R() - .5) * 12, x + w * .6, y + (R() - .5) * 12, x + w, y + (R() - .5) * 6); g.stroke(); } g.restore();
            g.fillStyle = 'rgba(38,22,12,.6)'; g.fillRect(x, j * h, 1.4, h); x += w; } g.fillStyle = 'rgba(38,22,12,.6)'; g.fillRect(0, j * h, N, 1.4); } }
    else if (k === 'tile') { size = 1.5; const n = 5, t = N / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const d = 206 + R() * 16; g.fillStyle = `rgb(${d | 0},${d + 2 | 0},${d | 0})`; g.fillRect(i * t, j * t, t, t); g.strokeStyle = 'rgba(120,124,124,.75)'; g.lineWidth = 2; g.strokeRect(i * t, j * t, t, t); } speck(900, .1); }
    else if (k === 'carpet') { size = 1.6; g.fillStyle = '#4b2331'; g.fillRect(0, 0, N, N); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${R() > .5 ? '150,90,105' : '20,8,14'},.22)`; g.fillRect(R() * N, R() * N, 2, 3); } }
    else { size = 2; g.fillStyle = '#2f3236'; g.fillRect(0, 0, N, N); speck(5000, .4); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 2; g.strokeRect(0, 0, N, N); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return (TEX[k] = { t, size }); }
  const ROUGH = { marble: .16, stone: .3, wood: .42, tile: .25, carpet: .98, rubber: .85 };
  // soft shade where floors and ceilings meet the walls (aRect = the room's four sides); glow = hidden light round the raised ceiling
  function shade(m, glow) { m.onBeforeCompile = s => { s.vertexShader = 'attribute vec4 aRect; varying vec4 vR; varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vR=aRect; vW=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = 'varying vec4 vR; varying vec3 vW;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n float dA=min(vW.x-vR.x,vR.z-vW.x), dB=min(vW.z-vR.y,vR.w-vW.z); diffuseColor.rgb*=mix(.62,1.,smoothstep(-.05,.6,dA))*mix(.62,1.,smoothstep(-.05,.6,dB));`)
        .replace('#include <emissivemap_fragment>', glow ? '#include <emissivemap_fragment>\n totalEmissiveRadiance+=vec3(1.,.74,.44)*(exp(-max(0.,dA)*2.6)+exp(-max(0.,dB)*2.6))*.62;' : '#include <emissivemap_fragment>'); }; m.customProgramCacheKey = () => 'intshade' + (glow ? 1 : 0); return m; }
  // the paint: colour and finish from the plan picture
  function paintMat(U) { const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .82, envMapIntensity: .7 }); m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
      s.vertexShader = 'varying vec3 vW; varying vec3 vWN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW=(modelMatrix*vec4(position,1.)).xyz; vWN=normalize(mat3(modelMatrix)*normal);');
      s.fragmentShader = `uniform sampler2D uP; uniform sampler2D uR; uniform vec4 uB; uniform float uH; varying vec3 vW; varying vec3 vWN;
float band(float x,float w){ float f=fract(x), a=fwidth(x)*1.2; return smoothstep(0.,a+w,f)*smoothstep(0.,a+w,1.-f); }
float h21(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
 { vec3 n=normalize(vWN); vec2 q=vW.xz+n.xz*.16; vec2 uv=(q-uB.xy)/uB.zw; vec2 qd=abs(n.x)>.5?vec2(n.x>0.?0.:.5,.5):vec2(n.z>0.?0.:.5,0.); vec4 c=texture2D(uP,uv*.5+qd), r=texture2D(uR,uv); float y=vW.y;
   if(abs(n.y)>.5||c.a<.02){ diffuseColor.rgb=vec3(.86,.84,.8); }
   else { bool ax=abs(n.x)>.5; float u=ax?vW.z:vW.x, lo=ax?r.y:r.x, hi=ax?r.w:r.z, L=max(.5,hi-lo), t=u-lo, k=floor(c.a*255./20.-.5+.001); vec3 col=c.rgb; float sh=1.;
     if(k<.5) sh=1.;
     else if(k<1.5){ float n1=max(1.,floor(L/1.05+.5)), w=L/n1, px=abs(fract(t/w)-.5)*w, a1=w*.5-.13; float yy=y<1.05?abs(y-.58):abs(y-1.98), hh=y<1.05?.3:.76; float e=max(px-a1,yy-hh); float f=fwidth(e)+.004; sh=1.-.2*(1.-smoothstep(.008,.008+f,abs(e)))+.13*(1.-smoothstep(.006,.006+f,abs(e-.017))); sh*=1.-.22*(1.-smoothstep(.006,.014,abs(y-1.05))); }
     else if(k<2.5){ float f=fract(t/.085); sh=mix(.34,1.,smoothstep(.02,.16,f)*smoothstep(.02,.16,1.-f-.12)); float id=floor(t/.085); col*=.86+.28*h21(vec2(id,3.)); col*=.94+.1*sin(y*5.+id*2.3+sin(y*13.+id)*1.2); }
     else if(k<3.5){ vec2 g=vec2(t/.6,y/.3); float b=band(g.x,.006)*band(g.y,.012); sh=mix(.72,1.,b); col*=.97+.06*h21(floor(g)); }
     else if(k<4.5){ vec2 g=vec2(t/.42,y/.42); g.x+=.5*mod(floor(g.y),2.); vec2 p=fract(g)-.5; float a=atan(p.y,p.x), d=length(p); float m1=1.-smoothstep(.0,.02,abs(d-(.3+.08*cos(a*8.)))-.012), m2=1.-smoothstep(0.,.02,d-.09-.03*cos(a*6.)); float lum=dot(col,vec3(.3,.6,.1)); col=mix(col,lum>.4?col*.72:col*1.7+.03,clamp(m1+m2,0.,1.)*.75); }
     else { vec2 g=vec2(t/.24,y/.085); g.x+=.5*mod(floor(g.y),2.); float b=band(g.x,.03)*band(g.y,.08); col=mix(vec3(.78,.75,.7),col*(.78+.4*h21(floor(g))),b); }
     float d=min(t,hi-u); sh*=mix(.66,1.,smoothstep(-.02,.65,d))*mix(.7,1.,smoothstep(0.,.55,y))*mix(.86,1.,smoothstep(0.,.5,uH-y)); diffuseColor.rgb=col*sh; } }`); }; m.customProgramCacheKey = () => 'intpaint'; return m; }

  const roomRects = (info, fl) => info.rooms.filter(r => r[0] === fl).map(r => ({ id: r[1], kind: r[2], x0: Math.min(r[3], r[5]), z0: Math.min(r[4], r[6]), x1: Math.max(r[3], r[5]), z1: Math.max(r[4], r[6]) }));
  const roomAt = (D, x, z) => D.rooms.find(r => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) || null;
  // the clean stretches of one side of a room (no door, no window)
  function freeRuns(D, r, side) { const ax = side === 'N' || side === 'S', c = side === 'N' ? r.z0 : side === 'S' ? r.z1 : side === 'W' ? r.x0 : r.x1; let a = ax ? r.x0 : r.z0, b = ax ? r.x1 : r.z1; const H = D.open.filter(o => (o[1] === 'x') === ax && Math.abs(o[2] - c) < .2 && o[4] > a && o[3] < b).sort((p, q) => p[3] - q[3]); const out = []; let q = a + .12;
    for (const o of H) { if (o[3] - .15 > q) out.push([q, o[3] - .15]); q = Math.max(q, o[4] + .15); } if (b - .12 > q) out.push([q, b - .12]); return out.map(([u, v]) => ({ side, ax, c, u, v, len: v - u })); }
  const inward = side => side === 'N' ? [0, 1] : side === 'S' ? [0, -1] : side === 'W' ? [1, 0] : [-1, 0];

  // ---------------------------------------------------------------- the plan picture (12 cm a pixel), once for each way a wall can face (N S / W E): colours and finishes
  function repaint(D, paint) {
    const { w, h, P, x0, z0, rooms, fl } = D, d = P.image.data; D.paint = paint || {}; d.fill(0); const S = 1 / 8;
    const look = (r, side) => { const p = D.paint, a = p[`${fl}:${r.id}:${side}`] || p[`${fl}:${r.id}`]; if (a) return a; const f = D.feature[r.id]; return f && f.side === side ? f.v : BASE[r.kind] || BASE.hall; };
    for (const r of rooms) { const L = {}; for (const s of SIDES) { const v = look(r, s); L[s] = [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16), ((+v[6] || 0) + 1) * 20]; }
      for (let j = Math.max(0, Math.floor((r.z0 - z0) / S)); j < Math.min(h, Math.ceil((r.z1 - z0) / S)); j++) for (let i = Math.max(0, Math.floor((r.x0 - x0) / S)); i < Math.min(w, Math.ceil((r.x1 - x0) / S)); i++) {
        const x = x0 + (i + .5) * S, z = z0 + (j + .5) * S; if (x < r.x0 || x > r.x1 || z < r.z0 || z > r.z1) continue; for (let k = 0; k < 4; k++) d.set(L[SIDES[k]], ((j + (k > 1 ? h : 0)) * w * 2 + i + (k % 2 ? w : 0)) * 4); } }
    P.needsUpdate = true;
  }

  // ---------------------------------------------------------------- dressing one storey
  function boxes() { const pos = [], nor = [], idx = []; return { add(x, y, z, w, h, d) { const g = new THREE.BoxGeometry(w, h, d), o = pos.length / 3, p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z); nor.push(n.getX(i), n.getY(i), n.getZ(i)); } for (const k of g.index.array) idx.push(k + o); },
      mesh(m) { if (!idx.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); const q = new THREE.Mesh(g, m); q.receiveShadow = true; return q; } }; }
  function plates(up) { const pos = [], uv = [], rc = [], nor = [], idx = []; return { n: 0, add(x0, z0, x1, z1, y, r, size) { const o = pos.length / 3; pos.push(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1); for (const [u, v] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) { uv.push(u / size, v / size); rc.push(r.x0, r.z0, r.x1, r.z1); nor.push(0, up ? 1 : -1, 0); } idx.push(...(up ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]).map(k => k + o)); this.n++; },
      mesh(m) { if (!this.n) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aRect', new THREE.Float32BufferAttribute(rc, 4)); g.setIndex(idx); const q = new THREE.Mesh(g, m); q.receiveShadow = up; return q; } }; }
  function dress(R, info, fl, paint) {
    if (R.dress) { repaint(R.dress, paint); return R.dress; }
    const rooms = roomRects(info, fl), open = (info.open || []).filter(o => o[0] === fl), x0 = Math.min(...rooms.map(r => r.x0)) - .5, z0 = Math.min(...rooms.map(r => r.z0)) - .5, w = Math.ceil((Math.max(...rooms.map(r => r.x1)) + .5 - x0) * 8), h = Math.ceil((Math.max(...rooms.map(r => r.z1)) + .5 - z0) * 8);
    const D = R.dress = { bare: info.key === 'RESTO', rooms, open, fl, x0, z0, w, h, feature: {}, fans: [], high: new THREE.Group(), low: new THREE.Group() }, S = R.scene; S.add(D.high, D.low);
    const P = D.P = new THREE.DataTexture(new Uint8Array(w * h * 16), w * 2, h * 2, THREE.RGBAFormat); P.colorSpace = THREE.SRGBColorSpace; P.magFilter = P.minFilter = THREE.NearestFilter;
    const rd = new Float32Array(w * h * 4); for (const r of rooms) for (let j = Math.floor((r.z0 - z0) * 8); j < Math.ceil((r.z1 - z0) * 8); j++) for (let i = Math.floor((r.x0 - x0) * 8); i < Math.ceil((r.x1 - x0) * 8); i++) { const x = x0 + (i + .5) / 8, z = z0 + (j + .5) / 8; if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) rd.set([r.x0, r.z0, r.x1, r.z1], (j * w + i) * 4); }
    const Q = new THREE.DataTexture(rd, w, h, THREE.RGBAFormat, THREE.FloatType); Q.magFilter = Q.minFilter = THREE.NearestFilter; Q.needsUpdate = true;
    for (const r of rooms) { const f = FEATURE[r.kind]; if (!f) continue; const L = SIDES.flatMap(s => freeRuns(D, r, s)).filter(q => q.len > .55 * (q.ax ? r.x1 - r.x0 : r.z1 - r.z0) && !D.open.some(o => o[8] && (o[1] === 'x') === q.ax && Math.abs(o[2] - q.c) < .2 && o[4] > (q.ax ? r.x0 : r.z0) && o[3] < (q.ax ? r.x1 : r.z1))).sort((a, b) => b.len - a.len)[0]; if (L) D.feature[r.id] = { side: L.side, v: f[0] + f[1] }; }
    const H = 3.6, pm = paintMat({ uP: { value: P }, uR: { value: Q }, uB: { value: new THREE.Vector4(x0, z0, w / 8, h / 8) }, uH: { value: 3.3 } }); repaint(D, paint);
    for (const q of R.walls || []) q.o.traverse(o => { if (!o.isMesh) return; const one = m => { const n = m.name || ''; if (/_Wall_/.test(n)) return pm; if (/Glass/.test(n)) { m.transparent = true; m.opacity = .16; m.depthWrite = false; m.roughness = .05; } return m; }; o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material); });
    // floors
    const F = {}; for (const r of rooms) { if (r.kind === 'void' || (r.kind === 'stair' && fl > 0)) continue; const k = FLOOR[r.kind] || 'marble'; (F[k] = F[k] || plates(true)).add(r.x0, r.z0, r.x1, r.z1, .012, r, floorTex(k).size); }
    for (const [k, p] of Object.entries(F)) D.low.add(p.mesh(shade(new THREE.MeshStandardMaterial({ map: floorTex(k).t, roughness: ROUGH[k], envMapIntensity: k === 'marble' ? 1.1 : .7 }))));
    // looking down the stairs or over the rail from upstairs: the storey below has a floor and walls too
    if (fl > 0) { const low = plates(true), side = boxes(); for (const r of rooms) { if (r.kind !== 'void' && r.kind !== 'stair') continue; low.add(r.x0 - .1, r.z0 - .1, r.x1 + .1, r.z1 + .1, -3.58, r, floorTex('marble').size); const mx = (r.x0 + r.x1) / 2, mz = (r.z0 + r.z1) / 2, W = r.x1 - r.x0, L = r.z1 - r.z0;
        for (const [x, z, a, b] of [[mx, r.z0 - .06, W + .24, .1], [mx, r.z1 + .06, W + .24, .1], [r.x0 - .06, mz, .1, L + .24], [r.x1 + .06, mz, .1, L + .24]]) side.add(x, -1.83, z, a, 3.5, b); }
      const m = low.mesh(shade(new THREE.MeshStandardMaterial({ map: floorTex('marble').t, roughness: .3 }))), q = side.mesh(new THREE.MeshStandardMaterial({ color: 0xe6dccb, roughness: .9 })); for (const o of [m, q]) if (o) { o.userData.below = 1; D.low.add(o); } }
    // ceilings: a flat ring, a raised middle with hidden light, spotlights
    const cm = new THREE.MeshStandardMaterial({ color: 0xf6f2ea, roughness: .92, emissive: 0xfff0dc, emissiveIntensity: .1 }), flat = plates(false), top = plates(false), box = boxes(), led = boxes(), gold = boxes(), spots = [], big = [];
    for (const r of rooms) { if (r.kind === 'stair') continue; const W = r.x1 - r.x0, L = r.z1 - r.z0, C = 3.2; if (Math.min(W, L) < 3.4 || WET[r.kind] || r.kind === 'store') { flat.add(r.x0, r.z0, r.x1, r.z1, C, r, 1); const nx = Math.max(1, Math.round(W / 2)), nz = Math.max(1, Math.round(L / 2)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) spots.push([r.x0 + (i + .5) * W / nx, C - .006, r.z0 + (j + .5) * L / nz]); continue; }
      const g = Math.min(.95, Math.min(W, L) * .17), a = r.x0 + g, b = r.x1 - g, c = r.z0 + g, d = r.z1 - g, T = 3.46; flat.add(r.x0, r.z0, r.x1, c, C, r, 1); flat.add(r.x0, d, r.x1, r.z1, C, r, 1); flat.add(r.x0, c, a, d, C, r, 1); flat.add(b, c, r.x1, d, C, r, 1); top.add(a - .1, c - .1, b + .1, d + .1, T, { x0: a - .1, z0: c - .1, x1: b + .1, z1: d + .1 }, 1);
      for (const [x, z, q, s] of [[(a + b) / 2, c, b - a, .05], [(a + b) / 2, d, b - a, .05]]) { box.add(x, C + .035, z, q + .05, .09, s); led.add(x, C + .095, z, q, .018, .02); } for (const [x, z, q] of [[a, (c + d) / 2, d - c], [b, (c + d) / 2, d - c]]) { box.add(x, C + .035, z, .05, .09, q + .05); led.add(x, C + .095, z, .02, .018, q); }
      for (let i = 0, n = Math.max(2, Math.round(W / 1.9)); i < n; i++) for (const z of [r.z0 + g * .5, r.z1 - g * .5]) spots.push([r.x0 + (i + .5) * W / n, C - .006, z]); big.push(r); }
    for (const r of rooms) { if (r.kind === 'stair') continue; for (const [x, z, sx, sz] of [[(r.x0 + r.x1) / 2, r.z0 + .12, r.x1 - r.x0 - .16, .08], [(r.x0 + r.x1) / 2, r.z1 - .12, r.x1 - r.x0 - .16, .08], [r.x0 + .12, (r.z0 + r.z1) / 2, .08, r.z1 - r.z0 - .16], [r.x1 - .12, (r.z0 + r.z1) / 2, .08, r.z1 - r.z0 - .16]]) box.add(x, 3.155, z, sx, .09, sz); }
    const glow = shade(cm.clone(), true), lm = new THREE.MeshBasicMaterial({ color: 0xffe2b0 }); for (const m of [flat.mesh(shade(cm)), top.mesh(glow), box.mesh(cm.clone()), led.mesh(lm)]) if (m) D.high.add(m);
    if (spots.length) { const I = new THREE.InstancedMesh(new THREE.CircleGeometry(.055, 14).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff4dc }), spots.length), m4 = new THREE.Matrix4(); spots.forEach((s, i) => I.setMatrixAt(i, m4.makeTranslation(...s))); D.high.add(I); }
    // frames round doors and wide openings
    const wood = boxes(), trim = boxes(); for (const o of open) { const [, ax, c, u0, u1, a, b, kind, out] = o; if (!['door', 'arch', 'main'].includes(kind)) continue; const B = kind === 'arch' ? trim : wood, T = (out ? .25 : .15) / 2 + .012, um = (u0 + u1) / 2, W = u1 - u0; for (const s of out ? [Math.sign(centre(D, o, ax) - c) || 1] : [-1, 1]) { const at = (u, y, wu, hy) => ax === 'x' ? B.add(u, y, c + s * T, wu, hy, .024) : B.add(c + s * T, y, u, .024, hy, wu); at(u0 - .045, (a + b) / 2, .09, b - a); at(u1 + .045, (a + b) / 2, .09, b - a); at(um, b + .045, W + .2, .09); } }
    const wm = new THREE.MeshStandardMaterial({ color: 0x5f3b22, roughness: .5 }), tm = new THREE.MeshStandardMaterial({ color: 0xf5f1e8, roughness: .55 }); for (const m of [wood.mesh(wm), trim.mesh(tm)]) if (m) D.low.add(m);
    outside(R, D, fl);
    fix().then(X => { if (R.dress === D) fittings(R, D, X, big); }).catch(e => console.warn('fittings', e));
    return D;
  }
  const centre = (D, o, ax) => { const r = D.rooms.find(q => o[9][0] && q.id === o[9][0][0]); return r ? ax === 'x' ? (r.z0 + r.z1) / 2 : (r.x0 + r.x1) / 2 : 0; };
  // through the windows: a garden, the fence and palms under the sky
  function outside(R, D, fl) {
    if (!TEX.pano) { const c = document.createElement('canvas'); c.width = 2048; c.height = 512; const g = c.getContext('2d'), Q = rnd(77), G = g.createLinearGradient(0, 0, 0, 330); G.addColorStop(0, '#7fb6df'); G.addColorStop(1, '#e4eef0'); g.fillStyle = G; g.fillRect(0, 0, 2048, 512);
      for (let i = 0; i < 34; i++) { const x = Q() * 2048, y = 40 + Q() * 190; for (let k = 0; k < 9; k++) { g.fillStyle = 'rgba(255,255,255,.13)'; g.beginPath(); g.ellipse(x + (Q() - .5) * 150, y + (Q() - .5) * 24, 30 + Q() * 46, 12 + Q() * 14, 0, 0, 7); g.fill(); } }
      for (let i = 0; i < 26; i++) { const x = Q() * 2048, w = 60 + Q() * 90, h = 50 + Q() * 60; g.fillStyle = ['#e9e0cf', '#dcd3c4', '#cfc8bb', '#f1ece2'][i % 4]; g.fillRect(x, 350 - h, w, h); g.fillStyle = ['#8a4b32', '#5b5f66', '#7a3b2a'][i % 3]; g.beginPath(); g.moveTo(x - 8, 350 - h); g.lineTo(x + w / 2, 350 - h - 26); g.lineTo(x + w + 8, 350 - h); g.fill(); g.fillStyle = '#6f8792'; for (let k = 0; k < 3; k++) g.fillRect(x + 10 + k * w / 3.3, 350 - h + 18, 12, 16); }
      for (let i = 0; i < 60; i++) { const x = Q() * 2048, r = 18 + Q() * 26; g.fillStyle = ['#3f6f37', '#54854a', '#2f5a2d'][i % 3]; g.beginPath(); g.arc(x, 345 - r * .4, r, 0, 7); g.fill(); }
      for (let i = 0; i < 20; i++) { const x = Q() * 2048, h = 90 + Q() * 90; g.strokeStyle = '#7b6448'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, 360); g.quadraticCurveTo(x + 8, 360 - h / 2, x + 4, 360 - h); g.stroke(); g.strokeStyle = '#3c6d34'; g.lineWidth = 4; for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28; g.beginPath(); g.moveTo(x + 4, 360 - h); g.quadraticCurveTo(x + 4 + Math.cos(a) * 28, 344 - h + Math.sin(a) * 12, x + 4 + Math.cos(a) * 44, 366 - h + Math.sin(a) * 18); g.stroke(); } }
      g.fillStyle = '#efe6d6'; g.fillRect(0, 338, 2048, 40); g.fillStyle = '#b98a5a'; g.fillRect(0, 334, 2048, 6); g.fillStyle = '#5f8d4c'; g.fillRect(0, 378, 2048, 134); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; TEX.pano = t; }
    const y = -.4 - fl * 3.6, r = 34, m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 26, 40, 1, true), new THREE.MeshBasicMaterial({ map: TEX.pano, side: THREE.BackSide, fog: false })); m.position.y = y + 26 * (.5 - .262); const g = new THREE.Mesh(new THREE.CircleGeometry(r, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x6b9656 })); g.position.y = y; D.high.add(m, g); D.pano = m;
  }
  function fittings(R, D, X, big) {
    const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), Y = V3(0, 1, 0), want = {}, put = (n, x, y, z, ry, sx = 1, sy = 1, sz = 1, col = null) => { (want[n + (col == null ? '' : '#' + col)] = want[n + (col == null ? '' : '#' + col)] || []).push(new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromAxisAngle(Y, ry), V3(sx, sy, sz))); };
    const room = id => D.rooms.find(r => r.id === id);
    for (const o of D.open) { const [, ax, c, u0, u1, a, b, kind, out, rs] = o, W = u1 - u0, r = room((rs[0] || [])[0]); if (!r) continue; const s = Math.sign(centre(D, o, ax) - c) || 1;
      if (kind === 'door') { const k = (W - .1) / .9, y = (b - a - .04) / 2.1; let ry = ax === 'x' ? 0 : -Math.PI / 2; if (!out) ry += (ax === 'x' ? -s : s) * 1.6; put('door', ax === 'x' ? u0 + .05 : c, a + .012, ax === 'x' ? c : u0 + .05, ry, k, y, 1); }
      else if (out && ['win', 'full', 'slide'].includes(kind) && CLOTH[r.kind] != null && W > .8) { const T = .125 + .1, top = Math.min(3.06, b + .16), px = ax === 'x' ? 0 : 1, pw = Math.min(1.1, .22 * W + .22), ry = ax === 'x' ? 0 : Math.PI / 2, at = u => ax === 'x' ? [u, c + s * T] : [c + s * T, u]; const um = (u0 + u1) / 2, [mx, mz] = at(um); put('rod', mx, top, mz, ry, W + .7); for (const e of [u0 - .26 + pw / 2, u1 + .26 - pw / 2]) { const [x, z] = at(e); put('curtain', x, top - .01, z, ry, pw, top - .05, 1.1, CLOTH[r.kind]); } } }
    let n = 0; for (const r of D.rooms) { const x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2, W = r.x1 - r.x0, L = r.z1 - r.z0, isBig = big.includes(r);
      if (isBig && ['living', 'dining', 'foyer', 'lounge'].includes(r.kind)) { const k = r.kind === 'living' ? 1.25 : 1; put('chandelier', x, 3.46, z, 0, k, r.kind === 'living' ? 1.05 : .95, k); }
      else if (isBig && ['bed', 'master', 'family', 'study', 'gym'].includes(r.kind)) { put('fan', x, 3.46, z, 0); D.fans.push([x, 3.46, z, n]); } else if (r.kind === 'bar' || r.kind === 'walkin') put('pendant', x, 3.2, z, 0);
      if (['stair', 'void', 'bath', 'toilet', 'laundry', 'store', 'kitchen', 'walkin'].includes(r.kind)) continue; const runs = SIDES.flatMap(s => freeRuns(D, r, s)).sort((p, q) => q.len - p.len), feat = D.feature[r.id]; let ac = false, art = 0;
      for (const f of runs) { const [ix, iz] = inward(f.side), um = (f.u + f.v) / 2, T = .087, px = f.ax ? um : f.c + ix * T, pz = f.ax ? f.c + iz * T : um, ry = Math.atan2(ix, iz);
        if (!ac && f.len > 1.2 && !['hall', 'foyer'].includes(r.kind) && !(feat && feat.side === f.side && feat.v[6] === '2')) { put('ac', px, 2.78, pz, ry); ac = true; continue; }
        if (!D.bare && art < (r.kind === 'living' ? 3 : 2) && f.len > 1.3 && !(feat && feat.side === f.side)) { const pair = f.len > 3.4 && r.kind !== 'hall' ? 2 : 1; for (let i = 0; i < pair; i++) { const e = pair === 2 ? (i - .5) * 1.05 : 0; put('art' + (n++ % 4), px + (f.ax ? e : 0), 1.72, pz + (f.ax ? 0 : e), ry); } if (f.len > 4.2) for (const e of [-1.55, 1.55]) put('sconce', px + (f.ax ? e : 0), 1.8, pz + (f.ax ? 0 : e), ry); art++; } } }
    for (const [key, L] of Object.entries(want)) { const [nm, col] = key.split('#'), src = X[nm]; if (!src) continue; const G = nm === 'door' ? D.low : D.high; src.traverse(o => { if (!o.isMesh) return; let m = o.material; if (col != null) { m = m.clone(); m.color.set(+col); m.side = THREE.DoubleSide; } const I = new THREE.InstancedMesh(o.geometry, m, L.length); const base = o.matrixWorld; L.forEach((q, i) => I.setMatrixAt(i, m4.multiplyMatrices(q, base))); I.computeBoundingSphere(); I.receiveShadow = true; G.add(I); }); }
    if (D.fans.length && X.blades) X.blades.traverse(o => { if (!o.isMesh) return; const I = new THREE.InstancedMesh(o.geometry, o.material, D.fans.length); I.userData.base = o.matrixWorld.clone(); I.frustumCulled = false; D.fans.forEach(([x, y, z, k], i) => I.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(k)).multiply(o.matrixWorld))); D.high.add(I); (D.blades = D.blades || []).push(I); });
  }
  const mt = new THREE.Matrix4(), mr = new THREE.Matrix4();
  function tick(R, dt) { const D = R && R.dress; if (!D) return; if (D.high.visible !== !R.sims) D.high.visible = !R.sims; if (D.blades && D.high.visible) { D.a = ((D.a || 0) + dt * 5.5) % 6.2832; for (const I of D.blades) { D.fans.forEach((f, i) => I.setMatrixAt(i, f.off ? mt.makeScale(0, 0, 0) : mt.makeTranslation(f[0], f[1], f[2]).multiply(mr.makeRotationY(D.a + f[3])).multiply(I.userData.base))); I.instanceMatrix.needsUpdate = true; } } }
  // which wall or room is under the finger: {room, side} (side null = the floor: the whole room)
  function pick(R, ray) { const D = R.dress; if (!D) return null; const hits = ray.intersectObjects([...(R.walls || []).filter(w => w.o.visible && w.k > .5).map(w => w.o), D.low], true); for (const h of hits) { if (h.object.isInstancedMesh || !h.face || h.object.userData.below) continue; const n = h.face.normal.clone().transformDirection(h.object.matrixWorld), p = h.point; if (Math.abs(n.y) > .5) { const r = p.y < .3 && roomAt(D, p.x, p.z); if (r) return { room: r, side: null }; continue; }
      const r = roomAt(D, p.x + n.x * .2, p.z + n.z * .2); if (r) return { room: r, p, side: Math.abs(n.z) > .5 ? (n.z > 0 ? 'N' : 'S') : n.x > 0 ? 'W' : 'E' }; } return null; }
  return { dress, repaint, tick, pick, roomAt, freeRuns };
}
