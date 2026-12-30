// Password links: the owner makes one for a player who forgot theirs; the player opens it and picks a new password.
// A link works once, for a day. Only its SHA-256 is kept, so nobody can read a working link out of the database, and
// nobody but the player ever sees the new password. Making a new link stops the one before it.
import { Limits, newToken, tokenHash, hashPass, checkPassText } from './auth.js';

export const LINK = { life: 24 * 3600e3, max: 1000 };
const OLD = 'This link is too old, was already used, or was cancelled. Ask for a new one.';

export function createLinks({ db, world = null, log = () => {}, now = () => Date.now() }) {
  const raw = db.raw;
  // (the trigger: whichever way a password changes, a link still waiting for that player stops working)
  raw.exec(`CREATE TABLE IF NOT EXISTS pass_link(uid INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, th BLOB NOT NULL UNIQUE, made INTEGER NOT NULL, exp INTEGER NOT NULL);
    CREATE TRIGGER IF NOT EXISTS pass_link_over AFTER UPDATE OF hash ON users BEGIN DELETE FROM pass_link WHERE uid = NEW.id; END;`);
  const S = {
    put: raw.prepare('INSERT INTO pass_link(uid, th, made, exp) VALUES(?, ?, ?, ?) ON CONFLICT(uid) DO UPDATE SET th = excluded.th, made = excluded.made, exp = excluded.exp'),
    find: raw.prepare('SELECT uid FROM pass_link WHERE th = ? AND exp > ?'), use: raw.prepare('DELETE FROM pass_link WHERE th = ? AND exp > ?'),
    of: raw.prepare('SELECT made, exp FROM pass_link WHERE uid = ? AND exp > ?'), drop: raw.prepare('DELETE FROM pass_link WHERE uid = ?'), old: raw.prepare('DELETE FROM pass_link WHERE exp <= ?'),
    list: raw.prepare('SELECT u.id, u.name, l.made, l.exp FROM pass_link l JOIN users u ON u.id = l.uid WHERE l.exp > ? ORDER BY l.made DESC LIMIT 100'),
  };
  const per = new Limits(40, 40 / 900);   // 40 tries per 15 minutes from one address (phone networks put many players behind one)
  function make(uid) { const k = newToken(), t = now(); S.old.run(t); S.put.run(uid, tokenHash(k), t, t + LINK.life); return { k, exp: t + LINK.life }; }
  const whose = k => { if (typeof k !== 'string' || !/^[\w-]{40,50}$/.test(k)) return null; const r = S.find.get(tokenHash(k), now()); return r ? db.userById(r.uid) : null; };
  async function save(k, p) {
    const u = whose(k); if (!u) return { e: OLD, old: 1 };
    const bad = checkPassText(p, u.name); if (bad) return { e: bad };
    const { salt, hash } = await hashPass(p);
    if (!S.use.run(tokenHash(k), now()).changes) return { e: OLD, old: 1 };   // used or cancelled while the password was worked out
    db.setPass(u.id, salt, hash); db.dropSessions(u.id); db.dropReset(u.id);
    if (world) world.kick(u.id, 'Your password was changed. Sign in with the new one.');
    db.adminLog(now(), 'newpass', u.id, u.name, 'with your link'); log('new password by link', u.name);
    return { ok: 1, name: u.name };
  }
  // the web door: {k} asks whose link it is, {k, p} sets the password. The link's secret comes in the body, never in an address that could be logged
  function handle(req, res, ip, okOrigin) {
    const end = (c, o) => { if (!res.headersSent) { res.writeHead(c, { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store', 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); } };
    if (req.method !== 'POST' || !okOrigin) { req.resume(); return end(req.method !== 'POST' ? 405 : 403, { e: 'Not allowed.' }); }
    let s = '', big = false; req.setEncoding('utf8'); req.on('error', () => {});
    req.on('data', d => { if (big) return; s += d; if (s.length > LINK.max) { big = true; s = ''; end(413, { e: 'Too long.' }); req.destroy(); } });
    req.on('end', async () => {
      if (big) return;
      try {
        if (!per.take(ip)) return end(429, { e: 'Too many tries. Wait a few minutes and try again.' });
        let o = null; try { o = JSON.parse(s); } catch (e) { /* not ours */ }
        if (!o || typeof o !== 'object') return end(400, { e: OLD, old: 1 });
        if (o.p === undefined) { const u = whose(o.k); return u ? end(200, { name: u.name }) : end(400, { e: OLD, old: 1 }); }
        const r = await save(o.k, typeof o.p === 'string' ? o.p : ''); end(r.ok ? 200 : 400, r);
      } catch (e) { log('password link', e && e.message); end(500, { e: 'Something went wrong. Try again.' }); }
      per.prune();
    });
  }
  return { make, save, whose, handle, of: uid => S.of.get(uid, now()) || null, drop: uid => S.drop.run(uid).changes > 0, list: () => S.list.all(now()) };
}
