/* ================= SELLING FOOD IN YOUR OWN RESTAURANT =================
   Cook a pot, open the door, and people come in, sit at the tables you placed, order, wait, eat and pay.
   The server (server/src/resto.js) decides who comes, what they want and what they pay; here they get a body, a way to their
   chair and a plate, and you get a tray in your hands. Nothing to download: bodies of the town, food of src/homelife.js. */
import * as THREE from 'three';

const COOK = ['ind_cooker', 'cooker', 'charcoal_grill'], TABLES = ['cafe_set', 'booth_set', 'dining_4', 'dining_6', 'kitchen_island'];
const CSS = `#rsBtn{position:fixed;right:max(14px,env(safe-area-inset-right));top:calc(50% - 50px);z-index:9;background:#12b76a;color:#06130c;border:0;border-radius:14px;padding:10px 14px;font:800 15px "Barlow Semi Condensed",system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.35)}
#rsHud{position:fixed;left:50%;transform:translateX(-50%);top:max(64px,calc(env(safe-area-inset-top) + 58px));z-index:8;background:rgba(16,19,26,.86);color:#fff6dc;border-radius:999px;padding:7px 16px;font:700 15px "Barlow Semi Condensed",system-ui,sans-serif;white-space:nowrap;pointer-events:none}
#rsHud b{color:#ffd34d}#rsHud i{font-style:normal;color:#6ee7a8}
body.homedm #rsBtn,body.homedm #rsHud{display:none!important}`;

