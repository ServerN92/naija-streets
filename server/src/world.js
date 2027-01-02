// Lagos online: who is signed in, where everyone is, what they say, and their money.
// The server decides the money and the accounts. Positions come from each phone (checked for sense) and go out
// ten times a second, only to the people near enough to see them, and only when something changed.
import { createBiz } from './biz.js';
import { createPark } from './park.js';
import { createPvp } from './pvp.js';
import { createLaw, LAW } from './law.js';
import { COURSES } from './courses.js';
import { createBank } from './bank.js';
import { createCbn } from './cbn.js';
import { createBanker, dayKey as bankDay } from './banker.js';
import { createHotelJob, inHotel, FACES } from './hoteljob.js';
import { createHospJob } from './hospjob.js';
import { createDeskJob } from './deskjob.js';
import { createBouncer } from './bouncer.js';
import { createFootball } from './football.js';
import { createTeacher } from './teacher.js';
import { createStoreJob } from './storejob.js';
import { createGuardJob } from './guardjob.js';
import { createNanny } from './nanny.js';
import { createCivil } from './civil.js';
import { createIntegrity } from './integrity.js';
import { createLove, LOVE } from './love.js';
import { createYahoo } from './yahoo.js';
import { createSchool, SCH } from './school.js';
import { createWork, JOINED } from './work.js';
import { createMega } from './mega.js';
import { createJets } from './jets.js';
import { createYachts, YACHT } from './yachts.js';
import { createServices } from './services.js';
import { createGold } from './gold.js';
import { createResto } from './resto.js';
import { createDeal } from './deal.js';
import { createBag } from './bag.js';
import { createDance } from './dance.js';
import { createCraft } from './craft.js';
import { createDaily } from './daily.js';
import { createPolitics, POL } from './politics.js';
import { createRich, tierOf } from './rich.js';
import { createFriends } from './friends.js';
import { createVisits, roomBase } from './visit.js';
import { createHomes } from './homes.js';
import { createChatRooms } from './chatroom.js';
import { createDm } from './dm.js';
import { createWatch } from './watch.js';
import { createCareers } from './careers.js';
import { createTwoJobs } from './twojobs.js';
import { createContacts } from './contacts.js';
import { createGroups } from './groups.js';
import { createMeet } from './meet.js';
import { createRooms, pubOf, ydOf } from './rooms.js';
import { createStarts } from './starts.js';
import { lifeOk, MEN_WEAR, jewelsWorn, NAIL, shoeWorn, lookWorn, credCap, rankOf, jobBadge, jobRankOf, JOB_PTS } from './life.js';
import { hashPass, checkPass, newToken, tokenHash, codeHash, newCode, checkName, checkPassText, checkEmail, cleanChat, Bucket, Limits } from './auth.js';

export const PROTO = 2;
const TICK = 100;                 // ms between world updates
const SEE = 160, KEEP = 195, CELL = 195;      // you start to see people this far away (m), and keep seeing them until KEEP, so nobody blinks at the line; grid cell size
const MAX_SEEN = 30;              // the nearest 30 at most
const NEAR_CHAT = 60;             // "near" chat reaches this far (m)
const START_MAX = 500000;          // money you can bring from playing as a guest, when you make an account
const START_CASH = 10000;          // what a new life starts with (under the bridge)
const WELCOME = 1000000;           // the welcome package from Naija Streets, on top of that, for every new account
const CASH_MAX = 1e14, whole = n => Math.trunc(+n) || 0;   // whole naira, exact far past a trillion (never | 0: that cuts at 2.1 billion)
const EARN_CAP = 2500000, EARN_RATE = 1500;
export const BND_PAY = 3000000; let BND_GAP = 8 * 60e3;   // the bandit-convoy reward and how often one player can get it
export function tuneBnd(gapMs) { if (gapMs >= 0) BND_GAP = gapMs; }   // money from the game itself: ₦2.5m at once, then ₦1,500 a second (₦5.4m an hour)
const SESSION_DAYS = 90;
const LOOK_IDS = /^p_[a-z]{2,10}$/;
const r2 = n => Math.round(n * 100) / 100, r3 = n => Math.round(n * 1000) / 1000;
const num = (v, lim) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= lim;

