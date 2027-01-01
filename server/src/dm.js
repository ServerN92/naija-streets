// Private chat between two players, and who may reach you.
// - "People near you": the real players within 60 m (or in the same room), who take messages
// - a stranger near you can say hi (a ready greeting) or send ONE first message; no more until the other one replies. They reply, ignore (30 minutes) or block (for good)
// - after a yes, and between friends, the two can write to each other from anywhere; the last 40 lines are kept for 30 days
// - who may reach you: 0 people near me (they say hi first), 1 friends only, 2 nobody (quiet: no chat of anybody reaches your screen)
// - grown-ups and under-18s are never put in a private chat with each other; without a date of birth there is no private chat
// - whoever is refused only hears "not taking messages now": never that they were blocked, that it is quiet, or how old somebody is
// - a report keeps a copy of the lines for the owner's page (the server's own copy: nobody can invent it)
export const DM = { near: 60, keep: 40, hiMs: 10 * 60e3, noMs: 30 * 60e3, days: 30, blocks: 300, chats: 30, pend: 8, pub: 400, repDay: 10, repDays: 90 };
export const HI = ['How far!', 'Good day o!', 'I like your style!', 'Make we be friends?'];
export const WHY = { insult: 'Insults', sex: 'Dirty talk', scam: 'Scam', threat: 'Threats', other: 'Something else' };
import { Bucket } from './auth.js';

