// The look of the Android app only: loading pictures with tips, icon buttons, settings in tabs. index.html loads it when window.NS_APP is set.
// It moves and labels what the game already has; every button and setting keeps its own code.
(function () {
  const $ = s => document.querySelector(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const svg = (d, f) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='${f ? '#000' : 'none'}' stroke='#000' stroke-width='${f ? 0 : 2}' stroke-linecap='round' stroke-linejoin='round'>${d}</svg>`)}")`;
  const IC = {
    jump: svg("<path d='M6 11l6-6 6 6'/><path d='M6 17l6-6 6 6'/>"), climb: svg("<path d='M7 3v18M17 3v18M7 7.500h10M7 12h10M7 16.500h10'/>"),
    dodge: svg("<path d='M4 8h11l-3.500-3.500M20 16H9l3.500 3.500'/>"), crouch: svg("<path d='M6 7l6 6 6-6'/><path d='M5 19h14'/>"),
    stand: svg("<path d='M6 13l6-6 6 6'/><path d='M5 19h14'/>"), slide: svg("<path d='M5 6l7 7M12 7v6H6'/><path d='M4 19h16'/>"),
    attack: svg("<path d='M6.500 11V8.200a1.700 1.700 0 0 1 3.400 0V7a1.700 1.700 0 0 1 3.400 0v.6a1.700 1.700 0 0 1 3.400 0v1a1.600 1.600 0 0 1 3.100.6V14a6 6 0 0 1-6 6h-2.600a6 6 0 0 1-5-2.700L4 13.800a1.700 1.700 0 0 1 2.500-2.300l3 2.500h3.400'/>"),
    grab: svg("<path d='M8 12V5.500a1.500 1.500 0 0 1 3 0V11M11 10.500v-6a1.500 1.500 0 0 1 3 0V11M14 6.500a1.500 1.500 0 0 1 3 0V12M17 9.500a1.500 1.500 0 0 1 3 0V15a6 6 0 0 1-6 6h-1.500a7 7 0 0 1-5.600-2.800L4 14.200a1.600 1.600 0 0 1 2.400-2L8 13.500'/>"),
    aim: svg("<circle cx='12' cy='12' r='7'/><path d='M12 2v5M12 17v5M2 12h5M17 12h5'/>"),
    fire: svg("<circle cx='12' cy='12' r='8.500'/><circle cx='12' cy='12' r='3'/>"), throw: svg("<path d='M4 18C6 9 12 6 19 7'/><path d='M14.500 3.500L19 7l-3.500 4.500'/>"),
    horn: svg("<path d='M4 10v4h3l9 4.500V5.500L7 10zM19 9.500a4 4 0 0 1 0 5'/><path d='M8 14.500V19h2.500v-3.200'/>"), radio: svg("<rect x='3' y='8.500' width='18' height='11.500' rx='2'/><circle cx='8.500' cy='14.300' r='2.600'/><path d='M14.500 12.500h3.500M14.500 16h3.500M6 8.500L17 4'/>"),
    tap: svg("<path d='M9 12.500V5.500a1.700 1.700 0 0 1 3.400 0V11l5 .9a2.200 2.200 0 0 1 1.800 2.500l-.6 3.600a3.600 3.600 0 0 1-3.600 3h-3a4 4 0 0 1-3.300-1.800L5.500 15a1.500 1.500 0 0 1 2.300-1.900z'/><path d='M5.500 7a5.300 5.300 0 0 1 10.400 0'/>"),
    pad: svg("<rect x='2.500' y='7' width='19' height='11' rx='5.500'/><path d='M8 10.500v4M6 12.500h4M15.500 11.500h.01M18 13.500h.01'/>"),
    pic: svg("<rect x='3' y='4.500' width='18' height='12.500' rx='2'/><path d='M9 21h6'/>"), snd: svg("<path d='M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11'/>"),
    help: svg("<circle cx='12' cy='12' r='9'/><path d='M9.500 9.500a2.600 2.600 0 1 1 3.700 2.400c-.8.400-1.200.9-1.200 1.800M12 16.800h.01'/>"),
    me: svg("<circle cx='12' cy='8' r='4'/><path d='M4.500 20.500c.8-4 3.700-6 7.500-6s6.700 2 7.500 6'/>"), rank: svg("<path d='M12 3l2.700 5.600 6.100.8-4.500 4.200 1.100 6.100L12 16.800l-5.400 2.900 1.100-6.100-4.500-4.200 6.100-.8z'/>"),
  };
  document.documentElement.classList.add('app');

  // ---- loading ----
  const TIPS = [   // each tip is about the hustle in its picture, in the words of the game's own hustle list
    ['okada', 'Okada / keke rider', 'People by the road wave you down. Stop by them and carry them where they are going.'],
    ['dispatch', 'Dispatch rider', 'Open Deliveries on your phone, take a job and carry the package across Lagos.'],
    ['water', 'Pure water hawker', 'A bag costs ₦1,500 at a kiosk. On the street each sachet sells for ₦500.'],
    ['farmer', 'Farmer', 'Your farm by the lagoon is free. Plant, water, harvest, then sell.'],
    ['police', 'Police officer', 'Join the force at Mushin police station, go on duty and arrest wanted people.'],
  ];
  function loading() {
    const box = $('#loading .ld'); if (!box) return;
    const a = el('div', 'al-pic'), b = el('div', 'al-pic'), tip = el('div', 'al-tip'), tb = el('b'), ts = el('span'), row = el('div', 'al-row'), what = el('span'), pc = el('b');
    tip.append(tb, ts); row.append(what, pc); box.prepend(a, b, el('div', 'al-shade')); box.append(tip, row);
    let i = Math.floor(Date.now() / 1000) % TIPS.length, front = a;
    const show = () => { const t = TIPS[i++ % TIPS.length], im = new Image(), next = front === a ? b : a; im.src = `assets/ui/hustle/${t[0]}.webp`;
      const go = () => { next.style.backgroundImage = `url(${im.src})`; next.style.animation = 'none'; void next.offsetWidth; next.style.animation = ''; next.classList.add('on'); front.classList.remove('on'); front = next; tb.textContent = t[1]; ts.textContent = t[2]; };
      im.decode ? im.decode().then(go, go) : go(); };
    show(); const timer = setInterval(() => { if ($('#loading.lob') || !$('#loading')) return clearInterval(timer); show(); }, 6500);
    const bar = $('#loadBar'), txt = $('#loadTxt');
    const say = () => { what.textContent = txt.textContent.replace(/\s*·\s*[\d.]+\s*\/\s*[\d.]+\s*MB.*$/, ''); pc.textContent = Math.round(parseFloat(bar.style.width) || 0) + '%'; };
    new MutationObserver(say).observe(txt, { childList: true, characterData: true, subtree: true }); new MutationObserver(say).observe(bar, { attributes: true, attributeFilter: ['style'] }); say();
  }

  // ---- buttons ----
  const NAME = { JUMP: 'jump', CLIMB: 'climb', DODGE: 'dodge', CROUCH: 'crouch', STAND: 'stand', UP: 'stand', SLIDE: 'slide', ATTACK: 'attack', FIRE: 'fire', THROW: 'throw', GRAB: 'grab', ROB: 'grab', AIM: 'aim', 'GRAB / AIM': 'grab', 'ATTACK / FIRE': 'attack', HORN: 'horn', RADIO: 'radio' };
  function buttons() {
    document.documentElement.style.setProperty('--tap', IC.tap);
    for (const id of ['tJump', 'tCrouch', 'tGrab', 'tPunch', 'tHorn', 'tRadio']) { const b = document.getElementById(id); if (!b) continue;
      const set = () => { const k = NAME[b.textContent.trim().toUpperCase()]; if (k) { b.dataset.i = k; b.style.setProperty('--ic', IC[k]); } else delete b.dataset.i; };
      new MutationObserver(set).observe(b, { childList: true, characterData: true, subtree: true }); set(); }
    const t = $('#touch'); if (t) t.append(el('div', 'aj'));
  }

  // ---- settings ----
  function settings() {
    const S = $('#settings'); if (!S) return;
    const TABS = [['Controls', 'pad', ['Phone buttons', 'Driving on the phone', 'Camera']], ['Graphics', 'pic', ['Graphics', 'Full screen']], ['Sound', 'snd', ['Sound']], ['Help', 'help', ['Guide', 'Tips', 'Time and weather', 'Keyboard']], ['Rank', 'rank', ['Your rank']], ['Account', 'me', ['Online']]];
    const nav = el('div', 'as-tabs'), body = el('div', 'as-body'), sec = {}; nav.setAttribute('role', 'tablist');
    for (const [n, ic] of TABS) { const s = el('section'); s.hidden = true; sec[n] = s; const b = el('button', '', n); b.type = 'button'; b.setAttribute('role', 'tab'); b.style.setProperty('--ic', IC[ic]);
      b.addEventListener('click', () => pick(n)); nav.append(b); }
    const pick = n => { [...nav.children].forEach(b => b.setAttribute('aria-selected', String(b.textContent === n))); for (const k in sec) sec[k].hidden = k !== n; body.scrollTop = 0; };
    let now = sec.Graphics;   // a part the game adds later without a title stays with the one before it
    for (const e of [...S.children]) { if (e.tagName === 'H2') continue; const h = e.tagName === 'H3' ? e : e.querySelector(':scope>h3'), t = h && h.textContent.trim(); const T = t && TABS.find(x => x[2].includes(t)); if (h) now = sec[T ? T[0] : 'Help']; now.append(e); }
    for (const [n] of TABS) body.append(sec[n]);
    const x = el('button', 'as-x', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Close settings'); x.addEventListener('click', () => { const b = $('#setBtn'); if (b) b.click(); if (!S.hidden) S.hidden = true; });
    S.append(nav, body, x); pick('Controls');
    const r = $('#rank'); if (r) r.addEventListener('click', () => pick('Rank'));
  }
  const start = () => { loading(); buttons(); settings(); };
  if ($('#loading')) start(); else document.addEventListener('DOMContentLoaded', start);
})();
