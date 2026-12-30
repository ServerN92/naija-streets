/* Chat rooms inside a place (server/src/chatroom.js keeps them). A button shows under your card when the building has a room or when you may
   open one; it opens a card with the rooms, or the room you are in: what people say, and who is there. Outside the building it is all gone. */
const CSS = `.gcb{order:3;display:flex;width:fit-content;align-items:center;gap:7px;margin-top:6px;max-width:260px;padding:7px 12px 7px 10px;border-radius:999px;border:1px solid rgba(52,209,124,.6);background:rgba(12,20,17,.82);color:#eafff3;font:700 14px/1.1 "Barlow Semi Condensed",system-ui,sans-serif;pointer-events:auto;cursor:pointer}
.gcb[hidden]{display:none}.gcb svg{width:17px;height:17px;flex:none;stroke:#34d17c}.gcb span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gcb em{font-style:normal;min-width:18px;height:18px;border-radius:9px;background:#e5484d;color:#fff;font:700 11px/18px sans-serif;text-align:center;padding:0 3px;box-sizing:border-box}.gcb em[hidden]{display:none}
body.gcon .chatlog,body.gcon.touchui .chatlog{margin-top:42px}body.homedm .gcb,body.fbon .gcb,body.fbon #gcP{display:none!important}
#gcP{position:fixed;z-index:45;left:calc(14px + env(safe-area-inset-left));top:calc(var(--gvt,0px) + 14px + env(safe-area-inset-top));width:min(400px,calc(100vw - 28px));height:min(560px,calc(var(--gvh,100dvh) - 28px));box-sizing:border-box;display:flex;flex-direction:column;background:rgba(13,16,22,.96);border:1px solid rgba(255,255,255,.14);border-radius:18px;color:#fff6dc;font:500 15px/1.3 "Barlow Semi Condensed",system-ui,sans-serif;box-shadow:0 14px 40px rgba(0,0,0,.5);overflow:hidden}
#gcP[hidden]{display:none}#gcP:not([data-v=c]){height:auto;max-height:min(560px,calc(var(--gvh,100dvh) - 28px))}#gcP button{font:inherit;cursor:pointer}
#gcP header{display:flex;align-items:center;gap:8px;padding:11px 8px 9px 15px;border-bottom:1px solid rgba(255,255,255,.1)}#gcP header div{flex:1;min-width:0}#gcP h3{margin:0;font:800 18px/1.15 "Barlow Semi Condensed",system-ui,sans-serif;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#gcP header small{display:block;color:rgba(255,246,220,.65);font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#gcP .x{flex:none;width:44px;height:44px;border:0;background:none;color:#fff6dc;font-size:18px}
#gcP .tabs{display:flex;gap:6px;padding:8px 12px 0}#gcP .tabs button{flex:1;min-height:40px;border-radius:10px;border:0;background:rgba(255,255,255,.07);color:#fff6dc;font-weight:700}#gcP .tabs button[aria-pressed=true]{background:#fff6dc;color:#14161c}
#gcP .bd{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:10px 12px;display:flex;flex-direction:column;gap:7px;touch-action:pan-y}
#gcP .rw{display:flex;align-items:center;gap:8px;background:rgba(255,255,255,.05);border-radius:12px;padding:8px 8px 8px 12px}#gcP .rw div{flex:1;min-width:0}#gcP .rw b{display:block;font-size:16px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#gcP .rw small{color:rgba(255,246,220,.65);font-size:13px}
#gcP .rw button,#gcP .ft button{flex:none;min-height:40px;padding:0 12px;border-radius:10px;border:0;background:rgba(255,255,255,.13);color:#fff6dc;font-weight:700}#gcP button.go{background:#1f9d57!important;color:#fff!important}#gcP button.no{background:rgba(229,72,77,.22)!important;color:#ffb3b5!important}#gcP button.sure{background:#e5484d!important;color:#fff!important}
#gcP .ln{max-width:86%;align-self:flex-start;background:rgba(255,255,255,.08);border-radius:4px 13px 13px 13px;padding:6px 11px;overflow-wrap:anywhere}#gcP .ln b{display:block;font-size:13px}#gcP .ln.me{align-self:flex-end;background:rgba(22,160,107,.4);border-radius:13px 4px 13px 13px}
#gcP .nt{color:rgba(255,246,220,.7);margin:4px 2px;font-size:14px}#gcP h4{margin:8px 2px 0;font:700 13px/1 "Barlow Semi Condensed",system-ui,sans-serif;color:rgba(255,246,220,.6)}
#gcP form{display:flex;gap:8px;padding:9px 12px calc(10px + env(safe-area-inset-bottom)*.4);border-top:1px solid rgba(255,255,255,.1)}#gcP form[hidden]{display:none}#gcP input{flex:1;min-width:0;min-height:44px;box-sizing:border-box;font:inherit;font-size:16px;color:#fff6dc;background:rgba(0,0,0,.4);border:1px solid rgba(255,255,255,.25);border-radius:10px;padding:8px 11px;user-select:text;-webkit-user-select:text}#gcP form button{min-height:44px;padding:0 15px;border:0;border-radius:10px;font-weight:800}
#gcP .ft{display:flex;gap:8px;margin-top:6px}#gcP .ft button{flex:1}
@media (max-height:480px){#gcP{top:calc(var(--gvt,0px) + 6px);height:calc(var(--gvh,100dvh) - 12px)}#gcP:not([data-v=c]){max-height:calc(var(--gvh,100dvh) - 12px)}#gcP header{padding:4px 6px 3px 13px}#gcP .tabs{padding-top:5px}#gcP .tabs button{min-height:36px}#gcP .bd{padding:7px 12px}#gcP form{padding:6px 12px}}
#gcP.kb{top:calc(var(--gvt,0px) + 4px);height:calc(var(--gvh,100dvh) - 8px)!important;max-height:none!important}#gcP.kb .tabs,#gcP.kb header small{display:none}#gcP.kb header{padding:0 6px 0 13px}#gcP.kb .x{height:36px}#gcP.kb form{padding:5px 12px}`;
const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h13v9H8l-5 4z"/><path d="M19 9h2v11l-4-3h-6v-1"/></svg>';

