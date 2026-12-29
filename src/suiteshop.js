/* ================= The three luxury collections in NAIJA HOME: Black & Gold, Pink Queen, Palace =================
   What you can buy (names, prices, sizes) and how each piece stands in a house. The pieces are built by src/suites.js, which is
   only loaded the first time somebody needs one. Kinds: floor, rug, ceil (hangs from the ceiling), wall (hangs on the nearest
   clean wall), set (dresses a whole room: marble floor, window curtains or gold wall frames). */
const M = 1e6, S = { lx: ['lux', 'Black & Gold', 1], pk: ['girl', 'Pink Queen', .8], pl: ['pal', 'Palace', 1.5] };
// key: [name, price in millions, kind, category, w, d, h, make, use, y]
const T = {
  bed: ['four-curtain bed', 75, 'floor', 2.3, 2.45, 2.7, ['bed'], 'sleep'], night: ['bedside table with lamp', 7.5, 'floor', .62, .5, 1.15, ['night']], bench: ['bed bench', 9, 'floor', 1.5, .5, .5, ['bench'], 'sit'],
  sofa: ['sofa', 42, 'floor', 2.5, 1, .95, ['sofa'], 'sit'], chair: ['armchair', 18, 'floor', .95, .95, 1.1, ['chair'], 'sit'], table: ['centre table', 22, 'floor', 1.3, 1.3, .9, ['table']],
  rug: ['big rug', 14, 'rug', 4.2, 2.9, .02, ['rug']], vase: ['flower vase', 3.5, 'floor', .5, .5, 1.3, ['vase']], light: ['chandelier', 48, 'ceil', 1.4, 1.4, 1.2, ['chandelier', 1.2]],
  mirror: ['wall mirror', 16, 'wall', 1.1, .1, 1.5, ['mirror'], '', 1.8], art: ['wall picture', 9, 'wall', .95, .1, 1.25, ['art', 0], '', 1.95],
  floor: ['marble floor, one room', 25, 'set', 1, 1, .02, ['floor']], drapes: ['window curtains, one room', 18, 'set', 1, 1, 2.9, ['drapes']], frames: ['wall frames, one room', 12, 'set', 1, 1, 3, ['frames']],
};
const ONLY = { lx: { pillar: ['marble pillar', 12, 'floor', .5, .5, 3.2, ['column']] }, pl: { pillar: ['marble pillar', 12, 'floor', .5, .5, 3.2, ['column']] },
  pk: { vanity: ['make-up table', 26, 'floor', 1.35, .55, 1.7, ['vanity']], fluffy: ['fluffy rug', 6, 'rug', 1.9, 1.9, .05, ['fluffy']], teddy: ['big teddy', 5, 'floor', .9, .8, 1.25, ['teddy']], neon: ['Queen neon light', 11, 'wall', 1.7, .06, .8, ['neon'], '', 2.0] } };
export const SUITE_CATS = { lx: 'Black & Gold', pk: 'Pink Queen', pl: 'Palace' };
export const SUITE_SIZE = {lx_night:[0.6,0.48,1.1],lx_bench:[1.49,0.52,0.52],lx_sofa:[2.76,1.04,1.03],lx_chair:[0.95,0.84,0.9],lx_table:[1.35,1.33,0.8],lx_vase:[0.6,0.6,1.14],lx_light:[1.66,1.66,1.18],lx_mirror:[1.9,0.04,1.9],lx_pillar:[0.57,0.57,3.18],lx_bed:[2.38,2.6,2.6],pk_bed:[2.5,2.6,2.68],pk_night:[0.54,0.47,1.1],pk_bench:[1.49,0.52,0.52],pk_sofa:[2.85,1.02,1.31],pk_chair:[0.98,0.86,1.02],pk_table:[1.13,1.13,0.84],pk_rug:[4.29,2.9,0.01],pk_vase:[0.6,0.6,0.96],pk_light:[1.66,1.66,1.25],pk_mirror:[1.12,0.04,1.02],pk_vanity:[1.34,1.04,1.85],pk_fluffy:[1.98,1.96,0.06],pk_teddy:[1.06,1,1.28],pk_neon:[1.7,0.05,0.7],pl_bed:[2.5,2.7,2.92],pl_night:[0.6,0.48,1.15],pl_bench:[1.58,0.52,0.63],pl_sofa:[2.77,1,1.54],pl_chair:[0.99,0.85,2.04],pl_table:[1.36,0.8,0.93],pl_rug:[4.29,2.9,0.01],pl_vase:[0.6,0.6,1.14],pl_light:[1.9,1.9,1.25],pl_mirror:[1.46,0.2,2.03],pl_art:[1.05,0.06,1.31],pl_pillar:[0.57,0.57,3.18]};
export const SUITE_ITEMS = [], BY = {};
for (const [p, [st, nm, k]] of Object.entries(S)) for (const [id, [name, price, kind, w, d, h, make, use, y]] of Object.entries({ ...T, ...ONLY[p] })) {
  const q = `${p}_${id}`, z = SUITE_SIZE[q] || [w, d, h], it = { id: q, name: `${nm} ${name}`, price: Math.round(price * k * 2) / 2 * M, kind, cat: p, w: z[0], d: z[1], h: z[2], st, make, tris: 9000, suite: 1, ti: SUITE_ITEMS.length, at: { file: 'suite_thumbs.webp', cols: 8, rows: 6 } }; if (use) it.use = use; if (y) it.y = y; SUITE_ITEMS.push(it); BY[q] = it; }