export function createDm({ db, now = () => Date.now(), log = () => {}, ctx }) {
  const raw = db.raw, ref = 'INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE';
  raw.exec(`CREATE TABLE IF NOT EXISTS dm_set(uid INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, who INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS dm_block(uid ${ref}, who ${ref}, until INTEGER NOT NULL, PRIMARY KEY(uid, who));
    CREATE TABLE IF NOT EXISTS dm_pair(id INTEGER PRIMARY KEY, a ${ref}, b ${ref}, ok INTEGER NOT NULL DEFAULT 0, ca INTEGER NOT NULL DEFAULT 0, cb INTEGER NOT NULL DEFAULT 0, ra INTEGER NOT NULL DEFAULT 0, rb INTEGER NOT NULL DEFAULT 0, last INTEGER NOT NULL, UNIQUE(a, b));
    CREATE INDEX IF NOT EXISTS dm_pair_b ON dm_pair(b);
    CREATE TABLE IF NOT EXISTS dm_msg(id INTEGER PRIMARY KEY AUTOINCREMENT, pair INTEGER NOT NULL REFERENCES dm_pair(id) ON DELETE CASCADE, src INTEGER NOT NULL, m TEXT NOT NULL, t INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS dm_msg_pair ON dm_msg(pair, id);
    CREATE TABLE IF NOT EXISTS dm_report(id INTEGER PRIMARY KEY, t INTEGER NOT NULL, src INTEGER REFERENCES users(id) ON DELETE SET NULL, dst ${ref}, why TEXT NOT NULL, log TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0);`);
  { const has = new Set(raw.prepare('PRAGMA table_info(dm_msg)').all().map(c => c.name)); for (const c of ['h', 'k']) if (!has.has(c)) raw.exec(`ALTER TABLE dm_msg ADD COLUMN ${c} INTEGER NOT NULL DEFAULT 0`); }   // h: the other one gave it a heart, k: 1 a live place (meet.js)
  const q = s => raw.prepare(s), S = {
    who: q('SELECT who FROM dm_set WHERE uid=?'), setWho: q('INSERT INTO dm_set(uid,who) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET who=excluded.who'),
    blk: q('SELECT who, until FROM dm_block WHERE uid=?'), blkPut: q('INSERT INTO dm_block(uid,who,until) VALUES(?,?,?) ON CONFLICT(uid,who) DO UPDATE SET until=excluded.until'),
    blkDel: q('DELETE FROM dm_block WHERE uid=? AND who=?'), blkOld: q('DELETE FROM dm_block WHERE until>0 AND until<?'),
    pair: q('SELECT * FROM dm_pair WHERE a=? AND b=?'), pairs: q('SELECT * FROM dm_pair WHERE a=? OR b=? ORDER BY last DESC LIMIT 80'), pairNew: q('INSERT INTO dm_pair(a,b,last) VALUES(?,?,?)'),
    pairOk: q('UPDATE dm_pair SET ok=? WHERE id=?'), pairLast: q('UPDATE dm_pair SET last=? WHERE id=?'),
    clr: { a: q('UPDATE dm_pair SET ca=?, ok=0 WHERE id=?'), b: q('UPDATE dm_pair SET cb=?, ok=0 WHERE id=?') }, read: { a: q('UPDATE dm_pair SET ra=? WHERE id=?'), b: q('UPDATE dm_pair SET rb=? WHERE id=?') },
    add: q('INSERT INTO dm_msg(pair,src,m,t,k) VALUES(?,?,?,?,?)'), msg: q('SELECT id, src, h FROM dm_msg WHERE id=? AND pair=?'), heart: q('UPDATE dm_msg SET h=? WHERE id=?'), trim: q('DELETE FROM dm_msg WHERE pair=? AND id NOT IN (SELECT id FROM dm_msg WHERE pair=? ORDER BY id DESC LIMIT ?)'),
    top: q('SELECT COALESCE(MAX(id),0) n FROM dm_msg WHERE pair=?'), lastMsg: q('SELECT src, m, t FROM dm_msg WHERE pair=? AND id>? ORDER BY id DESC LIMIT 1'),
    log: q('SELECT id, src, m, t, h, k FROM dm_msg WHERE pair=? AND id>? ORDER BY id'), unread: q('SELECT COUNT(*) n FROM dm_msg WHERE pair=? AND src<>? AND id>?'),
    msgOld: q('DELETE FROM dm_msg WHERE t<?'), pairOld: q('DELETE FROM dm_pair WHERE last<? AND NOT EXISTS(SELECT 1 FROM dm_msg WHERE pair=dm_pair.id)'),
    rep: q('INSERT INTO dm_report(t,src,dst,why,log) VALUES(?,?,?,?,?)'), repDay: q('SELECT COUNT(*) n FROM dm_report WHERE src=? AND t>?'), repSame: q('SELECT id FROM dm_report WHERE src=? AND dst=? AND done=0'), repUp: q('UPDATE dm_report SET t=?, why=?, log=? WHERE id=?'),
    repOpen: q('SELECT COUNT(*) n FROM dm_report WHERE done=0'), repList: q(`SELECT r.id, r.t, r.why, r.log, r.done, r.src, r.dst, s.name AS sname, d.name AS dname, (SELECT COUNT(DISTINCT src) FROM dm_report x WHERE x.dst=r.dst) AS times
      FROM dm_report r JOIN users d ON d.id=r.dst LEFT JOIN users s ON s.id=r.src ORDER BY r.done, r.t DESC LIMIT 100`), repDone: q('UPDATE dm_report SET done=1 WHERE dst=? AND done=0'), repOld: q('DELETE FROM dm_report WHERE done=1 AND t<?'),
  };
  const cache = new Map();   // players online: uid -> { who, blk: Map(uid -> until) }
  const st = uid => { let o = cache.get(uid); if (!o) { const r = S.who.get(uid); o = { who: r ? r.who : 0, blk: new Map(S.blk.all(uid).map(b => [b.who, b.until])) }; if (ctx.online.has(uid)) cache.set(uid, o); } return o; };
  const bars = (uid, who) => { const u = st(uid).blk.get(who); return u === 0 ? 2 : u > now() ? 1 : 0; };   // 2 blocked for good, 1 "not now"
  const online = uid => { const C = ctx.online.get(uid); return C && C.user ? C : null; };
  const hi = new Map();    // who was greeted -> Map(who greeted -> { t, m }): the greeting, or the first message of a stranger
  const pub = [];          // the last lines said out loud (near and all Lagos), for reports; `to`: a first message, only for that player
  const face = uid => { const c = ctx.face ? ctx.face(uid) : ''; return c ? { c } : {}; };   // who they play as: the picture beside their name
  const NOT = n => `${n} is not taking messages now.`;

  // may `a` reach `b`? '' = yes, else what to tell them
  function stop(a, b, name) {
    const A = st(a), fr = ctx.friends(a, b), ga = ctx.age(a);
    if (A.who === 2) return 'You are on quiet. Change "Who can message me" first.';
    if (bars(a, b) === 2) return `You blocked ${name}. Unblock them first.`;
    if (A.who === 1 && !fr) return 'You take messages from friends only. Change "Who can message me" first.';
    if (!ga) return 'Put your date of birth first.';
    const B = st(b); const k = bars(b, a); if (B.who === 2 || (B.who === 1 && !fr) || k === 2 || (k && !talks(a, b)) || ctx.age(b) !== ga) return NOT(name);
    return '';
  }
  const pairOf = (x, y) => S.pair.get(Math.min(x, y), Math.max(x, y)), side = (P, uid) => (P.a === uid ? 'a' : 'b'), from = (P, uid) => P['c' + side(P, uid)];
  const talks = (x, y) => { if (ctx.friends(x, y)) return true; const P = pairOf(x, y); return !!(P && P.ok); };
  function chats(uid) {
    const out = [];
    for (const P of S.pairs.all(uid, uid)) {
      const o = P.a === uid ? P.b : P.a, c = from(P, uid), l = S.lastMsg.get(P.id, c); if (!l || bars(uid, o) === 2) continue; const u = db.userById(o); if (!u || u.banned) continue;
      out.push({ n: u.name, on: online(o) ? 1 : 0, fr: ctx.friends(uid, o) ? 1 : 0, m: l.m, me: l.src === uid ? 1 : 0, t: l.t, ...face(o), un: S.unread.get(P.id, uid, Math.max(c, P['r' + side(P, uid)])).n }); if (out.length >= DM.chats) break;
    }
    return out;
  }
  const asks = uid => { const M = hi.get(uid), out = []; if (M) for (const [f, h] of M) { const D = online(f); if (!D || now() - h.t > DM.hiMs) M.delete(f); else out.push({ n: D.user.name, i: D.p ? D.p.id : 0, m: h.m, ...face(f) }); } return out; };
  function push(C) {
    if (!C || !C.user) return; const uid = C.user.id, o = st(uid), blk = []; for (const [w, u] of o.blk) if (u === 0) { const x = db.userById(w); if (x) blk.push(x.name); }
    ctx.send(C, { t: 'dm', who: o.who, age: ctx.age(uid) ? 1 : 0, hi: asks(uid), l: chats(uid), blk });
  }
  const spot = C => C && C.p && C.p.has && !C.p.h;
  // the same reach as the "near" chat: outside within 60 m, inside a building only those who are drawn there with you
  function close(A, B) { const a = A.p, b = B.p; return spot(A) && spot(B) && (a.in || '') === (b.in || '') && (!a.in || !!(B.seen && B.seen.has(a.id))) && Math.hypot(a.x - b.x, a.z - b.z) <= DM.near; }
  function near(C) {
    const uid = C.user.id, L = []; let off = 0;
    for (const D of ctx.online.values()) {
      if (D === C || !D.user || !close(C, D) || bars(uid, D.user.id) === 2) continue; const fr = ctx.friends(uid, D.user.id), B = st(D.user.id);
      if (B.who === 2 || (B.who === 1 && !fr) || (bars(D.user.id, uid) && !talks(uid, D.user.id)) || bars(D.user.id, uid) === 2 || !ctx.age(uid) || ctx.age(D.user.id) !== ctx.age(uid)) { off++; continue; }
      const M = hi.get(D.user.id), h = M && M.get(uid); L.push({ n: D.user.name, i: D.p.id, d: Math.round(Math.hypot(C.p.x - D.p.x, C.p.z - D.p.z)), fr: fr ? 1 : 0, k: talks(uid, D.user.id) ? 1 : 0, w: h && now() - h.t < DM.hiMs ? 1 : 0, ...face(D.user.id) });
    }
    L.sort((p, r) => r.fr - p.fr || p.d - r.d); ctx.send(C, { t: 'dmnear', l: L.slice(0, 30), off });
  }
  // everybody online now, friends first, then who is near: the names people carry over their heads anyway, never where they are (except close to you).
  // Whoever blocked, or was blocked, is left out; `s` says if you can write: 2 the chat is open, 1 you can say hi (near), 0 meet them first
  function everybody(C) {
    const uid = C.user.id, L = []; let n = 0;
    for (const D of ctx.online.values()) {
      if (!D.user) continue; n++; const id = D.user.id; if (D === C || bars(uid, id) === 2 || bars(id, uid) === 2) continue;
      const fr = ctx.friends(uid, id) ? 1 : 0, nr = close(C, D), no = stop(uid, id, D.user.name);
      L.push({ n: D.user.name, i: D.p ? D.p.id : 0, fr, ...(nr ? { d: Math.round(Math.hypot(C.p.x - D.p.x, C.p.z - D.p.z)) } : {}), s: !no && talks(uid, id) ? 2 : !no && nr ? 1 : 0, jb: (D.p && D.p.jb) || '', ...face(id) });
    }
    L.sort((p, r) => r.fr - p.fr || (p.d ?? 1e9) - (r.d ?? 1e9) || p.n.localeCompare(r.n)); ctx.send(C, { t: 'dmall', n, l: L.slice(0, 120) });
  }
  function write(uid, to, m, k = 0) {   // one line between two players who may write to each other
    let P = pairOf(uid, to); const t = now(); if (!P) { S.pairNew.run(Math.min(uid, to), Math.max(uid, to), t); P = pairOf(uid, to); }
    const id = Number(S.add.run(P.id, uid, m, t, k).lastInsertRowid); S.trim.run(P.id, P.id, DM.keep); S.pairLast.run(t, P.id); S.read[side(P, uid)].run(id, P.id); return { P, t, id };
  }
  function open(C, u) {
    const uid = C.user.id, P = pairOf(uid, u.id), can = talks(uid, u.id), no = can ? stop(uid, u.id, u.name) : `Say hi to ${u.name} when you meet again.`;
    if (P) S.read[side(P, uid)].run(S.top.get(P.id).n, P.id);
    ctx.send(C, { t: 'dmlog', n: u.name, on: online(u.id) ? 1 : 0, fr: ctx.friends(uid, u.id) ? 1 : 0, ...face(u.id), l: P ? S.log.all(P.id, from(P, uid)).map(x => [x.src === uid ? 1 : 0, x.m, x.t, x.id, x.h, x.k]) : [], no });
  }
  function clear(uid, who) { const P = pairOf(uid, who); if (P) S.clr[side(P, uid)].run(S.top.get(P.id).n, P.id); }
  const drop = (uid, f) => { const M = hi.get(uid); return !!M && M.delete(f); };
  function handle(C, m) {
    const uid = C.user.id, bad = s => ctx.err(C, 'dm', s), t = now();
    if (m.a === 'list') return push(C);
    if (m.a === 'near') return near(C);
    if (m.a === 'all') return everybody(C);
    if (m.a === 'who') { const w = m.w; if (w !== 0 && w !== 1 && w !== 2) return; S.setWho.run(uid, w); st(uid).who = w; if (w) hi.delete(uid); return push(C); }
    if (m.a === 'dob') { if (!ctx.setDob(uid, m.dob)) return bad('Check the date of birth.'); push(C); return near(C); }
    const u = typeof m.n === 'string' ? db.user(m.n.trim().slice(0, 32)) : null; if (!u || u.id === uid) return bad('That player is not here any more.');
    const D = online(u.id);
    switch (m.a) {
      case 'open': return open(C, u);
      case 'hi': return greet(C, u, D, HI[Number.isInteger(m.g) && HI[m.g] ? m.g : 0]);
      case 'tell': {   // the box you get by tapping a name or a message: between those who talk it is a message, to one who wrote to you it is the reply, to a stranger the first message
        if (talks(uid, u.id)) return say(C, u, D, m.m); const x = ctx.clean(m.m); if (!x) return;
        const M = hi.get(uid), h = M && M.get(u.id); if (h && t - h.t <= DM.hiMs) { if (yes(C, u, 1)) say(C, u, D, m.m); return; }
        return greet(C, u, D, x, 1);
      }
      case 'yes': return yes(C, u);
      case 'no': if (drop(uid, u.id)) { S.blkPut.run(uid, u.id, t + DM.noMs); st(uid).blk.set(u.id, t + DM.noMs); } return push(C);
      case 'block': {
        if ([...st(uid).blk.values()].filter(x => x === 0).length >= DM.blocks) return bad('Your block list is full.');
        drop(uid, u.id); drop(u.id, uid); clear(uid, u.id); S.blkPut.run(uid, u.id, 0); st(uid).blk.set(u.id, 0); ctx.unfriend(uid, u.id); log('dm block', C.user.name, u.name);
        ctx.ok(C, 'dm', `${u.name} is blocked. They cannot reach you.`); return push(C);
      }
      case 'unblock': S.blkDel.run(uid, u.id); st(uid).blk.delete(u.id); return push(C);
      case 'del': clear(uid, u.id); return push(C);
      case 'say': return say(C, u, D, m.m);
      case 'heart': {   // a heart on a message of the other one, or taken back
        const P = pairOf(uid, u.id), x = P && Number.isInteger(m.i) ? S.msg.get(m.i, P.id) : null; if (!x || x.src !== u.id || x.id <= from(P, uid) || !talks(uid, u.id) || stop(uid, u.id, u.name)) return;
        C.dmHeart = C.dmHeart || new Bucket(12, 1.5); if (!C.dmHeart.take()) return; const h = m.h ? 1 : 0; if (h === x.h) return; S.heart.run(h, x.id);
        ctx.send(C, { t: 'dmheart', n: u.name, i: x.id, h }); if (D) ctx.send(D, { t: 'dmheart', n: C.user.name, i: x.id, h, me: 1 }); return;
      }
      case 'read': { const P = pairOf(uid, u.id); if (P) S.read[side(P, uid)].run(S.top.get(P.id).n, P.id); return; }
      case 'rep': return report(C, u, m.w);
    }
  }
  function say(C, u, D, m) {
    const uid = C.user.id, bad = s => ctx.err(C, 'dm', s); if (!talks(uid, u.id)) return bad(`Say hi to ${u.name} first.`); const no = stop(uid, u.id, u.name); if (no) return bad(no);
    C.dmSay = C.dmSay || new Bucket(5, .7); if (!C.dmSay.take()) return bad('Slow down small.'); const x = ctx.clean(m); if (!x) return; put(C, u, D, x, 0);
  }
  function put(C, u, D, x, k) {
    const w = write(C.user.id, u.id, x, k), o = { m: x, at: w.t, id: w.id, ...(k ? { k } : {}) };
    ctx.send(C, { t: 'dmsay', n: u.name, me: 1, ...o, ...face(u.id) }); if (D) ctx.send(D, { t: 'dmsay', n: C.user.name, i: C.p ? C.p.id : 0, me: 0, ...o, ...face(C.user.id) });
  }
  // a stranger reaches out: a ready greeting, or (own) one message in their own words. The next one only after a reply
  function greet(C, u, D, x, own) {
    const uid = C.user.id, t = now(), bad = s => ctx.err(C, 'dm', s); if (talks(uid, u.id)) return open(C, u); const no = stop(uid, u.id, u.name); if (no) return bad(no);
    if (hi.has(uid) && hi.get(uid).has(u.id)) return yes(C, u);   // they greeted you first: this is a yes
    if (!D || !close(C, D)) return bad(own ? `${u.name} is too far now. Add them as a friend, and you can chat from anywhere.` : `${u.name} is too far now.`);
    let M = hi.get(u.id); if (!M) hi.set(u.id, M = new Map()); asks(u.id); if (M.has(uid)) return bad(own ? `${u.name} has your first message. You can write again when they reply.` : `You said hi to ${u.name} already. Wait small.`);
    if (M.size >= DM.pend) return bad(NOT(u.name)); C.hiLim = C.hiLim || new Bucket(5, 1 / 20); if (!C.hiLim.take()) return bad('You are greeting too fast. Wait small.');
    M.set(uid, { t, m: x }); if (own) { pub.push({ u: uid, m: x, t, to: u.id }); if (pub.length > DM.pub) pub.shift(); }
    ctx.send(D, { t: 'dmhi', n: C.user.name, i: C.p.id, m: x, d: Math.round(Math.hypot(C.p.x - D.p.x, C.p.z - D.p.z)), ...(own ? { own: 1 } : {}), ...face(uid) });
    if (own) ctx.send(C, { t: 'dmsent', n: u.name, m: x }); else ctx.ok(C, 'dm', `You said hi to ${u.name}. If they accept, the chat opens.`); near(C);
  }
  function yes(C, u, still) {   // still: their reply comes right behind it, so no chat opens and no news is sent
    const uid = C.user.id, M = hi.get(uid), h = M && M.get(u.id); if (!h || now() - h.t > DM.hiMs) { drop(uid, u.id); ctx.err(C, 'dm', 'That hi is old now. Say hi to them.'); push(C); return; }
    M.delete(u.id); for (const [x, y] of [[uid, u.id], [u.id, uid]]) if (bars(x, y) === 1) { S.blkDel.run(x, y); st(x).blk.delete(y); }   // an old "not now" is over
    const no = stop(uid, u.id, u.name); if (no) { ctx.err(C, 'dm', no); push(C); return; }
    const w = write(u.id, uid, h.m); S.pairOk.run(1, w.P.id); push(C); if (!still) open(C, u); log('dm yes', C.user.name, u.name);
    const D = online(u.id); if (D) { push(D); if (!still) ctx.send(D, { t: 'dmyes', n: C.user.name }); }
    return true;
  }
  function report(C, u, w) {
    const uid = C.user.id, t = now(), P = pairOf(uid, u.id), why = Object.hasOwn(WHY, w) ? w : 'other';
    const L = P ? S.log.all(P.id, 0).map(x => ({ w: x.src === uid ? 0 : 1, m: x.m, t: x.t })) : [], O = pub.filter(x => x.u === u.id && t - x.t < 30 * 60e3 && (!x.to || (x.to === uid && !L.some(l => l.w && l.m === x.m)))).slice(-15).map(x => ({ w: 1, m: x.m, t: x.t, ...(x.to ? {} : { p: 1 }) }));
    const R = (ctx.group ? ctx.group(uid, u.id) : []).map(x => ({ w: 1, m: x.m, t: x.t, g: 1 }));   // and what they wrote in a group of the two
    if (![...L, ...O, ...R].some(x => x.w)) return ctx.err(C, 'dm', `${u.name} has not said anything to report. You can block them.`);
    const s = JSON.stringify([...O, ...R, ...L]), had = S.repSame.get(uid, u.id);
    if (had) S.repUp.run(t, why, s, had.id); else { if (S.repDay.get(uid, t - 864e5).n >= DM.repDay) return ctx.err(C, 'dm', 'You have reported many people today. Try again tomorrow.'); S.rep.run(t, uid, u.id, why, s); }
    log('dm report', C.user.name, u.name, why); ctx.ok(C, 'dm', 'Thank you. The report is sent, and we will look at it.');
  }
  return {
    handle, push, hello: push, bye: uid => { cache.delete(uid); hi.delete(uid); },
    talks, stop, may: (a, b) => talks(a, b) && !stop(a, b, ''), line: (C, uid, x) => { const u = db.userById(uid); if (u) put(C, u, online(uid), x, 1); },   // for a live place (meet.js)
    quiet: uid => st(uid).who === 2, deaf: (uid, who) => { const o = st(uid); return o.who === 2 || o.blk.get(who) === 0; },
    blocked: (uid, who) => st(uid).blk.get(who) === 0,
    refuses: (uid, who) => st(uid).who === 2 || !!bars(uid, who),   // a request of any kind (friend, love) from `who`
    heard: (uid, m) => { pub.push({ u: uid, m, t: now() }); if (pub.length > DM.pub) pub.shift(); },
    prune: () => { const t = now(); S.blkOld.run(t); S.msgOld.run(t - DM.days * 864e5); S.pairOld.run(t - DM.days * 864e5); S.repOld.run(t - DM.repDays * 864e5); },
    reports: () => S.repList.all().map(r => ({ ...r, why: WHY[r.why] || r.why, log: JSON.parse(r.log) })), waiting: () => S.repOpen.get().n, done: uid => S.repDone.run(uid).changes,
  };
}
