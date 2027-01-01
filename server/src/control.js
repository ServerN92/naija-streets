// What the owner's page (admin.js) reads: players in groups, the money of the whole city, and the health of the server.
// Only reads, never changes anything. The database answers in the same thread that runs the game, so every question is kept small.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { contactTables } from './contacts.js';
import { watchTables } from './watch.js';

const DAY = 864e5, QUIET = 30, MOVES = 20000;   // quiet: not seen for 30 days · the newest money moves that are counted
export const GROUPS = {   // id: [name, condition, what goes in the ?s]
  all: ['Everybody', '1', () => []],
  online: ['Online now', 'u.id IN (SELECT value FROM json_each(?))', (t, on) => [on]],
  new1: ['New today', 'u.created >= ?', t => [t - DAY]],
  new7: ['New · 7 days', 'u.created >= ?', t => [t - 7 * DAY]],
  active7: ['Active · 7 days', 'u.seen >= ?', t => [t - 7 * DAY]],
  email: ['With email', "COALESCE(u.email, '') != ''", () => []],
  news: ['Want game news', "(COALESCE(u.email, '') != '' AND u.id IN (SELECT uid FROM unews WHERE yes = 1))", () => []],
  quiet: ['Gone quiet', 'u.seen < ?', t => [t - QUIET * DAY]],
  blocked: ['Blocked', '(u.banned = 1 OR u.ban_until > ?)', t => [t]],
  frozen: ['Bank frozen', 'u.frozen = 1', () => []],
};
const SORT = { id: 'u.id DESC', seen: 'u.seen DESC, u.id DESC', cash: 'u.cash DESC, u.id DESC', worth: 'worth DESC, u.id DESC', name: 'u.lname' };
const own = (o, k) => (Object.hasOwn(o, k) ? o[k] : null);
// money that really moved: a 'play' line also holds what the server refused (held)
const REAL = '(l.d - l.held)';

// kinds of device in the filter: [the systems in it]
const KINDS = { android: ['android'], ios: ['ios'], pc: ['windows', 'mac', 'linux', 'chromeos', 'other'] };
// a man or a woman: from the character they chose (the saved look); nothing when they have not chosen one yet
const SEX = "(CASE WHEN json_valid(u.look) THEN CASE json_extract(u.look, '$.g') WHEN 'm' THEN 'm' WHEN 'f' THEN 'f' END END)";
const SEXES = { m: `${SEX} = 'm'`, f: `${SEX} = 'f'`, none: `${SEX} IS NULL` };
const LIST = 20000;   // the most players in one downloaded list

