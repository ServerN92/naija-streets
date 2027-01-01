/* ================= CHURCH AND MOSQUE, INSIDE =================
   Every church and mosque on the map can be entered. All churches share one hall and all mosques share one hall, so real players meet.
   - Church: Sunday service 8 to 11, a short devotion every other morning, Bible study on Wednesday evening. Sit in a pew and you follow
     the service: stand and clap, bow your head, listen, lift your hands.
   - Mosque: the five daily prayers, Jumu'ah on Friday. Wash first, take a place in a row, and pray behind the imam.
   Everything runs from the shared game clock, counted in real minutes (game hours are not equally long: a night hour takes under a
   minute, see clock.js), so everybody in the hall moves together without the server. A game day begins at 06:00, so Fajr closes it.
   Nobody is asked for a religion: any player may enter any of the two. Built here with the kit of the houses to let (lets.js). Metres. */
const PI = Math.PI, R90 = PI / 2, DAY_M = 120;   // real minutes in a game day
let minOf = h => ((h + 18) % 24) * 5; export const useClock = f => { minOf = f; };   // game hour -> real minutes into the game day

// ---------------------------------------------------------------- the times
export const PRAYERS = [['Fajr', 5.2], ['Dhuhr', 13.1], ['Asr', 16.2], ['Maghrib', 19.05], ['Isha', 20.4]];
const RAK = [['st', 7], ['bw', 3], ['st', 1.6], ['kn', .7], ['sj', 3.4], ['jl', 2], ['sj', 3.4]];
const SALAT = [...RAK, ['kn', .7], ...RAK, ['jl', 7], ['du', 5]], SALAT_T = SALAT.reduce((a, q) => a + q[1], 0);
const SERVICE = [['praise', 70], ['pray', 30], ['word', 60], ['give', 30], ['bless', 20]], SERVICE_T = 210;
const at = (list, t) => { for (const [k, d] of list) { if (t < d) return [k, t]; t -= d; } return [list[list.length - 1][0], 0]; };

// today's meetings. d: day of the game week, 0 = Monday, 4 = Friday, 6 = Sunday
export function meetings(kind, d) {
  if (kind === 'mosque') return PRAYERS.map(([n, h]) => { const fri = d === 4 && n === 'Dhuhr', pre = fri ? 1.9 : .4, s = minOf(h); return { n: fri ? 'Jumu\'ah prayer' : n + ' prayer', h, s, pre, e: s + pre + (h > 8 && h < 18 ? 4 : 3) * SALAT_T / 60, big: fri }; });
  const M = (n, h, end, big) => ({ n, h, s: minOf(h), e: minOf(end), big }); if (d === 6) return [M('Sunday service', 8, 11, true)];
  const L = [M('Morning devotion', 6.5, 8)]; if (d === 2) L.push(M('Bible study', 18, 20)); return L;
}
export const nowOn = (kind, d, h) => { const c = minOf(h); return meetings(kind, d).find(m => c >= m.s && c < m.e) || null; };
export function nextOne(kind, d, h) { const c = minOf(h); for (let i = 0; i < 8; i++) for (const m of meetings(kind, (d + i) % 7).sort((a, b) => a.s - b.s)) { const wait = i * DAY_M + m.s - c; if (wait > .001) return { ...m, day: (d + i) % 7, wait, min: Math.max(1, Math.round(wait)) }; } return null; }

// ---------------------------------------------------------------- the poses: where each bone points (+Z forward, +Y up, +X the body's left)
const U = (f, s = 0) => [s, 1, f], both = (a, f, h) => ({ LeftArm: a, LeftForeArm: f, LeftHand: h, RightArm: [-a[0], a[1], a[2]], RightForeArm: [-f[0], f[1], f[2]], RightHand: [-h[0], h[1], h[2]] });
const back = (a, b = a, c = b, n = c, h = n) => ({ Spine: a, Spine1: b, Spine2: c, Neck: n, Head: h });
const LEGS = { LeftUpLeg: [.07, -1, 0], RightUpLeg: [-.07, -1, 0], LeftLeg: [.02, -1, -.03], RightLeg: [-.02, -1, -.03] };
const HEELS = { LeftUpLeg: [.2, -.22, 1], RightUpLeg: [-.2, -.22, 1], LeftLeg: [-.06, -.04, -1], RightLeg: [.06, -.04, -1], LeftFoot: [0, -.25, -1], RightFoot: [0, -.25, -1] };
const still = (d, e = {}) => [{ t: 0, d }, { t: 1.8, d: { ...d, ...e } }];
const FOLD = { LeftArm: [.32, -.9, .22], LeftForeArm: [-.9, .02, .5], LeftHand: [-1, 0, .22], RightArm: [-.32, -.9, .24], RightForeArm: [.88, .12, .56], RightHand: [1, .02, .2] };
const KNEEL = { LeftUpLeg: [.1, -1, .06], RightUpLeg: [-.1, -1, .06], LeftLeg: [0, -.05, -1], RightLeg: [0, -.05, -1], LeftFoot: [0, -.8, -.5], RightFoot: [0, -.8, -.5] };
export const POSE = {
  st: still({ ...LEGS, ...FOLD, ...back(U(.02), U(.02), U(.03), U(.2), U(.3)) }, back(U(.02), U(.03), U(.05), U(.2), U(.32))),
  bw: still({ ...LEGS, LeftLeg: [.02, -1, -.02], RightLeg: [-.02, -1, -.02], Hips: [0, .8, .75], ...back([0, .38, 1], [0, .1, 1], [0, .03, 1], [0, .02, 1], [0, .12, 1]), ...both([.1, -.92, .3], [.04, -1, .02], [.02, -.9, .4]) }),
  kn: still({ ...KNEEL, ...back(U(.05), U(.05), U(.05), U(.15), U(.2)), ...both([.16, -.95, .22], [.02, -.8, .6], [0, -.8, .5]) }),
  // (worked out on the body itself, so that forehead, hands, knees and toes all rest on the carpet)
  sj: still({ LeftUpLeg: [.13, -1, .1], RightUpLeg: [-.13, -1, .1], LeftLeg: [0, .02, -1], RightLeg: [0, .02, -1], LeftFoot: [0, -.4, -1], RightFoot: [0, -.4, -1], Hips: [0, -.25, 1], ...back([0, -.29, 1], [0, -.65, 1], [0, -1.16, 1], [0, -1.31, 1], [0, -.45, 1]), ...both([.86, -.59, .13], [-1.02, -.17, .53], [-.05, .03, 1]) }),
  jl: still({ ...HEELS, ...back(U(.06), U(.05), U(.05), U(.2), U(.28)), ...both([.16, -.93, .32], [-.03, -.4, 1], [0, -.3, 1]) }, back(U(.07), U(.07), U(.06), U(.2), U(.3))),
  du: still({ ...HEELS, ...back(U(.04), U(.03), U(.02), U(.2), U(.3)), ...both([.2, -.86, .42], [-.18, .5, .85], [-.1, .55, .8]) }),
  // church
  cl: [0, 1, 0].map((o, i) => ({ t: i * .29, d: { ...LEGS, LeftLeg: [.02, -1, -.05], RightLeg: [-.02, -1, -.05], ...back(U(.02, o ? .04 : -.03), U(.02, o ? .03 : -.02), U(.01), U(.03), U(o ? .06 : 0)), ...both([.3, -.72, .55], [o ? -.42 : -.12, .5, .85], [o ? -.3 : -.05, .8, .6]) } })),
  bh: still({ ...LEGS, ...back(U(.05), U(.06), U(.08), U(.5), U(.62)), ...both([.24, -.9, .32], [-.62, .16, .75], [-.5, .5, .7]) }),
  up: [0, 1, 0].map((o, i) => ({ t: i * 1.3, d: { ...LEGS, ...back(U(-.03, o * .05 - .02), U(-.04), U(-.05), U(-.1), U(-.16)), ...both([.72, .4, .35], [.2, 1, .22], [.05, 1, .12]) } })),
  talk: [0, 1, 2, 0].map((o, i) => ({ t: i * 1.05, d: { ...LEGS, ...back(U(.03, o * .02), U(.03), U(.03), U(.05), U(.04, o === 1 ? .05 : -.03)), LeftArm: [.3, -.88, .34], LeftForeArm: [-.1, .02, 1], LeftHand: [-.1, .05, 1], RightArm: [-.4, -.72, .5], RightForeArm: [o === 1 ? -.35 : .1, o === 2 ? .85 : .25, .8], RightHand: [0, o === 2 ? .9 : .3, .7] } })),
  // kneeling at the altar, the hands together
  kp: still({ ...KNEEL, ...back(U(.05), U(.07), U(.1), U(.5), U(.62)), ...both([.2, -.86, .46], [-.6, .5, .62], [-.3, .9, .3]) }, back(U(.05), U(.08), U(.12), U(.52), U(.66))),
  // washing before the prayer, on a low stool at the taps: the hands, the face, the arms, the feet
  wf: [0, 1, 0].map((o, i) => ({ t: i * .55, d: { LeftUpLeg: [.24, .12, 1], RightUpLeg: [-.24, .12, 1], LeftLeg: [0, -1, .1], RightLeg: [0, -1, .1], LeftFoot: [.05, -.45, 1], RightFoot: [-.05, -.45, 1], ...back(U(.42), U(.45), U(.4), U(.55), U(.6)), ...both([.2, -.6 - o * .08, .78], [-.47, .85, .1], [-.22, .9, -.25]) } })),
  wa: [0, 1, 0].map((o, i) => ({ t: i * .5, d: { LeftUpLeg: [.24, .12, 1], RightUpLeg: [-.24, .12, 1], LeftLeg: [0, -1, .1], RightLeg: [0, -1, .1], LeftFoot: [.05, -.45, 1], RightFoot: [-.05, -.45, 1], ...back(U(.42), U(.45), U(.4), U(.5), U(.5)), LeftArm: [.18, -.62, .76], LeftForeArm: [-.25, .12, 1], LeftHand: [-.25, .1, 1], RightArm: [-.02 + o * .12, -.72 + o * .14, .7], RightForeArm: [.86, .06, .5 - o * .28], RightHand: [.9, -.25, .2] } })),
  wt: [0, 1, 0].map((o, i) => ({ t: i * .6, d: { LeftUpLeg: [.24, .12, 1], RightUpLeg: [-.24, .12, 1], LeftLeg: [0, -1, .1], RightLeg: [0, -1, .1], LeftFoot: [.05, -.45, 1], RightFoot: [-.05, -.45, 1], ...back(U(.95), U(1.15), U(1.2), U(.9), U(.8)), LeftArm: [.16, -.96, .5], LeftForeArm: [-.02, -.9, .42 + o * .16], LeftHand: [0, -.7, .7], RightArm: [-.16, -.96, .5], RightForeArm: [.02, -.9, .58 - o * .16], RightHand: [0, -.7, .7] } })),
  wu: [0, 1, 0].map((o, i) => ({ t: i * .5, d: { LeftUpLeg: [.24, .12, 1], RightUpLeg: [-.24, .12, 1], LeftLeg: [0, -1, .1], RightLeg: [0, -1, .1], LeftFoot: [.05, -.45, 1], RightFoot: [-.05, -.45, 1], ...back(U(.42), U(.45), U(.4), U(.5), U(.5)), LeftArm: [.2, -.6, .78], LeftForeArm: [-.3, -.2, .95], LeftHand: [-.3, -.2, 1], RightArm: [-.2, -.56 - o * .06, .8], RightForeArm: [.42 + o * .1, -.08 - o * .22, .9], RightHand: [.3, -.2, 1] } })),
};
// what the others see: a short code for each pose
export const CODE = { st: 'q1', bw: 'q2', sj: 'q3', jl: 'q4', du: 'q5', kn: 'q6', cl: 'q7', bh: 'q8', up: 'q9', wu: 'q0', kp: 'qa' }, OF_CODE = Object.fromEntries(Object.entries(CODE).map(([a, b]) => [b, a]));
// how high each joint is above the ground when that part of the body touches it
const TOUCH = { LeftFoot: .075, RightFoot: .075, LeftToeBase: .025, RightToeBase: .025, LeftLeg: .06, RightLeg: .06, LeftHand: .035, RightHand: .035, LeftForeArm: .05, RightForeArm: .05, Head: .13, Hips: .13, Spine2: .1 };
export const standOn = pts => { let y = -9; for (const q of pts) if (TOUCH[q.n] !== undefined) y = Math.max(y, TOUCH[q.n] - q.y); return y; };

