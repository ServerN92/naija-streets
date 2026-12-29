// Selling food in your own restaurant (Eko Food Plaza). The server runs the customers, the orders and the money, so nobody
// can fake a sale: the owner buys the food for a pot (30% of what it sells for), cooks it, opens the door, and people come
// while the owner is inside. Each one takes a seat, asks for a dish that is ready, waits, eats and pays; quick service brings
// tips and stars, stars bring more people. At most 200 customers a day (Lagos day): about 3% of the restaurant's price.
// Workers: a cook and a waiter are paid once to start, then each takes a share of the plates. With both of them the restaurant
// also sells while you are away (slower, no tips, at most RS.awayFor after you left); that money waits in the till.
// Friends (and anybody, while a party is open there) may come in while the owner is inside (server/src/visit.js), take a chair and
// order. They pay when the plate is on the table, straight to the owner: nothing is held, so nothing gets lost when somebody goes.
// What you put in the room counts (read from the saved room): a cooker, tables with chairs, a drinks fridge, a pay counter.
import { gameHour } from './clock.js';
export const RS = {
  price: 500e6, day: 200, pot: 10, cap: 20, cost: .3, cook: 12e3, tray: 3, walk: 8e3, wait: 110e3, eat: 14e3, gap: 14e3, gapMin: 6e3, gapMax: 40e3, gone: 20e3, most: 12, fwait: 240e3,
  drink: 20000, drinkP: .6, tips: [[.7, .15, 2], [.4, .05, 1], [0, 0, 0]], miss: 4,   // [how much of the waiting time was left, tip, stars points]
  hire: { ck: 5e6, wt: 3e6 }, share: { ck: .1, wt: .05 }, ckTime: 20e3, ckKeep: 12, wtSee: 4e3, wtGo: 10e3, wtStep: 6e3, wtBack: 4e3,   // the workers: price, share, how fast
  agap: 150e3, awayFor: 6 * 36e5,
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
  const fresh = () => ({ st: {}, pot: '', lv: 1, rep: 50, day: '', n: 0, m: 0, tn: 0, tm: 0, ck: 0, wt: 0, aw: 1, till: 0, left: 0, nx: 0, in: 0 });
  // kept with the connection while they play
  function load(C) { let d = C.rsd; if (!d) { try { const r = Q.get.get(C.user.id); d = { ...fresh(), ...(r ? JSON.parse(r.data) : {}) }; } catch (e) { d = fresh(); } C.rsd = d; if (d.in) { begin(C, d, d.in); d.in = 0; put(C); } } return d; }
  const roll = (d, t) => { const k = dayKey(t); if (d.day !== k) { d.day = k; d.n = 0; d.m = 0; } };
  function get(C) { const d = load(C); if (d.nx) settle(C, d); roll(d, now()); return d; }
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
  const view = (g, t) => ({ i: g.i, k: g.k, s: g.s, st: g.st, ms: Math.max(0, g.by - t), of: g.of || RS.wait, ...(g.u ? { f: g.n } : {}), ...(g.w ? { w: 1, at: Math.max(0, g.at - t) } : {}) });
  function me(C) {
    const d = get(C), S = C.rs, t = now(), r = room(C);
    ctx.send(C, { t: 'rs', own: owner(C) ? 1 : 0, on: S ? 1 : 0, g: S ? [...S.g.values()].map(g => view(g, t)) : [], st: d.st, pot: d.pot, lv: d.lv, lvs: RS.lv.map(l => l[0]), rep: d.rep, n: d.n, m: d.m, tn: d.tn, tm: d.tm, max: RS.day, cap: RS.cap, plates: RS.pot, tray: RS.tray, ck: d.ck, wt: d.wt, aw: d.aw, till: d.till, potms: d.ck && d.pot ? Math.max(0, (C.rsPot || t + RS.ckTime) - t) : 0, hire: RS.hire, share: RS.share, hours: RS.awayFor / 36e5,
      need: { cook: r.cook ? 1 : 0, seats: r.seats, fridge: r.fridge ? 1 : 0, counter: r.counter ? 1 : 0 }, menu: Object.keys(RS.dishes).map(k => [k, priceOf(d, k), costOf(k)]), sat: sat(S), z: S ? S.z : 0 });
    for (const D of guests(C)) show(D, C);
  }
  // ------------------------------------------------ the guests: other players in the room
  const mine = C => `resto@${C.user.name}`, sat = S => (S ? [...S.fs].map(([, q]) => [q.n, q.s]) : []);
  const guest = (C, D) => D !== C && !!D.user && !!D.p && D.p.in === mine(C) && ctx.mayBeIn(D.p.in, D.user.id) === 'resto';
  const guests = C => { const L = [], r = mine(C); for (const D of ctx.online.values()) if (D.p && D.p.in === r && guest(C, D)) L.push(D); return L; };
  const tell = (C, o) => { for (const D of guests(C)) ctx.send(D, o); };
  // what a guest may know: the food, the people and the prices, not the owner's money
  function show(D, C) {
    const d = get(C), S = C.rs, t = now(); ctx.send(D, { t: 'rs', host: C.user.name, on: S ? 1 : 0, g: S ? [...S.g.values()].map(g => view(g, t)) : [], st: d.st, pot: d.pot, rep: d.rep, ck: d.ck, wt: d.wt, menu: Object.keys(RS.dishes).map(k => [k, priceOf(d, k)]), sat: sat(S), z: S ? S.z : 0 });
  }
  function unsit(S, uid) { let ch = S.fs.delete(uid); for (const g of [...S.g.values()]) if (g.u === uid) { S.g.delete(g.i); ch = true; } return ch; }   // (a plate that was served is paid already)
  function visitor(D, m) {
    const u = ctx.user(m.u.trim().slice(0, 32)), C = u && ctx.online.get(u.id); if (!C || !C.user || !guest(C, D)) return; const S = C.rs, d = get(C), t = now(), uid = D.user.id, no = s => { ctx.err(D, 'rs', s); show(D, C); };
    if (m.a === 'in') return show(D, C);
    if (m.a === 'up') { if (S && unsit(S, uid)) me(C); return; }
    if (!S) return no(`The restaurant is closed now. Ask ${C.user.name} to open it.`);
    if (m.a === 'sit') {
      if (!Number.isInteger(m.s) || m.s < 0 || m.s >= room(C).seats) return; for (const [k, q] of S.fs) if (k !== uid && q.s === m.s) return no('That chair is taken.'); for (const g of S.g.values()) if (g.s === m.s && g.u !== uid) return no('That chair is taken.');
      unsit(S, uid); S.fs.set(uid, { s: m.s, n: D.user.name }); ctx.send(D, { t: 'rssit', s: m.s }); return me(C);
    }
    if (m.a === 'order') {
      const q = S.fs.get(uid); if (!q) return no('Sit down first.'); if (!own(RS.dishes, m.k)) return; if ([...S.g.values()].some(g => g.u === uid)) return no('You have ordered already.');
      const p = priceOf(d, m.k); if (!left(d, S).includes(m.k)) return no('That food is finished. Pick another one.'); if (m.p !== p) return no('The price has changed. Look at the menu again.'); if (D.cash < p) return no(`That costs ${N(p)}.`);
      const i = ++S.id; S.g.set(i, { i, k: m.k, s: q.s, st: 'wait', t: t - RS.walk, by: t + RS.fwait, of: RS.fwait, fast: 0, u: uid, n: D.user.name, p }); ctx.send(C, { t: 'rsnew', n: D.user.name, k: m.k }); return me(C);
    }
  }
  // the plate is on the table: the guest pays, the owner gets it at once
  function charge(C, d, S, g) {
    const D = ctx.online.get(g.u); if (!D || !guest(C, D) || !ctx.spend(D, g.p, 'restaurant meal')) { S.g.delete(g.i); if (D) ctx.err(D, 'rs', 'Your money is not enough for this food.'); ctx.err(C, 'rs', `${g.n} could not pay, so the plate went back.`); return false; }
    const n = g.p - cut(d, g.p, g.w); d.m += n; d.tn++; d.tm += n; ctx.give(C, n, 'restaurant'); if (ctx.did) ctx.did(C, n); ctx.send(C, { t: 'rspay', i: g.i, n, tip: 0, drink: 0, f: g.n }); ctx.send(D, { t: 'rsbill', i: g.i, k: g.k, n: g.p, host: C.user.name }); return true;
  }
  const first = (a, b) => (b.u ? 1 : 0) - (a.u ? 1 : 0) || a.t - b.t;   // a friend who is waiting is served before the customers
  const crowd = S => { let n = 0; for (const g of S.g.values()) if (!g.u) n++; return n; };   // the customers who count for the day
  const cut = (d, p, wt) => round(p * ((d.ck ? RS.share.ck : 0) + (wt ? RS.share.wt : 0)));   // what the workers take of a plate
  const book = (d, n) => { d.n++; d.m += n; d.tn++; d.tm += n; };
  function pay(C, d, S, g) {
    S.g.delete(g.i); const p = priceOf(d, g.k), [, tip, pts] = g.w ? RS.tips[1] : RS.tips.find(q => g.fast >= q[0]), dr = room(C).fridge && rand() < RS.drinkP ? RS.drink : 0, tp = round(p * tip), n = p + dr + tp - cut(d, p, g.w);
    book(d, n); d.rep = Math.min(100, d.rep + pts); put(C); ctx.give(C, n, 'restaurant'); if (ctx.did) ctx.did(C, n); ctx.send(C, { t: 'rspay', i: g.i, n, tip: tp, drink: dr }); tell(C, { t: 'rspay', i: g.i, host: C.user.name });
  }

  // ------------------------------------------------ the workers
  const inside = C => !!C.p && (C.p.in === mine(C) || /^Your restaurant/.test(C.p.in || ''));   // (the second name is from pages opened before friends could visit)
  const canAway = (C, d) => { if (!d.ck || !d.wt || !d.aw || !owner(C)) return false; const r = room(C); return r.cook && r.seats > 0; };
  function begin(C, d, t) { d.left = t; d.nx = canAway(C, d) ? t + awayGap(C, d, t) : 0; }   // you walked out: they carry on
  // what they sold since you left, worked out when it is asked for (so it goes on when you are offline too)
  function settle(C, d) {
    const end = Math.min(now(), d.left + RS.awayFor); if (d.nx > end) { if (now() > end) { d.nx = 0; put(C); } return; } if (!owner(C)) { d.nx = 0; return; }
    const r = room(C), K = Object.keys(RS.dishes);
    while (d.nx && d.nx <= end) { roll(d, d.nx); if (d.n < RS.day) { const k = K[Math.floor(rand() * K.length)], p = priceOf(d, k), n = p - round(RS.dishes[k] * RS.cost) - cut(d, p, 1) + (r.fridge && rand() < RS.drinkP ? RS.drink : 0); book(d, n); d.till += n; } d.nx += awayGap(C, d, d.nx); }
    if (now() > end) d.nx = 0; put(C);
  }
  function chef(C, d, S, t) {   // the cook: finishes the pot on the fire, and starts another when little is left
    if (!d.ck) return false; if (d.pot) { if (!C.rsPot) C.rsPot = t + RS.ckTime; if (t < C.rsPot) return false; d.st[d.pot] = Math.min(RS.cap, (d.st[d.pot] | 0) + RS.pot); d.pot = ''; C.rsPot = 0; put(C); return true; }
    if (!S || d.n + crowd(S) >= RS.day && ![...S.fs].length || Object.keys(RS.dishes).reduce((n, k) => n + Math.max(0, (d.st[k] | 0) - held(S, k)), 0) >= RS.ckKeep) return false;
    const k = Object.keys(RS.dishes).filter(k => (d.st[k] | 0) + RS.pot <= RS.cap).sort((a, b) => (d.st[a] | 0) - (d.st[b] | 0))[0]; if (!k) return false;
    if (!ctx.spend(C, costOf(k), 'restaurant food')) { if (!(C.rsPoor > t)) { C.rsPoor = t + 30e3; ctx.err(C, 'rs', `Your cook needs ${N(costOf(k))} to buy food.`); } return false; }
    d.pot = k; C.rsPot = t + RS.ckTime; put(C); return true;
  }
  function waiter(C, d, S, t) {   // the waiter: up to three plates a trip, one table after the other
    if (!d.wt) return false; let ch = false; const G = [...S.g.values()], mine = G.filter(g => g.w && g.st === 'tray');
    for (const g of mine) if (t >= g.at) { plate(C, d, S, g, t); S.wfree = t + RS.wtBack; ch = true; }
    if (!mine.length && t >= (S.wfree || 0)) { const L = G.filter(g => g.st === 'wait' && t >= g.t + RS.walk + RS.wtSee).sort(first).slice(0, RS.tray); L.forEach((g, i) => { g.st = 'tray'; g.w = 1; g.at = t + RS.wtGo + i * RS.wtStep; g.by = Math.max(g.by, g.at + 2000); ch = true; }); }
    return ch;
  }
  function plate(C, d, S, g, t) { if (g.u && !charge(C, d, S, g)) return; g.fast = Math.max(0, Math.min(1, (g.by - t) / (g.of || RS.wait))); g.st = 'eat'; g.by = t + RS.eat; d.st[g.k] = Math.max(0, (d.st[g.k] | 0) - 1); if (g.s < S.seat.length) S.seat[g.s] = t + RS.eat + 6000; if (g.u) d.rep = Math.min(100, d.rep + RS.tips.find(q => g.fast >= q[0])[2]); put(C); }
  function close(C, why) {   // whoever is eating pays; the others go home, no harm to your name
    const S = C.rs; if (!S) return; const d = get(C); for (const g of [...S.g.values()]) if (g.st === 'eat' && !g.u) pay(C, d, S, g); C.rs = null; tell(C, { t: 'rsoff', host: C.user.name, why: 'The restaurant has closed.' }); if (!inside(C)) { C.rsIn = false; d.in = 0; begin(C, d, now()); if (d.nx) why = 'Your workers carry on. The money waits in the till.'; } put(C); ctx.send(C, { t: 'rsoff', why: why || '' }); me(C);
  }
  // how long until the next customer
  function pace(C, d, t) {
    const h = gameHour(t), r = room(C), tod = h < 6 || h >= 23 ? .6 : (h >= 7 && h < 10) || (h >= 12 && h < 15) || (h >= 18 && h < 22) ? 1.25 : 1;
    return RS.lv[d.lv][2] * (.6 + d.rep / 125) * tod * (1 + (r.counter ? .15 : 0) + r.nice * .025) / (.7 + rand() * .6);
  }
  const gap = (C, d) => Math.min(RS.gapMax, Math.max(RS.gapMin, RS.gap / pace(C, d, now()))), awayGap = (C, d, t) => Math.max(RS.agap / 3, RS.agap / pace(C, d, t));
  function tick() {   // every second
    const t = now();
    for (const C of ctx.online.values()) {
      if (!C.user) continue; const S = C.rs, here = inside(C); if (!here && !S && !C.rsIn) continue; const d = get(C); let ch = false;
      if (here) { if (!C.rsIn) { C.rsIn = true; if (d.nx) { d.nx = 0; put(C); } } if (d.ck && d.wt && t - d.in > 30e3) { d.in = t; put(C); } if (chef(C, d, S, t)) ch = true; if (!S) { if (ch) me(C); continue; } }
      else if (!S) { C.rsIn = false; d.in = 0; begin(C, d, t); put(C); if (d.nx) ctx.send(C, { t: 'rsoff', why: 'Your workers carry on. The money waits in the till.' }); continue; }
      if (C.p && !here) { if (!S.out) S.out = t; else if (t - S.out > RS.gone) { close(C, 'You left, so the restaurant closed.'); continue; } } else S.out = 0;
      for (const uid of [...S.fs.keys()]) { const D = ctx.online.get(uid); if (!D || !guest(C, D)) { unsit(S, uid); ch = true; } }   // a guest who went out
      for (const g of [...S.g.values()]) if (t >= g.by) { ch = true; if (g.u) { S.g.delete(g.i); if (g.st !== 'eat') ctx.err(ctx.online.get(g.u), 'rs', 'Nobody brought your food, so you did not pay. Order again.'); } else if (g.st === 'eat') pay(C, d, S, g); else { S.g.delete(g.i); d.rep = Math.max(0, d.rep - RS.miss); put(C); ctx.send(C, { t: 'rsgo', i: g.i }); tell(C, { t: 'rsgo', i: g.i, host: C.user.name }); } }
      if (waiter(C, d, S, t)) ch = true;
      if (d.n + crowd(S) < RS.day && t >= S.next) {
        const free = S.seat.map((_, i) => i).filter(i => ![...S.g.values()].some(g => g.s === i) && ![...S.fs.values()].some(q => q.s === i) && !(S.seat[i] > t)), K = left(d, S); S.next = t + gap(C, d);
        if (free.length && K.length) { const i = ++S.id, s = free[Math.floor(rand() * free.length)]; S.g.set(i, { i, k: K[Math.floor(rand() * K.length)], s, st: 'wait', t, by: t + RS.walk + RS.wait, fast: 0 }); ch = true; }
      }
      if (S.full !== (d.n >= RS.day)) { S.full = d.n >= RS.day; ch = true; }
      if (ch) me(C);
    }
  }
  function handle(C, m) {
    const err = s => { ctx.err(C, 'rs', s); me(C); }; if (typeof m.u === 'string') return visitor(C, m); const d = get(C), S = C.rs, t = now();
    if (m.a === 'me') return me(C); if (!owner(C)) return err('This restaurant is not yours yet.');
    switch (m.a) {
      case 'open': {
        if (S) return me(C); const r = room(C), n = Math.min(Number.isInteger(m.n) ? m.n : 0, r.seats, RS.most);
        if (!r.cook) return err('You need a cooker first. Order one from Naija Home.'); if (n < 1) return err('You need a table with chairs first. Order one from Naija Home.');
        if (d.n >= RS.day) return err(`${RS.day} customers have eaten today. Open again tomorrow.`); if (!left(d, null).length && !d.ck) return err('No food is ready. Cook a pot first.');
        C.rs = { g: new Map(), fs: new Map(), seat: Array(n).fill(0), id: 0, z: Math.floor(rand() * 997), next: t + 2000, out: 0, full: false }; log('restaurant open', C.user.name, n); return me(C);
      }
      case 'close': return S ? close(C) : me(C);
      case 'price': if (Number.isInteger(m.lv) && RS.lv[m.lv]) { d.lv = m.lv; put(C); } return me(C);
      case 'cook': {   // the food is paid when the pot goes on; a pot left alone can be cooked again for nothing
        if (!own(RS.dishes, m.k)) return; if (!room(C).cook) return err('You need a cooker first. Order one from Naija Home.');
        if (d.pot !== m.k) { if (d.pot) return err('Finish the pot on the fire first.'); if ((d.st[m.k] | 0) + RS.pot > RS.cap) return err('Plenty of that is ready. Sell some first.'); if (!ctx.spend(C, costOf(m.k), 'restaurant food')) return err(`The food for this pot costs ${N(costOf(m.k))}.`); d.pot = m.k; put(C); }
        if (d.ck) { if (!C.rsPot) C.rsPot = t + RS.ckTime; return me(C); }   // your cook does it
        C.rsCook = t; ctx.send(C, { t: 'rscook', k: m.k }); return me(C);
      }
      case 'done': if (d.ck || !d.pot || !C.rsCook || t - C.rsCook < RS.cook) return me(C); d.st[d.pot] = Math.min(RS.cap, (d.st[d.pot] | 0) + RS.pot); d.pot = ''; C.rsCook = 0; put(C); return me(C);
      case 'take': {   // friends, then the oldest orders, up to a tray full
        if (!S) return me(C); const G = [...S.g.values()], on = G.filter(g => g.st === 'tray' && !g.w).length; for (const g of G.filter(g => g.st === 'wait' && t >= g.t + 1000).sort(first).slice(0, Math.max(0, RS.tray - on))) g.st = 'tray'; return me(C);
      }
      case 'serve': {
        const g = S && S.g.get(m.i); if (!g || g.st !== 'tray' || g.w || t < g.t + 3000) return me(C);
        plate(C, d, S, g, t); return me(C);
      }
      case 'hire': {
        if (!own(RS.hire, m.w)) return; if (d[m.w]) return me(C); if (!ctx.spend(C, RS.hire[m.w], 'restaurant worker')) return err(`That costs ${N(RS.hire[m.w])}.`);
        d[m.w] = 1; put(C); log('restaurant worker', C.user.name, m.w); return me(C);
      }
      case 'fire': {   // plates on the waiter's tray go back; a pot on the fire is yours to finish
        if (!own(RS.hire, m.w) || !d[m.w]) return me(C); d[m.w] = 0; if (m.w === 'ck') C.rsPot = 0; else if (S) for (const g of S.g.values()) if (g.w && g.st === 'tray') { g.w = 0; g.st = 'wait'; } d.nx = 0; put(C); return me(C);
      }
      case 'away': d.aw = d.aw ? 0 : 1; if (!d.aw) d.nx = 0; put(C); return me(C);
      case 'till': { const n = d.till; if (!(n > 0)) return me(C); if (!inside(C)) return err('The money is in the till, inside your restaurant.'); d.till = 0; put(C); ctx.give(C, n, 'restaurant'); if (ctx.did) ctx.did(C, n); ctx.send(C, { t: 'rstill', n }); return me(C); }
    }
  }
  return { handle, tick, me, hello: C => { C.rs = null; C.rsd = null; C.rsIn = false; C.rsPot = 0; if (!owner(C)) return; const d = get(C); if (d.till > 0) ctx.send(C, { t: 'rswait', n: d.till }); } };
}
