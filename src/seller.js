/* The seller of "the gold" (a made-up game thing): the most expensive and most forbidden hustle. Always with a side bag. The bags come only
   from player farmers, who leave them in the hiding hole of their secret farm (src/secret.js) and name the price. Clients write on the
   phone: so many bags, to such a place, before such a time; they stand there and wait. The server keeps the bags, the prices, the clock and
   the clients' trust (server/src/deal.js). Everything you see here is made in code: nothing to download. */
// where clients wait: x, z, which way they look, the name (the server has the same places: server/src/deal.js SPOTS)
export const SPOTS = [[242, -13, 1.6, 'Mushin Grand Hotel'], [-671.4, -1316.6, 1.6, 'Owambe Lounge'], [-4088, 1310, .4, 'near The Iroko Room'], [314.6, -1364.3, .4, 'Oja Market'], [-1055.8, -1638.7, 1.2, 'Ladipo Market'], [-76, -1563, -2.4, 'Township Stadium'], [1240, 665.9, -2.4, 'Royal Palm Estate'], [-71.8, -959.7, -2, 'Pearl Haven Estate'], [-1545, -905.1, -.8, 'Emerald Gardens'], [-4312.1, -756, -2, 'Diamond Court Estate'], [-1925.3, 1126.2, 2.3, 'Opebi Road'], [-4046.6, 936.1, -2.8, 'Computer Village'], [-1924.6, -532.8, 1.6, 'Ikeja GRA'], [-29, 698.2, -.8, 'Silver Park Estate'], [945.9, 557.9, .8, 'Unity Gardens Estate'], [797, 19, -2.8, 'Idi-Oro Market']];
const WHO_M = ['Big Tunde', 'DJ Flame', 'Producer K', 'Uncle Sunny', 'Slim Daddy', 'Captain Jay', 'Oga Landlord', 'Rich Boy Dami'], WHO_F = ['Madam Koko', 'Miss Banana', 'Lady Fire', 'Aunty Glow', 'Queen Zee', 'Big Sister Tomi'];
const TRUST = ['New face', 'They know you', 'Trusted', 'Big connect', 'Only the biggest clients'];
const THANKS = ['"Correct person. I go call you again."', '"Clean work. Nobody see us."', '"Na you be the real one. Waka well."', '"E complete. Oya disappear."'];