// ---------------------------------------------------------------- the places people take
export const CH = { X: 9, Zf: 11, Zb: -12, H: 6.4, rows: 7, z0: -4.6, dz: 1.5, seat: .46 }, MO = { X: 9, Zf: 10, Zb: -9, H: 5.4, hall: 6, scr: 3.5 };
export const SEATS = [], MEN = [], WOMEN = [], ALTAR = [-6.6, -5.4, -4.2, -3, -.62, .62, 3.2, 4.4, 5.6, 6.8].map(x => ({ x, z: -6.55 }));
for (let r = 0; r < CH.rows; r++) for (let j = 0; j < 5; j++) for (const s of [-1, 1]) SEATS.push({ x: s * (1.95 + j * 1.05), z: CH.z0 + r * CH.dz });
for (let r = 0; r < 6; r++) { for (let j = 0; j < 11; j++) MEN.push({ x: -2.5 + (j % 2 ? 1 : -1) * Math.ceil(j / 2) * .95, z: -6.1 + r * 1.62 }); for (let j = 0; j < 5; j++) WOMEN.push({ x: 4.45 + j * .92, z: -6.1 + r * 1.62 }); }

// ---------------------------------------------------------------- the two halls
export function createWorshipRooms(P, B) {
  const { THREE, Kit, S, FLOORS, frame, mat, tmat, tex, noise, assemble } = P, { glow, marble } = B;
  const gold = mat('#c9a045', { metalness: .8, roughness: .3 }), wood = mat('#6a3f22', { roughness: .5 }), dark = mat('#3f2415', { roughness: .5 }), white = mat('#f3efe6', { roughness: .8 }), chrome = mat('#c3c7cc', { metalness: .9, roughness: .2 }), black = mat('#17151a', { roughness: .5 }), leaf = mat('#2f6b34', { roughness: .8 });
  const plate = (id, w, h, draw) => new THREE.MeshStandardMaterial({ map: tex('ws' + id, w, h, draw), roughness: .8 });
  const plant = (k, h = 1.1) => { k.cyl(mat('#b9764a', { roughness: .8 }), .2, .15, .34, 0, 0, 0, 14); for (let i = 0; i < 12; i++) { const a = i * 2.4, g = new THREE.ConeGeometry(.055, h * (.6 + (i % 4) * .12), 5); g.translate(0, h * .38, 0); g.rotateX(.3 + (i % 3) * .2); g.rotateY(a); k.add(g, leaf, 0, .32, 0); } };
  const posy = (k, y = 0) => { k.cyl(white, .13, .09, .32, 0, y, 0, 14); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .05 + (i % 4) * .045; k.add(new THREE.IcosahedronGeometry(.062, 0), mat(['#e0486e', '#f6f2ea', '#f0b93a', '#8a4fc0'][i % 4]), Math.cos(a) * r, y + .4 + (i % 5) * .035, Math.sin(a) * r); } };
  const giving = (k, front) => { k.box(wood, .56, .82, .42, 0, 0, 0); k.box(dark, .62, .05, .48, 0, .82, 0); k.box(black, .26, .012, .04, 0, .87, 0); k.add(new THREE.PlaneGeometry(.46, .3), front, 0, .5, .216); k.box(gold, .58, .025, .44, 0, .74, 0); };

  function church() {
    const K = new Kit(), { X, Zf, Zb, H } = CH; K.h = H;
    const wall = tmat(tex('chwall', 256, 512, (g, w, h, r) => { g.fillStyle = '#efe5d0'; g.fillRect(0, 0, w, h); noise(g, w, h, r, 700, .05); const y = h * .82; g.fillStyle = '#7a4a2a'; g.fillRect(0, y, w, h - y); g.strokeStyle = 'rgba(40,20,10,.5)'; g.lineWidth = 4; for (let i = 0; i < 4; i++) g.strokeRect(i * 64 + 9, y + 14, 46, h - y - 26); g.fillStyle = '#c9a045'; g.fillRect(0, y - 5, w, 5); }), { roughness: .85 });
    const floor = tex('chfloor', 512, 512, (g, w, h, r) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const b = 186 + r() * 16; g.fillStyle = `rgb(${b | 0},${b * .92 | 0},${b * .8 | 0})`; g.fillRect(i * 128, j * 128, 127, 127); } noise(g, w, h, r, 1500, .07); });
    const red = tex('chred', 256, 256, (g, w, h, r) => { g.fillStyle = '#7d1c2b'; g.fillRect(0, 0, w, h); noise(g, w, h, r, 2600, .2); });
    K.floor(floor, -X, Zb, X, Zf, 2.4, 0, .45).floor(red, -1.05, -7.4, 1.05, Zf, 1, .012, .95).floor(red, -X, -7.5, X, -5.75, 1, .01, .95); for (const s of [-1, 1]) K.box(gold, .04, .014, 18.4, s * 1.07, 0, 1.8);
    K.wall(wall, -X, Zb, X, Zb).wall(wall, -X, Zb, -X, Zf).wall(wall, X, Zb, X, Zf).wall(wall, -X, Zf, X, Zf, [[X - 1.2, X + 1.2, 0, 2.7]]);
    // tall windows of coloured glass
    const glass = i => { const t = tex('chglass' + i, 128, 384, (g, w, h) => { const C = [['#1f4fa0', '#d9a52a', '#b02a3a', '#2f8a56'], ['#7a2f8a', '#e0b84a', '#2a7ab0', '#c2452a']][i % 2]; g.fillStyle = '#16120f'; g.fillRect(0, 0, w, h); for (let y = 0; y < 12; y++) for (let x = 0; x < 4; x++) { g.fillStyle = C[(x * 3 + y * 5 + i) % 4]; g.beginPath(); g.moveTo(x * 32 + 16, y * 32 + 2); g.lineTo(x * 32 + 30, y * 32 + 16); g.lineTo(x * 32 + 16, y * 32 + 30); g.lineTo(x * 32 + 2, y * 32 + 16); g.fill(); g.fillStyle = C[(x + y + i + 1) % 4]; g.globalAlpha = .75; for (const [a, b] of [[1, 1], [31, 1], [1, 31], [31, 31]]) { g.beginPath(); g.moveTo(x * 32 + a, y * 32 + b); g.lineTo(x * 32 + (a < 9 ? 14 : 18), y * 32 + b); g.lineTo(x * 32 + a, y * 32 + (b < 9 ? 14 : 18)); g.fill(); } g.globalAlpha = 1; } g.fillStyle = '#fff3d0'; g.fillRect(w / 2 - 7, 90, 14, 130); g.fillRect(w / 2 - 34, 124, 68, 14); }); return mat('#201c18', { emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .8, roughness: .3 }); };
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) K.at(s * (X - .1), -5.4 + i * 3.5, -s * R90, k => { const m = glass(i); k.add(new THREE.PlaneGeometry(1.2, 2.7), m, 0, 3, .02); k.add(new THREE.CircleGeometry(.6, 20, 0, PI), m, 0, 4.35, .02); for (const q of [-1, 1]) k.box(white, .1, 2.75, .14, q * .65, 1.62, .02); k.box(white, 1.5, .1, .22, 0, 1.56, .04); k.add(new THREE.TorusGeometry(.65, .055, 6, 20, PI), white, 0, 4.35, .04); });
    // roof beams with lamps
    for (const z of [-7, -2.8, 1.4, 5.6, 9.6]) { K.box(dark, X * 2, .26, .2, 0, H - .28, z); for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(.14, 1.7, .16); g.rotateZ(s * .8); K.add(g, dark, s * (X - .62), H - .85, z); K.cyl(black, .01, .01, .9, s * 3.9, H - 1.18, z, 5); K.cyl(gold, .3, .32, .05, s * 3.9, H - 1.24, z, 20); K.cyl(glow('#ffe0a8', 1.1), .27, .27, .03, s * 3.9, H - 1.27, z, 20); } }
    // the platform: steps, carpet, a gold edge, the pulpit, the cross
    K.box(tmat(red, { roughness: .95 }), X * 2 - .1, .5, 4.4, 0, 0, Zb + 2.25); K.box(gold, X * 2 - .1, .035, .04, 0, .47, Zb + 4.46); K.box(tmat(red, { roughness: .95 }), 3.4, .25, .4, 0, 0, Zb + 4.64);
    K.box(mat('#5b2f7a', { roughness: .8 }), 5.2, 5.4, .05, 0, .5, Zb + .12); for (let i = 0; i < 14; i++) K.box(mat(i % 2 ? '#512a6e' : '#6a3a8c', { roughness: .85 }), .36, 5.4, .07, -2.42 + i * .372, .5, Zb + .15); K.box(gold, 5.5, .16, .16, 0, 5.85, Zb + .2);
    K.box(glow('#ffdf9e', 1), .44, 3.1, .02, 0, 2.3, Zb + .2); K.box(glow('#ffdf9e', 1), 1.94, .44, .02, 0, 4.03, Zb + .2); K.box(wood, .3, 2.96, .1, 0, 2.37, Zb + .26); K.box(wood, 1.8, .3, .1, 0, 4.1, Zb + .26);
    K.at(0, Zb + 3.55, 0, k => { k.box(wood, .95, 1.02, .5, 0, .5, 0); k.box(dark, 1.1, .06, .62, 0, 1.52, 0); k.box(gold, .97, .03, .52, 0, 1.36, 0); k.box(gold, .05, .5, .02, 0, .78, .26); k.box(gold, .3, .05, .02, 0, 1.06, .26); const b = new THREE.BoxGeometry(.42, .05, .3); b.rotateX(.28); k.add(b, mat('#241812'), 0, 1.63, -.02); const p = new THREE.BoxGeometry(.38, .02, .27); p.rotateX(.28); k.add(p, white, 0, 1.665, -.02); k.cyl(chrome, .008, .008, .34, .32, 1.58, 0, 6); k.add(new THREE.SphereGeometry(.028, 10, 8), black, .32, 1.94, 0); });
    for (const s of [-1, 1]) K.at(s * 1.5, Zb + 3.95, 0, k => posy(k, .5)); K.at(-8.4, Zb + 4, 0, k => { k.box(white, .3, .5, .3, 0, 0, 0); }); for (const s of [-1, 1]) K.at(s * 8.4, 10.3, 0, k => plant(k, 1.3));
    // the choir stand on the left, the band on the right
    K.box(dark, 4.4, .3, .95, -5.6, .5, Zb + 1); K.box(gold, 4.4, .02, .03, -5.6, .79, Zb + 1.48);
    K.at(5.6, Zb + 1.6, 0, k => { const d = mat('#8a1f2c', { roughness: .3 }), skin = mat('#efe9dc'); k.add(new THREE.CylinderGeometry(.3, .3, .42, 22).rotateX(R90), d, 0, .82, .1); k.add(new THREE.CylinderGeometry(.285, .285, .43, 22).rotateX(R90), skin, 0, .82, .1); for (const [x, y, z, r, h] of [[-.28, 1.22, .05, .16, .2], [.28, 1.22, .05, .16, .2], [.62, .95, -.25, .2, .34], [-.55, 1.05, -.2, .17, .14]]) { k.cyl(d, r, r, h, x, y, z, 18); k.cyl(skin, r - .01, r - .01, .01, x, y + h, z, 18); } for (const [x, y] of [[-.85, 1.55], [.85, 1.6]]) { k.cyl(gold, .24, .24, .012, x, y, .05, 22); k.cyl(chrome, .01, .01, y - .5, x, .5, .05, 6); } k.cyl(black, .17, .17, .06, 0, 1, -.65, 16); k.cyl(chrome, .025, .025, .5, 0, .5, -.65, 8); });
    K.at(3.1, Zb + 2.1, -.35, k => { k.box(black, 1.15, .1, .34, 0, 1.38, 0); k.box(white, 1.05, .015, .15, 0, 1.48, .07); for (let i = 0; i < 14; i++) k.box(black, .03, .02, .09, -.48 + i * .074, 1.49, .04); for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(.04, 1.2, .04); g.rotateZ(s * .5); k.add(g, black, 0, .94, 0); } });
    for (const s of [-1, 1]) K.at(s * 8.3, Zb + 4.0, 0, k => { k.box(black, .62, 1.5, .55, 0, .5, 0); for (const y of [.85, 1.45]) k.add(new THREE.CylinderGeometry(.2, .2, .03, 20).rotateX(R90), mat('#2f2c33'), 0, y, .28); });
    // the cushions to kneel on, before the altar
    for (const s of ALTAR) { K.box(mat('#4f2a72', { roughness: .95 }), .74, .09, .56, s.x, 0, s.z + .12); K.box(gold, .76, .018, .58, s.x, 0, s.z + .12); }
    // the pews
    for (let r = 0; r < CH.rows; r++) for (const s of [-1, 1]) K.at(s * 4.05, CH.z0 + r * CH.dz, 0, k => { k.box(wood, 5.3, .06, .46, 0, .4, 0); k.box(mat('#7d1c2b', { roughness: .9 }), 5.1, .03, .4, 0, .455, -.02); const b = new THREE.BoxGeometry(5.3, .52, .05); b.rotateX(.13); k.add(b, wood, 0, .72, .26); k.box(dark, 5.34, .05, .09, 0, .96, .3); for (const x of [-2.62, 0, 2.62]) { k.box(dark, .07, .42, .44, x, 0, 0); if (x) k.box(dark, .08, .66, .5, x, 0, .03); } k.box(dark, 5.2, .03, .14, 0, .6, .37); for (let i = 0; i < 4; i++) k.box(mat(['#1f2a4a', '#5a1a22', '#241812'][i % 3]), .14, .19, .035, -2 + i * 1.3, .62, .36); });
    // the offering box before the platform, the notice board, the door
    K.at(1.75, -6.85, 0, k => giving(k, plate('off', 256, 160, (g, w, h) => { g.fillStyle = '#6b1f2e'; g.fillRect(0, 0, w, h); g.fillStyle = '#f3d98a'; g.font = '700 46px Oswald,Arial'; g.textAlign = 'center'; g.fillText('OFFERING', w / 2, 74); g.font = '500 26px Oswald,Arial'; g.fillText('GOD BLESS YOU', w / 2, 118); })));
    for (const s of [-1, 1]) { K.box(dark, 1.14, 2.6, .07, s * .59, 0, Zf - .04); K.box(gold, .035, .5, .07, s * .12, .95, Zf - .1); } K.box(white, 2.7, .16, .24, 0, 2.7, Zf - .06); for (const s of [-1, 1]) K.box(white, .14, 2.75, .24, s * 1.27, 0, Zf - .06);
    K.mark('board', -4.2, 1.75, Zf - .13, PI, { w: 2.2, h: 1.5 }).mark('board_at', -4.2, 1, Zf - .95, 0); K.box(dark, 2.4, 1.7, .05, -4.2, .9, Zf - .09);
    K.mark('screen_1', -5.6, 4.3, Zb + .2, 0).mark('screen_2', 5.6, 4.3, Zb + .2, 0); for (const s of [-1, 1]) K.box(black, 3.36, 1.96, .07, s * 5.6, 3.32, Zb + .12);
    K.mark('exit', 0, 1, Zf - .7, 0).mark('spawn', 0, 0, Zf - 1.7, PI).mark('give', 1.75, 1, -6.1, PI).mark('leader', 0, .5, Zb + 2.85, 0);
    for (let i = 0; i < 5; i++) K.mark('choir_' + (i + 1), -7.3 + i * .85, i % 2 ? .5 : .8, Zb + (i % 2 ? 1.95 : 1), .12); K.mark('drums', 5.6, .5, Zb + .85, 0).mark('keys', 3.25, .5, Zb + 1.55, -.35);
    for (const [n, x, y, z, p, c] of [['a', 0, 5, -8.6, 150, '#ffe3b0'], ['b', -4.4, 5, -2.4, 140, '#ffeacb'], ['c', 4.4, 5, -2.4, 140, '#ffeacb'], ['d', 0, 5, 4.4, 150, '#ffeacb'], ['e', 0, 4.6, 9.4, 90, '#ffeacb']]) K.mark('light_' + n, x, y, z, 0, { power: p, color: c, kind: 'AREA' });
    return assemble(K, [], 'int_church');
  }

  function mosque() {
    const K = new Kit(), { X, Zf, Zb, H, hall, scr } = MO; K.h = H;
    // a frieze of eight-pointed stars over a green dado
    const star = (g, x, y, r, a, b) => { g.fillStyle = a; for (const q of [0, PI / 4]) { g.save(); g.translate(x, y); g.rotate(q); g.fillRect(-r * .72, -r * .72, r * 1.44, r * 1.44); g.restore(); } g.fillStyle = b; g.beginPath(); g.arc(x, y, r * .42, 0, 7); g.fill(); };
    const wall = tmat(tex('mowall', 256, 512, (g, w, h, r) => { g.fillStyle = '#f2efe6'; g.fillRect(0, 0, w, h); noise(g, w, h, r, 600, .04); const y = h * .76; g.fillStyle = '#1d6b4a'; g.fillRect(0, y, w, h - y); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) star(g, i * 64 + 32, y + 32 + j * 60, 25, '#2f8a62', '#e6d7a2'); g.fillStyle = '#c9a045'; g.fillRect(0, y - 7, w, 7); g.fillStyle = '#1d6b4a'; g.fillRect(0, 46, w, 40); for (let i = 0; i < 8; i++) star(g, i * 32 + 16, 66, 12, '#e6d7a2', '#1d6b4a'); }), { roughness: .8 });
    // the carpet: one arch for each person, all toward the front
    const rug = tex('morug', 512, 512, (g, w, h, r) => { g.fillStyle = '#14523a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2; i++) { const x = i * 256; g.fillStyle = '#7d1f2c'; g.beginPath(); g.moveTo(x + 34, h - 26); g.lineTo(x + 34, 190); g.quadraticCurveTo(x + 40, 110, x + 128, 54); g.quadraticCurveTo(x + 216, 110, x + 222, 190); g.lineTo(x + 222, h - 26); g.fill(); g.strokeStyle = '#d9bd72'; g.lineWidth = 7; g.stroke(); star(g, x + 128, 172, 30, '#d9bd72', '#7d1f2c'); g.strokeStyle = 'rgba(217,189,114,.55)'; g.lineWidth = 3; g.strokeRect(x + 62, 250, 132, 200); } g.fillStyle = '#d9bd72'; g.fillRect(0, 0, w, 8); g.fillRect(0, h - 8, w, 8); noise(g, w, h, r, 3600, .17); });
    K.floor(rug, -X, Zb, X, hall, 1.9, .012, .97); { const t = FLOORS.tileG(); K.floor(t, -X, hall, X, Zf, 1.2, 0, .35); }
    K.wall(wall, -X, Zb, X, Zb).wall(wall, -X, Zb, -X, Zf).wall(wall, X, Zb, X, Zf).wall(wall, -X, Zf, X, Zf, [[X - 1.2, X + 1.2, 0, 2.7]]);
    // the mihrab: a niche of green marble under gold arches
    const mar = tmat(marble(), { roughness: .2 }), green = mat('#155c40', { roughness: .35 }); K.at(-2.5, Zb + .1, 0, k => { k.box(mar, 3.3, 4.1, .16, 0, 0, .02); k.box(gold, 3.4, .1, .22, 0, 4.1, .02); k.box(green, 1.7, 2.3, .06, 0, 0, .12); k.add(new THREE.CircleGeometry(.85, 28, 0, PI), green, 0, 2.3, .152); k.add(new THREE.TorusGeometry(.88, .06, 8, 28, PI), gold, 0, 2.3, .16); for (const s of [-1, 1]) { k.cyl(mar, .1, .1, 2.24, s * 1.04, 0, .24, 16); k.cyl(gold, .14, .14, .09, s * 1.04, 2.22, .24, 16); k.cyl(gold, .14, .15, .1, s * 1.04, 0, .24, 16); } k.add(new THREE.CircleGeometry(.6, 28, 0, PI), glow('#ffe2a6', .55), 0, 2.3, .16); });
    const sign = (id, txt, w, h, px) => tex('mo' + id, w, h, g => { g.fillStyle = '#0f4a33'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d9bd72'; g.lineWidth = 9; g.strokeRect(9, 9, w - 18, h - 18); g.fillStyle = '#f0dca0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.font = `${px}px "Traditional Arabic","Times New Roman",serif`; g.fillText(txt, w / 2, h * .53); });
    K.add(new THREE.PlaneGeometry(3, .62), tmat(sign('bis', 'بسم الله الرحمن الرحيم', 1024, 212, 118), { roughness: .5 }), -2.5, 3.72, Zb + .29); K.at(4.6, Zb + .12, 0, k => k.add(new THREE.PlaneGeometry(1.25, 1.25), tmat(sign('all', 'الله', 512, 512, 230), { roughness: .5 }), 0, 3.3, .02));
    // the minbar: the steps the imam speaks from on Friday
    K.at(.55, Zb + .95, 0, k => { for (let i = 0; i < 3; i++) k.box(wood, .9, .26 * (i + 1), .4, 0, 0, .55 - i * .4); for (const s of [-1, 1]) { k.box(dark, .06, 1.75, .06, s * .46, 0, .76); k.box(dark, .06, 2.7, .06, s * .46, 0, -.42); const g = new THREE.BoxGeometry(.05, .07, 1.35); g.rotateX(.62); k.add(g, gold, s * .46, 1.65, .16); } k.box(dark, 1, .1, .5, 0, 2.7, -.3); k.add(new THREE.ConeGeometry(.42, .5, 4).rotateY(PI / 4), green, 0, 3.05, -.3); });
    K.box(wood, .36, .32, .3, -3.55, 0, Zb + 1.25); K.box(white, .3, .05, .22, -3.55, .33, Zb + 1.25);
    // windows with a star lattice
    const lat = mat('#1c2a2a', { emissive: '#fff', emissiveMap: tex('molat', 256, 384, (g, w, h) => { g.fillStyle = '#d8ecf0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2b6a50'; g.lineWidth = 8; for (let y = 0; y < 6; y++) for (let x = 0; x < 4; x++) for (const q of [0, PI / 4]) { g.save(); g.translate(x * 64 + 32, y * 64 + 32); g.rotate(q); g.strokeRect(-22, -22, 44, 44); g.restore(); } }), emissiveIntensity: .7, roughness: .4 });
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) K.at(s * (X - .1), -6.6 + i * 3.5, -s * R90, k => { k.add(new THREE.PlaneGeometry(1.2, 1.9), lat, 0, 2.7, .02); k.add(new THREE.CircleGeometry(.6, 20, 0, PI), lat, 0, 3.65, .02); k.add(new THREE.TorusGeometry(.64, .05, 6, 20, PI), gold, 0, 3.65, .03); for (const q of [-1, 1]) k.box(gold, .07, 1.95, .08, q * .64, 1.72, .02); k.box(white, 1.5, .1, .2, 0, 1.66, .04); });
    // the carved screen of the women's side, open at the back
    { const m = mat('#7a4a28', { roughness: .6 }); for (let i = 0; i < 6; i++) { const z = -6.9 + i * 1.75; K.box(dark, .08, 1.5, .08, scr, 0, z); if (i < 5) { K.box(m, .05, .07, 1.7, scr, 1.38, z + .87); K.box(m, .05, .3, 1.7, scr, .04, z + .87); for (let j = 0; j < 7; j++) for (const q of [-1, 1]) { const g = new THREE.BoxGeometry(.025, 1.3, .028); g.rotateX(q * .55); K.add(g, m, scr, .86, z + .22 + j * .22); } } } }
    // chandelier, ceiling fans, book shelves
    const lampR = (x, z, r) => { K.cyl(gold, .015, .015, 1.1, x, H - 1.1, z, 6); K.add(new THREE.TorusGeometry(r, .03, 8, 36).rotateX(R90), gold, x, H - 1.2, z); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; K.add(new THREE.SphereGeometry(.06, 10, 8), glow('#ffe6b0', 1.2), x + Math.cos(a) * r, H - 1.13, z + Math.sin(a) * r); if (i % 3 === 0) { const g = new THREE.BoxGeometry(r, .02, .02); g.translate(r / 2, 0, 0); g.rotateY(-a); K.add(g, gold, x, H - 1.2, z); } } }; lampR(-2.5, -1.2, 1.1); lampR(6.2, -1.2, .7);
    for (const [x, z] of [[-6.2, -4], [-6.2, 2], [1.4, 3]]) { K.cyl(white, .02, .02, .6, x, H - .6, z, 6); K.cyl(white, .13, .13, .12, x, H - .72, z, 14); for (let i = 0; i < 3; i++) { const g = new THREE.BoxGeometry(.75, .015, .15); g.translate(.48, 0, 0); g.rotateY(i * 2.094); K.add(g, white, x, H - .67, z); } }
    K.at(-X + .25, 4.6, R90, k => { k.box(wood, 1.7, 1.3, .3, 0, 0, 0); for (const y of [.12, .52, .92]) { k.box(dark, 1.58, .34, .02, 0, y, .145); for (let i = 0; i < 15; i++) k.box(mat(['#1d5a3e', '#6b1f2a', '#23345c', '#7a5a22'][(i * 7 + (y * 10 | 0)) % 4]), .07, .24 + (i % 3) * .025, .12, -.7 + i * .1, y, .12); } });
    // the way in: a step down from the carpet, shoe racks, the taps
    K.box(gold, X * 2, .02, .06, 0, 0, hall); K.at(4.2, Zf - .3, PI, k => { k.box(wood, 3, .05, .36, 0, .1, 0); k.box(wood, 3, .05, .36, 0, .48, 0); k.box(wood, 3, .05, .36, 0, .86, 0); for (const x of [-1.5, 0, 1.5]) k.box(dark, .05, .92, .36, x, 0, 0); for (let i = 0; i < 14; i++) for (const q of [-.055, .055]) k.box(mat(['#1b1b1d', '#6b3f22', '#8a8f96', '#23345c', '#c9b28a'][i % 5], { roughness: .6 }), .085, .07, .25, -1.25 + (i % 7) * .41 + q, i < 7 ? .15 : .53, .02); });
    K.mark('sign_shoes', 4.2, 1.5, Zf - .1, PI, { w: 2.6, h: .34, text: 'LEAVE YOUR SHOES HERE' }); K.box(mat('#cfe0da', { roughness: .3 }), 5.4, 1.15, .3, -6, 0, Zf - .25); K.box(green, 5.44, .05, .36, -6, 1.15, Zf - .25); K.box(mat('#9fb8b0', { roughness: .4 }), 5.4, .1, .5, -6, 0, Zf - .6);
    for (let i = 0; i < 5; i++) { const x = -8 + i * 1.02; K.add(new THREE.CylinderGeometry(.018, .018, .2, 8).rotateX(R90), gold, x, .82, Zf - .47); K.cyl(gold, .017, .017, .09, x, .74, Zf - .56, 8); K.cyl(gold, .04, .04, .02, x, .87, Zf - .42, 10); K.cyl(mat('#e8efec', { roughness: .4 }), .17, .18, .3, x, 0, Zf - 1.25, 16); }
    K.box(mat('#dfe9e4', { roughness: .5 }), .12, 1.25, 1.9, -3.05, 0, Zf - .98); K.box(green, .16, .05, 1.94, -3.05, 1.25, Zf - .98); K.mark('sign_wudu', -6, 1.55, Zf - .1, PI, { w: 2.6, h: .34, text: 'WASH BEFORE PRAYER' }); for (let i = 0; i < 5; i++) K.mark('tap_' + (i + 1), -8 + i * 1.02, .3, Zf - 1.25, 0);
    for (const s of [-1, 1]) { K.box(dark, 1.14, 2.6, .07, s * .59, 0, Zf - .04); K.box(gold, .035, .5, .07, s * .12, .95, Zf - .1); K.box(gold, .1, 2.7, .2, s * 1.24, 0, Zf - .06); } K.box(gold, 2.6, .12, .2, 0, 2.7, Zf - .06);
    K.at(2.6, 6.75, 0, k => giving(k, plate('sad', 256, 160, (g, w, h) => { g.fillStyle = '#0f4a33'; g.fillRect(0, 0, w, h); g.fillStyle = '#f0dca0'; g.font = '700 48px Oswald,Arial'; g.textAlign = 'center'; g.fillText('SADAQAH', w / 2, 74); g.font = '500 26px Oswald,Arial'; g.fillText('FOR THE POOR', w / 2, 118); })));
    K.box(dark, 2.1, 1.9, .05, X - .12, .95, 8, R90); K.mark('board', X - .17, 1.9, 8, -R90, { w: 1.9, h: 1.7 }).mark('board_at', X - 1, 1, 8, R90);
    K.mark('exit', 0, 1, Zf - .7, 0).mark('spawn', 0, 0, Zf - 1.7, PI).mark('give', 2.6, 1, 7.5, PI).mark('leader', -2.5, 0, Zb + 1.55, PI).mark('speak', .55, .52, Zb + 1.0, 0);
    for (const [n, x, y, z, p, c] of [['a', -2.5, 4.1, -5.6, 130, '#ffe9c4'], ['b', -3, 4.1, 1, 150, '#fff0d6'], ['c', 6.2, 4.1, -1.4, 120, '#fff0d6'], ['d', 0, 4, 8, 120, '#f4f6f0']]) K.mark('light_' + n, x, y, z, 0, { power: p, color: c, kind: 'AREA' });
    return assemble(K, [], 'int_mosque');
  }
  return { church, mosque };
}

