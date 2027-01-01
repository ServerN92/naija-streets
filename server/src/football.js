// The footballer: a men's side and a women's side, three teams to climb, match days and training days.
//
// A game day (two real hours) is a match day or a training day, one after the other; every real day they change places, so
// somebody who only plays in the evening meets both. On a match day there is a kick-off every ten minutes. Real players who sign
// up for the same team play together; NPCs fill the other places, and take the place of anybody who leaves.
//
// WHO DECIDES: the match runs here (footballsim.js), not on the phone. A page sends only what its player presses (run this way,
// pass, shoot, tackle). The ball, the goals, the score, the rating and the pay come from this machine's own match, so there is no
// message in which a page could say "I won" or "I scored". What a page can still do is press the buttons very well.
// Training is a small game on the phone, so its result is only a claim: the claim moves the gain between a half and the whole of
// one session, and the server keeps the rest: the day, the time it took, where the player stood, two sessions of each kind a day,
// and the highest level a team can teach.
import crypto from 'node:crypto';
import { dayKey } from './banker.js';
import { DAY_MINUTES } from './clock.js';
import { cleanChat } from './auth.js';
import * as SIM from './footballsim.js';
const K = 1e3, M = 1e6, DAY = DAY_MINUTES * 60e3, MIN = 60e3, DAYS = 864e5;
export const FOOTBALL = {
  // pay for each player, as the user gave it: a draw is 45% of the win; a lost match in team 2 pays what it pays in team 1; team 3
  // has 1.2 million only for a win and 900,000 for every match it does not win
  teams: [
    { name: 'Mushin Stars', win: 500 * K, draw: 225 * K, loss: 100 * K, level: 40, cap: 50, foes: ['Ojuelegba United', 'Idi-Araba Rangers', 'Ilupeju Lions', 'Shomolu Boys'] },
    { name: 'Surulere Rangers', win: 800 * K, draw: 360 * K, loss: 100 * K, level: 60, cap: 75, foes: ['Yaba Warriors', 'Festac City', 'Agege Thunder', 'Apapa Dockers'] },
    { name: 'Eko United', win: 1.2 * M, draw: 900 * K, loss: 900 * K, level: 80, cap: 100, foes: ['Oyo Thunder', 'Delta Royals', 'Arewa Stars', 'Coal City Boys'] }],
  // to move up: all of it, counted from the day you came into the team. rating: the mean of the last ten matches;
  // goals: goals and assists together, or `great` instead, the rating of somebody who plays very well without scoring
  up: [{ matches: 12, wins: 6, train: 16, skill: 45, rating: 7, goals: 8, great: 7.3 }, { matches: 30, wins: 14, train: 32, skill: 70, rating: 7.2, goals: 20, great: 7.5 }],
  start: 30, perDay: 4, drills: 2, trainMs: 60e3, trainOpen: 20 * MIN, near: 150, gain: 1.5, low: .5,
  rest: 3, slip: .5, most: 10,       // after three days without training both skills slip by half a point a day, ten points at most
  size: 7, first: 5 * MIN, every: 10 * MIN, stay: .6, busy: .3, live: 60,   // paid: on the pitch for 60% of the match, and moving for 30% of that
};
export const SKILLS = ['speed', 'accuracy'];
const inDay = t => ((t % DAY) + DAY) % DAY;
export const dayKind = t => { const n = Math.floor(t / DAY); return (n + Math.floor(n / (DAYS / DAY))) % 2 ? 'train' : 'match'; };
export function nextKick(t) { for (let d = Math.floor(t / DAY) * DAY, i = 0; i < 6; i++, d += DAY) { if (dayKind(d) !== 'match') continue; for (let k = d + FOOTBALL.first; k < d + DAY; k += FOOTBALL.every) if (k > t) return k; } return 0; }
export const nextTrain = t => { if (dayKind(t) === 'train') return t; let d = Math.floor(t / DAY) * DAY; do d += DAY; while (dayKind(d) !== 'train'); return d; };
export const matchPay = (tm, us, them) => { const T = FOOTBALL.teams[tm]; return us > them ? T.win : us < them ? T.loss : T.draw; };
export const trainGain = (level, ok = 1) => FOOTBALL.gain * (1 - level / 130) * (FOOTBALL.low + (1 - FOOTBALL.low) * Math.max(0, Math.min(1, ok)));
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0, r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
// what is still missing for the next team: [what, have, need], or null in the last team
export function needs(d) {
  const U = FOOTBALL.up[d.tm]; if (!U) return null; const q = d.cur, rt = r2(mean(d.rt)), full = d.rt.length >= 10;
  return [['matches', q.m, U.matches], ['wins', q.w, U.wins], ['training', q.tr, U.train], ['speed', r1(d.sp), U.skill], ['accuracy', r1(d.ac), U.skill], ['rating', full ? rt : 0, U.rating], ['goals', full && rt >= U.great ? U.goals : q.g + q.a, U.goals]];
}
export const mayMoveUp = d => { const n = needs(d); return !!n && n.every(([, h, w]) => h >= w); };
// the name for the back of the shirt: letters, and a space, a dot, a ' or a - between them
export function shirtName(s) { s = String(s || '').replace(/\s+/g, ' ').trim(); if (!/^[A-Za-z](?:[A-Za-z .'-]{0,10}[A-Za-z.])$/.test(s) || cleanChat(s) !== s || cleanChat(s.replace(/[ .'-]/g, '')).includes('*')) return ''; return s.toUpperCase(); }

