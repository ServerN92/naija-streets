/* Street life: dogs, cats, birds, and cows with their Fulani herders.
   - street dogs roam, sleep and bark round the compounds; some are friendly, some now and then chase a passer-by or you
     (run, or throw a punch at it, and it leaves you)
   - cats sit by the houses and run off when you come close
   - birds: a few circle high up by day; others feed on open ground and take off when you or a car comes near
   - a herd of zebus walks along a main street with two herders (straw hat, stick across the shoulders); traffic waits for them
   Models made in Blender (dog and cat from scratch, the zebus are the farm's). Everything lives near the player only. */
export function createAnimals(d) {
  const { THREE, scene, Q, load, clone, player, nodes, streetNear, roadAt, onLand, groundY, resolveCircle, inView } = d;
  const low = Q.lvl === 0, mid = Q.lvl === 1, R = Math.random, rr = (a, b) => a + (b - a) * R(), pick = a => a[Math.floor(R() * a.length)], TAU = Math.PI * 2;
  const N = { dogs: low ? 3 : mid ? 5 : 7, cats: low ? 2 : 3, cows: low ? 5 : mid ? 7 : 9, sky: low ? 8 : 14, ground: low ? 7 : 12 };
  const dbg = { all: false }; const M = {}, dogs = [], cats = [], block = []; let ready = false, T = 0, chaseCool = 50, npcCool = 25, tick = 0;
  const angle = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
  // ---- one animal's body
  const tints = {};
  function body(g, tint, scale = 1) {
    const root = clone(g.scene); root.scale.setScalar(scale); root.visible = false; root.traverse(o => { if (!o.isMesh) return; o.castShadow = Q.shadows; o.receiveShadow = Q.shadows; o.frustumCulled = false; o.layers.set(1);
      if (tint) { const k = o.material.uuid + tint.join(); let m = tints[k]; if (!m) { m = tints[k] = o.material.clone(); m.color.setRGB(tint[0], tint[1], tint[2]);   // a 4th number: how much of the coat's own colour is washed out (white and grey cattle)
          if (tint[3]) { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(pow(dot(diffuseColor.rgb,vec3(.5,.35,.15)),.62)),${tint[3].toFixed(2)});`); }; m.customProgramCacheKey = () => 'coat' + tint[3]; } } o.material = m; } });
    scene.add(root); const mix = new THREE.AnimationMixer(root), acts = {}; for (const c of g.animations) acts[c.name] = mix.clipAction(c);
    return { root, mix, acts, cur: null, x: 0, y: 0, z: 0, h: 0, v: 0, t: 0, st: 'off', tx: 0, tz: 0 }; }
  function play(a, n, ts = 1, fade = .22) { const k = a.acts[n]; if (!k) return; k.timeScale = ts; if (a.cur === n) return; k.reset().setEffectiveWeight(1).fadeIn(fade).play(); if (a.cur) a.acts[a.cur].fadeOut(fade); a.cur = n; }
  function show(a, dt, far) { const dc = Math.hypot(a.x - player.x, a.z - player.z), on = dc < far && (inView(a.x, a.y + .5, a.z, 1.6) || dbg.all); a.root.visible = on; a.y += (groundY(a.x, a.z) - a.y) * Math.min(1, dt * 10); if (!on) return;
    a.root.position.set(a.x, a.y, a.z); a.root.rotation.y = a.h; a.acc = (a.acc || 0) + dt; if (dc < 35 || a.acc > .06) { a.mix.update(a.acc); a.acc = 0; } }
  // walk toward (tx,tz) at v; true when there. Walls push it out; pushed for long = pick another way
  function go(a, dt, v, turn = 5, r = .22) { const dx = a.tx - a.x, dz = a.tz - a.z, l = Math.hypot(dx, dz); if (l < .35) return true; a.h = angle(a.h, Math.atan2(dx, dz), Math.min(1, dt * turn)); a.v += (v - a.v) * Math.min(1, dt * 5);
    const c = { x: a.x + Math.sin(a.h) * a.v * dt, z: a.z + Math.cos(a.h) * a.v * dt, y: 0 }; const hit = r && resolveCircle(c, r); if (!onLand(c.x, c.z)) return true; a.x = c.x; a.z = c.z; if (hit) { a.stuck = (a.stuck || 0) + dt; if (a.stuck > .7) { a.stuck = 0; return true; } } else a.stuck = 0; return false; }
  // a spot beside a small street, out of the player's sight unless far
  function spot(dmin, dmax) { for (let t = 0; t < 14; t++) { const e = streetNear(player.x, player.z, dmin, dmax, e => e.c >= 4 && e.c < 10); if (!e) continue; const A = nodes[e.a], k = R() * e.len, s = R() < .5 ? -1 : 1, o = e.hw + rr(.8, 3), x = A.x + e.fx * k - e.fz * o * s, z = A.z + e.fz * k + e.fx * o * s, dd = Math.hypot(x - player.x, z - player.z);
      if (dd < dmin || dd > dmax || dd < 55 && inView(x, .5, z, 2) || roadAt(x, z, .3) || !onLand(x, z)) continue; if (resolveCircle({ x, z, y: 0 }, .4)) continue; return { x, z }; } return null; }
  function place(a, dmin, dmax) { const s = spot(dmin, dmax); if (!s) return false; Object.assign(a, { x: s.x, z: s.z, hx: s.x, hz: s.z, h: R() * TAU, v: 0, st: 'idle', t: rr(1, 5), tgt: null }); a.y = groundY(a.x, a.z); return true; }
  function roam(a, rad) { const g = R() * TAU, l = rr(2, rad); a.tx = a.hx + Math.sin(g) * l; a.tz = a.hz + Math.cos(g) * l; if (roadAt(a.tx, a.tz, 0) && R() < .75) { a.tx = a.hx; a.tz = a.hz; } }
  // ---- sounds, made on the spot (no files): a bark, a yelp, a moo
  function voice(kind, x, z) { const AC = d.audio(); if (!AC) return; const l = Math.hypot(x - player.x, z - player.z); if (l > 55) return; const t = AC.ctx.currentTime, o = AC.ctx.createOscillator(), f = AC.ctx.createBiquadFilter(), g = AC.ctx.createGain(), vol = (kind === 'moo' ? .16 : .2) / (1 + l * l / 90);
    o.type = 'sawtooth'; f.type = 'bandpass'; f.Q.value = kind === 'moo' ? 1.2 : 2; const p = kind === 'moo' ? [105, 150, 118, 1.3, 420] : kind === 'yelp' ? [700, 1150, 500, .22, 1400] : [270, 420, 170, .17, 850], k = rr(.88, 1.14);
    o.frequency.setValueAtTime(p[0] * k, t); o.frequency.linearRampToValueAtTime(p[1] * k, t + p[3] * .3); o.frequency.exponentialRampToValueAtTime(p[2] * k, t + p[3]); f.frequency.value = p[4]; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + p[3] * .12); g.gain.exponentialRampToValueAtTime(.0005, t + p[3]);
    o.connect(f); f.connect(g); g.connect(AC.out); o.start(t); o.stop(t + p[3] + .05); }
  // ---- dogs
  const COATS = [null, [.3, .3, .32], [1.9, 2.3, 3.1], [1.25, .85, .7], [.62, .6, .62]];
  function dogTick(a, dt) { if (a.st === 'off') { if ((a.t -= dt) < 0) { a.t = 2; place(a, 25, 85); } return; } const dp = Math.hypot(a.x - player.x, a.z - player.z); if (dp > 125) { a.st = 'off'; a.root.visible = false; a.t = rr(0, 2); return; }
    const mode = d.mode(), me = mode === 'walk';
    // a car coming fast: out of the way
    const dv = d.car(); if (dv && Math.abs(dv.speed) > 3 && a.st !== 'run') { const q = Math.hypot(dv.x - a.x, dv.z - a.z); if (q < 8) { const fx = Math.cos(dv.h), fz = -Math.sin(dv.h), s = (-(a.x - dv.x) * fz + (a.z - dv.z) * fx) >= 0 ? 1 : -1; a.st = 'run'; a.t = 1.6; a.tx = a.x - fz * s * 9; a.tz = a.z + fx * s * 9; voice('yelp', a.x, a.z); } }
    a.t -= dt;
    if (a.st === 'idle' || a.st === 'lie') { a.v = 0; play(a, a.st === 'lie' ? 'Lie' : 'Idle'); if (a.t < 0) { if (a.st === 'idle' && R() < .3 && !roadAt(a.x, a.z, .5)) { a.st = 'lie'; a.t = rr(12, 35); } else { a.st = 'walk'; roam(a, 13); a.t = rr(6, 14); } } if (a.st === 'lie' && dp < 2 && player.speed > 2) { a.st = 'walk'; roam(a, 13); a.t = 8; } }
    else if (a.st === 'walk') { play(a, 'Walk', Math.max(.6, a.v / .75)); if (go(a, dt, 1.05) || a.t < 0) { a.st = 'idle'; a.t = rr(2, 8); } }
    else if (a.st === 'run') { play(a, 'Run', 1.15); if (go(a, dt, 5.6) || a.t < 0) { a.st = 'walk'; a.hx = a.x; a.hz = a.z; roam(a, 8); a.t = 6; } }
    else if (a.st === 'bark') { a.v = 0; play(a, 'Bark'); const q = a.tgt; a.h = angle(a.h, Math.atan2(q.x - a.x, q.z - a.z), Math.min(1, dt * 7)); if ((a.bk = (a.bk || 0) - dt) < 0) { a.bk = rr(.28, .5); voice('bark', a.x, a.z); } if (a.t < 0) { if (a.chase) { a.st = 'chase'; a.t = a.tgt === player ? 10 : 5.5; } else { a.st = 'walk'; roam(a, 10); a.t = 6; } } }
    else if (a.st === 'chase') { const q = a.tgt, l = Math.hypot(q.x - a.x, q.z - a.z); a.tx = q.x; a.tz = q.z; play(a, 'Run', a.v / 4.4 + .15); go(a, dt, q === player ? 4.5 : 4.2, 7); if ((a.bk -= dt) < 0) { a.bk = rr(.5, 1.1); voice('bark', a.x, a.z); }
      const leave = () => { a.st = 'run'; a.t = 4; a.chase = false; const g = Math.atan2(a.x - q.x, a.z - q.z) + rr(-.6, .6); a.tx = a.x + Math.sin(g) * 22; a.tz = a.z + Math.cos(g) * 22; };
      if (q === player) { if (!me) { a.st = 'walk'; roam(a, 8); a.t = 5; a.chase = false; } else if (l < 2.6 && d.swinging()) { voice('yelp', a.x, a.z); d.toast('The dog don run! You no be small person.', 2.4); leave(); } else if (l < 1.4) { d.bite(a); leave(); } else if (a.t < 0 || l > 30) { a.st = 'bark'; a.chase = false; a.t = 1.5; } }
      else if (l < 1 || a.t < 0 || q.state !== 'flee') { a.st = 'bark'; a.chase = false; a.t = 1.6; } }
    // does it pick on someone?
    if (a.wild && !a.chase && (a.st === 'walk' || a.st === 'idle') && (a.look = (a.look || 0) - dt) < 0) { a.look = 1.5;
      if (me && chaseCool < 0 && dp < 11 && dp > 2.5 && d.calm() && R() < (player.speed > 3 ? .5 : .13)) { chaseCool = rr(80, 160); a.tgt = player; a.chase = true; a.st = 'bark'; a.t = 1.1; d.toast(pick(['Dog dey chase you! Run, or fight am!', 'Ah! Street dog don vex. Run!']), 2.6); }
      else if (npcCool < 0 && dp < 60 && R() < .35) { const p = d.pedNear(a.x, a.z, 10); if (p) { npcCool = rr(35, 80); a.tgt = p; a.chase = true; a.st = 'bark'; a.t = .5; p.state = 'flee'; p.timer = 6; p.yaw = Math.atan2(p.x - a.x, p.z - a.z); } } 
      else if (dp < 7 && R() < .12) { a.tgt = player; a.chase = false; a.st = 'bark'; a.t = 1.4; } }
    show(a, dt, 95); }
  // ---- cats
  function catTick(a, dt) { if (a.st === 'off') { if ((a.t -= dt) < 0) { a.t = 3; place(a, 15, 60); } return; } const dp = Math.hypot(a.x - player.x, a.z - player.z); if (dp > 85) { a.st = 'off'; a.root.visible = false; a.t = rr(0, 3); return; } a.t -= dt;
    let near = d.mode() === 'walk' && dp < (player.speed > 2.5 ? 6 : 3), fx = player.x, fz = player.z; if (!near) for (const g of dogs) if (g.st !== 'off' && Math.hypot(g.x - a.x, g.z - a.z) < 5) { near = true; fx = g.x; fz = g.z; }
    if (near && a.st !== 'run') { const g = Math.atan2(a.x - fx, a.z - fz) + rr(-.5, .5); a.st = 'run'; a.t = 2.6; a.tx = a.x + Math.sin(g) * 12; a.tz = a.z + Math.cos(g) * 12; }
    if (a.st === 'run') { play(a, 'Run', 1.25); if (go(a, dt, 5.2, 9, .14) || a.t < 0) { a.st = 'idle'; a.t = rr(2, 5); a.hx = a.x; a.hz = a.z; } }
    else if (a.st === 'walk') { play(a, 'Walk', a.v / .42 + .1); if (go(a, dt, .6, 5, .14) || a.t < 0) { a.st = R() < .5 ? 'lie' : 'idle'; a.t = rr(5, 20); } }
    else { a.v = 0; play(a, a.st === 'lie' ? 'Lie' : 'Idle'); if (a.t < 0) { a.st = 'walk'; roam(a, 7); a.t = 9; } }
    show(a, dt, 55); }
  // ---- birds: one small shape drawn many times; the wings beat in the shader
  const B = (() => { const P = [], C = [], W = [], tri = (a, b, c, w, k) => { for (const v of [a, b, c]) { P.push(...v); C.push(k, k, k); } W.push(...w); };
    const ring = [[0, 0, .2], [.034, 0, .06], [0, .034, .06], [-.034, 0, .06], [0, -.034, .06], [.026, 0, -.1], [0, .03, -.1], [-.026, 0, -.1], [0, -.022, -.1], [0, .012, -.24]];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; tri(ring[0], ring[1 + i], ring[1 + j], [0, 0, 0], .95); tri(ring[1 + i], ring[5 + i], ring[5 + j], [0, 0, 0], .9); tri(ring[1 + i], ring[5 + j], ring[1 + j], [0, 0, 0], .9); tri(ring[5 + i], ring[9], ring[5 + j], [0, 0, 0], .8); }
    tri([0, .012, -.16], [.05, .012, -.3], [-.05, .012, -.3], [0, 0, 0], .7);
    for (const s of [1, -1]) { const a = [.02 * s, .02, .08], b = [.02 * s, .02, -.08], c = [.19 * s, .02, .075], e = [.18 * s, .02, -.075], f = [.4 * s, .02, -.05]; tri(a, b, c, [0, 0, .17], .85); tri(b, e, c, [0, .16, .17], .8); tri(c, e, f, [.17, .16, .38], .6); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('wg', new THREE.Float32BufferAttribute(W, 1)); g.computeVertexNormals();
    const n = N.sky + N.ground, fl = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); fl.setUsage(THREE.DynamicDrawUsage); g.setAttribute('fl', fl);
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.vertexShader = 'attribute float wg; attribute vec2 fl;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed.y+=wg*sin(fl.x-wg*2.2)*fl.y*(fl.y>0.?1.1:0.); if(fl.y<0.){ transformed.x*=wg>0.?.22:1.; transformed.z-=wg*.35; transformed.y-=wg*.05; }`); };
    const mesh = new THREE.InstancedMesh(g, m, n); mesh.frustumCulled = false; mesh.layers.set(1); mesh.castShadow = false; mesh.count = 0; scene.add(mesh);
    const L = []; for (let i = 0; i < n; i++) { const sky = i < N.sky, c = new THREE.Color(sky ? pick([0x2a211a, 0x1d1a18, 0x3a2c20]) : pick([0xf2efe6, 0xf2efe6, 0x7d828c, 0x5c616b])); mesh.setColorAt(i, c); L.push({ sky, ph: R() * TAU, r: rr(14, 40), y: rr(24, 46), w: rr(.12, .2) * (R() < .5 ? 1 : -1), sc: sky ? rr(1.9, 2.6) : rr(.95, 1.25), x: 0, z: 0, yy: 0, h: 0, vx: 0, vy: 0, vz: 0, st: 'off', t: 0, f: 0 }); }
    return { mesh, fl, L, cx: 0, cz: 0, gs: 'off', gt: 3, m4: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(0, 0, 0, 'YXZ'), p: new THREE.Vector3(), s: new THREE.Vector3() }; })();
  function birds(dt) { const env = d.env(), day = env.hour > 5.8 && env.hour < 18.9 && env.rain < .35 && d.mode() !== 'interior'; B.mesh.visible = day; if (!day) { B.gs = 'off'; return; }
    B.cx += (player.x - B.cx) * (Math.hypot(player.x - B.cx, player.z - B.cz) > 260 ? 1 : dt * .03); B.cz += (player.z - B.cz) * (Math.abs(player.z - B.cz) > 260 ? 1 : dt * .03);
    // the ones on the ground: a new open spot, pecking about, up and away when someone comes
    const G = B.L; B.gt -= dt; if (B.gs === 'off' && B.gt < 0) { const s = spot(16, 48); B.gt = 1.5; if (s) { B.gs = 'down'; B.gx = s.x; B.gz = s.z; B.gt = rr(30, 80); for (const b of G) if (!b.sky) { const g = R() * TAU, l = Math.sqrt(R()) * 3.4, c = { x: s.x + Math.sin(g) * l, z: s.z + Math.cos(g) * l, y: 0 }; resolveCircle(c, .2); Object.assign(b, { st: 'down', x: c.x, z: c.z, yy: groundY(c.x, c.z) + .06, h: R() * TAU, t: rr(0, 3) }); } } }
    if (B.gs === 'down') { const l = Math.hypot(player.x - B.gx, player.z - B.gz); let up = l < 5.5 || B.gt < 0 || l > 75; if (!up) for (const v of d.vehicles()) if (Math.abs(v.speed) > 2 && Math.hypot(v.x - B.gx, v.z - B.gz) < 6) { up = true; break; } if (!up) for (const a of dogs) if (a.st !== 'off' && Math.hypot(a.x - B.gx, a.z - B.gz) < 4) { up = true; break; }
      if (up) { B.gs = 'up'; B.gt = 9; const g = Math.atan2(B.gx - player.x, B.gz - player.z); for (const b of G) if (!b.sky) { const k = g + rr(-.7, .7), v = rr(4.5, 7); b.st = 'wait'; b.t = R() * .5; b.vx = Math.sin(k) * v; b.vz = Math.cos(k) * v; b.vy = rr(2.4, 3.6); } } }
    else if (B.gs === 'up' && B.gt < 0) { B.gs = 'off'; B.gt = rr(8, 25); for (const b of G) if (!b.sky) b.st = 'off'; }
    let n = 0; const M4 = B.m4, fa = B.fl.array; for (let i = 0; i < G.length; i++) { const b = G[i]; let roll = 0, pitch = 0, amp = 1;
      if (b.sky) { b.ph += b.w * dt; b.x = B.cx + Math.sin(b.ph) * b.r + 12 * Math.sin(b.r); b.z = B.cz + Math.cos(b.ph) * b.r + 12 * Math.cos(b.r * 2); b.yy = b.y + Math.sin(T * .3 + b.r) * 2; b.h = b.ph + (b.w > 0 ? Math.PI / 2 : -Math.PI / 2); roll = b.w > 0 ? -.35 : .35; const fl = Math.sin(T * .5 + b.r * 3) > .55; b.f += dt * (fl ? 13 : 0); amp = fl ? .9 : .08; }
      else if (b.st === 'off') { b.sh = 0; amp = 1; }
      else if (b.st === 'down') { amp = -1; if ((b.t -= dt) < 0) { b.t = rr(.4, 2.6); b.hop = R() < .5 ? .3 : 0; b.h += rr(-1, 1); } if (b.hop > 0) { b.hop -= dt; b.x += Math.sin(b.h) * dt * .6; b.z += Math.cos(b.h) * dt * .6; } pitch = b.t < .5 ? .7 : -.1; }
      else { if ((b.t -= dt) < 0) { b.x += b.vx * dt; b.z += b.vz * dt; b.yy += b.vy * dt; b.vy += (.9 - b.vy) * dt * .4; b.h = angle(b.h, Math.atan2(b.vx, b.vz), Math.min(1, dt * 8)); b.f += dt * 26; pitch = -.3; } else amp = -1; }
      const sc = b.st === 'off' && !b.sky ? 0 : b.sc; B.e.set(pitch, b.h, roll); B.p.set(b.x, b.yy, b.z); B.s.setScalar(sc || .0001); M4.compose(B.p, B.q.setFromEuler(B.e), B.s); M4.toArray(B.mesh.instanceMatrix.array, n * 16); fa[n * 2] = b.f + b.ph; fa[n * 2 + 1] = amp; n++; }
    B.mesh.count = n; B.mesh.instanceMatrix.needsUpdate = true; B.fl.needsUpdate = true; }
  // ---- the herd
  const H = { on: false, t: 22, cows: [], men: [], P: [], len: 0, s: 0, rest: 0 };
  function pathAt(s, o) { const P = H.P; s = Math.max(0, Math.min(H.len - .01, s)); let i = 1; while (i < P.length - 1 && P[i].s < s) i++; const a = P[i - 1], b = P[i], k = (s - a.s) / Math.max(.01, b.s - a.s); o.x = a.x + (b.x - a.x) * k; o.z = a.z + (b.z - a.z) * k; o.fx = (b.x - a.x) / Math.max(.01, b.s - a.s); o.fz = (b.z - a.z) / Math.max(.01, b.s - a.s); return o; }
  const _o = {};
  function herdStart(dmin = 55, dmax = 130, force = false) { const wild = d.bush && d.bush(); for (let t = 0; t < 12; t++) { let pts = [], L = 0; if (wild) { pts = wild; for (let i = 1; i < wild.length; i++) L += Math.hypot(wild[i][0] - wild[i - 1][0], wild[i][1] - wild[i - 1][1]); } else { const e = streetNear(player.x, player.z, dmin, dmax, e => e.drive && !e.br && e.c >= 1 && e.c <= 6 && e.len > 25 && e.hw >= 2.6); if (!e) continue;
      const da = Math.hypot(nodes[e.a].x - player.x, nodes[e.a].z - player.z), db = Math.hypot(nodes[e.b].x - player.x, nodes[e.b].z - player.z); let at = da > db ? e.a : e.b, cur = e; if (e.ow) at = e.a; const used = new Set();
      while (L < 420 && cur && !used.has(cur)) { used.add(cur); const to = cur.a === at ? cur.b : cur.a, A = nodes[at], Z = nodes[to], fx = (Z.x - A.x) / cur.len, fz = (Z.z - A.z) / cur.len, o = Math.max(1, cur.hw - 1.7), i0 = Math.min(cur.len * .3, (A.r || 0) * .6), i1 = Math.min(cur.len * .3, (Z.r || 0) * .6);
        pts.push([A.x + fx * i0 - fz * o, A.z + fz * i0 + fx * o], [Z.x - fx * i1 - fz * o, Z.z - fz * i1 + fx * o]); L += cur.len; let best = null, bk = -.2; for (const q of Z.ed) { if (used.has(q) || !q.drive || q.br || q.c > 7 || q.c < 1 || q.ow && q.a !== to) continue; const f = q.a === to ? 1 : -1, k = q.fx * f * fx + q.fz * f * fz - (q.c > 5 ? .25 : 0); if (k > bk) { bk = k; best = q; } } at = to; cur = best; } }
      if (L < (wild ? 50 : 120)) continue; const P = [{ x: pts[0][0], z: pts[0][1], s: 0 }]; for (let i = 1; i < pts.length; i++) { const a = P[P.length - 1], l = Math.hypot(pts[i][0] - a.x, pts[i][1] - a.z); if (l > .5) P.push({ x: pts[i][0], z: pts[i][1], s: a.s + l }); } H.P = P; H.len = P[P.length - 1].s;
      H.s = Math.min(26, H.len * .2); pathAt(H.s, _o); const dd = Math.hypot(_o.x - player.x, _o.z - player.z); if (!force && dd < 90 && inView(_o.x, 1, _o.z, 14)) continue; if (dd < 18 && !force) continue;
      H.cows.forEach((c, i) => { c.gap = Math.floor(i / 2) * 2.7 + rr(0, .9); c.lat = (i % 2 ? 1 : -1) * rr(.5, 1.05); pathAt(H.s - c.gap, _o); c.x = _o.x - _o.fz * c.lat; c.z = _o.z + _o.fx * c.lat; c.y = groundY(c.x, c.z); c.h = Math.atan2(_o.fx, _o.fz); c.v = .9; c.st = 'walk'; });
      const back = Math.floor(H.cows.length / 2) * 2.7; H.men = []; for (const [gap, lat] of [[-2.2, .9], [back + 2, -1.2]]) { const p = d.herder(); if (!p) continue; pathAt(H.s - gap, _o); Object.assign(p, { state: 'herd', herd: 1, x: _o.x - _o.fz * lat, z: _o.z + _o.fx * lat, yaw: Math.atan2(_o.fx, _o.fz), speed: .9, y: 0 }); H.men.push({ p, gap, lat, kit: kit() }); }
      H.on = true; H.rest = 0; H.nx = rr(18, 35); return true; } return false; }
  function herdEnd() { H.on = false; H.t = rr(70, 170); for (const c of H.cows) c.root.visible = false; for (const m of H.men) { m.kit.visible = false; KITS.push(m.kit); if (m.p.herd) { m.p.herd = 0; if (m.p.state === 'herd') d.off(m.p); } } H.men = []; }
  // the herder's straw hat (cone with a knob) and the stick across his shoulders
  const KITS = []; function kit() { if (KITS.length) return KITS.pop(); const g = new THREE.Group(), V = (x, y) => new THREE.Vector2(x, y), straw = new THREE.MeshStandardMaterial({ color: 0xb98f4e, roughness: .95, side: THREE.DoubleSide }), leather = new THREE.MeshStandardMaterial({ color: 0x5e2a1a, roughness: .8, side: THREE.DoubleSide }),
      hat = new THREE.Mesh(new THREE.LatheGeometry([V(.275, -.035), V(.2, -.008), V(.128, .01), V(.108, .055), V(.07, .115), V(.028, .16), V(.001, .168)], 22), straw), band = new THREE.Mesh(new THREE.LatheGeometry([V(.074, .114), V(.032, .165), V(.012, .19), V(.001, .195)], 16), leather), knob = new THREE.Mesh(new THREE.LatheGeometry([V(.279, -.038), V(.255, -.026)], 22), leather), cord = new THREE.Mesh(new THREE.LatheGeometry([V(.133, .013), V(.112, .05)], 18), leather), st = new THREE.Mesh(new THREE.CylinderGeometry(.013, .017, 1.35, 7).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x6b4526, roughness: .85 }));
    const top = new THREE.Group(); top.add(hat, band, knob, cord); g.add(top, st); g.userData = { top, st }; g.traverse(o => { if (o.isMesh) { o.castShadow = Q.shadows; o.layers.set(1); } }); scene.add(g); return g; }
  const _v = new THREE.Vector3();
  function herdTick(dt) { const env = d.env(), h = env.hour; if (!H.on) { if ((H.t -= dt) < 0) { H.t = 6; if (h > 6.5 && h < 18.6 && d.mode() !== 'interior' && M.cow && d.herdOk()) herdStart(); } return; }
    pathAt(H.s, _o); if (H.s >= H.len - 1 || Math.hypot(_o.x - player.x, _o.z - player.z) > 190) { herdEnd(); return; }
    if ((H.nx -= dt) < 0) { if (H.rest > 0) { H.rest = 0; H.nx = rr(20, 45); } else { H.rest = 1; H.nx = rr(4, 8); } } const v = H.rest ? 0 : .95; H.s += v * dt; if ((H.moo = (H.moo || 4) - dt) < 0) { H.moo = rr(4, 12); const c = pick(H.cows); voice('moo', c.x, c.z); }
    const dv = d.car();
    for (const c of H.cows) { pathAt(H.s - c.gap, _o); c.tx = _o.x - _o.fz * (c.lat + Math.sin(T * .15 + c.gap) * .25); c.tz = _o.z + _o.fx * (c.lat + Math.sin(T * .15 + c.gap) * .25); const l = Math.hypot(c.tx - c.x, c.tz - c.z); 
      if (l < .5 && H.rest) { c.v += (0 - c.v) * Math.min(1, dt * 3); play(c, c.gz ??= R() < .5 ? 'Graze' : 'Idle', 1, .6); } else { if (!H.rest) c.gz = null; go(c, dt, Math.min(1.7, .55 + l * .55), 2, 0); play(c, 'Walk', Math.max(.5, c.v / .85), .4); }
      if (dv && Math.hypot(dv.x - c.x, dv.z - c.z) < dv.c.def.L / 2 + .7 && Math.abs(dv.speed) > 1) { d.brake(.86); if ((c.mt || 0) < T) { c.mt = T + 4; voice('moo', c.x, c.z); d.toast('Easy! Na somebody cow be that o!', 2.2); } }
      show(c, dt, 150); }
    for (const m of H.men) { const p = m.p; if (!p.herd || p.state === 'off') { m.kit.visible = false; p.herd = 0; continue; } if (p.state === 'walk' || p.state === 'idle') p.state = 'herd';
      if (p.state === 'herd') { pathAt(H.s - m.gap, _o); const tx = _o.x - _o.fz * m.lat, tz = _o.z + _o.fx * m.lat, dx = tx - p.x, dz = tz - p.z, l = Math.hypot(dx, dz), w = l < .3 ? 0 : Math.min(1.6, .5 + l * .6); p.speed += (w - p.speed) * Math.min(1, dt * 4); if (l > .05) { p.x += dx / l * Math.min(l, p.speed * dt); p.z += dz / l * Math.min(l, p.speed * dt); } p.yaw = angle(p.yaw, l > .3 ? Math.atan2(dx, dz) : Math.atan2(_o.fx, _o.fz), Math.min(1, dt * 4)); }
      const b = p.body, up = p.state === 'herd' && b && b.root.visible; m.kit.visible = !!up; if (up) { if (m.b !== b) { m.b = b; m.head = m.neck = null; b.root.traverse(o => { if (!o.isBone) return; if (!m.head && /Head$/.test(o.name)) m.head = o; if (!m.neck && /Neck$/.test(o.name)) m.neck = o; }); } if (m.head && m.neck) { const U = m.kit.userData; m.head.getWorldPosition(_v); U.top.position.set(_v.x + Math.sin(p.yaw) * .015, _v.y + .165, _v.z + Math.cos(p.yaw) * .015); U.top.rotation.set(0, p.yaw, 0); m.neck.getWorldPosition(_v); U.st.position.set(_v.x - Math.sin(p.yaw) * .085, _v.y + .015, _v.z - Math.cos(p.yaw) * .085); U.st.rotation.set(0, p.yaw, .05); } } } }
  // ---- loading, and every frame
  (async () => { try { await new Promise(r => setTimeout(r, 2500)); const [dog, cat] = await Promise.all([load('an_dog'), load('an_cat')]);
      for (let i = 0; i < N.dogs; i++) { const a = body(dog, COATS[i % COATS.length], rr(.92, 1.12)); a.wild = i % 2 === 0; a.t = i * .4; dogs.push(a); } for (let i = 0; i < N.cats; i++) { const a = body(cat, [null, [2.2, 1.25, .6], [.3, .3, .32]][i % 3], rr(.95, 1.15)); a.t = i * .7; cats.push(a); } ready = true;
      const [cow, cow2] = await Promise.all([load('fm_cow'), load('fm_cow2').catch(() => null)]); for (let i = 0; i < N.cows; i++) H.cows.push(body(cow, [[1.02, 1, .94, .97], [.74, .42, .2, .6], [1, .97, .9, .93], [.46, .26, .13, .65], [.62, .6, .58, .8]][i % 5], i % 5 === 3 ? .72 : rr(.94, 1.06))); void cow2; M.cow = cow; } catch (e) { console.warn('animals', e); } })();
  function update(dt) { T += dt; chaseCool -= dt; npcCool -= dt; const out = d.mode() !== 'interior'; if (!out) { for (const a of [...dogs, ...cats, ...H.cows]) a.root.visible = false; B.mesh.visible = false; for (const m of H.men) m.kit.visible = false; return; }
    birds(dt); if (ready) { for (const a of dogs) dogTick(a, dt); for (const a of cats) catTick(a, dt); } herdTick(dt);
    if ((tick -= dt) < 0) { tick = .2; block.length = 0; if (H.on) for (const c of H.cows) block.push(c); for (const a of dogs) if (a.st !== 'off') block.push(a); } }
  return { update, block, debug: { dbg, dogs, cats, H, B, herdStart, place, chase: (i = 0) => { const a = dogs[i]; a.x = player.x + 5; a.z = player.z + 5; a.tgt = player; a.chase = true; a.st = 'bark'; a.t = .6; } } };
}
