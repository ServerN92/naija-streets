/* ================= Naija Streets online =================
   Sign in with a username and password (an email only if you want a way back in when you forget the password), and
   the other players near you in Lagos are really there: their own person in their own clothes, walking, running,
   jumping, crouching, lying flat, fighting, or riding past on their okada or in their motor, with their name over
   their head. Talk to the people near you (60 m) or to all Lagos. While you are signed in your money is kept on the
   server, so it is the same on every phone and nobody can just type in more.
   The server is server/ (Fly.io). The game passes in `api` (its own functions); this file runs the line to the
   server, the sign-in panel, the chat, and draws the other players. Not signed in: nothing changes, nothing is sent. */

import { face, know } from './chatlook.js?v=1';
const PROTO = 2;
const KEY = 'naija-online', GUEST_CASH = 'naija-cash-guest';
const SEND_MS = 100, DELAY = .2;           // our position ten times a second; the others drawn 0.2 s behind, smoothly
const TAG_FAR = 150, CHAT_MAX = 40;   // a name is read from this far away (m)
const TS = matchMedia && matchMedia('(pointer:coarse)').matches ? 1.2 : 1;   // names a little bigger on phones
const ONCE = new Set(['j', 'jr', 'pu', 'ki', 'hit', 'cl', 'sl', 'y1']);
const CLIP = { i: 'idle', w: 'walk', w2: 'walk2', r: 'run', j: 'jump3', jr: 'jump_run', c: 'cr_idle', cw: 'cr_walk', sl: 'cr_slide', p: 'prone_idle', pc: 'prone_fwd', f: 'fight_idle', pu: 'punch', ki: 'kick', k: 'lie', ph: 'text', hit: 'hit_head', cl: 'vault',
  wt: 'on_wt', ws: 'on_ws', wd: 'on_wd', wc: 'on_wc', si: 'on_sit', ea: 'on_eat', ck: 'on_cook', sw: 'on_sweep', ba: 'on_bath', bd: 'on_bed', s1: 'on_crawl', s2: 'on_tread', q0: 'on_q0', q1: 'on_q1', q2: 'on_q2', q3: 'on_q3', q4: 'on_q4', q5: 'on_q5', q6: 'on_q6', q7: 'on_q7', q8: 'on_q8', q9: 'on_q9', qa: 'on_qa' };   // the on_ moves are made the first time somebody does them (api.extra)
const FALLBACK = { jump3: 'jump', jump_run: 'jump', cr_idle: 'idle', cr_walk: 'walk', cr_slide: 'run', prone_idle: 'lie', prone_fwd: 'lie', vault: 'jump', fight_idle: 'idle', text: 'idle', hit_head: 'idle', punch: 'idle', kick: 'idle', lie: 'idle', walk2: 'walk', run: 'walk' };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const $ = s => document.querySelector(s);

