// Naija Streets: one small picture for every kind of place, used in the grid of places and on the map itself.
// [background, drawing on a 48 x 48 square]. W is cream, K is dark, Y danfo yellow.
const W = '#fff8e8', K = '#1b2028', Y = '#ffc91f', R = '#e8412f', B = '#2f7de1', G = '#2fa85a', N = '#8a5a34';
const p = (d, f = W, x = '') => `<path d="${d}" fill="${f}" ${x}/>`, r = (x, y, w, h, f = W, c = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${c}" fill="${f}"/>`, c = (x, y, q, f = W) => `<circle cx="${x}" cy="${y}" r="${q}" fill="${f}"/>`;
const l = (d, s = W, w = 3) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const HOUSE = p('M24 8 6 23h5v17h26V23h5z', W) + p('M24 8 6 23h6l12-10 12 10h6z', R);
const PLATE = p('M6 27h36c0 9-8 14-18 14S6 36 6 27z', W) + p('M10 27c2-8 7-11 14-11s12 3 14 11z', '#e8602c');
const CARB = f => p('M8 33v-7l4-2 5-8h15l6 8 3 2v7z', f) + p('M18 18h6v6h-9zM26 18h5l4 6h-9z', '#bfe3f5') + c(15, 33, 4.4, K) + c(34, 33, 4.4, K) + c(15, 33, 1.8) + c(34, 33, 1.8);
export const ICONS = {
  home: ['#2f7de1', HOUSE + r(20, 28, 8, 12, N, 1) + r(13.5, 26, 5, 5, '#8fd0f2') + r(29.5, 26, 5, 5, '#8fd0f2')],
  tent: ['#3b7a57', p('M24 10 5 39h38z', Y) + p('M24 10 16 39h16z', '#d98e04') + p('M24 20l-5 19h10z', K)],
  room: ['#c26a2d', r(12, 8, 20, 32, N, 1) + r(14, 10, 16, 30, '#b9783f') + c(27, 26, 1.8, Y) + c(35, 15, 5.5, Y) + c(35, 15, 2.2, '#c26a2d') + p('M33.6 19h2.8v14h-2.8zM36 27h4v2.6h-4zM36 31h3v2.4h-3z', Y)],
  flat: ['#e8590c', r(10, 7, 28, 34, W, 2) + r(8, 5, 32, 4, R, 1) + [0, 1, 2].map(j => [0, 1, 2].map(i => j === 2 && i === 1 ? '' : r(13.5 + i * 8, 13 + j * 9, 5, 5.500, '#5fb4e0', .6)).join('')).join('') + r(20.500, 31, 7, 10, N, 1)],
  mansion: ['#b8860b', p('M24 6 9 17h30z', R) + r(11, 17, 26, 23) + r(3, 24, 9, 16, '#f0e3c4') + r(36, 24, 9, 16, '#f0e3c4') + p('M2 24h11v-3H4zM35 24h11l-2-3h-9z', R) + [14, 19, 27.500, 32.500].map(x => r(x - .5, 19, 2.500, 21, '#d9c9a0')).join('') + r(21, 28, 6, 12, N, 3) + r(21, 19.500, 6, 5, '#5fb4e0', 1) + r(5.500, 28, 4, 5, '#5fb4e0', .6) + r(38.500, 28, 4, 5, '#5fb4e0', .6)],
  estate: ['#227a6b', p('M7 24l8-7 8 7v12H7zM25 24l8-7 8 7v12H25z') + p('M15 16 5 25h4l6-5 6 5h4zM33 16l-10 9h4l6-5 6 5h4z', R) + r(4, 33, 40, 3, Y) + [6, 13, 20, 27, 34, 41].map(x => r(x - 1, 30, 2.4, 11, Y)).join('')],
  buka: ['#d9480f', p('M9 23h30v7c0 7-6 10-15 10S9 37 9 30z', K) + r(6, 20, 36, 4, '#5b636e', 2) + r(4, 25, 6, 3, K, 1) + r(38, 25, 6, 3, K, 1) + l('M17 16c-3-3 3-4 0-8M24 16c-3-3 3-4 0-8M31 16c-3-3 3-4 0-8')],
  plate: ['#c92a2a', PLATE + [[17, 22], [22, 19], [27, 21], [31, 24], [22, 24]].map(([x, y]) => c(x, y, 1.7, Y)).join('') + p('M31 8l6 7-3 3-6-7z', N) + c(30, 9, 3.4)],
  dine: ['#7b2d8b', c(24, 24, 11) + c(24, 24, 7, '#e9dfc8') + l('M8 9v7c0 3 4 3 4 0V9M10 18v21M38 39V9c-4 2-5 8-4 14h4', W, 2.6)],
  market: ['#0f9d6b', r(8, 22, 32, 18, N) + r(11, 26, 26, 9, '#f6dba8') + [14, 20, 26, 32].map((x, i) => c(x + 1, 29, 3.2, [R, Y, G, R][i])).join('') + p('M6 10h36l3 9c0 4-7 4-7 0 0 4-7 4-7 0 0 4-7 4-7 0 0 4-7 4-7 0 0 4-7 4-7 0 0 4-7 4-7 0z', W) + p('M13 10h7l-2 9c0 4-7 4-7 0zM27 10h7l4 9c0 4-7 4-7 0z', R)],
  shop: ['#1f8a70', p('M10 17h28l3 24H7z', Y) + l('M17 21v-6c0-9 14-9 14 0v6', W)],
  clothes: ['#d6336c', p('M17 8l-12 7 4 9 5-2v18h20V22l5 2 4-9-12-7c-2 5-12 5-14 0z', W) + p('M14 27h20v4H14z', Y)],
  sofa: ['#6d4c9f', r(9, 13, 30, 16, W, 5) + r(5, 21, 8, 16, Y, 4) + r(35, 21, 8, 16, Y, 4) + r(12, 26, 24, 9, '#e9dfc8', 2) + r(9, 36, 3, 4, K) + r(36, 36, 3, 4, K)],
  hotel: ['#1c5d99', r(4, 12, 4, 28, Y, 1) + r(4, 29, 40, 6, W, 1) + r(40, 27, 4, 13, Y, 1) + c(14, 23, 4.5, '#f0b48a') + p('M20 29v-7h14c5 0 7 3 7 7z', R)],
  club: ['#8a1fb5', c(24, 27, 13, '#d7e3f5') + l('M11 27h26M14 20h20M14 34h20M24 14v26M18 16c-4 7-4 15 0 22M30 16c4 7 4 15 0 22', '#6b7fa8', 1.4) + r(23, 4, 2, 10) + p('M7 9l2 4 4 1-4 2-2 4-1-4-4-2 4-1zM41 7l1 4 4 1-4 2-1 4-2-4-3-2 3-1z', Y)],
  bank: ['#186b3b', p('M24 7 5 18v3h38v-3z') + [9, 18, 27, 36].map(x => r(x, 23, 4, 12)).join('') + r(6, 36, 36, 5, Y)],
  pos: ['#0b7285', r(13, 6, 22, 36, K, 4) + r(16, 10, 16, 9, '#a9e8c1', 1) + [0, 1, 2].map(j => [0, 1, 2].map(i => r(16.5 + i * 5.6, 23 + j * 5, 4, 3.4, j === 2 && i === 2 ? G : j === 2 && i === 0 ? R : W, 1)).join('')).join('') + r(18, 2, 12, 7, Y, 1)],
  barber: ['#364fc7', l('M13 8l18 24M35 8 17 32', W, 3.6) + `<circle cx="13" cy="36" r="5" fill="none" stroke="${Y}" stroke-width="3"/><circle cx="35" cy="36" r="5" fill="none" stroke="${Y}" stroke-width="3"/>` + c(24, 23, 1.8, K)],
  hair: ['#c2255c', p('M24 6c-11 0-15 8-14 17 1 8-3 11-3 16h9l1-9h14l1 9h9c0-5-4-8-3-16C39 14 35 6 24 6z', K) + p('M24 14c-6 0-8 4-8 10s4 11 8 11 8-5 8-11-2-10-8-10z', '#a86a42') + p('M16 21c5 0 9-2 11-6 1 3 3 5 5 6 0-7-3-10-8-10s-8 4-8 10z', K) + l('M21 30c2 1.4 4 1.4 6 0', R, 2.2)],
  toilet: ['#1098ad', r(11, 7, 12, 14, W, 2) + p('M10 22h28c0 8-5 12-11 13l1 7H15l1-8c-4-3-6-7-6-12z') + r(8, 20, 32, 4, '#cfe8ee', 2) + r(15, 10, 5, 2.4, '#1098ad', 1)],
  bath: ['#1c7ed6', p('M6 25h36c0 9-4 14-11 14H17C10 39 6 34 6 25z') + l('M12 25V12c0-6 9-6 9 0', W) + [[24, 14], [29, 18], [25, 20], [31, 13]].map(([x, y]) => c(x, y, 1.6, '#a5dcff')).join('')],
  mechanic: ['#495057', p('M34 6c-6 0-10 5-8 11L9 34c-3 3 2 8 5 5l17-17c6 2 11-2 11-8l-6 4-5-1-1-5z', Y)],
  fuel: ['#e03131', r(10, 7, 19, 34, W, 3) + r(13, 11, 13, 9, '#8fd0f2', 1) + r(7, 38, 25, 4, K, 1) + l('M29 22h4v11c0 4 6 4 6 0V17l-5-6', W, 2.8) + p('M19.5 24c-3 4-4 5-4 7a4 4 0 0 0 8 0c0-2-1-3-4-7z', R)],
  car: ['#2b8a3e', CARB(Y)],
  chop: ['#343a40', CARB('#8d99a6') + l('M6 8l10 9M42 8 32 17', R, 3)],
  carpark: ['#1864ab', r(9, 7, 30, 34, W, 5) + p('M17 13h9c10 0 10 14 0 14h-4v8h-5zM22 17.5v5h4c3.6 0 3.6-5 0-5z', '#1864ab')],
  train: ['#5f3dc4', r(11, 6, 26, 29, W, 7) + r(15, 12, 18, 10, '#8fd0f2', 2) + c(17, 28, 2.4, Y) + c(31, 28, 2.4, Y) + l('M16 36l-5 6M32 36l5 6M14 40h20', W, 2.6)],
  bus: ['#1f2933', r(6, 11, 36, 24, Y, 4) + r(6, 24, 36, 2.2, K) + r(6, 27.4, 36, 1.4, K) + r(10, 14, 8, 8, '#bfe3f5', 1) + r(20, 14, 8, 8, '#bfe3f5', 1) + r(30, 14, 9, 8, '#bfe3f5', 1) + c(15, 35, 4.6, '#000') + c(33, 35, 4.6, '#000') + c(15, 35, 2) + c(33, 35, 2)],
  plane: ['#228be6', p('M44 9c-2-3-6-2-9 1l-7 7L9 12l-3 3 15 9-7 8-6-1-2 2 7 4 4 7 2-2-1-6 8-7 9 15 3-3-5-19 7-7c3-3 5-5 4-6z')],
  bridge: ['#1d6f8c', l('M4 29h40', W, 4) + l('M14 11v26M34 11v26', Y, 3.4) + l('M4 24C9 21 12 17 14 11c4 15 16 15 20 0 2 6 5 10 10 13', W, 2) + l('M4 41c4-3 6 3 10 0s6 3 10 0 6 3 10 0 6 3 10 0', '#8fd0f2', 2.4)],
  road: ['#5c6b73', p('M18 6h12l13 36H5z', K) + r(22.6, 9, 2.8, 6, Y) + r(22.3, 19, 3.4, 8, Y) + r(22, 32, 4, 10, Y)],
  toll: ['#e67700', r(7, 14, 10, 27, W, 1) + r(9, 18, 6, 7, '#8fd0f2') + p('M17 24l26-9v5l-26 9z', R) + p('M23 22l5-1.8v5l-5 1.8zM33 18.500l5-1.800v5l-5 1.800z')],
  ball: ['#2f9e44', c(24, 24, 17) + p('M24 16l7.500 5.500-3 8.800h-9l-3-8.800z', K) + p('M24 7l5 3-5 4-5-4zM40 19l1 7-5-2-1-5zM8 19l5 0-1 5-5 2zM33 38l-5 3 1-6 5-1zM15 38l5 3-1-6-5-1z', K)],
  race: ['#212529', r(10, 6, 3, 37) + [0, 1, 2, 3].map(j => [0, 1, 2, 3, 4].map(i => r(13 + i * 5.4, 8 + j * 5, 5.5, 5.1, (i + j) % 2 ? K : W)).join('')).join('') + `<path d="M13 8h27v20H13z" fill="none" stroke="${W}" stroke-width="1.4"/>`],
  golf: ['#37b24d', r(23, 7, 2.4, 29) + p('M25 7l14 6-14 6z', R) + `<ellipse cx="24" cy="38" rx="16" ry="4.500" fill="#1f7a34"/>` + c(33, 36, 3)],
  pool: ['#15aabf', c(33, 14, 5) + p('M6 27l16-10 6 4-5 4 10 6H12z') + l('M4 33c4-3 6 3 10 0s6 3 10 0 6 3 10 0 6 3 10 0M4 40c4-3 6 3 10 0s6 3 10 0 6 3 10 0 6 3 10 0', '#d0f4fb')],
  school: ['#f08c00', p('M24 9 3 19l21 10 21-10z', K) + p('M11 25v9c7 6 19 6 26 0v-9l-13 6z', W) + l('M41 21v13', Y, 2.6) + c(41, 36, 2.600, Y)],
  hospital: ['#f8f9fa', r(18, 8, 12, 32, R, 2) + r(8, 18, 32, 12, R, 2)],
  church: ['#5c7cfa', p('M24 15 10 27v14h28V27z') + r(22.700, 4, 2.600, 12, Y) + r(19.500, 7, 9, 2.600, Y) + p('M20 41V33c0-5 8-5 8 0v8z', N) + c(24, 25, 2.600, '#5c7cfa')],
  mosque: ['#087f5b', p('M12 41V28c0-9 9-10 12-16 3 6 12 7 12 16v13z') + r(5, 16, 4.500, 25) + r(38.500, 16, 4.500, 25) + p('M4.500 16l2.800-6 2.800 6zM38 16l2.800-6 2.800 6z', Y) + p('M20 41v-7c0-5 8-5 8 0v7z', '#087f5b') + p('M25.500 4a4 4 0 1 0 2 6 4.500 4.500 0 0 1-2-6z', Y)],
  farm: ['#5c940d', p('M4 34c12-5 28-5 40 0v8H4z', N) + l('M24 34V14', W, 2.600) + p('M24 12c-3-3-3-6 0-9 3 3 3 6 0 9zM23 20c-6 0-8-3-8-7 5 0 8 3 8 7zM25 20c6 0 8-3 8-7-5 0-8 3-8 7zM23 28c-6 0-8-3-8-7 5 0 8 3 8 7zM25 28c6 0 8-3 8-7-5 0-8 3-8 7z', Y)],
  police: ['#1b3a8a', p('M24 5l16 6v12c0 10-7 17-16 20C15 40 8 33 8 23V11z', Y) + p('M24 13l3.300 6.800 7.400 1-5.400 5.200 1.300 7.400-6.600-3.500-6.600 3.500 1.300-7.400-5.400-5.200 7.400-1z', '#1b3a8a')],
  gun: ['#a61e1e', p('M6 14h34v3h2v6H26l-1 6h-7l-3 12H7l4-17-5-2z', K) + p('M6 14h34v3H6z', '#7d8896') + l('M20 24c0 3 4 3 4 0', '#a61e1e', 2)],
  danger: ['#212529', p('M24 7c-10 0-16 6-16 14 0 5 2 8 5 10v6h22v-6c3-2 5-5 5-10 0-8-6-14-16-14z') + c(17.500, 22, 4.200, K) + c(30.500, 22, 4.200, K) + p('M24 26l2.600 5h-5.200z', K) + r(18, 34, 2, 5, K) + r(23, 34, 2, 5, K) + r(28, 34, 2, 5, K)],
  dance: ['#c2247c', c(27, 9, 4.500, W) + l('M26 17l-3 12M25 18l-9 2-4-8M27 18l7 4 5-6M23 29l-7 6 2 8M23 29l9 4 6 6', W, 4.400)],
  love: ['#f06595', p('M24 41C8 30 6 22 7 16c2-8 13-9 17-1 4-8 15-7 17 1 1 6-1 14-17 25z', '#fff')],
  area: ['#0c8599', p('M5 12l12-5 14 5 12-5v29l-12 5-14-5-12 5z') + p('M17 7l14 5v29l-14-5z', '#d5e8c8') + p('M27 14a7 7 0 0 1 7 7c0 5-7 12-7 12s-7-7-7-12a7 7 0 0 1 7-7z', R) + c(27, 21, 2.600)],
  pill: ['#12b886', `<g transform="rotate(-40 24 24)">` + r(7, 16, 34, 16, W, 8) + p('M24 16h9a8 8 0 0 1 0 16h-9z', R) + `</g>`],
  phone: ['#1971c2', r(14, 5, 20, 38, K, 4) + r(16.500, 9, 15, 28, '#8fd0f2', 1) + p('M25 14l-6 10h4l-1 8 7-11h-5z', Y)],
  power: ['#fab005', r(8, 17, 32, 20, R, 3) + r(12, 13, 9, 5, K, 1) + p('M26 19l-7 9h5l-2 7 8-10h-5z', W) + r(10, 37, 5, 4, K) + r(33, 37, 5, 4, K)],
  book: ['#9c5a1c', p('M6 11c7-3 13-2 18 1v28c-5-3-11-4-18-1zM42 11c-7-3-13-2-18 1v28c5-3 11-4 18-1z') + l('M10 17c4-1 7-1 10 0M10 23c4-1 7-1 10 0M28 17c4-1 7-1 10 0M28 23c4-1 7-1 10 0', '#9c5a1c', 2)],
  wash: ['#4dabf7', r(9, 6, 30, 36, W, 4) + c(24, 27, 10, '#4a5560') + c(24, 27, 7, '#8fd0f2') + p('M17.500 28c4-3 8 3 13 0-1 9-12 9-13 0z', B) + c(14, 11, 1.800, R) + c(19, 11, 1.800, G)],
  brick: ['#e8590c', [[7, 32], [18.500, 32], [30, 32], [12.700, 23.500], [24.300, 23.500], [18.500, 15]].map(([x, y]) => r(x, y, 10.500, 7.500, '#ffd8a8', 1)).join('')],
  tv: ['#3b5bdb', r(6, 13, 36, 24, K, 3) + r(9, 16, 30, 18, '#8fd0f2', 1) + l('M17 6l7 7 7-7', W, 2.600) + r(16, 38, 16, 3)],
  tyre: ['#6c757d', c(24, 24, 17, K) + c(24, 24, 9.500, '#ced4da') + c(24, 24, 3, K) + l('M24 14.500v5M24 28.500v5M14.500 24h5M28.500 24h5', K, 2)],
  place: ['#7950f2', p('M24 6l5.300 11.400L42 19l-9.300 8.600L35.200 40 24 33.800 12.800 40l2.500-12.400L6 19l12.700-1.600z', Y)],
  pin: ['#ff3b30', p('M24 5a14 14 0 0 1 14 14c0 10-14 24-14 24S10 29 10 19A14 14 0 0 1 24 5z', '#fff') + c(24, 19, 5.500, '#ff3b30')],
};
export const iconSvg = (k, size = 48, round = false) => { const [bg, d] = ICONS[k] || ICONS.place; return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 48 48"><rect width="48" height="48" rx="${round ? 24 : 12}" fill="${bg}"/>${round ? `<g transform="translate(6 6) scale(.75)">${d}</g>` : `<g transform="translate(3 3) scale(.875)">${d}</g>`}</svg>`; };
const imgs = {};
// the round one as a picture for the map's canvas (null until it is ready; `done` is called once when it is)
export function iconImg(k, done) { let q = imgs[k]; if (!q) { q = imgs[k] = new Image(); q.onload = () => { q.ok = true; done && done(); }; q.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(iconSvg(k, 96, true)); } return q.ok ? q : null; }

// which picture a place gets (first line that fits) and the group it is in
const T = (f, i, g) => [f, i, g], sub = q => p => q.test(p.sub || ''), nm = q => p => q.test(p.name), any = q => p => q.test(p.name + ' ' + (p.sub || ''));
const RULES = [
  T(p => p.pin, 'pin', 'home'),
  T(nm(/^Your tent$/), 'tent', 'home'), T(p => (p.kind === 'home' || /^Your /.test(p.name)) && p.name !== 'Flat for sale', 'home', 'home'),
  T(p => p.kind === 'guns', 'gun', 'danger'), T(sub(/^Cult ·|hostages|keep away/), 'danger', 'danger'),
  T(p => p.kind === 'police' || /^Police /.test(p.name), 'police', 'police'), T(nm(/^💕/), 'love', 'love'),
  T(nm(/^Buka$/), 'buka', 'food'), T(nm(/IROKO/), 'dine', 'food'), T(p => p.kind === 'food', 'plate', 'food'),
  T(nm(/Room to let|(Zinc|Wooden) room/i), 'room', 'rent'), T(any(/gated estate/i), 'estate', 'estate'), T(any(/to let|for sale/i), 'room', 'rent'),
  T(sub(/^Church/), 'church', 'worship'), T(sub(/^Mosque/), 'mosque', 'worship'),
  T(nm(/farm/i), 'farm', 'farm'),
  T(nm(/fuel station|filling station/i), 'fuel', 'fuel'), T(nm(/NAIJA HOME/), 'sofa', 'shop'), T(any(/boutique|adunni|couture/i), 'clothes', 'shop'), T(p => p.kind === 'shop' || p.sub !== 'Neighbourhood' && /^Oja Market|City Quarter/.test(p.name), 'market', 'market'),
  T(p => p.kind === 'hotel', 'hotel', 'hotel'), T(p => p.kind === 'club', 'club', 'club'), T(p => p.kind === 'dance', 'dance', 'fun'),
  T(any(/mechanic/i), 'mechanic', 'mechanic'), T(sub(/^Fuel$/), 'fuel', 'fuel'), T(any(/chop shop/i), 'chop', 'cars'), T(any(/car park|impound/i), 'carpark', 'cars'), T(p => p.kind === 'cars', 'car', 'cars'),
  T(p => p.kind === 'sport', 'ball', 'sport'), T(nm(/raceway/i), 'race', 'fun'), T(nm(/golf/i), 'golf', 'fun'), T(nm(/pool/i), 'pool', 'fun'),
  T(any(/hospital|clinic|LUTH gate/i), 'hospital', 'hospital'), T(any(/school|university/i), 'school', 'school'),
  T(sub(/^Train/), 'train', 'travel'), T(nm(/toll/i), 'toll', 'travel'), T(nm(/airport/i), 'plane', 'travel'), T(nm(/motor park|agbero|park union/i), 'bus', 'travel'), T(nm(/bridge|flyover/i), 'bridge', 'travel'), T(nm(/expressway|carriageway/i), 'road', 'travel'),
  T(nm(/^(POS|ATM)$/), 'pos', 'bank'), T(any(/\bbank\b/i), 'bank', 'bank'), T(any(/barb|kings court/i), 'barber', 'salon'), T(any(/salon|hair|glow luxe/i), 'hair', 'salon'),
  T(any(/toilet/i), 'toilet', 'toilet'), T(any(/bath/i), 'bath', 'toilet'), T(sub(/^Neighbourhood$/), 'area', 'area'), T(() => true, 'place', 'more')];
// the shop fronts on the streets go by what their board says
const FRONT = [[/BARB/, 'barber'], [/PHONE|ACCESS/, 'phone'], [/PHARM/, 'pill'], [/POS|BUREAU/, 'pos'], [/GENERATOR/, 'power'], [/VULCAN/, 'tyre'], [/PRINT|BOOK/, 'book'], [/HAIR|BEAUTY/, 'hair'], [/LAUNDRY/, 'wash'], [/AMALA|JOLLOF|SUYA|KITCHEN|BUKA|PEPPER/, 'plate'], [/TEXTILE|FASHION|FABRIC/, 'clothes'], [/ELECTRON/, 'tv'], [/BUILDING/, 'brick'], [/SPARE/, 'tyre'], [/MARKET|MART|PROVISION/, 'shop']];
export function placeType(p) { if (p.hk) return [p.ic || 'home', 'home']; let t = p._pt; if (t && p._pn === p.name + p.sub) return t; if (p.door) { const f = FRONT.find(q => q[0].test(p.sub || '')); t = [f ? f[1] : 'shop', 'front']; } else { const q = RULES.find(q => q[0](p)); t = [q[1], q[2]]; } p._pt = t; p._pn = p.name + p.sub; return t; }
// the groups in the grid: key, picture, words
export const GROUPS = [['home', 'home', 'My home'], ['food', 'buka', 'Food'], ['market', 'market', 'Market'], ['shop', 'clothes', 'Clothes and home'], ['toilet', 'toilet', 'Toilet'], ['hotel', 'hotel', 'Hotel'], ['club', 'club', 'Club'], ['bank', 'bank', 'Bank and POS'], ['salon', 'barber', 'Salon'], ['mechanic', 'mechanic', 'Mechanic'], ['fuel', 'fuel', 'Fuel'], ['cars', 'car', 'Cars'],
  ['travel', 'bus', 'Bus, train, airport'], ['sport', 'ball', 'Football'], ['fun', 'race', 'Fun'], ['hospital', 'hospital', 'Hospital'], ['school', 'school', 'School'], ['worship', 'church', 'Church, mosque'], ['farm', 'farm', 'Farm'], ['rent', 'room', 'Rooms to rent'], ['estate', 'estate', 'Estates'], ['police', 'police', 'Police'], ['love', 'love', 'Love'], ['danger', 'danger', 'Danger'], ['area', 'area', 'Areas'], ['more', 'place', 'More'], ['front', 'shop', 'Street shops']];
