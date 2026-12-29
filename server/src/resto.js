// Selling food in your own restaurant (Eko Food Plaza). The server runs the customers, the orders and the money, so nobody
// can fake a sale: the owner buys the food for a pot (30% of what it sells for), cooks it, opens the door, and people come
// while the owner is inside. Each one takes a seat, asks for a dish that is ready, waits, eats and pays; quick service brings
// tips and stars, stars bring more people. At most 200 customers a day (Lagos day): about 3% of the restaurant's price.
// What you put in the room counts (read from the saved room): a cooker, tables with chairs, a drinks fridge, a pay counter.
import { gameHour } from './clock.js';
export const RS = {
  price: 500e6, day: 200, pot: 10, cap: 20, cost: .3, cook: 12e3, tray: 3, walk: 8e3, wait: 110e3, eat: 14e3, gap: 14e3, gapMin: 6e3, gapMax: 40e3, gone: 20e3, most: 12,
  drink: 20000, drinkP: .6, tips: [[.7, .15, 2], [.4, .05, 1], [0, 0, 0]], miss: 4,   // [how much of the waiting time was left, tip, stars points]
  lv: [['Cheap', .75, 1.3], ['Normal', 1, 1], ['High', 1.35, .65]],                   // [name, price, how many come]
  dishes: { jollof: 120000, ofada: 130000, eba: 110000, yam: 90000, beans: 80000, noodles: 70000 },
};
const COOK = ['cooker', 'ind_cooker', 'charcoal_grill'], SEATS = { cafe_set: 4, booth_set: 6, dining_4: 4, dining_6: 6, kitchen_island: 4 };
const TOOLS = new Set([...COOK, ...Object.keys(SEATS), 'drinks_fridge', 'shop_counter', 'prep_table']);
const dayKey = t => new Date(t + 36e5).toISOString().slice(0, 10), N = n => '₦' + Math.round(n).toLocaleString('en-NG'), own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
const round = n => Math.round(n / 1000) * 1000;

