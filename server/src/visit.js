// Visits and house parties:
// - a player invites a friend to their house: the friend's name goes in the security's book, so the estate gate opens for them
// - a friend who comes without a word asks at the gate; security calls the owner, who says yes (that is an invitation) or no
// - an open party: posted on the phone for everybody, with the address; anybody may pass the gate and come in until it ends
// - a visitor sees the owner's own furniture and wall colours (read from the owner's saved life, never changed by the visitor)
// Everything here is kept in memory only. When the owner's line goes (a refresh, a bad network) the house waits for them:
// three minutes to come back, then two more to be inside again; after that it is over.
export const VS = { invMin: 45, invMax: 20, partyMin: 60, partyMax: 24, awayMs: 3 * 60e3, backMs: 3 * 60e3, holdMs: 2 * 60e3, knockCd: 15e3, partyCd: 60e3, listMax: 30 };
const KEY = /^(flat|face|resto|yacht|est:[A-Z]\d{2}|let:[a-z0-9]{2,10}:-?\d{1,5}:-?\d{1,5})$/;
export const roomBase = r => String(r || '').replace(/:f\d(?=@|$)/, '');   // every floor of a house is the same house

export function createVisits({ now = () => Date.now(), log = () => {}, ctx }) {
  const H = new Map(), knocks = new Map(), lastP = new Map();   // owner id -> {inv: Map(guest id -> {n, h, exp}), pt}
  const of = uid => { let o = H.get(uid); if (!o) H.set(uid, o = { inv: new Map(), pt: null }); return o; };
  const online = uid => { const C = ctx.online.get(uid); return C && C.user && C.p ? C : null; };
  const txt = (s, n) => (ctx.clean(String(s || '')) || '').slice(0, n);
  function houseOk(C, h) {   // the house must be one they really have
    if (!h || typeof h !== 'object' || typeof h.k !== 'string' || !KEY.test(h.k)) return null;
    if (![h.x, h.z].every(v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 20000)) return null;
    const L = ctx.life(C.user.id) || {}, has = (a, v) => Array.isArray(a) && a.includes(v), id = h.k.slice(4);
    if (h.k.startsWith('est:') && !has(L.est, id) && !has(L.estAll, id[0])) return null;
    if (h.k === 'yacht' && !(ctx.yacht && ctx.yacht(C.user.id))) return null;
    if ((h.k === 'flat' && !L.flat) || (h.k === 'resto' && !L.resto)) return null;
    return { k: h.k, x: Math.round(h.x), z: Math.round(h.z), l: txt(h.l, 60) || 'Their house', e: txt(h.e, 40) };
  }
  const home = (C, k) => !!C.p && roomBase(C.p.hm) === `${k}@${C.user.name}`;
  // the owner is home, or was home when their line went and is on the way back
  const back = o => o.off && now() - o.off < VS.backMs;
  const there = (uid, o, k) => { const C = online(uid); return (!!C && home(C, k)) || (!!o && o.hk === k && (C ? (o.hold || 0) > now() : !!back(o))); };
  const guests = pt => { let n = 0; for (const D of ctx.online.values()) if (D.p && roomBase(D.p.in) === pt.room) n++; return n; };
  const parties = () => { const t = now(), L = []; for (const [uid, o] of H) if (o.pt && o.pt.till > t) { const C = online(uid); if (C || back(o)) L.push({ n: C ? C.user.name : o.nm, ...o.pt.h, ti: o.pt.ti, c: guests(o.pt), till: Math.round((o.pt.till - t) / 1000), hm: there(uid, o, o.pt.h.k) ? 1 : 0, out: o.pt.out, uid }); } return L.sort((a, b) => b.c - a.c).slice(0, VS.listMax); };
  function push(C, P = parties()) {
    if (!C || !C.user) return; const uid = C.user.id, t = now(), inv = [];
    for (const [hid, o] of H) { const q = o.inv.get(uid); if (!q) continue; if (q.exp <= t) { o.inv.delete(uid); continue; } const D = online(hid); if (D || back(o)) inv.push({ n: D ? D.user.name : o.nm, ...q.h, hm: there(hid, o, q.h.k) ? 1 : 0 }); }
    const me = H.get(uid);
    ctx.send(C, { t: 'vs', inv, sent: me ? [...me.inv.values()].filter(q => q.exp > t).map(q => q.n) : [], pt: P.filter(p => !p.out.has(uid)).map(({ out, uid: _, ...p }) => p), my: me && me.pt ? me.pt.h.k : '' });
  }
  const pushAll = () => { const P = parties(); for (const C of ctx.online.values()) push(C, P); };
  // may this player see inside, and be seen inside, that house?
  const invited = (host, gid) => { const o = H.get(host), q = o && o.inv.get(gid); return q && q.exp > now() ? q.h.k : ''; };
  function mayLook(host, gid, k) {
    const o = H.get(host); if (o && o.pt && o.pt.till > now() && o.pt.h.k === k) return !o.pt.out.has(gid);
    if (o && o.inv.has(gid) && o.inv.get(gid).work) return invited(host, gid) === k;   // hired to work there (src/services.js)
    if (ctx.family && ctx.family(host, gid, k)) return true;   // they live there together (homes.js)
    if (!ctx.are(host, gid)) return false; return !k.startsWith('est:') && k !== 'yacht' || invited(host, gid) === k;
  }
  // two strangers see each other only inside a house where a party is on
  function partyRoom(room) { const b = roomBase(room); if (!b) return null; for (const o of H.values()) if (o.pt && o.pt.till > now() && o.pt.room === b) return o.pt; return null; }
  // may this player be among the people of that house? null: not a house; false: no; else the kind of house (est, flat, let, face)
  const ids = new Map();   // the owner's name -> their number
  function mayBeIn(room, uid) {
    const b = roomBase(room), i = b.indexOf('@'), k = b.slice(0, i); if (i < 0 || !KEY.test(k)) return null;
    const nm = b.slice(i + 1); let host = ids.get(nm); if (host === undefined) { const u = ctx.user(nm); if (ids.size > 5000) ids.clear(); ids.set(nm, host = u ? u.id : 0); }
    if (!host) return false; return host === uid || mayLook(host, uid, k) ? k.split(':')[0] : false;
  }
  // a yacht takes only so many people, the owner counted: nobody else comes on board while she is full
  const full = (host, gid) => { const r = `yacht@${host.name}`; let n = 0; for (const D of ctx.online.values()) if (D.p && D.user.id !== gid && roomBase(D.p.in) === r && mayBeIn(r, D.user.id)) n++; return n >= (ctx.yachtMax || 7); };
  // the owner closes the whole thing: no party, no invitations, and everybody who is not family goes out
  function closeHouse(uid, k) { const o = H.get(uid), C = online(uid), nm = C ? C.user.name : o && o.nm, r = `${k}@${nm}`; if (!nm) return false; if (o) { if (o.pt && o.pt.h.k === k) { o.pt = null; pushAll(); } for (const [g, q] of [...o.inv]) if (q.h.k === k) { o.inv.delete(g); push(online(g)); } }
    for (const D of ctx.online.values()) if (D.p && D.user.id !== uid && roomBase(D.p.in) === r) { ctx.send(D, { t: 'vsout', n: nm, now: 1 }); push(D); } if (C) push(C); return true; }
  function endParty(uid, why) { const o = H.get(uid); if (!o || !o.pt) return; const pt = o.pt, C = online(uid); o.pt = null;
    for (const D of ctx.online.values()) if (D.p && D.user.id !== uid && roomBase(D.p.in) === pt.room && !ctx.are(uid, D.user.id)) ctx.send(D, { t: 'note', m: `The party for ${C ? C.user.name : 'the'} house don end. Thank you for coming!` });
    if (C && why) ctx.send(C, { t: 'note', m: why }); pushAll(); }
  function handle(C, m) {
    const uid = C.user.id, name = typeof m.u === 'string' ? m.u.trim().slice(0, 32) : '', u = name ? ctx.user(name) : null, D = u ? online(u.id) : null, bad = s => ctx.err(C, 'vs', s);
    if (m.a === 'list') return push(C);
    if (m.a === 'inv') {
      if (!u || !ctx.are(uid, u.id)) return bad('You fit invite only your friends.'); if (!D) return bad(`${u.name} is offline.`);
      const h = houseOk(C, m.h); if (!h) return bad('You need your own house first.');
      const o = of(uid); if (o.inv.size >= VS.invMax && !o.inv.has(u.id)) return bad('Too many invitations. Cancel one first.');
      o.inv.set(u.id, { n: u.name, h, exp: now() + VS.invMin * 60e3 }); if (o.pt) o.pt.out.delete(u.id);
      ctx.ok(C, 'vs', `${u.name} is invited. Their name dey for the security book.`); ctx.send(D, { t: 'vsin', n: C.user.name, ...h }); push(C); push(D); log('invite', C.user.name, u.name, h.k); return;
    }
    if (m.a === 'un') { const o = H.get(uid); if (u && o && o.inv.delete(u.id)) { push(C); if (D) { ctx.send(D, { t: 'vsout', n: C.user.name }); push(D); } } return; }
    if (m.a === 'knock') {   // at the gate: security calls the owner
      if (!u || !ctx.are(uid, u.id)) return bad('Security: "I no sabi that person as your friend."'); if (!D) return bad(`Security: "${u.name} no dey pick call. Try again later."`);
      const k = uid + ':' + u.id; if (now() - (knocks.get(k) || 0) < VS.knockCd) return bad('Security don call already. Wait small.'); knocks.set(k, now());
      ctx.send(D, { t: 'vsknock', n: C.user.name, e: txt(m.e, 40) }); return ctx.ok(C, 'vs', `Security dey call ${u.name}…`);
    }
    if (m.a === 'no') { if (D && ctx.are(uid, u.id) && knocks.has(u.id + ':' + uid)) { knocks.delete(u.id + ':' + uid); ctx.send(D, { t: 'vsno', n: C.user.name }); } return; }
    if (m.a === 'party') {
      const h = houseOk(C, m.h); if (!h) return bad('You need your own house first.'); if (!home(C, h.k)) return bad('Enter your house first, then open the party.');
      const o = of(uid); if (o.pt) return bad('Your party don start already.'); if (now() - (lastP.get(uid) || -1e12) < VS.partyCd) return bad('Rest small before the next party.');
      lastP.set(uid, now()); o.pt = { h, room: `${h.k}@${C.user.name}`, ti: txt(m.ti, 40) || 'House party', till: now() + VS.partyMin * 60e3, away: 0, out: new Set() };
      const say = JSON.stringify({ t: 'vsparty', n: C.user.name, ti: o.pt.ti, l: h.l, e: h.e }); for (const Q of ctx.online.values()) if (Q !== C && Q.p) Q.ws.send(say);
      ctx.ok(C, 'vs', 'Your party is open! Everybody don see the address for Gist.'); pushAll(); log('party', C.user.name, h.k); return;
    }
    if (m.a === 'end') return endParty(uid, 'You close the party.');
    if (m.a === 'kick') { const o = H.get(uid); if (!u || !D || !o || u.id === uid || roomBase(D.p.in) !== roomBase(C.p.hm) || !C.p.hm) return; if (o.pt) o.pt.out.add(u.id); o.inv.delete(u.id); ctx.send(D, { t: 'vsout', n: C.user.name, now: 1 }); push(C); push(D); return; }
    if (m.a === 'look') {   // the owner's furniture and paint, for a visitor who may be there
      if (!u || typeof m.k !== 'string' || !KEY.test(m.k) || !there(u.id, H.get(u.id), m.k) && !(ctx.family && ctx.family(u.id, uid, m.k)) || !mayLook(u.id, uid, m.k)) return ctx.send(C, { t: 'vslook', n: name, k: String(m.k || '').slice(0, 40), no: 1 });
      if (m.k === 'yacht') return ctx.send(C, full(u, uid) && !(C.p && roomBase(C.p.in) === `yacht@${u.name}`) ? { t: 'vslook', n: u.name, k: 'yacht', no: 1, full: 1 } : { t: 'vslook', n: u.name, k: 'yacht', yd: ctx.yacht && ctx.yacht(u.id) });
      const id = m.k === 'flat' || m.k === 'resto' ? m.k : m.k.startsWith('est:') ? m.k.slice(4) : m.k.startsWith('let:') ? m.k : '', L = ctx.life(u.id) || {};
      ctx.send(C, { t: 'vslook', n: u.name, k: m.k, deco: (id && L.deco && L.deco[id]) || [], paint: (id && L.paint && L.paint[id]) || {}, words: (id && L.words && L.words[id]) || [], bath: (id && L.bath && L.bath[id]) || null,
        pets: (L.pets || []).filter(p => p[4] || p[5] === m.k).map(p => { const n = ctx.clean(p[1]); return [p[0], typeof n === 'string' && n ? n : 'Pet', 0, p[3], p[4], p[5], p[6], p[7], p[8], p[9] || '']; }) });   // the pets you see there
    }
  }
  function tick() {   // every 5 s
    let ch = false; const t = now();
    for (const [uid, o] of [...H]) { const C = online(uid); if (!C) { if (!back(o)) { drop(uid); continue; } } else if (o.hold && (o.hold <= t || home(C, o.hk))) { o.hold = 0; ch = true; }
      for (const [g, q] of o.inv) if (q.exp <= t) { o.inv.delete(g); push(online(g)); ch = true; }
      if (o.pt) { if (o.pt.till <= t) endParty(uid, 'One hour don pass: your party don end.'); else if (there(uid, o, o.pt.h.k)) o.pt.away = 0; else if (!o.pt.away) o.pt.away = t; else if (t - o.pt.away > VS.awayMs) endParty(uid, 'You leave your house too long: the party don end.'); if (o.pt) { const c = guests(o.pt); if (c !== o.pt.c) { o.pt.c = c; ch = true; } } } }
    if (ch) pushAll(); if (knocks.size > 500) for (const [k, v] of knocks) if (t - v > 10 * 60e3) knocks.delete(k);
  }
  // somebody hired to work in the house: their name goes in the book, friend or not; when the work ends it comes out
  function grant(host, gid, h) { of(host).inv.set(gid, { n: (online(gid) || { user: { name: '' } }).user.name, h, exp: now() + VS.invMin * 60e3, work: 1 }); push(online(host)); push(online(gid)); }
  function ungrant(host, gid) { const o = H.get(host), q = o && o.inv.get(gid); if (q && q.work) { o.inv.delete(gid); push(online(host)); push(online(gid)); } }
  function bye(uid, nm, hm) { const o = H.get(uid); if (!o) return; if (!nm) return drop(uid); o.off = now(); o.nm = nm; if (!o.hold || o.hold <= now()) o.hk = hm ? roomBase(hm).slice(0, -nm.length - 1) : ''; }
  function hello(C) { const o = H.get(C.user.id); if (o && o.off) { o.off = 0; o.hold = o.hk ? now() + VS.holdMs : 0; } push(C); }
  function drop(uid) { const o = H.get(uid); if (!o) return; const had = o.pt; H.delete(uid); for (const g of o.inv.keys()) push(online(g)); if (had) pushAll(); }
  function moved(C) { const o = H.get(C.user.id); if (!o) return; if (o.pt) pushAll(); else for (const g of o.inv.keys()) push(online(g)); }   // the owner came home or went out: their guests hear it
  function unfriend(a, b) { for (const [x, y] of [[a, b], [b, a]]) { const o = H.get(x); if (o && o.inv.delete(y)) { push(online(x)); push(online(y)); } } }
  return { aboard: uid => there(uid, H.get(uid), 'yacht'), closeHouse, houseOk, grant, ungrant, handle, hello, bye, tick, moved, unfriend, partyRoom, mayBeIn, roomBase };
}
