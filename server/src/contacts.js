// Who the players are, for the owner's page: the device they play on, their country, whether they want game news by email, and the owner's messages.
// Country comes from the clock setting of the phone (Africa/Lagos = Nigeria), never from their address or GPS. The game says so on the account card.
import { phoneName } from './models.js';

export const CT = { devs: 5, days: 7, msg: 200, show: 3 };
const DAY = 864e5, OS = { ios: 1, android: 1, windows: 1, mac: 1, linux: 1, chromeos: 1, other: 1 };
const txt = (v, n) => (typeof v === 'string' ? v : '').replace(/[^\w ·.,()+\-/&'×]/g, '').trim().slice(0, n);

// time zone → country, from the language data that comes with Node
let ZONES = null;
function zones() {
  if (ZONES) return ZONES; ZONES = new Map(); const D = new Intl.DisplayNames('en', { type: 'region' });
  for (let a = 65; a < 91; a++) for (let b = 65; b < 91; b++) {
    const c = String.fromCharCode(a, b); let n, l; try { l = new Intl.Locale('und-' + c); n = D.of(l.region); } catch (e) { continue; }
    if (n === c || l.maximize().region !== c) continue;
    for (const z of (l.getTimeZones ? l.getTimeZones() : l.timeZones) || []) if (!ZONES.has(z)) ZONES.set(z, n);
  }
  return ZONES;
}
export function countryOf(tz) {
  if (typeof tz !== 'string' || !/^[A-Za-z_]{2,20}(\/[A-Za-z0-9_+\-]{1,30}){1,2}$/.test(tz)) return '';
  if (zones().has(tz)) return zones().get(tz);
  try { return zones().get(new Intl.DateTimeFormat('en', { timeZone: tz }).resolvedOptions().timeZone) || ''; } catch (e) { return ''; }   // a newer spelling: Asia/Kolkata = Asia/Calcutta
}
// what a phone says about itself: known fields only, short and clean
export function cleanDev(m) {
  if (!m || typeof m !== 'object') return null;
  const os = Object.hasOwn(OS, m.os) ? m.os : 'other', scr = typeof m.scr === 'string' && /^\d{2,5}x\d{2,5}@\d(\.\d{1,2})?$/.test(m.scr) ? m.scr : '';
  return { os, code: txt(m.dev, 32), ver: txt(m.ver, 8), br: txt(m.br, 16), scr, ct: countryOf(m.tz) };
}
// the owner's words: one paragraph, no hidden signs
export const cleanMsg = s => String(typeof s === 'string' ? s : '').normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]+/g, ' ').replace(/ {2,}/g, ' ').trim();

// what a player reads when the owner gives them money, unless the owner writes something else
export const GIFT = 'Thank you for playing Naija Streets. We appreciate you. Enjoy your reward!';

