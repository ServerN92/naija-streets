// What the owner's page (admin.js) reads: players in groups, the money of the whole city, and the health of the server.
// Only reads, never changes anything. The database answers in the same thread that runs the game, so every question is kept small.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const DAY = 864e5, QUIET = 30, MOVES = 20000;   // quiet: not seen for 30 days · the newest money moves that are counted
export const GROUPS = {   // id: [name, condition, what goes in the ?s]
  all: ['Everybody', '1', () => []],
  online: ['Online now', 'u.id IN (SELECT value FROM json_each(?))', (t, on) => [on]],
  new1: ['New today', 'u.created >= ?', t => [t - DAY]],
  new7: ['New · 7 days', 'u.created >= ?', t => [t - 7 * DAY]],
  active7: ['Active · 7 days', 'u.seen >= ?', t => [t - 7 * DAY]],
  quiet: ['Gone quiet', 'u.seen < ?', t => [t - QUIET * DAY]],
  blocked: ['Blocked', '(u.banned = 1 OR u.ban_until > ?)', t => [t]],
  frozen: ['Bank frozen', 'u.frozen = 1', () => []],
};
const SORT = { id: 'u.id DESC', seen: 'u.seen DESC, u.id DESC', cash: 'u.cash DESC, u.id DESC', worth: 'worth DESC, u.id DESC', name: 'u.lname' };
const own = (o, k) => (Object.hasOwn(o, k) ? o[k] : null);
// money that really moved: a 'play' line also holds what the server refused (held)
const REAL = '(l.d - l.held)';

