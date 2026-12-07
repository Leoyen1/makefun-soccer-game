// Backstreet Strikers — staged scenes for screenshots.
// The page reads ?shot=<name>&seed=1 and puts the match into a chosen
// moment before the first frame, so screenshots are real renders of the
// game's own code in a reproducible state. No scene edits the game files.

import { CONFIG } from './config.js';
import { PHASE, resetPositions, clockText } from './world.js';

// Place a player at a fraction of the pitch (fx, fy in 0..1).
function place(player, fx, fy) {
  const p = CONFIG.pitch;
  player.x = p.x + fx * p.width;
  player.y = p.y + fy * p.height;
  player.vx = 0;
  player.vy = 0;
}

function spreadOut(match, spots) {
  // spots: one [fx, fy] per player, in team order (home first, then away).
  match.players.forEach((player, i) => {
    const spot = spots[i % spots.length];
    place(player, spot[0], spot[1]);
    player.facing = player.team.attackRight ? 0 : Math.PI;
  });
}

const OPEN_PLAY = [
  [0.08, 0.5], [0.3, 0.22], [0.3, 0.78], [0.52, 0.3], [0.55, 0.66],
  [0.92, 0.5], [0.7, 0.25], [0.7, 0.75], [0.48, 0.45], [0.45, 0.62],
];

// The cover: a match in full flow — the Cats building an attack, the ball
// at a forward's feet, both goals visible, scoreboard 1-0, clock running.
function stageCover(match) {
  match.phase = PHASE.PLAY;
  match.phaseTime = 0;
  match.clock = (34 / CONFIG.matchMinutes) * CONFIG.matchSeconds;
  match.scoreHome = 1;
  match.scoreAway = 0;
  spreadOut(match, OPEN_PLAY);
  const forward = match.players[3];
  forward.facing = 0;
  match.carrier = forward;
  match.ball.x = forward.x + 20;
  match.ball.y = forward.y;
  match.ball.z = 0;
  match.controlledId = forward.id;
  match.events.push('12:00 GOAL ALLEY CATS — #10. 1 - 0.');
}

// A shot on goal: the ball rising toward the Blues' goal, their keeper
// diving, the crowd on its feet.
function stageShotOnGoal(match) {
  match.phase = PHASE.PLAY;
  match.phaseTime = 0;
  match.clock = (68 / CONFIG.matchMinutes) * CONFIG.matchSeconds;
  match.scoreHome = 2;
  match.scoreAway = 1;
  spreadOut(match, [
    [0.1, 0.5], [0.32, 0.2], [0.3, 0.8], [0.72, 0.42], [0.6, 0.7],
    [0.9, 0.5], [0.68, 0.3], [0.72, 0.72], [0.78, 0.5], [0.62, 0.35],
  ]);
  const striker = match.players[3];
  match.ball.x = striker.x + 90;
  match.ball.y = striker.y - 12;
  match.ball.z = 42;
  match.ball.vx = 620;
  match.ball.vy = -30;
  match.ball.vz = 90;
  match.ball.lastTouch = striker;
  match.carrier = null;
  match.crowdExcite = 0.7;
  for (const fan of match.crowd) fan.excite = 0.4 + match.rng() * 0.4;
  match.controlledId = striker.id;
  match.events.push('68:00 — the Cats lead 2 - 1, and #10 is through.');
}

// The moment after a goal: the banner is up, the crowd is jumping, the
// scorer's teammates run to celebrate.
function stageCelebration(match) {
  match.phase = PHASE.GOAL;
  match.phaseTime = 0.6;
  match.clock = (57 / CONFIG.matchMinutes) * CONFIG.matchSeconds;
  match.scoreHome = 2;
  match.scoreAway = 1;
  spreadOut(match, [
    [0.12, 0.5], [0.3, 0.25], [0.32, 0.75], [0.62, 0.45], [0.55, 0.6],
    [0.9, 0.5], [0.7, 0.3], [0.68, 0.7], [0.6, 0.4], [0.75, 0.62],
  ]);
  const scorer = match.players[4];
  match.goalScorer = scorer;
  match.banner = 'GOAL! ALLEY CATS';
  match.bannerTime = 0.6;
  match.ball.x = CONFIG.pitch.x + CONFIG.pitch.width - 10;
  match.ball.y = CONFIG.pitch.y + CONFIG.pitch.height / 2;
  match.ball.z = 0;
  match.crowdExcite = 1;
  for (const fan of match.crowd) fan.excite = 0.6 + match.rng() * 0.4;
  match.events.push('57:00 GOAL ALLEY CATS — #11. 2 - 1.');
}

// Full time: the result screen over a finished match.
function stageFulltime(match) {
  match.phase = PHASE.FULLTIME;
  match.phaseTime = 0;
  match.clock = CONFIG.matchSeconds;
  match.scoreHome = 3;
  match.scoreAway = 2;
  match.winner = CONFIG.home;
  spreadOut(match, OPEN_PLAY);
  match.ball.x = CONFIG.pitch.x + CONFIG.pitch.width / 2;
  match.ball.y = CONFIG.pitch.y + CONFIG.pitch.height / 2;
  match.events.push('12:00 GOAL ALLEY CATS — #10. 1 - 0.');
  match.events.push('41:00 GOAL DOCKSIDE BLUES — #9. 1 - 1.');
  match.events.push('57:00 GOAL ALLEY CATS — #11. 2 - 1.');
  match.events.push('73:00 GOAL DOCKSIDE BLUES — #10. 2 - 2.');
  match.events.push('88:00 GOAL ALLEY CATS — #10. 3 - 2.');
  match.events.push(`Full time — ${match.scoreHome} - ${match.scoreAway}.`);
}

const SCENES = {
  cover: stageCover,
  shot: stageShotOnGoal,
  celebration: stageCelebration,
  fulltime: stageFulltime,
};

// The scene names the page accepts in ?shot=.
export const SHOT_NAMES = Object.keys(SCENES);

// Put `match` into the named scene. Returns the scene name, or null when
// the name is unknown (the caller then runs the title screen).
export function stageShot(match, name) {
  const stage = SCENES[name];
  if (!stage) return null;
  resetPositions(match);
  stage(match);
  return name;
}

// The clock text a staged scene shows, for the screenshot log.
export { clockText };
