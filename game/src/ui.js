// Backstreet Strikers — menus, the result screen and the HUD text.
// The in-world scoreboard and clock live in render.js; this file draws the
// screens that sit above the game: the title, the half-time-free full-time
// result, and the goal-scorer line under a goal banner.

import { CONFIG } from './config.js';
import { scoreText, clockText, PHASE } from './world.js';

// A dim panel with a title and lines of text, centred on the screen.
function panel(ctx, title, lines, accent) {
  const w = 680;
  const h = 120 + lines.length * 34;
  const x = (CONFIG.viewWidth - w) / 2;
  const y = (CONFIG.viewHeight - h) / 2;
  ctx.fillStyle = 'rgba(8,10,14,0.88)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = accent;
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(title, CONFIG.viewWidth / 2, y + 52);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  lines.forEach((line, i) => {
    ctx.fillText(line, CONFIG.viewWidth / 2, y + 108 + i * 34);
  });
}

export function drawTitle(ctx, match) {
  panel(ctx, 'BACKSTREET STRIKERS', [
    `${CONFIG.home.name}  vs  ${CONFIG.away.name} — 5-a-side, ${CONFIG.matchMinutes} minutes on the clock`,
    'First to 5 goals wins early. Sprinting drains stamina — pass, don’t chase.',
    'Press ENTER or click to kick off.',
  ], '#ffd166');
}

export function drawResult(ctx, match) {
  const title = match.winner ? `${match.winner.name} WIN!` : 'DRAW!';
  const lines = [
    `${CONFIG.home.name} ${scoreText(match)} ${CONFIG.away.name}`,
    match.winner
      ? `${match.winner.name} take the yard.`
      : 'Honours even on the backstreet — nobody goes home beaten.',
    ...match.events.slice(-3),
    'Press ENTER to play again.',
  ];
  panel(ctx, title, lines, match.winner ? match.winner.color : '#ffd166');
}

// The small line under the scoreboard while a goal is being celebrated.
export function drawGoalLine(ctx, match) {
  if (match.phase !== PHASE.GOAL || !match.goalScorer) return;
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  // The dark band between the top stand and the pitch keeps the line clear
  // of the crowd dots and the scoreboard.
  ctx.fillText(
    `#${match.goalScorer.number} ${match.goalScorer.team.name} — ${clockText(match)}`,
    CONFIG.viewWidth / 2,
    96,
  );
}