export function createControl({ db, world, dbFile = '', backupDir = '', now = () => Date.now() }) {
  const raw = db.raw, made = new Map();
  const q = s => { let p = made.get(s); if (!p) made.set(s, p = raw.prepare(s)); return p; };
  const onlineIds = () => JSON.stringify(world.onlineIds || []);

  // the search box: part of a name, part of an email, or a player number (12 or #12)
  function find(text) {
    const s = String(text || '').trim().toLowerCase().slice(0, 120); if (!s) return ['1', []];
    const n = /^#?(\d{1,9})$/.exec(s);
    if (s[0] === '#') return ['u.id = ?', [n ? +n[1] : -1]];
    return ['(instr(u.lname, ?) > 0 OR instr(COALESCE(u.email, \'\'), ?) > 0 OR u.id = ?)', [s, s, n ? +n[1] : -1]];
  }
  function players({ text, group, sort, page = 0, per = 50 }) {
    const t = now(), G = own(GROUPS, group) || GROUPS.all, on = onlineIds(), [w, a] = find(text), args = [...G[2](t, on), ...a];
    const from = `FROM users u LEFT JOIN rich r ON r.uid = u.id WHERE ${G[1]} AND ${w}`;
    return { n: q(`SELECT COUNT(*) n ${from}`).get(...args).n, page, per,
      rows: q(`SELECT u.*, MAX(COALESCE(r.worth, 0), u.cash) worth ${from} ORDER BY ${own(SORT, sort) || SORT.id} LIMIT ? OFFSET ?`).all(...args, per, page * per) };
  }
  function groups() {   // how many are in each group, in one pass
    const t = now(), on = onlineIds(), K = Object.keys(GROUPS), args = K.flatMap(k => GROUPS[k][2](t, on));
    const r = q(`SELECT ${K.map(k => `COALESCE(SUM(${GROUPS[k][1]}), 0) g_${k}`).join(', ')} FROM users u`).get(...args);
    return K.map(k => ({ k, name: GROUPS[k][0], n: r['g_' + k] }));
  }

  // what a player owns, from their life record
  function owns(uid) {
    const d = db.lifeGet(uid), r = q('SELECT worth FROM rich WHERE uid = ?').get(uid), l = q('SELECT total, paid FROM bank_loan WHERE uid = ?').get(uid), len = v => (Array.isArray(v) ? v.length : 0);
    return { worth: r ? r.worth : null, loan: l ? Math.max(0, l.total - l.paid) : 0,
      ...(d ? { home: d.estHome ? 'Estate house ' + d.estHome : d.let ? 'A house' : ({ tent: 'A tent under the bridge', room: 'One room', flat: 'A flat' })[d.home] || 'Not known', job: d.job || '', houses: len(d.est) + len(d.letOwn), estates: len(d.estAll), cars: len(d.cars), pets: (Array.isArray(d.pets) ? d.pets : []).map(p => `${p[1]} (${p[0]})`), clothes: len(d.own), cred: d.cr || 0 } : {}) };
  }

  // the city's money over the last 1 or 7 days: where it comes from, who gained most, who claimed money the server refused
  function money(days) {
    days = +days === 7 ? 7 : 1;
    const t = now(), since = t - days * DAY, top = q('SELECT COALESCE(MAX(id), 0) m FROM ledger').get().m, id = Math.max(0, top - MOVES);
    const first = q('SELECT t FROM ledger WHERE id > ? ORDER BY id LIMIT 1').get(id);
    const w = 'l.id > ? AND l.t >= ?', J = 'JOIN users u ON u.id = l.uid';
    return { days, since: id && first && first.t > since ? first.t : since, cut: !!(id && first && first.t > since),   // cut: too many moves, only the newest are counted
      kinds: q(`SELECT COALESCE(l.k, '?') k, COUNT(*) n, SUM(MAX(${REAL}, 0)) i, SUM(MAX(-${REAL}, 0)) o FROM ledger l WHERE ${w} GROUP BY 1 ORDER BY i + o DESC LIMIT 30`).all(id, since),
      gain: q(`SELECT u.id, u.name, u.cash, SUM(${REAL}) d, COUNT(*) n FROM ledger l ${J} WHERE ${w} GROUP BY u.id HAVING d > 0 ORDER BY d DESC LIMIT 15`).all(id, since),
      held: q(`SELECT u.id, u.name, u.cash, SUM(l.held) d, SUM(l.held > 0) n, MAX(l.t) t FROM ledger l ${J} WHERE ${w} AND l.held > 0 GROUP BY u.id ORDER BY d DESC LIMIT 15`).all(id, since),
      rich: q('SELECT u.id, u.name, MAX(r.worth, u.cash) d FROM users u JOIN rich r ON r.uid = u.id ORDER BY d DESC LIMIT 15').all() };
  }

  function heldCount() {   // how many players claimed too much since yesterday (the number on the menu)
    const id = Math.max(0, q('SELECT COALESCE(MAX(id), 0) m FROM ledger').get().m - MOVES);
    return q('SELECT COUNT(DISTINCT uid) n FROM ledger WHERE id > ? AND t >= ? AND held > 0').get(id, now() - DAY).n;
  }

  const size = f => { try { return fs.statSync(f).size; } catch (e) { return 0; } };
  function server() {
    let disk = null, backups = [];
    if (dbFile && dbFile !== ':memory:') {
      try { const s = fs.statfsSync(path.dirname(dbFile)); disk = { all: s.blocks * s.bsize, free: s.bavail * s.bsize }; } catch (e) { /* not known */ }
      try { backups = fs.readdirSync(backupDir).filter(f => /^naija-\d{4}-\d{2}-\d{2}\.db$/.test(f)).sort().reverse().map(f => { const s = fs.statSync(path.join(backupDir, f)); return { f, t: Math.round(s.mtimeMs), size: s.size }; }); } catch (e) { /* none yet */ }
    }
    return { up: Math.round(process.uptime()), node: process.version, mem: process.memoryUsage().rss, memAll: os.totalmem(), load: os.loadavg()[0], online: world.online, conns: world.conns || 0,
      db: dbFile ? size(dbFile) + size(dbFile + '-wal') : 0, disk, backups, sessions: q('SELECT COUNT(*) n FROM sessions').get().n, moves: q('SELECT COALESCE(MAX(id), 0) m FROM ledger').get().m };
  }
  return { players, groups, owns, money, heldCount, server };
}
