// The bag every player has, and the cash in it. Money is in two places: the bank (users.cash, what the game always had) and cash in hand
// (kept here). Cash comes out at an ATM or a POS, up to a limit that goes with your money title. It can be sprayed, given to somebody next
// to you, paid back in, or lost: a robber only ever gets what is in the hand. The bag also carries food and water for later.
// Everything is counted here, so a changed phone can make neither cash nor food.
// what each place sells to carry away (the same list as MENU in src/food.js), and the foods that can go in a bag (no open glasses of wine)
export const MENU = {
  mama: { water: 500, zobo: 1000, puffpuff: 1500, pie: 2000, jollof: 4500 },
  canteen: { water: 500, zobo: 1000, pie: 2000, jollof: 4500 },
  market: { corn: 600, ricestew: 1500, amala: 2400 },
  street: { puffpuff: 2500, stickmeat: 6000, suya: 12000 }, cold: { bottle: 1500, zobo: 3000, malt: 4000 },
  bar: { zobo: 2500, palmwine: 4000, beer: 6000, chapman: 7500, champagne: 175000 },
  minibar: { bottle: 3000, malt: 7200, chapman: 10800, stout: 12000 },
  lounge: { bottle: 1500, malt: 3000, zobo: 7500, palmwine: 9000, beer: 10000, chapman: 12500, peppersoup: 25000, redwine: 30000 },
  gbedu: { beer: 21000, chapman: 24000, palmwine: 30000, zobo: 36000, champglass: 108000 }, chops: { suya: 350000, gizzard: 400000, asun: 600000 },
  velvet: { beer: 20000, chapman: 24000, cocktail: 48000, champagne: 960000 }, pool: { coconut: 16000, beer: 20000, chapman: 24000, cocktail: 48000, sandwich: 48000 },
  cbn: { pie: 3600, beansdodo: 4200, friedrice: 6600, jolchick: 7200, pounded: 8400 },
  cellar: { palmwine: 200000, chapman: 280000, whitewine: 440000, redwine: 480000, suya: 560000, vintage: 12000000 },
  room: { sandwich: 480000, peppersoup: 600000, pounded: 680000, jolchick: 720000, champagne: 6800000 },
};
export const TAKE = ['water', 'bottle', 'zobo', 'malt', 'chapman', 'coconut', 'pie', 'puffpuff', 'corn', 'sandwich', 'stickmeat', 'suya', 'gizzard', 'asun', 'jollof', 'jolplate', 'jolchick', 'friedrice', 'ricebeans', 'ricestew', 'ricefish', 'beansdodo', 'spag', 'noodles', 'yamegg', 'akpu', 'eba', 'ebafish', 'pounded', 'efo', 'amala', 'peppersoup'];
export const BAG = {
  most: [5e5, 5e6, 5e7, 2e8, 5e8, 1e9],                       // cash in hand, by money title (rich.js TIERS)
  kinds: { pack: { price: 0, room: 20 }, hand: { price: 250000, room: 6 }, purse: { price: 1e6, room: 2 } }, colours: 4,
  food: { water: 500, pie: 2000, jollof: 4500 },
  fee: { atm: [0, 100, 100], pos: [.01, 100, 100000], club: [.02, 200, 200000] },   // part of it, least, most
  min: 1000, near: 5, gap: 2000, rob: .25, robMost: 2e7,
};
// cooked at home and packed in the bag (the dishes of the kitchen in src/game.js): one plate each time, and not more than this in a day
export const HOMEFOOD = ['jolplate', 'beansdodo', 'ebafish', 'ricefish', 'yamegg', 'noodles'], HOMEDAY = 20;
const KINDS = Object.keys(BAG.kinds), N = n => '₦' + n.toLocaleString('en-NG'), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const feeOf = (at, n) => { const f = BAG.fee[at]; return clamp(Math.round(n * f[0]), f[1], f[2]); };

