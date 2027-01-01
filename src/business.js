/* ================= Businesses you own (online): the buka and the barbing salon =================
   Eight bukas and six barbing salons stand by busy roads in Mushin and at the big markets. One that nobody owns has
   FOR SALE on its board; buy it (signed in) and your name goes up on the board for every player to see.
   The buka: cook pots of food, set your prices, hire Iya Basira to sell while you are away, bigger pots, more benches.
   The salon: buy supplies (30 cuts a pack), keep fuel in the generator for when NEPA takes the light, set your prices
   for each cut, hire Barber Sunday, a second chair, an AC. Customers come by themselves (the server counts them: food
   at lunch, cuts in the evening, fewer at night, more when you are cheaper); real players eat or get a cut too, and
   their money is yours. Collect the till at the counter.
   Mama Put by the camps and the canteen in Oja Market are for sale too. A food joint nobody owns is run by its cook:
   open all day, shut at night. The first player to buy one owns it, and hires somebody to sell or works there themself:
   a shift behind the counter, ten customers one after another. Anybody can work a shift at a joint nobody owns, for a wage.
   Everything that matters (who owns what, the stock, the money) lives on the server (server/src/biz.js); this file
   draws the places, the boards, the workers and the customers, and runs the menus. The game passes in `api`. */

// where they stand: clear ground by a big road, front to the road. Found by a search over the map in the test browser.
import { FOOD } from './food.js?v=1';
export const SITES = {
  buka_1: { x: 265.98, z: -17.85, ry: -2.7309, near: 'Mushin' },
  buka_2: { x: -143.05, z: 206.92, ry: 1.4444, near: 'Mushin' },
  buka_3: { x: 82.11, z: -415.92, ry: 2.5985, near: 'Mushin' },
  buka_4: { x: -274.61, z: -379.09, ry: 0.441, near: 'Mushin' },
  buka_5: { x: 738.22, z: 11.62, ry: -1.9326, near: 'Idi-Oro Market' },
  buka_6: { x: 1043.05, z: 537.73, ry: 0.814, near: 'Mushin Market' },
  buka_7: { x: -1058.91, z: -1566.99, ry: -2.0166, near: 'Ladipo Market' },
  buka_8: { x: -4058.97, z: 935.85, ry: -3.0059, near: 'Computer Village' },
  barber_1: { x: 304.73, z: -150.51, ry: 1.8796, near: 'Mushin' },
  barber_2: { x: -180.69, z: 345.03, ry: 0.8915, near: 'Mushin' },
  barber_3: { x: -140.06, z: -425.01, ry: -2.6967, near: 'Mushin' },
  barber_4: { x: 796.67, z: 122.87, ry: -0.1059, near: 'Idi-Oro Market' },
  barber_5: { x: 1141, z: 433.78, ry: -2.3168, near: 'Mushin Market' },
  barber_6: { x: -3963.78, z: 899.85, ry: 1.7712, near: 'Computer Village' },
  pos_1: { x: -95.83, z: 116.51, ry: -2.0246, near: 'Mushin' },
  pos_2: { x: 354.07, z: -61.82, ry: -1.2273, near: 'Mushin' },
  pos_3: { x: -45.52, z: -517.66, ry: -0.5829, near: 'Mushin' },
  pos_4: { x: 860.8, z: 22.13, ry: -0.5133, near: 'Idi-Oro Market' },
  pos_5: { x: 1209.72, z: 580.06, ry: 0.6289, near: 'Mushin Market' },
  pos_6: { x: -4143.5, z: 998.67, ry: -1.1392, near: 'Computer Village' },
};
const kindOf = id => id.split('_')[0];
const FOODS = ['buka', 'mama', 'canteen'];
const STEPS = [.7, .85, 1, 1.2, 1.5, 2];   // price choices, as shares of the usual price
const SERVE_R = 1.9, HERE_R = 14, FOLK = ['mama', 'baba', 'areaboy', 'hawker', 'lady_black', 'girl'];
// each kind: its model (from Blender), its spots in the model's axes (x right, y up, z toward the road), its walls
const KINDS = {
  buka: { glb: 'bk_buka', word: 'buka', Word: 'Buka', worker: 'Iya Basira', workerCast: 'mama',
    sign: { y: 2.56, z: 3.405, w: 3.44, h: .62 }, serve: { x: 0, z: .55 }, staff: { x: -.2, z: -1.15 },
    wait: [[-.9, 1.05, Math.PI], [.4, 1.05, Math.PI], [-.5, 2.45, 0], [.8, 2.45, 0], [1.85, 1.75, -Math.PI / 2]],
    walls: [[0, -1.53, 2.27, 1.53, 2.7], [0, 1.75, 1.42, .4, .8], [0, 1.08, 1.3, .16, .47], [0, 2.42, 1.3, .16, .47], [-2.1, 3.3, .08, .08, 2.3], [2.1, 3.3, .08, .08, 2.3]],
    board: ['#f7f0de', '#1d8a4e', '#1a3a8a'], tagline: 'RICE · AMALA · EBA · POUNDED YAM · COLD DRINKS', map: 'Food · a business you can buy (online)' },
  barber: { glb: 'bb_barber', word: 'salon', Word: 'Salon', worker: 'Barber Sunday', workerCast: 'areaboy',
    sign: { y: 3.12, z: .105, w: 4.86, h: .6 }, serve: { x: 1.9, z: .95 }, staff: { x: -.95, z: -.75 },
    wait: [[-2.2, .75, 0], [-1.3, .75, 0], [-2.9, .6, .4]],
    walls: [[0, -1.22, 3.08, 1.24, 2.8], [3.68, -.4, .34, .26, .6], [-1.65, .75, .85, .16, .47], [.85, 1.8, .33, .2, .9], [-2.93, 1.3, .06, .06, 2.4], [2.93, 1.3, .06, .06, 2.4]],
    board: ['#fbf7ee', '#c0281e', '#16224a'], tagline: 'UNISEX BARBING SALON · LOW CUT · FADE', map: 'Barbing salon · a business you can buy (online)' },
  pos: { glb: 'ps_pos', word: 'POS stand', Word: 'POS', worker: 'Mama Nkechi', workerCast: 'lady_black',
    sign: { y: 1.49, z: 1.5, w: 2.2, h: .78 }, serve: { x: 0, z: .35 }, staff: { x: -.15, z: -1.15 },
    wait: [[1.3, .55, 0], [1.85, .55, 0], [-1.5, .45, .5]],
    walls: [[0, -.5, .72, .34, .95], [1.55, .55, .65, .16, .47], [-1.15, 1.45, .04, .04, 2], [1.15, 1.45, .04, .04, 2], [1.35, -1.25, .05, .05, 2]],
    board: ['#f6f2e8', '#13a05a', '#0c5a34'], tagline: 'WITHDRAWAL · TRANSFER · AIRTIME · BILLS', map: 'POS · send money to players · a business you can buy (online)' },
};

