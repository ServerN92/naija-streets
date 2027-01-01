/* ================= place pins =================
   One small floating icon for every place the game points at: a key over your ride, a house over your home, a door over a
   building you can enter, a bag over things to buy, a flag for the rest. A soft glow lies on the ground under it. They fade
   in when you come near. The same icons (as svg) sit in the marker on the screen and on the how-to-play cards. */
import * as THREE from 'three';

// drawn on a 24 x 24 square, lines only
export const ICONS = {
  flag: 'M7 21V4M7 5h11l-3 3.6L18 12H7', door: 'M7 20V4h10v16M4 20h16M13.6 12v.6', key: 'M8 5a3.6 3.6 0 1 0 .01 0M10.8 11.2L19 19.4M15.6 16l2-2M18 18.4l1.8-1.8',
  home: 'M3.5 11.5L12 4l8.5 7.5M6 10v10h12V10M10 20v-5.5h4V20', bag: 'M5.5 8h13l-1 12h-11zM9 10.500V7a3 3 0 0 1 6 0v3.5', food: 'M7.5 3v18M5 3v4.500a2.5 2.5 0 0 0 5 0V3M16.5 21V3c-2.6 1.4-3.2 6-2.6 10h2.6',
  drop: 'M12 3.500c4 4.6 6 7.5 6 10.500a6 6 0 0 1-12 0c0-3 2-5.9 6-10.500z', wc: 'M2.8 7.5l2.4 9 2.5-7 2.5 7 2.4-9M21 9.3a4 4 0 1 0 0 5.4', bed: 'M3.5 19V6M3.5 15.500h17V19M20.5 15.500a4 4 0 0 0-4-4.500H11v4.500M7.2 9.800a1.5 1.5 0 1 0 .01 0',
  person: 'M12 4a3.6 3.6 0 1 0 .01 0M4.8 20.500a7.2 7.2 0 0 1 14.4 0', tool: 'M14.8 5.200a4.6 4.6 0 0 0-5.6 6L4 16.4 7.6 20l5.2-5.200a4.6 4.6 0 0 0 6-5.600l-3 3-3.2-.800-.8-3.200z',
  bus: 'M5 4.500h14V17H5zM5 11h14M8 17v2.500M16 17v2.500M8 14h.01M16 14h.01', mechanic: 'M20 7.500a4.800 4.800 0 0 1-6.700 5.600L7 19.400a1.700 1.700 0 0 1-2.400-2.400l6.300-6.300A4.800 4.800 0 0 1 16.500 4L13.800 6.700l.6 2.900 2.900.6z', shield: 'M12 3.500l7 2.700v5c0 4.6-2.8 7.6-7 9.3-4.2-1.7-7-4.7-7-9.300v-5z', music: 'M9 18V5.500l10-2V16M6.5 15.500a2.5 2.5 0 1 0 .01 0M16.5 13.500a2.5 2.5 0 1 0 .01 0',
  box: 'M4 8l8-4 8 4v8.500l-8 4-8-4zM4 8l8 4 8-4M12 12v8.5', gate: 'M4 21V6M20 21V6M4 9h16M4 17h16M9.3 9v8M14.7 9v8', leaf: 'M12 21v-9M12 12.500c0-4.2 3-6.5 7.5-6.5 0 4.2-3 6.5-7.5 6.500M12 16c0-3.2-2.7-5.2-6.8-5.200C5.2 14 8 16 12 16',
  school: 'M2.5 9.500L12 5l9.5 4.500L12 14zM6.5 11.500V16c3 2.3 8 2.3 11 0v-4.500M21.5 9.500V15', car: 'M4 16.500v-4l2-5.500h12l2 5.500v4zM4 12.500h16M6.5 16.500V19M17.5 16.500V19M7.5 14.600h.01M16.5 14.600h.01',
  phone: 'M7.5 3h9v18h-9zM11 18h2', map: 'M9 5L3.5 7.500V19L9 16.500l6 2.5 5.5-2.500V5L15 7.500zM9 5v11.500M15 7.500V19', cash: 'M3 7h18v10.500H3zM12 9.700a2.5 2.5 0 1 0 .01 0M6 12.200h.01M18 12.200h.01', gear: 'M4 7h9M17 7h3M15 5v4M4 12h3M11 12h9M9 10v4M4 17h7M15 17h5M13 15v4',
  cut: 'M7 4.5a2.6 2.6 0 1 0 .01 0M7 14.300a2.6 2.6 0 1 0 .01 0M9.200 8.600L20 17.500M9.200 15.400L20 6.500',
  walk: 'M13 3.200a1.7 1.7 0 1 0 .01 0M12.5 8.500l-1.5 6 3 2.5 1 4.500M11 14.500l-1.5 3.5-3 3M12.5 8.500L8.5 10.5 7.5 14M12.5 8.500l2.5 3.5 3 .8', camera: 'M4 8h4l1.5-2.500h5L16 8h4v11H4zM12 10a3.3 3.3 0 1 0 .01 0', fist: 'M6 11V8.500a1.5 1.5 0 0 1 3 0v-1a1.5 1.5 0 0 1 3 0 1.5 1.5 0 0 1 3 0v1a1.5 1.5 0 0 1 3 0V14a6 6 0 0 1-12 1zM9 8.500V12M12 7.500V12M15 8.500V12',
};
const RULES = [[/^talk to|officer/i, 'person'], [/salon|beauty|braids|hair|barber/i, 'cut'], [/fashion|furniture|boutique|cloth/i, 'bag'], [/hotel|suites/i, 'bed'], [/toilet|\bWC\b/i, 'wc'], [/shower|bath|baff|water|pool/i, 'drop'], [/sleep|hotel|\broom \d|book a room|reception/i, 'bed'], [/mechanic|fix your/i, 'tool'], [/chop|food|buka|mama put|canteen|cook|restaurant|plaza/i, 'food'], [/gate|the way out/i, 'gate'],
  [/okada|keke|lorry|your (car|ride|motor|skate)|catalogue/i, 'key'], [/motors|showroom|dealer/i, 'car'], [/passenger|this person|buyer|talk to|officer/i, 'person'], [/bus stop|danfo|motor park/i, 'bus'], [/pick up|drop off|package|deliver|carry/i, 'box'], [/police|efcc|station/i, 'shield'],
  [/club|lounge|\bdj\b/i, 'music'], [/school|university|college|class/i, 'school'], [/house|home|flat|tent|\brent|to let|estate office/i, 'home'], [/buy|kiosk|shop|market|cloth|boutique|fashion|sell/i, 'bag'], [/farm|plant|harvest|hens|cow|egg|crop/i, 'leaf'], [/lift|enter/i, 'door']];
