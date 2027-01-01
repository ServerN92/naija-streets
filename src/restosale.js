/* ================= SELLING FOOD IN YOUR OWN RESTAURANT =================
   Cook a pot, open the door, and people come in, sit at the tables you placed, order, wait, eat and pay.
   The server (server/src/resto.js) decides who comes, what they want and what they pay; here they get a body, a way to their
   chair and a plate, and you get a tray in your hands. A cook and a waiter you hire do the same work for a share.
   A friend who visits sees the same room and the same people, sits at a free table, orders from the menu and pays when the plate comes. Nothing to download: bodies of the town, food of src/homelife.js. */
import { DISH_PIC } from './food.js?v=1';
import * as THREE from 'three';

const COOK = ['ind_cooker', 'cooker', 'charcoal_grill'], TABLES = ['cafe_set', 'booth_set', 'dining_4', 'dining_6', 'kitchen_island'];
const CSS = `#rsBtn{position:fixed;right:max(14px,env(safe-area-inset-right));top:calc(50% - 50px);z-index:9;background:#12b76a;color:#06130c;border:0;border-radius:14px;padding:10px 14px;font:800 15px "Barlow Semi Condensed",system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.35)}
#rsHud{position:fixed;left:50%;transform:translateX(-50%);top:max(64px,calc(env(safe-area-inset-top) + 58px));z-index:8;background:rgba(16,19,26,.86);color:#fff6dc;border-radius:999px;padding:7px 16px;font:700 15px "Barlow Semi Condensed",system-ui,sans-serif;white-space:nowrap;pointer-events:none}
#rsHud b{color:#ffd34d}#rsHud i{font-style:normal;color:#6ee7a8}
body.homedm #rsBtn,body.homedm #rsHud{display:none!important}`;

