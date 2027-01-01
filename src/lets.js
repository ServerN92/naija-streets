/* ================= HOUSES TO LET: the insides =================
   Eight kinds of home, from one zinc room with its toilet outside to the ground floor of a duplex. Each is built here from a
   plan (walls with doors and windows, floors, the fixed things: toilet, bath, kitchen counter) and furnished with the
   NAIJA HOME pieces (assets/models/fur_<id>.glb) or, in the cheap rooms, with simple things made here: a foam on the
   floor, a plastic chair, a bucket, a stove, clothes on a rope. The result is a plain THREE.Group with WALL_ and MARK_
   names, so game.js walks and lights it like the rooms that came from Blender (buildSimsRoom).
   x: left to right as you look out of the front door's wall from behind; the front door is on the +z side. Metres. */
export const LET_TYPES = {
  zinc:   { n: 'Zinc room',              sub: 'One room of zinc · toilet outside (zinc) · small gas to cook',            k: ['zinc'],                              p: 6000,  buy: 11e6, wc: 'zinc', kitchen: 0, out: 1, num: 9 },
  wood:   { n: 'Wooden room',            sub: 'One plank room · toilet outside (wood) · small gas to cook',              k: ['wood'],                              p: 9000,  buy: 15e6,   wc: 'wood', kitchen: 0, out: 1, num: 8 },
  single: { n: 'Single room',            sub: 'Face-me-I-face-you · stove for corner · toilet outside (zinc)',    k: ['faceme'],                            p: 15000,  buy: 20e6,   wc: 'zinc', kitchen: 1, out: 1, num: 9 },
  double: { n: 'Room and parlour',       sub: 'Two rooms · stove for corner · toilet outside (wood)',             k: ['faceme', 'bungalow'],                p: 30000,  buy: 35e6,   wc: 'wood', kitchen: 1, out: 1, num: 9 },
  self:   { n: 'Self-contain',           sub: 'One big room · your own toilet, bath and small kitchen',           k: ['bungalow', 'storey', 'flats3'],      p: 60000,  buy: 60e6,   wc: '',     kitchen: 1, out: 0, num: 10 },
  mini:   { n: 'Mini flat',              sub: 'Parlour, bedroom, kitchen, toilet and bath',                       k: ['flats3', 'flats4', 'storey'],        p: 120000, buy: 100e6,  wc: '',     kitchen: 1, out: 0, num: 9 },
  two:    { n: '2-bedroom flat',         sub: 'Parlour, two bedrooms, kitchen, toilet and bath',                  k: ['flats4', 'house', 'storey'],         p: 220000, buy: 160e6,  wc: '',     kitchen: 1, out: 0, num: 8 },
  fma:    { n: 'Face-me flat',           bn: 'Room and parlour', plan: 'double', sub: 'Room and parlour in a fenced compound · stove for corner · toilet in the yard · car park', k: [], p: 35000, buy: 42e6, wc: 'zinc', kitchen: 1, out: 1, num: 0 },
  fmb:    { n: 'Compound flat',          bn: 'Mini flat', plan: 'mini', sub: 'Parlour, bedroom, kitchen, toilet and bath in a fenced compound · car park', k: [], p: 100000, buy: 90e6, wc: '', kitchen: 1, out: 0, num: 0 },
  dup:    { n: 'Duplex, ground floor',   sub: 'Big parlour, two big bedrooms, fine kitchen, bath',                k: ['dup1', 'dup2', 'dup3', 'dup4', 'dup5'], p: 450000, buy: 280e6, wc: '',     kitchen: 1, out: 0, num: 8 },
};
// the real front doors of the house models (metres from the middle, along the front, before the house's own scale)
export const LET_DOORS = { zinc: [-1.2], wood: [0], faceme: [-8.2, -5.2, -2.2, .8, 3.8, 6.75], bungalow: [0], house: [0], storey: [0], flats3: [-3.6, 3.6], flats4: [-3.6, 3.6], dup1: [.65], dup2: [0], dup3: [-.6], dup4: [0], dup5: [1] };

