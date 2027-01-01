/* ================= the Farm Settlement =================
   North-east Mushin, down by the lagoon: farmland, palms, other people's fields, and YOUR farm.
   Any player can farm: talk to the farm officer at the settlement gate and collect the free starter farm
   (two crop beds, a cow, three hens, a store, a farmhouse). Farm Frenzy style, walking about in 3D:
     plant (maize, cassava, yam, tomato, pepper) -> water -> it grows (water again half way) -> harvest into the store;
     water the grass and the cow gives milk (you milk her by hand); throw grain and the hens lay in the nest boxes;
     sell: call Baba Sule's pickup (it really drives to the market and back; he keeps 15%), carry it to the market
     buyer yourself (full price), or sell to the middleman at the gate (60%).
   More land (up to 8 beds), more cows and hens, a bigger store, and a farmhand who works while you are away.
   Crops grow in real time (also while you are away), as long as they are watered; rain waters them for you.
   Grazing (v2): the cow pen is 12 tiles of grass. A hungry cow walks to the grass and eats it (the grass goes down
   as it eats, till the ground is bare); you water a bare tile and the grass grows back (rain waters them all).
   The hens eat the grain you throw in their run. Every second good meal a cow has milk for you and a hen lays an egg in
   the nest box (v3): milk her, pick the eggs. Whatever you harvest you carry: a basket on the head to the lorry or the warehouse shelves. An animal that has not eaten for 2 minutes gets thin
   and runs about looking for food; at 2:20 it dies (one at a time). Hunger only runs while you are at the farm.
   Your own farm lorry waits in the yard: pack the store onto it, drive it to the produce buyer, sell the load.
   Nine more farms all over the map (Mushin and Ikeja) are run by other farmers: cows and hens about, and the farmer
   at the gate sells you milk and eggs once a day, cheap, to sell on at the market.
   Saved on this phone ('naija-farm'). Made to grow: a garri mill, palm oil, goats, fish ponds, night thieves later.
   The game passes in `api` (its own functions); this file builds and runs the farm. Models: tools/blender_farm.py. */

const CROPS = {
  tomato: { n: 'Tomato', seed: 3000, stage: 90, yield: 6, price: 2500, unit: 'basket', em: '🍅' },
  pepper: { n: 'Pepper', seed: 3000, stage: 120, yield: 6, price: 3200, unit: 'basket', em: '🌶️' },
  maize: { n: 'Maize', seed: 4000, stage: 150, yield: 8, price: 2600, unit: 'bunch', em: '🌽' },
  cassava: { n: 'Cassava', seed: 5000, stage: 240, yield: 6, price: 5200, unit: 'bag', em: '🥔' },
  yam: { n: 'Yam', seed: 8000, stage: 330, yield: 5, price: 9500, unit: 'tuber', em: '🍠' },
};
const GOODS = { ...CROPS, milk: { n: 'Milk', price: 6500, unit: 'jug', em: '🥛' }, egg: { n: 'Eggs', price: 1100, unit: 'egg', em: '🥚' } };
const BED_PRICE = [0, 0, 30000, 50000, 80000, 120000, 180000, 250000];   // the first two beds come free
const STORE_UP = [[60, 100000], [100, 250000]];
const COW_PRICE = 350000, HEN_PRICE = 30000, MAX_COWS = 3, MAX_HENS = 12;
const MILK_S = 240, EGG_S = 150, FEED_COW = 600, FEED_HEN = 300, HAND_PAY = 20000, TRUCK_CAP = 40, CARRY_CAP = 12, DRIVER_CUT = .15, GATE_RATE = .6;
const DRIVER = 'Baba Sule';
const KEY = 'naija-farm';
// grazing and hunger (seconds)
const HUNGRY = 40, THIN = 120, DEAD = 140, GROW = 30, MEAL_COW = 6, MEAL_HEN = 3, BITE = .34, MILK_EVERY = 2, EGG_EVERY = 2;
const GRAIN_COST = 200, GRAIN_MAX = 6, PILE = 2, LORRY_CAP = 40, SIM_R = 140, NEST_MAX = 12, MILK_MAX = 3;