export function createSuiteShop({ THREE, interior, detail }) {
  let S0 = null, P0 = null; const TPL = {}, UP = 3.44;
  const load = () => P0 || (P0 = import('./suites.js' + new URL(import.meta.url).search).then(m => (S0 = m.createSuites({ THREE, detail }))).catch(e => { P0 = null; throw e; }));
  const shade = g => { g.traverse(o => { if (o.isMesh && !(o.material && o.material.transparent)) o.receiveShadow = true; }); return g; };
  async function model(id) { const it = BY[id]; await load(); if (TPL[id]) return TPL[id]; const [k, ...a] = it.make, g = new THREE.Group(); g.name = id; const o = S0.make(k, it.st, ...a); if (id === 'pk_teddy') o.scale.multiplyScalar(1.5); g.add(o); if (it.kind === 'ceil') { const r = S0.rosette(it.st, .8); r.position.y = 0; g.add(r); } return (TPL[id] = shade(g)); }
  const yOf = it => it.kind === 'rug' ? .018 : it.kind === 'ceil' ? UP : it.kind === 'wall' ? it.y : 0;
  // a piece for the wall: the nearest clean stretch of the room you point at. {x, z, r} or null
  function onWall(D, it, x, z) { const r = D && interior.roomAt(D, x, z); if (!r) return null; let best = null;
    for (const s of ['N', 'S', 'W', 'E']) for (const f of interior.freeRuns(D, r, s)) { if (f.len < it.w + .06) continue; const a = f.u + it.w / 2 + .03, b = f.v - it.w / 2 - .03, u = Math.max(a, Math.min(b, f.ax ? x : z)), t = .1, q = s === 'N' ? [u, f.c + t, 0] : s === 'S' ? [u, f.c - t, Math.PI] : s === 'W' ? [f.c + t, u, Math.PI / 2] : [f.c - t, u, -Math.PI / 2], d = Math.hypot(q[0] - x, q[1] - z); if (!best || d < best.d) best = { x: q[0], z: q[1], r: q[2], d }; }
    return best; }
  // a set: everything one room needs, already in its place. parts: [object, x, z of its wall, along x?]
  async function set(id, D, r) { const it = BY[id], s = it.st, g = new THREE.Group(), parts = []; await load(); g.name = id; const PI = Math.PI;
    if (it.make[0] === 'floor') { g.add(S0.floor(s, r.x0, r.z0, r.x1, r.z1, s === 'girl' ? 1.3 : 1.45)); return { g, parts }; }
    const put = (o, x, z, ry, ax) => { o.position.set(x, 0, z); o.rotation.y = ry; g.add(o); parts.push([o, x, z, ax]); };
    if (it.make[0] === 'frames') { for (const sd of ['N', 'S', 'W', 'E']) for (const f of interior.freeRuns(D, r, sd)) { if (f.len < .8) continue; const m = (f.u + f.v) / 2, t = .088, [x, z, ry] = sd === 'N' ? [m, r.z0 + t, 0] : sd === 'S' ? [m, r.z1 - t, PI] : sd === 'W' ? [r.x0 + t, m, PI / 2] : [r.x1 - t, m, -PI / 2]; put(S0.mould(s, f.len - .1), x, z, ry, sd === 'N' || sd === 'S'); } }
    else for (const sd of ['N', 'S', 'E', 'W']) { const ax = sd === 'N' || sd === 'S', c = sd === 'N' ? r.z0 : sd === 'S' ? r.z1 : sd === 'E' ? r.x1 : r.x0, L = D.open.filter(o => (o[1] === 'x') === ax && Math.abs(o[2] - c) < .2 && o[8] && ['win', 'full', 'slide'].includes(o[7]) && o[3] > (ax ? r.x0 : r.z0) - .1 && o[4] < (ax ? r.x1 : r.z1) + .1); if (!L.length) continue;
      const a = Math.min(...L.map(o => o[3])), b = Math.max(...L.map(o => o[4])), m = (a + b) / 2, t = .26, w = Math.min(b - a, (ax ? r.x1 - r.x0 : r.z1 - r.z0) - .75), [x, z, ry] = sd === 'N' ? [m, c + t, 0] : sd === 'S' ? [m, c - t, PI] : sd === 'E' ? [c - t, m, -PI / 2] : [c + t, m, PI / 2]; put(S0.make('window', s, w, 2.98), x, z, ry, ax); }
    return { g, parts }; }
  return { model, set, onWall, yOf, load, make: () => S0, has: id => !!BY[id] };
}
