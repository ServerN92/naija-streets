// The civil service: five government places, seventeen levels. Level 1 (Office Assistant) has 150,000 a day, the
// Director General of a place 50,000,000. Everybody starts at Level 1; shifts of real work bring the next level.
// Nobody passes Level 5 without a school certificate. Director General is a seat: one in every place.
//
// The billion: from Level 10 on, now and then, a mistake of the treasury lands on a worker's desk. Report it, and the
// government pays the maximum for 30 days and everybody hears of it. Keep it, and the EFCC comes some days later: the cash,
// the cars and the other houses go, the work is lost, ten minutes of cell. One house stays, looted, and it costs
// ₦10,000,000 within seven days to keep it; else it is sold and the player gets half.
import { dayKey } from './banker.js';
const K = 1e3, M = 1e6, DAY = 864e5;
export const CIVIL = {
  // name, shifts to reach it, pay for a full day, the kind of work
  posts: [['Office Assistant', 0, 150 * K, 'files'], ['Messenger', 2, 190 * K, 'files'], ['Clerical Assistant', 5, 240 * K, 'sort'], ['Clerical Officer', 8, 320 * K, 'sort'], ['Senior Clerical Officer', 12, 430 * K, 'sort'],
    ['Assistant Executive Officer', 17, 700 * K, 'counter'], ['Executive Officer', 23, 1 * M, 'counter'], ['Higher Executive Officer', 30, 1.5 * M, 'counter'], ['Senior Executive Officer', 38, 2.2 * M, 'counter'],
    ['Principal Executive Officer', 47, 3.2 * M, 'memo'], ['Administrative Officer', 57, 4.6 * M, 'memo'], ['Senior Administrative Officer', 68, 6.5 * M, 'memo'], ['Chief Administrative Officer', 80, 9.5 * M, 'memo'],
    ['Assistant Director', 94, 14 * M, 'sign'], ['Deputy Director', 110, 21 * M, 'sign'], ['Director', 128, 32 * M, 'sign'], ['Director General', 148, 50 * M, 'sign']],
  perDay: 4, minMs: 45e3, open: 30 * 60e3, low: .6, cert: 5, away: 7 * DAY, low1: 150 * K, top: 50 * M, bribe: 2 * M,
  bill: { from: 9, n: 1e9, odds: .12, rest: 30 * DAY, max: 30 * DAY, soon: 1 * DAY, late: 3 * DAY, jail: 10 * 60e3, pay: 10 * M, days: 7, half: .5, off: 3 * DAY, wait: 4 * 60e3 } };
// the places and how much more each pays (a little: nobody gets under 150,000 or over 50,000,000)
export const GOVS = [['National Assembly', 1.1], ['Ministry of Health', 1.05], ['Ministry of Education', 1], ['Ministry of Aviation', 1.08], ['Ministry of Works', 1.03]];
export const TOPG = CIVIL.posts.length - 1, govRoom = (h, f) => `Gov@${h},${f}`;
export const govLevel = d => { let p = 0; CIVIL.posts.forEach(([, k], i) => { if (d.sh >= k && i < TOPG) p = i; }); if (!d.ct) p = Math.min(p, CIVIL.cert - 1); return d.dg && p === TOPG - 1 ? TOPG : p; };
export const govPost = sh => { let p = 0; CIVIL.posts.forEach(([, k], i) => { if (sh >= k) p = i; }); return p; };   // (by shifts alone: the owner's page)
export const govDay = (p, h) => p === TOPG ? CIVIL.top : Math.max(CIVIL.low1, Math.min(CIVIL.top, Math.round(CIVIL.posts[p][2] * GOVS[h][1] / 1e4) * 1e4));
// the house that stays after the EFCC: the one they live in, else the first they own
export const keepHouse = l => !l ? '' : l.estHome && (l.est || []).includes(l.estHome) ? 'est:' + l.estHome : l.let && (l.letOwn || []).includes(l.let) ? 'let:' + l.let : (l.est || [])[0] ? 'est:' + l.est[0] : (l.letOwn || [])[0] ? 'let:' + l.letOwn[0] : l.flat ? 'flat' : '';
// what is left of a player's things after the EFCC: one house (k), no cars, an okada or keke that works
export function seizedLife(l, k, loot) {
  const o = { ...l, cars: [], est: k.startsWith('est:') ? [k.slice(4)] : [], estAll: [], estHome: k.startsWith('est:') ? k.slice(4) : '', letOwn: k.startsWith('let:') ? [k.slice(4)] : [], flat: k === 'flat', sv: l.sv === 'k' ? 'k' : 'o', vd: 0 };
  o.let = k.startsWith('let:') ? k.slice(4) : (l.letOwn || []).includes(l.let) ? '' : l.let || ''; if (k === 'flat') o.home = 'flat'; else if (o.home === 'flat') o.home = 'tent';
  if (loot) { o.deco = k ? { [k]: [], [k === 'flat' ? 'flat' : k.slice(4)]: [] } : {}; o.store = {}; o.boxes = []; } return o; }
