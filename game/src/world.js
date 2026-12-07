// Backstreet Strikers — the match simulation.
// Owns the pitch geometry, the two teams, the ball, stamina, the clock and
// the score. No drawing happens here; render.js reads this state.

import { CONFIG } from './config.js';
import { makeRng, range, pick } from './random.js';

// How a player is controlled.
export const CONTROL = {
  HUMAN: 'human', // the keyboard drives the nearest player to the ball
  AI: 'ai',
};

// The phases a match moves through.
export const PHASE = {
  TITLE: 'title',
  KICKOFF: 'kickoff', // brief pause after a goal before play resumes
  PLAY: 'play',
  GOAL: 'goal', // the crowd is still cheering
  FULLTIME: 'fulltime',
};

// Roles, in a 5-a-side shape: one keeper, two defenders, two forwards.
const FORMATION = [
  { role: 'GK', x: 0.06, y: 0.5 },
  { role: 'DF', x: 0.28, y: 0.25 },
  { role: 'DF', x: 0.28, y: 0.75 },
  { role: 'FW', x: 0.55, y: 0.32 },
  { role: 'FW', x: 0.55, y: 0.68 },
];

function teamPlayers(team, rng) {
  const p = CONFIG.pitch;
  return FORMATION.map((slot, i) => {
    const home = team.attackRight;
    const fx = home ? slot.x : 1 - slot.x;
    return {
      id: `${team.short}-${i}`,
      team,
      role: slot.role,
      homeX: p.x + fx * p.width,
      homeY: p.y + slot.y * p.height,
      x: p.x + fx * p.width,
      y: p.y + slot.y * p.height,
      vx: 0,
      vy: 0,
      facing: home ? 0 : Math.PI, // radians; 0 is to the right
      stamina: 100,
      sprinting: false,
      gassed: false,
      // The keeper's number and the outfielders' numbers, for the shirts.
      number: i === 0 ? 1 : i + 1,
      // A little wobble so the crowd-facing idle animation is not in sync.
      bob: rng() * Math.PI * 2,
      // Seconds before this player may try another tackle.
      tackleCooldown: 0,
    };
  });
}

function makeCrowd(rng) {
  // One supporter per seat: a colour, a seat position and a cheer offset.
  // Seats ring the pitch on the top and bottom stands.
  const p = CONFIG.pitch;
  const fans = [];
  const palette = ['#ffd166', '#f4f1de', '#e07a5f', '#81b29a', '#f2cc8f', '#e63946', '#a8dadc'];
  for (let row = 0; row < CONFIG.crowdRows; row++) {
    for (let side = 0; side < 2; side++) {
      for (let i = 0; i < CONFIG.crowdPerRow; i++) {
        const t = (i + 0.5) / CONFIG.crowdPerRow;
        fans.push({
          x: p.x + 20 + t * (p.width - 40),
          y: side === 0 ? p.y - 34 - row * 16 : p.y + p.height + 34 + row * 16,
          color: pick(rng, palette),
          phase: rng() * Math.PI * 2,
          excite: 0, // rises on a goal, decays back to a murmur
        });
      }
    }
  }
  return fans;
}

// A fresh match. `seed` drives the crowd colours and the kickoff bounce.
export function createMatch(seed = 1) {
  const rng = makeRng(seed);
  const home = { ...CONFIG.home };
  const away = { ...CONFIG.away };
  const match = {
    seed,
    rng,
    phase: PHASE.TITLE,
    phaseTime: 0, // seconds spent in this phase
    clock: 0, // real seconds of play elapsed
    scoreHome: 0,
    scoreAway: 0,
    // The ball: x/y on the pitch, z its height above the ground, vz its lift.
    ball: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, lastTouch: null },
    players: [...teamPlayers(home, rng), ...teamPlayers(away, rng)],
    crowd: makeCrowd(rng),
    crowdExcite: 0,
    // Who has the ball, if anyone is dribbling it.
    carrier: null,
    // The last event shown on the banner, e.g. "GOAL! ALLEY CATS".
    banner: null,
    bannerTime: 0,
    goalScorer: null,
    // The human's controlled player (nearest to the ball, re-picked often).
    controlledId: null,
    // A pass in flight: the teammate it is aimed at.
    passTarget: null,
    // After a pass or a shot the passer cannot trap the ball for a moment:
    // without this a backwards pass is re-trapped by its own passer.
    trapShield: null,
    // Match log, newest last, for the result screen.
    events: [],
    winner: null,
    // The AI's rethink timer.
    aiTimer: 0,
  };
  resetPositions(match, true);
  match.ball.x = CONFIG.pitch.x + CONFIG.pitch.width / 2;
  match.ball.y = CONFIG.pitch.y + CONFIG.pitch.height / 2;
  return match;
}