export function createChatRoom(A) {
  const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  const st = mk('style'); st.textContent = CSS; document.head.append(st);
  let G = { at: 0, rooms: [] }, lines = [], open = false, tab = 'c', unread = 0, sure = '', sureT = 0;
  const b = mk('button', 'gcb'), bt = mk('span'), be = mk('em'); b.type = 'button'; b.id = 'gcBtn'; b.hidden = true; b.innerHTML = ICON; b.append(bt, be); (document.querySelector('#hud .tl') || document.getElementById('hud')).append(b);   // the last thing in the left corner, under who is online
  const P = mk('section'); P.id = 'gcP'; P.hidden = true; P.setAttribute('role', 'dialog'); P.setAttribute('aria-label', 'Chat room');
  const hd = mk('header'), hh = mk('div'), h3 = mk('h3'), sm = mk('small'), x = mk('button', 'x', '✕'), tabs = mk('div', 'tabs'), bd = mk('div', 'bd'), fm = mk('form'), inp = mk('input'), go = mk('button', 'go'); x.type = 'button'; x.setAttribute('aria-label', 'Close the card'); hh.append(h3, sm); hd.append(hh, x); inp.autocomplete = 'off'; fm.append(inp, go); fm.autocomplete = 'off'; P.append(hd, tabs, bd, fm); document.body.append(P);
  const send = o => { if (!A.send({ t: 'gc', ...o })) A.toast('Not connected right now.', 2); };
  const button = (t, c, f) => { const q = mk('button', c, t); q.type = 'button'; q.addEventListener('click', f); return q; };
  const kept = () => { try { return +sessionStorage.getItem('naija-gc') || 0; } catch (e) { return 0; } }, keep = i => { try { sessionStorage.setItem('naija-gc', String(i)); } catch (e) { /* ignore */ } };
  // a second tap for what cannot be taken back at once
  const twice = (key, t, t2, c, f) => { const on = sure === key && performance.now() - sureT < 4000; return button(on ? t2 : t, on ? 'sure' : c, () => { if (on) { sure = ''; f(); } else { sure = key; sureT = performance.now(); setTimeout(draw, 4100); } draw(); }); };
  const row = (n, s, bs) => { const r = mk('div', 'rw'), d = mk('div'); d.append(mk('b', '', n)); if (s) d.append(mk('small', '', s)); r.append(d, ...bs); return r; };
  const people = n => `${n} ${n === 1 ? 'person' : 'people'}`;
  function line(l) { const mine = l.n === A.me(), d = mk('div', 'ln' + (mine ? ' me' : '')); if (!mine) { const n = mk('b', '', l.n); n.style.color = A.color(l.n); d.append(n); } d.append(mk('span', '', l.m)); return d; }
  function draw() {
    const I = G.in, show = !!(G.at && (G.rooms.length || G.can)); b.hidden = !show; document.body.classList.toggle('gcon', show); if (!show && open) close();
    bt.textContent = I ? I.n : G.rooms.length ? (G.rooms.length > 1 ? `${G.rooms.length} chat rooms here` : `Chat room: ${G.rooms[0].n}`) : 'Open a chat room'; be.hidden = !unread; be.textContent = unread > 99 ? '99' : unread; if (!open) return;
    const y = bd.scrollTop, low = bd.scrollHeight - y - bd.clientHeight < 40, was = P.dataset.v, v = I ? tab : 'l'; P.dataset.v = v; bd.textContent = ''; tabs.textContent = ''; tabs.hidden = !I;
    if (!I) {
      h3.textContent = 'CHAT ROOMS HERE'; sm.textContent = A.place(); for (const r of G.rooms) bd.append(row(r.n, `Opened by ${r.o === A.me() ? 'you' : r.o} · ${people(r.c)} inside`, [button('Join', 'go', () => send({ a: 'join', i: r.i }))]));
      if (!G.rooms.length) bd.append(mk('p', 'nt', G.home ? 'The chat of your place is off. Give it a name to turn it on: everybody who comes in will be in it.' : 'No chat room here yet. Open one, and people in this place can join it.')); else if (!G.can) bd.append(mk('p', 'nt', 'When you leave this building you leave the chat room too. Come back and you will find it again.'));
      fm.hidden = !G.can; inp.maxLength = 24; inp.placeholder = 'Name of the chat room'; go.textContent = 'Open'; return;
    }
    h3.textContent = I.n; sm.textContent = `${A.place()} · ${G.home ? 'everybody inside is here' : I.me ? 'you are the boss' : 'boss: ' + I.o}`; for (const [k, t] of [['c', 'Chat'], ['p', `People (${I.mem.length})`]]) { const q = button(t, '', () => { tab = k; draw(); }); q.setAttribute('aria-pressed', String(tab === k)); tabs.append(q); }
    fm.hidden = tab !== 'c'; inp.maxLength = 120; inp.placeholder = 'Say something…'; go.textContent = 'Send';
    if (tab === 'c') { const L = lines.filter(l => !A.muted(l.n)); if (!L.length) bd.append(mk('p', 'nt', 'Nobody has said anything yet. Say hello!')); for (const l of L) bd.append(line(l)); bd.scrollTop = low || was !== v ? 1e9 : y; return; }
    for (const n of [...I.mem].sort((p, q) => (q === I.o) - (p === I.o) || p.localeCompare(q))) {
      const mine = n === A.me(), B = []; if (!mine) { const f = A.friend(n); if (!f) B.push(button('Add friend', 'go', () => { A.addFriend(n); })); if (I.me) B.push(button('Remove', '', () => send({ a: 'kick', u: n })), twice('b' + n, 'Block', 'Sure?', 'no', () => send({ a: 'ban', u: n }))); else B.push(button(A.muted(n) ? 'Unmute' : 'Mute', '', () => { A.mute(n); draw(); })); }
      bd.append(row(n + (mine ? ' (you)' : ''), n === I.o ? (G.home ? 'Owner' : 'Boss of this room') : !mine && A.friend(n) === 1 ? 'Your friend' : !mine && A.friend(n) === 2 ? 'Friend request sent' : '', B));
    }
    if (I.me && I.ban && I.ban.length) { bd.append(mk('h4', '', 'Blocked')); for (const n of I.ban) bd.append(row(n, 'Cannot see or join this room', [button('Unblock', '', () => send({ a: 'unban', u: n }))])); }
    const f = mk('div', 'ft'); f.append(button(G.home ? 'Leave the chat' : 'Leave the room', '', () => send({ a: 'out' }))); if (I.me) f.append(twice('end', G.home ? 'Turn the chat off' : 'Close the room', 'Sure? Tap again', 'no', () => send({ a: 'end' }))); bd.append(f); bd.scrollTop = was === v ? y : 0;
  }
  function show() { if (!G.at) return; open = true; unread = 0; P.dataset.v = ''; P.hidden = false; A.typing(true); draw(); if (!A.touch && !fm.hidden) setTimeout(() => inp.focus(), 40); }
  function close() { open = false; P.hidden = true; inp.blur(); A.typing(false); draw(); }
  b.addEventListener('click', e => { e.stopPropagation(); open ? close() : show(); }); x.addEventListener('click', close);
  for (const e of ['pointerdown', 'mousedown', 'touchstart', 'wheel', 'click', 'keyup']) { P.addEventListener(e, q => q.stopPropagation(), { passive: true }); } b.addEventListener('pointerdown', e => e.stopPropagation());
  // a phone's keyboard covers the bottom of the page: the card gets smaller and stays over it, so you see what you type
  const vv = window.visualViewport; function fit(h = vv ? vv.height : innerHeight, y = vv ? vv.offsetTop : 0) { const kb = open && document.activeElement === inp && h < innerHeight * .8; P.classList.toggle('kb', kb); if (kb) { P.style.setProperty('--gvh', h + 'px'); P.style.setProperty('--gvt', y + 'px'); if (tab === 'c') bd.scrollTop = 1e9; } else { P.style.removeProperty('--gvh'); P.style.removeProperty('--gvt'); } }
  if (vv && A.touch) { vv.addEventListener('resize', () => fit()); vv.addEventListener('scroll', () => fit()); inp.addEventListener('blur', () => setTimeout(fit, 60)); }
  addEventListener('keydown', e => { if (open && e.key === 'Escape') { e.stopPropagation(); close(); } }, true);
  P.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); });
  fm.addEventListener('submit', e => { e.preventDefault(); const t = inp.value.trim(); if (!t) return; if (!G.in) { if (t.length < 3) return A.toast('Name of the room: 3 letters or more.', 2.5); send({ a: 'new', n: t }); } else send({ a: 'say', m: t }); inp.value = ''; });
  return {
    on(m) {
      if (m.t === 'gc') { const had = G.in && G.in.i, i = m.in && m.in.i; G = m; if (!i) { lines = []; unread = 0; tab = 'c'; A.seg(false); } else if (i !== had) { tab = 'c'; inp.value = ''; A.seg(true); }
        // the line went or the page was refreshed: back in the same room when you stand in the same building again
        if (i) keep(i); else { const k = kept(); if (!had && k && m.rooms.some(r => r.i === k)) { keep(0); send({ a: 'join', i: k }); } else if (had || !m.at) keep(0); }
        if (m.why) A.toast(m.why, 3.5); draw(); }
      else if (m.t === 'gclog') { lines = m.l.slice(); draw(); }
      else if (m.t === 'gcsay') { lines.push({ n: m.n, m: m.m }); if (lines.length > 60) lines.shift(); if (!open && m.n !== A.me() && !A.muted(m.n)) unread++; if (!open) A.said(m.n, m.m); draw(); }
      else if (m.t === 'gcout') { G = { at: 0, rooms: [] }; lines = []; unread = 0; A.seg(false); draw(); }
      else if (m.t === 'gcfr') { if (open && tab === 'p') draw(); }
      else if (m.t === 'err') A.toast(m.m, 3);
    },
    get inside() { return !!G.in; }, get open() { return open; }, show, close, test: () => ({ G, lines, tab, fit }),
  };
}
