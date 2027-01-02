// At most two jobs (the user's rule, 2027-01-01): of all the work in the game a player can hold two at a time. Taking a third one, or
// starting a shift with three, is refused until one is left. Cleaning for other people is a side hustle: it does not count here
// (it has a limit for each day instead: SV.dayMax in services.js).
//   {t:'two'} ({a:'leave', k} to leave one) -> {t:'two', l:[jobs the server holds for you], want: the one that was refused}
export const TWO = { max: 2, names: { okada: 'Rider', resto: 'Restaurant owner', farmer: 'Farmer', banker: 'Banker', hotel: 'Hotel worker', civil: 'Government worker', bouncer: 'Club bouncer', teacher: 'Teacher', nanny: 'School nanny', agbero: 'Park boy', police: 'Police officer', boss: 'Business owner', seller: 'Cannabis seller',
  hospital: 'Doctor and nurse', store: 'Furniture seller', guard: 'Security officer', football: 'Footballer', office: 'Graduate worker' } };
// message -> [the job, the words that take it, the words that start the work]
const GATE = { bkr: ['banker', ['join'], ['start']], cbn: ['banker', ['apply'], ['start']], tch: ['teacher', ['join'], ['start']], htl: ['hotel', ['join'], ['start']], gov: ['civil', ['join'], ['start']], bnc: ['bouncer', ['join'], ['start']], nny: ['nanny', ['join'], ['start']], law: ['police', ['join'], ['duty']], pk: ['agbero', ['join'], []],
  hsp: ['hospital', ['join'], ['start']], sto: ['store', ['join'], ['start']], grd: ['guard', ['join'], ['start']], fbl: ['football', ['join'], ['in', 'train']], dsk: ['office', ['join'], ['start']] };
const QUIT = { banker: [['bkr', 'quit'], ['cbn', 'resign']], teacher: [['tch', 'quit']], hotel: [['htl', 'quit']], civil: [['gov', 'quit']], bouncer: [['bnc', 'quit']], nanny: [['nny', 'quit']], police: [['law', 'quit']], agbero: [['pk', 'leave']],
  hospital: [['hsp', 'quit']], store: [['sto', 'quit']], guard: [['grd', 'quit']], football: [['fbl', 'quit']], office: [['dsk', 'quit']] };

// on: { job: uid => true when the server holds that job for this player }, life: uid => the saved life, send/err: to the player
export function createTwoJobs({ on, life, send, err }) {
  const held = uid => { const L = life(uid) || {}, s = new Set(); for (const k of [L.job, L.job2]) if (Object.hasOwn(TWO.names, k || '')) s.add(k); for (const k in on) if (on[k](uid)) s.add(k); return [...s]; };
  const tell = (C, want = '') => send(C, { t: 'two', l: Object.keys(on).filter(k => on[k](C.user.id)), want });   // (the page knows its own hustles)
  // '' when the message may pass
  function stop(C, m) {
    const g = Object.hasOwn(GATE, m.t) && GATE[m.t]; if (!g) return false; const join = g[1].includes(m.a), start = g[2].includes(m.a) && !(m.t === 'law' && !m.on); if (!join && !start) return false;
    const L = held(C.user.id), n = join ? L.filter(k => k !== g[0]).length : L.length; if (join ? n < TWO.max : n <= TWO.max) return false;
    tell(C, g[0]); err(C, 'two', join ? `You have two jobs already: ${L.filter(k => k !== g[0]).map(k => TWO.names[k]).join(' and ')}. Leave one first.` : `You have ${L.length} jobs. Two is the most. Leave one first.`); return true; }
  // run: (C, message) => the normal handler of that message
  function handle(C, m, run) {
    if (m.a === 'leave' && typeof m.k === 'string' && Object.hasOwn(QUIT, m.k) && on[m.k] && on[m.k](C.user.id)) for (const [t, a] of QUIT[m.k]) run(C, { t, a });
    tell(C); }
  // the jobs the server holds have changed: the page hears it
  const after = (C, m) => { if (Object.hasOwn(GATE, m.t) && /^(join|quit|leave|resign|apply)$/.test(m.a)) tell(C); };
  return { held, stop, handle, tell, after };
}
