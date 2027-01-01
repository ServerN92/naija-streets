// Talk fast: tap a player's name (or a message on the screen) and a small box opens right there (server: dm.js `tell`)
/* Two faces of one box:
   - the card: tap a player, and beside them: their face, Say hi, Chat, Add friend (a friend: Share map) and More (mute, report, block)
   - the quick reply: tap a message at the side of the screen, or "Reply" on the band: their words, one line to answer, emojis that go with one tap
   The answer goes back where the message was said (near, all Lagos, the chat room, a group) or in private. The game goes on behind it.
   And the band: a first message of a stranger (Reply, Ignore, Block), a friend request (Accept, Ignore, Block), a group (Join, No). One alone is shown whole; when more wait they are a short list, SHOW at a time, each with its own answer and its own X.
   And the date of birth: whoever has none yet is asked right here, once, and what they wanted to say goes out by itself after it.
   Colours and faces: src/chatlook.js */
import { IC, mk, face } from './chatlook.js?v=1';
const CSS = `#talk{position:fixed;z-index:45;left:50%;top:calc(var(--gvt,0px) + 10px + env(safe-area-inset-top));transform:translateX(-50%);width:min(372px,calc(100vw - 24px));box-sizing:border-box;background:var(--cp2);border-radius:26px;padding:10px;color:var(--ct);font:700 15px/1.3 var(--cfn);box-shadow:var(--csh);pointer-events:auto;user-select:none;-webkit-user-select:none}
#talk[hidden],#talk [hidden]{display:none!important}#talk button{font:inherit;font-weight:800;color:inherit;cursor:pointer;border:0;background:none;padding:0}#talk button:focus-visible,#pplHi button:focus-visible,#pplBox button:focus-visible{outline:3px solid var(--ca);outline-offset:2px}
#talk h3{margin:0;font:800 17px/1.2 var(--cfn);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#talk small{display:block;color:var(--cm);font-size:12.5px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#talk .ib{flex:none;width:34px;height:34px;border-radius:50%;background:var(--cs);color:var(--cm);display:grid;place-items:center;position:relative}#talk .ib::after{content:"";position:absolute;inset:-5px}#talk .ib svg{width:17px;height:17px}
#talk header{display:flex;align-items:flex-start;gap:8px}#talk header>div{flex:1;min-width:0}#talk .q{display:inline-block;max-width:100%;box-sizing:border-box;margin:0;padding:6px 12px 7px;background:var(--ci);border:2px solid var(--cb);border-radius:17px 17px 17px 5px;overflow-wrap:anywhere}#talk .q b{display:block;font-size:12px;font-weight:800;color:var(--ca)}#talk .q span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#talk .md{display:flex;align-items:center;gap:4px;margin:9px 0}#talk .sg{display:flex;background:var(--cs);border-radius:99px;padding:3px;margin-right:auto;min-width:0}#talk .sg button{padding:0 10px;height:30px;border-radius:99px;font-size:12.5px;color:var(--cm);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:150px}#talk .sg button[aria-pressed=true]{background:var(--ca);color:#fff}
#talk .md .e{flex:none;width:36px;height:36px;font-size:22px;line-height:1;border-radius:50%}#talk .md .e:active{background:var(--cs)}#talk .qk{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:9px 0}#talk .qk button{flex:1 0 auto;height:36px;padding:0 12px;border-radius:99px;background:var(--cs);color:var(--ca);font-size:13px;white-space:nowrap}
#talk form{display:flex;gap:8px;align-items:center}#talk input{flex:1;min-width:0;height:44px;box-sizing:border-box;font:700 16px/1.2 var(--cfn);color:var(--ct);background:var(--ci);border:2px solid var(--cb);border-radius:99px;padding:0 15px;outline:0;user-select:text;-webkit-user-select:text}#talk input:focus{border-color:var(--ca)}#talk input::placeholder{color:var(--cm);opacity:1}
#talk .go{flex:none;width:46px;height:46px;border-radius:var(--crd);background:var(--cg);color:#fff;display:grid;place-items:center}#talk .go svg{width:21px;height:21px}#talk .go[disabled]{opacity:.6}#talk .er{margin:8px 4px 0;color:var(--cr);font-size:14px}
#talk.card{width:min(326px,calc(100vw - 24px));padding:16px 13px 14px;transform:none}#talk.card header{align-items:center;gap:13px;margin-bottom:13px;padding-right:34px}#talk.card h3{font-size:23px}#talk.card header .ib{position:absolute;right:12px;top:12px}#talk.card::after{content:"";position:absolute;width:20px;height:20px;background:var(--cp);transform:rotate(45deg);border-radius:4px;display:none}#talk.card[data-p=r]::after{display:block;right:-8px;top:var(--py)}#talk.card[data-p=l]::after{display:block;left:-8px;top:var(--py)}#talk.card[data-p=t]::after{display:block;top:-8px;left:var(--px)}
#talk .ch{display:flex;gap:6px;margin-top:5px;flex-wrap:wrap}#talk .ch span{font-size:12.5px;font-weight:800;line-height:1.2;padding:4px 10px;border-radius:99px;background:var(--cs);color:var(--cm)}#talk .ac{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}#talk .ac button{display:flex;flex-direction:column;align-items:center;gap:5px;font-size:12.5px;line-height:1.15;white-space:nowrap}#talk .ac em{font-style:normal;width:54px;height:54px;border-radius:var(--crd);display:grid;place-items:center;background:var(--cs);color:var(--ca);font-size:27px;line-height:1}#talk .ac em svg{width:25px;height:25px}#talk .ac .hi em{background:var(--ch)}#talk .ac .fr em{background:var(--cf);color:var(--cft)}#talk .ac .pr em{background:var(--cg);color:#fff}#talk .ac button[disabled]{opacity:.7}#talk .ac button:active em{transform:scale(.94)}
#pplHi{position:fixed;z-index:44;left:50%;top:calc(66px + env(safe-area-inset-top));transform:translateX(-50%);width:min(392px,calc(100vw - 24px));box-sizing:border-box;background:var(--cp2);border-radius:26px;padding:11px 12px;color:var(--ct);font:700 14.5px/1.28 var(--cfn);display:flex;align-items:center;gap:10px;pointer-events:auto;box-shadow:var(--csh)}#pplHi[hidden]{display:none}#pplHi .tx{flex:1;min-width:0}#pplHi h4{margin:0;font:800 16.5px/1.2 var(--cfn);overflow-wrap:anywhere}#pplHi h4 small{font-size:12.5px;font-weight:700;color:var(--cm)}#pplHi p{margin:4px 0 0;display:inline-block;max-width:100%;box-sizing:border-box;background:var(--ci);border:2px solid var(--cb);border-radius:16px 16px 16px 5px;padding:5px 11px;overflow-wrap:anywhere}#pplHi .wt{display:block;font-size:12px;color:var(--cm);margin-top:3px}
#pplHi button{font:800 13px/1 var(--cfn);color:var(--cm);background:var(--cs);border:0;border-radius:99px;min-height:36px;padding:0 11px;cursor:pointer}#pplHi .bs{flex:none;display:flex;flex-direction:column;gap:6px}#pplHi .bs span{display:flex;gap:6px}#pplHi .bs span button{flex:1}#pplHi .go{background:var(--cg);color:#fff;font-size:15px;min-height:42px;display:flex;align-items:center;justify-content:center;gap:6px}#pplHi .go svg{width:18px;height:18px}#pplHi .no{color:var(--cr)}#pplHi .no.su{background:var(--cr);color:#fff}
#pplHi .bx1{position:absolute;right:-9px;top:-9px;width:32px;min-height:32px;height:32px;padding:0;display:grid;place-items:center;box-shadow:0 2px 7px #0004}#pplHi .bx1::after{content:"";position:absolute;inset:-5px}#pplHi .bx1 svg,#pplHi .r button svg{width:16px;height:16px}
#pplHi.many{display:flex;flex-flow:column nowrap;align-items:stretch;gap:5px;padding:8px}#pplHi.many[hidden]{display:none}#pplHi .r{display:flex;align-items:center;gap:9px;background:var(--ci);border:2px solid var(--cb);border-radius:20px;padding:4px 5px 4px 6px;cursor:pointer;touch-action:manipulation}#pplHi .r .tx b,#pplHi .r .tx span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#pplHi .r .tx b{font-size:14.5px;font-weight:800;line-height:1.2}#pplHi .r .tx b small{font-size:11.5px;font-weight:700;color:var(--cm);margin-left:5px}#pplHi .r .tx span{font-size:13.5px;line-height:1.3}
#pplHi .r button{flex:none;position:relative;width:38px;min-height:38px;height:38px;padding:0;display:grid;place-items:center}#pplHi .r .go{min-height:38px}#pplHi .r .go svg{width:18px;height:18px}#pplHi .mf{display:flex;align-items:center;justify-content:space-between;padding:0 3px 0 9px;color:var(--cm);font-size:13px;font-weight:800}#pplHi .mf button{min-height:32px}
body.fbon #pplHi,body.filming #pplHi{display:none}
#talkKey{position:fixed;z-index:12;left:50%;bottom:calc(178px + env(safe-area-inset-bottom));transform:translateX(-50%);background:var(--cp);border-radius:999px;padding:6px 15px 6px 7px;color:var(--ct);font:800 14.5px/1.2 var(--cfn);pointer-events:none;box-shadow:0 3px 12px #0004}#talkKey[hidden]{display:none}#talkKey kbd{display:inline-block;min-width:25px;text-align:center;border-radius:99px;background:var(--ca);color:#fff;font:800 14px/25px var(--cfn);margin-right:8px}
.chatlog#chatLog{gap:6px;width:min(330px,44vw);align-items:flex-start}#chatLog .cl{display:flex;align-items:center;gap:7px;max-width:100%;box-sizing:border-box;background:var(--cp);color:var(--ct);border:0;border-radius:21px;padding:4px 13px 4px 4px;text-align:left;text-shadow:none;font:700 13.5px/1.2 var(--cfn);box-shadow:0 2px 8px #0003;opacity:.97}#chatLog .cl>div{min-width:0;overflow-wrap:anywhere}#chatLog .cl b{display:block;margin:0;font-size:11.5px;font-weight:800;color:var(--ca)}#chatLog .cl i:not(.fc i){font-size:9.5px;font-weight:800;letter-spacing:.02em;background:var(--cs);color:var(--ca);border-radius:99px;padding:1px 6px;margin:0 0 0 5px;vertical-align:1px}#chatLog .cl.priv i:not(.fc i){background:var(--ca);color:#fff}#chatLog .cl.mine{background:var(--cs)}#chatLog .cl.to{outline:2.5px solid var(--ca)}#chatLog .cl.can{cursor:pointer;touch-action:manipulation}#chatLog .cl>svg{flex:none;width:16px;height:16px;color:var(--ca);margin-left:3px}
.chatbar#chatBar{background:var(--cp2);border:0;border-radius:26px;box-shadow:var(--csh);color:var(--ct);font-family:var(--cfn)}#chatBar .seg{background:var(--cs);border:0;border-radius:99px;padding:3px}#chatBar .seg button{font:800 13px/1.1 var(--cfn);border-radius:99px;color:var(--cm);background:none}#chatBar .seg button[aria-pressed=true]{background:var(--ca);color:#fff}#chatBar input{font:700 16px/1.2 var(--cfn);color:var(--ct);background:var(--ci);border:2px solid var(--cb);border-radius:99px;padding:8px 15px}#chatBar input::placeholder{color:var(--cm);opacity:1}#chatBar .go{background:var(--cg);color:#fff;border-radius:99px;font:800 15px/1 var(--cfn);padding:0 17px}#chatBar .x{color:var(--cm)}
body #chatLog.chatlog .cl{margin:0}#chatLog .fc i{margin:0;padding:0;border-radius:50%;color:#3a2540;background:#c9b8ff;font:800 14px/1 var(--cfn)}#chatLog .fc.k1 i{background:#a8dcff}#chatLog .fc.k2 i{background:#ffd59e}#chatLog .fc.k3 i{background:#ffb9d2}#chatLog .fc.k4 i{background:#b5efd6}body.fbon #talk,body.filming #talk,body.fbon #talkKey,body.filming #talkKey{display:none}body.pplon #nwK,body.talkon #nwK{display:none!important}body.talkon #pplHi,body.talkon #talkKey,body.talkon .gd-ghost{display:none}
@media (max-height:480px){#talk:not(.card){top:calc(var(--gvt,0px) + 6px)}#pplHi{top:calc(54px + env(safe-area-inset-top))}#talk .md,#talk .qk{margin:7px 0}}@media (max-height:480px) and (min-width:800px){#pplHi{top:calc(8px + env(safe-area-inset-top));left:calc(50% - 16px)}#talk:not(.card){left:calc(50% - 16px)}}
@media (max-width:420px){#pplHi{flex-wrap:wrap}#pplHi .bs{flex:1 1 100%;flex-direction:row}#pplHi .bs .go{flex:1.3}#pplHi .bs span{flex:1.6}}
@media (orientation:portrait) and (max-width:760px){.chatlog#chatLog{width:min(330px,calc(100vw - 118px))}}
#talk.kb .q span{-webkit-line-clamp:1}
#talk.dob{z-index:47}#talk.dob header{align-items:center;gap:11px;margin-bottom:10px;padding-right:0}#talk.dob.card header{padding-right:34px}#talk.dob h3{font-size:19px;white-space:normal}#talk.dob header small{white-space:normal;font-size:13px;line-height:1.3;margin-top:2px}#talk .ck{flex:none;width:46px;height:46px;border-radius:var(--crd);background:var(--ch);display:grid;place-items:center;font-size:25px;line-height:1}
#talk .db>div{display:grid;grid-template-columns:1fr 1.15fr 1.2fr;gap:7px}#talk select{width:100%;min-width:0;height:46px;box-sizing:border-box;font:700 16px/1.2 var(--cfn);color:var(--ct);background:var(--ci);border:2px solid var(--cb);border-radius:16px;padding:0 6px;outline:0;color-scheme:light}#talk select:focus{border-color:var(--ca)}#talk .db p{margin:8px 4px 0;color:var(--cm);font-size:12.5px}#talk .db .sv{display:block;width:100%;height:46px;margin-top:10px;border-radius:99px;background:var(--cg);color:#fff;font-size:16px}#talk .db .sv[disabled]{opacity:.6}`;
const SHOW = 3, STAY = 25e3;   // the band: how many lines at once, and how long one waits there
const QUICK = ['How far!', 'I like your style!', 'Make we be friends?'], FAST = ['😂', '❤️', '🔥', '👋'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], NOAGE = /date of birth first/;
const PLACE = { n: 'Everybody', a: 'All Lagos', r: 'The room' };

