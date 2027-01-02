// The owner's page: /admin on the game server. Who signed up, who is online, money, ranks, seats, blocks.
// Locked with ADMIN_TOKEN (a Fly secret). Without it the page does not exist. Every action is written to admin_log.
import crypto from 'node:crypto';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { Limits } from './auth.js';
import { rankName, LAW } from './law.js';
import { createControl } from './control.js';
import { createLinks } from './links.js';
import { CT, cleanMsg } from './contacts.js';

// the page, squeezed once at start; the browser keeps it and only asks whether it is still the same one
const MAP = (() => { try { return { img: fs.readFileSync(new URL('./adminmap.webp', import.meta.url)), d: JSON.parse(fs.readFileSync(new URL('./adminmap.json', import.meta.url), 'utf8')) }; } catch (e) { return null; } })();   // the city from above (made by tools/admin_map.mjs)
const MAPV = MAP ? crypto.createHash('sha256').update(MAP.img).digest('hex').slice(0, 10) : '';
const PAGE = Buffer.from(fs.readFileSync(new URL('./admin.html', import.meta.url), 'utf8').replace('__MAPV__', MAPV)), PAGE_BR = zlib.brotliCompressSync(PAGE), ETAG = '"' + crypto.createHash('sha256').update(PAGE).digest('hex').slice(0, 20) + '"';
const SW = fs.readFileSync(new URL('./admin-sw.js', import.meta.url)), MAPJ = MAP && Buffer.from(JSON.stringify({ ...MAP.d, v: MAPV })), MAPB = MAP && zlib.brotliCompressSync(MAPJ);

const tries = new Limits(10, 10 / 900);   // 10 wrong keys per 15 minutes from one address