export function createBag({ db, now = () => Date.now(), log = () => {}, ctx }) {
  const raw = db.raw; raw.exec('CREATE TABLE IF NOT EXISTS bag(uid INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, cash INTEGER NOT NULL DEFAULT 0, data TEXT NOT NULL)');
  const S = { get: raw.prepare('SELECT * FROM bag WHERE uid=?'), put: raw.prepare('INSERT INTO bag(uid,cash,data) VALUES(?,?,?) ON CONFLICT(uid) DO UPDATE SET cash=excluded.cash,data=excluded.data') };
  const D = new Map(), fresh = () => ({ k: 'pack', c: 0, on: 1, own: ['pack'], it: {}, day: 0, gave: 0, hm: 0 });
  const get = uid => { let d = D.get(uid); if (!d) { const r = S.get.get(uid); let x = {}; try { x = r ? JSON.parse(r.data) : {}; } catch (e) {} d = { ...fresh(), ...x, cash: r ? r.cash : 0 }; D.set(uid, d); } return d; };
  const put = (uid, d) => { const { cash, ...x } = d; S.put.run(uid, cash, JSON.stringify(x)); };
  const once = f => { raw.exec('BEGIN'); try { const r = f(); raw.exec('COMMIT'); return r; } catch (e) { raw.exec('ROLLBACK'); throw e; } };
  const most = C => BAG.most[clamp(ctx.tier(C) | 0, 0, BAG.most.length - 1)], count = d => Object.values(d.it).reduce((s, n) => s + n, 0), today = () => Math.floor(now() / 864e5);
  const newDay = d => { if (d.day !== today()) { d.day = today(); d.gave = 0; d.hm = 0; } };   // what you may still give away, and pack at home, starts again
  const seen = d => d.on ? ({ pack: 'p', hand: 'h', purse: 'm' })[d.k] + d.c : '';
  function look(C, d) { if (C.p && (C.p.bg || '') !== seen(d)) { C.p.bg = seen(d); C.p.lv++; C.p.ver++; } }
  function me(C) {
    const d = get(C.user.id); look(C, d); newDay(d);
    ctx.send(C, { t: 'bg', n: d.cash, most: most(C), k: d.k, c: d.c, on: d.on, own: d.own, it: d.it, room: BAG.kinds[d.k].room, kinds: BAG.kinds, food: BAG.food, fee: BAG.fee, left: Math.max(0, most(C) - d.gave) });
  }
  // food from a joint a player owns (server/src/biz.js): is there room, and in it goes
  const full = C => { const d = get(C.user.id); return count(d) >= BAG.kinds[d.k].room; };
  function add(C, k) { if (!TAKE.includes(k) || full(C)) return false; const d = get(C.user.id); d.it[k] = (d.it[k] || 0) + 1; put(C.user.id, d); ctx.send(C, { t: 'bggot2', k }); me(C); return true; }
  const amount = n => Number.isSafeInteger(n) && n >= BAG.min;
  function handle(C, m) {
    const uid = C.user.id, d = get(uid), err = s => { ctx.err(C, 'bg', s); me(C); }, save = () => put(uid, d);
    switch (m.a) {
      case 'me': return me(C);
      case 'out': {   // bank -> hand
        if (!Object.hasOwn(BAG.fee, m.at) || !amount(m.n)) return; const top = most(C), fee = feeOf(m.at, m.n);
        if (d.cash + m.n > top) return err(`You can carry ${N(top)} at most. The richer your title, the more you carry.`);
        if (m.at === 'pos' && ctx.pos) { const w = ctx.pos(m.id); if (w) return err(w); }
        if (C.cash < m.n + fee) return err(`You need ${N(m.n + fee)} in the bank, with the charge.`);
        if (!once(() => { if (!ctx.spend(C, m.n + fee, 'cash out ' + m.at)) return false; d.cash += m.n; save(); return true; })) return err('Not enough money in the bank.');
        if (m.at === 'pos' && ctx.posFee) ctx.posFee(C, m.id, fee);
        log('cash out', C.user.name, m.n, m.at); if (m.at === 'atm') ctx.near(C, { t: 'bgatm', i: C.p.id, s: 2 }); ctx.send(C, { t: 'bgout', n: m.n, fee, at: m.at }); return me(C);
      }
      case 'atm': if (C.p && C.p.has && !C.p.v) ctx.near(C, { t: 'bgatm', i: C.p.id, s: m.s === 1 ? 1 : 0 }); return;   // at the machine: card in, or done. The people near see the move, never how much
      case 'in': {   // hand -> bank, free
        const n = m.n === 'all' ? d.cash : m.n; if (!Number.isSafeInteger(n) || n < 1) return; if (n > d.cash) return err('You do not have that much cash in hand.');
        once(() => { d.cash -= n; save(); ctx.give(C, n, 'cash paid in'); }); ctx.send(C, { t: 'bgin', n }); return me(C);
      }
      case 'spray': {
        if (!amount(m.n)) return; const t = now(); if (t - (C.bgT || 0) < BAG.gap) return; if (!C.p || !C.p.has || C.p.v) return err('Come down from the motor first.'); if (m.n > d.cash) return err('You do not have that much cash in hand. Withdraw at an ATM or a POS.');
        C.bgT = t; newDay(d);
        const E = ctx.star ? ctx.star(C) : null, tip = E ? Math.min(m.n, Math.max(0, most(C) - d.gave)) : 0;   // sprayed on somebody who dances at Dance Street: it is theirs (inside the day's limit for giving)
        once(() => { d.cash -= m.n; d.gave += tip; save(); if (tip) ctx.give(E, tip, 'sprayed on you'); }); if (tip) { ctx.send(E, { t: 'dn', a: 'tip', n: tip, from: C.user.name }); log('tip', C.user.name, '->', E.user.name, tip); } save(); log('spray', C.user.name, m.n, C.p.in || 'outside'); ctx.near(C, { t: 'bgspray', i: C.p.id, n: m.n }); ctx.send(C, { t: 'bgsprayed', n: m.n }); return me(C);
      }
      case 'give': {   // to somebody next to you: hand to hand
        if (!amount(m.n)) return; const E = ctx.beside(C, m.i, BAG.near); if (!E) return err('Stand next to the person first.'); if (m.n > d.cash) return err('You do not have that much cash in hand.');
        newDay(d); const left = most(C) - d.gave; if (m.n > left) return err(`Today you can still give ${N(Math.max(0, left))} in cash. Send more with your bank app.`);
        const e = get(E.user.id); if (e.cash + m.n > most(E)) return err(`${E.user.name} cannot carry that much cash.`);
        once(() => { d.cash -= m.n; d.gave += m.n; e.cash += m.n; save(); put(E.user.id, e); }); log('cash given', C.user.name, '->', E.user.name, m.n);
        ctx.send(C, { t: 'bggave', n: m.n, to: E.user.name }); ctx.send(E, { t: 'bggot', n: m.n, from: C.user.name }); me(E); return me(C);
      }
      case 'lose': {   // the street's own robbers (the game plays them): the cash is gone
        if (!Number.isSafeInteger(m.n) || m.n < 1) return; const n = Math.min(m.n, d.cash); if (n) { d.cash -= n; save(); log('robbed', C.user.name, n); } return me(C);
      }
      case 'kind': {   // buy a bag, or carry one you have
        const K = Object.hasOwn(BAG.kinds, m.k) && BAG.kinds[m.k]; if (!K) return; const c = Number.isInteger(m.c) && m.c >= 0 && m.c < BAG.colours ? m.c : 0;
        if (count(d) > K.room) return err(`That bag holds ${K.room} things. Eat or drop some first.`);
        if (!d.own.includes(m.k)) { if (!ctx.spend(C, K.price, 'a bag')) return err(`That bag costs ${N(K.price)}.`); d.own.push(m.k); }
        d.k = m.k; d.c = c; d.on = 1; save(); return me(C);
      }
      case 'wear': d.on = m.on ? 1 : 0; save(); return me(C);
      case 'buy': {
        const M = Object.hasOwn(MENU, m.at || 'mama') && MENU[m.at || 'mama'], p = M && TAKE.includes(m.k) && Object.hasOwn(M, m.k) && M[m.k]; if (!p) return; if (full(C)) return err('Your bag is full. Eat something first, or carry a bigger bag.'); if (!ctx.spend(C, p, 'food for the bag')) return err('You do not have the money.');
        d.it[m.k] = (d.it[m.k] || 0) + 1; save(); ctx.send(C, { t: 'bggot2', k: m.k }); return me(C);
      }
      case 'home': {   // a plate from your own kitchen
        if (!HOMEFOOD.includes(m.k)) return; newDay(d);
        if (full(C)) return err('Your bag is full. Eat something first, or carry a bigger bag.'); if (d.hm >= HOMEDAY) return err(`You packed ${HOMEDAY} plates from home today. Come back tomorrow.`);
        d.hm++; d.it[m.k] = (d.it[m.k] || 0) + 1; save(); ctx.send(C, { t: 'bggot2', k: m.k, h: 1 }); return me(C);
      }
      case 'eat': case 'drop': if (!Object.hasOwn(d.it, m.k) || !(d.it[m.k] > 0)) return me(C); if (!--d.it[m.k]) delete d.it[m.k]; save(); if (m.a === 'eat') { ctx.send(C, { t: 'bgeat', k: m.k }); if (C.p && C.p.has && !C.p.v) ctx.near(C, { t: 'bgmunch', i: C.p.id, k: m.k }); } return me(C);
    }
  }
  // knocked out by another player: a part of the cash in hand goes over, as far as the other one can carry it
  function rob(A, B) {
    const a = get(A.user.id), b = get(B.user.id), n = Math.max(0, Math.min(BAG.robMost, Math.round(b.cash * BAG.rob / 50) * 50, most(A) - a.cash, b.cash)); if (!n) return 0;
    once(() => { b.cash -= n; a.cash += n; put(A.user.id, a); put(B.user.id, b); }); log('cash robbed', A.user.name, '<-', B.user.name, n); me(A); me(B); return n;
  }
  return { full, add, handle, hello: me, rob, cash: uid => get(uid).cash, of: get };
}
