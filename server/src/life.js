// A player's life in the game: where they sleep (a tent under the bridge, a rented room, their own flat), how much rent
// is left, the clothes they own, the estate houses they bought. The game sends the whole record when it changes; the server checks its shape and keeps it.
const HOMES = new Set(['tent', 'room', 'flat']);
const OUTFIT = /^[a-z_]{2,12}$/;
const DAY_MS = 864e5;
const ESTATES = /^[A-D]$/;                       // the four gated estates
const HOUSE = /^[A-D](0[1-9]|1\d|2[0-7])$/;       // a house in one: A01..D27

const LETID = k => typeof k === 'string' && /^[a-z]{2,6}:-?\d{1,5}:-?\d{1,5}$/.test(k);   // a TO LET house: kind and where it stands

export function lifeOk(d, now = Date.now()) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
  const num = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo);
  const own = Array.isArray(d.own) ? [...new Set(d.own.filter(k => typeof k === 'string' && OUTFIT.test(k)))].slice(0, 40) : [];
  if (!own.includes('rags')) own.unshift('rags');
  const est = Array.isArray(d.est) ? [...new Set(d.est.filter(k => typeof k === 'string' && HOUSE.test(k)))].slice(0, 108) : [];
  const estAll = Array.isArray(d.estAll) ? [...new Set(d.estAll.filter(k => typeof k === 'string' && ESTATES.test(k)))] : [];
  const estHome = typeof d.estHome === 'string' && (est.includes(d.estHome) || (HOUSE.test(d.estHome) && estAll.includes(d.estHome[0]))) ? d.estHome : '';
  return {
    v: num(d.v, 1, 99) | 0,
    ...(Array.isArray(d.cars) ? { cars: d.cars.filter(c => Array.isArray(c) && typeof c[0] === 'string' && /^[a-z0-9_]{2,16}$/.test(c[0])).slice(-40).map(c => [c[0], typeof c[1] === 'string' && /^#[0-9a-f]{6}$/i.test(c[1]) ? c[1] : '#ffffff', String(c[2] || '').replace(/[<>&\\]/g, '').slice(0, 60)]) } : {}),   // your cars: type, colour, name
    home: HOMES.has(d.home) ? d.home : 'tent',
    let: LETID(d.let) ? d.let : '',                       // the TO LET house you live in, and the ones you bought
    letOwn: Array.isArray(d.letOwn) ? [...new Set(d.letOwn.filter(LETID))].slice(0, 40) : [],
    rent: Math.round(num(d.rent, 0, 60 * 24 * 3600)),     // seconds of play the paid rent still covers
    rented: num(d.rented, 0, 1e6) | 0,                    // rent paid so far (how many times)
    flat: d.flat === true, fh: d.fh ? 1 : 0,             // fh: you live in your family's house (homes.js)
    ...petsOk(d),                                         // your dogs and cats, and their food and shampoo
    own, ...jewelsOk(d), ...nailsOk(d), ...shoesOk(d), ...looksOk(d), ...gownsOk(d),                                   // the royal collection: colours owned of each gown and umbrella (bits), the one she has on
    ease: Math.round(num(d.ease, 0, 1) * 1000) / 1000,
    eat: Math.round(num(d.eat, 0, 1) * 1000) / 1000,       // the care bars: hunger and tiredness (0 fine .. 1 full)
    sleep: Math.round(num(d.sleep, 0, 1) * 1000) / 1000,
    dirt: Math.round(num(d.dirt, 0, 1) * 1000) / 1000,     // the bath bar: how dirty you are (full: you smell)
    ntc: Math.round(num(d.ntc, 0, 2 * 2 * 3600)),         // the landlord's notice still running (seconds of play)
    job: typeof d.job === 'string' && /^[a-z_]{2,16}$/.test(d.job) ? d.job : '',   // the hustle you picked
    job2: typeof d.job2 === 'string' && /^[a-z_]{2,16}$/.test(d.job2) && d.job2 !== d.job ? d.job2 : '',   // the second one (two at most: twojobs.js)
    tk2: num(d.tk2, 0, 20) | 0,
    tk: num(d.tk, 0, 20) | 0, tkn: num(d.tkn, 0, 1e5) | 0,                       // how far along its tasks
    hk: num(d.hk, 0, 40) | 0,                              // pure water sachets in your bag
    ...(d.sp ? { sp: num(d.sp, 0, 19) | 0, sb: num(d.sb, 0, 9) | 0, sl: LETID(d.sl) ? d.sl : '' } : {}),   // where you started (starts.js), your bed in a camp, the house of it: free until you rent or buy
    est,                                                  // houses bought in the estates
    estAll,                                               // whole estates bought
    estHome,                                              // the estate house you live in ('' = none)
    pool: poolOk(d.pool),                                 // the swimming pool style built at each estate house
    hc: hcOk(d.hc, now),                                  // when each floor of your houses was last cleaned (seconds)
    ...homeOk(d, now),                                    // your furniture: placed per house, kept in your store, boxes on the way
    ...panOk(d), plates: platesOk(d.plates),                                          // the foodstuff in your kitchen
    ...hairOk(d),                                         // your hair from the salon (per person you play) and the wigs you own
    t: Math.round(num(d.t, 0, now + DAY_MS)),
    // street cred (the rank): points, the day being counted (yyyymmdd), active seconds counted that day, what each deed paid that day, the streak
    cr: Math.floor(num(d.cr, 0, 1e7)), cd: num(d.cd, 0, 99991231) | 0, ca: Math.round(num(d.ca, 0, 86400)),
    cx: cxOk(d.cx), cs: num(d.cs, 0, 3650) | 0, cl: num(d.cl, 0, 99991231) | 0,
    pos: posOk(d.pos, now),                               // where you were when you left (you carry on there if you come back soon)
    jp: jpOk(d.jp),                                       // points in each hustle: your rank in the job
    kf: num(d.kf, 0, 9),                                  // how well the police know your face (it fades day by day)
    kfd: num(d.kfd, 0, 99991231) | 0, ogd: num(d.ogd, 0, 99991231) | 0, seen: d.seen ? 1 : 0,
    ffd: num(d.ffd, 0, 1e8) | 0, tips: num(d.tips, 0, 99) | 0,
    dy: num(d.dy, 0, 1e8) | 0, dd: num(d.dd, 0, 1e8) | 0, miss: num(d.miss, 0, 9) | 0, pen: num(d.pen, 0, 1e8) | 0,   // work days skipped in a row, the day of the pay cut   // the day of today's work target, the day it was done   // the day you last took free food (church/mosque), Mama's tips sent
    rel: relOk(d.rel, now), relNo: relNoOk(d.relNo), relHype: num(d.relHype, 0, 1e8) | 0,
    yh: yhOk(d.yh),
    ...(/^[okx]$/.test(d.sv) ? { sv: d.sv } : {}), vd: num(d.vd, 0, 99) | 0,   // the vehicle you started with (o okada, k keke, x burnt) and its damage
    aso: num(d.aso, 0, 60) | 0, asoS: num(d.asoS, 0, 1e8) | 0, asoW: num(d.asoW, 0, 1e8) | 0,   // aso-ebi pieces in hand, sold this week, the week (Owambe)   // the yahoo story on the phone (the money side lives in yahoo.js): the heat, legit money, the desk   // your babe (or guy) in the game: who, how much love, a money request; who you broke up with today
  };
}
function yhOk(y) { if (!y || typeof y !== 'object') return null; const num = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo); return { st: ['learn', 'free', 'dropped', 'caught'].includes(y.st) ? y.st : '', days: (Array.isArray(y.days) ? y.days : []).map(v => v | 0).filter(v => v > 0).slice(0, 8), t0: num(y.t0, 0, 2e13), grad: num(y.grad, 0, 2e13), last: num(y.last, 0, 2e13), n: num(y.n, 0, 9999) | 0, dirty: num(y.dirty, 0, 1e12), jail: num(y.jail, 0, 2e13), caught: num(y.caught, 0, 2e13), heat: num(y.heat, 0, 100), legit: num(y.legit, 0, 1e12), desk: y.desk ? 1 : 0, hd: num(y.hd, 0, 1e8) | 0 }; }
const FUR = /^[a-z0-9_]{2,24}$/, HOUSEID = k => k === 'flat' || k === 'resto' || HOUSE.test(k) || /^let:[a-z]{2,6}:-?\d{1,5}:-?\d{1,5}$/.test(k);   // (let: a house you rent or bought from the TO LET ones)
const FOOD = new Set(['rice', 'beans', 'garri', 'yam', 'plantain', 'pepper', 'oil', 'fish', 'egg', 'noodles']);
// plates of cooked food waiting in your kitchen
const DISH = ['jollof', 'beans', 'eba', 'ofada', 'yam', 'noodles'];
function platesOk(p) { const o = {}; if (p && typeof p === 'object' && !Array.isArray(p)) for (const k of DISH) if (Object.hasOwn(p, k) && typeof p[k] === 'number' && p[k] >= 1) o[k] = Math.min(9, Math.floor(p[k])); return o; }
function panOk(d) {
  if (!d.pan || typeof d.pan !== 'object' || Array.isArray(d.pan)) return {};   // a life from before kitchens: the game gives the starting food
  const pan = {}; for (const [k, v] of Object.entries(d.pan).slice(0, 20)) if (FOOD.has(k) && typeof v === 'number' && v >= 1) pan[k] = Math.min(20, Math.floor(v));
  return { pan };
}
// pets (the same kinds as src/pets.js): [kind, name, hunger, dirt, follows you, house, floor, x, z, clothes], five at most; petb: meals and baths left
export const PETS = new Set(['bingo', 'ginger', 'tabby', 'midnight', 'siamese', 'lhasa', 'persian', 'golden', 'shepherd', 'rottweiler', 'goat', 'chicken', 'parrot', 'monkey']);
// their clothes (the same as src/petwear.js): how many colours, and where it is worn; petw: the ids you own; a pet's 10th place: 'ankara0,crown1', one thing for each place
export const PET_WEAR = { danfo: [3, 'body'], jersey: [4, 'body'], ankara: [4, 'body'], hero: [4, 'body'], dress: [4, 'body'], suit: [4, 'body'], agbada: [4, 'body'], royal: [4, 'body'], bow: [4, 'head'], cap: [4, 'head'], fila: [4, 'head'], sunhat: [3, 'head'], gele: [4, 'head'], crown: [3, 'head'], shades: [4, 'eyes'], hearts: [3, 'eyes'], bowtie: [4, 'neck'], coral: [3, 'neck'], pearls: [3, 'neck'], chain: [2, 'neck'] };
const wearHas = k => typeof k === 'string' && Object.prototype.hasOwnProperty.call(PET_WEAR, k);
export function petWear(s, own) { const on = {}; for (const q of (typeof s === 'string' ? s : '').slice(0, 80).split(',').slice(0, 8)) { const m = /^([a-z]{2,8})(\d)$/.exec(q); if (m && wearHas(m[1]) && own.includes(m[1]) && +m[2] < PET_WEAR[m[1]][0] && !on[PET_WEAR[m[1]][1]]) on[PET_WEAR[m[1]][1]] = m[0]; } return ['body', 'head', 'eyes', 'neck'].map(k => on[k]).filter(Boolean).join(','); }
export const petName = s => (typeof s === 'string' ? s.slice(0, 60) : '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N} .'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14).trim();
export function petsOk(d) {
  const n1 = v => Math.round(Math.min(1, Math.max(0, +v || 0)) * 1000) / 1000, xz = v => Math.round(Math.min(99, Math.max(-99, +v || 0)) * 100) / 100, I = (v, m) => (Number.isFinite(v) ? Math.min(m, Math.max(0, Math.floor(v))) : 0);
  const petw = [...new Set((Array.isArray(d.petw) ? d.petw : []).filter(wearHas))];
  const pets = (Array.isArray(d.pets) ? d.pets : []).filter(p => Array.isArray(p) && PETS.has(p[0])).slice(0, 5).map(p => [p[0], petName(p[1]) || 'Pet', n1(p[2]), n1(p[3]), p[4] ? 1 : 0, typeof p[5] === 'string' && /^(flat|let:[a-z]{2,6}:-?\d{1,5}:-?\d{1,5}|est:[A-Z]\d{2})$/.test(p[5]) ? p[5] : '', I(p[6], 3), xz(p[7]), xz(p[8]), petWear(p[9], petw)]);
  const b = Array.isArray(d.petb) ? d.petb : []; return { pets, petb: [I(b[0], 99), I(b[1], 99)], petw };
}
// the men's outfits of the royal collection (the same ids as src/gowns.js); every other id is a gown
export const MEN_WEAR = new Set('mlounge mchampion mgiant mstreet magbada masooke msenator mchief mbenin mkente memir mdelta mmaharaja msheikh mcoronation mguard madmiral mascot mhighland mtuxedo mgroom mboss msavile mopera mdiamond mgalaxy mdragon mfire mwinter'.split(' '));
// the watches and jewellery (the same ids as src/jewels.js): piece.kind.who (m men, f women, b both)
export const JEWELS = new Map('classic.watch.b diver.watch.m racer.watch.m pearlw.watch.f president.watch.m moon.watch.b octagon.watch.m tank.watch.f serpent.watch.f engine.watch.m iced.watch.b cuban.neck.m rope.neck.m cross.neck.m eagle.neck.m icecuban.neck.m crownp.neck.m heart.neck.f pearls.neck.f beads.neck.b sapphire.neck.f cascade.neck.f collar.neck.f studs.ear.b hoops.ear.f pearle.ear.f icehoops.ear.f blued.ear.f chandelier.ear.f band.ring.b signet.ring.m eternity.ring.f solitaire.ring.f champ.ring.m royal.ring.f bangles.wrist.f coralw.wrist.b cubanw.wrist.m tennis.wrist.b cuff.wrist.f'.split(' ').map(s => { const [id, kind, who] = s.split('.'); return [id, { kind, who }]; }));
// what is worn, 'iced0-cuban2': known pieces, one of each kind, that this person may wear
export function jewelsWorn(s, may = () => true) { const r = [], K = new Set(); for (const p of (typeof s === 'string' && s.length < 90 ? s : '').split('-').slice(0, 5)) { const q = /^([a-z]{3,12})([0-2])$/.exec(p), J = q && JEWELS.get(q[1]); if (J && !K.has(J.kind) && may(q[1], +q[2], J)) { K.add(J.kind); r.push(p); } } return r.join('-'); }
function jewelsOk(d) { const jw = {}; if (d.jw && typeof d.jw === 'object' && !Array.isArray(d.jw)) for (const k of JEWELS.keys()) { const v = d.jw[k]; if (Number.isInteger(v) && (v & 7)) jw[k] = v & 7; } return { jw, jon: jewelsWorn(d.jon, (id, m) => (jw[id] || 0) >> m & 1) }; }
// nails: the shapes and the designs owned (bits; the short shape and the ten plain colours are free), and what is on them: 'shape.colour'
export const NAIL = /^([0-4])\.(\d|1[0-5])$/;
function nailsOk(d) { const I = v => (Number.isInteger(v) ? v : 0), ns = I(d.ns) & 31, nf = I(d.nf) & 65535, q = NAIL.exec(typeof d.non === 'string' ? d.non : ''); return { ns, nf, non: q && (ns | 1) >> +q[1] & 1 && (nf | 1023) >> +q[2] & 1 ? q[0] : '' }; }
// shoes (the same ids as src/shoes.js): id.who (m, f, b both).how many colours; owned: one bit for each colour; worn: id and colour, 'stiletto2'
export const SHOES = new Map('ballet.f.4 block.f.4 strappy.f.4 bootie.f.4 stiletto.f.5 platform.f.4 palm.m.4 slides.b.4 runner.b.5 hightop.b.4 loafer.m.4 oxford.m.4 chelsea.m.3'.split(' ').map(s => { const [id, who, n] = s.split('.'); return [id, { who, n: +n }]; }));
export const shoeWorn = (s, g) => { const q = /^([a-z]{3,10})(\d)$/.exec(typeof s === 'string' ? s : ''), x = q && SHOES.get(q[1]); return x && +q[2] < x.n && (!g || x.who === 'b' || x.who === g) ? q[0] : ''; };
function shoesOk(d) { const sh = {}, o = d.sh && typeof d.sh === 'object' && !Array.isArray(d.sh) ? d.sh : {}; for (const [k, x] of SHOES) { const v = Number.isInteger(o[k]) ? o[k] & ((1 << x.n) - 1) : 0; if (v) sh[k] = v; } const w = shoeWorn(d.son); return { sh, son: w && (sh[w.slice(0, -1)] || 0) >> +w.slice(-1) & 1 ? w : '' }; }
// eyebrow styles and glasses (the same ids as src/looks.js): id.who (f brows, m glasses).how many colours; owned: bits; worn: a brow (bon) and glasses (eon)
export const LOOKS = new Map('feather.f.5 slim.f.5 round.f.5 straight.f.5 arch.f.5 bold.f.5 ombre.f.5 fluffy.f.5 slit.f.5 scholar.m.3 office.m.3 street.m.4 captain.m.4 highlife.m.3 racer.m.4 oga.m.3 bustdown.m.3'.split(' ').map(s => { const [id, who, n] = s.split('.'); return [id, { who, n: +n }]; }));
export const lookWorn = (s, g) => { const q = /^([a-z]{3,10})(\d)$/.exec(typeof s === 'string' ? s : ''), x = q && LOOKS.get(q[1]); return x && +q[2] < x.n && x.who === g ? q[0] : ''; };
function looksOk(d) { const fx = {}, o = d.fx && typeof d.fx === 'object' && !Array.isArray(d.fx) ? d.fx : {}; for (const [k, x] of LOOKS) { const v = Number.isInteger(o[k]) ? o[k] & ((1 << x.n) - 1) : 0; if (v) fx[k] = v; } const on = (s, g) => { const w = lookWorn(s, g); return w && (fx[w.slice(0, -1)] || 0) >> +w.slice(-1) & 1 ? w : ''; }; return { fx, bon: on(d.bon, 'f'), eon: on(d.eon, 'm') }; }
function gownsOk(d) {
  const M = o => { const r = {}; if (o && typeof o === 'object' && !Array.isArray(o)) for (const [k, v] of Object.entries(o).slice(0, 60)) if (/^[a-z]{3,12}$/.test(k) && Number.isInteger(v) && (v & 63)) r[k] = v & 63; return r; };
  const gw = M(d.gw), q = /^([a-z]{3,12})\.([0-5])\.[0-59]$/.exec(typeof d.gon === 'string' ? d.gon : '');
  return { gw, gu: M(d.gu), ...(d.gf && typeof d.gf === 'object' ? { gf: M(d.gf) } : {}), gon: q && (gw[q[1]] || 0) >> +q[2] & 1 ? q[0] : '' };
}
function hairOk(d) {
  const ID = /^[a-z0-9_]{2,24}$/, PID = /^p_[a-z]{2,12}$/, hair = {};
  if (d.hair && typeof d.hair === 'object' && !Array.isArray(d.hair)) for (const [k, v] of Object.entries(d.hair).slice(0, 40)) if (PID.test(k) && typeof v === 'string' && ID.test(v)) hair[k] = v;
  const wigs = Array.isArray(d.wigs) ? [...new Set(d.wigs.filter(x => typeof x === 'string' && ID.test(x)))].slice(0, 40) : [];
  return { hair, wigs };
}
const FLOORKEY = /^(flat|face|est:[A-Z]\d{2}(:f[1-3])?|let:[a-z]{2,6}:-?\d{1,5}:-?\d{1,5})$/;
function hcOk(o, now) { const r = {}; if (o && typeof o === 'object' && !Array.isArray(o)) for (const [k, v] of Object.entries(o).slice(0, 160)) if (FLOORKEY.test(k) && Number.isInteger(v) && v > 0 && v <= now / 1000 + 90) r[k] = v; return r; }
function poolOk(o) { const r = {}; if (o && typeof o === 'object' && !Array.isArray(o)) for (const [k, v] of Object.entries(o).slice(0, 108)) if (HOUSE.test(k) && Number.isInteger(v) && v >= 0 && v <= 4) r[k] = v; return r; }
// what may be written on a wall: a design (@crown) or up to 40 clean letters. '' when it may not (the game has the same rule: src/resto.js)
const WALL_BAD = ['fuck', 'nigger', 'nigga', 'cunt', 'ashawo', 'olosho', 'pussy', 'whore', 'bitch', 'faggot', 'rapist', 'oloshi'], WALL_WHOLE = ['shit', 'dick', 'rape', 'sex', 'cock', 'penis', 'slut', 'hitler', 'nazi', 'isis', 'porn'], WALL_ART = /^@(crown|star|heart|flag|palm|plate|sun|flower)$/;
export function wallText(s) {
  if (typeof s !== 'string' || s.length > 200) return ''; if (WALL_ART.test(s)) return s;
  const t = s.replace(/[^\p{L}\p{N} .,!?&'"₦%+:;()\/#*-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 40), sub = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's', '!': 'i', '|': 'i' };
  for (const q of [s, t]) {
    const l = q.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[0134578@$!|]/g, x => sub[x]);
  // (pieces of a word spelled out with spaces or dots are put together first; "Nigeria", "rabbit chops" and "who remembers" stay fine)
  const T = []; let last = 0; for (const x of l.split(/[^a-z]+/)) { if (!x) continue; if (T.length && (x.length === 1 || last === 1 || (x.length < 3 && last < 3))) T[T.length - 1] += x; else T.push(x); last = x.length; }
  const hit = x => WALL_BAD.some(b => x.includes(b) || x.replace(/(.)\1{2,}/g, '$1$1').includes(b) || (!/(.)\1/.test(b) && x.replace(/(.)\1+/g, '$1').includes(b))) || WALL_WHOLE.some(b => x === b || x === b + 's' || x.replace(/(.)\1+/g, '$1') === b);
    if (T.some(hit) || l.split(/[^a-z]+/).some(hit)) return '';
    if (/https?:|www\.|\.(com|net|org|ng|io|xyz|me)\b/i.test(q)) return '';
  }
  return t;
}
function homeOk(d, now) {
  const fin = v => typeof v === 'number' && Number.isFinite(v), c = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const deco = {}, store = {};
  if (d.deco && typeof d.deco === 'object' && !Array.isArray(d.deco)) for (const [k, L] of Object.entries(d.deco).slice(0, 120)) {
    if (!HOUSEID(k) || !Array.isArray(L)) continue;
    deco[k] = L.filter(r => Array.isArray(r) && typeof r[0] === 'string' && FUR.test(r[0]) && fin(r[2]) && fin(r[3]) && fin(r[4])).slice(0, 150)
      .map(r => [r[0], c(r[1] | 0, 0, 3), Math.round(c(r[2], -60, 60) * 100) / 100, Math.round(c(r[3], -60, 60) * 100) / 100, Math.round(c(r[4], -7, 7) * 1000) / 1000]);
  }
  if (d.store && typeof d.store === 'object' && !Array.isArray(d.store)) for (const [k, L] of Object.entries(d.store).slice(0, 120)) {
    if (HOUSEID(k) && Array.isArray(L)) store[k] = L.filter(x => typeof x === 'string' && FUR.test(x)).slice(0, 200);
  }
  const boxes = Array.isArray(d.boxes) ? d.boxes.filter(b => Array.isArray(b) && typeof b[0] === 'string' && FUR.test(b[0]) && typeof b[1] === 'string' && HOUSEID(b[1]) && fin(b[2]) && (b[3] === 'door' || b[3] === 'in'))
    .slice(0, 60).map(b => [b[0], b[1], Math.round(c(b[2], 0, now + DAY_MS)), b[3]]) : [];
  let n = 0; for (const k of Object.keys(deco)) { deco[k] = deco[k].slice(0, Math.max(0, 300 - n)); n += deco[k].length; if (!deco[k].length) delete deco[k]; }   // 300 pieces in all your houses
  const paint = {};   // wall colours: house -> "<floor>:<room>[:side]" -> rrggbb + finish
  if (d.paint && typeof d.paint === 'object' && !Array.isArray(d.paint)) for (const [k, P] of Object.entries(d.paint).slice(0, 60)) {
    if (!HOUSEID(k) || !P || typeof P !== 'object' || Array.isArray(P)) continue;
    const Q = Object.entries(P).filter(([a, v]) => /^[0-3]:[a-z0-9_]{1,12}(:[NSWE])?$/.test(a) && typeof v === 'string' && /^[0-9a-f]{6}[0-5]$/.test(v)).slice(0, 160);
    if (Q.length) paint[k] = Object.fromEntries(Q);
  }
  const tok = Array.isArray(d.tok) ? d.tok.filter(q => Array.isArray(q) && typeof q[0] === 'string' && FUR.test(q[0]) && fin(q[1]) && fin(q[2])).slice(0, 20)
    .map(q => [q[0], Math.round(c(q[1], 0, 2e8)), Math.round(c(q[2], 0, now + DAY_MS))]) : [];   // second-hand pieces you are selling: id, price, when it sells
  const tokb = Array.isArray(d.tokb) ? d.tokb.filter(q => typeof q === 'string' && /^\d{1,8}:[a-z0-9_]{2,24}$/.test(q)).slice(0, 12) : [];   // offers you already bought in this round
  const words = {};   // writing on the walls: house -> [floor, x, y, z, side, text, colour, letters, size, light]; the text is read again here, whatever the game let through
  if (d.words && typeof d.words === 'object' && !Array.isArray(d.words)) for (const [k, W] of Object.entries(d.words).slice(0, 60)) {
    if (!HOUSEID(k) || !Array.isArray(W)) continue;
    const Q = W.slice(0, 40).filter(w => Array.isArray(w) && fin(w[1]) && fin(w[2]) && fin(w[3]) && /^[NSWE]$/.test(w[4]) && typeof w[5] === 'string' && /^[0-9a-f]{6}$/.test(w[6]) && wallText(w[5])).slice(0, 24)
      .map(w => [c(w[0] | 0, 0, 3), ...[w[1], w[2], w[3]].map((v, i) => Math.round(c(v, i === 1 ? 0 : -60, i === 1 ? 4 : 60) * 1000) / 1000), w[4], wallText(w[5]), w[6], c(w[7] | 0, 0, 3), c(w[8] | 0, 0, 3), w[9] ? 1 : 0]);
    if (Q.length) words[k] = Q;
  }
  const bath = {};   // silver (1) and gold (2) bathroom pieces: house -> toilet, basin, shower, tub, marble
  if (d.bath && typeof d.bath === 'object' && !Array.isArray(d.bath)) for (const [k, v] of Object.entries(d.bath).slice(0, 60)) {
    if (!HOUSEID(k) || !v || typeof v !== 'object') continue; const q = {}; for (const p of ['w', 'b', 's', 't', 'm']) if (v[p] === 1 || v[p] === 2) q[p] = v[p];
    if (Object.keys(q).length) bath[k] = q;
  }
  return { deco, store, boxes, paint, tok, tokb, words, bath, resto: d.resto === 1 || d.resto === true ? 1 : 0 };
}
function relOk(r, now) {
  if (!r || typeof r !== 'object' || Array.isArray(r) || typeof r.id !== 'string' || !/^[a-z]{2,12}$/.test(r.id)) return null;
  const c = (v, lo, hi) => Math.min(hi, Math.max(lo, +v || 0));
  const ask = r.ask && typeof r.ask === 'object' && Number.isFinite(+r.ask.n) ? { n: Math.round(c(r.ask.n, 0, 500000)), until: Math.round(c(r.ask.until, 0, now + 36e5)) } : null;
  return { id: r.id, love: Math.round(c(r.love, 0, 100) * 10) / 10, since: c(r.since, 0, 1e8) | 0, dates: c(r.dates, 0, 1e5) | 0, last: Math.round(c(r.last, 0, now + 6e4)), ask };
}
function relNoOk(o) { const out = {}; if (o && typeof o === 'object' && !Array.isArray(o)) for (const [k, v] of Object.entries(o).slice(0, 12)) if (/^[a-z]{2,12}$/.test(k) && Number.isFinite(+v)) out[k] = (+v) | 0; return out; }
// the house you were inside when you left, and whose (the game checks again that you may go in)
function inOk(q) {
  if (!q || typeof q !== 'object' || typeof q.k !== 'string' || !/^(flat|face|resto|yacht(:f1)?|let:[a-z]{2,6}:-?\d{1,5}:-?\d{1,5}|est:[A-Z]\d{2}(:f[0-3])?)$/.test(q.k) || !Number.isFinite(q.x) || !Number.isFinite(q.z)) return null;
  const c = (v, m) => Math.round(Math.min(m, Math.max(-m, +v || 0)) * 100) / 100;
  return { k: q.k, n: typeof q.n === 'string' && /^[\w .'-]{1,32}$/.test(q.n) ? q.n : '', x: c(q.x, 99), z: c(q.z, 99), r: c(q.r, 7) };
}
function posOk(p, now) {
  if (!p || typeof p !== 'object' || Array.isArray(p) || !Number.isFinite(p.x) || !Number.isFinite(p.z)) return null;
  const c = (v, lo, hi) => Math.min(hi, Math.max(lo, +v || 0));
  return { x: Math.round(c(p.x, -9000, 9000) * 10) / 10, z: Math.round(c(p.z, -9000, 9000) * 10) / 10, r: Math.round(c(p.r, -7, 7) * 100) / 100, t: Math.round(c(p.t, 0, now + 60000)), st: c(p.st, 0, 5) | 0, car: c(p.car, 0, 60) | 0, hp: c(p.hp || 100, 1, 100) | 0, in: inOk(p.in) };
}
function jpOk(j) {
  const o = {}; if (!j || typeof j !== 'object' || Array.isArray(j)) return o;
  for (const [k, v] of Object.entries(j).slice(0, 12)) if (/^[a-z_]{2,16}$/.test(k) && typeof v === 'number' && Number.isFinite(v)) o[k] = Math.min(1e6, Math.max(0, Math.round(v * 10) / 10));
  return o;
}
// your rank in your hustle (the game has the same list: src/game.js JOB_PTS); the police have their own ranks (law.js)
export const JOB_PTS = [0, 15, 60, 160, 400];
export const jobRankOf = (jp, job) => { const p = (jp && +jp[job]) || 0; let i = 0; while (i < JOB_PTS.length - 1 && p >= JOB_PTS[i + 1]) i++; return i; };
export const jobBadge = d => d && d.job && d.job !== 'police' ? `${d.job}:${jobRankOf(d.jp, d.job)}` : '';
function cxOk(x) {
  const o = {}; if (!x || typeof x !== 'object' || Array.isArray(x)) return o;
  for (const [k, v] of Object.entries(x).slice(0, 24)) if (/^[a-z]{2,10}$/.test(k) && typeof v === 'number' && Number.isFinite(v)) o[k] = Math.min(1e5, Math.max(0, v));
  return o;
}
// street cred cannot jump: at most what an hour of very busy play earns per hour since the last save (plus a little), never more than
// the client claims; a guest bringing a life to a new account keeps at most the Hustler rank's worth
// the rank thresholds (street cred) — the game has the same list (src/game.js RANKS)
export const RANK_CR = [0, 120, 600, 2000, 5000, 11000, 22000, 40000, 70000, 120000];
export const rankOf = cr => { let i = 0; while (i < RANK_CR.length - 1 && (+cr || 0) >= RANK_CR[i + 1]) i++; return i; };
export const CRED_RATE = 1500 / 3600, CRED_SLACK = 400, CRED_GUEST = 1999;
export function credCap(d, prev, now) {
  if (!d) return d;
  if (!prev) { d.cr = Math.min(d.cr, CRED_GUEST); d.st = now; return d; }
  const was = Math.floor(+prev.cr || 0), dt = Math.max(0, Math.min(12 * 3600, (now - (+prev.st || now)) / 1000));
  d.cr = Math.max(was, Math.min(d.cr, was + CRED_SLACK + dt * CRED_RATE)); d.st = now; return d;
}