// Put every player back on their formation spot (kickoff), ball at centre.
export function resetPositions(match, firstKickoff = false) {
  for (const player of match.players) {
    player.x = player.homeX;
    player.y = player.homeY;
    player.vx = 0;
    player.vy = 0;
    player.facing = player.team.attackRight ? 0 : Math.PI;
    if (firstKickoff) player.stamina = 100;
  }
  match.ball.x = CONFIG.pitch.x + CONFIG.pitch.width / 2;
  match.ball.y = CONFIG.pitch.y + CONFIG.pitch.height / 2;
  match.ball.z = 0;
  match.ball.vx = 0;
  match.ball.vy = 0;
  match.ball.vz = 0;
  match.carrier = null;
  match.passTarget = null;
  match.trapShield = null;
}

// Match minutes shown on the clock: the real clock scaled to 90 minutes.
export function clockMinutes(match) {
  return Math.min(CONFIG.matchMinutes, Math.floor((match.clock / CONFIG.matchSeconds) * CONFIG.matchMinutes));
}

export function clockText(match) {
  const m = clockMinutes(match);
  return `${String(m).padStart(2, '0')}:00`;
}

export function scoreText(match) {
  return `${match.scoreHome} - ${match.scoreAway}`;
}

export function isOver(match) {
  return match.phase === PHASE.FULLTIME;
}

// Start the match from the title screen.
export function startMatch(match) {
  match.phase = PHASE.KICKOFF;
  match.phaseTime = 0;
  match.clock = 0;
  match.scoreHome = 0;
  match.scoreAway = 0;
  match.events = [];
  match.winner = null;
  match.banner = null;
  resetPositions(match, true);
  giveKickoff(match, match.players[3]); // a home forward takes the kickoff
  match.events.push('Kickoff — Alley Cats to get us going.');
}

// The nearest player of a team to a point.
export function nearestPlayer(match, team, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const player of match.players) {
    if (player.team !== team) continue;
    const d = Math.hypot(player.x - x, player.y - y);
    if (d < bestD) {
      bestD = d;
      best = player;
    }
  }
  return best;
}

// Who should the human control? The nearest home player to the ball,
// unless the ball is loose and far away — then the nearest to the ball.
export function pickControlled(match) {
  const home = match.players.find((p) => p.team.short === CONFIG.home.short);
  const near = nearestPlayer(match, home.team, match.ball.x, match.ball.y);
  match.controlledId = near ? near.id : null;
  return near;
}

export function controlledPlayer(match) {
  return match.players.find((p) => p.id === match.controlledId) ?? null;
}

// The ball is loose when nobody is dribbling it and it is on the ground.
export function ballLoose(match) {
  return match.carrier === null && match.ball.z < 4;
}

function giveKickoff(match, taker) {
  match.carrier = taker;
  match.ball.x = taker.x;
  match.ball.y = taker.y;
  match.ball.vx = 0;
  match.ball.vy = 0;
  match.ball.vz = 0;
}

// A pass from the carrier toward a teammate: the ball travels on its own
// and the receiver traps it when it arrives. A pass beats chasing because
// the ball is faster than any player.
export function passBall(match, from, target) {
  if (!target || target === from) return false;
  const dx = target.x - from.x;
  const dy = target.y - from.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 30) return false;
  match.carrier = null;
  match.passTarget = target;
  match.trapShield = { id: from.id, time: 0.4 };
  match.ball.vx = (dx / dist) * CONFIG.passSpeed;
  match.ball.vy = (dy / dist) * CONFIG.passSpeed;
  match.ball.vz = 0;
  match.ball.lastTouch = from;
  return true;
}

