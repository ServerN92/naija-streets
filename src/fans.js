// Street cred love: from Correct Guy up, the area boys know you. On foot they run to you, hail you with your title and stay
// round you a little; when you drive your car they wave from the roadside and run behind it. Settle them (E) and they
// follow and hype you for a while; tell them "not today" and they go. The higher the rank, the more boys and the more often.
export const FAN_RANK = 3;
export function createFans(A) {
  const { THREE, mrr, pick } = A, S = { ev: null, next: 45 }, PI = Math.PI, B = [];
  const many = r => r < FAN_RANK ? 0 : Math.min(A.small ? 3 : 5, r >= 8 ? 5 : r >= 6 ? 4 : r >= 4 ? 3 : 2);
  const gap = r => mrr(1, 1.6) * Math.max(90, 240 - 17 * r), T = () => A.title();
  const mine = (q, E) => q.fan === E && (q.state === 'toll' || q.state === 'tollchase');
  const LINES = {
    come: () => [`${T()}! ${T()}! Wait for us!`, `See ${T()}! Boys, come!`, `Na ${T()} be that! Run come!`],
    hail: () => [`Twale, ${T()}!`, `${T()}! We dey loyal!`, 'Who dey give us hope? Na you!', 'This street na your own!', 'We dey always hail you!', `Nobody like ${T()}!`],
    ask: () => ['Anything for the boys?', 'Bless your boys today!', 'We never chop since morning o!'],
    paid: () => [`${T()} for life!`, 'Money no be your problem!', 'God go bless your hustle!', `Clear road! ${T()} dey pass!`, 'Tell me who bad pass you!', 'We dey your back!'],
    bye: () => ['Safe journey, boss!', 'We go see you later!', `Stay blessed, ${T()}!`], no: () => ['No wahala, next time!', 'Okay boss, we understand.'],
    car: () => [`Na ${T()} motor be that!`, `${T()}! Wind down glass!`, 'See correct motor!', `${T()}! Carry us go!`], hit: () => ['Boss! Wetin we do you?!'] };

  // ---------------------------------------------------------------- what they shout, over their heads
  function bubble(q, t, d = 2.8) {
    let b = B.find(o => o.q === q) || B.find(o => o.t <= 0); if (!b) { if (B.length >= 3) return; const c = document.createElement('canvas'); c.width = 512; c.height = 128; const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: m, transparent: true, depthWrite: false, toneMapped: false })); s.layers.set(1); s.renderOrder = 6; A.scene.add(s); b = { c, m, s, q: null, t: 0 }; B.push(b); }
    const g = b.c.getContext('2d'); let fs = 46; g.clearRect(0, 0, 512, 128); g.textAlign = 'center'; g.textBaseline = 'middle'; const font = () => { g.font = `700 ${fs}px 'Barlow Semi Condensed',Arial,sans-serif`; return g.measureText(t).width; }; while (font() > 456 && fs > 24) fs -= 2;
    const w = font() + 48, x = 256 - w / 2; g.fillStyle = '#fff8e8'; g.strokeStyle = '#1b1d22'; g.lineWidth = 5; g.beginPath(); g.roundRect(x, 8, w, 80, 26); g.fill(); g.stroke(); g.beginPath(); g.moveTo(238, 86); g.lineTo(256, 118); g.lineTo(276, 86); g.fill(); g.beginPath(); g.moveTo(238, 88); g.lineTo(256, 118); g.lineTo(276, 88); g.stroke();
    g.fillStyle = '#1b1d22'; g.fillText(t, 256, 50); b.m.needsUpdate = true; b.q = q; b.t = d; }
  function bubbles(dt) { for (const b of B) { b.t -= dt; const q = b.q; if (b.t <= 0 || !q || q.state === 'off' || !A.out()) { b.t = 0; b.s.visible = false; continue; } const d = Math.hypot(q.x - A.cam.position.x, q.z - A.cam.position.z), k = Math.min(3.4, Math.max(1.5, d * .24)); b.s.visible = d < 45; b.s.scale.set(k, k / 4, 1); b.s.position.set(q.x, q.y + 2 + k * .13, q.z); } }
  const shout = (E, kind, q) => { const L = E.boys.filter(o => mine(o, E)); if (L.length) bubble(q || pick(L), pick(LINES[kind]())); };

  // ---------------------------------------------------------------- they come, they go
  function boy(E, x, z, yaw) { const q = A.free(); if (!q) return false; const n = E.boys.length, C = E.casts || (E.casts = A.casts()); A.wake(q, C[n % C.length]); Object.assign(q, { x, z, y: A.ground(x, z), yaw, state: 'toll', fan: E, post: { x, z, ry: yaw }, speed: 0, tact: 'hail', tT: mrr(1, 3), stuckN: 0, fanN: n, fanB: null }); q.seq = (q.seq || 0) + 1; E.boys.push(q); return true; }
  function end(kind) { const E = S.ev; if (!E) return; const f = A.me(); if (kind) shout(E, kind); for (const q of E.boys) { if (q.fan !== E) continue; q.fan = null; if (q.state === 'toll' || q.state === 'tollchase') { if (Math.hypot(q.x - f.x, q.z - f.z) > 60) A.off(q); else A.walk(q); } } S.ev = null; S.next = gap(A.rank()) * (kind === 'no' ? 1.8 : 1); }
  function start() {
    const n = many(A.rank()), f = A.me(), v = A.car(); if (!n) return false; const E = { car: v, boys: [], ph: v ? 'wait' : 'come', t: 0, sayT: v ? 0 : .6, paid: false };
    for (let i = 0; i < 24 && !E.at; i++) { let x, z;
      if (v) { const fx = Math.cos(v.h), fz = -Math.sin(v.h), P = A.side(v.x + fx * mrr(32, 58), v.z + fz * mrr(32, 58), i % 2 ? 1 : -1); if (!P) continue; ({ x, z } = P); if ((x - v.x) * fx + (z - v.z) * fz < 18) continue; }
      else { const a = A.yaw() + mrr(-2.4, 2.4), d = mrr(20, 34); x = f.x + Math.sin(a) * d; z = f.z + Math.cos(a) * d; }
      if (A.ok(x, z)) E.at = { x, z }; }
    if (!E.at) return false;
    for (let i = 0; i < n; i++) { const a = i * 2.4, r = i ? 1.3 : 0, x = E.at.x + Math.cos(a) * r, z = E.at.z + Math.sin(a) * r; if (A.ok(x, z)) boy(E, x, z, Math.atan2(f.x - x, f.z - z)); }
    if (E.boys.length < Math.min(2, n)) { for (const q of E.boys) { q.fan = null; A.off(q); } return false; }
    S.ev = E; return true; }

  // ---------------------------------------------------------------- every frame
  const face = (q, f, dt) => { q.yaw = A.turn(q.yaw, Math.atan2(f.x - q.x, f.z - q.z), Math.min(1, dt * 7)); };
  // out of every car near him: round it, never through it (true: a car is in his way)
  function clear(q) { let hit = false; for (const v of A.cars()) { const dx = q.x - v.x, dz = q.z - v.z, D = A.size(v), L = D.L / 2 + .3, W = D.W / 2 + .4; if (Math.abs(dx) > 9 || Math.abs(dz) > 9) continue; const c = Math.cos(v.h), s = -Math.sin(v.h), a = dx * c + dz * s, b = -dx * s + dz * c; if (Math.abs(a) >= L || Math.abs(b) >= W) continue;
    hit = true; let u = a, w = b; if (L - Math.abs(a) < W - Math.abs(b)) u = (a < 0 ? -1 : 1) * L; else w = (b < 0 ? -1 : 1) * W; q.x = v.x + c * u - s * w; q.z = v.z + s * u + c * w; } return hit; }
  function go(q, x, z, sp, near, f, dt) { if (clear(q)) q.blkT = .8; else q.blkT = Math.max(0, (q.blkT || 0) - dt); const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz); if (q.blkT > 0 && Math.hypot(f.x - q.x, f.z - q.z) < 4.5 && Math.abs(f.speed || 0) < 1.6) near = 9;   // he cannot get closer: he stands where he is
    if (d > (q.state === 'toll' ? near + .7 : near)) { q.state = 'tollchase'; A.move(q, dx, dz, sp(d), dt); q.y = A.ground(q.x, q.z); q.yaw = A.turn(q.yaw, Math.atan2(dx, dz), Math.min(1, dt * 8)); return false; }
    if (q.state !== 'toll') { q.state = 'toll'; q.tT = 0; } q.speed = 0; if ((q.tT -= dt) <= 0) { q.tT = mrr(2.2, 4); q.tact = pick(['hail', 'talk', 'hail', 'argue']); } face(q, f, dt); return true; }
  function tick(dt) {
    bubbles(dt); const E = S.ev, r = A.rank();
    if (!E) { if (r < FAN_RANK || !A.out() || (S.next -= dt) > 0) return; S.next = 12; if (A.calm()) start(); return; }
    E.t += dt; if (!A.out()) return end(); const f = A.me(), v = A.car(), L = E.boys.filter(q => mine(q, E)); for (const q of L) if (q.body && q.fanB !== q.body) { q.fanB = q.body; A.dress(q, q.fanN); }   // each in his own clothes
    if (E.boys.some(q => q.fan === E && ['fight', 'hurt', 'down', 'dead', 'flee', 'getup'].includes(q.state))) { end('hit'); return; }   // you hit one: the love is over
    if (!L.length || A.trouble()) return end();
    let d = 1e9; for (const q of L) d = Math.min(d, Math.hypot(q.x - f.x, q.z - f.z)); if (d > (E.ph === 'chase' ? 42 : 95)) return end();
    if (!!v !== !!E.car) { E.car = v; E.ph = v ? 'chase' : 'hail'; E.t = E.paid ? E.t : 0; }   // you got in or out
    if ((E.sayT -= dt) <= 0) { E.sayT = mrr(3, 4.6); if (d < 34) shout(E, E.paid ? 'paid' : E.ph === 'come' ? 'come' : E.car ? 'car' : E.t > 6 && E.t % 9 > 5 ? 'ask' : 'hail'); }
    if (!E.car) {
      if (E.ph === 'come') { if (E.t > 16) return end(); if (d < 3.6) { E.ph = 'hail'; E.t = 0; E.a = Math.atan2(L[0].x - f.x, L[0].z - f.z); if (!S.told) { S.told = true; A.toast('The area boys know you! Settle them (E) and they go follow you, or just waka pass.', 4); } } }
      const a0 = E.a ?? Math.atan2(E.at.x - f.x, E.at.z - f.z); if (E.ph === 'hail' && d > 3.4) E.a = Math.atan2(L[0].x - f.x, L[0].z - f.z);   // you walk on: they come behind you
      L.forEach((q, i) => { const a = a0 + (i - (L.length - 1) / 2) * .85; go(q, f.x + Math.sin(a) * 2.2, f.z + Math.cos(a) * 2.2, e => e > 5 ? 5.4 : e > 2 ? 3.2 : 1.7, .5, f, dt); });
      if (E.ph === 'hail' && E.t > (E.paid ? 80 : 24)) return end('bye'); return; }
    // the car: they wave till it has passed them, then run behind it; it stops, and they stand by the doors
    const fx = Math.cos(v.h), fz = -Math.sin(v.h), W = A.size(v).W / 2, len = A.size(v).L / 2, sp = Math.abs(v.speed || 0), slow = sp < 1.6;
    if (E.ph === 'wait') { for (const q of L) { q.state = 'toll'; q.speed = 0; q.tact = 'hail'; face(q, f, dt); } const h = L[0], ah = (h.x - v.x) * fx + (h.z - v.z) * fz; if (ah < -1 || (slow && d < 16)) { E.ph = 'chase'; E.t = 0; } else if (E.t > 26) return end(); return; }
    L.forEach((q, i) => { const s = i % 2 ? 1 : -1, row = i >> 1, lx = slow ? .5 - row * 1.1 : -(len + 1.5 + row * 1.1), lz = s * (slow ? W + .75 : .75), x = v.x + fx * lx - fz * lz, z = v.z + fz * lx + fx * lz;
      go(q, x, z, e => Math.min(6.8, slow ? (e > 3 ? 4.6 : 1.8) : sp + e * .9), slow ? .45 : .3, f, dt); });
    if (E.t > (E.paid ? 45 : slow ? 26 : 17)) return end('bye'); }

  // ---------------------------------------------------------------- settle them
  const near = () => { const E = S.ev; if (!E || E.paid || E.ph === 'come' || E.ph === 'wait') return null; const f = A.me(), v = A.car(); if (v && Math.abs(v.speed || 0) > 1.6) return null; return E.boys.some(q => mine(q, E) && Math.hypot(q.x - f.x, q.z - f.z) < 4.2) ? E : null; };
  function menu() { const E = near(); if (!E) return; const R = A.rank() >= 6 ? 10 : 1, pay = (n, c, l) => ({ name: A.naira(n), sub: l, btn: 'GIVE', off: A.cash() < n, act() { A.close(); if (S.ev !== E || E.paid) return; if (A.cash() < n) return A.toast('Your money no reach', 2); A.spend(n); E.paid = true; E.t = 0; E.sayT = .3; A.cred(c); } });
    A.menu('THE AREA BOYS', `${E.boys.length} boys dey hail you`, [pay(5000 * R, 4, 'Small thing. They follow and hype you'), pay(50000 * R, 10, 'Correct boss. More street cred'), pay(500000 * R, 25, 'The whole area go hear about it'), { name: 'Not today', sub: 'They go leave you', btn: 'NO', act() { A.close(); if (S.ev === E) end('no'); } }]); }
  return { tick, near, menu, start, end, S, word: () => near() ? 'Settle the area boys' : '' };
}
