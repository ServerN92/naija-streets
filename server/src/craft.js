// Customer orders: five skilled jobs anybody can do beside their hustle (fashion designer, caterer, painter, mechanic, photographer).
// The server makes the orders, keeps what the customer wants to itself until you meet them, checks you are there and not too fast,
// gives the stars and pays. More finished orders of one kind: a higher level, bigger customers.
export const CRAFTS = {
  fashion: { n: 'Fashion designer', cert: 'fashion', items: ['a wedding gown', 'aso-ebi for a party', 'a senator suit', 'an agbada for a naming', 'a school uniform'] },
  food: { n: 'Caterer', cert: 'catering', items: ['food for a birthday', 'lunch for the office', 'food for a naming', 'small chops for a party', 'food for a church program'] },
  paint: { n: 'Painter', cert: 'interior', items: ['a front wall', 'a shop front', 'a gate and fence', 'a church wall', 'a new house'] },
  mech: { n: 'Mechanic', cert: '', items: ['a small generator', 'a generator that smokes', 'a shop generator', 'a noisy generator', 'a generator that no gree start'] },
  photo: { n: 'Photographer', cert: '', items: ['birthday pictures', 'a passport photo', 'pre-wedding pictures', 'pictures for a business', 'graduation pictures'] },
};
export const CR = { need: [0, 5, 15, 35, 70], pay: [60000, 150000, 400000, 1000000, 3000000], star: [0, .3, .5, .75, 1, 1.25], dayMax: 10, offers: 5, offerMs: 20 * 60e3, takeMs: 40 * 60e3, workMs: 9000, near: 14, minD: 40, maxD: 2500, opts: 4, taps: 5, edu: 1.5 };
const KEYS = Object.keys(CRAFTS), dayKey = t => new Date(t + 36e5).toISOString().slice(0, 10), own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
export const levelOf = n => { let i = 0; while (i < CR.need.length - 1 && n >= CR.need[i + 1]) i++; return i; };
// 1 star for turning up, 2 for giving them what they asked, 2 for clean work; asking them again costs one
export const starsOf = (right, hits, again) => Math.max(1, Math.min(5, 1 + (right >= 3 ? 2 : right === 2 ? 1 : 0) + (hits >= CR.taps ? 2 : hits >= 3 ? 1 : 0) - (again ? 1 : 0)));