// The teammate best placed to receive a pass: ahead of the carrier, in the
// direction the carrier faces, and not already marked tight.
export function bestPassTarget(match, from) {
  const mates = match.players.filter((p) => p.team === from.team && p !== from);
  let best = null;
  let bestScore = -Infinity;
  for (const mate of mates) {
    const dx = mate.x - from.x;
    const dy = mate.y - from.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 40) continue;
    // Ahead of the carrier scores higher; a backwards pass still counts,
    // but never to the keeper when an outfielder is free ahead.
    const ahead = Math.cos(from.facing) * dx + Math.sin(from.facing) * dy;
    let score = ahead / (dist + 40) + (mate.role === 'FW' ? 0.4 : 0);
    if (ahead < 0) score -= 0.8;
    if (mate.role === 'GK') score -= 0.6;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

// A shot at the goal the carrier's team is attacking. The ball rises, so a
// shot that clears the keeper still has to come down inside the mouth.
export function shootBall(match, from) {
  const p = CONFIG.pitch;
  const goalX = from.team.attackRight ? p.x + p.width : p.x;
  const goalY = p.y + p.height / 2 + range(match.rng, -CONFIG.pitch.goalWidth / 2 + 18, CONFIG.pitch.goalWidth / 2 - 18);
  const dx = goalX - from.x;
  const dy = goalY - from.y;
  const dist = Math.hypot(dx, dy);
  match.carrier = null;
  match.passTarget = null;
  match.trapShield = { id: from.id, time: 0.4 };
  match.ball.vx = (dx / dist) * CONFIG.shootSpeed;
  match.ball.vy = (dy / dist) * CONFIG.shootSpeed;
  match.ball.vz = CONFIG.shotLift;
  match.ball.lastTouch = from;
  from.stamina = Math.max(0, from.stamina - 6);
}

// The keeper dives at a shot heading for their goal.
function keeperDive(match, keeper, dt) {
  const p = CONFIG.pitch;
  const goalX = keeper.team.attackRight ? p.x : p.x + p.width;
  const ball = match.ball;
  const headingHere = keeper.team.attackRight ? ball.vx < -80 : ball.vx > 80;
  const nearGoal = Math.abs(ball.x - goalX) < 260;
  if (headingHere && nearGoal && ball.z < 60) {
    moveToward(match, keeper, ball.x, ball.y, CONFIG.sprintSpeed * 0.9, dt);
  } else {
    // Otherwise the keeper holds the goal line, shuffling with the ball.
    const targetY = p.y + p.height / 2 + (ball.y - (p.y + p.height / 2)) * 0.35;
    moveToward(match, keeper, goalX + (keeper.team.attackRight ? -28 : 28), targetY, CONFIG.walkSpeed * 0.8, dt);
  }
}

// Steer a player toward a point at a speed, facing the way they move.
function moveToward(match, player, tx, ty, speed, dt) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) {
    player.vx = 0;
    player.vy = 0;
    return;
  }
  const capped = Math.min(speed, dist / Math.max(dt, 0.001));
  player.vx = (dx / dist) * capped;
  player.vy = (dy / dist) * capped;
  player.facing = Math.atan2(dy, dx);
}

