// The phone report: how the game runs on players' phones, so that crashes and lag can be found and fixed.
// A phone says what kind of phone it is, how smooth the game ran, for how long, near which place of the map, and whether the game closed by itself.
// No name, no account, no number that follows a phone, and the address it came from is only counted (against floods), never stored.
import { Limits } from './auth.js';

export const PH = { max: 1200, keep: 60 * 864e5, rows: 60000, hour: 6000 };
const KINDS = { run: 1, closed: 1, gpu: 1 };   // played two minutes · the page was closed by the phone · the graphics chip gave up
const txt = (v, n) => String(v ?? '').replace(/[^\w ·.,()+\-/:&'×@]/g, '').replace(/@/g, '').trim().slice(0, n);
const num = (v, a, b) => { const n = Math.round(+v * 10) / 10; return Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : null; };

// what is let in: known fields only, short and clean
export function clean(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o) || !Object.hasOwn(KINDS, o.k)) return null;
  return { k: o.k, os: ['ios', 'android', 'other'].includes(o.os) ? o.os : 'other', ver: txt(o.ver, 8), dev: txt(o.dev, 32), gpu: txt(o.gpu, 48), mem: num(o.mem, 0, 64), scr: /^\d{2,5}x\d{2,5}@\d(\.\d{1,2})?$/.test(o.scr) ? o.scr : '',
    br: txt(o.br, 16), ed: o.ed === 'iphone' ? 'iphone' : 'normal', lvl: ['lite', 'low', 'medium', 'high'].includes(o.lvl) ? o.lvl : '', auto: o.auto ? 1 : 0, ease: num(o.ease, 0, 3), fps: num(o.fps, 0, 240), m: num(o.m, 0, 1440), p: txt(o.p, 40), b: /^[0-9a-f]{6,12}$/.test(o.b) ? o.b : '' };
}

export function createPhones({ db, now = () => Date.now(), log = () => {} }) {
  const raw = db.raw;
  raw.exec(`CREATE TABLE IF NOT EXISTS phone_rep(id INTEGER PRIMARY KEY, t INTEGER NOT NULL, k TEXT NOT NULL, os TEXT, ver TEXT, dev TEXT, gpu TEXT, mem REAL, scr TEXT, br TEXT, ed TEXT, lvl TEXT, auto INTEGER, ease REAL, fps REAL, m REAL, p TEXT, b TEXT);
    CREATE INDEX IF NOT EXISTS phone_rep_t ON phone_rep(t);`);
  const F = ['k', 'os', 'ver', 'dev', 'gpu', 'mem', 'scr', 'br', 'ed', 'lvl', 'auto', 'ease', 'fps', 'm', 'p', 'b'];
  const put = raw.prepare(`INSERT INTO phone_rep(t,${F.join()}) VALUES(?,${F.map(() => '?').join()})`), old = raw.prepare('DELETE FROM phone_rep WHERE t < ? OR id <= (SELECT MAX(id) FROM phone_rep) - ?');
  const per = new Limits(60, 60 / 600), all = new Limits(PH.hour, PH.hour / 3600); let n = 0;   // (phone networks put many players behind one address)
  function add(o, ip = '?') { const c = clean(o); if (!c || !per.take(ip) || !all.take('all')) return false; put.run(now(), ...F.map(f => c[f])); if (++n % 200 === 1) { old.run(now() - PH.keep, PH.rows); per.prune(); } return true; }
  // the web door: a small text in, nothing out
  function handle(req, res, ip, okOrigin) {
    const h = { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' }, end = c => { if (!res.headersSent) { res.writeHead(c, h); res.end(); } };
    if (req.method !== 'POST' || !okOrigin || +req.headers['content-length'] > PH.max) { req.resume(); return end(req.method !== 'POST' ? 405 : okOrigin ? 413 : 403); }
    let s = '', big = false; req.setEncoding('utf8'); req.on('data', d => { if (big) return; s += d; if (s.length > PH.max) { big = true; s = ''; end(413); req.destroy(); } }); req.on('error', () => {});
    req.on('end', () => { if (big) return; let o = null; try { o = JSON.parse(s); } catch (e) { /* not ours */ } try { add(o, ip); } catch (e) { log('phone report', e && e.message); } end(204); });
  }
  // for the owner's page
  const Q = { sum: raw.prepare('SELECT os, ed, SUM(k=\'run\') runs, SUM(k=\'closed\') closed, SUM(k=\'gpu\') gpu, AVG(CASE WHEN k=\'run\' THEN fps END) fps, AVG(CASE WHEN k=\'closed\' THEN m END) m FROM phone_rep WHERE t>=? GROUP BY os, ed ORDER BY runs DESC'),
    dev: raw.prepare('SELECT os, dev, ver, scr, gpu, SUM(k=\'run\') runs, SUM(k!=\'run\') bad, AVG(CASE WHEN k=\'run\' THEN fps END) fps, AVG(ease) ease FROM phone_rep WHERE t>=? GROUP BY os, dev, ver, scr, gpu ORDER BY bad DESC, runs DESC LIMIT 60'),
    place: raw.prepare('SELECT p, COUNT(*) n, AVG(m) m FROM phone_rep WHERE t>=? AND k!=\'run\' GROUP BY p ORDER BY n DESC LIMIT 20'), br: raw.prepare('SELECT br, SUM(k=\'run\') runs, SUM(k!=\'run\') bad, AVG(CASE WHEN k=\'run\' THEN fps END) fps FROM phone_rep WHERE t>=? GROUP BY br ORDER BY runs DESC LIMIT 12'),
    build: raw.prepare('SELECT b, MIN(t) t, SUM(k=\'run\') runs, SUM(k!=\'run\') bad, AVG(CASE WHEN k=\'run\' THEN fps END) fps FROM phone_rep WHERE t>=? GROUP BY b ORDER BY t DESC LIMIT 12'), last: raw.prepare(`SELECT t,${F.join()} FROM phone_rep WHERE k!='run' ORDER BY id DESC LIMIT 60`) };
  function report(days = 7) { const t = now() - Math.max(1, Math.min(60, +days || 7)) * 864e5; return { sum: Q.sum.all(t), dev: Q.dev.all(t), place: Q.place.all(t), br: Q.br.all(t), build: Q.build.all(t), last: Q.last.all() }; }
  return { add, handle, report };
}