export function createResto({ db, now = () => Date.now(), rand = Math.random, log = () => {}, ctx }) {
  const raw = db.raw; raw.exec('CREATE TABLE IF NOT EXISTS resto(uid INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, data TEXT NOT NULL)');
  const Q = { get: raw.prepare('SELECT data FROM resto WHERE uid=?'), put: raw.prepare('INSERT INTO resto(uid,data) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET data=excluded.data') };
  const fresh = () => ({ st: {}, pot: '', lv: 1, rep: 50, day: '', n: 0, m: 0, tn: 0, tm: 0 });
  // kept with the connection while they play
  function get(C) { let d = C.rsd; if (!d) { try { const r = Q.get.get(C.user.id); d = { ...fresh(), ...(r ? JSON.parse(r.data) : {}) }; } catch (e) { d = fresh(); } C.rsd = d; } const k = dayKey(now()); if (d.day !== k) { d.day = k; d.n = 0; d.m = 0; } return d; }
  const put = C => Q.put.run(C.user.id, JSON.stringify(C.rsd));
  const owner = C => { const l = ctx.life(C.user.id); return !!(l && l.resto) && ctx.paid(C) >= RS.price; };
  // what stands in the room
  function room(C) {
    const l = ctx.life(C.user.id), L = l && l.deco && Array.isArray(l.deco.resto) ? l.deco.resto : [], has = new Set(); let seats = 0;
    for (const r of L) { if (!Array.isArray(r)) continue; has.add(r[0]); if (own(SEATS, r[0])) seats += SEATS[r[0]]; }
    return { cook: COOK.some(k => has.has(k)), seats, fridge: has.has('drinks_fridge'), counter: has.has('shop_counter'), nice: Math.min(10, [...has].filter(k => !TOOLS.has(k)).length) };
  }
  const priceOf = (d, k) => round(RS.dishes[k] * RS.lv[d.lv][1]), costOf = k => round(RS.dishes[k] * RS.cost * RS.pot);
  const held = (S, k) => { let n = 0; if (S) for (const g of S.g.values()) if (g.k === k && g.st !== 'eat') n++; return n; };
  const left = (d, S) => Object.keys(RS.dishes).filter(k => (d.st[k] | 0) - held(S, k) > 0);
  const view = (g, t) => ({ i: g.i, k: g.k, s: g.s, st: g.st, ms: Math.max(0, g.by - t), of: RS.wait });
  function me(C) {
    const d = get(C), S = C.rs, t = now(), r = room(C);
    ctx.send(C, { t: 'rs', own: owner(C) ? 1 : 0, on: S ? 1 : 0, g: S ? [...S.g.values()].map(g => view(g, t)) : [], st: d.st, pot: d.pot, lv: d.lv, lvs: RS.lv.map(l => l[0]), rep: d.rep, n: d.n, m: d.m, tn: d.tn, tm: d.tm, max: RS.day, cap: RS.cap, plates: RS.pot, tray: RS.tray,
      need: { cook: r.cook ? 1 : 0, seats: r.seats, fridge: r.fridge ? 1 : 0, counter: r.counter ? 1 : 0 }, menu: Object.keys(RS.dishes).map(k => [k, priceOf(d, k), costOf(k)]) });
  }
  function pay(C, d, S, g) {
    S.g.delete(g.i); const p = priceOf(d, g.k), [, tip, pts] = RS.tips.find(q => g.fast >= q[0]), dr = room(C).fridge && rand() < RS.drinkP ? RS.drink : 0, tp = round(p * tip), n = p + dr + tp;
    d.n++; d.m += n; d.tn++; d.tm += n; d.rep = Math.min(100, d.rep + pts); put(C); ctx.give(C, n, 'restaurant'); if (ctx.did) ctx.did(C, n); ctx.send(C, { t: 'rspay', i: g.i, n, tip: tp, drink: dr });
  }
  function close(C, why) {   // whoever is eating pays; the others go home, no harm to your name
    const S = C.rs; if (!S) return; const d = get(C); for (const g of [...S.g.values()]) if (g.st === 'eat') pay(C, d, S, g); C.rs = null; put(C); ctx.send(C, { t: 'rsoff', why: why || '' }); me(C);
  }
  // how long until the next customer
  function gap(C, d) {
    const h = gameHour(now()), r = room(C), tod = h < 6 || h >= 23 ? .6 : (h >= 7 && h < 10) || (h >= 12 && h < 15) || (h >= 18 && h < 22) ? 1.25 : 1;
    const a = RS.lv[d.lv][2] * (.6 + d.rep / 125) * tod * (1 + (r.counter ? .15 : 0) + r.nice * .025); return Math.min(RS.gapMax, Math.max(RS.gapMin, RS.gap / a * (.7 + rand() * .6)));
  }
  function tick() {   // every second
    const t = now();
    for (const C of ctx.online.values()) {
      const S = C.rs; if (!S || !C.user) continue; const d = get(C); let ch = false;
      if (C.p && !/^Your restaurant/.test(C.p.in || '')) { if (!S.out) S.out = t; else if (t - S.out > RS.gone) { close(C, 'You left, so the restaurant closed.'); continue; } } else S.out = 0;
      for (const g of [...S.g.values()]) if (t >= g.by) { ch = true; if (g.st === 'eat') pay(C, d, S, g); else { S.g.delete(g.i); d.rep = Math.max(0, d.rep - RS.miss); put(C); ctx.send(C, { t: 'rsgo', i: g.i }); } }
      if (d.n + S.g.size < RS.day && t >= S.next) {
        const free = S.seat.map((_, i) => i).filter(i => ![...S.g.values()].some(g => g.s === i) && !(S.seat[i] > t)), K = left(d, S); S.next = t + gap(C, d);
        if (free.length && K.length) { const i = ++S.id, s = free[Math.floor(rand() * free.length)]; S.g.set(i, { i, k: K[Math.floor(rand() * K.length)], s, st: 'wait', t, by: t + RS.walk + RS.wait, fast: 0 }); ch = true; }
      }
      if (S.full !== (d.n >= RS.day)) { S.full = d.n >= RS.day; ch = true; }
      if (ch) me(C);
    }
  }
  function handle(C, m) {
    const err = s => { ctx.err(C, 'rs', s); me(C); }, d = get(C), S = C.rs, t = now();
    if (m.a === 'me') return me(C); if (!owner(C)) return err('This restaurant is not yours yet.');
    switch (m.a) {
      case 'open': {
        if (S) return me(C); const r = room(C), n = Math.min(Number.isInteger(m.n) ? m.n : 0, r.seats, RS.most);
        if (!r.cook) return err('You need a cooker first. Order one from Naija Home.'); if (n < 1) return err('You need a table with chairs first. Order one from Naija Home.');
        if (d.n >= RS.day) return err(`${RS.day} customers have eaten today. Open again tomorrow.`); if (!left(d, null).length) return err('No food is ready. Cook a pot first.');
        C.rs = { g: new Map(), seat: Array(n).fill(0), id: 0, next: t + 2000, out: 0, full: false }; log('restaurant open', C.user.name, n); return me(C);
      }
      case 'close': return S ? close(C) : me(C);
      case 'price': if (Number.isInteger(m.lv) && RS.lv[m.lv]) { d.lv = m.lv; put(C); } return me(C);
      case 'cook': {   // the food is paid when the pot goes on; a pot left alone can be cooked again for nothing
        if (!own(RS.dishes, m.k)) return; if (!room(C).cook) return err('You need a cooker first. Order one from Naija Home.');
        if (d.pot !== m.k) { if (d.pot) return err('Finish the pot on the fire first.'); if ((d.st[m.k] | 0) + RS.pot > RS.cap) return err('Plenty of that is ready. Sell some first.'); if (!ctx.spend(C, costOf(m.k), 'restaurant food')) return err(`The food for this pot costs ${N(costOf(m.k))}.`); d.pot = m.k; put(C); }
        C.rsCook = t; ctx.send(C, { t: 'rscook', k: m.k }); return me(C);
      }
      case 'done': if (!d.pot || !C.rsCook || t - C.rsCook < RS.cook) return me(C); d.st[d.pot] = Math.min(RS.cap, (d.st[d.pot] | 0) + RS.pot); d.pot = ''; C.rsCook = 0; put(C); return me(C);
      case 'take': {   // the oldest orders first, up to a tray full
        if (!S) return me(C); const G = [...S.g.values()], on = G.filter(g => g.st === 'tray').length; for (const g of G.filter(g => g.st === 'wait' && t >= g.t + 1000).sort((a, b) => a.t - b.t).slice(0, Math.max(0, RS.tray - on))) g.st = 'tray'; return me(C);
      }
      case 'serve': {
        const g = S && S.g.get(m.i); if (!g || g.st !== 'tray' || t < g.t + 3000) return me(C);
        g.fast = Math.max(0, Math.min(1, (g.by - t) / RS.wait)); g.st = 'eat'; g.by = t + RS.eat; d.st[g.k] = Math.max(0, (d.st[g.k] | 0) - 1); S.seat[g.s] = t + RS.eat + 6000; put(C); return me(C);
      }
    }
  }
  return { handle, tick, me, hello: C => { C.rs = null; C.rsd = null; } };
}
