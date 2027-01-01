/* ================= a footballer's match and training, as the player sees them =================
   The career (src/footballjob.js, server/src/football.js). The match runs on the server; ten times a second it says where the
   fourteen players and the ball are. Here they are drawn on the big stadium's pitch with the people, moves, sounds and camera of
   src/football.js: seven a side, with lines and goals of their own. Everybody else is drawn a moment late and smoothly; your own
   player answers your thumb at once and is pulled gently to where the server has him. No names over the heads: a real player has
   the name on the back of the shirt. The two training games (speed, accuracy) are played here on the same pitch. */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
const angD = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const K7 = { n: 7, hx: 30, hz: 19, gw: 2.5, gh: 2.1, gd: 1.5, walls: false, roll: 1.7, box: 8, boxW: 9, shoot: 17, intro: [1.1, 11], repD: 3, cam: { d: 15.5, h: 8.4, fov: 38, in: 14 }, len: 230, name: 'Career' };
const MEN = ['Tobi', 'Femi', 'Kunle', 'Emeka', 'Sadiq', 'Dayo', 'Ifeanyi', 'Bayo', 'Uche', 'Segun', 'Musa', 'Jide', 'Obinna', 'Wale', 'Kelechi', 'Lanre'], WOMEN = ['Ada', 'Bisi', 'Ngozi', 'Kemi', 'Halima', 'Simi', 'Chioma', 'Funmi', 'Zainab', 'Tola', 'Amaka', 'Nkechi', 'Bola', 'Ese', 'Aisha', 'Yemi'];
export const MY_KIT = { shirt: 0xf4f6f4, trim: 0x0b7a43, shorts: 0x0b7a43, socks: 0xf4f6f4, name: '#0b5f34' };
const FOES = [[0xc62828, 0xffffff], [0x1f5fbf, 0xffffff], [0x6a1b9a, 0xf0e6d8], [0xe0761a, 0x1b1b1d], [0xe3b21c, 0x1b1b1d], [0x26282c, 0xb9bec6]], css = c => '#' + c.toString(16).padStart(6, '0');
const CSS = `#fbUI.net #fbStam,#fbUI.net #fbNm,#fbUI.net [data-k=tackle],#fbUI.net [data-k=sprint],#fbUI.tr #fbRad,#fbUI.tr [data-k=pass],#fbUI.tr1 #fbBtns{display:none}#fbX{display:none}#fbUI.net #fbX{display:flex;align-items:center;justify-content:center;position:absolute;left:calc(env(safe-area-inset-left,0px) + 12px);top:calc(env(safe-area-inset-top,0px) + 8px);height:40px;padding:0 14px;border:0;border-radius:20px;background:rgba(10,12,16,.62);color:#fff;font:700 13px system-ui;pointer-events:auto}
#fbWait{position:fixed;inset:0;z-index:58;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:#0c1712;color:#f3f1ea;text-align:center;padding:24px;font:600 16px/1.35 system-ui}#fbWait b{font-size:24px;line-height:1.15}#fbWait span{color:#a9b8ae}
#fbUI.net .fbend{max-height:88vh;overflow:auto}#fbUI.net .fbend dl{display:grid;grid-template-columns:1fr auto;gap:5px 18px;margin:12px 0;text-align:left;font-size:14px}#fbUI.net .fbend dt{color:#cfd3da}#fbUI.net .fbend dd{margin:0;font-weight:800;text-align:right}#fbUI.net .fbend .pay{font-size:22px;font-weight:800;color:#7dffb0;margin:6px 0 10px}#fbUI.net .fbend button{min-height:44px;min-width:120px}`;

