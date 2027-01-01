// "Come and meet me": a player shares where they are in the game, live, with one person they chat with or with a group.
// - only by their own tap, for 15 minutes or an hour, and they can stop it any time; it ends by itself
// - it goes to the people of that chat only, and only while the two may write to each other (a block, quiet or leaving the group ends it at once)
// - inside a building it is the place of the door (positions in there are the room's own)
// - nothing of it is kept in the database but the line in the chat that says it was shared
import { Bucket } from './auth.js';
export const LIVE = { mins: [15, 60], max: 5, move: 3, gone: 3 * 60e3, text: '📍 My live location' };

export function createMeet({ db, now = () => Date.now(), log = () => {}, ctx }) {
  const all = new Map();   // who shares: uid -> Map(key -> { u: user id or 0, g: group id or 0, n: the name of the person or group, s: from, e: until, off })
  const out = new Map();   // who sees: uid -> Map(uid of who shares -> what was sent last)
  const online = uid => { const C = ctx.online.get(uid); return C && C.user ? C : null; };
  const mine = uid => { const M = all.get(uid); ctx.to(uid, { t: 'lome', now: now(), l: M ? [...M.values()].map(s => ({ n: s.n, g: s.g || undefined, s: s.s, e: s.e })) : [] }); };
  // the people who may see it now; null = this share is over
  const eyes = (uid, s) => (s.u ? (ctx.may(uid, s.u) ? [s.u] : null) : ctx.members(uid, s.g));
  function tick() {
    const t = now(), see = new Map();   // who sees whom after this round
    for (const [uid, M] of all) {
      const C = online(uid); let ch = false;
      for (const [k, s] of M) {
        if (C) s.off = 0; else if (!s.off) s.off = t; const E = t >= s.e || (s.off && t - s.off > LIVE.gone) ? null : eyes(uid, s);
        if (!E) { M.delete(k); ch = true; continue; }
        for (const v of E) { if (v === uid || !online(v)) continue; let W = see.get(v); if (!W) see.set(v, W = new Map()); const o = W.get(uid); if (!o || o.e < s.e) W.set(uid, { s: s.s, e: s.e }); }
      }
      if (ch) mine(uid); if (!M.size) all.delete(uid);
    }
    for (const [v, W] of see) {
      let L = out.get(v); if (!L) out.set(v, L = new Map());
      for (const [uid, w] of W) {
        const C = online(uid), P = C && C.p; if (!P || !(P.ox || P.oz)) continue; const l = L.get(uid), i = P.in ? 1 : 0;
        if (l && l.e === w.e && l.i === i && Math.hypot(l.x - P.ox, l.z - P.oz) < LIVE.move) continue;
        L.set(uid, { x: P.ox, z: P.oz, i, e: w.e, n: C.user.name }); ctx.to(v, { t: 'lop', n: C.user.name, x: Math.round(P.ox), z: Math.round(P.oz), i, s: w.s, e: w.e, now: now() });
      }
    }
    for (const [v, L] of out) { const W = see.get(v); for (const [uid, l] of L) if (!W || !W.has(uid)) { L.delete(uid); ctx.to(v, { t: 'lop', n: l.n, e: 0 }); } if (!L.size) out.delete(v); }
  }
  function handle(C, m) {
    const uid = C.user.id, bad = s => ctx.err(C, 'dm', s), M = all.get(uid);
    if (m.a === 'off') { if (M) { if (Number.isInteger(m.g)) M.delete('g' + m.g); else if (typeof m.n === 'string') { const u = db.user(m.n.trim().slice(0, 32)); if (u) M.delete('u' + u.id); } else M.clear(); if (!M.size) all.delete(uid); } mine(uid); return tick(); }
    if (m.a !== 'on') return;
    const min = LIVE.mins.includes(m.min) ? m.min : LIVE.mins[0]; let k, s;
    if (Number.isInteger(m.g)) { const n = ctx.groupName(uid, m.g); if (!n || !ctx.members(uid, m.g)) return bad('You cannot share in that group now.'); k = 'g' + m.g; s = { u: 0, g: m.g, n }; }
    else { const u = typeof m.n === 'string' ? db.user(m.n.trim().slice(0, 32)) : null; if (!u || u.id === uid) return bad('That player is not here any more.'); if (!ctx.talks(uid, u.id)) return bad(`You can share it when you and ${u.name} chat.`); const no = ctx.stop(uid, u.id, u.name); if (no) return bad(no); k = 'u' + u.id; s = { u: u.id, g: 0, n: u.name }; }
    if (M && !M.has(k) && M.size >= LIVE.max) return bad(`You share with ${LIVE.max} already. Stop one first.`);
    C.loLim = C.loLim || new Bucket(5, 1 / 15); if (!C.loLim.take()) return bad('Slow down small.');
    const P = C.p, ok = v => Number.isFinite(v) && Math.abs(v) < 20000; if (P && !(P.ox || P.oz) && ok(m.x) && ok(m.z)) { P.ox = m.x; P.oz = m.z; }   // they woke up at home: the page knows where the door is
    if (!P || !(P.ox || P.oz)) return bad('Your place is not known yet. Try again.');
    const t = now(), L = M || new Map(); L.set(k, { ...s, s: t, e: t + min * 60e3, off: 0 }); all.set(uid, L); log('live place', C.user.name, s.n);
    mine(uid); tick(); if (s.u) ctx.line(C, s.u, LIVE.text); else ctx.groupLine(C, s.g, LIVE.text);
  }
  return { handle, tick, hello: C => { out.delete(C.user.id); mine(C.user.id); tick(); }, test: () => ({ all, out }) };
}
