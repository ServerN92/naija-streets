// The huge businesses of Lagos: worth billions and trillions, one owner each.
//
// Only somebody who has been the boss of that kind of work may buy (work.js keeps who held each seat; the Central Bank's
// Governor for the oil company, the motor park's chairman for the bus company). A business makes profit day and night; it
// waits at the office for three days at most, so the owner must come for it. Once a day the owner holds the board meeting
// and picks a plan for the next 24 hours; without a meeting the workers slow down.
// Buying with the bank: a quarter now, the rest is a debt (+10%) and half of every profit goes to it; one such debt each.
// Selling: to the government at once (80%), or put up for sale at your own price for another boss. Once sold, it is gone: no
// profit, no office, and the old owner may not buy it back for 30 days. An owner away for two weeks loses it to the
// government the same way (the money is paid out).
const B = 1e9, DAY = 864e5;
export const MEGA = {
  rate: .03, hold: 3, slow: .7, max: 3, gov: .8, ask: [.5, 1.5], down: .25, fee: .1, back: 30 * DAY, away: 14 * DAY,
  plans: { steady: [[1, 1]], grow: [[.7, 1.5], [.3, .6]], bold: [[.45, 2.2], [.55, .4]] },   // [chance, how much of the normal profit]
};
// by: the work whose boss may buy it
export const FIRMS = {
  water: { n: 'Eko Springs Water', e: '💧', price: 1 * B, by: 'water' },
  cleaning: { n: 'Sparkle Lagos Cleaning', e: '🧹', price: 1.5 * B, by: 'cleaning' },
  okada: { n: 'Naija Bikes Factory', e: '🏍️', price: 2.5 * B, by: 'okada' },
  fashion: { n: 'Ankara Royal Mills', e: '👗', price: 5 * B, by: 'fashion' },
  dispatch: { n: 'Oya Cargo and Logistics', e: '📦', price: 8 * B, by: 'dispatch' },
  farmer: { n: 'Green Oko Foods', e: '🌽', price: 12 * B, by: 'farmer' },
  interior: { n: 'Iroko Furniture Works', e: '🛋️', price: 18 * B, by: 'interior' },
  park: { n: 'Danfo Nation Transport', e: '🚐', price: 25 * B, by: 'park' },
  police: { n: 'Eagle Eye Security', e: '🛡️', price: 40 * B, by: 'police' },
  catering: { n: 'Golden Palm Hotels', e: '🏨', price: 75 * B, by: 'catering' },
  law: { n: 'Justice Towers', e: '⚖️', price: 120 * B, by: 'law' },
  medicine: { n: 'Crown Hospitals', e: '🏥', price: 250 * B, by: 'medicine' },
  business: { n: 'Lagoon Trust Bank', e: '🏦', price: 600 * B, by: 'business' },
  computer: { n: 'NaijaWave Telecoms', e: '📡', price: 1000 * B, by: 'computer' },
  oil: { n: 'Delta Star Oil', e: '🛢️', price: 2500 * B, by: 'cbn' },
};
const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), N = n => '₦' + Math.round(n).toLocaleString('en-NG'), dayKey = t => new Date(t + 36e5).toISOString().slice(0, 10);