export function soldLife(l, k) { const o = { ...l }; if (k.startsWith('est:')) { o.est = (l.est || []).filter(x => x !== k.slice(4)); if (o.estHome === k.slice(4)) o.estHome = ''; } else if (k.startsWith('let:')) { o.letOwn = (l.letOwn || []).filter(x => x !== k.slice(4)); if (o.let === k.slice(4)) o.let = ''; } else { o.flat = false; if (o.home === 'flat') o.home = 'tent'; } return o; }

export function createCivil({ db, now = () => Date.now(), rand = Math.random, log = () => {}, ctx }) {
  const raw = db.raw; raw.exec('CREATE TABLE IF NOT EXISTS civil(uid INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, data TEXT NOT NULL);');
  const S = { get: raw.prepare('SELECT data FROM civil WHERE uid=?'), put: raw.prepare('INSERT INTO civil(uid,data) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET data=excluded.data'),
    all: raw.prepare("SELECT b.uid, b.data, u.name FROM civil b JOIN users u ON u.id=b.uid WHERE json_extract(b.data,'$.on')=1 AND u.banned=0") };
  const B0 = { st: '', n: 0, t: 0, at: 0, last: 0, k: '', w: 0, due: 0 };
  const recOf = uid => { const r = S.get.get(uid); let d = null; try { d = r ? JSON.parse(r.data) : null; } catch (e) { d = null; } d = { on: 0, sh: 0, h: -1, day: '', n: 0, start: 0, earned: 0, t: 0, dg: 0, ct: '', mx: 0, no: 0, ...(d || {}) }; d.bl = { ...B0, ...(d.bl || {}) }; return d; };
  let L0 = null, Lt = 0; const save = (uid, d) => { L0 = null; S.put.run(uid, JSON.stringify(d)); };
  const staff = () => { if (L0 && now() - Lt < 1e4 && now() >= Lt) return L0; const l = []; for (const r of S.all.all()) try { l.push({ uid: r.uid, n: r.name, d: { sh: 0, h: -1, t: 0, dg: 0, ct: '', ...JSON.parse(r.data) } }); } catch (e) { /* a broken row works nowhere */ } Lt = now(); return L0 = l; };
  const err = (C, m) => ctx.err(C, 'gov', m), ok = (C, m) => ctx.ok(C, 'gov', m), N = n => '₦' + Math.round(n).toLocaleString('en-NG');
  const here = (C, h) => !ctx.at || ctx.at(C, `Gov@${h},`), papers = uid => ctx.certs ? ctx.certs(uid) : [];
  const dayOf = d => d.mx > now() ? CIVIL.top : govDay(govLevel(d), d.h);
  // one Director General in every place: who is there stays, as long as they come; else the longest-serving Director with enough shifts
  function seat(h) {
    if (h < 0) return; const t = now(), need = CIVIL.posts[TOPG][1], L = staff().filter(q => q.d.h === h), may = L.filter(q => q.d.ct && q.d.sh >= need && t - q.d.t < CIVIL.away), w = may.find(q => q.d.dg) || may.sort((a, b) => b.d.sh - a.d.sh || a.uid - b.uid)[0];
    for (const q of L) { const on = w && q.uid === w.uid ? 1 : 0; if (!!q.d.dg === !!on) continue; const d = recOf(q.uid); d.dg = on; save(q.uid, d); if (ctx.badge) ctx.badge(q.uid); const D = ctx.online.get(q.uid); if (D && D.user) { if (on) ctx.send(D, { t: 'govdg', h }); } if (on) log('civil dg', q.n, h); } }
  function me(C) {
    { const o = recOf(C.user.id); if (o.on) seat(o.h); } const uid = C.user.id, d = recOf(uid), T = dayKey(now()), L = staff(), crew = d.on ? L.filter(q => q.d.h === d.h && now() - q.d.t < 14 * DAY) : [], b = d.bl;
    ctx.send(C, { t: 'govme', m: { on: d.on, p: govLevel(d), sh: d.sh, h: d.h, n: d.day === T ? d.n : 0, earned: d.earned, ct: d.ct, papers: papers(uid), stuck: !d.ct && d.sh >= CIVIL.posts[CIVIL.cert][1] ? 1 : 0, mx: d.mx > now() ? d.mx : 0, no: d.no > now() ? d.no : 0, pay: d.on ? dayOf(d) : 0,
      bl: { st: b.st, n: b.n, k: b.k, due: b.due, pay: CIVIL.bill.pay }, dg: GOVS.map((_, h) => (L.find(q => q.d.h === h && q.d.dg) || { n: '' }).n), num: GOVS.map((_, h) => L.filter(q => q.d.h === h).length),
      crew: crew.sort((a, b) => b.d.sh - a.d.sh).slice(0, 40).map(q => ({ n: q.n, p: govLevel(q.d), on: ctx.online.has(q.uid) ? 1 : 0 })) } }); }

  // ---- the billion
  const ask = C => { const b = recOf(C.user.id).bl; if (b.st === 'ask') ctx.send(C, { t: 'govbill', n: b.n }); };
  function offer(C, d) {   // after a shift
    const B = CIVIL.bill, b = d.bl, t = now(); if (govLevel(d) < B.from || b.st || b.last && t - b.last < B.rest || d.mx > t || !(rand() < B.odds)) return false;
    d.bl = { ...B0, st: 'ask', n: B.n, t, last: t }; save(C.user.id, d); log('civil billion', C.user.name); ask(C); return true; }
  // the EFCC is ready: the phone plays the arrest and answers 'taken'; without an answer the server goes on by itself
  function hunt(C, d) { d.bl.st = 'hunt'; d.bl.at = now(); save(C.user.id, d); ctx.send(C, { t: 'govefcc' }); }
  function seize(C, w) {
    const uid = C.user.id, B = CIVIL.bill, d = recOf(uid), b = d.bl, t = now(), l = ctx.life(uid) || {}, k = keepHouse(l), loot = rand() < .75, cash = Math.min(C.cash, b.n), cars = (l.cars || []).length, homes = (l.est || []).length + (l.letOwn || []).length + (l.flat ? 1 : 0) - (k ? 1 : 0), h = d.h;
    if (cash > 0) ctx.spend(C, cash, 'efcc government money'); const price = k ? Math.max(0, Math.min(Number.isFinite(w) ? Math.floor(w) : 0, ctx.prop ? ctx.prop(C) : 0)) : 0, o = seizedLife(l, k, loot);
    Object.assign(d, { on: 0, start: 0, sh: 0, dg: 0, mx: 0, no: t + B.off }); d.bl = { ...B0, st: k ? 'debt' : 'done', n: b.n, last: t, k, w: price, due: k ? t + B.days * DAY : 0, at: t + B.jail }; save(uid, d); seat(h);
    ctx.setLife(C, o); if (ctx.integ) ctx.integ(uid, 'caught'); log('civil caught', C.user.name, cash, cars, homes, k); if (ctx.badge) ctx.badge(uid); if (ctx.caught) ctx.caught(C, cash);
    ctx.send(C, { t: 'govseized', life: o, cash, cars, homes, k, loot: loot ? 1 : 0, due: d.bl.due, pay: B.pay, jail: B.jail }); me(C); }
  // the seven days are over and the house is not paid: sold, half the money to the player
  function sell(uid, C) { const d = recOf(uid), b = d.bl, l = ctx.life(uid); if (b.st !== 'debt') return; const has = l && (b.k === 'flat' ? l.flat : b.k.startsWith('est:') ? (l.est || []).includes(b.k.slice(4)) : (l.letOwn || []).includes(b.k.slice(4))), n = has ? Math.floor(b.w * CIVIL.bill.half) : 0;
    d.bl = { ...B0, st: has ? 'sold' : 'done', last: b.last, k: b.k, w: n }; save(uid, d); if (!has) return; const o = soldLife(l, b.k); if (C) ctx.setLife(C, o); else ctx.putLife(uid, o); if (n > 0) ctx.credit(uid, n, 'house sold by government'); log('civil house sold', uid, b.k, n); if (C) told(C); }
  function told(C) { const d = recOf(C.user.id); if (d.bl.st !== 'sold') return; ctx.send(C, { t: 'govsold', k: d.bl.k, n: d.bl.w, life: ctx.life(C.user.id) }); d.bl.st = 'done'; save(C.user.id, d); }
  // before a player gets their life at the sign-in: a house that had to go while they were away
  function before(uid) { const b = recOf(uid).bl; if (b.st === 'debt' && now() > b.due) sell(uid, null); }
  function tick() { const t = now(); for (const C of ctx.online.values()) { if (!C.user || !C.p || !C.p.has) continue; const d = C.gov === 0 ? null : recOf(C.user.id); if (!d) continue; const b = d.bl; C.gov = b.st === 'kept' || b.st === 'hunt' || b.st === 'debt' ? 1 : 0;
    if (b.st === 'kept' && t > b.at) hunt(C, d); else if (b.st === 'hunt' && t - b.at > CIVIL.bill.wait) seize(C, NaN); else if (b.st === 'debt' && t > b.due) sell(C.user.id, C); } }

  function handle(C, m) {
    const t = now(), T = dayKey(t), uid = C.user.id, d = recOf(uid), b = d.bl, B = CIVIL.bill;
    switch (m.a) {
      case 'info': return me(C);
      case 'join': {
        const h = m.h; if (!Number.isInteger(h) || h < 0 || h >= GOVS.length) return; if (d.on && d.h === h) return me(C);
        if (d.no > t) return err(C, `The government does not want you back yet. Try again in ${Math.ceil((d.no - t) / 36e5)} hours.`); const no = ctx.busy ? ctx.busy(uid) : ''; if (no) return err(C, no);
        const was = d.on ? d.h : -1, back = !d.on && d.sh > 0; Object.assign(d, { on: 1, h, start: 0, t, dg: 0 }); save(uid, d); seat(was); seat(h); const p = govLevel(recOf(uid)); log('civil join', C.user.name, h);
        ok(C, `${back ? 'Welcome back' : was >= 0 ? 'You moved' : 'You got the job'}! ${GOVS[h][0]}. You are Level ${p + 1}, ${CIVIL.posts[p][0]}.`); if (ctx.badge) ctx.badge(uid); return me(C); }
      case 'start': {
        if (!d.on) return err(C, 'Apply for a government job first: Civil Service on your phone.'); if (!here(C, d.h)) return err(C, `Go to the ${GOVS[d.h][0]} to work.`);
        if (d.day === T && d.n >= CIVIL.perDay) return err(C, 'You have worked your four shifts today. Come back tomorrow.');
        d.start = t; d.t = t; save(uid, d); const p = govLevel(d); return ctx.send(C, { t: 'govshift', p, k: CIVIL.posts[p][3], n: (d.day === T ? d.n : 0) + 1 }); }
      case 'bribe': {   // the envelope on a director's desk: once in a shift
        if (!d.on || !d.start || d.br === d.start || CIVIL.posts[govLevel(d)][3] !== 'sign' || !here(C, d.h)) return; d.br = d.start; save(uid, d); ctx.give(C, CIVIL.bribe, 'bribe in the office'); if (ctx.integ) ctx.integ(uid, 'bribe'); log('civil bribe', C.user.name); return; }
      case 'stop': if (d.start) { d.start = 0; save(uid, d); } return;
      case 'end': {
        if (!d.on || !d.start) return err(C, 'You have no shift running.'); const w = t - d.start;
        if (w < CIVIL.minMs) return ctx.send(C, { t: 'govwait', ms: CIVIL.minMs - w }); d.start = 0;
        if (w > CIVIL.open) { save(uid, d); return err(C, 'That shift is too old. Start a new one.'); } if (!here(C, d.h)) { save(uid, d); return err(C, 'You left the office. That shift is not paid.'); }
        if (d.day !== T) { d.day = T; d.n = 0; } if (d.n >= CIVIL.perDay) { save(uid, d); return; }
        const of = Number.isInteger(m.of) && m.of > 0 && m.of <= 20 ? m.of : 1, good = Number.isInteger(m.ok) ? Math.max(0, Math.min(of, m.ok)) : 0, p0 = govLevel(d), pay = Math.round(dayOf(d) / CIVIL.perDay * (CIVIL.low + (1 - CIVIL.low) * good / of) / 500) * 500;
        d.n++; d.sh++; d.t = t; d.earned += pay; save(uid, d); seat(d.h); const e = recOf(uid), p1 = govLevel(e);
        ctx.give(C, pay, 'government salary'); ctx.send(C, { t: 'govpaid', pay, n: d.n, ok: good, of, p: p1, up: p1 > p0 ? CIVIL.posts[p1][0] : '', stuck: !d.ct && d.sh >= CIVIL.posts[CIVIL.cert][1] ? 1 : 0 }); log('civil shift', C.user.name, d.sh, pay);
        if (ctx.worked) ctx.worked(C); if (p1 > p0 && ctx.badge) ctx.badge(uid); offer(C, recOf(uid)); return me(C); }
      case 'cert': {   // a school certificate goes into the government file
        if (!d.on) return err(C, 'Apply for a government job first.'); const q = papers(uid).find(x => x.id === m.k); if (!q) return err(C, 'You do not have that certificate. Finish school first.'); if (d.ct) return err(C, 'Your certificate is in your file already.');
        const p0 = govLevel(d); d.ct = q.id; save(uid, d); seat(d.h); const p1 = govLevel(recOf(uid)); log('civil certificate', C.user.name, q.id); ctx.send(C, { t: 'govcert', k: q.id, p: p1, up: p1 > p0 ? CIVIL.posts[p1][0] : '' }); if (ctx.badge) ctx.badge(uid); return me(C); }
      case 'quit': { if (!d.on) return; const h = d.h; Object.assign(d, { on: 0, start: 0, dg: 0 }); save(uid, d); seat(h); log('civil quit', C.user.name); if (ctx.badge) ctx.badge(uid); return me(C); }
      // the billion: report it, or keep it
      case 'report': { if (b.st !== 'ask') return; d.bl = { ...B0, last: t }; d.mx = t + B.max; save(uid, d); if (ctx.integ) ctx.integ(uid, 'back'); log('civil billion returned', C.user.name); ctx.send(C, { t: 'govhero', n: b.n, max: CIVIL.top, days: Math.round(B.max / DAY) }); if (ctx.news) ctx.news(C.user.name, d.h); return me(C); }
      case 'keep': { if (b.st !== 'ask') return; d.bl = { ...b, st: 'kept', t, at: t + B.soon + Math.floor(rand() * (B.late - B.soon)) }; save(uid, d); C.gov = 1; ctx.give(C, b.n, 'government money kept'); if (ctx.integ) ctx.integ(uid, 'keep'); log('civil billion kept', C.user.name); ctx.send(C, { t: 'govkept', n: b.n }); return me(C); }
      case 'taken': if (b.st === 'hunt') seize(C, m.w); return;
      case 'house': { if (b.st !== 'debt') return; if (!ctx.spend(C, B.pay, 'house payment government')) return err(C, `You need ${N(B.pay)}. You have ${N(C.cash)}.`); d.bl = { ...B0, st: 'done', last: b.last }; save(uid, d); if (ctx.integ) ctx.integ(uid, 'debt'); log('civil house kept', C.user.name); ctx.send(C, { t: 'govhouse', k: b.k }); return me(C); } } }
  function hello(C) { C.gov = 1; me(C); ask(C); told(C); }
  return { handle, hello, before, tick, recOf, post: uid => { const d = recOf(uid); return d.on ? govLevel(d) : -1; }, place: uid => recOf(uid).h };
}
