// Private yachts: only for billionaires. The server checks the title, takes the money, keeps the name and the colours, and says
// where each yacht is: at the private jetty, out at sea, or on her way home.
//
// Who may come on board is the same as for a house (visit.js, the key is 'yacht'): people the owner invites, or everybody while
// a party is open. Never more than `people` at once, the owner counted. When the owner leaves her, she goes home.
export const YACHT = { price: 25e8, paint: 5e7, back: .7, tier: 3, people: 7, name: 16, hulls: 6, letters: 4, rooms: 3, berths: 3, way: 45e3 };
const N = n => '₦' + Math.round(n).toLocaleString('en-NG');

// n her name; h the hull; c the colour of the letters; i the rooms inside
export function cleanYacht(d, clean) {
  if (!d || typeof d !== 'object') return { err: 'Design your yacht first.' };
  const o = {}; for (const [k, max] of [['h', YACHT.hulls], ['c', YACHT.letters], ['i', YACHT.rooms]]) { if (!Number.isInteger(d[k]) || d[k] < 0 || d[k] >= max) return { err: 'Pick the colours again.' }; o[k] = d[k]; }
  const n = typeof d.n === 'string' ? d.n.normalize('NFC').replace(/\s+/g, ' ').trim() : ''; if (!n) return { err: 'Write a name for your yacht.' };
  if ([...n].length > YACHT.name) return { err: `The name can have ${YACHT.name} letters, no more.` };
  if (!/^[\p{L}\p{M}\p{N} &'.!-]+$/u.test(n) || !/[\p{L}\p{N}]/u.test(n)) return { err: 'Use only letters and numbers in the name.' };
  if (clean(n) !== n) return { err: 'That name cannot go on a yacht. Pick another one.' };
  o.n = n; return { d: o };
}

export function createYachts({ db, now = () => Date.now(), log = () => {}, ctx }) {
  const raw = db.raw;
  raw.exec('CREATE TABLE IF NOT EXISTS yachts(uid INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, d TEXT NOT NULL, t INTEGER NOT NULL)');
  const S = { one: raw.prepare('SELECT d FROM yachts WHERE uid=?'), put: raw.prepare('INSERT INTO yachts(uid,d,t) VALUES(?,?,?) ON CONFLICT(uid) DO UPDATE SET d=excluded.d'), del: raw.prepare('DELETE FROM yachts WHERE uid=?'),
    all: raw.prepare('SELECT y.uid, y.d, u.name FROM yachts y JOIN users u ON u.id=y.uid WHERE u.banned=0 AND u.frozen=0 AND u.ban_until<=? ORDER BY y.t') };
  const read = s => { try { return JSON.parse(s); } catch (e) { return null; } };
  const of = uid => { const r = S.one.get(uid); return r ? read(r.d) : null; };
  const trips = new Map(), berth = Array(YACHT.berths).fill(0);   // owner -> { m: 1 out and at sea, 2 coming home, t }; who lies at each place of the jetty
  const me = C => ctx.send(C, { t: 'ytme', d: of(C.user.id) });
  // the yachts everybody sees: those out on a trip first, then owners who are online. A yacht keeps her place while she has one
  let last = '';
  function list() {
    const all = S.all.all(now()).map(r => ({ uid: r.uid, u: r.name, d: read(r.d) })).filter(r => r.d), by = new Map(all.map(r => [r.uid, r])), t = now(), rank = id => (trips.has(id) ? 2 : ctx.online.has(id) ? 1 : 0);
    for (const id of [...trips.keys()]) if (!by.has(id)) trips.delete(id); for (let i = 0; i < berth.length; i++) if (!by.has(berth[i])) berth[i] = 0;
    for (const r of [...all].sort((a, b) => rank(b.uid) - rank(a.uid))) { if (berth.includes(r.uid)) continue; let i = berth.indexOf(0); if (i < 0) { i = berth.map((id, k) => [rank(id), k]).sort((a, b) => a[0] - b[0])[0][1]; if (rank(berth[i]) >= rank(r.uid)) continue; } berth[i] = r.uid; }
    return all.filter(r => berth.includes(r.uid) || trips.has(r.uid)).map(r => { const q = trips.get(r.uid); return { u: r.u, d: r.d, s: berth.indexOf(r.uid), m: q ? q.m : 0, el: q ? t - q.t : 0 }; });
  }
  const sig = L => JSON.stringify(L.map(({ el, ...q }) => q));
  function show() { const L = list(), s = sig(L); if (s === last) return; last = s; ctx.broadcast({ t: 'ytall', l: L }); }
  function handle(C, m) {
    const uid = C.user.id, err = s => ctx.err(C, 'yt', s), ok = s => ctx.ok(C, 'yt', s), d = of(uid);
    if (m.a === 'me') return me(C);
    if (m.a === 'buy') {
      if (d) return err('You have a yacht already.'); if (ctx.tier(C) < YACHT.tier) return err('Private yachts are for billionaires only. Come back when you are one.');
      if (m.n !== YACHT.price) return err('The price has changed. Look again.'); const r = cleanYacht(m.d, ctx.clean); if (r.err) return err(r.err);
      if (!ctx.spend(C, YACHT.price, 'yacht')) return err(`You need ${N(YACHT.price)} for the yacht.`);
      S.put.run(uid, JSON.stringify(r.d), now()); log('yacht buy', C.user.name, r.d.n); me(C); show(); ctx.broadcast({ t: 'ytnew', n: C.user.name, y: r.d.n }); return ok(`${r.d.n} is yours! She is waiting at the jetty.`);
    }
    if (!d) return err('You have no yacht yet.');
    if (m.a === 'paint') {
      const r = cleanYacht(m.d, ctx.clean); if (r.err) return err(r.err); if (['n', 'h', 'c', 'i'].every(k => r.d[k] === d[k])) return err('Nothing has changed.');
      if (!ctx.spend(C, YACHT.paint, 'yacht paint')) return err(`New colours cost ${N(YACHT.paint)}.`); S.put.run(uid, JSON.stringify(r.d), now()); log('yacht paint', C.user.name, r.d.n); me(C); show(); return ok('Your yacht is ready. Go and look!');
    }
    if (m.a === 'sell') { if (trips.has(uid) || ctx.aboard(uid)) return err('Leave the yacht first, then sell her.'); S.del.run(uid); ctx.close(uid); const n = Math.round(YACHT.price * YACHT.back); ctx.give(C, n, 'yacht sold'); log('yacht sold', C.user.name); me(C); show(); return ok(`Sold. ${N(n)} is yours.`); }
    if (m.a === 'close') { if (ctx.close(uid)) ok('The party is closed. The small boat takes everybody back to land.'); return; }
    const q = trips.get(uid), t = now();
    if (m.a === 'go') { if (!ctx.aboard(uid)) return err('Go on board first.'); if (q) return; trips.set(uid, { m: 1, t }); log('yacht out', C.user.name); return show(); }
    if (m.a === 'home') { if (!q || q.m !== 1 || t - q.t < YACHT.way) return; q.m = 2; q.t = t; return show(); }
  }
  // every 5 s: a yacht whose owner has left her, or who is back, lies at the jetty again
  function tick() { const t = now(); for (const [uid, q] of [...trips]) if (!ctx.aboard(uid) || (q.m === 2 && t - q.t >= YACHT.way)) trips.delete(uid); show(); }
  const hello = C => { me(C); show(); ctx.send(C, { t: 'ytall', l: list() }); };
  const worthOf = uid => (S.one.get(uid) ? YACHT.price * YACHT.back : 0);
  return { handle, hello, tick, worthOf, of, list };
}