export function createControl({ db, world, dbFile = '', backupDir = '', now = () => Date.now() }) {
  const raw = db.raw, made = new Map(); contactTables(raw); watchTables(raw);
  const q = s => { let p = made.get(s); if (!p) made.set(s, p = raw.prepare(s)); return p; };
  const onlineIds = () => JSON.stringify(world.onlineIds || []);

  // the search box: part of a name, part of an email, or a player number (12 or #12)
  function find(text) {
    const s = String(text || '').trim().toLowerCase().slice(0, 120); if (!s) return ['1', []];
    const n = /^#?(\d{1,9})$/.exec(s);
    if (s[0] === '#') return ['u.id = ?', [n ? +n[1] : -1]];
    return ['(instr(u.lname, ?) > 0 OR instr(COALESCE(u.email, \'\'), ?) > 0 OR u.id = ?)', [s, s, n ? +n[1] : -1]];
  }
  // the same choice for the page and for the downloaded list
  function pick({ text, group, os, ct, sx }) {
    const t = now(), G = own(GROUPS, group) || GROUPS.all, on = onlineIds(), [w, a] = find(text), args = [...G[2](t, on), ...a];
    const X = own(SEXES, sx), K = own(KINDS, os), land = String(ct || '').slice(0, 60); if (K) args.push(...K); if (land) args.push(land);
    return { args, from: `FROM users u LEFT JOIN rich r ON r.uid = u.id LEFT JOIN udev d ON d.uid = u.id AND d.cur = 1 LEFT JOIN unews w ON w.uid = u.id WHERE ${G[1]} AND ${w}${X ? ` AND ${X}` : ''}${K ? ` AND d.os IN (${K.map(() => '?').join()})` : ''}${land ? ' AND d.ct = ?' : ''}` };
  }
  const last = (x, as) => `(SELECT ${x} FROM ledger l WHERE l.uid = u.id ORDER BY l.t DESC, l.id DESC LIMIT 1) ${as}`, LASTM = last('l.d - l.held', 'ld') + ', ' + last('l.t', 'lt');   // the last change of their money
  const DEV = 'd.os d_os, d.code d_code, d.scr d_scr, d.ver d_ver, d.br d_br, d.ct d_ct, d.t d_t, w.yes news';
  function players({ text, group, sort, os, ct, sx, page = 0, per = 50 }) {
    const { from, args } = pick({ text, group, os, ct, sx });
    return { n: q(`SELECT COUNT(*) n ${from}`).get(...args).n, page, per,
      rows: q(`SELECT u.*, ${SEX} sx, MAX(COALESCE(r.worth, 0), u.cash) worth, ${LASTM}, ${DEV} ${from} ORDER BY ${own(SORT, sort) || SORT.id} LIMIT ? OFFSET ?`).all(...args, per, page * per) };
  }
  function everyone(o) { const { from, args } = pick(o); return q(`SELECT u.id, u.name, u.email, u.created, u.seen, ${SEX} sx, ${DEV} ${from} ORDER BY ${own(SORT, o.sort) && o.sort !== 'worth' ? SORT[o.sort] : SORT.id} LIMIT ${LIST}`).all(...args); }
  function groups() {   // how many are in each group, in one pass
    const t = now(), on = onlineIds(), K = Object.keys(GROUPS), args = K.flatMap(k => GROUPS[k][2](t, on));
    const r = q(`SELECT ${K.map(k => `COALESCE(SUM(${GROUPS[k][1]}), 0) g_${k}`).join(', ')} FROM users u`).get(...args);
    return K.map(k => ({ k, name: GROUPS[k][0], n: r['g_' + k] }));
  }

  // how many men and women: of everybody, online now, who played this week, and who joined this week
  function sexes() {
    const t = now(), W = { all: ['1', []], online: GROUPS.online.slice(1), week: GROUPS.active7.slice(1), new7: GROUPS.new7.slice(1) }, K = Object.keys(W);
    const args = k => (k === 'all' ? [] : W[k][1](t, onlineIds())), X = Object.keys(SEXES);
    const r = q(`SELECT ${K.flatMap(k => X.map(x => `COALESCE(SUM(${W[k][0]} AND ${SEXES[x]}), 0) ${k}_${x}`)).join(', ')} FROM users u`).get(...K.flatMap(k => X.flatMap(() => args(k))));
    return Object.fromEntries(K.map(k => [k, Object.fromEntries(X.map(x => [x, r[k + '_' + x]]))]));
  }
  const sexOf = uid => (q(`SELECT ${SEX} sx FROM users u WHERE u.id = ?`).get(uid) || {}).sx || '';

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
      kinds: q(`SELECT CASE WHEN l.k = 'play' AND l.w IS NOT NULL THEN '·' || substr(l.w, 1, instr(l.w || ' · ', ' · ') - 1) ELSE COALESCE(l.k, '?') END k, COUNT(*) n, SUM(MAX(${REAL}, 0)) i, SUM(MAX(-${REAL}, 0)) o FROM ledger l WHERE ${w} GROUP BY 1 ORDER BY i + o DESC LIMIT 30`).all(id, since),
      gain: q(`SELECT u.id, u.name, u.cash, SUM(${REAL}) d, COUNT(*) n FROM ledger l ${J} WHERE ${w} GROUP BY u.id HAVING d > 0 ORDER BY d DESC LIMIT 15`).all(id, since),
      held: q(`SELECT u.id, u.name, u.cash, SUM(l.held) d, SUM(l.held > 0) n, MAX(l.t) t FROM ledger l ${J} WHERE ${w} AND l.held > 0 GROUP BY u.id ORDER BY d DESC LIMIT 15`).all(id, since),
      rich: q('SELECT u.id, u.name, MAX(r.worth, u.cash) d FROM users u JOIN rich r ON r.uid = u.id ORDER BY d DESC LIMIT 15').all() };
  }

  let heldN = 0, heldT = -1e9;
  function heldCount() {   // how many players claimed too much since yesterday (the number on the menu); counted again every 20 s
    if (now() - heldT < 20e3) return heldN; heldT = now();
    const id = Math.max(0, q('SELECT COALESCE(MAX(id), 0) m FROM ledger').get().m - MOVES);
    return heldN = q('SELECT COUNT(DISTINCT uid) n FROM ledger WHERE id > ? AND t >= ? AND held > 0').get(id, now() - DAY).n;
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
  return { players, everyone, groups, sexes, sexOf, owns, money, heldCount, server };
}