export function createRestoSale(A) {
  const V = new Map();   // the customers on the screen: number -> body
  let S = null, ctx = null, sig = '', t1 = 0, t2 = 0, seats = [], dist = null, G = null, cookAt = null, tray = null, pots = null, want = 0, told = false, pops = [], bodies = null;
  { const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); }
  const mk = (t, id) => { const e = document.createElement(t); e.id = id; e.hidden = true; document.body.append(e); return e; };
  const btn = mk('button', 'rsBtn'), hud = mk('div', 'rsHud'); btn.type = 'button'; btn.textContent = '🍽 Business'; btn.addEventListener('click', e => { e.stopPropagation(); menu(); }); btn.addEventListener('pointerdown', e => e.stopPropagation());
  const D = k => A.DISHES[k].n, low = k => D(k).toLowerCase(), send = o => A.send({ t: 'rs', ...o }), on = () => !!(S && S.on && ctx);
  const stars = r => (1 + r / 25).toFixed(1), ready = k => Math.max(0, (S.st[k] | 0) - S.g.filter(g => g.k === k && g.st !== 'eat').length);

  // ---------------------------------------------------------------- the room: where to cook, where people sit, the way from the door
  function front(I, d = .5) { const s = Math.sin(I.r), c = Math.cos(I.r), q = I.it.d / 2 + d; return { x: I.x + s * q, z: I.z + c * q }; }
  function survey() {
    const R = ctx.R; seats = []; cookAt = null; if (!R.grid) return;
    // how far every free cell is from the door (one sweep for everybody)
    G = R.grid; const { gw, gd, x0, z0, CS } = G, N = gw * gd, ok = new Uint8Array(N); dist = new Int32Array(N).fill(-1);
    for (let j = 1; j < gd - 1; j++) for (let i = 1; i < gw - 1; i++) if (R.free(x0 + (i + .5) * CS, z0 + (j + .5) * CS, .2)) ok[j * gw + i] = 1;
    const M = R.marks.door, c0 = cell(M.x, M.z), q = [c0]; dist[c0] = 0;
    for (let k = 0; k < q.length; k++) for (const s of [1, -1, gw, -gw]) { const n = q[k] + s; if (ok[n] && dist[n] < 0) { dist[n] = dist[q[k]] + 1; q.push(n); } }
    const rc = new THREE.Raycaster(), dn = new THREE.Vector3(0, -1, 0), top = (I, x, z, h = 1.45) => { rc.set(new THREE.Vector3(x, h, z), dn); const p = rc.intersectObject(I.o, true)[0]; return p ? p.point.y : 0; };
    for (const I of ctx.items) {
      if (TABLES.includes(I.id)) for (const s of A.seats(I)) {   // a seat counts when there is a table in front of it and a way to it
        let pl = null; for (const f of [.42, .52, .62, .34]) { const x = s.x + s.fx * f, z = s.z + s.fz * f, y = top(I, x, z); if (y > .6 && y < 1.15) { pl = { x, y: y + .004, z }; break; } }
        const at = pl && near(s.x, s.z, 1.3); if (at) seats.push({ ...s, pl, at, yaw: Math.atan2(s.fx, s.fz) });
      }
    }
    seats.sort((a, b) => a.x - b.x || a.z - b.z);
    const I = COOK.map(k => ctx.items.find(q => q.id === k)).find(Boolean);
    if (I) { const f = front(I, .42), at = R.free(f.x, f.z, .2) ? f : R.nearFree(f.x, f.z); let W = null;
      const s = Math.sin(I.r), c = Math.cos(I.r); for (const u of [-.18, .18, 0, -.32, .32]) for (const w of [.06, 0, .12, -.08]) { const x = I.x + u * c + w * s, z = I.z - u * s + w * c, y = top(I, x, z, 1.32); if (y > .7 && y < 1.12 && (!W || y > W.y + .01)) W = { x, y, z }; }
      if (!W) W = { x: I.x, y: .9, z: I.z }; W.cooker = true; W.yaw = Math.atan2(W.x - at.x, W.z - at.z); cookAt = { at, W, I }; }
    const P = ctx.items.find(q => q.id === 'prep_table'); if (P) { const f = front(P, .42), y = top(P, P.x, P.z); cookAt && (cookAt.pass = { at: R.free(f.x, f.z, .2) ? f : R.nearFree(f.x, f.z), I: P, y: y > .5 ? y : .9 }); }
  }
  const cell = (x, z) => Math.floor((z - G.z0) / G.CS) * G.gw + Math.floor((x - G.x0) / G.CS), mid = c => ({ x: G.x0 + (c % G.gw + .5) * G.CS, z: G.z0 + (Math.floor(c / G.gw) + .5) * G.CS });
  function near(x, z, r) { let b = null, bd = 1e9; const n = Math.ceil(r / G.CS), c = cell(x, z), i0 = c % G.gw, j0 = Math.floor(c / G.gw); for (let j = Math.max(0, j0 - n); j <= Math.min(G.gd - 1, j0 + n); j++) for (let i = Math.max(0, i0 - n); i <= Math.min(G.gw - 1, i0 + n); i++) { const k = j * G.gw + i; if (dist[k] < 0) continue; const p = mid(k), d = Math.hypot(p.x - x, p.z - z); if (d < bd && d <= r) { bd = d; b = k; } } return b == null ? null : { ...mid(b), c: b }; }
  // from a cell down to the door, with the needless corners taken out
  function path(c) {
    const P = [mid(c)]; let k = c, g = 0; while (dist[k] > 0 && g++ < 4000) { let b = k; for (const s of [1, -1, G.gw, -G.gw, G.gw + 1, G.gw - 1, -G.gw + 1, -G.gw - 1]) if (dist[k + s] >= 0 && dist[k + s] < dist[b]) b = k + s; if (b === k) break; k = b; P.push(mid(k)); }
    const clear = (a, b) => { const l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(l / .08); for (let i = 1; i < n; i++) if (dist[cell(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n)] < 0) return false; return true; };
    const O = [P[0]]; let i = 0; while (i < P.length - 1) { let j = Math.min(P.length - 1, i + 60); while (j > i + 1 && !clear(P[i], P[j])) j--; O.push(P[j]); i = j; }
    const d = ctx.R.marks.door; O.push({ x: d.x, z: d.z + .75 }); return O;
  }

  // ---------------------------------------------------------------- the customers
  const SIT = () => A.C2.POSES.sit[0].d;
  function eatClip(id) { const C = A.casts()[id]; if (C._eat !== undefined) return C._eat; try { const s = SIT(), lean = { ...s, LeftUpLeg: [.12, -.2, 1], RightUpLeg: [-.12, -.2, 1], Spine: [0, 1, .16], Spine1: [0, 1, .14], LeftArm: [.3, -.86, .42], LeftForeArm: [-.25, -.12, 1] };
      const dip = { ...lean, RightArm: [-.24, -.8, .56], RightForeArm: [.12, -.12, 1], RightHand: [.05, -.35, 1], Neck: [0, 1, .34], Head: [0, 1, .34] }, bite = { ...lean, RightArm: [-.36, -.62, .7], RightForeArm: [.42, .86, .3], RightHand: [.5, .5, -.5], Neck: [0, 1, .16], Head: [0, 1, .1] };
      C._eat = A.C2.poseClip(A.C2.skeletonInfo(C.tpl), 'npc_eat', [{ t: 0, d: dip }, { t: .5, d: dip }, { t: 1.15, d: bite }, { t: 1.6, d: bite }, { t: 2.3, d: dip }]); } catch (e) { console.warn('eat', id, e); C._eat = null; } return C._eat; }
  function pool() { return A.town().filter(id => { const C = A.casts()[id]; return id !== 'hawker' && C && (C.clips.walk || C.clips.walk2); }); }
  function pick() { const L = pool(); if (!L.length) return null; if (!bodies || !bodies.length) bodies = L.slice().sort(() => Math.random() - .5); const on = new Set([...V.values()].map(v => v.id)); const i = bodies.findIndex(id => L.includes(id) && !on.has(id)); return bodies.splice(Math.max(0, i), 1)[0]; }
  function play(v, clip, sp = 1) { if (!clip) return; const a = v.f.mixer.clipAction(clip); a.reset(); a.timeScale = sp; a.play(); if (v.a && v.a !== a) a.crossFadeFrom(v.a, .3, false); v.a = a; }
  function come(g) {
    const st = seats[g.s]; if (!st) return; const id = pick(); if (!id) return; const C = A.casts()[id], walk = C.clips.walk || C.clips.walk2, way = path(st.at.c).reverse();
    const f = A.person(ctx.R.scene, id, { ...way[0], yaw: Math.PI }, walk, ctx.R.folk); if (!f) return; const v = { i: g.i, k: g.k, id, f, C, walk, st, way, n: 1, ph: 'in', t: 0, yaw: Math.PI, off: (C.off && (C.off.walk || 0)) || 0 }; f.inner.position.y = C.y0 + v.off; v.a = f.mixer.clipAction(walk); V.set(g.i, v);
    if (g.st === 'eat' || g.of - g.ms > 9000) { v.n = way.length; v.f.root.position.set(st.at.x, 0, st.at.z); }   // they were here before you looked
  }
  function sitDown(v) {   // into the chair: the hips on the seat, whatever the length of the legs
    const r = v.f.root, clip = A.castSit(v.id); v.ph = 'sit'; v.t = 0; v.p0 = r.position.clone(); v.y0 = r.rotation.y; v.sitC = clip; const h = hips(v, clip);
    v.p1 = seatAt(v, h, -.16, .01); play(v, clip);
  }
  // (a little back from the table, so no knee goes through it)
  function seatAt(v, h, lo, back) { const s = Math.sin(v.st.yaw), c = Math.cos(v.st.yaw), z = h.z + back; return new THREE.Vector3(v.st.x - (h.x * c + z * s), Math.max(lo, Math.min(.2, v.st.y + .05 - h.y)), v.st.z - (-h.x * s + z * c)); }
  function hips(v, clip) {   // where the hips are in a move, from the feet of the body (looked at on a copy of the pose, then put back)
    const m = new THREE.AnimationMixer(v.f.inner), keep = []; v.f.inner.traverse(b => { if (b.isBone) keep.push([b, b.position.clone(), b.quaternion.clone()]); }); const rest = new Map(); v.C.tpl.traverse(b => { if (b.isBone) rest.set(b.name, b.position); }); for (const [b] of keep) if (rest.has(b.name)) b.position.copy(rest.get(b.name)); m.clipAction(clip).play(); m.setTime(.01); v.f.inner.position.y = v.C.y0; v.f.root.updateMatrixWorld(true);
    let H = null; v.f.inner.traverse(b => { if (!H && b.isBone && /Hips$/.test(b.name)) H = b; }); const p = H ? v.f.root.worldToLocal(H.getWorldPosition(new THREE.Vector3())).multiplyScalar(v.C.sc) : new THREE.Vector3(0, .55, 0); m.stopAllAction(); m.uncacheRoot(v.f.inner); for (const [b, q, r] of keep) { b.position.copy(q); b.quaternion.copy(r); } return p; }
  function getUp(v) { if (v.ph === 'out') return; drop(v, 'bub'); if (v.plate) { v.plate.removeFromParent(); v.plate = null; } const at = v.ph === 'sit' || v.ph === 'eat'; v.ph = 'out'; v.t = 0; v.way = path(at ? v.st.at.c : (near(v.f.root.position.x, v.f.root.position.z, 1.5) || v.st.at).c); v.n = 0; if (at) v.p1 = null; v.f.inner.position.y = v.C.y0 + v.off; play(v, v.walk); }
  const drop = (v, k) => { const s = v[k]; if (!s) return; s.removeFromParent(); if (s.material.map) s.material.map.dispose(); s.material.dispose(); v[k] = null; };
  function gone(v) { drop(v, 'bub'); if (v.plate) v.plate.removeFromParent(); const f = v.f, L = ctx && ctx.R.folk, i = L ? L.indexOf(f) : -1; if (i >= 0) L.splice(i, 1); f.mixer.stopAllAction(); f.mixer.uncacheRoot(f.inner); f.root.removeFromParent(); f.inner.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); V.delete(v.i); }
  // over the head: the dish, and how much patience is left
  function bubble(v, k) {
    const q = Math.ceil(k * 14); if (v.bub && v.bq === q) return; v.bq = q; const T = D(v.k), c = v.cv || (v.cv = document.createElement('canvas')), g = c.getContext('2d'), f = '700 40px "Barlow Semi Condensed",system-ui,sans-serif'; if (!v.bub) { g.font = f; c.width = Math.ceil(g.measureText(T).width) + 96; c.height = 92; }
    const w = c.width; g.clearRect(0, 0, w, 92); g.fillStyle = 'rgba(16,19,26,.88)'; g.beginPath(); g.roundRect ? g.roundRect(2, 2, w - 4, 84, 26) : g.rect(2, 2, w - 4, 84); g.fill();
    g.fillStyle = '#f6f3ec'; g.beginPath(); g.arc(40, 36, 20, 0, 7); g.fill(); g.fillStyle = '#' + A.DISHES[v.k].c.toString(16).padStart(6, '0'); g.beginPath(); g.arc(40, 36, 13, 0, 7); g.fill();
    g.font = f; g.fillStyle = '#fff6dc'; g.textBaseline = 'middle'; g.fillText(T, 72, 38); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(22, 66, w - 44, 9); g.fillStyle = k > .4 ? '#34d17c' : k > .18 ? '#f2b705' : '#f0503c'; g.fillRect(22, 66, (w - 44) * q / 14, 9);
    if (!v.bub) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; v.bub = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false, toneMapped: false })); v.bub.renderOrder = 6; v.bub.scale.set(.3 * w / 92, .3, 1); ctx.R.scene.add(v.bub); } else v.bub.material.map.needsUpdate = true;
  }
  function step(v, dt) {
    const r = v.f.root, g = S && S.g.find(q => q.i === v.i); v.t += dt;
    if (v.ph === 'in' || v.ph === 'out') {
      let go = 1.3 * dt; while (go > 0 && v.n < v.way.length) { const p = v.way[v.n], dx = p.x - r.position.x, dz = p.z - r.position.z, l = Math.hypot(dx, dz); if (l < .02) { v.n++; continue; } const k = Math.min(go, l); r.position.x += dx / l * k; r.position.z += dz / l * k; go -= k; v.yaw = Math.atan2(dx, dz); }
      r.position.y += (0 - r.position.y) * Math.min(1, dt * 8); r.rotation.y = A.lerpA(r.rotation.y, v.yaw, Math.min(1, dt * 9));
      if (v.n >= v.way.length) { if (v.ph === 'out') return gone(v); sitDown(v); }
    } else {
      const k = Math.min(1, v.t / .55), e = k * k * (3 - 2 * k); if (v.p0) { r.position.lerpVectors(v.p0, v.p1, e); r.rotation.y = A.lerpA(v.y0, v.st.yaw, e); if (k >= 1) v.p0 = null; }
      if (g && g.st === 'eat' && v.ph === 'sit' && !v.p0) { v.ph = 'eat'; drop(v, 'bub'); v.plate = A.plate(v.k); v.plate.position.set(v.st.pl.x, v.st.pl.y, v.st.pl.z); v.plate.rotation.y = v.st.yaw; ctx.R.scene.add(v.plate); const c = eatClip(v.id); if (c) { v.p1 = seatAt(v, hips(v, c), -.5, .08); v.p0 = r.position.clone(); v.y0 = r.rotation.y; v.t = 0; play(v, c); } }
      if (v.ph === 'eat' && g && v.plate && v.plate.userData.food) { const l = Math.max(.12, Math.min(1, (g.by - performance.now()) / 13000)); v.plate.userData.food.scale.set(.5 + .5 * l, l, .5 + .5 * l); }
      if (g && g.st !== 'eat') { bubble(v, Math.max(0, (g.by - performance.now()) / g.of)); if (v.bub) v.bub.position.set(v.st.x, 1.62 + Math.sin(v.t * 2.2) * .015, v.st.z); }
    }
  }
  function pop(v, n, tip) { const p = v.f.root.position, s = A.plateSign(`+${A.naira(n)}${tip ? '  tip!' : ''}`, '#34d17c', .2); s.material.depthTest = false; s.position.set(p.x, 1.6, p.z); ctx.R.scene.add(s); pops.push({ s, t: 0 }); }

  // ---------------------------------------------------------------- your hands: a tray with the plates
  function setTray() {
    const L = on() ? S.g.filter(g => g.st === 'tray').map(g => g.k) : [], k = L.join(); if (tray && tray.k === k) return; if (tray) tray.o.removeFromParent(); tray = null; if (!L.length || !ctx) return;
    const o = new THREE.Group(), m = new THREE.Mesh(new THREE.CylinderGeometry(.25, .235, .018, 40), A.trayMat || (A.trayMat = new THREE.MeshStandardMaterial({ color: 0x3a2417, roughness: .45 }))); m.castShadow = true; o.add(m); const r = new THREE.Mesh(new THREE.TorusGeometry(.25, .008, 8, 48).rotateX(Math.PI / 2), m.material); r.position.y = .012; o.add(r);
    L.forEach((d, i) => { const p = A.plate(d), a = i * 2.094 + .5, q = L.length > 1 ? .125 : 0; p.scale.setScalar(L.length > 1 ? .78 : 1); p.position.set(Math.sin(a) * q, .01, Math.cos(a) * q); o.add(p); }); ctx.R.scene.add(o); tray = { k, o };
  }
  function arms() { if (!tray || !ctx || A.room() !== ctx.R) return; const p = A.player, f = new THREE.Vector3(Math.sin(p.yaw), 0, Math.cos(p.yaw)), h = new THREE.Vector3(p.x, 1.03, p.z).addScaledVector(f, .4); tray.o.position.copy(h); tray.o.rotation.y = p.yaw; A.hold(h, .24); }
  // the pots with ready food, on the steel table (or nothing to see when there is none)
  function setPots() {
    const P = cookAt && cookAt.pass, L = S && P ? Object.keys(S.st).filter(k => S.st[k] > 0).slice(0, 4) : [], k = L.join() + '|' + (P ? P.I.x + ',' + P.I.z + ',' + P.I.r : ''); if (pots && pots.k === k && pots.o.parent) return; if (pots) pots.o.removeFromParent(); pots = null; if (!L.length || !ctx) return;
    const o = new THREE.Group(); L.forEach((d, i) => { const q = A.pot(.13, .15, d); q.position.set((i - (L.length - 1) / 2) * Math.min(.36, (P.I.it.w - .3) / L.length), P.y, 0); o.add(q); }); o.position.set(P.I.x, 0, P.I.z); o.rotation.y = P.I.r; ctx.R.scene.add(o); pots = { k, o };
  }

  // ---------------------------------------------------------------- what you can do, and where
  function spots() {
    if (!ctx) return; const R = ctx.R, L = (R.spots || []).filter(s => !s.rs), add = (p, label, act, r) => L.push({ x: p.x, z: p.z, r, label, act, rs: 1 });
    if (on()) for (let i = L.length - 1; i >= 0; i--) if (L[i].act2) L.splice(i, 1);   // the chairs are for the customers now
    if (!on() && spots.was) ctx.acts = 0; spots.was = on();
    if (cookAt && S) { const waiting = () => on() ? S.g.filter(g => g.st === 'wait').length : 0, full = () => S.g.filter(g => g.st === 'tray').length >= S.tray, due = () => waiting() > 0 && !full(), take = () => { A.ding(520); send({ a: 'take' }); };
      if (cookAt.pass) { add(cookAt.pass.at, () => due() ? `Take the food · ${waiting()} order${waiting() > 1 ? 's' : ''}` : on() && full() ? 'Your tray is full · serve them' : 'Food ready to serve', () => due() ? take() : menu(), 1.05); add(cookAt.at, 'Cook for customers', cookMenu, 1.05); }
      else add(cookAt.at, () => due() ? `Take the food · ${waiting()} order${waiting() > 1 ? 's' : ''}` : 'Cook for customers', () => due() ? take() : cookMenu(), 1.15); }
    if (on()) for (const g of S.g) { const st = seats[g.s]; if (st && g.st !== 'eat') add(st, g.st === 'tray' ? `Serve ${low(g.k)}` : `Wants ${low(g.k)} · take it from the kitchen`, () => { if (g.st !== 'tray') return A.toast('Go to the kitchen and take the food first.', 2.2); const v = V.get(g.i); if (!v || v.ph === 'in') return; A.ding(660); send({ a: 'serve', i: g.i }); }, 1.35); }
    R.spots = L;
  }
  function cookMenu() {
    if (!S) return; if (!S.need.cook) return menu();
    A.openMenu('COOK FOR CUSTOMERS', S.pot ? `The pot of ${low(S.pot)} is still on the fire` : `One pot is ${S.plates} plates`, () => S.menu.map(([k, p, c]) => ({ name: D(k), sub: `${A.naira(p)} a plate · ${ready(k)} ready`, ...(S.pot ? { btn: S.pot === k ? 'Finish it' : 'Wait', off: S.pot !== k } : { btn: `Cook · ${A.naira(c)}`, off: A.cash() < c || (S.st[k] | 0) + S.plates > S.cap }), act: () => { A.closeMenu(); send({ a: 'cook', k }); } })));
  }
  function startPot(k) { if (!cookAt || !ctx || A.acting()) return; const p = cookAt.at; A.cookAct({ kind: 'cook', live: k, W: cookAt.W, x: p.x, z: p.z, yaw: cookAt.W.yaw, at: p, sell: () => { send({ a: 'done' }); A.toast(`${D(k)} is ready: ${S ? S.plates : 10} plates.`, 2.6); } }); }
  function menu() {
    if (!A.signed()) { A.openMenu('RESTAURANT BUSINESS', 'Sign in first, so your sales are kept safe', [{ name: 'Sign in or make a free account', sub: '', btn: 'Open', act: () => { A.closeMenu(); A.signIn(); } }]); return; }
    if (!S) { send({ a: 'me' }); return A.toast('One moment…', 1.5); } if (!S.own) return A.toast('The restaurant is not on your account yet. Try again small time.', 3);
    A.openMenu('RESTAURANT BUSINESS', on() ? `Open · ★ ${stars(S.rep)}` : `Closed · ★ ${stars(S.rep)}`, () => { const m = S.need, food = S.menu.filter(([k]) => S.st[k] > 0), n = Math.min(seats.length, m.seats, A.lite ? 5 : 12), ok = m.cook && n > 0 && food.length;
      return [
        S.on ? { name: 'Close the restaurant', sub: 'People who are eating pay first', btn: 'Close', act: () => { send({ a: 'close' }); A.closeMenu(); } }
          : { name: 'Open for customers', sub: !m.cook ? 'First: order a cooker (Naija Home app)' : !n ? 'First: put a restaurant table inside' : !food.length ? 'First: cook a pot of food' : S.n >= S.max ? 'Enough for today. Open again tomorrow' : `${n} seat${n > 1 ? 's' : ''} ready`, btn: 'Open', off: !ok || S.n >= S.max, act: () => { send({ a: 'open', n: Math.min(seats.length, A.lite ? 5 : 12) }); A.closeMenu(); } },
        { name: 'Cook a pot', sub: food.length ? food.map(([k]) => `${D(k)} ${ready(k)}`).join(' · ') : 'No food is ready', btn: 'Cook', off: !m.cook, act: cookMenu },
        { name: `Prices: ${S.lvs[S.lv]}`, sub: `${S.lv === 0 ? 'More people come' : S.lv === 2 ? 'Fewer people come' : 'The usual number of people'} · jollof ${A.naira(S.menu[0][1])}`, btn: 'Change', act: () => send({ a: 'price', lv: (S.lv + 1) % S.lvs.length }) },
        { name: `Sold today: ${A.naira(S.m)}`, sub: `Customers today, out of ${S.max} · ${A.naira(S.tm)} in all`, btn: `${S.n} / ${S.max}`, off: true, act() {} },
        ...(!m.fridge || !m.counter ? [{ name: 'Earn more', sub: `${!m.fridge ? 'Drinks fridge: they buy drinks too. ' : ''}${!m.counter ? 'Pay counter and nice things: more people come.' : ''}`, btn: 'Tip', off: true, act() {} }] : [])]; });
  }

  // ---------------------------------------------------------------- the server's words
  function msg(m) {
    if (m.t === 'err') return A.toast(m.m, 3.4);
    if (m.t === 'rs') { const was = S && S.on; S = m; const t = performance.now(); for (const g of m.g) g.by = t + g.ms; if (!ctx) return; if (m.on && !was) { A.toast('Open! Customers are on their way.', 3); A.ding(740); } sync(); if (A.menuOpen()) A.redraw(); }
    else if (m.t === 'rscook') startPot(m.k);
    else if (m.t === 'rspay') { const v = V.get(m.i); if (v) { pop(v, m.n, m.tip); getUp(v); } A.coin(); }
    else if (m.t === 'rsgo') { const v = V.get(m.i); if (v) { if (v.ph !== 'in') A.toast('A customer waited too long and left.', 2.4); getUp(v); } }
    else if (m.t === 'rsoff') { if (m.why && ctx) A.toast(m.why, 3); }
  }
  function sync() { if (!ctx) return; if (on()) for (const g of S.g) if (!V.has(g.i)) come(g); for (const v of [...V.values()]) if (v.ph !== 'out' && !(on() && S.g.some(g => g.i === v.i))) getUp(v); setTray(); setPots(); spots(); }
  function clear() { for (const v of [...V.values()]) gone(v); if (tray) tray.o.removeFromParent(); if (pots) pots.o.removeFromParent(); tray = pots = null; for (const p of pops) p.s.removeFromParent(); pops = []; if (ctx) ctx.R.spots = (ctx.R.spots || []).filter(s => !s.rs); if (S && S.on && ctx) send({ a: 'close' }); if (S) S.on = 0; ctx = null; sig = ''; spots.was = false; btn.hidden = hud.hidden = true; }

  // ---------------------------------------------------------------- every frame
  function update(dt) {
    const c = A.here(), in2 = c && c.kind === 'shop' && A.room() === c.R; if (!in2) { if (ctx) clear(); return; } if (ctx !== c) { if (ctx) clear(); ctx = c; t1 = 0; told = false; want = 0; }
    if (A.arranging()) { if (tray) tray.o.visible = false; return; } if (tray) tray.o.visible = true;
    if ((t1 -= dt) <= 0) { t1 = .5; const s = c.items.map(I => `${I.id},${I.x},${I.z},${I.r}`).join(';'); if (s !== sig && c.R.marks.door) { sig = s; survey(); if (A.signed()) { A.saved(); setTimeout(() => send({ a: 'me' }), 1200); } sync(); } else if (!(c.R.spots || []).some(q => q.rs) && S || on() && (c.R.spots || []).some(q => q.act2)) spots();
      if (!S && A.signed() && (want -= .5) <= 0) { want = 4; send({ a: 'me' }); } btn.hidden = false; hud.hidden = !on(); if (on()) { const n = S.g.length; hud.innerHTML = `<b>★ ${stars(S.rep)}</b> · ${n} customer${n === 1 ? '' : 's'} · <i>${A.naira(S.m)}</i> today`; if (!S.menu.some(([k]) => ready(k) > 0) && !S.g.some(g => g.st !== 'eat') && t2 <= 0) { t2 = 25; A.toast('No food left. Cook another pot.', 3); } }
      else if (S && S.own && !told && S.need.cook && seats.length) { told = true; A.toast('Press Business: cook a pot, then open for customers.', 4.5); } }
    t2 -= dt; for (const v of [...V.values()]) step(v, dt);
    for (const p of [...pops]) { p.t += dt; p.s.position.y += dt * .35; p.s.material.opacity = Math.min(1, 2.2 - p.t); if (p.t > 2.2) { p.s.removeFromParent(); p.s.material.map.dispose(); p.s.material.dispose(); pops.splice(pops.indexOf(p), 1); } }
  }
  return { update, arms, msg, menu, carrying: () => !!tray, test: () => ({ S, seats, cookAt, V: [...V.values()].map(v => ({ i: v.i, id: v.id, k: v.k, ph: v.ph, x: v.f.root.position.x, y: v.f.root.position.y, z: v.f.root.position.z })), send }) };
}