const fresh = () => ({ m: 0, w: 0, d: 0, l: 0, g: 0, a: 0, tr: 0 });
export function createFootball({ db, now = () => Date.now(), log = () => {}, ctx, seed = () => crypto.randomInt(1, 2 ** 31) }) {
  const raw = db.raw; raw.exec('CREATE TABLE IF NOT EXISTS football(uid INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, data TEXT NOT NULL);');
  const Q = { get: raw.prepare('SELECT data FROM football WHERE uid=?'), put: raw.prepare('INSERT INTO football(uid,data) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET data=excluded.data') };
  const dayNo = k => Math.round(Date.parse(k + 'T00:00:00Z') / DAYS);
  function recOf(uid) {
    const r = Q.get.get(uid); let d = null; try { d = r ? JSON.parse(r.data) : null; } catch (e) { d = null; }
    d = { on: 0, side: '', tm: 0, sp: FOOTBALL.start, ac: FOOTBALL.start, bs: 0, ba: 0, td: '', sd: '', day: '', n: 0, ts: 0, ta: 0, start: 0, drill: '', x: 0, z: 0, all: fresh(), cur: fresh(), rt: [], shirt: '', earned: 0, ...(d || {}) };
    const T = dayKey(now()); if (d.day !== T) { d.day = T; d.n = d.ts = d.ta = 0; }
    if (d.td) { const from = Math.max(dayNo(d.td) + FOOTBALL.rest, d.sd ? dayNo(d.sd) : 0), late = dayNo(T) - from; if (late > 0) { d.sd = T; const f = (v, b) => r2(Math.max(Math.min(v, FOOTBALL.start), b - FOOTBALL.most, v - late * FOOTBALL.slip)); d.sp = f(d.sp, d.bs); d.ac = f(d.ac, d.ba); } }   // keep training, or it goes
    return d;
  }
  const save = (uid, d) => Q.put.run(uid, JSON.stringify(d)), err = (C, m) => ctx.err(C, 'fbl', m), ok = (C, m) => ctx.ok(C, 'fbl', m);
  const queue = new Map(), live = new Set(), seat = new Map();   // uid -> {at, side, tm, role}; the matches now; uid -> {G, i}
  const sideOf = C => { const g = ctx.sex ? ctx.sex(C) : ''; return g === 'f' || g === 'm' ? g : ''; };
  function me(C) {
    const uid = C.user.id, d = recOf(uid), t = now(), q = queue.get(uid);
    if (C.p && (C.p.sn || '') !== d.shirt) { C.p.sn = d.shirt; C.p.lv++; C.p.ver++; }   // the name on the back of the kit, for everybody who sees the player
    ctx.send(C, { t: 'fblme', m: { on: d.on, side: d.side, tm: d.tm, sp: r1(d.sp), ac: r1(d.ac), n: d.n, ts: d.ts, ta: d.ta, cur: d.cur, all: d.all, rt: r1(mean(d.rt)), up: needs(d), shirt: d.shirt, earned: d.earned, kind: dayKind(t), kick: nextKick(t) - t, train: nextTrain(t) - t, q: q ? q.at - t : 0, live: seat.has(uid) ? 1 : 0 } });
  }
  const online = uid => ctx.online.get(uid), toAll = (G, o) => { for (const h of G.H) { const C = online(h.uid); if (C && C.user && !h.gone && !(C.ws && C.ws.backlog > 65536)) ctx.send(C, o); } };
  // who plays where. Only the shirt name goes out, not the player's name: no names over the heads on the pitch
  const sheet = (G, h) => ({ t: 'fblgo', i: h.i, size: G.S.size, half: SIM.T.half, tm: G.tm, side: G.side, teams: G.S.teams.map(x => x.name), P: G.S.P.map(p => { const k = G.H.find(q => q.i === p.i); return k ? { t: p.t, role: p.role, shirt: k.shirt, id: k.pid, c: k.look.c || '', k: Number.isInteger(k.look.k) ? k.look.k : -1, h: k.look.h || '', z: k.look.z || '' } : { t: p.t, role: p.role }; }), s: SIM.snap(G.S) });

  // ---- the matches
  function kickoff(side, tm, L) {   // L: the real players, in the order they signed up. Six beside each other first, then the other side; more: another match
    const T = FOOTBALL.teams[tm], per = FOOTBALL.size - 1;
    while (L.length) {
      if (live.size >= FOOTBALL.live) { for (const h of L) { const C = online(h.uid); if (C) err(C, 'All the pitches are full. Sign up for the next kick-off; this one did not count.'); } return; }
      const part = L.splice(0, per * 2), w = side === 'f' ? ' Ladies' : '', s = seed(), G = { side, tm, t0: now(), H: [], S: SIM.createMatch({ seed: s, size: FOOTBALL.size, teams: [{ name: T.name + w, level: T.level }, { name: T.foes[Math.abs(s) % T.foes.length] + w, level: T.level }] }) };
      part.forEach((h, k) => { const C = online(h.uid), d = recOf(h.uid), i = SIM.join(G.S, k < per ? 0 : 1, { id: h.uid, name: C.user.name, speed: d.sp, accuracy: d.ac, role: h.role }); G.H.push({ uid: h.uid, i, name: C.user.name, pid: C.p ? C.p.id : 0, look: (C.p && C.p.look) || {}, shirt: d.shirt || shirtName(C.user.name) || 'NAIJA', gone: false }); seat.set(h.uid, { G, i }); });
      live.add(G); for (const h of G.H) ctx.send(online(h.uid), sheet(G, h)); log('football kick-off', side, tm, G.H.length);
    }
  }
  function settle(G) {
    live.delete(G); const R = SIM.result(G.S);
    for (const h of G.H) {
      seat.delete(h.uid); const p = R.P[h.i], d = recOf(h.uid), C = online(h.uid), us = R.score[p.t], them = R.score[1 - p.t]; d.n++;
      const full = p.on >= FOOTBALL.stay && p.busy >= FOOTBALL.busy, mine = h.left ? null : p;   // (who left, or only stood there, is not paid; it was one of the day's matches)
      if (!mine || !full) { save(h.uid, d); if (C && C.user) { ctx.send(C, { t: 'fblend', s: R.score, t0: p.t, pay: 0, why: mine ? p.on < FOOTBALL.stay ? 'away' : 'idle' : 'left' }); me(C); } continue; }
      const pay = matchPay(G.tm, us, them); for (const q of [d.all, d.cur]) { q.m++; q[us > them ? 'w' : us < them ? 'l' : 'd']++; q.g += p.goal; q.a += p.assist; }
      d.rt.push(p.r); if (d.rt.length > 10) d.rt.shift(); d.earned += pay; const up = mayMoveUp(d); if (up) moveUp(d); save(h.uid, d); log('football match', h.name, R.score.join('-'), p.r, pay);
      if (C && C.user) { ctx.give(C, pay, 'football match'); ctx.send(C, { t: 'fblend', s: R.score, t0: p.t, pay, r: p.r, g: p.goal, a: p.assist, k: p.tackle, sv: p.save, ps: [p.passOk, p.pass], up: up ? FOOTBALL.teams[d.tm].name : '' }); if (ctx.worked) ctx.worked(C); me(C); }
      else if (ctx.credit) ctx.credit(h.uid, pay, 'football match');
      if (up && ctx.badge) ctx.badge(h.uid);
    }
  }
  function moveUp(d) { d.tm++; d.cur = fresh(); d.rt = []; }
  // call this about 30 times a second. It plays as many beats as the clock asks for; a slow machine falls behind, it never jumps
  function tick() {
    const t = now();
    if (queue.size) { const go = new Map(); for (const [uid, q] of queue) { if (t < q.at) continue; queue.delete(uid); const C = online(uid); if (!C || !C.user || seat.has(uid) || t - q.at > MIN) continue; const k = q.side + q.tm; if (!go.has(k)) go.set(k, []); go.get(k).push({ uid, ...q }); } for (const L of go.values()) kickoff(L[0].side, L[0].tm, L); }
    for (const G of [...live]) {
      const S = G.S, want = Math.floor((t - G.t0) * SIM.HZ / 1000), n = Math.min(8, want - S.tick); if (want - S.tick > 45) G.t0 += (want - S.tick - n) * 1000 / SIM.HZ;
      try { let sn = false; for (let k = 0; k < n && S.phase !== 'end'; k++) { SIM.step(S); if (S.tick % 3 === 0) sn = true; } if (sn) toAll(G, { t: 'fbls', s: SIM.snap(S) });
        const e = S.ev.splice(0); if (e.length) toAll(G, { t: 'fblev', e }); if (S.phase === 'end') settle(G);
      } catch (x) { live.delete(G); for (const h of G.H) seat.delete(h.uid); log('football match broke', x && x.stack || x); toAll(G, { t: 'fbloff' }); }   // (it does not count for anybody)
    }
  }
  function bye(uid) { const q = seat.get(uid); if (q) SIM.away(q.G.S, q.i); }   // the line dropped: an NPC plays on, the place is kept
  // what the player presses, many times a second: kept apart from handle() so it has its own limit in world.js
  function press(C, m) { const q = seat.get(C.user.id); if (q) SIM.input(q.G.S, q.i, m); }

  function handle(C, m) {
    const t = now(), uid = C.user.id, d = recOf(uid);
    switch (m.a) {
      case 'info': return me(C);
      case 'join': {
        if (d.on) return me(C); const s = sideOf(C); if (!s) return err(C, 'Pick your person first, so we know your side.'); Object.assign(d, { on: 1, side: s, start: 0 }); if (!d.shirt) d.shirt = shirtName(C.user.name); save(uid, d); log('football join', C.user.name, s, d.tm);
        ok(C, `${d.all.m ? 'Welcome back to' : 'You are in'} ${FOOTBALL.teams[d.tm].name}${s === 'f' ? ' Ladies' : ''}! ${d.shirt ? 'Your shirt is in your wardrobe.' : 'Now write your name on your shirt.'}`); if (ctx.badge) ctx.badge(uid); return me(C); }
      case 'shirt': {
        if (!d.on) return err(C, 'Join a team first.'); const s = shirtName(m.n); if (!s) return err(C, 'A shirt takes 2 to 12 letters, no numbers, and no bad words.'); if (s === d.shirt) return me(C); d.shirt = s; save(uid, d); ok(C, `${s} is on the back of your shirt. Check your wardrobe.`); return me(C); }
      case 'in': {
        if (!d.on) return err(C, 'Join a team first: Football on your phone.'); if (seat.has(uid)) return err(C, 'You are in a match now.'); if (d.n >= FOOTBALL.perDay) return err(C, 'You have played four matches today. Rest your legs and come back tomorrow.');
        if (dayKind(t) !== 'match') return err(C, `Today is for training. The next match day starts in ${Math.ceil((nextKick(t) - t) / MIN)} minutes.`);
        const s = sideOf(C) || d.side; if (s !== d.side) { d.side = s; save(uid, d); } const at = nextKick(t); queue.set(uid, { at, side: s, tm: d.tm, role: ['def', 'mid', 'wing', 'fwd'].includes(m.role) ? m.role : '' }); return me(C); }
      case 'out': { queue.delete(uid); const q = seat.get(uid), h = q && q.G.H.find(x => x.uid === uid); if (h && !h.left) { h.left = h.gone = true; SIM.away(q.G.S, q.i); ok(C, 'You left the match. No pay for this one.'); } return me(C); }
      case 'back': { const q = seat.get(uid), h = q && q.G.H.find(x => x.uid === uid); if (!h || h.left) return me(C); SIM.away(q.G.S, q.i, false); return ctx.send(C, sheet(q.G, h)); }
      case 'train': {
        if (!d.on) return err(C, 'Join a team first: Football on your phone.'); if (!SKILLS.includes(m.k)) return; if (dayKind(t) !== 'train') return err(C, `Today is a match day. Training starts in ${Math.ceil((nextTrain(t) - t) / MIN)} minutes.`);
        if ((m.k === 'speed' ? d.ts : d.ta) >= FOOTBALL.drills) return err(C, `You have trained your ${m.k} two times today. Your body needs rest.`);
        const P = C.p; if (!P || !P.has || P.in || P.h) return err(C, 'Come to the training pitch.'); Object.assign(d, { start: t, drill: m.k, x: P.x, z: P.z }); save(uid, d); return ctx.send(C, { t: 'fbltrain', k: m.k, ms: FOOTBALL.trainMs }); }
      case 'stop': if (d.start) { d.start = 0; save(uid, d); } return;
      case 'end': {
        if (!d.on || !d.start) return err(C, 'You have no training running.'); const w = t - d.start, k = d.drill, n = k === 'speed' ? 'ts' : 'ta', v = k === 'speed' ? 'sp' : 'ac', b = k === 'speed' ? 'bs' : 'ba';
        if (w < FOOTBALL.trainMs) return ctx.send(C, { t: 'fblwait', ms: FOOTBALL.trainMs - w }); if (C.p && !C.p.has && w < FOOTBALL.trainOpen) return ctx.send(C, { t: 'fblwait', ms: 2000 });   // just back on the line: wait for the first step
        d.start = 0; if (w > FOOTBALL.trainOpen) { save(uid, d); return err(C, 'That training is too old. Start again.'); }
        const P = C.p; if (!P || P.in || Math.hypot(P.x - d.x, P.z - d.z) > FOOTBALL.near) { save(uid, d); return err(C, 'You left the training pitch. That one does not count.'); } if (d[n] >= FOOTBALL.drills) { save(uid, d); return; }
        const of = Number.isInteger(m.of) && m.of > 0 && m.of <= 50 ? m.of : 1, good = Number.isInteger(m.ok) ? Math.max(0, Math.min(of, m.ok)) : 0, cap = FOOTBALL.teams[d.tm].cap, was = d[v];
        d[v] = r2(Math.max(was, Math.min(cap, was + trainGain(was, good / of)))); d[b] = Math.max(d[b], d[v]); d[n]++; d.td = d.day; d.sd = ''; d.cur.tr++; d.all.tr++; const up = mayMoveUp(d); if (up) moveUp(d); save(uid, d);
        ctx.send(C, { t: 'fbldone', k, v: r1(d[v]), plus: r2(d[v] - was), top: d[v] >= cap ? 1 : 0, up: up ? FOOTBALL.teams[d.tm].name : '' }); log('football training', C.user.name, k, d[v]); if (up && ctx.badge) ctx.badge(uid); return me(C); }
      case 'quit': { if (!d.on) return; queue.delete(uid); const q = seat.get(uid), h = q && q.G.H.find(x => x.uid === uid); if (h && !h.left) { h.left = h.gone = true; SIM.away(q.G.S, q.i); }   // (changing work in the middle of a match is leaving it: no pay for that one)
        Object.assign(d, { on: 0, start: 0 }); save(uid, d); log('football quit', C.user.name); if (ctx.badge) ctx.badge(uid); return me(C); }
    }
  }
  function hello(C) { me(C); const q = seat.get(C.user.id), h = q && q.G.H.find(x => x.uid === C.user.id); if (h && !h.left) ctx.send(C, { ...sheet(q.G, h), re: 1 }); }   // back after a lost line: the page answers with 'back'
  return { handle, hello, press, tick, bye, recOf, live, post: uid => { const d = recOf(uid); return d.on ? d.tm : -1; } };
}
