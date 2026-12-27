// Private jets: only for billionaires. The server checks the title, takes the money, and keeps each jet's paint and name.
//
// A player may own one of each kind. The first paint is in the price; painting it again costs money. The parked jets that
// everybody sees at the airport are the owners who are online first, then the dearest. Selling gives back part of the price.
const B = 1e9;
export const JETS = {
  swift: { n: 'Eko Swift', price: 4 * B, seats: 6 },
  royal: { n: 'Zuma Royal', price: 35 * B, seats: 12 },
  palace: { n: 'Oba Sky Palace', price: 300 * B, seats: 19 },
};
export const JET = { tier: 3, paint: 1e8, back: .7, show: 6, name: 16, fonts: 8, stripes: 6, shines: 4, texts: 4, cabins: 4 };   // tier 3: Billionaire (rich.js)
export const PLAIN = { n: '', f: 0, tc: '#d4a62a', ts: 1, b: '#f7f7f4', sh: 0, a: '#101318', c: '#d4a62a', s: 1, i: 0 };
const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), N = n => '₦' + Math.round(n).toLocaleString('en-NG');
const HEX = /^#[0-9a-f]{6}$/;

// n name, f its letters, tc its colour, ts its shine; b body colour, sh its shine; a, c the two stripe colours, s the stripes; i the cabin
export function cleanDesign(d, clean) {
  if (!d || typeof d !== 'object') return { err: 'Design your jet first.' };
  const o = {};
  for (const [k, max] of [['f', JET.fonts], ['ts', JET.texts], ['sh', JET.shines], ['s', JET.stripes], ['i', JET.cabins]]) { if (!Number.isInteger(d[k]) || d[k] < 0 || d[k] >= max) return { err: 'Pick the design again.' }; o[k] = d[k]; }
  for (const k of ['tc', 'b', 'a', 'c']) { if (typeof d[k] !== 'string' || !HEX.test(d[k])) return { err: 'Pick the colours again.' }; o[k] = d[k]; }
  if (typeof d.n !== 'string') return { err: 'Write a name for your jet.' };
  const n = d.n.normalize('NFC').replace(/\s+/g, ' ').trim();
  if (!n) return { err: 'Write a name for your jet.' };
  if ([...n].length > JET.name) return { err: `The name can have ${JET.name} letters, no more.` };
  if (!/^[\p{L}\p{M}\p{N} &'.!-]+$/u.test(n) || !/[\p{L}\p{N}]/u.test(n)) return { err: 'Use only letters and numbers in the name.' };
  if (clean(n) !== n) return { err: 'That name cannot go on a jet. Pick another one.' };
  o.n = n; return { d: o };
}

export function createJets({ db, now = () => Date.now(), log = () => {}, ctx }) {
  const raw = db.raw;
  raw.exec('CREATE TABLE IF NOT EXISTS jets(uid INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, k TEXT NOT NULL, d TEXT NOT NULL, t INTEGER NOT NULL, PRIMARY KEY(uid,k))');
  const S = { mine: raw.prepare('SELECT k, d FROM jets WHERE uid=? ORDER BY t'), put: raw.prepare('INSERT INTO jets(uid,k,d,t) VALUES(?,?,?,?) ON CONFLICT(uid,k) DO UPDATE SET d=excluded.d'),
    del: raw.prepare('DELETE FROM jets WHERE uid=? AND k=?'), all: raw.prepare('SELECT j.uid, j.k, j.d, u.name FROM jets j JOIN users u ON u.id=j.uid WHERE u.banned=0 AND u.frozen=0 AND u.ban_until<=?') };
  const read = s => { try { return JSON.parse(s); } catch (e) { return { ...PLAIN }; } };
  const mine = uid => S.mine.all(uid).filter(r => own(JETS, r.k)).map(r => ({ k: r.k, d: read(r.d) }));
  const me = C => ctx.send(C, { t: 'jtme', own: mine(C.user.id), paint: JET.paint, back: JET.back });
  let last = '[]';
  function parked() {
    return S.all.all(now()).filter(r => own(JETS, r.k)).map(r => ({ u: r.name, k: r.k, d: read(r.d), on: ctx.online.has(r.uid) ? 1 : 0 }))
      .sort((a, b) => b.on - a.on || JETS[b.k].price - JETS[a.k].price || (a.u < b.u ? -1 : 1)).slice(0, JET.show);
  }
  function show() { const l = parked(), s = JSON.stringify(l); if (s === last) return; last = s; ctx.broadcast({ t: 'jtall', l }); }
  function handle(C, m) {
    const uid = C.user.id, err = s => ctx.err(C, 'jt', s), ok = s => ctx.ok(C, 'jt', s);
    if (m.a === 'me') return me(C);
    if (!own(JETS, m.k)) return; const J = JETS[m.k], has = mine(uid).some(j => j.k === m.k);
    if (m.a === 'buy') {
      if (has) return err('You have this jet already.');
      if (ctx.tier(C) < JET.tier) return err('Private jets are for billionaires only. Come back when you are one.');
      if (m.n !== J.price) return err('The price has changed. Look again.');
      const r = cleanDesign(m.d, ctx.clean); if (r.err) return err(r.err);
      if (!ctx.spend(C, J.price, 'jet ' + m.k)) return err(`You need ${N(J.price)} for this jet.`);
      S.put.run(uid, m.k, JSON.stringify(r.d), now()); log('jet buy', C.user.name, m.k, J.price); me(C); show();
      ctx.broadcast({ t: 'jtnew', n: C.user.name, k: m.k, j: r.d.n }); return ok(`${r.d.n} is yours! It is parked outside.`);
    }
    if (!has) return err('That jet is not yours.');
    if (m.a === 'paint') {
      const r = cleanDesign(m.d, ctx.clean); if (r.err) return err(r.err);
      if (JSON.stringify(r.d) === JSON.stringify(mine(uid).find(j => j.k === m.k).d)) return err('Nothing has changed.');
      if (!ctx.spend(C, JET.paint, 'jet paint')) return err(`New paint costs ${N(JET.paint)}.`);
      S.put.run(uid, m.k, JSON.stringify(r.d), now()); log('jet paint', C.user.name, m.k); me(C); show(); return ok('Your jet has new paint. Go and look!');
    }
    if (m.a === 'sell') { S.del.run(uid, m.k); const n = Math.round(J.price * JET.back); ctx.give(C, n, 'jet sold ' + m.k); log('jet sold', C.user.name, m.k); me(C); show(); return ok(`Sold. ${N(n)} is yours.`); }
  }
  const hello = C => { me(C); show(); ctx.send(C, { t: 'jtall', l: JSON.parse(last) }); };
  const worthOf = uid => S.mine.all(uid).reduce((a, r) => a + (own(JETS, r.k) ? JETS[r.k].price * JET.back : 0), 0);
  return { handle, hello, tick: show, worthOf, mine, parked };
}
