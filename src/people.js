// Players near you, private chats and groups: the card behind the chat button (server: dm.js, groups.js)
/* Real players around you, private chat and who may reach you (server/src/dm.js keeps them).
   The chat button opens this card: "People" (who is near), "Chats" (those who said yes, and friends), a chat, and "Who can message me".
   A stranger only says hi; the other one accepts, says not now or blocks. On quiet nobody's chat shows at all. */
const CSS = `#pplBox{position:fixed;z-index:46;right:calc(14px + env(safe-area-inset-right));top:calc(var(--gvt,0px) + 14px + env(safe-area-inset-top));width:min(390px,calc(100vw - 28px));height:min(580px,calc(var(--gvh,100dvh) - 28px));box-sizing:border-box;display:flex;flex-direction:column;background:rgba(13,16,22,.96);border:1px solid rgba(255,255,255,.14);border-radius:18px;color:#f6f7f9;font:500 15px/1.3 "Barlow Semi Condensed",system-ui,sans-serif;box-shadow:0 14px 40px rgba(0,0,0,.5);overflow:hidden}
#pplBox[hidden],#pplBox [hidden]{display:none!important}#pplBox button,#pplHi button{font:inherit;cursor:pointer;color:inherit}
#pplBox header{display:flex;align-items:center;gap:4px;padding:8px 6px 6px 14px}#pplBox header div{flex:1;min-width:0}#pplBox h3{margin:0;font:700 19px/1.15 "Barlow Semi Condensed",system-ui,sans-serif;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#pplBox header small{display:block;color:rgba(246,247,249,.66);font-size:13px}
#pplBox .ib{flex:none;width:44px;height:44px;border:0;background:none;display:grid;place-items:center;border-radius:50%}#pplBox .ib svg{width:22px;height:22px}#pplBox header .bk{margin-left:-10px}
#pplBox .tabs{display:flex;gap:6px;padding:0 12px 8px}#pplBox .tabs button{flex:1;min-height:42px;border-radius:10px;border:0;background:rgba(255,255,255,.07);font-weight:700}#pplBox .tabs button[aria-pressed=true]{background:#1f9d57;color:#fff}#pplBox .tabs em{font-style:normal;margin-left:6px;padding:0 6px;border-radius:9px;background:#e5484d;color:#fff;font-size:12px}
#pplBox .bd{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:4px 12px 12px;display:flex;flex-direction:column;gap:7px;touch-action:pan-y;border-top:1px solid rgba(255,255,255,.1)}
#pplBox .rw{display:flex;align-items:center;gap:10px;flex:none;width:100%;box-sizing:border-box;text-align:left;background:none;border:0;border-bottom:1px solid rgba(255,255,255,.08);padding:9px 2px}#pplBox .rw>div{flex:1;min-width:0}#pplBox .rw b{display:block;font-size:16px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#pplBox .rw small{display:block;color:rgba(246,247,249,.66);font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#pplBox .av{flex:none;width:38px;height:38px;border-radius:50%;display:grid;place-items:center;font-weight:700;font-size:16px;color:#10141a;position:relative}#pplBox .av.on::after{content:"";position:absolute;right:-1px;bottom:-1px;width:10px;height:10px;border-radius:50%;background:#34d17c;border:2px solid #10131a}
#pplBox .bt,#pplHi button{flex:none;min-height:42px;padding:0 14px;border-radius:10px;border:0;background:rgba(255,255,255,.13);font-weight:700}#pplBox .go,#pplHi .go{background:#1f9d57;color:#fff}#pplBox .no,#pplHi .no{background:rgba(229,72,77,.2);color:#ffb3b5}#pplBox .bt[disabled]{opacity:.55}#pplBox .un{flex:none;min-width:20px;height:20px;border-radius:10px;background:#e5484d;font:700 12px/20px sans-serif;text-align:center;padding:0 4px;box-sizing:border-box}
#pplBox .ln{max-width:84%;align-self:flex-start;background:rgba(255,255,255,.1);border-radius:4px 13px 13px 13px;padding:7px 11px;overflow-wrap:anywhere}#pplBox .ln.me{align-self:flex-end;background:#17603a;border-radius:13px 4px 13px 13px}#pplBox .dy{align-self:center;color:rgba(246,247,249,.6);font-size:12px;margin:4px 0}
#pplBox .nt{color:rgba(246,247,249,.74);margin:8px 2px;font-size:14px}#pplBox h4{margin:12px 2px 0;font:700 13px/1 "Barlow Semi Condensed",system-ui,sans-serif;color:rgba(246,247,249,.66)}
#pplBox .op{display:block;width:100%;box-sizing:border-box;flex:none;text-align:left;padding:11px 13px;border-radius:12px;border:1px solid rgba(255,255,255,.18);background:none}#pplBox .op b{display:block;font-size:16px}#pplBox .op small{color:rgba(246,247,249,.7);font-size:13px}#pplBox .op[aria-pressed=true]{border:2px solid #34d17c;background:rgba(31,157,87,.22);padding:10px 12px}
#pplBox .ms{margin:0;padding:8px 14px;background:rgba(31,157,87,.28);font-size:14px;font-weight:600}#pplBox .ms.bad{background:rgba(229,72,77,.28)}
#pplBox .ln b{display:block;font-size:13px}
#pplBox form{display:flex;gap:8px;padding:9px 12px calc(10px + env(safe-area-inset-bottom)*.4);border-top:1px solid rgba(255,255,255,.1)}#pplBox input{flex:1;min-width:0;min-height:44px;box-sizing:border-box;font:inherit;font-size:16px;color:#f6f7f9;background:rgba(0,0,0,.4);border:1px solid rgba(255,255,255,.25);border-radius:10px;padding:8px 11px;user-select:text;-webkit-user-select:text;color-scheme:dark}#pplBox .fi{flex:none;margin-top:6px}
#pplBox .ft{display:flex;gap:8px;padding:8px 12px calc(10px + env(safe-area-inset-bottom)*.4);border-top:1px solid rgba(255,255,255,.1)}#pplBox .ft button{flex:1}
#pplHi{position:fixed;z-index:44;left:50%;top:calc(66px + env(safe-area-inset-top));transform:translateX(-50%);width:min(440px,calc(100vw - 28px));box-sizing:border-box;background:rgba(13,16,22,.94);border:1px solid rgba(255,255,255,.14);border-bottom:3px solid #1f9d57;border-radius:14px;padding:10px 12px;color:#f6f7f9;font:500 15px/1.3 "Barlow Semi Condensed",system-ui,sans-serif;display:flex;flex-wrap:wrap;align-items:center;gap:8px;pointer-events:auto}#pplHi[hidden]{display:none}#pplHi p{flex:1 1 150px;margin:0;min-width:0;overflow-wrap:anywhere}#pplHi p b{font-size:16px}#pplHi p small{display:block;color:rgba(246,247,249,.66);font-size:13px}#pplHi div{display:flex;gap:6px}#pplHi button{padding:0 12px}
body.fbon #pplHi,body.filming #pplHi,body.filming #pplBox{display:none}#chatBtn{position:relative}#chatBtn em{position:absolute;top:-4px;right:-4px;min-width:18px;height:18px;border-radius:9px;background:#e5484d;color:#fff;font:700 11px/18px sans-serif;font-style:normal;text-align:center}#chatBtn em[hidden]{display:none}#chatBtn.quiet{opacity:.7}
@media (max-height:480px){#pplBox{top:calc(var(--gvt,0px) + 6px);height:calc(var(--gvh,100dvh) - 12px)}#pplBox header{padding:2px 6px 0 13px}#pplBox .tabs{padding-bottom:6px}#pplBox .tabs button{min-height:38px}#pplBox .rw{padding:6px 2px}#pplBox form,#pplBox .ft{padding:6px 12px}#pplHi{top:calc(54px + env(safe-area-inset-top))}}
#pplBox.kb{top:calc(var(--gvt,0px) + 4px);height:calc(var(--gvh,100dvh) - 8px)}#pplBox.kb .tabs,#pplBox.kb .ft,#pplBox.kb header small{display:none}#pplBox.kb form{padding:5px 12px}#pplBox.kb header{padding:0 6px 0 13px}`;
const SV = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const X = SV('<path d="M6 6l12 12M18 6L6 18"/>'), BACK = SV('<path d="M15 5l-7 7 7 7"/>'), DOTS = SV('<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.4"/>'), MOON = SV('<path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/>');
const WHO = [['People near me', 'They must say hi first'], ['Friends only', 'Strangers cannot reach me'], ['Nobody, quiet', 'No chat of any player shows on my screen']];
const WHY = [['insult', 'Insults'], ['sex', 'Dirty talk'], ['scam', 'Scam or begging for money'], ['threat', 'Threats'], ['other', 'Something else']];