export function createTalk(A) {
  const st = mk('style'); st.textContent = CSS; document.head.append(st);
  const btn = (t, c, f, svg = '') => { const b = mk('button', c); b.type = 'button'; if (svg) b.innerHTML = svg; b.append(t); b.addEventListener('click', f); return b; };
  const icb = (svg, label, f) => { const b = mk('button', 'ib'); b.type = 'button'; b.innerHTML = svg; b.setAttribute('aria-label', label); b.title = label; b.addEventListener('click', f); return b; };
  const P = mk('section'); P.id = 'talk'; P.hidden = true; P.setAttribute('role', 'dialog');
  const hd = mk('header'), ac = mk('div', 'ac'), md = mk('div', 'md'), qk = mk('div', 'qk'), fm = mk('form'), inp = mk('input'), go = mk('button', 'go'), er = mk('p', 'er'); inp.maxLength = 120; inp.autocomplete = 'off'; inp.enterKeyHint = 'send'; inp.setAttribute('aria-label', 'Your message'); go.innerHTML = IC.send; go.setAttribute('aria-label', 'Send'); er.setAttribute('role', 'alert'); fm.append(inp, go); P.append(hd, ac, md, qk, fm);
  // the date of birth: three small lists (a phone's own calendar opens on this month and asks for hundreds of taps)
  const db = mk('div', 'db'), dl = mk('div'), sv = mk('button', 'sv'); sv.type = 'button'; let dob = null;   // dob: { t: the message that waits for it, or '' }
  const two = n => String(n).padStart(2, '0'), Y0 = new Date().getFullYear() - 5, pick = (label, L) => { const s = mk('select'); s.setAttribute('aria-label', label); for (const [v, t] of [['', label], ...L]) { const q = mk('option', '', t); q.value = v; s.append(q); } s.addEventListener('change', () => { er.hidden = true; }); dl.append(s); return s; };
  const dd = pick('Day', Array.from({ length: 31 }, (_, i) => [two(i + 1), i + 1])), dm = pick('Month', MON.map((n, i) => [two(i + 1), n])), dy = pick('Year', Array.from({ length: 96 }, (_, i) => [Y0 - i, Y0 - i]));
  db.append(dl, mk('p', '', 'You put it only once, so check it well.'), sv); db.hidden = true; P.append(db, er);
  sv.addEventListener('click', () => {
    if (!dob || busy) return; if (!dd.value || !dm.value || !dy.value) return bad('Pick your day, month and year of birth.'); const t = new Date(Date.UTC(+dy.value, +dm.value - 1, +dd.value)); if (t.getUTCDate() !== +dd.value) return bad(`${MON[+dm.value - 1]} ${dy.value} has no day ${+dd.value}.`);
    if (!A.send({ t: 'dm', a: 'dob', dob: `${dy.value}-${dm.value}-${dd.value}` })) return bad('Not connected right now. Try again.'); waits();
  });
  function ask(t) {   // from a box that is open, or (nothing open) from the chat page
    if (!o) { o = { n: '', ch: 'p', from: '' }; born = 0; P.hidden = false; document.body.classList.add('talkon'); A.look(); A.typing(true); }
    inp.blur(); dob = { t }; busy = false; clearTimeout(wait); er.hidden = true; draw(); if (!A.touch) dd.focus();
  }
  function drawDob() {
    const d = mk('div'), c = mk('div', 'ck', '🎂'); hd.textContent = ''; ac.hidden = md.hidden = qk.hidden = fm.hidden = true; db.hidden = false; P.classList.add('dob'); P.classList.toggle('card', !!o.card); P.setAttribute('aria-label', 'Your date of birth');
    d.append(mk('h3', '', 'Your date of birth'), mk('small', '', o.n ? `Then you can chat with ${o.n}. Nobody else sees it.` : 'Then you can chat with players. Nobody else sees it.')); hd.append(c, d, icb(IC.x, 'Close', () => close())); sv.textContent = dob.t ? 'Save and send' : 'Save and chat'; sv.disabled = busy; if (o.card) place(); else P.style.left = P.style.top = '';
  }
  for (const w of QUICK) qk.append(btn(w, '', () => say(w)));
  const K = mk('div'); K.id = 'talkKey'; K.hidden = true; const kt = mk('span'); K.append(mk('kbd', '', 'Y'), kt); document.body.append(P, K);
  let o = null, wait = 0, born = 0, busy = false;   // the open box: { n, id, card, ch: 'p' private | 'n' | 'a' | 'r' | 'g' group, say: the message, g, from }
  const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
  function draw() {
    if (!o) return; if (dob) return drawDob(); db.hidden = true; P.classList.remove('dob'); const G = o.ch === 'g', F = G || !o.n ? 0 : A.friend(o.n), w = o.id ? A.who(o.id) : null, T = !G && A.talks(o.n), card = !!o.card; P.classList.toggle('card', card); P.setAttribute('aria-label', o.say ? `Reply to ${o.n}` : o.n || o.gn); hd.textContent = ac.textContent = md.textContent = '';
    ac.hidden = !card; fm.hidden = card; go.disabled = busy; const d = mk('div'), x = icb(IC.x, 'Close', () => close());
    if (card) {
      const c = mk('div', 'ch'); for (const t of [F === 1 ? 'Your friend' : '', w ? w.t : '', w && w.d != null ? `${w.d} m` : ''].filter(Boolean)) c.append(mk('span', '', t)); d.append(mk('h3', '', o.n), c); if (A.integ) A.integ(d, o.n); hd.append(face(o.n, 72, 1), d, x); md.hidden = qk.hidden = true;
      const em = (e, t, k, f, off) => { const b = mk('button', k), i = mk('em'); b.type = 'button'; if (e[0] === '<') i.innerHTML = e; else i.textContent = e; b.append(i, t); b.disabled = !!off; b.addEventListener('click', f); ac.append(b); };
      em('👋', 'Say hi', 'hi', () => say(T ? '👋' : 'How far! 👋'), busy); em(IC.chat, 'Chat', 'pr', () => { const n = o.n; if (T) { close(); A.chat(n); } else { o.card = false; if (!A.age()) return ask(''); draw(); inp.focus(); } });
      if (F === 1) em(IC.pin, 'Share map', 'fr', () => { const n = o.n; close(); A.share(n); }); else if (F === 2 || o.asked) em(IC.ok, 'Asked', 'fr', () => {}, 1); else em(IC.add, 'Add friend', 'fr', () => { A.addFriend(o.n); o.asked = 1; draw(); }); em(IC.dots, 'More', '', () => { const n = o.n; close(); A.more(n); }); place(); return;
    }
    P.style.left = P.style.top = ''; const sub = [F === 1 ? 'Your friend' : '', w ? w.t : '', w && w.d != null ? `${w.d} m away` : ''].filter(Boolean).join(' · ') || (G ? 'Your group reads it' : 'Only the two of you read it');
    if (o.say) { const q = mk('p', 'q'); q.append(mk('b', '', G ? `${o.n} · ${o.gn}` : o.n), mk('span', '', o.say)); d.append(q); } else d.append(mk('h3', '', G ? o.gn : o.n), mk('small', '', sub));
    hd.append(face(G && !o.say ? o.gn : o.n, 42), d); if (!G && !F && !o.asked) hd.append(icb(IC.add, `Add ${o.n} as a friend`, () => { A.addFriend(o.n); o.asked = 1; draw(); })); if (!G) hd.append(T ? icb(IC.chat, 'Open the chat', () => { const n = o.n; close(); A.chat(n); }) : icb(IC.dots, 'Mute, report or block', () => { const n = o.n; close(); A.more(n); })); hd.append(x);
    qk.hidden = !!o.say || o.ch !== 'p' || T; md.hidden = !qk.hidden;   // a stranger: one tap says hi
    if (o.from) { const sg = mk('div', 'sg'); for (const [c, t] of [[o.from, PLACE[o.from]], ['p', 'Private']]) { const b = mk('button', '', t); b.type = 'button'; b.setAttribute('aria-pressed', String(o.ch === c)); b.addEventListener('click', () => { o.ch = c; er.hidden = true; draw(); inp.focus(); }); sg.append(b); } md.append(sg); }
    for (const e of o.from ? FAST : [...FAST, '😍', '😭', '🙏', '💃']) { const b = mk('button', 'e', e); b.type = 'button'; b.setAttribute('aria-label', `Send ${e}`); b.addEventListener('click', () => { if (inp.value.trim()) { inp.value = (inp.value + e).slice(0, 120); inp.focus(); } else say(e); }); md.append(b); }
    inp.placeholder = o.ch === 'p' ? `Only ${o.n} reads it…` : G ? 'Write to the group…' : `Answer ${o.n}…`;
  }
  // the card stands beside the player that was tapped, its tip toward them
  function place() {
    const W = innerWidth, H = innerHeight, w = P.offsetWidth, h = P.offsetHeight, m = 12; if (o.x == null) { P.style.left = (W - w) / 2 + 'px'; P.style.top = Math.max(m, H * .16) + 'px'; P.dataset.p = ''; return; }
    const cl = (v, a, b) => Math.max(a, Math.min(b, v)); let p = '', x, y;
    if (o.x - 46 - w > m) { p = 'r'; x = o.x - 46 - w; } else if (o.x + 46 + w < W - m) { p = 'l'; x = o.x + 46; }
    if (p) { y = cl(o.y - 58, m, H - h - m); P.style.setProperty('--py', cl(o.y - y - 10, 22, h - 42) + 'px'); } else { x = cl(o.x - w / 2, m, W - w - m); y = o.y + 34; if (y + h > H - m) { y = cl(o.y - h - 40, m, H - h - m); } else { p = 't'; P.style.setProperty('--px', cl(o.x - x - 10, 22, w - 42) + 'px'); } }
    P.dataset.p = p; P.style.left = x + 'px'; P.style.top = y + 'px';
  }
  // `type`: the keyboard comes at once (they tapped a message to answer it); on a name the card comes first
  function open(n, m = {}) {
    if (!A.signed()) return A.signIn(); if (A.quiet()) return A.more(); A.look();
    dob = null; A.opening(); born = m.tap ? performance.now() : 0; busy = false; o = { n, ch: 'p', ...m, card: !!m.tap && !m.say, from: m.ch && m.ch !== 'p' && m.ch !== 'g' ? m.ch : '' }; er.hidden = true; inp.value = ''; P.hidden = false; document.body.classList.add('talkon'); A.typing(true); draw(); if (o.ch === 'p' && o.say) A.read(n); if (!o.card && (m.type || !A.touch)) inp.focus(); fit();
  }
  function close() { if (!o) return; o = dob = null; busy = false; clearTimeout(wait); P.hidden = true; document.body.classList.remove('talkon'); inp.blur(); A.typing(false); next(); }
  const bad = t => { er.textContent = t; er.hidden = false; busy = go.disabled = sv.disabled = false; clearTimeout(wait); if (o && (o.card || dob)) draw(); };
  const waits = () => { busy = go.disabled = sv.disabled = true; er.hidden = true; clearTimeout(wait); wait = setTimeout(() => { if (o) bad('No answer from the server. Try again.'); }, 6000); };
  const at = t => (`@${o.n} ` + t).slice(0, 120);
  function say(t) {
    if (!o || busy) return; if (o.ch === 'p' && !A.age()) return ask(t); o.t = t; const m = o.ch === 'p' ? { t: 'dm', a: 'tell', n: o.n, m: t } : o.ch === 'g' ? { t: 'gr', a: 'say', g: o.g, m: t } : o.ch === 'r' ? { t: 'gc', a: 'say', m: at(t) } : { t: 'say', ch: o.ch, m: at(t) };
    if (!A.send(m)) return bad('Not connected right now. Try again.'); waits();
  }
  fm.addEventListener('submit', e => { e.preventDefault(); const t = inp.value.trim().slice(0, 120); if (t) say(t); else inp.focus(); });
  // ---- the band: what waits for an answer, one at a time
  const B = []; let H = null, bt = 0, nt = 0, sure = 0;
  function push(b) { b.t = Date.now(); const i = B.findIndex(c => c.k === b.k && same(c.n, b.n)); if (i >= 0) B[i] = b; else if (B.length < 40) B.push(b); if (i === 0 || B.length === 1) sure = 0; next(); }
  function drop(k, n) { const i = B.findIndex(c => c.k === k && same(c.n, n)); if (i >= 0) { B.splice(i, 1); sure = 0; next(); } }
  function next() {
    if (!H) return; clearTimeout(bt); clearTimeout(nt); if (!B.length) { H.hidden = true; return; } if (o) { for (const b of B) b.t = Date.now(); return; }   // (the box is open: the band waits behind it)
    if (!H.hidden && H.matches(':active')) { nt = setTimeout(next, 250); return; }   // (a finger is on it: what is under it must not move)
    const b = B[0], many = B.length > 1, x = (c, f) => { const q = btn('', 'bx1', e => { e.stopPropagation(); f(); }, IC.x); q.setAttribute('aria-label', `Close ${c}`); return q; }; H.classList.toggle('many', many);
    // gone by itself; a message stays under Near me for ten minutes, a request under Friends
    bt = setTimeout(() => { const t = Date.now() - STAY + 200; for (let i = B.length; i--;) if (B[i].t < t) B.splice(i, 1); sure = 0; next(); }, sure ? 8000 : Math.max(300, Math.min(...B.map(c => c.t)) + STAY - Date.now()));
    if (many) {   // several at once: a short list, the first to write on top; closing one brings the next one up
      sure = 0; A.look(); H.textContent = ''; const off = c => { const i = B.indexOf(c); if (i >= 0) B.splice(i, 1); };
      for (const c of B.slice(0, SHOW)) {
        const g = c.k === 'g', n = g ? c.by : c.n, r = mk('div', 'r'), d = mk('div', 'tx'), h = mk('b', '', n), f = () => { off(c); if (c.k === 'h') return open(c.n, { id: c.i, say: c.m, type: 1 }); if (g) A.join(c.i, 1); else A.send({ t: 'fr', a: 'acc', u: c.n }); next(); };
        if (c.k === 'h' && c.d != null) h.append(mk('small', '', `${c.d} m`)); d.append(h, mk('span', '', g ? `Group: ${c.n}` : c.k === 'f' ? 'Wants to be your friend' : c.m)); const a = btn('', 'go', e => { e.stopPropagation(); f(); }, c.k === 'h' ? IC.rep : IC.ok), q = x(n, () => { off(c); next(); }); a.setAttribute('aria-label', `${c.k === 'h' ? 'Reply to' : g ? 'Join the group of' : 'Accept'} ${n}`); q.className = '';
        r.append(face(n, 38, 1), d, a, q); if (c.k === 'h') r.addEventListener('click', f); else r.style.cursor = 'default'; H.append(r);
      }
      const l = mk('div', 'mf'), w = B.length - SHOW; l.append(mk('span', '', w > 0 ? `${w} more waiting` : ''), btn('Close all', '', () => { B.length = 0; next(); })); H.append(l); H.hidden = false; return;
    }
    A.look(); H.textContent = ''; const p = mk('div', 'tx'), h = mk('h4'), s = mk('div', 'bs'), l = mk('span'), g = b.k === 'g'; h.append(g ? b.by : b.n, ' ', mk('small', '', g ? 'wants you in a group' : b.k === 'f' ? 'wants to be your friend' : b.d != null ? `${b.d} m away` : 'wrote to you')); p.append(h); if (g || b.m) p.append(mk('p', '', g ? b.n : b.m));
    const done = f => () => { B.shift(); sure = 0; f(); next(); };
    if (g) l.append(btn('No', '', done(() => A.join(b.i, 0)))), s.append(btn('Join', 'go', done(() => A.join(b.i, 1))), l);
    else { l.append(btn('Ignore', '', done(() => { if (b.k === 'h') A.ignore(b.n); })), btn(sure ? 'Sure?' : 'Block', 'no' + (sure ? ' su' : ''), () => { if (sure) done(() => A.block(b.n))(); else { sure = 1; next(); } })); s.append(b.k === 'f' ? btn('Accept', 'go', done(() => A.send({ t: 'fr', a: 'acc', u: b.n })), IC.ok) : btn('Reply', 'go', done(() => open(b.n, { id: b.i, say: b.m, type: 1 })), IC.rep), l); }
    H.append(face(g ? b.by : b.n, 52, 1), p, s, x(g ? b.by : b.n, done(() => {}))); H.hidden = false;
  }
  // the box opens under the finger: the rest of that same tap (the phone's late click) must not press something in it
  for (const e of ['mousedown', 'mouseup', 'click']) P.addEventListener(e, v => { if (born && performance.now() - born < 450) { v.stopPropagation(); v.preventDefault(); } }, true);
  for (const e of ['pointerdown', 'mousedown', 'touchstart', 'wheel', 'click', 'keyup', 'touchmove', 'pointerup']) P.addEventListener(e, v => v.stopPropagation(), { passive: true });
  for (const e of ['keydown', 'keypress']) P.addEventListener(e, v => { if (e === 'keydown' && v.key === 'Escape') close(); v.stopPropagation(); }); addEventListener('keydown', v => { if (o && v.key === 'Escape') { v.stopPropagation(); close(); } }, true);
  // a tap beside the box puts it away
  addEventListener('pointerdown', e => { if (o && !P.contains(e.target) && !(e.target.closest && e.target.closest('#chatLog'))) close(); }, true);
  const vv = window.visualViewport; function fit() { const k = !!o && document.activeElement === inp && !!vv && vv.height < innerHeight * .8; P.classList.toggle('kb', k); if (k) P.style.setProperty('--gvt', vv.offsetTop + 'px'); else P.style.removeProperty('--gvt'); }
  if (vv && A.touch) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); inp.addEventListener('blur', () => setTimeout(fit, 60)); }
  addEventListener('resize', () => { if (o && o.card) { o.x = null; place(); } }); let far = '';
  setInterval(() => { A.look(); if (!o || dob || document.activeElement === inp || P.matches(':active')) return; const w = o.id ? A.who(o.id) : null, k = JSON.stringify([w, A.friend(o.n)]); if (k !== far) { far = k; draw(); } }, 2000);   // how far they are now
  return {
    open, close, drop, get on() { return !!o; }, band: e => { H = e; }, hi: m => push({ k: 'h', n: m.n, i: m.i, m: m.m, d: m.d }), ask: n => push({ k: 'f', n }), group: m => push({ k: 'g', n: m.n, by: m.by, i: m.i }), out: () => { B.length = 0; if (o) close(); next(); }, next,
    // what the server said to the message just sent: true = it was this box
    sent(n, ch) { if (!o || !busy || dob || (ch && ch !== o.ch) || (o.ch === 'p' && !same(n, o.n))) return false; close(); return true; },
    failed(t) { if (NOAGE.test(t)) { ask(o && busy ? o.t || '' : ''); return true; } if (!o || !busy) return false; bad(t); return true; },
    // the server has the date of birth now: the waiting message goes, or the line to write opens. true = asked from the chat page
    aged() { if (!dob) return false; const t = dob.t; dob = null; busy = go.disabled = false; clearTimeout(wait); er.hidden = true; dd.value = dm.value = dy.value = ''; if (!o.n) { close(); return true; } draw(); if (t) say(t); else inp.focus(); return false; },
    hint(n) { const t = n && !o ? `Talk to ${n}` : ''; if (kt.textContent !== t) kt.textContent = t; if (K.hidden !== !t) K.hidden = !t; },
    test: () => ({ dob, o, B, sure, busy }),
  };
}
