// The seller of the gold (a made-up game thing): the most expensive and most forbidden business in the game.
// Bags only ever come from a player farmer's harvest (gold.js). A farmer leaves bags for sale at their hidden place and names the price; a
// seller has to go there to take them, and the farmer is paid at once, even when they are not playing. Clients then send orders: so many
// bags, to such a place, before such a time. The seller must stand by the client to hand over. The bags, the prices, the clock and the
// clients' trust are all kept here, so a changed phone can make neither bags nor money.
import { SITES } from './gold.js';
const M = 1e6;
export const DL = { join: 50 * M, bag: 12, prices: [10 * M, 15 * M, 20 * M, 25 * M], time: 20 * 60e3, fresh: 10 * 60e3, hand: 16, site: 20, offers: 3, slack: 10e3, sell: 'seller' };
// how the clients trust you: after so many bags delivered, how many they ask for and what they pay for one
export const TRUST = [{ at: 0, n: [1, 2], p: [30, 38] }, { at: 10, n: [2, 4], p: [36, 48] }, { at: 40, n: [4, 7], p: [45, 60] }, { at: 120, n: [6, 10], p: [58, 80] }, { at: 300, n: [9, 12], p: [85, 120] }];
// where clients wait (the game has the same list: src/seller.js SPOTS)
export const SPOTS = [[242, -13], [-671.4, -1316.6], [-4088, 1310], [314.6, -1364.3], [-1055.8, -1638.7], [-76, -1563], [1240, 665.9], [-71.8, -959.7], [-1545, -905.1], [-4312.1, -756], [-1925.3, 1126.2], [-4046.6, 936.1], [-1924.6, -532.8], [-29, 698.2], [945.9, 557.9], [797, 19]];
const N = n => '₦' + n.toLocaleString('en-NG');

