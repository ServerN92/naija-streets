import { IC, mk, face, know, emojis } from './chatlook.js?v=1';
// Players near you, private chats and groups: the card behind the chat button (server: dm.js, groups.js)
/* Real players around you, private chat and who may reach you (server/src/dm.js keeps them).
   The chat button opens this card: "People" (who is near), "Chats" (those who said yes, and friends), a chat, and "Who can message me".
   A stranger only says hi; the other one accepts, says not now or blocks. On quiet nobody's chat shows at all. */
/* Wide screens (a phone on its side, a computer): the list on the left and the chat on the right. A phone upright: one of the two at a time. */
const CSS = `#pplBox{position:fixed;z-index:46;right:calc(14px + env(safe-area-inset-right));top:calc(var(--gvt,0px) + 14px + env(safe-area-inset-top));width:min(420px,calc(100vw - 28px));height:min(600px,calc(var(--gvh,100dvh) - 28px));box-sizing:border-box;display:flex;background:var(--cp);border-radius:28px;color:var(--ct);font:700 14.5px/1.3 var(--cfn);box-shadow:var(--csh);overflow:hidden;user-select:none;-webkit-user-select:none}#pplBox.two{width:min(780px,calc(100vw - 28px))}
#pplBox[hidden],#pplBox [hidden]{display:none!important}#pplBox button{font:inherit;font-weight:800;cursor:pointer;color:inherit}
#pplBox .ls,#pplBox .cv{display:flex;flex-direction:column;min-width:0;min-height:0;flex:1}#pplBox .ls{background:var(--cl)}#pplBox.two .ls{flex:0 0 300px}#pplBox .cv{background:var(--cv)}
#pplBox header{display:flex;align-items:center;gap:9px;padding:11px 12px 7px}#pplBox header>div{flex:1;min-width:0}#pplBox h3{margin:0;font:800 18px/1.2 var(--cfn);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#pplBox header small{display:block;color:var(--cm);font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#pplBox .ib{flex:none;width:36px;height:36px;border:0;background:var(--cs);color:var(--cm);display:grid;place-items:center;border-radius:50%;padding:0;position:relative}#pplBox .ib::after{content:"";position:absolute;inset:-4px}#pplBox .ib svg{width:18px;height:18px}#pplBox .ib.lv{background:#138a48;color:#fff}
#pplBox .tp{display:flex;align-items:center;gap:6px;padding:11px 10px 8px}#pplBox .tabs{display:flex;flex:1;min-width:0}#pplBox .tabs button{flex:1 1 auto;min-width:0;height:38px;border-radius:99px;border:0;background:none;color:var(--cm);font-size:13.5px;padding:0 7px;white-space:nowrap}#pplBox .tabs button[aria-pressed=true]{background:var(--ca);color:#fff}#pplBox .tabs em,#pplBox .un{display:inline-block;font:800 11.5px/20px var(--cfn);min-width:20px;height:20px;border-radius:10px;background:#d2366f;color:#fff;text-align:center;padding:0 5px;box-sizing:border-box;margin-left:4px;flex:none}
#pplBox .bd{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:3px 10px 10px;display:flex;flex-direction:column;gap:3px;touch-action:pan-y;scrollbar-width:thin}#pplBox .cv .bd{padding:4px 14px 10px;gap:6px}
#pplBox .rw{display:flex;align-items:center;gap:9px;flex:none;width:100%;box-sizing:border-box;text-align:left;border-radius:20px;padding:7px 8px}#pplBox .rw.tap{cursor:pointer}#pplBox .rw.sel{background:var(--cp);box-shadow:0 2px 8px #0001}#pplBox .cv .rw{background:var(--cp);border:2px solid var(--cb)}#pplBox .rw>div{flex:1;min-width:0}#pplBox .rw b{display:block;font-size:15px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#pplBox .rw small{display:block;color:var(--cm);font-size:12.5px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#pplBox .rw .sd{flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:2px}#pplBox .rw .sd small{font-size:11.5px}
#pplBox .bt{flex:none;min-height:40px;padding:0 15px;border-radius:99px;border:0;background:var(--cs);color:var(--ca);font-size:13.5px}#pplBox .bt.go{background:var(--cg);color:#fff}#pplBox .bt.no{color:var(--cr)}#pplBox .bt[disabled]{opacity:.65}#pplBox .bd>.bt{align-self:flex-start;margin-top:6px}
#pplBox .li{display:flex;align-items:center;gap:4px;max-width:86%;align-self:flex-start;flex:none}#pplBox .li.mi{align-self:flex-end}#pplBox .li>.fc{align-self:flex-end;margin-right:3px}#pplBox .ln{position:relative;background:var(--cq);color:var(--ct);border-radius:19px 19px 19px 6px;padding:8px 14px;overflow-wrap:anywhere;font-size:15px;box-shadow:0 1px 5px #0000000f;user-select:text;-webkit-user-select:text}#pplBox .li.mi .ln{background:var(--cg);color:#fff;border-radius:19px 19px 6px 19px}#pplBox .ln.bge{background:none!important;box-shadow:none;font-size:38px;line-height:1.1;padding:2px 4px}#pplBox .ln b{display:block;font-size:12px;font-weight:800;color:var(--ca)}#pplBox .li.hrt{margin-bottom:11px}#pplBox .ln .re{position:absolute;right:-7px;bottom:-13px;font-style:normal;font-size:13px;line-height:1;background:var(--cp);border-radius:99px;padding:4px 6px;box-shadow:0 1px 4px #0003}#pplBox .li.mi .re{right:auto;left:-7px}
#pplBox .hb{flex:none;width:34px;height:34px;border:0;background:none;color:var(--cm);opacity:.55;padding:0;display:grid;place-items:center;border-radius:50%}#pplBox .hb svg{width:18px;height:18px}#pplBox .hb.on{opacity:1;color:#e0336f}#pplBox .hb.on svg{fill:currentColor}#pplBox .dy{align-self:center;color:var(--cm);font-size:12px;margin:5px 0 1px}
#pplBox .nt{color:var(--cm);margin:8px 6px;font-size:14px}#pplBox h4{margin:12px 8px 2px;font:800 12.5px/1.2 var(--cfn);color:var(--cm)}#pplBox .em0{margin:auto;text-align:center;color:var(--cm);max-width:250px;font-size:14.5px}#pplBox .em0 span{display:block;font-size:44px;line-height:1.25}#pplBox .em0 b{display:block;color:var(--ct);font-size:18px;font-weight:800}
#pplBox .op{display:block;width:100%;box-sizing:border-box;flex:none;text-align:left;padding:10px 15px;border-radius:20px;border:2px solid var(--cb);background:var(--cp)}#pplBox .op b{display:block;font-size:15.5px;font-weight:800}#pplBox .op small{color:var(--cm);font-size:12.5px;font-weight:700}#pplBox .op.no b{color:var(--cr)}#pplBox .op[aria-pressed=true]{border-color:var(--ca);background:var(--cs)}
#pplBox .ms{position:absolute;z-index:3;left:50%;top:8px;transform:translateX(-50%);max-width:88%;box-sizing:border-box;margin:0;padding:9px 17px;border-radius:99px;background:var(--ct);color:#fff;font-size:14px;text-align:center;box-shadow:0 4px 14px #0004}#pplBox .ms.bad{background:var(--cr);border-radius:20px}
#pplBox form{display:flex;align-items:center;gap:6px;padding:6px 12px calc(11px + env(safe-area-inset-bottom)*.4)}#pplBox input{flex:1;min-width:0;height:44px;box-sizing:border-box;font:700 16px/1.2 var(--cfn);color:var(--ct);background:var(--ci);border:2px solid var(--cb);border-radius:99px;padding:0 15px;outline:0;user-select:text;-webkit-user-select:text;color-scheme:light}#pplBox input:focus{border-color:var(--ca)}#pplBox input::placeholder{color:var(--cm);opacity:1}#pplBox .fi{flex:none;margin:2px 0 5px}
#pplBox .sm{flex:none;width:40px;height:44px;border:0;background:none;padding:0;display:grid;place-items:center;font-size:25px;line-height:1;color:var(--ca);border-radius:14px}#pplBox .sm svg{width:25px;height:25px}#pplBox .sm.lv{color:#138a48}#pplBox .sg{flex:none;width:46px;height:46px;border:0;border-radius:var(--crd);background:var(--cg);color:#fff;display:grid;place-items:center;padding:0}#pplBox .sg svg{width:21px;height:21px}#pplBox .emo{margin:0 12px;max-height:134px;overflow-y:auto;background:var(--cp);border:2px solid var(--cb);border-radius:20px;padding:5px;flex:none;touch-action:pan-y}
#pplBox .emo button{font-size:27px;height:44px}#pplBox .lvc button{color:#fff}#pplBox .lvc button.no{color:var(--cr)}#pplBox .ft{display:flex;gap:7px;padding:6px 10px calc(11px + env(safe-area-inset-bottom)*.4)}#pplBox .ft .bt{flex:1;padding:0 6px}
body.filming #pplBox{display:none}#chatBtn{position:relative}#chatBtn em{position:absolute;top:-4px;right:-4px;min-width:18px;height:18px;border-radius:9px;background:#e5484d;color:#fff;font:700 11px/18px sans-serif;font-style:normal;text-align:center}#chatBtn em[hidden]{display:none}#chatBtn.quiet{opacity:.7}
@media (max-height:480px){#pplBox{top:calc(var(--gvt,0px) + 8px);height:calc(var(--gvh,100dvh) - 16px)}#pplBox.two{right:auto;left:50%;transform:translateX(-50%);width:min(780px,calc(100vw - 28px - env(safe-area-inset-left) - env(safe-area-inset-right)))}#pplBox.two .ls{flex-basis:min(300px,42%)}#pplBox .tp{padding:8px 8px 5px}#pplBox header{padding:8px 11px 4px}#pplBox .rw{padding:5px 7px}#pplBox form,#pplBox .ft{padding:4px 10px 8px}#pplBox .emo{max-height:92px}}
#pplBox.kb{top:calc(var(--gvt,0px) + 4px);height:calc(var(--gvh,100dvh) - 8px)}#pplBox.kb.r .ls,#pplBox.kb .ft,#pplBox.kb .cv header small{display:none}#pplBox.kb form{padding:4px 10px 6px}#pplBox.kb .cv header{padding:5px 10px 2px}`;
const WHO = [['People near me', 'They must say hi first'], ['Friends only', 'Strangers cannot reach me'], ['Nobody, quiet', 'No chat of any player shows on my screen']];
const WHY = [['insult', 'Insults'], ['sex', 'Dirty talk'], ['scam', 'Scam or begging for money'], ['threat', 'Threats'], ['other', 'Something else']];

