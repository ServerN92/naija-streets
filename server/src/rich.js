// How rich each player is, their money title, the rich list, and the news when somebody becomes a billionaire.
// Worth = the pocket + the businesses (price and till) + houses and cars - what they owe the bank.
// The pocket, the businesses and the loan are the server's own numbers. The houses and cars are what the phone says, so they
// count only up to what this account has really paid out since (paid), plus, for accounts from before the rich list, what
// their old earnings could have bought at the old prices (base): nobody types themselves a mansion.
export const TIERS = [0, 1e6, 5e7, 1e9, 5e10, 1e12];   // Thousandaire, Millionaire, Multi-millionaire, Billionaire, Big billionaire, Trillionaire (the game has the same list: src/game.js RICH)
export const NEWS = 3;                                 // from this title up, all Lagos hears it
export const tierOf = w => { let i = 0; while (i < TIERS.length - 1 && w >= TIERS[i + 1]) i++; return i; };
const PROP_MAX = 1e14, TOP = 20;

export function createRich({ db, now, log, ctx }) {
  const q = s => db.raw.prepare(s);
  const S = {
    get: q('SELECT * FROM rich WHERE uid=?'),
    put: q('INSERT INTO rich(uid,base,paid,prop,worth,best,t) VALUES(?,?,?,?,?,?,?) ON CONFLICT(uid) DO UPDATE SET paid=excluded.paid, prop=excluded.prop, worth=excluded.worth, best=excluded.best, t=excluded.t'),
    top: q(`SELECT u.id, u.name, r.worth FROM rich r JOIN users u ON u.id=r.uid WHERE u.banned=0 AND u.frozen=0 AND u.ban_until<=? AND r.worth>=${TIERS[1]} ORDER BY r.worth DESC, r.uid LIMIT ${TOP}`),
    above: q('SELECT COUNT(*) n FROM rich r JOIN users u ON u.id=r.uid WHERE u.banned=0 AND u.frozen=0 AND u.ban_until<=? AND r.worth>?'),
    loan: q('SELECT n FROM bank_loan WHERE uid=?'),
  };
  const counted = R => Math.min(R.prop, R.base + R.paid);
  function worth(C) { const l = S.loan.get(C.user.id); return Math.max(0, C.cash + ctx.bizWorth(C.user.id) + counted(C.rich) - (l ? l.n : 0)); }
  const pub = (C, up) => ctx.send(C, { t: 'rme', w: C.rich.worth, k: tierOf(C.rich.worth), ...(up ? { up: 1 } : {}) });
  function hello(C) {   // just signed in: their row, and their title at once for the people near them
    const r = S.get.get(C.user.id);
    C.rich = r ? { base: r.base, paid: r.paid, prop: r.prop, worth: r.worth, best: r.best } : { base: 0, paid: 0, prop: 0, worth: 0, best: 0 };
    C.rich.sent = -1; C.rich.dirty = !r; look(C);
  }
  const paid = (C, n) => { if (C.rich && n > 0) { C.rich.paid = Math.min(PROP_MAX, C.rich.paid + n); C.rich.dirty = true; } };   // money that left the pocket in the game
  function look(C) {   // count again: the title on the name, the news
    const R = C.rich; if (!R || !C.user || !C.p) return;
    const w = worth(C), k = tierOf(w); if (w !== R.worth) { R.worth = w; R.dirty = true; }
    if ((C.p.rt | 0) !== k) { C.p.rt = k; C.p.lv++; C.p.ver++; }
    let up = false;
    if (R.best >= 0 && k > R.best) { R.best = k; R.dirty = up = true; log('title', C.user.name, k, w); if (k >= NEWS) ctx.broadcast({ t: 'rnew', n: C.user.name, k }); }
    if (up || R.sent !== w) { R.sent = w; pub(C, up); }
  }
  function save(C) { const R = C.rich; if (!R || !C.user || !R.dirty) return; R.dirty = false; S.put.run(C.user.id, R.base, R.paid, R.prop, R.worth, R.best, now()); }
  function handle(C, m) {
    if (m.a === 'list') {
      const t = now(), w = C.rich.worth; for (const D of ctx.online.values()) { look(D); save(D); }
      return ctx.send(C, { t: 'rls', l: S.top.all(t).map(r => ({ n: r.name, w: r.worth, k: tierOf(r.worth), on: ctx.online.has(r.id) ? 1 : 0 })), me: S.above.get(t, C.rich.worth || w).n + 1, w: C.rich.worth, k: tierOf(C.rich.worth) });
    }
    if (m.a !== 'own' || typeof m.p !== 'number' || !Number.isFinite(m.p)) return;
    const R = C.rich; R.prop = Math.round(Math.max(0, Math.min(PROP_MAX, m.p))); R.dirty = true;
    if (R.best < 0) { R.best = tierOf(worth(C)); }   // an old player, the first time: what they already are is not news
    look(C); save(C);
  }
  function tick() { for (const C of ctx.online.values()) { look(C); save(C); } }
  return { hello, handle, paid, look, save, tick };
}