// the food joints that stand in the game already (the game says where): only their board is made here
KINDS.mama = { word: 'Mama Put', Word: 'Mama Put', worker: 'Iya Basira', stand: 1, stall: 1, sign: { x: 1.3, y: .45, z: .43, w: 1.56, h: .54 }, serve: { x: 0, z: 0 }, staff: { x: 1.3, z: -.42 }, wait: [], board: ['#f7f0de', '#1d8a4e', '#1a3a8a'], tagline: 'RICE · BEANS · DODO · AKPU' };
KINDS.canteen = { word: 'canteen', Word: 'Canteen', worker: 'Mama Chichi', stand: 1, sign: { x: 3.35, y: 1.2, z: 3.2, w: 1.9, h: .62 }, serve: { x: 0, z: 3.2 }, staff: { x: -.55, z: -1.25 }, wait: [], board: ['#f7f0de', '#c0281e', '#1a3a8a'], tagline: 'JOLLOF · AMALA · EBA · PEPPER SOUP' };
const ASKS = ['Abeg, give me %.', 'Madam, % sharp sharp!', 'I wan chop %.', 'Hunger dey finish me o. % please.', 'One plate of %, put plenty.', '% for me, no waste time!', 'Good afternoon. % please.', 'My usual: %.'];
const CSS = `#bzW{position:fixed;z-index:57;left:50%;bottom:calc(12px + var(--sb,0px));transform:translateX(-50%);width:min(580px,calc(100vw - 24px - var(--sl,0px) - var(--sr,0px)));box-sizing:border-box;padding:12px 14px 13px;border-radius:20px;background:rgba(18,21,27,.94);color:#f6f1e6;font-family:var(--fb,sans-serif);box-shadow:0 8px 28px rgba(0,0,0,.4)}
#bzW .tp{display:flex;align-items:center;gap:10px;font-size:13.5px;font-weight:700;color:#c9c2b2}#bzW .tp span{flex:1}#bzW .tp button{border:0;border-radius:99px;background:rgba(255,255,255,.12);color:#f6f1e6;font:700 13px var(--fb,sans-serif);min-height:36px;padding:0 14px;cursor:pointer}
#bzW p{margin:5px 0 8px;font-size:19px;font-weight:700;line-height:1.25}#bzW p b{color:#f3c64a}#bzW .tm{height:5px;border-radius:3px;background:rgba(255,255,255,.14);overflow:hidden;margin-bottom:10px}#bzW .tm i{display:block;height:100%;background:#8fce9a;transform-origin:left;animation:bzT linear both}@keyframes bzT{to{transform:scaleX(0)}}
#bzW .ds{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:7px}#bzW .ds button{min-height:46px;border:0;border-radius:13px;background:#efe6d2;color:#1b1d22;font:700 14.5px/1.15 var(--fb,sans-serif);padding:5px 9px;cursor:pointer}#bzW .ds button.ok{background:#4f9a63;color:#fff}#bzW .ds button.no{background:#b5473b;color:#fff}
body.bzwork .tbtns,body.bzwork #joy,body.bzwork .prompt,body.bzwork .goal,body.bzwork .gd-ghost{visibility:hidden}
@media (max-height:420px){#bzW{padding:8px 12px 9px;width:min(700px,calc(100vw - 24px))}#bzW p{font-size:16.5px;margin:2px 0 5px}#bzW .tm{margin-bottom:7px}#bzW .ds button{min-height:42px}#bzW .ds{grid-template-columns:repeat(auto-fit,minmax(120px,1fr))}}`;

