/* ================= NAIJA HOME: furniture for your house, and arranging it yourself =================
   The catalogue was made in the user's Blender (lib/catalogue.py): assets/models/furniture.json (names, sizes, prices),
   fur_<id>.glb (one piece each, standing on the floor, its front looking down +z) and fur_thumbs.webp (the pictures).
   - NAIJA HOME on your phone: dearer than the showroom, and the delivery is extra. A van drops a big box at your door in a
     few minutes. Carry it in, open it, and put the piece where you want.
   - The NAIJA HOME showroom: the showroom price, no delivery charge; the box is waiting inside your house a little later.
   - Arranging (design mode): the camera goes up, the walls between it and the room drop, you drag furniture on the floor,
     turn it, pack it away into your store room, and bring things back out. Nothing goes through walls or other furniture.
   - Kept in your life record: deco (placed: [id, floor, x, z, turn] per house), store (unboxed, not placed), boxes
     ([id, house, ready at (ms), 'door' | 'in']).
   The houses: the estate mansions (their insides: assets/models/int_est_<type>_<floor>.glb, int_est.json, from
   lib/int_export.py: empty, kitchen and bathrooms fitted; stairs go up and down floors). */
export function createHome(A) {
  const { THREE } = A, { SUITE_ITEMS, SUITE_CATS, createSuiteShop } = A.suites;
  const H = { cat: [], by: {}, cats: [], atlas: null, catP: null, int: null, intP: null, mdl: new Map(), tpl: new Map(), boxP: null, cur: null, out: [], seen: new Set(), t: 0, dirty: 0 };
  const DELIVER_MS = 3 * 60e3, SHOP_MS = 5 * 60e3, MAX_ITEMS = 150, MAX_ALL = 300;
  const appPrice = it => Math.round(it.price * 1.2 / 500) * 500, delFee = it => Math.round((150000 + it.price * .08) / 500) * 500, appTotal = it => appPrice(it) + delFee(it);
  const CAT_NAME = { living: 'Living room', dining: 'Dining', bedroom: 'Bedroom', kitchen: 'Kitchen', luxury: 'Luxury', shop: 'Restaurant', ...SUITE_CATS }, { RESTO, RESTO_PRICE, WLET, WSIZE, WMAX, WLEN, DESIGNS, badWall, cleanWall, wordTex } = A.resto, BOX_S = .48;   // (a box one person can carry)
  const L = () => { const l = A.life(); if (!l.deco || typeof l.deco !== 'object') l.deco = {}; if (!l.store || typeof l.store !== 'object') l.store = {}; if (!Array.isArray(l.boxes)) l.boxes = []; if (!l.paint || typeof l.paint !== 'object') l.paint = {}; if (!l.words || typeof l.words !== 'object' || Array.isArray(l.words)) l.words = {}; if (!Array.isArray(l.tok)) l.tok = []; if (!Array.isArray(l.tokb)) l.tokb = []; return l; };
  // your store is one invisible place on the phone: what you pack in one house can come out in another (kept per house in the record, as before)
  // a rented (or bought) house to let comes with the landlord's furniture: you move it, turn it or keep it in the store, but it stays with the house
  const PI2 = Math.PI / 2, isLet = k => typeof k === 'string' && k.startsWith('let:'), num = (X, id) => X.reduce((n, x) => n + (x === id ? 1 : 0), 0), lent = (k, id) => (isLet(k) ? num(A.stock(k).map(f => f[0]), id) : 0);
  const first = k => { const q = (L().store[k] || []).slice(); return A.stock(k).filter(f => { const i = q.indexOf(f[0]); if (i >= 0) { q.splice(i, 1); return false; } return true; }).map(f => [f[0], 0, r2(f[1]), r2(f[2]), Math.round(f[3] * 1000) / 1000]); };
  const settle = k => { const l = L(); if (isLet(k) && !l.deco[k]) { const F = first(k); if (F.length) l.deco[k] = F; } };
  const mineIn = (k, id) => { const S = L().store[k] || [], q = num(S, id); return isLet(k) ? Math.max(0, Math.min(q, num((L().deco[k] || first(k)).map(r => r[0]), id) + q - lent(k, id))) : q; };   // how many of these in that store are your own
  const stored = (house = null) => { const st = L().store, ok = new Set(A.houses().map(h => h.id)); return Object.entries(st).filter(([k]) => ok.has(k)).flatMap(([k, x]) => (k === house || !isLet(k) ? x : [...new Set(x)].flatMap(id => Array(mineIn(k, id)).fill(id)))); };
  // you left a rented house: your own pieces come with you to the house you have now
  function sweep() { const l = L(), hs = A.houses(), ok = new Set(hs.map(h => h.id)); if (!hs.length) return; const to = (hs.find(h => h.now) || hs[0]).id; let n = 0, ch = false;
    for (const k of new Set([...Object.keys(l.deco), ...Object.keys(l.store)])) { if (!isLet(k) || ok.has(k)) continue; const all = (l.deco[k] || first(k)).map(r => r[0]).concat(l.store[k] || []); delete l.deco[k]; delete l.store[k]; ch = true; for (const id of new Set(all)) for (let i = num(all, id) - lent(k, id); i > 0; i--) if (putStored(id, to)) n++; }
    for (const b of l.boxes) if (isLet(b[1]) && !ok.has(b[1])) { b[1] = to; ch = true; } if (ch) A.save(true); if (n) A.toast(`Your ${n} thing${n > 1 ? 's' : ''} don reach the store of your new house.`, 4); }
  const takeStored = (id, first) => { const st = L().store; for (const k of [first, ...Object.keys(st)]) { if (k !== first && mineIn(k, id) < 1) continue; const i = (st[k] || []).indexOf(id); if (i >= 0) { st[k].splice(i, 1); if (!st[k].length) delete st[k]; return k; } } return null; };
  const putStored = (id, house) => { settle(house); const st = L().store; const k = (st[house] || []).length < 200 ? house : A.houses().map(h => h.id).find(q => (st[q] || []).length < 200); if (!k) return false; (st[k] = st[k] || []).push(id); return true; };
  const r2 = v => Math.round(v * 100) / 100, { PAINTS, FINISHES } = A.interior, IN = A.interior.createInterior(A), RUG_Y = .018, SU = createSuiteShop({ THREE, interior: IN, detail: matchMedia("(pointer:coarse)").matches ? .55 : .85 }), yOf = it => it.suite ? SU.yOf(it) : it.kind === 'rug' ? RUG_Y : 0, solid = it => it.kind !== 'rug' && it.kind !== 'ceil' && it.kind !== 'wall' && it.kind !== 'set';

  // ---------------------------------------------------------------- the catalogue and the models
  function loadCat() {
    if (H.catP) return H.catP;
    H.catP = A.json('assets/models/furniture.json').then(J => { H.cat = J.items = [...J.items.filter(i => !i.suite), ...SUITE_ITEMS]; H.atlas = J.atlas || null; for (const it of J.items) H.by[it.id] = it; H.cats = [...new Set(J.items.map(i => i.cat))]; return J; });
    H.catP.catch(e => { console.warn('furniture', e); H.catP = null; }); return H.catP;
  }
  function loadInt() { if (H.intP) return H.intP; H.intP = A.json('assets/models/int_est.json').then(J => (H.int = J)); H.intP.catch(() => { H.intP = null; }); return H.intP; }
  function model(id) {
    if (A.shisha().SETS[id]) return Promise.resolve(A.shisha().model(id));   // built by the game, nothing to download (src/shisha.js)
    if (SU.has(id)) return SU.model(id);   // the collections, also built here (src/suiteshop.js)
    if (H.mdl.has(id)) return H.mdl.get(id);
    const p = A.glb('fur_' + id).then(g => { const root = g.scene; root.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; for (const m of [].concat(o.material)) { if (m.map) m.map.colorSpace = THREE.SRGBColorSpace; if (m.transparent || m.opacity < 1) { m.depthWrite = false; m.side = THREE.DoubleSide; } } }); return root; });
    p.catch(e => { console.warn('furniture model', id, e); H.mdl.delete(id); }); H.mdl.set(id, p); return p;
  }
  for (const [k, [name, w, d, hh]] of Object.entries(A.bathT.BATH_SIZE)) for (let t = 0; t < 3; t++) { const id = `bf_${k}${t}`; H.by[id] = { id, name, cat: 'fix', price: 0, kind: 'floor', w, d, h: hh, tris: 2500 }; H.mdl.set(id, { then: (ok, no) => Promise.resolve().then(() => A.bath.model(id)).then(ok, no) }); }
  const boxModel = () => model('box');
  // the bathrooms: everything stands where the house was built with it (src/bath.js); a shower that has no place of its own goes against
  // clean wall, away from the doors, and never on top of what you put there already
  const bathOf = ctx => (ctx.host ? ctx.host.bath : (L().bath || {})[ctx.house]) || {};
  function bathFit(ctx) {
    A.bath.clear(ctx.R, ctx.rooms); const T = bathOf(ctx), tier = k => T[k === 'B' ? 'b' : k] || 0, id = k => `bf_${k}${tier(k)}`, D = { open: ctx.info.open.filter(o => o[0] === ctx.fl) }, put = [];
    const deco = (ctx.host ? ctx.host.deco : L().deco[ctx.house] || []).filter(q => q[1] === ctx.fl && H.by[q[0]] && solid(H.by[q[0]])).map(q => ({ it: H.by[q[0]], x: q[2], z: q[3], r: q[4] })), sham = { ...ctx, items: [...deco] };
    const front = (I, d = .4) => ({ x: I.x + Math.sin(I.r) * (I.it.d / 2 + d), z: I.z + Math.cos(I.r) * (I.it.d / 2 + d) }), add = (k, x, z, yaw) => { const I = { k, id: id(k), it: H.by[id(k)], x, z, r: yaw }; I.at = front(I); put.push(I); sham.items.push(I); return I; };
    const list = A.bathT.BATHS[`${ctx.st}_${ctx.fl}`] || []; for (const q of list) if (q.t !== 's' || !list.some(o => o !== q && Math.hypot(o.x - q.x, o.z - q.z) < .92)) { const o = q.t === 's' ? .02 : q.t === 't' ? 0 : .035; add(q.t, q.x + Math.sin(q.r) * o, q.z + Math.cos(q.r) * o, q.r); }
    const doors = D.open.filter(o => o[5] < .1).map(o => o[1] === 'x' ? { x: (o[3] + o[4]) / 2, z: o[2] } : { x: o[2], z: (o[3] + o[4]) / 2 });
    for (const q of ctx.rooms) { if (q[2] !== 'bath' && q[2] !== 'toilet') continue; const r = { x0: Math.min(q[3], q[5]), z0: Math.min(q[4], q[6]), x1: Math.max(q[3], q[5]), z1: Math.max(q[4], q[6]) }, runs = ['N', 'S', 'W', 'E'].flatMap(s => IN.freeRuns(D, r, s)), have = k => put.some(p => p.k === k && p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1);
      if (T.m) ctx.R.homeG.add(A.bath.marbleRoom(r, ['N', 'S', 'W', 'E'].flatMap(s => IN.freeRuns({ open: D.open.filter(o => !(o[5] > 1.3)) }, r, s)), T.m));
      for (const k of q[2] === 'bath' ? ['s', 'w'] : ['w']) { if (have(k)) continue; const it = H.by[id(k)]; let best = null;
        for (const R of runs) { const yaw = { N: 0, S: Math.PI, W: Math.PI / 2, E: -Math.PI / 2 }[R.side], nx = Math.round(Math.sin(yaw)), nz = Math.round(Math.cos(yaw)), a = R.u + it.w / 2, b = R.v - it.w / 2; if (b < a) continue;
          for (let i = 0, n = Math.max(1, Math.round((b - a) / .2)); i <= n; i++) { const u = a + (b - a) * i / n, I = { it, x: R.ax ? u : R.c + nx * (it.d / 2 + .1), z: R.ax ? R.c + nz * (it.d / 2 + .1) : u, r: yaw }, near = Math.min(9, ...doors.map(d => Math.hypot(d.x - I.x, d.z - I.z))); if (near < 1.15) continue;
            const f = front(I); if (!canPlace(sham, I, I.x, I.z, yaw) || !canPlace(sham, { it: H.by.bf_b0 }, f.x, f.z, yaw)) continue; const sc = Math.min(near, 3) + (i === 0 || i === n ? 1 : 0); if (!best || sc > best.sc) best = { x: I.x, z: I.z, r: yaw, sc }; } }
        if (best) add(k, best.x, best.z, best.r); } }
    for (const I of put) spawn(ctx, [I.id, ctx.fl, I.x, I.z, I.r], true); ctx.bath = put; return put; }
  // silver and gold: one price for all the bathrooms of the house
  function bathShop() { const ctx = H.cur; if (!ctx || ctx.kind !== 'est' || ctx.host) return; if (DM.on) dmEnd(); const all = L().bath = L().bath || {}, now = () => all[ctx.house] || {}, N = A.bathT.TIER;
    const buy = (k, n, t, cost) => () => { if (!A.pay(cost)) { A.toast(`You need ${A.naira(cost)} for this.`, 2.6); return; } all[ctx.house] = { ...now(), [k]: t }; A.save(true); A.closeMenu(); A.fade(() => { if (H.cur === ctx) prep(ctx.R, ctx); }); A.toast(`${N[t]} ${n.toLowerCase()} don enter every bathroom for this house!`, 3.4); };
    A.openMenu('LUXURY BATHROOM', 'For all the bathrooms in this house', () => A.bathT.BATH_PARTS.flatMap(([k, n, s, g]) => { const t = now()[k] || 0, out = []; if (t < 1) out.push({ name: `Silver ${n.toLowerCase()}`, sub: 'Polished silver, grey marble', btn: `Buy ${A.naira(s)}`, act: buy(k, n, 1, s) }); if (t < 2) out.push({ name: `Gold ${n.toLowerCase()}`, sub: 'Gold finish, black and white marble', btn: `Buy ${A.naira(g)}`, act: buy(k, n, 2, g) }); if (t === 2) out.push({ name: `Gold ${n.toLowerCase()}`, sub: 'You have this already. The best!', btn: 'Yours', off: 1, act: () => {} }); return out; })); }
  const thumbCss = (it, px) => { const a = it.at || H.atlas; if (!a || it.ti == null) return ''; const c = a.cols, r = a.rows || Math.ceil(H.cat.length / c), x = it.ti % c, y = Math.floor(it.ti / c);
    return `background:url(${A.assetUrl(a.file)}) ${-x * px}px ${-y * px}px/${c * px}px ${r * px}px no-repeat`; };

  // ---------------------------------------------------------------- buying
  function order(id, house, via) {
    if (!H.cat.length) { loadCat(); return { ok: false, msg: 'The store is still opening. Try again small time.' }; }
    const it = H.by[id], hs = A.houses().find(h => h.id === house); if (!it) return { ok: false, msg: 'We no get that one again.' }; if (!hs) return { ok: false, msg: 'That house is not yours.' };
    if (L().boxes.length >= 60) return { ok: false, msg: 'You get 60 boxes wey you never open. Open some first.' };
    const cost = via === 'app' ? appTotal(it) : it.price;
    if (!A.pay(cost)) return { ok: false, msg: `You need ${A.naira(cost)} for this.` };
    L().boxes.push([id, house, Date.now() + (via === 'app' ? DELIVER_MS : SHOP_MS), via === 'app' ? 'door' : 'in']); A.save(true); boxesChanged();
    const msg = via === 'app' ? `Order placed! The ${it.name.toLowerCase()} go reach your door in about 3 minutes.` : `Paid! Your ${it.name.toLowerCase()} go dey wait inside ${hs.short} soon.`;
    A.toast(msg, 4.5); return { ok: true, msg };
  }
  const ready = b => b[2] <= Date.now();
  function boxesChanged() { H.dirty = 1; }

  // boxes at the door (outside): a model and an E spot each, until you carry them in
  function outsideBoxes() {
    for (const o of H.out) { A.scene.remove(o.mesh); A.delDoor(o.door); } H.out.length = 0;
    const by = {}; L().boxes.forEach((b, i) => { if (b[3] === 'door' && ready(b)) (by[b[1]] = by[b[1]] || []).push(i); });
    for (const [house, list] of Object.entries(by)) {
      const at = A.doorOut(house); if (!at) continue;
      list.forEach((bi, k) => { const sx = Math.cos(at.ry), sz = -Math.sin(at.ry), fx = Math.sin(at.ry), fz = Math.cos(at.ry), off = 1.8 + (k % 4) * 1.3, row = Math.floor(k / 4) * 1.3,   // beside the path to the door, not on it
        x = at.x + sx * off + fx * (.6 + row), z = at.z + sz * off + fz * (.6 + row), b = L().boxes[bi], it = H.by[b[0]];
        const rec = { mesh: new THREE.Group(), door: { x, z, r: 1.5, label: () => A.carrying && A.carrying() ? '' : `Lift the box (${it ? it.name : 'furniture'})`, act: () => carryIn(b, rec, at) } };
        rec.mesh.position.set(x, A.ground ? A.ground(x, z) : 0, z); rec.mesh.scale.setScalar(BOX_S); rec.mesh.rotation.y = at.ry + (k % 2 ? .3 : -.2); A.scene.add(rec.mesh); A.addDoor(rec.door); H.out.push(rec);
        boxModel().then(m => { rec.mesh.add(m.clone(true)); }).catch(() => {}); });
    }
  }
  // you bend, lift the box and walk it to your door in your arms; inside, you put it down (the lifting itself: boxLift in game.js)
  function carryIn(b, rec, at) { if (!L().boxes.includes(b)) return; if (!A.lift) return putIn(b); const hs = A.houses().find(h => h.id === b[1]);
    H.carry = b; A.lift({ mesh: rec.mesh, model: () => boxModel().then(m => { const o = m.clone(true); o.scale.setScalar(BOX_S); return o; }), door: at,
      took: () => { rec.mesh.visible = false; A.toast(`E heavy small! Carry am enter ${hs ? hs.short : 'your house'}.`, 3); }, lost: () => { H.carry = null; H.dirty = 1; A.toast('You drop the box. E still dey by your door.', 3); } }); }
  function putIn(b) { if (!b || !L().boxes.includes(b)) return; b[3] = 'in'; A.save(true); boxesChanged(); }
  // you walked in with a box in your arms: it goes on the floor
  function arrived(ctx) { const b = H.carry; if (!b || ctx.host || b[1] !== ctx.house) return; H.carry = null; putIn(b); if (A.lower) A.lower(); }

  // ---------------------------------------------------------------- inside your house
  const roomsOf = (info, fl) => (info ? info.rooms.filter(r => r[0] === fl && r[2] !== 'stair' && r[2] !== 'void') : []);
  const small = ctx => ctx.kind === 'flat' || ctx.kind === 'let';   // one floor without a plan of rooms
  function inside(ctx, x, z) {
    if (small(ctx)) { const b = ctx.R.bounds; return x > b.x0 + .05 && x < b.x1 - .05 && z > b.z0 + .05 && z < b.z1 - .05; }
    for (const r of ctx.rooms) if (x > r[3] + .02 && x < r[5] - .02 && z > r[4] + .02 && z < r[6] - .02) return true; return false;
  }
  const cellOf = (G, base, x, z) => { const i = Math.floor((x - G.x0) / G.CS), j = Math.floor((z - G.z0) / G.CS); return i < 1 || j < 1 || i >= G.gw - 1 || j >= G.gd - 1 ? 1 : base[j * G.gw + i]; };
  function stamp(G, I) { const it = I.it, c = Math.cos(I.r), s = Math.sin(I.r), hw = it.w / 2 - .06, hd = it.d / 2 - .06, ex = Math.abs(c * hw) + Math.abs(s * hd), ez = Math.abs(s * hw) + Math.abs(c * hd);
    const i0 = Math.max(0, Math.floor((I.x - ex - G.x0) / G.CS)), i1 = Math.min(G.gw - 1, Math.floor((I.x + ex - G.x0) / G.CS)), j0 = Math.max(0, Math.floor((I.z - ez - G.z0) / G.CS)), j1 = Math.min(G.gd - 1, Math.floor((I.z + ez - G.z0) / G.CS));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = G.x0 + (i + .5) * G.CS - I.x, dz = G.z0 + (j + .5) * G.CS - I.z, lx = dx * c - dz * s, lz = dx * s + dz * c; if (Math.abs(lx) <= hw && Math.abs(lz) <= hd) G.grid[j * G.gw + i] = 1; } }
  function restamp(ctx, skip = null) { const G = ctx.R.grid; if (!G || !ctx.base) return; G.grid.set(ctx.base); for (const I of ctx.items) if (I !== skip && solid(I.it)) stamp(G, I); ctx.acts = 0; }
  const inRect = (I, x, z, pad = 0) => { const c = Math.cos(I.r), s = Math.sin(I.r), dx = x - I.x, dz = z - I.z; return Math.abs(dx * c - dz * s) < I.it.w / 2 - .04 + pad && Math.abs(dx * s + dz * c) < I.it.d / 2 - .04 + pad; };
  function canPlace(ctx, I, x, z, r) {
    if (I.it.kind === 'wall') { const q = SU.onWall(ctx.R.dress, I.it, x, z); return !!q && Math.hypot(q.x - x, q.z - z) < .06 && !ctx.items.some(O => O !== I && O.it.kind === 'wall' && Math.hypot(O.x - x, O.z - z) < (O.it.w + I.it.w) / 2 && Math.abs(Math.sin(O.r - q.r)) < .1); }
    const it = I.it, c = Math.cos(r), s = Math.sin(r), hw = it.w / 2 - .05, hd = it.d / 2 - .05, nu = Math.max(1, Math.ceil(hw * 2 / .2)), nv = Math.max(1, Math.ceil(hd * 2 / .2)), G = ctx.R.grid;
    const keep = ctx.kind === 'let' && solid(it) ? [ctx.R.marks.spawn, ctx.R.marks.exit].filter(Boolean) : [];   // the doorway stays free
    for (let a = 0; a <= nu; a++) for (let b = 0; b <= nv; b++) { const lu = -hw + 2 * hw * a / nu, lv = -hd + 2 * hd * b / nv, px = x + lu * c + lv * s, pz = z - lu * s + lv * c;
      if (!inside(ctx, px, pz) || keep.some(m => Math.hypot(m.x - px, m.z - pz) < .4)) return false;
      if (!solid(it)) continue;
      if (G && cellOf(G, ctx.base, px, pz)) return false;
      for (const O of ctx.items) if (O !== I && solid(O.it) && inRect(O, px, pz)) return false; }
    return true;
  }
  async function spawn(ctx, rec, fix = false) {
    const it = H.by[rec[0]]; if (!it) return null; if (it.kind === 'set') return spawnSet(ctx, rec, it); let tpl; try { tpl = await model(it.id); } catch (e) { return null; } if (H.cur !== ctx) return null; H.tpl.set(it.id, tpl);
    const o = tpl.clone(true); o.position.set(rec[2], yOf(it), rec[3]); o.rotation.y = rec[4]; ctx.R.homeG.add(o);
    const I = { id: it.id, it, o, x: rec[2], z: rec[3], r: rec[4], fl: rec[1], fix }; o.traverse(m => { m.userData.home = I; }); ctx.items.push(I); restamp(ctx, DM.drag && DM.drag.I); if (it.suite) hung(ctx); return I;
  }
  // a floor, curtains or wall frames for one room: built to the size of that room
  async function spawnSet(ctx, rec, it) { const D = ctx.R.dress, r = D && IN.roomAt(D, rec[2], rec[3]); if (!r) return null; let q; try { q = await SU.set(it.id, D, r); } catch (e) { console.warn('set', e); return null; } if (H.cur !== ctx) return null;
    const I = { id: it.id, it, o: q.g, x: r2((r.x0 + r.x1) / 2), z: r2((r.z0 + r.z1) / 2), r: 0, fl: rec[1], room: r.id, parts: q.parts }; ctx.R.homeG.add(q.g); ctx.items.push(I); hung(ctx); return I; }
  const wallOf = (ctx, x, z, ax) => (ctx.R.walls || []).filter(w => w.alongX === ax && Math.abs((ax ? w.cz : w.cx) - (ax ? z : x)) < .45 && Math.abs((ax ? w.cx : w.cz) - (ax ? x : z)) < w.len / 2 + .1).sort((a, b) => a.len - b.len)[0] || null;
  // what hangs on a wall goes down with it when you look in from above; the lamps, fans and pictures the house came with make room for yours
  function hung(ctx) { const D = ctx.R.dress; ctx.hang = []; if (!D) return; const top = new Set(), pics = new Set(), W = [];
    for (const I of ctx.items) { const rm = I.room || (I.it.kind === 'ceil' && (IN.roomAt(D, I.x, I.z) || {}).id); if (I.it.kind === 'ceil') top.add(rm); if (I.it.kind === 'wall') { W.push(I); ctx.hang.push([I.o, wallOf(ctx, I.x, I.z, Math.abs(Math.cos(I.r)) > .5)]); } if (I.parts) { if (/frames$/.test(I.id)) pics.add(rm); for (const [o, x, z, ax] of I.parts) ctx.hang.push([o, wallOf(ctx, x, z, ax)]); } }
    const m = new THREE.Matrix4(), p = new THREE.Vector3(), O = new THREE.Matrix4().makeScale(0, 0, 0), gone = (x, y, z) => { const r = IN.roomAt(D, x, z), id = r && r.id; return (y > 2.9 && top.has(id)) || (y > 1 && y < 2.6 && (pics.has(id) || W.some(I => Math.hypot(I.x - x, I.z - z) < I.it.w / 2 + .6))); };
    for (const f of D.fans) f.off = gone(f[0], 3.4, f[2]);
    for (const g of D.high.children) { if (!g.isInstancedMesh || (D.blades || []).includes(g) || g.geometry.type === 'CircleGeometry') continue; const B = g.userData.all || (g.userData.all = g.instanceMatrix.array.slice()); for (let i = 0; i < g.count; i++) { m.fromArray(B, i * 16); if (!g.geometry.boundingBox) g.geometry.computeBoundingBox(); g.geometry.boundingBox.getCenter(p).applyMatrix4(m); g.setMatrixAt(i, gone(p.x, p.y, p.z) ? O : m); } g.instanceMatrix.needsUpdate = true; } }
  function hangTick(ctx) { for (const [o, w] of ctx.hang || []) { const v = !w || !ctx.R.sims || w.k > .5; if (o.visible !== v) o.visible = v; } }
  // where you can sit on a piece: found once per model by looking straight down on it (seat height, 38 to 58 cm); the backrest is the
  // highest side, and you face away from it. A bed: the top of the mattress.
  const SEATS = new Map(), _rc = new THREE.Raycaster(), _dn = new THREE.Vector3(0, -1, 0);
  function seatsOf(it, tpl) {
    if (SEATS.has(it.id)) return SEATS.get(it.id); const out = []; SEATS.set(it.id, out); tpl.updateMatrixWorld(true);
    const inv = tpl.matrixWorld.clone().invert(), topAt = (x, z) => { _rc.set(new THREE.Vector3(x, 2.4, z).applyMatrix4(tpl.matrixWorld), _dn); const h = _rc.intersectObject(tpl, true)[0]; return h ? h.point.clone().applyMatrix4(inv).y : 0; };
    if (it.use === 'sleep') { const ys = []; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) ys.push(topAt(i * it.w * .12, j * it.d * .12)); ys.sort((a, b) => a - b); out.push({ bed: 1, x: 0, z: 0, y: ys[12] }); return out; }
    const C = .1, nx = Math.max(1, Math.round(it.w / C)), nz = Math.max(1, Math.round(it.d / C)), Y = []; const cx = i => (i + .5) * it.w / nx - it.w / 2, cz = j => (j + .5) * it.d / nz - it.d / 2;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) Y.push(topAt(cx(i), cz(j)));
    const at = (i, j) => (i < 0 || j < 0 || i >= nx || j >= nz ? 0 : Y[j * nx + i]), ok = (i, j) => { const y = at(i, j); return y > .36 && y < .6; }, seen = new Set();
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { if (seen.has(j * nx + i) || !ok(i, j)) continue; const q = [[i, j]]; seen.add(j * nx + i);
      for (let k = 0; k < q.length; k++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = q[k][0] + a, v = q[k][1] + b, id = v * nx + u; if (u >= 0 && v >= 0 && u < nx && v < nz && !seen.has(id) && ok(u, v)) { seen.add(id); q.push([u, v]); } }
      if (q.length < 7) continue; const i0 = Math.min(...q.map(c => c[0])), i1 = Math.max(...q.map(c => c[0])), j0 = Math.min(...q.map(c => c[1])), j1 = Math.max(...q.map(c => c[1])), W = (i1 - i0 + 1) * it.w / nx, D = (j1 - j0 + 1) * it.d / nz; if (Math.min(W, D) < .24) continue;
      const side = f => { let s = 0, n = 0; for (const c of q) for (let r = 1; r <= 3; r++) { const [a, b] = f(c, r); if (q.some(k => k[0] === a && k[1] === b)) continue; s = Math.max(s, at(a, b)); n++; } return n ? s : 0; };
      const sd = [[0, 1, side(([a, b], r) => [a, b - r])], [0, -1, side(([a, b], r) => [a, b + r])], [1, 0, side(([a, b], r) => [a - r, b])], [-1, 0, side(([a, b], r) => [a + r, b])]]; let best = sd[0]; for (const s of sd) if (s[2] > best[2] + .06) best = s;   // the side with the backrest (behind you)
      const [fx, fz] = best, along = fz ? W : D, k = Math.max(1, Math.min(3, Math.round(along / .72))), xm = (cx(i0) + cx(i1)) / 2, zm = (cz(j0) + cz(j1)) / 2, dp = fz ? D : W, b = Math.max(-dp / 2 + .17, -.3);
      const ys = q.map(c => at(c[0], c[1])).sort((a, b) => a - b), y = ys[Math.floor(ys.length * .6)];
      for (let n = 0; n < k; n++) { const u = ((n + .5) / k - .5) * along; out.push({ x: xm + (fz ? u : fx * b), z: zm + (fz ? fz * b : u), y, fx, fz, n: q.length }); } }
    return out;
  }
  function actSpots(ctx) {   // sit on the chairs and sofas, sleep on the beds you put down (visitors only sit)
    ctx.acts = 1; const R = ctx.R; R.spots = (R.spots || []).filter(s => !s.act2); if (!A.doAct) return;
    for (const I of ctx.items) { const u = I.it.use, q = ctx.kind === 'let' && A.letUse(I, !ctx.host || ctx.host.fam); if (q) { const d = I.it.d / 2 + .38, x = I.x + Math.sin(I.r) * d, z = I.z + Math.cos(I.r) * d, sp = addSpot(ctx, !R.free || R.free(x, z) ? { x, z } : R.nearFree(x, z), q[0], () => q[1]({ x, y: .9, z, yaw: I.r + Math.PI }), 1.1); if (sp) sp.act2 = 1; }
      if (!u || (u === 'tv' && I.id !== 'gaming_setup') || (u === 'sleep' && ctx.host && !ctx.host.fam)) continue; if (u === 'shisha') { const h = I.hub && I.hub.model === I.o ? I.hub : (I.hub = A.shisha().hub(R.scene, { model: I.o, id: I.id })), sp = addSpot(ctx, { x: I.x, z: I.z }, `Smoke shisha (${h.n} pipe${h.n > 1 ? 's' : ''})`, () => A.smoke(h, ctx.host), Math.max(I.it.w, I.it.d) / 2 + .6); if (sp) sp.act2 = 1; continue; } const c = Math.cos(I.r), s = Math.sin(I.r), W = (x, z) => ({ x: I.x + x * c + z * s, z: I.z - x * s + z * c });
      for (const S of seatsOf(I.it, H.tpl.get(I.id) || I.o)) { const p = W(S.x, S.z);
        if (S.bed) { const h = W(0, -1), dir = { x: h.x - I.x, z: h.z - I.z }, sides = [W(I.it.w / 2 + .42, 0), W(-I.it.w / 2 - .42, 0), W(0, I.it.d / 2 + .42)], at = sides.find(q => !R.free || R.free(q.x, q.z)) || (R.nearFree ? R.nearFree(sides[0].x, sides[0].z) : sides[0]);
          for (const q of sides) if (!R.free || R.free(q.x, q.z)) { const sp = addSpot(ctx, q, 'Sleep', () => A.doAct({ kind: 'bed', x: p.x, z: p.z, y: S.y, dir, len: I.it.d - .16, at: q }), 1); if (sp) sp.act2 = 1; } void at; continue; }
        const f = { x: S.fx * c + S.fz * s, z: -S.fx * s + S.fz * c }, fr = { x: p.x + f.x * .62, z: p.z + f.z * .62 }, open = !R.free || R.free(fr.x, fr.z), at = open ? fr : R.nearFree ? R.nearFree(p.x - f.x * .5, p.z - f.z * .5) : fr;
        const sp = addSpot(ctx, at, 'Sit down', () => A.doAct({ kind: 'sit', x: p.x, z: p.z, y: S.y, yaw: Math.atan2(f.x, f.z), at, soft: open }), .8); if (sp) sp.act2 = 1; } }
  }
  // the seats of one piece where it stands now (src/restosale.js)
  function seatsAt(I) { const c = Math.cos(I.r), s = Math.sin(I.r); return seatsOf(I.it, H.tpl.get(I.id) || I.o).filter(S => !S.bed).map(S => ({ x: I.x + S.x * c + S.z * s, z: I.z - S.x * s + S.z * c, y: S.y, fx: S.fx * c + S.fz * s, fz: -S.fx * s + S.fz * c })); }
  function saveLayout(ctx) {
    if (ctx.host) return;
    const l = L(), keep = (l.deco[ctx.house] || []).filter(r => r[1] !== ctx.fl);
    l.deco[ctx.house] = keep.concat(ctx.items.filter(I => !I.fix).map(I => [I.id, ctx.fl, r2(I.x), r2(I.z), Math.round(I.r * 1000) / 1000])).slice(0, MAX_ITEMS); A.save(true);
  }
  function addSpot(ctx, at, label, act, r = 1.4) { if (!at) return null; const s = { x: at.x, z: at.z, r, label, act, home: true }; ctx.R.spots = ctx.R.spots || []; ctx.R.spots.push(s); return s; }
  function prep(R, ctx) {
    if (!R.homeInit) { R.homeInit = true; R.homeG = new THREE.Group(); R.scene.add(R.homeG); if (!small(ctx)) { R.scene.background = new THREE.Color(0xc9dcea); R.camDist = 3.0; const b = R.cam; if (b) R.cam = { ...b, x0: b.x0 + .55, x1: b.x1 - .55, z0: b.z0 + .55, z1: b.z1 - .55 }; }   /* the camera stays in front of the curtains */ }
    if (R.grid && !R.homeBase) R.homeBase = R.grid.grid.slice();
    for (const o of [...R.homeG.children]) R.homeG.remove(o);
    R.spots = (R.spots || []).filter(s => !s.home);
    Object.assign(ctx, { R, items: [], boxes: [], base: R.homeBase || null, rooms: roomsOf(ctx.info, ctx.fl) });
    if (R.grid && ctx.base) R.grid.grid.set(ctx.base);
    H.cur = ctx; const M = R.marks || {}; if (ctx.kind === 'let' && !ctx.host) settle(ctx.house);
    if (!small(ctx)) {
      IN.dress(R, ctx.info, ctx.fl, ctx.host ? ctx.host.paint : L().paint[ctx.house]); if (ctx.kind === 'est' && A.villaDress) A.villaDress(R, ctx.p, ctx.fl);
      R.label = ctx.kind === 'shop' ? ctx.name : `${ctx.name} · ${ctx.fl === 0 ? 'downstairs' : ctx.fl === 1 ? 'upstairs' : ctx.fl === 3 ? 'private floor' : 'top floor'}`;
      if (ctx.fl === 0 && M.door) addSpot(ctx, M.door, 'Go outside', () => leave(), 1.5);
      { const k = ctx.rooms.find(r => r[2] === 'kitchen'); if (k && A.cook && (!ctx.host || ctx.host.fam) && ctx.kind !== 'shop') { const cx = (k[3] + k[5]) / 2, cz = (k[4] + k[6]) / 2; addSpot(ctx, R.nearFree ? R.nearFree(cx, cz) : { x: cx, z: cz }, 'Kitchen: cook, eat, pack food', () => A.cook(), 1.8); } }
      if (M.up) addSpot(ctx, M.up, 'Go upstairs', () => enterEst(ctx.p, ctx.fl + 1, 'down', ctx.host), 1.3);
      if (M.down) addSpot(ctx, M.down, 'Go downstairs', () => enterEst(ctx.p, ctx.fl - 1, 'up', ctx.host), 1.3);
      // the lift to the private floor (src/lux.js)
      const Lp = ctx.fl === 3 ? { at: M.lift } : ctx.info.lifts && ctx.info.lifts[ctx.fl]; if (Lp) { M.lift = Lp.at; if (ctx.fl !== 3) R.homeG.add(Lp.mesh || (Lp.mesh = A.luxKit().liftMesh(Lp))); addSpot(ctx, Lp.at, 'Take the lift', () => liftMenu(ctx), 1.1); }
      if (ctx.fl === 3) { A.luxSpots(M, (m, label, act, r) => addSpot(ctx, m, label, act, r), ctx.host); for (const [id, x, z, r] of A.LUX.fixed) spawn(ctx, [id, 3, x, z, r], true); }
    }
    if (A.bathSpots && ctx.kind !== 'shop') A.bathSpots(ctx, ctx.kind === 'est' && ctx.fl !== 3 ? bathFit(ctx) : [], (at, label, act, r) => addSpot(ctx, at, label, act, r));
    drawWords(ctx); arrived(ctx);
    for (const rec of (ctx.host ? ctx.host.deco : L().deco[ctx.house] || [])) if (rec[1] === ctx.fl) spawn(ctx, rec);   // a visitor sees the owner's things, never their own
    if (ctx.fl === 0 && !ctx.host) insideBoxes(ctx);
    H.ui.arr.hidden = !!R.visit;   // a visitor does not move the host's furniture
  }
  function liftMenu(ctx) { const N = ['Ground floor', 'Upstairs', 'Top floor'], S = ['Parlour, kitchen and the front door', 'Bedrooms', 'The lounge at the top'], rows = []; for (const fl of [3, 2, 1, 0]) if (fl === 3 || (ctx.info0.lifts[fl])) rows.push({ f: fl, no: fl === 3 ? 'P' : fl ? String(fl) : 'G', name: fl === 3 ? 'Private floor' : N[fl], what: fl === 3 ? 'Wardrobe room, beauty, spa, cinema, bar, gym, study' : S[fl], act: () => { A.closeMenu(); enterEst(ctx.p, fl, 'lift', ctx.host); } }); A.openLift(ctx.name, ctx.fl, rows); }
  // a house's plan with its lift: a clean stretch of wall in the hall of each floor, kept free of pictures
  function withLift(info) { if (!info || info.lifts) return info; info.lifts = {}; const K = A.luxKit(); for (const fl of new Set(info.rooms.map(r => r[0]))) { const q = K.liftPlace(info, fl); if (!q) continue; info.lifts[fl] = q; info.open = info.open.concat([[fl, q.side === 'N' || q.side === 'S' ? 'x' : 'z', q.c, q.u - .95, q.u + .95, 0, 2.7, 'lift', 0, [[q.room, q.side]]]]); } return info; }
  // boxes waiting inside: in front of the door, one beside the other
  function insideBoxes(ctx) {
    for (const b of ctx.boxes) { ctx.R.homeG.remove(b.mesh); const i = ctx.R.spots.indexOf(b.spot); if (i >= 0) ctx.R.spots.splice(i, 1); } ctx.boxes = [];
    const list = L().boxes.filter(b => b[1] === ctx.house && b[3] === 'in' && ready(b)); if (!list.length) return;
    const M = ctx.R.marks || {}, d = M.door || ctx.R.marks && ctx.R.marks.spawn || { x: 0, z: 0, yaw: 0 }, fx = Math.sin(d.yaw || 0), fz = Math.cos(d.yaw || 0);
    list.forEach((b, k) => { const it = H.by[b[0]], off = (k - (list.length - 1) / 2) * 1.35; let x = d.x + fx * 2.1 + fz * off, z = d.z + fz * 2.1 - fx * off;
      if (ctx.R.nearFree) { const q = ctx.R.nearFree(x, z); x = q.x; z = q.z; }
      const mesh = new THREE.Group(); mesh.position.set(x, 0, z); mesh.scale.setScalar(BOX_S); mesh.rotation.y = (d.yaw || 0) + (k % 2 ? .25 : -.15); ctx.R.homeG.add(mesh); boxModel().then(m => mesh.add(m.clone(true))).catch(() => {});
      const B = { b, mesh, x, z }; B.spot = addSpot(ctx, { x, z }, `Open the box (${it ? it.name : 'furniture'})`, () => openBox(ctx, B), 1.5); ctx.boxes.push(B); });
  }
  function openBox(ctx, B) {
    const l = L(), i = l.boxes.indexOf(B.b); if (i < 0) return; l.boxes.splice(i, 1);
    const id = B.b[0]; (l.store[ctx.house] = l.store[ctx.house] || []).push(id); A.save(true);
    ctx.R.homeG.remove(B.mesh); const si = ctx.R.spots.indexOf(B.spot); if (si >= 0) ctx.R.spots.splice(si, 1); ctx.boxes.splice(ctx.boxes.indexOf(B), 1);
    A.toast('You open the box. Now put am where you want!', 3); dmStart({ place: id, at: { x: B.x, z: B.z } });
  }
  // the owner moved something while you are there: put their house in order again
  function hostSet(d) { const c = H.cur; if (!c || !c.host || A.room() !== c.R || c.host.n !== d.n) return; const k = JSON.stringify([d.deco, d.paint, d.words, d.bath]); if (k === c.host.key) return; c.host.deco = d.deco; c.host.paint = d.paint; c.host.words = d.words || []; c.host.bath = A.bathT.bathOk(d.bath); c.host.key = k; prep(c.R, c); }
  async function enterEst(p, fl = 0, at = null, host = null) {
    if (A.busy()) return; await Promise.all([loadCat(), loadInt()]).catch(() => {}); const info0 = withLift(H.int && H.int[p.st]), info = info0 && fl === 3 ? A.LUX : info0;
    if (!info) { A.toast('Your house no open now. Try again small time.'); return; }
    const R = await A.intGet(fl === 3 ? 'int_lux' : `int_est_${p.st}_${fl}`, fl === 3 ? 'The lift dey go up…' : fl ? null : 'Opening your house…'); if (!R) return;
    if (fl !== 3 && info.lifts[fl]) (R.marks = R.marks || {}).lift = info.lifts[fl].at; if (typeof at === 'string' && !(R.marks && R.marks[at])) at = null;   // where you step out of the lift
    if (DM.on) dmEnd(); const hs = A.houses().find(h => h.id === p.id);
    const ctx = { kind: 'est', house: p.id, p, st: p.st, fl, info, info0, name: host ? `${host.n}'s house (${p.id})` : hs ? hs.short : 'Your house', host };
    R.visit = host ? host.n : '';
    R.onEnter = () => { R.onEnter = null; prep(R, ctx); };   // (goRoom calls it once the room is yours, under the fade)
    A.goRoom(R, at || 'door', fl === 0 && !at ? (host ? `Welcome to ${host.n}'s house. Feel at home!` : L().boxes.some(b => b[1] === p.id && b[3] === 'in' && ready(b)) ? 'Welcome home! Your furniture box dey wait for you.' : 'Welcome home!') : null);
  }
  // your restaurant: one big hall with its kitchen, empty when you buy it
  async function enterResto(host = null) {   // (host: the friend you visit, with their things)
    if (A.busy() || (!host && !L().resto)) return; await loadCat().catch(() => {}); const R = await A.intGet('int_resto', host ? `Going in to ${host.n}…` : 'Opening your restaurant…'); if (!R) return; if (DM.on) dmEnd(); R.visit = host ? host.n : '';
    const ctx = { kind: 'shop', house: 'resto', p: null, st: 'RESTO', fl: 0, info: RESTO, info0: RESTO, name: host ? `${host.n}'s restaurant` : 'Your restaurant', host }; R.onEnter = () => { R.onEnter = null; prep(R, ctx); };
    const empty = !(L().deco.resto || []).length; A.goRoom(R, 'door', host ? `Welcome to ${host.n}'s restaurant. Sit down at a table to order.` : L().boxes.some(b => b[1] === 'resto' && b[3] === 'in' && ready(b)) ? 'Your box dey wait for you inside.' : empty ? 'Your own restaurant! Order cooker, tables and more: Naija Home on your phone, or press Arrange, then Buy more.' : 'Welcome, Oga! Business time.');
  }
  function restoMenu() { const l = L(); if (l.resto) return enterResto();
    A.openMenu('EKO FOOD PLAZA', 'A restaurant of your own: a big hall, kitchen, store and toilet. It comes empty: you buy the cooker, tables and signs and arrange it your way. Then cook, open the door, and customers come, eat and pay you.', [{ hero: ['resto'], tags: ['Big hall', 'Kitchen', 'Store', 'Toilet'] }, { name: 'Your own restaurant', sub: 'Yours for good · up to 200 customers a day', btn: `Buy · ${A.naira(RESTO_PRICE)}`, off: A.cash() < RESTO_PRICE, act: () => { if (L().resto || !A.pay(RESTO_PRICE)) return; L().resto = 1; A.save(true); A.closeMenu(); A.toast('Congratulations! You be restaurant owner now. 🍲', 4); if (A.bought) A.bought(); enterResto(); } }]); }
  function enterFlat(R, host = null) { Promise.all([loadCat()]).then(() => { if (A.room() !== R) return; if (!R.grid) return; prep(R, { kind: 'flat', house: 'flat', fl: 0, info: null, name: 'Your flat', host }); }).catch(() => {}); }
  function enterLet(R, house, name, host = null) { R.onEnter = () => { R.onEnter = null; prep(R, { kind: 'let', house, fl: 0, info: null, name, host }); }; }
  // where you get up in the morning: beside the first bed of that house
  function bedSide(R, house) { settle(house); const r = (L().deco[house] || []).find(r => H.by[r[0]] && H.by[r[0]].use === 'sleep'); if (!r) return null; const c = Math.cos(r[4]), s = Math.sin(r[4]), d = H.by[r[0]].w / 2 + .45; for (const k of [1, -1]) { const x = r[2] + c * d * k, z = r[3] - s * d * k; if (R.free(x, z)) return { x, z, yaw: r[4] + PI2 * k }; } return null; }
  function leave() { const ctx = H.cur; if (!ctx) return; if (DM.on) dmEnd(); const o = ctx.kind === 'est' ? A.estOut(ctx.p) : ctx.kind === 'shop' ? A.doorOut('resto') : null; H.cur = null; H.ui.arr.hidden = true; if (o) A.leaveRoom(o); }

  // ---------------------------------------------------------------- writing on the walls: [floor, x, y, z, side, text, colour, letters, size, light]
  const YAW = { N: 0, S: Math.PI, W: Math.PI / 2, E: -Math.PI / 2 };
  function drawWords(ctx) { for (const w of ctx.words || []) if (w.o.parent) { w.o.parent.remove(w.o); w.o.material.map.dispose(); w.o.material.dispose(); w.o.geometry.dispose(); } ctx.words = []; if (!ctx.R.dress) return; for (const rec of (ctx.host ? ctx.host.words || [] : L().words[ctx.house] || [])) if (rec[0] === ctx.fl) addWord(ctx, rec); }
  function addWord(ctx, rec) {
    const [, x, y, z, side, text, col, f, sz, glow] = rec, { t, k } = wordTex(THREE, text, col, f, glow), h = WSIZE[sz] ? WSIZE[sz][1] : .42, m = glow ? new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: .85 });
    m.polygonOffset = true; m.polygonOffsetFactor = -2; const o = new THREE.Mesh(new THREE.PlaneGeometry(h * k, h), m); o.renderOrder = 2; o.rotation.y = YAW[side] || 0; const ax = side === 'N' || side === 'S';
    // it hangs on its wall, so it goes down with the wall when you look in from above
    const w = (ctx.R.walls || []).filter(w => w.alongX === ax && Math.abs((ax ? w.cz : w.cx) - (ax ? z : x)) < .3 && Math.abs((ax ? w.cx : w.cz) - (ax ? x : z)) < w.len / 2 + .1).sort((a, b) => a.len - b.len)[0], P = w ? w.o : ctx.R.homeG; o.position.set(x, y - (w ? w.o.position.y : 0), z); P.add(o);
    const W = { rec, o, w: h * k, h }; o.userData.word = W; ctx.words.push(W); return W; }
  function wordAt(e) { floorAt(e); const ctx = H.cur, h = ray.intersectObjects((ctx.words || []).filter(w => !w.o.parent || w.o.parent.visible).map(w => w.o), false)[0]; return h ? h.object.userData.word : null; }
  function writeAt(e) {
    const ctx = H.cur, w = DM.write; if (!ctx || !ctx.R.dress) return; const old = wordAt(e); if (old) { DM.word = old; ui(); return; } floorAt(e); const h = IN.pick(ctx.R, ray); if (!h || !h.side || !h.p) { if (DM.word) { DM.word = null; ui(); } return; }
    const list = L().words[ctx.house] = L().words[ctx.house] || [], mv = DM.word, text = mv ? mv.rec[5] : w.design ? '@' + w.design : cleanWall(w.text); if (!text) { A.toast('Type your words first, or pick a design.', 2.5); return; }
    if (!mv && badWall(text)) { A.toast('That word no fit go for wall. Write something better.', 3); return; } if (!mv && list.length >= WMAX) { A.toast(`One house fit carry ${WMAX} writings. Remove one first.`, 3); return; }
    const [, , , , , , c, f, sz, gl] = mv ? mv.rec : [0, 0, 0, 0, 0, 0, w.c, w.f, w.s, w.g ? 1 : 0], { t, k } = wordTex(THREE, text, c, f, 0); t.dispose(); const hh = WSIZE[sz][1], r = h.room, ax = h.side === 'N' || h.side === 'S', half = hh * k / 2 + .06, a0 = (ax ? r.x0 : r.z0) + half, a1 = (ax ? r.x1 : r.z1) - half;
    if (a1 < a0) { A.toast('Too long for this wall. Use a smaller size.', 2.6); return; } const u = Math.min(a1, Math.max(a0, ax ? h.p.x : h.p.z)), y = Math.min(3.1 - hh / 2, Math.max(.2 + hh / 2, h.p.y)), out = .014, dx = h.side === 'W' ? out : h.side === 'E' ? -out : 0, dz = h.side === 'N' ? out : h.side === 'S' ? -out : 0;
    const rec = [ctx.fl, r2(ax ? u : h.p.x) + dx, r2(y), r2(ax ? h.p.z : u) + dz, h.side, text, c, f, sz, gl].map(v => typeof v === 'number' ? Math.round(v * 1000) / 1000 : v); if (mv) wordOff(mv, true); list.push(rec); DM.word = addWord(ctx, rec); if (A.thud) A.thud(.3); A.save(); ui();
  }
  function wordOff(w, quiet) { const ctx = H.cur, list = L().words[ctx.house] || [], i = list.indexOf(w.rec); if (i >= 0) list.splice(i, 1); if (!list.length && !quiet) delete L().words[ctx.house]; ctx.words.splice(ctx.words.indexOf(w), 1); if (w.o.parent) w.o.parent.remove(w.o); w.o.material.map.dispose(); w.o.material.dispose(); if (DM.word === w) DM.word = null; if (!quiet) { A.save(); ui(); } }

  // ---------------------------------------------------------------- design mode
  const DM = { on: false, sel: null, drag: null, pan: null, f: { x: 0, z: 0 }, yaw: 0, pitch: .98, dist: 9, pts: new Map(), pinch: null, keep: null, mark: null };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitV = new THREE.Vector3();
  function floorAt(e) { const r = A.canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, A.camera); return ray.ray.intersectPlane(plane, hitV) ? { x: hitV.x, z: hitV.z } : null; }
  function pickAt(e) { const ctx = H.cur; if (!ctx) return null; const r = A.canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, A.camera);
    const hits = ray.intersectObjects(ctx.R.homeG.children, true); for (const h of hits) { const I = h.object.userData.home; if (I && !I.fix && I.it.kind !== 'set' && I.o.visible && ctx.items.includes(I)) return I; } return null; }
  function markFor(I) { if (!DM.mark) { DM.mark = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2fbf71, transparent: true, opacity: .35, depthWrite: false })); DM.mark.renderOrder = 3; }
    const m = DM.mark; if (!I) { if (m.parent) m.parent.remove(m); return; } if (m.parent !== H.cur.R.homeG) H.cur.R.homeG.add(m);
    m.scale.set(I.it.w + .12, 1, I.it.d + .12); m.position.set(I.o.position.x, .02, I.o.position.z); m.rotation.y = I.o.rotation.y; m.material.color.set(I.bad ? 0xe03131 : 0x2fbf71); }
  function select(I) { DM.sel = I; markFor(I); ui(); }
  function nearValid(ctx, I, x, z, r) { if (I.it.kind === 'wall') { const q = SU.onWall(ctx.R.dress, I.it, x, z); return q && canPlace(ctx, I, q.x, q.z, q.r) ? q : null; } if (canPlace(ctx, I, x, z, r)) return { x, z }; for (let d = .25; d < 8; d += .25) for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (canPlace(ctx, I, px, pz, r)) return { x: px, z: pz }; } return null; }
  async function placeNew(id, at) {
    const ctx = H.cur; if (!ctx) return; const it = H.by[id]; if (!it) return; if (ctx.items.filter(I => !I.fix).length >= MAX_ITEMS) { A.toast('The house don full! Pack something away first.'); return; }
    if (!stored(ctx.house).includes(id)) return;
    if (Object.values(L().deco).reduce((a, x) => a + x.length, 0) >= MAX_ALL) { A.toast(`You don put ${MAX_ALL} pieces for all your houses. Pack something away first.`, 3.5); return; }
    if ((it.kind === 'set' || it.kind === 'wall') && !ctx.R.dress) { A.toast('This one is made for the estate houses.', 3); return; }
    if (it.kind === 'set') { const rm = IN.roomAt(ctx.R.dress, at.x, at.z); if (!rm) { A.toast('Move the picture to the room you want first.', 3); return; } const from = takeStored(id, ctx.house); if (from == null) return; const part = id.split('_')[1], old = ctx.items.find(I => I.room === rm.id && I.id.split('_')[1] === part); if (old) unset(old, true);
      const I = await spawnSet(ctx, [id, ctx.fl, (rm.x0 + rm.x1) / 2, (rm.z0 + rm.z1) / 2, 0], it); if (!I) { putStored(id, from); return; } saveLayout(ctx); if (A.thud) A.thud(.5); ui(); return; }
    const probe = { it, x: 0, z: 0, r: DM.yaw }, r = Math.round(probe.r / (Math.PI / 4)) * (Math.PI / 4); const q = nearValid(ctx, probe, at.x, at.z, r);
    if (!q) { A.toast('No space for am here. Clear small space or try another room.', 3); return; }
    const from = takeStored(id, ctx.house); if (from == null) return; const I = await spawn(ctx, [id, ctx.fl, r2(q.x), r2(q.z), it.kind === 'wall' ? q.r : r]); if (!I) { putStored(id, from); return; } saveLayout(ctx); select(I); DM.f = { x: q.x, z: q.z };
  }
  function unset(I, quiet) { const ctx = H.cur, i = ctx.items.indexOf(I); if (i < 0) return; if (!putStored(I.id, ctx.house)) { A.toast('Your store don full.', 3); return; } ctx.items.splice(i, 1); ctx.R.homeG.remove(I.o); hung(ctx); if (!quiet) { saveLayout(ctx); ui(); A.toast(`${I.it.name} dey your store now.`, 2.2); } }
  const setsHere = () => { const ctx = H.cur, D = ctx.R.dress, r = D && IN.roomAt(D, DM.f.x, DM.f.z); return r ? ctx.items.filter(I => I.room === r.id) : []; };
  function packSel() { const ctx = H.cur, I = DM.sel; if (!ctx || !I) return; if (!putStored(I.id, ctx.house)) { A.toast('Your store don full. Sell something for Tokunbo Market first.', 3); return; } ctx.items.splice(ctx.items.indexOf(I), 1); ctx.R.homeG.remove(I.o); select(null); restamp(ctx); if (I.it.suite) hung(ctx); saveLayout(ctx); A.toast(`${I.it.name} packed into your store. You fit bring am out for any of your houses.`, 2.4); }
  function turnSel(d = 1) { const ctx = H.cur, I = DM.sel; if (!ctx || !I || I.it.kind === 'wall') return; const nr = I.r + d * Math.PI / 4; restamp(ctx, I); const q = nearValid(ctx, I, I.x, I.z, nr);
    if (!q || Math.hypot(q.x - I.x, q.z - I.z) > 1.2) { A.toast('E no fit turn there. Move am small first.', 2.2); restamp(ctx); return; }
    Object.assign(I, { x: q.x, z: q.z, r: nr }); I.o.position.set(q.x, I.o.position.y, q.z); I.o.rotation.y = nr; restamp(ctx); markFor(I); saveLayout(ctx); ui(); }
  // any angle: the slider under the buttons. It turns where it stands; if a wall is in the way it stays at the last angle that fits
  function turnTo(deg) { const ctx = H.cur, I = DM.sel; if (!ctx || !I) return; const nr = Math.round(deg * Math.PI / 180 * 1000) / 1000; restamp(ctx, I); const ok = canPlace(ctx, I, I.x, I.z, nr); if (ok) { I.r = nr; I.o.rotation.y = nr; } restamp(ctx); I.bad = !ok; markFor(I); I.bad = false; return ok; }
  function dmStart(opt = {}) {
    const ctx = H.cur; if (!ctx || DM.on) return; DM.on = true; ctx.R.sims = true; const P = A.player; DM.keep = { x: P.x, z: P.z, yaw: P.yaw };
    DM.f = opt.at ? { ...opt.at } : { x: P.x, z: P.z }; DM.yaw = A.camState.yaw + Math.PI; DM.dist = small(ctx) ? 6.5 : 9; DM.pitch = small(ctx) ? 1.1 : .98;
    const rig = A.rigRoot(); if (rig) rig.visible = false; H.ui.dm.hidden = false; H.ui.arr.hidden = true; document.body.classList.add('homedm'); if (small(ctx)) hideHigh(ctx, true);
    select(null); if (opt.place) placeNew(opt.place, DM.f); else ui();
  }
  function dmEnd() {
    const ctx = H.cur; if (!DM.on) return; DM.on = false; DM.paint = null; DM.undo = null; DM.write = DM.word = null; DM.drag = DM.pan = DM.pinch = null; DM.pts.clear(); select(null);
    if (ctx) { ctx.R.sims = false; for (const I of ctx.items) if (I.ly) { I.o.position.y -= I.ly; I.ly = 0; } for (const w of ctx.R.walls || []) { w.k = 1; w.o.scale.y = 1; w.o.visible = true; } if (small(ctx)) hideHigh(ctx, false); restamp(ctx); saveLayout(ctx);
      const P = A.player, k = DM.keep || { x: P.x, z: P.z, yaw: P.yaw }, q = ctx.R.nearFree ? ctx.R.nearFree(k.x, k.z) : k; Object.assign(P, { x: q.x, z: q.z, yaw: k.yaw, speed: 0 }); A.camState.yaw = k.yaw; }
    const rig = A.rigRoot(); if (rig) rig.visible = true; H.ui.dm.hidden = true; H.ui.arr.hidden = !ctx || !!ctx.R.visit; document.body.classList.remove('homedm');
  }
  // the flat has a ceiling and lamps: hidden while you arrange (you look in from above)
  function hideHigh(ctx, on) { if (on) { ctx.hid = []; ctx.R.scene.traverse(o => { if (!o.isMesh || ctx.R.homeG === o.parent || o.userData.home) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); if (bb.min.y > 2.2 && o.visible) { o.visible = false; ctx.hid.push(o); } }); }
    else { for (const o of ctx.hid || []) o.visible = true; ctx.hid = null; } }
  function cam() {
    if (!DM.on || !H.cur) return false; const R = H.cur.R, b = R.bounds || { x0: -20, x1: 20, z0: -20, z1: 20 };
    DM.f.x = Math.max(b.x0, Math.min(b.x1, DM.f.x)); DM.f.z = Math.max(b.z0, Math.min(b.z1, DM.f.z));
    DM.low = (DM.low || 0) + ((DM.write || DM.paint ? 1 : 0) - (DM.low || 0)) * .1; const pit = DM.pitch + (.4 - DM.pitch) * DM.low, t = new THREE.Vector3(DM.f.x, .3 + .5 * DM.low, DM.f.z), cp = Math.cos(pit), dist = DM.dist + (Math.min(DM.dist, 6.5) - DM.dist) * DM.low;   // writing looks at the walls from lower down
    A.camera.position.set(t.x + Math.sin(DM.yaw) * cp * dist, t.y + Math.sin(pit) * dist, t.z + Math.cos(DM.yaw) * cp * dist); A.camera.lookAt(t);
    if (A.camera.fov !== 50) { A.camera.fov = 50; A.camera.updateProjectionMatrix(); }
    const dt = Math.min(.05, (performance.now() - (DM.pt || 0)) / 1000); DM.pt = performance.now(); for (const I of H.cur.items) { const up = DM.drag && DM.drag.I === I && DM.drag.moved ? .2 : 0, ly = I.ly || 0; if (!up && !ly) { if (I.o.rotation.z) I.o.rotation.z = 0; continue; } I.vy = up ? 0 : (I.vy || 0) + 9 * dt; let n = up ? ly + (up - ly) * Math.min(1, dt * 11) : Math.max(0, ly - I.vy * dt); if (!up && n <= 0) { I.vy = 0; n = 0; if (A.thud) A.thud(Math.min(1, I.it.w * I.it.d)); } I.o.position.y += n - ly; I.ly = n; I.o.rotation.z = up ? Math.sin(performance.now() / 170) * .012 : 0; }
    A.player.x = DM.f.x; A.player.z = DM.f.z;   // the walls between the camera and this spot drop
    return true;
  }
  function onDown(e) {
    if (!DM.on) return; e.preventDefault(); try { H.ui.pad.setPointerCapture(e.pointerId); } catch (_) {}
    DM.pts.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button });
    if (DM.pts.size === 2) { if (DM.drag && !DM.drag.moved && !DM.drag.was) { restamp(H.cur); select(null); } DM.drag = DM.pan = null; const [a, c] = [...DM.pts.values()]; DM.pinch = { d: Math.hypot(a.x - c.x, a.y - c.y), ang: Math.atan2(c.y - a.y, c.x - a.x), dist: DM.dist, yaw: DM.yaw }; return; }
    if (DM.paint || DM.write) { DM.pan = { x: e.clientX, y: e.clientY, f: { ...DM.f }, yaw: DM.yaw, rot: e.button === 2 || e.shiftKey, moved: false }; return; }
    const I = pickAt(e), f = floorAt(e);
    if (I && f && e.button !== 2) { const was = DM.sel === I; select(I); restamp(H.cur, I); DM.drag = { I, ox: f.x - I.x, oz: f.z - I.z, x: I.x, z: I.z, moved: false, was }; return; }
    DM.pan = { x: e.clientX, y: e.clientY, f: { ...DM.f }, yaw: DM.yaw, rot: e.button === 2 || e.shiftKey, moved: false };
  }
  function onMove(e) {
    if (!DM.on) return; const p = DM.pts.get(e.pointerId); if (!p) return; p.x = e.clientX; p.y = e.clientY;
    if (DM.pinch && DM.pts.size >= 2) { const [a, c] = [...DM.pts.values()], d = Math.hypot(a.x - c.x, a.y - c.y), ang = Math.atan2(c.y - a.y, c.x - a.x);
      DM.dist = Math.max(4, Math.min(16, DM.pinch.dist * DM.pinch.d / Math.max(20, d))); DM.yaw = DM.pinch.yaw - (ang - DM.pinch.ang); return; }
    const D = DM.drag;
    if (D) { const f = floorAt(e); if (!f) return; let nx = Math.round((f.x - D.ox) * 20) / 20, nz = Math.round((f.z - D.oz) * 20) / 20; D.moved = true; if (D.I.it.kind === 'wall') { const q = SU.onWall(H.cur.R.dress, D.I.it, nx, nz); if (!q) return; nx = q.x; nz = q.z; D.I.r = D.I.o.rotation.y = q.r; }
      D.I.o.position.set(nx, D.I.o.position.y, nz); D.I.bad = !canPlace(H.cur, D.I, nx, nz, D.I.r); D.nx = nx; D.nz = nz; markFor(D.I); return; }
    const P = DM.pan; if (!P) return; const dx = e.clientX - P.x, dy = e.clientY - P.y; if (Math.abs(dx) + Math.abs(dy) > 4) P.moved = true;
    if (P.rot) { DM.yaw = P.yaw - dx * .008; return; }
    const k = DM.dist / Math.max(300, innerHeight) * 1.7, sy = Math.sin(DM.yaw), cy = Math.cos(DM.yaw);
    DM.f.x = P.f.x - (dx * cy + dy * sy) * k; DM.f.z = P.f.z - (-dx * sy + dy * cy) * k;
  }
  function onUp(e) {
    if (!DM.on) return; DM.pts.delete(e.pointerId); if (DM.pts.size < 2) DM.pinch = null;
    const D = DM.drag; if (D) { DM.drag = null; const ctx = H.cur, I = D.I;
      if (D.moved && I.bad && D.nx != null && I.it.kind !== 'wall') { const s = nearValid(ctx, I, D.nx, D.nz, I.r); if (s && Math.hypot(s.x - D.nx, s.z - D.nz) <= 1.01) { D.nx = s.x; D.nz = s.z; I.bad = false; I.o.position.set(s.x, I.o.position.y, s.z); } }   // a little off: it settles in the nearest free spot
      if (D.moved && !I.bad && D.nx != null) { I.x = D.nx; I.z = D.nz; saveLayout(ctx); if (I.it.suite) hung(ctx); } else if (D.moved) { I.o.position.set(I.x, I.o.position.y, I.z); A.toast('E no fit stay there. Find free floor.', 2); }
      I.bad = false; restamp(ctx); markFor(I); return; }
    if (DM.paint || DM.write) { if (DM.pan && !DM.pan.moved) { if (DM.write) writeAt(e); else paintAt(e); } DM.pan = null; return; }
    if (DM.pan && !DM.pan.moved && !pickAt(e)) select(null); DM.pan = null;
  }
  // painting: pick a colour and a finish, then tap a wall (that wall) or the floor (the whole room)
  function paintAt(e) {
    const ctx = H.cur, p = DM.paint; if (!ctx || !ctx.R.dress) return; floorAt(e); const h = IN.pick(ctx.R, ray); if (!h) return;
    const all = L().paint, P = all[ctx.house] = all[ctx.house] || {}, k = `${ctx.fl}:${h.room.id}`, old = { ...P }, v = p.c + p.f, whole = !h.side || p.all;
    if (whole) { for (const q of Object.keys(P)) if (q === k || q.startsWith(k + ':')) delete P[q]; if (p.c) P[k] = v; } else if (p.c) P[k + ':' + h.side] = v; else delete P[k + ':' + h.side];
    if (Object.keys(P).length > 160) { all[ctx.house] = old; A.toast('Too many colours for one house. Paint whole rooms.', 3); return; }
    DM.undo = (DM.undo || []).slice(-19); DM.undo.push([ctx.house, old]); if (!Object.keys(P).length) delete all[ctx.house]; IN.repaint(ctx.R.dress, all[ctx.house]); A.save(); ui();
  }
  function paintUndo() { const ctx = H.cur, u = (DM.undo || []).pop(); if (!u || !ctx || u[0] !== ctx.house) return; const all = L().paint; if (Object.keys(u[1]).length) all[u[0]] = u[1]; else delete all[u[0]]; IN.repaint(ctx.R.dress, all[u[0]]); A.save(); ui(); }
  function onWheel(e) { if (!DM.on) return; e.preventDefault(); DM.dist = Math.max(4, Math.min(16, DM.dist * (e.deltaY > 0 ? 1.1 : .91))); }

  // ---------------------------------------------------------------- the buttons
  const CSS = `body:has(.iph) #homeArr{visibility:hidden}#homeArr{position:fixed;right:max(14px,env(safe-area-inset-right));top:calc(50% - 100px);z-index:14;background:#F2B705;color:#0E1014;border:0;border-radius:14px;padding:10px 14px;font:800 15px "Barlow Semi Condensed",system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.35)}
#homeDM{position:fixed;inset:0;z-index:9;touch-action:none}
body.homedm #touch,body.homedm #mmWrap,body.homedm #prompt,body.homedm #lookhint,body.homedm #xhair,body.homedm #speedo{display:none!important}body.homedm .toast{top:calc(132px + var(--st,0px))}#homeDM .pad{position:absolute;inset:0;touch-action:none}
#homeDM .dock{position:absolute;left:50%;transform:translateX(-50%);bottom:max(14px,env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:center;gap:8px;width:96vw;pointer-events:none}#homeDM .dock>*{pointer-events:auto}
#homeDM .bar{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;max-width:96vw}
#homeDM .bar button{background:rgba(14,16,20,.88);color:#fff;border:1px solid rgba(255,255,255,.18);border-radius:12px;padding:10px 14px;font:700 15px "Barlow Semi Condensed",system-ui,sans-serif;min-width:64px}
#homeDM .bar button.ok{background:#2fbf71;color:#08130c;border:0}#homeDM .bar button:disabled{opacity:.4}
#homeDM .hint{position:absolute;top:max(12px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);background:rgba(14,16,20,.75);color:#fff;border-radius:10px;padding:6px 12px;font:600 13px system-ui,sans-serif;white-space:nowrap;max-width:94vw;overflow:hidden;text-overflow:ellipsis}
#homeDM .store{display:flex;gap:8px;overflow-x:auto;max-width:94vw;padding:6px;background:rgba(14,16,20,.82);border-radius:14px}
#homeDM .store.paint{flex-direction:column;gap:6px;align-items:center;overflow:visible}#homeDM .store.paint .fins,#homeDM .store.paint .sws{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;max-width:620px}#homeDM .store.paint .fin{width:auto;padding:6px 11px;border-radius:9px;background:rgba(255,255,255,.14);color:#fff;font-size:13px}#homeDM .store.paint .fin.on{background:#F2B705;color:#0E1014}#homeDM .store.paint .sw{width:32px;height:32px;border-radius:50%;padding:0;border:2px solid rgba(255,255,255,.35);font-size:16px}#homeDM .store.paint .sw.on{border-color:#F2B705;box-shadow:0 0 0 2px #F2B705}#homeDM .store.paint .pn{color:#fff;font:600 12px system-ui,sans-serif}
#homeDM .cats{display:flex;gap:6px;overflow-x:auto;max-width:94vw;scrollbar-width:none}#homeDM .cats .fin{flex:0 0 auto;border:0;padding:7px 12px;border-radius:99px;background:rgba(14,16,20,.86);color:#fff;font:700 14px "Barlow Semi Condensed",system-ui,sans-serif}#homeDM .cats .fin.on{background:#F2B705;color:#0E1014}
@media (max-width:560px) and (orientation:portrait){#homeDM .hint{top:calc(max(12px,env(safe-area-inset-top)) + 70px);white-space:normal;text-align:center;width:max-content;max-width:86vw}#homeDM .bar{gap:6px}#homeDM .bar button{padding:9px 11px;font-size:14px;min-width:0}}
@media (max-height:520px),(max-width:560px){#homeDM .store.paint .fins,#homeDM .store.paint .sws{flex-wrap:nowrap;justify-content:flex-start;overflow-x:auto;max-width:min(620px,90vw);padding:2px;scrollbar-width:none}#homeDM .store.paint .fin,#homeDM .store.paint .sw{flex:0 0 auto}#homeDM .store.paint .pn{display:none}}
#homeDM .store input[type=text]{width:min(420px,86vw);box-sizing:border-box;border:0;border-radius:9px;padding:9px 12px;font:600 16px system-ui,sans-serif;color:#111;background:#fff}#homeDM .ang{display:flex;align-items:center;gap:10px;color:#fff;font:700 14px system-ui,sans-serif;padding:4px 8px}#homeDM .ang input{width:min(320px,48vw);height:28px;accent-color:#F2B705}#homeDM .ang output{min-width:42px;text-align:right}#homeDM .ang.no output{color:#ff8a80}#homeDM .store b{display:block;color:#b4532a;font-size:11px}#homeDM .store button{flex:0 0 auto;width:84px;background:#fff;border:0;border-radius:10px;padding:4px;font:600 11px system-ui,sans-serif;color:#111}#homeDM .store i{display:block;width:76px;height:76px;margin:0 auto 2px}`;
  { const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); }
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  H.ui = {};
  H.ui.arr = el('button', null, '🛋 Arrange'); H.ui.arr.id = 'homeArr'; H.ui.arr.type = 'button'; H.ui.arr.hidden = true; H.ui.arr.addEventListener('click', e => { e.stopPropagation(); dmStart(); }); H.ui.arr.addEventListener('pointerdown', e => e.stopPropagation());
  H.ui.dm = el('div'); H.ui.dm.id = 'homeDM'; H.ui.dm.hidden = true; H.ui.pad = el('div', 'pad'); H.ui.hint = el('div', 'hint'); H.ui.store = el('div', 'store'); H.ui.bar = el('div', 'bar');
  H.ui.dock = el('div', 'dock'); H.ui.cats = el('div'); H.ui.cats.hidden = true; H.ui.dock.append(H.ui.cats, H.ui.store, H.ui.bar); H.ui.dm.append(H.ui.pad, H.ui.hint, H.ui.dock); document.body.append(H.ui.arr, H.ui.dm);
  H.ui.pad.addEventListener('pointerdown', onDown); H.ui.pad.addEventListener('pointermove', onMove); for (const ev of ['pointerup', 'pointercancel']) H.ui.pad.addEventListener(ev, onUp);
  H.ui.pad.addEventListener('wheel', onWheel, { passive: false }); H.ui.pad.addEventListener('contextmenu', e => e.preventDefault());
  for (const ev of ['pointerdown', 'pointerup', 'click', 'touchstart']) for (const n of [H.ui.bar, H.ui.store, H.ui.cats]) n.addEventListener(ev, e => e.stopPropagation(), { passive: ev !== 'touchstart' });
  let storeOpen = false;
  function ui() {
    if (!H.cur) return; const sel = DM.sel, st = stored(H.cur.house);
    H.ui.hint.textContent = sel ? `${sel.it.name}: drag to move it` : (A.touch() ? 'Drag the floor to look around · two fingers to turn and zoom · tap a piece to pick it' : 'Drag the floor to look around · right-drag to turn · wheel to zoom · click a piece to pick it');
    H.ui.bar.textContent = '';
    const b = (t, fn, cls, off) => { const x = el('button', cls || null, t); x.type = 'button'; x.disabled = !!off; x.addEventListener('click', e => { e.stopPropagation(); fn(); }); H.ui.bar.append(x); return x; };
    if (storeOpen === 'store' && !st.length) storeOpen = false; H.ui.cats.hidden = true;
    if (DM.paint) { const p = DM.paint; storeOpen = false; H.ui.hint.textContent = p.c ? 'Tap a wall to paint it · tap the floor to paint the whole room · drag to look around' : 'Tap a wall or the floor to put back the first colour';
      b(p.all ? '▣ Whole room' : '▢ One wall', () => { p.all = !p.all; ui(); }); b('↶ Undo', paintUndo, null, !(DM.undo && DM.undo.length)); b('✓ Finish painting', () => { DM.paint = null; ui(); }, 'ok');
      const W = H.ui.store, sl = W.querySelector('.sws'), sx = sl ? sl.scrollLeft : 0; W.textContent = ''; W.hidden = false; const row = el('div', 'fins'); FINISHES.forEach((n, i) => { const x = el('button', 'fin' + (p.f === i && p.c ? ' on' : ''), n); x.type = 'button'; x.addEventListener('click', e => { e.stopPropagation(); p.f = i; if (!p.c) p.c = PAINTS[0][1]; ui(); }); row.append(x); });
      const sw = el('div', 'sws'); for (const [n, c] of [...PAINTS, ['First colour', '']]) { const x = el('button', 'sw' + (p.c === c ? ' on' : '')); x.type = 'button'; x.title = n; x.setAttribute('aria-label', n); if (c) x.style.background = '#' + c; else x.textContent = '↺'; x.addEventListener('click', e => { e.stopPropagation(); p.c = c; ui(); }); sw.append(x); }
      const nm = PAINTS.find(q => q[1] === p.c); W.append(row, sw, el('small', 'pn', nm ? `${nm[0]} · ${FINISHES[p.f]}` : 'First colour')); W.classList.add('paint'); sw.scrollLeft = sx; return; }
    if (DM.write) { const w = DM.write, sel = DM.word; storeOpen = false; H.ui.hint.textContent = sel ? 'Tap another place on a wall to move it there' : 'Type or pick a design, then tap a wall';
      if (sel) { b('🗑 Remove', () => wordOff(sel)); b('＋ New one', () => { DM.word = null; ui(); }); } else { b(`Size: ${WSIZE[w.s][0]}`, () => { w.s = (w.s + 1) % WSIZE.length; ui(); }); b(w.g ? '💡 Light: on' : '💡 Light: off', () => { w.g = !w.g; ui(); }); } b('✓ Finish writing', () => { DM.write = DM.word = null; ui(); }, 'ok');
      const W = H.ui.store; W.textContent = ''; W.hidden = !!sel; W.classList.add('paint'); if (sel) return;
      const t = el('input'); t.type = 'text'; t.maxLength = WLEN; t.placeholder = 'Write anything, like: Mama Put Kitchen'; t.value = w.text; t.setAttribute('aria-label', 'Words for the wall'); for (const ev of ['keydown', 'keyup', 'keypress', 'pointerdown']) t.addEventListener(ev, e => { e.stopPropagation(); if (e.key === 'Enter') t.blur(); }); t.addEventListener('input', () => { w.text = t.value; if (w.design) { w.design = ''; for (const q of W.querySelectorAll('.dz.on')) q.classList.remove('on'); } });
      const F = el('div', 'fins'); WLET.forEach(([n], i) => { const x = el('button', 'fin' + (w.f === i && !w.design ? ' on' : ''), n); x.type = 'button'; x.style.font = WLET[i][1].replace(/\d+px/, '14px'); x.addEventListener('click', e => { e.stopPropagation(); w.f = i; w.design = ''; ui(); }); F.append(x); });
      for (const k of Object.keys(DESIGNS)) { const x = el('button', 'fin dz' + (w.design === k ? ' on' : '')), c = el('canvas'); c.width = c.height = 200; c.style.cssText = 'width:24px;height:24px;display:block'; const g = c.getContext('2d'), q = w.design === k ? '0E1014' : 'ffffff'; g.fillStyle = g.strokeStyle = '#' + q; DESIGNS[k](g, q); x.append(c); x.type = 'button'; x.title = k; x.setAttribute('aria-label', k); x.addEventListener('click', e => { e.stopPropagation(); w.design = w.design === k ? '' : k; ui(); }); F.append(x); }
      const S = el('div', 'sws'); for (const [n, c] of PAINTS) { const x = el('button', 'sw' + (w.c === c ? ' on' : '')); x.type = 'button'; x.title = n; x.setAttribute('aria-label', n); x.style.background = '#' + c; x.addEventListener('click', e => { e.stopPropagation(); w.c = c; ui(); }); S.append(x); } W.append(t, F, S); return; }
    H.ui.store.classList.remove('paint');
    b('⟲ Turn', () => turnSel(1), null, !sel || sel.it.kind === 'wall'); b('📦 Pack away', packSel, null, !sel); b(`🧺 Your store (${st.length})`, () => { storeOpen = storeOpen === 'store' ? false : 'store'; ui(); }, null, !st.length);
    if (H.cur.kind === 'est' && !H.cur.host && !sel) b('🛁 Luxury bathroom', bathShop);
    if (H.cur.R.dress && !sel) b('🎨 Paint walls', () => { select(null); DM.paint = { c: PAINTS[16][1], f: 0, all: false }; ui(); }), b('✍️ Write on wall', () => { select(null); storeOpen = false; DM.write = DM.lastW = DM.lastW || { text: '', c: PAINTS[11][1], f: 0, s: 1, g: false, design: '' }; ui(); });
    if (!sel && setsHere().length) b('⬇ Take down', () => A.openMenu('TAKE DOWN', 'What dresses this room goes back to your store', setsHere().map(I => ({ name: I.it.name, sub: 'You can put it in another room', btn: 'Take down', act: () => { A.closeMenu(); unset(I); } }))));
    b('🛒 Buy more', () => { storeOpen = storeOpen === 'shop' ? false : 'shop'; ui(); }); b('✓ Done', dmEnd, 'ok');
    H.ui.store.textContent = ''; H.ui.store.hidden = !storeOpen;
    if (sel && sel.it.kind === 'wall') { storeOpen = false; H.ui.store.hidden = true; return; }
    if (sel) { storeOpen = false; const W = H.ui.store; W.hidden = false; const row = el('div', 'ang'), g = el('input'), o = el('output'), deg = () => ((Math.round(sel.r * 180 / Math.PI) % 360) + 360) % 360; g.type = 'range'; g.min = 0; g.max = 359; g.step = 1; g.value = deg(); g.setAttribute('aria-label', 'Turn to any angle'); o.textContent = deg() + '°';
      g.addEventListener('input', () => { const ok = turnTo(+g.value); o.textContent = g.value + '°'; row.classList.toggle('no', !ok); }); g.addEventListener('change', () => { saveLayout(H.cur); ui(); }); row.append(el('span', null, 'Any angle'), g, o); W.append(row); return; }
    if (storeOpen === 'store') { const seen = {}; for (const id of st) seen[id] = (seen[id] || 0) + 1;
      for (const [id, n] of Object.entries(seen)) { const it = H.by[id]; if (!it) continue; const x = el('button'), im = el('i'); im.style.cssText = thumbCss(it, 76); x.append(im, el('span', null, it.name + (n > 1 ? ` ×${n}` : ''))); x.type = 'button';
        x.addEventListener('click', e => { e.stopPropagation(); storeOpen = false; placeNew(id, { ...DM.f }); }); H.ui.store.append(x); } }
    if (storeOpen === 'shop') { const row = el('div', 'cats'); for (const k of H.cats) { const x = el('button', 'fin' + (DM.cat === k ? ' on' : ''), CAT_NAME[k] || k); x.type = 'button'; x.addEventListener('click', e => { e.stopPropagation(); DM.cat = DM.cat === k ? '' : k; ui(); }); row.append(x); } H.ui.cats.textContent = ''; H.ui.cats.append(row); row.scrollLeft = DM.catX || 0; row.addEventListener('scroll', () => { DM.catX = row.scrollLeft; }); }
    H.ui.cats.hidden = storeOpen !== 'shop';
    if (storeOpen === 'shop') for (const it of H.cat) { if (DM.cat && it.cat !== DM.cat) continue; const x = el('button'), im = el('i'); im.style.cssText = thumbCss(it, 76); x.append(im, el('span', null, it.name), el('b', null, A.naira(appTotal(it)))); x.type = 'button';
      x.addEventListener('click', e => { e.stopPropagation(); const ctx = H.cur; if (!ctx) return;
        A.openMenu(it.name, `${A.naira(appPrice(it))} + ${A.naira(delFee(it))} delivery. The box go reach your door in about 3 minutes. (At the showroom in Ikeja GRA: ${A.naira(it.price)}, no delivery fee.)`,
          [{ hero: [{ css: thumbCss(it, 168) }] }, { name: 'Deliver to this house', sub: ctx.name, btn: `Order · ${A.naira(appTotal(it))}`, off: A.cash() < appTotal(it), act: () => { const r = order(it.id, ctx.house, 'app'); if (r.ok) A.closeMenu(); } }]); });
      H.ui.store.append(x); }
  }

  // ---------------------------------------------------------------- every frame (light work)
  function tick(dt) {
    if (H.cur && !H.cur.acts && !DM.on && H.cur.R && A.room() === H.cur.R) { try { actSpots(H.cur); } catch (e) { H.cur.acts = 1; console.warn('seats', e); } }
    const ctx = H.cur; if (ctx && (A.room() !== ctx.R || A.mode() !== 'interior')) { if (DM.on) dmEnd(); H.cur = null; H.ui.arr.hidden = true; }
    if (H.cur) { IN.tick(H.cur.R, dt); if (H.cur.hang) hangTick(H.cur); }
    if ((H.t -= dt) > 0 && !H.dirty) return; H.t = 1;
    if (!H.catP && (H.warm = (H.warm || 0) + 1) > 12) loadCat();   // the catalogue (7 KB) comes early: names for the delivery news
    const now = Date.now(), l = L();
    for (const b of l.boxes) { const key = b[0] + '|' + b[1] + '|' + b[2]; if (b[2] <= now && !H.seen.has(key)) { H.seen.add(key); if (H.seenInit) { const it = H.by[b[0]], hs = A.houses().find(h => h.id === b[1]);
          A.toast(b[3] === 'door' ? `📦 Delivery! Your ${it ? it.name.toLowerCase() : 'furniture'} don land for the door of ${hs ? hs.short : 'your house'}.` : `📦 Your ${it ? it.name.toLowerCase() : 'furniture'} from the showroom dey inside ${hs ? hs.short : 'your house'}.`, 5); } H.dirty = 1; } }
    H.seenInit = true; tokTick();
    if (H.dirty) { H.dirty = 0; loadCat().then(() => { outsideBoxes(); if (H.cur && H.cur.fl === 0) insideBoxes(H.cur); }).catch(() => {}); }
  }
  function lifeChanged() { H.seen.clear(); H.seenInit = false; H.dirty = 1; }

  // ---------------------------------------------------------------- the NAIJA HOME showroom (Ikeja GRA): every piece on show at its MARK_slot_<id>,
  // a price tag over it, and E in front of it to buy (cheaper than the app, no delivery fee; it waits inside the house you pick)
  function tagTex(it) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
    g.fillStyle = 'rgba(18,16,15,.86)'; g.beginPath(); g.roundRect ? g.roundRect(2, 2, 252, 60, 12) : g.rect(2, 2, 252, 60); g.fill();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f3ece2'; let f = 19; g.font = `600 ${f}px system-ui,sans-serif`;
    while (g.measureText(it.name).width > 232 && f > 12) { f--; g.font = `600 ${f}px system-ui,sans-serif`; } g.fillText(it.name, 128, 20);
    g.fillStyle = '#ffcf6b'; g.font = '800 25px system-ui,sans-serif'; g.fillText(A.naira(it.price), 128, 45);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  function showroom(R) {
    if (R.nhP) return R.nhP;
    R.nhTags = [];
    R.nhP = loadCat().then(() => {
      const G = R.grid;
      for (const [k, m] of Object.entries(R.marks)) {
        if (!k.startsWith('slot_')) continue; const id = k.slice(5), it = H.by[id]; if (!it) continue;
        const I = { it, x: m.x, z: m.z, r: m.yaw || 0 };
        if (G && solid(it)) stamp(G, I);
        model(id).then(tpl => { const o = tpl.clone(true); o.position.set(I.x, it.kind === 'rug' ? RUG_Y : 0, I.z); o.rotation.y = I.r; R.scene.add(o); }).catch(() => {});
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tagTex(it), depthWrite: false, transparent: true })); sp.scale.set(1.25, .31, 1);
        sp.position.set(I.x, (it.kind === 'rug' ? .35 : Math.min(it.h, 2.3)) + .42, I.z); sp.renderOrder = 2; R.scene.add(sp); R.nhTags.push(sp);
        const ext = (it.kind === 'rug' ? .3 : it.d / 2) + .55, p = R.nearFree(I.x + Math.sin(I.r) * ext, I.z + Math.cos(I.r) * ext);
        R.spots.push({ x: p.x, z: p.z, r: 1.15, label: `Buy ${it.name} · ${A.naira(it.price)}`, act: () => shopBuy(id) });
      }
    });
    const tick0 = R.tick, cp = new THREE.Vector3();   // tags fade out when the camera is right on them
    R.tick = dt => { if (tick0) tick0(dt); cp.copy(A.camera.position); for (const sp of R.nhTags) { const d = sp.position.distanceTo(cp), o = Math.min(1, Math.max(0, (d - 1.8) / 1.4)); sp.material.opacity = o; sp.visible = o > .02; } };
    R.nhP.catch(e => { console.warn('showroom', e); R.nhP = null; }); return R.nhP;
  }
  function shopBuy(id) {
    const it = H.by[id], hs = A.houses(); if (!it) return;
    if (!hs.length) { A.toast('You need your own house first: the flat in Mushin, or a house in one of the estates.', 4); return; }
    A.openMenu(it.name, `Showroom price ${A.naira(it.price)}, no delivery fee (in the app: ${A.naira(appTotal(it))}). It go dey inside the house you pick, waiting for you to arrange, in about 5 minutes.`,
      [{ hero: [{ css: thumbCss(it, 168) }] }].concat(hs.map(h => ({ name: h.name, sub: 'Put it inside this house', btn: `Buy · ${A.naira(it.price)}`, off: A.cash() < it.price,
        act: () => { const r = order(id, h.id, 'shop'); if (r.ok) { A.closeMenu(); if (A.sold) A.sold(); } } }))));
  }

  // ---------------------------------------------------------------- Tokunbo Market: second-hand furniture. You sell from your store (the lower the price, the
  // faster it goes) and buy other people's pieces for about half the shop price. Selling (at most 45%) always pays less than buying (at least 50%).
  const TOK_H = 4 * 36e5, TIERS = [['Quick sale', .25, 1.5], ['Fair price', .35, 5], ['High price', .45, 14]], WHO = ['Mama Bisi, Surulere', 'Emeka, Festac', 'Alhaji Sani, Agege', 'Sister Joy, Ikeja', 'Tunde, Yaba', 'Aunty Ronke, Gbagada', 'Chief Obi, Lekki', 'Blessing, Ajah', 'Kunle, Mushin', 'Madam Grace, Apapa'], COND = [['Very clean', .65], ['Good', .58], ['Small scratches', .5]];
  const r500 = v => Math.max(500, Math.round(v / 500) * 500);
  function offers() { const d = Math.floor(Date.now() / TOK_H), out = [], used = new Set(); let s = (d * 7919 + 13) % 2147483647; const R = () => (s = s * 48271 % 2147483647) / 2147483647; for (let i = 0; i < 6; i++) R();
    while (out.length < 10 && used.size < H.cat.length) { const it = H.cat[Math.floor(R() * H.cat.length)], c = COND[Math.floor(R() * 3)], w = WHO[Math.floor(R() * WHO.length)]; if (used.has(it.id)) continue; used.add(it.id); out.push({ k: `${d}:${it.id}`, it, price: r500(it.price * c[1]), fee: r500(50000 + it.price * .02), cond: c[0], who: w }); }
    return { list: out.filter(o => !L().tokb.includes(o.k)), next: (d + 1) * TOK_H, d }; }
  function tokBuy(k, house) { if (!H.cat.length) return { ok: false, msg: 'The market is still opening.' }; const O = offers(), o = O.list.find(x => x.k === k), hs = A.houses().find(h => h.id === house); if (!o) return { ok: false, msg: 'Somebody don buy am already.' }; if (!hs) return { ok: false, msg: 'You need your own house first.' };
    if (L().boxes.length >= 60) return { ok: false, msg: 'Open some of your boxes first.' }; if (!A.pay(o.price + o.fee)) return { ok: false, msg: 'Not enough money' };
    const l = L(); l.tokb = l.tokb.filter(q => q.startsWith(O.d + ':')).concat(k); l.boxes.push([o.it.id, house, Date.now() + DELIVER_MS, 'door']); A.save(true); boxesChanged(); return { ok: true, msg: 'Bought! 📦' }; }
  function tokSell(id, t) { const it = H.by[id], T = TIERS[t], l = L(); if (!it || !T || !stored().includes(id)) return { ok: false, msg: 'That one no dey your store.' }; if (l.tok.length >= 20) return { ok: false, msg: 'You get 20 things for sale already.' };
    if (takeStored(id) == null) return { ok: false, msg: 'That one no dey your store.' }; l.tok.push([id, r500(it.price * T[1]), Math.round(Date.now() + T[2] * 6e4 * (.7 + Math.random() * .6))]); A.save(true); return { ok: true, msg: 'Listed! 🏷️' }; }
  function tokBack(i, id) { const l = L(), q = l.tok[i]; if (!q || q[0] !== id || q[2] <= Date.now()) return { ok: false, msg: 'E don sell already.' }; const h = A.houses()[0]; if (!h || !putStored(id, h.id)) return { ok: false, msg: 'Your store don full.' }; l.tok.splice(i, 1); A.save(true); return { ok: true, msg: 'Back in your store' }; }
  function tokTick() { const l = L(), now = Date.now(); if (!H.cat.length || !l.tok.some(q => q[2] <= now)) return; const done = l.tok.filter(q => q[2] <= now); l.tok = l.tok.filter(q => q[2] > now); let sum = 0; for (const q of done) { const it = H.by[q[0]]; if (it) { const n = Math.min(q[1], r500(it.price * .45)); sum += n; A.earn(n); } }
    A.save(true); A.toast(done.length > 1 ? `🏷️ ${done.length} things sold on Tokunbo Market: ${A.naira(sum)} don enter.` : `🏷️ Your ${(H.by[done[0][0]] || { name: 'item' }).name.toLowerCase()} don sell: ${A.naira(sum)} don enter.`, 4.5); }
  // take a piece out of any of your houses from the phone
  function packFrom(house, i, id) { const D = L().deco[house], r = D && D[i]; if (!r || r[0] !== id) return { ok: false, msg: 'Try again.' }; const ctx = H.cur && H.cur.house === house && H.cur.fl === r[1] ? H.cur : null;
    if (!putStored(id, house)) return { ok: false, msg: 'Your store don full.' }; D.splice(i, 1); if (!D.length) delete L().deco[house];
    if (ctx) { const I = ctx.items.find(q => !q.fix && q.id === id && Math.abs(q.x - r[2]) < .03 && Math.abs(q.z - r[3]) < .03); if (I) { ctx.items.splice(ctx.items.indexOf(I), 1); ctx.R.homeG.remove(I.o); restamp(ctx); } } A.save(true); return { ok: true, msg: 'In your store 🧺' }; }
  function market() { if (!H.cat.length) { loadCat(); return null; } const now = Date.now(), O = offers(), css = it => px => thumbCss(it, px), n = {}; for (const id of stored()) n[id] = (n[id] || 0) + 1; const houses = A.houses();
    return { offers: O.list.map(o => ({ k: o.k, name: o.it.name, css: css(o.it), price: o.price, fee: o.fee, shop: o.it.price, cond: o.cond, who: o.who })), next: Math.max(1, Math.round((O.next - now) / 6e4)), houses: houses.map(h => ({ id: h.id, short: h.short })),
      store: Object.entries(n).filter(([id]) => H.by[id]).map(([id, c]) => ({ id, n: c, name: H.by[id].name, css: css(H.by[id]), tiers: TIERS.map(t => ({ name: t[0], price: r500(H.by[id].price * t[1]), mins: t[2] })) })),
      mine: L().tok.map((q, i) => ({ i, id: q[0], name: (H.by[q[0]] || { name: q[0] }).name, css: H.by[q[0]] ? css(H.by[q[0]]) : () => '', price: q[1] })),
      inHouse: houses.map(h => ({ id: h.id, short: h.short, items: (L().deco[h.id] || []).map((r, i) => ({ i, id: r[0], name: (H.by[r[0]] || { name: r[0] }).name, css: H.by[r[0]] ? css(H.by[r[0]]) : () => '' })) })), here: !!H.cur }; }
  const place = id => { if (!H.cur) return { ok: false, msg: 'Enter your house first' }; if (DM.on) placeNew(id, { ...DM.f }); else dmStart({ place: id }); return { ok: true }; };

  // ---------------------------------------------------------------- the phone app (src/phone.js draws it)
  function app() {
    if (!H.cat.length) { loadCat(); return null; }
    const houses = A.houses(), l = L(), now = Date.now();
    const boxes = l.boxes.map(b => { const it = H.by[b[0]], hs = houses.find(h => h.id === b[1]); return { name: it ? it.name : b[0], house: hs ? hs.short : b[1], mins: Math.max(0, Math.ceil((b[2] - now) / 60000)), where: b[3], ready: b[2] <= now }; });
    return { cats: H.cats.map(k => ({ k, name: CAT_NAME[k] || k })), items: H.cat.map(it => ({ id: it.id, name: it.name, cat: it.cat, shop: it.price, app: appPrice(it), fee: delFee(it), total: appTotal(it), css: px => thumbCss(it, px), w: it.w, d: it.d })),
      houses: houses.map(h => ({ id: h.id, name: h.name, short: h.short })), boxes };
  }
  return { enterLet, bedSide, sweep, has: k => !!H.by[k], market, tokBuy, tokSell, tokBack, packFrom, place, interior: IN, tick, cam, order, enterEst, enterFlat, leave, hostSet, enterResto, restoMenu, seatsAt, here: () => H.cur, drop: () => { H.carry = null; H.dirty = 1; }, where: () => (H.cur && A.room() === H.cur.R ? { kind: H.cur.kind, house: H.cur.house, fl: H.cur.fl, p: H.cur.p } : null), app, lifeChanged, loadCat, showroom, shopBuy, dmStart, dmEnd, active: () => DM.on, busyDM: () => DM.on,
    shopItems: () => H.cat, byId: id => H.by[id], thumbCss, appPrice, delFee, appTotal,
    test: w => { const ctx = H.cur; if (w && w.place && ctx) placeNew(w.place, w.at || { ...DM.f }); if (w && w.drag && ctx) { const I = ctx.items[w.drag.i | 0]; if (I && canPlace(ctx, I, w.drag.x, w.drag.z, I.r)) { restamp(ctx, I); Object.assign(I, { x: w.drag.x, z: w.drag.z }); I.o.position.set(I.x, I.o.position.y, I.z); restamp(ctx); saveLayout(ctx); } }
      return { cur: ctx && { house: ctx.house, fl: ctx.fl, items: ctx.items.map(I => [I.id, r2(I.x), r2(I.z), r2(I.r)]), boxes: ctx.boxes.length, spots: (ctx.R.spots || []).filter(s => s.home).map(s => s.label) }, dm: DM.on, sel: DM.sel && DM.sel.id, f: DM.f, out: H.out.length, outAt: H.out[0] ? { x: r2(H.out[0].mesh.position.x), z: r2(H.out[0].mesh.position.z) } : null, cat: H.cat.length,
        life: { deco: L().deco, store: L().store, boxes: L().boxes.map(b => [b[0], b[1], Math.round((b[2] - Date.now()) / 1000), b[3]]) } }; } };
}
