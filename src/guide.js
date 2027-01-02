/* ================= the guide =================
   One place tells the player what to do now, and a hand shows where to tap. Nothing darkens the screen and nothing waits
   for a button: the player learns by doing it.
   1. The card (#task): one plain sentence, "Stop beside the person who is waving". The game gives it (api.goal(), a few
      times a second) and it changes as you play. It opens when there is something new, then folds to one slim line.
   2. The hand and the ring: on the button to tap next, also inside the phone. Shown the first two times you meet that
      button, and again when you are stuck; tapping the card brings it back.
   3. The first two lessons (walk, look around): done as soon as you do them.
   4. Small tips: the first time you meet something. One or two short sentences; they go by themselves.
   5. News: a work message from your phone slides in as a slim band; a tap takes you there.
   Settings → Tips switches the hand, the lessons and the tips off. The card stays.
   The game passes in `api`: state() (what is happening), goal(), go(), touch(), closeSettings(), click(), icon(). */

const CSS = `
.gd{position:fixed;inset:0;z-index:90;pointer-events:none;font-family:var(--fb,system-ui)}
.gd kbd,.goal kbd{display:inline-block;font-family:inherit;font-weight:800;font-size:.86em;line-height:1.3;background:#fff7e6;color:#12151c;border-radius:6px;padding:0 7px;margin:0 1px}
.gd .tb,.goal .tb{display:inline-grid;place-items:center;min-width:1.45em;height:1.45em;box-sizing:border-box;padding:0 .4em;border-radius:.8em;background:#F2B705;color:#12151c;font-weight:800;font-size:.86em;line-height:1;vertical-align:.06em}
/* the card */
.goal{position:fixed;z-index:6;left:0;top:0;box-sizing:border-box;display:flex;align-items:center;gap:10px;max-width:calc(100vw - 20px);padding:8px 13px 9px 9px;border-radius:17px;background:rgba(12,15,20,.86);color:#fff;pointer-events:auto;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.34),inset 0 0 0 1.5px rgba(61,220,132,.6);font-family:var(--fb,system-ui);text-align:left;-webkit-user-select:none;user-select:none;overflow:hidden;transition:padding .25s,border-radius .25s,background .25s}
.goal[hidden]{display:none}
.goal .gi{position:relative;flex:none;display:grid;place-items:center;width:38px;height:38px;border-radius:50%;background:#2fd47c;color:#08130c;transition:width .25s,height .25s}.goal .gi svg{width:23px;height:23px}
.goal .gx{min-width:0;flex:1}
.goal .gt{display:flex;gap:8px;justify-content:space-between;font-size:12.5px;line-height:1.15;font-weight:700;color:#7ff0ae;white-space:nowrap}.goal .gt span:first-child{overflow:hidden;text-overflow:ellipsis}.goal .gt .gm{flex:none;color:#fff;opacity:.8;font-variant-numeric:tabular-nums}
.goal .gl{font-size:17.5px;line-height:1.18;font-weight:700;margin-top:2px;text-wrap:balance}
.goal .gb{position:absolute;left:0;right:0;bottom:0;height:3.5px;background:rgba(255,255,255,.14)}.goal .gb i{display:block;height:100%;background:#2fd47c;transition:width .5s}
.goal .go{flex:none;font:800 13px/1 var(--fb,system-ui);background:#2fd47c;color:#08130c;border-radius:11px;padding:10px 12px;pointer-events:none}
.goal.hot{box-shadow:0 8px 24px rgba(0,0,0,.34),inset 0 0 0 1.5px rgba(255,107,84,.8)}.goal.hot .gi,.goal.hot .gb i,.goal.hot .go{background:#ff6b54}.goal.hot .gt{color:#ffb3a5}
.goal.slim{padding:4px 12px 5px 5px;border-radius:14px;background:rgba(12,15,20,.66)}.goal.slim .gi{width:25px;height:25px}.goal.slim .gi svg{width:16px;height:16px}.goal.slim .gt span:first-child,.goal.slim .go{display:none}.goal.slim .gx{display:flex;align-items:center;gap:9px}.goal.slim .gt{order:2}.goal.slim .gl{font-size:14.5px;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.goal.new{animation:goalNew .5s cubic-bezier(.2,.9,.3,1.25)}@keyframes goalNew{0%{transform:translateY(-14px) scale(.94);opacity:.2}100%{transform:none;opacity:1}}
.goal.new::after,.goal.poke::after{content:'';position:absolute;top:0;bottom:0;width:70px;left:-90px;background:linear-gradient(100deg,transparent,rgba(255,255,255,.32),transparent);animation:goalShine .9s .25s ease-out}@keyframes goalShine{to{left:110%}}
.goal.ok .gi{animation:goalOk .5s cubic-bezier(.2,.9,.3,1.6)}@keyframes goalOk{0%{transform:scale(.3) rotate(-40deg)}100%{transform:none}}
@media (orientation:landscape){body.phopen .toast{left:calc((100vw - 300px)/2);max-width:calc(100vw - 400px)}}   /* (never over the open phone) */
/* the hand and the ring */
.gd-ring{position:fixed;box-sizing:border-box;border:3px solid #3ddc84;border-radius:16px;box-shadow:0 0 0 2px rgba(8,19,12,.55),0 0 20px 3px rgba(61,220,132,.5)}
.gd-ring::after{content:'';position:absolute;inset:-3px;border-radius:inherit;border:3px solid #3ddc84;animation:gdPulse 1.5s ease-out infinite}
@keyframes gdPulse{0%{opacity:.9;transform:scale(1)}100%{opacity:0;transform:scale(1.28)}}
.gd-ring.soft{border-width:2px}.gd-ring.soft::after{animation-duration:2.4s}
.gd-hand{position:fixed;width:0;height:0}.gd-hand>i{position:absolute;left:-19px;top:-2px;width:52px;height:58px;transform-origin:19px 2px;filter:drop-shadow(0 4px 6px rgba(0,0,0,.5))}.gd-hand svg{display:block;width:100%;height:100%;animation:gdTap 1.15s ease-in-out infinite}
@keyframes gdTap{0%,100%{transform:translateY(13px)}45%,60%{transform:translateY(1px) scale(.96)}}
.gd-say{position:fixed;padding:6px 12px 7px;border-radius:12px;background:rgba(12,15,20,.92);color:#fff;font-weight:800;font-size:15.5px;line-height:1.15;box-shadow:0 6px 18px rgba(0,0,0,.4),inset 0 0 0 1.5px rgba(61,220,132,.6);white-space:nowrap;max-width:calc(100vw - 20px);overflow:hidden;text-overflow:ellipsis}
.gd-in{animation:gdIn .28s cubic-bezier(.2,.9,.3,1)}@keyframes gdIn{from{opacity:0;transform:scale(.8)}to{opacity:1;transform:none}}
/* the lessons: where your thumbs go */
.gd-ghost{position:fixed;color:#fff;font-weight:800;font-size:14px;letter-spacing:.04em;text-shadow:0 1px 4px rgba(0,0,0,.9);opacity:.92}
.gd-joy{width:112px;height:112px;border-radius:50%;border:3px solid rgba(61,220,132,.95);background:rgba(8,19,12,.24);transform:translate(-50%,-50%)}
.gd-joy i{position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:rgba(255,255,255,.95);animation:gdJoy 2.2s ease-in-out infinite}
@keyframes gdJoy{0%,15%{transform:none}45%,75%{transform:translateY(-36px)}100%{transform:none}}
.gd-joy span,.gd-look span{position:absolute;bottom:-25px;left:50%;transform:translateX(-50%);white-space:nowrap}
.gd-look{width:180px;height:60px;transform:translate(-50%,-50%)}.gd-look b{position:absolute;left:0;right:0;top:50%;height:4px;margin-top:-2px;border-radius:2px;background:linear-gradient(90deg,transparent,rgba(61,220,132,.95),transparent)}
.gd-look i{position:absolute;top:50%;left:50%;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:rgba(255,255,255,.95);animation:gdLook 2.2s ease-in-out infinite}
@keyframes gdLook{0%,100%{transform:translateX(-62px)}50%{transform:translateX(62px)}}
.gd-keys{display:grid;grid-template-columns:repeat(3,42px);gap:5px;transform:translate(-50%,-50%)}.gd-keys kbd{display:grid;place-items:center;height:40px;padding:0;margin:0;font-size:17px;border-radius:9px;box-shadow:0 3px 0 #b9ae98}.gd-keys kbd:first-child{grid-column:2;animation:gdKey 1.2s ease-in-out infinite}.gd-keys kbd:nth-child(2){grid-column:1}
@keyframes gdKey{0%,100%{transform:none;background:#fff7e6}50%{transform:translateY(3px);background:#3ddc84}}
/* the small tips and the news band */
.gd-tip{position:fixed;left:0;top:0;width:min(330px,calc(100vw - 20px));box-sizing:border-box;display:flex;gap:10px;align-items:flex-start;padding:9px 12px 11px 10px;border-radius:15px;background:rgba(12,15,20,.9);color:#fff;box-shadow:0 8px 24px rgba(0,0,0,.36),inset 0 0 0 1px rgba(255,255,255,.12);pointer-events:auto;cursor:pointer;overflow:hidden;-webkit-user-select:none;user-select:none}
.gd-tip .gi{flex:none;display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:#fff7e6;color:#12151c}.gd-tip .gi svg{width:20px;height:20px}
.gd-tip b{display:block;font-size:15.5px;line-height:1.15;font-weight:800}.gd-tip p{margin:3px 0 0;font-size:14.5px;line-height:1.3;font-weight:500;color:#ece6da}
.gd-tip u{position:absolute;left:0;bottom:0;height:3px;width:100%;background:rgba(255,255,255,.5);transform-origin:0 50%;animation:gdBar linear forwards}@keyframes gdBar{to{transform:scaleX(0)}}
.gd-tip.news{align-items:center;padding:8px 10px 9px;box-shadow:0 8px 24px rgba(0,0,0,.36),inset 0 0 0 1.5px rgba(61,220,132,.55);animation:gdNews .42s cubic-bezier(.2,.9,.28,1.12)}@keyframes gdNews{from{transform:translateY(-60px);opacity:0}to{transform:none;opacity:1}}
.gd-tip.news .gi{border-radius:10px;background:#2fd47c;color:#08130c}.gd-tip.news p{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.gd-tip.news .go{flex:none;font-weight:800;font-size:13px;line-height:1;background:#2fd47c;color:#08130c;border-radius:11px;padding:10px 12px}
@media (max-height:440px),(max-width:560px){.goal .gl{font-size:16px}.goal .gi{width:34px;height:34px}.goal .gi svg{width:21px;height:21px}.goal .gt{font-size:12px}.gd-tip{width:min(300px,calc(100vw - 20px))}}
`;