// One AI player's decision for this think tick.
function aiDecide(match, player, dt) {
  const ball = match.ball;
  const p = CONFIG.pitch;
  const ownGoalX = player.team.attackRight ? p.x : p.x + p.width;
  const attackGoalX = player.team.attackRight ? p.x + p.width : p.x;
  const speed = player.gassed ? CONFIG.walkSpeed * 0.75 : CONFIG.walkSpeed;

  if (player.role === 'GK') {
    keeperDive(match, player, dt);
    return;
  }

  if (match.carrier === player) {
    // I have the ball: drive at goal, but pass when a teammate is free
    // ahead — a shaped move beats dribbling into a press.
    const mate = bestPassTarget(match, player);
    const distToGoal = Math.abs(attackGoalX - player.x);
    const foeTeam = player.team.short === CONFIG.home.short ? CONFIG.away : CONFIG.home;
    const foe = match.players.find((q) => q.team.short === foeTeam.short);
    const nearestFoe = nearestPlayer(match, foe.team, player.x, player.y);
    const foeClose = nearestFoe && Math.hypot(nearestFoe.x - player.x, nearestFoe.y - player.y) < 70;
    if (distToGoal < 220) {
      shootBall(match, player);
      return;
    }
    if (mate && foeClose && match.rng() < 0.7) {
      passBall(match, player, mate);
      return;
    }
    moveToward(match, player, attackGoalX, p.y + p.height / 2 + (player.y - (p.y + p.height / 2)) * 0.3, speed, dt);
    return;
  }

  const myTeamHasIt = match.carrier !== null && match.carrier.team === player.team;
  if (myTeamHasIt) {
    // Off the ball: get open — push up into space ahead of the carrier.
    const carrier = match.carrier;
    const upfield = player.team.attackRight ? 1 : -1;
    const tx = Math.min(p.x + p.width - 40, Math.max(p.x + 40, carrier.x + upfield * CONFIG.supportDistance * (player.role === 'FW' ? 1 : 0.4)));
    const ty = Math.min(p.y + p.height - 30, Math.max(p.y + 30, player.homeY + (carrier.y - player.homeY) * 0.4));
    moveToward(match, player, tx, ty, speed * 0.85, dt);
    return;
  }

  // Defending: the nearest outfielder presses the ball, the rest drop
  // between the ball and their own goal.
  const presser = nearestPlayer(match, player.team, ball.x, ball.y);
  if (presser === player && Math.hypot(ball.x - player.x, ball.y - player.y) < CONFIG.pressRadius) {
    moveToward(match, player, ball.x, ball.y, player.gassed ? speed : CONFIG.sprintSpeed * 0.85, dt);
    player.sprinting = true;
  } else {
    const gx = ownGoalX;
    const tx = ball.x + (gx - ball.x) * 0.35 + (player.homeX - ball.x) * 0.25;
    const ty = ball.y + (player.homeY - ball.y) * 0.35;
    moveToward(match, player, tx, ty, speed * 0.8, dt);
    player.sprinting = false;
  }
}

// A tackle attempt: a defender close to the carrier can win the ball, but
// the chance is a per-second rate — a tackle every step would steal the
// ball the instant anyone got close — and each defender needs a beat
// before they can try again.
function tryTackle(match, defender, dt) {
  const carrier = match.carrier;
  if (!carrier || carrier.team === defender.team) return;
  if (defender.tackleCooldown > 0) return;
  const d = Math.hypot(defender.x - carrier.x, defender.y - carrier.y);
  if (d < CONFIG.tackleRadius && match.rng() < 1.1 * dt) {
    match.carrier = defender;
    match.ball.lastTouch = defender;
    match.passTarget = null;
    defender.tackleCooldown = 0.8;
  }
}

// Score a goal: the crowd erupts, the banner goes up, play pauses.
function scoreGoal(match, scoringTeam) {
  if (scoringTeam.short === CONFIG.home.short) match.scoreHome++;
  else match.scoreAway++;
  match.goalScorer = match.ball.lastTouch;
  match.phase = PHASE.GOAL;
  match.phaseTime = 0;
  match.banner = `GOAL! ${scoringTeam.name}`;
  match.bannerTime = 0;
  match.crowdExcite = 1;
  for (const fan of match.crowd) fan.excite = 0.6 + match.rng() * 0.4;
  const scorer = match.goalScorer ? ` — ${match.goalScorer.team.short} #${match.goalScorer.number}` : '';
  match.events.push(`${clockText(match)} GOAL ${scoringTeam.name}${scorer}. ${scoreText(match)}.`);
  match.carrier = null;
  match.passTarget = null;
}

function endMatch(match) {
  match.phase = PHASE.FULLTIME;
  match.phaseTime = 0;
  match.carrier = null;
  match.ball.vx = 0;
  match.ball.vy = 0;
  match.ball.vz = 0;
  if (match.scoreHome > match.scoreAway) match.winner = CONFIG.home;
  else if (match.scoreAway > match.scoreHome) match.winner = CONFIG.away;
  else match.winner = null; // a draw
  match.events.push(`Full time — ${scoreText(match)}.`);
}

