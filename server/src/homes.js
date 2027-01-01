// Who lives in which house, the family that lives together, and how each house looks from outside.
// - more than half of the houses of Lagos are to let (src/rentals.js), and the flats of the face-me-I-face-you compounds:
//   one household per house. The house is yours while your life record says you rent it or bought it; when it no longer
//   does, the house is free again. The free first homes (src/starts.js) are shared by many new players, so nobody holds them.
// - the owner of a home adds friends as family: they come in at any time, sleep and cook there, and pay no rent. The owner can
//   take somebody out again, and a family member can leave. The family moves with the owner.
// - the colours of the walls and the things in the compound (pool, car park, plants ...) are saved per owner and house,
//   and everybody who comes near sees them.
export const HM = { famMax: 5, holdMax: 42, grace: 2 * 60e3, idleDays: 14, nearR: 190, items: 40, askDays: 7 };
const KEY = /^([a-z]{2,6}):(-?\d{1,5}):(-?\d{1,5})$/, HOUSE = /^(let:[a-z]{2,6}:-?\d{1,5}:-?\d{1,5}|est:[A-Z]\d{2})$/, SITE = /^fm[ab]$/, COL = /^[0-9a-f]{6}$/;
const SHARED = new Set(['zinc:-1:-582', 'zinc:-520:-187', 'zinc:-16:389', 'zinc:466:1583', 'zinc:-1418:1549', 'wood:1198:-1139', 'wood:-431:-745', 'wood:971:1610', 'wood:-128:1456', 'single:461:-332', 'single:68:-297', 'single:-734:-34', 'single:1078:-461', 'single:941:939', 'single:-518:1170']);   // the houses of src/starts.js (the test compares them)
export const shared = k => SHARED.has(k);

// a design of the outside: wall, band, roof colour, and the things standing round the house [what, across, out, turned]
export function outOk(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return null; const o = {}, fin = v => typeof v === 'number' && Number.isFinite(v), c = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  for (const k of ['w', 'b']) if (typeof d[k] === 'string' && COL.test(d[k])) o[k] = d[k];
  if (Array.isArray(d.it)) { const L = d.it.filter(r => Array.isArray(r) && typeof r[0] === 'string' && /^[a-z0-9_]{2,16}$/.test(r[0]) && fin(r[1]) && fin(r[2]) && fin(r[3])).slice(0, HM.items).map(r => [r[0], Math.round(c(r[1], -45, 45) * 100) / 100, Math.round(c(r[2], -45, 45) * 100) / 100, Math.round(c(r[3], -7, 7) * 1000) / 1000]); if (L.length) o.it = L; }
  return o;
}
// the homes a life record really holds, and the one the player lives in
export function homesOf(l) {
  const own = new Set(Array.isArray(l && l.letOwn) ? l.letOwn : []), L = new Map(); if (!l) return { L, at: '' };
  for (const k of own) if (KEY.test(k)) L.set(k, 1); const rents = KEY.test(l.let || '') && !own.has(l.let) && (l.rent > 0 || l.ntc > 0); if (rents) L.set(l.let, 0);
  const at = l.estHome ? 'est:' + l.estHome : l.let && (own.has(l.let) || rents || l.sl === l.let) ? 'let:' + l.let : l.flat ? 'flat' : '';
  return { L, at };
}