/* how the words are written: [W] is a key on the keyboard, {E} a yellow screen button */
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
export const fmt = s => esc(s).replace(/\[([^\]]+)\]/g, '<kbd>$1</kbd>').replace(/\{([^}]+)\}/g, '<span class="tb">$1</span>');
const HAND = '<svg viewBox="0 0 52 58"><path d="M14 27V7.500a5 5 0 0 1 10 0V22l1.500-.4c1.200-3 5.800-2.900 7 .3 2-2.200 5.900-1.300 6.800 1.400 2.600-1.500 6 .2 6 3.600V37c0 11-6 18-16 18-8 0-12-3.500-15.500-9.500L5.600 34.200c-1.900-3.400 2-7 5.200-4.600z" fill="#fff" stroke="#10151b" stroke-width="2.600" stroke-linejoin="round"/><path d="M25.500 22v8M32.600 22.500V30M39.400 24v6.500" stroke="#10151b" stroke-width="2" stroke-linecap="round"/></svg>';

/* ---- the small tips. ctx: where it may show (play = in the streets). when: the moment it is for. at/atM: what it rings (atM on a phone).
   k: the words on a computer, m: on a phone (the same when there is no m). The first ones replace the old seven-page tour: they come one by one while you play */
const free = (s, g, n) => s.mode === 'walk' && !s.foe && !s.stars && g.t > n;
const TIPS = [
  { id: 'camera', ic: 'camera', ctx: 'cam', at: '[data-g=shutter]', t: 'Camera', k: 'Click the big circle or press [Enter] to snap. [Esc] closes.', m: 'Tap the big circle to snap. SELFIE shows your face.' },
  { id: 'gist', ic: 'phone', ctx: 'phone', at: '[data-g=gisttabs]', t: 'Gist', k: 'See what people post. Tap + to post your own photo.' },
  { id: 'phone', ic: 'phone', ctx: 'phone', when: s => s.phoneHome && !s.pointing, at: '.iph-ask', t: 'Your phone', k: 'Tap any app to open it. Not sure what it does? Tap here.' },
  { id: 'map', ic: 'map', ctx: 'map', when: s => s.map, pos: 'top', t: 'The big map', k: 'Click a place, then SET GPS. Arrows on the road take you there.', m: 'Tap a place, then SET GPS. Arrows on the road take you there.' },
  { id: 'jail', ic: 'shield', ctx: 'play', when: s => s.jail, at: '#jailBox', t: 'Police cell', k: 'Wait for the time to finish. Next time, run before they catch you!' },
  { id: 'fight', ic: 'fist', ctx: 'play', when: s => s.foe, atM: '#tPunch', t: 'Fight!', k: '[J] punch, [K] kick, [L] dodge, [G] slam him down.', m: 'Tap {ATTACK} again and again. {JUMP} dodges, {GRAB} slams him down.' },
  { id: 'drive', ic: 'car', ctx: 'play', when: s => s.veh && s.veh !== 'skate' && !s.ride && !s.pointing, t: s => s.veh === 'okada' ? 'Riding okada' : 'Driving',
    k: '[W] go, [S] slow down or reverse, [A] [D] turn. [E] to come down.',
    m: s => s.drv === 'joy' ? 'Drag the left side: up to go, down to slow, sideways to turn. {BRAKE} stops.' : s.drv === 'wheel' ? 'Hold {GAS} to go, {BRAKE} to stop or reverse. Turn the wheel with your thumb.' : 'Hold {GAS} to go, {BRAKE} to stop or reverse. The arrows turn.' },
  { id: 'skate', ic: 'walk', ctx: 'play', when: s => s.veh === 'skate', atM: '#tSk4', t: 'Skateboard', k: '[W] pushes, [Shift] boosts, [Space] jumps. [J] [K] [L] [I] [O] do tricks. Hold [U] for a manual.', m: s => s.drv === 'joy' ? 'Drag the left side to push. {OLLIE} jumps, {TRICK} does tricks, {BOOST} makes you fly.' : 'Hold {PUSH} to go. {OLLIE} jumps, {TRICK} does tricks, {BOOST} makes you fly.' },
  { id: 'board', ic: 'walk', ctx: 'play', when: s => s.board && s.mode === 'walk', at: '#weap', atM: '#tPunch|#weap', t: 'Your skateboard', k: 'Press [E] or [J] to put it down and ride.', m: 'Tap {RIDE} to put it down and ride.' },
  { id: 'ride', ic: 'key', ctx: 'play', when: s => s.ride, t: 'Your ride', k: 'Relax, the driver knows the way. In a hurry? Press [Q].', m: 'Relax, the driver knows the way. In a hurry? Tap {Reach now}.' },
  { id: 'weapon', ic: 'fist', ctx: 'play', when: s => s.armed && s.mode === 'walk', at: '#weap', t: 'You have a weapon', k: '[1] to [6] changes it. Right mouse aims, click fires.', m: 'Tap here to change it. {GRAB} aims, {ATTACK} fires.' },
  { id: 'shop', ic: 'bag', ctx: 'shop', when: s => s.shop, pos: 'top', t: 'Oga Shege', k: 'He sells weapons. Pick one you can pay for.' },
  { id: 'inside', ic: 'door', ctx: 'play', when: s => s.mode === 'interior' && !s.jail, t: 'Inside', k: 'Walk to things and press [E]. The door takes you out.', m: 'Walk to things and tap {E}. The door takes you out.' },
  { id: 'emote', ic: 'music', ctx: 'play', at: '#dnBtn', when: s => s.syncOn, t: 'Dance together', k: 'Press [V] and pick the same dance as people near you.', m: 'Tap here and pick the same dance as people near you.' },
  { id: 'dance', ic: 'music', ctx: 'play', when: s => s.danceSt, t: 'Dance Street', k: 'Go to the front of the stage and press [E] to dance.', m: 'Go to the front of the stage and tap {E} to dance.' },
  { id: 'farm', ic: 'leaf', ctx: 'play', when: s => s.farmGate, t: 'Free farm', k: 'Talk to the farm officer by the gate. You get land, a cow and three hens.' },
  { id: 'farm_yard', ic: 'leaf', ctx: 'play', t: 'Your farm', k: 'Water the grass for your cow and throw grain for your hens. Walk over milk and eggs to pick them.' },
  { id: 'farm_lorry', ic: 'key', ctx: 'play', t: 'Your lorry', k: 'Drive it to the buyer on the map, come down and press [E] to sell.', m: 'Drive it to the buyer on the map, come down and tap {E} to sell.' },
  { id: 'farm_water', ic: 'drop', ctx: 'play', t: 'Water your crops', k: 'Water once after planting and once half way. Rain does it for you.' },
  { id: 'm_phone', ic: 'phone', ctx: 'play', when: (s, g) => free(s, g, 70), at: '#phoneBtn', t: 'Your phone', k: 'Jobs, rides, bank and chats are here. Press [P].', m: 'Jobs, rides, bank and chats are here.' },
  { id: 'm_care', ic: 'food', ctx: 'play', when: (s, g) => free(s, g, 95), at: '#care', t: 'Your body', k: 'Food, sleep, toilet, bath. Keep them green. Click here to see where to go.', m: 'Food, sleep, toilet, bath. Keep them green. Tap here to see where to go.' },
  { id: 'm_map', ic: 'map', ctx: 'play', when: (s, g) => free(s, g, 120), at: '#mmWrap', t: 'Your map', k: 'Press [M] to find any place in Lagos.', m: 'Tap it to find any place in Lagos.' },
  { id: 'm_bag', ic: 'bag', ctx: 'play', when: (s, g) => free(s, g, 180), at: '#bagBtn', t: 'Your bag', k: 'Robbers cannot take the cash inside your bag.' },
  { id: 'moves', ic: 'walk', ctx: 'play', when: (s, g) => free(s, g, 240), atM: '#tJump', t: 'More moves', k: '[Space] jumps, [X] crouches. Run and press [X] to slide.', m: '{JUMP} jumps, {CROUCH} crouches. Run and tap it to slide.' },
  { id: 'm_set', ic: 'gear', ctx: 'play', when: (s, g) => free(s, g, 320), at: '#setBtn|#moreBtn', t: 'Settings', k: 'Change graphics, sound and buttons here.' },
];
const RUN = 'welcome';   // (the mark every old player carries: they have done the first lessons)