// One simulation step, dt in seconds.
export function stepMatch(match, input, dt) {
  match.phaseTime += dt;
  if (match.banner) match.bannerTime += dt;

  // The crowd's excitement always decays back to a murmur.
  match.crowdExcite = Math.max(0, match.crowdExcite - dt * 0.25);
  for (const fan of match.crowd) fan.excite = Math.max(0, fan.excite - dt * 0.2);

  if (match.phase === PHASE.TITLE || match.phase === PHASE.FULLTIME) {
    idleDrift(match, dt);
    return;
  }

  if (match.phase === PHASE.KICKOFF) {
    if (match.phaseTime > 0.9) {
      match.phase = PHASE.PLAY;
      match.phaseTime = 0;
    }
    idleDrift(match, dt);
    return;
  }

  if (match.phase === PHASE.GOAL) {
    // The ball is dead; players jog back while the crowd cheers.
    if (match.phaseTime > 2.2) {
      resetPositions(match);
      const conceding = match.scoreHome > match.scoreAway ? CONFIG.away : CONFIG.home;
      const taker = match.players.find((p) => p.team.short === conceding.short && p.role === 'FW');
      giveKickoff(match, taker);
      match.phase = PHASE.KICKOFF;
      match.phaseTime = 0;
      match.banner = null;
    }
    idleDrift(match, dt);
    return;
  }

  // ---- PLAY ----
  match.clock += dt;
  if (match.clock >= CONFIG.matchSeconds || match.scoreHome >= CONFIG.mercyGoals || match.scoreAway >= CONFIG.mercyGoals) {
    endMatch(match);
    return;
  }

  // Human input drives the controlled player.
  const controlled = controlledPlayer(match) ?? pickControlled(match);
  if (controlled) driveHuman(match, controlled, input, dt);

  // The AI rethinks on a timer; between thinks it keeps its last heading.
  match.aiTimer -= dt;
  if (match.aiTimer <= 0) {
    match.aiTimer = CONFIG.aiThinkSeconds;
    for (const player of match.players) {
      if (player.team.short === CONFIG.home.short && player === controlled) continue;
      aiDecide(match, player, dt);
    }
  }

  // Move every player, clamped to the pitch (keepers stay near goal).
  for (const player of match.players) {
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    const p = CONFIG.pitch;
    const margin = player.role === 'GK' ? 60 : 18;
    player.x = Math.min(p.x + p.width - margin + (player.role === 'GK' ? 60 : 0), Math.max(p.x + margin - (player.role === 'GK' ? 60 : 0), player.x));
    player.y = Math.min(p.y + p.height - 16, Math.max(p.y + 16, player.y));
    // Stamina: sprinting drains, everything else refills.
    if (player.sprinting && (Math.abs(player.vx) > 10 || Math.abs(player.vy) > 10)) {
      player.stamina = Math.max(0, player.stamina - CONFIG.staminaDrain * dt);
    } else {
      player.stamina = Math.min(100, player.stamina + CONFIG.staminaRegen * dt);
    }
    if (player.stamina <= CONFIG.gassedAt) player.gassed = true;
    if (player.stamina > 55) player.gassed = false;
    player.bob += dt * 6;
    if (player.tackleCooldown > 0) player.tackleCooldown -= dt;
    // Defenders near the carrier try a tackle.
    if (match.carrier && player.team !== match.carrier.team) tryTackle(match, player, dt);
  }

  // The ball follows its carrier, or flies free.
  const ball = match.ball;
  if (match.carrier) {
    ball.x = match.carrier.x + Math.cos(match.carrier.facing) * 20;
    ball.y = match.carrier.y + Math.sin(match.carrier.facing) * 20;
    ball.z = 0;
    ball.vx = 0;
    ball.vy = 0;
    ball.vz = 0;
  } else {
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    const keep = Math.exp(-CONFIG.ballFriction * dt);
    ball.vx *= keep;
    ball.vy *= keep;
    ball.z += ball.vz * dt;
    ball.vz -= CONFIG.gravity * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
    if (Math.hypot(ball.vx, ball.vy) < CONFIG.ballStopSpeed) {
      ball.vx = 0;
      ball.vy = 0;
    }
    // A free ball bounces off the pitch walls, except through a goal mouth.
    const p = CONFIG.pitch;
    const inMouth = Math.abs(ball.y - (p.y + p.height / 2)) < CONFIG.pitch.goalWidth / 2;
    if (ball.x - CONFIG.ballRadius < p.x) {
      if (inMouth && ball.z < 40) checkGoal(match, CONFIG.away);
      else {
        ball.x = p.x + CONFIG.ballRadius;
        ball.vx = Math.abs(ball.vx) * 0.6;
      }
    }
    if (ball.x + CONFIG.ballRadius > p.x + p.width) {
      if (inMouth && ball.z < 40) checkGoal(match, CONFIG.home);
      else {
        ball.x = p.x + p.width - CONFIG.ballRadius;
        ball.vx = -Math.abs(ball.vx) * 0.6;
      }
    }
    if (ball.y - CONFIG.ballRadius < p.y) {
      ball.y = p.y + CONFIG.ballRadius;
      ball.vy = Math.abs(ball.vy) * 0.6;
    }
    if (ball.y + CONFIG.ballRadius > p.y + p.height) {
      ball.y = p.y + p.height - CONFIG.ballRadius;
      ball.vy = -Math.abs(ball.vy) * 0.6;
    }
  }

  // A loose ball is trapped by the nearest player who reaches it — anyone
  // but the passer, who is shielded for a moment after their own pass.
  if (match.trapShield) {
    match.trapShield.time -= dt;
    if (match.trapShield.time <= 0) match.trapShield = null;
  }
  if (ballLoose(match)) {
    for (const player of match.players) {
      if (match.trapShield && player.id === match.trapShield.id) continue;
      const d = Math.hypot(player.x - ball.x, player.y - ball.y);
      if (d < CONFIG.trapRadius) {
        match.carrier = player;
        match.passTarget = null;
        break;
      }
    }
  }

  // The human's controlled player is re-picked when the ball changes hands.
  if (match.carrier === null || match.carrier.team.short !== CONFIG.home.short) {
    pickControlled(match);
  }
}

