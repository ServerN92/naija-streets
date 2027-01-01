/* ================= THE FOOTBALLER =================
   Three teams, a men's and a women's side. Match days and training days take turns (one game day each, two real hours). On a match
   day there is a kick-off every ten minutes: you sign up on the phone and the team bus brings you to the stadium when it starts.
   On a training day you go to the stadium and train your speed and your accuracy. The server (server/src/football.js) keeps the
   teams, plays the matches and pays; src/football/netmatch.js draws them. The numbers are the server's own (football.test.js compares). */
import { footballView } from './footballapp.js?v=c8fdd926e3';
export const TEAMS = [['Mushin Stars', 5e5, 225e3, 1e5], ['Surulere Rangers', 8e5, 36e4, 1e5], ['Eko United', 12e5, 9e5, 9e5]];
export const PER_DAY = 4, DRILLS = 2;
const two = n => String(n).padStart(2, '0'), clock = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${two(s % 60)}`; }, mins = ms => { const m = Math.max(1, Math.ceil(ms / 60e3)); return m > 90 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} minute${m === 1 ? '' : 's'}`; };

export function createFootballJob(A) {
  const S = { me: null, at: 0, join: 0, sure: 0, role: '', go: null, backT: -1e9, warned: 0, late: 0, try: 0 }, W = { on: false }, N = A.naira, NM = A.net;
  const tm = () => S.me ? S.me.tm : 0, title = () => TEAMS[tm()][0], label = r => TEAMS[r] ? `⚽ ${TEAMS[r][0]}` : '', since = () => Date.now() - S.at, on1 = () => !!(S.me && S.me.on);
  const place = () => A.stadium(), left = k => S.me && S.me[k] > 0 ? Math.max(0, S.me[k] - since()) : 0, queued = () => left('q') > 0, trainDay = () => !!S.me && S.me.kind === 'train';
  const canTrain = k => on1() && trainDay() && (k === 'speed' ? S.me.ts : S.me.ta) < DRILLS, drillsLeft = () => S.me ? Math.max(0, DRILLS - S.me.ts) + Math.max(0, DRILLS - S.me.ta) : 0;
  const done = () => on1() && (trainDay() ? drillsLeft() <= 0 : S.me.n >= PER_DAY);
  const prog = () => { const u = S.me && S.me.up, nx = TEAMS[tm() + 1]; if (!u || !nx) return { next: '', from: 0, to: 0, n: 1, of: 1 }; const k = u.reduce((a, [, h, w]) => a + Math.min(1, h / w), 0) / u.length; return { next: nx[0], from: 0, to: 100, n: Math.floor(k * 100), of: 100 }; };
  const rank = () => { const g = prog(); return { n: `${title()} · ${N(TEAMS[tm()][1])} a win`, pay: 0, next: g.next, pts: g.next ? g.n : 100, of: g.to, from: 0, by: 'percent of what your coach asks', u: 'percent', pol: false, set: '' }; };
  const signUp = () => { if (!on1()) return; if (!A.signed()) return A.toast('The line is bad. Wait small and try again.', 3); S.sign = 1; A.send({ a: 'in', role: S.role }); };
  function train(k) { if (NM.live) return; if (!A.signed()) return A.toast('The line is bad. Wait small and try again.', 3); if (!canTrain(k)) return A.toast(trainDay() ? `You have trained your ${k} two times today.` : `Today is a match day. Training starts in ${mins(left('train'))}.`, 3.2); S.ask = k; A.send({ a: 'train', k }); }
  // the rows a footballer finds at the stadium's gate
  function menu() {
    if (!A.signed()) return []; if (!on1()) return [{ name: '⚽ Become a footballer', sub: `Play for ${TEAMS[0][0]}. ${N(TEAMS[0][1])} for every match you win`, price: 0, btn: 'JOIN', act: () => { A.closeMenu(); A.openApp(); } }];
    const row = (name, sub, btn, act) => ({ name, sub, price: 0, btn, act: () => { A.closeMenu(); act(); } });
    if (trainDay()) return ['speed', 'accuracy'].map(k => row(k === 'speed' ? '🏃 Speed training' : '🎯 Accuracy training', `${k === 'speed' ? 'Run through the gates' : 'Hit the targets in the goal'} · one minute · ${DRILLS - (k === 'speed' ? S.me.ts : S.me.ta)} of ${DRILLS} left today`, 'TRAIN', () => train(k)));
    return [row(`⚽ ${title()}: next match`, queued() ? `You are in. Kick-off in ${mins(left('q'))}` : S.me.n >= PER_DAY ? 'You have played four matches today' : `Kick-off in ${mins(left('kick'))} · ${N(TEAMS[tm()][1])} if you win`, queued() ? 'OK' : 'SIGN UP', () => { if (!queued()) signUp(); })]; }

  // the match starts: as soon as you are outside. If you come late an NPC has played in your place until then
  async function goIn() { const m = S.go; if (!m || NM.live) return; if (!A.free()) { if (Date.now() - S.late > 12e3) { S.late = Date.now(); A.toast(A.indoors() ? '⚽ Kick-off! Go outside, the team bus is waiting for you.' : '⚽ Kick-off! Close what is open on your screen, the team bus is waiting for you.', 4); } return; }
    S.go = null; W.on = true; back(); const ok = await NM.start(m, A.pitch()); if (!ok) { W.on = NM.live; if (S.go === null && !NM.live) A.toast('The stadium did not open. Try the next kick-off.', 4); } A.changed(); }
  function back() { if (Date.now() - S.backT < 6000) return; S.backT = Date.now(); A.send({ a: 'back' }); }
  function tick(dt) { W.on = NM.live; if ((S.try -= dt) > 0) return; S.try = .5; if (S.go) goIn(); if (queued() && !NM.live) { const l = left('q'); if (l > 0 && l < 40e3 && S.warned !== S.me.kick) { S.warned = S.me.kick; A.beep(); A.toast(`⚽ Kick-off in ${Math.ceil(l / 1000)} seconds. ${A.indoors() ? 'Go outside!' : 'The team bus will pick you up where you are.'}`, 4.5); } }
    if (on1() && !NM.live && !S.fresh && (left('kick') <= (trainDay() ? 5 * 60e3 : 0) || !trainDay() && left('train') <= 0)) { S.fresh = Date.now(); A.send({ a: 'info' }); } if (S.fresh && Date.now() - S.fresh > 15e3) S.fresh = 0; }
  const gone = () => { W.on = false; A.changed(); };
  function goal() { if (!on1() || NM.live) return null; const p = place(); if (!queued()) return null; const d = p ? Math.hypot(A.pos().x - p.x, A.pos().z - p.z) : 0; return { id: 'fbl_wait', ic: 'shield', tag: `${title()} · match day`, t: A.indoors() && left('q') < 60e3 ? 'Go outside for your match' : `Kick-off in ${clock(left('q'))}. The bus will pick you up`, calm: d >= 0 }; }
  function on(m) {
    switch (m.t) {
      case 'fblme': { const was = S.me; S.me = m.m; S.me.p = m.m.tm; S.at = Date.now(); S.fresh = 0; if (!m.m.live) { S.go = null; if (NM.match && !NM.ended) NM.on({ t: 'fbloff' }); } A.kit(was); if (S.sign && queued()) A.toast(`⚽ You are in! Kick-off in ${mins(left('q'))}. Be outside then: the team bus picks you up where you are.`, 4.5); S.sign = 0; A.changed(); return; }
      case 'fblgo': if (m.re) S.backT = -1e9; if (NM.live && !NM.training) { NM.on(m); back(); return; } S.go = m; S.try = 0; return;
      case 'fbls': case 'fblev': NM.on(m); return;
      case 'fblend': { S.go = null; const seen = NM.match; NM.on(m); if (m.pay) A.paid(m); if (!seen) A.toast(m.why ? `⚽ Your match is over, ${m.s[m.t0]} - ${m.s[1 - m.t0]}. You did not play it, so there is no pay.` : `⚽ Your match is over, ${m.s[m.t0]} - ${m.s[1 - m.t0]}. ${N(m.pay)} paid.`, 5); if (m.up) A.promoted(m.up, TEAMS[Math.min(2, tm() + 1)][1]); return; }
      case 'fbloff': S.go = null; NM.on(m); gone(); return;
      case 'fbltrain': S.ask = null; if (!A.free()) { A.send({ a: 'stop' }); A.toast('Close everything first, then start the training again.', 3); return; } W.on = true; A.closePhone(); NM.train(m.k, m.ms, A.pitch()).then(ok => { if (!ok) A.toast('The training pitch did not open. Try again.', 3); A.changed(); }); return;
      case 'fblwait': NM.trained(m); return;
      case 'fbldone': NM.trained(m); if (m.up) A.promoted(m.up, TEAMS[Math.min(2, tm() + 1)][1]); return;
      case 'ok': if (S.join) { S.join = 0; A.hired(m.m, place()); return; } A.toast(m.m, 3.4); return;
      case 'err': S.join = S.sign = 0; S.ask = null; NM.trained(m); A.toast(m.m, 3.8); A.changed(); return; } }

  // the Football app: src/footballapp.js
  const view = T => footballView({ A, S, TEAMS, PER_DAY, DRILLS, clock, mins, left, trainDay, queued, prog, signUp, train, place }, T);
  return { S, W, view, on, tick, goal, menu, train, title, label, place, prog, rank, done, gone, left: drillsLeft, trainDay, queued, kickIn: () => mins(left(queued() ? 'q' : 'kick')), get me() { return S.me; } };
}