export function createAdmin({ db, world, token, log = () => {}, phones = null, links = null, site = '', dbFile = '', backupDir = '' }) {
  if (!token) return { handle: () => false };
  links ||= createLinks({ db, world, log }); site = (site || 'https://naijastreet.app').replace(/\/$/, '');
  const want = Buffer.from(String(token));
  const okKey = h => {
    const m = /^Bearer (.+)$/.exec(String(h || '')); if (!m) return false;
    const got = Buffer.from(m[1]);
    return got.length === want.length && crypto.timingSafeEqual(got, want);
  };
  const q = s => db.raw.prepare(s), ctl = createControl({ db, world, dbFile, backupDir });
  const S = {
    total: q('SELECT COUNT(*) n FROM users'),
    since: q('SELECT COUNT(*) n FROM users WHERE created >= ?'),
    active: q('SELECT COUNT(*) n FROM users WHERE seen >= ?'),
    blocked: q('SELECT COUNT(*) n FROM users WHERE banned = 1 OR ban_until > ?'),
    cashSum: q('SELECT COALESCE(SUM(cash),0) s FROM users'),
    byDay: q(`SELECT date(created/1000, 'unixepoch') d, COUNT(*) n FROM users WHERE created >= ? GROUP BY d ORDER BY d`),
    ledger: q('SELECT t, d, bal, k FROM ledger WHERE uid=? ORDER BY t DESC LIMIT 30'),
    bank: q('SELECT bank, acct FROM bank WHERE uid=?'),
    logs: q('SELECT * FROM admin_log ORDER BY id DESC LIMIT 200'),
    passLogs: q("SELECT * FROM admin_log WHERE a IN ('link', 'unlink', 'newpass') ORDER BY id DESC LIMIT 20"),
    userLogs: q('SELECT * FROM admin_log WHERE uid=? ORDER BY id DESC LIMIT 50'),
  };
  const now = () => Date.now();
  const status = (u, t) => u.banned ? 'blocked' : u.ban_until > t ? 'timed' : world.isOnline(u.id) ? 'online' : 'offline';
  const dev = u => (u.d_os ? world.contacts.show({ os: u.d_os, code: u.d_code, scr: u.d_scr, ver: u.d_ver, br: u.d_br, ct: u.d_ct, t: u.d_t }) : null);
  const row = (u, t) => ({ id: u.id, name: u.name, email: u.email, created: u.created, seen: u.seen, cash: u.cash, ...(u.worth != null ? { worth: u.worth } : {}), frozen: !!u.frozen, sx: 'sx' in u ? u.sx || '' : ctl.sexOf(u.id), ...(u.lt ? { ld: u.ld, lt: u.lt } : {}),
    status: status(u, t), banUntil: u.ban_until > t ? u.ban_until : 0, banWhy: u.ban_why || '', ...('d_os' in u ? { dev: dev(u), news: u.news } : {}) });
  const lasts = h => h === 1 ? '1 hour' : h >= 48 ? Math.round(h / 24) + ' days' : h + ' hours';
  const record = (a, u, detail) => { db.adminLog(now(), a, u && u.id, u && u.name, detail); log('admin', a, u && u.name, detail || ''); };

  function json(res, code, body) {   // long answers are packed small: the owner may be far away or on a weak line
    const s = JSON.stringify(body), H = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }, pack = s.length > 1200 && /\bbr\b/.test((res.req && res.req.headers['accept-encoding']) || '');
    if (!pack) { res.writeHead(code, H); res.end(s); return; }
    zlib.brotliCompress(s, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 } }, (e, b) => { res.writeHead(code, e ? H : { ...H, 'Content-Encoding': 'br' }); res.end(e ? s : b); });
  }
  function readBody(req) { return new Promise(r => { let s = ''; req.on('data', d => { s += d; if (s.length > 8192) req.destroy(); }); req.on('end', () => { try { r(JSON.parse(s || '{}')); } catch (e) { r({}); } }); }); }

  function profile(u, t) {
    const parkSt = world.park.state, chair = parkSt && parkSt.chair === u.id;
    return { ...row(u, t), law: world.law.info(u.id), chair, biz: world.biz.all().filter(b => b.owner === u.id), bank: S.bank.get(u.id) || null,
      dance: world.dance.list(u.id), owns: ctl.owns(u.id), ...(world.watch ? { sums: world.watch.sums(u.id), played: world.watch.played(u.id) } : {}), ...(world.contacts ? { devs: world.contacts.devs(u.id), news: world.contacts.news(u.id), gifts: world.contacts.gifts(u.id), giftText: world.contacts.giftText('') } : {}), link: links.of(u.id), ledger: S.ledger.all(u.id), logs: S.userLogs.all(u.id) };
  }

  // the owner's actions on one player
  const ACT = {
    cash(u, b) {
      const n = Math.round(+b.n); if (!(n >= 0) || n > 1e13) throw 'Amount: 0 to 10,000,000,000,000.';
      const mode = b.mode === 'take' ? 'take' : b.mode === 'set' ? 'set' : 'give';
      const say = mode === 'give' && n > 0 && world.contacts ? world.contacts.giftText(b.m) : '';   // (a message that is too long stops it before any money moves)
      const next = world.setCash(u.id, mode === 'set' ? { set: n, why: 'admin set' } : { delta: mode === 'take' ? -n : n, why: 'admin ' + mode });
      record('cash', u, `${mode} ₦${n.toLocaleString('en-NG')} → ₦${Number(next).toLocaleString('en-NG')}`);
      if (say) world.contacts.gift(u.id, n, say);
      return { cash: next };
    },
    // a message to one player, without money (with money it is 'cash')
    say(u, b) {
      if (!cleanMsg(b.m)) throw 'Write a message first.'; const say = world.contacts.giftText(b.m);
      world.contacts.gift(u.id, 0, say); record('say', u, say); return {};
    },
    // money the police took goes back to the player, once for each case, with a message
    refund(u, b) {
      const e = world.watch.one(+b.ev | 0); if (!e || e.uid !== u.id || !['jail', 'arrest', 'settle'].includes(e.k)) throw 'No such case.'; if (e.back) throw 'This money was given back already.';
      if (!(e.n > 0)) throw 'No money was taken in this case.';
      const say = world.contacts.giftText(b.m || 'We looked at your police case and gave your money back. Sorry for the trouble.');
      if (!world.watch.gaveBack(e.id)) throw 'This money was given back already.';
      const next = world.setCash(u.id, { delta: e.n, why: 'admin refund' }); record('refund', u, `₦${e.n.toLocaleString('en-NG')} → ₦${Number(next).toLocaleString('en-NG')}`);
      world.contacts.gift(u.id, e.n, say); return { cash: next };
    },
    block(u, b) {
      const hours = Math.max(0, Math.min(24 * 3650, +b.hours || 0)), why = String(b.why || '').slice(0, 120).trim();
      const until = hours ? now() + hours * 3600e3 : 0;
      db.setBlock(u.id, !hours, until, why); db.dropSessions(u.id);
      world.kick(u.id, (hours ? 'Blocked for ' + lasts(hours) : 'Your account has been blocked') + (why ? ': ' + why : '.'));
      record('block', u, (hours ? lasts(hours) : 'for good') + (why ? ': ' + why : ''));
      return { ok: 1 };
    },
    // the owner has read what was reported about this player
    seen(u) { const n = world.dm.done(u.id); if (n) record('seen', u, n === 1 ? '1 report' : n + ' reports'); return { ok: 1, n }; },
    unblock(u) { db.setBlock(u.id, 0, 0, null); record('unblock', u, ''); return { ok: 1 }; },
    kick(u) { const did = world.kick(u.id, 'Signed out by the server.'); record('kick', u, did ? '' : 'was offline'); return { ok: 1, did }; },
    // a link for a player who forgot their password; it is shown to the owner once and is not written in the log
    link(u) { const l = links.make(u.id); record('link', u, ''); return { link: `${site}/reset/#${l.k}`, exp: l.exp }; },
    unlink(u) { const did = links.drop(u.id); if (did) record('unlink', u, ''); return { ok: 1, did }; },
    freeze(u, b) { db.setFrozen(u.id, !!b.on); record(b.on ? 'freeze' : 'unfreeze', u, ''); return { ok: 1 }; },
    police(u, b) {
      const patch = {};
      if (b.cop != null) patch.cop = !!b.cop;
      if (b.rank != null) { const r = LAW.ranks.find(x => x[1] === b.rank); if (!r) throw 'Unknown rank.'; patch.cop = true; patch.arrests = r[0]; }
      if (b.suspendHours != null) patch.banHours = Math.max(0, Math.min(24 * 365, +b.suspendHours || 0));
      const r = world.law.admin(u.id, patch);
      record('police', u, b.suspendHours != null ? (patch.banHours ? 'suspended for ' + lasts(patch.banHours) : 'suspension ended') : r.cop ? 'now ' + r.rank : 'removed from the force');
      return { law: r };
    },
    dance(u, b) { const l = world.dance.admin(u.id, b.m, !!b.on); record('dance', u, (b.on ? 'given: ' : 'taken: ') + b.m); return { dance: l }; },
    chair(u, b) { const r = world.park.admin(b.on ? u.id : null); if (!r) throw 'Could not change the seat.'; record('chair', u, b.on ? 'made chairman' : 'removed from the seat'); return { chair: r }; },
    biz(u, b) {
      const id = String(b.biz || ''); const cur = world.biz.get(id); if (!cur) throw 'No such business.'; const was = cur.name;
      if (b.on && cur.owner && cur.owner !== u.id) throw `${cur.oname} owns it. Take it from them first.`;
      const r = world.biz.admin(id, b.on ? u.id : null); if (!r) throw 'Could not change the owner.';
      record('biz', u, (b.on ? 'given: ' : 'taken: ') + (was || cur.name || id)); return { biz: r };
    },
  };

  async function api(req, res, url, ip) {
    if (!okKey(req.headers.authorization)) {
      if (!tries.take(ip)) return json(res, 429, { e: 'Too many tries. Wait 15 minutes.' });
      return json(res, 401, { e: 'Wrong key.' });
    }
    const t = now(), p = url.pathname.slice('/admin/api/'.length);
    if (p === 'stats') {
      const parkSt = world.park.state;
      return json(res, 200, {
        total: S.total.get().n, online: world.online, blocked: S.blocked.get(t).n, cash: S.cashSum.get().s,
        newToday: S.since.get(t - 864e5).n, new7: S.since.get(t - 7 * 864e5).n,
        active1: S.active.get(t - 864e5).n, active7: S.active.get(t - 7 * 864e5).n, active30: S.active.get(t - 30 * 864e5).n,
        byDay: S.byDay.all(t - 30 * 864e5), chair: parkSt ? { id: parkSt.chair, name: parkSt.cname } : null,
        ranks: LAW.ranks.map(r => r[1]), biz: world.biz.all(), links: links.list().length, reports: world.dm ? world.dm.waiting() : 0, held: ctl.heldCount(), sexes: ctl.sexes(), ...(world.watch ? { active: world.watch.active() } : {}), server: ctl.server(),
      });
    }
    if (p === 'users') {
      const g = k => url.searchParams.get(k), r = ctl.players({ text: g('q'), group: g('group'), sort: g('sort'), os: g('os'), ct: g('ct'), sx: g('sx'), page: Math.min(1e5, Math.max(0, Math.floor(+g('page')) || 0)) });
      return json(res, 200, { ...r, rows: r.rows.map(u => row(u, t)), groups: ctl.groups(), lands: world.contacts ? world.contacts.lands() : [] });
    }
    // the list as a file: names, emails and devices leave the page here, so it is written in the history
    if (p === 'list') {
      const g = k => url.searchParams.get(k), L = ctl.everyone({ text: g('q'), group: g('group'), sort: g('sort'), os: g('os'), ct: g('ct'), sx: g('sx') });
      record('list', null, L.length === 1 ? '1 player' : L.length + ' players');
      return json(res, 200, { rows: L.map(u => ({ id: u.id, name: u.name, email: u.email || '', news: u.news ? 1 : 0, sx: u.sx || '', dev: dev(u), created: u.created, seen: u.seen })) });
    }
    if (p === 'notices') { const c = world.contacts; return json(res, 200, { rows: c.list(), ones: c.ones(), online: world.online, all: S.total.get().n, want: c.want(), max: CT.msg, days: CT.days }); }
    if (p === 'notice' && req.method === 'POST') {
      const b = await readBody(req);
      try {
        if (b.stop != null) { if (!world.contacts.stop(b.stop)) throw 'That message is stopped already.'; record('unnotice', null, 'message ' + b.stop); }
        else { world.contacts.post(b.m, b.who); record('notice', null, (b.who === 'all' ? 'to everybody: ' : 'to those online: ') + cleanMsg(b.m)); }
        return json(res, 200, { ok: 1 });
      } catch (e) { if (typeof e === 'string') return json(res, 400, { e }); throw e; }
    }
    if (p === 'user') {
      const u = db.userById(+url.searchParams.get('id')); if (!u) return json(res, 404, { e: 'No such player.' });
      return json(res, 200, profile(u, t));
    }
    if (p === 'phones') return json(res, 200, phones ? phones.report(url.searchParams.get('days')) : { sum: [], dev: [], place: [], br: [], build: [], last: [] });
    if (p === 'money') return json(res, 200, ctl.money(url.searchParams.get('days')));
    const g = k => url.searchParams.get(k);
    if (p === 'story') return json(res, 200, world.watch.story(+g('id') | 0, g('kind'), g('before')));
    if (p === 'moves') return json(res, 200, world.watch.moves({ dir: g('dir'), min: g('min'), why: g('q'), before: g('before') }));
    if (p === 'police') return json(res, 200, world.watch.police(g('days'), g('before')));
    if (p === 'active') { const r = world.watch.active(), f = o => ({ ...o, rows: o.rows.map(x => ({ ...x, sx: ctl.sexOf(x.id), on: world.isOnline(x.id) ? 1 : 0 })) }); return json(res, 200, { first: r.first, day: f(r.day), week: f(r.week), month: f(r.month) }); }
    if (p === 'careers') return json(res, 200, world.careers.list());
    if (p === 'live') return json(res, 200, world.watch.live(g('since')));
    if (p === 'map') return json(res, 200, MAP ? { ...MAP.d, v: MAPV } : {});
    if (p === 'server') return json(res, 200, ctl.server());
    if (p === 'links') return json(res, 200, { rows: links.list(), log: S.passLogs.all() });
    if (p === 'reports') return json(res, 200, { rows: world.dm ? world.dm.reports() : [] });
    if (p === 'log') return json(res, 200, { rows: S.logs.all() });
    if (p === 'act' && req.method === 'POST') {
      const b = await readBody(req), u = db.userById(+b.id | 0), fn = ACT[b.a];
      if (!u) return json(res, 404, { e: 'No such player.' }); if (!fn) return json(res, 400, { e: 'Unknown action.' });
      try { const r = fn(u, b); return json(res, 200, { ...r, user: profile(db.userById(u.id), now()) }); }
      catch (e) { if (typeof e === 'string') return json(res, 400, { e }); throw e; }
    }
    json(res, 404, { e: 'Unknown.' });
  }

  function handle(req, res, url, ip) {
    if (url.pathname === '/admin/map.webp' && MAP) { res.writeHead(200, { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Robots-Tag': 'noindex', 'Content-Length': MAP.img.length }); res.end(MAP.img); return true; }
    if (url.pathname === '/admin/map.json' && MAPJ) { const br = /\bbr\b/.test(req.headers['accept-encoding'] || ''); res.writeHead(200, { 'Content-Type': 'application/json', ...(br ? { 'Content-Encoding': 'br' } : {}), Vary: 'Accept-Encoding', 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Robots-Tag': 'noindex' }); res.end(br ? MAPB : MAPJ); return true; }   // (only the names of places)
    if (url.pathname === '/admin-sw.js') { res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-cache', 'X-Robots-Tag': 'noindex' }); res.end(SW); return true; }
    if (url.pathname === '/admin' || url.pathname === '/admin/') {
      const br = /\bbr\b/.test(req.headers['accept-encoding'] || ''), same = req.headers['if-none-match'] === ETAG;
      res.writeHead(same ? 304 : 200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-cache', ETag: ETAG, Vary: 'Accept-Encoding', ...(br && !same ? { 'Content-Encoding': 'br' } : {}), 'X-Robots-Tag': 'noindex', 'X-Frame-Options': 'DENY',
        'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; connect-src 'self'; worker-src 'self'; img-src 'self' data:" });
      res.end(same ? undefined : br ? PAGE_BR : PAGE); return true;
    }
    if (url.pathname.startsWith('/admin/api/')) { api(req, res, url, ip).catch(e => { log('admin error', e); json(res, 500, { e: 'Error.' }); }); return true; }
    return false;
  }
  return { handle };
}