// A ball crossing the line inside the mouth is a goal for the team
// attacking that end. Called once per crossing (the phase change stops it).
function checkGoal(match, scoringTeam) {
  if (match.phase !== PHASE.PLAY) return;
  scoreGoal(match, scoringTeam);
}

// The human drives the nearest home player: WASD/arrows to run, Shift to
// sprint, Space/J to pass, K or a mouse click to shoot toward the goal
// (or toward the mouse when aiming wide), click a teammate to pass to them.
function driveHuman(match, player, input, dt) {
  const p = CONFIG.pitch;
  let mx = 0;
  let my = 0;
  if (input.left) mx -= 1;
  if (input.right) mx += 1;
  if (input.up) my -= 1;
  if (input.down) my += 1;
  const moving = mx !== 0 || my !== 0;
  const wantSprint = input.sprint && !player.gassed && player.stamina > 0;
  const speed = wantSprint ? CONFIG.sprintSpeed : CONFIG.walkSpeed;
  player.sprinting = wantSprint && moving;
  if (moving) {
    const len = Math.hypot(mx, my);
    player.vx = (mx / len) * speed;
    player.vy = (my / len) * speed;
    player.facing = Math.atan2(my, mx);
  } else {
    player.vx = 0;
    player.vy = 0;
  }

  if (match.carrier !== player) return;

  // Pass: to the teammate the mouse is over, else the best one ahead.
  if (input.passPressed) {
    const clicked = input.clickedMate ? match.players.find((q) => q.id === input.clickedMate) : null;
    const target = clicked && clicked.team === player.team ? clicked : bestPassTarget(match, player);
    passBall(match, player, target);
    return;
  }
  // Shoot: at the goal, or toward the mouse when the player is aiming.
  if (input.shootPressed) {
    if (input.aimX !== null && input.aimY !== null) {
      const dx = input.aimX - player.x;
      const dy = input.aimY - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 60) {
        match.carrier = null;
        match.passTarget = null;
        match.trapShield = { id: player.id, time: 0.4 };
        match.ball.vx = (dx / dist) * CONFIG.shootSpeed;
        match.ball.vy = (dy / dist) * CONFIG.shootSpeed;
        match.ball.vz = CONFIG.shotLift;
        match.ball.lastTouch = player;
        player.stamina = Math.max(0, player.stamina - 6);
        return;
      }
    }
    shootBall(match, player);
  }
}

// Players idle on the title screen and during breaks: a gentle sway.
function idleDrift(match, dt) {
  for (const player of match.players) {
    player.bob += dt * 2;
    player.vx = 0;
    player.vy = 0;
  }
}