export function createGuide(api) {
  { const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); }
  const KEY = 'naija-guide', D = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })(); D.seen = D.seen || {};
  if (!D.know) { D.know = {}; D.old = D.seen[RUN] ? 1 : 0; if (D.old) for (const id of ['m_phone', 'm_care', 'm_map', 'm_bag', 'm_set']) D.seen[id] = 1; }   // know: how often each button was already found
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { } };
  const el = (t, c, html) => { const e = document.createElement(t); if (c) e.className = c; if (html != null) e.innerHTML = html; return e; };
  const root = el('div', 'gd'); document.body.append(root);
  const G = { t: 0, ctx: 'off', cur: null, tipT: 0, gap: 3, pend: [], last: 0, evT: 0, plT: 0, news: [], nw: null, g: null, gT: 0, gS: 0, still: 0, force: 0, pt: null, les: null, mv: 0, tn: 0, okT: 0 };
  const byId = id => TIPS.find(t => t.id === id), seen = id => !!D.seen[id], mark = id => { D.seen[id] = 1; save(); }, touch = () => !!api.touch(), icon = k => api.icon ? api.icon(k) : '';
  const word = (v, s) => typeof v === 'function' ? v(s) : v;
  function shows(e) { if (!e || !e.isConnected) return null; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.right < 0 || r.bottom < 0 || r.left > innerWidth || r.top > innerHeight) return null;
    const c = getComputedStyle(e); return c.visibility !== 'hidden' && c.display !== 'none' && +c.opacity > .05 ? r : null; }
  const find = sel => { for (const one of (sel || '').split('|')) { if (!one) continue; for (const e of document.querySelectorAll(one)) if (shows(e)) return e; } return null; };
  function ctxNow(s) { return !s.on ? 'off' : s.pick ? 'panel' : s.cam ? 'cam' : s.map ? 'map' : s.shop ? 'shop' : s.phone ? 'phone' : s.panel ? 'panel' : 'play'; }

  // ---------------------------------------------------------------- the card
  const card = document.getElementById('task'), cI = el('span', 'gi'), cX = el('span', 'gx'), cT = el('span', 'gt'), cTag = el('span'), cM = el('span', 'gm'), cL = el('span', 'gl'), cB = el('span', 'gb'), cBi = el('i'), cGo = el('span', 'go');
  cL.style.display = 'block'; cT.append(cTag, cM); cX.append(cT, cL); cB.append(cBi); card.className = 'goal'; card.textContent = ''; card.append(cI, cX, cGo, cB); card.setAttribute('aria-live', 'polite');
  const HUD = document.getElementById('hud'); if (HUD && card.parentNode !== HUD) HUD.append(card);
  card.addEventListener('pointerdown', e => e.stopPropagation());
  card.addEventListener('click', e => { e.stopPropagation(); poke(); });
  function poke() { api.click && api.click(); if (card.classList.contains('mini')) { G.force = 7; G.gS = 0; card.classList.remove('mini', 'slim'); again('new'); G.plT = 0; return; }   // read it first; a second tap goes there
     G.force = 12; G.gS = 0; card.classList.remove('poke'); void card.offsetWidth; card.classList.add('poke'); if (!G.les) api.go(); }
  const again = c => { card.classList.remove(c); void card.offsetWidth; card.classList.add(c); };
  const setT = (e, v) => { if (e._v !== v) { e._v = v; e.innerHTML = v; } };
  function drawCard(g, dt) {
    if (!g) { if (!card.hidden) { card.hidden = true; G.g = null; gt(0); } return; }
    const o = G.g, fresh = !o || o.id !== g.id, step = !fresh && (o.t !== g.t);
    if (o && !fresh && g.n > o.n || o && fresh && g.won) { G.okT = 1.5; again('ok'); }
    if (fresh || step && !g.calm) { G.gS = 0; if (fresh || card.hidden) again('new'); else again('poke'); }
    if (fresh || step) G.still = 0;
    G.g = { ...g }; G.gS += dt; G.okT -= dt; card.hidden = false;
    setT(cTag, esc(g.tag || '')); setT(cM, esc(g.m || '')); cM.hidden = !g.m; setT(cL, fmt(g.t)); setT(cI, G.okT > 0 ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.500l4.700 4.700L19.500 7.400"/></svg>' : icon(g.ic || 'flag'));
    const p = g.of ? Math.min(1, g.n / g.of) : -1; cB.hidden = p < 0; if (p >= 0) cBi.style.width = Math.round(p * 100) + '%';
    setT(cGo, esc(g.btn || '')); cGo.hidden = !g.btn;
    // always a plain yes or no: a goal with no button gave `undefined` here, and classList.toggle(x, undefined) flips the card every time (it flickered 20 times a second on phones)
    const mn = !!(touch() && !g.hot && !G.les && G.okT <= 0 && !G.force && (g.quiet || g.btn) && !/^(dest|ride)$/.test(g.id) && G.gS > 5), sl = !mn && !!(G.gS > (g.stay || 9) && !G.force || g.quiet && G.gS > 4);
    card.classList.toggle('hot', !!g.hot); card.classList.toggle('slim', sl); if (card.classList.contains('mini') !== mn) { card.classList.toggle('mini', mn); G.plT = 0; } card.style.setProperty('--gp', p < 0 ? 0 : Math.round(p * 100));
  }
  // where it stands: between your money and the clock when there is room (a phone held sideways, a computer); else under your money
  let gtV = -1; const gt = v => { v = Math.round(v); if (v !== gtV) { gtV = v; document.body.style.setProperty('--gt', v + 'px'); } };
  function place() {
    if (card.hidden) return; const W = innerWidth, H = innerHeight, me = document.querySelector('.tl .me'), r0 = me && me.getBoundingClientRect(), L = r0 && r0.width ? r0.right : 10; let R = W - 10;
    for (const s of ['#clock', '#moreBtn', '#frBtn', '#chatBtn', '#phoneBtn', '#setBtn', '.iph-wrap', '#bagBtn', '#mmWrap']) { const e = document.querySelector(s), r = e && shows(e); if (r && r.top < 90 && r.left > W * .3) R = Math.min(R, r.left); }
    const room = R - L - 22; let x, y, w;
    if (W > H && room >= 230 && !card.classList.contains('mini')) { w = Math.min(390, room); card.style.maxWidth = w + 'px'; const cw = card.offsetWidth; x = Math.max(L + 11, Math.min(R - 11 - cw, W / 2 - cw / 2)); y = r0 ? Math.max(8, Math.min(r0.top, 14)) : 8; gt(y + card.offsetHeight - 2); }
    else { const tl = document.querySelector('.tl'), b = tl ? tl.getBoundingClientRect() : { left: 10, bottom: 90 }; let e2 = W - 10; y = b.bottom + 7; x = Math.max(8, b.left); for (const s of ['#mmWrap', '#bagBtn', '.iph-wrap']) { const q = shows(document.querySelector(s)); if (q && q.bottom > y && q.top < y + 60 && q.left > W * .4) e2 = Math.min(e2, q.left - 8); } card.style.maxWidth = Math.max(180, Math.min(390, e2 - x)) + 'px'; gt(0); }
    card.style.left = Math.round(x) + 'px'; card.style.top = Math.round(y) + 'px'; }

  // ---------------------------------------------------------------- the hand
  const ring = el('div', 'gd-ring gd-in'), hand = el('div', 'gd-hand', `<i>${HAND}</i>`), say = el('div', 'gd-say gd-in'); ring.hidden = hand.hidden = say.hidden = true; root.append(ring, say, hand);
  const know = k => D.know[k] ?? (D.old ? 2 : 0);
  function ringOn(e, r, pad = 5) { const w = r.width + pad * 2, h = r.height + pad * 2, br = parseFloat(getComputedStyle(e).borderRadius) || 0; Object.assign(ring.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: w + 'px', height: h + 'px', borderRadius: Math.min(h / 2, Math.max(12, (/%/.test(getComputedStyle(e).borderRadius) ? h / 2 : br) + pad)) + 'px' }); }
  function hideHand() { if (!hand.hidden) hand.hidden = say.hidden = ring.hidden = true; }
  function point(pt, dt) {   // pt: {sel, k, say}
    const was = G.pt; if (was && (!pt || pt.k !== was.k)) { if (was.shown > .5) { D.know[was.k] = Math.min(9, know(was.k) + 1); save(); } G.pt = null; hideHand(); }
    if (!pt) return; if (!G.pt) G.pt = { ...pt, shown: 0, el: null, scr: 0 }; const P = G.pt; P.say = pt.say; P.sel = pt.sel;
    const on = !D.off && (know(P.k) < 2 || G.force > 0 || G.still > 16 || P.shown > 0 && G.still < 40); const e = on ? find(P.sel) : null; if (!e) { hideHand(); return; }
    if (e !== P.el) { P.el = e; const sc = e.closest('.iph-scroll,.iph-body'); if (sc) { const a = e.getBoundingClientRect(), b = sc.getBoundingClientRect(), z = b.height * .28; if (a.top < b.top + 20 || a.bottom > b.bottom - z) sc.scrollTo({ top: sc.scrollTop + a.top - b.top - b.height * .35, behavior: 'smooth' }); } for (const x of [ring, say]) { x.style.animation = 'none'; void x.offsetWidth; x.style.animation = ''; } }
    P.shown += dt; const r = e.getBoundingClientRect(), W = innerWidth, H = innerHeight, key = e.querySelector('kbd'), kr = key && key.getBoundingClientRect(), t = kr && kr.width ? kr : r, cx = t.left + t.width / 2, cy = t.top + t.height / 2;
    ring.hidden = hand.hidden = false; ring.classList.remove('soft'); ringOn(e, r);
    const low = H - r.bottom < 62, a = kr ? 58 : low ? (cx > W - 120 ? 62 : -62) : cx > W - 60 ? 14 : -14, hx = cx + (low && !kr ? 0 : 3), hy = low ? cy : cy + Math.min(10, t.height * .22);
    hand.style.left = hx + 'px'; hand.style.top = hy + 'px'; hand.firstChild.style.transform = `rotate(${a}deg)`;
    const own = card.contains(e); say.hidden = !P.say || own; if (P.say && !own) { setT(say, fmt(P.say)); const sw = say.offsetWidth, sh = say.offsetHeight, up = r.top - sh - 13 > 6, side = !up && r.left > sw + 24; let x = Math.max(8, Math.min(W - sw - 8, r.left + r.width / 2 - sw / 2)), y = up ? r.top - sh - 13 : r.bottom + (low ? 13 : 62); if (side) { x = r.left - sw - 16; y = cy - sh / 2; } say.style.left = Math.round(x) + 'px'; say.style.top = Math.round(Math.max(6, Math.min(H - sh - 6, y))) + 'px'; }
  }

  // ---------------------------------------------------------------- the first lessons: walk, then look around
  let ghost = null; const dropGhost = () => { if (ghost) { ghost.remove(); ghost = null; } };
  function lesson(s, dt) {
    if (D.off || seen(RUN) || G.ctx !== 'play' || s.mode === 'interior' || s.mode === 'enter') { dropGhost(); return null; }
    const T = touch(), k = seen('l_walk') ? 'look' : 'walk';
    if (s.veh) { mark('l_walk'); mark(RUN); dropGhost(); return null; }
    if (!G.les || G.les.k !== k || G.les.T !== T) { dropGhost(); G.les = { k, T, t: 0, x: s.x, z: s.z, y: s.yaw, d: 0 };
      ghost = k === 'walk' ? (T ? el('div', 'gd-ghost gd-joy gd-in', '<i></i><span>WALK</span>') : el('div', 'gd-ghost gd-keys', '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>')) : el('div', 'gd-ghost gd-look', '<b></b><i></i>' + (T ? '<span>LOOK AROUND</span>' : ''));
      ghost.style.animation = 'none'; ghost.style.left = (k === 'walk' && T ? Math.max(84, innerWidth * .15) : k === 'walk' ? innerWidth / 2 : innerWidth * (T ? .68 : .5)) + 'px'; ghost.style.top = innerHeight * (k === 'walk' && !T ? .8 : .66) + 'px'; root.append(ghost); }
    const l = G.les; l.t += dt; if (k === 'walk') { l.d += Math.min(1, Math.hypot(s.x - l.x, s.z - l.z)); l.x = s.x; l.z = s.z; } else { let q = Math.abs(s.yaw - l.y) % 6.2832; if (q > 3.1416) q = 6.2832 - q; l.d += q; l.y = s.yaw; }
    if (l.d > (k === 'walk' ? 3 : .9) || l.t > 30) { mark(k === 'walk' ? 'l_walk' : RUN); G.les = null; G.okT = 1.5; again('ok'); dropGhost(); if (k === 'look') { G.t = 0; return null; } return lesson(s, 0); }
    return k === 'walk' ? { id: 'l_walk', ic: 'walk', tag: 'How to play · 1 of 2', t: T ? 'Left thumb: push to walk' : 'Press [W] [A] [S] [D] to walk', stay: 99 }
      : { id: 'l_look', ic: 'walk', tag: 'How to play · 2 of 2', t: T ? 'Right side: swipe to look around' : s.lock === false ? 'Click the game, then move the mouse to look' : 'Move the mouse to look around', stay: 99 }; }

  // ---------------------------------------------------------------- the small tips, and the news from your phone
  const tip = el('div', 'gd-tip'); tip.hidden = true; root.append(tip); tip.addEventListener('pointerdown', e => e.stopPropagation());
  tip.addEventListener('click', e => { e.stopPropagation(); if (G.nw) { const n = G.nw; api.click && api.click(); endNews(); n.go && n.go(); } else if (G.cur) endTip(true); });
  const sec = t => Math.max(6, Math.min(12, 2.5 + t.split(/\s+/).length * .42));
  function showTip(t, s) { G.cur = t; G.tipT = 0; const w = word(touch() ? t.m || t.k : t.k, s); G.dur = sec(w); tip.className = 'gd-tip gd-in'; tip.innerHTML = `<span class="gi">${icon(t.ic)}</span><div><b>${esc(word(t.t, s))}</b><p>${fmt(w)}</p></div><u style="animation-duration:${G.dur}s"></u>`; tip.hidden = false; seat(); }
  function endTip(done) { if (!G.cur) return; if (done) mark(G.cur.id); G.cur = null; tip.hidden = true; if (hand.hidden) ring.hidden = true; G.gap = 9; }
  function showNews(n) { G.nw = n; G.tipT = 0; G.dur = n.dur || 8; tip.className = 'gd-tip news'; tip.innerHTML = `<span class="gi">${n.svg || icon('phone')}</span><div style="flex:1;min-width:0"><b>${esc(n.n)}</b><p>${esc(n.x)}</p></div>${n.btn ? `<span class="go">${esc(n.btn)}</span>` : ''}`; tip.hidden = false; seat(); }
  function endNews() { G.nw = null; tip.hidden = true; G.gap = Math.max(G.gap, 4); }
  function seat() {   // near the thing it is about, else at the top, under the card and any message
    const W = innerWidth, H = innerHeight, w = tip.offsetWidth, h = tip.offsetHeight, t = G.cur, e = t && find(touch() ? t.atM || t.at : t.at), r = e && e.getBoundingClientRect(), to = document.getElementById('toast'), tr = to && !to.hidden ? to.getBoundingClientRect() : null, cr = card.hidden ? null : card.getBoundingClientRect();
    if (hand.hidden) { if (e) { ring.hidden = false; ring.classList.add('soft'); ringOn(e, r); } else ring.hidden = true; }
    let x = (W - w) / 2, y = Math.max(10, cr && cr.width ? cr.bottom + 8 : 0, tr && tr.height ? tr.bottom + 8 : 0);
    if (r) { const c = r.left + r.width / 2, m = r.top + r.height / 2; if (r.left > w + 30 && c > W * .6) { x = r.left - w - 16; y = m - h / 2; } else { x = c - w / 2; y = r.bottom + 16 + h < H ? r.bottom + 16 : r.top - 16 - h; } }
    tip.style.left = Math.round(Math.max(8, Math.min(W - w - 8, x))) + 'px'; tip.style.top = Math.round(Math.max(8, Math.min(H - h - 8, y))) + 'px'; }
  function tips(s, dt, busy) {
    const quiet = document.getElementById('toast'), loud = quiet && !quiet.hidden && quiet.classList.contains('show');
    const tk = document.getElementById('nwK'); if (tk && !tk.hidden) { if (G.cur) endTip(false); return; }   // a ticket asks you something: no tips over it
    if (G.nw) { G.tipT += dt; if (G.tipT > G.dur || G.ctx !== 'play') endNews(); else seat(); return; }
    if (G.cur) { if (G.cur.ctx !== G.ctx) { endTip(G.tipT > 3); return; } if (hand.hidden === false && G.cur.ctx !== 'phone') { endTip(G.tipT > 4); return; } G.tipT += dt; if (G.tipT > G.dur) endTip(true); else seat(); return; }
    if (G.gap > 0) { G.gap -= dt; return; }
    if (G.news.length && G.ctx === 'play' && !loud) { G.news = G.news.filter(n => performance.now() - n.at < 90e3); const n = G.news.shift(); if (n) { showNews(n); return; } }
    if (D.off || busy || loud || G.gS < 2.5 || !hand.hidden) return;
    if ((G.evT -= dt) > 0) return; G.evT = .3; for (const p of G.pend) p.age += .3; G.pend = G.pend.filter(p => p.age < 30 && !seen(p.id));
    s.pointing = !!G.pt && !hand.hidden || !!(G.g && G.g.pt && know(G.g.pt.k) < 2);
    const t = TIPS.find(t => !seen(t.id) && t.ctx === G.ctx && (t.when ? t.when(s, G) : G.pend.some(p => p.id === t.id)) && (!t.when || G.ctx !== 'play' || seen(RUN))); if (t) showTip(t, s); }

  // ---------------------------------------------------------------- every frame
  function update() {
    const now = performance.now(), dt = Math.min(1, (now - (G.last || now)) / 1000); G.last = now; if ((G.tn += dt) < .05) return; const d = G.tn; G.tn = 0;   // real seconds, twenty times a second is plenty
    const s = api.state(); if (!s) return; { const c = ctxNow(s); if (c !== G.ctx) document.body.classList.toggle('phopen', c === 'phone'); G.ctx = c; } if (G.force > 0) G.force = Math.max(0, G.force - d);
    const mute = G.ctx === 'off' || G.ctx === 'map' || G.ctx === 'cam' || G.ctx === 'shop' || G.ctx === 'panel'; if (!mute && G.ctx === 'play') { G.t += d; G.still += d; } else if (G.ctx === 'phone') G.still += d;
    const les = lesson(s, d); if (!les) G.les = null; if ((G.goT = (G.goT || 0) - d) <= 0 || G.ctx !== G.goC) { G.goT = .2; G.goC = G.ctx; G.goal = mute ? null : api.goal(); }
    const g = mute ? null : les || G.goal; drawCard(g, d); point(!mute && !les && g ? g.pt : null, d); if ((G.plT -= d) <= 0) { G.plT = .25; place(); } tips(s, d, !!les); }
  addEventListener('resize', () => { G.plT = 0; if (G.les) { G.les = null; dropGhost(); } if (!tip.hidden) seat(); });

  // the phone, the camera and the farm call this the first time they open something
  function hit(id) { if (D.off || seen(id) || !byId(id) || G.pend.some(p => p.id === id) || G.cur && G.cur.id === id) return; G.pend.push({ id, age: 0 }); }
  // a message from your phone that matters now: {n: who, e: their picture, x: the words, btn, go}
  function news(n) { if (G.news.some(q => q.x === n.x)) return; G.news.push({ ...n, at: performance.now() }); if (G.news.length > 3) G.news.shift(); if (G.cur) endTip(false); G.gap = Math.min(G.gap, 1); }
  const reset = () => { D.seen = {}; D.know = {}; D.old = 0; D.off = false; save(); G.pend = []; G.t = 0; G.gap = 1; G.les = null; G.pt = null; paint(); };

  // ---- Settings → Tips
  let paint = () => { };
  { const seg = document.getElementById('tipsSeg'), re = document.getElementById('tipsAgain');
    paint = () => { if (seg) for (const b of seg.querySelectorAll('button')) b.setAttribute('aria-pressed', String((b.dataset.t === 'off') === !!D.off)); };
    if (seg) for (const b of seg.querySelectorAll('button')) b.addEventListener('click', () => setOn(b.dataset.t !== 'off'));
    if (re) re.addEventListener('click', () => { reset(); api.closeSettings && api.closeSettings(); }); paint(); }
  function setOn(v) { D.off = !v; save(); paint(); if (D.off) { endTip(false); hideHand(); dropGhost(); G.les = null; } }

  function test(cmd) {
    if (cmd === 'reset') { reset(); return 1; } if (cmd === 'done') { if (G.cur) endTip(true); return 1; }
    if (cmd === 'skip') { for (const t of TIPS) D.seen[t.id] = 1; D.seen.l_walk = D.seen[RUN] = 1; D.old = 1; save(); endTip(false); dropGhost(); return 1; }
    if (cmd && cmd.startsWith('unsee:')) { for (const id of cmd.slice(6).split(',')) delete D.seen[id]; save(); return 1; }
    if (cmd && cmd.startsWith('show:')) { const t = byId(cmd.slice(5)); if (t) { G.gap = 0; showTip(t, api.state()); } return t ? 1 : 0; }
    if (cmd === 'cur') return G.cur ? G.cur.id : 'none';
    return JSON.stringify({ card: card.hidden ? null : cL.textContent, tag: cTag.textContent, m: cM.textContent, slim: card.classList.contains('slim'), hand: hand.hidden ? null : G.pt && G.pt.k, tip: G.cur && G.cur.id, news: G.nw && G.nw.x, ctx: G.ctx, know: D.know, seen: Object.keys(D.seen) }); }
  return { update, hit, news, test, show: () => { G.force = 12; G.gS = 0; }, reset, setOn, isOn: () => !D.off, busy: () => false, ready: () => !!seen(RUN) && !G.nw && G.ctx === 'play' };
}