export function createSeller(api) {
  const { THREE, scene } = api, V3 = THREE.Vector3, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), F = api.farm.guest;
  const S = { d: null, t: 0, here: null }, age = () => performance.now() - S.t, is = () => api.job() === 'seller', mmss = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, bg = n => `${n} bag${n === 1 ? '' : 's'}`;
  const job = () => { const j = S.d && S.d.job; return j && j.ms - age() > 0 ? j : null; }, send = o => { const ok = api.send({ t: 'dl', ...o }); if (!ok && o.a !== 'me') api.toast('No network now. Try again small time.', 2.6); return ok; };
  // the client of an order: always the same person for the same order
  const woman = who => who % 5 < 2, nameOf = who => { const L = woman(who) ? WHO_F : WHO_M; return L[(who >> 3) % L.length]; }, person = who => { const ids = api.people(woman(who)); return ids.length ? { id: ids[who % ids.length], n: nameOf(who) } : null; };

  // ---------------------------------------------------------------- what the server says
  let wantWay = null;
  function on(m) {
    if (m.t === 'err') return api.toast(m.m, 3.8);
    if (m.t === 'dlnew') { if (is()) api.sms(`Fresh gold. A farmer left ${bg(m.n)} in the bush, ${api.naira(m.p)} each. Open My Job, go and take them before another person.`); return; }
    if (m.t === 'dlgot') { api.beep(700, .1, .14); api.ev('gold_buy', m.n); api.toast(`🎒 ${bg(m.n)} for ${api.short(m.sum)}. Your side bag has ${m.bags} now.`, 4.5); return; }
    if (m.t === 'dlend') { if (m.k === 'late') { api.beep(180, .4, .16); api.toast('⌛ You were too late. The client left, and people heard about it.', 5); leave(); } else { api.beep(880, .12, .12); setTimeout(() => api.beep(1175, .16, .12), 130); api.ev('gold_sale', m.n); api.toast(`💰 +${api.naira(m.sum)}  ${THANKS[Math.floor(Math.random() * THANKS.length)]}`, 6); leave(); } api.noWay(); return; }
    const had = job(); S.d = m; S.t = performance.now(); if (wantWay && job()) { wantWay = null; if (!had) goClient(); } refresh();
  }
  const refresh = () => api.again();
  function goClient() { const j = job(); if (!j) return; const q = SPOTS[j.s]; api.closePhone(); api.gps(q[0], q[1], `${nameOf(j.who)} · ${q[3]}`); api.toast(`📍 ${nameOf(j.who)} is waiting at ${q[3]}. You have ${mmss((j.ms - age()) / 1000)}.`, 4.5); }

  // ---------------------------------------------------------------- the pages: My Job on the phone, and the hiding hole
  function rows() {
    if (!is()) return []; const say = (name, sub, o = {}) => ({ name, sub, ...o });
    if (!api.signed()) return [{ h: 'The seller', rows: [say('Play online to start', 'Farmers and money are on the server', { btn: 'SIGN IN', act: api.signIn })] }]; const d = S.d; if (!d) { send({ a: 'me' }); return [{ h: 'The seller', rows: [say('Connecting…', 'One moment')] }]; } if (age() > 20000) send({ a: 'me' });
    if (!d.in) return [{ h: 'Start here', rows: [say('🎒 Side bag and client book', `One time. The bag holds ${d.cap}. The book has every big client in Lagos`, { btn: api.short(d.join), off: api.cash() < d.join, warn: true, act: () => { api.sync(); send({ a: 'join' }); } }), say('Very illegal, very expensive', 'You buy only from farmers who grow in secret. Clients pay millions, later more than a billion')] }];
    const j = job(), A = [say(`🎒 ${d.bags} of ${d.cap} bags in your side bag`, `${bg(d.sold)} delivered · ${api.short(d.made)} made · ${d.late} missed`), say(`🤝 ${TRUST[d.tr]}`, d.nx ? `${d.nx - d.sold} more bags and bigger orders come` : 'You are at the top')], out = [{ h: 'Your side bag', rows: A }];
    if (j) out.push({ h: 'Your order', rows: [say(`${bg(j.n)} to ${nameOf(j.who)}`, `${SPOTS[j.s][3]} · pays ${api.short(j.n * j.p)} · ${mmss((j.ms - age()) / 1000)} left${d.bags < j.n ? ` · you need ${j.n - d.bags} more` : ''}`, { warn: true, btn: 'WAY', act: goClient }), say('Leave this order', 'The client will remember it', { btn: 'LEAVE', act: () => { send({ a: 'quit' }); api.noWay(); leave(); } })] });
    else out.push({ h: 'Clients writing now', rows: d.of.filter(o => o.ms - age() > 0).map(o => say(`${bg(o.n)} · ${api.short(o.n * o.p)}`, `${nameOf(o.who)}, ${SPOTS[o.s][3]}, ${api.far(SPOTS[o.s])} away${d.bags < o.n ? ` · you have ${d.bags}` : ''}`, { btn: 'TAKE', act: () => { wantWay = 1; send({ a: 'take', id: o.id }); } })) });
    out.push({ h: 'Farmers selling', rows: d.fs.length ? d.fs.map(f => say(`${bg(f.n)} · ${api.short(f.p)} each`, `Hidden place, ${api.far(api.sites[f.s])} away. Go alone`, { btn: 'WAY', act: () => { const q = api.sites[f.s]; api.closePhone(); api.gps(q[0], q[1], 'Hidden place in the bush'); api.toast('📍 Look in the hiding hole when you reach.', 3.5); } })) : [say('Nobody is selling now', 'Only farmers can grow it. You get a message when one of them leaves bags')] });
    return out;
  }
  // in the hiding hole: a farmer leaves bags and names the price; a seller takes them
  function hole(site, bags) {
    const d = S.d, R = []; if (!d) { send({ a: 'me' }); return R; }
    if (d.my) R.push({ name: `💰 ${bg(d.my.n)} waiting for a seller`, sub: `${api.naira(d.my.p)} each. You are paid at once, even when you are not playing`, btn: 'TAKE BACK', act: () => { send({ a: 'back' }); api.closeMenu(); } });
    else if (bags > 0 && !d.in) R.push({ name: `💰 Leave ${bg(bags)} for a seller`, sub: 'Choose your price. The money comes to you by itself', btn: 'PRICE', act: () => api.openMenu('YOUR PRICE', `${bg(bags)} of gold`, () => d.prices.map((p, i) => ({ name: `${api.naira(p)} a bag`, sub: `${api.short(p * bags)} for all · ${['sells fast', 'a good price', 'a high price', 'only the big sellers'][i]}`, btn: 'LEAVE', act: () => { send({ a: 'post', n: bags, p }); api.closeMenu(); api.toast(`🌿 ${bg(bags)} left for a seller at ${api.naira(p)} each.`, 4); } }))) });
    if (is() && d.in) { const L = d.fs.filter(f => f.s === site), room = d.cap - d.bags; if (!L.length) R.push({ name: 'No bags from a farmer here now', sub: 'Your phone tells you when somebody leaves some', btn: '·', off: true });
      for (const f of L) for (const n of new Set([1, Math.min(f.n, room)])) if (n > 0) R.push({ name: `🎒 Take ${bg(n)}`, sub: `From ${f.w} · ${api.naira(f.p)} each · ${f.n} here`, btn: api.short(n * f.p), off: api.cash() < n * f.p, act: () => { api.sync(); send({ a: 'buy', u: f.u, n, p: f.p }); api.closeMenu(); } }); if (L.length && room < 1) R.push({ name: 'Your side bag is full', sub: 'Deliver some first', btn: '·', off: true }); }
    return R;
  }

  // ---------------------------------------------------------------- the client: stands there, takes the packet, walks away
  let C = null, away = null, gone = -1e9, bub = null, pack = null;
  function leave() { if (!C) return; if (away) api.client.free(away.p); C.p.act = null; away = { p: C.p, t: 0 }; C = null; if (bub) bub.visible = false; }   // walks off, and becomes one of the people on the road
  function bubble() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = 'rgba(12,16,12,.86)'; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.fill(); g.lineWidth = 8; g.strokeStyle = '#F2B705'; g.stroke(); g.lineWidth = 5; g.strokeStyle = '#c98a4b'; g.beginPath(); g.moveTo(42, 60); g.bezierCurveTo(46, 18, 82, 18, 86, 60); g.stroke(); g.fillStyle = '#7a4320'; g.beginPath(); g.roundRect(35, 56, 58, 40, 9); g.fill(); g.fillStyle = '#a8622f'; g.beginPath(); g.roundRect(35, 56, 58, 24, [6, 6, 14, 14]); g.fill(); g.fillStyle = '#F2C14B'; g.fillRect(59, 74, 10, 12); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); s.layers.set(1); s.scale.setScalar(.62); scene.add(s); return s; }
  // a brown paper packet with tape round it
  function packet() { const G = new THREE.Group(), m = (g, c, r) => { const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: c, roughness: r })); o.layers.set(1); G.add(o); return o; }; m(new THREE.BoxGeometry(.17, .07, .12), 0xa87c4a, .92); m(new THREE.BoxGeometry(.174, .074, .022), 0xd9c9a2, .35); m(new THREE.BoxGeometry(.022, .074, .124), 0xd9c9a2, .35); G.visible = false; scene.add(G); return G; }
  function clientTick(dt, p) {
    const j = job(), q = j && SPOTS[j.s], d = q ? Math.hypot(q[0] - p.x, q[1] - p.z) : 1e9;
    if (C && !api.client.ok(C.p)) { C.p.hs = 0; C = null; gone = performance.now(); if (bub) bub.visible = false; }   // somebody hit the client: another one of them comes back later
    if (C && (!j || C.k !== j.who + ':' + j.s || d > 170)) { if (d > 60) { api.client.off(C.p); C = null; if (bub) bub.visible = false; } else leave(); }
    if (j && !C && d < 130 && api.outside() && performance.now() - gone > 12000) { const w = person(j.who), pd = w && api.client.make(w.id, q[0], q[1], q[2]); if (pd) C = { p: pd, k: j.who + ':' + j.s, n: w.n, q }; }
    if (C) { const near = d < 6, o = C.p; if (Math.hypot(o.x - q[0], o.z - q[1]) > .5) api.client.go(o, q, dt); else { o.speed = 0; o.act = near ? 'talk' : null; o.yaw = api.lerpA(o.yaw, near ? Math.atan2(p.x - o.x, p.z - o.z) : q[2], Math.min(1, dt * 4)); } bub = bub || bubble(); bub.visible = d < 90 && !F.busy() && api.outside(); bub.position.set(o.x, o.y + 2.2 + .06 * Math.sin(performance.now() * .003), o.z); }
    if (away) { away.t += dt; const o = away.p; if (!api.client.ok(o)) away = null; else if (away.t > 1.6) { api.client.free(o); away = null; } }
    S.here = null; api.hold(!!C && d < 12); if (!C || d > 2.7 || !api.walking() || F.busy()) return;
    S.here = S.d.bags < j.n ? { t: `${C.n} wants ${bg(j.n)}. You have ${S.d.bags}`, act: () => api.toast(`"${bg(j.n)}, I said. Go and find the rest. I am waiting small."`, 3.4) } : { t: `Give ${C.n} ${bg(j.n)} · ${api.short(j.n * j.p)}`, act: hand };
  }
  function hand() {
    const c = C, w = api.player(); if (!c || F.held()) return c && api.toast('Put down what you are carrying first.'); const y = Math.atan2(c.p.x - w.x, c.p.z - w.z), f = [Math.sin(y), Math.cos(y)], D = Math.hypot(c.p.x - w.x, c.p.z - w.z); pack = pack || packet();
    F.work('dgive', [...(D > 1.25 || D < .75 ? [{ go: { x: c.p.x - f[0] * 1.05, z: c.p.z - f[1] * 1.05 }, sp: 1.3, must: false }] : []), { a: 'give', d: 1.7, yaw: y, on: k => { const g = api.farm.guest.kit.giveAt, r = cl((k - .52) / .2), h = r > 0 && api.client.hand(c.p); pack.visible = k > .1 && !!g; if (!g) return; a.copy(g); a.y += .05; if (h) to.copy(h); else to.set(c.p.x - f[0] * .24, c.p.y + 1.02, c.p.z - f[1] * .24); if (h) to.y += .06; pack.position.copy(a).lerp(to, r * r * (3 - 2 * r)); pack.rotation.set(0, y, 0); } }], () => { pack.visible = false; api.sync(); send({ a: 'give' }); }, {}); }
  const a = new V3(), to = new V3();

  // ---------------------------------------------------------------- the side bag: cut to the body and the clothes it hangs on
  let MT = null; function mats() {
    if (MT) return MT; const c = document.createElement('canvas'); c.width = 256; c.height = 192; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 192); for (let i = 0; i < 1500; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.12)'; g.fillRect(Math.random() * 256, Math.random() * 192, 1 + Math.random() * 3, 1 + Math.random() * 2); }
    g.strokeStyle = 'rgba(255,226,170,.95)'; g.lineWidth = 2.5; g.setLineDash([8, 5]); g.strokeRect(11, 11, 234, 170); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const M = (color, roughness, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o }); return MT = { body: M(0x3a1d0e, .55), flap: M(0x5c2f16, .48, { map: t }), strap: M(0x331a0c, .6, { side: THREE.DoubleSide }), gold: M(0xd9a93a, .28, { metalness: .85 }) };
  }
  // the bag in its own space: x along the hip (front to back), y up, z away from the body; the strap holds it at the top
  function bagMesh() {
    const m = mats(), G = new THREE.Group(), add = (g, mt, x, y, z) => { const o = new THREE.Mesh(g, mt); o.position.set(x, y, z); o.layers.set(1); o.castShadow = !api.low; G.add(o); return o; };
    const sh = (w, h, r0, r1) => { const q = new THREE.Shape(); q.moveTo(-w + r0, -h); q.lineTo(w - r0, -h); q.quadraticCurveTo(w, -h, w, -h + r0); q.lineTo(w, h - r1); q.quadraticCurveTo(w, h, w - r1, h); q.lineTo(-w + r1, h); q.quadraticCurveTo(-w, h, -w, h - r1); q.lineTo(-w, -h + r0); q.quadraticCurveTo(-w, -h, -w + r0, -h); return q; }, ex = (q, d, b) => { const e = new THREE.ExtrudeGeometry(q, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 5 }); e.translate(0, 0, -d / 2); return e; };
    add(ex(sh(.125, .09, .035, .015), .05, .012), m.body, 0, -.09, .035); const f = ex(sh(.13, .068, .05, .012), .006, .004), P = f.attributes.position, U = f.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, (P.getX(i) + .134) / .268, (P.getY(i) + .072) / .144); add(f, m.flap, 0, -.065, .08); add(new THREE.BoxGeometry(.268, .012, .085), m.flap, 0, .008, .037);
    add(new THREE.BoxGeometry(.034, .03, .01), m.gold, 0, -.125, .087); add(new THREE.BoxGeometry(.014, .014, .012), m.body, 0, -.125, .09); for (const x of [-.115, .115]) { const r = add(new THREE.TorusGeometry(.016, .0035, 6, 14), m.gold, x, .02, .035); r.rotation.y = Math.PI / 2; } return G;
  }
  // the strap: the body is cut along a slanting plane, from the right shoulder to the left hip; a belt is pulled tight round that cut
  function wear(root) {
    const B = {}; root.updateWorldMatrix(true, true); root.traverse(o => { if (o.isBone) for (const [k, re] of [['hip', /Hips$/], ['sp', /Spine1$/], ['nk', /Neck$/], ['la', /LeftArm$/], ['ra', /RightArm$/]]) if (!B[k] && re.test(o.name)) B[k] = o; }); if (!B.hip || !B.sp || !B.nk || !B.la || !B.ra) return null;
    const at = b => b.getWorldPosition(new V3()), H = at(B.hip), N = at(B.nk), RA = at(B.ra), LA = at(B.la), up = N.clone().sub(H).normalize(), lf = LA.clone().sub(RA); lf.addScaledVector(up, -lf.dot(up)).normalize(); const fw = lf.clone().cross(up).normalize(), wide = LA.distanceTo(RA);
    const P1 = N.clone().lerp(RA, .55), P2 = H.clone().addScaledVector(lf, wide * .42).addScaledVector(up, .02), d = P1.clone().sub(P2); d.addScaledVector(fw, -d.dot(fw)).normalize(); const n = d.clone().cross(fw).normalize(), lo = P2.clone().sub(P1).dot(d) - .05, pts = [], v = new V3();
    root.traverse(o => { if (!o.isSkinnedMesh || !o.visible || /hair|scalp|eye|lash|brow|teeth|tongue/i.test(o.name)) return; let u = o.parent, vis = true; while (u && u !== root) { if (!u.visible) vis = false; u = u.parent; } if (!vis) return; const A = o.geometry.attributes, no = o.skeleton.bones.map(b => /Arm|Hand|Head|Neck|Leg$|Foot|Toe/.test(b.name) && !/UpLeg$/.test(b.name)), k = A.position.count; if (!A.skinIndex) return;
      for (let i = 0; i < k; i++) { let w = 0, bi = 0; for (let e = 0; e < 4; e++) { const q = A.skinWeight.getComponent(i, e); if (q > w) { w = q; bi = A.skinIndex.getComponent(i, e); } } if (no[bi]) continue; o.getVertexPosition(i, v); v.applyMatrix4(o.matrixWorld).sub(P1); if (Math.abs(v.dot(n)) > .024) continue; const a = v.dot(d); if (a < lo || a > .16) continue; pts.push([a, v.dot(fw)]); } });
    if (pts.length < 12) return null; pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const X = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = L => { const h = []; for (const p of L) { while (h.length > 1 && X(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; }, hull = [...half(pts), ...half([...pts].reverse())];
    // even steps round the belt, each pushed a little out from the cloth
    const seg = [], L = hull.length; for (let i = 0; i < L; i++) { const a = hull[i], b = hull[(i + 1) % L], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(l / .03)); for (let k = 0; k < m; k++) seg.push([a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m]); }
    const K = seg.length, pos = [], idx = [], ci = seg.map((_, i) => { const a = seg[(i + K - 2) % K], b = seg[(i + 2) % K], t = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...t) || 1; return [t[1] / l, -t[0] / l]; }); const wd = .019; let low = 0; for (let i = 0; i < K; i++) { if (seg[i][0] < seg[low][0]) low = i; for (const [o, s] of [[.004, -1], [.012, -1], [.012, 1], [.004, 1]]) { v.copy(P1).addScaledVector(d, seg[i][0] + ci[i][0] * o).addScaledVector(fw, seg[i][1] + ci[i][1] * o).addScaledVector(n, s * wd); pos.push(v.x, v.y, v.z); } const a = i * 4, b = (i + 1) % K * 4; for (let e = 0; e < 4; e++) { const f = (e + 1) % 4; idx.push(a + e, b + e, a + f, a + f, b + e, b + f); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.applyMatrix4(B.sp.matrixWorld.clone().invert()); const gg = g.toNonIndexed(); gg.computeVertexNormals(); const st = new THREE.Mesh(gg, mats().strap); st.layers.set(1); st.castShadow = !api.low; B.sp.add(st);
    let f0 = 9, f1 = -9; for (const q of seg) if (q[0] < seg[low][0] + .07) { f0 = Math.min(f0, q[1]); f1 = Math.max(f1, q[1]); }   // the bag hangs under the middle of the strap, a little to the back so the arm is free
    const bf = Math.max(f1 - .14, Math.min((f0 + f1) / 2 - .015, seg[low][1] - .05)), bag = bagMesh(), O = P1.clone().addScaledVector(d, seg[low][0]).addScaledVector(fw, bf).addScaledVector(lf, .008).addScaledVector(up, .005), M = new THREE.Matrix4().makeBasis(fw.clone().negate(), up, lf).setPosition(O); bag.matrixAutoUpdate = false; bag.matrix.copy(B.sp.matrixWorld).invert().multiply(M); B.sp.add(bag);
    return { off() { st.removeFromParent(); bag.removeFromParent(); gg.dispose(); }, bag };
  }
  const W = new Map(); let wt = 0;   // who wears one now: you, and the sellers near you
  function bags(dt) {
    if ((wt -= dt) > 0) return; wt = .5; const want = new Map(); if (is() && S.d && S.d.in) { const o = api.body(); if (o) want.set('me', o); } for (const R of api.others()) if (/^seller:/.test(R.jb)) want.set(R.id, { root: R.inner, key: R.f });
    for (const [k, w] of [...W]) { const q = want.get(k); if (!q || q.root !== w.root || q.key !== w.key) { if (w.b) w.b.off(); W.delete(k); } }
    for (const [k, q] of want) if (!W.has(k)) { let b = null; try { b = wear(q.root); } catch (e) { console.warn('side bag', e); } W.set(k, { ...q, b }); break; }   // one each time: cutting the belt takes a few milliseconds
  }

  // ---------------------------------------------------------------- the card on the screen
  let el = null, sig = ''; function card() { const j = is() && api.signed() ? job() : null; if (!el) { if (!j) return; const st = document.createElement('style'); st.textContent = '.dlcard{margin-top:5px;width:max-content;max-width:min(300px,52vw);background:rgba(20,14,8,.74);color:#FFF3DC;border:1px solid rgba(217,169,58,.6);border-radius:10px;padding:5px 10px 6px;font:600 12.5px/1.25 "Barlow Semi Condensed",system-ui,sans-serif;pointer-events:none}.dlcard[hidden]{display:none}.dlcard b{display:block;font-size:14px}@media (max-height:480px){.dlcard{padding:3px 10px 4px}.dlcard span{display:none}}.dlcard.hot{border-color:#ff7a3a;background:rgba(70,22,8,.82)}'; document.head.append(st); el = document.createElement('div'); el.className = 'dlcard'; el.setAttribute('role', 'status'); el.innerHTML = '<b></b><span></span>'; (document.querySelector('.hud .tl') || document.body).append(el); }
    el.hidden = !j || F.busy(); if (el.hidden) return; const l = (j.ms - age()) / 1000, a = S.d.bags < j.n ? `🎒 Find ${bg(j.n - S.d.bags)} more · ${mmss(l)}` : `🎒 ${bg(j.n)} · ${api.short(j.n * j.p)} · ${mmss(l)}`, b = S.d.bags < j.n ? `You have ${S.d.bags}. Find ${j.n - S.d.bags} more from a farmer` : `${nameOf(j.who)}, ${SPOTS[j.s][3]}`; if (a + b === sig) return; sig = a + b; el.className = 'dlcard' + (l < 180 ? ' hot' : ''); el.children[0].textContent = a; el.children[1].textContent = b; }

  let t1 = 0, poll = 0; function update(dt) { if (!api.started()) return; clientTick(dt, api.player()); bags(dt); if ((t1 -= dt) <= 0) { t1 = .25; card(); } if ((poll -= dt) <= 0) { poll = 90; if (is() && api.signed()) send({ a: 'me' }); } }
  return { on, update, rows, hole, near: () => !!S.here, prompt: () => S.here ? S.here.t : null, action: () => { if (!S.here) return false; S.here.act(); return true; }, joined: () => !!(S.d && S.d.in), state: S, wear, sellSpot: () => { const j = job(); return j ? { x: SPOTS[j.s][0], z: SPOTS[j.s][1], name: `${nameOf(j.who)} · ${SPOTS[j.s][3]}` } : null; }, buySpot: () => { const f = S.d && S.d.fs[0], q = f && api.sites[f.s]; return q ? { x: q[0], z: q[1], name: 'Hidden place in the bush' } : null; } };
}