export function createPeople(A) {
  const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  const st = mk('style'); st.textContent = CSS; document.head.append(st);
  let D = { who: 0, age: 1, hi: [], l: [], blk: [] }, N = null, view = 'near', who = '', T = null, open = false, find = '', shown = '', held = false, sure = '', sureT = 0, hiT = 0;
  let G = { l: [], ask: [] }, gid = 0, GT = null, ret = '', pick = new Set(), said = {};   // group chats (server/src/groups.js): the list, the open one, friends picked for a new one
  const ms = mk('p', 'ms'); ms.hidden = true; ms.setAttribute('role', 'status'); const P = mk('section'); P.id = 'pplBox'; P.hidden = true; P.setAttribute('role', 'dialog'); P.setAttribute('aria-label', 'Players');
  const icon = (svg, label, f, c = '') => { const b = mk('button', 'ib ' + c); b.type = 'button'; b.innerHTML = svg; b.setAttribute('aria-label', label); b.addEventListener('click', f); return b; };
  const button = (t, c, f) => { const b = mk('button', 'bt ' + c, t); b.type = 'button'; b.addEventListener('click', f); return b; };
  const hd = mk('header'), hh = mk('div'), h3 = mk('h3'), sm = mk('small'), bk = icon(BACK, 'Back', () => go(back()), 'bk'), mo = icon(DOTS, 'More', () => go(view === 'gchat' ? 'ginfo' : 'card')), wh = icon(MOON, 'Who can message me', () => go('set')); hh.append(h3, sm); hd.append(bk, hh, mo, wh, icon(X, 'Close', () => close()));
  const tabs = mk('div', 'tabs'), bd = mk('div', 'bd'), fm = mk('form'), inp = mk('input'), gb = mk('button', 'bt go', 'Send'), ft = mk('div', 'ft'); inp.autocomplete = 'off'; inp.maxLength = 120; inp.enterKeyHint = 'send'; inp.setAttribute('aria-label', 'Your message'); fm.append(inp, gb); P.append(hd, tabs, ms, bd, fm, ft); let msT = 0;
  const tell = (t, bad) => { if (!open) return A.toast(t, 3); ms.textContent = t; ms.className = 'ms' + (bad ? ' bad' : ''); ms.hidden = false; clearTimeout(msT); msT = setTimeout(() => { ms.hidden = true; }, 3500); };   // the card covers the game's own messages, so it has its own line
  const gi = mk('input', 'fi'); gi.maxLength = 24; gi.placeholder = 'Name of the group'; gi.autocomplete = 'off'; gi.setAttribute('aria-label', 'Name of the group');
  const di = mk('input', 'fi'); di.type = 'date'; di.setAttribute('aria-label', 'Your date of birth');
  const f2 = mk('div', 'ft'), f2b = button('', 'go', () => (view === 'groups' ? go('gnew') : make())); f2.append(f2b); P.append(f2);
  const fi = mk('input', 'fi'); fi.type = 'search'; fi.placeholder = 'Find a name'; fi.maxLength = 20; fi.autocomplete = 'off'; fi.setAttribute('aria-label', 'Find a name'); fi.addEventListener('input', () => { find = fi.value.trim().toLowerCase(); draw(1); });
  ft.append(button('Talk to all near me', '', () => { close(); A.loud('n'); }), button('Talk to all Lagos', '', () => { close(); A.loud('a'); }));
  const H = mk('div'); H.id = 'pplHi'; H.hidden = true; H.setAttribute('role', 'alert'); document.body.append(P, H);
  const cb = document.getElementById('chatBtn'), em = mk('em'); em.hidden = true; if (cb) cb.append(em);
  const send = o => { if (!A.send({ t: 'dm', ...o })) { A.toast('Not connected right now.', 2); return false; } return true; };
  const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase(), gun = () => (D.who === 2 ? 0 : G.l.reduce((a, c) => a + (c.un || 0), 0)), cun = () => D.l.reduce((a, c) => a + (c.un || 0), 0), unread = () => cun() + gun();
  const back = () => (view === 'card' ? (T ? 'chat' : ret || 'near') : view === 'ginfo' ? 'gchat' : view === 'gadd' ? 'ginfo' : view === 'gchat' || view === 'gnew' ? 'groups' : view === 'rep' ? 'card' : view === 'chat' ? 'list' : 'near');
  const ava = (n, o) => { const a = mk('span', 'av' + (o ? ' on' : ''), String(n)[0].toUpperCase()); a.style.background = A.color(n); return a; };
  const row = (n, s, end, o, f) => { const r = mk(f ? 'button' : 'div', 'rw'), d = mk('div'); if (f) { r.type = 'button'; r.addEventListener('click', f); } d.append(mk('b', '', n)); if (s) d.append(mk('small', '', s)); r.append(ava(n, o), d, ...end); return r; };
  const when = t => { const d = Date.now() - t; return d < 6e4 ? 'now' : d < 36e5 ? `${Math.floor(d / 6e4)} min` : d < 864e5 ? `${Math.floor(d / 36e5)} h` : `${Math.floor(d / 864e5)} d`; };
  const day = t => { const d = new Date(t), n = new Date(); return d.toDateString() === n.toDateString() ? 'Today' : new Date(n - 864e5).toDateString() === d.toDateString() ? 'Yesterday' : d.toLocaleDateString('en-NG', { day: 'numeric', month: 'long' }); };
  const op = (t, s, c, f) => { const o = mk('button', 'op ' + c); o.type = 'button'; o.append(mk('b', '', t)); if (s) o.append(mk('small', '', s)); o.addEventListener('click', f); return o; };
  // a second tap for what cannot be taken back
  const twice = (k, f) => { if (sure === k && performance.now() - sureT < 4000) { sure = ''; f(); } else { sure = k; sureT = performance.now(); setTimeout(() => draw(1), 4100); draw(1); } }, isSure = k => sure === k && performance.now() - sureT < 4000;
  function make() { const n = gi.value.trim(); if (n.length < 3) { tell('Give the group a name, 3 letters or more.', 1); if (!A.touch) gi.focus(); return; } send({ t: 'gr', a: 'new', n, u: [...pick] }); }
  function dob() { dobOn = true; bd.append(mk('p', 'nt', 'Put your date of birth once to chat with players. Nobody else sees it.'), di, button('Save', 'go', () => { if (di.value) send({ a: 'dob', dob: di.value }); else tell('Choose your date of birth.', 1); })); }
  const pass = n => !find || String(n).toLowerCase().includes(find);
  function go(v, n) { ms.hidden = true; if (v === 'card' && view === 'ginfo') { ret = 'ginfo'; T = null; } else if (v !== 'card' && v !== 'rep') ret = ''; view = v; if (v === 'groups') { GT = null; send({ t: 'gr', a: 'list' }); } if (v === 'gnew') { gi.value = ''; pick = new Set(); } if (v === 'gchat') { if (n !== undefined) { gid = n; GT = null; } n = undefined; if (!GT) send({ t: 'gr', a: 'open', g: gid }); inp.value = ''; } if (n !== undefined) { who = n; T = null; } if (v === 'near') { who = ''; T = null; send({ a: 'near' }); } if (v === 'list') { T = null; send({ a: 'list' }); } if (v === 'chat') { if (!T) send({ a: 'open', n: who }); inp.value = ''; } if (v === 'set') send({ a: 'list' }); draw(1); bd.scrollTop = v === 'chat' || v === 'gchat' ? 1e9 : 0; if ((v === 'chat' || v === 'gchat') && !A.touch) setTimeout(() => { if (!fm.hidden) inp.focus(); }, 40); }
  function draw(force) {
    const u = unread() + D.hi.length + (D.who === 2 ? 0 : G.ask.length); if (cb) { em.hidden = !u; em.textContent = u > 99 ? '99' : u; cb.classList.toggle('quiet', D.who === 2); } A.count(unread()); if (!open) return;
    const key = JSON.stringify([view, who, D, N, T, sure, find, G, gid, GT, [...pick]]); if (!force && (key === shown || held)) return; shown = key;
    const y = bd.scrollTop, low = bd.scrollHeight - y - bd.clientHeight < 50, main = view === 'near' || view === 'list' || view === 'groups'; const typing = [fi, gi, di].find(q => q === document.activeElement);
    bk.hidden = main; mo.hidden = view !== 'chat' && !(view === 'gchat' && GT); wh.hidden = !main; tabs.hidden = !main; ft.hidden = !main || view === 'groups' || D.who === 2; f2.hidden = !(view === 'gnew' || (view === 'groups' && D.who !== 2 && D.age)); f2b.textContent = view === 'gnew' ? (pick.size ? `Make the group with ${pick.size} ${pick.size === 1 ? 'friend' : 'friends'}` : 'Make the group') : 'Make a group'; fm.hidden = view === 'gchat' ? !GT : view !== 'chat' || !T || !!T.no; P.dataset.v = view; bd.textContent = ''; tabs.textContent = '';
    if (main) {
      h3.textContent = 'Players'; sm.textContent = D.who === 2 ? 'You are on quiet' : view === 'groups' ? 'Talk with many friends at once' : D.who === 1 ? 'Only friends can message you' : 'People near you can say hi';
      for (const [k, t, c] of [['near', 'Near me', D.hi.length], ['list', 'My chats', cun()], ['groups', 'Groups', D.who === 2 ? 0 : gun() + G.ask.length]]) { const b = mk('button', '', t); b.type = 'button'; b.setAttribute('aria-pressed', String(view === k)); if (c) b.append(mk('em', '', c)); b.addEventListener('click', () => go(k)); tabs.append(b); }
      if (D.who === 2) { bd.append(mk('p', 'nt', 'You are on quiet, so no chat of any player shows here.'), button('Change it', 'go', () => go('set'))); return; }
      if (view !== 'groups') if (view === 'near' ? (N && N.l.length > 3) || find : D.l.length > 5 || find) bd.append(fi);
    }
    if (view === 'near') {
      if (!D.age) return dob(); dobOn = false;
      for (const h of D.hi) bd.append(row(h.n, `Says: ${h.m}`, [button('Accept', 'go', () => yes(h.n)), icon(X, 'Not now', () => no(h.n))], 1));
      const L = N ? N.l.filter(p => pass(p.n) && !D.hi.some(h => same(h.n, p.n))) : [];
      for (const p of L) { const j = A.job(p.i), s = [p.d + ' m away', p.fr ? 'your friend' : j].filter(Boolean).join(' · '), w = button(p.fr || p.c ? 'Chat' : p.w ? 'Waiting…' : 'Say hi', p.w && !p.c ? '' : 'go', () => (p.fr || p.c ? go('chat', p.n) : send({ a: 'hi', n: p.n, g: Math.random() * 4 | 0 }))); w.disabled = !!p.w && !p.c && !p.fr; bd.append(row(p.n, s, [w], 1)); }
      if (!N) bd.append(mk('p', 'nt', 'Looking around…')); else if (!L.length && !D.hi.length) bd.append(mk('p', 'nt', find ? 'Nobody near you has that name.' : 'No player is close to you now. Go where people gather, like the club, the market or the motor park.'));
      if (N && N.off) bd.append(mk('p', 'nt', `${N.off} more ${N.off === 1 ? 'player' : 'players'} here ${N.off === 1 ? 'is' : 'are'} not taking messages now.`));
    } else if (view === 'list') {
      const L = D.l.filter(c => pass(c.n)), F = A.friends().filter(f => pass(f.n) && !D.l.some(c => same(c.n, f.n)));
      for (const c of L) { const e = [mk('small', '', when(c.t))]; if (c.un) e.push(mk('span', 'un', c.un)); bd.append(row(c.n, (c.me ? 'You: ' : '') + c.m, e, c.on, () => go('chat', c.n))); }
      if (F.length) { bd.append(mk('h4', '', 'Your friends')); for (const f of F) bd.append(row(f.n, f.on ? 'Online now' : 'Offline', [], f.on, () => go('chat', f.n))); }
      if (!L.length && !F.length) bd.append(mk('p', 'nt', find ? 'No chat with that name.' : 'No chats yet. Say hi to somebody near you, and the chat opens when they accept.'));
    } else if (view === 'chat') {
      h3.textContent = who; const c = D.l.find(c => same(c.n, who)); sm.textContent = !T ? 'Opening…' : (T.fr ? 'Your friend · ' : '') + ((c ? c.on : T.on) ? 'online' : 'offline, they will see it later'); if (!T) return; let k = '';
      for (const [me, m, t] of T.l) { const q = day(t); if (q !== k) { k = q; bd.append(mk('span', 'dy', q)); } bd.append(mk('div', 'ln' + (me ? ' me' : ''), m)); }
      if (!T.l.length && !T.no) bd.append(mk('p', 'nt', `Write the first message to ${who}.`)); if (T.no) bd.append(mk('p', 'nt', T.no)); inp.placeholder = 'Write a message…'; bd.scrollTop = low || force ? 1e9 : y; return;
    } else if (view === 'groups') {
      if (!D.age) return dob(); dobOn = false;
      for (const a of G.ask) bd.append(row(a.n, `${a.by} wants you in this group`, [button('Join', 'go', () => { send({ t: 'gr', a: 'yes', g: a.i }); gid = a.i; GT = null; view = 'gchat'; draw(1); }), icon(X, `No to ${a.n}`, () => send({ t: 'gr', a: 'no', g: a.i }))], 0));
      for (const c of G.l) { const e = [mk('small', '', when(c.t))]; if (c.un) e.push(mk('span', 'un', c.un)); bd.append(row(c.n, c.m ? `${c.me ? 'You' : c.by}: ${c.m}` : `${c.c} ${c.c === 1 ? 'person' : 'people'}, no message yet`, e, 0, () => go('gchat', c.i))); }
      if (!G.l.length && !G.ask.length) bd.append(mk('p', 'nt', 'No group yet. Make one, give it a name and add your friends.'));
    } else if (view === 'gnew') {
      h3.textContent = 'New group'; sm.textContent = 'You are the boss of it'; bd.append(gi); const F = A.friends(); bd.append(mk('h4', '', F.length ? 'Add your friends' : 'No friends yet'));
      if (!F.length) bd.append(mk('p', 'nt', 'You can make the group now and add people later. To make a friend, tap a player and choose Add friend.'));
      for (const f of F) { const on = pick.has(f.n), b = button(on ? 'Added' : 'Add', on ? 'go' : '', () => { if (on) pick.delete(f.n); else pick.add(f.n); draw(); }); b.setAttribute('aria-pressed', String(on)); bd.append(row(f.n, f.on ? 'Online now' : 'Offline', [b], f.on)); }
    } else if (view === 'gchat') {
      const c = G.l.find(c => c.i === gid); h3.textContent = GT ? GT.n : c ? c.n : 'Group'; if (!GT) { sm.textContent = 'Opening…'; return; } const M = GT.mem.filter(m => !m.w), o = M.filter(m => m.on).length; sm.textContent = `${M.length} ${M.length === 1 ? 'person' : 'people'} · ${o} online`; let k = '', p = null;
      for (const [n, m, t] of GT.l) { if (n && A.muted(n)) continue; const q = day(t); if (q !== k) { k = q; p = null; bd.append(mk('span', 'dy', q)); } const l = mk('div', 'ln' + (n ? '' : ' me')); if (n && n !== p) { const b = mk('b', '', n); b.style.color = A.color(n); l.append(b); } l.append(mk('span', '', m)); bd.append(l); p = n; }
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
      h3.textContent = who; const fr = A.friend(who), b = D.blk.some(n => same(n, who)); sm.textContent = fr === 1 ? 'Your friend' : fr === 2 ? 'Friend request sent' : b ? 'Blocked' : '';
      const add = (...q) => bd.append(op(...q));
      if (!fr && !b) add('Add friend', 'Ride together and visit each other', '', () => { A.addFriend(who); }); if (!T) add(A.muted(who) ? 'Unmute' : 'Mute', 'You do not see what they say in open chat, on this phone', '', () => { A.mute(who); draw(1); });
      add('Report', 'Send their bad messages to the owner of the game', '', () => go('rep')); if (T) add('Delete this chat', 'It goes away for you. They must say hi again', '', () => { if (send({ a: 'del', n: who })) go('list'); });
      if (b) add('Unblock', 'They can say hi to you again', '', () => { send({ a: 'unblock', n: who }); go('near'); }); else { const y2 = sure === 'b' && performance.now() - sureT < 4000; add(y2 ? 'Sure? Tap again to block' : 'Block', 'They can never reach you, and they are not told', 'no', () => { if (y2) { sure = ''; if (send({ a: 'block', n: who })) go('near'); } else { sure = 'b'; sureT = performance.now(); setTimeout(() => draw(1), 4100); draw(1); } }); }
    } else if (view === 'rep') {
      h3.textContent = `Report ${who}`; sm.textContent = 'What did they do?'; for (const [k, t] of WHY) { const o = mk('button', 'op'); o.type = 'button'; o.append(mk('b', '', t)); o.addEventListener('click', () => { if (send({ a: 'rep', n: who, w: k })) go('card'); }); bd.append(o); }
      bd.append(mk('p', 'nt', 'Their last messages go with the report. You can block them too.'));
    } else if (view === 'set') {
      h3.textContent = 'Who can message me?'; sm.textContent = 'You can change this anytime'; WHO.forEach(([t, s], i) => { const o = mk('button', 'op'); o.type = 'button'; o.append(mk('b', '', t), mk('small', '', s)); o.setAttribute('aria-pressed', String(D.who === i)); o.addEventListener('click', () => { if (send({ a: 'who', w: i })) { D.who = i; if (i) { H.hidden = true; D.hi = []; } if (i === 2) A.hush(); draw(1); } }); bd.append(o); });
      if (D.blk.length) { bd.append(mk('h4', '', 'Blocked')); for (const n of D.blk) bd.append(row(n, 'Cannot reach you', [button('Unblock', '', () => send({ a: 'unblock', n }))])); }
    }
    bd.scrollTop = force ? 0 : y; if (typing && typing.isConnected) typing.focus();
  }
  let dobOn = false;
  const yes = n => { H.hidden = true; D.hi = D.hi.filter(h => !same(h.n, n)); if (send({ a: 'yes', n })) show('chat', n, 1); }, no = n => { H.hidden = true; D.hi = D.hi.filter(h => !same(h.n, n)); send({ a: 'no', n }); draw(1); };
  function hello(m) {   // somebody says hi: a slim band, gone by itself; it stays under "Near me" for two minutes
    if (!D.hi.some(h => same(h.n, m.n))) D.hi.push({ n: m.n, i: m.i, m: m.m, t: Date.now() }); A.bubble(m.i, m.m); if (open && view === 'near') return draw(1);
    H.textContent = ''; const p = mk('p'), b = mk('b', '', m.n), d = mk('div'); p.append(b, ` says: ${m.m} `, mk('small', '', `${m.d} m away`)); d.append(button('Accept', 'go', () => yes(m.n)), button('Not now', '', () => no(m.n)), button('Block', 'no', () => { H.hidden = true; who = m.n; T = null; show('card', m.n); })); H.append(p, d); H.hidden = false; clearTimeout(hiT); hiT = setTimeout(() => { H.hidden = true; }, 20000); draw();
  }
  function asked(m) {   // a friend wants you in a group: the same slim band
    if (!G.ask.some(a => a.i === m.i)) G.ask.push({ i: m.i, n: m.n, by: m.by }); if (open) { tell(`${m.by} wants you in the group "${m.n}".`); return draw(1); }
    H.textContent = ''; const p = mk('p'), d = mk('div'); p.append(mk('b', '', m.by), ' wants you in the group ', mk('b', '', m.n)); d.append(button('Join', 'go', () => { H.hidden = true; if (send({ t: 'gr', a: 'yes', g: m.i })) { gid = m.i; GT = null; show('gchat', undefined, 1); } }), button('No', '', () => { H.hidden = true; G.ask = G.ask.filter(a => a.i !== m.i); send({ t: 'gr', a: 'no', g: m.i }); draw(); })); H.append(p, d); H.hidden = false; clearTimeout(hiT); hiT = setTimeout(() => { H.hidden = true; }, 20000); draw();
  }
  function show(v = 'near', n, wait) { if (!A.signed()) return A.signIn(); A.opening(); open = true; P.hidden = false; ms.hidden = true; document.body.classList.add('pplon'); H.hidden = true; A.typing(true); view = v; if (wait) { who = n; T = null; draw(1); } else go(v, n); }
  function close() { open = false; P.hidden = true; document.body.classList.remove('pplon'); inp.blur(); fi.blur(); fi.value = find = ''; A.typing(false); draw(); }
  for (const e of ['pointerdown', 'mousedown', 'touchstart', 'wheel', 'click', 'keyup', 'touchmove']) for (const b of [P, H]) b.addEventListener(e, q => q.stopPropagation(), { passive: true });
  P.addEventListener('pointerdown', () => { held = true; }, true); for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => setTimeout(() => { held = false; }, 80), true);
  addEventListener('keydown', e => { if (open && e.key === 'Escape') { e.stopPropagation(); close(); } }, true); for (const e of ['keydown', 'keypress']) P.addEventListener(e, q => q.stopPropagation());
  fm.addEventListener('submit', e => { e.preventDefault(); const t = inp.value.trim(); if (view === 'gchat') { if (t && GT && send({ t: 'gr', a: 'say', g: gid, m: t.slice(0, 120) })) inp.value = ''; return; } if (t && T && send({ a: 'say', n: who, m: t.slice(0, 120) })) inp.value = ''; });
  const vv = window.visualViewport, kbIn = () => P.contains(document.activeElement) && document.activeElement.tagName === 'INPUT';   // a phone's keyboard: the card gets smaller and stays over it
  function fit(h = vv ? vv.height : innerHeight, y = vv ? vv.offsetTop : 0) { const k = open && kbIn() && h < innerHeight * .8; P.classList.toggle('kb', k); if (k) { P.style.setProperty('--gvh', h + 'px'); P.style.setProperty('--gvt', y + 'px'); if (view === 'chat' || view === 'gchat') bd.scrollTop = 1e9; } else { P.style.removeProperty('--gvh'); P.style.removeProperty('--gvt'); } }
  if (vv && A.touch) { vv.addEventListener('resize', () => fit()); vv.addEventListener('scroll', () => fit()); P.addEventListener('focusout', () => setTimeout(fit, 60)); }
  let tick = 0; setInterval(() => { D.hi = D.hi.filter(h => !h.t || Date.now() - h.t < 118e3); if (!document.hidden && open && view === 'near' && D.age && D.who !== 2) A.send({ t: 'dm', a: 'near' }); if (!document.hidden && open && ++tick % 3 === 0 && (view === 'list' || view === 'chat')) A.send({ t: 'dm', a: 'list' }); if (!document.hidden && open && tick % 3 === 0 && view === 'groups') A.send({ t: 'gr', a: 'list' }); draw(); }, 3000);   // (who is online now)
  return {
    on(m) {
      if (m.t === 'dm') { const old = D.hi; D = { who: m.who, age: m.age, hi: m.hi.map(h => ({ ...h, t: (old.find(o => same(o.n, h.n)) || { t: Date.now() }).t })), l: m.l, blk: m.blk }; if (D.who === 2) A.hush(); if (!dobOn || D.age) draw(); }
      else if (m.t === 'dmnear') { N = m; if (!dobOn || D.age) draw(); }
      else if (m.t === 'dmhi') hello(m);
      else if (m.t === 'dmyes') { if (open && view === 'near') go('chat', m.n); else tell(`${m.n} accepted. You can chat now.`); }
      else if (m.t === 'dmlog') { if (view === 'chat' && same(m.n, who)) { who = m.n; T = m; const c = D.l.find(c => same(c.n, m.n)); if (c) { c.un = 0; c.on = m.on; } draw(1); bd.scrollTop = 1e9; if (open && !A.touch && !fm.hidden) inp.focus(); } }
      else if (m.t === 'dmsay') {
        const here = open && view === 'chat' && same(m.n, who) && T; if (here) { T.l.push([m.me, m.m, m.at]); if (T.l.length > 60) T.l.shift(); if (!m.me) send({ a: 'read', n: m.n }); }
        let c = D.l.find(c => same(c.n, m.n)); if (!c) c = { n: m.n, on: 1, fr: 0, un: 0 }; D.l = [c, ...D.l.filter(x => x !== c)]; Object.assign(c, { m: m.m, me: m.me, t: m.at }); if (!m.me) { c.on = 1; if (!here) { c.un = (c.un || 0) + 1; tell(`${m.n}: ${m.m}`); } } draw(!!here); if (here) bd.scrollTop = 1e9;
      }
      else if (m.t === 'gr') { G = { l: m.l, ask: m.ask }; if (open && GT && !m.l.some(c => c.i === gid) && /^(gchat|ginfo|gadd)$/.test(view)) { GT = null; view = 'groups'; } if (!dobOn || D.age) draw(); }
      else if (m.t === 'grask') asked(m);
      else if (m.t === 'grmem') { if (GT && m.i === gid) { GT = { ...m, l: GT.l }; draw(); } }
      else if (m.t === 'grlog') { if (open && view === 'gnew') { gid = m.i; view = 'gchat'; } if (m.i !== gid || !/^(gchat|ginfo|gadd)$/.test(view)) return; GT = m; const c = G.l.find(c => c.i === gid); if (c && view === 'gchat') c.un = 0; draw(1); if (view === 'gchat') { bd.scrollTop = 1e9; if (open && !A.touch) inp.focus(); } }
      else if (m.t === 'grsay') {
        const here = open && view === 'gchat' && m.i === gid && GT, mut = !m.me && A.muted(m.n); if (GT && m.i === gid) { GT.l.push([m.me ? '' : m.n, m.m, m.at]); if (GT.l.length > 80) GT.l.shift(); } if (here && !m.me) send({ t: 'gr', a: 'read', g: gid });
        const c = G.l.find(c => c.i === m.i); if (c && !mut) { Object.assign(c, { by: m.n, me: m.me, m: m.m, t: m.at }); G.l = [c, ...G.l.filter(x => x !== c)]; if (!m.me && !here) { c.un = (c.un || 0) + 1; if (Date.now() - (said[m.i] || 0) > 2e4) { said[m.i] = Date.now(); tell(`${c.n} · ${m.n}: ${m.m}`); } } } draw(!!here); if (here) bd.scrollTop = 1e9;   // (a busy group shows one pop-up in 20 seconds; the number counts all)
      }
      else if (m.t === 'dmout') { G = { l: [], ask: [] }; GT = null; gid = 0; D = { who: 0, age: 1, hi: [], l: [], blk: [] }; N = T = null; H.hidden = true; if (open) close(); draw(); }
      else if (m.t === 'ok' || m.t === 'err') { tell(m.m, m.t === 'err'); if (m.t === 'err' && open && view === 'chat' && T && /not taking|on quiet|friends only|Say hi/.test(m.m)) { T.no = m.m; draw(1); } }
    },
    show, close, toggle: () => (open ? close() : show(D.hi.length || !(unread() + G.ask.length) || D.who === 2 ? 'near' : cun() ? 'list' : 'groups')), person: n => { T = null; show('card', n); },
    get open() { return open; }, get quiet() { return D.who === 2; }, chats: () => (D.who === 2 ? [] : [...D.l, ...G.l.map(c => ({ n: c.n, m: c.m ? (c.me ? '' : `${c.by}: `) + c.m : 'Group, no message yet', me: c.me, un: c.un, t: c.t, g: c.i }))].sort((a, b) => b.t - a.t)), test: () => ({ D, N, T, G, GT, gid, view, who, fit }),
  };
}
