// Working in a furniture store: eight posts, from Cleaner to Store Manager. Women and men.
//
// Anybody may apply, everybody starts as a Cleaner. A full day is four shifts; each shift pays a quarter of the post's day.
// A shift is real work in the store (the game gives it: clean, put new pieces in their place, the front desk, the till, selling,
// price tags, problems). Work done badly pays less, never under 60%. Shifts bring the next post by themselves.
// A salesperson also gets a commission. The server itself says which pieces the four customers of a shift want, and pays a part
// of the price of every piece sold, so the page cannot invent a dear one.
// When a real player buys a piece in the store, the managers share a part of it, and so do the salespeople at work there now.
// The game pays both: the buyer loses nothing.
import { dayKey } from './banker.js';
const K = 1e3, M = 1e6;
export const STOREJOB = {
  // name, shifts to reach it, pay for a full day, the kind of work, commission on what is sold
  posts: [['Cleaner', 0, 300 * K, 'clean', 0], ['Stock Assistant', 4, 450 * K, 'stock', 0], ['Receptionist', 10, 700 * K, 'greet', 0], ['Cashier', 17, 1.1 * M, 'till', 0],
    ['Salesperson', 26, 1.8 * M, 'sell', .01], ['Senior Salesperson', 37, 2.8 * M, 'sell', .015], ['Assistant Manager', 50, 4.5 * M, 'check', 0], ['Store Manager', 65, 8 * M, 'solve', 0]],
  perDay: 4, minMs: 45e3, open: 30 * 60e3, low: .6, wants: 4, cap: 200 * K, share: .05, floor: .03, seen: 20e3,
};
// the stores: the name is how the room is called in the game. A new branch is one more name here and in src/storejob.js
export const STORENAMES = ['NAIJA HOME'];
// what stands in the store and its price (thousands; the game's own list, storejob.test.js compares them)
const P = { sofa_grey: 4500, sofa_cream: 5200, sofa_emerald: 7800, sofa_navy: 7600, sofa_leather: 9500, sofa_L: 14500, loveseat: 3800, armchair_royal: 2400, armchair_leather: 2900, armchair_ankara: 2100, bean_bag: 650,
  coffee_marble: 2600, coffee_round: 2300, coffee_wood: 1200, side_table: 550, tv_55: 6500, tv_75: 18000, rug_persian: 1800, rug_beige: 950, rug_grey: 850, floor_lamp: 700, bookshelf: 1400, plant_big: 450, standing_ac: 8500, standing_fan: 450,
  dining_6: 9000, dining_4: 4200, sideboard: 2300, bar_stool: 600, home_bar: 12000, bed_king: 11000, bed_queen: 6500, bed_single: 2500, nightstand: 750, wardrobe_2: 3200, wardrobe_4: 6800, dresser: 2600, desk_set: 1900,
  fridge: 11500, cooker: 4800, freezer: 4200, water_dispenser: 950, kitchen_island: 7500, piano: 45000, pool_table: 26000, aquarium: 3800, treadmill: 8500, gaming_setup: 13500 };
export const GOODS = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, v * K]));
const IDS = Object.keys(GOODS), PRICES = new Set(Object.values(GOODS)), TOP = STOREJOB.posts.length - 1;
export const storePost = sh => { let p = 0; STOREJOB.posts.forEach(([, k], i) => { if (sh >= k) p = i; }); return p; };
export const shiftPay = (p, ok = 1) => Math.round(STOREJOB.posts[p][2] / STOREJOB.perDay * (STOREJOB.low + (1 - STOREJOB.low) * ok) / 1000) * 1000;
export const commission = (p, ids) => ids.reduce((n, id) => n + Math.round(Math.min(STOREJOB.cap, (GOODS[id] || 0) * STOREJOB.posts[p][4]) / 100) * 100, 0);

