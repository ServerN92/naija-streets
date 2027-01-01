/* ================= WHAT YOU SEE WHEN YOU PAY =================
   Every list where money changes hands shows the real thing: a photo taken inside the game (assets/shop/<key>.webp, the
   clothes of each person in assets/shop/fit/<person>_<outfit>.webp). A row says which photo it wants with art:'eko_r3', or the
   page's title and the row's name find it here. A row that is a choice and not a thing to buy gets a small picture (ICONS).
   Row: { art, shape: 'wide' | 'tall', has: ['King bed', ...], own: 'Your room', plan: 1 } · a top picture: { hero: [art, art], tags: [...] } */
const V = 1;   // change it when a photo changes, so nobody keeps the old one
export const shopUrl = k => !k ? '' : /[/:]/.test(k) ? k : `assets/shop/${k}.webp?v=${V}`;
export const fitArt = (who, id) => `assets/shop/fit/${who}_${id}.webp?v=${V}`;

const W = '#fff8e8', K = '#1b2028', Y = '#ffc91f', G = '#2fa85a', R = '#e8412f', B = '#2f7de1';
const p = (d, f = W) => `<path d="${d}" fill="${f}"/>`, l = (d, s = W, w = 3.4) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, c = (x, y, q, f = W) => `<circle cx="${x}" cy="${y}" r="${q}" fill="${f}"/>`, r = (x, y, w, h, f = W, q = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${f}"/>`;
let ICONS = {}, iconSvg = () => '';
export function initArt(I, svg) { ICONS = I; iconSvg = svg; Object.assign(ICONS, NEW); }   // (the small pictures of src/placeicons.js, plus these)
const NEW = {
  back: ['#3a4048', l('M29 13 17 24l12 11', W, 4)],
  yes: ['#2b7a4b', l('M12 25l8 8 17-18', W, 4.6)],
  no: ['#8b3a34', l('M15 15l18 18M33 15 15 33', W, 4.4)],
  info: ['#31618f', c(24, 14, 2.8) + r(21.4, 20, 5.2, 16, W, 2.4)],
  key: ['#a9742a', c(17, 20, 7.5) + c(17, 20, 3, '#a9742a') + l('M22 25l13 12M30 32l4-4', W, 4)],
  door: ['#7a5130', r(13, 8, 22, 32, W, 2) + r(16, 11, 16, 29, '#a3703f') + c(28.6, 26, 1.8, Y)],
  walk: ['#2f6f8f', c(26, 11, 3.8) + l('M25 18l-3 9 6 5 2 8M22 27l-4 6-5 2M25 18l6 5 5 0M24 18l-7 3-2 6', W, 3.6)],
  note: ['#7a3fa0', c(16, 33, 5) + c(33, 30, 5) + l('M21 33V13l17-3v20', W, 3.4)],
  cash: ['#2f7d4f', r(7, 14, 34, 20, W, 3) + c(24, 24, 5.4, G) + c(12.5, 24, 1.8, G) + c(35.5, 24, 1.8, G)],
  shield: ['#37566f', p('M24 7l14 5v11c0 9-6 15-14 18-8-3-14-9-14-18V12z') + l('M17 24l5 5 9-10', '#37566f', 3.6)],
  people: ['#8a4f2c', c(17, 17, 5.6) + c(32, 18, 4.8, '#f2d2a6') + p('M6 38c0-8 5-12 11-12s11 4 11 12z') + p('M29 38c0-5-1-8-3-10 2-2 4-2.6 6-2.6 6 0 10 4 10 12.6z', '#f2d2a6')],
  bag: ['#8f5d2b', r(11, 18, 26, 22, W, 4) + l('M18 18v-4a6 6 0 0 1 12 0v4', W, 3.2) + r(18, 26, 12, 4, '#8f5d2b', 2)],
  work: ['#3f5f7f', r(8, 17, 32, 21, W, 3) + l('M18 17v-4h12v4', W, 3.2) + r(8, 25, 32, 3, '#3f5f7f') + r(21, 23.5, 6, 7, Y, 1.5)],
  star: ['#a67c1b', p('M24 7l5 11 12 1.4-9 8 2.6 12L24 33.4 13.4 39.4 16 27.4l-9-8L19 18z')],
  move: ['#5b6e3c', r(6, 17, 22, 16, W, 2) + p('M28 22h8l6 6v5H28z', Y) + c(15, 35, 4, K) + c(34, 35, 4, K)],
  repair: ['#b3541e', p('M35 9a9 9 0 0 0-11 11L9 35l5 5 15-15A9 9 0 0 0 40 14l-6 5-5-5z')],
  patch: ['#6b6157', r(9, 18, 30, 12, W, 6) + r(18, 18, 12, 12, '#e0c9a4') + c(22, 22, 1.2, K) + c(26, 22, 1.2, K) + c(22, 26, 1.2, K) + c(26, 26, 1.2, K)],
  engine: ['#4a5563', p('M14 17h6v-4h9v4h5l4 5h3v11h-3l-3 3H17l-5-5v-4H8v6H5V21h3v5h3z') + c(24, 26, 4, '#4a5563')],
  spray: ['#a33f6f', r(17, 19, 14, 21, W, 3) + r(20, 13, 8, 6, '#f2b8cf', 1) + c(34, 11, 1.8) + c(39, 8, 1.8) + c(39, 14, 1.8) + r(17, 26, 14, 6, '#a33f6f')],
  smoke: ['#5a4a72', l('M16 38c-5-7 6-10 1-17s3-9 2-13M30 38c-5-7 6-10 1-17s3-9 2-13', W, 3.6)],
  bikini: ['#1f8a8a', p('M9 12c2 8 8 10 14 7l1-3 1 3c6 3 12 1 14-7-3 1-5 4-9 4-3 0-5-2-6-2s-3 2-6 2c-4 0-6-3-9-4z') + p('M12 29h24c-2 6-8 10-12 10s-10-4-12-10z')],
  tanktop: ['#2f6f8f', p('M15 8c0 6-2 9-4 11v19h26V19c-2-2-4-5-4-11h-4c0 5-2 7-5 7s-5-2-5-7z')],
  shorts: ['#b3661e', p('M10 13h28l2 24H27l-3-12-3 12H8z') + r(10, 13, 28, 4, '#f2d2a6')],
  tshirt: ['#3f6fa0', p('M17 9 6 15l4 9 5-2v17h18V22l5 2 4-9-11-6c-1 4-3 5-7 5s-6-1-7-5z')],
  drop: ['#2f7de1', p('M24 7c7 9 11 14 11 20a11 11 0 0 1-22 0c0-6 4-11 11-20z')],
  bin: ['#7b4a3a', r(13, 16, 22, 24, W, 3) + r(10, 11, 28, 4, W, 2) + l('M20 22v12M28 22v12', '#7b4a3a', 2.6)],
  paw: ['#a5682f', c(14, 20, 3.8) + c(21, 14, 3.8) + c(29, 14, 3.8) + c(36, 20, 3.8) + p('M24 21c6 0 11 6 11 11s-5 6-11 6-11-1-11-6 5-11 11-11z')],
  flag: ['#2b7a4b', l('M13 8v33', W, 3.4) + p('M15 9h22l-5 7 5 7H15z', Y)],
  broom: ['#4f7f8f', l('M33 7 23 24', W, 3.6) + p('M15 24l14 8-6 10-16-6z', Y)],
};

// a row with no photo: which small picture (the first that fits its name)
const ROW = [
  [/^(‹|back\b|not now|no,|later\b|nothing|stay\b|keep)/i, 'back'], [/level up|how (to|do|farming)|read|rules|note$/i, 'info'],
  [/shower|bath|wash|water/i, 'wash'], [/toilet/i, 'toilet'], [/repair/i, 'repair'], [/patch/i, 'patch'], [/engine/i, 'engine'], [/spray it|another colour/i, 'spray'],
  [/bikini|two-piece/i, 'bikini'], [/shorts/i, 'shorts'], [/leggings|singlet/i, 'tanktop'], [/t-shirt|normal clothes|clothes/i, 'tshirt'], [/^colour/i, 'spray'],
  [/go inside|enter|look inside|go in|view/i, 'door'], [/move in|live here|home|move house/i, 'home'], [/garage|valet|bring my car|car$/i, 'car'], [/pool|swim/i, 'pool'], [/gate/i, 'shield'],
  [/your (share|pay|money)|collect|salary|cash|₦|withdraw|sell|share/i, 'cash'], [/boys|friend|guest|worker|cleaner/i, 'people'], [/leave|goodnight|bye|run|escape/i, 'walk'], [/join|test/i, 'star'],
  [/song|band|dj\b/i, 'note'], [/match|final/i, 'ball'], [/race|sprint|lap/i, 'race'], [/work|shift|job|career|staff/i, 'work'], [/teacher|class|course|exam|school|certificate|degree/i, 'book'],
  [/police|arrest|officer|bribe|settle|roger|fine/i, 'police'], [/case|call/i, 'phone'], [/sleep|bed|rest/i, 'room'], [/clean|sweep/i, 'broom'], [/rent|house|flat|room/i, 'key'], [/store|bag|box|load/i, 'bag'], [/smoke|flavour/i, 'smoke'],
  [/feed|food|eat|cook/i, 'plate'], [/call to you|follow|lie down/i, 'paw'], [/dress/i, 'clothes'], [/name/i, 'info'], [/give away/i, 'love'], [/yes|ok\b/i, 'yes'],
];
const PAGE = [[/POLICE|SEARCH|BRIBE|PAPERS|STOPPED|GUNS|EFCC|OFFICER|SETTLE/, 'police'], [/SCHOOL|CLASS|TEACHER|REGISTRAR|GRADUATE|PRINCIPAL/, 'book'], [/HOTEL|RECEPTION/, 'hotel'], [/FARM|COW|COOP|CROP|WAREHOUSE/, 'farm'], [/GATE|OGA|RESIDENCE|ESTATE/, 'mansion'], [/PARK|TRAIN/, 'bus'], [/RESTAURANT|FOOD|KITCHEN/, 'dine'], [/DJ|BAND/, 'note'], [/CLEAN/, 'broom'], [/SHISHA/, 'smoke'], [/CAPO|CHAIRMAN|CHANCE|KIDNAP/, 'danger']];
export function rowIcon(title, x) { const k = x.ic || (ROW.find(q => q[0].test(x.name)) || PAGE.find(q => q[0].test(title)) || [])[1]; return iconSvg(k && ICONS[k] ? k : 'pin', 52); }

// the photo of a thing that is sold, by the page and the row's name
const ART = [
  [/CONCIERGE/, /golf/i, 'golf'], [/CONCIERGE/, /spa/i, 'eko_r8'], [/CONCIERGE/, /helicopter/i, 'heli'], [/CONCIERGE/, /valet/i, 'car_v_sclass'],
  [/WASH BAY/, /./, 'glow_wash'], [/NAIL BAR/, /./, 'glow_nails'], [/PEDICURE/, /./, 'glow_pedi'], [/MAKE-UP/, /./, 'glow_makeup'],
  [/KINGS COURT · SHOE/, /./, 'king_shine'], [/KINGS COURT$/, /./, 'king_wash'], [/KINGS COURT · BAR/, /chops/i, 'food:puffpuff'], [/KINGS COURT · BAR/, /malt/i, 'food:malt'], [/KINGS COURT · BAR/, /chapman/i, 'food:chapman'], [/KINGS COURT · BAR/, /whisky/i, 'food:vintage'],
  [/IROKO.*BAND/, /./, 'iroko_stage'], [/IROKO/, /jollof/i, 'food:jolchick'], [/IROKO/, /okra/i, 'food:pounded'], [/IROKO/, /asun/i, 'food:asun'], [/IROKO/, /ofada/i, 'food:ofada'], [/IROKO/, /pepper soup/i, 'food:peppersoup'], [/IROKO/, /chapman/i, 'food:chapman'], [/IROKO/, /palm wine/i, 'food:palmwine'], [/IROKO/, /red wine/i, 'food:redwine'], [/IROKO/, /zobo/i, 'food:zobo'], [/IROKO.*MENU/, /suya|steak|beef|meat/i, 'food:suya'], [/IROKO.*MENU/, /fish/i, 'food:ricefish'], [/IROKO.*MENU/, /./, 'food:jolplate'],
  [/./, /^(wash and condition|wash & )/i, 'bls_wash'], [/./, /^(manicure|pedicure|fix nails)$/i, 'bls_nails'],
  [/VIP TABLE/, /./, 'vip'], [/BOTTLE SERVICE/, /champagne/i, 'food:champagne'], [/BOTTLE SERVICE/, /cognac/i, 'food:vintage'], [/BOTTLE SERVICE/, /six/i, 'vip'],
  [/SPRAY/, /^Spray ₦100,000$/, 'cash1'], [/SPRAY/, /^Spray ₦1,000,000$/, 'cash2'], [/SPRAY/, /^Spray ₦10,000,000$/, 'cash3'], [/SPRAY/, /^Spray ₦/, 'cash4'],
  [/./, /^AK-47/i, 'ak'], [/./, /^katana/i, 'katana'], [/./, /baton/i, 'baton'], [/./, /^bullets/i, 'bullets'], [/./, /^bulletproof/i, 'vest'], [/./, /^Chairman's card/, 'card'], [/./, /^grenade/i, 'gren'], [/./, /^(petrol bomb|molotov)/i, 'molo'],
  [/MECHANIC/, /^Okada$/, 'okada'], [/MECHANIC/, /^Keke$/, 'keke'], [/IMPOUND/, /keke/i, 'keke'], [/IMPOUND/, /okada/i, 'okada'],
  [/LUXURY BATH/, /^silver toilet/i, 'bath_w1'], [/LUXURY BATH/, /^gold toilet/i, 'bath_w2'], [/LUXURY BATH/, /^silver basin/i, 'bath_b1'], [/LUXURY BATH/, /^gold basin/i, 'bath_b2'], [/LUXURY BATH/, /^silver shower/i, 'bath_s1'], [/LUXURY BATH/, /^gold shower/i, 'bath_s2'], [/LUXURY BATH/, /^silver bathtub/i, 'bath_t1'], [/LUXURY BATH/, /^gold bathtub/i, 'bath_t2'], [/LUXURY BATH/, /^silver marble/i, 'bath_m1'], [/LUXURY BATH/, /^gold marble/i, 'bath_m2'],
  [/./, /Buy (a|another) cow/, 'cow'], [/./, /Buy (a|another) hen/, 'hen'],
  [/./, /buy this buka/i, 'biz_buka'], [/./, /buy this salon/i, 'biz_barber'], [/./, /buy this POS/i, 'biz_pos'],
];
// pages that sell one place or one service: the place itself on top
const TOP = [[/ESTATE OFFICE/, 'estate'], [/RACEWAY/, 'race'], [/IMPOUND/, 'impound'], [/REGISTRAR|THE PRINCIPAL|HEAD TEACHER|GRADUATE WORK/, 'p_school'], [/^EFCC$/, 'p_efcc'], [/CHARGE ROOM|NIGERIA POLICE · /, 'p_police'], [/DJ BOOTH/, 'dj'], [/^SHISHA$/, 'pipe'], [/^(ROADSIDE )?MECHANIC/, 'mech']];
export const topArt = title => (TOP.find(q => q[0].test(title)) || [])[1] || '';
export function rowArt(title, x) {
  if (x.art) return x.art; if (x.css) { const m = /url\(["']?([^)"']+)["']?\) center\/cover/.exec(x.css); return m ? m[1] : ''; }
  const q = ART.find(a => a[0].test(title) && a[1].test(x.name)); return q ? q[2] : '';
}
// what the button says and what the tag says: many rows carry both in one word ("Buy · ₦5,000")
export function splitBtn(b) { const s = String(b || ''), m = /₦[\d,.]+(?:\s?(?:k|m|bn|million|billion|trillion))?/i.exec(s); return m ? { tag: m[0], word: s.replace(m[0], '').replace(/[·▸:]/g, '').trim() } : { tag: '', word: s }; }
