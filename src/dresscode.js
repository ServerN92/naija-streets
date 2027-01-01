/* ================= THE DRESS CODE OF THE BANKS, THE CENTRAL BANK AND THE SCHOOLS =================
   Every outfit has a smartness of 0 to 100. The higher the post, the smarter you must look. Loud and party clothes are fine
   clothes, but not for a bank. Security stops you at the door, says why, and lets you change on the spot into something you own
   or buy work clothes there (no street cred needed for work clothes). Nothing here is downloaded. */
// how smart: [points, why not] . why: r rough, c casual, l loud, p party or ceremony
const O = {
  // men
  suit: [95], agbada: [80], senator: [80], kaftan: [65], polo: [50], nativeset: [45, 'l'], ankara: [35, 'l'], baggy: [25, 'c'], hoodie: [25, 'c'], tee_jeans: [25, 'c'], jersey: [20, 'l'], singlet: [10, 'c'], vest_jeans: [10, 'c'],
  // women
  office: [95], boubou: [80], lace: [80], kanuri: [80], gown: [65], iro_buba: [65], jumpsuit: [50], twopiece: [45, 'l'], jeans: [25, 'c'], joggers: [20, 'c'], fitness: [10, 'c'], corset: [15, 'l'], bodycon: [15, 'l'], offsh: [15, 'l'], club: [10, 'l'], shorts: [10, 'c'], night: [0, 'c'],
  // everybody
  bouncer: [80], store: [50], storesuit: [80],
  nurse: [65], doctor: [90],
  tailor: [60], chef: [55], decorator: [60], developer: [60], business: [90], lawyer: [90],
  football: [20, 'c'],
  hotel: [50], hoteldesk: [80], rags: [0, 'r'], towel: [0, 'c'], police: [95], efcc: [95],
  guard: [65],
};
// the Royal Collection: the ones cut for business; every other piece is for parties and palaces
const ROYAL = { msavile: 100, mboss: 100, msenator: 95, magbada: 95, garden: 100 };
export const NEED = { visit: 50, cbnVisit: 65, junior: 65, senior: 80, top: 95 };
// what the guard keeps on the rack by the door
export const RACK = { m: ['polo', 'kaftan', 'senator', 'suit'], f: ['jumpsuit', 'gown', 'lace', 'office'] };
export const scoreOf = id => (O[id] || [30, 'p'])[0];
export const royalScore = id => ROYAL[id] || 30;
export const starsOf = n => '★'.repeat(n >= 95 ? 5 : n >= 80 ? 4 : n >= 65 ? 3 : n >= 50 ? 2 : 1).padEnd(5, '☆');
const whyOf = (id, royal) => (royal ? (ROYAL[id] ? '' : 'p') : (O[id] || [30, 'p'])[1] || '');
// the post in a bank (0 to 14) or the position in the Central Bank (0 to 7)
export const needBank = p => (p == null ? NEED.visit : p >= 14 ? NEED.top : p >= 6 ? NEED.senior : NEED.junior);
export const needCbn = r => (r == null ? NEED.cbnVisit : r >= 4 ? NEED.top : NEED.senior);
// a teacher, by the class (0 Nursery to 13 University): new clothes are needed on the way up
export const needTeach = c => (c >= 10 ? NEED.top : c >= 4 ? NEED.senior : NEED.junior);
export function guardSays(id, royal, need, f, place = 'bank') {
  const who = f ? 'Madam' : 'Oga', w = whyOf(id, royal);
  if (w === 'r') return `${who}, torn clothes no fit enter here. Go and change.`;
  if (w === 'l') return `${who}, that ${f ? 'dress' : 'shirt'} too loud for ${place}! Go and change into something calm.`;
  if (w === 'p') return `${who}, this one na party cloth. It fine well well, but not for ${place}. Go and change.`;
  if (w === 'c') return `${who}, this na ${place}, not street. Go and dress well.`;
  return need >= NEED.top ? `${who}, somebody in your position must look sharp pass this. Go and change.` : `${who}, you try, but your ${place === 'school' ? 'class' : 'post'} need better cloth. Go and change.`;
}
// {name, note, rows}: what the phone shows about the dress code (outs: this person's outfits, own: id -> bool)
export function codeRows(outs, own, need) {
  return outs.filter(o => scoreOf(o.id) >= NEED.visit && !/^(police|efcc)$/.test(o.id)).sort((a, b) => scoreOf(b.id) - scoreOf(a.id))
    .map(o => ({ name: `${scoreOf(o.id) >= need ? '✅' : '🚫'} ${o.name}`, sub: `${starsOf(scoreOf(o.id))} · ${scoreOf(o.id)} of 100${own(o.id) ? ' · yours' : ''}` }));
}
export const LEVELS = [['Visiting a bank', NEED.visit], ['Visiting the Central Bank', NEED.cbnVisit], ['Office Assistant to Head Teller', NEED.junior], ['Customer Service Officer to Assistant Manager', NEED.senior], ['Clerk to Manager, Central Bank', NEED.senior], ['Branch Manager', NEED.top], ['Assistant Director to Governor', NEED.top]];
