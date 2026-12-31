// Friends: you add a player by their username, they accept (or not), and from then on the two of you are connected:
// - you always see each other in Lagos, near or far (no flicker at the edge of sight, never cut by the 30-nearest limit)
// - you can ride in your friend's motor (the passenger sits in it for everybody to see)
// - you see each other inside the same building (the same branch), where strangers stay unseen
// - when they are home in their own house you can come in to visit
// A request waits up to 7 days. Either one can end the friendship. At most 100 friends, 30 requests waiting.
export const FR = { max: 100, pendMax: 30, pendDays: 7, askCd: 10e3, tellMs: 30 * 60e3 };

export function createFriends({ db, now = () => Date.now(), log = () => {}, ctx }) {
  const raw = db.raw;
  raw.exec(`CREATE TABLE IF NOT EXISTS friend(a INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, b INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      t INTEGER NOT NULL, PRIMARY KEY(a, b));
    CREATE TABLE IF NOT EXISTS friend_req(src INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, dst INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      t INTEGER NOT NULL, PRIMARY KEY(src, dst));
    CREATE INDEX IF NOT EXISTS friend_req_dst ON friend_req(dst);`);
  const S = {
    of: raw.prepare('SELECT f.b AS id, u.name FROM friend f JOIN users u ON u.id=f.b WHERE f.a=? ORDER BY u.lname'),
    is: raw.prepare('SELECT 1 FROM friend WHERE a=? AND b=?'),
    add: raw.prepare('INSERT OR IGNORE INTO friend(a,b,t) VALUES(?,?,?)'),
    del: raw.prepare('DELETE FROM friend WHERE a=? AND b=?'),
    n: raw.prepare('SELECT COUNT(*) n FROM friend WHERE a=?'),
    reqIn: raw.prepare('SELECT r.src AS id, u.name, r.t FROM friend_req r JOIN users u ON u.id=r.src WHERE r.dst=? AND r.t>? ORDER BY r.t DESC'),
    reqOut: raw.prepare('SELECT r.dst AS id, u.name, r.t FROM friend_req r JOIN users u ON u.id=r.dst WHERE r.src=? AND r.t>? ORDER BY r.t DESC'),
    reqHas: raw.prepare('SELECT t FROM friend_req WHERE src=? AND dst=?'),
    reqPut: raw.prepare('INSERT INTO friend_req(src,dst,t) VALUES(?,?,?) ON CONFLICT(src,dst) DO UPDATE SET t=excluded.t'),
    reqDel: raw.prepare('DELETE FROM friend_req WHERE src=? AND dst=?'),
    reqOld: raw.prepare('DELETE FROM friend_req WHERE t<?'),
    reqN: raw.prepare('SELECT COUNT(*) n FROM friend_req WHERE dst=? AND t>?'),
  };
  const cache = new Map();   // uid -> Set of friend uids (players online only)
  const told = new Map();   // 'who asked:whom' -> when it last popped up on their screen (asking again and again does not pop up again)
  const since = () => now() - FR.pendDays * 864e5;
  function set(uid) { let s = cache.get(uid); if (!s) { s = new Set(S.of.all(uid).map(r => r.id)); cache.set(uid, s); } return s; }
  const are = (a, b) => !!a && !!b && a !== b && set(a).has(b);
  const online = uid => { const C = ctx.online.get(uid); return C && C.user ? C : null; };
  function list(C) {
    const uid = C.user.id, t = since();
    const f = S.of.all(uid).map(r => { const D = online(r.id); return { n: r.name, on: D ? 1 : 0, i: D && D.p ? D.p.id : 0, h: (D && D.p && D.p.hm) || '' }; });
    ctx.send(C, { t: 'frme', f, in: S.reqIn.all(uid, t).map(r => r.name), out: S.reqOut.all(uid, t).map(r => r.name) });
  }
  const refresh = uid => { const C = online(uid); if (C) list(C); };
  function hello(C) { cache.delete(C.user.id); list(C); for (const id of set(C.user.id)) refresh(id); }   // your friends see you come online
  function bye(uid) { const s = cache.get(uid); cache.delete(uid); if (s) for (const id of s) refresh(id); }
  function home(C) { for (const id of set(C.user.id)) { const D = online(id); if (D) ctx.send(D, { t: 'frhm', n: C.user.name, h: C.p.hm || '' }); } }   // they are home, or they went out
  function handle(C, m) {
    const uid = C.user.id, who = typeof m.u === 'string' ? m.u.trim().slice(0, 32) : '';
    if (m.a === 'list') return list(C);
    const u = who ? db.user(who) : null;
    if (!u || u.banned) return ctx.err(C, 'fr', who ? `No player called "${who}".` : 'Type their username.');
    if (u.id === uid) return ctx.err(C, 'fr', 'That na you o. Add another player.');
    if (m.a === 'add') {
      if (ctx.refuses && ctx.refuses(u.id, uid) && !S.reqHas.get(u.id, uid)) return ctx.err(C, 'fr', `${u.name} is not taking requests now.`);
      if (are(uid, u.id)) return ctx.err(C, 'fr', `${u.name} is already your friend.`);
      if (S.n.get(uid).n >= FR.max) return ctx.err(C, 'fr', `You have ${FR.max} friends already. Remove one first.`);
      const back = S.reqHas.get(u.id, uid);   // they asked you first: this is a yes
      if (back && back.t > since()) return accept(C, u);
      const had = S.reqHas.get(uid, u.id); if (had && now() - had.t < FR.askCd) return ctx.err(C, 'fr', 'Wait small before you ask again.');
      if (S.reqN.get(u.id, since()).n >= FR.pendMax) return ctx.err(C, 'fr', `${u.name} has too many friend requests waiting.`);
      S.reqPut.run(uid, u.id, now());
      ctx.ok(C, 'fr', `Friend request sent to ${u.name}. When they accept, you fit ride together, enter buildings together and visit each other's house.`);
      const D = online(u.id), k = uid + ':' + u.id, was = told.get(k) || 0; if (D) { if (now() - was > FR.tellMs) { told.set(k, now()); ctx.send(D, { t: 'frreq', n: C.user.name }); } list(D); }
      list(C); log('friend ask', C.user.name, u.name); return;
    }
    if (m.a === 'acc') { const r = S.reqHas.get(u.id, uid); if (!r || r.t <= since()) return ctx.err(C, 'fr', `No request from ${u.name}.`); return accept(C, u); }
    if (m.a === 'dec') { S.reqDel.run(u.id, uid); list(C); refresh(u.id); return; }
    if (m.a === 'cancel') { S.reqDel.run(uid, u.id); list(C); refresh(u.id); return; }
    if (m.a === 'rm') {
      S.del.run(uid, u.id); S.del.run(u.id, uid); cache.delete(uid); cache.delete(u.id);
      ctx.ok(C, 'fr', `${u.name} is no longer your friend.`); list(C); refresh(u.id); if (ctx.unfriend) ctx.unfriend(uid, u.id); return;
    }
  }
  function accept(C, u) {
    const uid = C.user.id, t = now();
    if (S.n.get(u.id).n >= FR.max) return ctx.err(C, 'fr', `${u.name} has too many friends already.`);
    db.tx(() => { S.add.run(uid, u.id, t); S.add.run(u.id, uid, t); S.reqDel.run(u.id, uid); S.reqDel.run(uid, u.id); });
    cache.delete(uid); cache.delete(u.id);
    ctx.ok(C, 'fr', `You and ${u.name} are friends now!`); list(C);
    const D = online(u.id); if (D) { ctx.send(D, { t: 'note', m: `${C.user.name} accepted your friend request. Una be friends now!` }); list(D); }
    if (ctx.friended) ctx.friended(uid, u.id);
    log('friends', C.user.name, u.name);
  }
  // blocked: no friendship and no request is left between the two
  function cut(a, b) { S.del.run(a, b); S.del.run(b, a); S.reqDel.run(a, b); S.reqDel.run(b, a); cache.delete(a); cache.delete(b); refresh(a); refresh(b); if (ctx.unfriend) ctx.unfriend(a, b); }
  const is = (a, b) => !!S.is.get(a, b);   // from the table: right for players who are offline too
  return { list: uid => S.of.all(uid), handle, cut, is, hello, bye, home, are, set, prune: () => { S.reqOld.run(since()); for (const [k, t] of told) if (now() - t > FR.tellMs) told.delete(k); } };
}