// ---------------------------------------------------------------- what is said (kind and general; never a joke about faith)
const PASTOR = ['Do good to people, even when nobody is looking.', 'Your hustle is good, but do not forget your family.', 'If your neighbour is hungry, share your plate.', 'Forgive that person today, and your heart will be light.', 'No condition is permanent. Keep going, with clean hands.', 'You woke up this morning. That alone is a reason to give thanks.', 'Work hard, and help somebody else to stand up too.'];
const IMAM = ['Say good words, or keep quiet.', 'Give to the poor before they ask you.', 'Be honest when you buy and when you sell.', 'Respect your parents, and greet your neighbours.', 'Help the traveller and the hungry.', 'Be patient. After hardship comes ease.'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], clock = h => { const m = Math.round((h % 1) * 60), q = Math.floor(h); return `${q % 12 || 12}:${String(m).padStart(2, '0')} ${q < 12 ? 'AM' : 'PM'}`; };

// how many fit in one hall: 36 players and 24 townspeople. Player number 37 opens a second copy of the hall (PUB_ROOM in game.js), so nobody is ever sent away
export const ROOM_FOR = 60;

/* the life in the halls. A: what the game gives (see game.js, "church and mosque") */
export function createWorship(A) {
  const { THREE } = A, W = { room: null, site: null, washed: -1e9, got: new Set(), told: new Set(), kind: '' }, KEY = 'naija-faith';
  let pref = ''; try { pref = localStorage.getItem(KEY) || ''; } catch (e) {}
  const setPref = v => { pref = v; try { localStorage.setItem(KEY, v); } catch (e) {} };
  const hour = () => A.hour(), day = () => ((A.day() % 7) + 7) % 7, on = k => nowOn(k, day(), hour());
  const inSec = m => (minOf(hour()) - m.s) * 60;
  const wait = n => n.min < 60 ? `in ${n.min} min` : `in ${Math.floor(n.min / 60)} h ${n.min % 60 ? n.min % 60 + ' min' : ''}`.trim();
  const status = k => { const m = on(k); if (m) return `${m.n} is on now`; const n = nextOne(k, day(), hour()); return n ? `${n.n} ${wait(n)}` : ''; };

  // where the meeting is: which pose, and what to show
  function salat(m, own) {   // own: seconds since you began alone
    let t = own; if (t === undefined) { t = inSec(m) - m.pre * 60; if (t < 0) return { p: 'jl', wait: true, left: -t }; }
    const c = t % SALAT_T, [p] = at(SALAT, c); return { p, c, round: Math.floor(t / SALAT_T) };
  }
  function service(m) { const t = inSec(m), c = ((t % SERVICE_T) + SERVICE_T) % SERVICE_T, [ph, q] = at(SERVICE, c); const p = ph === 'praise' ? (q % 28 < 18 ? 'cl' : 'up') : ph === 'pray' ? 'bh' : ph === 'bless' ? 'up' : 'sit'; return { ph, p, q, round: Math.floor(t / SERVICE_T) }; }

  // ---- bodies: a clip for each pose and how high the body must be so that it rests on the ground
  function myPoses() { const C = A.clips(); if (!C.ws) { C.ws = {}; for (const k in POSE) { const clip = A.pose(C.info, 'ws_' + k, POSE[k]); C.ws[k] = { clip, y: standOn(A.measure(clip, 0).pts) }; } for (const q of ['wu', 'wf', 'wa', 'wt']) C.ws[q].y = .32 + .09 - A.measure(C.ws[q].clip, 0).hips.y; C.ws.kp.y += .085; } return C.ws; }
  const JOINTS = Object.keys(TOUCH), V = new THREE.Vector3();
  function npcPose(f, k) {
    const C = f.C, T = C._ws || (C._ws = {}), key = k; if (T[key]) return T[key]; const D = C._wsD || (C._wsD = A.skeleton(C.tpl)), clip = k === 'sit' ? A.sit(f.cast) : A.pose(D, 'ws_' + k, POSE[k]); if (!clip) return null;
    const B = {}, was = []; f.inner.traverse(b => { if (b.isBone) { B[b.name] = b; was.push([b, b.position.clone(), b.quaternion.clone()]); } }); const m = new THREE.AnimationMixer(f.inner), a = m.clipAction(clip).play(); m.setTime(0); const y0 = f.root.position.y; f.root.position.y = 0; f.root.updateMatrixWorld(true); const P = [];
    for (const n of JOINTS) { const s = D.nodes.get(n), b = s && B[s.name]; if (b) { const q = b.getWorldPosition(new THREE.Vector3()); q.n = n; P.push(q); } } a.stop(); m.uncacheRoot(f.inner); for (const [b, p, q] of was) { b.position.copy(p); b.quaternion.copy(q); } f.root.position.y = y0;
    const hip = P.find(q => q.n === 'Hips'); return T[key] = { clip, y: k === 'sit' ? (hip ? Math.max(-.12, Math.min(.14, CH.seat + .09 - hip.y)) : 0) : standOn(P) };
  }
  function npcSet(f, k, dt, fast) {
    if (f.cur !== k) { const q = npcPose(f, k); if (!q) return; const a = f.mixer.clipAction(q.clip); a.reset().play(); a.time = k === 'cl' || k === 'talk' || k === 'up' ? (f.seed * q.clip.duration) : 0; if (f.act && f.act !== a && !fast && f.cur) a.crossFadeFrom(f.act, k === 'sit' || f.cur === 'sit' ? .7 : .85, false); else if (f.act && f.act !== a) f.act.stop(); f.act = a; f.cur = k; f.yy = f.base + q.y; f.zz = f.z0 + (f.pew && k !== 'sit' ? -.5 : 0); if (fast) { f.root.position.y = f.yy; f.root.position.z = f.zz; } }
    const e = Math.min(1, dt * 4.6); f.root.position.y += (f.yy - f.root.position.y) * e; f.root.position.z += (f.zz - f.root.position.z) * e; f.mixer.update(dt);
  }

  // ---- coming and going: somebody walks in from the door, takes the place, and later stands up and walks out
  const wayOf = (f, k) => { const x = f.x0, z = f.z0; if (k === 'church') { const s = x < 0 ? -.45 : .45; if (f.role === 'altar') return [[s, CH.Zf - 1.2], [s, -5.75], [x, -5.75], [x, z]]; return [[s, CH.Zf - 1.2], [s, z - .5], [x, z - .5]]; } const c = x + .47; return [[0, MO.Zf - 1.3], [0, 5.6], [c, 5.2], [c, z], [x, z]]; };
  function setOff(f, k, inn) {
    const c = f.C.clips.walk || f.C.clips.walk2; if (!c) return false; const P = wayOf(f, k), a = f.mixer.clipAction(c); if (!inn) P.reverse(); a.reset().play(); if (inn) { if (f.act && f.act !== a) f.act.stop(); f.root.position.set(P[0][0], f.base, P[0][1]); f.root.rotation.y = PI; f.root.visible = true; } else if (f.act && f.act !== a) a.crossFadeFrom(f.act, .45, false);
    f.act = a; f.cur = 'walk'; f.way = { P, i: inn ? 1 : 0, inn }; return true;
  }
  const turn = (f, to, e) => { const d = Math.atan2(Math.sin(to - f.root.rotation.y), Math.cos(to - f.root.rotation.y)); f.root.rotation.y += d * e; };
  function stroll(f, dt) {
    const w = f.way, p = f.root.position, [x, z] = w.P[w.i], dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), st = Math.min(d, 1.3 * dt); f.mixer.update(dt); p.y += (f.base - p.y) * Math.min(1, dt * 6);
    if (d > .06) { p.x += dx / d * st; p.z += dz / d * st; turn(f, Math.atan2(dx, dz), Math.min(1, dt * 7)); return; }
    if (++w.i < w.P.length) return; f.way = null; if (w.inn) { p.x = f.x0; return; } f.root.visible = false; f.act.stop(); f.act = f.cur = null;
  }
  // the water of the taps: a stream, and drops that fall from the hands
  let WATER = null; function water(parent, x, y, z, hx, hz) {
    if (!WATER) { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xcfeaf5, transparent: true, opacity: .6, roughness: .1, depthWrite: false }); g.add(new THREE.Mesh(new THREE.CylinderGeometry(.011, .016, 1, 8).translate(0, -.5, 0), m)); const D = new THREE.InstancedMesh(new THREE.SphereGeometry(.011, 6, 5), m, 18); D.frustumCulled = false; g.add(D); WATER = { g, D, d: Array.from({ length: 18 }, (_, i) => ({ t: i / 18 })), M: new THREE.Matrix4() }; }
    const w = WATER; w.g.children[0].position.set(x, y, z); w.g.children[0].scale.set(1, y, 1); w.y0 = y; w.hx = hx; w.hz = hz; parent.add(w.g); return w;
  }
  const waterTick = (dt, face) => { const w = WATER; if (!w || !w.g.parent) return; w.d.forEach((q, i) => { q.t += dt * 1.9; if (q.t > 1 || q.x === undefined) { q.t %= 1; q.x = w.hx + (Math.random() - .5) * .22; q.z = w.hz + (Math.random() - .5) * .16; q.y = (face ? .98 : .62) * (.85 + Math.random() * .2); } w.M.makeTranslation(q.x, Math.max(.01, w.g0 + q.y - q.t * q.t * 1.2), q.z); w.D.setMatrixAt(i, w.M); }); w.D.instanceMatrix.needsUpdate = true; };
  const waterOff = () => { if (WATER) WATER.g.removeFromParent(); };
  const WASH = [['wu', 'hands'], ['wf', 'face'], ['wa', 'arms'], ['wt', 'feet']], WASH_T = 12, washAt = t => WASH[Math.min(3, Math.floor(t / 3))], washSay = t => `Washing your ${washAt(t)[1]}… ${Math.min(100, Math.round(t / WASH_T * 100))}%`;
  const washDone = () => { W.washed = A.time(); A.clean(); A.toast('You are clean and ready for prayer.', 2.4); };

  const taken = f => { const p = A.me(); return Math.hypot(p.x - f.x0, p.z - f.z0) < .6 || A.someone(f.x0, f.z0); };
  const inside = R => 1 + A.others() + (R.cong || []).filter(f => f.root.visible).length;

  // ---- the people of the hall: a list of places, filled a few at a time as the townspeople load (never more than 3 with one face)
  function people(R, k) {
    if (!A.ready()) return; const mk = R.marks, L = R.cong || (R.cong = []), lite = A.lite();
    if (!R.want) {
      const W2 = R.want = [], add = (g, p, fit, role, yaw = PI) => W2.push({ g, p, fit, role, yaw }); let r = 7; const rnd = n => (r = (r * 73 + 41) % 997) % n;
      if (k === 'church') {
        const FW = ['iro_buba', 'gown', 'jumpsuit', 'office'], MW = ['senator', 'suit', 'nativeset', 'agbada', 'office'], front = SEATS.filter(s => s.z < 2.5);
        add('m', mk.leader, ['suit', 'office'], 'leader', 0); for (let i = 0; i < (lite ? A.tiny ? 5 : 7 : 15); i++) { const m = i % 5 === 1 || i % 5 === 3; add(m ? 'm' : 'f', front.splice(rnd(front.length), 1)[0], m ? MW : FW, 'pew'); }
        for (const i of lite ? [3] : [3, 6]) add(i === 3 ? 'f' : 'm', { ...ALTAR[i], y: 0 }, i === 3 ? FW : MW, 'altar');
        for (let i = 0; i < (lite ? 2 : 5); i++) add(i % 2 ? 'm' : 'f', mk['choir_' + (i + 1)], i % 2 ? ['suit', 'office'] : ['office', 'iro_buba'], 'choir', .12); if (!lite) { add('m', mk.drums, ['office', 'polo'], 'band', 0); add('m', mk.keys, ['office', 'suit'], 'band', -.35); }
      } else {
        const MW = ['kaftan', 'nativeset', 'senator', 'sarki', 'agbada'], FW = ['boubou', 'iro_buba', 'fulani']; add('m', mk.leader, ['sarki', 'kaftan', 'nativeset'], 'leader');
        MEN.slice(1, lite ? 7 : 11).concat(lite ? [] : MEN.slice(12, 16)).forEach((s, i) => { if (i !== 1) add('m', s, MW, 'row'); }); WOMEN.slice(0, lite ? 2 : 4).forEach((s, i) => { if (i !== 1) add('f', s, FW, 'row'); });   // (a gap is left for you in the first row)
      }
      R.want.n = 0; R.faces = {};
    }
    if (!R.want.length) return; const pools = A.pools(), max = A.full() ? 3 : 2; let made = 0;
    for (const w of [...R.want]) {
      if (made > 3) break; const P = pools[w.g === 'f' ? 0 : 1], o = R.want.n; let id = null; for (let i = 0; i < P.length; i++) { const q = P[(i + o) % P.length]; if ((R.faces[q] || 0) < max && (!id || (R.faces[q] || 0) < (R.faces[id] || 0))) id = q; } if (!id) continue;
      const p = w.p, f = A.person(R.scene, id, { x: p.x, y: p.y || 0, z: p.z, yaw: w.yaw }, A.idle(id), null, w.fit); R.want.splice(R.want.indexOf(w), 1); R.want.n = o + 1; if (!f) continue;
      R.faces[id] = (R.faces[id] || 0) + 1; f.base = p.y || 0; f.z0 = p.z; f.x0 = p.x; f.role = w.role; f.pew = w.role === 'pew'; f.yaw = w.yaw; { const q = f.pew || w.role === 'row' ? 'mem' : w.role; f.idx = (R.nr || (R.nr = {}))[q] || 0; R.nr[q] = f.idx + 1; } f.seed = Math.random(); f.root.visible = false; f.mixer.stopAllAction(); if (w.role === 'leader') f.speak = mk.speak; L.push(f); made++;
    }
  }
  const busyAt = (x, z) => { const L = W.room && W.room.cong; return !!(L && L.some(f => f.root.visible && Math.hypot(f.x0 - x, f.z0 - z) < .45)) || A.someone(x, z); };
  // the nearest place that is free for you
  function place(k) {
    const p = A.me(), L = k === 'altar' ? ALTAR : k === 'church' ? SEATS : A.female() ? WOMEN : MEN, M = W.mem || (W.mem = {}); let b = null, bd = k === 'church' ? 1.75 : 1.25; if (M[k] && M[k].t === A.time()) return M[k].b;
    for (const s of L) { const d = Math.hypot(s.x - p.x, s.z - p.z); if (d < bd && !busyAt(s.x, s.z)) { bd = d; b = s; } } M[k] = { t: A.time(), b }; return b;
  }

  // ---- signs: the board with the times, the screens in the church
  function paint(mesh, w, h, draw) { let c = mesh.userData.c; if (!c) { c = mesh.userData.c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; mesh.material.map = t; if (mesh.material.emissive && mesh.userData.lit) { mesh.material.emissiveMap = t; } mesh.material.needsUpdate = true; } draw(c.getContext('2d'), w, h); mesh.material.map.needsUpdate = true; }
  const panel = (R, m, w, h, lit) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial(lit ? { color: 0x222222, emissive: 0xffffff, emissiveIntensity: .75, roughness: .5 } : { roughness: .7 })); o.userData.lit = lit; o.position.set(m.x, m.y, m.z); o.rotation.y = m.yaw; R.scene.add(o); return o; };
  function board(R, k) {
    const m = R.marks.board, d = day(), h = hour(), n = nextOne(k, d, h), o = on(k), key = d + '|' + (o ? 'on' + o.n : n && n.n) + '|' + R.num; if (R.bk === key) return; R.bk = key; const p = R.boardM || (R.boardM = panel(R, m, m.w, m.h));
    paint(p, 640, Math.round(640 * m.h / m.w), (g, w, hh) => { const mo = k === 'mosque'; g.fillStyle = mo ? '#f4f1e4' : '#fbf6ea'; g.fillRect(0, 0, w, hh); g.fillStyle = mo ? '#12653a' : '#7a2f35'; g.fillRect(0, 0, w, 92); g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = '700 46px Oswald,Arial'; g.fillText(mo ? 'PRAYER TIMES' : 'OUR SERVICES', 26, 48); g.textAlign = 'right'; g.font = '500 32px Oswald,Arial'; g.fillText(DAYS[d], w - 26, 50);
      const L = mo ? meetings(k, d).map(q => [q.n.replace(' prayer', ''), clock(q.h), q.n]) : [['Sunday service', '8:00 AM', 'Sunday service'], ['Every other morning', '6:30 AM', 'Morning devotion'], ['Wednesday Bible study', '6:00 PM', 'Bible study']], st = (hh - 162) / L.length; g.fillStyle = mo ? '#12653a' : '#7a2f35'; g.fillRect(0, hh - 52, w, 52); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '600 32px Oswald,Arial'; g.fillText(`INSIDE NOW ${R.num || 1}  ·  ROOM FOR ${ROOM_FOR}`, w / 2, hh - 25); L.forEach(([a, b, c], i) => { const y = 104 + st * (i + .5), hot = o ? o.n === c : n && n.n === c; if (hot) { g.fillStyle = mo ? '#d8ecd9' : '#f6dcb4'; g.fillRect(10, y - st * .44, w - 20, st * .88); } g.fillStyle = '#231a14'; g.font = `${hot ? 700 : 500} 40px Oswald,Arial`; g.textAlign = 'left'; g.fillText(a, 28, y); g.textAlign = 'right'; g.fillText(b, w - 28, y); }); });
  }
  const SCREEN = { praise: ['PRAISE AND WORSHIP', 'Stand and clap your hands'], pray: ['LET US PRAY', 'Bow your heads'], word: ['THE WORD', 'Sit and listen'], give: ['OFFERING', 'Give with a glad heart'], bless: ['BLESSING', 'Lift up your hands'], off: ['WELCOME', 'All are welcome here'] };
  function screens(R, ph) { if (R.sk === ph) return; R.sk = ph; if (!R.scr) R.scr = ['screen_1', 'screen_2'].map(k => panel(R, R.marks[k], 3.2, 1.8, true)); const [a, b] = SCREEN[ph]; for (const s of R.scr) paint(s, 640, 360, (g, w, h) => { const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#2a1746'); q.addColorStop(1, '#7a3a2a'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#ffe2a0'; g.textAlign = 'center'; g.textBaseline = 'middle'; let q2 = 62; do g.font = `700 ${q2}px Oswald,Arial`; while (g.measureText(a).width > w - 70 && (q2 -= 3) > 20); g.fillText(a, w / 2, 150); g.fillStyle = '#fff'; g.font = '500 38px Oswald,Arial'; g.fillText(b, w / 2, 232); }); }

  // ---- each frame inside
  const ownPrayer = t => { const c = t % (SALAT_T + 45); return c < SALAT_T ? at(SALAT, c)[0] : c < SALAT_T + 15 ? 'du' : 'jl'; };   // one person praying alone, then sitting a while
  function tick(R, k, dt) {
    if ((R.pt = (R.pt || 0) - dt) <= 0) { R.pt = 1; people(R, k); R.num = inside(R); R.label = `${W.site.name} · ${R.num} of ${ROOM_FOR} inside`; if ((R.bt = (R.bt || 0) - 1) <= 0) { R.bt = 3; board(R, k); } if (R.age > 6 && !R.said && R.num > 2) { R.said = true; A.toast(`${R.num} people are inside now. There is room for ${ROOM_FOR}. Come and go as you like, it is free.`, 4); } } const m = on(k); let s = null;
    if (k === 'church') { s = m && service(m); screens(R, s ? s.ph : 'off'); if (s) lines(R, m, s); } else s = m && salat(m);
    if (m && k === 'mosque' && m.big && s.wait) khutbah(R, m, s);
    if (W.wt !== undefined && A.time() - W.wt > .25) { W.wt = undefined; waterOff(); } const L = R.cong, lite = A.lite(); R.age += dt; R.gap -= dt; if (L) for (const f of L) {
      const altar = f.role === 'altar', mem = f.pew || f.role === 'row' || altar, few = k === 'church' ? (lite ? 4 : 8) : (lite ? 4 : 7);
      // on a quiet day a few people pray on their own, and every minute one goes and another comes; a small meeting fills half the church, Sunday and Jumu'ah fill it all
      const here = altar ? !m || s.ph === 'pray' : m ? k === 'mosque' || m.big || (mem ? f.idx < 10 : f.role === 'choir' ? f.idx < 3 : f.role !== 'band' || f.idx === 1) : mem && (f.idx + Math.floor(R.age / 60)) % R.nr.mem < few;
      if (f.way) { stroll(f, dt); continue; }
      if (f.root.visible !== here) {
        if (!mem || R.age < 5) { if (!here || !taken(f)) { f.root.visible = here; f.cur = null; if (here) { f.root.position.x = f.x0; f.root.rotation.y = f.yaw; } } }
        else if (R.gap <= 0 && !(here && (taken(f) || R.num >= ROOM_FOR))) { R.gap = m ? .8 : 1.6; if (setOff(f, k, here)) continue; f.root.visible = here; f.cur = null; }
      }
      if (!f.root.visible) continue; if (mem) turn(f, f.yaw, Math.min(1, dt * 5)); let p;
      if (k === 'church') p = altar ? 'kp' : !m ? (f.pew && (R.age / 22 + f.seed * 3) % 3 > 1 ? 'sit' : 'bh') : f.role === 'leader' ? (s.ph === 'word' || s.ph === 'give' ? 'talk' : s.p === 'sit' ? 'st' : s.p) : f.role === 'pew' ? s.p : s.ph === 'praise' ? (f.role === 'band' ? 'cl' : s.p) : s.ph === 'pray' ? 'bh' : s.ph === 'bless' ? 'up' : 'bh';
      else { p = m ? s.p : ownPrayer(R.age + f.seed * 200); if (f.role === 'leader') { const up = m && m.big && s.wait; if (f.up !== up) { f.up = up; const q = up ? f.speak : R.marks.leader; f.root.position.set(q.x, q.y, q.z); f.root.rotation.y = q.yaw; f.base = q.y; f.z0 = q.z; f.x0 = q.x; f.cur = null; } if (up) p = 'talk'; } }
      npcSet(f, p, dt, !f.cur);
    }
  }
  function lines(R, m, s) { const key = m.n + s.round + s.ph + (s.ph === 'word' ? Math.floor(s.q / 19) : ''); if (R.lk === key) return; R.lk = key; const n = s.round * 3 + Math.floor(s.q / 19) + A.day(); if (s.ph === 'word') A.toast(`Pastor: "${PASTOR[n % PASTOR.length]}"`, 5); else A.toast({ praise: 'The choir is singing. Stand up and praise!', pray: 'Pastor: "Let us bow our heads and pray."', give: 'It is time for the offering. The box is in front, by the platform.', bless: 'Pastor: "Go in peace, and be a blessing to somebody."' }[s.ph], 3.6); }
  function khutbah(R, m, s) { const i = Math.floor(s.left / 20); if (R.kh === i) return; R.kh = i; A.toast(`Imam: "${IMAM[(i + A.day()) % IMAM.length]}"`, 5); }

  // ---- you
  // your own quiet prayer, no meeting on: a little street cred once in a game day, the same in both places
  function quiet(k, say, s) { const d = A.day(); if (W.quiet !== d) { W.quiet = d; if (!pref) setPref(k); if (A.cred('pray', 5, 'you took time to pray')) return; } A.toast(say, s); }
  function reward(m, k) { const id = `${A.day()}|${m.n}`; if (W.got.has(id)) return; W.got.add(id); if (W.got.size > 40) W.got = new Set([...W.got].slice(-20)); if (!pref) setPref(k); A.heal(m.big ? 30 : 12); A.cred('faith', m.big ? 40 : 12, k === 'church' ? (m.big ? 'you went to Sunday service' : 'you joined the ' + m.n.toLowerCase()) : 'you prayed ' + m.n.replace(' prayer', '')); }
  function sitIn() { const s = place('church'); if (!s) return; A.act({ kind: 'faith', k: 'church', x: s.x, z: s.z, yaw: PI, at: { x: s.x, z: s.z - .66 } }); }
  function prayNow() {
    if (A.time() - W.washed > 900) { A.toast('Wash first. The taps are by the door, on the left as you come in.', 3.6); return; }
    const s = place('mosque'); if (!s) return; A.act({ kind: 'faith', k: 'mosque', x: s.x, z: s.z, yaw: PI, at: { x: s.x, z: s.z } });
  }
  function kneel() { const s = place('altar'); if (!s) return; A.act({ kind: 'faith', k: 'altar', x: s.x, z: s.z, yaw: PI, at: { x: s.x, z: s.z + .55 } }); }
  function wash(i) { const p = W.room.marks['tap_' + i]; A.act({ kind: 'faith', k: 'wash', x: p.x, z: p.z, yaw: 0, at: { x: p.x, z: p.z - .55 } }); }
  // called by homeStart when you begin: gives the first clip and what runs each frame
  function begin(a, s) {
    const T = myPoses(), C = A.clips(); a.pose = ''; a.on = 0; a.camYaw = s.k === 'wash' ? (s.x > -6 ? 1 : -1) * 1.15 : PI + .32; a.camPitch = s.k === 'mosque' ? .3 : .22; a.camH = 1.15; a.p1 = new THREE.Vector3(s.x, 0, s.z);
    const sit = C.sitLoop || C.sit, ms = s.k === 'church' ? A.measure(sit, 0) : null, spot = p => p === 'sit' ? [s.x + ms.hips.x, CH.seat + .09 - ms.hips.y, s.z + ms.hips.z] : [s.x, T[p].y, s.k === 'church' ? s.z - .5 : s.z];
    if (s.k === 'wash') { const w = water(W.room.scene, s.x, .74, s.z + .69, s.x, s.z + .6); w.g0 = 0; w.g.position.y = 0; W.wt = A.time(); }
    const pick = () => { if (s.k === 'wash') return { p: washAt(a.on)[0] }; if (s.k === 'altar') return { p: 'kp' }; const m = on(s.k); if (s.k === 'church') return m ? { ...service(m), m } : { p: 'sit' }; if (m && !a.alone) { a.m = m; return { ...salat(m), m }; } if (a.m) return { p: 'du', end: true };   // the last round is over
      if (!a.alone) { a.alone = true; a.t0 = a.on; } return salat(null, a.on - a.t0); };
    const first = pick(); a.pose = first.p; a.p1.set(...spot(first.p)); a.code = () => first && (a.pose === 'sit' ? 'si' : CODE[a.pose] || 'q0');
    a.tick = dt => {
      a.on += dt; const q = pick(); if (q.p !== a.pose) { a.pose = q.p; A.swap(a, q.p === 'sit' ? sit : T[q.p].clip, .85); } const [x, y, z] = spot(a.pose), e = Math.min(1, dt * 4.6); if (a.t > .5) { a.p1.x += (x - a.p1.x) * e; a.p1.y += (y - a.p1.y) * e; a.p1.z += (z - a.p1.z) * e; }
      a.camH += ((a.pose === 'sj' ? .7 : a.pose === 'jl' || a.pose === 'du' || a.pose === 'sit' ? .95 : 1.3) - a.camH) * Math.min(1, dt * 2);
      if (s.k === 'wash') { W.wt = A.time(); waterTick(dt, a.pose === 'wf'); if (a.on > WASH_T && !a.done) { a.done = 1; washDone(); A.stop(); } }
      else if (s.k === 'altar') { const m = on('church'); if (m) { if ((a.with = (a.with || 0) + dt) > 60) reward(m, 'church'); } else if (a.on > 20 && !a.done) { a.done = 1; quiet('church', 'You pray quietly at the altar. Your heart is calm.', 3); } }
      else if (s.k === 'church') { if (q.m) { if ((a.with = (a.with || 0) + dt) > 60) reward(q.m, 'church'); } else if (a.on > 20 && !a.done) { a.done = 1; quiet('church', 'You pray quietly. Your heart is calm.', 3); } }
      else if (q.end) { if (!a.done) { a.done = 1; if (a.with > 20) reward(a.m, 'mosque'); A.toast('The prayer is finished. You greet the people beside you.', 3); A.stop(); } }
      else if (a.alone) { if (a.on - a.t0 >= SALAT_T - .2 && !a.done) { a.done = 1; quiet('mosque', 'You finish your prayer. Your heart is calm.', 2.6); A.stop(); } }
      else if (!q.wait) { a.with = (a.with || 0) + dt; if (a.r0 === undefined) a.r0 = q.round; if (q.round > a.r0 && !a.done) { if (a.with > 40) { a.done = 1; reward(q.m, 'mosque'); A.toast('The prayer is finished. You greet the people beside you.', 3); A.stop(); } else a.r0 = q.round; } }
    };
    a.prompt = () => s.k === 'wash' ? washSay(a.on) : s.k === 'altar' ? 'Praying… (press to stand up)' : s.k === 'church' ? 'Stand up and go' : a.alone ? 'Praying… (move to stop)' : on('mosque') && salat(on('mosque')).wait ? 'Waiting for the prayer to start' : 'Praying with the imam';
    return first.p === 'sit' ? sit : T[first.p].clip;
  }

  // in the yard: a chair at the church (you hear the service through the loudspeakers), the taps and the mats at the mosque. Each step: the clip and where the body is
  function outside(k, s) {
    const T = myPoses(), C = A.clips(), sit = C.sitLoop || C.sit, h = k === 'sit' ? A.measure(sit, 0).hips : null, c = Math.cos(s.yaw), n = Math.sin(s.yaw), m0 = k === 'mat' ? on('mosque') : null; let t = 0, wth = 0, r0, done = false, p = k === 'sit' ? 'sit' : k === 'wash' ? 'wu' : 'st';
    if (k === 'wash') { const w = water(A.world(), s.x + n * .63, .78, s.z + c * .63, s.x + n * .6, s.z + c * .6); w.g0 = 0; w.g.position.y = s.y || 0; }
    return {
      step(dt) {
        t += dt; if (k === 'wash') { p = washAt(t)[0]; waterTick(dt, p === 'wf'); if (t > WASH_T && !done) { done = true; washDone(); } }
        else if (k === 'sit') { const m = on('church'); p = m ? service(m).p : 'sit'; if (m && (wth += dt) > 60) reward(m, 'church'); }
        else { const m = m0 && on('mosque'), q = m ? salat(m) : m0 ? { p: 'du', end: true } : salat(null, Math.min(t, SALAT_T - .1)); p = q.p; if (m && !q.wait) { wth += dt; if (r0 === undefined) r0 = q.round; } const over = m0 ? q.end || r0 !== undefined && q.round > r0 && wth > 40 : t > SALAT_T; if (r0 !== undefined && q.round > r0 && wth <= 40) r0 = q.round; if (over && !done) { done = true; if (m0 && wth > 20) reward(m0, 'mosque'); if (m0) A.toast('The prayer is finished. You greet the people beside you.', 2.8); else quiet('mosque', 'You finish your prayer. Your heart is calm.', 2.8); } }
        if (p === 'sit') return { p, done, clip: sit, x: s.x - (h.x * c + h.z * n), y: .45 + .09 - h.y, z: s.z - (-h.x * n + h.z * c) };
        const f = k === 'sit' ? .5 : 0; return { p, done, clip: T[p].clip, x: s.x + n * f, y: T[p].y, z: s.z + c * f };
      },
      code: () => p === 'sit' ? 'si' : CODE[p] || 'q0', prompt: () => k === 'wash' ? washSay(t) : k === 'sit' ? 'Stand up and go' : m0 ? 'Praying with the imam' : 'Praying…', end: waterOff,
    };
  }

  function give(k) {
    const ch = k === 'church'; A.menu(ch ? 'OFFERING' : 'SADAQAH', ch ? 'It helps the church and feeds the hungry' : 'It feeds the poor and the traveller', [1000, 10000, 100000, 1000000].map((n, i) => ({ name: A.naira(n), sub: ['A little from the heart', 'It buys food for a family', 'It pays school fees for a child', 'It helps a whole street'][i], btn: 'GIVE', act: () => { A.closeMenu(); if (A.money() < n) { A.toast('Your money is not enough for that. Any amount is good.', 2.8); return; } A.pay(n); A.toast(ch ? 'Usher: "Thank you. God bless you!"' : 'The mosque: "Thank you. May Allah reward you."', 3); A.cred('give', [3, 5, 8, 12][i], 'you gave to people in need'); } })));
  }
  function times(k) {
    const rows = []; let t = hour(), q = day(), left = 0; for (let i = 0; i < 5; i++) { const n = nextOne(k, q, t); if (!n) break; left += n.wait; rows.push({ name: n.n, sub: `${DAYS[n.day]} · ${wait({ min: Math.max(1, Math.round(left)) })}`, btn: clock(n.h), off: true, act() {} }); q = n.day; t = n.h; }
    const mine = pref === k; rows.push({ name: mine ? 'Reminders are on' : 'Remind me', sub: 'A short message 2 minutes before it starts', btn: mine ? 'TURN OFF' : 'TURN ON', act: () => { setPref(mine ? 'off' : k); A.closeMenu(); A.toast(mine ? 'No more reminders.' : `You will get a message before every ${k === 'church' ? 'service' : 'prayer'}.`, 2.6); } }); A.menu(k === 'church' ? 'SERVICE TIMES' : 'PRAYER TIMES', on(k) ? `${on(k).n} is on now` : 'Real time left is shown', rows);
  }

  // ---- coming in
  async function enter(S) {
    const k = S.kind, R = await A.open(k === 'church' ? 'int_church' : 'int_mosque', k === 'church' ? 'Opening the church…' : 'Opening the mosque…'); if (!R) return; W.room = R; W.site = S; W.kind = k; R.label = S.name; R.age = 0; R.gap = 0; R.said = false; for (const f of R.cong || []) if (f.way) { f.way = null; f.root.visible = false; f.cur = null; } setup(R, k); const m = on(k);
    A.go(R, m ? (k === 'church' ? `Usher: "You are welcome! ${m.n} is on. Take any free seat."` : `${m.n} is on. Wash at the taps, then take a place in the row.${A.female() ? ' Women pray on the right side.' : ''}`) : `${S.name}. ${status(k)}.`);
  }
  function setup(R, k) {
    if (R.ready) return; R.ready = true; const M = R.marks; R.camDist = 3.3; R.cong = null; R.scene.background = new THREE.Color(0x14110d);
    R.spot(M.exit, 'Go back outside', () => A.leave(W.site), 1.4); R.spot(M.give, k === 'church' ? 'Give an offering' : 'Give sadaqah', () => give(k), 1); R.spot(M.board_at, k === 'church' ? 'See the service times' : 'See the prayer times', () => times(k), 1.2);
    if (k === 'mosque') for (let i = 1; i < 6; i++) R.spot({ x: M['tap_' + i].x, z: M['tap_' + i].z - .4 }, () => A.time() - W.washed < 900 ? 'You are washed. Wash again' : 'Wash for prayer', () => { if (!A.someone(M['tap_' + i].x, M['tap_' + i].z)) wash(i); }, .75);
    // one spot that follows you: the nearest free place
    R.spots.push({ get x() { const s = place(k); return s ? s.x : 1e9; }, get z() { const s = place(k); return s ? s.z : 1e9; }, r: k === 'church' ? 1.75 : 1.25, label: () => k === 'church' ? (on(k) ? 'Join the service' : 'Sit and pray quietly') : A.time() - W.washed > 900 ? 'Wash first, then pray here' : on(k) ? 'Pray here with the imam' : 'Pray here', act: () => k === 'church' ? sitIn() : prayNow() });
    if (k === 'church') R.spots.push({ get x() { const s = place('altar'); return s ? s.x : 1e9; }, get z() { const s = place('altar'); return s ? s.z : 1e9; }, r: 1.2, label: () => 'Kneel and pray at the altar', act: kneel });
    R.tick = dt => tick(R, k, dt);
  }

  // ---- out in the city: a message before it starts. Everybody hears of Sunday service and Jumu'ah once; the rest only if you asked or have been
  let rt = 5; function remind(dt) {
    if ((rt -= dt) > 0) return; rt = 4; const d = day(), c = minOf(hour()); for (const k of ['church', 'mosque']) { if (pref === 'off' || pref && pref !== k) continue; const m = meetings(k, d).find(q => c > q.s - (q.big ? 6 : 2.2) && c < (q.big ? q.e - 3 : q.s + .5)); if (!m || !m.big && pref !== k) continue; const id = `${A.day()}|${k}|${m.n}`; if (W.told.has(id)) continue; const s = near(k); if (!s) continue; W.told.add(id); if (W.told.size > 40) W.told = new Set([...W.told].slice(-20));
      const min = Math.max(1, Math.round(m.s - c)); A.note(k, `${m.n} ${m.s > c ? `starts in ${min} min` : c < m.s + .5 ? 'is starting now' : 'is on now'}.${m.big ? ' Everybody is welcome, come if you can.' : ''} ${s.d < 30 ? `You are at ${s.name}.` : `${s.name} is ${s.d < 1000 ? Math.round(s.d / 10) * 10 + ' m' : (s.d / 1000).toFixed(1) + ' km'} away.`}`, s); return; }
  }
  function near(k) { const p = A.me(); let b = null, bd = 1e9; for (const s of A.sites()) if (s.kind === k && s.door) { const d = Math.hypot(s.door.x - p.x, s.door.z - p.z); if (d < bd) { bd = d; b = s; } } return b && { ...b, d: bd, x: b.door.x, z: b.door.z }; }
  const doorLabel = S => { const k = S.kind, m = on(k), n = m || nextOne(k, day(), hour()), t = n && n.n.replace(/ prayer$/, '').replace('Morning d', 'd'); return `Enter ${k} · ${t} ${m ? 'is on now' : wait(n)}`; };   // short, so it fits a phone
  return { W, outside, washed: () => A.time() - W.washed < 900, enter, begin, remind, near, status, doorLabel, on, times, soon: k => { if (on(k)) return true; const n = nextOne(k, day(), hour()); return !!n && n.wait < 3; }, singing: () => { const m = on('church'); return !!m && service(m).ph === 'praise'; }, pref: () => pref };
}