// where the server is: the real one, or (only when the game itself runs on this computer) a test server
function serverUrl() {
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const q = new URLSearchParams(location.search).get('server');
  if (local && q && /^wss?:\/\//.test(q)) return q;
  if (local) return `ws://${location.hostname}:8080/ws`;
  return 'wss://game.naijastreet.app/ws';
}

export function createOnline(api) {
  const { THREE, scene, camera } = api;
  const URL_ = serverUrl();
  const S = { ws: null, st: 'off', want: false, tries: 0, timer: null, me: null, n: 0, c: 0, d: 0, kicked: false, old: false,
    srv: 0, cseq: 0, cpend: [], ep: Math.random().toString(36).slice(2, 10), lastSend: 0, last: null, look: '', panel: false, tab: 'in', busy: false };
  const RS = new Map();   // the other players, by their number on the server
  // friends (the server keeps the list): names in lower case, requests to you and from you
  const FRS = { f: [], in: [], out: [], names: new Set() };
  const has = (L, n) => L.some(x => String(x).toLowerCase() === String(n).toLowerCase());
  const isFr = n => !!n && FRS.names.has(String(n).toLowerCase());
  let saved = null; try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { saved = null; }
  const save = o => { saved = o; try { if (o) localStorage.setItem(KEY, JSON.stringify(o)); else localStorage.removeItem(KEY); } catch (e) { /* private mode */ } };

  // ---- the line to the server
  function connect() {
    if (S.ws || S.old) return;
    clearTimeout(S.timer); S.st = 'connecting'; ui();
    let ws; try { ws = new WebSocket(URL_); } catch (e) { S.st = 'off'; retry(); return; }
    S.ws = ws;
    ws.onopen = () => { S.tries = 0; send({ t: 'hi', v: PROTO, tok: saved && saved.tok || undefined }); };
    ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (_) { return; } try { on(m); } catch (err) { console.warn('online', err); } };
    ws.onclose = () => {
      if (S.ws !== ws) return; S.ws = null; const wasIn = !!S.me; S.me = null; S.st = 'off'; S.busy = false; dropAll();
      if (wasIn && !S.kicked) api.toast('Online: line lost. Reconnecting…', 2.5);
      ui(); retry();
    };
    ws.onerror = () => {};
  }
  function retry() {
    if (S.old || S.kicked) return;
    if (!(saved && saved.tok) && !S.panel) return;   // a guest with the panel closed: no need for the line
    const wait = [1.5, 3, 6, 12, 25, 45, 60][Math.min(S.tries++, 6)];
    clearTimeout(S.timer); S.timer = setTimeout(connect, wait * 1000);
  }
  const send = o => { if (S.ws && S.ws.readyState === 1) { S.ws.send(JSON.stringify(o)); return true; } return false; };

  function on(m) {
    if (/^sto(me|shift|paid|wait|share)$/.test(m.t) || m.w === 'sto') return api.sto && api.sto(m);   // furniture store work
    switch (m.t) {
      case 'guest': S.st = 'guest'; if (m.n != null) S.n = m.n; cnt(m); if (m.m && saved) { save(null); api.toast(m.m, 3); toStart(); } if (S.panel) { view(); if (S.tab === 'new' && S.step === 1 && !$('#olUserN').className) nameLook(); } ui(); break;
      case 'chk': if (S.ask) S.ask(m); break;
      case 'me': signedIn(m); break;
      case 'frhm': { const f = FRS.f.find(f => f.n === m.n); if (f) { f.h = m.h || ''; frUI(); } break; }
      case 'frme': FRS.f = m.f || []; FRS.in = m.in || []; FRS.out = m.out || []; FRS.names = new Set(FRS.f.map(f => f.n.toLowerCase())); api.gc && api.gc({ t: 'gcfr' }); for (const R of RS.values()) R.retagNow = true; frUI(); if (api.talk) for (const b of [...api.talk.test().B]) if (b.k === 'f' && !has(FRS.in, b.n)) api.talk.drop('f', b.n); break;
      case 'frreq': if (api.talk) api.talk.ask(m.n); break;
      case 'dskme': case 'dskrun': case 'dskstop': case 'dskpaid': api.dsk && api.dsk(m); break;   // the work of a school certificate
      case 'hspme': case 'hspshift': case 'hsppaid': case 'hspwait': api.hsp && api.hsp(m); break;   // the hospital's work
      case 'err': if (m.w === 'dsk') { api.dsk && api.dsk({ ...m, t: 'dskerr' }); break; } if (m.w === 'hsp') { api.hsp && api.hsp(m); break; } if (m.w === 'fbl') { api.fbl && api.fbl(m); break; } if (m.w === 'two') break; if (m.w === 'gov') { api.civ && api.civ(m); break; } if (m.w === 'bkr') { api.bkr && api.bkr(m); break; } if (m.w === 'htl' || m.w === 'bnc' || m.w === 'nny') { api.htl && api.htl(m); break; } if (m.w === 'tch') { api.tch && api.tch(m); break; } if (m.w === 'dm') { api.dm && api.dm(m); break; } if (m.w === 'gc') { if (!(api.talk && api.talk.failed(m.m))) api.gc && api.gc(m); break; } if (m.w === 'bg') { api.bg && api.bg(m); break; } if (m.w === 'dn') { api.dn && api.dn(m); break; } if (m.w === 'dl') { api.dl && api.dl(m); break; } if (m.w === 'cr' || m.w === 'dy') { api.craft && api.craft(m); break; } if (m.w === 'gw') { api.gw && api.gw(m); break; } if (m.w === 'rs') { api.rs && api.rs(m); break; } if (m.w === 'vs') { api.toast(m.m, 4); break; } if (m.w === 'fr') { frMsg(m.m, false); break; } if (m.w === 'say' && api.talk && api.talk.failed(m.m)) break; if (m.w === 'pol') { api.pol && api.pol(m); break; } if (m.w === 'sch') { api.sch && api.sch(m); break; } if (m.w === 'wk') { api.wk && api.wk(m); break; } if (m.w === 'mg') { api.mega && api.mega(m); break; } if (m.w === 'yt') { api.yt && api.yt(m); break; } if (m.w === 'jt') { api.jets && api.jets(m); break; } if (m.w === 'sv') { api.sv && api.sv(m); break; } if (m.w === 'yh') { api.yahoo && api.yahoo(m); break; } if (m.w === 'rom') { api.rom && api.rom(m); break; } if (m.w === 'bk') { api.bank && api.bank(m); break; } if (m.w === 'bz') { api.biz && api.biz(m); break; } if (m.w === 'pk') { api.park && api.park(m); break; } if (m.w === 'law') { api.law && api.law(m); break; } if (m.w === 'cbn') { api.cbn && api.cbn(m); break; } S.busy = false; if (m.w === 'reg' && S.tab === 'new') { if (m.f === 'e' || m.f === 'p') S.step = 2; else if (m.f === 'u') { S.step = 1; nameSay(m.m, 'bad'); } view(); } showErr(m.w, m.m); break;
      case 'ok': if (m.w === 'dsk') { api.dsk && api.dsk({ ...m, t: 'dskok' }); break; } if (m.w === 'hsp') { api.hsp && api.hsp(m); break; } if (m.w === 'fbl') { api.fbl && api.fbl(m); break; } if (m.w === 'gov') { api.civ && api.civ(m); break; } if (m.w === 'bkr') { api.bkr && api.bkr(m); break; } if (m.w === 'htl' || m.w === 'bnc' || m.w === 'nny') { api.htl && api.htl(m); break; } if (m.w === 'tch') { api.tch && api.tch(m); break; } if (m.w === 'dm') { api.dm && api.dm(m); break; } if (m.w === 'vs') { api.toast(m.m, 3.6); break; } if (m.w === 'fr') { frMsg(m.m, true); break; } if (m.w === 'pol') { api.pol && api.pol(m); break; } if (m.w === 'sch') { api.sch && api.sch(m); break; } if (m.w === 'wk') { api.wk && api.wk(m); break; } if (m.w === 'mg') { api.mega && api.mega(m); break; } if (m.w === 'yt') { api.yt && api.yt(m); break; } if (m.w === 'jt') { api.jets && api.jets(m); break; } if (m.w === 'sv') { api.sv && api.sv(m); break; } if (m.w === 'yh') { api.yahoo && api.yahoo(m); break; } if (m.w === 'rom') { api.rom && api.rom(m); break; } if (m.w === 'bz') { api.biz && api.biz(m); break; } if (m.w === 'pk') { api.park && api.park(m); break; } if (m.w === 'law') { api.law && api.law(m); break; } if (m.w === 'cbn') { api.cbn && api.cbn(m); break; } S.busy = false; showOk(m.w, m.m); break;
      case 'bz': case 'bzd': case 'bzlost': case 'bzate': case 'bzcut': case 'bzsent': case 'bzorder': case 'bzdone': case 'mk': case 'mkmine': case 'mkback': case 'mkerr': api.biz && api.biz(m); break;
      case 'bk': case 'bkwho': case 'bkfind': case 'bkname': case 'bksent': case 'bktx': case 'bkloan': api.bank && api.bank(m); break;
      case 'pk': case 'pkme': case 'pkd': case 'pkt': case 'pkst': case 'pkf': api.park && api.park(m); break;
      case 'hurt': case 'hitok': case 'pko': case 'pkowin': case 'pvno': api.pvp && api.pvp(m); break;
      case 'lawme': case 'wanted': case 'lawcuff': case 'lawhands': case 'arrested': case 'arrestok': case 'settleask': case 'settled': api.law && api.law(m); break;
      case 'two': api.two && api.two(m); break;
      case 'igme': case 'igd': case 'igof': case 'govme': case 'govshift': case 'govwait': case 'govpaid': case 'govcert': case 'govdg': case 'govbill': case 'govhero': case 'govnews': case 'govkept': case 'govefcc': case 'govseized': case 'govsold': case 'govhouse': api.civ && api.civ(m); break;
      case 'htlme': case 'htlshift': case 'htlpaid': case 'htlwait': case 'htlshare': case 'bncme': case 'bncshift': case 'bncpaid': case 'nnyme': case 'nnygo': case 'nnyr': case 'nnypaid': api.htl && api.htl(m); break;
      case 'fblme': case 'fblgo': case 'fbls': case 'fblev': case 'fblend': case 'fbltrain': case 'fblwait': case 'fbldone': case 'fbloff': api.fbl && api.fbl(m); break;
      case 'tchme': case 'tchgo': case 'tchr': case 'tchsync': case 'tchpaid': case 'tchvote': case 'tchstar': case 'tchnote': api.tch && api.tch(m); break;
      case 'grdme': case 'grdshift': case 'grdpaid': case 'grdsaved': case 'grdcut': case 'grdok': case 'grderr': api.grd && api.grd(m); break;
      case 'bkrme': case 'bkrshift': case 'bkrpaid': case 'bkrcert': case 'bkrboss': case 'bkrfind': case 'bkrinv': case 'bkrbonus': api.bkr && api.bkr(m); break;
      case 'cbnme': case 'cbnshift': case 'cbnpaid': case 'cbnblk': api.cbn && api.cbn(m); break;
      case 'romme': case 'romask': case 'romok': case 'rompart': case 'romno': case 'romend': case 'kissfx': api.rom && api.rom(m); break;
      case 'polme': api.pol && api.pol(m); break;
      case 'bg': case 'bgout': case 'bgin': case 'bggave': case 'bggot': case 'bggot2': case 'bgeat': case 'bgmunch': case 'bgsprayed': case 'bgspray': case 'bgatm': api.bg && api.bg(m); break;
      case 'gc': case 'gclog': case 'gcsay': api.gc && api.gc(m); break;
      case 'dm': case 'dmnear': case 'dmall': case 'dmhi': case 'dmyes': case 'dmsent': case 'dmlog': case 'dmsay': case 'gr': case 'grlog': case 'grmem': case 'grsay': case 'grask': case 'dmheart': api.dm && api.dm(m); break;
      case 'lome': case 'lop': api.live && api.live(m); break;
      case 'dn': api.dn && api.dn(m); break;
      case 'dl': case 'dlnew': case 'dlgot': case 'dlend': api.dl && api.dl(m); break;
      case 'gw': case 'gwo': case 'gwcut': api.gw && api.gw(m); break;
      case 'rs': case 'rscook': case 'rspay': case 'rsgo': case 'rsoff': case 'rstill': case 'rswait': case 'rssit': case 'rsbill': case 'rsnew': api.rs && api.rs(m); break;
      case 'svme': case 'svjob': case 'svleft': case 'svpaid': case 'svask': case 'svgo': case 'svspots': case 'svdid': case 'svend': api.sv && api.sv(m); break;
      case 'crme': case 'crmeet': case 'crdone': case 'dyme': case 'dyopen': case 'dyok': case 'dygot': api.craft && api.craft(m); break;
      case 'schme': case 'schsit': case 'schq': case 'schr': case 'schend': case 'schnew': case 'schpr': case 'schnewap': case 'schprin': case 'schinsp': case 'schinspr': case 'schinspd': case 'schans': api.sch && api.sch(m); break;
      case 'wkme': case 'wkls': case 'wknew': case 'wkout': api.wk && api.wk(m); break;
      case 'ytme': case 'ytall': case 'ytnew': api.yt && api.yt(m); break;
      case 'jtme': case 'jtall': case 'jtnew': api.jets && api.jets(m); break;
      case 'mgme': case 'mgnew': case 'mgask': case 'mgmeet': api.mega && api.mega(m); break;
      case 'yhme': case 'yhgrad': case 'yhcash': case 'yhcaught': case 'yhbail': case 'yhdrop': api.yahoo && api.yahoo(m); break;
      case 'rme': case 'rnew': case 'rls': api.rich && api.rich(m); break;
      case 'note': api.toast(m.m, 4); break;
      case 'nw': api.nw && api.nw(m); break;
      case 'vs': case 'vsin': case 'vsout': case 'vsknock': case 'vsno': case 'vsparty': case 'vslook': api.visit && api.visit(m); break;
      case 'hmme': case 'hmfam': case 'hmask': case 'hmyes': case 'hmout': case 'hmone': case 'hmnear': case 'hmtake': api.homes && api.homes(m); break;
      case 'oga': api.toast(`Your oga ${m.n} collect ₦${(+m.c || 0).toLocaleString('en-NG')} settlement from your work. Rise, and you go be oga too.`, 3.6); if (api.ogaNews) api.ogaNews(m, false); break;
      case 'ogaget': api.toast(`👑 ${m.n} bring you ₦${(+m.c || 0).toLocaleString('en-NG')} settlement.`, 3.2); if (api.ogaNews) api.ogaNews(m, true); break;
      case 'tok': if (saved) save({ ...saved, tok: m.tok }); break;
      case 'email': if (S.me) S.me.email = m.email; ui(); break;
      case 'n': S.n = m.n; cnt(m); ui(); break;
      case 'w': world(m); break;
      case 'say': heard(m); break;
      case 'face': bubble(m.i, '', m.k); break;
      case '$': money(m); break;
      case 'kick': S.kicked = true; S.me = null; dropAll(); api.bizOut && api.bizOut(); api.bgOut && api.bgOut(); api.bank && api.bank({ t: 'bkout' }); api.toast(m.m || 'You signed in somewhere else.', 4); ui(); break;
      case 'out': if (m.gone) api.toast('Your account has been deleted.', 4); S.me = null; save(null); dropAll(); api.bizOut && api.bizOut(); api.bgOut && api.bgOut(); api.bank && api.bank({ t: 'bkout' }); restoreGuest(); api.lifeOut && api.lifeOut(); S.st = 'guest'; ui(); api.toast('Signed out.', 3); toStart(); break;
      case 'old': S.old = true; api.toast(m.m, 6); try { S.ws && S.ws.close(); } catch (e) { /* gone */ } ui(); break;
    }
  }
  function signedIn(m) {
    const fresh = !saved || saved.name !== m.name;
    if (!S.me && !(saved && saved.tok)) keepGuest();     // what you had as a guest waits for when you sign out
    S.me = { id: m.id, name: m.name, email: m.email || '' }; S.st = 'in'; S.busy = false; S.kicked = false; if (m.n) S.n = m.n; cnt(m);
    save({ tok: m.tok, name: m.name });
    S.srv = Math.max(0, Math.trunc(+m.cash) || 0);   // (not | 0: past ₦2.1bn that gives a wrong number)
    for (const p of S.cpend) send({ t: '$', d: p.d, s: p.s, e: S.ep, ...(p.j ? { j: p.j } : {}), ...(p.w ? { w: p.w } : {}) });   // money made while the line was down
    showCash();
    if (m.look && !api.started() && (!api.profile() || (fresh && S.tab === 'in'))) api.adopt(m.look, m.name);   // signed in on a new phone, or on one where somebody else played: the person of this account
    if (!api.profile() && $('#profName')) $('#profName').value = m.name;   // (an account that never had a person: they pick one now)
    S.look = ''; S.last = null; S.prop = -1; lookTick();
    if (api.lifeIn) api.lifeIn(m.life || null, m.uid);   // where you sleep, your rent, your clothes: the account's own
    if (m.gift && api.gift) api.gift(m.gift, m.name, () => send({ t: 'gift' }));   // ₦1,000,000 from Naija Streets: a card, once
    if (api.nwIn) api.nwIn();   // which device this is (src/news.js)
    const want = S.wantLive, go = () => { if (want && api.goLive) setTimeout(() => api.goLive(), 150); }; S.wantLive = false;
    if (S.panel && fresh && S.tab === 'new' && S.step === 2) passDone(go);
    else { if (S.panel && (fresh || want)) closePanel(); go(); }
    if (fresh) api.toast(`Welcome, ${m.name}! You are online · ${m.n || 1} in Lagos${m.c ? ` · ${m.c} on the street` : ''}.`, 3.5);
    ui();
  }
  function keepGuest() { try { if (localStorage.getItem(GUEST_CASH) === null) localStorage.setItem(GUEST_CASH, String(api.getCash())); } catch (e) { /* ignore */ } }
  function restoreGuest() { let g = null; try { g = localStorage.getItem(GUEST_CASH); localStorage.removeItem(GUEST_CASH); } catch (e) { /* ignore */ } S.cpend = []; if (g !== null && isFinite(+g)) api.setCash(+g); }

  // ---- money: the server's number, plus what is on its way to it
  function cash(d, j, w) {
    if (!S.me && !(saved && saved.tok)) return;   // a guest: the phone keeps the money as before
    d = Math.round(d); if (!d) return;
    const s = ++S.cseq, o = { s, d }; if (j && d > 0) o.j = j; if (w) o.w = String(w).slice(0, 60); S.cpend.push(o); if (S.cpend.length > 200) S.cpend.shift();   // j: money from your hustle's work (your oga takes a part)
    if (S.me) send({ t: '$', d, s, e: S.ep, ...(o.j ? { j: o.j } : {}), ...(o.w ? { w: o.w } : {}) });
  }
  // something happened to you that only the phone knows (the street police, the cell, a death): one line in your account's record
  const tell = (a, o) => { if (S.me) send({ t: 'ev', a, ...o }); };
  function money(m) { S.srv = m.n; S.cpend = S.cpend.filter(p => p.s > m.s); showCash(); }
  function showCash() { let n = S.srv; for (const p of S.cpend) n = Math.max(0, n + p.d); if (n !== api.getCash()) api.setCash(n); }

  // ---- what we send: where we are and what we are doing, only when it changed (or every 2 s)
  function lookTick() {
    if (!S.me) return; const L = api.look(); if (!L) return; const k = JSON.stringify(L);
    if (k !== S.look) { S.look = k; send({ t: 'look', ...L }); }
  }
  function sendTick(now) {
    if (!S.me || !S.ws || S.ws.readyState !== 1 || now - S.lastSend < SEND_MS) return;
    const st = api.me(); if (!st) return;
    const L = S.last;
    if (st.h) { if (!L || !L.h) { send({ t: 'p', h: 1 }); S.last = { h: 1, t: now }; S.lastSend = now; } return; }
    const o = { t: 'p', x: Math.round(st.x * 100) / 100, y: Math.round(st.y * 100) / 100, z: Math.round(st.z * 100) / 100, r: Math.round(st.r * 1000) / 1000, a: st.a, s: Math.round(Math.abs(st.s) * 10) / 10 * Math.sign(st.s || 0), v: st.v || '', vc: st.vc || '', q: st.q | 0 };
    if (st.in) o.in = st.in; if (st.rd) o.rd = st.rd; if (st.hm) o.hm = 1; if (st.pb) o.pb = st.pb; if (st.yd) o.yd = st.yd;
    if (L && !L.h && now - L.t < 2000 && Math.abs(L.x - o.x) < .03 && Math.abs(L.z - o.z) < .03 && Math.abs(L.y - o.y) < .05 && Math.abs(L.r - o.r) < .03 && L.a === o.a && Math.abs(L.s - o.s) < .25 && L.v === o.v && L.q === o.q && L.in === o.in && L.rd === o.rd && L.hm === o.hm && L.pb === o.pb && L.yd === o.yd) return;
    send(o); o.t = now; S.last = o; S.lastSend = now;
  }

  // ---- the other players
  function world(m) {
    const now = performance.now() / 1000;
    if (m.j) for (const j of m.j) { know(j.n, j.c); joined(j); }
    if (m.p) for (const p of m.p) { const R = RS.get(p[0]); if (R) heardPos(R, p, now); }
    if (m.l) for (const id of m.l) gone(id);
  }
  function joined(j) {
    let R = RS.get(j.i);
    if (!R) { R = { id: j.i, n: j.n, c: j.c, f: j.f | 0, k: Number.isInteger(j.k) ? j.k : -1, h: j.h || '', z: j.z || '', dr: j.d || '', jw: j.jw || '', nl: j.nl || '', fs: j.fs || '', fc: j.fc || '', g: j.g, b: j.b || '', w: j.w | 0, rk: j.rk | 0, jb: j.jb || '', sm: j.sm | 0, pt: j.pt || '', po: j.po || '', rt: j.rt | 0, ed: j.ed || '', bg: j.bg || '', buf: [], root: null, cast: null, mixer: null, acts: {}, cur: null, cn: '', q: -1, d: 1e9, oy: 0, acc: 0, car: null, ck: '', seat: false, tag: null, bub: null, bubT: 0, slot: RS.size }; RS.set(j.i, R); R.tag = tagSprite(j.n, R.w, R.b, R.rk, R.jb, R.pt, R.po, R.g, R.rt, R.ed); scene.add(R.tag); }
    else { const k = Number.isInteger(j.k) ? j.k : -1, changed = R.c !== j.c || R.f !== (j.f | 0) || R.k !== k || R.z !== (j.z || ''), retag = R.w !== (j.w | 0) || R.b !== (j.b || '') || R.rk !== (j.rk | 0) || R.jb !== (j.jb || '') || R.pt !== (j.pt || '') || R.po !== (j.po || '') || R.rt !== (j.rt | 0) || R.ed !== (j.ed || ''); R.rt = j.rt | 0; R.bg = j.bg || ''; R.ed = j.ed || ''; R.rk = j.rk | 0; R.jb = j.jb || ''; R.pt = j.pt || ''; R.po = j.po || ''; R.sm = j.sm | 0; R.n = j.n; R.c = j.c; R.f = j.f | 0; R.k = k; R.z = j.z || ''; R.dr = j.d || ''; R.jw = j.jw || ''; R.nl = j.nl || ''; R.fs = j.fs || ''; R.fc = j.fc || ''; R.g = j.g; R.b = j.b || ''; R.w = j.w | 0; const nh = j.h || ''; if (changed) dropBody(R); else if (nh !== R.h && R.inner && api.hair) { R.h = nh; api.hair(R.inner, R.c, nh); } R.h = nh;
      if (retag && R.tag) { const vis = R.tag.visible, pos = R.tag.position.clone(); R.tag.removeFromParent(); R.tag.material.map.dispose(); R.tag.material.dispose(); R.tag = tagSprite(R.n, R.w, R.b, R.rk, R.jb, R.pt, R.po, R.g, R.rt, R.ed); R.tag.position.copy(pos); R.tag.visible = vis; scene.add(R.tag); } }
    if (R.sn !== (j.sn || '')) { R.sn = j.sn || ''; if (R.inner && api.shirt) api.shirt(R.inner, R.sn); }   // the name on the back of their football kit
    if (!R.root) makeBody(R);
  }
  function heardPos(R, p, now) {
    const s = { t: now, x: p[1], y: p[2], z: p[3], r: p[4], a: p[5], s: p[6], v: p[7], vc: p[8], q: p[9], rd: p[10] | 0, in: p[11] || '' };
    const b = R.buf, L = b[b.length - 1];
    if (L && (Math.hypot(s.x - L.x, s.z - L.z) > 40 || L.v !== s.v || L.in !== s.in || L.rd !== s.rd)) b.length = 0;          // a jump across town, or in/out of a motor: no sliding
    else if (L && now - L.t > .35) b.push({ ...L, t: now - SEND_MS / 1000 });                // standing still a while, then off again
    b.push(s); if (b.length > 10) b.splice(0, b.length - 10);
  }
  function gone(id) { const R = RS.get(id); if (!R) return; RS.delete(id); dropBody(R); dropCar(R); if (R.stk) { R.stk.remove(); R.stk = null; } for (const sp of [R.tag, R.bub, R.glow]) if (sp) { sp.removeFromParent(); sp.material.map.dispose(); sp.material.dispose(); } }
  function dropAll() { api.gc && api.gc({ t: 'gcout' }); api.dm && api.dm({ t: 'dmout' }); for (const id of [...RS.keys()]) gone(id); }

  async function makeBody(R) {
    if (R.loading) return; R.loading = true;
    const id = R.c || (R.g === 'f' ? 'p_amaka' : 'p_dayo');
    let C = null, X = null;
    try { C = await api.loadCast(id); if (C) X = await api.moves(C); } catch (e) { C = null; }
    R.loading = false;
    if (!C || !X || RS.get(R.id) !== R || R.root) return;
    const inner = api.clone(C.tpl); if (api.size) api.size(inner, id, R.z); R.rest = api.restOf ? api.restOf(inner) : null; api.setOutfit(inner, R.f >= 0 ? R.f : 0); if (api.tone) api.tone(inner, id, R.k); if (api.hair) api.hair(inner, id, R.h);   // their skin tone, their hair and beard
    if (api.shirt && R.sn) api.shirt(inner, R.sn);
    const root = new THREE.Group(); root.rotation.order = 'YXZ'; root.add(inner); root.visible = false; scene.add(root);
    let hips = null; inner.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } if (!hips && o.isBone && /Hips$/.test(o.name)) hips = o; });
    if (api.face) api.face(inner);   // they blink
    Object.assign(R, { cast: C, X, root, inner, hips, mixer: new THREE.AnimationMixer(inner), acts: {}, cur: null, cn: '', q: -1 });
  }
  function letGo(R) { if (R.grip) { api.gripOff(R.grip); R.grip = null; } }   // hands off the handlebar or the steering wheel
  function dropBody(R) {
    if (!R.root) return; letGo(R); if (R.gw && api.gowns) api.gowns().otherOff(R); if (R.jx && api.jewels) api.jewels().otherOff(R); if (R.nx && api.nails) api.nails().otherOff(R); if (R.sx && api.shoes) api.shoes().otherOff(R); if (R.lx && api.looks) api.looks().otherOff(R); if (R.root.parent) R.root.parent.remove(R.root);
    R.mixer.stopAllAction(); R.mixer.uncacheRoot(R.inner); R.inner.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); });
    R.root = null; R.inner = null; R.mixer = null; R.cast = null; R.seat = false;
  }
  function play(R, name, ts, again) {
    const X = R.X; let n = name;
    if (n.startsWith('on_') && !X.clips[n] && api.extra) { const L = X.late || (X.late = {}); if (!L[n]) L[n] = Promise.resolve(api.extra(R.cast, X, n)).catch(e => console.warn('online move', n, e)); }
    for (let k = 0; k < 3 && !X.clips[n]; k++) n = FALLBACK[n] || 'idle';
    const k = X.clips[n]; if (!k) return;
    let a = R.acts[n]; if (!a) { a = R.acts[n] = R.mixer.clipAction(k); }
    if (R.cn === n && !again) { a.timeScale = ts; return; }
    const once = ONCE.has(R.code);
    a.reset(); a.setEffectiveWeight(1); a.timeScale = ts;
    if (once || n === 'lie' || n === 'car') { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } else { a.setLoop(THREE.LoopRepeat, Infinity); if (!R.cur) a.time = Math.random() * k.duration; }
    if (n === 'lie') a.time = 0;
    a.play();
    if (R.cur && R.cur !== a) a.crossFadeFrom(R.cur, n === 'car' || R.cn === 'car' ? .05 : /^on_q/.test(n) ? .8 : .2, false); else if (!R.cur) R.mixer.update(0);
    R.cur = a; R.cn = n;
  }
  function pose(R, s, dt) {
    const C = R.cast, a = s.a, sp = Math.abs(s.s);
    R.code = a;
    const dn = /^d\d+$/.test(a);
    let name = CLIP[a] || (dn ? 'on_dance' + (a.slice(1) - 1) : /^sh\d/.test(a) ? 'on_sit' : /^m[123]$/.test(a) ? 'on_spray' + a[1] : a === 'y1' ? 'on_joy' : 'idle'), ts = 1;   // (sh..: smoking shisha, src/shisha.js)
    if (a === 'w') ts = clamp(Math.max(sp, .5) / (C.wv || 1.4), .6, 1.6);
    else if (a === 'w2') ts = clamp(Math.max(sp, .4) / (C.w2v || .9), .6, 1.3);
    else if (a === 'r') ts = clamp(Math.max(sp, 2.5) / (C.rv || 4.5), .7, 1.5);
    else if (a === 'cw') ts = clamp(sp / 1.64, .5, 1.6);
    else if (a === 'pc') ts = clamp(sp / .24, .6, 2);
    else if (a === 'sl') ts = 1.15;
    else if (a === 'pu' || a === 'ki') ts = 1.25;
    const again = ONCE.has(a) && s.q !== R.q; R.q = s.q;
    play(R, name, ts, again); if (name === 'on_joy') R.inner.userData.joyT = .25;
    if (dn && s.q && R.cn === name && api.beat) api.beat(R.cur, s.q);   // an emote: q is when it began, so everybody in the dance is on the same beat
    const off = (R.X.off[R.cn] || 0); R.oy += (off - R.oy) * Math.min(1, dt * 6); R.inner.position.y = R.oy;
  }

  // motors and okadas: the same models as the street, with the player sitting on them
  function useCar(R, s) {
    const k = s.v + '|' + (s.vc || '');
    if (R.car && R.ck === k) return R.car;
    dropCar(R); const c = api.makeCar(s.v, s.vc || undefined); if (!c) return null;
    scene.add(c.g); R.car = c; R.ck = k; R.seat = false; return c;
  }
  function dropCar(R) {
    if (!R.car) return; if (R.root && R.root.parent === R.car.hi) { letGo(R); scene.add(R.root); R.root.position.set(0, 0, 0); R.root.rotation.set(0, 0, 0); R.mixer.stopAllAction(); R.cur = null; R.cn = ''; }
    scene.remove(R.car.g); R.car = null; R.ck = ''; R.seat = false;
  }
  function seat(R, type, c = R.car, idx = 0) {
    const SL = api.seats(type) || [], st = SL[idx] || SL[0], k = R.X.clips.car; R.seatC = c; R.seatI = idx; letGo(R);
    if (!st || !c.hi || !R.hips || !k) { R.root.visible = false; return; }
    R.mixer.stopAllAction(); const a = R.acts.car || (R.acts.car = R.mixer.clipAction(k));   // the end of getting in = sitting
    a.reset(); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.setEffectiveWeight(1); a.play(); a.time = k.duration - .02; a.paused = true; R.mixer.update(0);
    R.cur = a; R.cn = 'car';
    if (!st || !c || !c.hi) { R.root.visible = false; return; }
    c.hi.add(R.root); R.root.position.set(0, 0, 0); R.root.rotation.set(0, 0, 0); R.inner.position.y = 0; R.oy = 0;
    const RS_ = api.ride(type) || { x: 0, y: 0, z: 0, ry: 0 }; R.root.rotation.y = RS_.ry; R.root.updateMatrixWorld(true);
    const hp = R.hips.getWorldPosition(new THREE.Vector3()); c.hi.worldToLocal(hp);
    R.root.position.set(st.x + RS_.x - hp.x, st.y + RS_.y - hp.y, st.z + RS_.z - hp.z + (!SL[idx] && idx ? -.9 : 0));
    if (st.k === 'low' && api.lowLegs) { R.root.updateMatrixWorld(true); api.lowLegs(c, R.hips); }   // a low car: the legs go forward, not through the floor
    R.seat = true; R.root.visible = true;
    if (!idx && api.gripOn) { const H = {}; if (api.gripOn(H, c, R.inner, R.root, R.rest, 0)) R.grip = H; }   // the driver holds the bar or the wheel, like you do
  }

  // name tags and chat bubbles: little pictures that always face you
  const FONT = '"Barlow Semi Condensed","Arial Narrow",Arial,sans-serif';
  function spriteOf(cv, h) {
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, depthWrite: false, transparent: true, fog: false, toneMapped: false }));
    sp.renderOrder = 999; sp.userData.w = cv.width / cv.height * h; sp.userData.h = h; sp.scale.set(sp.userData.w, h, 1); sp.visible = false; return sp;
  }
  // the name over a player: a dot (yellow; blue for the police on duty, green for a park chairman) and their stars when wanted
  // the rank medals (assets/ui/rank_N.png, made in Blender: tools of the 2go-style ranks), drawn after the name
  const MEDAL = [], MEDAL_GLOW = [null, null, ['#4fc3f7', .22, .1, 1.5], ['#26c6a0', .28, .12, 1.8], ['#c77dff', .34, .15, 2.0], ['#ff9f43', .42, .16, 2.2],
    ['#ff5d5d', .5, .2, 2.6], ['#ffd54a', .55, .2, 2.0, 1], ['#ffd54a', .65, .25, 2.4, 1], ['#7fe3ff', .78, .25, 3.0, 2]];
  for (let i = 0; i < 10; i++) { const im = new Image(); im.onload = () => { for (const R of RS.values()) if ((R.rk | 0) === i && R.tag && !R.tag.userData.medal) R.retagNow = true; }; im.src = `assets/ui/rank_${i}.png?v=4`; MEDAL.push(im); }
  function glowTex(rays) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'), gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    if (rays) { g.globalCompositeOperation = 'lighter'; g.translate(64, 64); for (let k = 0; k < (rays > 1 ? 12 : 8); k++) { g.rotate(Math.PI * 2 / (rays > 1 ? 12 : 8)); const lg = g.createLinearGradient(0, 0, 62, 0); lg.addColorStop(0, 'rgba(255,255,255,.8)'); lg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = lg; g.beginPath(); g.moveTo(0, -3); g.lineTo(62, 0); g.lineTo(0, 3); g.fill(); } }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const GLOWT = [glowTex(0), glowTex(1), glowTex(2)];
  function glowSprite(rk) {
    const P = MEDAL_GLOW[rk]; if (!P) return null;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOWT[P[4] || 0], color: new THREE.Color(P[0]), blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true, fog: false, toneMapped: false }));
    sp.renderOrder = 998; sp.visible = false; sp.userData.P = P; sp.userData.ph = Math.random() * 6.3; return sp;
  }
  // the name over a player: the big rank medal, the name beside it, and under it the rank's own title in its own colour
  // (then an oga's job title). The edge says who they are: bright green a friend, blue the police on duty, green a park chairman, red wanted.
  function tagSprite(name0, stars = 0, badge = '', rk = 0, jb = '', pt = '', po = '', gd = 'm', rt = 0, ed = '') {   // ed: a graduate, 'title|how many certificates' (a cap by the name, the title in blue)
      // rt: the money title (from Millionaire up)   // pt: they have a partner (a pink heart); po: a political title in front
    const name = po ? `${po} ${name0}` : name0, cv = document.createElement('canvas'), g = cv.getContext('2d'), K = 1.5, H = 92, med = MEDAL[rk | 0], hasM = !!(med && med.complete && med.naturalWidth), MS = hasM ? 88 : 0;
    const [rn, rc] = api.rankInfo ? api.rankInfo(rk | 0, gd) : ['', '#F2B705'], jt = jb && api.jobLabel ? api.jobLabel(jb) : '', rich = rt > 0 && api.richTitle ? api.richTitle(rt) : null, st = stars > 0 ? '★'.repeat(Math.min(5, stars)) : '', fr = isFr(name0), [et, en] = String(ed).split('|'), EC = et ? 48 : 0, ET = et ? (+en > 1 ? `${et} +${en - 1}` : et).toUpperCase() : '';
    const F1 = `800 40px ${FONT}`, F2 = `800 22px ${FONT}`; g.font = F1; const nw = Math.ceil(g.measureText(name).width), sw = st ? Math.ceil(g.measureText(st).width * .8) + 8 : 0, hw = pt ? 34 : 0;
    g.font = F2; const T2 = rn.toUpperCase(), r1 = Math.ceil(g.measureText(T2).width + T2.length * 1.2), r2 = jt ? Math.ceil(g.measureText('  ' + jt).width) : 0, RT = rich ? rich[0].toUpperCase() : '', r3 = rich ? Math.ceil(g.measureText(RT).width) + 26 : 0, r4 = et ? Math.ceil(g.measureText(ET).width) + 26 : 0, tx = MS ? MS - 6 : 16, w = Math.ceil(tx + 10 + Math.max(EC + nw + hw + sw, r1 + r2 + r3 + r4) + 20);
    cv.width = Math.ceil(w * K); cv.height = Math.ceil(H * K); g.scale(K, K);
    const x0 = MS ? MS * .45 : 2, bg = g.createLinearGradient(x0, 0, w, 0), red = stars > 0; bg.addColorStop(0, red ? 'rgba(88,10,10,.9)' : 'rgba(10,12,17,.86)'); bg.addColorStop(1, red ? 'rgba(88,10,10,.62)' : 'rgba(10,12,17,.5)');
    g.fillStyle = bg; rr(g, x0, 12, w - x0 - 3, 68, 20); g.fill();
    const edge = red ? '#ff4a3a' : badge === 'p' ? '#4c7dff' : badge === 'c' ? '#1d9a56' : fr ? '#3ddc84' : rc; g.lineWidth = fr || badge || red ? 4 : 2; g.globalAlpha = fr || badge || red ? 1 : .55; g.strokeStyle = edge; g.stroke(); g.globalAlpha = 1;
    if (hasM) g.drawImage(med, 0, (H - MS) / 2, MS, MS);
    g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; let x = tx + 10; const tt = (t, x, y, f, c, lw) => { g.font = f; g.lineWidth = lw; g.strokeStyle = 'rgba(0,0,0,.75)'; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); };
    if (et && api.drawCap) { api.drawCap(g, x + 20, 33, 42); x += EC; }
    tt(name, x, 48, F1, rt >= 3 ? '#FFE28A' : '#FFFFFF', 5); x += nw; if (pt) { heart(g, x + 19, 34, 13); x += hw; } if (st) tt(st, x + 6, 46, `800 32px ${FONT}`, '#ffb020', 4);
    x = tx + 10; g.font = F2; for (const ch of T2) { tt(ch, x, 71, F2, rc, 4); x += g.measureText(ch).width + 1.2; } if (jt) { tt('  ' + jt, x, 71, F2, '#F7EFDF', 4); x += r2; }
    if (rich) { g.fillStyle = rich[1]; rr(g, x + 10, 52, r3 - 12, 24, 12); g.fill(); g.font = F2; g.fillStyle = '#14100a'; g.fillText(RT, x + 17, 71.5); x += r3; }
    if (et) { g.fillStyle = '#2f6fe0'; rr(g, x + 10, 52, r4 - 12, 24, 12); g.fill(); g.font = F2; g.fillStyle = '#ffffff'; g.fillText(ET, x + 17, 71.5); }
    const sp = spriteOf(cv, .58 * TS); sp.userData.medal = hasM; sp.userData.mx = MS / 2 / w; sp.userData.ms = Math.max(MS, 1) / H; return sp;
  }
  const FACE = ['😂', '😊', '❤️', '😖'];   // laugh, smile, love, wrinkled: what people send each other in a hotel (server/src/hoteljob.js FACES)
  function faceSprite(k) {
    const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = 128; cv.height = 144; g.fillStyle = 'rgba(247,239,223,.95)'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill();
    g.beginPath(); g.moveTo(50, 122); g.lineTo(64, 142); g.lineTo(78, 122); g.fill(); g.font = '84px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#d3263a'; g.fillText(FACE[k] || FACE[1], 64, 70); return spriteOf(cv, .62);
  }
  function bubbleSprite(text) {
    const cv = document.createElement('canvas'), g = cv.getContext('2d'), fs = 36, pad = 18, maxW = 520;
    g.font = `600 ${fs}px ${FONT}`;
    const words = text.split(' '), lines = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; if (lines.length === 3) break; }
    if (lines.length < 3 && cur) lines.push(cur); if (lines.length === 3 && words.join(' ').length > lines.join(' ').length) lines[2] = lines[2].replace(/.{0,3}$/, '…');
    const w = Math.min(maxW, Math.max(...lines.map(l => g.measureText(l).width))) + pad * 2, h = lines.length * 44 + pad * 2 - 4;
    cv.width = Math.ceil(w); cv.height = Math.ceil(h) + 16;
    g.font = `600 ${fs}px ${FONT}`; g.fillStyle = 'rgba(247,239,223,.95)'; rr(g, 2, 2, cv.width - 4, h - 4, 20); g.fill();
    g.beginPath(); g.moveTo(cv.width / 2 - 12, h - 3); g.lineTo(cv.width / 2, h + 13); g.lineTo(cv.width / 2 + 12, h - 3); g.fill();
    g.fillStyle = '#0E1014'; g.textBaseline = 'top'; lines.forEach((l, i) => g.fillText(l, pad, pad + i * 44 - 2));
    return spriteOf(cv, cv.height / 60 * .36 * TS);
  }
  function heart(g, x, y, r) { g.fillStyle = '#ff4f8b'; g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 1.6, y - r * .2, x - r * .7, y - r * 1.3, x, y - r * .45); g.bezierCurveTo(x + r * .7, y - r * 1.3, x + r * 1.6, y - r * .2, x, y + r); g.fill(); }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  // ---- every frame
  const _v = new THREE.Vector3();
  let frameN = 0, lookT = 0;
  function at(R, now) {
    const b = R.buf; if (!b.length) return null; const t = now - DELAY;
    if (t <= b[0].t || b.length === 1) return b[0];
    for (let i = b.length - 1; i > 0; i--) {
      const A = b[i - 1], B = b[i];
      if (t >= A.t) {
        if (t >= B.t) { if (Math.abs(B.s) < .1) return B; const k = Math.min(2, Math.min(t - B.t, .25) / Math.max(.05, B.t - A.t)); return { ...B, x: B.x + (B.x - A.x) * k, z: B.z + (B.z - A.z) * k, y: B.y + (B.y - A.y) * k }; }   // a little ahead while the next one is late
        const k = (t - A.t) / Math.max(1e-3, B.t - A.t); let dr = B.r - A.r; dr = ((dr + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
        return { ...(k < .5 ? A : B), x: A.x + (B.x - A.x) * k, y: A.y + (B.y - A.y) * k, z: A.z + (B.z - A.z) * k, r: A.r + dr * k, s: A.s + (B.s - A.s) * k };
      }
    }
    return b[0];
  }
  // who sits where: everybody riding with the same driver, in the order of their numbers, gets the next free seat (the same on every screen)
  const seatsFor = type => (api.seats(type) || []).map((q, i) => ({ q, i })).filter(o => o.i && !o.q.drv && o.q.k !== 'stand' && o.q.k !== 'bed').map(o => o.i);
  const ridersOf = id => { const L = []; for (const R of RS.values()) if (R.s && R.s.rd === id) L.push(R.id); if (S.me && api.ridingWith && api.ridingWith() === id) L.push(S.me.id); return L.sort((a, b) => a - b); };
  function seatOf(host, id, type) { const F = seatsFor(type), L = ridersOf(host); let k = L.indexOf(id); if (k < 0) k = L.filter(x => x < id).length; return k < F.length ? F[k] : -1; }
  function frame(dt) {
    const now = performance.now();
    if (S.me && api.started()) { sendTick(now); if ((lookT += dt) > 1) { lookT = 0; lookTick(); const p = api.property ? api.property() : -1; if (p >= 0 && p !== S.prop && send({ t: 'rich', a: 'own', p })) S.prop = p; } }
    if (S.panel && S.me && (frameN % 90) === 0) frUI();
    if (!RS.size) { frameN++; nearSay(0, dt); return; }
    frameN++; const t = now / 1000, cam = api.camAt ? api.camAt() : camera.position, maxB = api.maxBodies(), inside = api.inside();
    const myRoom = api.roomKey ? api.roomKey() : '', hold = api.holder ? api.holder() : scene, myId = S.me ? S.me.id : -1, riding = api.ridingWith ? api.ridingWith() : 0;
    const put = o => { if (o && o.parent !== hold) hold.add(o); };
    let nb = 0;
    const list = [...RS.values()]; for (const R of list) { const s = at(R, t); R.s = s; R.d = s ? Math.hypot(s.x - cam.x, s.z - cam.z) : 1e9; R.sd = R.d - (R.shown ? 10 : 0); }
    list.sort((a, b) => a.sd - b.sd);   // whoever is drawn keeps their place until another one is clearly nearer: no blinking at the limit
    let nn = 0, nearN = 0; const calm = !!(api.noChat && api.noChat());   // a hotel: the name of everybody in it
    list.forEach((R, i) => {
      const s = R.s, fr = isFr(R.n), here = !!s && (s.in || '') === myRoom && (!inside || !!s.in);
      const show = here && (fr ? R.d < 900 : (nb < maxB && R.d < 200)); if (show && !fr) nb++; R.shown = show;   // friends: always drawn (and inside the same building)
      if (here && R.d < 60) nearN++;
      // the name stays over every real player you can see from here, also when this phone draws no more bodies; in a building your friends and the nearest ones
      const tagOn = here && R.d < TAG_FAR && (fr || !inside || (nn < (calm ? 30 : 12) && R.d < (calm ? 45 : 24))); if (tagOn && !fr) nn++;
      R.here = show && inside;
      if (!show && tagOn && !inside && !s.v && !s.rd && R.d < 75 && api.farBody) api.farBody(s, R.c, R.n);   // more people here than this phone draws in full: a simple figure stands under the name
      if (!show) { if (R.root) R.root.visible = false; if (R.car) R.car.g.visible = false; R.tag.visible = tagOn; if (tagOn) { put(R.tag); const k = clamp(R.d / 11, .34, 5); R.tag.position.set(s.x, s.y + (s.v || s.rd ? 2.3 : 2.05), s.z); R.tag.scale.set(R.tag.userData.w * k, R.tag.userData.h * k, 1); } if (R.glow) R.glow.visible = false; if (R.bub) R.bub.visible = false; return; }
      for (const o of [R.tag, R.glow, R.bub]) put(o);
      let topY = s.y + 2.05, up = 0;
      // a passenger: in their friend's motor (another player's, mine, or the one I ride in with them)
      let host = null, hi = 0, full = false;
      if (riding === R.id && api.friendCarObj && api.friendCarObj()) { host = api.friendCarObj(); hi = 0; }
      else if (s.rd && s.rd === myId && api.myCar && api.myCar()) { host = api.myCar(); hi = seatOf(myId, R.id, host.type); }
      else if (s.rd && RS.get(s.rd) && RS.get(s.rd).car) { const D = RS.get(s.rd); host = { c: D.car, type: D.s && D.s.v }; hi = seatOf(s.rd, R.id, host.type); }
      else if (s.rd && s.rd === riding && api.friendCarObj && api.friendCarObj()) { host = api.friendCarObj(); hi = seatOf(s.rd, R.id, host.type); }   // another friend, in the motor I ride in too
      if (hi < 0) { hi = 0; full = true; }
      if (host && host.c && host.c.hi && R.root && R.mixer) {
        if (R.car) dropCar(R);
        if (!R.seat || R.seatC !== host.c || R.seatI !== hi || R.root.parent !== host.c.hi) seat(R, host.type || s.v, host.c, hi);
        if (R.grip) api.gripPose(R.grip, host.steerVis);
        R.root.visible = R.seat && !full; topY = s.y + 2.1; if (hi) up = 1 + Math.max(0, ridersOf(s.rd).filter(id => id !== myId).indexOf(R.id));   // the names of people in one motor stand on top of each other
      } else if (s.v) {   // in a motor or on an okada
        const c = useCar(R, s);
        if (c) {
          c.g.visible = true; c.g.position.set(s.x, s.y, s.z); c.g.rotation.set(0, s.r, 0);
          const near = R.d < 60; if (c.hi && c.lo && c.lo.children.length) { c.hi.visible = near; c.lo.visible = !near; }
          if (near) for (const wh of c.wheels || []) { wh.spin.rotation.z -= s.s * dt / (wh.r || (c.def && c.def.r) || .35); }
          if (near && api.frontTurn && dt > 0) {   // how fast they turn tells how far the handlebar and the front wheels are turned
            let w = c.lastR === undefined ? 0 : s.r - c.lastR; w = ((w + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; c.lastR = s.r;
            const st = clamp(Math.atan(w / dt * ((c.def && c.def.L) || 2) * .62 / Math.max(Math.abs(s.s), 1.5)), -.55, .55) * (s.s < 0 ? -1 : 1); c.steerVis = (c.steerVis || 0) + (st - (c.steerVis || 0)) * Math.min(1, dt * 8);
            api.frontTurn(c, s.v, c.steerVis);
          }
          if (R.root && R.mixer) { if (!R.seat || R.seatC !== c || R.root.parent !== c.hi) seat(R, s.v, c, 0); if (R.grip && near) api.gripPose(R.grip, c.steerVis || 0); R.root.visible = R.seat && (!c.lo || !c.lo.children.length || near); }
          topY = s.y + Math.max(1.9, ((c.def && c.def.H) || 1.5) + .45);
        }
      } else {
        if (R.car) dropCar(R);
        if (R.root && R.root.parent !== hold) { letGo(R); hold.add(R.root); R.root.rotation.set(0, 0, 0); if (R.seat && R.mixer) { R.mixer.stopAllAction(); R.cur = null; R.cn = ''; } R.seat = false; R.seatC = null; }
        if (R.root && R.mixer) {
          R.root.visible = true; R.root.position.set(s.x, s.y, s.z); R.lean = (R.lean || 0) + ((s.a === 's1' ? 1.32 : 0) - (R.lean || 0)) * Math.min(1, dt * 5); if (Math.abs(R.lean) < .01) R.lean = 0; R.root.rotation.set(R.lean, s.r, 0);   // a swimmer lies forward on the water
          pose(R, s, dt);
          if (s.a === 'p' || s.a === 'pc' || s.a === 'k') topY = s.y + .8; else if (s.a === 'c' || s.a === 'cw' || s.a === 'sl' || s.a === 'si' || s.a === 'ea' || /^sh\d/.test(s.a)) topY = s.y + 1.55; else if (/^q[3456a]$/.test(s.a)) topY = 1.35; else if (s.a === 'q0') topY = 1.5; else if (s.a === 'bd') topY = s.y + 1; else if (s.a === 's1') topY = s.y + 1.7;
        }
      }
      if (R.inner && api.wear && R.d < 80 && (R.wk !== R.b || R.wo !== R.inner || (R.wst && R.wst.hk === null))) { R.wk = R.b; R.wo = R.inner; api.wear(R); }   // the park union's vest and the chairman's cap
      if (R.mixer) { if ((R.jw || R.jx) && api.jewels) api.jewels().other(R, api.gownMax() + 1); if ((R.nl || R.nx) && api.nails) api.nails().other(R, api.gownMax() + 1); if ((R.fc || R.lx) && api.looks) { if (R.g === 'm' && /^(bd|sl|sh\d)/.test(s.a)) api.looks().otherOff(R); else api.looks().other(R, api.gownMax() + 2); } R.acc += dt; const k = R.d < 25 ? 1 : R.d < 60 ? 2 : 3; if ((frameN + R.slot) % k === 0) { const G = R.gw || R.dr ? api.gowns && api.gowns() : null, on = G && G.other(R, api.gownMax(), R.jw && api.jewelKinds ? api.jewelKinds(R.jw) : ''), foot = !s.v && !s.rd; if (R.sx && api.shoes) api.shoes().otherPre(R); if (on) G.otherPre(R); R.mixer.update(R.acc); if (on) { G.otherLive(R, foot ? s.y : -1e4, R.acc, foot && /^(i|w|w2)$/.test(s.a), !s.in); if (foot) R.inner.position.y = R.oy + (R.gw.slim ? 0 : R.gw.lift); } if ((R.fs || R.sx) && api.shoes) { if (on || /^(s1|bd|sl|sh\d)/.test(s.a)) api.shoes().otherOff(R); else api.shoes().otherLive(R, !foot ? 0 : /^(si|ea|c|cw)$/.test(s.a) ? .3 : 1, R.acc, api.gownMax() + 1); } R.acc = 0; } if (inside && api.smokes) api.smokes(R, s, dt); }
      // the name, the same size on screen near or far
      const sc = clamp(R.d / 11, .34, 5);
      if (R.retagNow && R.tag) { R.retagNow = false; const vis = R.tag.visible; R.tag.removeFromParent(); R.tag.material.map.dispose(); R.tag.material.dispose(); R.tag = tagSprite(R.n, R.w, R.b, R.rk, R.jb, R.pt, R.po, R.g, R.rt, R.ed); R.tag.visible = vis; scene.add(R.tag); }
      R.tag.visible = tagOn; if (tagOn) { if (up) topY += up * R.tag.userData.h * sc * 1.02; R.tag.position.set(s.x, topY, s.z); R.tag.scale.set(R.tag.userData.w * sc, R.tag.userData.h * sc, 1); }
      // they smell (their bath bar is full): the dirt on their skin and clothes, for everybody near to see
      { const on = !!R.sm && R.d < 45 && R.root && R.root.visible && !s.v; if (on && !R.stk && api.stink) R.stk = api.stink(); if (R.stk) R.stk.update(s.x, s.y, s.z, dt, on, R.root); }
      // the medal glows: each rank its own colour and beat; the top three send out turning rays
      if (R.glowRk !== R.rk) { if (R.glow) { R.glow.removeFromParent(); R.glow.material.dispose(); } R.glow = glowSprite(R.rk | 0); R.glowRk = R.rk; if (R.glow) scene.add(R.glow); }
      if (R.glow) { const on = tagOn && R.tag.userData.medal; R.glow.visible = on;
        if (on) { const P = R.glow.userData.P, u = R.tag.userData, mh = u.h * sc * u.ms, gs = mh * (P[4] ? 2.1 : 1.6), tw2 = u.w * sc;
          R.glow.position.copy(R.tag.position); R.glow.scale.set(gs, gs, 1); R.glow.center.set(.5 - (u.mx - .5) * tw2 / gs, .5);
          R.glow.material.opacity = Math.max(0, P[1] + P[2] * Math.sin(t * P[3] + R.glow.userData.ph)); if (P[4]) R.glow.material.rotation = t * (P[4] > 1 ? .9 : .5); } }
      if (R.bub) {
        R.bubT -= dt; if (R.bubT <= 0 || R.d > 60) { R.bub.visible = false; if (R.bubT <= 0) { R.bub.removeFromParent(); R.bub.material.map.dispose(); R.bub.material.dispose(); R.bub = null; } }
        else { R.bub.visible = true; const bs = R.bubF ? clamp(R.d / 9, .36, 3) : clamp(R.d / 11, 1, 3); R.bub.position.set(s.x, topY + (R.tag.userData.h * sc) * .5 + R.bub.userData.h * bs * .55, s.z); R.bub.scale.set(R.bub.userData.w * bs, R.bub.userData.h * bs, 1); R.bub.material.opacity = Math.min(1, R.bubT); }
      }
    });
    nearSay(nearN, dt);
  }

  // ---- chat
  const CH = { open: false, ch: 'n', lines: [], mute: new Set() };
  try { for (const n of JSON.parse(localStorage.getItem('naija-mute') || '[]')) CH.mute.add(n); } catch (e) { /* ignore */ }
  // a line in the list at the side. ch: n near, a all Lagos, r the room, p private, g a group (g: which, gn: its name). Tap it to answer (src/talk.js)
  function line(l) { if (l.n && RS.get(l.i)) know(l.n, RS.get(l.i).c); l.t = performance.now(); if (S.me && !l.mine && l.m.toLowerCase().startsWith('@' + S.me.name.toLowerCase() + ' ')) l.to = 1; CH.lines.push(l); if (CH.lines.length > CHAT_MAX) CH.lines.shift(); drawChat(); }
  function heard(m) {
    if (CH.mute.has(m.n.toLowerCase())) return;
    const mine = S.me && m.i === S.me.id; if (mine && api.talk) api.talk.sent('', m.ch);
    know(m.n, m.c); line({ n: m.n, i: m.i, m: m.m, ch: m.ch, mine });
    if (m.ch === 'n') bubble(m.i, m.m);
  }
  function bubble(id, text, k = -1) { const R = RS.get(id);
    if (R) { if (R.bub) { R.bub.removeFromParent(); R.bub.material.map.dispose(); R.bub.material.dispose(); } R.bub = k < 0 ? bubbleSprite(text) : faceSprite(k); scene.add(R.bub); R.bubT = k < 0 ? 7 : 4; R.bubF = k >= 0; }
  }
  const nameCol = n => { let h = 0; for (const c of n) h = (h * 31 + c.charCodeAt(0)) >>> 0; return `hsl(${h % 360},75%,68%)`; };
  const TAGS = { a: 'All Lagos', r: 'Room', p: 'Private' }, ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 7l-5 5 5 5M4 12h10a6 6 0 016 6v1"/></svg>';
  const canAnswer = l => !l.mine || l.ch === 'p' || l.ch === 'g';
  function answer(l) { if (!api.talk || !canAnswer(l)) return; if (CH.open) closeChat(); api.talk.open(l.n, { id: l.i, ch: l.ch, say: l.mine ? '' : l.m.replace(/^@\S+ /, ''), g: l.g, gn: l.gn, type: 1 }); }
  let held = false, late = false;   // a finger is on the list: it is not written again under it
  function drawChat() {
    const box = $('#chatLog'); if (!box) return; if (held) { late = true; return; } const now = performance.now();
    const show = CH.open ? CH.lines.slice(innerHeight < 480 ? -4 : -9) : CH.lines.filter(l => now - l.t < 20000).slice(innerHeight < 480 ? -2 : -5);
    box.textContent = '';
    for (const l of show) {
      const can = !!api.talk && canAnswer(l), d = document.createElement(can ? 'button' : 'div'); d.className = 'cl' + (l.ch === 'a' ? ' all' : l.ch === 'r' ? ' room' : l.ch === 'p' || l.ch === 'g' ? ' priv' : '') + (l.mine ? ' mine' : '') + (l.to ? ' to' : '') + (can ? ' can' : '');
      if (can) { d.type = 'button'; d.tabIndex = -1; d.setAttribute('aria-label', `${l.n}: ${l.m}. Answer`); d.addEventListener('click', () => answer(l)); }
      const w = document.createElement('div'), b = document.createElement('b'); b.textContent = l.mine ? (l.ch === 'p' ? `You to ${l.n}` : 'You') : l.n; w.append(b);
      if (TAGS[l.ch] || l.gn) { const k = document.createElement('i'); k.textContent = l.gn || TAGS[l.ch]; b.append(k); }
      w.append(l.m); d.append(face(l.mine && l.ch !== 'p' ? S.me.name : l.n, 32), w); if (can) d.insertAdjacentHTML('beforeend', ARROW); box.appendChild(d);
    }
    box.hidden = !show.length;
  }
  { const box = $('#chatLog'); if (box) { for (const e of ['pointerdown', 'mousedown', 'touchstart']) box.addEventListener(e, q => { q.stopPropagation(); if (e === 'pointerdown') held = true; }, { passive: true });
    const up = () => { if (held) setTimeout(() => { held = false; if (late) { late = false; drawChat(); } }, 80); }; for (const e of ['pointerup', 'pointercancel']) addEventListener(e, up, true); } }
  // which player's name (or, with `body`, the person) is at this place of the screen
  const V = new THREE.Vector3();
  function whoAt(x, y, body) {
    const W = innerWidth, H = innerHeight, f = camera.projectionMatrix.elements[5] * H / 2; let best = null, bd = 1e9; if (!S.me) return null;
    const at2 = (px, py, pz) => { V.set(px, py, pz).applyMatrix4(camera.matrixWorldInverse); const z = -V.z; if (z < .3) return null; V.applyMatrix4(camera.projectionMatrix); return { x: (V.x + 1) * W / 2, y: (1 - V.y) * H / 2, k: f / z, z }; };
    for (const R of RS.values()) { const s = R.s; if (!s || !R.tag || !R.tag.parent) continue;
      if (R.tag.visible) { const p = at2(R.tag.position.x, R.tag.position.y, R.tag.position.z); if (p) { const w = Math.max(R.tag.scale.x * p.k / 2, 22) + 6, h = Math.max(R.tag.scale.y * p.k / 2, 18) + 4; if (Math.abs(x - p.x) < w && Math.abs(y - p.y) < h && p.z - 1e4 < bd) { bd = p.z - 1e4; best = R; } } }
      if (body && !s.v && R.root && R.root.visible && R.d < 30) { const p = at2(s.x, s.y + .9, s.z); if (p && Math.abs(x - p.x) < Math.max(.42 * p.k, 16) && Math.abs(y - p.y) < Math.max(.95 * p.k, 22) && p.z < bd) { bd = p.z; best = R; } } }
    return best ? { id: best.id, n: best.n } : null;
  }
  // the player on foot you look at, close by (for the key on a computer, where the mouse turns the view)
  function facing(px, pz) {
    let best = null, bd = 1e9; if (!S.me) return null;
    for (const R of RS.values()) { const s = R.s; if (!s || s.v || !R.tag || !R.tag.visible || Math.hypot(s.x - px, s.z - pz) > 14) continue; V.set(s.x, s.y + 1.2, s.z).project(camera); if (V.z > 1 || Math.abs(V.x) > .45 || Math.abs(V.y) > 1) continue; const d = Math.abs(V.x) * 10 + Math.hypot(s.x - px, s.z - pz); if (d < bd) { bd = d; best = R; } }
    return best ? { id: best.id, n: best.n } : null;
  }
  // who they are, for the box: their rank or job, and how far
  function whoIs(id) { const R = RS.get(id); if (!R || !R.s) return null; const j = R.jb && api.jobLabel ? api.jobLabel(R.jb) : ''; return { n: R.n, t: j || (api.rankInfo ? api.rankInfo(R.rk | 0, R.g)[0] : ''), d: Math.round(Math.hypot(R.s.x - api.at().x, R.s.z - api.at().z)) }; }
  function muteAsk(n) {
    const k = n.toLowerCase();
    if (CH.mute.has(k)) CH.mute.delete(k); else CH.mute.add(k);
    try { localStorage.setItem('naija-mute', JSON.stringify([...CH.mute])); } catch (e) { /* ignore */ }
    api.toast(CH.mute.has(k) ? `${n} is muted. You will not see what they say.` : `${n} is not muted any more.`, 2.5);
    if (CH.mute.has(k)) { CH.lines = CH.lines.filter(l => l.n.toLowerCase() !== k); drawChat(); }
  }
  function openChat() {
    if (!S.me) { openPanel(); return; }
    if (api.noChat && api.noChat()) { api.toast('No chat inside the hotel. Send a face instead.', 2.5); return; }
    if (api.quiet && api.quiet()) { api.people('set'); return; }   // on quiet: the setting, not the chat
    CH.open = true; $('#chatBar').hidden = false; drawChat(); api.typing(true);
    const inp = $('#chatIn'); setTimeout(() => inp.focus(), 30); chatSeg();
  }
  function closeChat() { CH.open = false; const b = $('#chatBar'); if (b) b.hidden = true; const inp = $('#chatIn'); if (inp) inp.blur(); drawChat(); api.typing(false); }
  function chatSeg() { for (const b of document.querySelectorAll('#chatSeg button')) b.setAttribute('aria-pressed', String(b.dataset.ch === CH.ch)); $('#chatIn').placeholder = CH.ch === 'a' ? 'Talk to all Lagos…' : CH.ch === 'r' ? 'Talk in the chat room…' : 'Talk to people near you…'; }
  function sendChat() {
    const inp = $('#chatIn'), m = inp.value.trim(); if (!m) { closeChat(); return; }
    if (send(CH.ch === 'r' ? { t: 'gc', a: 'say', m: m.slice(0, 120) } : { t: 'say', m: m.slice(0, 120), ch: CH.ch })) inp.value = '';
    else api.toast('Not connected right now.', 2);
  }
  let chN = -1; setInterval(() => { if (CH.open || !CH.lines.length) { chN = -1; return; } const now = performance.now(), n = CH.lines.filter(l => now - l.t < 20000).slice(-5).length; if (n !== chN) { chN = n; drawChat(); } }, 2000);   // (only when a line has gone old: writing the same words again every 2 seconds made them flicker on iPhones)

  // ---- the sign-in panel
  function openPanel() { S.panel = true; $('#onlinePanel').hidden = false; if (!S.ws && !S.old) { S.tries = 0; S.kicked = false; connect(); } if (S.me && S.tab !== 'mail') S.tab = 'in'; view(); ui(); api.typing(true); }
  function closePanel() { S.panel = false; if (S.done) { S.done = false; $('#onlinePanel').classList.remove('done'); } S.wantLive = false; const p = $('#onlinePanel'); if (p) p.hidden = true; hideMsg(); api.typing(false); const f = S.tab === 'mail' && S.mailThen; S.mailThen = null; if (S.tab === 'mail') S.tab = 'in'; if (f) f(); if (!S.me && !(saved && saved.tok) && S.ws) { try { S.ws.close(); } catch (e) { /* ignore */ } } }
  function hideMsg() { for (const id of ['#olErr', '#olMsg']) { const e = $(id); if (e) e.hidden = true; } }
  const msgBox = w => $((w === 'email' || w === 'pw' || w === 'del') && S.tab !== 'mail' ? '#olMsg' : '#olErr');
  function showErr(w, m) { const e = msgBox(w); if (!e) { api.toast(m, 3); return; } e.textContent = m; e.className = 'oerr'; e.hidden = false; if (w === 'say') api.toast(m, 2); buttons(); }
  function showOk(w, m) {
    if (w === 'email' && S.tab === 'mail') { if (api.nwMail) api.nwMail(); api.toast(m, 3); closePanel(); return; }
    const e = msgBox(w); if (e) { e.textContent = m; e.className = 'ook'; e.hidden = false; }
    if (w === 'forgot') { $('#olResetF').hidden = false; $('#olCode').focus(); }
    if (w === 'pw') { $('#olOld').value = ''; $('#olNew').value = ''; }
    buttons();
  }
  function buttons() { for (const b of document.querySelectorAll('#onlinePanel button[type=submit]')) b.disabled = S.busy; }
  // ---- the account card: 'new' (step 1 name and birthday, step 2 email and password), 'in' (sign in), 'mail' (an old account with no email yet), 'wait' (known here, the line is on its way)
  const mailOk = e => /^[^\s@<>()"',;:]+@[^\s@<>()"',;:]+\.[A-Za-z]{2,}$/.test(e), nameFix = s => s.trim().replace(/\s+/g, '_').replace(/[^A-Za-z0-9_]/g, '').slice(0, 16);
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function dobPick() {   // the birthday in three small lists: a phone's own calendar opens on this month and asks for hundreds of taps
    const fill = (id, t, L) => { const s = $(id); s.textContent = ''; for (const [v, n] of [['', t], ...L]) { const o = document.createElement('option'); o.value = v; o.textContent = n; s.append(o); } };
    const y = new Date().getFullYear(), two = n => String(n).padStart(2, '0');
    fill('#olDobD', 'Day', Array.from({ length: 31 }, (_, i) => [two(i + 1), i + 1])); fill('#olDobM', 'Month', MON.map((n, i) => [two(i + 1), n])); fill('#olDobY', 'Year', Array.from({ length: 96 }, (_, i) => [y - 5 - i, y - 5 - i]));
  }
  function dobRead() { const y = $('#olDobY').value, m = $('#olDobM').value, d = $('#olDobD').value; if (!y || !m || !d) return ''; const t = new Date(Date.UTC(+y, +m - 1, +d)); return t.getUTCDate() === +d && t.getTime() <= Date.now() ? `${y}-${m}-${d}` : ''; }
  function setTab(k) { S.tab = k; S.step = 1; $('#olForgotF').hidden = true; $('#olResetF').hidden = true; hideMsg(); view(); }
  function view() {
    if (S.done) return;   // the finished pass is on the screen
    const wait = !S.me && !!(saved && saved.tok), k = wait ? 'wait' : S.tab, s2 = k === 'new' && S.step === 2, s1 = k === 'new' && !s2, show = (id, on) => { $(id).hidden = !on; };
    const p = api.profile(), oldName = k === 'new' && p && p.name ? nameFix(p.name) : ''; const guest = !S.me || k === 'mail'; $('#onlinePanel .obox').classList.toggle('ac', guest); $('#onlinePanel').classList.toggle('acp', guest); $('#onlinePanel .ac-g').classList.toggle('dob', s1); show('#olH', !guest); show('#olStat', !guest || (!S.me && S.st !== 'guest') || S.old);
    show('#olGuest', guest); show('#olIn', !guest); if (!guest) return;
    show('#olForm', !wait && $('#olForgotF').hidden); show('#olMailF', s2 || k === 'mail'); show('#olPassF', s2 || k === 'in'); show('#olLogF', k === 'in'); show('#olUserF', s1); show('#olDobF', s1); show('#olBack', s2); show('#acDots', k === 'new');
    
    $('#acT').textContent = wait ? `Welcome back, ${saved.name}` : s1 ? 'Make your Street Pass' : s2 ? `Nice one, ${nameFix($('#olUser').value)}!` : k === 'mail' ? 'Add your email' : 'Show your Street Pass';
    $('#acS').textContent = wait ? (S.kicked ? 'You are playing on another phone.' : 'Taking you in as soon as Lagos answers.') : s1 ? (oldName ? `Keep the name ${oldName} or type a new one.` : 'Your name goes on it as you type. It is free.') : s2 ? 'Last step: your email and password, then you enter Lagos.' : k === 'mail' ? 'So your account stays yours, and you can sign in with it.' : 'Continue from where you stopped.';
    $('#olGo').textContent = s1 ? 'Next: email and password' : k === 'mail' ? 'Save my email' : 'Enter Lagos';
    $('#olPass').autocomplete = s2 ? 'new-password' : 'current-password'; $('#olPass').placeholder = s2 ? '6 or more characters' : 'Your password';
    [...$('#acDots').children].forEach((d, i) => d.classList.toggle('on', i < S.step));
    show('#olSwap', !wait && !s2); $('#olSwap').textContent = k === 'mail' ? 'Later' : k === 'new' ? 'I have a pass already' : 'I am new here'; show('#olForgot', k === 'in');
    // somebody who played alone on this phone before: what they have comes along
    const old = k === 'new' && !!p; show('#acKeep', old && s1); if (old) $('#acKeep').textContent = `Your things come with you${api.getCash() > 500000 ? ', and ₦500,000 of your money' : ''}.`;
    const f = $('#acFace'), id = k !== 'in' && api.face ? api.faceId() : ''; f.hidden = !id; if (id) f.src = `assets/people/face_${id.slice(2)}.jpg`;
    if (s1 && oldName && !S.nameIn) { S.nameIn = true; const u = $('#olUser'); if (!u.value) { u.value = oldName; nameLook(); } }   // (once: a box they empty stays empty)
    buttons(); pass(k);
  }
  // the Street Pass beside the form: it fills in while they type. The birthday shows without the year, so a picture of the pass gives little away.
  function pass(k) {
    const isNew = k === 'new', p = api.profile(), log = $('#olLog').value.trim(), n = isNew ? nameFix($('#olUser').value) : k === 'in' ? (log.includes('@') ? '' : nameFix(log)) : (S.me || saved || {}).name || '';
    const put = (id, t, no) => { const e = $(id); e.textContent = t; e.classList.toggle('no', !!no); }, N = $('#psN');
    if (!$('#psG').firstChild) { let d = ''; for (let i = 0; i < 20; i++) for (let x = 0; x <= 408; x += 8) d += `${x ? 'L' : 'M'}${x} ${(20 + i * 13 + Math.sin(x / 26 + i * .5) * 11 + Math.sin(x / 9) * 2).toFixed(1)}`; const w = document.createElementNS('http://www.w3.org/2000/svg', 'path'); w.setAttribute('d', d); $('#psG').append(w); }
    put('#psN', n || 'Your name', !n); N.style.fontSize = `${Math.min(1.75, 20 / Math.max(9, n.length)).toFixed(2)}em`;
    const m = +$('#olDobM').value, d = +$('#olDobD').value; put('#psB', !isNew ? 'Safe with us' : m && d ? `${d} ${MON[m - 1]}` : 'Your birthday', isNew && !(m && d));
    put('#psC', S.done ? `₦${S.srv.toLocaleString('en-US')}` : isNew ? `₦${(1e6 + (p ? Math.min(500000, Math.max(0, Math.floor(api.getCash() || 0))) : 10000)).toLocaleString('en-US')}` : 'Just as you left it');   // what the server gives a new account (START_CASH, START_MAX and WELCOME in world.js)
    put('#psD', isNew ? `Given ${new Date().getDate()} ${MON[new Date().getMonth()]} ${new Date().getFullYear()}` : '');
    const st = $('#psS'); st.className = `ps-s${isNew ? S.done ? ' red' : '' : ' green'}`; st.textContent = ''; if (!isNew || S.done) { const b = document.createElement('b'); b.textContent = isNew ? 'New\nin\ntown' : 'Wel\ncome\nback'; st.append(b); }
  }
  function passDone(then) { S.done = true; pass('new'); $('#onlinePanel').classList.add('done'); setTimeout(() => { if (S.panel) closePanel(); then(); }, 1900); }   // the account is ready: the stamp lands on the pass, then the game
  // "is it free?": one question at a time; no answer in 3 s means go on, the server looks again at the end
  function ask(o) { return new Promise(res => { const k = o.e !== undefined ? 'e' : 'u', v = o.e !== undefined ? o.e : o.u; const t = setTimeout(() => { S.ask = null; res({ ok: 1, late: 1 }); }, 3000); S.ask = m => { if (m.k && (m.k !== k || m.v !== v)) return; clearTimeout(t); S.ask = null; res(m); }; if (!send({ t: 'chk', ...o })) { clearTimeout(t); S.ask = null; res({ ok: 1, late: 1 }); } }); }
  function nameSay(m, cls, sug) { const n = $('#olUserN'), b = $('#olSug'); n.textContent = m; n.className = cls || ''; b.textContent = ''; b.hidden = !(sug && sug.length); for (const x of sug || []) { const k = document.createElement('button'); k.type = 'button'; k.textContent = x; k.addEventListener('click', () => { $('#olUser').value = x; nameSay(`${x} is free`, 'good'); hideMsg(); pass(S.tab); }); b.append(k); }
    if (sug && sug.length) { const k = document.createElement('button'), v = nameFix($('#olUser').value); k.type = 'button'; k.className = 'mine'; k.textContent = 'Is it yours? Sign in'; k.addEventListener('click', () => { $('#olLog').value = v; setTab('in'); $('#olPass').focus(); }); n.append(' ', k); } }
  function nameLook() { clearTimeout(S.nameT); const v = $('#olUser').value.trim(); if (v.length < 3) { nameSay('Other players see this name.'); return; } S.nameT = setTimeout(async () => { if (S.busy) return; const u = nameFix(v), r = await ask({ u }); if (nameFix($('#olUser').value) !== u || r.late || !r.k) return; nameSay(r.ok ? `${u} is free` : r.m, r.ok ? 'good' : 'bad', r.s); }, 450); }
  async function submit() {
    if (S.busy) return; hideMsg(); const k = S.tab, bad = (m, id) => { S.busy = false; showErr('login', m); if (id) $(id).focus(); };
    const em = $('#olMail').value.trim(), p = $('#olPass').value;
    if ((k === 'mail' || (k === 'new' && S.step === 2)) && !mailOk(em)) return bad(em ? 'That email does not look right.' : 'Type your email.', '#olMail');
    if (k === 'mail') { if (!send({ t: 'email', e: em })) bad('Not connected yet. Try again in a moment.'); return; }
    if ((k === 'in' || S.step === 2) && p.length < 6) return bad('Password: at least 6 characters.', '#olPass');
    if (S.st !== 'guest' || !S.ws) { connect(); return bad('Not connected yet. Try again in a moment.'); }
    if (k === 'in') { const u = $('#olLog').value.trim(); if (u.length < 3) return bad('Type your email or your player name.', '#olLog'); S.busy = true; buttons(); send({ t: 'login', u, p }); return; }
    const u = nameFix($('#olUser').value), dob = dobRead();
    if (S.step === 1) {
      if (u.length < 3) return bad('Your name: at least 3 letters.', '#olUser'); $('#olUser').value = u;
      if (!dob) return bad('Pick your day, month and year of birth.');
      S.busy = true; buttons(); clearTimeout(S.nameT); const r = await ask({ u }); S.busy = false; if (S.tab !== 'new' || S.step !== 1) return buttons(); if (!r.ok) { nameSay(r.m, 'bad', r.s); return bad(r.m); }
      S.step = 2; view(); $('#olMail').focus(); return;
    }
    S.busy = true; buttons(); const r = await ask({ e: em }); if (S.tab !== 'new' || S.step !== 2) { S.busy = false; return buttons(); } if (!r.ok) { if (r.used) { $('#olLog').value = em; setTab('in'); } return bad(r.m, r.used ? '#olPass' : '#olMail'); }
    api.newMe(u); const L = api.look();   // from here on the person they picked is theirs
    if (!send({ t: 'reg', u, p, e: em, dob, cash: api.getCash(), look: L || undefined, life: api.getLife ? api.getLife() : undefined })) bad('Not connected yet. Try again in a moment.');
  }
  // The city count from the server: c = Lagosians about on the street (the world's own people,
  // by Lagos time of day), d = players seen in the last 24 h. Both are real numbers; the first
  // is the NPC population, never passed off as players.
  function cnt(m) { if (m.c != null) S.c = m.c; if (m.d != null) S.d = m.d; }
  // the green count at the top: how many real players are online, and how many of them are close to you
  let nearN = 0, nearT = 0;
  function nearSay(n, dt) { if (n === nearN) { nearT = 0; return; } if (n < nearN && (nearT += dt) < 1.5) return; nearT = 0; nearN = n; chipText(); }   // (going down waits a moment)
  function chipText() { const chip = $('#onlN'); if (!chip) return; chip.hidden = !S.me; const t = `${S.n} online`, w = nearN ? `${nearN} near you` : ''; if (chip.dataset.t === t + w) return; chip.dataset.t = t + w; chip.textContent = ''; const b = document.createElement('b'); b.textContent = t; chip.append(b); if (w) { const e = document.createElement('i'); e.textContent = w; chip.append(e); } chip.setAttribute('aria-label', `${t}${w ? ', ' + w : ''}. See who is online`); }
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  function cityText() { const a = []; if (S.c) a.push(`${S.c.toLocaleString()} Lagosians on the street`); if (S.d) a.push(`${S.d} played today`); return a.join(' · '); }
  function ui() {
    const st = S.me ? 'in' : S.st;
    // the title screen and the settings
    const sub = $('#onlSub'), set = $('#olSetSub');
    const line = S.old ? 'New version out: reload the page' : S.kicked ? 'Signed in on another phone · tap to play here' : S.me ? `Online as ${S.me.name} · ${S.n} in Lagos` : saved && saved.tok ? (st === 'connecting' ? 'Connecting…' : 'Can’t reach the server · trying again') : 'Sign in to see other players';
    if (set) set.textContent = line;
    if (sub) sub.textContent = S.old ? 'New version out. Reload the page.' : S.kicked ? 'Signed in on another phone. Tap to play here.' : S.me ? `As ${S.me.name}${S.n ? ` · ${plural(S.n, 'player')} in Lagos` : ''}${S.c ? ` · ${S.c.toLocaleString()} on the street` : ''}` : saved && saved.tok ? (st === 'connecting' ? 'Connecting…' : 'Can’t reach the server. Trying again.') : 'New here? It is free';
    lobbyText();
    const btn = $('#onlBtn'); if (btn) btn.classList.toggle('on', !!S.me);
    // the HUD
    chipText();
    const cb = $('#chatBtn'); if (cb) cb.hidden = !S.me; frUI();
    if (!S.me && CH.open) closeChat();
    // the panel
    if (!$('#onlinePanel') || $('#onlinePanel').hidden) return;
    const stat = $('#olStat');
    stat.textContent = S.old ? 'A new version of the game is out. Reload the page.' : S.me || st === 'guest' ? [`${plural(S.n, 'player')} in Lagos now`, cityText()].filter(Boolean).join(' · ') : st === 'connecting' ? 'Connecting to Lagos…' : 'Can’t reach the game server right now. Check your data; it keeps trying.';
    view();
    if (S.me) { $('#olName').textContent = S.me.name; $('#olMailNow').textContent = S.me.email ? `Now: ${S.me.email}` : 'No email yet. Add one, so the account stays yours.'; }
    $('#olKick').hidden = !S.kicked;
    buttons();
  }
  // ---- friends: the list in the online panel (add by username, accept or say no, remove) and the button on the HUD
  function frMsg(m, good) { const e = $('#olFrMsg'); if (!e || $('#onlinePanel').hidden) { api.toast(m, 3); return; } e.textContent = m; e.className = good ? 'ook' : 'oerr'; e.hidden = false; }
  function frRow(name, sub, on, btns) {
    const d = document.createElement('div'); d.className = 'frrow';
    const b = document.createElement('b'); b.textContent = name; const i = document.createElement('i'); i.textContent = sub; if (on) i.className = 'on';
    d.append(b, i); for (const [t, cls, fn] of btns) { const k = document.createElement('button'); k.type = 'button'; k.textContent = t; if (cls) k.className = cls; k.addEventListener('click', fn); d.append(k); }
    return d;
  }
  function frUI() {
    const fb = $('#frBtn'); if (fb) { fb.hidden = !S.me; const em = fb.querySelector('em'); if (em) { em.hidden = !FRS.in.length; em.textContent = String(FRS.in.length); } }
    const rq = $('#olFrReq'), ls = $('#olFrList'); if (!rq || !ls) return;
    rq.textContent = ''; ls.textContent = '';
    if (FRS.in.length) { const h = document.createElement('p'); h.className = 'frhd'; h.textContent = 'Friend requests'; rq.append(h); }
    for (const n of FRS.in) rq.append(frRow(n, 'wants to be your friend', false, [['ACCEPT', 'yes', () => send({ t: 'fr', a: 'acc', u: n })], ['NO', '', () => send({ t: 'fr', a: 'dec', u: n })]]));
    for (const n of FRS.out) rq.append(frRow(n, 'request sent', false, [['CANCEL', '', () => send({ t: 'fr', a: 'cancel', u: n })]]));
    if (FRS.f.length) { const h = document.createElement('p'); h.className = 'frhd'; h.textContent = `Your friends (${FRS.f.length})`; ls.append(h); }
    for (const f of FRS.f) {
      const R = f.i ? RS.get(f.i) : null, where = !f.on ? 'offline' : R && R.s ? (R.s.in ? 'in the same building with you' : R.s.rd ? 'riding' : R.s.v ? 'driving' : `${Math.round(R.d)} m away`) : /^resto@/.test(f.h || '') ? 'in their restaurant: you can visit' : f.h ? 'at home: you fit visit' : 'online';
      const fam = api.family && api.family.st(), q = fam && fam.on && fam.own.find(o => o.n === f.n), B = [];
      if (fam && fam.at && fam.at.n === f.n) B.push(['YOUR FAMILY', 'fam', () => api.family.way()]); else if (q) B.push([q.st ? 'FAMILY' : 'ASKED', 'fam', () => { if (confirm(q.st ? `Remove ${f.n} from your family? They can no longer enter your house.` : `Cancel your family invitation to ${f.n}?`)) api.family.rm(f.n); }]); else if (fam && fam.can) B.push(['ADD AS FAMILY', 'yes', () => api.family.add(f.n)]);
      ls.append(frRow(f.n, where, !!f.on, [...B, ['REMOVE', '', () => { if (confirm(`Remove ${f.n} from your friends?`)) send({ t: 'fr', a: 'rm', u: f.n }); }]]));
    }
    const rk = api.roomKey ? api.roomKey() : '', near = [...RS.values()].filter(R => R.s && !isFr(R.n) && !has(FRS.out, R.n) && !has(FRS.in, R.n) && (rk ? R.s.in === rk : !R.s.in && R.d < 40)).sort((a, b) => a.d - b.d).slice(0, 30);
    if (near.length) { const h = document.createElement('p'); h.className = 'frhd'; h.textContent = rk ? `New people in here (${near.length})` : `New people near you (${near.length})`; rq.append(h); }
    for (const R of near) rq.append(frRow(R.n, rk ? 'in here with you' : `${Math.round(R.d)} m away`, true, [['ADD', 'yes', () => send({ t: 'fr', a: 'add', u: R.n })]]));
    if (!FRS.f.length && !FRS.in.length && !FRS.out.length) { const p = document.createElement('p'); p.className = 'onote'; p.textContent = 'No friends yet. Type your friend\'s username above.'; ls.append(p); }
  }
  function openFriends() { openPanel(); setTimeout(() => { const h = $('#olFrH'); if (h) h.scrollIntoView({ block: 'start' }); const i = $('#olFrIn'); if (i && !FRS.in.length) i.focus(); }, 60); }
  // the start screen: a new face sees "Create account" and "Sign in", a known one goes straight in
  function lobbyText() { const h = $('#haveBtn'), b = $('#onlBtn b'), known = !!S.me || !!(saved && saved.tok); if (h) h.hidden = known; if (b) b.textContent = known ? 'Enter Lagos' : 'Get your pass'; }
  function openLive(k) { S.wantLive = true; if (!S.me) setTab(k || (saved && saved.name ? 'in' : 'new')); openPanel(); S.wantLive = true; const i = $(S.tab === 'in' ? '#olLog' : '#olMail'); if (i && !i.value && !api.touch()) setTimeout(() => i.focus(), 50); }
  // an account from before emails: ask for it on the way in, once a day; true = the card is open and `then` comes after it
  function askMail(then) { if (!S.me || S.me.email) return false; const d = String(Math.floor(Date.now() / 864e5)); try { if (localStorage.getItem('naija-askmail') === d) return false; localStorage.setItem('naija-askmail', d); } catch (e) { return false; } setTab('mail'); openPanel(); S.mailThen = then; return true; }
  // signed out: back to the start screen (there is no playing without an account)
  function outNow() { save(null); S.me = null; dropAll(); restoreGuest(); ui(); toStart(); }
  function toStart() { if (api.started()) setTimeout(() => location.reload(), 900); }
  function bind() {
    const P = $('#onlinePanel'); if (!P) return;
    $('#onlBtn') && $('#onlBtn').addEventListener('click', () => { if (S.kicked) { S.kicked = false; S.tries = 0; connect(); } if (api.goLive && !api.started()) { api.goLive(); return; } openPanel(); });
    $('#olSetBtn') && $('#olSetBtn').addEventListener('click', openPanel);
    $('#olClose').addEventListener('click', closePanel);
    P.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') closePanel(); });
    dobPick(); for (const s of ['#olDobD', '#olDobM', '#olDobY']) $(s).addEventListener('change', () => { hideMsg(); pass(S.tab); });
    $('#olForm').addEventListener('submit', e => { e.preventDefault(); submit(); });
    $('#haveBtn').addEventListener('click', () => openLive('in'));
    $('#olBack').addEventListener('click', () => { S.step = 1; hideMsg(); view(); });
    $('#olSwap').addEventListener('click', () => { if (S.tab === 'mail') { closePanel(); return; } if (S.tab === 'in' && api.needPick && api.needPick()) { closePanel(); return; } setTab(S.tab === 'new' ? 'in' : 'new'); });
    $('#olEye').addEventListener('click', () => { const i = $('#olPass'), on = i.type === 'password'; i.type = on ? 'text' : 'password'; $('#olEye').textContent = on ? 'Hide' : 'Show'; $('#olEye').setAttribute('aria-pressed', String(on)); });
    $('#olUser').addEventListener('input', () => { hideMsg(); nameLook(); pass(S.tab); }); $('#olLog').addEventListener('input', () => pass(S.tab));
    $('#olForgot').addEventListener('click', () => { const f = $('#olForgotF'); f.hidden = !f.hidden; $('#olResetF').hidden = true; if (!f.hidden) $('#olFUser').value = $('#olLog').value; hideMsg(); view(); });
    $('#olForgotF').addEventListener('submit', e => { e.preventDefault(); if (S.busy) return; const u = $('#olFUser').value.trim(); if (u.length < 3) return showErr('forgot', 'Type your email or player name.'); S.busy = true; buttons(); send({ t: 'forgot', u }); });
    $('#olResetF').addEventListener('submit', e => { e.preventDefault(); if (S.busy) return; S.busy = true; buttons(); send({ t: 'reset', u: $('#olFUser').value.trim(), code: $('#olCode').value.trim(), p: $('#olRPass').value }); });
    $('#olMailForm').addEventListener('submit', e => { e.preventDefault(); send({ t: 'email', e: $('#olMail2').value.trim() }); });
    $('#olPwForm').addEventListener('submit', e => { e.preventDefault(); if (S.busy) return; const p = $('#olNew').value; if (p.length < 6) return showErr('pw', 'New password: at least 6 characters.'); S.busy = true; buttons(); send({ t: 'pw', old: $('#olOld').value, p }); });
    $('#olDelForm').addEventListener('submit', e => { e.preventDefault(); if (S.busy) return; const p = $('#olDelPw').value; if (!p) return showErr('del', 'Type your password to delete the account.'); if (!confirm('Delete your Naija Streets account for good? There is no way back.')) return; S.busy = true; buttons(); send({ t: 'del', p }); $('#olDelPw').value = ''; });
    $('#olOut').addEventListener('click', () => { if (!send({ t: 'out' })) outNow(); });
    $('#olKickGo').addEventListener('click', () => { S.kicked = false; S.tries = 0; if (S.ws) send({ t: 'hi', v: PROTO, tok: saved && saved.tok }); else connect(); });
    // friends
    $('#olFrForm') && $('#olFrForm').addEventListener('submit', e => { e.preventDefault(); const u = $('#olFrIn').value.trim(); if (u.length < 3) return frMsg('Type your friend\'s username.', false); if (send({ t: 'fr', a: 'add', u })) $('#olFrIn').value = ''; });
    $('#frBtn') && $('#frBtn').addEventListener('click', openFriends);
    // chat
    { const q = $('#onlN'); if (q) q.addEventListener('click', () => { if (api.people) api.people('near'); }); }
    $('#chatBtn').addEventListener('click', () => { if (CH.open) closeChat(); else if (api.people) api.people(); else openChat(); });
    $('#chatBar').addEventListener('submit', e => { e.preventDefault(); sendChat(); });
    $('#chatBar').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') closeChat(); });
    $('#chatX').addEventListener('click', closeChat);
    for (const b of document.querySelectorAll('#chatSeg button')) b.addEventListener('click', () => { CH.ch = b.dataset.ch; chatSeg(); $('#chatIn').focus(); });
    addEventListener('keydown', e => { if (e.key === 'Enter' && S.me && api.started() && !CH.open && !/\b(pplon|talkon)\b/.test(document.body.className) && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) && $('#onlinePanel').hidden) { e.preventDefault(); openChat(); } });
  }

  bind();
  $('#onlRow') && ($('#onlRow').hidden = false);
  if (saved && saved.tok) connect();   // signed in last time: straight back online
  ui();

  return {
    frame, cash, tell, openPanel, openChat, send, bubble, faceSprite, FACE, jobOf: id => { const R = RS.get(id); return R ? R.jb || '' : ''; },
    loud: ch => { CH.ch = ch; openChat(); }, closeChat: () => { if (CH.open) closeChat(); }, hush: () => { if (CH.open) closeChat(); CH.lines = []; drawChat(); for (const R of RS.values()) if (R.bub) R.bubT = 0; }, lookNow: lookTick, openFriends,
    // a friend's motor right by you, stopped or slow (to ride with them), and where it is now while you ride
    friendCar: (x, z) => { let best = null, bd = 1e9; for (const R of RS.values()) { const s = R.s; if (!s || !isFr(R.n) || !s.v || s.rd || s.in || s.v === 'skate' || Math.abs(s.s) > 3 || ridersOf(R.id).length >= seatsFor(s.v).length) continue;
      const W = R.car && R.car.def ? R.car.def.W / 2 + 2.2 : 3.6, d = Math.hypot(s.x - x, s.z - z); if (d < Math.max(W, 3.2) + 1 && d < bd) { bd = d; best = { id: R.id, n: R.n, type: s.v, vc: s.vc, x: s.x, y: s.y, z: s.z, h: s.r }; } } return best; },
    friendPose: id => { const R = RS.get(id); if (!R || !R.s || !R.s.v || R.s.in || !isFr(R.n)) return null; return R.s; },
    isFriend: isFr, get myId() { return S.me ? S.me.id : 0; },
    // the chat room of a building (src/chatroom.js): its words in the list, the third choice in the chat bar, who is a friend (1) or was asked (2), who is muted
    roomSaid: (n, m) => { if (CH.mute.has(n.toLowerCase())) return; const mine = !!S.me && n === S.me.name; if (mine && api.talk) api.talk.sent('', 'r'); line({ n, m, ch: 'r', mine }); },
    line, whoAt, facing, whoIs, lastLine: () => { const l = [...CH.lines].reverse().find(l => !l.mine); return l && performance.now() - l.t < 30000 ? () => answer(l) : null; },
    roomSeg: on => { const q = document.querySelector('#chatSeg button[data-ch=r]'); if (q) q.hidden = !on; if (!on) { if (CH.ch === 'r') { CH.ch = 'n'; chatSeg(); } if (CH.lines.some(l => l.ch === 'r')) { CH.lines = CH.lines.filter(l => l.ch !== 'r'); drawChat(); } } },
    friendState: n => (isFr(n) ? 1 : has(FRS.out, n) ? 2 : 0), isMuted: n => CH.mute.has(n.toLowerCase()), mute: n => muteAsk(n), nameCol,
    mySeat: (host, type) => { const i = S.me ? seatOf(host, S.me.id, type) : 1; return i < 0 ? 1 : i; },
    frUI: () => frUI(),
    friendHomes: key => (S.me ? FRS.f.filter(f => f.on && f.h && f.h === `${key}@${f.n}`).map(f => f.n) : []),   // the friends who are home in that house now
    friends: () => (S.me ? FRS.f.map(f => ({ n: f.n, on: !!f.on, home: !!f.h && !/^resto@/.test(f.h) })) : []),
    inRoom: () => { const k = api.roomKey ? api.roomKey() : ''; return k ? [...RS.values()].filter(R => R.s && R.s.in === k).map(R => R.n) : []; },   // everybody you see in this room
    shownHere: () => { let n = 0; for (const R of RS.values()) if (R.here) n++; return n; },   // the real people drawn around you in this room
    carAt: (x, z, r) => { for (const R of RS.values()) if (R.s && !R.s.in && R.s.v && Math.hypot(R.s.x - x, R.s.z - z) < r) return true; return false; },   // another player's car stands there
    someoneAt: (x, z, r) => { const k = api.roomKey ? api.roomKey() : ''; for (const R of RS.values()) if (R.s && (R.s.in || '') === k && (R.s.a === 'si' || /^(ck|w[tsdc])$/.test(R.s.a) || R.s.a === 'ea' || /^q[\da]$/.test(R.s.a) || /^sh\d/.test(R.s.a)) && Math.hypot(R.s.x - x, R.s.z - z) < r) return R.n || true; return false; },
    bodyOf: n => { for (const R of RS.values()) if (R.n === n && R.inner && R.s) return R; return null; },   // the body drawn for a player you see
    friendsHere: () => { const k = api.roomKey ? api.roomKey() : ''; return k ? [...RS.values()].filter(R => R.s && R.s.in === k && isFr(R.n)).map(R => R.n) : []; },
    // the other players you could hit: on foot, in sight, not lying down (where they are drawn now)
    targets: () => { const out = []; if (!S.me) return out; for (const R of RS.values()) { const s = R.s; if (!s || s.v || s.a === 'k' || !R.root || !R.root.visible) continue; out.push({ id: R.id, n: R.n, x: s.x, y: s.y, z: s.z }); } return out; },
    relink: () => { const w = S.ws; if (w && S.me) { w.onclose(); try { w.close(); } catch (e) { /* gone */ } } },   // the line looks open but nobody answers (a phone that changed from wifi to data): a new line at once
    hit: (id, k) => send({ t: 'hit', i: id, k }),
    // everybody near you: where they are, what they are doing ('k': lying down), their stars and badge
    nearby: () => { const out = []; for (const R of RS.values()) { const s = R.s; if (!s || !R.root || !R.root.visible) continue; out.push({ id: R.id, n: R.n, x: s.x, y: s.y, z: s.z, r: s.r, a: s.a, q: s.q | 0, v: s.v, w: R.w | 0, b: R.b || '', jb: R.jb || '', pt: R.pt || '', ed: R.ed || '', g: R.g || 'm' }); } return out; },
    bodies: () => [...RS.values()].filter(R => R.root && R.root.visible && R.inner && !R.seat).map(R => ({ id: R.id, n: R.n, jb: R.jb || '', bg: R.bg || '', cn: R.cn, inner: R.inner, f: R.f, body: R.bodyI && R.bodyI.inner === R.inner ? R.bodyI : (R.bodyI = { cast: R.cast, inner: R.inner, root: R.root }), yaw: R.s ? R.s.r : 0, y: R.s ? R.s.y : 0, x: R.s ? R.s.x : 0, z: R.s ? R.s.z : 0 })),   // who can be seen on foot (the sellers' side bags)
    dots: () => { const out = []; if (!api.inside()) for (const R of RS.values()) if (R.s && !R.s.in && R.d < 200) out.push([R.s.x, R.s.z, isFr(R.n) ? 1 : 0]); return out; },   // the real players round you, for the little map
    spot: id => { const R = RS.get(id); return R && R.s ? { x: R.s.x, y: R.s.y, z: R.s.z } : null; },
    get myId() { return S.me ? S.me.id : -1; },
    get signedIn() { return !!S.me; },
    get hasAccount() { return !!S.me || !!(saved && saved.tok); },
    openLive, askMail,
    get myName() { return S.me ? S.me.name : ''; },
    get count() { return RS.size; },
    debug: () => ({ st: S.st, me: S.me, n: S.n, last: S.last, ws: S.ws ? S.ws.readyState : -1, others: [...RS.values()].map(R => ({ id: R.id, n: R.n, c: R.c, body: !!R.root, vis: !!(R.root && R.root.visible), car: R.ck, clip: R.cn, d: Math.round(R.d), s: R.s && { x: R.s.x, z: R.s.z, a: R.s.a } })), cash: { srv: S.srv, pend: S.cpend.length }, chat: CH.lines.length }),
  };
}