export function createLetRooms(A) {
  const { THREE, merge, glb } = A, TX = new Map(), FUR = new Map(), H = 2.9, T = .14;
  const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const shade = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); };

  // ---------------------------------------------------------------- pictures for the surfaces (drawn once, kept)
  function tex(key, w, h, draw, rx = 1, ry = 1) {
    if (TX.has(key)) return TX.get(key); const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h, rng(key.length * 977 + w));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; TX.set(key, t); return t;
  }
  const noise = (g, w, h, r, n, a, dark = true) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${dark ? '40,28,16' : '255,250,235'},${a * r()})`; const s = 1 + r() * 5; g.fillRect(r() * w, r() * h, s, s * (.4 + r())); } };
  const stains = (g, w, h, r, n) => { for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, q = 12 + r() * 46, k = g.createRadialGradient(x, y, 1, x, y, q); k.addColorStop(0, 'rgba(52,36,20,.17)'); k.addColorStop(1, 'rgba(52,36,20,0)'); g.fillStyle = k; g.fillRect(x - q, y - q, q * 2, q * 2); } };
  const FLOORS = {   // one picture = 1.2 m unless said
    cement: () => tex('cement', 256, 256, (g, w, h, r) => { g.fillStyle = '#8d877d'; g.fillRect(0, 0, w, h); noise(g, w, h, r, 1400, .16); noise(g, w, h, r, 500, .12, false); stains(g, w, h, r, 9); g.strokeStyle = 'rgba(40,34,28,.45)'; g.lineWidth = 1; g.beginPath(); let x = r() * w, y = 0; g.moveTo(x, y); while (y < h) { x += (r() - .5) * 26; y += 14; g.lineTo(x, y); } g.stroke(); }),
    carpetR: () => tex('carpetR', 256, 256, (g, w, h) => { const q = w / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const a = (i + j) % 2; g.fillStyle = a ? '#7c2a24' : '#cbb58a'; g.fillRect(i * q, j * q, q, q); g.fillStyle = a ? '#d8c08e' : '#7c2a24'; g.beginPath(); g.moveTo((i + .5) * q, (j + .16) * q); g.lineTo((i + .84) * q, (j + .5) * q); g.lineTo((i + .5) * q, (j + .84) * q); g.lineTo((i + .16) * q, (j + .5) * q); g.fill(); g.fillStyle = a ? '#3a1c16' : '#efe3c4'; g.fillRect((i + .42) * q, (j + .42) * q, q * .16, q * .16); } g.fillStyle = 'rgba(40,26,14,.12)'; g.fillRect(0, 0, w, h); }),
    carpetB: () => tex('carpetB', 256, 256, (g, w, h) => { g.fillStyle = '#23445a'; g.fillRect(0, 0, w, h); const q = w / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = (i + .5) * q, y = (j + .5) * q; g.strokeStyle = '#d9c48a'; g.lineWidth = 3; g.strokeRect(x - q * .34, y - q * .34, q * .68, q * .68); g.fillStyle = (i + j) % 2 ? '#8fb4b8' : '#b8593a'; g.beginPath(); g.arc(x, y, q * .2, 0, 7); g.fill(); } }),
    planks: () => tex('planks', 256, 256, (g, w, h, r) => { for (let i = 0; i < 6; i++) { const b = 78 + r() * 34; g.fillStyle = `rgb(${b * 1.32 | 0},${b * .98 | 0},${b * .66 | 0})`; g.fillRect(0, i * h / 6, w, h / 6); g.strokeStyle = 'rgba(40,22,8,.25)'; for (let k = 0; k < 6; k++) { const y = (i + r()) * h / 6; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + 5 * r(), w * .7, y - 5 * r(), w, y); g.stroke(); } g.fillStyle = 'rgba(16,8,2,.8)'; g.fillRect(0, i * h / 6, w, 2); } }),
    terrazzo: () => tex('terrazzo', 256, 256, (g, w, h, r) => { g.fillStyle = '#b9b2a4'; g.fillRect(0, 0, w, h); const C = ['#efe9da', '#6d665b', '#8f5a44', '#3c4a44', '#d8c8a0']; for (let i = 0; i < 1300; i++) { g.fillStyle = C[r() * 5 | 0]; g.beginPath(); g.ellipse(r() * w, r() * h, 1 + r() * 3.2, 1 + r() * 2, r() * 3, 0, 7); g.fill(); } g.fillStyle = '#8c7a4c'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h); }),
    tileC: () => tex('tileC', 256, 256, (g, w, h, r) => tiles(g, w, h, r, 2, '#e2d6c0', '#a99b84', 10)),
    tileG: () => tex('tileG', 256, 256, (g, w, h, r) => tiles(g, w, h, r, 2, '#c9cbca', '#8c9090', 8)),
    marble: () => tex('marble', 512, 512, (g, w, h, r) => { tiles(g, w, h, r, 2, '#f1eee8', '#cfcac0', 3); for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(120,116,112,${.1 + r() * .22})`; g.lineWidth = .6 + r() * 1.8; let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { x += 8 + r() * 24; y += (r() - .4) * 34; g.lineTo(x, y); } g.stroke(); } }),
    wood: () => tex('woodf', 256, 256, (g, w, h, r) => { for (let i = 0; i < 8; i++) { const o = r() * w; for (let k = -2; k < 2; k++) { const b = 96 + r() * 26; g.fillStyle = `rgb(${b * 1.42 | 0},${b * .96 | 0},${b * .58 | 0})`; g.fillRect(o + k * w * .62, i * h / 8, w * .62 - 1.5, h / 8 - 1.5); } } noise(g, w, h, r, 300, .06); }),
    bath: () => tex('bathf', 256, 256, (g, w, h, r) => tiles(g, w, h, r, 4, '#8fa9ad', '#5f7377', 12)),
  };
  function tiles(g, w, h, r, n, c, line, v) { const q = w / n; g.fillStyle = line; g.fillRect(0, 0, w, h); const C = new THREE.Color(c); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const d = (r() - .5) * v / 255, k = C.clone(); k.r += d; k.g += d; k.b += d; g.fillStyle = '#' + k.getHexString(); g.fillRect(i * q + 1.5, j * q + 1.5, q - 3, q - 3); } noise(g, w, h, r, 160, .05); }
  const wallPaint = (top, low, old) => tex(`wall${top}${low}${old}`, 256, 512, (g, w, h, r) => { const y = h * (1 - 1.05 / H); g.fillStyle = top; g.fillRect(0, 0, w, h); if (low) { g.fillStyle = low; g.fillRect(0, y, w, h - y); g.fillStyle = shade(low, .7); g.fillRect(0, y, w, 4); }
    noise(g, w, h, r, old * 420, .08); stains(g, w, h, r, old * 5); const k = g.createLinearGradient(0, h - 60, 0, h); k.addColorStop(0, 'rgba(50,34,18,0)'); k.addColorStop(1, `rgba(50,34,18,${.12 + old * .1})`); g.fillStyle = k; g.fillRect(0, h - 60, w, 60);
    if (old > 1) for (let i = 0; i < 3; i++) { g.strokeStyle = 'rgba(40,30,20,.5)'; g.lineWidth = 1.2; let x = r() * w, yy = r() * h * .5; g.beginPath(); g.moveTo(x, yy); for (let q = 0; q < 7; q++) { x += (r() - .5) * 22; yy += 9 + r() * 12; g.lineTo(x, yy); } g.stroke(); } });
  const zincWall = c => tex('zincw' + c, 256, 256, (g, w, h, r) => { for (let x = 0; x < w; x++) { const s = Math.sin(x / w * Math.PI * 2 * 12) * .5 + .5, C = new THREE.Color(c).multiplyScalar(.5 + s * .62); g.fillStyle = '#' + C.getHexString(); g.fillRect(x, 0, 1, h); } for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, q = 6 + r() * 34, k = g.createRadialGradient(x, y, 1, x, y, q); k.addColorStop(0, 'rgba(120,58,22,.55)'); k.addColorStop(1, 'rgba(120,58,22,0)'); g.fillStyle = k; g.fillRect(x - q, y - q, q * 2, q * 2); } g.fillStyle = 'rgba(30,24,18,.6)'; g.fillRect(0, h * .5, w, 2); });
  const cloth = (a, b, c) => tex('cloth' + a + b + c, 128, 128, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = (i + .5) * 32, y = (j + .5) * 32; g.fillStyle = (i + j) % 2 ? b : c; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x + Math.cos(k * 1.047) * 7, y + Math.sin(k * 1.047) * 7, 5.4, 3.1, k * 1.047, 0, 7); g.fill(); } g.fillStyle = (i + j) % 2 ? c : b; g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.fill(); } });
  const plaid = () => tex('plaid', 128, 128, (g, w, h) => { g.fillStyle = '#e9e4da'; g.fillRect(0, 0, w, h); for (const [c, o, q] of [['rgba(178,36,40,.62)', 0, 22], ['rgba(30,60,140,.55)', 40, 14], ['rgba(178,36,40,.62)', 76, 8]]) for (let i = 0; i < 2; i++) { g.fillStyle = c; g.fillRect(o + i * 92, 0, q, h); g.fillRect(0, o + i * 92, w, q); } });
  const paper = (a, t) => tex('paper' + t, 128, 176, (g, w, h) => { g.fillStyle = '#f4efe2'; g.fillRect(0, 0, w, h); g.fillStyle = a; g.fillRect(0, 0, w, 78); g.fillStyle = '#fff'; g.font = 'bold 19px sans-serif'; g.textAlign = 'center'; g.fillText(t, w / 2, 46); g.fillStyle = '#333'; g.font = '10px sans-serif'; for (let i = 0; i < 31; i++) g.fillText(String(i + 1), 14 + (i % 7) * 17, 98 + Math.floor(i / 7) * 16); });

  // ---------------------------------------------------------------- the builder: pieces are gathered per material and joined
  const MATS = new Map();
  const mat = (c, o = {}) => { const k = c + JSON.stringify(o); if (!MATS.has(k)) MATS.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: .8, ...o })); return MATS.get(k); };
  const tmat = (t, o = {}) => { const k = 't' + t.uuid + JSON.stringify(o); if (!MATS.has(k)) MATS.set(k, new THREE.MeshStandardMaterial({ map: t, roughness: .8, ...o })); return MATS.get(k); };
  // painted walls that really age: paint falling off, the blocks under it, water from the roof, black mould, cracks (never the same twice)
  const PLAS = `float y=vLp.y, q0=lu+dot(vLp.xz,ln.xz)*.37; vec2 q=vec2(q0,y); float gr=ln2(q*22.)*.5+ln2(q*55.)*.5, bl=ln2(vec2(q0*.45,y*.6))*.6+ln2(vec2(q0*1.7+9.,y*1.9))*.4, nk=1.-smoothstep(.004,.03,fwidth(q0)+fwidth(y));
        if(uLow.x>-.5){ c=mix(uLow,c,smoothstep(1.046,1.054,y)); c*=1.-.3*(1.-smoothstep(.004,.012,abs(y-1.05))); } c*=1.+(bl-.5)*(.06+.24*uLv)+(gr-.5)*(.04+.14*uLv);
        if(uLv>.02){ float pn=ln2(q*vec2(.8,1.)+31.)*.5+ln2(q*3.1+3.)*.3+ln2(q*9.)*.2, lim=.99-.35*uLv-.10*uLv*(1.-smoothstep(.1,1.2,y)), pe=smoothstep(lim,lim+.022,pn), bare=smoothstep(lim+.06,lim+.085,pn);
          vec3 pl=mix(vec3(.30,.26,.21),vec3(.36,.29,.21),ln2(q*1.7+8.))*(.72+.5*gr); vec2 bq=vec2(q0/.46+.5*mod(floor(y/.24),2.),y/.24), bf=abs(fract(bq)-.5); float jt=max(smoothstep(.45,.485,bf.x),smoothstep(.40,.47,bf.y)); pl=mix(pl,vec3(.22,.205,.185)*(.7+.6*gr)*(1.-.4*jt),bare);
          c*=1.-.4*smoothstep(lim-.03,lim,pn)*(1.-pe); c=mix(c,pl,pe*.96);
          float rc=.4+1.9*ln2(vec2(q0*2.3,7.)), dm=smoothstep(.42,.75,ln2(vec2(q0*1.1+5.,2.)))*smoothstep(2.9-rc,2.9,y)*(.55+.45*ln2(vec2(q0*9.,y*.6))); c=mix(c,c*vec3(.60,.47,.31),dm*uLv);
          c=mix(c,c*vec3(.38,.41,.34),smoothstep(.60,.85,ln2(vec2(q0*1.6,y*1.1+40.))*(.68+.45*smoothstep(1.6,2.8,y)+.3*(1.-smoothstep(0.,.5,y))))*.75*uLv);
          float ck=abs(ln2(q*vec2(1.3,.7)+ln2(q*5.)*.25+17.)-.5); c*=1.-.5*(1.-smoothstep(0.,.010,ck))*step(.5,ln2(q*.33+2.))*uLv*nk; }
        c*=1.-(.12+.34*uLv)*(1.-smoothstep(0.,.35,y+ln2(vec2(q0*4.,1.))*.2));`;
  // a cement floor with holes down to the red earth, or a ceiling of boards with rings from the rain
  const FLAT = `vec2 p=vLp.xz; float gr=ln2(p*22.)*.5+ln2(p*55.)*.5, bl=ln2(p*.6)*.6+ln2(p*2.1+9.)*.4;
        if(uLow.x<-1.5){ vec2 b=p/1.2+.37, f=abs(fract(b)-.5); c*=1.-.14*uLv*lh2(floor(b)+3.); c*=1.-.42*smoothstep(.484,.491,max(f.x,f.y)); c*=1.+(gr-.5)*.1;
          float s=ln2(p*.9+11.)*.6+ln2(p*2.6)*.4, l=.92-.36*uLv, g=smoothstep(l,l+.02,s); c=mix(c,c*vec3(.64,.47,.27),g*(.35+.55*(1.-smoothstep(l+.02,l+.1,s)))); c=mix(c,c*vec3(.33,.32,.27),smoothstep(l+.12,l+.22,s)*.85); }
        else { c*=.80+.4*bl+(gr-.5)*.28; float s=ln2(p*.8+5.)*.55+ln2(p*3.+1.)*.3+ln2(p*9.)*.15, l=1.02-.44*uLv, h=smoothstep(l,l+.02,s); c*=1.-.45*smoothstep(l-.03,l,s)*(1.-h); c=mix(c,vec3(.27,.115,.055)*(.55+.7*ln2(p*6.)+.35*gr),h);
          float ck=abs(ln2(p*vec2(.9,1.2)+ln2(p*5.)*.25+17.)-.5); c*=1.-.55*(1.-smoothstep(0.,.012,ck))*step(.42,ln2(p*.5+2.))*(.3+.7*uLv); c=mix(c,c*vec3(.55,.50,.42),smoothstep(.55,.8,ln2(p*1.3+21.))*.6); }`;
  // real boards and corrugated sheets, drawn by the shader like the outside of these houses (houseWear in game.js): sharp on every phone, no picture
  // lev: how broken it is (0: like new, 1: falling apart). low: the colour of the lower wall (''  none, 'board': ceiling boards, 'cement': a cement floor)
  const REAL = (kind, color, { lev = .5, low = '', ...o } = {}) => { const k = 'r' + kind + color + lev + low + JSON.stringify(o); if (MATS.has(k)) return MATS.get(k); const lo = low && low[0] === '#' ? new THREE.Color(low) : { r: low === 'board' ? -2 : -1, g: 0, b: 0 }, uLow = { value: new THREE.Vector3(lo.r, lo.g, lo.b) }, uLv = { value: lev };
    const m = new THREE.MeshStandardMaterial({ color, roughness: .85, ...o }); m.onBeforeCompile = sh => { sh.uniforms.uNz = A.nz; sh.uniforms.uLow = uLow; sh.uniforms.uLv = uLv;
      sh.vertexShader = 'varying vec3 vLp; varying vec3 vLn; varying vec3 vLu;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLp=position; vLn=normal; vLu=normalize(normalMatrix*vec3(-normal.z,0.,normal.x)+vec3(1e-5,0.,0.));');
      sh.fragmentShader = `varying vec3 vLp; varying vec3 vLn; varying vec3 vLu; uniform sampler2D uNz; uniform vec3 uLow; uniform float uLv;
        float ln2(vec2 p){ vec2 i=floor(p), f=p-i; f=f*f*(3.-2.*f); return textureLod(uNz,(i+f+.5)/256.,0.).r; } float lh2(vec2 p){ return fract(sin(dot(p,vec2(12.99,78.23)))*4375.5); }
        ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec3 ln=normalize(vLn); float flat_=step(.6,abs(ln.y)), lu=dot(vLp.xz,normalize(vec2(-ln.z,ln.x)+vec2(1e-4,0.))), lt=0.; vec3 c=diffuseColor.rgb;
        ${kind === 'plas' ? PLAS : kind === 'flat' ? FLAT : kind === 'wood' ? `float al=mix(lu,vLp.z,flat_), ac=mix(vLp.y,vLp.x,flat_), bw=.178, bi=floor(ac/bw), bf=fract(ac/bw)*bw, off=lh2(vec2(bi,3.))*2.3, bj=floor((al+off)/2.3), jf=fract((al+off)/2.3)*2.3;
        float sd=lh2(vec2(bi,bj))*97., pa=fwidth(ac), pl=fwidth(al), k1=1.-smoothstep(.006,.022,pa), k2=1.-smoothstep(.02,.08,pa);
        float w0=ln2(vec2(al*.8+sd,ac*3.+sd)), rg=sin(ac*105.+w0*17.+ln2(vec2(al*2.6+sd,ac*9.))*3.), fi=ln2(vec2(al*3.+sd,ac*120.)), st=ln2(vec2(al*1.1+sd*2.,ac*26.));
        c*=.78+.44*fract(sd*1.7); c=mix(c,vec3(dot(c,vec3(.3,.5,.2)))*vec3(1.1,1.02,.92),min(.9,(.15+.75*uLv)*(.35+.65*fract(sd*3.1)))); c*=1.-.5*uLv*smoothstep(.5,.8,ln2(vec2(al*.9+sd,ac*1.3+7.)))-.35*uLv*(1.-smoothstep(0.,.8,vLp.y+ln2(vec2(lu*3.,1.))*.4))*(1.-flat_);
        c*=1.+(rg*.13+(fi-.5)*.34)*k1+(st-.5)*.42*k2; c=mix(c,c*vec3(.36,.29,.24),smoothstep(.88,.95,ln2(vec2(al*3.1+sd,ac*8.+sd)))*k2*.85);
        float sm=min(1.-smoothstep(.003,.003+pa,bf),1.), sj=1.-smoothstep(.002,.002+pl,jf); c*=1.-.78*max(sm,sj)*k2; c*=1.-.28*(1.-smoothstep(0.,.03,bf))*(1.-flat_)*k2;
        c*=mix(1.,.62+.38*smoothstep(0.,.5,vLp.y),1.-flat_);`
        : `float pr=lu/.076, pw=fwidth(pr), kc=1.-smoothstep(.22,.55,pw), a=pr*6.2832, si=floor(lu/.8), sf=fract(lu/.8)*.8; float lap=step(1.62+.25*lh2(vec2(si,7.)),vLp.y)*(1.-flat_);
        c*=.86+.28*lh2(vec2(si,lap)); c=mix(c,c*vec3(1.05,.82,.66),step(.72,lh2(vec2(si+4.,lap)))*.8); c*=1.+sin(a)*.24*kc; lt=-cos(a)*.6*kc;
        float r1=ln2(vec2(lu*1.7,vLp.y*.9+3.))*.6+ln2(vec2(lu*11.,vLp.y*1.6))*.4, sp=ln2(vec2(lu*30.,vLp.y*30.)); c=mix(c,vec3(.23,.095,.042)*(.6+.8*sp),smoothstep(.64-.14*uLv,.91-.14*uLv,r1+.16*(1.-smoothstep(.1,.9,vLp.y)))*.75);
        c*=1.-.45*(1.-smoothstep(0.,.006+fwidth(lu),sf))*kc;`}
        diffuseColor.rgb=c;`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal=normalize(normal-vLu*lt*faceDirection);'); };
    m.customProgramCacheKey = () => 'let-real-' + kind; MATS.set(k, m); return m; };
  const planks = ({ color = '#a5794c', ...o } = {}) => A.nz ? REAL('wood', color, { lev: .25, ...o }) : tmat(FLOORS.planks(), o), zincs = (c, o = {}) => A.nz ? REAL('zinc', c, o) : tmat(zincWall(c), o);
  class Kit {
    constructor() { this.g = new THREE.Group(); this.by = new Map(); this.n = 0; }
    add(geo, m, x = 0, y = 0, z = 0, ry = 0) { if (ry) geo.rotateY(ry); geo.translate(x, y, z); const q = geo.index ? geo.toNonIndexed() : geo; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); (this.by.get(m) || this.by.set(m, []).get(m)).push(q); return this; }
    box(m, w, h, d, x, y, z, ry = 0) { return this.add(new THREE.BoxGeometry(w, h, d), m, x, y + h / 2, z, ry); }   // y = its foot
    cyl(m, r0, r1, h, x, y, z, s = 16) { return this.add(new THREE.CylinderGeometry(r0, r1, h, s), m, x, y + h / 2, z); }
    // things made round one point, then turned and put down
    at(x, z, ry, f) { const k = new Kit(), c = Math.cos(ry), s = Math.sin(ry); f(k); for (const [m, L] of k.by) for (const q of L) { q.rotateY(ry); q.translate(x, 0, z); (this.by.get(m) || this.by.set(m, []).get(m)).push(q); } return this; }
    mark(name, x, y, z, yaw = 0, o = {}) { const e = new THREE.Object3D(); e.name = 'MARK_' + name; e.position.set(x, y, z); e.userData = { yaw, ...o }; this.g.add(e); return this; }
    lamp(x, z, power = 70, y = H - .25) { this.mark('light_' + (++this.n), x, y, z, 0, { power, color: '#ffe2b4' }); this.cyl(mat('#2a2622'), .012, .012, .22, x, y, z, 6); this.add(new THREE.SphereGeometry(.055, 12, 8), mat('#fff3d6', { emissive: '#ffd998', emissiveIntensity: 1.6 }), x, y - .03, z); return this; }
    done() { for (const [m, L] of this.by) { const q = merge(L, false); if (q) { const o = new THREE.Mesh(q, m); o.name = 'PIECES'; this.g.add(o); } } this.by.clear(); return this.g; }
    // a wall from a to b (along x or along z), with openings [from, to, foot, head] measured from a
    wall(m, x0, z0, x1, z1, open = []) { const HH = this.h || H;
      const X = Math.abs(x1 - x0) > Math.abs(z1 - z0), L = X ? x1 - x0 : z1 - z0, parts = []; let p = 0;
      const put = (a, b, y0, y1) => { if (b - a < .02 || y1 - y0 < .02) return; const w = b - a, g = new THREE.BoxGeometry(X ? w : T, y1 - y0, X ? T : w), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, mid = (a + b) / 2, cx = X ? x0 + mid : x0, cz = X ? z0 : z0 + mid; g.translate(cx, (y0 + y1) / 2, cz);
        for (let i = 0; i < P.count; i++) { const side = X ? Math.abs(N.getZ(i)) > .5 : Math.abs(N.getX(i)) > .5; U.setXY(i, (side ? (X ? P.getX(i) : P.getZ(i)) : 0) / 1.45, P.getY(i) / HH); } parts.push(g); };
      for (const [a, b, y0, y1] of [...open].sort((q, r) => q[0] - r[0])) { put(p, a, 0, HH); put(a, b, 0, y0); put(a, b, y1, HH); p = b; } put(p, L, 0, HH);
      const o = new THREE.Mesh(merge(parts, false), m); o.name = 'WALL_' + (++this.n); this.g.add(o); return this;
    }
    floor(t, x0, z0, x1, z1, s = 1.2, y = 0, rough = .7) { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); const U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * (x1 - x0) / s, U.getY(i) * (z1 - z0) / s); this.add(g, t.isMaterial ? t : tmat(t, { roughness: rough }), (x0 + x1) / 2, y, (z0 + z1) / 2); return this; }
  }
  // door frame round an opening; a closed leaf when it is the way out. along: 'x' or 'z'
  function frame(K, x, z, w, along, leaf, col = '#5a3a22') {
    const m = mat(col, { roughness: .6 }), h = 2.1, r = along === 'x' ? 0 : Math.PI / 2;
    K.at(x, z, r, k => { for (const s of [-1, 1]) k.box(m, .07, h + .07, T + .06, s * (w / 2 + .0), 0, 0); k.box(m, w + .07, .07, T + .06, 0, h, 0);
      if (leaf) { const l = mat(leaf, { roughness: .5 }), d = mat(shade(leaf, .72), { roughness: .5 }); k.box(l, w - .06, h, .05, 0, 0, 0); for (const y of [.22, 1.16]) k.box(d, w - .34, .76, .064, 0, y, 0); k.cyl(mat('#c9a24a', { metalness: .8, roughness: .3 }), .022, .022, .1, w / 2 - .14, .98, 0, 10); } });
  }
  const DAY = new THREE.MeshStandardMaterial({ color: '#dcecf4', emissive: '#cfe6f2', emissiveIntensity: .75, roughness: .2 }), HOLE = new THREE.MeshBasicMaterial({ color: '#eaf4fb' }), RAY = new THREE.MeshBasicMaterial({ color: '#fff0cc', transparent: true, opacity: .1, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), SPOT = new THREE.MeshBasicMaterial({ color: '#ffedc4', transparent: true, opacity: .42, depthWrite: false, blending: THREE.AdditiveBlending });
  // after dark no sun comes in by the windows and the holes of the roof
  const night = on => { DAY.color.set(on ? '#1c2530' : '#dcecf4'); DAY.emissive.set(on ? '#101a26' : '#cfe6f2'); HOLE.color.set(on ? '#16202e' : '#eaf4fb'); RAY.opacity = on ? 0 : .1; SPOT.opacity = on ? 0 : .42; };
  // the underside of the roof. zinc and wood rooms: the bare sheets on their beams; the others: ceiling boards. cd 0 broken, 1 used, 2 good
  const LEV = [1, .45, .05];
  function lid(K, type, cd) {
    const b = new THREE.Box3(), q = new THREE.Box3(); for (const o of K.g.children) if (/^WALL_/.test(o.name)) { o.geometry.computeBoundingBox(); b.union(q.copy(o.geometry.boundingBox)); } const x0 = b.min.x, x1 = b.max.x, z0 = b.min.z, z1 = b.max.z, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, C = new Kit(), G = new Kit(), shed = type === 'zinc' || type === 'wood', beam = mat('#5d3f25', { roughness: .85 });
    const down = (m, y = H) => C.add(new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2), m, cx, y, cz), blob = (r, n, k) => { const S = new THREE.Shape(); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, e = r * (.72 + .5 * Math.abs(Math.sin(i * 2.7 + k * 1.9))); S[i ? 'lineTo' : 'moveTo'](Math.cos(a) * e, Math.sin(a) * e); } return new THREE.ShapeGeometry(S).rotateX(Math.PI / 2); };
    const hole = (x, z, r, k, y) => { C.add(blob(r * 1.45, 11, k), mat('#33190e', { roughness: 1 }), x, y - .006, z); C.add(blob(r, 11, k), HOLE, x, y - .012, z); const tx = .42, tz = -.3, g = new THREE.CylinderGeometry(r * .8, r * 1.5, y, 12, 1, true), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const f = .5 - P.getY(i) / y; P.setX(i, P.getX(i) + tx * f); P.setZ(i, P.getZ(i) + tz * f); } G.add(g, RAY, x, y / 2, z); G.add(new THREE.CircleGeometry(r * 1.45, 18).scale(1.25, 1, 1).rotateX(-Math.PI / 2), SPOT, x + tx, .022, z + tz); };
    if (shed) { down(zincs(['#8d8a84', '#a3a6a6', '#b4bbbd'][cd], { lev: [1, .6, .2][cd], metalness: .15, roughness: .7 })); for (let i = 1; i < 4; i++) C.box(beam, w, .09, .07, cx, H - .09, z0 + d * i / 4); C.box(beam, .08, .12, d, cx, H - .2, cz);
      const P = [[-.52, -.28, .085], [.42, .34, .06], [.12, -.62, .05], [-.3, .58, .04], [.62, -.1, .035]].slice(0, [5, 1, 0][cd]); P.forEach(([a, e, r], i) => hole(cx + a * w / 2, cz + e * d / 2, r, i + 1, H - .002)); }
    else { down(A.nz ? REAL('flat', ['#c9bda6', '#e6dfd0', '#f5f2eb'][cd], { lev: LEV[cd], low: 'board', roughness: .92 }) : mat('#efe9dc', { roughness: .95 }));
      if (!cd) { // one board has come down: the dark under the roof, its beams, a hole in the zinc, and the board hanging by its last nails
        const n = type === 'single' ? 1 : 2; for (let i = 0; i < n; i++) { const hx = i ? cx + w * .26 : cx - w * .1, hz = i ? cz - d * .3 : cz + d * .06, s = 1.12; C.box(mat('#15100b', { roughness: 1 }), s, .004, s, hx, H - .008, hz); for (const e of [-.3, .18]) C.box(beam, .06, .05, s, hx + e, H - .055, hz); hole(hx + .05, hz - .1, .07, i + 2, H - .012);
          const g = new THREE.BoxGeometry(s, .014, .66); g.translate(0, 0, .33); g.rotateX(.95); C.add(g, mat('#a8997e', { roughness: .95 }), hx, H - .02, hz + s / 2 - .04 - .5); for (const e of [-.4, .2]) C.add(new THREE.CylinderGeometry(.004, .004, .5, 5), mat('#1c1a18'), hx + e, H - .25, hz - .35); } }
      if (cd === 2) { const m = mat('#fbf8f1'); for (const s of [-1, 1]) { C.box(m, w, .09, .09, cx, H - .09, cz + s * (d / 2 - T / 2 - .045)); C.box(m, .09, .09, d, cx + s * (w / 2 - T / 2 - .045), H - .09, cz); } } }
    for (const k of [C, G]) for (const o of [...k.done().children]) { o.name = k === C ? 'CEIL' : 'GLOW'; K.g.add(o); }
  }
  // a window: louvre glass with daylight behind it, iron bars, and a curtain drawn to the side
  let BAD = false;   // the room being built is a broken one
  function win(K, x, z, w, along, cur, y0 = 1, y1 = 2.05, inward = -1) {
    const h = y1 - y0, fr = mat('#e9e4d8'), bar = mat('#2b2a28', { metalness: .5, roughness: .5 }), day = DAY;
    K.at(x, z, along === 'x' ? 0 : Math.PI / 2, k => { k.box(day, w, h, .02, 0, y0, 0); for (const s of [-1, 1]) k.box(fr, .05, h, T + .04, s * w / 2, y0, 0); for (const y of [y0 - .03, y1 - .02]) k.box(fr, w + .1, .05, T + .1, 0, y, 0);
      if (BAD) { k.box(mat('#9a7448', { roughness: .95 }), w * .44, h * .52, .012, -w * .24, y0 + h * .44, inward * .03); k.box(mat('#7d5c38', { roughness: .95 }), w * .2, h * .3, .012, w * .3, y0 + .02, inward * .034, 0); }   // carton where the glass broke
      for (let i = 1; i < 6; i++) if (!BAD || i % 3) k.box(mat('#9db4be', { roughness: .15 }), w - .06, .014, .06, 0, y0 + h * i / 6, 0); const n = Math.max(3, Math.round(w / .16)); for (let i = 1; i < n; i++) k.box(bar, .014, h, .014, -w / 2 + w * i / n, y0, inward * .05);
      if (cur) { const c = tmat(cur, { side: THREE.DoubleSide, roughness: .95 }), pz = inward * (T / 2 + .06); k.add(new THREE.CylinderGeometry(.014, .014, w + .5, 8).rotateZ(Math.PI / 2), mat('#b08d4a', { metalness: .6, roughness: .4 }), 0, y1 + .16, pz);
        for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(w * .36, h + .5, 14, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, Math.sin(P.getX(i) * 42) * .025); g.computeVertexNormals(); k.add(g, c, s * (w * .5 - .02), y0 + h / 2 - .08, pz); } } });
  }
  // ---------------------------------------------------------------- simple things for the cheap rooms
  const S = {
    foam: (k, t) => { k.box(tmat(t), 1.1, .2, 1.9, 0, 0, 0); k.box(mat('#efe9dc'), .52, .1, .32, 0, .2, -.72); k.box(tmat(cloth('#7a2d5a', '#f0c24a', '#e8e0d0')), 1.12, .03, .8, 0, .2, .52); },
    bedWood: (k, t) => { const w = mat('#6b4426', { roughness: .55 }); k.box(w, 1.3, .3, 2.02, 0, .08, 0); k.box(w, 1.36, .95, .07, 0, 0, -1.02); k.box(w, 1.36, .5, .07, 0, 0, 1.02); k.box(tmat(t), 1.2, .2, 1.92, 0, .36, 0); for (const s of [-.3, .3]) k.box(mat('#f1ecdf'), .5, .1, .3, s, .56, -.74); },
    chair: (k, c) => { const m = mat(c, { roughness: .45 }); k.box(m, .44, .04, .42, 0, .42, 0); for (const x of [-.19, .19]) for (const z of [-.17, .17]) k.box(m, .045, .42, .045, x, 0, z); for (const x of [-.15, -.05, .05, .15]) k.box(m, .055, .42, .03, x, .46, -.2); k.box(m, .46, .07, .035, 0, .86, -.2); for (const s of [-1, 1]) { k.box(m, .045, .03, .4, s * .22, .64, 0); k.box(m, .045, .2, .045, s * .22, .45, .17); } },
    bucket: (k, c) => { const m = mat(c, { roughness: .4, side: THREE.DoubleSide }); k.add(new THREE.CylinderGeometry(.17, .125, .3, 18, 1, true), m, 0, .15, 0); k.cyl(mat('#7fb0c4', { roughness: .1 }), .155, .155, .01, 0, .22, 0, 18); k.add(new THREE.TorusGeometry(.17, .01, 6, 20).rotateX(Math.PI / 2), m, 0, .3, 0); k.add(new THREE.TorusGeometry(.165, .006, 5, 16, Math.PI), mat('#8a8a8a', { metalness: .7 }), 0, .3, 0); },
    stove: k => { const g = mat('#2f6b46', { roughness: .4 }); k.cyl(g, .15, .17, .2, 0, .06, 0); k.cyl(mat('#23201d'), .1, .12, .08, 0, .26, 0); for (let i = 0; i < 3; i++) { const a = i * 2.094; k.box(mat('#23201d'), .03, .36, .03, Math.cos(a) * .17, 0, Math.sin(a) * .17); } const p = mat('#b7b9ba', { metalness: .8, roughness: .35 }); k.cyl(p, .16, .15, .15, 0, .36, 0, 20); k.cyl(p, .165, .165, .015, 0, .51, 0, 20); k.cyl(mat('#222'), .02, .02, .03, 0, .525, 0, 8); },
    table: (k, c = '#7a5230') => { const m = mat(c, { roughness: .6 }); k.box(m, .9, .04, .5, 0, .68, 0); for (const x of [-.4, .4]) for (const z of [-.2, .2]) k.box(m, .05, .68, .05, x, 0, z); },
    pots: k => { const p = mat('#a9abad', { metalness: .8, roughness: .35 }); k.cyl(p, .13, .12, .12, -.25, .72, 0, 18); k.cyl(mat('#d8d4c8'), .1, .07, .05, .05, .72, .05, 16); k.cyl(mat('#c7432e'), .1, .07, .05, .05, .75, .05, 16); k.cyl(mat('#e3b23c', { roughness: .3 }), .035, .035, .2, .3, .72, -.05, 12); },
    ghana: k => { k.box(tmat(plaid()), .62, .42, .32, 0, 0, 0); for (const s of [-1, 1]) k.add(new THREE.TorusGeometry(.12, .012, 5, 12, Math.PI), mat('#b22428'), 0, .42, s * .08); },
    rope: k => { k.add(new THREE.CylinderGeometry(.008, .008, 1.9, 6).rotateZ(Math.PI / 2), mat('#d8d0bc'), 0, 2, 0); const C = ['#c43b32', '#2b5d8a', '#e8e2d2', '#3c7a4a', '#d99b2b']; C.forEach((c, i) => { const g = new THREE.PlaneGeometry(.3, .55 + (i % 2) * .25, 5, 1), P = g.attributes.position; for (let q = 0; q < P.count; q++) P.setZ(q, Math.sin(P.getX(q) * 26 + i) * .025); g.computeVertexNormals(); k.add(g, mat(c, { side: THREE.DoubleSide, roughness: .95 }), -.76 + i * .38, 1.99 - (.55 + (i % 2) * .25) / 2, 0); }); },
    oldTv: k => { k.box(mat('#4a321f', { roughness: .6 }), .7, .5, .42, 0, 0, 0); k.box(mat('#1a1a1c', { roughness: .4 }), .52, .42, .36, 0, .5, 0); k.box(mat('#2f4146', { roughness: .1, metalness: .3 }), .38, .3, .01, -.04, .56, .182); k.box(mat('#8a8a8a'), .05, .3, .01, .2, .56, .182); for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(.005, .005, .4, 5); g.rotateZ(s * .5); k.add(g, mat('#c8c8c8', { metalness: .8 }), s * .1, 1.08, 0); } },
    jerry: (k, c = '#e2b62f') => { const m = mat(c, { roughness: .45 }); k.box(m, .3, .38, .2, 0, 0, 0); k.box(m, .2, .05, .06, 0, .38, 0); k.cyl(mat('#b23a2c'), .03, .03, .05, .1, .4, 0, 10); },
    broom: k => { const g = new THREE.CylinderGeometry(.016, .05, .75, 8); g.rotateZ(.12); k.add(g, mat('#a7864e'), 0, .38, 0); },
    // ---- plumbing and kitchen
    wc: (k, c = '#f4f3ef') => { const m = mat(c, { roughness: .12 }), P = [[0, 0], [.12, 0], [.11, .1], [.1, .18], [.16, .3], [.19, .38], [.19, .4], [.15, .4], [.13, .34], [.05, .26], [0, .25]].map(p => new THREE.Vector2(...p)); const g = new THREE.LatheGeometry(P, 22); g.scale(1, 1, 1.28); k.add(g, mat(c, { roughness: .12, side: THREE.DoubleSide }), 0, 0, .1); const s = new THREE.TorusGeometry(.165, .028, 8, 24); s.rotateX(Math.PI / 2); s.scale(1, .6, 1.28); k.add(s, m, 0, .41, .1); k.box(m, .42, .36, .17, 0, .4, -.22); k.box(m, .45, .035, .2, 0, .76, -.22); k.cyl(mat('#c9ccd0', { metalness: .9, roughness: .2 }), .025, .025, .02, 0, .795, -.22, 12); const l = new THREE.CylinderGeometry(.185, .185, .025, 22); l.scale(1, 1, 1.2); l.rotateX(-1.45); k.add(l, m, 0, .64, -.1); },
    basin: k => { const m = mat('#f4f3ef', { roughness: .12 }); k.cyl(m, .07, .1, .72, 0, 0, -.06); k.box(m, .52, .13, .4, 0, .72, 0); k.cyl(mat('#d9dcdd', { roughness: .15 }), .17, .15, .012, 0, .845, .02, 20); const c = mat('#c9ccd0', { metalness: .9, roughness: .2 }); k.cyl(c, .014, .014, .14, 0, .85, -.14, 8); k.box(c, .025, .02, .12, 0, .98, -.09); k.box(mat('#cfe0e6', { metalness: .9, roughness: .05 }), .46, .6, .015, 0, 1.25, -.19); },
    shower: k => { const c = mat('#c9ccd0', { metalness: .9, roughness: .2 }); k.box(mat('#e9e8e3', { roughness: .3 }), .86, .07, .86, 0, 0, 0); k.cyl(mat('#777'), .035, .035, .005, 0, .072, 0, 12); k.cyl(c, .011, .011, 1.1, 0, 1.02, -.39, 8); k.box(c, .02, .02, .26, 0, 2.1, -.27); k.cyl(c, .085, .06, .03, 0, 2.06, -.15, 18); for (const s of [-1, 1]) k.cyl(c, .025, .025, .05, s * .08, 1.05, -.38, 10); },
    counter: (k, len, door, top) => { const n = Math.max(2, Math.round(len / .5)), d = mat(door, { roughness: .4 }), e = mat(shade(door, .68)), t = mat(top, { roughness: .18 }), h = mat('#c9ccd0', { metalness: .9, roughness: .25 }), st = mat('#aeb3b6', { metalness: .85, roughness: .3 });
      k.box(e, len, .84, .54, 0, 0, -.02); k.box(t, len + .04, .045, .62, 0, .84, 0); k.box(tmat(tex('splash', 128, 128, (g, w, h2, r) => tiles(g, w, h2, r, 4, '#eef0ec', '#bfc2bd', 6))), len, .55, .012, 0, .885, -.29);
      for (let i = 0; i < n; i++) { const w = len / n, x = -len / 2 + w * (i + .5); k.box(d, w - .025, .72, .025, x, .09, .26); k.box(h, .014, .16, .025, x + (i % 2 ? -1 : 1) * (w / 2 - .07), .58, .285); k.box(d, w - .025, .6, .32, x, 1.55, -.14); k.box(h, .014, .12, .02, x + (i % 2 ? -1 : 1) * (w / 2 - .07), 1.6, .03); }
      const sx = -len / 2 + .5; k.box(st, .56, .012, .42, sx, .885, 0); k.box(mat('#6c7073', { metalness: .7, roughness: .4 }), .42, .006, .3, sx, .896, .01); k.cyl(st, .014, .014, .24, sx, .89, -.2, 8); k.box(st, .022, .022, .17, sx, 1.12, -.13); },
  };
  const LOOK = [   // three looks of each: the wall (top, bottom), the floor, the cloth
    { top: '#d9c98e', low: '#6d8a5a', door: '#5b3320', fl: ['carpetR', 'terrazzo', 'tileC', 'marble'], cl: ['#1f5d50', '#f2c230', '#e9e3d2'], cur: ['#7c1f2a', '#e6b83c', '#f1e6cf'], cab: '#7b4a2a', ct: '#2a2a2c' },
    { top: '#bcd3d6', low: '#3f6f86', door: '#3a2417', fl: ['carpetB', 'cement', 'tileG', 'wood'], cl: ['#7a2350', '#f1a33a', '#d8e4e8'], cur: ['#24507a', '#f0d68a', '#dfe8ee'], cab: '#e6e3da', ct: '#4a3b30' },
    { top: '#e6bfa0', low: '#9a4f36', door: '#4b2c1a', fl: ['cement', 'tileC', 'terrazzo', 'tileC'], cl: ['#c4502c', '#f4e2b0', '#2c5a3f'], cur: ['#2c6a4a', '#f3dba0', '#c65a2e'], cab: '#33505a', ct: '#ddd8cd' },
  ];
  const RICH = [{ top: '#ece5d6', low: '' }, { top: '#dde3e2', low: '' }, { top: '#e9dccb', low: '' }];
  // which bought pieces stand in it: [piece, x, z, turn]
  const pick = (v, ...L) => L[v % L.length];

  // ---------------------------------------------------------------- the plans
  // v: 0-2 one of three looks, +3 a house in a normal street, +6 in a good area (below 3: a poor area, the house is falling apart)
  const POOR = { sofa_cream: 'sofa_grey', sofa_navy: 'sofa_grey', sofa_emerald: 'sofa_grey', sofa_L: 'sofa_grey', sofa_leather: 'sofa_navy', tv_75: 'tv_55', bed_king: 'bed_queen', armchair_leather: 'armchair_ankara', bean_bag: 'armchair_ankara', armchair_royal: 'armchair_ankara', coffee_marble: 'coffee_wood', coffee_round: 'coffee_wood', standing_ac: 'standing_fan', home_bar: 'sideboard', aquarium: 'sideboard', dining_6: 'dining_4', rug_persian: 'rug_beige', water_dispenser: '', plant_big: '', dresser: '' },
    FINE = { standing_fan: 'standing_ac', armchair_ankara: 'armchair_leather', bean_bag: 'armchair_leather', rug_beige: 'rug_persian', coffee_wood: 'coffee_marble', bed_single: 'bed_single' };
  function plan(type, v) { const cd = Math.min(2, v / 3 | 0); BAD = !cd; const [K, F] = plan0(type, v % 3, cd); BAD = false; lid(K, type, cd); const big = /^(self|mini|two|dup)$/.test(type), M = cd === 0 ? POOR : cd === 2 && big ? FINE : {}; return [K, F.map(f => [M[f[0]] ?? f[0], ...f.slice(1)]).filter(f => f[0])]; }
  function plan0(type, v, cd) {
    const lev = LEV[cd], paint = (top, low, old, o) => A.nz ? REAL('plas', top, { ...o, low, lev }) : tmat( wallPaint(top, low, old), o), cem = (lv = lev) => A.nz ? REAL('flat', '#8d877d', { low: 'cement', lev: lv, roughness: .92 }) : FLOORS.cement();
    const flr = (n, cheap) => n === 'cement' ? cd === 2 ? FLOORS.tileG() : cem() : cd || n === 'planks' ? FLOORS[n]() : cheap ? cem() : tmat(FLOORS[n](), { color: '#a8987c', roughness: .85 });
    const K = new Kit(), L = LOOK[v % 3], F = [], fur = (id, x, z, ry = 0) => F.push([id, x, z, ry]), cl = cloth(...L.cl), cur = cloth(...L.cur);
    const exit = (x, z, y = 0) => { K.mark('exit', x, 1, z - .55, 0); K.mark('spawn', x, 0, z - 1.0, Math.PI); };
    if (type === 'zinc' || type === 'wood' || type === 'single') {
      const X = type === 'zinc' ? 1.8 : 1.95, Z = type === 'zinc' ? 1.9 : 2.15, dx = -X + .75;
      const W = type === 'zinc' ? zincs(pick(v, '#a9b0b4', '#9aa8a0', '#b3aba0'), { lev: [1, .55, .1][cd], metalness: .15, roughness: .65 }) : type === 'wood' ? planks({ roughness: .85, color: ['#86694c', '#96724c', '#a5794c'][cd], lev: [1, .5, .1][cd] }) : paint(L.top, L.low, 2, { roughness: .85 });
      K.floor(type === 'wood' ? planks({ roughness: .9, color: ['#755b42', '#8a6947', '#a5794c'][cd], lev: [1, .5, .1][cd] }) : type === 'zinc' ? cem() : flr(L.fl[0], true), -X, -Z, X, Z, 1.2, 0, .9);
      K.wall(W, -X, Z, X, Z, [[dx + X - .42, dx + X + .42, 0, 2.1], [X + .35, X + 1.25, 1, 1.95]]).wall(W, -X, -Z, X, -Z).wall(W, -X, -Z, -X, Z).wall(W, X, -Z, X, Z);
      if (type !== 'single') { const b = mat('#5d3f25', { roughness: .8 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box(b, .09, H, .09, sx * (X - .1), 0, sz * (Z - .1)); for (const y of [1.3, 2.6]) { K.box(b, X * 2 - .1, .07, .05, 0, y, -Z + .1); for (const s of [-1, 1]) K.box(b, .05, .07, Z * 2 - .1, s * (X - .1), y, 0); } }
      if (!cd && type === 'zinc') { const o = { lev: 1, metalness: .15, roughness: .7 }, f = T / 2 + .012; K.box(zincs('#5f8296', o), .95, .8, .02, .55, .25, -Z + f).box(zincs('#a07a5c', o), .7, .62, .02, -.75, 1.5, -Z + f).box(zincs('#7d8a72', o), .02, .9, .8, -X + f, .1, .3).box(zincs('#9c6a4c', o), .02, .7, .95, X - f, 1.25, -.5); for (const [a, y, e] of [[-.2, 2.1, .022], [.95, 1.45, .016], [-1.2, .8, .014], [.3, 1.25, .012]]) K.add(new THREE.CircleGeometry(e, 8), HOLE, a, y, -Z + f + .014); }
      if (!cd && type === 'wood') { const f = T / 2 + .012; for (const [a, y, w] of [[-.7, 1.068, .8], [.6, 1.78, 1.1], [-.2, 2.314, .5], [.9, .534, .6]]) K.box(HOLE, w, .007, .004, a, y, -Z + f - .01); K.box(planks({ roughness: .95 }), 1.1, .16, .03, .35, 1.3, -Z + f, 0).box(mat('#8f8a80', { metalness: .3, roughness: .7 }), .5, .42, .012, -1.1, .3, -Z + f); }
      frame(K, dx, Z, .84, 'x', type === 'single' ? pick(v, '#7a3b22', '#1f5a7a', '#7a1f2a') : '#6a4626'); win(K, .8, Z, .9, 'x', cur, 1, 1.95);
      exit(dx, Z); K.lamp(0, 0, 75);
      K.at(X - .72, -Z + 1.12, 0, k => (type === 'single' && v !== 1 ? S.bedWood : S.foam)(k, cl)); K.mark('bed', X - 1.45, .3, -Z + 1.2, Math.PI / 2);
      K.at(-X + .32, -.75, Math.PI / 2, k => S.rope(k)); K.mark('ward', -X + .8, 1, -.75, -Math.PI / 2);
      K.at(-X + .5, -Z + .3, 0, k => S.ghana(k)); K.at(-X + 1.15, -Z + .26, .2, k => S.jerry(k, pick(v, '#e2b62f', '#2f74b8', '#e8e2d2')));
      K.at(X - .4, .7, -Math.PI / 2, k => S.oldTv(k)); K.at(.2, .85, -2.6, k => S.chair(k, pick(v, '#e9e6dd', '#2f6fae', '#b4322c')));
      K.at(-X + .3, Z - .35, 0, k => S.bucket(k, pick(v, '#2f74b8', '#c23b35', '#3a8a55'))); K.at(X - .14, Z - .2, 0, k => S.broom(k));
      K.add(new THREE.PlaneGeometry(.36, .5), tmat(paper(pick(v, '#1f6b3a', '#a02828', '#23508a'), pick(v, 'NAIJA 2026', 'LAGOS', 'JESUS IS LORD'))), -.15, 1.75, -Z + T / 2 + .02);
      if (type === 'single') { K.at(X - .5, Z - .45, Math.PI, k => { S.table(k); S.pots(k); }); K.at(.35, Z - .42, 0, k => S.stove(k)); K.mark('stove', .55, .6, Z - .95, 0); fur('standing_fan', -X + .4, .4, Math.PI / 2 + .4); }
      return [K, F];
    }
    if (type === 'double') {
      const X = 2.1, Zf = 3.9, Zb = -3.7, dx = -1.2, W = paint(L.top, L.low, 1.5, { roughness: .8 });
      K.floor(flr(L.fl[0], true), -X, 0, X, Zf).floor(flr(pick(v, 'cement', 'carpetB', 'carpetR')), -X, Zb, X, 0);
      K.wall(W, -X, Zf, X, Zf, [[.48, 1.32, 0, 2.1], [2.6, 3.8, 1, 2.05]]).wall(W, -X, Zb, X, Zb, [[1.5, 2.7, 1, 2.05]]).wall(W, -X, Zb, -X, Zf).wall(W, X, Zb, X, Zf).wall(W, -X, 0, X, 0, [[2.9, 3.74, 0, 2.1]]);
      frame(K, dx, Zf, .84, 'x', L.door); frame(K, 1.22, 0, .84, 'x', null); win(K, 1.1, Zf, 1.2, 'x', cur); win(K, 0, Zb, 1.2, 'x', cur, 1, 2.05, 1);
      exit(dx, Zf); K.lamp(0, 2, 80).lamp(0, -2, 65);
      fur('loveseat', X - .55, 1.95, -Math.PI / 2); K.mark('sofa', X - 1.2, .4, 1.95, -Math.PI / 2); fur(pick(v, 'rug_beige', 'rug_grey', 'rug_beige'), .1, 1.95, Math.PI / 2); fur('coffee_wood', .3, 1.8, Math.PI / 2);
      K.at(-X + .42, 1.5, Math.PI / 2, k => S.oldTv(k)); K.mark('tv', -X + 1.0, 1, 1.5, -Math.PI / 2); fur('standing_fan', -X + .4, .45, .8); K.at(-X + .4, 2.35, Math.PI / 2, k => S.chair(k, pick(v, '#b4322c', '#e9e6dd', '#2f6fae')));
      K.at(-X + .85, Zb + 1.12, 0, k => S.bedWood(k, cl)); K.mark('bed', -X + 1.75, .3, Zb + 1.3, -Math.PI / 2); fur('wardrobe_2', X - .42, Zb + 1.0, -Math.PI / 2); K.mark('ward', X - 1.05, 1, Zb + 1.0, Math.PI / 2);
      K.at(-X + .36, -.55, Math.PI / 2, k => S.stove(k)); K.at(-X + .36, -1.15, Math.PI / 2, k => { S.table(k, '#5d4a38'); S.pots(k); }); K.mark('stove', -X + .95, .6, -.65, -Math.PI / 2); K.at(X - .3, -2.05, 0, k => S.bucket(k, '#2f74b8')); K.at(X - .38, -1.55, .2, k => S.ghana(k));
      K.add(new THREE.PlaneGeometry(.4, .55), tmat(paper(pick(v, '#a02828', '#23508a', '#1f6b3a'), pick(v, 'LAGOS', 'NAIJA 2026', 'GOD IS GOOD'))), -.4, 1.8, T / 2 + .02);
      return [K, F];
    }
    // a bathroom: tiled walls and floor, toilet, basin, shower; [x0,z0,x1,z1], the wall with the fittings is at the back (z0)
    const bath = (x0, z0, x1, z1) => { const w = x1 - x0, d = z1 - z0, tl = tmat(tex('batht' + v, 128, 128, (g, a, b, r) => tiles(g, a, b, r, 4, pick(v, '#e8efee', '#dfe9ef', '#f0eadf'), '#b5bcbb', 5)), cd ? { roughness: .2 } : { roughness: .5, color: '#b3a382' });
      K.floor(cd ? FLOORS.bath() : tmat(FLOORS.bath(), { color: '#a8987c', roughness: .7 }), x0, z0, x1, z1, 1.2, .012, .35); const pn = (len, x, z, ry) => { const g = new THREE.PlaneGeometry(len, 2.1), U = g.attributes.uv; for (let i = 0; i < 4; i++) U.setXY(i, U.getX(i) * len / .8, U.getY(i) * 2.1 / .8); K.add(g, tl, x, 1.05, z, ry); };
      pn(w - T, (x0 + x1) / 2, z0 + T / 2 + .012, 0); pn(d - T, x1 - T / 2 - .012, (z0 + z1) / 2, -Math.PI / 2);
      K.at(x1 - .55, z0 + .55, 0, k => S.shower(k)); K.mark('bath', x1 - .7, .1, Math.min(z1 - .4, z0 + 1.25), Math.PI); K.at(x1 - 1.38, z0 + .4, 0, k => S.wc(k)); K.mark('toilet', x1 - 1.4, .4, z0 + 1.1, Math.PI); if (w > 2.2) K.at(x1 - 2.05, z0 + .3, 0, k => S.basin(k)); else K.at(x1 - .32, z1 - .5, -Math.PI / 2, k => S.basin(k)); K.at(x1 - .28, z0 + 1.2, 0, k => S.bucket(k, '#3a8a55')); K.lamp((x0 + x1) / 2, (z0 + z1) / 2, 45); };
    if (type === 'self') {
      const X = 2.9, Z = 2.7, W = paint(L.top, v === 1 ? '' : L.low, .8, { roughness: .75 }), bx = .75, bz = -.55;
      K.floor(flr(L.fl[2], true), -X, -Z, X, Z); K.wall(W, -X, Z, X, Z, [[.65, 1.55, 0, 2.1], [2.35, 3.65, 1, 2.05]]).wall(W, -X, -Z, X, -Z, [[1, 2.3, 1, 2.05], [4.9, 5.4, 1.6, 2.1]]).wall(W, -X, -Z, -X, Z).wall(W, X, -Z, X, Z).wall(W, bx, -Z, bx, bz, [[1.1, 1.86, 0, 2.1]]).wall(W, bx, bz, X, bz);
      frame(K, -X + 1.1, Z, .9, 'x', L.door); frame(K, bx, -Z + 1.48, .76, 'z', null); win(K, .1, Z, 1.3, 'x', cur); win(K, -X + 1.65, -Z, 1.3, 'x', cur, 1, 2.05, 1); win(K, 2.25, -Z, .5, 'x', null, 1.6, 2.1, 1);
      exit(-X + 1.1, Z); K.lamp(-.9, 0, 90).lamp(1.9, 1.2, 55); bath(bx, -Z, X, bz);
      fur('bed_queen', -X + 1.25, -Z + 1.25, 0); K.mark('bed', -X + 2.75, .4, -Z + 1.3, -Math.PI / 2); fur('nightstand', -X + 2.7, -Z + .36, 0); fur('wardrobe_2', -X + .42, .75, Math.PI / 2); K.mark('ward', -X + 1.05, 1, .75, -Math.PI / 2);
      fur('tv_55', .15, Z - .36, Math.PI); K.mark('tv', .15, 1, Z - 1.1, 0); fur(pick(v, 'armchair_ankara', 'armchair_leather', 'bean_bag'), -.4, .45, .2); fur('standing_fan', -X + .35, 1.75, 1.5); fur('rug_grey', -1, .75, 0);
      K.at(X - .36, 1.25, -Math.PI / 2, k => S.counter(k, 1.5, L.cab, L.ct)); fur('cooker', X - .4, .02, -Math.PI / 2); K.mark('stove', X - 1.1, .9, .3, Math.PI / 2); fur('fridge', X - .45, Z - .46, Math.PI);
      return [K, F];
    }
    if (type === 'mini') {
      const X = 3.8, Z = 3.7, m = .7, R = RICH[v % 3], W = paint(v === 2 ? L.top : R.top, '', .5, { roughness: .75 }), zb = -.2, zk = -1.25;
      K.floor(cd === 2 ? FLOORS.marble() : flr(L.fl[2]), -X, zb, m, Z).floor(flr(pick(v, 'tileC', 'wood', 'tileG')), -X, -Z, m, zb).floor(flr('tileG'), m, zk, X, Z);
      K.wall(W, -X, Z, X, Z, [[.75, 1.65, 0, 2.1], [2.3, 3.9, .9, 2.1], [5.5, 6.6, 1.1, 2.05]]).wall(W, -X, -Z, X, -Z, [[1.2, 2.7, 1, 2.05], [6.4, 6.9, 1.6, 2.1]]).wall(W, -X, -Z, -X, Z).wall(W, X, -Z, X, Z).wall(W, -X, zb, m, zb, [[2.18, 3.02, 0, 2.1]]).wall(W, m, -Z, m, Z, [[1.28, 2.18, 0, 2.1], [6.25, 7.15, 0, 2.1]]).wall(W, m, zk, X, zk);
      frame(K, -X + 1.2, Z, .9, 'x', L.door); frame(K, -X + 2.6, zb, .84, 'x', null); frame(K, m, -Z + 1.73, .9, 'z', null); frame(K, m, -Z + 6.7, .9, 'z', null);
      win(K, -.7, Z, 1.6, 'x', cur, .9, 2.1); win(K, 2.25, Z, 1.1, 'x', null, 1.1, 2.05); win(K, -X + 1.95, -Z, 1.5, 'x', cur, 1, 2.05, 1); win(K, 2.85, -Z, .5, 'x', null, 1.6, 2.1, 1);
      exit(-X + 1.2, Z); K.lamp(-1.6, 1.7, 95).lamp(-1.6, -1.9, 75).lamp(2.2, 1.2, 70); bath(m, -Z, X, zk);
      fur(pick(v, 'sofa_grey', 'sofa_cream', 'sofa_navy'), -X + .6, 1.35, Math.PI / 2); K.mark('sofa', -X + 1.3, .4, 1.35, Math.PI / 2); fur('coffee_wood', -X + 2.0, 1.3, Math.PI / 2); fur(pick(v, 'rug_beige', 'rug_persian', 'rug_beige'), -X + 1.9, 1.4, Math.PI / 2); fur('tv_55', m - .4, 1.3, -Math.PI / 2); K.mark('tv', m - 1.05, 1, 1.3, Math.PI / 2); fur(pick(v, 'armchair_ankara', 'armchair_leather', 'armchair_ankara'), -1.35, 3.1, 2.9); fur('standing_fan', -X + .4, 2.9, 1.8);
      fur('bed_queen', -X + 1.35, -Z + 1.25, 0); K.mark('bed', -X + 2.85, .4, -Z + 1.4, -Math.PI / 2); fur('nightstand', -X + 2.85, -Z + .36, 0); fur('wardrobe_2', -X + 1, zb - .45, Math.PI); K.mark('ward', -X + 1, 1, zb - 1.05, 0);
      K.at(X - .38, 1.15, -Math.PI / 2, k => S.counter(k, 2.2, L.cab, L.ct)); fur('cooker', X - .4, -.5, -Math.PI / 2); K.mark('stove', X - 1.15, .9, -.4, Math.PI / 2); fur('fridge', X - .46, Z - .48 - .2, -Math.PI / 2); fur('water_dispenser', m + .3, .2, Math.PI / 2);
      return [K, F];
    }
    // two bedrooms (a flat; a duplex's ground floor is the same idea, bigger and finer)
    const D = type === 'dup', x0 = D ? -6.4 : -5, xc = D ? 0 : -.2, xd = D ? 1.6 : 1.2, x1 = D ? 6.4 : 5, z0 = D ? -5 : -4.2, zm = D ? -.4 : -.2, z1 = D ? 5.2 : 4.2, zs = D ? -2 : -1.4, zk = D ? 1 : 1, R = RICH[v % 3];
    const W = paint(R.top, '', .25, { roughness: .7 }), fl = flr(D || cd === 2 ? 'marble' : L.fl[2]), wood = flr(D ? 'wood' : pick(v, 'wood', 'tileC', 'tileG')), dw = .9;
    K.floor(fl, x0, zm, xd, z1, D ? 1.6 : 1.2, 0, D ? .18 : .5).floor(fl, xc, z0, xd, zm, D ? 1.6 : 1.2, 0, D ? .18 : .5).floor(wood, x0, z0, xc, zm).floor(wood, xd, z0, x1, zs).floor(FLOORS[D ? 'marble' : 'tileG'](), xd, zk, x1, z1, 1.2, 0, .4);
    const ex = D ? -2.4 : -3.7, op = (c, w = dw) => [c - w / 2, c + w / 2, 0, 2.1], b1 = z0 + (D ? 3.4 : 3), b2 = z0 + (D ? 1.8 : 1.6), bb = D ? -1.25 : -.8, kk = D ? 3 : 2.6;
    K.wall(W, x0, z1, x1, z1, [op(ex - x0, D ? 1.1 : .9), D ? [5.0, 7.2, .5, 2.3] : [2.3, 4.7, .8, 2.15], [xd - x0 + 1.2, xd - x0 + 2.6, 1.15, 2.1]].concat(D ? [[.7, 2.6, .5, 2.3]] : [])).wall(W, x0, z0, x1, z0, [[1.4, 3.2, .9, 2.1], [xd - x0 + 1.1, xd - x0 + 2.7, .9, 2.1]]).wall(W, x0, z0, x0, z1, D ? [[6.6, 8.4, .8, 2.2]] : []).wall(W, x1, z0, x1, z1, [[zs - z0 + .9, zs - z0 + 1.5, 1.6, 2.15]]);
    K.wall(W, x0, zm, xc, zm).wall(W, xc, z0, xc, zm, [op(b1 - z0)]).wall(W, xd, z0, xd, z1, [op(b2 - z0), op(bb - z0, .8), op(kk - z0, D ? 1.2 : .9)]).wall(W, xd, zs, x1, zs).wall(W, xd, zk, x1, zk);
    frame(K, ex, z1, D ? 1.1 : .9, 'x', L.door); frame(K, xc, b1, dw, 'z', null); frame(K, xd, b2, dw, 'z', null); frame(K, xd, bb, .8, 'z', null); frame(K, xd, kk, D ? 1.2 : .9, 'z', null);
    if (D) { win(K, x0 + 6.1, z1, 2.2, 'x', cur, .5, 2.3); win(K, x0 + 1.65, z1, 1.9, 'x', cur, .5, 2.3); win(K, x0, z0 + 7.5, 1.8, 'z', cur, .8, 2.2, 1); } else win(K, x0 + 3.5, z1, 2.4, 'x', cur, .8, 2.15);
    win(K, xd + 1.9, z1, 1.4, 'x', null, 1.15, 2.1); win(K, x0 + 2.3, z0, 1.8, 'x', cur, .9, 2.1, 1); win(K, xd + 1.9, z0, 1.6, 'x', cur, .9, 2.1, 1); win(K, x1, zs + 1.2, .6, 'z', null, 1.6, 2.15);
    exit(ex, z1); bath(xd, zs, x1, zk); K.lamp((x0 + xd) / 2 - .6, (zm + z1) / 2, 120).lamp((x0 + xc) / 2, (z0 + zm) / 2, 85).lamp((xd + x1) / 2, (z0 + zs) / 2, 75).lamp((xd + x1) / 2, (zk + z1) / 2, 75).lamp((xc + xd) / 2, z0 + 1.6, 45);
    if (D) { // a white ceiling band with gold line, round the parlour
      const w = mat('#fbf8f1'), g = mat('#c9a24a', { metalness: .7, roughness: .3 }); for (const [a, b, c, d] of [[x0 + .3, (zm + z1) / 2, .5, z1 - zm - .1], [xd - .3, (zm + z1) / 2, .5, z1 - zm - .1], [(x0 + xd) / 2, zm + .3, xd - x0 - .1, .5], [(x0 + xd) / 2, z1 - .3, xd - x0 - .1, .5]]) { K.box(w, c, .14, d, a, H - .16, b); K.box(g, c > d ? c : c + .02, .02, d > c ? d : d + .02, a, H - .175, b); }
      fur(pick(v, 'sofa_emerald', 'sofa_L', 'sofa_leather'), x0 + (v % 3 === 1 ? 1.7 : .65), 2.1, Math.PI / 2); K.mark('sofa', x0 + (v % 3 === 1 ? 3.3 : 1.35), .4, 2.1, Math.PI / 2); fur(pick(v, 'coffee_marble', 'coffee_round', 'coffee_marble'), -3.6, 2.1, Math.PI / 2); fur(pick(v, 'rug_persian', 'rug_grey', 'rug_persian'), -3.8, 2.1, Math.PI / 2); fur('tv_75', -3.7, zm + .42, 0); K.mark('tv', -3.7, 1, zm + 1.1, Math.PI);
      fur('plant_big', x0 + .85, zm + .8, .4); fur('standing_ac', x0 + .4, z1 - .5, 2.2); fur(pick(v, 'home_bar', 'aquarium', 'sideboard'), pick(v, .35, 1.2, 1.2), pick(v, 4.2, 4.2, 4.2), -Math.PI / 2); fur(pick(v, 'dining_6', 'dining_4', 'dining_6'), -.55, 1.55, 0); fur('armchair_royal', -2.0, 3.55, 3.4);
      fur('bed_king', -3.6, z0 + 1.25, 0); K.mark('bed', -1.95, .4, z0 + 1.5, -Math.PI / 2); fur('nightstand', -1.95, z0 + .36, 0); fur('nightstand', -5.25, z0 + .36, 0); fur('wardrobe_4', x0 + 1.75, zm - .45, Math.PI); K.mark('ward', x0 + 1.75, 1, zm - 1.1, 0); fur('dresser', x0 + .62, z0 + 2.3, Math.PI / 2);
      fur('bed_queen', x1 - 1.3, z0 + 1.25, 0); fur('wardrobe_2', xd + 1.1 + .7, zs - .45, Math.PI); fur('desk_set', xd + .85, z0 + .75, Math.PI);
      K.at(x1 - .38, 2.9, -Math.PI / 2, k => S.counter(k, 2.8, L.cab, L.ct)); fur('cooker', x1 - .4, 1.55 - .06, -Math.PI / 2); K.mark('stove', x1 - 1.15, .9, 1.65, Math.PI / 2); fur('fridge', x1 - .46, z1 - .5, -Math.PI / 2); fur('freezer', xd + .8, z1 - .45, Math.PI); fur('water_dispenser', xd + .32, 1.5, Math.PI / 2);
    } else {
      fur(pick(v, 'sofa_cream', 'sofa_grey', 'sofa_navy'), x0 + .6, 1.55, Math.PI / 2); K.mark('sofa', x0 + 1.3, .4, 1.55, Math.PI / 2); fur(pick(v, 'coffee_round', 'coffee_wood', 'coffee_marble'), x0 + 1.95, 1.5, Math.PI / 2); fur(pick(v, 'rug_persian', 'rug_beige', 'rug_grey'), x0 + 1.95, 1.5, Math.PI / 2); fur('tv_55', -2.6, zm + .38, 0); K.mark('tv', -2.6, 1, zm + 1.0, Math.PI); fur('armchair_ankara', -1.55, 3.3, -2.7); fur('dining_4', .1, 2.35, 0); fur('standing_fan', x0 + .4, .3, .8);
      fur('bed_queen', -3.3, z0 + 1.25, 0); K.mark('bed', -1.8, .4, z0 + 1.3, -Math.PI / 2); fur('nightstand', -1.85, z0 + .36, 0); fur('wardrobe_2', x0 + 1.1, zm - .45, Math.PI); K.mark('ward', x0 + 1.1, 1, zm - 1.05, 0); fur('dresser', x0 + .62, zm - 1.9, Math.PI / 2);
      fur('bed_single', x1 - .75, z0 + 1.25, 0); fur('desk_set', xd + 1.55, z0 + .7, Math.PI); fur('wardrobe_2', x1 - 1.0 - .4, zs - .42, Math.PI);
      K.at(x1 - .38, 2.75, -Math.PI / 2, k => S.counter(k, 1.8, L.cab, L.ct)); fur('cooker', x1 - .4, 1.42, -Math.PI / 2); K.mark('stove', x1 - 1.15, .9, 1.55, Math.PI / 2); fur('fridge', xd + .5, z1 - .5, Math.PI);
    }
    return [K, F];
  }
  // a piece of NAIJA HOME furniture (the file once, then copies that share it)
  function piece(id) { if (!FUR.has(id)) { const p = glb('fur_' + id).then(g => { g.scene.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.transparent || m.opacity < 1) { m.depthWrite = false; m.side = THREE.DoubleSide; } }); return g.scene; }); p.catch(() => FUR.delete(id)); FUR.set(id, p); } return FUR.get(id); }
  // bare: without the shop furniture, which your own arranging puts there piece by piece (home.js); the spots that belong to it go too
  const OF = { bed: /^bed_/, ward: /^wardrobe/, tv: /^tv_/, sofa: /^(sofa|loveseat)/, stove: /^cooker/ }, STOCK = new Map();
  const build = (type, v, bare) => { const [K, F] = plan(type, v); STOCK.set(type + v, F); if (!bare) return assemble(K, F, type); for (const [m, re] of Object.entries(OF)) if (F.some(f => re.test(f[0]))) for (const o of K.g.children.filter(o => o.name === 'MARK_' + m)) K.g.remove(o); return assemble(K, [], type); };
  const stock = (type, v) => { if (!STOCK.has(type + v)) STOCK.set(type + v, plan(type, v)[1]); return STOCK.get(type + v); };
  async function assemble(K, F, type) {   // (the hotel rooms in hotel.js are put together here too)
    const root = K.done(), miss = [];
    await Promise.all(F.map(async ([id, x, z, ry]) => { try { const o = (await piece(id)).clone(); o.position.set(x, /^rug_/.test(id) ? .018 : 0, z); o.rotation.y = ry; o.name = 'FUR_' + id; root.add(o); } catch (e) { miss.push(id); } }));
    if (miss.length) console.warn('to let: furniture missing', type, miss.join(' '));
    return { scene: root };
  }
  // an outside toilet to stand behind a house: zinc sheets or planks on a frame, a leaning door, a vent pipe, a drum of water
  function outhouse(kind) {
    const K = new Kit(), zi = kind === 'zinc', W = zi ? zincs('#a3a9ab', { metalness: .15, roughness: .65, side: THREE.DoubleSide }) : planks({ roughness: .9 }), b = mat('#54381f', { roughness: .9 }), w = 1.35, d = 1.45, h = 2.15;
    K.box(mat('#8d877d'), w + .3, .1, d + .3, 0, 0, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box(b, .08, h + (sz < 0 ? -.1 : .15), .08, sx * w / 2, .1, sz * d / 2);
    for (const s of [-1, 1]) K.box(W, .035, h - .12, d, s * w / 2, .16, 0); K.box(W, w, h - .15, .035, 0, .16, -d / 2); for (const s of [-1, 1]) K.box(W, .24, h - .05, .035, s * (w / 2 - .12), .16, d / 2);
    K.at(-w / 2 + .24, d / 2, -.5, k => { k.box(zi ? zincs('#7d8f97', { metalness: .15, roughness: .65 }) : W, .82, h - .4, .035, .41, .18, 0); for (const y of [.5, 1.5]) k.box(b, .8, .07, .06, .41, y, .03); });
    const r = new THREE.BoxGeometry(w + .4, .03, d + .55); r.rotateX(.12); K.add(r, zincs('#9a7b66', { metalness: .15, roughness: .7 }), 0, h + .22, .02); for (const [x, z] of [[-.4, .5], [.35, -.3]]) K.box(mat('#6e665c'), .3, .1, .2, x, h + .24 - z * .12, z);
    K.at(0, -.35, 0, k => S.wc(k, '#d9d3c4')); K.cyl(mat('#d9d6cc'), .045, .045, 2.7, w / 2 + .1, 0, -d / 2 + .1, 8); K.cyl(mat('#2c5a8a', { roughness: .5 }), .28, .28, .85, -w / 2 - .42, 0, .1, 18); K.cyl(mat('#5d8a96', { roughness: .1 }), .26, .26, .01, -w / 2 - .42, .82, .1, 18); K.at(-w / 2 - .35, .65, 0, k => S.bucket(k, '#c23b35'));
    return K.done();
  }
  return { build, stock, outhouse, night, parts: { THREE, Kit, S, FLOORS, H, T, frame, mat, tmat, tex, tiles, noise, cloth, wallPaint, shade, pick, assemble, piece } };
}