export const iconFor = (t, other = 'flag') => { for (const [r, k] of RULES) if (r.test(t || '')) return k; return other; };
export const iconSvg = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[k] || ICONS.flag}"/></svg>`;

const css = c => typeof c === 'string' ? c : '#' + new THREE.Color(c).getHexString(), TEX = new Map(), INK = '#12151c', PAPER = '#fff7e6';
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const texOf = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; t.source._sh = true; return t; };
function icon(g, k, x, y, s, col) { g.save(); g.translate(x - s / 2, y - s / 2); g.scale(s / 24, s / 24); g.strokeStyle = col; g.lineWidth = 2.2; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(ICONS[k] || ICONS.flag)); g.restore(); }
// the pin: a dark round badge with a coloured rim and a small tip
function pinTex(k, col) { const id = k + col; if (TEX.has(id)) return TEX.get(id); const [c, g] = cv(128, 160);
  g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 8; g.shadowOffsetY = 3; g.fillStyle = col; g.beginPath(); g.arc(64, 64, 54, Math.PI * .36, Math.PI * .64, true); g.lineTo(64, 148); g.closePath(); g.fill();
  g.shadowColor = 'transparent'; g.fillStyle = INK; g.beginPath(); g.arc(64, 64, 46, 0, 7); g.fill(); icon(g, k, 64, 64, 60, PAPER); const t = texOf(c); TEX.set(id, t); return t; }
let GLOW = null;
function glowTex() { if (GLOW) return GLOW; const [c, g] = cv(128, 128), r = g.createRadialGradient(64, 64, 0, 64, 64, 62); r.addColorStop(0, 'rgba(255,255,255,.62)'); r.addColorStop(.45, 'rgba(255,255,255,.26)'); r.addColorStop(.8, 'rgba(255,255,255,.07)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return GLOW = texOf(c); }
let GG = null;
export function glow(col, size = 2.6) { const m = new THREE.Mesh(GG || (GG = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ map: glowTex(), color: col, transparent: true, opacity: .8, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  m.scale.set(size, 1, size); m.userData.size = size; m.renderOrder = 2; m.layers.set(1); return m; }
export function pin(kind, col, size = .8) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: pinTex(kind, css(col)), transparent: true, depthWrite: false, fog: false, toneMapped: false })); s.center.set(.5, .06); s.scale.set(size, size * 1.25, 1); s.renderOrder = 4; s.layers.set(1); s.userData = { kind, col: css(col), size }; return s; }
export function setPin(s, kind, col = s.userData.col) { const c = css(col), u = s.userData; if (u.kind === kind && u.col === c) return; u.kind = kind; u.col = c; s.material.map = pinTex(kind, c); }
// far things keep a readable size; nothing grows big in your face
export const sizePin = (s, d) => { const k = s.userData.size * Math.min(2.6, Math.max(1, (d + 4) / 11)); s.scale.set(k, k * 1.25, 1); };
export const fadeAt = (d, far = 38, band = 12) => Math.min(1, Math.max(0, (far - d) / band));
// a slim name plate: dark glass, a coloured dot, white words
function plateTex(text, col) { const f = '700 44px "Barlow Semi Condensed",system-ui,sans-serif', [c0, g0] = cv(8, 8); g0.font = f; const w = Math.min(1000, Math.ceil(g0.measureText(text).width) + 92), [c, g] = cv(w, 76); g.font = f; g.fillStyle = 'rgba(16,19,26,.84)'; g.beginPath(); g.roundRect ? g.roundRect(2, 2, w - 4, 72, 36) : g.rect(2, 2, w - 4, 72); g.fill();
  g.fillStyle = col; g.beginPath(); g.arc(38, 38, 10, 0, 7); g.fill(); g.fillStyle = PAPER; g.textBaseline = 'middle'; g.fillText(text, 62, 40, w - 88); const t = texOf(c); t.userData = { r: w / 76 }; return t; }
export function plate(text, col, h = .44) { const t = plateTex(text, css(col)), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: false })); s.userData = { col: css(col), h }; s.scale.set(h * t.userData.r, h, 1); s.renderOrder = 4; s.layers.set(1); return s; }
export function setPlate(s, text) { const old = s.material.map, t = plateTex(text, s.userData.col), h = s.userData.h; s.material.map = t; s.scale.set(h * t.userData.r, h, 1); if (old) old.dispose(); }