export function createPeople(A) {
  const st = mk('style'); st.textContent = CSS; document.head.append(st);
  let D = { who: 0, age: 1, hi: [], l: [], blk: [] }, N = null, All = null, view = 'near', tab = 'near', who = '', T = null, open = false, find = '', shown = '', held = false, sure = '', sureT = 0;
  let G = { l: [], ask: [] }, gid = 0, GT = null, ret = '', pick = new Set(), said = {};   // group chats (server/src/groups.js): the list, the open one, friends picked for a new one
  const ms = mk('p', 'ms'); ms.hidden = true; ms.setAttribute('role', 'status'); const P = mk('section'); P.id = 'pplBox'; P.hidden = true; P.setAttribute('role', 'dialog'); P.setAttribute('aria-label', 'Players');
  const two = () => innerWidth >= 640, main = () => view === 'near' || view === 'list' || view === 'groups';
  const icon = (svg, label, f, c = '') => { const b = mk('button', 'ib ' + c); b.type = 'button'; b.innerHTML = svg; b.setAttribute('aria-label', label); b.addEventListener('click', f); return b; };
  const button = (t, c, f) => { const b = mk('button', 'bt ' + c, t); b.type = 'button'; b.addEventListener('click', f); return b; };
  const ls = mk('div', 'ls'), cv = mk('div', 'cv'), tp = mk('div', 'tp'), tabs = mk('div', 'tabs'), lb = mk('div', 'bd'), wh = icon(IC.moon, 'Who can message me', () => go('set')), x1 = icon(IC.x, 'Close', () => close());
  const hd = mk('header'), hh = mk('div'), h3 = mk('h3'), sm = mk('small'), hf = mk('span'), bk = icon(IC.back, 'Back', () => go(back()), 'bk'), mo = icon(IC.dots, 'More', () => go(view === 'gchat' ? 'ginfo' : 'card')); hh.append(h3, sm); hd.append(bk, hf, hh, mo, icon(IC.x, 'Close', () => close()));
  const bd = mk('div', 'bd'), fm = mk('form'), inp = mk('input'), gb = mk('button', 'sg'), ft = mk('div', 'ft'); inp.autocomplete = 'off'; inp.maxLength = 120; inp.enterKeyHint = 'send'; inp.setAttribute('aria-label', 'Your message'); gb.innerHTML = IC.send; gb.setAttribute('aria-label', 'Send');
  const sb = (html, label, f) => { const q = mk('button', 'sm'); q.type = 'button'; q.innerHTML = html; q.setAttribute('aria-label', label); q.title = label; q.addEventListener('click', f); return q; }, dest = () => (view === 'gchat' ? { n: GT ? GT.n : 'the group', g: gid } : { n: who });
  const eb = sb('😊', 'Emojis', () => { ep.hidden = !ep.hidden; if (!ep.hidden) { inp.blur(); bd.scrollTop = 1e9; } }), pb = sb(IC.pin, 'Share my live map', () => { inp.blur(); ep.hidden = true; A.live.sheet(dest()); }), ep = emojis(e => { inp.value = (inp.value + e).slice(0, 120); if (!A.touch) inp.focus(); }); ep.hidden = true; inp.addEventListener('focus', () => { if (A.touch) ep.hidden = true; });
  fm.append(eb, pb, inp, gb); tp.append(tabs, wh, x1); let msT = 0;
  const tell = (t, bad) => { if (!open) return A.toast(t, 3); ms.textContent = t; ms.className = 'ms' + (bad ? ' bad' : ''); ms.hidden = false; clearTimeout(msT); msT = setTimeout(() => { ms.hidden = true; }, 3500); };   // the card covers the game's own messages, so it has its own line
  const gi = mk('input', 'fi'); gi.maxLength = 24; gi.placeholder = 'Name of the group'; gi.autocomplete = 'off'; gi.setAttribute('aria-label', 'Name of the group');
  const di = mk('input', 'fi'); di.type = 'date'; di.setAttribute('aria-label', 'Your date of birth');
  const f2 = mk('div', 'ft'), f2b = button('', 'go', () => make()); f2.append(f2b); ls.append(tp, lb, ft); cv.append(hd, bd, ep, fm, f2); P.append(ls, cv, ms);
  const fi = mk('input', 'fi'); fi.type = 'search'; fi.placeholder = 'Find a name'; fi.maxLength = 20; fi.autocomplete = 'off'; fi.setAttribute('aria-label', 'Find a name'); fi.addEventListener('input', () => { find = fi.value.trim().toLowerCase(); draw(1); });
  const f1 = [button('📣 All near me', '', () => { close(); A.loud('n'); }), button('📣 All Lagos', '', () => { close(); A.loud('a'); }), button('Make a group', 'go', () => go('gnew'))]; ft.append(...f1);
  const H = mk('div'); H.id = 'pplHi'; H.hidden = true; H.setAttribute('role', 'alert'); document.body.append(P, H); A.talk.band(H);
  const cb = document.getElementById('chatBtn'), em = mk('em'); em.hidden = true; if (cb) cb.append(em);
  const send = o => { if (!A.send({ t: 'dm', ...o })) { A.toast('Not connected right now.', 2); return false; } return true; };
  const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase(), gun = () => (D.who === 2 ? 0 : G.l.reduce((a, c) => a + (c.un || 0), 0)), cun = () => D.l.reduce((a, c) => a + (c.un || 0), 0), unread = () => cun() + gun();
  const back = () => (view === 'card' ? (T ? 'chat' : ret || 'near') : view === 'ginfo' ? 'gchat' : view === 'gadd' ? 'ginfo' : view === 'gchat' || view === 'gnew' ? 'groups' : view === 'rep' ? 'card' : view === 'chat' ? 'list' : 'near');
  // a line of the list: the face, two lines of words, and at the end buttons or the time. `f`: a tap opens it
  const row = (n, s, end, o, f, sel) => { const r = mk('div', 'rw' + (f ? ' tap' : '') + (sel ? ' sel' : '')), d = mk('div'); if (f) { r.setAttribute('role', 'button'); r.tabIndex = 0; r.addEventListener('click', e => { if (!e.target.closest('button')) f(); }); r.addEventListener('keydown', e => { if (e.target === r && e.key === 'Enter') f(); }); } d.append(mk('b', '', n)); if (s) d.append(mk('small', '', s)); r.append(face(n, 44, o), d, ...end); return r; };
  const side = (t, un) => { const d = mk('span', 'sd'); d.append(mk('small', '', when(t))); if (un) d.append(mk('span', 'un', un)); return d; };
  // the map button of a name in the list: green when they share with you (a tap leads to them), else you share with them
  const mapb = (n, g) => { const l = !g && A.live.live(n), b = icon(IC.pin, l ? `Go to ${n}` : `Share my live map with ${n}`, () => { if (l) { close(); A.live.go(n); } else A.live.sheet(g ? { n, g } : { n }); }, l ? 'lv' : ''); return b; };
  const when = t => { const d = Date.now() - t; return d < 6e4 ? 'now' : d < 36e5 ? `${Math.floor(d / 6e4)} min` : d < 864e5 ? `${Math.floor(d / 36e5)} h` : `${Math.floor(d / 864e5)} d`; };
  const day = t => { const d = new Date(t), n = new Date(); return d.toDateString() === n.toDateString() ? 'Today' : new Date(n - 864e5).toDateString() === d.toDateString() ? 'Yesterday' : d.toLocaleDateString('en-NG', { day: 'numeric', month: 'long' }); };
  const op = (t, s, c, f) => { const o = mk('button', 'op ' + c); o.type = 'button'; o.append(mk('b', '', t)); if (s) o.append(mk('small', '', s)); o.addEventListener('click', f); return o; };
  // a second tap for what cannot be taken back
  const twice = (k, f) => { if (sure === k && performance.now() - sureT < 4000) { sure = ''; f(); } else { sure = k; sureT = performance.now(); setTimeout(() => draw(1), 4100); draw(1); } }, isSure = k => sure === k && performance.now() - sureT < 4000;
  function make() { const n = gi.value.trim(); if (n.length < 3) { tell('Give the group a name, 3 letters or more.', 1); if (!A.touch) gi.focus(); return; } send({ t: 'gr', a: 'new', n, u: [...pick] }); }
  function dob() { dobOn = true; lb.append(mk('p', 'nt', 'Put your date of birth once to chat with players. Nobody else sees it.'), di, button('Save', 'go', () => { if (di.value) send({ a: 'dob', dob: di.value }); else tell('Choose your date of birth.', 1); })); }
  const pass = n => !find || String(n).toLowerCase().includes(find);
  function go(v, n) { ms.hidden = true; if (v === 'card' && view === 'ginfo') { ret = 'ginfo'; T = null; } else if (v !== 'card' && v !== 'rep') ret = ''; view = v; ep.hidden = true; if (main()) tab = v; else if (v === 'chat') { if (tab === 'groups') tab = 'list'; } else if (/^(gchat|gnew)$/.test(v)) tab = 'groups'; if (v === 'groups') { GT = null; send({ t: 'gr', a: 'list' }); } if (v === 'gnew') { gi.value = ''; pick = new Set(); } if (v === 'gchat') { if (n !== undefined) { gid = n; GT = null; } n = undefined; if (!GT) send({ t: 'gr', a: 'open', g: gid }); inp.value = ''; } if (n !== undefined) { who = n; T = null; } if (v === 'near') { who = ''; T = null; send({ a: 'near' }); send({ a: 'all' }); } if (v === 'list') { T = null; send({ a: 'list' }); } if (v === 'chat') { if (!T) send({ a: 'open', n: who }); inp.value = ''; } if (v === 'set') send({ a: 'list' }); draw(1); bd.scrollTop = v === 'chat' || v === 'gchat' ? 1e9 : 0; if ((v === 'chat' || v === 'gchat') && !A.touch) setTimeout(() => { if (!fm.hidden) inp.focus(); }, 40); }
  function draw(force) {
    const u = unread() + D.hi.length + (D.who === 2 ? 0 : G.ask.length); if (cb) { em.hidden = !u; em.textContent = u > 99 ? '99' : u; cb.classList.toggle('quiet', D.who === 2); } A.count(unread()); if (!open) return;
    const W = two(), M0 = main(), Lv = A.live.list().map(f => [f.n, f.i, f.s, Math.round((f.e - Date.now()) / 6e4)]), key = JSON.stringify([view, tab, W, who, D, N, All, T, sure, find, G, gid, GT, [...pick], Lv, A.live.test().mine]); if (!force && (key === shown || held)) return; shown = key;
    const typing = [fi, gi, di].find(q => q === document.activeElement); P.classList.toggle('two', W); P.classList.toggle('r', !M0); ls.hidden = !W && !M0; cv.hidden = !W && M0; if (!ls.hidden) drawL(); if (!cv.hidden) drawR(force); if (typing && typing.isConnected) typing.focus();
  }
  // everybody online now, friends first: their names, and a way to them. Those shown above (close to you, or saying hi) are not repeated
  function everyone(skip) {
    if (!All) return; const L = All.l.filter(p => pass(p.n) && !skip.some(q => same(q.n, p.n))), F = L.filter(p => p.fr), O = L.filter(p => !p.fr);
    const one = p => { const st = p.fr ? 1 : A.friend(p.n), j = A.jobWord(p.jb), can = p.s === 2, b = can ? button('Chat', 'go', () => go('chat', p.n)) : st === 2 ? button('Asked', '', () => {}) : p.fr ? null : button('Add', 'go', () => { A.addFriend(p.n); tell(`Friend request sent to ${p.n}.`); setTimeout(() => draw(1), 600); }); if (b && st === 2 && !can) b.disabled = true;
      lb.append(row(p.n, [p.d != null ? p.d + ' m away' : '', p.fr ? 'friend' : j].filter(Boolean).join(' · ') || 'in Naija Streets now', p.fr && D.who !== 2 ? [mapb(p.n), ...(b ? [b] : [])] : b ? [b] : [], 1, () => { T = null; go('card', p.n); }, view === 'card' && same(p.n, who))); };
    if (F.length) { lb.append(mk('h4', '', 'Friends online')); F.forEach(one); }
    if (O.length) { lb.append(mk('h4', '', skip.length || F.length ? 'Everybody else online' : 'Everybody online')); O.forEach(one); }
    if (!L.length && !skip.length) lb.append(mk('p', 'nt', find ? 'Nobody online has that name.' : 'You are the only player online right now. Call your friends!'));
  }
  function drawL() {
    const y = lb.scrollTop, q2 = D.who === 2; x1.hidden = two(); ft.hidden = q2 || !D.age; f1[0].hidden = f1[1].hidden = tab === 'groups'; f1[2].hidden = tab !== 'groups'; lb.textContent = tabs.textContent = '';
    for (const [k, t, c] of [['near', All ? `Online ${All.n}` : 'Online', D.hi.length], ['list', 'Chats', cun()], ['groups', 'Groups', q2 ? 0 : gun() + G.ask.length]]) { const b = mk('button', '', t); b.type = 'button'; b.setAttribute('aria-pressed', String(tab === k)); if (c) b.append(mk('em', '', c)); b.addEventListener('click', () => go(k)); tabs.append(b); }
    if (q2) { lb.append(mk('p', 'nt', 'You are on quiet, so no chat of any player shows here.'), button('Change it', 'go', () => go('set'))); if (tab === 'near') everyone([]); lb.scrollTop = y; return; }
    if (tab !== 'groups') if (tab === 'near' ? (All && All.l.length > 6) || find : D.l.length > 5 || find) lb.append(fi);
    if (tab === 'near') {
      if (!D.age) { dob(); everyone([]); lb.scrollTop = y; return; } dobOn = false;
      for (const h of D.hi) lb.append(row(h.n, `Says: ${h.m}`, [button('Reply', 'go', () => { close(); A.talk.open(h.n, { id: h.i, say: h.m, type: 1 }); }), icon(IC.x, 'Ignore', () => no(h.n))], 1));
      const L = N ? N.l.filter(p => pass(p.n) && !D.hi.some(h => same(h.n, p.n))) : [];
      if (L.length) lb.append(mk('h4', '', 'Close to you'));
      for (const p of L) { const j = A.job(p.i), s = [p.d + ' m away', p.fr ? 'friend' : j].filter(Boolean).join(' · '), w = button(p.fr || p.k ? 'Chat' : p.w ? 'Waiting…' : 'Message', p.w && !p.k ? '' : 'go', () => (p.fr || p.k ? go('chat', p.n) : (close(), A.talk.open(p.n, { id: p.i })))); w.disabled = !!p.w && !p.k && !p.fr; lb.append(row(p.n, s, p.fr || p.k ? [mapb(p.n), w] : [w], 1)); }
      if (!N && !All) lb.append(mk('p', 'nt', 'Looking around…'));
      if (N && N.off) lb.append(mk('p', 'nt', `${N.off} more ${N.off === 1 ? 'player' : 'players'} here ${N.off === 1 ? 'is' : 'are'} not taking messages now.`));
      everyone([...L, ...D.hi]);
    } else if (tab === 'list') {
      const L = D.l.filter(c => pass(c.n)), F = A.friends().filter(f => pass(f.n) && !D.l.some(c => same(c.n, f.n)));
      for (const c of L) { lb.append(row(c.n, (c.me ? 'You: ' : '') + c.m, [mapb(c.n), side(c.t, c.un)], c.on, () => go('chat', c.n), view !== 'list' && same(c.n, who) && view !== 'gchat')); }
      if (F.length) { lb.append(mk('h4', '', 'Your friends')); for (const f of F) lb.append(row(f.n, f.on ? 'Online now' : 'Offline', [mapb(f.n)], f.on, () => go('chat', f.n), view === 'chat' && same(f.n, who))); }
      if (!L.length && !F.length) lb.append(mk('p', 'nt', find ? 'No chat with that name.' : 'No chats yet. Say hi to somebody near you, and the chat opens when they accept.'));
    } else if (tab === 'groups') {
      if (!D.age) return dob(); dobOn = false;
      for (const a of G.ask) lb.append(row(a.n, `${a.by} wants you in this group`, [button('Join', 'go', () => { send({ t: 'gr', a: 'yes', g: a.i }); gid = a.i; GT = null; view = 'gchat'; draw(1); }), icon(IC.x, `No to ${a.n}`, () => send({ t: 'gr', a: 'no', g: a.i }))], 0));
      for (const c of G.l) { lb.append(row(c.n, c.m ? `${c.me ? 'You' : c.by}: ${c.m}` : `${c.c} ${c.c === 1 ? 'person' : 'people'}, no message yet`, [side(c.t, c.un)], 0, () => go('gchat', c.i), /^g(chat|info|add)$/.test(view) && c.i === gid)); }
      if (!G.l.length && !G.ask.length) lb.append(mk('p', 'nt', 'No group yet. Make one, give it a name and add your friends.'));
    }
    lb.scrollTop = y;
  }
  const big = m => /^(?:[\p{Extended_Pictographic}\p{Regional_Indicator}\uFE0F\u{1F3FB}-\u{1F3FF}\s]){1,8}$/u.test(m);   // only emojis: they show big
  function heart(l) { if (!l[3]) return; l[4] = l[4] ? 0 : 1; send({ a: 'heart', n: who, i: l[3], h: l[4] }); draw(1); }
  function drawR(force) {
    const y = bd.scrollTop, low = bd.scrollHeight - y - bd.clientHeight < 50, M0 = main(); bd.textContent = hf.textContent = '';
    bk.hidden = two() && /^(chat|gchat|gnew|set)$/.test(view) || M0; mo.hidden = view !== 'chat' && !(view === 'gchat' && GT); f2.hidden = view !== 'gnew'; f2b.textContent = pick.size ? `Make the group with ${pick.size} ${pick.size === 1 ? 'friend' : 'friends'}` : 'Make the group'; fm.hidden = view === 'gchat' ? !GT : view !== 'chat' || !T || !!T.no; if (fm.hidden) ep.hidden = true; pb.classList.toggle('lv', !fm.hidden && !!A.live.sharing(dest())); P.dataset.v = view;
    if (M0) { h3.textContent = sm.textContent = ''; const e = mk('div', 'em0'), t = { near: ['👋', 'Real people playing now', 'Tap a name to see them, say hi, or add them as a friend.'], list: ['💬', 'Your chats', 'Tap a name to open the chat.'], groups: ['🎉', 'Your groups', 'Tap a group, or make a new one with your friends.'] }[tab]; e.append(mk('span', '', t[0]), mk('b', '', t[1]), t[2]); bd.append(e); return; }
    if (view === 'chat') {
      h3.textContent = who; const c = D.l.find(c => same(c.n, who)); hf.append(face(who, 40, c ? c.on : T && T.on)); sm.textContent = !T ? 'Opening…' : (T.fr ? 'Your friend · ' : '') + ((c ? c.on : T.on) ? 'online' : 'offline, they will see it later'); if (!T) return; let k = '';
      for (const L of T.l) { const [me, m, t, id, h, kd] = L, q = day(t); if (q !== k) { k = q; bd.append(mk('span', 'dy', q)); }
        const r = mk('div', 'li' + (me ? ' mi' : '') + (h ? ' hrt' : '')); if (kd === 1) { r.append(A.live.card(me ? '' : who, t, { n: who })); bd.append(r); continue; }
        const l = mk('div', 'ln' + (big(m) ? ' bge' : ''), m); if (h) l.append(mk('i', 're', '❤️')); r.append(l); if (!me && id) { l.addEventListener('dblclick', () => heart(L)); const b = mk('button', 'hb' + (h ? ' on' : '')); b.type = 'button'; b.innerHTML = IC.heart; b.setAttribute('aria-label', h ? 'Take the heart back' : 'Give it a heart'); b.addEventListener('click', () => heart(L)); r.append(b); } bd.append(r); }
      if (!T.l.length && !T.no) bd.append(mk('p', 'nt', `Write the first message to ${who}.`)); if (T.no) bd.append(mk('p', 'nt', T.no)); inp.placeholder = `Message ${who}…`; bd.scrollTop = low || force ? 1e9 : y; return;
    } else if (view === 'gnew') {
      h3.textContent = 'New group'; sm.textContent = 'You are the boss of it'; bd.append(gi); const F = A.friends(); bd.append(mk('h4', '', F.length ? 'Add your friends' : 'No friends yet'));
      if (!F.length) bd.append(mk('p', 'nt', 'You can make the group now and add people later. To make a friend, tap a player and choose Add friend.'));
      for (const f of F) { const on = pick.has(f.n), b = button(on ? 'Added' : 'Add', on ? 'go' : '', () => { if (on) pick.delete(f.n); else pick.add(f.n); draw(); }); b.setAttribute('aria-pressed', String(on)); bd.append(row(f.n, f.on ? 'Online now' : 'Offline', [b], f.on)); }
    } else if (view === 'gchat') {
      const c = G.l.find(c => c.i === gid); h3.textContent = GT ? GT.n : c ? c.n : 'Group'; hf.append(face(h3.textContent, 40)); if (!GT) { sm.textContent = 'Opening…'; return; } const M = GT.mem.filter(m => !m.w), o = M.filter(m => m.on).length; sm.textContent = `${M.length} ${M.length === 1 ? 'person' : 'people'} · ${o} online`; let k = '', p = null;
      for (const [n, m, t, kd] of GT.l) { if (n && A.muted(n)) continue; const q = day(t); if (q !== k) { k = q; p = null; bd.append(mk('span', 'dy', q)); } const r = mk('div', 'li' + (n ? '' : ' mi')); if (n) { const f = face(n, 28); if (n === p) f.style.visibility = 'hidden'; r.append(f); }
        if (kd === 1) r.append(A.live.card(n, t, { n: GT.n, g: gid })); else { const l = mk('div', 'ln' + (big(m) ? ' bge' : '')); if (n && n !== p) l.append(mk('b', '', n)); l.append(mk('span', '', m)); r.append(l); } bd.append(r); p = n; }
      if (!GT.l.length) bd.append(mk('p', 'nt', M.length > 1 ? 'Say something to the group.' : 'Nobody has joined yet. They get your request in the game and join when they say yes.')); inp.placeholder = 'Write to the group…'; bd.scrollTop = low || force ? 1e9 : y; return;
    } else if (view === 'ginfo' && GT) {
      h3.textContent = GT.n; sm.textContent = GT.o ? 'You are the boss' : `Boss: ${GT.b}`; if (GT.o) bd.append(op('Add friends', 'They join when they say yes', '', () => go('gadd')));
      for (const m of GT.mem) { const mine = same(m.n, A.me()), e = !mine && GT.o ? [button(isSure('k' + m.n) ? 'Sure?' : m.w ? 'Cancel' : 'Remove', 'no', q => { q.stopPropagation(); twice('k' + m.n, () => send({ t: 'gr', a: 'kick', g: gid, n: m.n })); })] : []; const r = row(m.n + (mine ? ' (you)' : ''), m.w ? 'Asked, no answer yet' : same(m.n, GT.b) ? 'Boss of the group' : m.on ? 'Online now' : 'Offline', e, m.on); if (!mine) { const t = r.querySelector('div'); t.setAttribute('role', 'button'); t.tabIndex = 0; t.style.cursor = 'pointer'; t.addEventListener('click', () => go('card', m.n)); } bd.append(r); }
      bd.append(op(isSure('out') ? 'Sure? Tap again to leave' : 'Leave the group', GT.o && GT.mem.filter(m => !m.w).length > 1 ? 'The oldest member becomes the boss' : 'You will not get its messages again', '', () => twice('out', () => send({ t: 'gr', a: 'out', g: gid }))));
      if (GT.o) bd.append(op(isSure('end') ? 'Sure? Tap again to delete' : 'Delete the group', 'It goes away for everybody', 'no', () => twice('end', () => send({ t: 'gr', a: 'end', g: gid }))));
    } else if (view === 'gadd' && GT) {
      h3.textContent = 'Add friends'; sm.textContent = GT.n; const F = A.friends().filter(f => !GT.mem.some(m => same(m.n, f.n))); for (const f of F) bd.append(row(f.n, f.on ? 'Online now' : 'Offline', [button('Add', 'go', () => send({ t: 'gr', a: 'add', g: gid, n: f.n }))], f.on));
      if (!F.length) bd.append(mk('p', 'nt', 'All your friends are here already. To make a new friend, tap a player and choose Add friend.'));
    } else if (view === 'card') {
      h3.textContent = who; hf.append(face(who, 40)); const fr = A.friend(who), b = D.blk.some(n => same(n, who)); sm.textContent = fr === 1 ? 'Your friend' : fr === 2 ? 'Friend request sent' : b ? 'Blocked' : '';
      if (A.integ) A.integ(bd, who); const add = (...q) => bd.append(op(...q));
      if (A.bank && A.bank() && !b) add('Invite to my bank', 'They can take a desk in your branch', '', () => { A.toBank(who); });
      if (!fr && !b) add('Add friend', 'Ride together and visit each other', '', () => { A.addFriend(who); }); if (!T) add(A.muted(who) ? 'Unmute' : 'Mute', 'You do not see what they say in open chat, on this phone', '', () => { A.mute(who); draw(1); });
      add('Report', 'Send their bad messages to the owner of the game', '', () => go('rep')); if (T) add('Delete this chat', 'It goes away for you. They must say hi again', '', () => { if (send({ a: 'del', n: who })) go('list'); });
      if (b) add('Unblock', 'They can say hi to you again', '', () => { send({ a: 'unblock', n: who }); go('near'); }); else { const y2 = sure === 'b' && performance.now() - sureT < 4000; add(y2 ? 'Sure? Tap again to block' : 'Block', 'They can never reach you, and they are not told', 'no', () => { if (y2) { sure = ''; if (send({ a: 'block', n: who })) go('near'); } else { sure = 'b'; sureT = performance.now(); setTimeout(() => draw(1), 4100); draw(1); } }); }
    } else if (view === 'rep') {
      h3.textContent = `Report ${who}`; sm.textContent = 'What did they do?'; for (const [k, t] of WHY) { const o = mk('button', 'op'); o.type = 'button'; o.append(mk('b', '', t)); o.addEventListener('click', () => { if (send({ a: 'rep', n: who, w: k })) go('card'); }); bd.append(o); }
      bd.append(mk('p', 'nt', 'Their last messages go with the report. You can block them too.'));
    } else if (view === 'set') {
      h3.textContent = 'Who can message me?'; sm.textContent = 'You can change this anytime'; WHO.forEach(([t, s], i) => { const o = mk('button', 'op'); o.type = 'button'; o.append(mk('b', '', t), mk('small', '', s)); o.setAttribute('aria-pressed', String(D.who === i)); o.addEventListener('click', () => { if (send({ a: 'who', w: i })) { D.who = i; if (i) { for (const h of D.hi) A.talk.drop('h', h.n); D.hi = []; } if (i === 2) A.hush(); draw(1); } }); bd.append(o); });
      if (D.blk.length) { bd.append(mk('h4', '', 'Blocked')); for (const n of D.blk) bd.append(row(n, 'Cannot reach you', [button('Unblock', '', () => send({ a: 'unblock', n }))])); }
    }
    bd.scrollTop = force ? 0 : y;
  }
  let dobOn = false;
  const yes = n => { A.talk.drop('h', n); D.hi = D.hi.filter(h => !same(h.n, n)); if (send({ a: 'yes', n })) show('chat', n, 1); }, no = n => { A.talk.drop('h', n); D.hi = D.hi.filter(h => !same(h.n, n)); send({ a: 'no', n }); draw(1); };
  function hello(m) {   // a stranger writes: the band asks Reply, Ignore or Block (src/talk.js); it stays under "Near me" for ten minutes
    D.hi = D.hi.filter(h => !same(h.n, m.n)); D.hi.push({ n: m.n, i: m.i, m: m.m, t: Date.now() }); A.bubble(m.i, m.m); if (open && tab === 'near' && (two() || view === 'near')) return draw(1);
    A.talk.hi(m); draw();
  }
  function asked(m) {   // a friend wants you in a group: the same slim band
    if (!G.ask.some(a => a.i === m.i)) G.ask.push({ i: m.i, n: m.n, by: m.by }); if (open) { tell(`${m.by} wants you in the group "${m.n}".`); return draw(1); }
    A.talk.group(m); draw();
  }
  function join(i, y) { if (y) { if (send({ t: 'gr', a: 'yes', g: i })) { gid = i; GT = null; show('gchat', undefined, 1); } } else { G.ask = G.ask.filter(a => a.i !== i); send({ t: 'gr', a: 'no', g: i }); draw(); } }
  function show(v = 'near', n, wait) { if (!A.signed()) return A.signIn(); A.opening(); open = true; P.hidden = false; ms.hidden = true; document.body.classList.add('pplon'); H.hidden = true; A.talk.close(); A.typing(true); A.look(); if (v === 'chat' && !wait && tab === 'near') tab = 'list'; view = v; if (main()) tab = v; else if (v === 'gchat') tab = 'groups'; else if (v === 'chat') tab = 'list'; if (tab === 'list') send({ a: 'list' }); if (wait) { who = n; T = null; draw(1); } else go(v, n); }
  function close() { open = false; P.hidden = true; document.body.classList.remove('pplon'); inp.blur(); fi.blur(); fi.value = find = ''; A.typing(false); draw(); A.talk.next(); }
  for (const e of ['pointerdown', 'mousedown', 'touchstart', 'wheel', 'click', 'keyup', 'touchmove']) for (const b of [P, H]) b.addEventListener(e, q => q.stopPropagation(), { passive: true });
  P.addEventListener('pointerdown', () => { held = true; }, true); for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => setTimeout(() => { held = false; }, 80), true);
  addEventListener('keydown', e => { if (open && e.key === 'Escape') { e.stopPropagation(); close(); } }, true); for (const e of ['keydown', 'keypress']) P.addEventListener(e, q => q.stopPropagation());
  fm.addEventListener('submit', e => { e.preventDefault(); ep.hidden = true; const t = inp.value.trim(); if (view === 'gchat') { if (t && GT && send({ t: 'gr', a: 'say', g: gid, m: t.slice(0, 120) })) inp.value = ''; return; } if (t && T && send({ a: 'say', n: who, m: t.slice(0, 120) })) inp.value = ''; });
  const vv = window.visualViewport, kbIn = () => P.contains(document.activeElement) && document.activeElement.tagName === 'INPUT';   // a phone's keyboard: the card gets smaller and stays over it
  function fit(h = vv ? vv.height : innerHeight, y = vv ? vv.offsetTop : 0) { const k = open && kbIn() && h < innerHeight * .8; P.classList.toggle('kb', k); if (k) { P.style.setProperty('--gvh', h + 'px'); P.style.setProperty('--gvt', y + 'px'); if (view === 'chat' || view === 'gchat') bd.scrollTop = 1e9; } else { P.style.removeProperty('--gvh'); P.style.removeProperty('--gvt'); } }
  if (vv && A.touch) { vv.addEventListener('resize', () => fit()); vv.addEventListener('scroll', () => fit()); P.addEventListener('focusout', () => setTimeout(fit, 60)); }
  let tick = 0; setInterval(() => { D.hi = D.hi.filter(h => !h.t || Date.now() - h.t < 598e3); if (!document.hidden && open && tab === 'near' && (two() || view === 'near')) { if (D.age && D.who !== 2) A.send({ t: 'dm', a: 'near' }); A.send({ t: 'dm', a: 'all' }); } if (!document.hidden && open && ++tick % 3 === 0 && (tab === 'list' || view === 'chat')) A.send({ t: 'dm', a: 'list' }); if (!document.hidden && open && tick % 3 === 0 && tab === 'groups' && (two() || view === 'groups')) A.send({ t: 'gr', a: 'list' }); draw(); }, 3000);   // (who is online now)
  function learn(m) {   // which person each name plays as (for the faces)
    if (m.c && m.n) know(m.n, m.c); for (const l of [m.t === 'dm' && m.hi, (m.t === 'dm' || m.t === 'dmnear' || m.t === 'dmall') && m.l, m.mem]) if (l) for (const q of l) know(q.n, q.c);
  }
  addEventListener('resize', () => { if (open) draw(1); });
  return {
    on(m) {
      learn(m);
      if (m.t === 'dm') { const old = D.hi; D = { who: m.who, age: m.age, hi: m.hi.map(h => ({ ...h, t: (old.find(o => same(o.n, h.n)) || { t: Date.now() }).t })), l: m.l, blk: m.blk }; if (D.who === 2) A.hush(); if (!dobOn || D.age) draw(); if (D.age && A.talk.aged()) { if (open) A.typing(true); tell('Saved. You can chat now.'); } }
      else if (m.t === 'dmnear') { N = m; if (!dobOn || D.age) draw(); }
      else if (m.t === 'dmall') { All = m; if (!dobOn || D.age) draw(); }
      else if (m.t === 'dmhi') hello(m);
      else if (m.t === 'dmyes') { if (open && view === 'near') go('chat', m.n); else tell(`${m.n} accepted. You can chat now.`); }
      else if (m.t === 'dmlog') { if (view === 'chat' && same(m.n, who)) { who = m.n; T = m; const c = D.l.find(c => same(c.n, m.n)); if (c) { c.un = 0; c.on = m.on; } draw(1); bd.scrollTop = 1e9; if (open && !A.touch && !fm.hidden) inp.focus(); } }
      else if (m.t === 'dmsent') { A.talk.sent(m.n); A.line({ n: m.n, m: m.m, ch: 'p', mine: 1 }); }
      else if (m.t === 'dmsay') {
        if (m.me) A.talk.sent(m.n);
        const here = open && view === 'chat' && same(m.n, who) && T; if (here) { T.l.push([m.me, m.m, m.at, m.id, 0, m.k]); if (T.l.length > 60) T.l.shift(); if (!m.me) send({ a: 'read', n: m.n }); }
        let c = D.l.find(c => same(c.n, m.n)); if (!c) c = { n: m.n, on: 1, fr: 0, un: 0 }; D.l = [c, ...D.l.filter(x => x !== c)]; Object.assign(c, { m: m.m, me: m.me, t: m.at }); if (!m.me) { c.on = 1; if (!here) { c.un = (c.un || 0) + 1; if (open) tell(`${m.n}: ${m.m}`); } } if (!here) A.line({ n: m.n, i: m.i, m: m.m, ch: 'p', mine: m.me }); draw(!!here); if (here) bd.scrollTop = 1e9;
      }
      else if (m.t === 'dmheart') { if (T && same(m.n, who)) { const l = T.l.find(l => l[3] === m.i); if (l && l[4] !== m.h) { l[4] = m.h; draw(1); } } if (m.me && m.h && !(open && view === 'chat' && same(m.n, who))) A.toast(`${m.n} gave your message a heart ❤️`, 2.5); }
      else if (m.t === 'gr') { G = { l: m.l, ask: m.ask }; if (open && GT && !m.l.some(c => c.i === gid) && /^(gchat|ginfo|gadd)$/.test(view)) { GT = null; view = 'groups'; } if (!dobOn || D.age) draw(); }
      else if (m.t === 'grask') asked(m);
      else if (m.t === 'grmem') { if (GT && m.i === gid) { GT = { ...m, l: GT.l }; draw(); } }
      else if (m.t === 'grlog') { if (open && view === 'gnew') { gid = m.i; view = 'gchat'; } if (m.i !== gid || !/^(gchat|ginfo|gadd)$/.test(view)) return; GT = m; const c = G.l.find(c => c.i === gid); if (c && view === 'gchat') c.un = 0; draw(1); if (view === 'gchat') { bd.scrollTop = 1e9; if (open && !A.touch) inp.focus(); } }
      else if (m.t === 'grsay') {
        const here = open && view === 'gchat' && m.i === gid && GT, mut = !m.me && A.muted(m.n); if (GT && m.i === gid) { GT.l.push([m.me ? '' : m.n, m.m, m.at, m.k]); if (GT.l.length > 80) GT.l.shift(); } if (here && !m.me) send({ t: 'gr', a: 'read', g: gid });
        const c = G.l.find(c => c.i === m.i); if (c && !mut) { Object.assign(c, { by: m.n, me: m.me, m: m.m, t: m.at }); G.l = [c, ...G.l.filter(x => x !== c)]; if (!m.me && !here) { c.un = (c.un || 0) + 1; if (Date.now() - (said[m.i] || 0) > 2e4) { said[m.i] = Date.now(); if (open) tell(`${c.n} · ${m.n}: ${m.m}`); else A.line({ n: m.n, m: m.m, ch: 'g', g: m.i, gn: c.n }); } } } if (m.me && A.talk.sent('', 'g')) A.line({ n: c ? c.n : 'Group', m: m.m, ch: 'g', g: m.i, gn: c ? c.n : 'Group', mine: 1 }); draw(!!here); if (here) bd.scrollTop = 1e9;   // (a busy group shows one pop-up in 20 seconds; the number counts all)
      }
      else if (m.t === 'dmout') { G = { l: [], ask: [] }; GT = null; gid = 0; D = { who: 0, age: 1, hi: [], l: [], blk: [] }; N = T = All = null; A.talk.out(); if (open) close(); draw(); }
      else if (m.t === 'ok' || m.t === 'err') { if (m.t === 'err' && A.talk.failed(m.m)) return; tell(m.m, m.t === 'err'); if (m.t === 'err' && open && view === 'chat' && T && /not taking|on quiet|friends only|Say hi/.test(m.m)) { T.no = m.m; draw(1); } }
    },
    show, close, redraw: () => draw(1), toggle: () => (open ? close() : show(D.hi.length || !(unread() + G.ask.length) || D.who === 2 ? (D.l.length && !D.hi.length ? 'list' : 'near') : cun() ? 'list' : 'groups')), person: n => { T = null; ret = ''; show('card', n); }, join, block: n => { D.hi = D.hi.filter(h => !same(h.n, n)); send({ a: 'block', n }); draw(1); }, ignore: no, read: n => { const c = D.l.find(c => same(c.n, n)); if (c && c.un) { c.un = 0; send({ a: 'read', n }); draw(1); } }, talks: n => A.friend(n) === 1 || D.l.some(c => same(c.n, n)),
    get open() { return open; }, get quiet() { return D.who === 2; }, get age() { return D.age; }, chats: () => (D.who === 2 ? [] : [...D.l, ...G.l.map(c => ({ n: c.n, m: c.m ? (c.me ? '' : `${c.by}: `) + c.m : 'Group, no message yet', me: c.me, un: c.un, t: c.t, g: c.i }))].sort((a, b) => b.t - a.t)), test: () => ({ D, N, T, G, GT, gid, view, who, fit }),
  };
}
