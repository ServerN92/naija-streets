// Group chats: a player makes one, gives it a name and asks friends to join. Whoever says yes can read and write there from anywhere.
// - only friends can be asked, and only the boss (who made it) asks, removes and deletes; when the boss leaves, the oldest member is the boss
// - nobody is put in a group without their own yes; an ask waits 7 days, and after a no the same group cannot ask again for a day
// - quiet: no group line reaches your screen (they wait for you), and you cannot write; lines of a player you blocked are never shown to you
// - grown-ups and under-18s are never in the same group: who turns 18 leaves the groups of the under-18s
// - the last 60 lines are kept, for 30 days; a group nobody wrote in for 90 days goes
export const GR = { own: 5, max: 20, mem: 30, ask: 20, nameMin: 3, nameMax: 24, keep: 60, days: 30, idle: 90, askDays: 7, noMs: 864e5 };
import { Bucket } from './auth.js';

export function createGroups({ db, now = () => Date.now(), log = () => {}, ctx }) {
  const raw = db.raw, ref = 'INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE', gref = 'INTEGER NOT NULL REFERENCES grp(id) ON DELETE CASCADE';
  raw.exec(`CREATE TABLE IF NOT EXISTS grp(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, owner INTEGER NOT NULL, age INTEGER NOT NULL, t INTEGER NOT NULL, last INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS grp_mem(g ${gref}, uid ${ref}, st INTEGER NOT NULL, t INTEGER NOT NULL, start INTEGER NOT NULL DEFAULT 0, read INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(g, uid));
    CREATE INDEX IF NOT EXISTS grp_mem_uid ON grp_mem(uid, st);
    CREATE TABLE IF NOT EXISTS grp_msg(id INTEGER PRIMARY KEY AUTOINCREMENT, g ${gref}, src ${ref}, m TEXT NOT NULL, t INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS grp_msg_g ON grp_msg(g, id);`);
  if (!raw.prepare('PRAGMA table_info(grp_msg)').all().some(c => c.name === 'k')) raw.exec('ALTER TABLE grp_msg ADD COLUMN k INTEGER NOT NULL DEFAULT 0');   // k: 1 a live place (meet.js)
  // st: 0 asked, 1 in the group, 2 said no or left
  const q = s => raw.prepare(s), S = {
    get: q('SELECT * FROM grp WHERE id=?'), add: q('INSERT INTO grp(name,owner,age,t,last) VALUES(?,?,?,?,?)'), del: q('DELETE FROM grp WHERE id=?'), boss: q('UPDATE grp SET owner=? WHERE id=?'), used: q('UPDATE grp SET last=? WHERE id=?'),
    owned: q('SELECT COUNT(*) n FROM grp WHERE owner=?'), mine: q('SELECT g.*, m.start, m.read FROM grp_mem m JOIN grp g ON g.id=m.g WHERE m.uid=? AND m.st=1 ORDER BY g.last DESC'), asks: q('SELECT g.*, u.name AS boss FROM grp_mem m JOIN grp g ON g.id=m.g JOIN users u ON u.id=g.owner WHERE m.uid=? AND m.st=0 AND m.t>? ORDER BY m.t DESC'),
    memDel: q('DELETE FROM grp_mem WHERE g=? AND uid=?'), mem: q('SELECT * FROM grp_mem WHERE g=? AND uid=?'), mems: q('SELECT m.uid, m.st, m.t, u.name, u.banned FROM grp_mem m JOIN users u ON u.id=m.uid WHERE m.g=? AND m.st<2 ORDER BY m.st DESC, m.t, m.uid'),
    put: q('INSERT INTO grp_mem(g,uid,st,t,start,read) VALUES(?,?,?,?,?,?) ON CONFLICT(g,uid) DO UPDATE SET st=excluded.st, t=excluded.t, start=excluded.start, read=excluded.read'), read: q('UPDATE grp_mem SET read=? WHERE g=? AND uid=?'),
    say: q('INSERT INTO grp_msg(g,src,m,t,k) VALUES(?,?,?,?,?)'), trim: q('DELETE FROM grp_msg WHERE g=? AND id NOT IN (SELECT id FROM grp_msg WHERE g=? ORDER BY id DESC LIMIT ?)'), top: q('SELECT COALESCE(MAX(id),0) n FROM grp_msg WHERE g=?'),
    log: q('SELECT x.id, x.src, x.m, x.t, x.k, u.name FROM grp_msg x JOIN users u ON u.id=x.src WHERE x.g=? AND x.id>? ORDER BY x.id'),
    both: q('SELECT x.m, x.t FROM grp_msg x JOIN grp_mem m ON m.g=x.g AND m.uid=? AND m.st=1 WHERE x.src=? AND x.id>m.start ORDER BY x.id DESC LIMIT 15'),
    msgOld: q('DELETE FROM grp_msg WHERE t<?'), old: q('DELETE FROM grp WHERE last<?'), askOld: q('DELETE FROM grp_mem WHERE st<>1 AND t<?'), empty: q('DELETE FROM grp WHERE NOT EXISTS(SELECT 1 FROM grp_mem m WHERE m.g=grp.id AND m.st=1)'), lost: q('SELECT g.id FROM grp g WHERE NOT EXISTS(SELECT 1 FROM grp_mem m WHERE m.g=g.id AND m.uid=g.owner AND m.st=1)'),
  };
  const online = uid => { const C = ctx.online.get(uid); return C && C.user ? C : null; };
  const face = uid => { const c = ctx.face ? ctx.face(uid) : ''; return c ? { c } : {}; };
  const since = () => now() - GR.askDays * 864e5, live = m => m.st === 1 || m.t > since();
  const lines = (g, uid, from) => S.log.all(g, from).filter(x => x.src === uid || !ctx.blocked(uid, x.src));
  function push(C) {
    if (!C || !C.user) return; const uid = C.user.id, age = ctx.age(uid);
    for (const g of S.mine.all(uid)) if (age && g.age !== age) { out(g, uid); ctx.send(C, { t: 'note', m: `You are grown up now, so you left the group "${g.name}".` }); }
    ctx.send(C, { t: 'gr', l: S.mine.all(uid).map(g => { const L = lines(g.id, uid, g.start), x = L[L.length - 1]; return { i: g.id, n: g.name, o: g.owner === uid ? 1 : 0, c: S.mems.all(g.id).filter(m => m.st === 1).length, by: x ? x.name : '', me: x && x.src === uid ? 1 : 0, m: x ? x.m : '', t: x ? x.t : g.t, un: L.filter(y => y.id > g.read && y.src !== uid).length }; }),
      ask: S.asks.all(uid, since()).filter(g => g.age === age).map(g => ({ i: g.id, n: g.name, by: g.boss })) });
  }
  function who(g, uid) {   // the people of a group, as `uid` sees it
    const L = S.mems.all(g.id).filter(live), B = L.find(m => m.uid === g.owner);
    return { i: g.id, n: g.name, o: g.owner === uid ? 1 : 0, b: B ? B.name : '', mem: L.map(m => ({ n: m.name, on: m.st === 1 && online(m.uid) ? 1 : 0, w: m.st ? 0 : 1, ...face(m.uid) })) };
  }
  function info(C, g) { const uid = C.user.id, me = S.mem.get(g.id, uid); ctx.send(C, { t: 'grlog', ...who(g, uid), l: lines(g.id, uid, me.start).map(x => [x.src === uid ? '' : x.name, x.m, x.t, x.k]) }); }
  const tell = (g, skip) => { g = S.get.get(g.id); if (!g) return; for (const m of S.mems.all(g.id)) if (m.uid !== skip) { const D = online(m.uid); if (!D) continue; push(D); if (m.st === 1) ctx.send(D, { t: 'grmem', ...who(g, m.uid) }); } };   // everybody's list is fresh again
  function out(g, uid) {   // they are out; the oldest member takes over, and an empty group goes
    S.put.run(g.id, uid, 2, now(), 0, 0); const L = S.mems.all(g.id).filter(m => m.st === 1); if (!L.length) return S.del.run(g.id); if (g.owner !== uid) return;
    S.boss.run(L[0].uid, g.id); const D = online(L[0].uid); if (D) ctx.send(D, { t: 'note', m: `You are the boss of the group "${g.name}" now.` });
  }
  function ask(C, g, name) {   // '' = asked, else why not
    const uid = C.user.id, u = typeof name === 'string' ? db.user(name.trim().slice(0, 32)) : null; if (!u || u.banned || u.id === uid) return 'That player is not here any more.';
    if (!ctx.friends(uid, u.id)) return `Only friends can be added. Add ${u.name} as a friend first.`;
    const had = S.mem.get(g.id, u.id); if (had && had.st === 1) return `${u.name} is in the group already.`; if (had && had.st === 0 && live(had)) return `${u.name} was asked already.`;
    if (ctx.refuses(u.id, uid) || ctx.age(u.id) !== g.age || (had && had.st === 2 && now() - had.t < GR.noMs)) return `${u.name} is not taking group requests now.`;
    const L = S.mems.all(g.id).filter(live); if (L.length >= GR.mem) return `The group is full (${GR.mem} people).`; if (S.asks.all(u.id, since()).length >= GR.ask) return `${u.name} is not taking group requests now.`;
    S.put.run(g.id, u.id, 0, now(), 0, 0); const D = online(u.id); if (D) { ctx.send(D, { t: 'grask', i: g.id, n: g.name, by: C.user.name }); push(D); } return '';
  }
  const hears = (p, uid, g) => p.st === 1 && p.uid !== uid && !ctx.deaf(p.uid, uid) && ctx.age(p.uid) === g.age;
  function put(C, g, x, k) {
    const uid = C.user.id, t = now(), id = Number(S.say.run(g.id, uid, x, t, k).lastInsertRowid); S.trim.run(g.id, g.id, GR.keep); S.used.run(t, g.id); S.read.run(id, g.id, uid);
    for (const p of S.mems.all(g.id)) { const D = p.st === 1 && online(p.uid); if (D && (p.uid === uid || hears(p, uid, g))) ctx.send(D, { t: 'grsay', i: g.id, n: C.user.name, me: p.uid === uid ? 1 : 0, m: x, at: t, ...(k ? { k } : {}), ...face(uid) }); }
  }
  // a live place (meet.js): the group by its number if `uid` may write there, and who sees it
  const mineOf = (uid, i) => { const g = S.get.get(i), me = g && S.mem.get(g.id, uid); return me && me.st === 1 && !ctx.quiet(uid) && ctx.age(uid) === g.age ? g : null; };
  function handle(C, m) {
    const uid = C.user.id, bad = s => ctx.err(C, 'dm', s), ok = s => ctx.ok(C, 'dm', s), t = now(), quiet = () => ctx.quiet(uid) && (bad('You are on quiet. Change "Who can message me" first.'), true);
    if (m.a === 'list') return push(C);
    if (m.a === 'new') {
      if (quiet()) return; const age = ctx.age(uid); if (!age) return bad('Put your date of birth first.');
      const n = ctx.clean(String(m.n || '')); if (n.length < GR.nameMin || n.length > GR.nameMax || n.includes('*')) return bad(`Name of the group: ${GR.nameMin} to ${GR.nameMax} letters, no bad words.`);
      if (S.owned.get(uid).n >= GR.own) return bad(`You have ${GR.own} groups already. Delete one first.`); if (S.mine.all(uid).length >= GR.max) return bad('You are in too many groups. Leave one first.');
      C.grNew = C.grNew || new Bucket(3, 1 / 60); if (!C.grNew.take()) return bad('Wait small before you make another group.');
      const id = Number(S.add.run(n, uid, age, t, t).lastInsertRowid), g = S.get.get(id); S.put.run(id, uid, 1, t, 0, 0); log('group', C.user.name, n);
      let k = 0; for (const f of Array.isArray(m.u) ? m.u.slice(0, GR.mem) : []) if (!ask(C, g, f)) k++; push(C); info(C, g); return ok(k ? `The group is ready. ${k} ${k === 1 ? 'friend was' : 'friends were'} asked to join.` : 'The group is ready. Add your friends.');
    }
    const g = Number.isInteger(m.g) ? S.get.get(m.g) : null, me = g && S.mem.get(g.id, uid); if (!me || me.st === 2) { push(C); return bad('That group is not there any more.'); }
    if (me.st === 0) {
      if (m.a === 'no') { S.put.run(g.id, uid, 2, t, 0, 0); push(C); return; } if (m.a !== 'yes') return;
      if (quiet()) return; if (!live(me) || ctx.age(uid) !== g.age) { S.put.run(g.id, uid, 2, t, 0, 0); push(C); return bad('That request is old now.'); } if (S.mine.all(uid).length >= GR.max) return bad('You are in too many groups. Leave one first.');
      const top = S.top.get(g.id).n; S.put.run(g.id, uid, 1, t, top, top); push(C); info(C, g); tell(g, uid); return;   // they read from here on, not what was said before
    }
    if (m.a === 'open') { S.read.run(S.top.get(g.id).n, g.id, uid); return info(C, g); }
    if (m.a === 'read') { S.read.run(S.top.get(g.id).n, g.id, uid); return; }
    if (m.a === 'say') {
      if (quiet()) return; if (ctx.age(uid) !== g.age) return push(C); C.grSay = C.grSay || new Bucket(5, .7); if (!C.grSay.take()) return bad('Slow down small.'); const x = ctx.clean(m.m); if (x) put(C, g, x, 0); return;
    }
    if (m.a === 'out') { out(g, uid); push(C); tell(g, uid); return ok(`You left "${g.name}".`); }
    if (g.owner !== uid) return bad('Only the boss of the group can do that.');
    if (m.a === 'add') { if (quiet()) return; const e = ask(C, g, m.n); info(C, g); return e ? bad(e) : ok('Asked. They join when they say yes.'); }
    if (m.a === 'kick') { const u = typeof m.n === 'string' ? db.user(m.n.trim().slice(0, 32)) : null, p = u && u.id !== uid && S.mem.get(g.id, u.id); if (!p || p.st === 2) return; if (p.st === 1) S.memDel.run(g.id, u.id); else S.put.run(g.id, u.id, 2, t, 0, 0); const D = online(u.id); if (D) push(D); info(C, g); tell(g); return; }
    if (m.a === 'end') { const L = S.mems.all(g.id); S.del.run(g.id); log('group end', C.user.name, g.name); for (const p of L) { const D = online(p.uid); if (D) push(D); } return ok(`The group "${g.name}" is deleted.`); }
  }
  return {
    nameOf: (uid, i) => { const g = mineOf(uid, i); return g ? g.name : ''; }, members: (uid, i) => { const g = mineOf(uid, i); return g ? S.mems.all(g.id).filter(p => hears(p, uid, g)).map(p => p.uid) : null; }, line: (C, i, x) => { const g = mineOf(C.user.id, i); if (g) put(C, g, x, 1); },
    handle, push, hello: push, said: (uid, who) => S.both.all(uid, who).reverse(),   // what `who` wrote in groups the two share (for a report)
    prune: () => { const t = now(); S.msgOld.run(t - GR.days * 864e5); S.old.run(t - GR.idle * 864e5); S.askOld.run(since()); S.empty.run(); for (const { id } of S.lost.all()) { const L = S.mems.all(id).filter(m => m.st === 1); if (L.length) S.boss.run(L[0].uid, id); } },   // (an account that was deleted leaves its groups to the others)
  };
}