export function createBusiness(api) {
  { const e = document.createElement('style'); e.textContent = CSS; document.head.append(e); }
  const { THREE, scene } = api;
  const naira = api.naira;
  const B = {};   // id -> {id, kind, x, z, ry, pub, mine, sign, cv, tex, spots, staffSp}
  let RK = {}, ready = false; const PUB = {}, MINE = {};   // what the server said, also about a place that is not built yet
  const MKT = { l: [], mine: [], lvl: 1, off: new Set(), back: 0 };   // the produce market: the cheapest sales, your own sales, your price level
  try { MKT.lvl = Math.max(0, Math.min(2, +(localStorage.getItem('naija-mkprice') ?? 1))); } catch (e) { /* ignore */ }
  const EM = { tomato: '🍅', cassava: '🥔', yam: '🍠' };
  const W = (s, lx, lz) => { const c = Math.cos(s.ry), sn = Math.sin(s.ry); return { x: s.x + lx * c + lz * sn, z: s.z - lx * sn + lz * c }; };

  // ---- the places, their boards and their walls
  async function build(kind) {
    const KD = KINDS[kind];
    let m = null; try { m = await api.glb(KD.glb); } catch (e) { console.warn(kind + ' model', e); return; }
    const levels = m.geo1 ? [{ geo: m.geo, mat: m.mat, dist: api.Q.lod0 * 1.1, shadow: true }, { geo: m.geo1, mat: m.mat1, dist: api.Q.draw * .9, shadow: false }] : [{ geo: m.geo, mat: m.mat, dist: api.Q.draw * .9, shadow: true }];
    const items = [];
    for (const [id, s] of Object.entries(SITES)) {
      if (kindOf(id) !== kind) continue;
      const y = api.groundY(s.x, s.z); s.y = y; items.push({ x: s.x, y, z: s.z, ry: s.ry, sc: 1 });
      const b = B[id] = { id, kind, ...s, pub: PUB[id] || null, mine: MINE[id], spots: [], staffSp: null };
      for (const [lx, lz, hx, hz, h] of KD.walls) { const w = W(s, lx, lz); api.addOB(w.x, w.z, hx, hz, -s.ry, h, y); }
      // the board: the owner's name, painted in the game
      const cv = document.createElement('canvas'); cv.width = 1024; cv.height = Math.round(1024 * KD.sign.h / KD.sign.w * (kind === 'barber' ? 1.4 : 1));
      if (kind === 'buka') cv.height = 184; if (kind === 'pos') cv.height = 362;
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(KD.sign.w, KD.sign.h), new THREE.MeshStandardMaterial({ map: tex, roughness: .8, metalness: 0, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0 }));
      const sp = W(s, 0, KD.sign.z); sign.position.set(sp.x, y + KD.sign.y, sp.z); sign.rotation.y = s.ry; sign.layers.set(1); scene.add(sign);
      Object.assign(b, { cv, tex, sign });
      paint(b);
      api.mapPlace({ name: kind === 'barber' ? 'Barbing salon' : kind === 'pos' ? 'POS' : 'Buka', sub: KD.map, kind: kind === 'buka' ? 'food' : 'service', x: s.x, z: s.z, id });
    }
    if (items.length) new api.CullSet(levels, items, { shadowDist: api.Q.shR, name: kind });
    ready = true;
  }

  // many small pieces, each its own colour, as one piece to draw
  function oneMesh(q) {
    const P = [], N = [], C = [], col = new THREE.Color();
    for (const [g0, c, x, y, z] of q) { const g = g0.index ? g0.toNonIndexed() : g0, a = g.attributes.position, n = g.attributes.normal; col.set(c); for (let i = 0; i < a.count; i++) { P.push(a.getX(i) + x, a.getY(i) + y, a.getZ(i) + z); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(col.r, col.g, col.b); } g.dispose(); g0.dispose(); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return G;
  }
  function buildStands() {
    for (const s of api.joints ? api.joints() : []) {
      const kind = kindOf(s.id), KD = KINDS[kind], y = api.groundY(s.x, s.z), b = B[s.id] = { id: s.id, kind, ...s, y, pub: PUB[s.id] || null, mine: MINE[s.id], spots: [], staffSp: null };
      const cv = document.createElement('canvas'); cv.width = 768; cv.height = Math.round(768 * KD.sign.h / KD.sign.w);
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const q = []; const add = (geo, col, x, y2, z) => { q.push([geo, col, x, y2, z]); }; let sx = KD.sign.x;
      if (KD.stall) {   // Mama Put's stall beside her, on the side that is free: a table with her pots, an umbrella, the board on the front of the table
        const free = k => [-.6, 0, .6].every(d => [-.3, .5].every(z => { const p = W(s, k * 1.3 + d, z); return !api.blocked(p.x, p.z); })); b.side = free(1) || !free(-1) ? 1 : -1; sx *= b.side;
        const T = [0x8a5a34, 0xd8d9d6, 0x9ea3a6, 0x2f7d4f, 0xefe6d2, 0xb5392c], cyl = (a, h, n = 14) => new THREE.CylinderGeometry(a, a, h, n);
        add(new THREE.BoxGeometry(1.6, .05, .72), T[0], 0, .76, .04); for (const x of [-.74, .74]) for (const z of [-.26, .34]) add(new THREE.BoxGeometry(.06, .74, .06), T[0], x, .37, z); add(new THREE.BoxGeometry(1.6, .58, .03), T[0], 0, .45, .4);
        for (const [x, a, h] of [[-.5, .19, .26], [0, .21, .3], [.48, .17, .22]]) { add(cyl(a, h, 18), T[1], x, .785 + h / 2, 0); add(cyl(a * 1.05, .02, 18), T[2], x, .795 + h, 0); add(cyl(.025, .04, 8), T[5], x, .825 + h, 0); }
        add(cyl(.17, .05, 16), T[4], .26, .81, .27); add(cyl(.022, 2.25, 8), T[2], .72, 1.125, -.34);
        for (let k = 0; k < 8; k++) add(new THREE.ConeGeometry(1.25, .42, 1, 1, true, k * Math.PI / 4, Math.PI / 4), k % 2 ? T[4] : T[3], .35, 2.32, -.02);
        const p = W(s, sx, .05); api.addOB(p.x, p.z, .8, .38, -s.ry, 1.1, y);
      } else { const top = KD.sign.y + KD.sign.h / 2 + .04; add(new THREE.BoxGeometry(.06, top, .06), 0x6b4a2c, -KD.sign.w / 2 + .05, top / 2, -.05); add(new THREE.BoxGeometry(.06, top, .06), 0x6b4a2c, KD.sign.w / 2 - .05, top / 2, -.05); add(new THREE.BoxGeometry(KD.sign.w + .06, KD.sign.h + .06, .03), 0x6b4a2c, 0, KD.sign.y, -.018); }
      const g = new THREE.Group(), body = new THREE.Mesh(oneMesh(q), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide })); body.layers.set(1); body.castShadow = body.receiveShadow = true; g.add(body);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(KD.sign.w, KD.sign.h), new THREE.MeshStandardMaterial({ map: tex, roughness: .85, metalness: 0, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0 })); face.position.set(0, KD.sign.y, KD.stall ? KD.sign.z : 0); face.layers.set(1); g.add(face);
      const p = W(s, sx, KD.stall ? 0 : KD.sign.z); g.position.set(p.x, api.groundY(p.x, p.z), p.z); g.rotation.y = s.ry; scene.add(g); Object.assign(b, { cv, tex, sign: face, stand: g }); paint(b);
    }
  }

  // ---- the board
  function paint(b) {
    const KD = KINDS[b.kind], g = b.cv.getContext('2d'), P = b.pub, Wc = b.cv.width, Hc = b.cv.height, R = RK[b.kind];
    const sale = !P || !P.o, name = sale ? `${KD.word.toUpperCase()} FOR SALE` : (P.n || P.o).toUpperCase();
    g.fillStyle = sale ? '#f4ecd8' : KD.board[0]; g.fillRect(0, 0, Wc, Hc);
    g.strokeStyle = sale ? '#c0281e' : KD.board[1]; g.lineWidth = 14; g.strokeRect(7, 7, Wc - 14, Hc - 14);
    const F = 'Bungee, Impact, "Arial Black", sans-serif', top = Hc * .4, low = Hc * .79;
    let fs = Math.round(Hc * .5); g.font = `${fs}px ${F}`; while (g.measureText(name).width > Wc - 90 && fs > 36) { fs -= 4; g.font = `${fs}px ${F}`; }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillText(name, Wc / 2 + 4, top + 4);
    g.fillStyle = sale ? '#c0281e' : KD.board[2]; g.fillText(name, Wc / 2, top);
    const fd = FOODS.includes(b.kind), sub = sale ? fd ? `${naira(R ? R.price : 100000)} · come inside and buy it` : `${naira(R ? R.price : 100000)} · sign in online and buy it` : KD.tagline, room = sale && !fd ? Wc - 80 : Wc - 2 * 235;
    let f2 = Math.round(Hc * .18); g.font = `600 ${f2}px "Barlow Semi Condensed", Arial, sans-serif`; while (g.measureText(sub).width > room && f2 > 16) { f2 -= 1; g.font = `600 ${f2}px "Barlow Semi Condensed", Arial, sans-serif`; }
    g.fillStyle = '#2a2622'; g.fillText(sub, Wc / 2, low);
    if (!sale || (fd && P)) {
      const open = !!P.open; g.fillStyle = open ? '#1d8a4e' : '#8a8a86'; rr(g, Wc - 210, Hc - 66, 170, 50, 12); g.fill(); g.fillStyle = '#fff'; g.font = `30px ${F}`; g.fillText(open ? 'OPEN' : 'CLOSED', Wc - 125, Hc - 39);
      if (b.kind === 'pos') { g.fillStyle = P.net ? '#13a05a' : '#c0281e'; g.beginPath(); g.arc(80, Hc - 41, 18, 0, 6.3); g.fill(); g.fillStyle = '#2a2622'; g.font = `600 24px Arial, sans-serif`; g.textAlign = 'left'; g.fillText(P.net ? 'NETWORK OK' : 'NETWORK JAM', 106, Hc - 40); g.textAlign = 'center'; }
      if (b.kind === 'barber') { g.fillStyle = P.light ? '#e9b414' : '#5a5a58'; g.beginPath(); g.arc(80, Hc - 41, 18, 0, 6.3); g.fill(); g.fillStyle = '#2a2622'; g.font = `600 22px Arial, sans-serif`; g.textAlign = 'left'; g.fillText(P.light ? 'LIGHT' : 'GEN', 106, Hc - 40); g.textAlign = 'center'; }   // light (NEPA) or not
    }
    b.tex.needsUpdate = true;
  }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  // ---- the people: the worker inside, customers waiting
  function people(b) {
    const KD = KINDS[b.kind], P = b.pub; if (KD.stand) return; const open = !!(P && P.open), near = Math.hypot(api.player().x - b.x, api.player().z - b.z) < 70;
    const wantStaff = near && open && !(WORK && WORK.b === b), wantWait = near && open ? Math.min(KD.wait.length, 1 + (b.id.charCodeAt(b.id.length - 1) % 3)) : 0;
    if (wantStaff && !b.staffSp) { const w = W(b, KD.staff.x, KD.staff.z); b.staffSp = api.spot(KD.workerCast, w.x, w.z, b.ry + (b.kind === 'barber' ? Math.PI : 0), ['idle_1', 'talk', 'idle_1']); }
    else if (!wantStaff && b.staffSp) { api.unspot(b.staffSp); b.staffSp = null; }
    while (b.spots.length < wantWait) { const [lx, lz, r] = KD.wait[b.spots.length], w = W(b, lx, lz); b.spots.push(api.spot(FOLK[(b.spots.length * 3 + b.id.length) % FOLK.length], w.x, w.z, b.ry + r, ['talk', 'idle_1', 'text', 'idle_1'])); }
    while (b.spots.length > wantWait) api.unspot(b.spots.pop());
  }

  // ---- messages from the server
  function on(m) {
    if (m.t === 'bz') {
      if (m.kinds) RK = m.kinds; else if (m.rules) RK.buka = m.rules;
      for (const p of m.s) { PUB[p.id] = p; if (!p.o) MINE[p.id] = null; const b = B[p.id]; if (!b) continue; b.pub = p; if (!p.o) b.mine = null; paint(b); people(b); }
      again();
    } else if (m.t === 'bzlost') {   // taken back in the start over (once)
      const W = { buka: 'buka', mama: 'Mama Put', canteen: 'canteen', barber: 'barbing salon', pos: 'POS stand' }, l = [...new Set(m.k)].map(k => W[k] || k), s = l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1] : l[0];
      api.toast(`Start over: your ${s} don go back on sale. Everybody dey start from zero. Hustle, then buy again!`, 7);
    } else if (m.t === 'bzd') { MINE[m.b.id] = m.b; const b = B[m.b.id]; if (b) { b.mine = m.b; if (CUR === b) again(); } }
    else if (m.t === 'bzorder') order(m);
    else if (m.t === 'bzdone') done(m);
    else if (m.t === 'bzate') { const kd = kindOf(m.id || 'buka'), D = RK[kd] && RK[kd].items[m.k]; if (D && api.ate && api.ate(kd, m.k, D.n)) return; api.heal(40); if (api.eat) api.eat(1); api.toast(`You chop ${D ? D.n.toLowerCase() : 'food'}. Body don set! +40 health`, 3); }
    else if (m.t === 'mk') { MKT.l = m.l || []; again(); }
    else if (m.t === 'mkmine') { const was = MKT.mine; MKT.mine = m.l || []; if (was.some(o => !MKT.off.has(o.id) && !MKT.mine.some(l => l.id === o.id && l.q >= o.q))) setTimeout(() => { if (Date.now() - MKT.back > 1500 && api.ev) api.ev('farm_sell'); }, 700); }   // a buka owner bought from you: that is a sale of a farmer too
    else if (m.t === 'mkback') { MKT.back = Date.now(); const got = []; for (const [k, n] of m.items || []) { api.farmPut(k, n); got.push(`${n} ${k}`); } if (got.length) api.toast(`Back in your farm store from the market: ${got.join(', ')}.`, 3.5); }
    else if (m.t === 'mkerr') { if (m.n > 0 && m.crop) api.farmPut(m.crop, m.n); api.toast(m.m, 3); }
    else if (m.t === 'bzsent') api.toast(`Sent ${naira(m.n)} to ${m.to}${m.fee ? ` (fee ${naira(m.fee)})` : ''}.`, 3.5);
    else if (m.t === 'bzcut') { const D = RK.barber && RK.barber.items[m.k]; api.heal(10); api.toast(`Fresh ${D ? D.n.toLowerCase() : 'cut'}! You look clean. +10 health`, 3); if (api.hairCut) api.hairCut(m.k); }
    else if ((m.t === 'err' || m.t === 'ok') && m.w === 'bz') { api.toast(m.m, 3); setTimeout(again, 50); }
  }
  function signedOut() { if (WORK) lost(); MKT.mine = []; for (const k in MINE) delete MINE[k]; for (const b of Object.values(B)) { b.mine = null; } }

  // ---- at the counter (or the salon door)
  function at() {
    if (!ready || api.mode() !== 'walk') return null; const p = api.player();
    for (const b of Object.values(B)) { if (KINDS[b.kind].stand) continue; const S = KINDS[b.kind].serve, w = W(b, S.x, S.z); if (Math.hypot(p.x - w.x, p.z - w.z) < SERVE_R) return b; }
    return null;
  }
  let CUR = null, VIEW = 'main', WORK = null;
  const foodB = b => !!(RK[b.kind] && RK[b.kind].staff);
  const mineB = b => !!(b && b.pub && b.pub.o && api.myName() && b.pub.o.toLowerCase() === api.myName().toLowerCase());
  function prompt() {
    const b = at(); if (!b) return null; const P = b.pub, KD = KINDS[b.kind], R = RK[b.kind];
    if (!api.signedIn()) return P && P.o ? `${P.n || KD.Word} · sign in online to ${b.kind === 'barber' ? 'get a cut' : b.kind === 'pos' ? 'send money' : 'eat here'}` : `${KD.Word} for sale · sign in online to buy it`;
    if (foodB(b) && (!P || !P.o)) return P && P.open ? `Eat or work here · for sale ${naira(R.price)}` : `${KD.Word} · opens in the morning · for sale ${naira(R.price)}`;
    if (!P || !P.o) return `Buy this ${KD.word} · ${naira(R ? R.price : 0)}`;
    if (mineB(b)) return `Your ${KD.word} · ${P.n}`;
    return P.open ? (b.kind === 'barber' ? `Get a cut at ${P.n}` : b.kind === 'pos' ? `Send money at ${P.n}` : `Eat at ${P.n}`) : `${P.n} · ${b.kind === 'pos' && P.o && !P.net ? 'network don jam' : 'closed now'}`;
  }
  function action() {
    const b = at(); if (!b) return false;
    if (!api.signedIn()) { api.openSignIn(); return true; }
    CUR = b; VIEW = 'main'; if (mineB(b)) api.send({ t: 'bz', a: 'mine', id: b.id }); refresh(); return true;
  }
  // a joint that stands in the game already (Mama Put, the canteen): its words at the door, and its menu. false: not connected, the game sells as before
  const joint = id => { const b = B[id]; return b && b.pub && foodB(b) && api.signedIn() ? b : null; };
  function jointWord(id) { const b = joint(id); if (!b) return ''; const P = b.pub, KD = KINDS[b.kind]; return mineB(b) ? `Your ${KD.word} · ${P.n}` : P.o ? P.open ? `Eat at ${P.n}` : `${P.n} · closed for the night` : P.open ? `${KD.Word} · eat, work or buy it` : `${KD.Word} · opens in the morning`; }
  function jointOpen(id) { const b = joint(id); if (!b) return false; CUR = b; VIEW = 'main'; if (mineB(b)) api.send({ t: 'bz', a: 'mine', id: b.id }); refresh(); return true; }

  // ---- a shift behind the counter: the server says what each customer wants
  function order(m) {
    const b = B[m.id], R = b && RK[b.kind]; if (!R) return;
    if (!WORK) { if (api.menuOpen() && api.closeMenu) api.closeMenu(); const w = W(b, KINDS[b.kind].staff.x * (b.side || 1), KINDS[b.kind].staff.z); WORK = { b, el: document.createElement('section'), n: 0 }; WORK.el.id = 'bzW'; WORK.el.setAttribute('role', 'dialog'); WORK.el.setAttribute('aria-label', 'Your shift'); document.body.append(WORK.el); document.body.classList.add('bzwork'); freeMouse(); people(b); api.work(true, w.x, w.z, b.ry); }
    const X = WORK; clearTimeout(X.late); X.next = m; const wait = X.n ? 480 : 0; X.n++; clearTimeout(X.show); X.show = setTimeout(() => showOrder(m, R), wait); X.wait = 0; X.t0 = performance.now();
  }
  // the dishes are buttons: the mouse must be free in a shift, also after a click on the street (hold and pull still looks round)
  const freeMouse = () => { if (WORK && document.pointerLockElement) document.exitPointerLock(); };
  document.addEventListener('pointerlockchange', freeMouse);
  function showOrder(m, R) {
    const X = WORK; if (!X) return; const E = X.el, mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }; X.sent = false; E.textContent = '';
    const tp = mk('div', 'tp'), off = mk('button', '', 'Go home'); off.type = 'button'; off.addEventListener('click', () => leave()); tp.append(mk('span', '', `Customer ${m.i} of ${m.of} · ${m.ok} served · ${naira(m.got)}`), off);
    const p = mk('p'), a = ASKS[Math.floor(Math.random() * ASKS.length)].split('%'); p.append('“' + a[0], mk('b', '', R.items[m.k].n), a[1] + '”');
    const tm = mk('div', 'tm'), bar = mk('i'); bar.style.animationDuration = m.ms - 700 + 'ms'; tm.append(bar); const ds = mk('div', 'ds'); X.keys = [];
    for (const k of m.ks) { const q = mk('button', '', R.items[k].n); q.type = 'button'; q.addEventListener('click', () => give(k, q)); ds.append(q); X.keys.push([k, q]); }
    E.append(tp, p, tm, ds); X.late = setTimeout(() => give('', null), m.ms - 650);
  }
  function give(k, q) {
    const X = WORK; if (!X || X.sent) return; X.sent = true; clearTimeout(X.late); const m = X.next, ok = k === m.k; for (const [i, e] of X.keys) if (e === q || i === m.k) e.classList.add(i === m.k ? 'ok' : 'no'); if (ok && api.served) api.served();
    setTimeout(() => { if (WORK === X) { X.wait = performance.now(); api.send({ t: 'bz', a: 'serve', id: X.b.id, k }); } }, Math.max(0, 960 - (performance.now() - X.t0)));
  }
  function lost() { api.send({ t: 'bz', a: 'off', id: WORK.b.id }); stopWork(); api.toast('The line is lost, so your shift ends here. The customers you served are paid. Start again when the line is back.', 5); }   // (the server closes the shift and pays when you go)
  function leave() { const X = WORK; if (!X) return; api.send({ t: 'bz', a: 'off', id: X.b.id }); stopWork(); }
  function stopWork() { const X = WORK; if (!X) return; WORK = null; clearTimeout(X.late); clearTimeout(X.show); X.el.remove(); document.body.classList.remove('bzwork'); people(X.b); api.work(false); }
  function done(m) {
    stopWork(); const m2 = `${m.ok} of ${m.of} customers served. `, money = m.own === 2 ? (m.ok >= m.need ? `${naira(m.got)} sales for the owner` : `You need ${m.need} good ones to be paid. Press WORK and try again`) : m.own ? `${naira(m.got)} in your till` : `${naira(m.got)} for you`;
    api.toast((m.why === 'pot' ? 'The pots are empty. Cook more! ' : m.why === 'sold' ? 'Somebody just bought this place. ' : '') + m2 + money + (m.bonus ? ` + ${naira(m.bonus)} bonus for today's first good shift!` : '.') + (m.own === 2 ? '' : m.left ? ` ${m.left} more ${m.left === 1 ? 'shift' : 'shifts'} today.` : ' No more shifts today.'), 5.5);
  }
  document.addEventListener('keydown', e => { if (!WORK || !WORK.keys || e.repeat) return; const q = WORK.keys[+e.key - 1]; if (q) { e.preventDefault(); e.stopPropagation(); q[1].click(); } }, true);

  const send = (a, o = {}) => { if (!CUR) return false; const ok = api.send({ t: 'bz', a, id: CUR.id, ...o }); if (!ok) api.toast('The line is lost. Wait small and press again.', 2.6); return ok; };
  function refresh() { if (!CUR) return; const t = title(); rows.v = CUR.id + ' ' + VIEW; api.openMenu(t[0], t[1], rows); }
  function again() { if (!CUR || !api.menuIs(rows)) return; const t = title(); api.menuSame(t[0], t[1]); }   // news while this menu is open: no jump to the top
  const R0 = b => RK[b.kind];
  function title() {
    const b = CUR, P = b.pub || {}, KD = KINDS[b.kind];
    if (!P.o && b.kind === 'pos') return ['POS STAND FOR SALE', 'Own it: keep cash in the box, people withdraw and transfer, and every one pays you a fee (players too)'];
    if (!P.o && foodB(b)) return [KD.Word.toUpperCase(), P.open ? 'Open till night. Nobody owns it yet: the first player to buy it gets it' : 'Closed for the night, open again in the morning. Nobody owns it yet'];
    if (!P.o) return [`${KD.word.toUpperCase()} FOR SALE`, b.kind === 'barber' ? 'Own it: set your prices, keep the clippers running, and customers pay you, even players' : 'Own it: cook, set your prices, and customers pay you, even players'];
    if (!mineB(b)) return [(P.n || KD.Word).toUpperCase(), `${P.o}'s ${KD.word} · ${P.open ? 'open' : 'closed now'}${b.kind === 'barber' ? (P.light ? ' · NEPA light dey' : ' · no light: generator') : ''}${b.kind === 'pos' ? (P.net ? ' · network OK' : ' · network don jam') : ''}`];
    const M = b.mine; if (!M) return [(P.n || `YOUR ${KD.word}`).toUpperCase(), 'Loading…'];
    const hrs = M.cook > 0 ? Math.ceil(M.cook / 36e5) : 0, who = hrs ? `${M.who || KD.worker} here ${hrs} h more` : foodB(b) ? M.here ? 'you are selling' : M.rl ? `nobody selling your food: a relief cook keeps it open, you get ${Math.round(R0(b).relief * 100)}%` : 'nobody is selling' : `no ${b.kind === 'barber' ? 'barber' : b.kind === 'pos' ? 'attendant' : 'cook'}: open while you stand here`;
    const stock = b.kind === 'pos' ? `cash in the box ${naira(M.float)} · POS wallet ${naira(M.wallet)} · ${M.net ? 'network OK' : 'network don jam'}` : b.kind === 'barber' ? `supplies ${M.sup}/${M.supCap} cuts · fuel ${(+M.fuel).toFixed(1)}/${M.tank} L · ${M.light ? 'NEPA light dey' : 'no light'}` : `${Object.values(M.st).reduce((s, x) => s + (x | 0), 0)}/${M.cap} plates in the pots`;
    return [(M.n || `YOUR ${KD.word}`).toUpperCase(), `${M.open ? 'Open' : 'Closed'} · ${stock} · ${who} · today ${M.today.sold} sold, ${naira(M.today.earned)}`];
  }
  // cash for your bag at any POS stand, somebody's or still for sale
  function rows() { const L = rows0(), b = CUR; if (b && b.kind === 'pos' && VIEW === 'main' && RK.pos && api.cashOut && api.signedIn()) L.unshift({ name: '💵 Withdraw cash', sub: 'From your bank into your hand · charge 1%', btn: 'WITHDRAW', act() { api.closeMenu ? api.closeMenu() : 0; api.cashOut(b.id); } }); return L; }
  function rows0() {
    const b = CUR, P = b.pub || {}, R = RK[b.kind], KD = KINDS[b.kind]; if (!R) return [{ name: 'Connecting…', btn: '…', off: true, act() {} }];
    const cash = api.cash(), items = R.items, keys = Object.keys(items);
    const more = api.jointRows ? api.jointRows(b.kind) : [], first = keys.map(k => { const [p, has] = (P.m && P.m[k]) || [items[k].p, 0];
      const no = !P.open || !has || (cash < p && !mineB(b)); return { food: items[k].f, name: items[k].n, sub: !P.open ? `Closed for the night. Opens at ${R.open} in the morning` : has ? foodSub(items[k].f) : 'Finished for now', tag: naira(p), btns: [{ t: 'Eat here', off: no, act() { const no = api.mayEat && api.mayEat(b.kind); if (no) { api.toast(no, 2.6); return; } send('use', { k }); } }, ...(api.bagOn && api.bagOn() ? [{ t: 'Put in bag', alt: 1, off: no || api.bagFull(), act() { send('use', { k, bag: 1 }); } }] : [])] }; });
    if (foodB(b) && !P.o) {
      if (VIEW === 'buy') return [back(), { name: `Yes, buy this ${KD.word}`, sub: `It is yours at once, and your name goes on the board. Cook, then hire somebody or work there yourself. You can own 2 businesses`, btn: naira(R.price), off: cash < R.price, act() { VIEW = 'main'; send('buy'); } }];
      const w = keys.map(k => Math.round(items[k].p * R.shift.wage / 50) * 50);
      const jobs = [{ name: '👩🏾‍🍳 Work a shift here', sub: `Serve ${R.shift.n} customers · ${naira(Math.min(...w))} to ${naira(Math.max(...w))} a plate and tips · ${naira(R.bonus)} bonus once a day`, btn: 'WORK', off: !P.open, act() { send('shift'); } },
        { name: `Buy this ${KD.word}`, sub: 'The first player to buy it owns it. All the money is yours', btn: naira(R.price), off: cash < R.price, act() { VIEW = 'buy'; refresh(); } }]; return api.foodFirst && api.foodFirst() ? [...jobs, ...first, ...more] : [...first, ...jobs, ...more];   // (your work is food: the work comes before the food)
    }
    if (foodB(b) && !mineB(b)) { const S = api.myJob ? api.myJob() : ''; const help = [...(S !== b.id && !Object.values(B).some(q => foodB(q) && q.pub && !q.pub.o) ? [{ name: '👩🏾‍🍳 Help here for a wage', sub: `Every food place has an owner now. Serve ${R.shift.n} customers and get paid`, btn: 'WORK', off: !P.open, act() { send('shift'); } }] : [])]; return [...(S === b.id ? [{ name: '👩🏾‍🍳 Start your shift', sub: `${P.o} hired you. Serve ${R.shift.n} customers`, btn: 'WORK', act() { send('shift'); } }] : []), ...(api.foodFirst && api.foodFirst() ? [...help, ...first] : [...first, ...help]), ...more]; }
    if (!P.o) return [{ name: `Buy this ${KD.word}`, sub: 'You can own 2 businesses. Sell it back any time for half.', btn: naira(R.price), off: cash < R.price, rank: api.bizRank ? api.bizRank() : 0, act() { send('buy'); } }];
    if (!mineB(b) && b.kind === 'pos') return [
      { name: 'Send money to a player', sub: `By username · fee ${R.send.pct * 100}% (${naira(R.send.min)} to ${naira(R.send.max)}) · arrives at once`, btn: 'SEND ▸', off: !P.open, act() { askSend(); } },
      ...keys.map(k => ({ name: items[k].n, sub: 'For the people of the area', btn: `fee ${naira((P.m && P.m[k] && P.m[k][0]) || items[k].p)}`, off: true, act() {} }))];
    if (!mineB(b)) return keys.map(k => { const [p, has] = (P.m && P.m[k]) || [items[k].p, 0];
      return { name: items[k].n, sub: b.kind === 'barber' ? (P.open ? 'Fresh cut · +10 health' : 'Closed now') : (has ? 'Hot · +40 health' : 'Finished for now'), btn: naira(p), off: !P.open || !has || cash < p, act() { send('use', { k }); } }; });
    const M = b.mine; if (!M) return [{ name: `Loading your ${KD.word}…`, btn: '…', off: true, act() {} }];
    if (VIEW === 'cook') {
      const room = M.cap - Object.values(M.st).reduce((s, q) => s + (q | 0), 0), n = Math.min(10, room), pan = M.pantry || {};
      const farmRows = R.dishCrop ? keys.filter(k => (pan[R.dishCrop[k]] | 0) >= Math.ceil(n * R.perTen / 10) && n > 0).map(k => { const c = R.dishCrop[k], cost = Math.round(n * items[k].p * R.farmCost);
        return { name: `${EM[c] || ''} Cook ${n} plates of ${items[k].n} with farm ${R.produce[c].n.toLowerCase()}`, sub: `Uses ${Math.ceil(n * R.perTen / 10)} of your ${pan[c]} · much cheaper`, btn: naira(cost), off: cash < cost, act() { send('cook', { k, n, farm: 1 }); } }; }) : [];
      return [back(), ...farmRows, ...keys.map(k => { const cost = Math.round(n * items[k].p * R.cost);
        return { food: items[k].f, stuff: 1, name: items[k].n, sub: `${M.st[k] | 0} in the pot now · market ingredients`, tag: `${n || 10} plates`, btns: [{ t: n ? `Cook · ${naira(cost)}` : 'The pots are full', off: !n || cash < cost, act() { send('cook', { k, n }); } }] }; }),
        { name: 'Buy produce from farmers', sub: `Pantry: ${Object.entries(pan).map(([c, q]) => `${c} ${q}`).join(' · ') || 'empty'}`, btn: 'FARMERS ▸', act() { VIEW = 'farm'; refresh(); } }];
    }
    if (VIEW === 'farm') {
      const L = MKT.l.filter(l => R.produce && R.produce[l.c]);
      if (!L.length) return [back(), { name: 'No farmer is selling right now', sub: 'Farmers sell from the My Farm app on their phone. Check again later.', btn: '…', off: true, act() {} }];
      return [back(), ...L.slice(0, 9).map(l => ({ name: `${EM[l.c] || ''} ${l.q} ${R.produce[l.c].n.toLowerCase()} · ${l.s}'s farm`, sub: `${naira(l.p)} each · for ${Object.keys(R.dishCrop).filter(k => R.dishCrop[k] === l.c).map(k => items[k].n.split(' ')[0]).join(', ')}`, btn: naira(l.p * l.q), off: cash < l.p * l.q, act() { send('produce', { lid: l.id, n: l.q }); } }))];
    }
    if (VIEW === 'price') return [back(), ...keys.map(k => { const base = items[k].p, cur = M.pr[k], pc = items[k].f; const i = STEPS.findIndex(s => Math.round(base * s / 50) * 50 >= cur); const nx = STEPS[(i + 1) % STEPS.length];
      const set = () => send('price', { k, p: Math.round(base * nx / 50) * 50 }), sub = `Usual price ${naira(base)}. Cheaper sells faster`; return pc ? { food: pc, stuff: 1, name: items[k].n, sub, tag: naira(cur), btns: [{ t: 'Change the price', act: set }] } : { name: items[k].n, sub, btn: `${naira(cur)} ▸`, act: set }; })];
    if (VIEW === 'box') return [back(), ...[200000, 500000, 1000000].map(n => ({ name: `Put ${naira(n)} in the cash box`, sub: `From your pocket · ${naira(M.float)} in the box now (holds ${naira(M.boxCap)})`, btn: naira(n), off: cash < n || M.float + n > M.boxCap, act() { send('float', { n }); } })),
      { name: 'Take all the cash out', sub: 'Back into your pocket (the POS cannot pay withdrawals without it)', btn: 'TAKE', off: M.float <= 0, act() { send('unfloat'); } }];
    if (VIEW === 'wallet') return [back(), ...[200000, 500000].map(n => ({ name: `Fund the wallet with ${naira(n)}`, sub: `From your pocket · for transfers and sends · ${naira(R.walletFee)} charge`, btn: naira(n + R.walletFee), off: cash < n + R.walletFee, act() { send('fund', { n }); } })),
      { name: 'Bank run: bring it as cash', sub: `The POS wallet's ${naira(M.wallet)} comes back as cash for the box · ${naira(R.bankFee)} charge`, btn: 'BANK', off: M.wallet <= R.bankFee, act() { send('bank'); } },
      { name: 'Send it to yourself', sub: `The POS wallet's money into your pocket · ${naira(R.walletFee)} charge`, btn: 'SEND', off: M.wallet <= R.walletFee, act() { send('wallet'); } }];
    if (VIEW === 'sell') return [back(), { name: `Yes, sell my ${KD.word}`, sub: 'Somebody else can buy it after', btn: 'SELL NOW', act() { VIEW = 'main'; send('sell'); } }];
    const hs = M.cook > 0 ? Math.ceil(M.cook / 36e5) : 0, common = [{ face: [api.face(FACE[b.kind])], stars: b.kind === 'barber' ? 4.8 : 4.6, name: KD.worker, sub: hs ? `Working for you, ${hs} h more. Add hours:` : b.kind === 'barber' ? 'He cuts for you while you are away' : 'She sells for you while you are away', tag: `from ${naira(R.helper[6])}`, btns: [6, 24].map(h => ({ t: `${h} h · ${naira(R.helper[h])}`, alt: h === 24, off: cash < R.helper[h], act() { send('hire', { h }); } })) }];
    const tail = [
      { name: 'New name on the board', sub: M.n, btn: 'RENAME', act() { askText(`Your ${KD.word}’s name`, M.n, 22, n => { if (n) { CUR = b; send('name', { n }); refresh(); } }); } },
      { name: `Sell the ${KD.word} back`, sub: 'Half of what you paid, and the till', btn: 'SELL', act() { VIEW = 'sell'; refresh(); } }];
    if (VIEW === 'staff') { const PL = api.players ? api.players() : [], BO = api.boss && api.boss();
      return [back(), ...R.staff.map(w => { const on = M.cook > 0 && M.who && M.who !== w.n, mine = M.cook > 0 && M.who === w.n; return { face: [api.face(FACE[w.id])], stars: { basira: 4.7, chinedu: 4.1, chioma: 5 }[w.id], name: w.n, sub: on ? `Free when ${M.who} finishes` : mine ? `Sells for you now, ${Math.ceil(M.cook / 36e5)} h more. Add hours:` : w.s, tag: `from ${naira(Math.round(R.helper[6] * w.c))}`, btns: [6, 24].map(h => { const c = Math.round(R.helper[h] * w.c); return { t: `${h} h · ${naira(c)}`, alt: h === 24, off: on || cash < c, act() { send('hire', { h, w: w.id }); } }; }) }; }),
        ...PL.map(q => ({ face: [q.face], live: 1, name: q.n, sub: `${q.g ? 'Graduate · ' : ''}${q.w ? `${q.w} job${q.w > 1 ? 's' : ''} done · ` : ''}One shift: serves 10 of your customers`, tag: naira(q.p), btns: [{ t: BO ? 'You have a worker' : 'Hire', off: !!BO || cash < q.p, act() { api.hirePlayer(q, b.id); } }] })),
        { name: PL.length ? '📣 Put yourself on the list' : '📣 No player is looking for this work now', sub: 'Players choose their work and their own price in the phone: Services, Find work', btn: 'MY PRICE', act() { api.closeMenu(); api.myAd(); } }]; }
    if (VIEW === 'grow') {
      if (b.kind === 'pos') return [back(), ...common,
        ...(M.up.pos2 + 1 < R.pos2Up.length ? [{ name: 'A second POS machine', sub: 'Two customers at once', btn: naira(R.pos2Up[1]), off: cash < R.pos2Up[1], act() { send('up', { w: 'pos2' }); } }] : []),
        ...(M.up.sim + 1 < R.simUp.length ? [{ name: 'A second network SIM', sub: 'When one network jams, the other works', btn: naira(R.simUp[1]), off: cash < R.simUp[1], act() { send('up', { w: 'sim' }); } }] : []), ...tail];
      if (b.kind === 'barber') return [back(), ...common,
        ...(M.up.chair + 1 < R.chairUp.length ? [{ name: 'A second barber chair', sub: 'Two customers at once', btn: naira(R.chairUp[1]), off: cash < R.chairUp[1], act() { send('up', { w: 'chair' }); } }] : []),
        ...(M.up.ac + 1 < R.acUp.length ? [{ name: 'An AC', sub: 'People like it cool (twice the fuel without light)', btn: naira(R.acUp[1]), off: cash < R.acUp[1], act() { send('up', { w: 'ac' }); } }] : []), ...tail];
      return [back(), ...(foodB(b) ? [] : common),
        ...(M.up.cap + 1 < R.capUp.length ? [{ name: `Bigger pots · ${R.cap[M.up.cap + 1]} plates`, sub: 'Cook more at once, sell longer', btn: naira(R.capUp[M.up.cap + 1]), off: cash < R.capUp[M.up.cap + 1], act() { send('up', { w: 'cap' }); } }] : []),
        ...(M.up.seat + 1 < R.seatUp.length ? [{ name: 'More benches', sub: 'More customers at once', btn: naira(R.seatUp[M.up.seat + 1]), off: cash < R.seatUp[M.up.seat + 1], act() { send('up', { w: 'seat' }); } }] : []), ...tail];
    }
    const till = { name: `Collect the till · ${naira(M.till)}`, sub: 'The money your customers paid', btn: 'COLLECT', off: M.till <= 0, act() { send('take'); } };
    const prices = { name: 'Set your prices', sub: keys.map(k => naira(M.pr[k])).join(' · '), btn: 'PRICES ▸', act() { VIEW = 'price'; refresh(); } };
    if (b.kind === 'pos') return [till,
      { name: `Cash in the box · ${naira(M.float)}`, sub: 'Withdrawals are paid from it', btn: 'BOX ▸', act() { VIEW = 'box'; refresh(); } },
      { name: `POS wallet · ${naira(M.wallet)}`, sub: 'The e-money from withdrawals (transfers and sends use it)', btn: 'WALLET ▸', act() { VIEW = 'wallet'; refresh(); } },
      { ...prices, name: 'Set your fees' },
      { name: 'Mama Nkechi, machines, network, name', sub: `${M.up.pos2 ? 'Two machines' : 'One machine'}${M.up.sim ? ' · two networks' : ''}`, btn: 'MORE ▸', act() { VIEW = 'grow'; refresh(); } },
      { name: 'Send money to a player', sub: 'No fee at your own POS', btn: 'SEND ▸', act() { askSend(); } }];
    if (b.kind === 'barber') {
      const fuelL = Math.min(R.fuel.litres, R.fuel.tank - M.fuel), fuelCost = Math.round(R.fuel.cost * fuelL / R.fuel.litres);
      return [till,
        { name: `Supplies for ${R.pack.n} cuts`, sub: `Blades, clipper oil, powder, aftershave · ${M.sup} cuts left`, btn: naira(R.pack.cost), off: cash < R.pack.cost || M.supCap - M.sup < R.pack.n, act() { send('supplies'); } },
        { name: `Fuel for the generator · ${fuelL > .4 ? fuelL.toFixed(1) : 0} L`, sub: `${(+M.fuel).toFixed(1)} L in the tank · ${M.light ? 'NEPA light dey now' : 'no light now: the gen is working'}`, btn: fuelL > .4 ? naira(fuelCost) : 'Full', off: fuelL <= .4 || cash < fuelCost, act() { send('fuel'); } },
        prices,
        { name: 'Barber Sunday, chairs, AC, name', sub: `${M.up.chair ? 'Two chairs' : 'One chair'}${M.up.ac ? ' · AC' : ''}`, btn: 'MORE ▸', act() { VIEW = 'grow'; refresh(); } }];
    }
    return [till,
      { name: 'Cook food', sub: `${keys.map(k => `${items[k].n.split(/[ ,]/)[0]} ${M.st[k] | 0}`).join(' · ')}`, btn: 'COOK ▸', act() { VIEW = 'cook'; refresh(); } },
      prices,
      ...(foodB(b) ? [{ name: M.cook > 0 ? `${M.who} dey sell for you` : 'Hire somebody to sell', sub: M.cook > 0 ? `${Math.ceil(M.cook / 36e5)} h more, day and night` : `Choose who: ${R.staff.map(w => w.n).join(', ')}`, btn: 'HIRE ▸', act() { VIEW = 'staff'; if (api.askPlayers) api.askPlayers(); refresh(); setTimeout(() => { if (CUR === b && VIEW === 'staff' && api.redrawn) api.redrawn(); }, 700); } },
        { name: '👩🏾‍🍳 Work a shift yourself', sub: keys.some(k => (M.st[k] | 0) > 0) ? `${R.shift.n} customers, the money and tips go in your till · ${naira(R.bonus)} bonus once a day` : 'The pots are empty. Cook food first', btn: 'WORK', off: !keys.some(k => (M.st[k] | 0) > 0), act() { send('shift'); } }] : []),
      { name: foodB(b) ? 'Pots, benches, name, sell it' : 'Cook, pots, benches, name', sub: `Pots ${M.cap} plates · benches ${['few', 'more', 'plenty'][M.up.seat]}`, btn: 'MORE ▸', act() { VIEW = 'grow'; refresh(); } },
      ...first.filter((q, i) => foodB(b) && (M.st[keys[i]] | 0) > 0).map(q => ({ ...q, tag: 'Your food · free' }))];
  }
  const FACE = { basira: 'basira', chinedu: 'emeka', chioma: 'chioma', barber: 'kola', pos: 'nkechi' }, foodSub = f => FOOD[f] ? FOOD[f][1] : 'Hot';
  const back = () => ({ name: '‹ Back', sub: '', btn: 'BACK', act() { VIEW = 'main'; refresh(); } });

  // ---- the Oya Farm phone app: sell your crops to buka owners (online)
  function farmApp(d) {
    if (!d || !d.sections || !api.farmHas()) return;
    const R = RK.buka, rows = [];
    if (!api.signedIn() || !R || !R.produce) { rows.push({ name: '🌐 Sell to buka owners (online)', sub: 'Sign in online: buka owners pay much more than the market for tomatoes, cassava and yams.' }); d.sections.push({ h: 'Online market', rows }); return; }
    const st = api.farmStore(), P = R.produce, lvlName = ['Cheap', 'Fair', 'Dear'][MKT.lvl];
    rows.push({ name: `Your price: ${lvlName}`, sub: Object.keys(P).map(c => `${c} ${naira(P[c].prices[MKT.lvl])}`).join(' · '), btn: 'CHANGE', act() { MKT.lvl = (MKT.lvl + 1) % 3; try { localStorage.setItem('naija-mkprice', String(MKT.lvl)); } catch (e) { /* ignore */ } } });
    for (const c of Object.keys(P)) {
      const have = st[c] | 0, n = Math.min(10, have), p = P[c].prices[MKT.lvl];
      rows.push({ name: `${EM[c]} ${P[c].n} · ${have} in your store`, sub: n ? `Sell ${n} to buka owners at ${naira(p)} each` : 'Harvest some first', btn: n ? `SELL ${n}` : 'SELL', off: !n || MKT.mine.length >= 5,
        act() { if (!api.farmTake(c, n)) return; if (!api.send({ t: 'mk', a: 'list', crop: c, n, p })) { api.farmPut(c, n); api.toast('Not connected right now. Try again small time.', 2.5); } } });
    }
    for (const l of MKT.mine) rows.push({ name: `On the market: ${l.q} ${P[l.c] ? P[l.c].n.toLowerCase() : l.c}`, sub: `${naira(l.p)} each · waiting for a buka owner`, btn: 'TAKE DOWN', act() { MKT.off.add(l.id); if (!api.send({ t: 'mk', a: 'cancel', lid: l.id })) { MKT.off.delete(l.id); api.toast('Not connected right now. Try again small time.', 2.5); } } });
    d.sections.push({ h: 'Online market (buka owners buy)', rows });
  }

  // ---- every frame: your presence at your own place keeps it open, people come and go, the boards light up at night
  let hereT = 0, pplT = 0, glowT = 0;
  function update(dt) {
    if (!ready) return;
    if (api.signedIn() && (hereT -= dt) <= 0) { hereT = 15; const p = api.player(); for (const b of Object.values(B)) if (mineB(b) && Math.hypot(p.x - b.x, p.z - b.z) < HERE_R && api.mode() === 'walk') api.send({ t: 'bz', a: 'here', id: b.id }); }
    if ((pplT -= dt) <= 0) { pplT = 2; for (const b of Object.values(B)) people(b); }
    if ((glowT -= dt) <= 0) { glowT = 1; const k = api.glow(); for (const b of Object.values(B)) if (b.sign) b.sign.material.emissiveIntensity = b.pub && b.pub.open ? .08 + k * .55 : k * .08; }
    if (CUR && !api.menuOpen()) CUR = null;
    if (WORK && (!api.signedIn() || WORK.wait && performance.now() - WORK.wait > 7000)) lost();   // no answer: the buttons must not stay dead
    if (WORK && !api.working()) leave();   // hurt, fainted or taken away in the middle of the shift
  }

  // sending money: who and how much
  function askSend() {
    const b = CUR; if (!b) return;
    askText('Send to which player? (username)', '', 16, to => { if (!to) return;
      askText(`How much for ${to}? (₦)`, '5000', 7, v => { const n = Math.round(+String(v || '').replace(/[^0-9]/g, '')); if (!n) return; CUR = b; send('send', { to, n }); }, 'numeric'); });
  }
  // a little box to type a name in (no browser pop-ups)
  function askText(label, val, max, cb, mode) {
    const wrap = document.createElement('div'); wrap.className = 'opanel'; wrap.style.zIndex = 60;
    const box = document.createElement('form'); box.className = 'obox'; box.style.display = 'flex'; box.style.flexDirection = 'column'; box.style.gap = '10px';
    const h = document.createElement('h2'); h.textContent = label.toUpperCase();
    const inp = document.createElement('input'); inp.maxLength = max; inp.value = val || ''; inp.autocomplete = 'off'; inp.spellcheck = false; if (mode) inp.inputMode = mode;
    const row = document.createElement('div'); row.style.display = 'flex'; row.style.gap = '8px';
    const ok = document.createElement('button'); ok.type = 'submit'; ok.className = 'ogo'; ok.textContent = 'SAVE'; ok.style.flex = '1';
    const no = document.createElement('button'); no.type = 'button'; no.className = 'ogo ghost'; no.textContent = 'CANCEL'; no.style.flex = '1'; no.style.marginTop = '0';
    row.append(ok, no); box.append(h, inp, row); wrap.append(box); document.body.append(wrap);
    const done = v => { wrap.remove(); api.typing(false); cb(v); };
    box.addEventListener('submit', e => { e.preventDefault(); done(inp.value.trim()); });
    no.addEventListener('click', () => done(null));
    box.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') done(null); });
    api.typing(true); setTimeout(() => { inp.focus(); inp.select(); }, 30);
  }

  buildStands(); build('buka'); build('barber'); build('pos');
  const mine = () => Object.values(B).filter(b => mineB(b) && foodB(b)).map(b => ({ id: b.id, n: b.pub.n || KINDS[b.kind].Word }));
  return { mine, jointWord, jointOpen, working: () => !!WORK, on, prompt, action, near: () => !!at(), update, signedOut, farmApp, sites: () => B, debug: () => Object.values(B).map(b => ({ id: b.id, kind: b.kind, x: b.x, z: b.z, pub: b.pub, mine: !!b.mine })) };
}