export function createCraft({ db, now = () => Date.now(), log = () => {}, rand = Math.random, ctx }) {
  const raw = db.raw; raw.exec('CREATE TABLE IF NOT EXISTS craft(uid INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, data TEXT NOT NULL);');
  const S = { get: raw.prepare('SELECT data FROM craft WHERE uid=?'), put: raw.prepare('INSERT INTO craft(uid,data) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET data=excluded.data') };
  const get = uid => { let d = null; try { const r = S.get.get(uid); d = r ? JSON.parse(r.data) : null; } catch (e) { d = null; } d = { x: {}, day: '', n: 0, s5: 0, all: 0, ...(d || {}) }; const D = dayKey(now()); if (d.day !== D) { d.day = D; d.n = 0; } return d; };
  const put = (uid, d) => S.put.run(uid, JSON.stringify(d)), ri = n => Math.floor(rand() * n) % n;
  const M = new Map(); let nid = 1;   // uid -> { t, offers, job }
  const edu = (uid, c) => CRAFTS[c].cert && ctx.cert && ctx.cert(uid, CRAFTS[c].cert) ? CR.edu : 1, payOf = (uid, c, lv) => Math.round(CR.pay[lv] * edu(uid, c));
  // one order of every kind; a kind you are good at sometimes sends a smaller customer
  function offers(uid, d) { return KEYS.map(c => { const top = levelOf(d.x[c] || 0), lv = top && rand() < .2 ? top - 1 : top; return { id: nid++, c, lv, it: ri(CRAFTS[c].items.length), who: ri(1000), pay: payOf(uid, c, lv) }; }).sort(() => rand() - .5).slice(0, CR.offers); }
  function state(uid, d) { let s = M.get(uid); if (!s) M.set(uid, s = { t: 0, offers: [], job: null }); if (!s.job && (!s.offers.length || now() - s.t > CR.offerMs)) { s.t = now(); s.offers = offers(uid, d); } if (s.job && now() - s.job.t > CR.takeMs) { s.job = null; s.late = 1; } return s; }
  const pub = j => j && { id: j.id, c: j.c, lv: j.lv, it: j.it, who: j.who, pay: j.pay, x: j.x, z: j.z, l: j.l, end: j.t + CR.takeMs, met: j.met ? 1 : 0, ...(j.met ? { w: j.w, ag: j.again } : {}) };
  function me(C) {
    const uid = C.user.id, d = get(uid), s = state(uid, d); if (s.late) { s.late = 0; ctx.send(C, { t: 'note', m: 'You take too long. The customer don call another person.' }); }
    ctx.send(C, { t: 'crme', x: d.x, lv: Object.fromEntries(KEYS.map(c => [c, levelOf(d.x[c] || 0)])), need: CR.need, left: Math.max(0, CR.dayMax - d.n), max: CR.dayMax, all: d.all, s5: d.s5, offers: s.job ? [] : s.offers, job: pub(s.job) });
  }
  const fin = v => typeof v === 'number' && Number.isFinite(v), at = (C, j) => C.p && !C.p.in && Math.hypot(C.p.x - j.x, C.p.z - j.z) <= CR.near;
  function handle(C, m) {
    const uid = C.user.id, d = get(uid), s = state(uid, d), err = x => ctx.err(C, 'cr', x), t = now(), j = s.job;
    if (m.a === 'me') return me(C);
    if (m.a === 'take') {
      if (j) return err('Finish the order you have first.'); const o = s.offers.find(q => q.id === m.id); if (!o) { me(C); return err('That customer don go. Pick another one.'); }
      if (d.n >= CR.dayMax) return err('You don work well today! New orders come tomorrow.');
      if (!fin(m.x) || !fin(m.z) || !C.p) return; const D = Math.hypot(m.x - C.p.x, m.z - C.p.z); if (D < CR.minD || D > CR.maxD) return err('No customer near that place. Try again.');
      s.job = { ...o, x: Math.round(m.x * 10) / 10, z: Math.round(m.z * 10) / 10, l: String(m.l || '').replace(/[^\w .,'-]/g, '').slice(0, 30), t, met: 0, again: 0, w: [0, 1, 2].map(() => ri(CR.opts)) }; return me(C);
    }
    if (m.a === 'drop') { if (!j) return; s.job = null; s.offers = []; return me(C); }
    if (!j) return m.a === 'meet' || m.a === 'done' ? me(C) : undefined;
    if (m.a === 'meet') { if (!at(C, j)) return err('Go and stand with the customer first.'); if (j.met) j.again = 1; else j.met = t; return ctx.send(C, { t: 'crmeet', w: j.w, id: j.id }); }
    if (m.a === 'again') { if (j.met) j.again = 1; return; }
    if (m.a === 'done') {
      if (!j.met || t - j.met < CR.workMs) return err('Take your time. Do the work well.'); if (!at(C, j)) return err('Go back to the customer first.'); if (d.n >= CR.dayMax) { s.job = null; return me(C); }
      const right = Array.isArray(m.p) ? j.w.filter((w, i) => m.p[i] === w).length : 0, hits = Number.isInteger(m.h) ? Math.max(0, Math.min(CR.taps, m.h)) : 0, st = starsOf(right, hits, j.again), pay = Math.round(j.pay * CR.star[st] / 100) * 100, l0 = levelOf(d.x[j.c] || 0);
      s.job = null; s.offers = []; d.n++; d.all++; if (st === 5) d.s5++; if (st >= 3) d.x[j.c] = (d.x[j.c] || 0) + 1; put(uid, d);   // (bad work is paid a little, but teaches nobody to call you again)
      ctx.give(C, pay, 'order ' + j.c); log('craft', C.user.name, j.c, st, pay); const lv = levelOf(d.x[j.c] || 0);
      ctx.send(C, { t: 'crdone', c: j.c, st, right, hits, pay, w: j.w, up: lv > l0 ? lv : 0 }); if (ctx.did) ctx.did(C, j.c, st, pay); return me(C);
    }
  }
  return { handle, hello: me, bye: uid => { const s = M.get(uid); if (s && !s.job) M.delete(uid); } };
}