export function createRestoSale(A) {
  const V = new Map();   // the customers on the screen: number -> body
  let S = null, ctx = null, sig = '', t1 = 0, t2 = 0, seats = [], dist = null, G = null, cookAt = null, tray = null, pots = null, want = 0, told = false, pops = [];
  const F = new Map(); let my = -1, myT = 0, sat = false, bill = null, hisTray = null;   // friends at the tables: order -> plate and sign; my own chair when I am the guest
  const W = {}, STAFF = { ck: 'cook', wt: 'waiter' }; let till = 0, tillT = 6, sure = '', again = 0, again2 = 0;   // the workers on the screen; the money in the till
  { const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); }
  const mk = (t, id) => { const e = document.createElement(t); e.id = id; e.hidden = true; document.body.append(e); return e; };
  const btn = mk('button', 'rsBtn'), hud = mk('div', 'rsHud'); btn.type = 'button'; btn.textContent = '🍽 Business'; btn.addEventListener('click', e => { e.stopPropagation(); guest() ? order() : menu(); }); btn.addEventListener('pointerdown', e => e.stopPropagation());
  const D = k => A.DISHES[k].n, low = k => D(k).toLowerCase(), send = o => A.send({ t: 'rs', ...o }), guest = () => !!(ctx && ctx.host), host = () => ctx.host.n, tell = o => send({ u: host(), ...o }), on = () => !!(S && S.on && ctx);
  const stars = r => (1 + r / 25).toFixed(1), ready = k => Math.max(0, (S.st[k] | 0) - S.g.filter(g => g.k === k && g.st !== 'eat').length);

  // ---------------------------------------------------------------- the room: where to cook, where people sit, the way from the door
  function front(I, d = .5) { const s = Math.sin(I.r), c = Math.cos(I.r), q = I.it.d / 2 + d; return { x: I.x + s * q, z: I.z + c * q }; }
  function survey() {
    const R = ctx.R; seats = []; cookAt = null; if (!R.grid) return; R.scene.updateMatrixWorld(true);   // (the furniture has just been put down)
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
  // the way between two places in the room (one small sweep)
  function route(a, b) {
    const A0 = near(a.x, a.z, 1.6), B0 = near(b.x, b.z, 1.6); if (!A0 || !B0) return [{ x: b.x, z: b.z }]; const N = dist.length, D2 = new Int32Array(N).fill(-1), q = [B0.c]; D2[B0.c] = 0;
    for (let k = 0; k < q.length && D2[A0.c] < 0; k++) for (const s of [1, -1, G.gw, -G.gw]) { const n = q[k] + s; if (dist[n] >= 0 && D2[n] < 0) { D2[n] = D2[q[k]] + 1; q.push(n); } }
    const P = [mid(A0.c)]; let k = A0.c, g = 0; while (D2[k] > 0 && g++ < 4000) { let m = k; for (const s of [1, -1, G.gw, -G.gw, G.gw + 1, G.gw - 1, -G.gw + 1, -G.gw - 1]) if (D2[k + s] >= 0 && D2[k + s] < D2[m]) m = k + s; if (m === k) break; k = m; P.push(mid(k)); }
    const O = short(P); O.push({ x: b.x, z: b.z }); return O;
  }
  function short(P) {
    const clear = (a, b) => { const l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(l / .08); for (let i = 1; i < n; i++) if (dist[cell(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n)] < 0) return false; return true; };
    const O = [P[0]]; let i = 0; while (i < P.length - 1) { let j = Math.min(P.length - 1, i + 60); while (j > i + 1 && !clear(P[i], P[j])) j--; O.push(P[j]); i = j; } return O;
  }
  // from a cell down to the door, with the needless corners taken out
  function path(c) {
    const P = [mid(c)]; let k = c, g = 0; while (dist[k] > 0 && g++ < 4000) { let b = k; for (const s of [1, -1, G.gw, -G.gw, G.gw + 1, G.gw - 1, -G.gw + 1, -G.gw - 1]) if (dist[k + s] >= 0 && dist[k + s] < dist[b]) b = k + s; if (b === k) break; k = b; P.push(mid(k)); }
    const O = short(P);  const d = ctx.R.marks.door; O.push({ x: d.x, z: d.z + .75 }); return O;
  }

  // ---------------------------------------------------------------- the customers
  const SIT = () => A.C2.POSES.sit[0].d;
  function eatClip(id) { const C = A.casts()[id]; if (C._eat !== undefined) return C._eat; try { const s = SIT(), lean = { ...s, LeftUpLeg: [.12, -.2, 1], RightUpLeg: [-.12, -.2, 1], Spine: [0, 1, .16], Spine1: [0, 1, .14], LeftArm: [.3, -.86, .42], LeftForeArm: [-.25, -.12, 1] };
      const dip = { ...lean, RightArm: [-.24, -.8, .56], RightForeArm: [.12, -.12, 1], RightHand: [.05, -.35, 1], Neck: [0, 1, .34], Head: [0, 1, .34] }, bite = { ...lean, RightArm: [-.36, -.62, .7], RightForeArm: [.42, .86, .3], RightHand: [.5, .5, -.5], Neck: [0, 1, .16], Head: [0, 1, .1] };
      C._eat = A.C2.poseClip(A.C2.skeletonInfo(C.tpl), 'npc_eat', [{ t: 0, d: dip }, { t: .5, d: dip }, { t: 1.15, d: bite }, { t: 1.6, d: bite }, { t: 2.3, d: dip }]); } catch (e) { console.warn('eat', id, e); C._eat = null; } return C._eat; }
  function pool() { return A.town().filter(id => { const C = A.casts()[id]; return id !== 'hawker' && C && (C.clips.walk || C.clips.walk2); }); }
  // the number of the customer says who it is, so friends in the room mostly see the same person on a chair (when that body has loaded on both screens)
  function pick(i) { const P = new Set(pool()), L = A.townAll(), n = L.length; if (!P.size) return null; const on = new Set([...[...V.values()].map(v => v.id), ...Object.values(W).map(w => w.id)]), st = [7, 5, 11, 3, 1].find(q => n % q || q === 1), k = (i * st + (S.z | 0)) % n; for (let j = 0; j < n; j++) { const id = L[(k + j) % n]; if (P.has(id) && !on.has(id)) return id; } const R = L.filter(id => P.has(id)); return R[i % R.length] || null; }
  function play(v, clip, sp = 1) { if (!clip) return; const a = v.f.mixer.clipAction(clip); a.reset(); a.timeScale = sp; a.play(); if (v.a && v.a !== a) a.crossFadeFrom(v.a, .3, false); v.a = a; }
  function come(g) {
    const st = seats[g.s]; if (!st) return; const id = pick(g.i); if (!id) return; const C = A.casts()[id], walk = C.clips.walk || C.clips.walk2, way = path(st.at.c).reverse();
    const f = A.person(ctx.R.scene, id, { ...way[0], yaw: Math.PI }, walk, ctx.R.folk, null, g.i * 3 + (S.z | 0)); if (!f) return; const v = { i: g.i, k: g.k, id, f, C, walk, st, way, n: 1, ph: 'in', t: 0, yaw: Math.PI, off: (C.off && (C.off.walk || 0)) || 0 }; f.inner.position.y = C.y0 + v.off; v.a = f.mixer.clipAction(walk); V.set(g.i, v);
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
  function pop(p, n, tip) { const s = A.plateSign(`+${A.naira(n)}${tip ? '  tip!' : ''}`, '#34d17c', .2); s.material.depthTest = false; s.position.set(p.x, 1.6, p.z); ctx.R.scene.add(s); pops.push({ s, t: 0 }); }

  // ---------------------------------------------------------------- friends at the tables: they have their own body; here come the sign and the plate
  function friends() {
    const L = on() ? S.g.filter(g => g.f && seats[g.s]) : []; for (const [i, v] of [...F]) if (!L.some(g => g.i === i)) { drop(v, 'bub'); if (v.plate) v.plate.removeFromParent(); F.delete(i); }
    for (const g of L) if (!F.has(g.i)) F.set(g.i, { i: g.i, k: g.k, st: seats[g.s], me: guest() && g.f === A.me(), t: 0 });
  }
  function friendStep(v, dt) {
    const g = S && S.g.find(q => q.i === v.i); if (!g) return; v.t += dt; const pl = v.st.pl;
    if (g.st !== 'eat') { bubble(v, Math.max(0, (g.by - performance.now()) / g.of)); if (v.bub) v.bub.position.set(pl.x, pl.y + .52 + Math.sin(v.t * 2.2) * .012, pl.z); return; }
    if (!v.ate) { v.ate = true; drop(v, 'bub'); if (!v.me) { v.plate = A.plate(v.k); v.plate.position.set(pl.x, pl.y, pl.z); v.plate.rotation.y = v.st.yaw; ctx.R.scene.add(v.plate); } }
    if (v.plate && v.plate.userData.food) { const l = Math.max(.12, Math.min(1, (g.by - performance.now()) / 13000)); v.plate.userData.food.scale.set(.5 + .5 * l, l, .5 + .5 * l); }
  }
  // ---------------------------------------------------------------- you are the guest: the chair, the menu, the bill
  const mine = () => (S && S.g ? S.g.find(g => g.f === A.me()) : null), taken = i => S.g.some(g => g.s === i) || (S.sat || []).some(q => q[1] === i && q[0] !== A.me()) || [...V.values()].some(v => v.st === seats[i] && v.ph !== 'out');
  function sitAt(i) { const s = seats[i]; if (!s || A.acting()) return tell({ a: 'up' }); my = i; myT = 0; sat = false; A.cookAct({ kind: 'sit', x: s.x, z: s.z, y: s.y, yaw: s.yaw, at: { x: s.at.x, z: s.at.z }, soft: false, rs: i }); }
  function order() {
    if (!guest()) return; if (!on()) return A.toast(`${host()} has not opened yet. Ask them to open.`, 3); if (my < 0 || !A.act()) return A.toast('Sit down at a free table first.', 2.6);
    A.openMenu('FOOD MENU', `${host()}'s restaurant · you pay when the food comes`, () => { const g = mine(); if (g) return [{ name: D(g.k), sub: g.st === 'eat' ? 'Enjoy your food' : S.wt ? 'The waiter will bring it' : `${host()} will bring it`, btn: g.st === 'eat' ? 'Eating' : 'Ordered', off: true, act() {} }];
      const L = S.menu.filter(([k]) => ready(k) > 0); if (!L.length) return [{ name: 'No food is ready yet', sub: S.pot ? `${D(S.pot)} is on the fire. Wait small.` : `Ask ${host()} to cook a pot`, btn: 'Wait', off: true, act() {} }];
      return L.map(([k, p]) => ({ food: DISH_PIC[k], stuff: 1, name: D(k), sub: `${ready(k)} plate${ready(k) > 1 ? 's' : ''} ready`, tag: A.naira(p), btns: [{ t: 'Order', off: A.cash() < p, act: () => { A.closeMenu(); A.ding(660); tell({ a: 'order', k, p }); } }] })); });
  }
  function guestTick(dt) {   // are you still on that chair?
    if (my < 0) return; const a = A.act(); myT += dt; if (a && a.s && a.s.rs === my) { if (!sat && myT > 1.1) { sat = true; if (on()) order(); } if (!a.use) { a.use = () => { if (!on() || mine()) return false; order(); return true; }; a.prompt = () => { const g = mine(); return a.rsEat ? `Eating… ${Math.min(100, Math.round(a.rsEat.t / a.rsEat.T * 100))}%` : g ? (g.st === 'eat' ? 'Stand up' : 'Your food is coming · press to stand up') : on() ? 'See the menu · walk to stand up' : 'Stand up'; }; } if (bill) { A.eat(bill.k, seats[my].pl, 13); bill = null; } }
    else if (sat || myT > 7) { my = -1; sat = false; bill = null; tell({ a: 'up' }); }
  }
  // the owner carries your food: the tray in their hands, on your screen (after the other players have moved)
  function late() {
    if (!guest()) { if (hisTray) { hisTray.o.removeFromParent(); hisTray = null; } return; } const L = on() ? S.g.filter(g => g.st === 'tray' && !g.w).map(g => g.k) : [], k = L.join(), R = L.length ? A.bodyOf(host()) : null;
    if (hisTray && (hisTray.k !== k || !R)) { hisTray.o.removeFromParent(); hisTray = null; } if (!R) return; if (!hisTray) { hisTray = { k, o: trayOf(L), w: {} }; ctx.R.scene.add(hisTray.o); }
    if (hisTray.w.f !== R.inner) hisTray.w = { f: R.inner, body: { f: { inner: R.inner } } }; const y = R.root.rotation.y, h = new THREE.Vector3(R.root.position.x + Math.sin(y) * .4, 1.03, R.root.position.z + Math.cos(y) * .4); hisTray.o.position.copy(h); hisTray.o.rotation.y = y; A.holdBody(hisTray.w.body, h, .24, y);
  }

  // ---------------------------------------------------------------- the cook and the waiter
  const PREF = { ck: ['p_emeka', 'baba', 'p_tunde', 'p_dayo', 'areaboy', 'p_sule', 'p_ada', 'girl'], wt: ['p_femi', 'p_tunde', 'areaboy', 'p_emeka', 'girl'] };
  function staff() { if (!ctx || !dist) return; for (const k of ['ck', 'wt']) { const want = !!(S && S[k] && cookAt); if (want && !W[k]) hire(k); else if (!want && W[k]) fired(k); } }
  const post = () => { const p = cookAt.pass || cookAt, I = p.I || cookAt.I, s = Math.sin(I.r), c = Math.cos(I.r), side = I.it.w / 2 + .1; for (const u of [side, -side]) { const q = near(p.at.x + u * c, p.at.z - u * s, .5); if (q && Math.hypot(q.x - cookAt.at.x, q.z - cookAt.at.z) > .8) return q; } return near(p.at.x + s * .7, p.at.z + c * .7, 1.2) || p.at; };
  function hire(k) {
    const L = pool(), used = new Set([...V.values()].map(v => v.id)); if (!L.length) return; const o = k === 'ck' ? 'wt' : 'ck', id = [...PREF[k], ...L].find(q => L.includes(q) && !used.has(q) && !(W[o] && W[o].id === q)) || L[0], C = A.casts()[id], twin = W[o] && W[o].id === id, walk = C.clips.walk || C.clips.walk2, idle = C.clips.idle_1 || C.clips.idle_2 || walk;
    if (twin && again2++ < 40) return;   // not the same face twice: wait a little for somebody else to load
    again2 = 0; const at = k === 'ck' ? cookAt.at : post(), yaw = k === 'ck' ? cookAt.W.yaw : Math.atan2(ctx.R.marks.door.x - at.x, ctx.R.marks.door.z - at.z), f = A.person(ctx.R.scene, id, { x: at.x, z: at.z, yaw }, idle, ctx.R.folk, k === 'ck' ? ['polo', 'tee_jeans', 'jeans', 'gown'] : ['office', 'polo', 'jeans']); if (!f) return;
    const w = { k, id, f, C, walk, idle, at, yaw, y: yaw, t: 0, a: f.mixer.clipAction(idle), way: [], n: 0, L: [], job: '' }; w.wear = uniform(f, k); W[k] = w;
  }
  // work clothes: an apron cut from the front of what they wear (so it moves with them), and a tall hat for the cook
  const apronTex = {};
  function apronMat(k) { if (apronTex[k]) return apronTex[k]; const c = document.createElement('canvas'); c.width = 256; c.height = k === 'bib' ? 512 : 256; const g = c.getContext('2d'), X = x => 128 + x * 256 / .56, Y = y => (1.42 - y) * 512 / .86; g.fillStyle = '#14432f'; g.strokeStyle = '#d9b45a'; g.lineWidth = 3;
    if (k === 'bib') { g.beginPath(); g.moveTo(X(-.1), Y(1.3)); g.lineTo(X(.1), Y(1.3)); g.quadraticCurveTo(X(.12), Y(1.12), X(.2), Y(1.05)); g.lineTo(X(.2), Y(.97)); g.lineTo(X(-.2), Y(.97)); g.lineTo(X(-.2), Y(1.05)); g.quadraticCurveTo(X(-.12), Y(1.12), X(-.1), Y(1.3)); g.fill(); g.beginPath(); g.moveTo(X(-.2), Y(1.05)); g.quadraticCurveTo(X(-.12), Y(1.12), X(-.1), Y(1.3)); g.lineTo(X(.1), Y(1.3)); g.quadraticCurveTo(X(.12), Y(1.12), X(.2), Y(1.05)); g.stroke(); g.lineWidth = 10; g.strokeStyle = '#14432f'; for (const q of [-1, 1]) { g.beginPath(); g.moveTo(X(q * .085), Y(1.3)); g.lineTo(X(q * .072), Y(1.43)); g.stroke(); } }   // (metres on the body: 0.56 wide, from 0.56 to 1.42 high)
    else { g.fillRect(0, 0, 256, 256); g.strokeRect(5, -10, 246, 258); g.fillStyle = '#0f3625'; g.fillRect(0, 0, 256, 22); g.beginPath(); g.moveTo(0, 23); g.lineTo(256, 23); g.stroke(); g.strokeRect(78, 78, 100, 74); g.beginPath(); g.moveTo(128, 78); g.lineTo(128, 152); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return apronTex[k] = new THREE.MeshStandardMaterial({ map: t, alphaTest: k === 'bib' ? .5 : 0, roughness: .85, side: THREE.DoubleSide }); }
  // a place in the room worked back into the numbers of a skinned mesh (its bones as they stand now)
  function unskin(v, m, bw) { const T = new THREE.Matrix4(), B = new THREE.Matrix4(); T.elements.fill(0); for (const [b, q] of bw) { if (!q) continue; B.multiplyMatrices(m.skeleton.bones[b].matrixWorld, m.skeleton.boneInverses[b]); for (let e = 0; e < 16; e++) T.elements[e] += B.elements[e] * q; } return v.applyMatrix4(T.invert()).applyMatrix4(B.copy(m.bindMatrix).invert()); }
  function skinned(G2, m, mat) { const a = new THREE.SkinnedMesh(G2, mat); a.name = 'rsApron'; a.bindMode = m.bindMode; a.position.copy(m.position); a.quaternion.copy(m.quaternion); a.scale.copy(m.scale); m.parent.add(a); a.bind(m.skeleton, m.bindMatrix); a.frustumCulled = false; return a; }
  // the cloth from the waist down: one piece over both legs, hanging from the belly, moved by the hips and a little by each leg
  function skirt(r, m, pts, sc, hem) {
    const top = 1.04, NR = 9, NC = 17, half = .185, bone = re => m.skeleton.bones.findIndex(b => re.test(b.name)), hp = bone(/Hips$/), ll = bone(/LeftUpLeg$/), rl = bone(/RightUpLeg$/); if (hp < 0 || ll < 0 || rl < 0) return null; const pos = [], uv = [], si = [], sw = [], id = []; let zf = -1, wd = .16; const v = new THREE.Vector3();
    const xl = r.worldToLocal(m.skeleton.bones[ll].getWorldPosition(new THREE.Vector3())).x, left = xl > 0 ? 1 : -1;
    for (let j = 0; j < NR; j++) { const y = top + (hem - top) * j / (NR - 1); let z1 = -1, w1 = 0; for (const p of pts) if (Math.abs(p[1] - y) < .035 && Math.abs(p[0]) < .23) { if (p[2] > z1) z1 = p[2]; w1 = Math.max(w1, Math.abs(p[0])); } zf = Math.max(z1, zf - .004); wd = Math.max(wd, w1);
      for (let i = 0; i < NC; i++) { const u = i / (NC - 1) * 2 - 1, x = u * (half + .02 * j / (NR - 1)), e = Math.min(.97, Math.abs(x) / (wd + .035)), z = zf + .018 + .024 * j / NR - (1 - Math.sqrt(1 - e * e)) * .13 + Math.cos(u * 9) * .004 * j / NR; v.set(x, y, z).divideScalar(sc).applyMatrix4(r.matrixWorld); const leg = Math.min(1, j / (NR - 1) * 3.4) * .98, s2 = .5 + .5 * Math.max(-1, Math.min(1, u * 2.6)) * left, bw = [[hp, 1 - leg], [ll, leg * s2], [rl, leg * (1 - s2)]]; unskin(v, m, bw); pos.push(v.x, v.y, v.z); uv.push((u + 1) / 2, 1 - j / (NR - 1)); si.push(hp, ll, rl, 0); sw.push(1 - leg, leg * s2, leg * (1 - s2), 0); if (j && i) { const a = j * NC + i; id.push(a - NC - 1, a - 1, a, a - NC - 1, a, a - NC); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(id); g.computeVertexNormals(); const a = skinned(g, m, apronMat('cloth')); a.castShadow = true; return a;
  }
  function uniform(f, k) {
    const out = [], r = f.root; try { r.updateMatrixWorld(true); const inv = r.matrixWorld.clone().invert(), v = new THREE.Vector3(), n = new THREE.Vector3(), sc = r.scale.x, L = [], pts = []; f.inner.traverse(o => { let q = o, vis = true; while (q && q !== r) { if (!q.visible) vis = false; q = q.parent; } if (o.isSkinnedMesh && vis && !/hair|scalp|eye|lash|brow/i.test(o.name)) L.push(o); });
      for (const m of L) { m.skeleton.update(); const g = m.geometry, P = g.attributes.position, NN = g.attributes.normal, ix = g.index; if (!ix || !NN) continue; const c = P.count, w = new Float32Array(c * 3), uv = new Float32Array(c * 2), pos = new Float32Array(c * 3), I = g.attributes.skinIndex, S4 = g.attributes.skinWeight; let any = false;
        for (let i = 0; i < c; i++) { v.fromBufferAttribute(P, i); m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld).applyMatrix4(inv).multiplyScalar(sc); if (v.y > .5 && v.y < 1.1 && Math.abs(v.x) < .24) pts.push([v.x, v.y, v.z]); w[i * 3] = v.x; w[i * 3 + 1] = v.y; w[i * 3 + 2] = v.z; uv[i * 2] = .5 + v.x / .56; uv[i * 2 + 1] = 1 - (1.42 - v.y) / .86; if (v.y > .55 && v.y < 1.44 && Math.abs(v.x) < .28) any = true; } if (!any || k !== 'ck') continue;
        const A3 = new THREE.Vector3(), B3 = new THREE.Vector3(), C3 = new THREE.Vector3(), id = [], sum = new Float32Array(c * 3); for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i), b = ix.getX(i + 1), d = ix.getX(i + 2); A3.fromArray(w, a * 3); B3.fromArray(w, b * 3); C3.fromArray(w, d * 3); const y = (A3.y + B3.y + C3.y) / 3; if (y < .95 || y > 1.45 || Math.max(Math.abs(A3.x), Math.abs(B3.x), Math.abs(C3.x)) > .3) continue; B3.sub(A3); C3.sub(A3); B3.cross(C3); for (const q of [a, b, d]) { sum[q * 3] += B3.x; sum[q * 3 + 1] += B3.y; sum[q * 3 + 2] += B3.z; } if (B3.z > .05 * B3.length()) id.push(a, b, d); } if (!id.length) continue;
        // out of the cloth by 1.4 cm, worked back into the numbers of the mesh
        const used = new Set(id); for (const i of used) { n.fromArray(sum, i * 3).normalize(); v.fromArray(w, i * 3).addScaledVector(n, .012).divideScalar(sc).applyMatrix4(r.matrixWorld); unskin(v, m, [0, 1, 2, 3].map(j => [I.getComponent(i, j), S4.getComponent(i, j)])); v.toArray(pos, i * 3); }
        const G2 = new THREE.BufferGeometry(); G2.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G2.setAttribute('normal', NN); G2.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); G2.setAttribute('skinIndex', I); G2.setAttribute('skinWeight', S4); G2.setIndex(id); const a = skinned(G2, m, apronMat('bib')); out.push(a); }
      if (L.length && pts.length) { const a = skirt(r, L.find(m => /Hips$/.test(m.skeleton.bones.map(b => b.name).find(n => /Hips$/.test(n)) || '')) || L[0], pts, sc, k === 'ck' ? .56 : .66); if (a) out.push(a); }
      if (k === 'ck') { let h = null, t = null; f.inner.traverse(b => { if (b.isBone && /Head$/.test(b.name)) h = h || b; if (b.isBone && /HeadTop_End$|Head_End$/.test(b.name)) t = t || b; }); if (h) { const p = (t || h).getWorldPosition(new THREE.Vector3()); if (!t) p.y += .19; let hi = 0; f.inner.traverse(o => { let q = o, vis = o.isSkinnedMesh; while (vis && q && q !== r) { if (!q.visible) vis = false; q = q.parent; } if (vis) { const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i += 3) { v.fromBufferAttribute(P, i); o.applyBoneTransform(i, v); hi = Math.max(hi, v.applyMatrix4(o.matrixWorld).y); } } }); if (hi > p.y + .1) return out;   // a head tie or high hair: no hat on top of it
        const g = new THREE.Group(), mt = A.hatMat || (A.hatMat = new THREE.MeshStandardMaterial({ color: 0xf7f5f0, roughness: .9 })); const band = new THREE.Mesh(new THREE.CylinderGeometry(.104, .1, .09, 32, 1, true), mt); band.position.y = .03; g.add(band); const pr = [[0, .2], [.06, .198], [.115, .18], [.135, .145], [.128, .11], [.104, .075]].map(q => new THREE.Vector2(...q)), puff = new THREE.LatheGeometry(pr.reverse(), 48), Q = puff.attributes.position; for (let i = 0; i < Q.count; i++) { const x = Q.getX(i), z = Q.getZ(i), y = Q.getY(i), a = Math.atan2(z, x), e = 1 + .045 * Math.sin(a * 12) * Math.min(1, (y - .07) / .05); Q.setX(i, x * e); Q.setZ(i, z * e); } puff.computeVertexNormals(); g.add(new THREE.Mesh(puff, mt)); g.position.copy(p).add(new THREE.Vector3(-Math.sin(r.rotation.y) * .005, -.045, -Math.cos(r.rotation.y) * .005)); g.rotation.y = r.rotation.y; g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.material.side = THREE.DoubleSide; } }); ctx.R.scene.add(g); g.updateMatrixWorld(true); h.attach(g); out.push(...g.children); } }
    } catch (e) { console.warn('uniform', e); } return out;
  }
  function fired(k) { const w = W[k]; if (!w) return; for (const o of w.wear || []) o.geometry.dispose(); if (w.tray) w.tray.removeFromParent(); const L = ctx && ctx.R.folk, i = L ? L.indexOf(w.f) : -1; if (i >= 0) L.splice(i, 1); w.f.mixer.stopAllAction(); w.f.mixer.uncacheRoot(w.f.inner); w.f.root.removeFromParent(); w.f.inner.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); delete W[k]; }
  function clipOf(w, n, make) { const K = '_rs' + n; if (w.C[K] === undefined) try { w.C[K] = make(); } catch (e) { console.warn(n, e); w.C[K] = null; } return w.C[K] || w.idle; }
  function cookTick(w, dt) { const busy = !!(S && S.pot) ; const c = busy ? clipOf(w, 'cook', () => A.C2.poseClip(A.C2.skeletonInfo(w.C.tpl), 'rs_cook', A.C2.POSES.cook)) : w.idle; if (w.now !== c) { w.now = c; play(w, c); } }
  // the waiter: to the steel table for the plates, then to each table, always there when the server says the plate is down
  function waitTick(w, dt) {
    const r = w.f.root, T = performance.now(); dt = Math.min(1, (T - (w.T || T)) / 1000); w.T = T; const L = S && S.on ? S.g.filter(g => g.w && g.st === 'tray' && seats[g.s]).sort((a, b) => a.at - b.at) : [], key = L.map(g => g.i).join(), P = cookAt.pass || cookAt, st = L.length && seats[L[0].s];
    if (key !== w.key) { const more = L.some(g => !w.L.includes(g.i)); w.key = key; w.L = L.map(g => g.i); if (more) { w.job = 'fetch'; w.go = P.at; w.by = T + 4200; } else if (L.length) { w.job = 'bring'; } else { w.job = 'back'; w.go = w.at; w.by = T + 5000; } if (w.job === 'bring') { w.go = st.at; w.by = L[0].at - 500; } w.way = route(r.position, w.go); w.n = 0; dress(w, w.job === 'fetch' ? [] : L); }
    let left = 0, p = r.position; for (let i = w.n; i < w.way.length; i++) { left += Math.hypot(w.way[i].x - p.x, w.way[i].z - p.z); p = w.way[i]; }
    const sp = Math.max(1.05, Math.min(2.3, left / Math.max(.3, (w.by - T) / 1000))); let go = sp * dt;
    while (go > 0 && w.n < w.way.length) { const q = w.way[w.n], dx = q.x - r.position.x, dz = q.z - r.position.z, l = Math.hypot(dx, dz); if (l < .02) { w.n++; continue; } const k = Math.min(go, l); r.position.x += dx / l * k; r.position.z += dz / l * k; go -= k; w.y = Math.atan2(dx, dz); }
    const moving = w.n < w.way.length; if (!moving) { if (w.job === 'fetch' && L.length) { w.y = Math.atan2(P.I.x - r.position.x, P.I.z - r.position.z); if ((w.t += dt) > .7) { w.t = 0; w.job = 'bring'; w.go = st.at; w.by = L[0].at - 500; w.way = route(r.position, w.go); w.n = 0; dress(w, L); } } else if (w.job === 'bring' && st) w.y = Math.atan2(st.pl.x - r.position.x, st.pl.z - r.position.z); else if (w.job !== 'fetch') w.y = w.yaw; }
    r.rotation.y = A.lerpA(r.rotation.y, w.y, Math.min(1, dt * 9)); const c = moving ? w.walk : w.idle; if (w.now !== c) { w.now = c; play(w, c); w.f.inner.position.y = w.C.y0 + (moving ? (w.C.off && w.C.off.walk) || 0 : 0); } if (moving) w.a.timeScale = Math.max(.8, sp / 1.3);
  }
  function dress(w, L) { if (w.tray) w.tray.removeFromParent(); w.tray = null; if (!L.length) return; w.tray = trayOf(L.map(g => g.k)); ctx.R.scene.add(w.tray); }
  // after the moves of the bodies: the waiter's hands under the tray
  function staffArms() { const w = W.wt; if (!w || !w.tray) return; const r = w.f.root, y = r.rotation.y, h = new THREE.Vector3(r.position.x + Math.sin(y) * .4, 1.05, r.position.z + Math.cos(y) * .4); w.tray.position.copy(h); w.tray.rotation.y = y; A.holdBody(w, h, .24, y); }

  // ---------------------------------------------------------------- your hands: a tray with the plates
  function trayOf(L) {
    const o = new THREE.Group(), m = new THREE.Mesh(new THREE.CylinderGeometry(.25, .235, .018, 40), A.trayMat || (A.trayMat = new THREE.MeshStandardMaterial({ color: 0x3a2417, roughness: .45 }))); m.castShadow = true; o.add(m); const r = new THREE.Mesh(new THREE.TorusGeometry(.25, .008, 8, 48).rotateX(Math.PI / 2), m.material); r.position.y = .012; o.add(r);
    L.forEach((d, i) => { const p = A.plate(d), a = i * 2.094 + .5, q = L.length > 1 ? .125 : 0; p.scale.setScalar(L.length > 1 ? .78 : 1); p.position.set(Math.sin(a) * q, .01, Math.cos(a) * q); o.add(p); }); return o;
  }
  function setTray() {
    const L = on() && !guest() ? S.g.filter(g => g.st === 'tray' && !g.w).map(g => g.k) : [], k = L.join(); if (tray && tray.k === k) return; if (tray) tray.o.removeFromParent(); tray = null; if (!L.length || !ctx) return;
    const o = trayOf(L); ctx.R.scene.add(o); tray = { k, o };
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
    if (guest()) { if (on()) seats.forEach((st, i) => { if (!taken(i)) add(st, 'Sit down and order', () => { if (taken(i)) return A.toast('That chair is taken.', 2); tell({ a: 'sit', s: i }); }, 1); }); R.spots = L; return; }
    if (cookAt && S) { const cooks = S.ck ? () => S.pot ? `Your cook is making ${low(S.pot)}` : 'Tell your cook what to make' : 'Cook for customers'; const waiting = () => on() ? S.g.filter(g => g.st === 'wait').length : 0, full = () => S.g.filter(g => g.st === 'tray' && !g.w).length >= S.tray, due = () => waiting() > 0 && !full(), take = () => { A.ding(520); send({ a: 'take' }); };
      if (cookAt.pass) { add(cookAt.pass.at, () => due() ? `Take the food · ${waiting()} order${waiting() > 1 ? 's' : ''}` : on() && full() ? 'Your tray is full · serve them' : 'Food ready to serve', () => due() ? take() : menu(), 1.05); add(cookAt.at, cooks, cookMenu, S.ck ? 1.4 : 1.05); }
      else add(cookAt.at, () => due() ? `Take the food · ${waiting()} order${waiting() > 1 ? 's' : ''}` : S.ck ? cooks() : cooks, () => due() ? take() : cookMenu(), 1.15); }
    if (on()) for (const g of S.g) { const st = seats[g.s]; if (st && g.st !== 'eat' && !g.w) add(st, g.st === 'tray' ? `Serve ${low(g.k)}${g.f ? ` to ${g.f}` : ''}` : S.wt ? `${g.f ? g.f + ' wants' : 'Wants'} ${low(g.k)} · your waiter is coming` : `${g.f ? g.f + ' wants' : 'Wants'} ${low(g.k)} · take it from the kitchen`, () => { if (g.st !== 'tray') return A.toast('Go to the kitchen and take the food first.', 2.2); const v = V.get(g.i); if (!g.f && v && v.ph === 'in') return A.toast('Wait small. They are still walking to the table.', 2); A.ding(660); send({ a: 'serve', i: g.i }); }, 1.35); }
    R.spots = L;
  }
  function cookMenu() {
    if (!S) return; if (!S.need.cook) return menu(); const ck = S.ck;
    A.openMenu('COOK FOR CUSTOMERS', S.pot ? (ck ? `Your cook is making ${low(S.pot)}` : `The pot of ${low(S.pot)} is still on the fire`) : `One pot is ${S.plates} plates`, () => S.menu.map(([k, p, c]) => ({ food: DISH_PIC[k], stuff: 1, name: D(k), sub: `${ready(k)} plates ready to sell`, tag: `${A.naira(p)} a plate`, btns: [{ ...(S.pot ? { t: S.pot === k ? (ck ? 'Cooking' : 'Finish it') : 'Wait', off: ck || S.pot !== k } : { t: `Cook · ${A.naira(c)}`, off: A.cash() < c || (S.st[k] | 0) + S.plates > S.cap }), act: () => { A.closeMenu(); send({ a: 'cook', k }); if (ck) A.toast(`Your cook will make ${low(k)}.`, 2.2); } }] })));
  }
  function workers() {
    if (!S) return; const row = (k, what) => { const pc = Math.round(S.share[k] * 100); const who = k === 'ck' ? ['Emeka', 'emeka', 4.8] : ['Femi', 'femi', 4.6], fc = { face: [A.face(who[1])], stars: who[2], name: `${who[0]}, your ${STAFF[k]}` }; return S[k] ? { ...fc, sub: `${what} · takes ${pc}% of each plate`, tag: 'Works for you', btns: [{ alt: 1, t: sure === k ? 'Sure? Press again' : 'Let go', act: () => { if (sure === k) { sure = ''; send({ a: 'fire', w: k }); } else { sure = k; A.redraw(); } } }] } : { ...fc, name: `${who[0]}, ${STAFF[k]}`, sub: `${what}. You pay once, then ${pc}% of each plate`, tag: A.naira(S.hire[k]), btns: [{ t: 'Hire', off: A.cash() < S.hire[k], act: () => { sure = ''; send({ a: 'hire', w: k }); } }] }; };
    sure = ''; A.openMenu('YOUR WORKERS', 'Serve people yourself for bigger tips', () => [row('ck', 'Cooks all the pots'), row('wt', 'Carries the food'),
      { name: `Sell while I am away: ${S.aw ? 'Yes' : 'No'}`, sub: !S.ck || !S.wt ? 'You need a cook and a waiter for this' : S.aw ? `Up to ${S.hours} hours after you leave, also when you are offline` : 'The restaurant closes when you leave', btn: 'Change', off: !S.ck || !S.wt, act: () => send({ a: 'away' }) },
      { name: 'Back', sub: '', btn: 'Back', act: menu }]);
  }

  function startPot(k) { if (!cookAt || !ctx || A.acting()) return; const p = cookAt.at; A.cookAct({ kind: 'cook', live: k, W: cookAt.W, x: p.x, z: p.z, yaw: cookAt.W.yaw, at: p, sell: () => { send({ a: 'done' }); A.toast(`${D(k)} is ready: ${S ? S.plates : 10} plates.`, 2.6); } }); }
  function menu() {
    if (!A.signed()) { A.openMenu('RESTAURANT BUSINESS', 'Sign in first, so your sales are kept safe', [{ name: 'Sign in or make a free account', sub: '', btn: 'Open', act: () => { A.closeMenu(); A.signIn(); } }]); return; }
    if (!S) { send({ a: 'me' }); return A.toast('One moment…', 1.5); } if (!S.own) return A.toast('The restaurant is not on your account yet. Try again small time.', 3);
    A.openMenu('RESTAURANT BUSINESS', on() ? `Open · ★ ${stars(S.rep)}` : `Closed · ★ ${stars(S.rep)}`, () => { const m = S.need, food = S.menu.filter(([k]) => S.st[k] > 0), n = Math.min(seats.length, m.seats, A.lite ? 5 : 12), ok = m.cook && n > 0 && (food.length || S.ck);
      return [
        ...(S.till > 0 ? [{ name: `In the till: ${A.naira(S.till)}`, sub: 'Your workers sold this while you were away', btn: 'Collect', act: () => send({ a: 'till' }) }] : []),
        S.on ? { name: 'Close the restaurant', sub: 'People who are eating pay first', btn: 'Close', act: () => { send({ a: 'close' }); A.closeMenu(); } }
          : { name: 'Open for customers', sub: !m.cook ? 'First: order a cooker (Naija Home app)' : !n ? 'First: put a restaurant table inside' : !food.length && !S.ck ? 'First: cook a pot of food' : S.n >= S.max ? 'Enough for today. Open again tomorrow' : `${n} seat${n > 1 ? 's' : ''} ready`, btn: 'Open', off: !ok || S.n >= S.max, act: () => { send({ a: 'open', n: Math.min(seats.length, A.lite ? 5 : 12) }); A.closeMenu(); } },
        { name: 'Cook a pot', sub: food.length ? food.map(([k]) => `${D(k)} ${ready(k)}`).join(' · ') : 'No food is ready', btn: 'Cook', off: !m.cook, act: cookMenu },
        { name: 'Workers', sub: S.ck && S.wt ? `Cook and waiter · sell while you are away: ${S.aw ? 'yes' : 'no'}` : S.ck ? 'You have a cook' : S.wt ? 'You have a waiter' : 'Hire a cook and a waiter', btn: 'Open', act: workers },
        { name: `Prices: ${S.lvs[S.lv]}`, sub: `${S.lv === 0 ? 'More people come' : S.lv === 2 ? 'Fewer people come' : 'The usual number of people'} · jollof ${A.naira(S.menu[0][1])}`, btn: 'Change', act: () => send({ a: 'price', lv: (S.lv + 1) % S.lvs.length }) },
        { name: `Sold today: ${A.naira(S.m)}`, sub: `Customers today, out of ${S.max} · ${A.naira(S.tm)} in all`, btn: `${S.n} / ${S.max}`, off: true, act() {} },
        ...(!m.fridge || !m.counter ? [{ name: 'Earn more', sub: `${!m.fridge ? 'Drinks fridge: they buy drinks too. ' : ''}${!m.counter ? 'Pay counter and nice things: more people come.' : ''}`, btn: 'Tip', off: true, act() {} }] : [])]; });
  }

  // ---------------------------------------------------------------- the server's words
  function msg(m) {
    if (m.t === 'err') return A.toast(m.m, 3.4); if (m.host ? !guest() || m.host !== host() : guest() && /^rs(cook|pay|go|off)?$/.test(m.t)) return;   // (only the words of the restaurant you stand in)
    if (m.t === 'rs') { const was = S && S.on; S = m; const t = performance.now(); for (const g of m.g) { g.by = t + g.ms; if (g.w) g.at = t + g.at; } if (!ctx) return; if (m.on && !was && !guest()) { A.toast('Open! Customers are on their way.', 3); A.ding(740); } sync(); if (A.menuOpen()) A.redraw(); }
    else if (m.t === 'rswait') { till = m.n; tillT = 6; }
    else if (m.t === 'rstill') { A.coin(); A.toast(`You collected ${A.naira(m.n)} from the till.`, 3); }
    else if (m.t === 'rscook') startPot(m.k);
    else if (m.t === 'rssit') { if (guest() && seats[m.s]) sitAt(m.s); }
    else if (m.t === 'rsbill') { bill = m; A.coin(); A.toast(`You paid ${A.naira(m.n)} for ${low(m.k)}. Enjoy your food!`, 3.4); }
    else if (m.t === 'rsnew') { A.ding(740); A.toast(`${m.n} ordered ${low(m.k)}.`, 3.2); }
    else if (m.t === 'rspay' && m.f) { const v = F.get(m.i); if (v) pop(v.st.pl, m.n); A.coin(); A.toast(`${m.f} paid you ${A.naira(m.n)}.`, 3.2); }
    else if (m.t === 'rspay') { const v = V.get(m.i); if (v) { if (!m.host) pop(v.f.root.position, m.n, m.tip); getUp(v); } if (!m.host) A.coin(); }
    else if (m.t === 'rsgo') { const v = V.get(m.i); if (v) { if (v.ph !== 'in' && !m.host) A.toast('A customer waited too long and left.', 2.4); getUp(v); } }
    else if (m.t === 'rsoff') { if (m.why) A.toast(m.why, 3); }
  }
  function sync() { if (!ctx) return; staff(); friends(); if (on()) for (const g of S.g) if (!g.f && !V.has(g.i)) come(g); for (const v of [...V.values()]) if (v.ph !== 'out' && !(on() && S.g.some(g => g.i === v.i))) getUp(v); setTray(); setPots(); spots(); }
  function clear() { const G0 = guest(); if (G0 && my >= 0) tell({ a: 'up' }); my = -1; sat = false; bill = null; for (const v of F.values()) { drop(v, 'bub'); if (v.plate) v.plate.removeFromParent(); } F.clear(); if (hisTray) { hisTray.o.removeFromParent(); hisTray = null; } fired('ck'); fired('wt'); for (const v of [...V.values()]) gone(v); if (tray) tray.o.removeFromParent(); if (pots) pots.o.removeFromParent(); tray = pots = null; for (const p of pops) p.s.removeFromParent(); pops = []; if (ctx) ctx.R.spots = (ctx.R.spots || []).filter(s => !s.rs); if (!G0 && S && S.on && ctx && !(S.ck && S.wt && S.aw)) send({ a: 'close' }); if (S) S.on = 0; if (G0) S = null; ctx = null; sig = ''; spots.was = false; btn.hidden = hud.hidden = true; }

  // ---------------------------------------------------------------- every frame
  function update(dt) {
    if (till && (tillT -= dt) <= 0) { if (!A.here()) A.toast(`🍽 Your workers sold ${A.naira(till)} while you were away. It is in the till at your restaurant.`, 6); till = 0; }
    const c = A.here(), in2 = c && c.kind === 'shop' && A.room() === c.R; if (!in2) { if (ctx) clear(); return; } if (ctx !== c) { if (ctx) clear(); ctx = c; t1 = 0; told = false; want = 0; btn.textContent = guest() ? '🍽 Menu' : '🍽 Business'; if (guest()) S = null; }
    if (A.arranging()) { if (tray) tray.o.visible = false; return; } if (tray) tray.o.visible = true;
    if ((t1 -= dt) <= 0) { t1 = .5; const s = c.items.map(I => `${I.id},${I.x},${I.z},${I.r}`).join(';'); if (s !== sig && c.R.marks.door) { sig = s; fired('ck'); fired('wt'); survey(); if (!seats.length && c.items.some(I => TABLES.includes(I.id)) && again++ < 12) sig = ''; else again = 0; if (guest()) tell({ a: 'in' }); else if (A.signed()) { A.saved(); setTimeout(() => { if (!guest()) send({ a: 'me' }); }, 1200); } sync(); } else if (!(c.R.spots || []).some(q => q.rs) && S || on() && (c.R.spots || []).some(q => q.act2)) spots();
      if (S && ((S.ck && !W.ck) || (S.wt && !W.wt))) staff();   // (the people of the town may still be loading)
      if (!S && A.signed() && (want -= .5) <= 0) { want = guest() ? 1 : 4; guest() ? tell({ a: 'in' }) : send({ a: 'me' }); } btn.hidden = guest() && !on(); hud.hidden = !on(); if (guest()) { if (S) hud.innerHTML = `<b>★ ${stars(S.rep)}</b> · ${String(host()).replace(/[<&]/g, '')}'s restaurant`; } else if (on()) { const n = S.g.length; hud.innerHTML = `<b>★ ${stars(S.rep)}</b> · ${n} customer${n === 1 ? '' : 's'} · <i>${A.naira(S.m)}</i> today`; if (!S.menu.some(([k]) => ready(k) > 0) && !S.g.some(g => g.st !== 'eat') && t2 <= 0) { t2 = 25; A.toast('No food left. Cook another pot.', 3); } }
      else if (S && S.own && !told && S.need.cook && seats.length) { told = true; A.toast('Press Business: cook a pot, then open for customers.', 4.5); } }
    t2 -= dt; if (guest()) guestTick(dt); for (const v of F.values()) friendStep(v, dt); for (const v of [...V.values()]) step(v, dt); if (W.ck) cookTick(W.ck, dt); if (W.wt) { waitTick(W.wt, dt); staffArms(); }
    for (const p of [...pops]) { p.t += dt; p.s.position.y += dt * .35; p.s.material.opacity = Math.min(1, 2.2 - p.t); if (p.t > 2.2) { p.s.removeFromParent(); p.s.material.map.dispose(); p.s.material.dispose(); pops.splice(pops.indexOf(p), 1); } }
  }
  return { update, late, arms, msg, order, menu, workers, carrying: () => !!tray, test: () => ({ S, W, F, my, seats, cookAt, V: [...V.values()].map(v => ({ i: v.i, id: v.id, k: v.k, ph: v.ph, x: v.f.root.position.x, y: v.f.root.position.y, z: v.f.root.position.z })), send }) };
}