export function createHomes({ db, now = () => Date.now(), log = () => {}, ctx }) {
  const raw = db.raw;
  raw.exec(`CREATE TABLE IF NOT EXISTS home(k TEXT PRIMARY KEY, uid INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, own INTEGER NOT NULL DEFAULT 0, x INTEGER NOT NULL, z INTEGER NOT NULL, g TEXT NOT NULL DEFAULT '', t INTEGER NOT NULL, seen INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS home_uid ON home(uid); CREATE INDEX IF NOT EXISTS home_x ON home(x); CREATE INDEX IF NOT EXISTS home_g ON home(g);
    CREATE TABLE IF NOT EXISTS home_out(uid INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, k TEXT NOT NULL, d TEXT NOT NULL, t INTEGER NOT NULL, PRIMARY KEY(uid, k));
    CREATE TABLE IF NOT EXISTS family(owner INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, mem INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, st INTEGER NOT NULL DEFAULT 0, t INTEGER NOT NULL, PRIMARY KEY(owner, mem));
    CREATE INDEX IF NOT EXISTS family_mem ON family(mem);`);
  const S = {
    get: raw.prepare('SELECT h.k, h.uid, h.own, h.t, u.name FROM home h JOIN users u ON u.id=h.uid WHERE h.k=?'),
    put: raw.prepare('INSERT OR IGNORE INTO home(k,uid,own,x,z,g,t,seen) VALUES(?,?,?,?,?,?,?,?)'),
    own: raw.prepare('UPDATE home SET own=? WHERE k=? AND uid=?'), seen: raw.prepare('UPDATE home SET seen=? WHERE uid=?'), del: raw.prepare('DELETE FROM home WHERE k=? AND uid=?'),
    of: raw.prepare('SELECT k, own, t FROM home WHERE uid=?'), old: raw.prepare('DELETE FROM home WHERE own=0 AND seen<?'),
    near: raw.prepare('SELECT h.k, h.own, u.name, o.d FROM home h JOIN users u ON u.id=h.uid LEFT JOIN home_out o ON o.uid=h.uid AND o.k=\'let:\'||h.k WHERE h.g=\'\' AND h.x BETWEEN ? AND ? AND h.z BETWEEN ? AND ? LIMIT 300'),
    site: raw.prepare('SELECT h.k, h.own, u.name, NULL AS d FROM home h JOIN users u ON u.id=h.uid WHERE h.g=?'),
    outPut: raw.prepare('INSERT INTO home_out(uid,k,d,t) VALUES(?,?,?,?) ON CONFLICT(uid,k) DO UPDATE SET d=excluded.d, t=excluded.t'), outDel: raw.prepare('DELETE FROM home_out WHERE uid=? AND k=?'), outs: raw.prepare('SELECT k, d FROM home_out WHERE uid=? ORDER BY t DESC LIMIT 60'),
    fam: raw.prepare('SELECT f.mem AS id, u.name, f.st, f.t FROM family f JOIN users u ON u.id=f.mem WHERE f.owner=? ORDER BY f.t'), famIn: raw.prepare('SELECT f.owner AS id, u.name, f.st, f.t FROM family f JOIN users u ON u.id=f.owner WHERE f.mem=? ORDER BY f.t'),
    famPut: raw.prepare('INSERT INTO family(owner,mem,st,t) VALUES(?,?,0,?) ON CONFLICT(owner,mem) DO UPDATE SET t=excluded.t'), famYes: raw.prepare('UPDATE family SET st=1, t=? WHERE owner=? AND mem=? AND st=0'), famDel: raw.prepare('DELETE FROM family WHERE owner=? AND mem=?'),
    famOld: raw.prepare('DELETE FROM family WHERE st=0 AND t<?'),
  };
  const online = uid => { const C = ctx.online.get(uid); return C && C.user ? C : null; };
  const fams = new Map();   // member -> owner id (0: none), kept while the server runs
  const headOf = uid => { let o = fams.get(uid); if (o === undefined) { const r = S.famIn.all(uid).find(q => q.st); fams.set(uid, o = r ? r.id : 0); if (fams.size > 20000) fams.clear(); } return o; };
  const atOf = uid => homesOf(ctx.life(uid)).at;
  // the family may go in to the owner's home at any time
  const kin = (host, gid, k) => !!host && headOf(gid) === host && (k === undefined || atOf(host) === k);
  const last = new Map();   // owner -> the home the family was told last
  function famOf(uid) { const o = headOf(uid), D = o && online(o), r = o && S.famIn.all(uid).find(q => q.id === o);
    return { own: S.fam.all(uid).map(q => ({ n: q.name, st: q.st, on: online(q.id) ? 1 : 0 })), ask: S.famIn.all(uid).filter(q => !q.st).map(q => q.name), at: r ? { n: r.name, k: atOf(o), on: D ? 1 : 0 } : null }; }
  const famPush = C => { if (C) ctx.send(C, { t: 'hmfam', ...famOf(C.user.id) }); };
  function hold(uid, k, own) { const m = KEY.exec(k), t = now(), g = SITE.test(m[1]) ? m[1] + m[2] : ''; return S.put.run(k, uid, own ? 1 : 0, +m[2], +m[3], g, t, t).changes > 0; }
  // after every save of a life: houses they no longer hold are free, houses they hold and nobody else has are theirs
  function sync(uid, life) {
    const { L, at } = homesOf(life), t = now(), have = new Map(S.of.all(uid).map(r => [r.k, r]));
    for (const [k, r] of have) if (!L.has(k)) { if (t - r.t > HM.grace && S.del.run(k, uid).changes) tell(k, { t: 'hmone', k, n: '' }); } else if (r.own !== L.get(k)) { S.own.run(L.get(k), k, uid); const q = S.get.get(k); tell(k, { t: 'hmone', k, n: q.name, own: q.own }); }   // (the people near see the board change at once)
    for (const [k, own] of L) if (!have.has(k) && !shared(k) && have.size < HM.holdMax && hold(uid, k, own)) { const q = S.get.get(k); tell(k, { t: 'hmone', k, n: q.name, own: q.own }); }
    if (last.get(uid) !== at) { last.set(uid, at); for (const q of S.fam.all(uid)) if (q.st) famPush(online(q.id)); } if (last.size > 20000) last.clear();
  }
  function hello(C) {
    const uid = C.user.id, l = ctx.life(uid); if (l) sync(uid, l); S.seen.run(now(), uid); const gone = l ? [...homesOf(l).L.keys()].filter(k => { const r = !shared(k) && S.get.get(k); return r && r.uid !== uid; }) : [], outs = {};
    for (const r of S.outs.all(uid)) try { outs[r.k] = JSON.parse(r.d); } catch {}
    ctx.send(C, { t: 'hmme', gone, outs, ...famOf(uid) }); for (const q of S.fam.all(uid)) if (q.st) famPush(online(q.id)); const o = headOf(uid); if (o) famPush(online(o));
  }
  function bye(uid) { S.seen.run(now(), uid); for (const q of S.fam.all(uid)) if (q.st) famPush(online(q.id)); const o = headOf(uid); if (o) famPush(online(o)); }
  function near(C, m) {
    if (![m.x, m.z].every(v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 20000)) return; const R = HM.nearR, x = Math.round(m.x), z = Math.round(m.z), L = S.near.all(x - R, x + R, z - R, z + R);
    for (const g of Array.isArray(m.f) ? m.f.slice(0, 4) : []) if (typeof g === 'string' && /^fm[ab]\d{1,3}$/.test(g)) L.push(...S.site.all(g));
    ctx.send(C, { t: 'hmnear', x, z, f: Array.isArray(m.f) ? m.f.slice(0, 4).filter(g => typeof g === 'string') : [], L: L.map(r => { let d = 0; if (r.d) try { d = JSON.parse(r.d); } catch {} return [r.k, r.name, r.own, d]; }) });
  }
  function tell(k, o) { const m = KEY.exec(k); if (!m) return; const site = SITE.test(m[1]); for (const D of ctx.online.values()) if (D.p && D.user && (site || Math.hypot(D.p.x - +m[2], D.p.z - +m[3]) < HM.nearR + 60)) ctx.send(D, o); }
  function handle(C, m) {
    const uid = C.user.id, bad = s => ctx.err(C, 'hm', s);
    if (m.a === 'near') return near(C, m);
    if (m.a === 'take') {   // before the money is paid: is the house free?
      const k = String(m.k || ''); if (!KEY.test(k)) return; const say = (r, n) => ctx.send(C, { t: 'hmtake', k, r, ...(n ? { n } : {}) }); if (shared(k)) return say('ok');
      const q = S.get.get(k); if (q && q.uid !== uid) return say('taken', q.name); if (!q) { if (S.of.all(uid).length >= HM.holdMax) return say('full'); hold(uid, k, 0); tell(k, { t: 'hmone', k, n: C.user.name, own: 0 }); log('home', C.user.name, k); } return say('ok');
    }
    if (m.a === 'free') { const k = String(m.k || ''), h = homesOf(ctx.life(uid)).L; if (KEY.test(k) && !h.has(k) && S.del.run(k, uid).changes) tell(k, { t: 'hmone', k, n: '' }); return; }   // you gave the key back
    if (m.a === 'out') {
      const k = String(m.k || ''); if (!HOUSE.test(k)) return; const l = ctx.life(uid), h = homesOf(l), id = k.slice(4), mine = k.startsWith('let:') ? h.L.get(id) === 1 : l && (l.est || []).includes(id) || l && (l.estAll || []).includes(id[0]);
      if (!mine) return bad(h.L.has(id) ? 'You rent this house. Only its owner can change the outside.' : 'This house is not yours.'); const d = outOk(m.d); if (!d) return; if (Object.keys(d).length) S.outPut.run(uid, k, JSON.stringify(d), now()); else S.outDel.run(uid, k);
      const q = k.startsWith('let:') && S.get.get(id); if (q && q.uid === uid) tell(id, { t: 'hmone', k: id, n: C.user.name, own: q.own, d }); return;
    }
    // ---- family
    const name = typeof m.u === 'string' ? m.u.trim().slice(0, 32) : '', u = name ? ctx.user(name) : null, D = u ? online(u.id) : null;
    if (m.a === 'fadd') {
      if (!u || !ctx.are(uid, u.id)) return bad('You can add only your friends as family.'); if (headOf(uid)) return bad('You live with your family now. Leave their house first, then make your own family.'); if (!atOf(uid)) return bad('You need a home of your own first: rent or buy a house.');
      const F = S.fam.all(uid), had = F.find(q => q.id === u.id); if (had && had.st) return bad(`${u.name} is already your family.`); if (!had && F.length >= HM.famMax) return bad(`A family is you and ${HM.famMax} more people. Remove somebody first.`); if (headOf(u.id)) return bad(`${u.name} already lives with another family.`); if (S.fam.all(u.id).some(q => q.st)) return bad(`${u.name} has a family of their own.`);
      if (had && now() - had.t < 15e3) return bad('Wait small before you ask again.'); S.famPut.run(uid, u.id, now()); ctx.ok(C, 'hm', `You asked ${u.name} to live with you as family.`); famPush(C); if (D) { ctx.send(D, { t: 'hmask', n: C.user.name }); famPush(D); } log('family ask', C.user.name, u.name); return;
    }
    if (!u) return;
    if (m.a === 'fyes') {
      const q = S.famIn.all(uid).find(r => r.id === u.id && !r.st); if (!q) return bad('That invitation is over.'); if (headOf(uid)) return bad('You already live with a family. Leave it first.'); if (S.fam.all(uid).some(r => r.st)) return bad('You have a family of your own. Remove them first.'); if (headOf(u.id)) return bad(`${u.name} lives with another family now.`);
      S.famYes.run(now(), u.id, uid); fams.set(uid, u.id); famPush(C); famPush(D); if (D) ctx.send(D, { t: 'hmyes', n: C.user.name }); ctx.ok(C, 'hm', `You and ${u.name} are one family now. Their home is your home.`); ctx.changed && ctx.changed(u.id, uid); log('family', u.name, C.user.name); return;
    }
    if (m.a === 'fno') { if (S.famIn.all(uid).some(r => r.id === u.id && !r.st)) { S.famDel.run(u.id, uid); famPush(C); famPush(D); } return; }
    if (m.a === 'frm') { if (S.famDel.run(uid, u.id).changes) { fams.delete(u.id); famPush(C); if (D) { ctx.send(D, { t: 'hmout', n: C.user.name }); famPush(D); } log('family out', C.user.name, u.name); } return; }   // the owner takes them out
    if (m.a === 'fleave') { if (S.famDel.run(u.id, uid).changes) { fams.delete(uid); famPush(C); famPush(D); if (D) ctx.send(D, { t: 'note', m: `${C.user.name} has moved out of your house.` }); } return; }
  }
  // not friends any more: not family any more
  function unfriend(a, b) { for (const [x, y] of [[a, b], [b, a]]) if (S.famDel.run(x, y).changes) { fams.delete(y); const D = online(y); famPush(online(x)); if (D) { ctx.send(D, { t: 'hmout', n: (ctx.nameOf && ctx.nameOf(x)) || 'They' }); famPush(D); } } }
  function prune() { S.old.run(now() - HM.idleDays * 864e5); S.famOld.run(now() - HM.askDays * 864e5); }
  return { handle, hello, bye, sync, kin, unfriend, prune, holder: k => S.get.get(k) || null, headOf };
}
