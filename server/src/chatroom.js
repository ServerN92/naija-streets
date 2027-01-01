// Chat rooms inside a place. A room belongs to the building: only people who stand in it can see it, join it and talk in it.
// Walk out and you are out of the room; come back and it is there again.
// - every home has its own chat by itself: who comes in is in it at once and reads the last lines. The owner can turn it off and on
// - in your own restaurant only you can open one, and the people you let in may join
// - in a home a grown-up and an under-18 are not put in one chat with each other: who is not like the owner does not see it
// - a hotel has no chat at all: only the four faces (world.js)
// - in a public place (club, bank, shop) any player can open one; they become its boss
// - the boss can remove somebody (they may join again after a minute) or block them (until the boss unblocks them), and close the room
// The room, its boss and who is blocked are kept. What people say is only in memory: the last lines, for who joins later.
import { roomBase } from './visit.js';
import { inHotel } from './hoteljob.js';
export const GC = { max: 40, pub: 5, nameMin: 3, nameMax: 24, log: 30, outMs: 60e3, pubMs: 30 * 60e3, homeMs: 30 * 864e5, bans: 100, newCd: 20e3 };

export function createChatRooms({ db, now = () => Date.now(), log = () => {}, ctx }) {
  const raw = db.raw;
  raw.exec(`CREATE TABLE IF NOT EXISTS gcroom(id INTEGER PRIMARY KEY, place TEXT NOT NULL, owner INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, name TEXT NOT NULL, home INTEGER NOT NULL, t INTEGER NOT NULL, last INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS gcroom_place ON gcroom(place);
    CREATE TABLE IF NOT EXISTS gcban(room INTEGER NOT NULL REFERENCES gcroom(id) ON DELETE CASCADE, uid INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, PRIMARY KEY(room, uid));
    CREATE TABLE IF NOT EXISTS gcoff(place TEXT PRIMARY KEY);`);
  const S = {
    at: raw.prepare('SELECT r.id, r.place, r.owner, r.name, r.home, u.name AS boss FROM gcroom r JOIN users u ON u.id=r.owner WHERE r.place=? ORDER BY r.id'),
    get: raw.prepare('SELECT r.id, r.place, r.owner, r.name, r.home, u.name AS boss FROM gcroom r JOIN users u ON u.id=r.owner WHERE r.id=?'),
    add: raw.prepare('INSERT INTO gcroom(place,owner,name,home,t,last) VALUES(?,?,?,?,?,?)'),
    del: raw.prepare('DELETE FROM gcroom WHERE id=?'), used: raw.prepare('UPDATE gcroom SET last=? WHERE id=?'),
    off: raw.prepare('INSERT OR IGNORE INTO gcoff(place) VALUES(?)'), on: raw.prepare('DELETE FROM gcoff WHERE place=?'), isOff: raw.prepare('SELECT 1 FROM gcoff WHERE place=?'),
    mine: raw.prepare('SELECT id FROM gcroom WHERE owner=? AND home=0'), old: raw.prepare('SELECT id FROM gcroom WHERE (home=0 AND last<?) OR (home=1 AND last<?)'),
    ban: raw.prepare('INSERT OR IGNORE INTO gcban(room,uid) VALUES(?,?)'), unban: raw.prepare('DELETE FROM gcban WHERE room=? AND uid=?'),
    isBan: raw.prepare('SELECT 1 FROM gcban WHERE room=? AND uid=?'), bans: raw.prepare('SELECT u.name FROM gcban b JOIN users u ON u.id=b.uid WHERE b.room=? ORDER BY u.lname'), nBan: raw.prepare('SELECT COUNT(*) n FROM gcban WHERE room=?'),
  };
  const live = new Map();   // room id -> { mem: Set(uid), log: [{n, m}], out: Map(uid -> until) }
  const L = id => { let o = live.get(id); if (!o) live.set(id, o = { mem: new Set(), log: [], out: new Map() }); return o; };
  const online = uid => { const C = ctx.online.get(uid); return C && C.user && C.p ? C : null; };
  // where this player stands: { k: the building, home, own } or null (outside, or a place without rooms)
  function placeOf(C) {
    const P = C.p; if (!P || !P.in || inHotel(P.in)) return null;   // (a player whose screen is off for a moment stays where they were)
    const k = roomBase(P.in), h = ctx.mayBeIn(P.in, C.user.id);
    if (h === false) return null; if (h) return { k, home: 1, own: k.slice(k.indexOf('@') + 1) === C.user.name };
    return P.pb ? { k, home: 0, own: true } : null;
  }
  const HOME = { est: 'house', let: 'house', flat: 'flat', face: 'room' }, kind = k => HOME[k.split(/[:@]/)[0]];
  const apart = (r, uid) => { if (!r.home || !ctx.age || r.owner === uid) return false; const a = ctx.age(r.owner), b = ctx.age(uid); return !!a && !!b && a !== b; };
  function house(q) {   // the chat of a home is there from the first time somebody is inside
    if (!q || !q.home || !kind(q.k) || S.at.all(q.k).length || S.isOff.get(q.k)) return; const n = q.k.slice(q.k.indexOf('@') + 1), u = ctx.user(n); if (u) S.add.run(q.k, u.id, `${u.name}'s ${kind(q.k)}`, 1, now(), now());
  }
  const inRoom = C => (C.gcIn && live.has(C.gcIn) && live.get(C.gcIn).mem.has(C.user.id) ? C.gcIn : 0);
  function push(C, why) {
    if (!C || !C.user) return; const q = placeOf(C), uid = C.user.id, R = q ? S.at.all(q.k) : [], me = inRoom(C), r = me && R.find(x => x.id === me), o = { t: 'gc', at: q ? 1 : 0, home: q ? q.home : 0, can: q && q.own && R.length < (q.home ? 1 : GC.pub) ? 1 : 0, rooms: R.filter(x => x.owner === uid || (!S.isBan.get(x.id, uid) && !apart(x, uid))).map(x => ({ i: x.id, n: x.name, o: x.boss, c: L(x.id).mem.size })) };
    if (r) { o.in = { i: r.id, n: r.name, o: r.boss, me: r.owner === uid ? 1 : 0, mem: [...L(r.id).mem].map(u => { const D = online(u); return D ? D.user.name : ''; }).filter(Boolean) }; if (r.owner === uid) o.in.ban = S.bans.all(r.id).map(b => b.name); }
    if (why) o.why = why; ctx.send(C, o);
  }
  function around(place, skip) { for (const D of ctx.online.values()) if (D !== skip && D.user && D.gcAt === place) push(D); }   // everybody in the building hears that something changed
  function leave(C, why) { const id = C.gcIn; C.gcIn = 0; const o = live.get(id); if (!o || !o.mem.delete(C.user.id)) return ''; S.used.run(now(), id); const r = S.get.get(id); if (why !== undefined) push(C, why); return r ? r.place : ''; }
  function moved(C) {   // they walked in or out of a building
    const q = placeOf(C), k = q ? q.k : ''; if ((C.gcAt || '') === k) return; const was = C.gcAt; C.gcAt = k; if (C.gcIn) leave(C); house(q); const r = q && q.home && kind(k) ? S.at.all(k)[0] : null, uid = C.user.id;
    if (r && !(ctx.quiet && ctx.quiet(uid)) && (r.owner === uid || (!S.isBan.get(r.id, uid) && !apart(r, uid) && (L(r.id).out.get(uid) || 0) <= now() && L(r.id).mem.size < GC.max))) join(C, r); else push(C);   // home: in the chat at once
    if (was) around(was, C);
  }
  function close(r, why) { const o = live.get(r.id); S.del.run(r.id); live.delete(r.id); for (const D of ctx.online.values()) if (D.user && D.gcIn === r.id && o && o.mem.has(D.user.id)) { D.gcIn = 0; push(D, why); } around(r.place); }
  function join(C, r) { if (C.gcIn && C.gcIn !== r.id) leave(C); const o = L(r.id); C.gcIn = r.id; o.mem.add(C.user.id); S.used.run(now(), r.id); ctx.send(C, { t: 'gclog', i: r.id, l: ctx.quiet && ctx.quiet(C.user.id) ? [] : o.log }); around(r.place); }
  function handle(C, m) {
    moved(C); const uid = C.user.id, q = placeOf(C), bad = s => ctx.err(C, 'gc', s);
    if (m.a === 'list') return push(C); if (!q) return bad('Chat rooms are inside buildings. Go in first.');
    if (m.a === 'new') {
      if (!q.own) return bad('Only the owner of this place can open a chat room here.');
      const R = S.at.all(q.k); if (R.length >= (q.home ? 1 : GC.pub)) return bad(q.home ? 'You have a chat room here already.' : 'This place has enough chat rooms. Join one.');
      if (!q.home && S.mine.get(uid)) return bad('You have a chat room in another place. Close that one first.');
      const n = ctx.clean(String(m.n || '')); if (n.length < GC.nameMin || n.length > GC.nameMax || n.includes('*')) return bad(`Name of the room: ${GC.nameMin} to ${GC.nameMax} letters, no bad words.`);
      if (now() - (C.gcNew || -1e12) < GC.newCd) return bad('Wait small before you open another room.'); C.gcNew = now();
      const id = Number(S.add.run(q.k, uid, n, q.home, now(), now()).lastInsertRowid); S.on.run(q.k); log('chat room', C.user.name, q.k, n); return join(C, S.get.get(id));
    }
    if (m.a === 'join') {
      const r = Number.isInteger(m.i) ? S.get.get(m.i) : null; if (!r || r.place !== q.k) return bad('That chat room is not here any more.');
      const o = L(r.id); if (o.mem.has(uid)) return push(C); if (r.owner !== uid) { if (S.isBan.get(r.id, uid) || apart(r, uid)) return bad('You cannot join this chat room.'); const w = (o.out.get(uid) || 0) - now(); if (w > 0) return bad(`You were removed. Try again in ${Math.ceil(w / 1000)} seconds.`); if (o.mem.size >= GC.max) return bad('This chat room is full.'); }
      return join(C, r);
    }
    const id = inRoom(C), r = id ? S.get.get(id) : null; if (!r) return bad('Join a chat room first.'); const o = L(id);
    if (m.a === 'out') { const p = leave(C, ''); if (p) around(p, C); return; }
    if (m.a === 'say') {
      if (!ctx.take(C)) return bad('Slow down small.'); const t = ctx.clean(m.m); if (!t) return; if (ctx.quiet && ctx.quiet(uid)) return bad('You are on quiet. Change "Who can message me" to talk.'); if (ctx.heard) ctx.heard(uid, t);
      o.log.push({ n: C.user.name, m: t }); if (o.log.length > GC.log) o.log.shift(); for (const u of o.mem) { const D = online(u); if (D && D.gcIn === id && (u === uid || !ctx.deaf || !ctx.deaf(u, uid))) ctx.send(D, { t: 'gcsay', i: id, n: C.user.name, m: t }); } return;
    }
    if (r.owner !== uid) return bad('Only the boss of this chat room can do that.');
    if (m.a === 'end') { if (r.home && kind(r.place)) S.off.run(r.place); return close(r, `The chat room "${r.name}" is closed.`); }
    const u = typeof m.u === 'string' ? ctx.user(m.u.trim().slice(0, 32)) : null; if (!u || u.id === uid) return;
    if (m.a === 'unban') { S.unban.run(id, u.id); around(r.place); return; }
    if (m.a !== 'kick' && m.a !== 'ban') return; const D = online(u.id), was = o.mem.has(u.id);
    if (m.a === 'ban') { if (S.nBan.get(id).n >= GC.bans) return bad('Your block list is full. Unblock somebody first.'); S.ban.run(id, u.id); } else { if (!was) return; o.out.set(u.id, now() + GC.outMs); }
    if (was) { if (D && D.gcIn === id) leave(D, m.a === 'ban' ? `You were blocked from "${r.name}".` : `You were removed from "${r.name}".`); else o.mem.delete(u.id); }
    around(r.place);
  }
  function bye(C) { const p = C.gcIn ? leave(C) : ''; C.gcAt = ''; if (p) around(p, C); }   // their line went
  function tick() {   // every 5 s: who may not be here any more is out; rooms nobody uses go
    const t = now(); for (const C of ctx.online.values()) if (C.user && C.p) { moved(C); if (C.gcIn) S.used.run(t, C.gcIn); }
    for (const { id } of S.old.all(t - GC.pubMs, t - GC.homeMs)) { const r = S.get.get(id); if (r) close(r, ''); }
    for (const o of live.values()) for (const [u, w] of o.out) if (w <= t) o.out.delete(u);
  }
  return { handle, moved, bye, tick, hello: C => { C.gcAt = ''; C.gcIn = 0; } };
}