export function contactTables(raw) {
  raw.exec(`CREATE TABLE IF NOT EXISTS udev(uid INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, code TEXT NOT NULL, os TEXT NOT NULL, ver TEXT, br TEXT, scr TEXT NOT NULL, ct TEXT, cur INTEGER NOT NULL DEFAULT 0, t0 INTEGER NOT NULL, t INTEGER NOT NULL,
      PRIMARY KEY(uid, os, code, scr)) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS unews(uid INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, yes INTEGER NOT NULL, t INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS notice(id INTEGER PRIMARY KEY, t INTEGER NOT NULL, m TEXT NOT NULL, who TEXT NOT NULL, sent INTEGER NOT NULL DEFAULT 0, seen INTEGER NOT NULL DEFAULT 0, off INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS notice_seen(nid INTEGER NOT NULL REFERENCES notice(id) ON DELETE CASCADE, uid INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, PRIMARY KEY(nid, uid)) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS ogift(id INTEGER PRIMARY KEY, uid INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, t INTEGER NOT NULL, n INTEGER NOT NULL, m TEXT NOT NULL, seen INTEGER);
    CREATE INDEX IF NOT EXISTS ogift_uid ON ogift(uid, id);`);
}
export function createContacts({ db, ctx, now = () => Date.now() }) {
  const raw = db.raw, q = s => raw.prepare(s); contactTables(raw);
  const Q = {
    uncur: q('UPDATE udev SET cur=0 WHERE uid=? AND cur=1'),
    dev: q('INSERT INTO udev(uid,code,os,ver,br,scr,ct,cur,t0,t) VALUES(?,?,?,?,?,?,?,1,?,?) ON CONFLICT(uid,os,code,scr) DO UPDATE SET ver=excluded.ver, br=excluded.br, ct=excluded.ct, cur=1, t=excluded.t'),
    trim: q('DELETE FROM udev WHERE uid=? AND cur=0 AND t <= COALESCE((SELECT t FROM udev WHERE uid=? ORDER BY t DESC LIMIT 1 OFFSET ?), -1)'),
    devs: q('SELECT * FROM udev WHERE uid=? ORDER BY cur DESC, t DESC'), news: q('SELECT yes FROM unews WHERE uid=?'),
    setNews: q('INSERT INTO unews(uid,yes,t) VALUES(?,?,?) ON CONFLICT(uid) DO UPDATE SET yes=excluded.yes, t=excluded.t'),
    add: q('INSERT INTO notice(t,m,who,sent) VALUES(?,?,?,?)'), off: q('UPDATE notice SET off=1 WHERE id=? AND off=0'), one: q('SELECT * FROM notice WHERE id=?'),
    wait: q(`SELECT id, m FROM notice n WHERE who='all' AND off=0 AND t > ? AND t >= ? AND NOT EXISTS (SELECT 1 FROM notice_seen s WHERE s.nid=n.id AND s.uid=?) ORDER BY id DESC LIMIT ${CT.show}`),
    saw: q('INSERT OR IGNORE INTO notice_seen(nid,uid) VALUES(?,?)'), count: q('UPDATE notice SET seen=seen+1 WHERE id=?'),
    old: q('DELETE FROM notice_seen WHERE nid IN (SELECT id FROM notice WHERE t < ?)'), list: q('SELECT * FROM notice ORDER BY id DESC LIMIT 50'),
    giftAdd: q('INSERT INTO ogift(uid,t,n,m) VALUES(?,?,?,?)'), giftNew: q('SELECT id, n, m FROM ogift WHERE uid=? AND seen IS NULL ORDER BY id LIMIT 5'), giftSaw: q('UPDATE ogift SET seen=? WHERE id=? AND uid=? AND seen IS NULL'), gifts: q('SELECT t, n, m, seen FROM ogift WHERE uid=? ORDER BY id DESC LIMIT 5'), ones: q('SELECT g.t, g.n, g.m, g.seen, g.uid, u.name FROM ogift g JOIN users u ON u.id=g.uid ORDER BY g.id DESC LIMIT 30'),
    want: q("SELECT COUNT(*) n FROM unews w JOIN users u ON u.id=w.uid WHERE w.yes=1 AND COALESCE(u.email,'') != ''"),
    all: q('SELECT COUNT(*) n FROM users'), lands: q("SELECT ct, COUNT(*) n FROM udev WHERE cur=1 AND ct != '' GROUP BY ct ORDER BY n DESC, ct LIMIT 60"),
  };
  const young = uid => ctx.age && ctx.age(uid) === 1;   // under 18: never asked, never on the news list
  const newsOf = uid => { const r = Q.news.get(uid); return r ? r.yes : null; };
  // a player comes in: their choice, whether to ask them, and the messages they have not seen
  function hello(C) {
    const uid = C.user.id, u = db.userById(uid); if (!u) return; const y = young(uid); let news = newsOf(uid);
    if (y && news) { Q.setNews.run(uid, 0, now()); news = 0; }
    ctx.send(C, { t: 'nw', news, ...(y ? { no: 1 } : {}), ...(news == null && !y && u.email ? { ask: 1 } : {}), ...(news == null && !y && now() - u.created < 60e3 ? { fresh: 1 } : {}), n: Q.wait.all(now() - CT.days * DAY, u.created, uid).reverse(), g: Q.giftNew.all(uid) });
  }
  function handle(C, m) {
    const uid = C.user.id;
    if (m.a === 'dev') {
      const d = cleanDev(m); if (!d || C.devT) return; C.devT = 1;   // once each time they come in
      raw.exec('BEGIN'); try { Q.uncur.run(uid); Q.dev.run(uid, d.code, d.os, d.ver, d.br, d.scr, d.ct, now(), now()); Q.trim.run(uid, uid, CT.devs); raw.exec('COMMIT'); } catch (e) { raw.exec('ROLLBACK'); throw e; }
    } else if (m.a === 'news') { const on = m.on === true && !young(uid) ? 1 : 0; Q.setNews.run(uid, on, now()); ctx.send(C, { t: 'nw', news: on }); }
    else if (m.a === 'got' && Number.isSafeInteger(m.id)) Q.giftSaw.run(now(), m.id, uid);
    else if (m.a === 'ok' && Number.isSafeInteger(m.id)) { const n = Q.one.get(m.id); if (n && (n.who === 'all' || (C.nwGot && C.nwGot.has(n.id))) && Q.saw.run(n.id, uid).changes) Q.count.run(n.id); }
  }
  // the owner writes to everybody, or to those playing now
  function post(text, who) {
    const m = cleanMsg(text); if (!m) throw 'Write a message first.'; if (m.length > CT.msg) throw `The message is too long: ${CT.msg} letters at most.`;
    if (who !== 'all' && who !== 'online') throw 'Choose who gets it.';
    Q.old.run(now() - CT.days * DAY);
    const id = Number(Q.add.run(now(), m, who, who === 'all' ? Q.all.get().n : ctx.online.size).lastInsertRowid);
    for (const C of ctx.online.values()) { (C.nwGot ||= new Set()).add(id); ctx.send(C, { t: 'nw', n: [{ id, m }] }); }
    return id;
  }
  // the owner gave a player money: they see it now, or the next time they come in (it waits until they press OK)
  function giftText(s) { const m = cleanMsg(s) || GIFT; if (m.length > CT.msg) throw `The message is too long: ${CT.msg} letters at most.`; return m; }
  function gift(uid, n, m) { const id = Number(Q.giftAdd.run(uid, now(), n, m).lastInsertRowid), C = ctx.online.get(uid); if (C) ctx.send(C, { t: 'nw', g: [{ id, n, m }] }); return id; }
  function stop(id) { if (!Number.isSafeInteger(id) || !Q.off.run(id).changes) return false; for (const C of ctx.online.values()) ctx.send(C, { t: 'nw', x: id }); return true; }
  const show = d => ({ name: phoneName(d.os, d.code, d.scr, d.ver), os: d.os, ver: d.ver || '', br: d.br || '', ct: d.ct || '', code: d.code, t: d.t });
  return { ones: () => Q.ones.all(), hello, handle, post, stop, gift, giftText, gifts: uid => Q.gifts.all(uid), show, devs: uid => Q.devs.all(uid).map(show), news: uid => newsOf(uid), list: () => Q.list.all().map(n => ({ ...n, live: !n.off && n.who === 'all' && n.t > now() - CT.days * DAY })), want: () => Q.want.get().n, lands: () => Q.lands.all() };
}