export function createStoreJob({ db, now = () => Date.now(), log = () => {}, rnd = Math.random, ctx }) {
  const raw = db.raw; raw.exec('CREATE TABLE IF NOT EXISTS storejob(uid INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, data TEXT NOT NULL);');
  const S = { get: raw.prepare('SELECT data FROM storejob WHERE uid=?'), put: raw.prepare('INSERT INTO storejob(uid,data) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET data=excluded.data'),
    all: raw.prepare("SELECT b.uid, b.data, u.name FROM storejob b JOIN users u ON u.id=b.uid WHERE json_extract(b.data,'$.on')=1 AND u.banned=0") };
  const fresh = d => ({ on: 0, sh: 0, s: -1, day: '', n: 0, start: 0, w: null, earned: 0, com: 0, t: 0, ...(d || {}) });
  const recOf = uid => { const r = S.get.get(uid); let d = null; try { d = r ? JSON.parse(r.data) : null; } catch (e) { d = null; } return fresh(d); };
  let L0 = null, Lt = 0; const save = (uid, d) => { L0 = null; S.put.run(uid, JSON.stringify(d)); };
  const staff = () => { if (L0 && now() - Lt < 1e4 && now() >= Lt) return L0; const l = []; for (const r of S.all.all()) try { l.push({ uid: r.uid, n: r.name, d: fresh(JSON.parse(r.data)) }); } catch (e) { /* a broken row works nowhere */ } Lt = now(); return L0 = l; };
  const err = (C, m) => ctx.err(C, 'sto', m), ok = (C, m) => ctx.ok(C, 'sto', m);
  const here = (C, s) => !ctx.at || ctx.at(C, STORENAMES[s]);
  function me(C) {
    const d = recOf(C.user.id), T = dayKey(now()), crew = d.on ? staff().filter(q => q.d.s === d.s && now() - q.d.t < 14 * 864e5) : [];
    ctx.send(C, { t: 'stome', m: { on: d.on, p: storePost(d.sh), sh: d.sh, s: d.s, n: d.day === T ? d.n : 0, earned: d.earned, com: d.com,
      crew: crew.sort((a, b) => b.d.sh - a.d.sh).slice(0, 40).map(q => ({ n: q.n, p: storePost(q.d.sh), on: ctx.online.has(q.uid) ? 1 : 0 })) } });
  }
  // a player paid for a piece: the managers share a part, and the salespeople working there at this moment another
  function sold(C, s) {
    const n = ctx.spent ? ctx.spent(C, STOREJOB.seen) : 0, t = now(); if (!PRICES.has(n)) return;
    const all = staff().filter(q => q.d.s === s && q.uid !== C.user.id), boss = all.filter(q => storePost(q.d.sh) === TOP && t - q.d.t < 7 * 864e5);
    const sell = all.filter(q => STOREJOB.posts[storePost(q.d.sh)][3] === 'sell' && q.d.start && t - q.d.start < STOREJOB.open && ctx.online.has(q.uid) && here(ctx.online.get(q.uid), s));
    for (const [L, k] of [[boss, STOREJOB.share], [sell, STOREJOB.floor]]) { const part = L.length ? Math.floor(n * k / L.length / 100) * 100 : 0; if (!(part > 0)) continue;
      for (const q of L) { const D = ctx.online.get(q.uid), d = recOf(q.uid); d.earned += part; d.com += part; save(q.uid, d); if (D && D.user) { ctx.give(D, part, 'store share'); ctx.send(D, { t: 'stoshare', n: C.user.name, x: part }); } else if (ctx.credit) ctx.credit(q.uid, part, 'store share', `Your store: ${C.user.name} bought furniture`); } }
  }
  const wants = () => { const L = [...IDS]; return Array.from({ length: STOREJOB.wants }, () => L.splice(Math.floor(rnd() * L.length), 1)[0]); };
  function handle(C, m) {
    const t = now(), T = dayKey(t), uid = C.user.id, d = recOf(uid);
    switch (m.a) {
      case 'info': return me(C);
      case 'join': {
        const s = m.s; if (!Number.isInteger(s) || s < 0 || s >= STORENAMES.length) return; if (d.on && d.s === s) return me(C);
        const p = storePost(d.sh), was = d.on, back = !d.on && d.sh > 0; Object.assign(d, { on: 1, s, start: 0, w: null, t }); save(uid, d); log('store join', C.user.name, s);
        ok(C, `${back ? 'Welcome back' : was ? 'You moved' : 'You got the job'}! ${STORENAMES[s]}. You are ${/^[AEIO]/.test(STOREJOB.posts[p][0]) ? 'an' : 'a'} ${STOREJOB.posts[p][0]}.`); if (ctx.badge) ctx.badge(uid); return me(C); }
      case 'start': {
        if (!d.on) return err(C, 'Apply for work in a furniture store first: Store Job on your phone.'); if (!here(C, d.s)) return err(C, `Go to ${STORENAMES[d.s]} to work.`);
        if (d.day === T && d.n >= STOREJOB.perDay) return err(C, 'You have worked your four shifts today. Come back tomorrow.');
        const p = storePost(d.sh), k = STOREJOB.posts[p][3]; d.start = t; d.t = t; d.w = k === 'sell' ? wants() : null; save(uid, d); return ctx.send(C, { t: 'stoshift', p, k, n: (d.day === T ? d.n : 0) + 1, ...(d.w ? { w: d.w } : {}) }); }
      case 'stop': if (d.start) { d.start = 0; d.w = null; save(uid, d); } return;
      case 'end': {
        if (!d.on || !d.start) return err(C, 'You have no shift running.'); const w = t - d.start, W = Array.isArray(d.w) ? d.w : null;
        if (w < STOREJOB.minMs) return ctx.send(C, { t: 'stowait', ms: STOREJOB.minMs - w }); d.start = 0; d.w = null;   // very quick: the game asks again when the time is up
        if (w > STOREJOB.open) { save(uid, d); return err(C, 'That shift is too old. Start a new one.'); } if (!here(C, d.s)) { save(uid, d); return err(C, 'You left the store. That shift is not paid.'); }
        if (d.day !== T) { d.day = T; d.n = 0; } if (d.n >= STOREJOB.perDay) { save(uid, d); return; }
        // a salesperson: m.s has one bit for every customer who bought; for the others m.ok of m.of was done well
        const bits = W ? W.filter((q, i) => Number.isInteger(m.s) && m.s >> i & 1) : [], of = W ? W.length : Number.isInteger(m.of) && m.of > 0 && m.of <= 20 ? m.of : 1, good = W ? bits.length : Number.isInteger(m.ok) ? Math.max(0, Math.min(of, m.ok)) : 0;
        const p0 = storePost(d.sh), com = commission(p0, bits), pay = shiftPay(p0, good / of); d.n++; d.sh++; d.t = t; d.earned += pay + com; d.com += com; save(uid, d); const p1 = storePost(d.sh);
        ctx.give(C, pay + com, 'store wage'); ctx.send(C, { t: 'stopaid', pay, com, n: d.n, ok: good, of, p: p1, up: p1 > p0 ? STOREJOB.posts[p1][0] : '' }); log('store shift', C.user.name, d.sh, pay, com); if (ctx.worked) ctx.worked(C); if (p1 > p0 && ctx.badge) ctx.badge(uid); return me(C); }
      case 'sold': { const s = m.s; if (Number.isInteger(s) && s >= 0 && s < STORENAMES.length) sold(C, s); return; }
      case 'quit': if (!d.on) return; Object.assign(d, { on: 0, start: 0, w: null }); save(uid, d); log('store quit', C.user.name); if (ctx.badge) ctx.badge(uid); return me(C);
    }
  }
  return { handle, hello: me, recOf, post: uid => { const d = recOf(uid); return d.on ? storePost(d.sh) : -1; } };
}
