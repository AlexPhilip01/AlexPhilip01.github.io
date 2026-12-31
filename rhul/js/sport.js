// Watching the games: where the ball is, what the score is, and three places to watch from. The players, the teams and the results are invented by the simulation as it runs.
import { clamp } from './util.js';
const PT = ['0', '15', '30', '40'], ORD = ['', '1st', '2nd', '3rd', '4th'];
export const pointsText = p => p[0] >= 3 && p[1] >= 3 ? (p[0] === p[1] ? 'Deuce' : 'Advantage ' + (p[0] > p[1] ? 'near end' : 'far end')) : PT[Math.min(3, p[0])] + '–' + PT[Math.min(3, p[1])];
export function buildSport({ tennis, football, gridiron, terrain }) {
  const S = { on: null, view: 'side', game: 0, x: null };
  const spots = {
    tennis: { views: { side: [21, 0.30], ball: [11, 0.26], above: [30, 1.15] }, at() { const g = tennis.state.games[S.game % tennis.state.games.length], b = g.ball, [x, z] = g.court.at(S.view === 'ball' ? b.a : b.a * 0.25, S.view === 'ball' ? b.b : 0); return [x, z, 1.1, Math.atan2(g.court.v[0], g.court.v[1])]; },
      text() { const g = tennis.state.games[S.game % tennis.state.games.length], two = g.who[0].length > 1; return { title: two ? 'Doubles' : 'Singles', score: `Games ${g.games[0]}–${g.games[1]}, ${pointsText(g.pts)}`, more: g.phase === 'rally' ? 'Rally: ' + g.shots + (g.shots === 1 ? ' stroke' : ' strokes') : g.phase === 'dead' ? g.why || 'Point over' : 'Between points' }; } },
    football: { views: { side: [46, 0.34], ball: [19, 0.28], above: [62, 1.1] }, at() { const p = football.state.pitch, b = football.state.ball, k = S.view === 'ball' ? 1 : 0.6, [x, z] = p.at(b.a * k, b.b * (S.view === 'ball' ? 1 : 0.25)); return [x, z, 0.8, Math.atan2(p.v[0], p.v[1])]; },
      text() { const s = football.state, m = Math.floor(s.time / 60); return { title: 'Football', score: `Red ${s.score[0]}–${s.score[1]} Blue`, more: (s.net > 0 ? 'Goal! ' : '') + (m ? m + ' min played' : 'Just started') + ` · ${s.shots} ${s.shots === 1 ? 'shot' : 'shots'}, ${s.saves} saved` }; } },
    gridiron: { views: { side: [44, 0.34], ball: [18, 0.28], above: [58, 1.1] }, at() { const s = gridiron.state, b = gridiron.ball, hold = s.phase === 'huddle' || s.phase === 'whistle', a = S.view === 'ball' ? b.a : hold ? s.los : b.a, [x, z] = gridiron.at(a, S.view === 'ball' ? b.b : b.b * 0.4), o = gridiron.at(a, S.view === 'ball' ? b.b + 1 : b.b * 0.4 + 1); return [x, z, 0.9, Math.atan2(o[0] - x, o[1] - z)]; },
      text() { const s = gridiron.state, to = Math.max(1, Math.round(Math.abs(s.need - s.los) / 0.9144)), team = s.off ? 'White' : 'Purple'; return { title: 'American football', score: `Touchdowns: Purple ${s.scores[0]}–${s.scores[1]} White`, more: s.phase === 'whistle' && s.score ? 'Touchdown!' : `${team} have the ball, ${ORD[s.down] || s.down + 'th'} down and ${to}` + (s.phase === 'huddle' ? ', in the huddle' : '') }; } }
  };
  return { S, has: k => !!spots[k] && ({ tennis: tennis.state, football: football.state, gridiron: gridiron.state })[k], text: k => spots[k].text(), names: { side: 'Side line', ball: 'Follow the ball', above: 'From above' },
    start(k, orbit) { S.on = k; S.x = null; this.look(S.view, orbit); }, stop() { S.on = null; },
    look(v, orbit) { S.view = v; const q = spots[S.on], [d, p] = q.views[v], a = q.at(); orbit.dist = d; orbit.pitch = p; orbit.lift = 0.4; if (v !== 'above' || S.x === null) orbit.yaw = a[3]; orbit.auto = false; orbit.idle = -1e9; },
    // the camera turns with the play as a spectator's head does: not at once, and not for every touch
    follow(dt, orbit) { if (!S.on) return; const a = spots[S.on].at(), y = terrain.surface(a[0], a[1]) + a[2]; if (S.x === null) { S.x = a[0]; S.z = a[1]; } const k = 1 - Math.exp(-dt * (S.view === 'ball' ? 2.6 : 1.5)); S.x += (a[0] - S.x) * k; S.z += (a[1] - S.z) * k; orbit.target.set(S.x, y, S.z); orbit.auto = false; orbit.idle = -1e9; },
    next() { S.game = (S.game + 1) % Math.max(1, tennis.state.games.length); S.x = null; } };
  void clamp;
}
