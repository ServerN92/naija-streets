// Graduation day: the certificate (drawn as one picture, so it can be kept), your photo in cap and gown, confetti, and what
// the certificate gives you. Also the little graduation cap that goes beside a graduate's name for everybody to see.
const NAVY = '#12284c', GOLD = '#c79a2e', PAPER = '#fbf5e6', INK = '#2b2418';
export function drawCap(g, x, y, s, col = '#ffffff', tas = '#ffc93c') {   // a graduation cap, s wide, middle at x, y
  g.save(); g.translate(x, y); g.lineJoin = 'round'; g.fillStyle = col; g.strokeStyle = 'rgba(0,0,0,.75)'; g.lineWidth = s * .1;
  const cup = () => { g.beginPath(); g.moveTo(-s * .27, 0); g.lineTo(-s * .27, s * .24); g.quadraticCurveTo(0, s * .42, s * .27, s * .24); g.lineTo(s * .27, 0); g.closePath(); }, top = () => { g.beginPath(); g.moveTo(0, -s * .3); g.lineTo(s * .52, -s * .06); g.lineTo(0, s * .18); g.lineTo(-s * .52, -s * .06); g.closePath(); };
  cup(); g.stroke(); top(); g.stroke(); cup(); g.globalAlpha = .8; g.fill(); g.globalAlpha = 1; top(); g.fill();
  g.lineWidth = s * .055; g.strokeStyle = tas; g.beginPath(); g.moveTo(0, -s * .06); g.lineTo(s * .4, 0); g.lineTo(s * .4, s * .24); g.stroke(); g.fillStyle = tas; g.beginPath(); g.arc(s * .4, s * .29, s * .075, 0, 7); g.fill(); g.restore();
}
export function createGrad({ $, naira, onClose = () => {} }) {
  const img = src => new Promise(r => { if (!src) return r(null); const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  const F = (s, w = 700, f = "'Barlow Semi Condensed',Arial,sans-serif") => `${w} ${s}px ${f}`, SER = "Georgia,'Times New Roman',serif";
  function certificate(o, ph) {
    const W = 1500, H = 1060, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const fit = (t, s, max, w, f) => { let z = s; do g.font = F(z, w, f); while (g.measureText(t).width > max && (z -= 2) > 16); }, mid = (t, x, y, col) => { g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); };
    g.fillStyle = PAPER; g.fillRect(0, 0, W, H); const q = g.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 950); q.addColorStop(0, 'rgba(255,255,255,.7)'); q.addColorStop(1, 'rgba(196,158,84,.28)'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    g.save(); g.globalAlpha = .1; g.strokeStyle = GOLD; g.lineWidth = 1.4; for (let i = 0; i < 46; i++) { g.beginPath(); g.ellipse(W * .62, H * .52, 330, 118, i * Math.PI / 46, 0, 7); g.stroke(); } g.restore();   // the fine lines behind the words, like on a bank note
    g.fillStyle = NAVY; g.fillRect(0, 0, W, 34); g.fillRect(0, H - 34, W, 34); g.fillRect(0, 0, 34, H); g.fillRect(W - 34, 0, 34, H); g.strokeStyle = GOLD; g.lineWidth = 7; g.strokeRect(44, 44, W - 88, H - 88); g.lineWidth = 2; g.strokeRect(58, 58, W - 116, H - 116);
    for (const [x, y] of [[58, 58], [W - 58, 58], [58, H - 58], [W - 58, H - 58]]) { g.fillStyle = PAPER; g.beginPath(); g.arc(x, y, 34, 0, 7); g.fill(); g.strokeStyle = GOLD; g.lineWidth = 5; g.stroke(); g.fillStyle = NAVY; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 9 : 24; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); }
    // the photo on the left
    const px = 120, py = 250, pw = 336, phh = 440; g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 24; g.shadowOffsetY = 8; g.fillRect(px - 16, py - 16, pw + 32, phh + 32); g.shadowColor = 'transparent'; g.fillStyle = '#8b98ab'; g.fillRect(px, py, pw, phh); if (ph) { const k = Math.max(pw / ph.width, phh / ph.height), w = ph.width * k, h = ph.height * k; g.save(); g.beginPath(); g.rect(px, py, pw, phh); g.clip(); g.drawImage(ph, px + (pw - w) / 2, py + (phh - h) / 2, w, h); g.restore(); } else drawCap(g, px + pw / 2, py + phh / 2, 220, NAVY, GOLD); g.strokeStyle = GOLD; g.lineWidth = 4; g.strokeRect(px, py, pw, phh);
    // the words
    const X = 960; drawCap(g, X, 136, 120, NAVY, GOLD); fit(o.school.toUpperCase(), 52, 860, 800); mid(o.school.toUpperCase(), X, 222, NAVY); g.font = F(27, 600); mid('NAIJA STREETS · LAGOS', X, 264, GOLD);
    g.font = F(31, 'italic 400', SER); mid('This is to certify that', X, 338, INK); fit(o.name, 92, 850, 'italic 700', SER); mid(o.name, X, 418, NAVY); g.strokeStyle = GOLD; g.lineWidth = 2; g.beginPath(); g.moveTo(X - 400, 474); g.lineTo(X + 400, 474); g.stroke();
    g.font = F(31, 'italic 400', SER); mid(`has passed all ${o.days} classes and is awarded the certificate in`, X, 522, INK); fit(o.course.toUpperCase(), 74, 860, 800); mid(o.course.toUpperCase(), X, 594, '#8c1d1d'); g.font = F(31, 'italic 400', SER); mid('and may now work with the title of', X, 660, INK); fit(o.title, 50, 800, 800); mid(o.title, X, 716, NAVY);
    // the seal, the date, the signatures
    const sx = X, sy = 868; g.fillStyle = '#a3161c'; for (const a of [-.35, .35]) { g.save(); g.translate(sx, sy); g.rotate(a); g.beginPath(); g.moveTo(-26, 20); g.lineTo(26, 20); g.lineTo(26, 124); g.lineTo(0, 100); g.lineTo(-26, 124); g.fill(); g.restore(); } g.fillStyle = GOLD; g.beginPath(); for (let i = 0; i < 48; i++) { const a = i * Math.PI / 24, r = i % 2 ? 72 : 84; g.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); } g.fill(); g.fillStyle = '#e9c25c'; g.beginPath(); g.arc(sx, sy, 62, 0, 7); g.fill(); g.strokeStyle = '#8a6614'; g.lineWidth = 3; g.stroke(); drawCap(g, sx, sy - 6, 82, NAVY, '#a3161c');
    for (const [x, n, t, k] of [[X - 285, 'B. Adeyemi', 'Registrar', 0], [X + 285, 'Prof. N. Okafor', 'Head of School', 1]]) { g.font = "italic 400 46px 'Segoe Script','Brush Script MT',cursive"; g.save(); g.translate(x, 850); g.rotate(-.05); mid(n, 0, 0, '#1b2f6b'); g.restore(); g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - 140, 886); g.lineTo(x + 140, 886); g.stroke(); g.font = F(25, 600); mid(t, x, 910, INK); }
    g.font = F(27, 700); mid(new Date(o.t || Date.now()).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), px + pw / 2, 760, INK); g.font = F(23, 600); mid(`No. NS/${String(o.no || 1).padStart(5, '0')}`, px + pw / 2, 796, '#7a6a48'); return c;
  }
  let run = 0, cur = null;
  function confetti(cv) {   // paper in the air, for eight seconds
    const id = ++run, g = cv.getContext('2d'), C = ['#ffc93c', '#1f9d5a', '#ffffff', '#e2432e', '#3a7bff'], P = []; const size = () => { cv.width = cv.clientWidth; cv.height = cv.clientHeight; }; size();
    for (let i = 0; i < 170; i++) P.push({ x: Math.random(), y: -Math.random() * 1.1, v: .16 + Math.random() * .2, s: 5 + Math.random() * 8, a: Math.random() * 6, w: 2 + Math.random() * 5, c: C[i % 5], d: Math.random() * 6 }); const t0 = performance.now(); let last = t0;
    (function step(t) { if (id !== run || $('#grad').hidden) return; const dt = Math.min(.05, (t - last) / 1000); last = t; const el = (t - t0) / 1000; g.clearRect(0, 0, cv.width, cv.height); if (el > 9) return; for (const p of P) { p.y += p.v * dt; p.a += p.w * dt; if (p.y > 1.05 && el < 6) p.y = -.05; g.save(); g.translate((p.x + Math.sin(el * 1.4 + p.d) * .02) * cv.width, p.y * cv.height); g.rotate(p.a); g.globalAlpha = Math.min(1, 9 - el); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s * .5 * Math.abs(Math.cos(p.a * 1.7)) + 1); g.restore(); } requestAnimationFrame(step); })(t0);
  }
  // o: {name, school, course, days, title, t, no, first, gains: [[big, small]...], photo: dataURL}
  async function show(o) {
    const c = certificate(o, await img(o.photo)); cur = { c, o }; const e = $('#grad'); $('#gradPic').src = c.toDataURL('image/jpeg', .92); $('#gradPic').alt = `Certificate in ${o.course} for ${o.name}`; $('#gradH').textContent = o.first ? 'CONGRATULATIONS, GRADUATE!' : 'YOUR CERTIFICATE';
    const L = $('#gradGain'); L.textContent = ''; for (const [b, s] of o.gains || []) { const li = document.createElement('li'), x = document.createElement('b'), y = document.createElement('span'); x.textContent = b; y.textContent = s; li.append(x, y); L.append(li); }
    e.classList.toggle('new', !!o.first); e.hidden = false; $('#gradOk').focus({ preventScroll: true }); if (o.first && !matchMedia('(prefers-reduced-motion:reduce)').matches) confetti($('#gradFx'));
  }
  function close() { if ($('#grad').hidden) return; $('#grad').hidden = true; run++; onClose(); }
  $('#gradOk').addEventListener('click', close);
  $('#gradSave').addEventListener('click', () => { if (!cur) return; const a = document.createElement('a'); a.href = cur.c.toDataURL('image/png'); a.download = `Naija-Streets-certificate-${cur.o.course.replace(/\W+/g, '-')}.png`; a.click(); });
  addEventListener('keydown', e => { if ($('#grad').hidden) return; if (e.key === 'Escape' || e.key === 'e' || e.key === 'E') { e.preventDefault(); e.stopImmediatePropagation(); close(); } }, true);
  return { show, close, get open() { return !$('#grad').hidden; } };
}