export function createDeal({ db, gold, now = () => Date.now(), log = () => {}, rand = Math.random, ctx }) {
  const raw = db.raw; raw.exec('CREATE TABLE IF NOT EXISTS seller(uid INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, data TEXT NOT NULL); CREATE TABLE IF NOT EXISTS goldsale(uid INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, site INTEGER NOT NULL, n INTEGER NOT NULL, price INTEGER NOT NULL, at INTEGER NOT NULL)');
  const S = { get: raw.prepare('SELECT data FROM seller WHERE uid=?'), put: raw.prepare('INSERT INTO seller(uid,data) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET data=excluded.data'),
    sales: raw.prepare('SELECT g.*, u.name FROM goldsale g JOIN users u ON u.id=g.uid WHERE g.n>0 ORDER BY g.price, g.at LIMIT 60'), sale: raw.prepare('SELECT * FROM goldsale WHERE uid=?'), post: raw.prepare('INSERT INTO goldsale(uid,site,n,price,at) VALUES(?,?,?,?,?) ON CONFLICT(uid) DO UPDATE SET site=excluded.site,n=excluded.n,price=excluded.price,at=excluded.at'), left: raw.prepare('UPDATE goldsale SET n=n-? WHERE uid=? AND n>=?'), drop: raw.prepare('DELETE FROM goldsale WHERE uid=?') };
  const D = new Map(), fresh = () => ({ in: 0, bags: 0, sold: 0, made: 0, late: 0, of: [], next: 0, job: null });
  const get = uid => { let d = D.get(uid); if (!d) { try { const r = S.get.get(uid); d = r ? { ...fresh(), ...JSON.parse(r.data) } : fresh(); } catch (e) { d = fresh(); } D.set(uid, d); } return d; };
  const put = (uid, d) => S.put.run(uid, JSON.stringify(d));
  const once = f => { raw.exec('BEGIN'); try { const r = f(); raw.exec('COMMIT'); return r; } catch (e) { raw.exec('ROLLBACK'); throw e; } };   // all of it or none of it
  const by = (C, q, r) => !!(q && C.p && C.p.has && !C.p.in && Math.hypot(C.p.x - q[0], C.p.z - q[1]) <= r);
  const siteOf = C => SITES.findIndex(q => by(C, q, DL.site)), isSeller = uid => { const l = ctx.life(uid); return !!l && l.job === DL.sell; };
  const trust = d => { let i = 0; while (i < TRUST.length - 1 && d.sold >= TRUST[i + 1].at) i++; return i; };
  const int = (a, b) => a + Math.min(b - a, Math.floor(rand() * (b - a + 1)));
  function offers(d, t) {   // clients keep writing: up to three orders wait, an old one goes to somebody else
    if (!d.in || !SPOTS.length) return false; const n0 = d.of.length; d.of = d.of.filter(o => o.till > t); let ch = d.of.length !== n0; const T = TRUST[trust(d)];
    while (d.of.length < DL.offers) { const busy = new Set([...d.of.map(o => o.s), d.job ? d.job.s : -1]); let s = int(0, SPOTS.length - 1); for (let i = 0; i < SPOTS.length && busy.has(s); i++) s = (s + 1) % SPOTS.length; if (busy.has(s)) break; d.next = (d.next % 1e9) + 1; d.of.push({ id: d.next, s, n: int(...T.n), p: int(...T.p) * M, who: int(0, 999), till: t + DL.fresh + Math.round(rand() * DL.fresh) }); ch = true; }
    return ch;
  }
  function late(uid, d, t) { if (d.job && t > d.job.by + DL.slack) { d.job = null; d.late++; put(uid, d); const C = ctx.online.get(uid); if (C && C.user) ctx.send(C, { t: 'dlend', k: 'late' }); return true; } return false; }
  function me(C) {
    const uid = C.user.id, t = now(), d = get(uid); late(uid, d, t); if (isSeller(uid) && offers(d, t)) put(uid, d); const q = S.sale.get(uid), T = trust(d);
    ctx.send(C, { t: 'dl', in: d.in, bags: d.bags, cap: DL.bag, sold: d.sold, made: d.made, late: d.late, tr: T, nx: T < TRUST.length - 1 ? TRUST[T + 1].at : 0, join: DL.join, prices: DL.prices, of: d.of.map(o => ({ id: o.id, s: o.s, n: o.n, p: o.p, who: o.who, ms: o.till - t })), job: d.job && { s: d.job.s, n: d.job.n, p: d.job.p, who: d.job.who, ms: Math.max(0, d.job.by - t), all: DL.time },
      my: q && q.n > 0 ? { s: q.site, n: q.n, p: q.price } : null, fs: d.in && isSeller(uid) ? S.sales.all().filter(r => r.uid !== uid).slice(0, 12).map(r => ({ u: r.uid, w: r.name, s: r.site, n: r.n, p: r.price })) : [] });
  }
  const tell = uid => { const C = ctx.online.get(uid); if (C && C.user) me(C); };
  function handle(C, m) {
    const uid = C.user.id, t = now(), d = get(uid), err = s => { ctx.err(C, 'dl', s); me(C); }; late(uid, d, t);
    if (m.a === 'me') return me(C);
    // ---- the farmer's side
    if (m.a === 'post') {
      const s = siteOf(C); if (s < 0) return err('Stand by a hiding hole in the bush.'); if (!Number.isInteger(m.n) || m.n < 1 || !DL.prices.includes(m.p)) return; const q = S.sale.get(uid);
      if (q && q.n > 0) return err('Your bags are for sale already. Take them back first to change the price.');
      const ok = once(() => { if (!gold.take(uid, m.n)) return false; S.post.run(uid, s, m.n, m.p, t); return true; }); if (!ok) return err('You do not have that many bags.'); log('gold for sale', C.user.name, m.n, m.p);
      for (const [id, O] of ctx.online) if (id !== uid && O.user && get(id).in && isSeller(id)) { ctx.send(O, { t: 'dlnew', n: m.n, p: m.p }); me(O); }
      gold.hello(C); return me(C);
    }
    if (m.a === 'back') { const q = S.sale.get(uid); if (q) once(() => { S.drop.run(uid); if (q.n > 0) gold.add(uid, q.n); }); gold.hello(C); return me(C); }
    // ---- the seller's side
    if (!isSeller(uid)) return err('Only a seller can do this. Pick the hustle on your phone first.');
    if (m.a === 'join') { if (d.in) return me(C); if (!ctx.spend(C, DL.join, 'side bag')) return err(`The side bag and the client book cost ${N(DL.join)}.`); d.in = 1; offers(d, t); put(uid, d); log('new seller', C.user.name); return me(C); }
    if (!d.in) return err('Buy the side bag and the client book first.');
    switch (m.a) {
      case 'buy': {
        const q = S.sale.get(m.u | 0); if (!q || !(q.n > 0)) return err('Those bags are gone. Another seller was faster.'); if (q.uid === uid) return err('Those bags are your own.'); if (!Number.isInteger(m.n) || m.n < 1) return; if (m.p !== q.price) return err('The farmer changed the price. Look again.');
        if (!by(C, SITES[q.site], DL.site)) return err('Go to the hidden place first.'); if (q.n < m.n) return err(`Only ${q.n} left there.`); if (d.bags + m.n > DL.bag) return err(`Your side bag holds ${DL.bag} bags. Deliver some first.`);
        const sum = m.n * q.price; if (C.cash < sum) return err(`That is ${N(sum)}. You do not have it.`);
        if (S.left.run(m.n, q.uid, m.n).changes !== 1) return err('Those bags are gone. Another seller was faster.');
        if (!ctx.spend(C, sum, 'gold from a farmer')) { raw.prepare('UPDATE goldsale SET n=n+? WHERE uid=?').run(m.n, q.uid); return err('You do not have the money.'); }
        d.bags += m.n; put(uid, d); ctx.credit(q.uid, sum, 'gold sold', `🌿 A seller took ${m.n} bag${m.n > 1 ? 's' : ''} from your hidden place. ${N(sum)} is yours.`); log('gold bought', C.user.name, m.n, sum); ctx.send(C, { t: 'dlgot', n: m.n, sum, bags: d.bags }); tell(q.uid); return me(C);
      }
      case 'take': { if (d.job) return err('Finish the order you have first.'); const o = d.of.find(o => o.id === m.id && o.till > t); if (!o) return err('That client went to somebody else.'); d.of = d.of.filter(q => q !== o); d.job = { s: o.s, n: o.n, p: o.p, who: o.who, by: t + DL.time }; put(uid, d); return me(C); }
      case 'quit': if (d.job) { d.job = null; d.late++; put(uid, d); } return me(C);
      case 'give': {
        const j = d.job; if (!j) return err('No client is waiting for you.'); if (!by(C, SPOTS[j.s], DL.hand)) return err('Stand by your client.'); if (C.p.v) return err('Come down from the motor first.'); if (d.bags < j.n) return err(`Your client wants ${j.n} bags. You have ${d.bags}.`);
        const sum = j.n * j.p; d.bags -= j.n; d.sold += j.n; d.made += sum; d.job = null; put(uid, d); ctx.give(C, sum, 'gold delivered'); if (ctx.integ) ctx.integ(uid, 'drugs'); log('gold delivered', C.user.name, j.n, sum); ctx.send(C, { t: 'dlend', k: 'paid', n: j.n, sum }); return me(C);
      }
    }
  }
  function tick() { const t = now(); for (const [uid, C] of ctx.online) { const d = D.get(uid); if (C.user && d && d.job) { if (late(uid, d, t)) me(C); } } }
  return { handle, hello: me, tick, of: get };
}