export function createFarm(api) {
  const THREE = api.THREE, scene = api.scene, F = api.zone, YC = F.yard;
  const now = () => Date.now();
  const S = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })();
  const V0 = S.v || 1; S.got = !!S.got; S.beds = S.beds || []; S.open = S.open || 2; S.store = S.store || {}; S.cap = S.cap || 30;
  S.cows = S.cows || [{ milk: 0, at: now() }]; S.hens = S.hens || [{ at: now() }, { at: now() + 50000 }, { at: now() + 100000 }];
  S.trough = S.trough ?? 3; S.feeder = S.feeder ?? 6; S.eggs = S.eggs || 0; S.carry = S.carry || null; S.hand = S.hand || 0; S.trip = S.trip || null; S.earned = S.earned || 0;
  while (S.beds.length < 8) S.beds.push({ crop: null });
  // v2: grass tiles in the pen ({a: how much grass 0..1, w: when it was watered}), grain piles and produce lying in the yard, the lorry's load
  S.turf = S.turf || []; while (S.turf.length < 12) S.turf.push({ a: 1, w: 0 });
  S.grain = S.grain || []; S.drops = S.drops || []; S.lorry = S.lorry || { load: {} };
  S.cows.forEach(c => { c.hu = c.hu ?? 0; c.meals = c.meals || 0; }); S.hens.forEach((h, i) => { h.hu = h.hu ?? i * 12; h.meals = h.meals || 0; });
  // v3: things are really carried: baskets stand in the yard till you put them on the lorry or in the warehouse; eggs wait in the nest, milk in the cow
  S.bask = S.bask || []; S.hold = S.hold || null; S.nest = S.nest || 0; S.cows.forEach(c => { c.mk = c.mk || 0; });
  if (V0 < 3) { for (const d of S.drops) S.store[d.k] = (S.store[d.k] || 0) + 1; S.drops = []; S.grain = []; }
  S.v = 3;
  let saveT = 0; const save = () => { saveT = 1; };
  const flush = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };

  const naira = api.naira;
  const stored = () => Object.values(S.store).reduce((a, b) => a + b, 0);
  const day = () => api.day();
  const hash = (a, b) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); };
  const price = k => Math.round(GOODS[k].price * (.8 + .45 * hash(day(), Object.keys(GOODS).indexOf(k) + 1)) * (api.jobMul ? api.jobMul() : 1) / 10) * 10;   // (a bigger farmer gets better prices)
  const valueOf = load => Object.entries(load).reduce((a, [k, n]) => a + price(k) * n, 0);
  const fmtT = s => { s = Math.max(0, Math.ceil(s)); return s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s}s`; };
  const list = load => Object.entries(load).filter(([, n]) => n > 0).map(([k, n]) => `${n} ${GOODS[k].n.toLowerCase()}`).join(', ');

  // ---------------------------------------------------------------- where everything is
  const K = api.kerbPoint(YC.x, YC.z);                                   // the road the farm faces
  const ry = Math.atan2(K.x - YC.x, K.z - YC.z);                        // the yard's front looks at the road
  const Fx = Math.sin(ry), Fz = Math.cos(ry), Rx = Math.cos(ry), Rz = -Math.sin(ry);
  const W = (u, v) => ({ x: YC.x + Rx * u + Fx * v, z: YC.z + Rz * u + Fz * v });   // yard local (u right, v toward the road) -> world
  const L = (x, z) => { const dx = x - YC.x, dz = z - YC.z; return { u: dx * Rx + dz * Rz, v: dx * Fx + dz * Fz }; };
  const YARD = { u: 22, v: 16 };
  const BEDS = []; for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) BEDS.push({ u: -18.4 + (3 - c) * 4.6, v: -1.4 - r * 4.9 });   // the nearest bed to the warehouse first
  const BARN = { u: 12, v: -9 }, HOUSE = { u: -14, v: -12.6 }, TANK = { u: 1.6, v: -11.6 }, PEN = { u: -14, v: 8.6 }, COOP = { u: 18.6, v: 9 }, TOOLS = { u: 4.9, v: -12.6 }, CROW = { u: -11.5, v: -3.85 };
  const NEST = { u: COOP.u + 1.62, v: COOP.v + .45 }, TROUGH = { u: PEN.u + 4.4, v: PEN.v + .6 }, SIN = { u: BARN.u, v: BARN.v + 4.1 };   // the laying boxes, the drinking trough, the warehouse's front
  // no wild grass or stones on the swept places
  for (const [u, v, hu, hv] of [[BARN.u, BARN.v, 4.9, 3.7], [COOP.u, COOP.v + .2, 2.4, 2], [-11.5, -3.85, 9.6, 4.6]]) { const w = W(u, v); api.noWild(w.x, w.z, ry, hu, hv); }
  const GATE_V = YARD.v;
  // the pen's grass: 4 x 3 tiles of 2.3 x 1.75 m (pen model x -> u, model y -> -v); the hens' run in front of the coop
  const TILES = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) TILES.push({ u: PEN.u - 3.45 + i * 2.3, v: PEN.v + 2.125 - j * 1.75 });
  const RUN = { u: COOP.u - .3, v: COOP.v + .55, hu: 1.2, hv: .7 };
  const LORRY_AT = { u: 12, v: 2.2 };
  // the settlement gate where the driveway leaves the road, and the farm office beside it
  const kd = Math.hypot(K.x - YC.x, K.z - YC.z);
  const hwR = api.roadHalf(K.x, K.z), SG = W(0, kd - hwR - 2.2), OFFICE = W(-10, kd - hwR - 11.5), OFFICE_RY = ry;
  const MARKET = api.market(), MARKET2 = api.market2 ? api.market2() : null, PBUY = [MARKET, MARKET2].filter(Boolean);   // two places buy farm produce
  const nearBuyer = () => { const p = api.player(); let b = MARKET, bd = 1e9; for (const m of PBUY) { const d = Math.hypot(m.x - p.x, m.z - p.z); if (d < bd) { bd = d; b = m; } } return b; };

  // ---------------------------------------------------------------- models
  const M = {}; let ready = false, loading = false, built = false, loadLeft = () => -1;
  const STATIC = ['barn', 'house', 'coop', 'pen', 'tank', 'office', 'gate', 'fence', 'store', 'store_roof', 'nest', 'trough', 'palm', 'plantain', 'grass', 'scarecrow', 'tools', 'produce',
    'turf', 'turf_low', 'turf_bare', 'turf_wet', 'grain'];
  // the living plants and soil, the baskets and tools, the farmer's moves (src/farmcrops.js, farmkit.js, farmbody.js)
  const crops = api.crops(THREE, { low: api.low, lite: api.lite, url: api.url }), kit = api.kit(THREE, scene, api.lite), body = api.bodyMoves(THREE), UNIT = api.UNIT;
  async function growModels() { M.bed = crops.soilField(); for (const c of Object.keys(CROPS)) for (const [i, g] of [.24, .6, 1].entries()) { if (api.breathe) await api.breathe(); M[c + '_' + (i + 1)] = crops.field(c, g); } }   // (phones: a crop per picture)
  async function load() {
    if (loading) return; loading = true;
    try {
      const jobs = STATIC.map(n => api.glb('fm_' + n).then(m => { M[n] = m; }).catch(e => console.warn('farm model', n, e)));
      jobs.push(api.skinned('fm_cow').then(g => { M.cow = g; }).catch(e => console.warn('cow', e)));
      jobs.push(api.skinned('fm_cow2').then(g => { M.cow2 = g; }).catch(e => console.warn('cow2', e)));
      jobs.push(api.skinned('fm_hen').then(g => { M.hen = g; }).catch(e => console.warn('hen', e)));
      jobs.push(api.registerTruck().catch(e => console.warn('truck', e)));
      jobs.push(api.registerLorry().catch(e => console.warn('lorry', e)));
      let left = jobs.length; jobs.forEach(j => j.then(() => { left--; })); loadLeft = () => left;
      await Promise.all(jobs); await growModels();
      for (const n of ['store', 'store_roof', 'nest', 'coop', 'palm']) for (const g of [M[n] && M[n].geo, M[n] && M[n].geo1]) { const a = g && g.attributes.color; if (!a) continue; const b = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { const R0 = a.getX(i), G0 = a.getY(i), B0 = a.getZ(i), k = 1 + 1.9 * Math.max(0, 1 - (R0 + G0 + B0) / .75), f = .035 * (k - 1); b.set([R0 * k + f * 1.7, G0 * k + f * 1.05, B0 * k + f * .6], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(b, 3)); }   // old sun-bleached planks, not black ones
 ready = true; build(); buildNpcs();
    } catch (e) { console.warn('farm', e); }
  }

  // ---------------------------------------------------------------- building it
  const dyn = [];   // meshes that change (beds, crops), with their own near/far detail
  function mesh(name, x, z, rot = 0, y = 0, parent = scene) {
    const m = M[name]; if (!m) return null; const o = new THREE.Mesh(m.geo, m.mat); o.position.set(x, y, z); o.rotation.y = rot; o.castShadow = true; o.receiveShadow = true;
    o.userData.lod = name; o.layers.set(1); parent.add(o); dyn.push(o); return o;
  }
  function setGeo(o, name) { if (!o) return; const m = M[name]; if (!m) { o.visible = false; return; } o.userData.lod = name; o.visible = true; o.geometry = (o.userData.far && m.geo1) ? m.geo1 : m.geo; o.material = (o.userData.far && m.mat1) ? m.mat1 : m.mat; }
  function sets(name, items, near = .55, far = .9) {   // many copies of one model: drawn as one batch, nearer ones in full detail
    const m = M[name]; if (!m || !items.length) return;
    const levels = m.geo1 ? [{ geo: m.geo, mat: m.mat, dist: api.Q.lod0 * near, shadow: true }, { geo: m.geo1, mat: m.mat1, dist: m.geo2 ? Math.min(85, api.Q.draw * .4) : api.Q.draw * far, shadow: false }] : [{ geo: m.geo, mat: m.mat, dist: api.Q.draw * far, shadow: true }]; if (m.geo2) levels.push({ geo: m.geo2, mat: m.mat1, dist: api.Q.draw * far, shadow: false });
    new api.CullSet(levels, items.map(i => ({ x: i.x, y: 0, z: i.z, ry: i.ry || 0, sc: i.sc || 1 })), { shadowDist: api.Q.shR, name: 'farm_' + name });
  }
  function label(text, sub, w, h, x, y, z, rot, both = true, bg = '#f4ead0', fg = '#173d22') {
    const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const g = c.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    let fs = Math.round(c.height * (sub ? .46 : .6)); g.font = `900 ${fs}px Impact, 'Arial Black', sans-serif`; while (g.measureText(text).width > c.width * .92 && fs > 10) { fs -= 4; g.font = `900 ${fs}px Impact, 'Arial Black', sans-serif`; }
    g.fillText(text, c.width / 2, c.height * (sub ? .4 : .5));
    if (sub) { g.font = `700 ${Math.round(c.height * .2)}px Arial, sans-serif`; g.fillStyle = '#8a2a1a'; g.fillText(sub, c.width / 2, c.height * .8); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t._once = 1;
    const mat = new THREE.MeshBasicMaterial({ map: t, side: both ? THREE.DoubleSide : THREE.FrontSide, toneMapped: false });
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); o.position.set(x, y, z); o.rotation.y = rot; o.layers.set(1); scene.add(o); return o;
  }
  const yardRot = ry;   // models face +Z; turned by ry they face the road
  const beds = [];      // per bed: {base, crop, lock}
  let cows = [], hens = [], penC, coopC, sign;
  const turfs = [], tileBy = [];   // the grass tile meshes, and which cow is eating each

  function build() {
    if (built || !ready) return; built = true;
    const put = (n, p, rot = yardRot) => { const w = W(p.u, p.v); return mesh(n, w.x, w.z, rot); };
    // the yard: buildings, pen, coop, tank, tools, scarecrow
    for (const [n, p] of [['store', BARN], ['store_roof', BARN], ['house', HOUSE], ['tank', TANK], ['pen', PEN], ['coop', COOP], ['tools', TOOLS], ['scarecrow', CROW]]) put(n, p);
    const ob = (p, hu, hv, h, dv = 0) => { const w = W(p.u, p.v + dv); api.addOB(w.x, w.z, hu, hv, -yardRot, h); };
    ob(HOUSE, 3.6, 2.6, 4); ob(TANK, 1.0, 1.0, 4.2); ob(COOP, 1.25, .95, 2.4, -1.6); ob(TOOLS, 1.2, .8, 1); ob(TROUGH, .3, .95, .6);
    roof = dyn.find(o => o.userData.lod === 'store_roof'); { const w = W(NEST.u, NEST.v); mesh('nest', w.x, w.z, yardRot - Math.PI / 2); }
    { const w = W(TROUGH.u, TROUGH.v); mesh('trough', w.x, w.z, yardRot + Math.PI / 2); }
    { const w = W(TROUGH.u, TROUGH.v), m = new THREE.Mesh(new THREE.PlaneGeometry(1.74, .46).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#4d6f78', roughness: .08, metalness: .1 })); m.position.set(w.x, .39, w.z); m.rotation.y = yardRot + Math.PI / 2; m.layers.set(1); m.receiveShadow = true; scene.add(m); }
    // the warehouse you walk into: thin walls, shelves along the back and the left side
    { const w = W(BARN.u, BARN.v), box = (du, dv, hu, hv, h) => { const q = W(BARN.u + du, BARN.v + dv); api.addOB(q.x, q.z, hu, hv, -yardRot, h); }; box(0, -3.15, 4.5, .1, 3); box(-4.45, 0, .1, 3.2, 3); box(4.45, 0, .1, 3.2, 3); box(-3.68, 3.14, .83, .1, 3); box(3.68, 3.14, .83, .1, 3); box(0, -2.68, 4.4, .4, 1.1); box(-4, .1, .4, 2.4, 1.1); box(3.75, 1.85, .42, .67, .8); box(3.75, .1, .33, .3, 1.3); box(3.55, -1.75, .6, .6, .9); }
    yardGround();
    // the pen and the coop run: thin walls, a way in at the front
    const wall = (p, u0, v0, u1, v1) => { const a = W(p.u + u0, p.v + v0), b = W(p.u + u1, p.v + v1), cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2, len = Math.hypot(b.x - a.x, b.z - a.z); api.addOB(cx, cz, len / 2, .12, Math.atan2(b.z - a.z, b.x - a.x), 1.4); };
    wall(PEN, -5, 3.5, -1.1, 3.5); wall(PEN, 1.1, 3.5, 5, 3.5); wall(PEN, -5, -3.5, 5, -3.5); wall(PEN, -5, -3.5, -5, 3.5); wall(PEN, 5, -3.5, 5, 3.5);
    wall(COOP, -2, 1.6, -.6, 1.6); wall(COOP, .6, 1.6, 2, 1.6); wall(COOP, -2, 1.6, -2, -.7); wall(COOP, 2, 1.6, 2, -.7);
    // the yard fence with the gate in front
    const fen = []; const fpush = (u, v, rot) => { const w = W(u, v); fen.push({ x: w.x, z: w.z, ry: rot }); };
    for (let u = -YARD.u + 2; u <= YARD.u - 2 + .01; u += 4) { if (Math.abs(u) > 3.5) fpush(u, GATE_V, yardRot); fpush(u, -YARD.v, yardRot); }
    for (let v = -YARD.v + 2; v <= YARD.v - 2 + .01; v += 4) { fpush(-YARD.u, v, yardRot + Math.PI / 2); fpush(YARD.u, v, yardRot + Math.PI / 2); }
    sets('fence', fen, .6, .7);
    for (const f of fen) api.addOB(f.x, f.z, 2.05, .1, -f.ry, 1.2);
    put('gate', { u: 0, v: GATE_V + .3 });
    { const w = W(0, GATE_V + .3 + .18); sign = label(farmName(), 'OYA FARM', 3.6, .82, w.x, 3.35, w.z, yardRot); }
    // the driveway: a laterite strip from the yard gate to the road
    { const a = W(0, GATE_V - 1), b = { x: K.x, z: K.z }, len = Math.hypot(b.x - a.x, b.z - a.z) + 2, g = new THREE.PlaneGeometry(4.2, len); g.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(g, api.dirtMat); m.position.set((a.x + b.x) / 2, .028, (a.z + b.z) / 2); m.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); m.receiveShadow = true; scene.add(m);
      const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const u0 = uv.getX(i), v0 = uv.getY(i); uv.setXY(i, v0 * len / 9, u0); } }   // like the dirt roads: along the length, grassy at the sides
    // the beds
    BEDS.forEach((p, i) => { const w = W(p.u, p.v), m = crops.soilMesh(i * 1.7 + 1); m.position.set(w.x, 0, w.z); m.rotation.y = yardRot; scene.add(m); beds.push({ i, base: m, lock: null }); });
    // the settlement gate, the office, the officer
    mesh('gate', SG.x, SG.z, ry); label('OYA FARM SETTLEMENT', 'MUSHIN · FARMERS WELCOME', 3.6, .82, SG.x + Fx * .18, 3.35, SG.z + Fz * .18, ry);
    mesh('office', OFFICE.x, OFFICE.z, OFFICE_RY); api.addOB(OFFICE.x, OFFICE.z, 1.8, 1.4, -OFFICE_RY, 3);
    { const o = W(-10, kd - hwR - 11.5 + 2.3); api.spot('baba', o.x, o.z, ry, ['talk', 'idle_baba', 'phone']); }
    // the market buyer in town
    for (const MARKET of PBUY) { mesh('produce', MARKET.x, MARKET.z, MARKET.ry || 0); label('FARM PRODUCE BUYER', 'WE BUY FROM FARMERS', 2.4, .55, MARKET.x, 2.2, MARKET.z, (MARKET.ry || 0), true, '#ffe9a8', '#5a2a0a');
      api.spot('mama', MARKET.x + Math.sin((MARKET.ry || 0) + 1.6) * 1.4, MARKET.z + Math.cos((MARKET.ry || 0) + 1.6) * 1.4, MARKET.ry || 0, ['talk', 'argue', 'idle_2']); }
    scenery();
    // the pen's grass tiles
    TILES.forEach(p => { const w = W(p.u, p.v); turfs.push(mesh('turf', w.x, w.z, yardRot, .006)); });
    if (V0 < 3 && S.got && !S.grain.length) throwGrain(true);
    animals(); refresh(); turfShow(); spawnLorry(); if (S.hold) { S.bask.push({ ...S.hold, u: SIN.u - 3, v: SIN.v + .6 }); S.hold = null; save(); }
  }
  // the trodden earth of the yard: rough laterite where people, cows and lorries pass, grass everywhere else
  let roof = null;
  function yardGround() {
    const T = [[0, 17, 0, 5, 2.3], [0, 5, 12, 2, 2.8], [12, 6, 12, -5, 3.6], [6, 1.4, 17, -4, 2.6], [12, -9, 12, -4, 4.6], [0, 5, -7, 1.6, 1.2], [-21, 1.3, 1, 1.3, .8], [-21, -3.85, 1, -3.85, .55], [-21, -8.7, 2, -8.7, .8], [-14, -9, -14, -8, 2], [1.2, 1.3, 1.6, -9.5, 1.1], [2, -8.7, 8, -5.4, 1.1], [4.9, -11, 3, -9, 1.2], [-14, 13.6, -14, 11, 1.8], [-14, 13.6, 0, 11, 1.2], [18.6, 11.6, 18.6, 9.4, 2.1], [18.6, 11.8, 4, 9, 1.2], [-14, 8.6, -13.6, 8.4, 3]];
    const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = hash(i, j) * (1 - f) + hash(i + 1, j) * f, b = hash(i, j + 1) * (1 - f) + hash(i + 1, j + 1) * f; return a * (1 - g) + b * g; };
    const q = api.low ? .9 : .55, nu = Math.round(YARD.u * 2 / q), nv = Math.round((YARD.v * 2 + 1) / q), p = [], uv = [], c = [], ix = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = -YARD.u + i * YARD.u * 2 / nu, v = -YARD.v + j * (YARD.v * 2 + 1) / nv; let a = 0; for (const [u0, v0, u1, v1, r] of T) { const du = u1 - u0, dv = v1 - v0, t = Math.max(0, Math.min(1, ((u - u0) * du + (v - v0) * dv) / Math.max(.01, du * du + dv * dv))), d = Math.hypot(u - u0 - du * t, v - v0 - dv * t) / r; a = Math.max(a, 1.35 - d); }
      a = Math.max(0, Math.min(1, a * 1.5 + (n2(u * .9, v * .9) - .5) * .9 + (n2(u * 2.3 + 9, v * 2.3) - .5) * .5)); if (Math.abs(u) > YARD.u - .5 || v < -YARD.v + .4) a = 0; { const q = Math.max(Math.abs(u - BARN.u) - 4.5, Math.abs(v - BARN.v) - 3.2); if (q < .25) a *= Math.max(0, q / .25); } const w = W(u, v), k = .62 + .5 * n2(u * .5 + 3, v * .5) + .16 * (n2(u * 3, v * 3 + 7) - .5); p.push(w.x, .02 + .012 * n2(u * 1.7, v * 1.7), w.z); uv.push(u * .31, v * .31); c.push(k * .92, k * .8, k * .68, a); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; if (Math.max(c[a * 4 + 3], c[b * 4 + 3], c[a * 4 + 7], c[b * 4 + 7]) > .01) ix.push(a, b, b + 1, a, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); g.setIndex(ix); g.computeVertexNormals();
    const sm = crops.soilField().mat, m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: sm.map, normalMap: sm.normalMap, normalScale: new THREE.Vector2(1.2, 1.2), vertexColors: true, transparent: true, depthWrite: false, roughness: .97, polygonOffset: true, polygonOffsetFactor: -1 })); m.receiveShadow = true; m.renderOrder = -1; scene.add(m); }
  const farmName = () => { const n = (api.playerName() || '').trim(); return n ? (n.toUpperCase() + "'S FARM").slice(0, 22) : 'YOUR FARM'; };

  // ---- other people's farms all over the settlement: fields, palms, plantain, elephant grass, a few homesteads
  function scenery() {
    const R = (i => () => { i = (i * 16807) % 2147483647; return i / 2147483647; })(7919);
    const items = {}; const add = (k, x, z, rot = 0, sc = 1) => (items[k] || (items[k] = [])).push({ x, z, ry: rot, sc });
    const yardR = Math.hypot(YARD.u, YARD.v) + 6;
    const clear = (x, z, pad) => { if (!api.inZone(x, z, -8)) return false; if (Math.hypot(x - YC.x, z - YC.z) < yardR + pad) return false;
      const l = L(x, z); if (l.v > 0 && Math.abs(l.u) < 10 + pad && l.v < kd + 6) return false;   // the driveway, gate and office
      return api.roadClear(x, z, pad); };
    const crops = Object.keys(CROPS);
    const homes = [];
    for (let gx = F.cx - F.rx; gx < F.cx + F.rx; gx += 13) for (let gz = F.cz - F.rz; gz < F.cz + F.rz; gz += 11) {
      const x = gx + (R() - .5) * 4, z = gz + (R() - .5) * 4, t = R();
      if (t < .5) { if (!clear(x, z, 6)) continue;   // a field of four beds, one crop
        const a = api.roadAngle(x, z), c = crops[Math.floor(R() * crops.length)], st = R() < .15 ? 1 : R() < .35 ? 2 : 3;
        for (const [du, dv] of [[-2.25, -2.02], [2.25, -2.02], [-2.25, 2.02], [2.25, 2.02]]) { const px = x + Math.cos(a) * du + Math.sin(a) * dv, pz = z - Math.sin(a) * du + Math.cos(a) * dv; add('bed', px, pz, a); add(c + '_' + st, px, pz, a); }
        if (R() < .25) add('scarecrow', x, z, a + R() * 6); }
      else if (t < .62) { if (clear(x, z, 3)) { add('palm', x, z, R() * 6, .85 + R() * .35); if (R() < .5 && clear(x + 3, z + 2, 3)) add('palm', x + 3, z + 2, R() * 6, .8 + R() * .3); } }
      else if (t < .74) { if (clear(x, z, 3)) for (let k = 0; k < 3; k++) add('plantain', x + (R() - .5) * 4, z + (R() - .5) * 4, R() * 6, .9 + R() * .3); }
      else if (t < .9) { if (clear(x, z, 2)) for (let k = 0; k < 4; k++) add('grass', x + (R() - .5) * 6, z + (R() - .5) * 6, R() * 6, .8 + R() * .5); }
      else if (t < .95 && homes.length < 6) { if (clear(x, z, 12)) homes.push({ x, z }); }
    }
    for (const h of homes) { const a = api.roadAngle(h.x, h.z); add('house', h.x, h.z, a); api.addOB(h.x, h.z, 3.6, 2.6, -a, 4);
      const bx = h.x + Math.cos(a) * 9, bz = h.z - Math.sin(a) * 9; add('barn', bx, bz, a); api.addOB(bx, bz, 4.1, 3.1, -a, 4.5);
      add('tank', h.x - Math.cos(a) * 6, h.z + Math.sin(a) * 6, a); add('plantain', h.x - Math.sin(a) * 6, h.z - Math.cos(a) * 6, 0); }
    // farmers working out there
    let n = 0; for (const h of homes) { if (n++ > 3) break; api.spot(n % 2 ? 'mama' : 'baba', h.x - Math.sin(.3) * 5, h.z - Math.cos(.3) * 5, R() * 6, ['idle_2', 'talk', 'phone']); }
    // round the yard: palms, plantain, grass
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, d = yardR + 2 + R() * 5, x = YC.x + Math.cos(a) * d, z = YC.z + Math.sin(a) * d; if (api.roadClear(x, z, 2)) add(i % 3 ? 'palm' : 'plantain', x, z, R() * 6, .9 + R() * .3); }
    for (const [k, list] of Object.entries(items)) sets(k, list, k === 'bed' || k.includes('_') ? .42 : .6, k === 'grass' ? .5 : k.includes('_') ? .7 : .95);
    api.mapPlace({ name: 'Farm Settlement', sub: 'Farms · get your free farm here', kind: 'place', x: SG.x, z: SG.z });
  }

  // ---- nine more farms across the map, run by other farmers (api.npcFarms from src/game.js). Each: a fenced yard facing its road,
  // barn, farmhouse, tank, a cow pen of grass with two cows, a coop with hens, and the farmer at the gate who sells you
  // milk and eggs cheap (once a day) for your store: carry them to the market buyer and sell them for more.
  const NL = { YU: 13, YV: 10.5, PEN: { u: -7, v: 2.5 }, COOP: { u: 8.5, v: 3 }, BARN: { u: -7, v: -6.5 }, HOUSE: { u: 8, v: -6.5 }, TANK: { u: 1.5, v: -8.2 }, FARMER: { u: 2.5, v: 8.2 } };
  const NPCS = (api.npcFarms || []).map((f, i) => {
    const ry2 = Math.atan2(f.kx - f.x, f.kz - f.z), fx = Math.sin(ry2), fz = Math.cos(ry2), rx = Math.cos(ry2), rz = -Math.sin(ry2);
    const Wn = (u, v) => ({ x: f.x + rx * u + fx * v, z: f.z + rz * u + fz * v }), Ln = (x, z) => { const dx = x - f.x, dz = z - f.z; return { u: dx * rx + dz * rz, v: dx * fx + dz * fz }; };
    const n = { i, ...f, ry: ry2, W: Wn, L: Ln, kd: Math.hypot(f.kx - f.x, f.kz - f.z), cows: [], hens: [], on: false };
    n.penBox = { u: NL.PEN.u, v: NL.PEN.v - .2, hu: 3.6, hv: 2.1, W: Wn }; n.run = { u: NL.COOP.u, v: NL.COOP.v + .55, hu: 1.5, hv: .7, W: Wn };
    n.farmer = Wn(NL.FARMER.u, NL.FARMER.v);
    api.mapPlace({ name: f.n + ' Farm', sub: 'Farm · buy fresh milk and eggs', kind: 'place', x: n.farmer.x, z: n.farmer.z });
    return n; });
  const npcNear = p => { let best = null, bd = 1e9; for (const n of NPCS) { const d = Math.hypot(p.x - n.x, p.z - n.z); if (d < bd) { bd = d; best = n; } } return [best, bd]; };
  let npcBuilt = false;
  function buildNpcs() {
    if (npcBuilt || !ready || !NPCS.length) return; npcBuilt = true;
    const items = {}; const add = (k, n, u, v, rot = 0, sc = 1) => { const w = n.W(u, v); (items[k] || (items[k] = [])).push({ x: w.x, z: w.z, ry: n.ry + rot, sc }); };
    for (const n of NPCS) {
      const ob = (p, hu, hv, h, dv = 0) => { const w = n.W(p.u, p.v + dv); api.addOB(w.x, w.z, hu, hv, -n.ry, h); };
      const wall = (p, u0, v0, u1, v1) => { const a = n.W(p.u + u0, p.v + v0), b = n.W(p.u + u1, p.v + v1); api.addOB((a.x + b.x) / 2, (a.z + b.z) / 2, Math.hypot(b.x - a.x, b.z - a.z) / 2, .12, Math.atan2(b.z - a.z, b.x - a.x), 1.4); };
      for (const [k, p] of [['barn', NL.BARN], ['house', NL.HOUSE], ['tank', NL.TANK], ['pen', NL.PEN], ['coop', NL.COOP]]) add(k, n, p.u, p.v);
      ob(NL.BARN, 4.1, 3.1, 4.5); ob(NL.HOUSE, 3.6, 2.6, 4); ob(NL.TANK, 1.0, 1.0, 4.2); ob(NL.COOP, 1.25, .95, 2.4, -1.6);
      const P = NL.PEN; wall(P, -5, 3.5, -1.1, 3.5); wall(P, 1.1, 3.5, 5, 3.5); wall(P, -5, -3.5, 5, -3.5); wall(P, -5, -3.5, -5, 3.5); wall(P, 5, -3.5, 5, 3.5);
      const C0 = NL.COOP; wall(C0, -2, 1.6, -.6, 1.6); wall(C0, .6, 1.6, 2, 1.6); wall(C0, -2, 1.6, -2, -.7); wall(C0, 2, 1.6, 2, -.7);
      // the pen's grass: mostly thick, a patch or two grazed down (this farmer waters it)
      for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const h = hash(n.i * 7 + i, j * 3 + 1); add(h < .7 ? 'turf' : h < .9 ? 'turf_low' : 'turf_wet', n, P.u - 3.45 + i * 2.3, P.v + 2.125 - j * 1.75); }
      // the yard fence, gate in front, the farm's sign
      for (let u = -NL.YU + 2; u <= NL.YU - 2 + .01; u += 4) { if (Math.abs(u) > 3.5) add('fence', n, u, NL.YV); add('fence', n, u, -NL.YV); }
      for (let v = -NL.YV + 2; v <= NL.YV - 2 + .01; v += 4) { add('fence', n, -NL.YU, v, Math.PI / 2); add('fence', n, NL.YU, v, Math.PI / 2); }
      add('gate', n, 0, NL.YV + .3);
      { const w = n.W(0, NL.YV + .3 + .18); label((n.n + ' FARM').toUpperCase().slice(0, 24), 'FRESH MILK · EGGS', 3.6, .82, w.x, 3.35, w.z, n.ry); }
      // round about: palms, plantain, a couple of crop beds, a scarecrow, tools
      add('tools', n, -1.5, -8.6); add('scarecrow', n, -.5, -1.5, hash(n.i, 9) * 6);
      for (const [k, u, v] of [['palm', -15.5, -9], ['palm', 15.8, 7], ['plantain', 15.5, -8], ['plantain', -15.5, 6], ['palm', -16, 11]]) add(k, n, u, v, hash(n.i, u) * 6, .9 + hash(u, n.i) * .3);
      const crop = Object.keys(CROPS)[n.i % 5];
      for (const [u, v] of [[.1, 2.2], [4.4, 2.2]]) { add('bed', n, u, v); add(crop + '_3', n, u, v); }
      // the driveway to the road
      { const a = n.W(0, NL.YV - 1), hw = api.roadHalf(n.kx, n.kz), b = { x: n.kx - Math.sin(n.ry) * hw, z: n.kz - Math.cos(n.ry) * hw }, len = Math.hypot(b.x - a.x, b.z - a.z) + 2, g = new THREE.PlaneGeometry(4.2, len); g.rotateX(-Math.PI / 2);
        const m = new THREE.Mesh(g, api.dirtMat); m.position.set((a.x + b.x) / 2, .028, (a.z + b.z) / 2); m.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); m.receiveShadow = true; scene.add(m);
        const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const u0 = uv.getX(i), v0 = uv.getY(i); uv.setXY(i, v0 * len / 9, u0); } }
      // the farmer, at the gate
      api.spot(n.cast, n.farmer.x, n.farmer.z, n.ry, n.cast === 'mama' ? ['talk', 'idle_2', 'phone'] : ['talk', 'idle_baba', 'phone']);
    }
    for (const [k, list] of Object.entries(items)) sets(k, list, k === 'turf' || k.startsWith('turf') ? .45 : .6, k === 'fence' || k.startsWith('turf') ? .6 : .9);
  }
  // the NPC farms' animals: only at the farm you are near (they come and go as you move about)
  function npcAnimals(n, on) {
    if (on === n.on) return; n.on = on;
    for (const a of [...n.cows, ...n.hens]) drop(a); n.cows = []; n.hens = []; if (!on) return;
    if (M.cow) for (let i = 0; i < 2; i++) { const a = makeAnimal(i % 2 && M.cow2 ? M.cow2 : M.cow); const p = n.W(NL.PEN.u - 2 + i * 3, NL.PEN.v + .3 - i); Object.assign(a, { x: p.x, z: p.z, h: n.ry + i * 2, kind: 'cow', t: Math.random() * 4 }); n.cows.push(a); play(a, 'Graze'); }
    if (M.hen) for (let i = 0; i < 4; i++) { const a = makeAnimal(M.hen, .95 + (i % 3) * .04, HEN_TINT[(i + n.i) % HEN_TINT.length]); const p = n.W(NL.COOP.u - 1.2 + i * .8, NL.COOP.v + .6); Object.assign(a, { x: p.x, z: p.z, h: Math.random() * 6, kind: 'hen', t: Math.random() * 2 }); n.hens.push(a); play(a, 'Idle'); }
  }
  function tickNpcs(dt, p) {
    for (const n of NPCS) {
      const d = Math.hypot(p.x - n.x, p.z - n.z); npcAnimals(n, d < 150 || (n.on && d < 210)); if (!n.on) continue;
      const anim = d < 90;
      for (const a of n.cows) { wander(a, dt, n.penBox, .8); a.root.position.set(a.x, 0, a.z); a.root.rotation.y = a.h; if (anim) moves(a, dt); }
      for (const a of n.hens) { a.root.visible = d < 160; wander(a, dt, n.run, .45); a.root.position.set(a.x, 0, a.z); a.root.rotation.y = a.h; if (anim && d < 60) moves(a, dt); }
    }
  }
  // buying from them: 2 jugs of milk and 6 eggs a day from each farm, a quarter below the market price
  const NPC_BUY = { milk: 2, egg: 6 }, NPC_RATE = .75;
  const npcCost = () => Math.round(valueOf(NPC_BUY) * NPC_RATE / 10) * 10;
  function npcBuy(n) {
    S.npc = S.npc || {};
    if (!S.got) { api.toast(`${n.n}: "Get your own farm first, my pikin. Go see the farm officer for Farm Settlement — then come buy from me."`, 4); api.gps(OFFICE.x, OFFICE.z, { name: 'Farm office' }); return; }
    if (S.npc[n.i] === day()) { api.toast(`${n.n}: "I don sell you today's milk and eggs. Come back tomorrow!"`, 3); return; }
    const k = npcCost(), q = NPC_BUY.milk + NPC_BUY.egg;
    if (!room(q)) { api.toast(`Your store is full (${stored()}/${S.cap}). Sell something first.`, 2.6); return; }
    if (api.cash() < k) { api.toast(`You need ${naira(k)}.`); return; }
    api.addCash(-k); S.npc[n.i] = day(); put('milk', NPC_BUY.milk); put('egg', NPC_BUY.egg); flush();
    api.toast(`🥛🥚 You bought ${list(NPC_BUY)} from ${n.n} for ${naira(k)}. They're in your store — sell them at the market for more.`, 3.6);
  }
  function npcHere(p) {
    for (const n of NPCS) { if (!near(p, n.farmer.x, n.farmer.z, 3.4)) continue;
      const sold = S.npc && S.npc[n.i] === day();
      return { t: sold ? `${n.n}: sold out today · come back tomorrow` : `Buy ${list(NPC_BUY)} from ${n.n} (${naira(npcCost())})`, act: () => npcBuy(n) }; }
    return null;
  }

  // ---- the animals: skinned, each with its own moves; each one is tied to its saved state (a.s)
  function makeAnimal(g, sc = 1, tint = null) {
    const root = api.clone(g.scene); root.scale.setScalar(sc); root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; o.layers.set(1);
      if (o.material) { if (tint) { o.material = o.material.clone(); o.material.color.setRGB(tint[0], tint[1], tint[2]); } o.material.side = THREE.DoubleSide; } } });
    scene.add(root); const mix = new THREE.AnimationMixer(root), acts = {};
    for (const c of g.animations) acts[c.name] = mix.clipAction(c);
    const bub = new THREE.Sprite(BUB.hungry); bub.scale.setScalar(.62); bub.visible = false; bub.layers.set(1); scene.add(bub);
    return { root, mix, acts, cur: null, x: 0, z: 0, h: 0, tx: 0, tz: 0, t: 0, mode: 'idle', sc, thin: 0, bub, dead: 0 };
  }
  const HEN_TINT = [null, [.82, .55, .34], [.58, .4, .3], [.95, .8, .62]];
  // the little bubble over a hungry animal: green leaf (hungry), red (starving, it will die)
  const BUB = (() => { const mk = (em, ring) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
      g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.arc(64, 58, 50, 0, Math.PI * 2); g.fill(); g.beginPath(); g.moveTo(52, 100); g.lineTo(64, 124); g.lineTo(76, 100); g.fill();
      g.lineWidth = 8; g.strokeStyle = ring; g.beginPath(); g.arc(64, 58, 46, 0, Math.PI * 2); g.stroke();
      g.font = '60px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(em, 64, 62);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.SpriteMaterial({ map: t, depthTest: true, fog: false }); };
    return { hungry: mk('🌿', '#5aa832'), grain: mk('🌽', '#e0a020'), thin: mk('😫', '#d02a1a'), milk: mk('🥛', '#3aa0ff') }; })();
  function play(a, name, fade = .35) { if (a.cur === name || !a.acts[name]) return; const n = a.acts[name]; n.reset().setEffectiveWeight(1).fadeIn(fade).play(); if (a.cur && a.acts[a.cur]) a.acts[a.cur].fadeOut(fade); a.cur = name; }
  // little moves laid over the animals' own: tail, lying down, wings, drinking, the nest. Undone before their next move plays.
  function lay(a, n, x, y = 0, z = 0) { const b = a.bones || (a.bones = (() => { const m = {}; a.root.traverse(o => { if (o.isBone) m[o.name.replace(/[._]\d+$/, '')] = o; }); return m; })()), o = b[n]; if (!o) return; a.ov.push([o, o.quaternion.clone()]); o.quaternion.multiply(LQ.setFromEuler(LE.set(x, y, z))); }
  const LQ = new THREE.Quaternion(), LE = new THREE.Euler();
  function moves(a, dt) { for (const [o, q] of a.ov || []) o.quaternion.copy(q); a.ov = []; a.mix.update(dt); const cow = a.kind === 'cow', t = clock + a.x * 3; a.lie = (a.lie || 0) + ((a.mode === 'lie' ? 1 : 0) - (a.lie || 0)) * Math.min(1, dt * 1.6); a.flap = Math.max(0, (a.flap || 0) - dt);
    if (cow) { const sw = Math.max(0, Math.sin(t * .37)); lay(a, 'tail', Math.sin(t * 2.1) * .1 * (1 + sw), 0, Math.sin(t * 2.9) * (.12 + .5 * sw)); if (a.mode === 'drink') lay(a, 'neck', -.45 + Math.sin(t * 2.2) * .04); }
    else if (a.flap) { const f = Math.sin(clock * 34) * .9 + .5; lay(a, 'wing_l', 0, 0, f); lay(a, 'wing_r', 0, 0, -f); } }
  function drop(a) { scene.remove(a.root); scene.remove(a.bub); }
  function animals() {
    for (const a of cows) drop(a); for (const a of hens) drop(a); cows = []; hens = [];
    if (!S.got) return;
    if (M.cow) S.cows.forEach((c, i) => { const a = makeAnimal(i % 2 && M.cow2 ? M.cow2 : M.cow); /* a brown zebu, then a Holstein, then a zebu */ const p = W(PEN.u - 2 + i * 2.2, PEN.v + .5 - i); Object.assign(a, { s: c, x: p.x, z: p.z, h: yardRot + i, kind: 'cow', t: Math.random() * 3 }); cows.push(a); play(a, 'Graze'); });
    if (M.hen) S.hens.forEach((c, i) => { const a = makeAnimal(M.hen, .95 + (i % 3) * .04, HEN_TINT[i % HEN_TINT.length]); /* local hens: light, brown, dark */ const p = W(COOP.u - 1.2 + (i % 4) * .8, COOP.v + .6 + Math.floor(i / 4) * .3); Object.assign(a, { s: c, x: p.x, z: p.z, h: Math.random() * 6, kind: 'hen', t: Math.random() * 2 }); hens.push(a); play(a, 'Idle'); });
  }
  // walk (or run) toward a.tx, a.tz; true once there
  function step(a, dt, spd, turn) {
    const dx = a.tx - a.x, dz = a.tz - a.z, d = Math.hypot(dx, dz); if (d < .18) return true;
    const want = Math.atan2(dx, dz); let dh = want - a.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); a.h += Math.sign(dh) * Math.min(Math.abs(dh), dt * turn);
    if (Math.abs(dh) < .7) { const s = Math.min(d, spd * dt); a.x += Math.sin(a.h) * s; a.z += Math.cos(a.h) * s; } return false;
  }
  function roamTo(a, box) { const p = (box.W || W)(box.u + (Math.random() * 2 - 1) * box.hu, box.v + (Math.random() * 2 - 1) * box.hv); a.tx = p.x; a.tz = p.z; }
  function wander(a, dt, box, spd) {   // a fed animal: strolls, grazes a little, pecks, stands about
    a.t -= dt;
    if (a.t <= 0) {
      if (a.kind === 'cow' && a.s && a.mode !== 'walk' && a.mode !== 'lie' && Math.random() < .3) { const w = W(TROUGH.u - 1.45, TROUGH.v + (Math.random() - .5) * 1.1); a.tx = w.x; a.tz = w.z; a.mode = 'todrink'; a.t = 14; }
      else if (a.kind === 'hen' && Math.random() < .12) { a.flap = .7; a.mode = 'idle'; a.t = 1; }
      else if (a.mode === 'walk' || Math.random() < .45) { a.mode = a.kind === 'cow' ? (Math.random() < .6 ? 'graze' : 'idle') : (Math.random() < .55 ? 'peck' : 'idle'); a.t = a.kind === 'cow' ? 4 + Math.random() * 8 : 1.5 + Math.random() * 3; }
      else { roamTo(a, box); a.mode = 'walk'; a.t = 12; }
    }
    if (a.mode === 'todrink') { if (step(a, dt, spd, 1.6)) { a.mode = 'drink'; a.t = 5 + Math.random() * 4; } play(a, 'Walk'); return; }
    if (a.mode === 'drink') { a.h = turnTo(a.h, Math.atan2(Rx, Rz), dt * 1.6); play(a, 'Graze', .6); return; }
    if (a.mode === 'walk') { if (step(a, dt, spd, a.kind === 'cow' ? 1.2 : 5)) a.t = 0; play(a, 'Walk'); }
    else play(a, a.mode === 'graze' ? 'Graze' : a.mode === 'peck' ? 'Peck' : 'Idle');
  }
  const turnTo = (h, to, k) => { const d = Math.atan2(Math.sin(to - h), Math.cos(to - h)); return h + Math.sign(d) * Math.min(Math.abs(d), k); };
  const PENBOX = { u: PEN.u, v: PEN.v + .4, hu: 3.6, hv: 1.7 };
  let lastDie = { cow: -99, hen: -99 }, clock = 0;
  // one animal, every frame: hunger, looking for food, eating, getting thin, running about, dying
  function animalTick(a, dt, sim, near) {
    const cow = a.kind === 'cow', c = a.s;
    if (a.dead) {   // falls on its side, lies there, sinks away
      a.dead += dt; a.root.rotation.z = Math.min(1, a.dead / .9) * Math.PI / 2 * a.side; a.root.position.y = a.dead > 3 ? -(a.dead - 3) * (cow ? .7 : .25) : 0;
      if (a.dead > 5) { drop(a); const L0 = cow ? cows : hens, i = L0.indexOf(a); if (i >= 0) L0.splice(i, 1); }
      return;
    }
    if (a.mode === 'held') { a.root.position.set(a.x, 0, a.z); a.root.rotation.y = a.h; play(a, 'Idle'); a.bub.visible = false; if (near) moves(a, dt); return; }   // being milked: she stands still
    if (a.nest) { nestTick(a, dt); if (near) moves(a, dt); return; }
    if (sim) c.hu += dt;
    if (sim && c.hu >= DEAD) { if (clock - lastDie[a.kind] > 4) { die(a); return; } c.hu = DEAD; }
    const hungry = c.hu >= HUNGRY, thin = c.hu >= THIN;
    a.thin += ((thin ? 1 : 0) - a.thin) * Math.min(1, dt * .6);
    const run = thin ? (cow ? 2.6 : 1.7) : (cow ? 1.0 : .7);
    if (a.acts.Walk) a.acts.Walk.timeScale = thin ? 2.1 : 1;
    if (a.mode === 'eat') {   // eating: the grass (or grain) goes down while it eats
      a.et -= dt;
      const left = cow ? eatTurf(a.food, BITE * dt / MEAL_COW) : eatGrain(a.food, dt / MEAL_HEN);
      play(a, cow ? 'Graze' : 'Peck');
      if (a.et <= 0 || left <= .01) { c.hu = 0; c.meals++; save(); if (cow) tileBy[a.food] = null;
        a.food = null; a.mode = 'idle'; a.t = 1.5 + Math.random() * 3;
        if (c.meals % (cow ? MILK_EVERY : EGG_EVERY) === 0) give(a); }
    } else if (hungry) {
      if (a.mode !== 'seek' || a.food == null || !foodLeft(a)) { const f = cow ? pickTile(a) : pickGrain(a); if (a.food != null && cow && tileBy[a.food] === a) tileBy[a.food] = null;
        a.food = f; if (f != null) { const p = cow ? TILES[f] : S.grain[f]; const w = W(p.u + (Math.random() - .5) * (cow ? 1 : .2), p.v + (Math.random() - .5) * (cow ? .7 : .2)); a.tx = w.x; a.tz = w.z; a.mode = 'seek'; if (cow) tileBy[f] = a; }
        else if (a.mode !== 'search') { a.mode = 'search'; a.rt = 0; } }
      if (a.mode === 'seek') { if (step(a, dt, run, cow ? (thin ? 3 : 1.5) : 6)) { a.mode = 'eat'; a.et = cow ? MEAL_COW : MEAL_HEN; } else play(a, 'Walk'); }
      else {   // nothing to eat: wander looking, and when starving, run about
        a.rt -= dt; if (a.rt <= 0 || step(a, 0, 0, 0)) { roamTo(a, cow ? PENBOX : RUN); a.rt = thin ? 1.5 + Math.random() : 3 + Math.random() * 3; }
        if (step(a, dt, run, cow ? (thin ? 3 : 1.2) : 6)) a.rt = 0; play(a, 'Walk'); }
    } else wander(a, dt, cow ? PENBOX : RUN, cow ? .8 : .45);
    a.root.position.set(a.x, 0, a.z); a.root.rotation.y = a.h;
    a.root.scale.set(a.sc * (1 - .24 * a.thin), a.sc, a.sc * (1 - .06 * a.thin));
    const full = cow && c.mk > 0; a.bub.visible = (hungry || full) && a.root.visible && (cow || thin || a === hens.find(h => !h.dead && h.s.hu >= HUNGRY)); if (a.bub.visible) { a.bub.material = thin ? BUB.thin : hungry ? (cow ? BUB.hungry : BUB.grain) : BUB.milk; a.bub.position.set(a.x, (cow ? 1.95 : .68) + Math.sin(clock * 3) * .05, a.z); }
    if (near) moves(a, dt);
  }
  function die(a) {
    const L0 = a.kind === 'cow' ? S.cows : S.hens, i = L0.indexOf(a.s); if (i >= 0) L0.splice(i, 1); save(); flush();
    if (a.kind === 'cow' && a.food != null && tileBy[a.food] === a) tileBy[a.food] = null;
    lastDie[a.kind] = clock; a.dead = .001; a.side = Math.random() < .5 ? 1 : -1; a.bub.visible = false; play(a, 'Idle', .2);
    api.toast(a.kind === 'cow' ? '💀 One of your cows don die of hunger. Water the grass so they fit chop!' : '💀 One of your hens don die of hunger. Throw grain for them!', 3.4);
  }

  // ---- the grass tiles, the grain piles, the produce on the ground
  function turfAmt(i) { const t = S.turf[i]; if (!t.w) return t.a; const a = Math.max(0, Math.min(1, t.a + (now() - t.w) / 1000 / GROW)); if (a >= 1) { t.a = 1; t.w = 0; save(); } return a; }
  function eatTurf(i, x) { const t = S.turf[i], cur = turfAmt(i), take = Math.min(cur, x); t.a = (t.w ? t.a : cur) - take; if (!t.w) t.a = Math.max(0, t.a); return cur - take; }
  const needsWater = i => !S.turf[i].w && turfAmt(i) < .95;
  function waterTurf(i, quiet) { if (!needsWater(i)) return false; const t = S.turf[i]; t.a = turfAmt(i); t.w = now(); save(); turfShow(); if (!quiet) { api.toast('💧 You watered the grass. E go grow back small small.', 2); } return true; }
  function pickTile(a) { let best = null, bd = 1e9; TILES.forEach((p, i) => { if (turfAmt(i) < .15 || (tileBy[i] && tileBy[i] !== a)) return; const w = W(p.u, p.v), d = Math.hypot(w.x - a.x, w.z - a.z); if (d < bd) { bd = d; best = i; } }); return best; }
  function pickGrain(a) { let best = null, bd = 1e9; S.grain.forEach((p, i) => { if (p.n <= 0) return; const w = W(p.u, p.v), d = Math.hypot(w.x - a.x, w.z - a.z); if (d < bd) { bd = d; best = i; } }); return best; }
  const foodLeft = a => a.kind === 'cow' ? turfAmt(a.food) >= .15 : !!(S.grain[a.food] && S.grain[a.food].n > 0);
  function eatGrain(i, x) { const p = S.grain[i]; if (!p) return 0; p.n = Math.max(0, p.n - x); if (p.n <= .01) { S.grain.splice(i, 1); for (const h of hens) if (h.food != null && h.food > i) h.food--; else if (h.food === i && h.mode !== 'eat') h.food = null; save(); grainShow(); return 0; } grainShow(); return p.n; }
  function throwGrain(free, quiet) {
    if (S.grain.length >= GRAIN_MAX) { quiet || api.toast('Plenty grain dey ground already. Let them chop am first.'); return false; }
    if (!free) { if ((S.store.maize || 0) >= 1) { S.store.maize--; } else { if (api.cash() < GRAIN_COST) { api.toast(`A bowl of grain costs ${naira(GRAIN_COST)}.`); return false; } api.addCash(-GRAIN_COST); } }
    for (let k = 0; k < 3 && S.grain.length < GRAIN_MAX; k++) S.grain.push({ u: RUN.u + (Math.random() * 2 - 1) * RUN.hu * .85, v: RUN.v + (Math.random() * 2 - 1) * RUN.hv * .8, n: PILE });
    save(); grainShow(); if (!free && !quiet) { api.toast('🌽 You threw grain for the hens. Watch them run come!', 2.2); } return true;
  }
  // a cow that has eaten well fills with milk: you milk her by hand; a hen walks to the laying box, sits, and leaves an egg there
  function give(a) { if (a.kind === 'cow') { a.s.mk = Math.min(MILK_MAX, (a.s.mk || 0) + 1); save(); notify('🥛 Your cow is full of milk. Go milk her!'); } else if (S.nest < NEST_MAX) { a.nest = { ph: 'go', i: Math.floor(Math.random() * 4), t: 0 }; } }
  const boxAt = i => W(NEST.u, NEST.v + (i - 1.5) * .5);
  function nestTick(a, dt) { const N = a.nest, b = boxAt(N.i), f = W(NEST.u - .55, NEST.v + (N.i - 1.5) * .5); N.t += dt; let y = 0; const hop = (from, to, y0, y1, k) => { a.x = from.x + (to.x - from.x) * k; a.z = from.z + (to.z - from.z) * k; y = y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * .16; a.flap = .2; };
    if (N.ph === 'go') { a.tx = f.x; a.tz = f.z; play(a, 'Walk'); if (step(a, dt, .7, 6) || N.t > 9) { N.ph = 'up'; N.t = 0; } }
    else if (N.ph === 'up') { a.h = turnTo(a.h, Math.atan2(b.x - f.x, b.z - f.z), dt * 9); const k = Math.min(1, N.t / .5); hop(f, b, 0, .47, k); play(a, 'Idle'); if (k >= 1) { N.ph = 'sit'; N.t = 0; } }
    else if (N.ph === 'sit') { a.h = turnTo(a.h, Math.atan2(f.x - b.x, f.z - b.z), dt * 3); y = .47 - .075 * Math.min(1, N.t * 1.5) * Math.min(1, Math.max(0, (6.5 - N.t) * 2)); play(a, 'Idle'); if (N.t > 6.5) { N.ph = 'down'; N.t = 0; if (S.nest < NEST_MAX) { S.nest++; save(); nestShow(); notify('🥚 A hen don lay egg for the nest.'); } } }
    else { const k = Math.min(1, N.t / .45); hop(b, f, .47, 0, k); if (k >= 1) { a.nest = null; a.mode = 'idle'; a.t = 1; y = 0; } }
    a.root.position.set(a.x, y, a.z); a.root.rotation.y = a.h; a.bub.visible = false; }
  const eggObjs = []; function nestShow() { if (!built) return; const G0 = eggObjs.g || (eggObjs.g = [new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({ color: '#ecd8b8', roughness: .5 })]);
    while (eggObjs.length < S.nest) { const o = new THREE.Mesh(...G0); o.scale.set(.024, .024, .031); o.castShadow = true; o.layers.set(1); const j = eggObjs.length, b = W(NEST.u - .02 - (j % 3) * .035, NEST.v + (j % 4 - 1.5) * .5 + Math.floor(j / 4) * .055 - .05); o.position.set(b.x, .525, b.z); o.rotation.y = j * 2; scene.add(o); eggObjs.push(o); }
    eggObjs.forEach((o, i) => { o.visible = i < S.nest; }); }
  // the meshes for them
  const grainObjs = [];
  function turfShow() { if (!built) return; turfs.forEach((o, i) => { if (!o) return; const a = turfAmt(i), wet = !!S.turf[i].w;
    const n = a > .45 ? 'turf' : a > .08 ? 'turf_low' : wet ? 'turf_wet' : 'turf_bare'; if (o.userData.lod !== n || !o.visible) setGeo(o, n); o.scale.y = n === 'turf' ? .35 + .65 * a : 1; }); }
  function pool(objs, name, n) { while (objs.length < n) { const m = M[name]; if (!m) return; const o = new THREE.Mesh(m.geo, m.mat); o.castShadow = true; o.receiveShadow = true; o.layers.set(1); scene.add(o); objs.push(o); } for (let i = 0; i < objs.length; i++) objs[i].visible = i < n; }
  function grainShow() { if (!built) return; pool(grainObjs, 'grain', S.grain.length); S.grain.forEach((p, i) => { const o = grainObjs[i]; if (!o) return; const w = W(p.u, p.v); o.position.set(w.x, .015, w.z); o.rotation.y = i * 1.7; const k = .45 + .55 * Math.min(1, p.n / PILE); o.scale.set(k, 1, k); }); }

  // ---------------------------------------------------------------- the state of things
  function bedState(i) { const b = S.beds[i]; if (i >= S.open) return 'locked'; if (!b.crop) return 'empty'; if (b.stage >= 3) return 'ready'; return b.wet ? 'growing' : 'dry'; }
  function tickBeds() {
    const t = now(), rain = api.rain() > .3;
    S.beds.forEach((b, i) => { if (!b.crop || b.stage >= 3 || i >= S.open) return;
      if (!b.wet && rain) { b.wet = true; b.until = t + CROPS[b.crop].stage * 1000; save(); }
      if (b.wet && t >= b.until) { b.stage++; b.wet = false; b.dry = t; save(); if (b.stage >= 3) { notify(`${CROPS[b.crop].em} Your ${CROPS[b.crop].n.toLowerCase()} don ready! Harvest am.`); } } });
  }
  function room(n) { return S.cap - stored() >= n; }
  function put(k, n) { S.store[k] = (S.store[k] || 0) + n; save(); }

  // ---- what you can do
  function plant(i, k) { const C = CROPS[k]; if (api.cash() < C.seed) { api.toast(`You need ${naira(C.seed)} for ${C.n.toLowerCase()} seeds.`); return false; }
    api.addCash(-C.seed); Object.assign(S.beds[i], { crop: k, stage: 1, wet: false, until: 0, t0: now(), dry: now() }); save(); refresh();
    api.toast(`${C.em} You planted ${C.n.toLowerCase()}. Now water am!`, 2.4); api.guide('farm_water'); return true; }
  function water(i, quiet) { const b = S.beds[i]; if (!b.crop || b.wet || b.stage >= 3) return; b.wet = true; b.until = now() + CROPS[b.crop].stage * 1000; save(); refresh(); if (!quiet) api.toast(`💧 Watered. ${CROPS[b.crop].n} go grow small small (${fmtT(CROPS[b.crop].stage)}).`, 2.2); }
  // taken off the plants: {k,n} in a basket, still in the farmer's hands
  function harvest(i) { const b = S.beds[i], C = CROPS[b.crop], got = { k: b.crop, n: C.yield }; old(i); Object.assign(b, { crop: null, stage: 0, wet: false }); save(); refresh(); api.gist('harvest', { what: C.n.toLowerCase() }); if (api.ev) api.ev('farm_harvest'); return got; }

  // ---- the plants on screen: every one has its own growth, thirst and fruit
  const PL = BEDS.map(() => null); let plT = 0, plDirty = true; const goneBy = [];
  const smooth = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
  const bedG = b => .05 + .95 * bedFrac(b);
  function plantsOf(i, crop, g) { const Y = bedAt(i); return PL[i] = { crop, bed: i, g, wetK: 0, p: crops.spotsOf(crop).map(q => { const l = W(BEDS[i].u + q.x, BEDS[i].v + q.z); return { q, x: l.x, z: l.z, y: q.y, ry: q.r, sc: q.s, id: q.id, g, th: 0, pk: 0, lift: 0, on: true }; }) }; }
  function old(i) { const P = PL[i]; if (!P) return; P.dead = 0; goneBy.push(P); PL[i] = null; plDirty = true; }   // what is left after the harvest dries and falls
  function plantsTick(dt, dFarm) { if (dFarm > 170) return; crops.tick(dt); const work = WORK && WORK.bed != null ? WORK.bed : -1;
    for (let j = goneBy.length - 1; j >= 0; j--) { const P = goneBy[j]; P.dead += dt; for (const q of P.p) { q.th = Math.min(1, q.th + dt * .9); q.lift -= dt * .5 * smooth(P.dead - .8); } plDirty = true; if (P.dead > 3.4) goneBy.splice(j, 1); }
    if ((plT -= dt) <= 0) { const st = .12 - plT; plT = .12;
      S.beds.forEach((b, i) => { let P = PL[i]; if (!b.crop || i >= S.open) { if (P && i !== work) { PL[i] = null; plDirty = true; } return; } if (!P || P.crop !== b.crop) { P = plantsOf(i, b.crop, bedG(b)); plDirty = true; }
        const tg = bedG(b), g0 = P.g; P.g += Math.max(-1, Math.min(st * .22, tg - P.g)); const th = bedState(i) === 'dry' ? smooth((now() - (b.dry || 0)) / 45000) * .85 : 0;
        for (const q of P.p) { if (i === work && q.hold) continue; if (Math.abs(q.g - P.g) > .0015) { q.g = P.g; plDirty = true; } if (Math.abs(q.th - th) > .004) { q.th += (th - q.th) * Math.min(1, st * 1.6); plDirty = true; } if (i !== work && q.pk) { q.pk = 0; q.on = true; q.lift = 0; plDirty = true; } }
        if (Math.abs(P.g - g0) > 1e-4) plDirty = true; });
      soilTick(st, work); }
    if (plDirty) { plDirty = false; const by = {}; for (const P of [...PL, ...goneBy]) if (P) for (const q of P.p) if (q.on) (by[P.crop] || (by[P.crop] = [])).push({ x: q.x, z: q.z, y: q.y, ry: q.ry, sc: q.sc, g: q.g, th: q.th, pk: q.pk, id: q.id, lift: q.lift }); for (const k of Object.keys(CROPS)) crops.show(k, by[k] || [], scene, 10); } }
  let soT = 0; function soilTick(dt, work) { if ((soT -= dt) > 0) return; soT = .7; beds.forEach((b, i) => { b.base.visible = true; if (i === work) return; const s0 = S.beds[i], st = bedState(i), w = api.rain() > .3 ? .95 : st === 'growing' ? .3 + .55 * Math.max(0, (s0.until - now()) / 1000 / CROPS[s0.crop].stage) : 0; b.w = b.w ?? 0; const n = b.w + (w - b.w) * .35; if (Math.abs(n - (b.wd ?? -1)) > .02) { crops.wetAll(b.base, n); b.wd = n; } b.w = n; }); }
  function buyBed(i) { const p = BED_PRICE[i]; if (api.cash() < p) { api.toast(`This land costs ${naira(p)}. Make more money first.`); return; } api.addCash(-p); S.open = i + 1; save(); refresh(); rise = { i, t: 0 }; if (built && nearYard()) { const w = bedAt(i); burstAt('buy', w.x, w.z); pop(w.x, 1.8, w.z, '🚜', 'NEW LAND', GCOL.buy); } api.toast('🚜 The land is yours! Plant something.', 2.4); }
  function buyCow() { if (S.cows.length >= MAX_COWS) return; if (api.cash() < COW_PRICE) { api.toast(`A cow costs ${naira(COW_PRICE)}.`); return; } api.addCash(-COW_PRICE); S.cows.push({ hu: 0, meals: 0 }); save(); animals(); arrive('cow'); api.toast('🐄 Your new cow don land! She dey walk into the pen.', 2.4); }
  function buyHen() { if (S.hens.length >= MAX_HENS) return; if (api.cash() < HEN_PRICE) { api.toast(`A hen costs ${naira(HEN_PRICE)}.`); return; } api.addCash(-HEN_PRICE); S.hens.push({ hu: 0, meals: 0 }); save(); animals(); arrive('hen'); api.toast('🐔 New hen for your coop!', 2.2); }
  function bigger() { const up = STORE_UP.find(([c]) => c > S.cap); if (!up) return; if (api.cash() < up[1]) { api.toast(`That costs ${naira(up[1])}.`); return; } api.addCash(-up[1]); S.cap = up[0]; save(); if (built && nearYard()) { const w = W(SIN.u, SIN.v); burstAt('buy', w.x, w.z, 1); pop(w.x, 3.2, w.z, '🏚️', `STORE ${S.cap}`, GCOL.buy); } api.toast(`Your store now holds ${S.cap}.`, 2.2); }
  function claim() { if (S.got) return; S.got = true; Object.assign(S, { open: 2, cows: [{ hu: 0, meals: 0 }], hens: [{ hu: 0, meals: 0 }, { hu: 12, meals: 0 }, { hu: 24, meals: 0 }], grain: [], drops: [], bask: [], hold: null, nest: 0, lorry: { load: {} } });
    S.turf.forEach(t => { t.a = 1; t.w = 0; }); throwGrain(true); save(); flush(); animals(); refresh(); turfShow(); spawnLorry();
    api.toast('🚜 Welcome, farmer! The farm behind this gate is yours: land, a cow, three hens and your own lorry. Follow the yellow marker: it always stands over your next job.', 5); api.gist('farm', { place: 'Farm Settlement' }); api.guide('farm_yard'); }
  function sellGate() { const load = { ...S.store }, v = Math.round(valueOf(load) * GATE_RATE); if (!v) { api.toast('Your store is empty.'); return; } S.store = {}; save(); api.addCash(v); S.earned += v; if (api.ev) api.ev('farm_sell'); api.toast(`The middleman paid ${naira(v)} for ${list(load)}. (Cheap, but quick.)`, 3.2); }
  function takeCarry() { if (S.carry) { api.toast('You are already carrying goods. Sell them at the market first.'); return; } if (!stored()) { api.toast('Your store is empty.'); return; }
    const load = {}; let n = 0; for (const k of Object.keys(S.store)) { const t = Math.min(S.store[k], CARRY_CAP - n); if (t > 0) { load[k] = t; S.store[k] -= t; n += t; } }
    S.carry = load; save(); const MARKET = nearBuyer(); if (MARKET) api.gps(MARKET.x, MARKET.z, { name: 'Farm produce buyer', sub: MARKET.name || 'Market' });
    api.toast(`🧺 You carry ${list(load)}. Take am to the produce buyer at ${MARKET ? MARKET.name || 'the market' : 'the market'} (GPS on).`, 3.4); hud(); }
  function sellCarry() { const load = S.carry; if (!load) return; const v = valueOf(load); S.carry = null; save(); api.addCash(v); S.earned += v; if (api.ev) api.ev('farm_sell'); hud(); api.clearGps && api.clearGps();
    api.toast(`🧺 The buyer paid you ${naira(v)} for ${list(load)}. Full price!`, 3); api.gist('market', { place: (nearBuyer() || {}).name || 'the market' }); }
  function hireHand() { if (handOn()) { api.toast('Your farmhand is already working.'); return; } if (api.cash() < HAND_PAY) { api.toast(`A farmhand costs ${naira(HAND_PAY)} a day.`); return; }
    api.addCash(-HAND_PAY); S.hand = now() + api.dayMs(); save(); handSpot(); if (built && nearYard()) { const w = W(0, 5.5); pop(w.x, 2.3, w.z, '👨🏾‍🌾', 'MUSA HIRED', GCOL.buy); } api.toast('👨🏾‍🌾 Musa the farmhand starts work: he waters, harvests, milks and collects eggs till tomorrow.', 3.4); }
  const handOn = () => S.hand > now();
  function handSpot() { }
  // Musa: a real person who walks to the job, bends to it, and carries the baskets to the warehouse on his head
  let HM = null, handT = 0;
  function handJob() {
    for (let i = 0; i < S.open; i++) { if (WORK && WORK.bed === i) continue; const st = bedState(i); if (st === 'dry') return { k: 'can', bed: i, d: 5, at: W(BEDS[i].u + 1.9, BEDS[i].v), to: W(BEDS[i].u - 1.9, BEDS[i].v), fn: () => water(i, true) }; if (st === 'ready' && room(CROPS[S.beds[i].crop].yield) && S.beds[i].stage >= 3) return { k: 'pick', bed: i, d: 4.5, at: W(BEDS[i].u + 1.2, BEDS[i].v), to: W(BEDS[i].u - 1.2, BEDS[i].v), fn: () => bedState(i) === 'ready' ? harvest(i) : null }; }
    { let best = -1, ba = 2; S.turf.forEach((t, i) => { const a = turfAmt(i); if (needsWater(i) && a < ba) { ba = a; best = i; } }); if (best >= 0 && ba < .6) return { k: 'can', d: 2.4, at: W(TILES[best].u, TILES[best].v + 1), fn: () => waterTurf(best, true) }; }
    if (S.bask.length) { const j = S.bask.findIndex(b => room(b.n)); if (j >= 0) { const b = S.bask[j]; return { k: 'take', d: .5, at: W(b.u, b.v), fn: () => { const q = S.bask.indexOf(b); if (q < 0) return null; S.bask.splice(q, 1); save(); return { k: b.k, n: b.n }; } }; } }
    { const c = cows.find(a => !a.dead && a.s.mk > 0 && a.mode !== 'held'); if (c && room(c.s.mk)) return { k: 'milk', d: 4, cow: c, at: { x: c.x, z: c.z }, fn: () => { const n = c.s.mk; c.s.mk = 0; c.mode = 'idle'; c.t = 2; save(); return n ? { k: 'milk', n } : null; } }; }
    if (S.nest >= 3 && room(S.nest)) return { k: 'eggs', d: 2.5, at: W(NEST.u - .7, NEST.v), fn: () => { const n = S.nest; S.nest = 0; save(); nestShow(); return n ? { k: 'egg', n } : null; } };
    if (S.grain.length < 2 && hens.some(h => h.s.hu > HUNGRY * .5) && ((S.store.maize || 0) >= 1 || api.cash() > GRAIN_COST * 5)) return { k: 'grain', d: 1.6, at: W(COOP.u - .3, COOP.v + 2.2), fn: () => throwGrain(false, true) };
    return null; }
  function tickHand(dt) { if (!handOn()) { if (HM) { handOff(); } return; } if (HM && HM.q) return; if ((handT -= dt) > 0) return; handT = 8; const j = handJob(); if (j) { const g = j.fn(); if (g && g.k) put(g.k, g.n); } }   // you are far away: the work is simply done
  function handOff() { if (!HM) return; if (HM.o) scene.remove(HM.o); if (HM.hold) { if (room(HM.hold.n)) put(HM.hold.k, HM.hold.n); } if (HM.job && HM.job.cow && HM.job.cow.mode === 'held') { HM.job.cow.mode = 'idle'; HM.job.cow.t = 1; } if (HM.q) api.manOut(HM.q); HM = null; for (const k of ['can', 'pail']) { const o = kit.get(k, 'm'); o.visible = false; } }
  function handTick(dt, dFarm) { if (!handOn() || !S.got) return; if (dFarm > 75) { if (HM) handOff(); return; } if (!HM) { if ((handT -= dt) > 0) return; const w = W(3, 0), q = api.man('areaboy', w.x, w.z); if (!q) { handT = 5; return; } HM = { q, t: 1.5, ph: 'idle', P: pose0() }; }
    const H = HM, q = H.q; if (!api.manOk(q)) { H.q = null; handOff(); handT = 20; return; } H.t -= dt; const J = H.job;
    if (H.ph === 'idle') { api.manAct(q, 'idle'); if (H.t <= 0) { H.t = 1.5; const j = handJob(); if (j) { H.job = j; H.ph = 'go'; H.st = 0; if (j.cow) { j.cow.mode = 'held'; } } else if (Math.random() < .3) { const w = W(-2 + Math.random() * 8, -1 + Math.random() * 5); H.job = { k: 'stroll', at: w, d: 0, fn: () => null }; H.ph = 'go'; } } }
    else if (H.ph === 'go') { let A = J.at; if (J.cow) { const m = milkSpot(J.cow, q); A = m; } if (api.manGo(q, A.x, A.z, 1.6, dt) || (H.st += dt) > 30) { H.ph = 'do'; H.t = J.d; if (J.cow) q.yaw = milkSpot(J.cow, q).yaw; } }
    else if (H.ph === 'do') { const k = 1 - H.t / Math.max(.01, J.d); if (J.to) { api.manGo(q, J.at.x + (J.to.x - J.at.x) * k, J.at.z + (J.to.z - J.at.z) * k, .8, dt, true); q.yaw = Math.atan2(J.to.x - J.at.x, J.to.z - J.at.z); } else api.manAct(q, 'idle'); if (H.t <= 0) { const g = J.fn(); H.job = null; if (g && g.k) { H.hold = g; H.o = kit.container(g.k, g.n); scene.add(H.o); H.ph = 'carry'; H.leg = 0; H.st = 0; } else { H.ph = 'idle'; H.t = 1 + Math.random(); } } }
    else if (H.ph === 'carry') { const A = H.leg ? W(BARN.u - 1.6, BARN.v - 1.2) : W(SIN.u, SIN.v); if (api.manGo(q, A.x, A.z, 1.55, dt) || (H.st += dt) > 30) { H.st = 0; if (!H.leg) H.leg = 1; else { if (room(H.hold.n)) put(H.hold.k, H.hold.n); else { const l = L(q.x, q.z); S.bask.push({ ...H.hold, u: BARN.u, v: SIN.v + .6 }); } scene.remove(H.o); H.o = null; H.hold = null; H.ph = 'out'; } } }
    else if (H.ph === 'out') { const A = W(SIN.u, SIN.v + 1); if (api.manGo(q, A.x, A.z, 1.5, dt) || (H.st += dt) > 20) { H.ph = 'idle'; H.t = .5; } } }
  function handPose(dt) { const H = HM; if (!H || !H.q) return; const b = api.manBody(H.q), can = kit.get('can', 'm'), pail = kit.get('pail', 'm'); can.visible = pail.visible = false; if (H.o) H.o.visible = !!b; if (!b) return;
    const J = H.job, doing = H.ph === 'do' && J, T = doing ? target(J.k === 'pick' ? 'pick' : J.k === 'milk' ? 'milk' : J.k === 'can' ? 'pour' : J.k === 'eggs' ? 'eggs' : J.k === 'grain' ? 'sow' : 'none', (J.d - H.t), J.bed != null && S.beds[J.bed].crop) : J && J.k === 'can' ? target('can', 0) : H.hold ? holdT(H.hold.k) : target('none', 0);
    applyPose(b, H.P, T, dt, H.o, { can, pail }); if (doing && J.k === 'can') pourBits(can, dt, J.bed); if (doing && J.k === 'milk') milkBits(b, J.cow, pail, dt, 1 - H.t / J.d); }

  // ---- Baba Sule's pickup: drives to the farm, loads, drives to the market, sells, comes back with your money
  let truck = null;
  function callTruck() {
    if (S.trip) { api.toast(`${DRIVER} is already on a trip.`); return; } if (!stored()) { api.toast('Your store is empty. Harvest something first.'); return; }
    if (!api.truckReady()) { api.toast(`${DRIVER} no fit come now. Try again small time.`); return; }
    const v = api.newTruck(K); if (!v) { api.toast(`${DRIVER} no fit find road to your farm now. Try again.`); return; }
    truck = v; S.trip = { phase: 'coming', t: now(), load: null }; save();
    api.toast(`📞 ${DRIVER}: "I dey come with my pickup. Make sure your goods dey ready!"`, 3); api.sms(`${DRIVER} (pickup)`, `I dey come to your farm now now. I go carry your goods go market, sell am, bring your money. I take ${Math.round(DRIVER_CUT * 100)}% for transport.`);
  }
  function tickTruck(dt) {
    const T = S.trip; if (!T) return;
    const el = (now() - T.t) / 1000, v = truck;
    if (!v || !api.truckAlive(v)) {   // after a reload, or the pickup is gone: the trip finishes on time without it
      if (T.phase === 'coming' || T.phase === 'loading') { if (el > 20) { T.load = T.load || T.take || loadTruck(); T.phase = 'away'; T.t = now(); save(); } return; }
      if (el > 90) finishTrip(); return; }
    if (api.stolen(v)) { api.toast(`${DRIVER}: "Ole! Thief! Bring my pickup back!" The trip is off.`, 3); { const G = T.load || T.take; if (G) for (const [k, n] of Object.entries(G)) put(k, n); } S.trip = null; suleOff(); save(); truck = null; return; }
    const arrived = api.truckAt(v);
    if (T.phase === 'coming') { if (arrived || (el > 150 && api.far(v))) { if (!arrived) api.truckTo(v, K, true); T.phase = 'loading'; T.t = now(); api.truckWait(v, 60); T.take = loadTruck(); T.put = 0; api.toast(`🚚 ${DRIVER} don reach your gate. He dey carry your goods enter the pickup.`, 2.6); } }
    else if (T.phase === 'loading') { if (suleTick(dt, v, T) || el > 58) { suleOff(); api.truckWait(v, 0); T.load = T.take || loadTruck(); T.take = null; T.put = 99; if (!T.load) { api.toast(`${DRIVER}: "Your store empty o! I dey go."`); api.releaseTruck(v); S.trip = null; truck = null; save(); return; }
        T.phase = 'going'; T.t = now(); save(); api.truckGo(v, MARKET); api.toast(`🚚 ${DRIVER} loaded ${list(T.load)}. He dey go ${MARKET && MARKET.name || 'market'}.`, 3); } }
    else if (T.phase === 'going') { if (arrived || (el > 200 && api.far(v))) { if (!arrived) api.truckTo(v, MARKET, true); T.phase = 'selling'; T.t = now(); api.truckWait(v, 22); } }
    else if (T.phase === 'selling') { if (el > 20) { T.phase = 'returning'; T.t = now(); save(); api.truckGo(v, K); api.sms(`${DRIVER} (pickup)`, `I don sell everything for ${MARKET && MARKET.name || 'market'}: ${naira(valueOf(T.load))}. I dey come back with your money.`); } }
    else if (T.phase === 'returning') { if (arrived || (el > 200 && api.far(v))) finishTrip(); }
    else if (T.phase === 'away') { if (el > 90) finishTrip(); }
  }
  // he carries the baskets from your gate to the pickup's back, one by one, on his head; they stay there on the road
  let SU = null; const tkObjs = [];
  function suleOff() { if (!SU) return; if (SU.o) scene.remove(SU.o); if (SU.q) api.manOut(SU.q); SU = null; }
  function suleTick(dt, v, T) { if (!T.take) return true; const C = kit.split(T.take); if (api.far2(v, 90)) { const el = (now() - T.t) / 1000; return el > 8; }
    if (!SU) { const f = carFwd(v), sd = { x: v.x - f.z * 1.9, z: v.z + f.x * 1.9 }, q = api.man('baba', sd.x, sd.z); if (!q) return (now() - T.t) / 1000 > 12; SU = { q, ph: 'in', P: pose0(), st: 0 }; }
    const s0 = SU, q = s0.q; if (!api.manOk(q)) { s0.q = null; suleOff(); return true; } const f = carFwd(v), tail = { x: v.x - f.x * 3.3, z: v.z - f.z * 3.3 }, n = Math.min(C.length, 3), gate = W(1.4, GATE_V + 1.2); s0.st += dt;
    if (s0.ph === 'in') { if (T.put >= n) return true; if (api.manGo(q, gate.x, gate.z, 2.4, dt) || s0.st > 14) { const c = C[T.put]; s0.o = kit.container(c.k, c.n); s0.k = c.k; scene.add(s0.o); s0.ph = 'out'; s0.st = 0; } }
    else if (api.manGo(q, tail.x, tail.z, 2.1, dt) || s0.st > 14) { scene.remove(s0.o); s0.o = null; T.put++; if (T.put >= n) T.put = C.length; s0.ph = 'in'; s0.st = 0; }
    return T.put >= C.length; }
  function sulePose(dt) { if (!SU || !SU.q) return; const b = api.manBody(SU.q); if (SU.o) SU.o.visible = !!b; if (b) applyPose(b, SU.P, SU.o ? holdT(SU.k) : target('none', 0), dt, SU.o, {}); }
  const carFwd = v => ({ x: Math.cos(v.h), z: -Math.sin(v.h) });
  function onCar(objs, v, C, y0, x0, rows = 4) { kitPool(objs, C); if (!v) { for (const o of objs) o.visible = false; return; } const f = carFwd(v), sx = Math.sin(v.h), sz = Math.cos(v.h);   // baskets on a motor's back: 3 across, 4 along, then a second layer
    C.forEach((c, i) => { const o = objs[i]; if (!o) return; const k = i % (rows * 3), ly = Math.floor(i / rows / 3), lx = x0 + Math.floor(k / 3) * .62, lz = [(-.6), .6, 0][k % 3] * (c.k === 'egg' ? .9 : 1); o.position.set(v.x + f.x * lx + sx * lz, (v.y || 0) + y0 + ly * .4, v.z + f.z * lx + sz * lz); o.rotation.y = v.h + i; }); }
  function kitPool(objs, C) { while (objs.length < C.length) { const o = kit.container(C[objs.length].k, C[objs.length].n); scene.add(o); objs.push(o); } objs.forEach((o, i) => { o.visible = i < C.length; if (o.visible) kit.set(o, C[i].k, C[i].n); }); }
  function truckGoods() { const T = S.trip, v = truck && api.truckAlive(truck) ? truck : null, G = T && (T.phase === 'loading' ? T.take : T.phase === 'going' || T.phase === 'selling' ? T.load : null), C = G && v ? kit.split(G) : []; onCar(tkObjs, v, T && T.phase === 'loading' ? C.slice(0, T.put || 0) : C.slice(0, 6), .93, -1.95, 1); }
  function loadTruck() { if (!stored()) return null; const load = {}; let n = 0; for (const k of Object.keys(S.store)) { const t = Math.min(S.store[k], TRUCK_CAP - n); if (t > 0) { load[k] = t; S.store[k] -= t; n += t; } } save(); return load; }
  function finishTrip() { const T = S.trip; if (!T) return; const gross = valueOf(T.load || {}), cut = Math.round(Math.min(gross * .5, Math.max(300, gross * DRIVER_CUT)) / 10) * 10, net = Math.max(0, gross - cut);
    S.trip = null; save(); if (truck) { api.releaseTruck(truck); truck = null; } if (net) { api.addCash(net); S.earned += net; if (api.ev) api.ev('farm_sell'); }
    api.sms(`${DRIVER} (pickup)`, `I don come back. Market price ${naira(gross)}, my transport ${naira(cut)}. Your ${naira(net)} don enter. Call me anytime!`);
    api.toast(`🚚 ${DRIVER} brought your money: ${naira(net)} (he took ${naira(cut)}).`, 3.4); }

  // ---- your own farm lorry: waits in the yard; pack the store onto it, drive it to the produce buyer, sell the load
  let lorry = null; const crates = [];
  const loaded = () => Object.values(S.lorry.load).reduce((a, b) => a + b, 0);
  function spawnLorry() { if (!built || !S.got || (lorry && api.lorryAlive(lorry))) return; const w = W(LORRY_AT.u, LORRY_AT.v); lorry = api.myLorry(w.x, w.z, yardRot); }
  function lorryFwd() { return { x: Math.cos(lorry.h), z: -Math.sin(lorry.h) }; }       // a car's nose: its local +x
  function lorryRear() { const f = lorryFwd(); return { x: lorry.x - f.x * 3.4, z: lorry.z - f.z * 3.4 }; }
  const lorryNear = (P, r) => lorry && api.lorryAlive(lorry) && Math.hypot(lorry.x - P.x, lorry.z - P.z) < r;
  // put what you hold on the lorry; or pack it all, walking between the shelves and the lorry with one basket at a time
  function lorryGps() { const MARKET = nearBuyer(); if (MARKET) api.gps(MARKET.x, MARKET.z, { name: 'Farm produce buyer', sub: MARKET.name || 'Market' }); return MARKET; }
  const lorryHome = () => lorry && api.lorryAlive(lorry) && lorryNear(W(SIN.u, SIN.v), 26);
  function packLorry() {
    if (!stored()) { api.toast('Your store is empty. Milk the cow, pick the eggs, harvest your crops.'); return; }
    if (loaded() >= LORRY_CAP) { api.toast(`Your lorry is full (${LORRY_CAP}). Drive am go market!`); return; }
    if (!lorryHome()) { api.toast('Bring your lorry back near the warehouse first, then load it.'); return; }
    if (S.hold) { api.toast('Put down what you are carrying first.'); return; }
    if (!nearYard()) { api.toast('Go to your farm to load the lorry.'); return; }
    let moved = 0; const more = () => { const C = kit.split(S.store), i = C.length - 1; if (i < 0 || loaded() >= LORRY_CAP) return null; const c = C[i], n = Math.min(c.n, LORRY_CAP - loaded()), sl = slotW(i), rr0 = lorryRear();
      return [{ go: W(SIN.u, SIN.v), sp: 2.7 }, { go: sl.stand, sp: 2.4 }, { a: 'take', d: .85, yaw: sl.yaw, A: sl.p, end: () => { if ((S.store[c.k] || 0) < n) return stopWork(); S.store[c.k] -= n; if (!S.store[c.k]) delete S.store[c.k]; setHold(c.k, n); } }, { go: W(SIN.u, SIN.v), sp: 2.5 }, { go: rr0, sp: 2.5 }, putStep(() => { moved += n; })]; };
    work('pack', more(), () => { if (!moved) return; const M2 = lorryGps(); api.toast(`📦 ${moved} packed (${loaded()}/${LORRY_CAP}): ${list(S.lorry.load)}. Drive to the produce buyer at ${M2 && M2.name || 'the market'} (GPS on).`, 3.6); api.guide && api.guide('farm_lorry'); }, { more, tool: 'none' }); }
  function putStep(after) { return { a: 'put', d: .8, yawTo: () => lorry, A: () => lorrySlot(kit.split(S.lorry.load).length), end: () => { const h = S.hold; if (!h || !lorry) return; const n = Math.min(h.n, LORRY_CAP - loaded()); S.lorry.load[h.k] = (S.lorry.load[h.k] || 0) + n; if (n < h.n) { h.n -= n; setHold(h.k, h.n); api.toast(`Your lorry is full (${LORRY_CAP}).`); } else setHold(null); save(); flush(); if (lorry) { const q = lorryRear(); pop(q.x, 2.6, q.z, GOODS[h.k].em, `${loaded()}/${LORRY_CAP} ON LORRY`, GCOL.buy); } after && after(); } }; }
  function putOnLorry() { if (loaded() >= LORRY_CAP) { api.toast(`Your lorry is full (${LORRY_CAP}). Drive am go market!`); return; } work('load', [{ go: lorryRear(), sp: 1.6 }, putStep(() => { api.guide && api.guide('farm_lorry'); })], () => { }, { tool: 'none' }); }
  const LX0 = -2.5;   // the first basket goes in by the back gate, the rest in front of it
  function lorrySlot(i) { const f = lorryFwd(), sx = Math.sin(lorry.h), sz = Math.cos(lorry.h), k = i % 12, lx = LX0 + Math.floor(k / 3) * .62, lz = [-.6, .6, 0][k % 3]; return new THREE.Vector3(lorry.x + f.x * lx + sx * lz, (lorry.y || 0) + 1.06 + Math.floor(i / 12) * .4, lorry.z + f.z * lx + sz * lz); }
  function sellLorry() { const load = S.lorry.load, v = valueOf(load); if (!v) return; const what = list(load); S.lorry.load = {}; save(); flush(); cratesShow(); api.addCash(v); S.earned += v; if (api.ev) api.ev('farm_sell'); api.clearGps && api.clearGps();
    api.toast(`🚚 The buyer bought your whole lorry load: ${what}. ${naira(v)} for you, full price!`, 3.6); api.gist('market', { place: MARKET && MARKET.name || 'the market' }); }
  const cratesShow = () => { };
  function tickCrates() { onCar(crates, lorry && api.lorryAlive(lorry) ? lorry : null, kit.split(S.lorry.load).slice(0, 24), 1.06, LX0); }

  // ---- the warehouse: every basket, churn and tray you store stands on the shelves, where you can see it and take it again
  const SLOTS = []; for (const y of [.185, 1.095]) { for (let i = 0; i < 8; i++) SLOTS.push({ u: -3.05 + i * .92, v: -2.7, y, fu: 0, fv: 1 }); for (let i = 0; i < 4; i++) SLOTS.push({ u: -4, v: -1.75 + i * 1.12, y, fu: 1, fv: 0 }); }
  function slotW(i) { const q = SLOTS[Math.min(i, SLOTS.length - 1)], p = W(BARN.u + q.u, BARN.v + q.v), st = W(BARN.u + q.u + q.fu * .95, BARN.v + q.v + q.fv * .95); return { p: new THREE.Vector3(p.x, q.y, p.z), stand: st, yaw: Math.atan2(p.x - st.x, p.z - st.z) }; }
  const shelfObjs = [], baskObjs = []; let shSig = '';
  function shelves() { const sg = JSON.stringify(S.store) + JSON.stringify(S.bask); if (sg === shSig) return; shSig = sg; const C = kit.split(S.store).slice(0, SLOTS.length); kitPool(shelfObjs, C); C.forEach((c, i) => { const q = slotW(i); shelfObjs[i].position.copy(q.p); shelfObjs[i].rotation.y = q.yaw + (c.k === 'egg' ? 0 : i * 1.3); });
    kitPool(baskObjs, S.bask); S.bask.forEach((b, i) => { const w = W(b.u, b.v); baskObjs[i].position.set(w.x, .03, w.z); baskObjs[i].rotation.y = i * 1.1; }); }
  const inStore = l => Math.abs(l.u - BARN.u) < 4.4 && l.v > BARN.v - 3.2 && l.v < BARN.v + 5;
  function storeHold() { const h = S.hold; if (!h) return; if (!room(1)) { api.toast(`Your store is full (${stored()}/${S.cap}). Load your lorry or sell first.`, 2.6); return; }
    const i = Math.min(SLOTS.length - 1, kit.split(S.store).length), sl = slotW(i), l = L(api.player().x, api.player().z), st = l.v > BARN.v + 2.6 ? [{ go: W(SIN.u, SIN.v), sp: 2 }] : [];
    work('store', [...st, { go: sl.stand, sp: 1.9 }, { a: 'put', d: .8, yaw: sl.yaw, A: () => sl.p, end: () => { const h = S.hold; if (!h) return; const n = Math.min(h.n, S.cap - stored()); put(h.k, n); if (n < h.n) setHold(h.k, h.n - n); else setHold(null); flush(); pop(sl.p.x, sl.p.y + .9, sl.p.z, GOODS[h.k].em, `STORE ${stored()}/${S.cap}`, GCOL.ready); } }], () => { }, { tool: 'none' }); }
  function takeFrom(k) { const C = kit.split(S.store), i = C.map(c => c.k).lastIndexOf(k); if (i < 0) return; const c = C[i], sl = slotW(i), l = L(api.player().x, api.player().z), st = l.v > BARN.v + 2.6 ? [{ go: W(SIN.u, SIN.v), sp: 2 }] : [];
    work('take', [...st, { go: sl.stand, sp: 1.9 }, { a: 'take', d: .85, yaw: sl.yaw, A: sl.p, end: () => { if ((S.store[k] || 0) < c.n) return; S.store[k] -= c.n; if (!S.store[k]) delete S.store[k]; setHold(k, c.n); } }], () => { }, { tool: 'none' }); }

  // ---- what the farmer carries: a basket on the head, a churn or a tray of eggs in both hands
  let holdO = null;
  function setHold(k, n) { S.hold = k ? { k, n } : null; save(); if (!k) { if (holdO) { scene.remove(holdO); holdO = null; } } else if (!holdO) { holdO = kit.container(k, n); scene.add(holdO); } else kit.set(holdO, k, n); api.carrying(!!k); hud(); }
  function dropHold(quick) { const h = S.hold; if (!h) return; const p = api.player(), l = L(p.x, p.z), cu = Math.max(-YARD.u + 1, Math.min(YARD.u - 1, l.u)), cv = Math.max(-YARD.v + 1, Math.min(YARD.v - 1, l.v)), f = api.yaw(), g = L(p.x + Math.sin(f) * .5, p.z + Math.cos(f) * .5), out = Math.abs(l.u - cu) + Math.abs(l.v - cv) > .5;
    const at = out ? { u: cu, v: cv } : g, end = () => { if (!S.hold) return; S.bask.push({ ...S.hold, ...at }); setHold(null); }; if (quick) { end(); return; } const w = W(at.u, at.v); work('drop', [{ a: 'put', d: .8, A: () => new THREE.Vector3(w.x, .03, w.z), end }], () => { }, { tool: 'none' }); }
  function takeBask(j) { const b = S.bask[j], w = W(b.u, b.v), p = api.player(), d = Math.hypot(w.x - p.x, w.z - p.z) || 1; work('lift', [{ go: { x: w.x - (w.x - p.x) / d * .5, z: w.z - (w.z - p.z) / d * .5 }, sp: 1.5 }, { a: 'take', d: .95, yaw: Math.atan2(w.x - p.x, w.z - p.z), A: new THREE.Vector3(w.x, .03, w.z), end: () => { const i = S.bask.indexOf(b); if (i < 0) return; S.bask.splice(i, 1); setHold(b.k, b.n); } }], () => { }, { tool: 'none' }); }
  function holdTick() { if (!S.hold) return; if (WORK) return; const p = api.player(), l = L(p.x, p.z); if (!api.walking()) { dropHold(true); return; } if (Math.abs(l.u) > YARD.u + 5 || l.v < -YARD.v - 5 || l.v > YARD.v + 5) { dropHold(true); api.toast(`${GOODS[S.bask[S.bask.length - 1].k].em} Leave the farm goods inside your yard: load them on your lorry to carry them out.`, 3); } }

  // ---------------------------------------------------------------- the beds and animals on screen
  function refresh() {
    if (!built) return;
    beds.forEach((b, i) => { if (b.base) b.base.scale.y = i < S.open ? 1 : .3;
      if (i >= S.open && S.got && !b.lock) { const w = W(BEDS[i].u, BEDS[i].v); const q = W(BEDS[i].u, BEDS[i].v + 1.7); b.lock = label('FOR SALE', naira(BED_PRICE[i]), .9, .34, q.x, .55, q.z, yardRot, true, '#fff3c4', '#7a1a10'); }
      if (b.lock && (i < S.open || !S.got)) { scene.remove(b.lock); b.lock = null; } });
    if (sign) sign.visible = S.got;
  }
  let hudEl = null;
  function hud() { if (!hudEl) { hudEl = document.createElement('div'); hudEl.className = 'farmhud'; hudEl.hidden = true; const st = document.createElement('style');
      st.textContent = '.farmhud{margin-top:5px;width:max-content;max-width:min(380px,48vw);white-space:pre-line;background:rgba(10,12,16,.5);color:#F7EFDF;border:1px solid rgba(242,183,5,.45);border-radius:10px;padding:4px 10px;font:600 12.5px/1.25 "Barlow Semi Condensed",system-ui,sans-serif;pointer-events:none}.farmhud[hidden]{display:none}';
      document.head.append(st); (document.querySelector('.hud .tl') || document.querySelector('.hud') || document.body).append(hudEl); }   // (on the left with your task: never over the road)
    let t = '';
    if (WORK) { const k = Math.round(workFrac() * 10); t = `${WORK_TXT[WORK.kind]}…  ${'▰'.repeat(k)}${'▱'.repeat(10 - k)}`; }
    else if (S.hold) t = `${GOODS[S.hold.k].em} You carry ${list({ [S.hold.k]: S.hold.n })}` + (NEXT ? '\n👉 ' + NEXT.t : '');
    else if (S.carry) t = `🧺 ${list(S.carry)} · sell to the farm produce buyer`;
    else if (lorry && api.driving(lorry) && loaded()) t = `🚚 ${loaded()} in your lorry · drive to the produce buyer`;
    else if (S.got && inYardNow()) { const hc = S.cows.filter(c => c.hu >= HUNGRY).length, hh = S.hens.filter(c => c.hu >= HUNGRY).length, st = [...S.cows, ...S.hens].some(c => c.hu >= THIN);
      if (hc || hh || S.nest || S.bask.length) t = `${st ? '⚠️ ' : ''}🌿 grass ${grassLeft()}/12${hc ? ` · 🐄 ${hc} hungry` : ''}${hh ? ` · 🐔 ${hh} hungry` : ''}${S.nest ? ` · 🥚 ${S.nest} in the nest` : ''}${S.bask.length ? ` · 🧺 ${S.bask.length} waiting` : ''}`;
      if (NEXT) t = '👉 ' + NEXT.t + (t ? '\n' + t : ''); }
    else if (!S.got && NEXT && api.walking()) t = '👉 ' + NEXT.t;
    hudEl.hidden = !t; if (t) hudEl.textContent = t; }
  const inYardNow = () => { const p = api.player(), l = L(p.x, p.z); return Math.abs(l.u) < YARD.u + 2 && Math.abs(l.v) < YARD.v + 2; };

  // ---------------------------------------------------------------- what is near you, and E
  let here = null;
  const near = (p, x, z, r) => Math.hypot(p.x - x, p.z - z) < r;
  function findHere() {
    const p = api.player(); here = null; if (!built) return;
    if (!api.walking() || WORK) return;
    for (const MARKET of PBUY) if (loaded() && near(p, MARKET.x, MARKET.z, 8) && lorryNear(MARKET, 40)) { here = { t: `Sell your lorry load to the buyer (${naira(valueOf(S.lorry.load))})`, act: sellLorry }; return; }
    for (const MARKET of PBUY) if (S.carry && near(p, MARKET.x, MARKET.z, 6)) { here = { t: `Sell your farm produce (${naira(valueOf(S.carry))})`, act: sellCarry }; return; }
    const lp = L(p.x, p.z), rear = S.got && lorry && api.lorryAlive(lorry) && Math.hypot(lorry.x - YC.x, lorry.z - YC.z) < kd + 25 ? lorryRear() : null;
    if (S.hold) { const what = list({ [S.hold.k]: S.hold.n }); if (rear && near(p, rear.x, rear.z, 2.7)) here = { t: `Put the ${what} on your lorry (${loaded()}/${LORRY_CAP})`, act: putOnLorry }; else if (inStore(lp)) here = { t: `Store the ${what} in the warehouse (${stored()}/${S.cap})`, act: storeHold }; else here = { t: `Put the ${what} down`, act: () => dropHold() }; return; }
    { let bi = -1, bd = 1.35; S.bask.forEach((b, j) => { const d = Math.hypot(lp.u - b.u, lp.v - b.v); if (d < bd) { bd = d; bi = j; } }); if (bi >= 0) { const b = S.bask[bi]; here = { t: `Carry the ${list({ [b.k]: b.n })}`, act: () => takeBask(bi) }; return; } }
    if (rear && near(p, rear.x, rear.z, 2.4)) { here = { t: stored() ? `Load your lorry from the warehouse (${Math.min(stored(), LORRY_CAP - loaded())}) · lorry ${loaded()}/${LORRY_CAP}` : `Your lorry · ${loaded() ? list(S.lorry.load) : 'empty'}`, act: () => stored() ? packLorry() : api.toast(loaded() ? 'Drive your lorry to the produce buyer and sell the load.' : 'Harvest, milk and pick eggs, then put them on the lorry here.', 2.6) }; return; }
    { const h = npcHere(p); if (h) { here = h; return; } }
    if (cust && near(p, cust.x, cust.z, 3.4)) { const has = S.store[cust.k] || 0; here = { t: has >= cust.n ? `Sell ${cust.n} ${GOODS[cust.k].n.toLowerCase()} to ${cust.who} · ${naira(cust.pay)}` : `${cust.who} wants ${cust.n} ${GOODS[cust.k].n.toLowerCase()} · you have ${has}`, act: custSell }; return; }
    if (Math.hypot(p.x - YC.x, p.z - YC.z) > kd + 30) return;
    const inPen = S.got && Math.abs(lp.u - PEN.u) < 4.7 && Math.abs(lp.v - PEN.v) < 3.7;   // the office stands by the pen: inside it, the cows come first
    if (!inPen && near(p, OFFICE.x, OFFICE.z, 5.5) || near(p, SG.x, SG.z, 3.2)) { here = { t: S.got ? 'Farm office: workers, pickup, prices' : 'Talk to the farm officer (free farm!)', act: officeMenu }; return; }
    const l = L(p.x, p.z); if (Math.abs(l.u) > YARD.u + 1 || Math.abs(l.v) > YARD.v + 1) return;
    if (!S.got) { if (Math.abs(l.v - GATE_V) < 4 && Math.abs(l.u) < 4) here = { t: 'Talk to the farm officer at the settlement gate first', act: () => api.gps(OFFICE.x, OFFICE.z, { name: 'Farm office' }) }; return; }
    // beds
    for (let i = 0; i < 8; i++) { const b = BEDS[i], du = Math.abs(l.u - b.u), dv = Math.abs(l.v - b.v); if (du > 2.6 || dv > 2.5) continue;
      const st = bedState(i), s = S.beds[i], C = s.crop && CROPS[s.crop];
      if (st === 'locked') here = { t: i === S.open ? `Buy this land · ${naira(BED_PRICE[i])}` : 'Buy the land next to it first', act: () => i === S.open && buyBed(i) };
      else if (st === 'empty') here = { t: 'Plant a crop here', act: () => seedMenu(i) };
      else if (st === 'dry') here = { t: `Water the ${C.n.toLowerCase()}`, act: () => waterWork(i) };
      else if (st === 'growing') here = { t: `${C.em} ${C.n} growing · ${fmtT((s.until - now()) / 1000)}${s.stage === 1 ? ' (then water again)' : ''}`, act: () => api.toast(handOn() ? 'Musa the farmhand go water am when e need.' : 'Wait small. When it needs water again, come water am.') };
      else here = { t: `Harvest ${C.n.toLowerCase()} (${C.yield})`, act: () => harvestWork(i) };
      return; }
    const nearPen = Math.abs(l.u - PEN.u) < 5.6 && Math.abs(l.v - PEN.v) < 4.2, nearCoop = Math.abs(l.u - COOP.u) < 2.8 && Math.abs(l.v - COOP.v) < 3.2;
    { let bc = null, bd = 2.3; for (const a of cows) { if (a.dead || !(a.s.mk > 0) || a.mode === 'held') continue; const d = Math.hypot(p.x - a.x, p.z - a.z); if (d < bd) { bd = d; bc = a; } } if (bc) { here = { t: `🥛 Milk your cow (${bc.s.mk} churn${bc.s.mk === 1 ? '' : 's'})`, act: () => milkWork(bc) }; return; } }
    if (nearPen) {   // the grass tile you stand on (or next to) that needs water
      let bi = -1, bd = 1.9; TILES.forEach((t, i) => { if (!needsWater(i)) return; const d = Math.hypot(l.u - t.u, l.v - t.v); if (d < bd) { bd = d; bi = i; } });
      if (bi >= 0) { const a = turfAmt(bi); here = { t: a < .08 ? '💧 Water the bare ground (grass go grow back)' : `💧 Water the grass (${Math.round(a * 100)}%)`, act: () => grassWork(bi) }; return; }
      here = { t: `Cow pen · grass ${grassLeft()}/12 · ${S.cows.length} cow${S.cows.length === 1 ? '' : 's'}`, act: penMenu }; return; }
    if (nearCoop && S.nest) { here = { t: `🥚 Pick the eggs from the nest (${S.nest})`, act: eggWork }; return; }
    if (nearCoop) { here = S.grain.length < GRAIN_MAX ? { t: `🌽 Throw grain for the hens (${(S.store.maize || 0) >= 1 ? '1 maize' : naira(GRAIN_COST)})`, act: grainWork } : { t: `Chicken coop · ${S.hens.length} hens`, act: coopMenu }; return; }
    if (inStore(l)) { here = { t: `Your warehouse (${stored()}/${S.cap}): take out, load, sell`, act: storeMenu }; return; }
  }

  // ---------------------------------------------------------------- showing the farmer what to do
  // a sign over every bed (🌱 plant · 💧 water · ⏳ growing, with a bar · 🧺 harvest), 💧 over grass that needs water,
  // a marker over the next job, and the work takes a moment: you bend down, the water pours, the soil flies, a bar fills
  const rrect = (g, x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };
  function signSprite(w = 1.35, h = .5) { const c = document.createElement('canvas'); c.width = 256; c.height = 96; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, fog: false, transparent: true, depthWrite: false })); sp.scale.set(w, h, 1); sp.layers.set(1); sp.visible = false; sp.renderOrder = 3; scene.add(sp); sp.userData = { c, t, key: '', y: 0, bob: false }; return sp; }
  function drawSign(sp, em, txt, col, frac = null) { const key = em + txt + col + (frac == null ? '' : Math.round(frac * 40)); if (sp.userData.key === key) return; sp.userData.key = key;
    const { c, t } = sp.userData, g = c.getContext('2d'); g.clearRect(0, 0, 256, 96);
    g.fillStyle = 'rgba(12,14,18,.84)'; rrect(g, 6, 6, 244, 70, 20); g.fill(); g.lineWidth = 5; g.strokeStyle = col; rrect(g, 6, 6, 244, 70, 20); g.stroke();
    g.beginPath(); g.moveTo(114, 76); g.lineTo(128, 93); g.lineTo(142, 76); g.closePath(); g.fillStyle = col; g.fill();
    g.textBaseline = 'middle'; g.textAlign = 'center'; g.font = '40px serif'; g.fillStyle = '#fff'; g.fillText(em, 46, 42);
    g.textAlign = 'left'; g.font = 'bold 30px "Barlow Semi Condensed",system-ui,sans-serif'; g.fillText(txt, 80, frac == null ? 42 : 31, 162);
    if (frac != null) { g.fillStyle = 'rgba(255,255,255,.22)'; rrect(g, 80, 50, 152, 13, 6); g.fill(); g.fillStyle = col; rrect(g, 80, 50, Math.max(13, 152 * Math.min(1, frac)), 13, 6); g.fill(); }
    t.needsUpdate = true; }
  const GCOL = { plant: '#7bc043', water: '#3aa0ff', grow: '#f2b705', ready: '#ff8a1f', feed: '#e0a020', buy: '#f2b705', buyer: '#e85d9a' };
  const bedSigns = [], turfSigns = [], pops = []; let coopSign = null, workSign = null, custSign = null, arrow = null, NEXT = null, guideT = 0;
  const bedAt = i => W(BEDS[i].u, BEDS[i].v);
  function bedFrac(b) { const C = CROPS[b.crop]; if (!C) return 0; const run = b.wet ? 1 - Math.max(0, (b.until - now()) / (C.stage * 1000)) : 0; return Math.min(1, ((b.stage - 1) + run) / 2); }
  const DROP_MAT = (() => { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d');
    g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.arc(48, 44, 36, 0, Math.PI * 2); g.fill(); g.lineWidth = 6; g.strokeStyle = GCOL.water; g.stroke();
    g.beginPath(); g.moveTo(38, 76); g.lineTo(48, 94); g.lineTo(58, 76); g.fillStyle = 'rgba(255,255,255,.92)'; g.fill();
    g.font = '44px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('💧', 48, 46);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.SpriteMaterial({ map: t, fog: false, transparent: true, depthWrite: false }); })();
  function signsTick(dFarm) {
    const show = built && S.got && dFarm < 75;
    for (let i = 0; i < 8; i++) { const sp = bedSigns[i] || (bedSigns[i] = signSprite()); const st = show ? bedState(i) : 'locked', b = S.beds[i], C = b.crop && CROPS[b.crop];
      sp.visible = st !== 'locked' && !WORK && !S.hold && !(HM && HM.job && HM.job.bed === i); if (!sp.visible) continue;
      if (st === 'empty') drawSign(sp, '🌱', 'PLANT', GCOL.plant);
      else if (st === 'dry') drawSign(sp, '💧', b.stage > 1 ? 'WATER AGAIN' : 'WATER', GCOL.water);
      else if (st === 'growing') { const r = (b.until - now()) / 1000, q = r > 60 ? 15 : 5; drawSign(sp, C.em, fmtT(Math.ceil(r / q) * q) + (b.stage === 1 ? ' · water again' : ' · ripe'), GCOL.grow, Math.round(bedFrac(b) * 20) / 20); }
      else drawSign(sp, '🧺', 'HARVEST', GCOL.ready);
      const w = bedAt(i); sp.userData.y = b.crop && b.stage >= 2 ? (/maize|cassava|yam/.test(b.crop) ? 2.75 : 1.95) : 1.35; sp.userData.bob = st !== 'growing'; sp.position.set(w.x, sp.userData.y, w.z); }
    for (let i = 0; i < TILES.length; i++) { const sp = turfSigns[i] || (turfSigns[i] = (() => { const s = new THREE.Sprite(DROP_MAT); s.scale.setScalar(.55); s.layers.set(1); s.renderOrder = 3; s.visible = false; s.userData = { y: .95, bob: true }; scene.add(s); return s; })());
      sp.visible = show && needsWater(i) && turfAmt(i) < .6 && !(WORK && WORK.tile === i); if (sp.visible) { const w = W(TILES[i].u, TILES[i].v); sp.position.set(w.x, .95, w.z); } }
    { const sp = coopSign || (coopSign = signSprite()); const hg = S.grain.length < 2 && hens.some(a => !a.dead && a.s.hu >= HUNGRY * .6); sp.visible = show && !WORK && !S.hold && (hg || S.nest > 0);
      if (sp.visible) { if (hg) drawSign(sp, '🌽', 'FEED HENS', GCOL.feed); else drawSign(sp, '🥚', `PICK ${S.nest} EGG${S.nest === 1 ? '' : 'S'}`, GCOL.ready); const w = W(COOP.u, COOP.v + 2.3); sp.userData.y = 2.5; sp.userData.bob = true; sp.position.set(w.x, 2.5, w.z); } }
    { const sp = custSign || (custSign = signSprite(1.6, .6)); sp.visible = !!cust && dFarm < 90; if (sp.visible) { drawSign(sp, '🛒', `BUYER · ${cust.n} ${GOODS[cust.k].em}`, GCOL.buyer); sp.userData.y = 2.45; sp.userData.bob = true; sp.position.set(cust.x, 2.45, cust.z); } }
  }
  function signsBob() { const k = Math.sin(clock * 3.2) * .07;
    for (const sp of [...bedSigns, ...turfSigns, coopSign, custSign]) if (sp && sp.visible && sp.userData.bob) sp.position.y = sp.userData.y + k; }

  // ---- the next job, and the marker over it
  function arrowMake() { const P = api.pins, g = P.pin('leaf', 0xF2B705, .5), ring = P.glow(0xF2B705, 2); ring.position.y = .06;
    const root = new THREE.Group(); root.add(g, ring); root.userData = { g, ring }; root.visible = false; scene.add(root); return root; }
  function nextStep() {
    const p = api.player(), nearest = (pts) => { let b = null, bd = 1e9; for (const q of pts) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; b = q; } } return b; };
    if (!S.got) { const o = W(-10, kd - hwR - 11.5 + 2.3); return Math.hypot(p.x - SG.x, p.z - SG.z) < 90 ? { t: 'Talk to the farm officer by the gate: your free farm is waiting', x: o.x, z: o.z, y: 2.4 } : null; }
    if (S.hold) { const g = GOODS[S.hold.k].n.toLowerCase(); if (lorryHome() && loaded() < LORRY_CAP) return { t: `Carry the ${g} to the back of your lorry (or into the warehouse)`, ...lorryRear(), y: 2.9 }; return { t: `Carry the ${g} into the warehouse`, ...W(SIN.u, SIN.v - .6), y: 2.6 }; }
    if (cust && (S.store[cust.k] || 0) >= cust.n) return { t: `A buyer is at your gate: sell ${cust.n} ${GOODS[cust.k].n.toLowerCase()} for ${naira(cust.pay)}`, x: cust.x, z: cust.z, y: 3 };
    if (S.grain.length < 2 && hens.some(a => !a.dead && a.s.hu >= HUNGRY * .6)) { const w = W(COOP.u, COOP.v + 2.3); return { t: 'Your hens are hungry: stand by the coop and throw grain', x: w.x, z: w.z, y: 3.2 }; }
    { const hc = cows.some(a => !a.dead && a.s.hu >= HUNGRY * .6); if (hc || grassLeft() < 5) { const ts = TILES.map((q, i) => ({ ...W(q.u, q.v), i })).filter(q => needsWater(q.i) && turfAmt(q.i) < .6), q = nearest(ts);
      if (q) return { t: hc ? 'Your cow is hungry: water the bare grass in the pen' : 'Water the bare grass in the pen so the cow get food', x: q.x, z: q.z, y: 1.7 }; } }
    { const c = cows.find(a => !a.dead && a.s.mk > 0 && a.mode !== 'held'); if (c) return { t: 'Your cow is full: go near her and milk her', x: c.x, z: c.z, y: 2.6 }; }
    if (S.nest) return { t: `Pick ${S.nest} egg${S.nest === 1 ? '' : 's'} from the nest in the coop`, ...W(COOP.u, COOP.v + 2.2), y: 3.2 };
    if (S.bask.length && (loaded() < LORRY_CAP || room(1))) { const b = nearest(S.bask.map(b => ({ ...W(b.u, b.v), k: b.k }))); return { t: `Carry the basket of ${GOODS[b.k].n.toLowerCase()}`, x: b.x, z: b.z, y: 1.6 }; }
    for (let i = 0; i < S.open; i++) if (bedState(i) === 'ready') return { t: `Harvest your ${CROPS[S.beds[i].crop].n.toLowerCase()}`, ...bedAt(i), y: 3 };
    for (let i = 0; i < S.open; i++) if (bedState(i) === 'dry') return { t: `Water the ${CROPS[S.beds[i].crop].n.toLowerCase()}`, ...bedAt(i), y: S.beds[i].stage >= 2 ? 3 : 2.3 };
    for (let i = 0; i < S.open; i++) if (bedState(i) === 'empty') return { t: 'Plant a crop on the empty bed', ...bedAt(i), y: 2.3 };
    if (stored() && lorry && api.lorryAlive(lorry) && loaded() < LORRY_CAP && lorryNear(YC, kd + 25)) return { t: `Load your lorry from the warehouse (${stored()})`, ...lorryRear(), y: 2.6 };
    if (loaded()) return { t: `Drive your lorry (${loaded()}) to the produce buyer and sell`, ...(lorry && api.lorryAlive(lorry) ? { x: lorry.x, z: lorry.z, y: 4.6 } : {}) };
    if (S.open < 8 && api.cash() >= BED_PRICE[S.open] + 2000) return { t: `Buy more land (${naira(BED_PRICE[S.open])}): more crops, more money`, ...bedAt(S.open), y: 2.3 };
    let soon = 1e9; S.beds.forEach((b, i) => { if (i < S.open && bedState(i) === 'growing') soon = Math.min(soon, (b.until - now()) / 1000); });
    return { t: soon < 1e9 ? `All done for now. Next job in ${fmtT(soon)}` : 'All done for now' };
  }
  function arrowTick(dt, dFarm) {
    if ((guideT -= dt) <= 0) { guideT = .4; NEXT = built ? nextStep() : null; }
    const A = arrow || (arrow = arrowMake()), on = !!(NEXT && NEXT.x != null && dFarm < 80 && api.walking() && !WORK && (S.got || Math.hypot(api.player().x - SG.x, api.player().z - SG.z) < 90));
    A.visible = on; if (!on) return;
    A.position.set(NEXT.x, 0, NEXT.z); const { g, ring } = A.userData, d = Math.hypot(NEXT.x - api.player().x, NEXT.z - api.player().z); api.pins.setPin(g, api.pins.iconFor(NEXT.t, 'leaf')); g.position.y = Math.min(NEXT.y || 2.4, 2.4) + Math.sin(clock * 2) * .05; api.pins.sizePin(g, d);
    g.material.opacity = Math.min(1, Math.max(0, (d - .8) / 1.4)); ring.material.opacity = .7 + .14 * Math.sin(clock * 2);
  }

  // ---- doing the work: a moment bent over it, bits flying, a bar filling
  // a job is a list of steps: walk there, chop, sow, pour, pick, take, put... The hands are steered on every body (src/farmbody.js),
  // and the plants, the soil and the baskets change as the hands do it. Push the walking stick to stop.
  let WORK = null, WO = null, lastO = null;
  const WORK_TXT = { water: '💧 Watering', plant: '🌱 Planting', harvest: '🧺 Harvesting', grass: '💧 Watering the grass', grain: '🌽 Feeding the hens', pack: '📦 Loading the lorry', load: '📦 Loading the lorry', store: '🏚️ Storing', take: '🧺 Taking it', lift: '🧺 Lifting it', drop: '🧺 Putting it down', milk: '🥛 Milking', eggs: '🥚 Picking eggs', gplant: '🌱 Planting', gwater: '💧 Watering', gspray: '🪲 Spraying', gcut: '🌿 Harvesting', gdig: '⛏️ Digging out', dgive: '🎒 Handing over' };
  const WORK_BAR = { water: 1, plant: 1, harvest: 1, grass: 1, grain: 1, milk: 1, eggs: 1, gplant: 1, gwater: 1, gspray: 1, gcut: 1, gdig: 1 }, sfxT = { chop: 'plant', pour: 'water', pick: 'harvest', sow: 'grain', milk: 'water', put: 'pack', take: 'harvest' };
  const workFrac = () => { const w = WORK; if (!w) return 0; let a = 0, b = 0; w.steps.forEach((q, i) => { const d = q.go ? q.est || .8 : q.d; b += d; if (i < w.i) a += d; else if (i === w.i) a += Math.min(d, w.t); }); return b ? Math.min(1, a / b) : 0; };
  function work(kind, steps, fn, o = {}) { if (WORK || !steps) return; WORK = { kind, steps, fn, i: 0, t: 0, fresh: true, tool: 'none', ...o }; here = null; if (o.view != null) { const y = api.camYaw(), a = o.view + .8, b = o.view - .8, df = q => Math.abs(Math.atan2(Math.sin(q - y), Math.cos(q - y))); WORK.cam = df(a) < df(b) ? a : b; } }
  function stopWork() { const w = WORK; if (!w) return; WORK = null; if (w.back) w.back(); api.walkStop(); if (WO) { lastO = null; scene.remove(WO); WO = null; } if (w.cow && w.cow.mode === 'held') { w.cow.mode = 'idle'; w.cow.t = 2; } if (workSign) workSign.visible = false; plDirty = true; }
  function workTick(dt) { const w = WORK; if (!w) return; const p = api.player();
    if (!api.walking() || api.push() > .35) { stopWork(); return; }
    const q = w.steps[w.i]; if (!q) { const m = w.more && w.more(); if (m) { w.steps.push(...m); return; } const f = w.fn; stopWork(); f && f(); hud(); return; }
    const next = () => { w.i++; w.t = 0; w.fresh = true; };
    if (w.cam != null) api.view(w.cam, dt);
    if (w.fresh) { w.fresh = false; if (q.go) { q.est = Math.hypot(q.go.x - p.x, q.go.z - p.z) / (q.sp || 1.5); api.walkTo(q.go.x, q.go.z, q.sp || 1.5, q.est * 1.8 + 1.5); } else { api.sfx && sfxT[q.a] && api.sfx(sfxT[q.a]); q.A0 = typeof q.A === 'function' ? q.A() : q.A; if (q.a === 'take' && q.end) { q.end(); if (WORK !== w) return; } } }
    w.t += dt;
    if (q.go) { q.on && q.on(Math.min(1, w.t / Math.max(.1, q.est)), dt); const st = api.walkState(); if (st === 'done') next(); else if (st === 'cut') { stopWork(); return; } else if (st === 'late') { if (q.must === false || Math.hypot(q.go.x - p.x, q.go.z - p.z) < 1.2) next(); else { stopWork(); api.toast('Something dey for road. Move small and try again.'); return; } } }
    else { const y = q.yawTo ? (() => { const o = q.yawTo(); return o ? Math.atan2(o.x - p.x, o.z - p.z) : null; })() : q.yaw; if (y != null) api.turn(y, dt); const k = Math.min(1, w.t / q.d); q.on && q.on(k, dt); if (WORK !== w) return; if (k >= 1) { if (q.a !== 'take' && q.end) q.end(); if (WORK === w) next(); } }
    if (WORK !== w) return; const ws = workSign || (workSign = signSprite(1.3, .48)); ws.visible = !!WORK_BAR[w.kind]; if (ws.visible) { drawSign(ws, WORK_TXT[w.kind].split(' ')[0], WORK_TXT[w.kind].split(' ').slice(1).join(' ').toUpperCase(), '#F2B705', workFrac()); ws.position.set(p.x, 2.45, p.z); } }

  // ---- the jobs
  const yawF = yardRot, yawB = yardRot + Math.PI, yawU = Math.atan2(Rx, Rz);
  const nearIn = (i, x, z, rr1) => { const P = PL[i]; return P ? P.p.filter(q => Math.hypot(q.x - x, q.z - z) < rr1) : []; };
  function route(i) { const b = BEDS[i], l = L(api.player().x, api.player().z), d = l.u > b.u ? -1 : 1; return { d, yaw: d > 0 ? yawU : yawU + Math.PI, at: q => W(b.u + q * d, b.v) }; }
  function plantWork(i, k) { const C = CROPS[k]; if (api.cash() < C.seed) { api.toast(`You need ${naira(C.seed)} for ${C.n.toLowerCase()} seeds.`); return; } const Rt = route(i), P = plantsOf(i, k, .05), steps = [{ go: Rt.at(-1.9), sp: 1.9 }]; for (const q of P.p) { q.g = 0; q.hold = true; } plDirty = true;
    [-1.3, 0, 1.3].forEach((u, j) => { const c = Rt.at(u), y = j % 2 ? yawB : yawF, f = { x: Math.sin(y), z: Math.cos(y) }; steps.push({ go: c, sp: 1.5 }, { a: 'chop', d: .8, yaw: y, on: kk => { const q = steps.find(s1 => s1.a === 'chop' && s1.c === c); if (kk > .6 && !q.hit) { q.hit = 1; for (let n = 0; n < 14; n++) kit.bit(new THREE.Vector3(c.x + f.x * .95 + rnd(-.15, .15), .16, c.z + f.z * .95 + rnd(-.15, .15)), new THREE.Vector3(rnd(-1, 1), rnd(1, 2.4), rnd(-1, 1)), rnd(.012, .03), n % 2 ? '#6d4129' : '#8a5a3c', { floor: .05 }); } }, c },
      { a: 'seed', d: .8, yaw: y, on: (kk, dt) => { if (Math.random() < dt * 16) { const h = kit.seedAt; if (h) kit.bit(h.clone(), new THREE.Vector3(rnd(-.15, .15), -.2, rnd(-.15, .15)), .011, '#e8c878', { floor: .1 }); } for (const q of P.p) { const l = Math.abs((q.x - c.x) * Rx + (q.z - c.z) * Rz); if (l < .72 && kk > .35) { q.g = Math.max(q.g, .05 * smooth((kk - .35) / .6)); plDirty = true; } } } }); });
    work('plant', steps, () => { plant(i, k); if (PL[i]) PL[i].g = .05; }, { bed: i, crop: k, tool: 'hoeC', view: Rt.yaw }); }
  function waterWork(i) { const Rt = route(i), s0 = S.beds[i]; if (!s0.crop) return; work('water', [{ go: Rt.at(-2.15), sp: 1.9 }, { go: Rt.at(1.55), sp: .82, pose: 'pour' }, { a: 'canC', d: .25 }], () => { if (beds[i]) { crops.wetAll(beds[i].base, .85); beds[i].w = beds[i].wd = .85; } water(i); }, { bed: i, crop: s0.crop, tool: 'canC', view: Rt.yaw }); }
  function harvestWork(i) { const s0 = S.beds[i], C = CROPS[s0.crop], k = s0.crop; if (S.bask.length >= 10) { api.toast('Plenty baskets dey ground already. Carry them to the lorry or the warehouse first.', 2.6); return; } const Rt = route(i), P = PL[i], root = k === 'cassava' || k === 'yam', steps = [{ go: Rt.at(-1.9), sp: 1.9 }]; if (!P) return;
    WO = kit.container(k, 0); scene.add(WO); [-1.3, 0, 1.3].forEach((u, j) => { const c = Rt.at(u), mine = P.p.filter(q => { const l = ((q.x - c.x) * Rx + (q.z - c.z) * Rz); return Math.abs(l) < .72; }), y = j % 2 ? yawB : yawF; steps.push({ go: c, sp: 1.4 }, { a: root ? 'pull' : 'pick', d: 1.7, yaw: y, on: (kk, dt) => { mine.forEach((q, n) => { const t0 = .12 + n / mine.length * .72, a = smooth((kk - t0) / .14); if (a <= 0) return; q.hold = true; if (root) { q.lift = a * .4; if (a >= 1 && q.on) { q.on = false; for (let z = 0; z < 5; z++) kit.bit(new THREE.Vector3(q.x, .25, q.z), new THREE.Vector3(rnd(-.8, .8), rnd(.8, 2), rnd(-.8, .8)), rnd(.012, .028), '#7a4a30', { floor: .05 }); } } else q.pk = a; plDirty = true; });
        const n = C.yield * (j + kk) / 3; if (WO) kit.set(WO, k, n < C.yield * .22 ? 0 : n < C.yield * .7 ? 1 : C.yield); } }); });
    steps.push({ a: 'take', d: .85, A: () => (WO ? WO.position.clone() : new THREE.Vector3(api.player().x, .8, api.player().z)), end: () => { if (bedState(i) !== 'ready') return stopWork(); const g = harvest(i); if (WO) { scene.remove(WO); WO = null; } setHold(g.k, g.n); } });
    work('harvest', steps, () => api.toast(`${C.em} You harvested ${C.yield} ${C.n.toLowerCase()}! Carry the basket to your lorry, or store it in the warehouse.`, 3), { bed: i, crop: k, tool: 'hip', view: Rt.yaw }); }
  function milkSpot(a, p) { const f = { x: Math.sin(a.h), z: Math.cos(a.h) }, rt = { x: -f.z, z: f.x }, g = (p.x - a.x) * rt.x + (p.z - a.z) * rt.z > 0 ? 1 : -1; return { x: a.x + rt.x * g * .82 - f.x * .3, z: a.z + rt.z * g * .82 - f.z * .3, yaw: Math.atan2(-rt.x * g, -rt.z * g), pail: new THREE.Vector3(a.x + rt.x * g * .2 - f.x * .3, .01, a.z + rt.z * g * .2 - f.z * .3) }; }
  function milkWork(a) { a.mode = 'held'; const m = milkSpot(a, api.player()); work('milk', [{ go: { x: m.x, z: m.z }, sp: 1.4, must: false }, { a: 'milk', d: 5.5, yaw: m.yaw, on: () => { } }, { a: 'take', d: .9, yaw: m.yaw, A: () => m.pail.clone(), end: () => { const n = a.s.mk; a.s.mk = 0; setHold('milk', n); } }], () => { a.mode = 'idle'; a.t = 3; api.toast('🥛 Fresh milk! Carry it to your lorry or the warehouse.', 2.6); }, { cow: a, view: m.yaw }); }
  function eggWork() { const l = L(api.player().x, api.player().z), n = S.nest, y = Math.atan2(Rx, Rz), st = []; if (l.v > COOP.v + 1.5) st.push({ go: W(COOP.u, COOP.v + 2.3), sp: 1.8, must: false }); if (l.v > COOP.v + 1.5 || Math.abs(l.u - COOP.u) > 1.9) st.push({ go: W(COOP.u, COOP.v + .9), sp: 1.5, must: false });
    WO = kit.container('egg', 0); scene.add(WO); const n0 = n; work('eggs', [...st, { go: W(NEST.u - .72, NEST.v), sp: 1.2, must: false }, { a: 'eggs', d: .7 + n * .42, yaw: y, on: kk => { const g = Math.min(n0, Math.floor(kk * (n0 + .6))); if (WO) kit.set(WO, 'egg', g); if (S.nest !== n0 - g) { S.nest = n0 - g; nestShow(); } } }, { a: 'take', d: .5, A: () => WO ? WO.position.clone() : null, end: () => { S.nest = 0; nestShow(); if (WO) { scene.remove(WO); WO = null; } setHold('egg', n0); } }], () => api.toast(`🥚 ${n0} fresh egg${n0 === 1 ? '' : 's'}! Carry the tray to your lorry or the warehouse.`, 2.6), { tool: 'none', back: () => { if (!S.hold) { S.nest = n0; nestShow(); } } }); }
  function grainWork() { if ((S.store.maize || 0) < 1 && api.cash() < GRAIN_COST) { api.toast(`A bowl of grain costs ${naira(GRAIN_COST)}.`); return; } const w = W(RUN.u, RUN.v), p = api.player(); work('grain', [{ a: 'sow', d: 2.1, yaw: Math.atan2(w.x - p.x, w.z - p.z), on: (kk, dt) => { const c = (kk * 3) % 1; if (kit.sowAt && c > .45 && c < .75) for (let n = 0; n < 3; n++) { const d = Math.hypot(w.x - p.x, w.z - p.z); kit.bit(kit.sowAt.clone(), new THREE.Vector3((w.x - p.x) / d * rnd(1.2, 2.6) + rnd(-.5, .5), rnd(.6, 1.6), (w.z - p.z) / d * rnd(1.2, 2.6) + rnd(-.5, .5)), .011, '#ecc24e', { floor: .02 }); } } }], () => throwGrain(false)); }
  function grassWork(ti) { const w = W(TILES[ti].u, TILES[ti].v), p = api.player(), d = Math.hypot(w.x - p.x, w.z - p.z) || 1, y = Math.atan2(w.x - p.x, w.z - p.z); work('grass', [...(d > 1.25 ? [{ go: { x: w.x - (w.x - p.x) / d * .95, z: w.z - (w.z - p.z) / d * .95 }, sp: 1.5, must: false }] : []), { a: 'pour', d: 2.4, yaw: y }], () => waterTurf(ti), { tile: ti, tool: 'canC' }); }

  // ---- how the body stands for each of them. Numbers in the body's own frame: f ahead, r to the right, u up (metres, for a person of 1.75 m)
  const pose0 = () => ({ v: {}, w: 0, tool: 'none' }), HP = pose0();
  const wav = (t, n, a = 1) => Math.sin(t * n) * a;
  function target(name, t, crop) {
    if (name === 'canC') return { tool: 'can', v: { h: 0, lean: .03, tw: 0, cf: .06, cr: .3, cu: .4, cp: 0, cy: 0, lw: 0 } };
    if (name === 'pour') { const a = wav(t, 4.4); return { tool: 'can', pour: true, v: { h: .05, lean: .24, tw: -a * .42, cf: .36, cr: .05 - a * .1, cu: .66, cp: .62, cy: -a * .75, lw: 1 } }; }
    if (name === 'spray') { const a = wav(t, 3.1); return { tool: 'can', v: { h: .02, lean: .1, tw: -a * .4, cf: .4, cr: .04 - a * .08, cu: .92, cp: .12, cy: -a * .7, lw: 1 } }; }
    if (name === 'hoeC') return { tool: 'hoe', v: { h: 0, lean: 0, tw: 0, bf: .24, br: .1, bu: .82, ph: .25 } };
    if (name === 'chop') { const k = t / .8, up = smooth(k / .42), dn = smooth((k - .42) / .2), bk = smooth((k - .75) / .25); return { tool: 'hoe', fast: 30, v: { h: .02 + .13 * dn - .08 * bk, lean: -.06 * up + .62 * dn - .2 * bk, tw: 0, bf: .24 + .06 * dn, br: .06, bu: .86 + .2 * up - .3 * dn, ph: .7 - .85 * up + 2.35 * dn - .35 * bk } }; }
    if (name === 'give') { const k = smooth(t / .45) * (1 - smooth((t - 1.35) / .35)); return { tool: 'give', fast: 22, v: { h: 0, lean: .08 * k, tw: .06 * k, rf: .22 + .32 * k, rr: .15 - .1 * k, ru: .84 + .27 * k, rw: k } }; }
    if (name === 'seed') return { tool: 'seed', v: { h: .36, lean: .78, tw: 0, rf: .62 + wav(t, 9, .05), rr: .06 + wav(t, 7, .1), ru: .27 + wav(t, 11, .025) } };
    if (name === 'hip') return { tool: 'hip', v: { h: 0, lean: 0, tw: 0, rf: .1, rr: .28, ru: .78, rw: 0 } };
    if (name === 'pick' || name === 'pull') { const c = (t * 2.1) % 1, go = c < .5 ? smooth(c / .5) : 1 - smooth((c - .5) / .4), hi = { maize: 1.05, gold: .98, tomato: .62, pepper: .5 }[crop] ?? .3, lo = name === 'pull'; return { tool: 'hip', fast: 22, v: { h: lo ? .22 + .08 * go : hi < .8 ? .12 : 0, lean: lo ? .55 + .2 * go : hi < .8 ? .4 : .1, tw: -.12 * go, rf: .24 + .44 * go, rr: .02 + .2 * go * Math.sin(Math.floor(t * 2.1) * 2.3) + .05, ru: (lo ? .62 : .82) + (hi - (lo ? .62 : .82)) * go, rw: 1, gr: go } }; }
    if (name === 'milk') { const a = wav(t, 8.4); return { tool: 'milk', fast: 26, v: { h: .47, lean: .3, tw: 0, rf: .56, rr: .07, ru: .56 + a * .035, lf: .56, lr: -.07, lu: .56 - a * .035 } }; }
    if (name === 'eggs') { const c = (t * 2.3) % 1, go = c < .5 ? smooth(c / .5) : 1 - smooth((c - .5) / .5); return { tool: 'tray', v: { h: .3, lean: .5, tw: 0, of: .3, or: -.26, ou: .74, rf: .34 + .36 * go, rr: .02 + .16 * go * Math.sin(Math.floor(t * 2.3) * 2) , ru: .84 - .29 * go, rw: 1 } }; }
    if (name === 'sow') { const c = (t / .7) % 1, fl = c < .4 ? 0 : smooth((c - .4) / .2) * (1 - smooth((c - .75) / .25)); return { tool: 'bowl', fast: 24, v: { h: 0, lean: .1 + .08 * fl, tw: .1 - .3 * fl, of: .3, or: -.13, ou: .9, rf: .3 + .36 * fl, rr: -.04 + .3 * fl, ru: 1.0 + .16 * fl } }; }
    return { tool: 'none', v: { h: 0, lean: 0, tw: 0 } }; }
  const holdKind = k => k === 'milk' ? 'churn' : k === 'egg' ? 'tray' : 'head';
  const holdT = k => ({ tool: 'hold', kind: holdKind(k), v: { h: 0, lean: 0, tw: 0, q: 1 } });
  function moveT(q, t, k) { const p = Math.min(1, t / q.d), take = q.a === 'take', A = q.A0, low = A ? Math.max(0, Math.min(1, 1 - A.y / .95)) : 0, x = take ? smooth((p - .22) / .68) : 1 - smooth((p - .08) / .68), b = take ? 1 - smooth((p - .3) / .5) : smooth((p - .05) / .55) * (1 - smooth((p - .82) / .18) * .6); return { tool: 'hold', kind: holdKind(k), A, over: !!q.yawTo, fast: 20, v: { h: .34 * low * b, lean: (.14 + .66 * low) * b, tw: 0, q: x } }; }
  // steer the body b: {obj,D,rest,yaw,y}, its running numbers P, the pose T, what it holds (o) and its tools
  const Xa = new THREE.Vector3(), Ma = new THREE.Matrix4();
  function applyPose(b, P, T, dt, o, tools) { const v = P.v, rate = 1 - Math.exp(-(T.fast || 11) * dt); for (const k in T.v) v[k] = v[k] == null || (P.tool !== T.tool && T.tool !== 'none' && !'h lean tw'.includes(k)) ? T.v[k] : v[k] + (T.v[k] - v[k]) * rate; if (T.tool !== 'none') { if (P.tool !== T.tool && P.w > .5 && T.tool !== 'hold') P.w = .45; P.tool = T.tool; P.kind = T.kind; P.A = T.A; P.over = T.over; }
    P.w += ((T.tool === 'none' ? 0 : 1) - P.w) * (1 - Math.exp(-9 * dt)); if (P.w < .03 && T.tool === 'none' && Math.abs(v.h || 0) + Math.abs(v.lean || 0) < .01) { P.tool = 'none'; return; }
    const B = body, s0 = B.on(b), k = s0.k, F = s0.F, Rr = s0.R, U = B.UP, at = (f, r1, u) => B.add(s0.P, F, f * k, Rr, r1 * k, U, u * k), w = P.w, A = (x, ...q) => B.add(x, ...q), v0 = new THREE.Vector3(); B.bend(v.h || 0, v.lean || 0, v.tw || 0); const tl = P.tool;
    if (tl === 'can' && tools.can) { const c = tools.can; c.visible = w > .35; c.position.copy(at(v.cf, v.cr, v.cu)); c.rotation.set(v.cp, b.yaw + v.cy, 0, 'YXZ'); c.updateMatrixWorld(true); const g = c.localToWorld(new THREE.Vector3(0, .33, 0)), g2 = c.localToWorld(new THREE.Vector3(0, .13, -.2)); B.hand('Right', g, A(v0, U, -.8, F, .35, Rr, -.2), A(v0, Rr, -1), w); B.curl('Right', 1.35 * w); if (v.lw > .05) { B.hand('Left', g2, A(v0, F, .7, Rr, .7), A(v0, U, .5, F, .6, Rr, -.4), w * v.lw); B.curl('Left', 1.1 * w); } }
    else if (tl === 'hoe' && tools.hoe) { const c = tools.hoe, bu = at(v.bf, v.br, v.bu), d = A(v0, U, Math.cos(v.ph), F, Math.sin(v.ph)).normalize(), X = Rr.clone().negate(), Z = X.clone().cross(d); c.visible = w > .35; c.position.copy(bu); c.quaternion.setFromRotationMatrix(Ma.makeBasis(X, d, Z)); c.scale.setScalar(k); B.hand('Right', A(bu, d, .56 * k), A(v0, Rr, -.85, d, .3), Z, w); B.curl('Right', 1.4 * w); B.hand('Left', A(bu, d, .14 * k), A(v0, Rr, .85, d, .25), Z, w); B.curl('Left', 1.4 * w); }
    else if (tl === 'seed') { const c = tools.pouch; if (c) { c.visible = w > .35; c.position.copy(at(.34, -.2, .62)); B.hand('Left', A(c.position, Rr, -.05, U, -.05), A(v0, F, 1, Rr, .4), A(v0, U, .8, Rr, .5), w); B.curl('Left', .7); } B.hand('Right', at(v.rf, v.rr, v.ru), A(v0, F, .6, U, -.8), A(v0, U, -.4, F, -.6), w); B.curl('Right', .85, .7); if (b.me) kit.seedAt = B.palm('Right'); }
    else if (tl === 'hip') { if (o) { o.position.copy(at(.1, -.3, .84 - (v.h || 0) * .9)); o.rotation.set(.1, b.yaw, .16, 'YXZ'); B.hand('Left', A(o.position, Rr, -.2, F, .16, U, .1), A(v0, F, .75, Rr, .6, U, -.2), A(v0, Rr, .8, F, -.4), w); B.curl('Left', .6 * w); } const g = v.rw || 0; if (g > .03) { B.hand('Right', at(v.rf, v.rr, v.ru), A(v0, F, 1, U, -.15 + .3 * (v.gr || 0)), A(v0, Rr, -.8, U, -.35), w * g); B.curl('Right', .35 + .9 * (1 - (v.gr || 0)), .8); } }
    else if (tl === 'give') { const g = v.rw || 0; if (g > .02) { B.hand('Right', at(v.rf, v.rr, v.ru), A(v0, F, 1, Rr, -.1), A(v0, U, 1, Rr, -.2), w * g); B.curl('Right', .45 * g, .4); } if (b.me) kit.giveAt = B.palm('Right'); }
    else if (tl === 'milk') { B.hand('Right', at(v.rf, v.rr, v.ru), A(v0, F, .7, U, .5), A(v0, Rr, -1), w); B.hand('Left', at(v.lf, v.lr, v.lu), A(v0, F, .7, U, .5), A(v0, Rr, 1), w); B.curl('Right', 1.0 + wav(clock, 8.4, .35)); B.curl('Left', 1.0 - wav(clock, 8.4, .35)); }
    else if (tl === 'tray' || tl === 'bowl') { const c = tl === 'bowl' ? tools.bowl : o; if (c) { c.visible = w > .3; c.position.copy(at(v.of, v.or, v.ou)); c.rotation.set(0, b.yaw, 0); B.hand('Left', A(c.position, Rr, -.1, U, -.02), A(v0, F, .8, Rr, .5), A(v0, U, 1), w); B.curl('Left', .3); } B.hand('Right', at(v.rf, v.rr, v.ru), A(v0, F, .8, U, -.4), A(v0, U, -.8, Rr, -.3), w); B.curl('Right', .8, .6); if (b.me) kit.sowAt = B.palm('Right'); }
    else if (tl === 'hold' && o) { const q = v.q, kd2 = P.kind, H = kd2 === 'head' ? A(B.crown(), U, .005) : kd2 === 'churn' ? at(.31, 0, .74) : at(.36, 0, 1.0), pos = q > .995 || !P.A ? H : A(P.A.clone().lerp(H, q), F, .1 * Math.sin(q * Math.PI), U, P.over ? .75 * Math.sin(q * Math.PI) : 0); o.position.copy(pos); o.rotation.set(0, b.yaw, 0); const e = kd2 === 'head' ? .27 : kd2 === 'churn' ? .15 : .19, hh = kd2 === 'head' ? .2 : kd2 === 'churn' ? .24 : .0, on = kd2 === 'head' ? smooth((q - .7) / .3) : 0;
      const nR = A(v0, Rr, -1, U, kd2 === 'tray' ? 1.2 : 0), nL = A(v0, Rr, 1, U, kd2 === 'tray' ? 1.2 : 0), f1 = A(v0, F, 1 - on, U, on * .9 + .1); B.hand('Right', A(pos, Rr, e, U, hh, F, .06 * on), f1, nR, w, A(v0, Rr, 1, U, -.6 + .3 * on, F, .15)); B.curl('Right', .55); if (on < .98) { B.hand('Left', A(pos, Rr, -e, U, hh), f1, nL, w * (1 - on), A(v0, Rr, -1, U, -.6, F, .1)); B.curl('Left', .55 * (1 - on)); } } }
  let pourA = 0; function pourBits(can, dt, bed) { if (!can.visible || can.rotation.x < .4) return; pourA += dt * (api.low ? 45 : 105); const T0 = new THREE.Vector3(0, .345, .4), d = new THREE.Vector3(0, .25, 1).applyQuaternion(can.quaternion); while (pourA > 1) { pourA--; const p = can.localToWorld(T0.clone().add(new THREE.Vector3(rnd(-.04, .04), rnd(-.02, .02), 0)));
      kit.bit(p, new THREE.Vector3(d.x * 1.7 + rnd(-.32, .32), d.y * 1.7 + rnd(-.1, .25), d.z * 1.7 + rnd(-.32, .32)), rnd(.0055, .0095), '#cfe6f2', { stretch: .75, floor: .08, land: q => { if (Math.random() < .25) kit.bit(new THREE.Vector3(q.x, .1, q.z), new THREE.Vector3(rnd(-.6, .6), rnd(.4, .9), rnd(-.6, .6)), .005, '#dceef6', { floor: .05 }); if (bed == null || !beds[bed]) return; const l = L(q.x, q.z); crops.wetAt(beds[bed].base, l.u - BEDS[bed].u, l.v - BEDS[bed].v, .34, .3); beds[bed].wd = -1; for (const z of nearIn(bed, q.x, q.z, .45)) { z.hold = true; z.th *= .55; plDirty = true; } } }); } }
  let mkA = 0; function milkBits(b, cow, pail, dt, k) { if (!cow) return; const m = milkSpot(cow, b), a = Math.sin(clock * 8.4); pail.visible = true; pail.position.copy(m.pail); pail.rotation.y = b.yaw; if (pail === kit.get('pail') || pail.userData.milk) { const mm = pail.userData.milk; mm.visible = k > .02; mm.position.y = .02 + k * .17; mm.scale.setScalar(.1 + k * .024); } mkA += dt * 26; while (mkA > 1) { mkA--; if (Math.abs(a) < .35) continue; const p = body.palm(a > 0 ? 'Right' : 'Left'); p.y -= .05; kit.bit(p, new THREE.Vector3((m.pail.x - p.x) * 5, -1.6, (m.pail.z - p.z) * 5), .0045, '#fffdf4', { stretch: 1.2, floor: .06 + k * .16 }); } }
  // every frame, after the walk has been played: the farmer's (and the workers') hands
  function pose(dt) { api.hands(!!(WORK || S.hold)); kit.hideAll('me'); const w = WORK, q = w && w.steps[w.i], tools = { can: kit.get('can'), hoe: kit.get('hoe'), pouch: kit.get('pouch'), bowl: kit.get('bowl') }, hk = S.hold && S.hold.k; let T = q && (q.a === 'take' || q.a === 'put') && hk ? moveT(q, w.t, hk) : q && q.a && q.a !== 'take' && q.a !== 'put' ? target(q.a, w.t, w.crop) : q && q.go ? target(q.pose || w.tool, w.t, w.crop) : target('none', 0);
    if (hk && T.tool === 'none') T = holdT(hk); if (T.tool !== 'none' || HP.w > .02 || Math.abs(HP.v.lean || 0) > .01) { const b = api.walking() && api.body(); if (b) { b.me = true; applyPose(b, HP, T, dt, hk ? holdO : WO, tools); if (T.pour) pourBits(tools.can, dt, w && w.bed); if (q && q.a === 'milk') milkBits(b, w.cow, kit.get('pail'), dt, Math.min(1, w.t / q.d)); } }
    if (q && q.a === 'take' && w.kind === 'milk') { const pl = kit.get('pail'); pl.visible = false; }
    handPose(dt); sulePose(dt); }
  // little bits: water drops, soil, leaves, grain, confetti (a pool of sprites, all one white dot tinted)
  let DOT = null; const PM = {}, BITS = [];
  const pm = col => PM[col] || (PM[col] = new THREE.SpriteMaterial({ map: DOT || (DOT = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 1, 16, 16, 15);
    gr.addColorStop(0, '#fff'); gr.addColorStop(.55, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })()), color: new THREE.Color(col), transparent: true, depthWrite: false, fog: false }));
  function bit(x, y, z, vx, vy, vz, col, life, size, grav = 9) { let p = BITS.find(q => !q.on); if (!p) { if (BITS.length >= 90) return; const s = new THREE.Sprite(pm(col)); s.layers.set(1); s.renderOrder = 2; scene.add(s); p = { s }; BITS.push(p); }
    p.s.material = pm(col); Object.assign(p, { on: true, x, y, z, vx, vy, vz, t: 0, life, size, grav }); p.s.visible = true; p.s.scale.setScalar(size); p.s.position.set(x, y, z); }
  function bitsTick(dt) { for (const p of BITS) { if (!p.on) continue; p.t += dt; if (p.t >= p.life) { p.on = false; p.s.visible = false; continue; }
    p.vy -= p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .04) { p.y = .04; p.vy = 0; p.vx *= .4; p.vz *= .4; }
    const k = p.t / p.life; p.s.scale.setScalar(p.size * (1 - k * k)); p.s.position.set(p.x, p.y, p.z); } }
  const rnd = (a, b) => a + Math.random() * (b - a);
  function burstAt(kind, x, z, y = .4) { const cols = kind === 'buy' ? ['#F2B705', '#7bc043', '#3aa0ff', '#ff5a36', '#ffffff'] : kind === 'water' ? ['#6ec3ff', '#d8f0ff'] : kind === 'plant' ? ['#6b4a2e', '#8a6440', '#7bc043'] : ['#4caf3a', '#f2c94c', '#ff8a1f'];
    for (let i = 0; i < 18; i++) { const a = Math.random() * Math.PI * 2, s = rnd(.8, 2.2); bit(x, y, z, Math.cos(a) * s, rnd(2.4, 4.4), Math.sin(a) * s, cols[i % cols.length], 1.2, rnd(.15, .26), 6); } }
  function pop(x, y, z, em, txt, col = GCOL.plant) { let sp = pops.find(s => !s.visible); if (!sp) { if (pops.length >= 4) sp = pops[0]; else { sp = signSprite(1.3, .48); pops.push(sp); } }
    drawSign(sp, em, txt, col); sp.visible = true; sp.material.opacity = 1; sp.userData.pt = 0; sp.userData.y0 = y; sp.position.set(x, y, z); }
  function popsTick(dt) { for (const sp of pops) { if (!sp.visible) continue; const u = sp.userData; u.pt += dt; sp.position.y = u.y0 + u.pt * .7; sp.material.opacity = 1 - Math.max(0, (u.pt - 1.1) / .6); if (u.pt > 1.7) sp.visible = false; } }
  const nearYard = () => { const p = api.player(); return Math.hypot(p.x - YC.x, p.z - YC.z) < 80; };
  // a new bed of land comes up out of the ground; a new animal walks in
  let rise = null;
  function riseTick(dt) { if (!rise) return; rise.t += dt; const b = beds[rise.i], k = Math.min(1, rise.t / 1.3); if (b && b.base) b.base.scale.y = .35 + .65 * (1 - Math.pow(1 - k, 3)); if (k < 1 && Math.random() < .5) { const w = bedAt(rise.i); bit(w.x + rnd(-1.6, 1.6), .1, w.z + rnd(-1, 1), rnd(-.5, .5), rnd(1, 2), rnd(-.5, .5), '#8a6440', .7, rnd(.16, .26)); } if (k >= 1) rise = null; }
  function arrive(kind) { const L0 = kind === 'cow' ? cows : hens, a = L0[L0.length - 1]; if (!a) return; const from = kind === 'cow' ? W(PEN.u, PEN.v + 6.5) : W(COOP.u, COOP.v + 3.2), to = kind === 'cow' ? W(PEN.u, PEN.v - .3) : W(RUN.u, RUN.v);
    Object.assign(a, { x: from.x, z: from.z, tx: to.x, tz: to.z, h: Math.atan2(to.x - from.x, to.z - from.z), mode: 'walk', t: 18 }); a.root.position.set(a.x, 0, a.z);
    if (nearYard()) { burstAt('buy', from.x, from.z, .6); pop(from.x, kind === 'cow' ? 2.4 : 1.4, from.z, kind === 'cow' ? '🐄' : '🐔', kind === 'cow' ? '+1 COW' : '+1 HEN', GCOL.buy); } }

  // ---- buyers: orders from the market on your phone, and people who come to your gate to buy
  const BUYERS = ['Mama Nkechi (Mile 12 market)', 'Alhaji Garba (Oyingbo market)', 'Iya Bisi (buka, Idi-Oro)', 'Chef Tunde (Eko hotel kitchen)', 'Madam Joy (supermarket, Ikeja)', 'Aunty Funke (caterer)', 'Mallam Sani (Mushin market)'];
  const GATE_FOLK = [['Mama Ronke', 'mama'], ['Baba Ade', 'baba'], ['Iya Kemi', 'mama'], ['Oga Chidi', 'baba']];
  S.orders = S.orders || []; S.pay = S.pay || []; S.ordT = S.ordT || 0;
  let cust = null, custT = 75;
  const canMake = () => { const ks = Object.keys(CROPS).filter(k => S.beds.some(b => b.crop === k) || (S.store[k] || 0) > 0); if (S.cows.length) ks.push('milk'); if (S.hens.length) ks.push('egg'); return ks.length ? ks : ['tomato', 'maize', 'egg']; };
  function newOrder() { const ks = canMake(), k = ks[Math.floor(Math.random() * ks.length)], n = k === 'egg' ? 6 + Math.floor(Math.random() * 10) : 3 + Math.floor(Math.random() * 7), who = BUYERS[Math.floor(Math.random() * BUYERS.length)];
    const o = { id: now(), who, k, n, pay: Math.round(price(k) * n * 1.3 / 50) * 50, until: now() + api.dayMs() * 1.5 }; S.orders.push(o); save();
    api.sms(who.split(' (')[0], `Good day farmer! I need ${n} ${GOODS[k].n.toLowerCase()} ${GOODS[k].em}. I go pay ${naira(o.pay)}, better than market price. Send am from your Oya Farm app when you get am.`); }
  function sendOrder(o) { if ((S.store[o.k] || 0) < o.n) { api.toast(`You need ${o.n} ${GOODS[o.k].n.toLowerCase()} in your store. You have ${S.store[o.k] || 0}.`, 2.6); return; }
    S.store[o.k] -= o.n; if (!S.store[o.k]) delete S.store[o.k]; S.orders = S.orders.filter(q => q !== o); S.pay.push({ at: now() + 40000, v: o.pay, who: o.who }); save(); flush();
    api.toast(`🛵 A dispatch rider is taking ${o.n} ${GOODS[o.k].n.toLowerCase()} to ${o.who.split(' (')[0]}. The money comes when it lands.`, 3.2); }
  function ordersTick() { if (!S.got) return; const t = now();
    for (const q of S.pay.slice()) if (t >= q.at) { S.pay = S.pay.filter(x => x !== q); api.addCash(q.v); S.earned += q.v; save(); if (api.ev) api.ev('farm_sell'); api.sms(q.who.split(' (')[0], `I don receive am, fine fine goods! I don send ${naira(q.v)}. Thank you, I go order again.`); api.toast(`💰 ${q.who.split(' (')[0]} paid ${naira(q.v)} for your order.`, 2.8); }
    for (const q of S.orders.slice()) if (t > q.until) { S.orders = S.orders.filter(x => x !== q); save(); api.sms(q.who.split(' (')[0], 'I don buy from another farmer. Next time o!'); }
    if (!S.ordT) { S.ordT = t - 5 * 60000; save(); }   // the first order comes a minute after you start
    if (S.orders.length < 3 && t - S.ordT > 6 * 60000) { S.ordT = t; if (Math.random() < .8) newOrder(); save(); } }
  function custTick(dt, dFarm) { if (!S.got || !built) return;
    if (cust) { cust.t -= dt; if (cust.t <= 0 || dFarm > 130) custGo(); return; }
    if (dFarm > 70 || (custT -= dt) > 0) return; custT = 160 + Math.random() * 160;
    const have = Object.keys(S.store).filter(k => S.store[k] >= 2); if (!have.length) { custT = 40; return; }
    const k = have[Math.floor(Math.random() * have.length)], n = Math.min(S.store[k], k === 'egg' ? 4 + Math.floor(Math.random() * 8) : 2 + Math.floor(Math.random() * 5)), [who, cast] = GATE_FOLK[Math.floor(Math.random() * GATE_FOLK.length)], p = W(2.6, GATE_V + 1.7);
    cust = { k, n, who, pay: Math.round(price(k) * n * 1.15 / 10) * 10, t: 150, x: p.x, z: p.z, sp: api.spot(cast, p.x, p.z, yardRot + Math.PI, ['talk', 'idle_1', 'idle_2']) };
    notify(`🛒 ${who} don come your gate to buy ${n} ${GOODS[k].n.toLowerCase()} ${GOODS[k].em}.`); }
  function custGo() { if (!cust) return; if (cust.sp) api.unspot(cust.sp); cust = null; }
  function custSell() { const c = cust; if (!c) return; if ((S.store[c.k] || 0) < c.n) { api.toast(`${c.who}: "You no get ${c.n} ${GOODS[c.k].n.toLowerCase()}? I go wait small."`, 2.6); return; }
    S.store[c.k] -= c.n; if (!S.store[c.k]) delete S.store[c.k]; save(); api.addCash(c.pay); S.earned += c.pay; if (api.ev) api.ev('farm_sell');
    pop(c.x, 2.3, c.z, '💰', '+' + naira(c.pay), GCOL.buy); burstAt('buy', c.x, c.z, 1.2); api.toast(`${c.who} bought ${c.n} ${GOODS[c.k].n.toLowerCase()} for ${naira(c.pay)}. "Thank you, I go come back!"`, 3); custGo(); }
  const HOWTO = [
    ['🌱 Plant', 'Stand by an empty bed (🌱 sign), press E, pick a seed. You dig and sow the rows.'],
    ['💧 Water', 'Blue 💧 sign: press E. Water again half way. Thirsty plants hang their leaves. Rain waters for you.'],
    ['🧺 Harvest', 'Orange 🧺 sign: press E. You pick into a basket, then carry it on your head.'],
    ['🚚 Load the lorry', 'Carry the basket to the back of your lorry and press E. It rides on the lorry where you put it.'],
    ['🏚️ Warehouse', 'Or walk into the warehouse and press E: it goes on the shelf. Take things out again there, or let your farmer load the whole lorry.'],
    ['🐄 Cow', 'She eats the grass in the pen: water the bare patches (💧). When 🥛 shows, stand by her and press E to milk her.'],
    ['🐔 Hens', 'They eat grain: press E at the coop to throw some. They lay in the nest boxes: press E there to pick the eggs.'],
    ['💰 Sell', 'Drive the loaded lorry to the produce buyer (GPS), press E. Or call Baba Sule, or send buyers their orders from this app.'],
    ['✋ Stop', 'Move your farmer at any time to stop a job.'],
    ['👉 Lost?', 'Follow the yellow marker: it always stands over your next job.']];

  // ---------------------------------------------------------------- the panels
  function seedMenu(i) { api.openMenu('PLANT A CROP', 'Seeds from the farm office. Water after planting and once more half way.', () => Object.entries(CROPS).map(([k, C]) => ({
    card: 1, name: `${C.em} ${C.n}`, sub: `Ready in ~${fmtT(C.stage * 2)} · ${C.yield} ${C.unit}${/ch$/.test(C.unit) ? 'es' : 's'} · today ${naira(price(k))} each`, btn: naira(C.seed), act: () => { api.closeMenu(); plantWork(i, k); } }))); }
  function storeRows() {
    const rows = [];
    for (const [k, n] of Object.entries(S.store)) if (n > 0) { const L1 = L(api.player().x, api.player().z), inn = inStore(L1) && api.walking(); rows.push({ name: `${GOODS[k].em} ${GOODS[k].n}: ${n}`, sub: `Market price today ${naira(price(k))} each · ${naira(price(k) * n)}`, btn: inn ? 'TAKE' : '·', off: !inn || !!S.hold || !!WORK, act: () => { api.closeMenu(); takeFrom(k); } }); }
    if (!rows.length) rows.push({ name: 'Your store is empty', sub: 'Harvest crops, milk the cow, collect eggs.', btn: '·', off: true, act: () => { } });
    const v = valueOf(S.store);
    rows.push({ name: '📦 Load your lorry', sub: lorryHome() ? `Your farmer carries it out basket by basket. Lorry: ${loaded()}/${LORRY_CAP}` : 'Park your lorry near the warehouse first', btn: 'LOAD', off: !stored() || loaded() >= LORRY_CAP || !lorryHome() || !nearYard(), act: () => { api.closeMenu(); packLorry(); } });
    rows.push({ name: `🚚 Send it with ${DRIVER}'s pickup`, sub: S.trip ? `He is on a trip now (${S.trip.phase})` : `Up to ${TRUCK_CAP} items to ${MARKET && MARKET.name || 'the market'}. He keeps 15% (about ${naira(Math.round(Math.min(v * .5, Math.max(300, v * DRIVER_CUT)) / 10) * 10)})`, btn: 'CALL HIM', off: !!S.trip || !stored(), act: () => { api.closeMenu(); callTruck(); } });
    rows.push({ name: '🧺 Carry it to market yourself', sub: `Up to ${CARRY_CAP} items, full price at the produce buyer`, btn: 'CARRY', off: !!S.carry || !stored(), act: () => { api.closeMenu(); takeCarry(); } });
    rows.push({ name: '🤝 Sell to the middleman here', sub: `Quick money, only 60%: ${naira(Math.round(v * GATE_RATE))}`, btn: 'SELL', off: !stored(), act: () => { sellGate(); } });
    const up = STORE_UP.find(([c]) => c > S.cap); if (up) rows.push({ name: '🏚️ Make the store bigger', sub: `Holds ${up[0]} instead of ${S.cap}`, btn: naira(up[1]), act: () => bigger() });
    return rows;
  }
  function storeMenu() { api.openMenu(`YOUR WAREHOUSE · ${stored()}/${S.cap}`, 'Everything you harvest, milk and collect', storeRows); }
  const grassLeft = () => S.turf.reduce((n, t, i) => n + (turfAmt(i) > .45 ? 1 : 0), 0);
  function penMenu() { api.openMenu('COW PEN', `${S.cows.length} cow${S.cows.length === 1 ? '' : 's'} · grass ${grassLeft()}/12`, () => [
    { name: '💧 Water all the grass', sub: 'Walk round the pen and water each bare patch (E). Rain waters it for you.', btn: '·', off: true, act: () => { } },
    ...S.cows.map((c, i) => ({ name: `🐄 Cow ${i + 1}`, sub: c.mk ? `Full of milk: ${c.mk} churn${c.mk === 1 ? '' : 's'}. Go near her and press E` : c.hu >= THIN ? `STARVING! Dies in ${fmtT(DEAD - c.hu)}` : c.hu >= HUNGRY ? 'Hungry, looking for grass' : 'Fed and happy', warn: c.hu >= HUNGRY, btn: '·', off: true, act: () => { } })),
    { name: '🐄 Buy another cow', sub: S.cows.length >= MAX_COWS ? 'The pen is full' : 'More milk (more grass eaten too)', btn: naira(COW_PRICE), off: S.cows.length >= MAX_COWS, act: () => buyCow() }]); }
  function coopMenu() { api.openMenu('CHICKEN COOP', `${S.hens.length} hens · ${S.grain.length} grain on the ground`, () => [
    { name: '🌽 Throw grain', sub: (S.store.maize || 0) >= 1 ? `Uses 1 maize from your store (you have ${S.store.maize})` : `A bowl of grain, ${naira(GRAIN_COST)}`, btn: 'THROW', off: S.grain.length >= GRAIN_MAX, act: () => throwGrain(false) },
    { name: '🐔 Buy another hen', sub: S.hens.length >= MAX_HENS ? 'The coop is full' : 'More eggs', btn: naira(HEN_PRICE), off: S.hens.length >= MAX_HENS, act: () => buyHen() }]); }
  function officeMenu() {
    if (!S.got) { api.openMenu('FARM OFFICE', 'Officer: "Welcome to Oya Farm Settlement! Every Lagos person fit farm."', [
      { name: '🚜 Collect your free farm', sub: 'Land for 2 crop beds, 1 cow, 3 hens, a store and a farmhouse', btn: 'COLLECT', act: () => { api.closeMenu(); claim(); } },
      { name: '📖 How farming works', sub: 'Plant, water, harvest. Feed the cow and hens. Sell at the market.', btn: 'READ', act: howMenu }]); return; }
    api.openMenu('FARM OFFICE', 'Officer: "How the farm dey go?"', () => [
      { name: '📖 How farming works', sub: 'Every job, step by step', btn: 'READ', act: howMenu },
      { face: [api.faceUrl('musa')], name: 'Musa the farmhand', stars: 4.7, sub: handOn() ? `Working till ${new Date(S.hand).toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' })}` : 'Waters, harvests, milks, collects eggs and feeds the animals', tag: `${naira(HAND_PAY)} a day`, btns: [{ t: handOn() ? 'Working now' : 'Hire', off: handOn() || api.cash() < HAND_PAY, act: () => hireHand() }] },
      { name: '🐔 Buy a hen', sub: S.hens.length >= MAX_HENS ? 'The coop is full' : `${S.hens.length} hens now`, btn: naira(HEN_PRICE), off: S.hens.length >= MAX_HENS, act: () => buyHen() },
      { name: '🐄 Buy a cow', sub: S.cows.length >= MAX_COWS ? 'The pen is full' : `${S.cows.length} now`, btn: naira(COW_PRICE), off: S.cows.length >= MAX_COWS, act: () => buyCow() },
      { name: `🚚 Call ${DRIVER}'s pickup`, sub: S.trip ? `On a trip (${S.trip.phase})` : `Takes ${TRUCK_CAP} items from your store to market, keeps 15%`, btn: 'CALL', off: !!S.trip || !stored(), act: () => { api.closeMenu(); callTruck(); } },
      ...Object.keys(GOODS).map(k => ({ name: `${GOODS[k].em} ${GOODS[k].n}`, sub: `Market price today, per ${GOODS[k].unit}`, btn: naira(price(k)), off: true, act: () => { } }))]); }

  function howMenu() { api.openMenu('HOW TO FARM', 'Follow the yellow marker: it always stands over your next job', () => HOWTO.map(([n, sub]) => ({ name: n, sub, btn: '·', off: true, act: () => { } }))); }
  // ---------------------------------------------------------------- the phone app (Oya Farm)
  let more = null;
  function app() {
    if (!S.got) return { title: 'Oya Farm', sections: [{ rows: [{ name: 'Get your free farm', sub: 'Go to the Farm Settlement (north-east Mushin, by the lagoon) and talk to the farm officer.', btn: 'SHOW WAY', act: () => api.gps(OFFICE.x, OFFICE.z, { name: 'Farm Settlement' }) }] }] };
    const bedRows = S.beds.slice(0, S.open).map((s, i) => { const st = bedState(i), C = s.crop && CROPS[s.crop];
      return { name: `Bed ${i + 1}: ${C ? C.em + ' ' + C.n : 'empty'}`, sub: st === 'empty' ? 'Plant something' : st === 'dry' ? 'Needs water!' : st === 'growing' ? `Growing · ${fmtT((s.until - now()) / 1000)}` : 'Ready to harvest!', warn: st === 'dry' || st === 'ready' }; });
    const hc = S.cows.filter(c => c.hu >= HUNGRY).length, hh = S.hens.filter(c => c.hu >= HUNGRY).length, starving = [...S.cows, ...S.hens].some(c => c.hu >= THIN);
    return { title: 'Oya Farm', sections: [
      { h: 'Your farm', rows: [...bedRows, { name: `🐄 ${S.cows.length} cow${S.cows.length === 1 ? '' : 's'} · grass ${grassLeft()}/12`, sub: hc ? `${hc} hungry${starving ? ' · STARVING!' : ''}` : 'Fed', warn: !!hc },
        { name: `🐔 ${S.hens.length} hens · grain ${S.grain.length}`, sub: hh ? `${hh} hungry, throw grain!` : 'Fed', warn: !!hh },
        { name: `🥛🥚 Waiting for you`, sub: [S.cows.some(c => c.mk) && 'a cow to milk', S.nest && `${S.nest} eggs in the nest`, S.bask.length && `${S.bask.length} baskets in the yard`].filter(Boolean).join(' · ') || 'Nothing yet', warn: !!(S.nest || S.bask.length || S.cows.some(c => c.mk)) },
        { name: `🚚 Your lorry ${loaded()}/${LORRY_CAP}`, sub: loaded() ? `${list(S.lorry.load)} · drive it to the produce buyer` : 'Empty' },
        { name: `🏚️ Store ${stored()}/${S.cap}`, sub: stored() ? `${list(S.store)} · worth ${naira(valueOf(S.store))}` : 'Empty' },
        { name: '👨🏾‍🌾 Farmhand', sub: handOn() ? 'Musa is working' : 'Not hired (hire at the farm office)' }] },
      { h: 'Orders from buyers', rows: [...S.orders.map(o => { const has = S.store[o.k] || 0; return { name: `${GOODS[o.k].em} ${o.n} ${GOODS[o.k].n.toLowerCase()} · ${naira(o.pay)}`, sub: `${o.who} · you have ${has}/${o.n} · ${fmtT((o.until - now()) / 1000)} left`, warn: has >= o.n, btn: 'SEND', off: has < o.n, act: () => sendOrder(o) }; }),
        ...S.pay.map(q => ({ name: `🛵 On the way to ${q.who.split(' (')[0]}`, sub: `${naira(q.v)} comes when it lands`, btn: '·', off: true })),
        ...(S.orders.length || S.pay.length ? [] : [{ name: 'No orders yet', sub: 'Market buyers text you when they need tomato, eggs, milk… They pay better than the market.', btn: '·', off: true }])] },
      { h: 'Grow your farm', rows: [
        S.open < 8 ? { name: `🚜 More land (bed ${S.open + 1})`, sub: 'One more crop bed, ready to plant', btn: naira(BED_PRICE[S.open]), off: api.cash() < BED_PRICE[S.open], act: () => buyBed(S.open) } : { name: '🚜 All your land is open', sub: '8 crop beds', btn: '·', off: true },
        { name: `🐄 Buy a cow (${S.cows.length}/${MAX_COWS})`, sub: 'More milk. She walks into your pen', btn: naira(COW_PRICE), off: S.cows.length >= MAX_COWS || api.cash() < COW_PRICE, act: () => buyCow() },
        { name: `🐔 Buy a hen (${S.hens.length}/${MAX_HENS})`, sub: 'More eggs', btn: naira(HEN_PRICE), off: S.hens.length >= MAX_HENS || api.cash() < HEN_PRICE, act: () => buyHen() },
        ...(STORE_UP.find(([c]) => c > S.cap) ? [(([c, pr]) => ({ name: `🏚️ Bigger store (${c})`, sub: `Holds ${c} instead of ${S.cap}`, btn: naira(pr), off: api.cash() < pr, act: () => bigger() }))(STORE_UP.find(([c]) => c > S.cap))] : []),
        { img: api.faceUrl('musa'), name: 'Musa the farmhand', sub: handOn() ? 'Working now' : 'Waters, harvests, picks and feeds for one game day', btn: handOn() ? 'HIRED' : naira(HAND_PAY), off: handOn() || api.cash() < HAND_PAY, act: () => hireHand() }] },
      { h: 'Sell', rows: [
        { name: `🚚 ${DRIVER}'s pickup`, sub: S.trip ? `On the way (${S.trip.phase})` : !stored() ? 'Your store is empty. Put goods in the store first' : 'Takes your goods to market, keeps 15%', btn: S.trip ? 'BUSY' : 'CALL', off: !!S.trip || !stored(), act: callTruck },
        { name: '🧺 You carry', sub: S.carry ? list(S.carry) : 'Pick up at your store', btn: S.carry ? 'SHOW BUYER' : 'SHOW STORE', act: () => S.carry ? api.gps(MARKET.x, MARKET.z, { name: 'Farm produce buyer' }) : api.gps(W(SIN.u, SIN.v).x, W(SIN.u, SIN.v).z, { name: 'Your farm store' }) }] },
      { h: 'Prices today', rows: Object.keys(GOODS).map(k => ({ name: `${GOODS[k].em} ${GOODS[k].n}`, sub: `per ${GOODS[k].unit}`, btn: naira(price(k)), off: true })) },
      { h: 'How to farm', rows: HOWTO.map(([n, sub]) => ({ name: n, sub })) },
      ...(more ? more() : []),
      { rows: [{ name: 'Show the way to your farm', btn: 'GPS', act: () => api.gps(W(0, GATE_V).x, W(0, GATE_V).z, { name: 'Your farm' }) }] },
      { h: 'Credits', rows: [{ name: 'Cows and hens: 3D scans from Sketchfab (CC BY 4.0)', sub: 'Zebu by rt699448 · Holstein and hen by Hdjusj', btn: '·', off: true }] }] };
  }
  const notify = t => { if (!S.got) return; const p = api.player(); if (Math.hypot(p.x - YC.x, p.z - YC.z) < 60) api.toast(t, 2.6); };

  // ---------------------------------------------------------------- every frame
  let t1 = 0, lodT = 0, nestN = 0;
  // the secret farm (src/secret.js) uses the same plants, tools and hands, far from this yard
  let away = false; const guest = { crops, kit, work, stop: stopWork, busy: () => !!WORK, held: () => !!S.hold, basket: o => { if (WO && WO !== o) scene.remove(WO); WO = o; if (o) scene.add(o); }, on: v => { if (v === away) return; if (!v && WORK) stopWork(); away = v; if (v) here = null; if (hudEl) hudEl.hidden = true; } };
  function update(dt) {
    if (!api.started()) return;
    if (away) { clock += dt; crops.tick(dt); workTick(dt); if (WORK) hud(); else if (hudEl && !hudEl.hidden) hudEl.hidden = true; pose(dt); kit.tick(dt); if (saveT > 0 && (saveT -= dt) <= 0) flush(); return; }
    const p = api.player(), dFarm = Math.hypot(p.x - YC.x, p.z - YC.z);
    if (!loading && (dFarm < 700 || S.carry || S.trip || npcNear(p)[1] < 700)) load();
    if ((t1 -= dt) <= 0) { t1 = .5; tickBeds(); tickHand(.5); ordersTick(); if (built) { signsTick(dFarm); tickTurfRain(); turfShow(); refreshSoft(); if (!lorry || !api.lorryAlive(lorry)) { if (dFarm > 90 || !lorry) spawnLorry(); } } }
    tickTruck(dt);
    if (saveT > 0 && (saveT -= dt) <= 0) flush();
    if (!built) return;
    workTick(dt); holdTick(); if (WORK) hud(); findHere(); bitsTick(dt); popsTick(dt); riseTick(dt); arrowTick(dt, dFarm); signsBob(); custTick(dt, dFarm);
    if ((lodT -= dt) <= 0) { lodT = .5; const far = dFarm > api.Q.lod0 * .6; for (const o of dyn) { if (o.userData.far !== far) { o.userData.far = far; if (o.visible && o.userData.lod) setGeo(o, o.userData.lod); } } }
    clock += dt; const sim = S.got && dFarm < SIM_R, vis = dFarm < 260;   // hunger runs only while you are at the farm
    for (const a of cows.slice()) { a.root.visible = vis; if (vis || sim) animalTick(a, dt, sim, dFarm < 90); }
    for (const a of hens.slice()) { a.root.visible = vis && dFarm < 160; if (a.root.visible || sim) animalTick(a, dt, sim, dFarm < 60); }
    tickNpcs(dt, p); if (dFarm > 400 && !lorry) return; tickCrates(); truckGoods();
    if (dFarm < 200) { plantsTick(dt, dFarm); shelves(); if (!nestN) { nestN = 1; nestShow(); } }
    if (roof) { const l = L(p.x, p.z); roof.visible = !(api.walking() && Math.abs(l.u - BARN.u) < 5.2 && l.v > BARN.v - 3.4 && l.v < BARN.v + 3.7); }
    handTick(dt, dFarm); if (dFarm < 120) pose(dt); kit.tick(dt);
  }
  let sig = '';
  function tickTurfRain() { if (api.rain() > .3) S.turf.forEach((t, i) => { if (needsWater(i)) waterTurf(i, true); }); }
  function refreshSoft() { const s = S.beds.map((b, i) => bedState(i) + (b.crop || '') + b.stage).join() + S.open + S.got; if (s !== sig) { sig = s; refresh(); } hud(); }

  function test(c) {
    const parts = (c || '').split(':');
    if (c === 'state') return JSON.stringify({ got: S.got, open: S.open, beds: S.beds.slice(0, S.open).map((b, i) => bedState(i) + ':' + (b.crop || '')), store: S.store, cap: S.cap, trip: S.trip && S.trip.phase, carry: S.carry, built, ready, loading, left: loadLeft(), missing: STATIC.filter(n => !M[n]).concat(['cow','hen'].filter(n => !M[n])), here: here && here.t,
      turf: S.turf.map((t, i) => +turfAmt(i).toFixed(2) + (t.w ? 'w' : '')), cows: S.cows.map(c => [Math.round(c.hu), c.meals]), hens: S.hens.map(c => [Math.round(c.hu), c.meals]), grain: S.grain.length, nest: S.nest, hold: S.hold, bask: S.bask, milk: S.cows.map(c => c.mk), lorry: S.lorry.load, lorryAt: lorry && { x: Math.round(lorry.x), z: Math.round(lorry.z), alive: api.lorryAlive(lorry) } });
    if (c === 'go') { const o = W(-10, kd - hwR - 11.5 + 3.6); api.teleport(o.x, o.z, ry + Math.PI); return 1; }
    if (c === 'yard') { const o = W(0, 3.4); api.teleport(o.x, o.z, ry + Math.PI); return 1; }
    if (c === 'claim') { claim(); return 1; }
    if (parts[0] === 'open') { S.open = Math.min(8, +parts[1]); save(); refresh(); return 1; }
    if (c === 'ripe') { S.beds.forEach((b, i) => { if (b.crop) { b.stage = 3; b.wet = false; if (PL[i]) PL[i].g = 1; } }); refresh(); return 1; }
    if (parts[0] === 'age') { const b = S.beds[+parts[1]], g = +parts[2]; if (!b.crop) return 0; b.stage = g >= 1 ? 3 : g >= .5 ? 2 : 1; b.wet = g < 1; b.until = now() + CROPS[b.crop].stage * 1000 * (1 - (g % .5) * 2); if (PL[+parts[1]]) PL[+parts[1]].g = bedG(b); return 1; }   // age:2:.4
    if (parts[0] === 'job') { const i = +parts[2]; ({ plant: () => plantWork(i, parts[3]), water: () => waterWork(i), harvest: () => harvestWork(i), milk: () => milkWork(cows[i || 0]), eggs: eggWork, grain: grainWork, grass: () => grassWork(i), pack: packLorry, store: storeHold, load: putOnLorry, drop: () => dropHold(), take: () => takeFrom(parts[2]) })[parts[1]](); return WORK ? WORK.kind : 0; }
    if (parts[0] === 'hold') { setHold(parts[1], +parts[2]); return 1; }
    if (parts[0] === 'stock') { S.store = { tomato: 9, pepper: 6, maize: 12, cassava: 6, yam: 5, milk: 3, egg: 14 }; save(); return 1; }
    if (parts[0] === 'cap') { S.cap = +parts[1]; return 1; }
    if (c === 'full') { S.cows.forEach(x => { x.mk = 1; }); S.nest = 6; nestShow(); return 1; }
    if (c === 'lay') { if (hens[0]) hens[0].nest = { ph: 'go', i: 1, t: 0 }; return 1; }
    if (c === 'drink') { if (cows[0]) { const w = W(TROUGH.u - 1.45, TROUGH.v); Object.assign(cows[0], { x: w.x, z: w.z, mode: 'drink', t: 60 }); } return 1; }
    if (c === 'musa') { S.hand = now() + 9e5; handT = 0; return 1; }
    if (c === 'who') return JSON.stringify({ musa: HM && { ph: HM.ph, k: HM.job && HM.job.k, hold: HM.hold, at: HM.q && L(HM.q.x, HM.q.z), body: !!(HM.q && api.manBody(HM.q)) }, sule: SU && { ph: SU.ph, at: SU.q && L(SU.q.x, SU.q.z) }, put: S.trip && S.trip.put, work: WORK && { k: WORK.kind, i: WORK.i, n: WORK.steps.length, t: +WORK.t.toFixed(1) } });
    if (parts[0] === 'plant') { plant(+parts[1], parts[2]); return 1; }
    if (parts[0] === 'water') { water(+parts[1]); return 1; }
    if (c === 'grow') { for (const b of S.beds) if (b.crop && b.wet) b.until = now(); for (const t of S.turf) if (t.w) t.w -= GROW * 1000; tickBeds(); turfShow(); return 1; }
    if (parts[0] === 'hunger') { for (const x of parts[1] === 'hen' ? S.hens : S.cows) x.hu = +parts[2]; return 1; }   // hunger:cow:115
    if (parts[0] === 'grass') { S.turf.forEach((t, i) => { t.a = +parts[1]; t.w = 0; }); turfShow(); return 1; }       // grass:0 eats it all
    if (parts[0] === 'wateri') { return waterTurf(+parts[1], true) ? 1 : 0; }
    if (c === 'grain') { return throwGrain(true) ? 1 : 0; }
    if (c === 'addhen' || c === 'addcow') { (c === 'addhen' ? S.hens : S.cows).push({ hu: 0, meals: 0 }); save(); animals(); return 1; }
    if (c === 'nograin') { S.grain = []; grainShow(); return 1; }
    if (c === 'pack') { packLorry(); return 1; }
    if (c === 'sell') { sellLorry(); return 1; }
    if (c === 'lorryrear') { if (!lorry) return 0; const r = lorryRear(); api.teleport(r.x, r.z); return 1; }
    if (c === 'lorrymarket') { if (!lorry || !MARKET) return 0; lorry.x = MARKET.x + 12; lorry.z = MARKET.z + 12; api.teleport(MARKET.x + 2, MARKET.z + 2, 0); return 1; }
    if (c === 'pen') { const o = W(PEN.u, PEN.v + 5.5); api.teleport(o.x, o.z, ry + Math.PI); return 1; }
    if (c === 'animals') return JSON.stringify({ cows: cows.map(a => { const l = L(a.x, a.z); return [+l.u.toFixed(1), +l.v.toFixed(1), a.mode, a.cur, Math.round(a.s.hu), +a.thin.toFixed(2), !!a.dead]; }), hens: hens.map(a => { const l = L(a.x, a.z); return [+l.u.toFixed(1), +l.v.toFixed(1), a.mode, a.cur, Math.round(a.s.hu), !!a.dead]; }) });
    if (parts[0] === 'harvest') { const g = harvest(+parts[1]); put(g.k, g.n); return 1; }
    if (c === 'truck') { if (S.trip && !truck) S.trip = null; callTruck(); return 1; }
    if (c === 'truckhere') { if (!truck || !S.trip) return 0; api.truckTo(truck, K, true); S.trip.t = now() - 151e3; return 1; }
    if (parts[0] === 'phase' && S.trip) { S.trip.phase = parts[1]; S.trip.t = now() - (+parts[2] || 0) * 1000; return 1; }
    if (c === 'truckpos') return truck ? JSON.stringify({ x: Math.round(truck.x), z: Math.round(truck.z), sp: +truck.speed.toFixed(1), ai: !!truck.ai, goal: truck.ai && truck.ai.goal && { x: Math.round(truck.ai.goal.x), z: Math.round(truck.ai.goal.z) } }) : 'none';
    if (c === 'carry') { takeCarry(); return 1; }
    if (c === 'market') { if (MARKET) api.teleport(MARKET.x + 2, MARKET.z + 2, 0); return 1; }
    if (parts[0] === 'npc') { const n = NPCS[+parts[1]]; if (!n) return 0; const o = n.W(NL.FARMER.u, NL.FARMER.v - 2); api.teleport(o.x, o.z, n.ry + Math.PI); return 1; }   // npc:3 walks you to farm 3's farmer
    if (c === 'npcs') return JSON.stringify({ built: npcBuilt, farms: NPCS.map(n => ({ n: n.n, x: Math.round(n.x), z: Math.round(n.z), kd: Math.round(n.kd), on: n.on, cows: n.cows.length, hens: n.hens.length })) });
    if (c === 'npcbuy') { const n = NPCS.find(n => near(api.player(), n.farmer.x, n.farmer.z, 4)); if (!n) return 0; npcBuy(n); return 1; }
    if (c === 'reset') { localStorage.removeItem(KEY); return 1; }
    if (c === 'next') return JSON.stringify(NEXT);
    if (c === 'parts') return JSON.stringify(BITS.filter(p => p.on).slice(0, 4).map(p => [+p.x.toFixed(1), +p.y.toFixed(2), +p.z.toFixed(1), +p.s.scale.x.toFixed(2), p.s.visible, p.s.parent === scene, p.s.layers.mask]).concat([[BITS.length, BITS.filter(p => p.on).length]]));
    if (c === 'work') return JSON.stringify(WORK && { kind: WORK.kind, i: WORK.i, n: WORK.steps.length, t: +WORK.t.toFixed(2) });
    if (c === 'act') { if (!here) return 0; here.act(); return 1; }
    if (c === 'order') { newOrder(); return JSON.stringify(S.orders); }
    if (c === 'orders') return JSON.stringify({ orders: S.orders, pay: S.pay });
    if (c === 'cust') { custT = 0; return 1; }
    if (c === 'custinfo') return JSON.stringify(cust && { k: cust.k, n: cust.n, x: cust.x, z: cust.z });
    if (c === 'signs') return JSON.stringify({ beds: bedSigns.map(s => s.visible && s.userData.key), turf: turfSigns.filter(s => s.visible).length, coop: !!(coopSign && coopSign.visible), arrow: !!(arrow && arrow.visible), parts: BITS.filter(p => p.on).length });
    if (c === 'buybed') { buyBed(S.open); return 1; }
    if (c === 'buycow') { buyCow(); return 1; }
    if (parts[0] === 'at') { const o = W(+parts[1], +parts[2]); api.teleport(o.x, o.z, ry + Math.PI); return 1; }
    if (c === 'yardpos') return JSON.stringify({ yc: YC, k: K, ry, gate: SG, office: OFFICE, market: MARKET });
    return 0;
  }
  return {
    update, test, app, guest, extra: f => { more = f; }, pre: body.restore, busy: () => !!WORK,
    prompt: () => here ? here.t : null, action: () => { if (!here) return false; here.act(); return true; },
    near: () => !!here, claimed: () => S.got, inYard: () => { const p = api.player(), l = L(p.x, p.z); return S.got && Math.abs(l.u) < YARD.u && Math.abs(l.v) < YARD.v; },
    nearSettlement: () => { const p = api.player(); return Math.hypot(p.x - SG.x, p.z - SG.z) < 40; },
    pos: () => ({ x: SG.x, z: SG.z }), truck: () => truck,
    // goods already with you away from the farm (in your hands or on the lorry outside): the way is to the buyer, not back to the farm
    sellAt: () => { const l = lorry && L(lorry.x, lorry.z), out = l && (Math.abs(l.u) > YARD.u || Math.abs(l.v) > YARD.v), b = S.carry || out && loaded() ? nearBuyer() : null; return b && { x: b.x, z: b.z, name: 'Farm produce buyer' }; },
    // for the online produce market (src/business.js): what is in your store, take some out, put some back
    store: () => ({ ...S.store }), has: () => !!S.got,
    take: (k, n) => { if ((S.store[k] || 0) < n || n <= 0) return false; S.store[k] -= n; if (!S.store[k]) delete S.store[k]; save(); return true; },
    put: (k, n) => { if (n > 0) put(k, n); },
  };
}