export function createNetMatch(F, SIM, A) {
  const { THREE, scene, FB, IN, $, BR, toW } = F, api = F.api;
  const N = { on: false, busy: 0, M: null, buf: [], evs: [], sheet: null, off: null, seen: 0, late: 0, lag: .13 }; let cover = null;
  // others are drawn `lag` seconds late: more on a line that comes in bursts, so they run smoothly there too
  const now = () => performance.now() / 1000;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function wait(t, s) { if (!t) { if (cover) cover.remove(); cover = null; return; } if (!cover) { cover = document.createElement('div'); cover.id = 'fbWait'; document.body.append(cover); } cover.innerHTML = `<b>${esc(t)}</b><span>${esc(s || '')}</span>`; }
  function css1() { if (!document.getElementById('fbNetCss')) { const e = document.createElement('style'); e.id = 'fbNetCss'; e.textContent = CSS; document.head.append(e); } }

  // ---- the pitch: white posts where the smaller goals stand, and nets that bulge
  const postMat = new THREE.MeshStandardMaterial({ color: 0xf3f4f2, roughness: .6 });
  function goals(M) {
    const S = M.S, g = new THREE.Group(), r = .06, up = new THREE.CylinderGeometry(r, r, K7.gh, 10), bar = new THREE.CylinderGeometry(r, r, K7.gw * 2 + r * 2, 10).rotateX(Math.PI / 2);
    for (const s of [-1, 1]) { for (const e of [-1, 1]) { const m = new THREE.Mesh(up, postMat); m.position.set(s * K7.hx, K7.gh / 2, e * (K7.gw + r)); m.castShadow = true; g.add(m); } const b = new THREE.Mesh(bar, postMat); b.position.set(s * K7.hx, K7.gh + r, 0); b.castShadow = true; g.add(b); }
    g.position.set(S.x, 0, S.z); g.rotation.y = S.ry; scene.add(g); const map = M.PI.nets[0] && M.PI.nets[0].m.material.map; M.goals = { g, geo: [up, bar] }; M.nets = [-1, 1].map(s => F.makeNet(S, K7, s, map || null)); S.fbSeven = S.fbSeven || { value: 0 }; S.fbSeven.value = 1; }
  function goalsOff(M) { if (!M.goals) return; scene.remove(M.goals.g); for (const q of M.goals.geo) q.dispose(); for (const n of M.nets) { scene.remove(n.m); n.m.geometry.dispose(); n.m.material.dispose(); } M.S.fbSeven.value = 0; M.goals = null; }

  // ---- getting there: the picture waits behind a plain card until the stadium and the players are in
  async function enter(PI, title, sub, people) {
    css1(); wait(title, sub); N.busy = 1; const p0 = A.pos(), back = { x: p0.x, z: p0.z }; api.enter(true); api.setPlayer({ x: PI.S.x, z: PI.S.z });
    const t0 = now(); while (!PI.ready && now() - t0 < 30) await new Promise(r => setTimeout(r, 150));
    let L = null; if (PI.ready && N.busy === 1) { try { L = await Promise.all(people.map(q => A.person(q.id, q.kit, q))); } catch (e) { console.warn('football people', e); } }
    if (!PI.ready || !L || L.some(m => !m) || N.busy !== 1) { if (L) for (const m of L) if (m) m.dispose(); N.busy = 0; wait(); api.enter(false, back); return null; }
    const M = { PI, K: K7, S: PI.S, back, people, t: 0, clock: 0, score: [0, 0], scorers: [], phase: 'play', pt: 0, P: [], rec: [], recT: 0, cam: { u: 0, v: 0, z: 1, p: new THREE.Vector3(), l: new THREE.Vector3() }, shake: 0, fans: [], F: [], dir: 1, opp: ['', '#ffffff', '#ffffff'], kit: [css(MY_KIT.shirt), css(MY_KIT.shorts)] };
    L.forEach((m, i) => { const q = people[i], p = { team: q.team, i, role: q.role, me: !!q.me, m, A: F.rig(m), u: 0, v: 0, vu: 0, vv: 0, face: 0, sp: 0, st: 'idle', stT: 0, cool: 0, down: 0, stam: 1, name: q.name, gk: q.role === 'gk', act: '', real: !!q.real }; p.sh = F.newShadow(); M.P.push(p); });
    M.me = M.P.find(p => p.me); M.B = { m: F.newBall(), sh: F.newBlob(), u: 0, v: 0, y: BR, vu: 0, vv: 0, vy: 0, own: null }; M.net = { update, key, cam: M2 => cam(M2) };
    FB.M = M; FB.on = true; N.M = M; N.on = true; goals(M); F.ui(true); const r = $('fbUI'); r.classList.add('net'); let x = $('fbX'); if (!x) { x = document.createElement('button'); x.id = 'fbX'; x.textContent = 'LEAVE'; x.onclick = e => { e.stopPropagation(); leaveAsk(); }; r.append(x); } x.hidden = false; N.busy = 0; wait(); return M; }
  function leave() { const M = N.M; if (N.busy) N.busy = 2; wait(); N.on = false; N.M = null; N.sheet = null; N.buf = []; N.evs = []; if (!M) return; goalsOff(M); if (M.props) for (const o of M.props) { scene.remove(o); o.traverse(q => { if (q.geometry) q.geometry.dispose(); if (q.material) q.material.dispose(); }); } const r = $('fbUI'); F.stop(); if (r) r.classList.remove('net', 'tr', 'tr1', 'tr2'); A.left(); }
  let askT = 0; function leaveAsk() { const M = N.M; if (!M) return; if (M.over) return leave(); const t = now(); if (t - askT > 3) { askT = t; api.toast(M.tr ? 'Press LEAVE again to stop the training. It will not count.' : 'Press LEAVE again to leave the match. You will not be paid for it.', 3); return; } A.send({ a: M.tr ? 'stop' : 'out' }); leave(); }

  // ================= the match =================
  async function start(m, PI) {
    if (N.on || N.busy || FB.M) return false; N.sheet = m; N.buf = []; N.evs = []; N.off = null; N.late = 0; N.lag = .13; N.seen = now(); snapIn(m.s);
    const mine = m.P[m.i].t, side = m.side, casts = A.casts(side), names = [...(side === 'f' ? WOMEN : MEN)].sort(() => Math.random() - .5), foe = m.teams[1 - mine], FC = FOES[[...foe].reduce((a, c) => a + c.charCodeAt(0), 0) % FOES.length];
    const people = m.P.map((q, i) => { const me = i === m.i, team = q.t === mine ? 0 : 1, gk = q.role === 'gk', k = team ? { shirt: FC[0], trim: FC[1], shorts: FC[1], socks: FC[0], name: css(FC[1]) } : MY_KIT;
      return { id: me ? A.me() : q.c || casts[(i * 3 + team) % casts.length], kit: gk ? { ...k, shirt: team ? 0xb9d431 : 0x3a4048, trim: 0x1c1f23, shorts: 0x1c1f23, socks: team ? 0xb9d431 : 0x3a4048 } : k, me, team, role: q.role, real: q.shirt && !me, shirt: q.shirt || '', tone: q.k, hair: q.h, size: q.z, name: q.shirt || names[i % names.length] }; });
    const M = await enter(PI, `${m.teams[mine]} v ${foe}`, 'The team bus is bringing you to the stadium…', people); if (!M) return false; if (!N.sheet) { leave(); return false; }
    M.opp = [foe, css(FC[0]), css(FC[1])]; M.half = m.half; M.mineT = mine; $('fbNa').textContent = m.teams[mine].split(' ')[0].toUpperCase().slice(0, 9); $('fbNb').textContent = foe.split(' ')[0].toUpperCase().slice(0, 9); $('fbCb').style.background = M.opp[1]; $('fbCa').style.background = MY_KIT.shorts ? css(MY_KIT.shorts) : M.kit[0];
    F.crowdLoop(.12); F.screen(PI, 'match'); const S = last(); if (S) for (let i = 0; i < M.P.length; i++) { const p = M.P[i], q = S.P[i]; p.u = q.x; p.v = q.z; p.face = q.f; } M.me.pu = M.me.u; M.me.pv = M.me.v; sync(S, true); F.say(S && S.tick > 60 ? 'You are back in the match' : 'KICK OFF', 1.8, true); return true; }
  const last = () => N.buf.length ? N.buf[N.buf.length - 1].S : null;
  function snapIn(a) { let S; try { S = SIM.unsnap(a); } catch (e) { return; } const t = now(), st = S.tick / SIM.HZ, L = last(); if (L && S.tick <= L.tick) { if (L.tick - S.tick < 90) return; N.buf = []; N.off = null; } N.off = N.off === null || Math.abs(t - st - N.off) > 1.5 ? t - st : Math.min(t - st, N.off + .004); N.seen = t; N.late = Math.max(N.late * .985, t - st - N.off); N.buf.push({ t: st, S }); if (N.buf.length > 24) N.buf.shift(); }
  // what the server says while a match is on
  function on(m) {
    if (m.t === 'fbls') { if (N.on || N.busy) snapIn(m.s); } else if (m.t === 'fblev') { if (N.on) for (const e of m.e || []) N.evs.push(e); }
    else if (m.t === 'fblgo') { N.sheet = m; snapIn(m.s); } else if (m.t === 'fblend') { if (N.on && !N.M.tr) { N.M.endIn = .7; N.M.res = m; } else N.sheet = null; }
    else if (m.t === 'fbloff') { if (N.on || N.busy) { api.toast('The match was stopped. It does not count.', 4); leave(); } } }

  function sync(S, first) {   // what does not need to be smooth
    const M = N.M; if (!S) return; M.dir = ((M.mineT === 0) === (S.half === 1)) ? 1 : -1; const s0 = S.score[M.mineT], s1 = S.score[1 - M.mineT]; if (first || s0 !== M.score[0] || s1 !== M.score[1]) { M.score = [s0, s1]; F.scoreUI(); F.screen(M.PI, 'match'); }
    const ph = { play: 'play', set: 'restart', goal: 'goal', rest: 'rest', end: 'ft' }[S.phase]; if (ph !== M.phase && !(ph === 'goal' && !M.scorer)) { const was = M.phase; M.phase = ph; M.pt = 0; if (was === 'goal' || was === 'rest') { $('fbBig').hidden = $('fbSub').hidden = true; for (const p of M.P) if (!p.gk || p.A.shotName !== 'gk_ready') F.stopShot(p, .2); M.netHit = false; } }
    M.clock = S.clock; M.halfN = S.half; }
  function event(e) { const M = N.M, p = M.P[e.i];
    if (e.k === 'pass') F.sKick(.4); else if (e.k === 'shot') F.sKick(.9); else if (e.k === 'tackle') F.sKick(.3); else if (e.k === 'post') { F.sPost(); F.say('Off the post!', 1.3); } else if (e.k === 'save') { F.say('Saved!', 1.2); F.sCrowd(.5, 1.8); }
    else if (e.k === 'corner' || e.k === 'throw' || e.k === 'goalkick') { F.sWhistle(1); F.say({ corner: 'Corner', throw: 'Throw-in', goalkick: 'Goal kick' }[e.k], 1.2); } else if (e.k === 'call') { if (p) F.play(p, 'call'); }
    else if (e.k === 'half') { F.sWhistle(2); F.say('HALF TIME', 4, true); } else if (e.k === 'end') F.sWhistle(3, true);
    else if (e.k === 'goal') { const t = e.team === M.mineT ? 0 : 1, by = e.i >= 0 ? M.P[e.i] : null, og = e.og >= 0 ? M.P[e.og] : null; M.scorer = by || og || M.P.find(q => q.team === t && !q.gk); M.goalTeam = t; M.score = [e.s[M.mineT], e.s[1 - M.mineT]]; M.scorers.push({ team: t, name: (by || og || M.scorer).name, min: e.m, own: !by }); M.phase = 'goal'; M.pt = 0; F.scoreUI(); F.screen(M.PI, 'goal'); F.sCrowd(t ? .7 : 1.25, 4); F.sWhistle(1); F.goalFX(t);
      const c = ['knee_slide', 'plane', 'cheer'][Math.floor(Math.random() * 3)]; for (const q of M.P) { if (q === by) F.play(q, c, { hold: c !== 'knee_slide' }); else if (q.gk) continue; else if (q.team === t) F.play(q, 'cheer', { hold: true, fade: .3 }); else if (Math.random() < .5) F.play(q, 'despair', { fade: .3 }); } } }

  const ballAt = S => { const b = S.ball; return [b.x, b.z, Math.max(BR, b.y)]; };
  function update(dt) {
    const M = N.M, B = M.B, me = M.me, t = now(); M.t += dt; M.pt += dt; if (M.tr) return drill(dt); if (M.over) { for (const p of M.P) { p.sp = 0; F.animTick(p, dt); F.place(p); } F.crowdTick(dt); return; }
    N.lag += (clamp(N.late + .09, .13, .38) - N.lag) * Math.min(1, dt * .8); const rt = t - (N.off ?? t) - N.lag, L = N.buf; let a = L[0], b = L[L.length - 1]; for (let i = L.length - 1; i >= 0; i--) if (L[i].t <= rt) { a = L[i]; b = L[i + 1] || L[i]; break; } if (!a) return;
    const k = b.t > a.t ? clamp((rt - a.t) / (b.t - a.t), 0, 1) : 1, A0 = a.S, S = k < .5 ? A0 : b.S, tickNow = rt * SIM.HZ; while (N.evs.length && N.evs[0].t <= tickNow) event(N.evs.shift()); sync(S);
    const newest = last(), own = newest.ball.own;
    M.P.forEach((p, i) => { const q = A0.P[i], z = b.S.P[i], act = S.P[i].act; if (act !== p.act) { p.act = act; if (act) doAct(p, act); } p.down = S.P[i].down ? 1 : 0;
      if (p === me) return; const far = Math.hypot(z.x - q.x, z.z - q.z) > 2.5, u = far ? z.x : lerp(q.x, z.x, k), v = far ? z.z : lerp(q.z, z.z, k), sp = far ? 0 : clamp(Math.hypot(z.x - q.x, z.z - q.z) / Math.max(.03, b.t - a.t), 0, 9); p.u = u; p.v = v; p.sp = lerp(p.sp, b === a ? 0 : sp, 1 - Math.exp(-dt * 10)); p.vu = Math.cos(z.f) * p.sp; p.vv = Math.sin(z.f) * p.sp; p.face += angD(p.face, q.f + angD(q.f, z.f) * k) * (1 - Math.exp(-dt * 16)); });
    mineTick(dt, newest, own === me.i);
    // the ball: with the man who has it, or on its own way; a change of man is smoothed, it never jumps
    { const o = S.ball.own, p0 = ballAt(A0), p1 = ballAt(b.S), far = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) > 6; let u = far ? p1[0] : lerp(p0[0], p1[0], k), v = far ? p1[1] : lerp(p0[1], p1[1], k), y = lerp(p0[2], p1[2], k); const mine = o === me.i && M.phase !== 'goal';
      if (mine) { u = me.u + Math.cos(me.face) * .55; v = me.v + Math.sin(me.face) * .55; y = BR; } if (o !== M.ownI) { if (M.ownI !== undefined) M.eu = [B.u - u, B.v - v]; M.ownI = o; } if (M.eu) { const f = Math.exp(-dt * 11); M.eu[0] *= f; M.eu[1] *= f; if (Math.hypot(...M.eu) > 4 || Math.hypot(...M.eu) < .02) M.eu = null; else { u += M.eu[0]; v += M.eu[1]; } }
      const du = u - B.u, dv = v - B.v, f = 1 - Math.exp(-dt * 14); B.vu = lerp(B.vu, clamp(du / Math.max(dt, .004), -32, 32), f); B.vv = lerp(B.vv, clamp(dv / Math.max(dt, .004), -32, 32), f); B.rollU = B.vu; B.rollV = B.vv; B.u = u; B.v = v; B.y = y; B.own = o >= 0 ? M.P[o] : null;
      if (M.phase === 'goal' && !M.netHit && Math.abs(u) > K7.hx + K7.gd * .45) { M.netHit = true; const s = Math.sign(u); F.netPush(M.nets[s > 0 ? 1 : 0], s * (K7.hx + K7.gd), v, y, 20, s * .6, 0, .05); F.sNet(); } }
    for (const p of M.P) { if (p.gk && M.phase !== 'goal') { if (!p.A.shot && p.sp < 1.2) F.play(p, 'gk_ready', { hold: true, fade: .2 }); else if (p.A.shotName === 'gk_ready' && p.sp > 2.4) F.stopShot(p, .15); } F.animTick(p, dt); F.place(p); }
    for (const n of M.nets) F.netTick(n, dt); F.placeBall(dt); F.marks(dt); F.crowdTick(dt); hud(newest); api.setPlayer(toW(M.S, me.u, me.v), F.yawW(M.S, me.face)); press(t);
    if (M.endIn !== undefined && (M.endIn -= dt) <= 0) { M.endIn = undefined; finish(M.res); } else if (t - N.seen > 2.5 && !M.res) { F.say('The line is slow…', 1); if (t - N.seen > 45) { api.toast('The line to the match was lost.', 4); leave(); } } }
  function doAct(p, act) { const M = N.M; if (p === M.me && M.t - (M.didT || -9) < .8 && M.did === act) return; if (act === 'pass') F.play(p, 'pass', { ts: 1.3 }); else if (act === 'shoot') F.play(p, 'shoot', { ts: 1.25 }); else if (act === 'tackle') F.play(p, p.sp > 4 ? 'slide' : 'pass', { ts: 1.35 });
    else if (act === 'dive') { const B = M.B, left = (B.u - p.u) * Math.sin(p.face) - (B.v - p.v) * Math.cos(p.face) > 0; F.play(p, left ? 'dive_l' : 'dive_r', { fade: .05 }); } }

  // your own player: runs at once, by the same numbers as on the server, and is pulled to the place the server gives
  function run(me, s, dt, skill, ball) { const max = (5 + 2.4 * skill) * (ball ? .96 : 1), a = (13 + 8 * skill) * dt; let du = (s ? s.u * s.k : 0) * max - me.vu, dv = (s ? s.v * s.k : 0) * max - me.vv; const l = Math.hypot(du, dv); if (l > a) { du *= a / l; dv *= a / l; } me.vu += du; me.vv += dv; me.pu = clamp(me.pu + me.vu * dt, -K7.hx - 1.5, K7.hx + 1.5); me.pv = clamp(me.pv + me.vv * dt, -K7.hz - 1.5, K7.hz + 1.5); }
  function mineTick(dt, S, ball) { const M = N.M, me = M.me, q = S.P[me.i], L = N.buf, prev = L.length > 1 ? L[L.length - 2].S.P[me.i] : q, free = M.phase === 'play' || S.phase === 'set' && !ball, w = L.length > 1 ? Math.max(.03, L[L.length - 1].t - L[L.length - 2].t) : .1, su = clamp((q.x - prev.x) / w, -8, 8), sv = clamp((q.z - prev.z) / w, -8, 8), lead = clamp(now() - N.off - L[L.length - 1].t, 0, .2) + .05;
    const s = free && !q.down ? F.stick() : null; if (me.pu === undefined) { me.pu = q.x; me.pv = q.z; } if (free && !q.down) run(me, s, dt, A.speed() / 100, ball); else { me.vu = me.vv = 0; }
    const tu = q.x + (free ? su * lead : 0), tv = q.z + (free ? sv * lead : 0), d = Math.hypot(tu - me.pu, tv - me.pv); if (d > 4.5) { me.pu = q.x; me.pv = q.z; } else { const f = 1 - Math.exp(-dt * (!free ? 8 : d > 1.4 ? 6 : d > .25 ? 2.2 : .6)); me.pu += (tu - me.pu) * f; me.pv += (tv - me.pv) * f; }
    me.u = me.pu; me.v = me.pv; const sp = free ? Math.hypot(me.vu, me.vv) : Math.hypot(su, sv); me.sp = lerp(me.sp, sp, 1 - Math.exp(-dt * 12)); const face = sp > .4 ? free ? Math.atan2(me.vv, me.vu) : Math.atan2(sv, su) : ball ? me.face : Math.atan2(M.B.v - me.v, M.B.u - me.u); me.face += angD(me.face, face) * (1 - Math.exp(-dt * 14));
    if (IN.shoot) IN.charge = clamp(IN.charge + dt / .85, 0, 1); M.st = s; }

  // ---- what you press goes to the server
  const r2 = v => Math.round(v * 100) / 100, mineBall = () => { const S = last(); return !!S && S.ball.own === N.M.me.i; };
  function press(t) { const M = N.M, s = M.st, x = s ? r2(s.u * s.k) : 0, z = s ? r2(s.v * s.k) : 0, l = M.sent || [9, 9, 0]; if (Math.hypot(x - l[0], z - l[1]) < .06 && (t - l[2] < .3 || !x && !z && !l[0] && !l[1])) return; if (t - l[2] < .09) return; M.sent = [x, z, t]; A.press({ x, z }); }
  function act(k, o) { const M = N.M, s = F.stick(), x = s ? r2(s.u * s.k) : 0, z = s ? r2(s.v * s.k) : 0; M.sent = [x, z, now()]; A.press({ x, z, k, ax: s ? r2(s.u) : 0, az: s ? r2(s.v) : 0, ...(o || {}) }); }
  function key(k, down) { const M = N.M; if (!M) return undefined;
    if (k === 'escape') { if (down) leaveAsk(); return true; } if (M.over) return k === ' ' || k === 'e' || k === 'enter' ? true : undefined;
    if (M.tr) { if (k === ' ' || k === 'e') { if (down) kickIt(); return true; } return k === 'v' || k === 'q' || k === 'shift' ? true : undefined; }
    if (k === ' ') { if (down) { if (mineBall()) { IN.shoot = true; IN.charge = 0; } else if (M.phase === 'play') { act('tackle'); show('tackle', M.me.sp > 4 ? 'slide' : 'pass'); } }
      else if (IN.shoot) { IN.shoot = false; if (mineBall()) { const s = F.stick(), gk = M.P.find(p => p.gk && p.team), az = s && Math.abs(s.v) > .25 ? s.v : gk && gk.v > 0 ? -.75 : .75; act('shoot', { az: r2(az), pw: r2(.4 + IN.charge * .6) }); show('shoot', 'shoot'); } IN.charge = 0; } return true; }
    if (k === 'e' || k === 'j') { if (down) { const b = mineBall(); act('pass', { pw: .6 }); if (b) show('pass', 'pass'); } return true; }
    return k === 'shift' || k === 'q' || k === 'l' ? true : undefined; }
  function show(a, move) { const M = N.M; M.did = a; M.didT = M.t; F.play(M.me, move, { ts: 1.3 }); }
  function hud(S) { const M = N.M, B = M.B, m = S.ball.own === M.me.i, ours = B.own && !B.own.team, k = m ? 2 : ours ? 1 : 0; M.radN = (M.radN || 0) + 1; if (M.radN % 4 === 0) F.radar();
    if (M.uiK !== k) { M.uiK = k; const r = $('fbUI'); r.classList.toggle('def', !k); r.querySelector('[data-k=shoot]').textContent = m ? 'SHOOT' : 'TACKLE'; r.querySelector('[data-k=pass]').textContent = m ? 'PASS' : 'CALL'; $('fbKeys').innerHTML = m ? '<b>WASD</b> run <b>E</b> pass <b>SPACE</b> shoot (hold) <b>V</b> camera' : '<b>WASD</b> run <b>SPACE</b> tackle <b>E</b> call for the ball <b>V</b> camera'; }
    const min = M.phase === 'rest' ? 'HT' : M.phase === 'ft' ? 'FT' : Math.min(90, Math.floor((S.half - 1) * 45 + S.clock / M.half * 45) + 1) + "'"; $('fbClk').textContent = min; if (min !== M.min && M.phase !== 'goal' && M.phase !== 'ft') { M.min = min; F.screen(M.PI, 'match'); } const pw = $('fbPow'); pw.hidden = !(IN.shoot && IN.charge > .05); if (!pw.hidden) pw.firstChild.style.width = IN.charge * 100 + '%'; sayTick(); }
  const sayTick = () => { const M = N.M; if (M.sayT > 0) { M.sayT -= 1 / 30; if (M.sayT <= 0) $('fbSay').hidden = true; } };
  const WHY = { away: 'You were away for too long, so this match was not paid.', idle: 'You did not run enough, so this match was not paid.', left: 'You left the match, so it was not paid.' };
  function finish(m) { const M = N.M; M.over = true; M.phase = 'ft'; M.pt = 0; IN.shoot = false; $('fbBig').hidden = $('fbSub').hidden = true; const a = m.s[m.t0], b = m.s[1 - m.t0], w = a > b, d = a === b; M.score = [a, b]; F.screen(M.PI, 'ft'); if (w) F.sCrowd(1, 4);
    for (const p of M.P) F.play(p, (p.team === 0) === w && !d ? 'cheer' : d ? 'call' : 'despair', { hold: (p.team === 0) === w && !d, fade: .3 });
    const row = (t, v) => `<dt>${t}</dt><dd>${v}</dd>`, el = $('fbEnd'); el.innerHTML = `<h3>${w ? 'YOU WIN' : d ? 'DRAW' : 'YOU LOSE'}</h3><div class="fbfs"><span style="--c:${css(MY_KIT.shorts)}">${esc($('fbNa').textContent)}</span><b>${a} - ${b}</b><span style="--c:${M.opp[1]}">${esc($('fbNb').textContent)}</span></div>
      ${m.why ? `<p>${WHY[m.why] || ''}</p>` : `<dl>${row('Your rating', `${(+m.r).toFixed(1)} of 10`)}${row('Goals', m.g)}${row('Assists', m.a)}${row('Passes', `${m.ps[0]} of ${m.ps[1]}`)}${row('Tackles', m.k)}</dl><div class="pay">+${api.naira(m.pay)}</div>`}${m.up ? `<p><b>You move up to ${esc(m.up)}!</b></p>` : ''}<div class="fbbtn"><button id="fbLeave">DONE</button></div>`; el.hidden = false; $('fbLeave').onclick = leave; }

  // ================= training: one minute each =================
  async function train(k, ms, PI) {
    if (N.on || N.busy || FB.M) return false; N.sheet = null; const M = await enter(PI, k === 'speed' ? 'Speed training' : 'Accuracy training', k === 'speed' ? 'Run through the gates before they close.' : 'Press SHOOT when the white dot is on the target.', [{ id: A.me(), kit: MY_KIT, me: true, team: 0, role: 'fwd', shirt: A.shirt(), name: A.shirt() }]); if (!M) { A.send({ a: 'stop' }); return false; }
    const r = $('fbUI'); r.classList.add('tr', k === 'speed' ? 'tr1' : 'tr2'); $('fbNa').textContent = k === 'speed' ? 'GATES' : 'HITS'; $('fbNb').textContent = 'TIME'; $('fbCb').style.background = $('fbCa').style.background = css(MY_KIT.shorts); r.querySelector('[data-k=shoot]').textContent = 'SHOOT'; r.classList.remove('def'); $('fbKeys').innerHTML = k === 'speed' ? '<b>WASD</b> run through the gate' : '<b>SPACE</b> shoot when the dot is on the target';
    M.tr = { k, left: ms / 1000, ok: 0, of: 0, n: 0 }; M.props = []; const T = M.tr, me = M.me; me.pu = k === 'speed' ? 0 : 17; me.pv = 0; M.B.m.visible = M.B.sh.visible = k !== 'speed';
    const basic = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o === 1, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -400 }), put = o => { scene.add(o); M.props.push(o); return o; };
    if (k === 'speed') { const g = new THREE.Group(), cone = new THREE.ConeGeometry(.2, .5, 14), m = new THREE.MeshStandardMaterial({ color: 0xe8641b, roughness: .8 }); T.cones = [-1, 1].map(s => { const c = new THREE.Mesh(cone, m); c.position.set(s * 1.25, .25, 0); c.castShadow = true; g.add(c); return c; }); T.pad = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.1).rotateX(-Math.PI / 2), basic(0x46c77a, .6)); T.pad.position.y = .07; T.pad.renderOrder = 2; g.add(T.pad); T.gate = put(g); gateNext(); }
    else { T.ring = put(new THREE.Mesh(new THREE.RingGeometry(.36, .5, 32), basic(0x46c77a, .95))); T.mid = put(new THREE.Mesh(new THREE.CircleGeometry(.14, 20), basic(0x46c77a, .95))); T.dot = put(new THREE.Mesh(new THREE.SphereGeometry(.1, 14, 10), basic(0xffffff))); for (const o of [T.ring, T.mid]) { o.rotation.y = M.S.ry + Math.PI / 2; } shotNext(); }
    F.say(k === 'speed' ? 'GO!' : 'Hit the target!', 1.6, true); F.sWhistle(1); return true; }
  const vmax = () => 5 + 2.4 * A.speed() / 100;
  function gateNext() { const M = N.M, T = M.tr, me = M.me; let u = 0, v = 0, d = 0; for (let i = 0; i < 30; i++) { const a = me.face + rnd(-1.5, 1.5) * (i > 12 ? 2 : 1), r = rnd(8, 13); u = (me.pu || 0) + Math.cos(a) * r; v = (me.pv || 0) + Math.sin(a) * r; if (Math.abs(u) < 25 && Math.abs(v) < 15) break; u = rnd(-20, 20); v = rnd(-12, 12); }
    d = Math.hypot(u - me.pu, v - me.pv); T.gu = u; T.gv = v; /* the gates close a little sooner every time */ T.gt = T.g0 = d / (vmax() * .8) + (T.n++ ? Math.max(.35, .98 - .03 * T.n) : 2.6); const w = toW(M.S, u, v); T.gate.position.set(w.x, 0, w.z); T.gate.rotation.y = F.yawW(M.S, Math.atan2(v - me.pv, u - me.pu)); }
  function shotNext() { const M = N.M, T = M.tr, B = M.B, me = M.me; T.bu = K7.hx - rnd(10, 14); T.bv = rnd(-6, 6); B.u = T.bu; B.v = T.bv; B.y = BR; B.vu = B.vv = 0; me.pu = me.u = T.bu - .75; me.pv = me.v = T.bv; me.face = Math.atan2(-T.bv, K7.hx - T.bu); T.tz = rnd(-1.85, 1.85); T.ty = rnd(.55, 1.55); T.sw = rnd(0, TAU); T.wait = 4.5; T.fly = 0; T.rest = 0; F.stopShot(me, .1);
    const w = toW(M.S, K7.hx, T.tz); for (const o of [T.ring, T.mid]) { o.position.set(w.x, T.ty, w.z); o.material.color.set(0x46c77a); } }
  function kickIt() { const M = N.M, T = M.tr; if (!T || T.k === 'speed' || T.done || T.fly || T.rest) return; T.az = T.dz; T.fly = .001; T.of++; F.play(M.me, 'shoot', { ts: 1.5 }); F.sKick(.9); }
  function mark(ok) { const M = N.M, T = M.tr; if (ok) { T.ok++; F.sKick(.15); } $('fbSc').textContent = `${T.ok} / ${T.of}`; }
  function drill(dt) { const M = N.M, T = M.tr, me = M.me, B = M.B; if (!T.done) T.left -= dt; $('fbClk').textContent = Math.max(0, Math.ceil(T.left)) + 's'; sayTick();
    if (T.k === 'speed') { if (!T.done) { run(me, F.stick(), dt, A.speed() / 100, false); me.u = me.pu; me.v = me.pv; me.sp = Math.hypot(me.vu, me.vv); if (me.sp > .4) me.face += angD(me.face, Math.atan2(me.vv, me.vu)) * (1 - Math.exp(-dt * 14)); T.gt -= dt; const q = clamp(T.gt / T.g0, 0, 1); T.pad.material.color.set(q > .45 ? 0x46c77a : q > .2 ? 0xe3a21c : 0xd2452f); if (Math.hypot(me.u - T.gu, me.v - T.gv) < 1.15) { T.of++; mark(true); gateNext(); } else if (T.gt <= 0) { T.of++; mark(false); F.say('Too slow', .8); gateNext(); } } else me.sp = 0; }
    else { me.sp = 0; const per = Math.max(1.5, 2.5 - T.ok * .07); T.sw += dt * TAU / per; if (!T.fly) T.dz = Math.sin(T.sw) * 2.25; const w = toW(M.S, K7.hx - .05, T.dz); T.dot.position.set(w.x, T.ty, w.z); T.dot.visible = !T.fly && !T.rest;
      if (T.fly) { T.fly += dt; const k = clamp((T.fly - .16) / .5, 0, 1); if (k > 0) { const u = lerp(T.bu, K7.hx + .9, k), v = lerp(T.bv, T.az, Math.min(1, k * 1.06)); B.vu = (u - B.u) / Math.max(dt, .004); B.vv = (v - B.v) / Math.max(dt, .004); B.u = u; B.v = v; B.y = lerp(BR, T.ty, k) + Math.sin(k * Math.PI) * .35; }
        if (k >= 1) { const ok = Math.abs(T.az - T.tz) < .5; T.fly = 0; T.rest = .9; B.vu = B.vv = 0; if (Math.abs(T.az) < K7.gw) { F.netPush(M.nets[1], K7.hx + K7.gd, T.az, T.ty, 20, .6, 0, 0); F.sNet(); } for (const o of [T.ring, T.mid]) o.material.color.set(ok ? 0xffffff : 0xd2452f); F.say(ok ? 'On target!' : 'Missed', .8); mark(ok); } }
      else if (T.rest) { T.rest -= dt; if (B.y > BR) B.y = Math.max(BR, B.y - dt * 3); if (T.rest <= 0) { T.rest = 0; if (!T.done) shotNext(); } } else if (!T.done && (T.wait -= dt) <= 0) { T.of++; mark(false); F.say('Too slow', .8); T.rest = .6; } }
    F.animTick(me, dt); F.place(me); for (const n of M.nets) F.netTick(n, dt); F.placeBall(dt); api.setPlayer(toW(M.S, me.u, me.v), F.yawW(M.S, me.face));
    if (T.left <= 0 && !T.done && !T.fly) { T.done = true; F.sWhistle(2); F.say('TIME!', 3, true); again(0); } }
  const again = (ms, n = 0) => setTimeout(() => { const M = N.M; if (M && M.tr && M.tr.done && !M.over) { if (n < 8) { clearTimeout(M.tr.more); M.tr.more = setTimeout(() => again(0, n + 1), 5000); } A.send({ a: 'end', ok: M.tr.ok, of: Math.max(1, M.tr.of) }); clearTimeout(M.tr.late); M.tr.late = setTimeout(() => { if (N.M === M && !M.over) { api.toast('No answer from the server. That training did not count.', 4); leave(); } }, 9000); } }, ms);
  function trained(m) {   // fblwait: a little too early by the server's clock; fbldone: what it brought; an error: it did not count
    const M = N.M; if (!M || !M.tr) return false; if (m.t === 'fblwait') { again(Math.min(6000, m.ms + 150)); return true; } clearTimeout(M.tr.late); if (m.t === 'err') { leave(); return false; }
    M.over = true; const T = M.tr, el = $('fbEnd'); el.innerHTML = `<h3>${m.k === 'speed' ? 'SPEED' : 'ACCURACY'}</h3><dl><dt>${m.k === 'speed' ? 'Gates in time' : 'On target'}</dt><dd>${T.ok} of ${T.of}</dd><dt>Your ${m.k}</dt><dd>${(+m.v).toFixed(1)} (+${(+m.plus).toFixed(2)})</dd></dl>${m.top ? '<p>This is the most this team can teach you. Move up to grow more.</p>' : ''}${m.up ? `<p><b>You move up to ${esc(m.up)}!</b></p>` : ''}<div class="fbbtn"><button id="fbLeave">DONE</button></div>`; el.hidden = false; $('fbLeave').onclick = leave; F.play(M.me, 'cheer', { hold: true }); return true; }
  function cam(dt) { const M = N.M; if (!M || !M.tr) return null; const T = M.tr, me = M.me, C = M.cam;
    if (T.k === 'speed') { C.u = lerp(C.u, me.u * .6 + T.gu * .4, 1 - Math.exp(-dt * 3)); C.v = lerp(C.v, me.v * .6 + T.gv * .4, 1 - Math.exp(-dt * 3)); return [C.u, C.v + 14, 11, C.u, C.v - 1, .4]; }
    return [T.bu - 5.2, T.bv * 1.25, 2.5, K7.hx, T.bv * .12, 1]; }
  return { start, train, trained, on, leave, get live() { return N.on || !!N.busy; }, get match() { return N.on && !N.M.tr; }, get training() { return N.on && !!N.M.tr; }, get ended() { return N.on && !!N.M.res; } };
}
