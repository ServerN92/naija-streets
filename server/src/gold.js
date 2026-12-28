// The secret farm: one rare, forbidden crop (a made-up game thing) that grows in hidden clearings in the bush.
// The server keeps the clock and the bags, so nobody can cheat. The farmer has to stay by the plants: they ask for water or for the
// insects to be sprayed at times nobody can guess, and each time there is a short while to do it. Too late, or gone too long, and
// everything is lost. One farmer at a time in a clearing. The bags are what a seller will buy later.
export const GW = { seed: 20e6, need: 15, day: 3, asks: 6, gap: [100e3, 175e3], win: 80e3, cut: 120e3, slack: 12e3, away: 120e3, watch: 70, hand: 16, apart: 45, min: 4, max: 10, cap: 200, back: 90e3 };
// the hidden clearings, x and z (the game has the same list: src/game.js SECRET_AT)
export const SITES = [[121, 694], [459, 694], [-1595, 356], [-2724, -1212], [-1917, 455], [-2178, -192]];
const KINDS = ['water', 'bugs'], dayKey = t => new Date(t + 36e5).toISOString().slice(0, 10), N = n => '₦' + n.toLocaleString('en-NG');

export function createGold({ db, now = () => Date.now(), log = () => {}, rand = Math.random, ctx }) {
  const raw = db.raw; raw.exec('CREATE TABLE IF NOT EXISTS gold(uid INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, data TEXT NOT NULL)');
  const S = { get: raw.prepare('SELECT data FROM gold WHERE uid=?'), put: raw.prepare('INSERT INTO gold(uid,data) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET data=excluded.data'), all: raw.prepare('SELECT uid,data FROM gold') };
  const D = new Map(), A = new Map();   // everybody read so far; the ones with a crop in the ground
  const fresh = () => ({ c: null, bags: 0, day: '', n: 0, done: 0, lost: 0 });
  const get = uid => { let d = D.get(uid); if (!d) { try { const r = S.get.get(uid); d = r ? { ...fresh(), ...JSON.parse(r.data) } : fresh(); } catch (e) { d = fresh(); } D.set(uid, d); } const k = dayKey(now()); if (d.day !== k) { d.day = k; d.n = 0; } return d; };
  const put = (uid, d) => { S.put.run(uid, JSON.stringify(d)); if (d.c && !d.c.dead) A.set(uid, d); else A.delete(uid); };
  // the server started again: nobody loses a crop for that
  for (const r of S.all.all()) { let d; try { d = { ...fresh(), ...JSON.parse(r.data) }; } catch (e) { continue; } if (!d.c || d.c.dead) continue; const c = d.c, t = now(); c.away = 0; if (c.ask) c.by = Math.max(c.by, t + GW.back); else c.at = Math.max(c.at, t + GW.back); D.set(r.uid, d); A.set(r.uid, d); }
  let last = now();
  const gap = () => Math.round(GW.gap[0] + rand() * (GW.gap[1] - GW.gap[0]));
  const plan = () => { const q = ['water']; while (q.length < GW.asks) q.push(KINDS[rand() < .55 ? 0 : 1]); if (q.filter(k => k === 'bugs').length < 2) { q[2] = 'bugs'; q[4] = 'bugs'; } return q; };
  const by = (C, c, r) => !!(C && C.p && C.p.has && !C.p.in && Math.hypot(C.p.x - c.x, C.p.z - c.z) <= r);
  const farmer = uid => { const l = ctx.life(uid); return ((l && l.jp && +l.jp.farmer) || 0); };
  // how far it has grown: 0 just planted, 1 ready to cut. (between two steps the phone draws the rest itself: g now, to when the next one can come)
  const steps = GW.asks + 1, grown = c => c.ask === 'cut' ? 1 : (c.k + (c.ask ? 1 : 0)) / steps;
  const view = (c, t) => c && { x: c.x, z: c.z, k: c.k, of: GW.asks, g: grown(c), g2: c.ask || c.dead ? grown(c) : (c.k + 1) / steps, ms: c.ask || c.dead ? 0 : Math.max(0, c.at - t), ask: c.dead ? '' : c.ask, left: c.ask && !c.dead ? Math.max(0, c.by - t) : 0, win: c.ask === 'cut' ? GW.cut : GW.win, away: Math.round(c.away), dead: c.dead || '', q: c.k ? c.q / c.k : 1 };
  const me = C => { const d = get(C.user.id), t = now(); ctx.send(C, { t: 'gw', c: view(d.c, t), bags: d.bags, left: GW.day - d.n, done: d.done, lost: d.lost, pts: farmer(C.user.id), need: GW.need, seed: GW.seed, max: GW.away, full: SITES.map((q, i) => [...A].some(([uid, o]) => uid !== C.user.id && Math.hypot(o.c.x - q[0], o.c.z - q[1]) < GW.apart) ? i : -1).filter(i => i >= 0) }); };   // full: the places where somebody else is growing now
  const tell = uid => { const C = ctx.online.get(uid); if (C && C.user) me(C); };
  const kill = (uid, d, why) => { d.c.dead = why; d.c.ask = ''; d.lost++; put(uid, d); log('secret farm lost', uid, why); tell(uid); };
  function step(uid, d, t) {   // time passes for one crop
    const c = d.c; if (!c || c.dead) return;
    if (!c.ask && t >= c.at) { c.ask = c.k >= GW.asks ? 'cut' : c.plan[c.k]; c.by = t + (c.ask === 'cut' ? GW.cut : GW.win); put(uid, d); tell(uid); }
    else if (c.ask && t > c.by + GW.slack) kill(uid, d, c.ask === 'water' ? 'dry' : c.ask === 'bugs' ? 'bugs' : 'late');
  }
  function tick() {   // every 5 s
    const t = now(), dt = Math.max(0, Math.min(15e3, t - last)); last = t;
    for (const [uid, d] of [...A]) {
      const c = d.c, C = ctx.online.get(uid); if (by(C, c, GW.watch)) { if (c.away) { c.away = 0; tell(uid); } } else { const a = c.away; c.away += dt; if (c.away >= GW.away) { kill(uid, d, 'away'); continue; } if (!a || Math.floor(a / 3e4) !== Math.floor(c.away / 3e4)) { put(uid, d); tell(uid); } }
      step(uid, d, t);
    }
    // whoever stands in a clearing sees what somebody else grows there
    for (const [id, C] of ctx.online) { if (!C.user || !C.p) continue; const L = []; for (const [uid, d] of A) if (uid !== id && by(C, d.c, 90)) { const o = ctx.online.get(uid), v = view(d.c, t); L.push({ n: o && o.user ? o.user.name : '', x: v.x, z: v.z, g: v.g, g2: v.g2, ms: v.ms, ask: v.ask }); }
      if (L.length || C.gwo) { C.gwo = L.length > 0; ctx.send(C, { t: 'gwo', l: L }); } }
  }
  function handle(C, m) {
    const uid = C.user.id, t = now(), d = get(uid), err = s => { ctx.err(C, 'gw', s); me(C); };
    if (d.c) step(uid, d, t); const c = d.c;
    switch (m.a) {
      case 'me': return me(C);
      case 'start': {
        if (c) return err(c.dead ? 'Dig out the dead plants first.' : 'You have one secret farm already.');
        if (![m.x, m.z].every(v => Number.isFinite(v) && Math.abs(v) < 20000)) return; const at = { x: Math.round(m.x), z: Math.round(m.z) };
        if (!by(C, at, GW.hand)) return err('Stand by the empty beds.');
        if (farmer(uid) < GW.need) return err('This work is only for farmers who know the land. Harvest and sell more on your own farm first.');
        if (d.n >= GW.day) return err('No more of these seeds today. Come back tomorrow.'); if (d.bags + GW.max > GW.cap) return err('Your hiding hole is full. Sell some bags first.');
        for (const q of A.values()) if (Math.hypot(q.c.x - at.x, q.c.z - at.z) < GW.apart) return err('Another farmer is growing here. Find another hidden place.');
        if (!ctx.spend(C, GW.seed, 'secret seeds')) return err(`The seeds cost ${N(GW.seed)}.`);
        d.n++; d.c = { ...at, k: 0, plan: plan(), ask: '', at: t + gap(), by: 0, q: 0, away: 0, dead: '' }; put(uid, d); log('secret farm', C.user.name, at.x, at.z); return me(C);
      }
      case 'care': {
        if (!c || c.dead || !KINDS.includes(m.k)) return me(C); if (!by(C, c, GW.hand)) return err('Come back to your plants.'); if (c.ask !== m.k) return me(C);
        const late = Math.max(0, 1 - Math.max(0, c.by - t) / GW.win); c.q += late < .35 ? 1 : 1 - .75 * (late - .35) / .65;   // quick hands make a better harvest
        c.k++; c.ask = ''; c.at = t + gap(); put(uid, d); return me(C);
      }
      case 'cut': {
        if (!c || c.dead || c.ask !== 'cut') return me(C); if (!by(C, c, GW.hand)) return err('Come back to your plants.');
        const n = GW.min + Math.round((GW.max - GW.min) * Math.max(0, Math.min(1, c.q / GW.asks))); d.bags += n; d.done++; d.c = null; put(uid, d); log('secret harvest', C.user.name, n); ctx.send(C, { t: 'gwcut', n, bags: d.bags }); return me(C);
      }
      case 'dig': if (c) { if (!c.dead) d.lost++; d.c = null; put(uid, d); } return me(C);   // clear the dead plants, or give up
    }
  }
  return { handle, hello: me, tick, bags: uid => get(uid).bags, take: (uid, n) => { const d = get(uid); if (!Number.isInteger(n) || n < 1 || d.bags < n) return false; d.bags -= n; put(uid, d); return true; }, add: (uid, n) => { const d = get(uid); d.bags += n; put(uid, d); }, crop: uid => get(uid).c };
}