export function createWorld({ db, mail, now = () => Date.now(), log = () => {}, regPerHour = 120 }) {
  const conns = new Set();
  const online = new Map();       // account id -> connection
  const L = {
    ipReg: new Limits(regPerHour, regPerHour / 3600),   // new accounts an hour from one address (many phones share one address in Nigeria)
    ipLogin: new Limits(60, 60 / 600),       // 60 tries / 10 min from one address
    nameLogin: new Limits(8, 8 / 900),       // 8 tries / 15 min at one username
    ipForgot: new Limits(10, 10 / 3600),
    ipChk: new Limits(120, 120 / 600),       // "is this name free?" while they type
    ipHi: new Limits(60, 3),
  };
  let nextId = 1, lastCount = -1;
  // The city count: Lagosians (NPCs) about on the street, by Lagos time of day. It is the
  // world's own population, not players; it breathes a little and ticks every 5 s so it
  // never sits still. Real players are counted separately and shown as players.
  const CURVE = [220, 190, 160, 150, 170, 260, 520, 780, 860, 820, 720, 660, 640, 610, 600, 640, 760, 820, 900, 860, 700, 560, 420, 300];
  let cityN = 0, walk = 0;
  function cityTarget(t = now()) {
    const h = ((t / 36e5) + 1) % 24;                  // Lagos is UTC+1, no DST
    const a = CURVE[Math.floor(h)], b = CURVE[(Math.floor(h) + 1) % 24], f = h - Math.floor(h);
    const base = a + (b - a) * f;
    const wave = Math.sin(t / 2.2e6) * 35 + Math.sin(t / 5.1e5) * 12;   // slow swells (~37 min and ~9 min)
    return base + wave;
  }
  function city(t = now()) {
    walk = Math.max(-25, Math.min(25, walk + (Math.random() * 10 - 5)));
    const want = cityTarget(t) + walk + online.size;
    if (!cityN) cityN = want;
    cityN += (want - cityN) * 0.35 + (Math.random() * 4 - 2);   // ease toward the target, jitter a little
    return Math.max(80, Math.round(cityN));
  }
  const today = () => db.active(now() - 864e5);
  const counts = () => ({ n: online.size, c: city(), d: today() });
  const starts = createStarts({ online, now });

  // money the server itself moves (a business bought, the till collected): saved at once, the phone told at once
  function spend(C, n, why) {
    if (!C.user || !(n > 0) || C.cash < n) return false;
    C.cash -= n; const t = now(); db.setCash(C.user.id, C.cash, t); db.log(C.user.id, t, -n, 0, C.cash, why);
    send(C, { t: '$', n: C.cash, s: C.cseq }); return true;
  }
  function give(C, n, why) {
    if (!C.user || !(n > 0)) return;
    C.cash += n; const t = now(); db.setCash(C.user.id, C.cash, t); db.log(C.user.id, t, n, 0, C.cash, why);
    send(C, { t: '$', n: C.cash, s: C.cseq });
  }
  // money that arrives for a player (sent through a POS): straight to them if they are online, else into their account
  function credit(uid, n, why, note) {
    const C = online.get(uid);
    if (C && C.user) { give(C, n, why); if (note) send(C, { t: 'note', m: note }); return; }
    const u = db.userById(uid); if (!u) return; const t = now(); const had = whole(u.cash); db.setCash(uid, had + n, t); db.log(uid, t, n, 0, had + n, why);
  }
  const findUser = name => { const u = db.user(String(name || '')); return u && !u.banned ? { id: u.id, name: u.name } : null; };
  const note = (uid, m) => { const C = online.get(uid); if (C && C.user) send(C, { t: 'note', m }); };
  const biz = createBiz({ db, now, log, ctx: { online, send: (C, o) => send(C, o), err: (C, w, m) => err(C, w, m), ok: (C, w, m) => ok(C, w, m), spend, give, credit, findUser, worked: (C, n, ok) => { work.did(C, 'resto', n, ok / 2); politics.tax(C, n, 'resto'); daily.paid(C, n); }, bagAdd: (C, k) => bag.add(C, k), bagFull: C => bag.full(C), job: uid => services.job(uid), jobOn: uid => services.jobOn(uid), jobDone: (uid, b, good) => services.jobDone(uid, b, good) } });
  // the park union: a badge on your name (agbero, chairman) that the people near you see
  // (on duty, the police uniform: 'p'; else the union's vest: 'a', or the chairman's: 'c')
  const badgeOf = uid => { const C = online.get(uid); return C && law.onDuty(C) ? 'p' : park.badge(uid); };
  const badge = uid => { const C = online.get(uid); if (!C || !C.p) return; const b = badgeOf(uid); if (C.p.bd !== b) { C.p.bd = b; C.p.lv++; C.p.ver++; } };
  const park = createPark({ db, now, log, ctx: { online, send: (C, o) => send(C, o), err: (C, w, m) => err(C, w, m), ok: (C, w, m) => ok(C, w, m), spend, give, credit, note, badge,
    bankTx: (src, dst, n, why, q) => db.bankTx(now(), src, dst, n, why, q), bankRefresh: uid => { const C = online.get(uid); if (C && C.user) bank.hello(C); } } });
  // players fighting players: the server decides the blows and the knock-outs
  // the police: stars, the force, arrests
  const law = createLaw({ db, now, log, ctx: { online, send: (C, o) => send(C, o), err: (C, w, m) => err(C, w, m), ok: (C, w, m) => ok(C, w, m), give, spend, badge, worked: C => work.did(C, 'police'),
    ev: (uid, k, m, n, s) => watch.add(uid, k, m, n, s), arrested: (D, by, n) => { integ.add(D.user.id, 'jail'); watch.arrested(D, by, n); }, wanted: (C, n) => watch.wanted(C, n) } });
  const watch = createWatch({ db, online, now, stars: C => law.stars(C), duty: C => law.onDuty(C) });   // what happens to the players, for the owner's page
  // the banks: an account number for everyone, transfers between players
  const bank = createBank({ db, now, log, ctx: { online, send: (C, o) => send(C, o), err: (C, w, m) => err(C, w, m), ok: (C, w, m) => ok(C, w, m), spend, credit, clean: cleanChat, friends: uid => friends.list(uid),   // (friends and rich are made further down)
    tier: C => { rich.look(C); return C.rich ? tierOf(C.rich.worth) : 0; } } });
  // the banker's career: twenty branches, fifteen posts, then the Central Bank
  const bankEdu = uid => { const L = school.certs(uid); return L.includes('business') || L.includes('law') ? SCH.cbn : 1; };
  const banker = createBanker({ db, now, log, ctx: { online, send: (C, o) => send(C, o), err: (C, w, m) => err(C, w, m), ok: (C, w, m) => ok(C, w, m), give, edu: bankEdu, badge: uid => jbSet(uid), worked: C => daily.paid(C),
    certs: uid => school.papers(uid), rank: uid => cbn.staff(uid), filed: C => cbn.hello(C),
    cbn: uid => cbn.staff(uid) >= 0, at: (C, b, f) => !!C.p && C.p.in === (f ? `int_bank_up@${b},${f}` : `int_bank@${b},0`), credit: (uid, n, why, note) => credit(uid, n, why, note), refuses: (uid, who) => dm.refuses(uid, who), friend: (a, b) => friends.are(a, b) } });
  // the hotel workers (Cleaner to Hotel Manager) and the bouncers at the night clubs
  const jobCtx = { online, send: (C, o) => send(C, o), err: (C, w, m) => err(C, w, m), ok: (C, w, m) => ok(C, w, m), give, credit: (uid, n, why, note) => credit(uid, n, why, note), badge: uid => jbSet(uid), worked: C => daily.paid(C) };
  const hoteljob = createHotelJob({ db, now, log, ctx: { ...jobCtx, at: (C, n) => !!C.p && String(C.p.in || '').startsWith(n),
    spent: (C, ms) => { const q = C.spent; C.spent = null; return q && now() - q.t < ms ? q.n : 0; } } });   // (one payment counts once)
  const bouncer = createBouncer({ db, now, log, ctx: jobCtx });
  const guardjob = createGuardJob({ db, now, log, ctx: jobCtx });   // the security officers
  // the furniture store workers (Cleaner to Store Manager)
  const storejob = createStoreJob({ db, now, log, ctx: { ...jobCtx, at: (C, n) => !!C.p && String(C.p.in || '').startsWith(n),
    spent: (C, ms) => { const q = C.spent; C.spent = null; return q && now() - q.t < ms ? q.n : 0; } } });
  const hospjob = createHospJob({ db, now, log, ctx: { ...jobCtx, at: (C, n) => !!C.p && String(C.p.in || '').startsWith(n) } });   // doctors and nurses
  // the footballers: three teams, a men's and a women's side; their matches run on this machine
  const football = createFootball({ db, now, log, ctx: { ...jobCtx, sex: C => C.p && C.p.look ? C.p.look.g : '' } });  // integrity: how honoured, respectful and kind each player is
  const integ = createIntegrity({ db, now, log, ctx: { online, send: (C, o) => send(C, o), user: n => findUser(n) } });
  // the civil service: five government places, seventeen levels, and the billion that lands on somebody's desk
  const civil = createCivil({ db, now, log, ctx: { ...jobCtx, spend, certs: uid => school.papers(uid), at: (C, r) => !!C.p && String(C.p.in || '').startsWith(r), integ: (uid, k) => integ.add(uid, k),
    life: uid => db.lifeGet(uid), putLife: (uid, l) => db.lifePut(uid, l), setLife: (C, l) => { C.lifeHold = now() + 120e3; db.lifePut(C.user.id, l); starts.seat(C, l); homes.sync(C.user.id, l); }, prop: C => C.rich ? C.rich.prop : 0,   // (the phone's own copy is not taken until it has the new one)
    caught: (C, n) => watch.add(C.user.id, 'jail', 'EFCC: government money', n, 0),
    news: (n, h) => { const s = JSON.stringify({ t: 'govnews', n, h }); for (const D of online.values()) if (D.ws.open) D.ws.send(s); } } });
  // the Central Bank: applications, the Governor, shifts and ranks
  const cbn = createCbn({ db, now, log, ctx: { online, send: (C, o) => send(C, o), err: (C, w, m) => err(C, w, m), ok: (C, w, m) => ok(C, w, m), give, clean: cleanChat,
    stars: uid => { const C = online.get(uid); return C && C.user ? law.stars(C) : 0; }, edu: bankEdu,
    paper: uid => banker.paper(uid), held: uid => banker.held(uid), ready: uid => banker.ready(uid), hired: uid => { banker.hired(uid); jbSet(uid); }, at: (C, b) => !!C.p && (C.p.in === (b < 0 ? 'int_cbn_gov@0,0' : `int_cbn_office@${b},0`) || /^CBN /.test(C.p.in || '')) } });   // (block b, or the Governor's office; 'CBN …' is what a page from before the blocks calls the one office it had)
  // the teacher's career: a class of their own in any school (the room is theirs alone), the pupils vote
  const teacher = createTeacher({ db, now, log, ctx: { online, send: (C, o) => send(C, o), err: (C, w, m) => err(C, w, m), ok: (C, w, m) => ok(C, w, m), give, credit, badge: uid => jbSet(uid), worked: C => daily.paid(C), certs: uid => school.papers(uid),
    at: C => !!C.p && (C.p.in || '').startsWith('int_class@') } });
  // the nannies: they clean the classes of the teachers
  const nanny = createNanny({ db, now, log, ctx: { ...jobCtx, teach: teacher, at: C => !!C.p && (C.p.in || '').startsWith('int_class@'), school: C => !!C.p && /^int_class@|School/.test(C.p.in || '') } });
  const love = createLove({ db, now, log, ctx: { online, refuses: (uid, who) => dm.refuses(uid, who), send: (C, o) => send(C, o), err: (C, w, m) => err(C, w, m), ok: (C, w, m) => ok(C, w, m) } });
  // school: courses, certificates, a day of professional work
  const school = createSchool({ db, now, log, ctx: { online, sacked: (uid, k) => work.sacked(uid, k), worked: (C, k) => { work.did(C, k); daily.paid(C); }, send: (C, o) => send(C, o), err: (C, w, m) => err(C, w, m), ok: (C, w, m) => ok(C, w, m), spend, give, credit, teach: teacher, at: C => !!C.p && (C.p.in || '').startsWith('int_class@'), badge: uid => jbSet(uid), broadcast: o => { const s = JSON.stringify(o); for (const D of online.values()) if (D.ws.open) D.ws.send(s); } } });
  // the work of the school certificates, each in its own place
  const deskjob = createDeskJob({ db, now, log, ctx: { ...jobCtx, at: (C, n) => !!C.p && String(C.p.in || '').startsWith(n), school: { certs: uid => school.certs(uid), post: school.post, day: school.day, worked: school.worked }, sacked: (uid, k) => work.sacked(uid, k), worked: (C, k, part) => { work.did(C, k, 0, part); daily.paid(C); },
    busy: (uid, k) => { const d = k === 'medicine' ? hospjob.recOf(uid) : null; return d && d.n && d.day === bankDay(now()) ? 'You have worked in the hospital today. Come to the clinic tomorrow.' : ''; } } });
  // the workplaces: staff, points, the boss and how the seat goes round (the ranks themselves live with each kind of work)
  const jbOf = (uid, life) => { const p = work.seatOf(uid); const g = p ? '' : mega.badgeOf(uid); return p ? p + ':5' : school.principal() === uid ? 'prin:10' : g ? 'm_' + g + ':6' : life ? life.job === 'football' ? postBadge('football', football.post(uid)) : life.job === 'banker' ? bankBadge(uid) : life.job === 'hotel' ? postBadge('hotel', hoteljob.post(uid)) : life.job === 'store' ? postBadge('store', storejob.post(uid)) : life.job === 'civil' ? govBadge(uid) : life.job === 'bouncer' ? postBadge('bouncer', bouncer.post(uid)) : life.job === 'nanny' ? postBadge('nanny', nanny.post(uid)) : life.job === 'teacher' ? teachBadge(uid) : life.job === 'guard' ? postBadge('guard', guardjob.post(uid)) : life.job === 'hospital' ? postBadge('hospital', hospjob.post(uid)) : life.job === 'office' ? postBadge('office', deskjob.post(uid)) : jobBadge(life) : ''; };
  const postBadge = (j, p) => p >= 0 ? `${j}:${10 + p}` : '';   // (10 and up: a post, not a rank of a hustle)
  const govBadge = uid => { const p = civil.post(uid); return p < 0 ? '' : `civil:${10 + civil.place(uid) * 20 + p}`; };   // (the place and the level)
  const teachBadge = uid => { const c = teacher.classOf(uid); return c < 0 ? '' : 'teacher:' + (c + (teacher.star(uid) ? 50 : 0)); };   // (the class; 50 and up: Teacher of the Week)
  const bankBadge = uid => { const c = cbn.staff(uid), p = c < 0 ? banker.post(uid) : 0; return c >= 0 ? 'banker:' + (20 + c) : p >= 0 ? 'banker:' + p : ''; };   // (over the name: the post, 20 and up at the Central Bank)
  const jbSet = uid => { const C = online.get(uid); if (!C || !C.p) return; const j = jbOf(uid, db.lifeGet(uid)); if ((C.p.jb || '') !== j) { C.p.jb = j; C.p.lv++; C.p.ver++; } };
  const work = createWork({ db, now, log, ctx: { online, send: (C, o) => send(C, o), err: (C, w, m) => err(C, w, m), ok: (C, w, m) => ok(C, w, m), give, badge: jbSet,
    broadcast: o => { const s = JSON.stringify(o); for (const D of online.values()) if (D.ws.open) D.ws.send(s); },
    rank: (p, uid) => { if (p === 'police') { const i = law.info(uid); return i.cop && !i.ban ? LAW.ranks.filter(r => i.arrests >= r[0]).length - 1 : -1; } if (p === 'cleaning') return services.rank(uid); if (COURSES[p]) return school.rank(uid, p); const l = db.lifeGet(uid); return l ? jobRankOf(l.jp, p) : -1; },
    demote: (p, uid, to) => {   // one rank lower; gives back where a hustle's points stand now
      if (p === 'police') { law.admin(uid, { arrests: LAW.ranks[to][0], banHours: 24 }); return NaN; } if (p === 'cleaning') { services.demote(uid, to); return NaN; } if (COURSES[p]) { school.demote(uid, p, to); return NaN; }
      const l = db.lifeGet(uid); if (!l) return JOB_PTS[to]; l.jp = { ...(l.jp || {}), [p]: Math.min((l.jp && +l.jp[p]) || 0, JOB_PTS[to]) }; if (l.job === p) { l.job = ''; l.tk = 0; l.tkn = 0; } db.lifePut(uid, l); jbSet(uid); return JOB_PTS[to]; } } });
  // the huge businesses: for people who have been the boss
  const mega = createMega({ db, now, log, ctx: { online, send: (C, o) => send(C, o), err: (C, w, m) => err(C, w, m), ok: (C, w, m) => ok(C, w, m), give, spend, credit, note, badge: jbSet, user: uid => db.userById(uid),
    broadcast: o => { const s = JSON.stringify(o); for (const D of online.values()) if (D.ws.open) D.ws.send(s); },
    may: (uid, by) => by === 'cbn' ? cbn.wasGov(uid) : by === 'park' ? park.badge(uid) === 'c' : work.recOf(uid, by).held > 0 || Object.entries(JOINED).some(([old, [j]]) => j === by && work.recOf(uid, old).held > 0) } });
  const yahoo = createYahoo({ db, now, log, ctx: { online, integ: (uid, k) => integ.add(uid, k), send: (C, o) => send(C, o), err: (C, w, m) => err(C, w, m), ok: (C, w, m) => ok(C, w, m), spend, give, byName: n => { for (const D of online.values()) if (D.user && D.user.name.toLowerCase() === String(n || '').toLowerCase()) return D; return null; } } });
  const politics = createPolitics({ db, now, log, ctx: { online, send: (C, o) => send(C, o), err: (C, w, m) => err(C, w, m), ok: (C, w, m) => ok(C, w, m), spend, credit, broadcast: o => { const s = JSON.stringify(o); for (const D of online.values()) if (D.ws.open) D.ws.send(s); } } });
  // how rich each player is, the money titles, the rich list
  const rich = createRich({ db, now, log, ctx: { online, send: (C, o) => send(C, o), bizWorth: uid => bag.cash(uid) + biz.worthOf(uid) + mega.worthOf(uid) + jets.worthOf(uid) + yachts.worthOf(uid), broadcast: o => { const s = JSON.stringify(o); for (const D of online.values()) if (D.ws.open) D.ws.send(s); } } });
  // private jets, for billionaires
  const jets = createJets({ db, now, log, ctx: { online, send: (C, o) => send(C, o), err: (C, w, m) => err(C, w, m), ok: (C, w, m) => ok(C, w, m), spend, give, clean: cleanChat,
    tier: C => { rich.look(C); return C.rich ? tierOf(C.rich.worth) : 0; }, broadcast: o => { const s = JSON.stringify(o); for (const D of online.values()) if (D.ws.open) D.ws.send(s); } } });
  // private yachts, for billionaires
  const yachts = createYachts({ db, now, log, ctx: { online, send: (C, o) => send(C, o), err: (C, w, m) => err(C, w, m), ok: (C, w, m) => ok(C, w, m), spend, give, clean: cleanChat, aboard: uid => visits.aboard(uid), close: uid => visits.closeHouse(uid, 'yacht'),
    tier: C => { rich.look(C); return C.rich ? tierOf(C.rich.worth) : 0; }, broadcast: o => { const s = JSON.stringify(o); for (const D of online.values()) if (D.ws.open) D.ws.send(s); } } });
  const friends = createFriends({ db, now, log, ctx: { online, refuses: (uid, who) => dm.refuses(uid, who), send: (C, o) => send(C, o), err: (C, w, m) => err(C, w, m), ok: (C, w, m) => ok(C, w, m),
    unfriend: (a, b) => { visits.unfriend(a, b); homes.unfriend(a, b); for (const uid of [a, b]) { const C = online.get(uid); if (C && C.p && C.p.rd) { const D = byPid(C.p.rd); if (D && D.user && (D.user.id === a || D.user.id === b)) { C.p.rd = 0; C.p.ver++; } } } } } });
  const visits = createVisits({ now, log, ctx: { online, send: (C, o) => send(C, o), err: (C, w, m) => err(C, w, m), ok: (C, w, m) => ok(C, w, m), are: (a, b) => friends.are(a, b), user: n => db.user(n), life: uid => db.lifeGet(uid), clean: cleanChat, family: (h, g, k) => k !== 'yacht' && homes.kin(h, g, k), yacht: uid => yachts.of(uid), yachtMax: YACHT.people } });
  // who lives in which house, families, and how the houses look outside
  const homes = createHomes({ db, now, log, ctx: { online, send: (C, o) => send(C, o), err: (C, w, m) => err(C, w, m), ok: (C, w, m) => ok(C, w, m), are: (a, b) => friends.are(a, b), user: n => db.user(n), life: uid => db.lifeGet(uid), nameOf: uid => (db.userById(uid) || {}).name } });
  // the secret farm in the bush
  const gold = createGold({ db, now, log, ctx: { online, send: (C, o) => send(C, o), err: (C, w, m) => err(C, w, m), spend, life: uid => db.lifeGet(uid) } });
  // selling food in your own restaurant
  const resto = createResto({ db, now, log, ctx: { online, send: (C, o) => send(C, o), err: (C, w, m) => err(C, w, m), spend, give, life: uid => db.lifeGet(uid), paid: C => C.rich ? C.rich.base + C.rich.paid : 0, did: (C, n) => { bank.loanCut(C, n); politics.tax(C, n, 'resto'); work.did(C, 'resto', n); }, user: n => db.user(n), mayBeIn: (r, uid) => visits.mayBeIn(r, uid) } });
  // the bag of every player, and the cash in it
  const by = (C, D) => D !== C && !!(D.user && D.p && C.p && C.p.has && D.p.has) && (C.p.in || '') === (D.p.in || '') && (!C.p.in || !!(D.seen && D.seen.has(C.p.id)));   // in the same place, and in a building in the same room
  const bag = createBag({ db, now, log, ctx: { online, send: (C, o) => send(C, o), err: (C, w, m) => err(C, w, m), spend, give, tier: C => { rich.look(C); return C.rich ? tierOf(C.rich.worth) : 0; },
    star: C => dance.star(C),
    pos: id => biz.cashDesk(id), posFee: (C, id, fee) => biz.cashFee(C, id, fee),
    near: (C, o) => { for (const D of online.values()) if (by(C, D) && Math.hypot(D.p.x - C.p.x, D.p.z - C.p.z) <= 80) send(D, o); },
    beside: (C, i, r) => { for (const D of online.values()) if (by(C, D) && D.p.id === i && Math.hypot(D.p.x - C.p.x, D.p.z - C.p.z) <= r) return D; return null; } } });
  // Dance Street and the Dance Hall
  const dance = createDance({ db, now, log, ctx: { online, send: (C, o) => send(C, o), err: (C, w, m) => err(C, w, m), spend, give,
    beside: (C, i, r) => { for (const D of online.values()) if (by(C, D) && D.p.id === i && Math.hypot(D.p.x - C.p.x, D.p.z - C.p.z) <= r) return D; return null; } } });
  // the seller: takes the bags from the farmers to the clients
  const deal = createDeal({ db, gold, now, log, ctx: { online, integ: (uid, k) => integ.add(uid, k), send: (C, o) => send(C, o), err: (C, w, m) => err(C, w, m), spend, give, credit, life: uid => db.lifeGet(uid) } });
  const services = createServices({ db, now, log, ctx: { online, send: (C, o) => send(C, o), err: (C, w, m) => err(C, w, m), ok: (C, w, m) => ok(C, w, m), spend, give, credit, user: n => db.user(n), edu: uid => school.mul(uid), house: (C, h) => (h && h.k === 'resto' ? null : visits.houseOk(C, h)), grant: visits.grant, ungrant: visits.ungrant, joint: (uid, id) => biz.jointOf(uid, id), sacked: uid => work.sacked(uid, 'cleaning'), worked: C => { work.did(C, 'cleaning'); daily.paid(C); } } });
  // coming back every day, and the orders of customers for the five skilled jobs
  const daily = createDaily({ db, now, log, ctx: { online, send: (C, o) => send(C, o), err: (C, w, m) => err(C, w, m), give } });
  { const paid = daily.paid; daily.paid = (C, n) => { integ.add(C.user.id, 'work'); return paid(C, n); }; }   // (honest work, whatever it is)
  const craft = createCraft({ db, now, log, ctx: { online, send: (C, o) => send(C, o), err: (C, w, m) => err(C, w, m), give, cert: (uid, k) => school.certs(uid).includes(k), did: (C, c, st, n) => { bank.loanCut(C, n); politics.tax(C, n, c); daily.order(C, c, st, n); } } });
  // private chat between two players, who may reach you, blocks and reports
  const face = uid => { const D = online.get(uid), l = D && D.p ? D.p.look : parseLook((db.userById(uid) || {}).look); return (l && l.c) || ''; };   // the person they play as
  const dm = createDm({ db, now, log, ctx: { online, face, send: (C, o) => send(C, o), err: (C, w, m) => err(C, w, m), ok: (C, w, m) => ok(C, w, m), clean: cleanChat, friends: (a, b) => friends.is(a, b), unfriend: (a, b) => friends.cut(a, b), group: (a, b) => groups.said(a, b), age: uid => love.age(uid), setDob: (uid, d) => { const r = love.setDob(uid, d); const C = online.get(uid); if (r && C) love.hello(C); return r; } } });
  const contacts = createContacts({ db, now, ctx: { online, send: (C, o) => send(C, o), age: uid => love.age(uid) } });
  const groups = createGroups({ db, now, log, ctx: { online, face, send: (C, o) => send(C, o), err: (C, w, m) => err(C, w, m), ok: (C, w, m) => ok(C, w, m), clean: cleanChat, friends: (a, b) => friends.is(a, b), age: uid => love.age(uid), quiet: uid => dm.quiet(uid), deaf: (uid, who) => dm.deaf(uid, who), blocked: (uid, who) => dm.blocked(uid, who), refuses: (uid, who) => dm.refuses(uid, who) } });   // group chats of friends
  const meet = createMeet({ db, now, log, ctx: { online, to: (uid, o) => { const D = online.get(uid); if (D && D.user) send(D, o); }, err: (C, w, m) => err(C, w, m), talks: dm.talks, stop: dm.stop, may: dm.may, line: dm.line, members: groups.members, groupName: groups.nameOf, groupLine: groups.line } });   // a live place in a chat
  const chatrooms = createChatRooms({ db, now, log, ctx: { online, age: uid => love.age(uid), quiet: uid => dm.quiet(uid), deaf: (uid, who) => dm.deaf(uid, who), heard: (uid, t) => dm.heard(uid, t), send: (C, o) => send(C, o), err: (C, w, m) => err(C, w, m), user: n => db.user(n), mayBeIn: (r, uid) => visits.mayBeIn(r, uid), clean: cleanChat, take: C => (C.chat = C.chat || new Bucket(4, .4)).take() } });   // chat rooms inside a building
  const rooms = createRooms({ mayBeIn: visits.mayBeIn });   // who sees who inside a building
  const byPid = pid => { for (const D of online.values()) if (D.p && D.user && D.p.id === pid) return D; return null; };
  // two jobs at most: src/twojobs.js
  const two = createTwoJobs({ life: uid => db.lifeGet(uid), send: (C, o) => send(C, o), err: (C, w, m) => err(C, w, m), on: { banker: uid => !!banker.recOf(uid).on || cbn.staff(uid) >= 0, teacher: uid => !!teacher.recOf(uid).on, hotel: uid => !!hoteljob.recOf(uid).on, civil: uid => !!civil.recOf(uid).on,
    bouncer: uid => !!bouncer.recOf(uid).on, nanny: uid => !!nanny.recOf(uid).on, police: uid => !!law.info(uid).cop, agbero: uid => !!(park.member(uid) || {}).on,
    hospital: uid => !!hospjob.recOf(uid).on, store: uid => !!storejob.recOf(uid).on, guard: uid => !!guardjob.recOf(uid).on, football: uid => !!football.recOf(uid).on, office: uid => !!deskjob.recOf(uid).on } });
  const careers = createCareers({ db, work, park, law, now });   // who was first in each career, and who is next (owner's page)
  const pvp = createPvp({ now, log, ctx: { online, send: (C, o) => send(C, o), spend, give, onKo: (A, D) => { integ.add(A.user.id, 'ko'); park.pvpKo(A, D); law.ko(A, D); watch.add(D.user.id, 'down', A.user.name); }, onHit: (A, D) => law.hit(A, D), noRob: A => law.noRob(A), rob: (A, B) => bag.rob(A, B) } });

  const send = (C, o) => { if (C.ws.open) C.ws.send(JSON.stringify(o)); };
  const err = (C, w, m) => send(C, { t: 'err', w, m });
  const ok = (C, w, m) => send(C, { t: 'ok', w, m });

  function maskEmail(e) { if (!e) return ''; const [a, b] = e.split('@'); return (a.length <= 2 ? a[0] + '*' : a.slice(0, 2) + '*'.repeat(Math.min(6, a.length - 2))) + '@' + b; }
  function parseLook(s) { try { const o = typeof s === 'string' ? JSON.parse(s) : s; if (!o || typeof o !== 'object') return null; return lookOk(o); } catch (e) { return null; } }
  function lookOk(o) {
    if (!o || typeof o !== 'object') return null;
    const c = LOOK_IDS.test(o.c) ? o.c : null, f = Number.isInteger(o.f) && o.f >= -1 && o.f < 62 ? o.f : 0, g = o.g === 'f' ? 'f' : 'm';
    const k = Number.isInteger(o.k) && o.k >= 0 && o.k < 7 ? o.k : -1;   // skin tone (-1: the person's own)
    const h = typeof o.h === 'string' && /^[a-z0-9_]{2,24}$/.test(o.h) ? o.h : '';   // a hairstyle from the salon
    const z = typeof o.z === 'string' && /^[a-z]{2,10}$/.test(o.z) ? o.z : '';   // body type ('' = as made)
    const d = typeof o.d === 'string' && /^[a-z]{3,12}\.[0-5]\.[0-59]$/.test(o.d) && MEN_WEAR.has(o.d.split('.')[0]) === (g === 'm') ? o.d : '';   // a gown (or a man's outfit) from the royal collection: which one, its colour, its umbrella
    const jw = jewelsWorn(o.jw, (id, m, J) => J.who === 'b' || J.who === g);   // the watch and the jewellery
    return c ? { c, f, g, k, h, z, ...(d ? { d } : {}), ...(jw ? { jw } : {}), ...(g === 'f' && typeof o.nl === 'string' && NAIL.test(o.nl) ? { nl: o.nl } : {}), ...(shoeWorn(o.fs, g) ? { fs: o.fs } : {}), ...(lookWorn(o.fc, g) ? { fc: o.fc } : {}) } : null;   // (nl: her nails)
  }

  // ---- signing in
  async function signIn(C, u, tok) {
    if (!C.ws.open) return;   // the line went while the password was checked
    const t = now();
    if (!tok) { tok = newToken(); db.addSession(tokenHash(tok), u.id, t); }
    const old = online.get(u.id);
    if (old && old !== C) { send(old, { t: 'kick', m: 'You signed in on another phone or tab.' }); leaveWorld(old); old.ws.close(4001, 'signed in elsewhere'); }
    if (C.user && C.user.id !== u.id) leaveWorld(C);
    C.user = { id: u.id, name: u.name, email: u.email || '' };
    const fresh = db.userById(u.id) || u;   // read again: the phone that was just signed out has saved its money by now
    C.cash = whole(fresh.cash); C.dsum = 0; C.held = 0; C.dirty = false; C.earn = new Bucket(EARN_CAP, EARN_RATE); C.cseq = 0;
    C.tok = tok; C.th = tokenHash(tok);
    online.set(u.id, C);
    const look = parseLook(u.look);
    C.p = { id: nextId++, name: u.name, look, lv: 0, x: 0, y: 0, z: 0, r: 0, a: 'i', s: 0, v: '', vc: '', q: 0, h: 1, ver: 0, has: false, bd: park.badge(u.id), rk: 0 };
    C.seen = new Map();
    db.seen(u.id, t);
    civil.before(u.id); const life = db.lifeGet(u.id);
    starts.seat(C, life || {}); starts.arrived(C);
    if (life) { C.p.rk = rankOf(life.cr); C.p.jb = jbOf(u.id, life); C.p.sm = life.dirt >= 1 ? 1 : 0; }
    send(C, { t: 'me', tok, id: C.p.id, uid: u.id, name: u.name, cash: C.cash, email: maskEmail(u.email), look, life, gift: db.giftOf(u.id) || undefined, ...counts() });
    storejob.hello(C);
    watch.hello(C); contacts.hello(C); chatrooms.hello(C); dm.hello(C); groups.hello(C); meet.hello(C); biz.hello(C); friends.hello(C); visits.hello(C); homes.hello(C); park.hello(C); pvp.hello(C); law.hello(C); bank.hello(C); banker.hello(C); hoteljob.hello(C); integ.hello(C); civil.hello(C); two.tell(C); bouncer.hello(C); football.hello(C); teacher.hello(C); hospjob.hello(C); nanny.hello(C); cbn.hello(C); love.hello(C); yahoo.hello(C); politics.hello(C); rich.hello(C); school.hello(C); services.hello(C); work.hello(C); mega.hello(C); jets.hello(C); yachts.hello(C); gold.hello(C); resto.hello(C); deal.hello(C); bag.hello(C); dance.hello(C); craft.hello(C); daily.hello(C);
    guardjob.hello(C); deskjob.hello(C);
    log('in', u.name, online.size);
  }
  function leaveWorld(C) {
    if (!C.user) return;
    biz.bye(C); teacher.bye(C); deskjob.bye(C); nanny.bye(C); flushCash(C); watch.bye(C); careers.see(C.user.id); rich.look(C); rich.save(C);
    const uid = C.user.id, nm = C.user.name, hm = (C.p && C.p.hm) || ''; let gone = false;
    if (online.get(uid) === C) { chatrooms.bye(C); online.delete(uid); gone = true; football.bye(uid); dm.bye(uid); daily.bye(C); craft.bye(uid); }
    C.user = null; if (gone) { friends.bye(uid); visits.bye(uid, nm, hm); homes.bye(uid); } C.p = null; C.seen = null;
  }

  const MAIL_USED = 'That email has an account already. Sign in with it.';
  // the player as they typed it: a name, or an email that belongs to one account only (old accounts may share one: those use the name)
  function who(t) { t = String(t || '').trim().slice(0, 120); if (!t.includes('@')) return db.user(t.slice(0, 32)); const L = db.byEmail(t); return L.length === 1 ? L[0] : null; }
  // is this name (or this email) free? asked while they fill the form
  function check(C, m) {
    if (!L.ipChk.take(C.ip)) return send(C, { t: 'chk', ok: 1 });   // too many questions: the form goes on, and `reg` looks again
    if (m.e !== undefined) { const [e, bad] = checkEmail(m.e); return send(C, { t: 'chk', k: 'e', v: String(m.e).slice(0, 120), ...(bad ? { m: bad } : db.byEmail(e).length ? { m: MAIL_USED, used: 1 } : { ok: 1 }) }); }
    const v = String(m.u || '').slice(0, 32), [n, bad] = checkName(v); if (bad) return send(C, { t: 'chk', k: 'u', v, m: bad });
    if (!db.user(n)) return send(C, { t: 'chk', k: 'u', v, ok: 1 });
    const s = [], b = n.slice(0, 12); for (const x of ['_Lagos', '_9ja', ...Array.from({ length: 12 }, () => String(10 + Math.floor(Math.random() * 989)))]) { const q = (x.length > 4 ? n.slice(0, 10) : b) + x; if (s.length < 3 && !db.user(q) && !checkName(q)[1]) s.push(q); }
    send(C, { t: 'chk', k: 'u', v, m: 'That name is taken.', s });
  }
  async function register(C, m) {
    if (!L.ipReg.take(C.ip)) return err(C, 'reg', 'Too many new accounts from here. Try again later.');
    const no = (f, t) => send(C, { t: 'err', w: 'reg', m: t, f });   // f: which box it is about (u name, p password, e email)
    const [name, e1] = checkName(m.u); if (e1) return no('u', e1);
    const e2 = checkPassText(m.p, name); if (e2) return no('p', e2);
    const [email, e3] = checkEmail(m.e); if (e3) return no('e', e3);   // every account has an email now, and an email has one account
    const taken = () => db.user(name) ? (no('u', 'That name is taken. Try another one.'), true) : db.byEmail(email).length ? (no('e', MAIL_USED), true) : false;
    if (taken()) return;
    const { salt, hash } = await hashPass(m.p);
    if (taken()) return;
    const life = credCap(lifeOk(m.life, now()), null, now());   // the life you lived as a guest comes with you (and the money, up to a limit)
    const cash = life ? Math.max(0, Math.min(START_MAX, Math.floor(+m.cash || 0))) : START_CASH, all = cash + WELCOME;
    const look = lookOk(m.look);
    const id = db.addUser({ name, salt, hash, email, now: now(), cash: all, look: look ? JSON.stringify(look) : null });
    db.log(id, now(), cash, 0, cash, 'start'); db.log(id, now(), WELCOME, 0, all, 'gift'); db.giftAdd(id, WELCOME);
    if (life) db.lifePut(id, life);
    if (m.dob) love.setDob(id, m.dob);   // only the day they turn 18 is kept
    log('new account', name);
    await signIn(C, db.userById(id));
  }
  async function login(C, m) {
    const u = who(m.u), key = u ? u.name.toLowerCase() : String(m.u || '').toLowerCase().slice(0, 120);   // (one count for the account, whether they type the name or the email)
    if (!L.ipLogin.take(C.ip) || !L.nameLogin.take(key)) return err(C, 'login', 'Too many tries. Wait a few minutes and try again.');
    const good = u ? await checkPass(String(m.p || '').slice(0, 200), u.salt, u.hash) : (await hashPass('x'), false);   // same time either way
    if (!good) return err(C, 'login', String(m.u || '').includes('@') ? 'Wrong email or password. You can also use your player name.' : 'Wrong name or password.');
    { const why = db.blocked(u, now()); if (why) return err(C, 'login', why); }
    await signIn(C, u);
  }
  async function hello(C, m) {
    if (!L.ipHi.take(C.ip)) return;
    if (m.v !== PROTO) return send(C, { t: 'old', m: 'A new version of the game is out. Reload the page.' });
    if (typeof m.tok === 'string' && m.tok.length > 20 && m.tok.length < 100) {
      const th = tokenHash(m.tok), s = db.session(th), t = now();
      if (s && !db.blocked(s, t) && s.sseen > t - SESSION_DAYS * 864e5) { db.touchSession(th, t); return signIn(C, s, m.tok); }
      if (s) db.dropSession(th);
      return send(C, { t: 'guest', m: 'Please sign in again.' });
    }
    send(C, { t: 'guest', ...counts() });
  }
  async function forgot(C, m) {
    if (!L.ipForgot.take(C.ip)) return err(C, 'forgot', 'Too many tries. Try again in an hour.');
    if (!mail.on) return err(C, 'forgot', 'Password reset by email is not switched on yet. Ask in the game’s group for help.');
    const u = who(m.u);
    if (u && u.email && !u.banned) {
      const code = newCode(); db.setReset(u.id, codeHash(code), now() + 15 * 60e3);
      mail.send(u.email, u.name, code).catch(e => log('mail failed', e.message));
    }
    ok(C, 'forgot', 'If that account has an email, a 6-digit code is on its way. It works for 15 minutes.');
  }
  async function reset(C, m) {
    if (!L.ipLogin.take(C.ip)) return err(C, 'reset', 'Too many tries. Wait a few minutes and try again.');
    const u = who(m.u); const r = u && db.reset(u.id);
    if (!u || !r || r.exp < now() || r.tries >= 5) return err(C, 'reset', 'That code is wrong or too old. Ask for a new one.');
    db.tryReset(u.id);
    if (!Buffer.from(r.ch).equals(codeHash(String(m.code || '').trim()))) return err(C, 'reset', 'That code is wrong or too old. Ask for a new one.');
    const e2 = checkPassText(m.p, u.name); if (e2) return err(C, 'reset', e2);
    const { salt, hash } = await hashPass(m.p);
    db.setPass(u.id, salt, hash); db.dropSessions(u.id); db.dropReset(u.id);
    await signIn(C, db.userById(u.id));
    ok(C, 'reset', 'New password saved.');
  }
  async function changePass(C, m) {
    const u = db.userById(C.user.id);
    if (!L.nameLogin.take(u.name.toLowerCase())) return err(C, 'pw', 'Too many tries. Wait a few minutes.');
    if (!await checkPass(String(m.old || '').slice(0, 200), u.salt, u.hash)) return err(C, 'pw', 'Your old password is not right.');
    const e2 = checkPassText(m.p, u.name); if (e2) return err(C, 'pw', e2);
    const { salt, hash } = await hashPass(m.p);
    db.setPass(u.id, salt, hash); db.dropSessions(u.id);
    const tok = newToken(); db.addSession(tokenHash(tok), u.id, now()); C.tok = tok; C.th = tokenHash(tok);
    send(C, { t: 'tok', tok }); ok(C, 'pw', 'New password saved. Other phones are signed out.');
  }

  async function deleteAccount(C, m) {
    const u = db.userById(C.user.id); if (!u) return;
    if (!L.nameLogin.take(u.name.toLowerCase())) return err(C, 'del', 'Too many tries. Wait a few minutes.');
    if (!await checkPass(String(m.p || '').slice(0, 200), u.salt, u.hash)) return err(C, 'del', 'Your password is not right.');
    flushCash(C); if (biz.flush) biz.flush(); if (park.flush) park.flush();
    leaveWorld(C); C.tok = C.th = null;
    db.deleteUser(u.id); log('account deleted', u.name);
    send(C, { t: 'out', gone: 1 });
  }

  // ---- in the world
  function move(C, m) {
    const P = C.p;
    if (m.h) { if (!P.h) { P.h = 1; P.ver++; } return; }
    if (!num(m.x, 20000) || !num(m.z, 20000) || !num(m.y, 2000) || !num(m.r, 1e4) || !num(m.s, 500)) return;
    let a = typeof m.a === 'string' && /^[a-z0-9_]{1,8}$/.test(m.a) ? m.a : 'i'; if (/^d\d+$/.test(a) && !dance.may(C.user.id, a)) a = 'i';   // only the dance moves they really have
    const v = typeof m.v === 'string' && /^[a-z0-9_]{0,12}$/.test(m.v) ? m.v : '';
    const vc = typeof m.vc === 'string' && /^#[0-9a-f]{3,8}$/i.test(m.vc) ? m.vc : '';
    const q = Number.isInteger(m.q) ? m.q & 0xffff : 0;
    // inside a building: the room and its branch (positions are then the room's own); riding in a friend's motor: their number
    const inn = typeof m.in === 'string' && /^[A-Za-z0-9_@,.:' -]{1,48}$/.test(m.in) ? m.in : '';
    const yd = inn ? 0 : ydOf(m.yd), pb = inn ? pubOf(m.pb) : 0;   // a public place, made for this many people
    let rd = 0; if (Number.isInteger(m.rd) && m.rd > 0 && m.rd !== P.id) { const D = byPid(m.rd); if (D && friends.are(C.user.id, D.user.id)) rd = m.rd; }
    // at home in their own house: their friends hear it, so they can come in (told at most once a second)
    const hm = m.hm === 1 ? roomBase(inn) : ''; if (hm !== (P.hm || '') && now() - (P.hmT || 0) > 1000) { P.hm = hm; P.hmT = now(); friends.home(C); visits.moved(C); }
    const x = r2(m.x), y = r2(m.y), z = r2(m.z), r = r3(m.r), sp = Math.round(m.s * 10) / 10;
    if (P.has && !P.h && P.x === x && P.y === y && P.z === z && P.r === r && P.s === sp && P.a === a && P.v === v && P.vc === vc && P.q === q && (P.in || '') === inn && (P.rd | 0) === rd && (P.pb | 0) === pb && (P.yd | 0) === yd) return;   // nothing new: nothing to send on
    P.x = x; P.y = y; P.z = z; P.r = r; P.s = sp; P.a = a; P.v = v; P.vc = vc; P.q = q; if (!inn) { P.ox = x; P.oz = z; } const wasIn = P.in || ''; P.in = inn; P.pb = pb; P.yd = yd; if (wasIn !== inn) chatrooms.moved(C); P.rd = rd; P.h = 0; P.has = true; P.ver++;
  }
  function say(C, m) {
    const P = C.p, all = m.ch === 'a'; if (P && inHotel(P.in)) return err(C, 'say', 'No chat inside the hotel. Send a face instead.');
    C.chat = C.chat || new Bucket(4, .4); C.chatAll = C.chatAll || new Bucket(2, .1);
    if (!(all ? C.chatAll : C.chat).take()) return err(C, 'say', all ? 'Wait a little before you talk to all Lagos again.' : 'Slow down small.');
    const text = cleanChat(m.m); if (!text) return;
    if (dm.quiet(C.user.id)) return err(C, 'say', 'You are on quiet. Change "Who can message me" to talk.');   // quiet: they hear nobody, so they do not talk either
    dm.heard(C.user.id, text);
    const out = JSON.stringify({ t: 'say', i: P.id, n: P.name, m: text, ch: all ? 'a' : 'n', c: (P.look && P.look.c) || undefined });
    for (const D of online.values()) {
      if (!D.p || (D !== C && dm.deaf(D.user.id, C.user.id))) continue;
      if (all || D === C || (P.has && D.p.has && (P.in || '') === (D.p.in || '') && (!P.in || (D.seen && D.seen.has(P.id))) && Math.hypot(D.p.x - P.x, D.p.z - P.z) <= NEAR_CHAT)) D.ws.send(out);   // in a building: only those who see you there
    }
  }
  // the oga of the area: a player of your hustle who is an oga (rank 4 and up) within 600 m takes a part of what your
  // work pays (10%, 5% from the third rank; an oga pays nobody). Only work money counts (the game marks it: m.j).
  const OGA_R = 600, OGA_CUT = [.1, .1, .05];
  function ogaCut(C, n, job) {
    const [j, r] = String((C.p && C.p.jb) || '').split(':'), rk = +r || 0;
    if (!j || j !== job || j === 'football' || j === 'banker' || j === 'hotel' || j === 'civil' || j === 'bouncer' || j === 'teacher' || j === 'store' || j === 'hospital' || j === 'office' || j === 'nanny' || j === 'prin' || rk >= 3 || !(n >= 100) || !C.p.has) return 0;
    let best = null;
    for (const D of online.values()) {
      if (D === C || !D.p || !D.p.has || !D.user) continue;
      const [dj, dr] = String(D.p.jb || '').split(':'), drk = +dr || 0; if (dj !== j || drk < 3) continue;
      const d = Math.hypot(D.p.x - C.p.x, D.p.z - C.p.z); if (d > OGA_R) continue;
      if (!best || drk > best.r || (drk === best.r && d < best.d)) best = { D, r: drk, d };
    }
    if (!best) return 0;
    const cut = Math.min(C.cash, Math.round(n * OGA_CUT[rk] / 10) * 10); if (!(cut > 0)) return 0;
    C.cash -= cut; give(best.D, cut, 'oga:' + C.user.name);
    send(C, { t: 'oga', n: best.D.user.name, c: cut }); send(best.D, { t: 'ogaget', n: C.user.name, c: cut });
    return cut;
  }
  const lastPay = new Map();   // account -> the last money message taken {e: that page's id, s: its number}, so a resend after a lost line is not counted twice
  const TOK_CAP = 5e7, tokBk = new Map();   // account -> what second-hand sales may still pay today
  function cash(C, m) {
    if (!Number.isInteger(m.d) || m.d > 5e7 || m.d < -1e12 || !m.d) return;   // spending may be big (a house in an estate, a whole estate)
    const seq = Number.isInteger(m.s) ? m.s : 0, ep = typeof m.e === 'string' ? m.e.slice(0, 16) : '';
    const L0 = lastPay.get(C.user.id);
    if (ep && L0 && L0.e === ep && seq <= L0.s) return send(C, { t: '$', n: C.cash, s: L0.s });
    if (ep) lastPay.set(C.user.id, { e: ep, s: seq });
    const held0 = C.held; let d = m.d, named = false;   // d: what really happened (a pocket never goes below zero)
    if (m.d < 0) { C.spent = { n: Math.min(C.cash, -m.d), t: now() }; d = -Math.min(C.cash, -m.d); rich.paid(C, -d); C.cash += d; if (d) watch.paid(C, m.w, d); }
    else if (m.j === 'tok') {   // furniture sold second-hand on Tokunbo Market: its own allowance (one big piece is more than the street allowance), no oga, no tax
      let b = tokBk.get(C.user.id); if (!b) tokBk.set(C.user.id, b = new Bucket(TOK_CAP, TOK_CAP / 86400)); const g = b.takeUpTo(m.d, now()); C.held += m.d - g; C.cash += g; if (g < m.d) log('held', C.user.name, m.d - g);
    } else { const g = C.earn.takeUpTo(m.d, now()); C.held += m.d - g; C.cash += g; if (g < m.d) log('held', C.user.name, m.d - g); if (typeof m.j === 'string' && g > 0) { const [j, k] = Object.hasOwn(JOINED, m.j) ? JOINED[m.j] : [m.j.slice(0, 16), 1]; named = true; watch.paid(C, 'Work: ' + j, g, C.held - held0); const o = ogaCut(C, g, j); if (o) { C.dsum -= o; watch.paid(C, 'Oga took a part', -o); } const b = C.cash; bank.loanCut(C, g); if (C.cash < b) watch.paid(C, 'Bank loan paid back', C.cash - b); politics.tax(C, g, j); work.did(C, j, g, k); daily.paid(C, g); } }
    if (m.d > 0 && !named) watch.paid(C, m.j === 'tok' ? 'Sold second-hand' : m.w, d - (C.held - held0), C.held - held0);
    C.dsum += d; C.dirty = true; C.cseq = seq;
    send(C, { t: '$', n: C.cash, s: seq });
  }
  function setLife(C, m) {
    if (C.lifeHold && now() < C.lifeHold) return; C.lifeLim = C.lifeLim || new Bucket(6, .5); if (!C.lifeLim.take()) return;
    const was = db.lifeGet(C.user.id), d = work.fixLife(C.user.id, credCap(lifeOk(m.d, now()), was, now())); if (d && !d.cars && was && Array.isArray(was.cars)) d.cars = was.cars; if (d && !d.sp && was && was.sp) Object.assign(d, { sp: was.sp, sb: was.sb, sl: was.sl }); if (d)   // (nor the first home) // (an old page that does not know the cars must not wipe them)
      db.lifePut(C.user.id, d);
    if (d) { starts.seat(C, d); homes.sync(C.user.id, d); }
    if (d && C.p) { const r = rankOf(d.cr), jb = jbOf(C.user.id, d), sm = d.dirt >= 1 ? 1 : 0; if (C.p.rk !== r || (C.p.jb || '') !== jb || (C.p.sm | 0) !== sm) { C.p.rk = r; C.p.jb = jb; C.p.sm = sm; C.p.lv++; C.p.ver++; } }   // sm: they smell (everybody near sees the flies)
  }
  function setLook(C, m) {
    const look = lookOk(m); if (!look) return;
    C.p.look = look; C.p.lv++; C.p.ver++;
    db.setLook(C.user.id, JSON.stringify(look));
  }
  function setEmail(C, m) {
    const [email, e] = checkEmail(m.e); if (e) return err(C, 'email', e);
    if (db.byEmail(email).some(u => u.id !== C.user.id)) return err(C, 'email', 'That email is on another account. Use a different one.');
    db.setEmail(C.user.id, email); C.user.email = email;
    send(C, { t: 'email', email: maskEmail(email) });
    ok(C, 'email', 'Email saved. You can sign in with it now.');
  }
  function logout(C) {
    if (C.th) db.dropSession(C.th);
    leaveWorld(C); C.tok = C.th = null;
    send(C, { t: 'out' });
  }

  function flushCash(C) {
    if (!C.user || !C.dirty) return;
    const t = now(); db.setCash(C.user.id, C.cash, t); watch.flush(C, t);
    C.dsum = 0; C.held = 0; C.dirty = false;
  }

  // ---- the line from each phone
  const PRE = { hi: hello, reg: register, chk: check, login, forgot, reset };
  function bz(C, m) {
    C.bzLim = C.bzLim || new Bucket(12, 3); if (!C.bzLim.take()) return;
    if (typeof m.id !== 'string' || typeof m.a !== 'string') return;
    biz.handle(C, m);
  }
  function mk(C, m) { C.bzLim = C.bzLim || new Bucket(12, 3); if (!C.bzLim.take()) return; if (typeof m.a === 'string') biz.market(C, m); }
  function pk(C, m) { C.pkLim = C.pkLim || new Bucket(10, 2); if (!C.pkLim.take()) return; if (typeof m.a === 'string') park.handle(C, m); }
  function hit(C, m) { C.hitLim = C.hitLim || new Bucket(8, 4); if (!C.hitLim.take()) return; pvp.hit(C, m); }
  function evMsg(C, m) { watch.handle(C, m); }
  function lawMsg(C, m) { C.lawLim = C.lawLim || new Bucket(10, 2); if (!C.lawLim.take()) return; if (typeof m.a === 'string') law.handle(C, m); }
  // the bandit convoy stopped (all eight down): ₦3,000,000 from the state, at most once in BND_GAP for a player
  const bndLast = new Map();
  function bnd(C) { const t = now(), L = bndLast.get(C.user.id) || 0; if (t - L < BND_GAP) return send(C, { t: 'note', m: 'The reward for the bandits is still being processed.' });
    bndLast.set(C.user.id, t); give(C, BND_PAY, 'bandits'); log('bandits', C.user.name, BND_PAY); }
  function pol(C, m) { C.polLim = C.polLim || new Bucket(30, 2); if (!C.polLim.take()) return; if (typeof m.a === 'string') politics.handle(C, m); }
  function yh(C, m) { C.yhLim = C.yhLim || new Bucket(6, .5); if (!C.yhLim.take()) return; if (typeof m.a === 'string') yahoo.handle(C, m); }
  function rom(C, m) { C.romLim = C.romLim || new Bucket(8, 1); if (!C.romLim.take()) return; if (typeof m.a === 'string') love.handle(C, m); }
  function cb(C, m) { C.cbLim = C.cbLim || new Bucket(8, 1); if (!C.cbLim.take()) return; if (typeof m.a === 'string') cbn.handle(C, m); }
  function tch(C, m) { C.tchLim = C.tchLim || new Bucket(12, 2); if (!C.tchLim.take()) return; if (typeof m.a === 'string') teacher.handle(C, m); }
  function nny(C, m) { C.nnyLim = C.nnyLim || new Bucket(12, 2); if (!C.nnyLim.take()) return; if (typeof m.a === 'string') nanny.handle(C, m); }
  function bkr(C, m) { C.bkrLim = C.bkrLim || new Bucket(8, 1); if (!C.bkrLim.take()) return; if (typeof m.a === 'string') banker.handle(C, m); }
  function hsp(C, m) { C.hspLim = C.hspLim || new Bucket(8, 1); if (!C.hspLim.take()) return; if (typeof m.a !== 'string') return;
    if (m.a === 'start' && deskjob.today(C.user.id, 'medicine')) return err(C, 'hsp', 'You have worked at the clinic today. Come to the hospital tomorrow.');   // (one doctor, one day)
    hospjob.handle(C, m); }
  function dsk(C, m) { C.dskLim = C.dskLim || new Bucket(8, 1); if (!C.dskLim.take()) return; if (typeof m.a === 'string') deskjob.handle(C, m); }
  function htl(C, m) { C.htlLim = C.htlLim || new Bucket(8, 1); if (!C.htlLim.take()) return; if (typeof m.a === 'string') hoteljob.handle(C, m); }
  function sto(C, m) { C.stoLim = C.stoLim || new Bucket(8, 1); if (!C.stoLim.take()) return; if (typeof m.a === 'string') storejob.handle(C, m); }  function gov(C, m) { C.govLim = C.govLim || new Bucket(10, 1); if (!C.govLim.take()) return; if (m.a === 'ack') { C.lifeHold = 0; return; } if (typeof m.a === 'string') civil.handle(C, m); }
  function ig(C, m) { C.igLim = C.igLim || new Bucket(12, 1); if (!C.igLim.take()) return; if (typeof m.a === 'string') integ.handle(C, m); }
  function bnc(C, m) { C.bncLim = C.bncLim || new Bucket(8, 1); if (!C.bncLim.take()) return; if (typeof m.a === 'string') bouncer.handle(C, m); }
  function grd(C, m) { C.grdLim = C.grdLim || new Bucket(8, 1); if (!C.grdLim.take()) return; if (typeof m.a === 'string') guardjob.handle(C, m); }
  function fr(C, m) { C.frLim = C.frLim || new Bucket(10, 1); if (!C.frLim.take()) return err(C, 'fr', 'Slow down small.'); if (typeof m.a === 'string') friends.handle(C, m); }
  function vs(C, m) { C.vsLim = C.vsLim || new Bucket(12, 1); if (!C.vsLim.take()) return; if (typeof m.a === 'string') visits.handle(C, m); }
  function hm(C, m) { C.hmLim = C.hmLim || new Bucket(14, 1); if (!C.hmLim.take()) return; if (typeof m.a === 'string') homes.handle(C, m); }
  function bk(C, m) { C.bkLim = C.bkLim || new Bucket(10, 2); if (!C.bkLim.take()) return; if (typeof m.a === 'string') bank.handle(C, m); }
  function mg(C, m) { C.mgLim = C.mgLim || new Bucket(8, 1); if (!C.mgLim.take()) return; if (typeof m.a === 'string') mega.handle(C, m); }
  function yt(C, m) { C.ytLim = C.ytLim || new Bucket(8, 1); if (!C.ytLim.take()) return; if (typeof m.a === 'string') yachts.handle(C, m); }
  function jt(C, m) { C.jtLim = C.jtLim || new Bucket(8, 1); if (!C.jtLim.take()) return; if (typeof m.a === 'string') jets.handle(C, m); }
  function wk(C, m) { C.wkLim = C.wkLim || new Bucket(8, 1); if (!C.wkLim.take()) return; if (typeof m.a === 'string') work.handle(C, m); }
  function cr(C, m) { C.crLim = C.crLim || new Bucket(10, 2); if (!C.crLim.take()) return; if (typeof m.a === 'string') craft.handle(C, m); }
  function dy(C, m) { C.dyLim = C.dyLim || new Bucket(8, 1); if (!C.dyLim.take()) return; if (typeof m.a === 'string') daily.handle(C, m); }
  function sv(C, m) { C.svLim = C.svLim || new Bucket(10, 2); if (!C.svLim.take()) return; if (typeof m.a === 'string') services.handle(C, m); }
  function gc(C, m) { C.gcLim = C.gcLim || new Bucket(12, 2); if (!C.gcLim.take()) return; if (typeof m.a === 'string') chatrooms.handle(C, m); }
  function nw(C, m) { C.nwLim = C.nwLim || new Bucket(10, .5); if (!C.nwLim.take()) return; if (typeof m.a === 'string') contacts.handle(C, m); }
  function dmsg(C, m) { C.dmLim = C.dmLim || new Bucket(14, 3); if (!C.dmLim.take()) return; if (typeof m.a === 'string') dm.handle(C, m); }
  function grp(C, m) { C.grLim = C.grLim || new Bucket(14, 3); if (!C.grLim.take()) return; if (typeof m.a === 'string') groups.handle(C, m); }
  function gw(C, m) { C.gwLim = C.gwLim || new Bucket(10, 2); if (!C.gwLim.take()) return; if (typeof m.a === 'string') gold.handle(C, m); }
  function bg(C, m) { C.bgLim = C.bgLim || new Bucket(10, 2); if (!C.bgLim.take()) return; if (typeof m.a === 'string') bag.handle(C, m); }
  function dn(C, m) { C.dnLim = C.dnLim || new Bucket(16, 4); if (!C.dnLim.take()) return; if (typeof m.a === 'string') dance.handle(C, m); }
  function rs(C, m) { C.rsLim = C.rsLim || new Bucket(12, 3); if (!C.rsLim.take()) return; if (typeof m.a === 'string') resto.handle(C, m); }
  function dl(C, m) { C.dlLim = C.dlLim || new Bucket(10, 2); if (!C.dlLim.take()) return; if (typeof m.a === 'string') deal.handle(C, m); }
  function sch(C, m) { C.schLim = C.schLim || new Bucket(8, 1); if (!C.schLim.take()) return; if (typeof m.a === 'string') school.handle(C, m); }
  function rch(C, m) { C.rchLim = C.rchLim || new Bucket(8, 1); if (!C.rchLim.take()) return; rich.handle(C, m); }
  // a face over your head, inside a hotel: everybody who sees you there sees it
  function faceOut(C, m) {
    const P = C.p; if (!P || !P.has || P.h || !inHotel(P.in) || !Number.isInteger(m.k) || m.k < 0 || m.k >= FACES) return;
    C.face = C.face || new Bucket(5, .7); if (!C.face.take() || dm.quiet(C.user.id)) return;
    const out = JSON.stringify({ t: 'face', i: P.id, k: m.k });
    for (const D of online.values()) if (D !== C && D.user && D.p && D.p.in === P.in && D.seen && D.seen.has(P.id) && !dm.deaf(D.user.id, C.user.id)) D.ws.send(out);
  }
  function fbl(C, m) { C.fblLim = C.fblLim || new Bucket(8, 1); if (!C.fblLim.take()) return; if (typeof m.a === 'string') football.handle(C, m); }
  function fbi(C, m) { C.fbiLim = C.fbiLim || new Bucket(30, 20); if (C.fbiLim.take()) football.press(C, m); }   // what the player presses in a match
  const IN = { sto, fbl, fbi, two: (C, m) => { C.twoLim = C.twoLim || new Bucket(6, 1); if (C.twoLim.take()) two.handle(C, m, (D, o) => IN[o.t](D, o)); }, bkr, htl, hsp, dsk, gov, ig, bnc, nny, face: faceOut, tch, nw, gc, lo: meet.handle, dm: dmsg, gr: grp, gw, rs, dl, bg, dn, rich: rch, sch, sv, cr, dy, wk, mg, jt, yt, p: move, say, $: cash, life: setLife, look: setLook, email: setEmail, pw: changePass, del: deleteAccount, out: logout, bz, mk, pk, hit, law: lawMsg, ev: evMsg, bk, cbn: cb, rom, yh, pol, bnd, fr, vs, hm, gift: C => db.giftTold(C.user.id) };
  IN.grd = grd;
  const SLOW = new Set(['hi', 'reg', 'login', 'forgot', 'reset', 'pw', 'del']);   // these wait on password hashing: one at a time
  function join(ws, ip) {
    const C = { ws, ip, user: null, p: null, seen: null, msgs: new Bucket(60, 30), bad: 0, t0: now(), busy: false };
    conns.add(C);
    ws.on('message', async text => {
      if (!C.msgs.take()) { if (++C.bad > 200) ws.close(1008, 'too many messages'); return; }
      let m; try { m = JSON.parse(text); } catch (e) { return; }
      if (!m || typeof m !== 'object' || typeof m.t !== 'string') return;
      const fn = PRE[m.t] || (C.user && IN[m.t]); if (!fn) return;
      try {
        if (SLOW.has(m.t)) { if (C.busy) return; C.busy = true; try { await fn(C, m); } finally { C.busy = false; } }
        else if (!C.user) fn(C, m); else if (!two.stop(C, m)) { fn(C, m); if (C.user) two.after(C, m); }
      } catch (e) { log('error', m.t, e && e.stack || e); err(C, m.t, 'Something went wrong. Try again.'); }
    });
    ws.on('close', () => { try { leaveWorld(C); } catch (e) { log('error', 'leave', e && e.stack || e); if (C.user && online.get(C.user.id) === C) online.delete(C.user.id); } conns.delete(C); });
    return C;
  }

  // ---- ten times a second: what each player can see
  let dnT = 0;
  function tick() {
    if (now() - dnT >= 500) { dnT = now(); dance.tick(); }
    const grid = new Map(), key = (i, j) => i * 65536 + j;
    for (const C of online.values()) {
      const P = C.p; if (!P || P.h || !P.has || P.in) continue;
      const k = key(Math.floor(P.x / CELL), Math.floor(P.z / CELL)); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(P);
    }
    const copies = rooms.sort(online.values(), friends.are);
    for (const C of online.values()) {
      const V = C.p; if (!V || !C.ws.open) continue;
      if (C.ws.backlog > 64 * 1024) continue;          // a slow line: skip a beat
      let near = [];
      if (V.has && !V.h && !V.in) {
        const ci = Math.floor(V.x / CELL), cj = Math.floor(V.z / CELL);
        for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) {
          const a = grid.get(key(i, j)); if (!a) continue;
          for (const Q of a) { if (Q === V || V.yd && Q.yd === V.yd && Q.gn !== V.gn) continue; const d = Math.hypot(Q.x - V.x, Q.z - V.z); if (d <= SEE || (d <= KEEP && C.seen.has(Q.id))) near.push([d, Q]); }
        }
        if (near.length > MAX_SEEN) { const w = x => x[0] - (C.seen.has(x[1].id) ? 12 : 0); near.sort((a, b) => w(a) - w(b)); near.length = MAX_SEEN; }
      }
      // friends: always, anywhere in Lagos (outside), or in the same building with you; in a building the space left goes to others (rooms.js)
      if (V.has && !V.h && C.user) {
        const have = new Set(near.map(x => x[1]));
        for (const fid of friends.set(C.user.id)) {
          const D = online.get(fid), Q = D && D.p; if (!Q || !Q.has || Q.h || have.has(Q)) continue;
          if ((Q.in || '') !== (V.in || '')) continue;
          near.push([Math.hypot(Q.x - V.x, Q.z - V.z), Q]); have.add(Q);
        }
        const G = V.in && copies.get(V);
        if (G) for (const D of G.list) { if (near.length >= G.cap - 1) break; const Q = D.p; if (Q === V || have.has(Q)) continue; near.push([Math.hypot(Q.x - V.x, Q.z - V.z), Q]); }
      }
      const S = C.seen, ids = new Set(), j = [], p = [], l = [];
      for (const [, Q] of near) {
        ids.add(Q.id); let s = S.get(Q.id);
        if (!s || s.lv !== Q.lv) { j.push({ i: Q.id, n: Q.name, c: Q.look && Q.look.c, f: Q.look ? Q.look.f : 0, g: Q.look ? Q.look.g : 'm', k: Q.look && Number.isInteger(Q.look.k) ? Q.look.k : -1, h: (Q.look && Q.look.h) || '', z: (Q.look && Q.look.z) || '', d: (Q.look && Q.look.d) || '', jw: (Q.look && Q.look.jw) || '', nl: (Q.look && Q.look.nl) || '', fs: (Q.look && Q.look.fs) || '', fc: (Q.look && Q.look.fc) || '', b: Q.bd || '', w: Q.ws || 0, rk: Q.rk || 0, jb: Q.jb || '', sm: Q.sm | 0, pt: Q.pt || '', po: Q.po || '', rt: Q.rt | 0, ed: Q.ed || '', bg: Q.bg || '', ...(Q.sn ? { sn: Q.sn } : {}) }); if (!s) S.set(Q.id, s = { v: -1, lv: Q.lv }); s.lv = Q.lv; }
        if (s.v !== Q.ver) { p.push([Q.id, Q.x, Q.y, Q.z, Q.r, Q.a, Q.s, Q.v, Q.vc, Q.q, Q.rd | 0, Q.in || '']); s.v = Q.ver; }
      }
      for (const id of S.keys()) if (!ids.has(id)) { l.push(id); S.delete(id); }
      if (j.length || p.length || l.length) { const o = { t: 'w' }; if (j.length) o.j = j; if (p.length) o.p = p; if (l.length) o.l = l; send(C, o); }
    }
  }
  function slow() {   // every 5 s: the count of players, money to disk, dead lines
    const t = now();
    { lastCount = online.size; const o = JSON.stringify({ t: 'n', ...counts() }); for (const C of conns) if (C.ws.open) C.ws.send(o); }
    for (const C of online.values()) flushCash(C); rich.tick(); visits.tick(); chatrooms.tick(); services.tick(); gold.tick(); deal.tick();
    for (const C of conns) if (!C.user && t - C.t0 > 10 * 60e3) C.ws.close(1000, 'idle');
  }
  function pings() { for (const C of conns) { if (!C.ws.alive) { C.ws.close(1001, 'no answer'); continue; } C.ws.ping(); } }
  function prune() { for (const k in L) L[k].prune(); db.pruneSessions(now() - SESSION_DAYS * 864e5); friends.prune(); homes.prune(); dm.prune(); groups.prune(); watch.prune(); for (const C of online.values()) if (C.user) careers.see(C.user.id); }

  let timers = [];
  // one part that fails must not stop the others, or throw every player out: it is written down (once a minute), and tried again next time
  const told = new Map();
  const every = (f, ms) => setInterval(() => { try { f(); } catch (e) { const k = String(e && e.message), t = now(); if (!(t - told.get(k) < 60e3)) { told.set(k, t); if (told.size > 200) told.clear(); log('error', 'timer', e && e.stack || e); } } }, ms);
  return {
    join,
    start() {
      let bt = now();
      timers = [every(() => football.tick(), 33), every(tick, TICK), every(slow, 5000), every(pings, 25000), every(prune, 10 * 60e3),
        every(() => { const t = now(); biz.tick((t - bt) / 1000); bt = t; }, 5000), every(() => biz.flush(), 15000), every(() => biz.pushAll(), 2000),
        every(() => park.tick(), 1000), every(() => resto.tick(), 1000), every(() => park.flush(), 15000), every(() => law.tick(), 2000), every(() => deskjob.tick(), 2000), every(() => meet.tick(), 2000), every(() => cbn.tick(), 60e3), every(() => civil.tick(), 15e3), every(() => teacher.tick(), 60e3), every(() => school.tick(), 10e3), every(() => work.tick(), 60e3), every(() => daily.tick(), 60e3), every(() => mega.tick(), 5 * 60e3), every(() => jets.tick(), 60e3), every(() => yachts.tick(), 5e3), every(() => love.tick(), LOVE.bondEvery), every(() => politics.tick(), POL.tick)];
    },
    stop() { timers.forEach(clearInterval); timers = []; biz.flush(); park.flush(); for (const C of conns) { flushCash(C); C.ws.close(1012, 'server restarting'); } },
    football,
    biz, park, pvp, law, cbn, banker, hoteljob, hospjob, deskjob, civil, integ, bouncer, teacher, storejob, guardjob, nanny, love, yahoo, politics, friends, dance, dm, contacts, starts, watch, careers,
    tick, slow,
    get online() { return online.size; },
    isOnline: uid => online.has(uid),
    get onlineIds() { return [...online.keys()]; },
    conn: uid => online.get(uid) || null,
    credit, note,
    // the owner moves money: by a difference (give or seize) or to a set figure; works for players online or not
    setCash(uid, { delta, set, why }) {
      const C = online.get(uid), u = db.userById(uid); if (!u) return null;
      const cur = C && C.user ? C.cash : whole(u.cash);
      const next = Math.max(0, Math.min(CASH_MAX, set != null ? Math.round(set) : cur + Math.round(delta || 0))), d = next - cur;
      if (!d) return cur;
      const t = now();
      if (C && C.user) { flushCash(C); C.cash = next; db.setCash(uid, next, t); db.log(uid, t, d, 0, next, why); send(C, { t: '$', n: next, s: C.cseq }); send(C, { t: 'note', m: d > 0 ? `₦${d.toLocaleString('en-NG')} came into your pocket.` : `₦${(-d).toLocaleString('en-NG')} was taken from your pocket.` }); }
      else { db.setCash(uid, next, t); db.log(uid, t, d, 0, next, why); }
      return next;
    },
    kick(uid, why) { const C = online.get(uid); if (!C) return false; send(C, { t: 'kick', m: why || 'Signed out by the server.' }); leaveWorld(C); C.tok = C.th = null; C.ws.close(4002, 'blocked'); return true; },
    get conns() { return conns.size; },
  };
}