export function createMega({ db, now = () => Date.now(), rand = Math.random, log = () => {}, ctx }) {
  const raw = db.raw;
  raw.exec(`CREATE TABLE IF NOT EXISTS mega(k TEXT PRIMARY KEY, data TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS mega_ex(uid INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, k TEXT NOT NULL, t INTEGER NOT NULL, PRIMARY KEY(uid,k));`);
  const S = { all: raw.prepare('SELECT k, data FROM mega'), put: raw.prepare('INSERT INTO mega(k,data) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET data=excluded.data'),
    ex: raw.prepare('SELECT t FROM mega_ex WHERE uid=? AND k=?'), exPut: raw.prepare('INSERT INTO mega_ex(uid,k,t) VALUES(?,?,?) ON CONFLICT(uid,k) DO UPDATE SET t=excluded.t') };
  // uid 0: the government's. t: profit counted up to here, box: profit waiting, from: since when it waits, mul/till: the plan, seen: the owner was last here
  const fresh = () => ({ uid: 0, n: '', since: 0, paid: 0, ask: 0, debt: 0, t: 0, box: 0, from: 0, mul: 1, till: 0, plan: '', met: '', seen: 0, made: 0 });
  const F = {}; for (const k of Object.keys(FIRMS)) F[k] = fresh();
  for (const r of S.all.all()) if (own(F, r.k)) try { Object.assign(F[r.k], JSON.parse(r.data)); } catch (e) { /* a bad row: the government's */ }
  const keep = k => S.put.run(k, JSON.stringify(F[k]));
  const mine = uid => Object.keys(F).filter(k => F[k].uid === uid), perDay = k => FIRMS[k].price * MEGA.rate;
  function count(k, t = now()) {   // the profit since last time: with the plan while it runs, slower after it; nothing once three days wait
    const f = F[k]; if (!f.uid) return f; const end = Math.min(t, f.from + MEGA.hold * DAY);
    if (end > f.t) { const good = Math.max(0, Math.min(end, f.till) - f.t), rest = end - f.t - good; f.box = Math.round((f.box + perDay(k) * (good * f.mul + rest * MEGA.slow) / DAY) * 100) / 100; }
    f.t = Math.max(f.t, t); return f;
  }
  const out = (uid, k) => { const r = S.ex.get(uid, k), left = r ? r.t + MEGA.back - now() : 0; return left > 0 ? left : 0; };
  function me(C) {
    const uid = C.user.id, t = now(), D = dayKey(t);
    ctx.send(C, { t: 'mgme', m: { max: MEGA.max, rate: MEGA.rate, down: MEGA.down, fee: MEGA.fee, gov: MEGA.gov, asks: MEGA.ask, hold: MEGA.hold, loan: mine(uid).some(k => F[k].debt > 0) ? 1 : 0, own: mine(uid).length,
      l: Object.entries(FIRMS).map(([k, q]) => { const f = F[k], o = { k, n: q.n, e: q.e, p: q.price, by: q.by, u: f.uid ? f.n : '', on: f.uid && ctx.online.has(f.uid) ? 1 : 0, ask: f.ask, may: ctx.may(uid, q.by) ? 1 : 0, out: out(uid, k) };
        if (f.uid === uid) { count(k, t); Object.assign(o, { mine: 1, box: Math.floor(f.box), full: t >= f.from + MEGA.hold * DAY ? 1 : 0, debt: Math.ceil(f.debt), met: f.met === D ? 1 : 0, plan: f.till > t ? f.plan : '', mul: f.till > t ? f.mul : MEGA.slow, left: Math.max(0, f.till - t), made: Math.floor(f.made) }); }
        return o; }) } });
  }
  const all = () => { for (const C of ctx.online.values()) if (C.user) me(C); };
  const bye = (k, why) => { const f = F[k]; const uid = f.uid; S.exPut.run(uid, k, now()); Object.assign(f, fresh()); keep(k); log('mega gone', k, uid, why); ctx.badge(uid); };
  function shares(k) { const f = count(k), box = Math.floor(f.box), toDebt = Math.min(Math.ceil(f.debt), Math.floor(box / 2)); return { box, toDebt, get: box - toDebt }; }
  function settle(k, total, why) {   // the owner goes: the price and the waiting profit, less the debt
    const f = count(k), uid = f.uid, n = Math.max(0, Math.floor(total + f.box - f.debt)); bye(k, why); if (n > 0) ctx.credit(uid, n, why + ' ' + k); return n;
  }
  function handle(C, m) {
    const uid = C.user.id, t = now(), k = m.k, err = s => ctx.err(C, 'mg', s), ok = s => ctx.ok(C, 'mg', s);
    if (m.a === 'me') return me(C);
    if (!own(FIRMS, k)) return; const q = FIRMS[k], f = F[k], yours = f.uid === uid;
    if (yours) { f.seen = t; }
    if (m.a === 'buy') {
      if (yours) return err('It is yours already.');
      if (!ctx.may(uid, q.by)) return err('Only somebody who has been the boss of that work can buy it.');
      if (out(uid, k)) return err(`You sold it. You can buy it again in ${Math.ceil(out(uid, k) / DAY)} days.`);
      if (mine(uid).length >= MEGA.max) return err(`One person can own ${MEGA.max} huge businesses, no more. Sell one first.`);
      if (f.uid && !(f.ask > 0)) return err(`${f.n} owns it, and it is not for sale.`);
      const price = f.uid ? f.ask : q.price, loan = !!m.loan; if (m.n !== price) { me(C); return err('The price has changed. Look again.'); }
      if (loan && mine(uid).some(x => F[x].debt > 0)) return err('Pay the debt on your other business first.');
      const base = Math.min(price, q.price), lent = loan ? Math.floor(base * (1 - MEGA.down)) : 0, pay = price - lent;   // (the bank lends on the real value, never on a high asking price)
      if (!ctx.spend(C, pay, 'mega ' + k)) return err(`You need ${N(pay)} for this.`);
      const old = f.uid, oldN = f.n; if (old) { const got = settle(k, price, 'sold'); ctx.note(old, `${q.e} ${C.user.name} bought ${q.n} from you. ${N(got)} is in your account. The business is theirs now.`); }
      Object.assign(F[k], fresh(), { uid, n: C.user.name, since: t, paid: price, debt: Math.ceil(lent * (1 + MEGA.fee)), t, from: t, seen: t }); keep(k); ctx.badge(uid); log('mega buy', C.user.name, k, price, loan ? 'loan' : '', oldN);
      ctx.broadcast({ t: 'mgnew', k, n: C.user.name, f: q.n, e: q.e, p: price }); all(); return ok(`${q.n} is yours! Hold the board meeting now to start well.`);
    }
    if (!yours) return err('That business is not yours.');
    if (m.a === 'take') {
      const s = shares(k); if (s.box < 1) return err('No profit yet. Come back later.');
      f.box = 0; f.from = t; f.debt = Math.max(0, f.debt - s.toDebt); f.made += s.box; keep(k); ctx.give(C, s.get, 'mega profit ' + k); me(C);
      return ok(`${q.n}: ${N(s.get)} profit is yours.${s.toDebt ? ` ${N(s.toDebt)} went to the bank.${f.debt ? '' : ' Debt finished!'}` : ''}`);
    }
    if (m.a === 'meet') {
      if (!own(MEGA.plans, m.plan)) return; const D = dayKey(t); if (f.met === D) return err('The board has met today. Come back tomorrow.');
      count(k, t); let r = rand(), mul = 1; for (const [c, v] of MEGA.plans[m.plan]) { mul = v; if ((r -= c) < 0) break; }
      Object.assign(f, { met: D, plan: m.plan, mul, till: t + DAY }); keep(k); ctx.send(C, { t: 'mgmeet', k, plan: m.plan, mul, day: Math.round(perDay(k) * mul) }); return me(C);
    }
    if (m.a === 'debt') {   // pay what is left of the debt at once
      const n = Math.ceil(f.debt); if (n < 1) return; if (!ctx.spend(C, n, 'mega debt ' + k)) return err(`You need ${N(n)}.`); f.debt = 0; keep(k); me(C); return ok('The debt is finished. All the profit is yours now.');
    }
    if (m.a === 'ask') {
      const n = m.n; if (n === 0) { f.ask = 0; keep(k); all(); return ok('It is not for sale any more.'); }
      const lo = Math.max(q.price * MEGA.ask[0], Math.ceil(f.debt)), hi = q.price * MEGA.ask[1]; if (!Number.isInteger(n) || n < lo || n > hi) return err(`Pick a price from ${N(lo)} to ${N(hi)}.`);
      f.ask = n; keep(k); all(); ctx.broadcast({ t: 'mgask', k, n: C.user.name, f: q.n, e: q.e, p: n }); return ok(`${q.n} is up for sale at ${N(n)}.`);
    }
    if (m.a === 'gov') { const n = settle(k, q.price * MEGA.gov, 'to government'); all(); return ok(`You sold ${q.n} to the government. ${N(n)} is in your account.`); }
  }
  function tick() {
    const t = now(); let ch = false;
    for (const k of Object.keys(F)) { const f = F[k]; if (!f.uid) continue;
      if (!ctx.user(f.uid)) { Object.assign(f, fresh()); keep(k); ch = true; continue; }
      if (ctx.online.has(f.uid)) { if (t - f.seen > 36e5) { f.seen = t; keep(k); } continue; }
      if (t - f.seen > MEGA.away) { settle(k, FIRMS[k].price * MEGA.gov, 'left alone'); ch = true; } }
    if (ch) all();
  }
  const hello = C => { for (const k of mine(C.user.id)) { F[k].seen = now(); keep(k); } me(C); };
  const worthOf = uid => mine(uid).reduce((a, k) => a + Math.max(0, FIRMS[k].price - F[k].debt), 0);
  const badgeOf = uid => { const L = mine(uid).sort((a, b) => FIRMS[b].price - FIRMS[a].price); return L.length ? L[0] : ''; };
  return { handle, hello, tick, worthOf, badgeOf, mine, firm: k => ({ ...count(k) }) };
}
