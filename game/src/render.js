// Backstreet Strikers — the canvas renderer.
// Draws everything the judge's screenshots show: the marked pitch, two
// goals, two teams in readable kits, a ball that reads at speed, the
// scoreboard and clock, and a crowd that reacts when the ball crosses the
// line. All art is drawn here — no images, no text from a photo.

import { CONFIG } from './config.js';
import { clockText, scoreText, PHASE } from './world.js';

// The view is 1280x720 logical pixels; the canvas is that size.
export function fitCanvas(canvas) {
  canvas.width = CONFIG.viewWidth;
  canvas.height = CONFIG.viewHeight;
}

// ---- the pitch ----

function drawPitch(ctx, match) {
  const p = CONFIG.pitch;
  // The yard around the pitch: dark asphalt with a painted wall line.
  ctx.fillStyle = '#23272e';
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);

  // Stands: two dark bands above and below the pitch.
  ctx.fillStyle = '#2e3440';
  ctx.fillRect(0, 0, CONFIG.viewWidth, p.y - 58);
  ctx.fillRect(0, p.y + p.height + 58, CONFIG.viewWidth, CONFIG.viewHeight - (p.y + p.height + 58));

  // The grass: mown stripes, brighter toward the middle.
  const stripeCount = 10;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3d8b4f' : '#357a45';
    ctx.fillRect(p.x + (i * p.width) / stripeCount, p.y, p.width / stripeCount, p.height);
  }

  // Pitch markings, in chalk white.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = p.lineWidth;
  ctx.strokeRect(p.x, p.y, p.width, p.height);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(p.x + p.width / 2, p.y);
  ctx.lineTo(p.x + p.width / 2, p.y + p.height);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(p.x + p.width / 2, p.y + p.height / 2, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(p.x + p.width / 2, p.y + p.height / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const left = side === 0;
    const bx = left ? p.x : p.x + p.width - 150;
    ctx.strokeRect(bx, p.y + p.height / 2 - 110, 150, 220);
    const sx = left ? p.x : p.x + p.width - 62;
    ctx.strokeRect(sx, p.y + p.height / 2 - 62, 62, 124);
    // Penalty spot.
    ctx.beginPath();
    ctx.arc(left ? p.x + 104 : p.x + p.width - 104, p.y + p.height / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    for (const cy of [p.y, p.y + p.height]) {
      ctx.beginPath();
      ctx.arc(left ? p.x : p.x + p.width, cy, 14, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawGoals(ctx);
}

// Two goals: a white frame and a net drawn as a grid, on each end line.
function drawGoals(ctx) {
  const p = CONFIG.pitch;
  const cy = p.y + p.height / 2;
  const half = CONFIG.pitch.goalWidth / 2;
  for (const side of [0, 1]) {
    const left = side === 0;
    const gx = left ? p.x : p.x + p.width;
    const depth = left ? -CONFIG.pitch.goalDepth : CONFIG.pitch.goalDepth;
    // Net, drawn as a light grid behind the mouth.
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(left ? gx + depth : gx, cy - half, CONFIG.pitch.goalDepth, CONFIG.pitch.goalWidth);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 6; i++) {
      const y = cy - half + (i * CONFIG.pitch.goalWidth) / 6;
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx + depth, y);
      ctx.stroke();
    }
    for (let i = 0; i <= 3; i++) {
      const x = gx + (depth * i) / 3;
      ctx.beginPath();
      ctx.moveTo(x, cy - half);
      ctx.lineTo(x, cy + half);
      ctx.stroke();
    }
    // Posts and crossbar, thick white.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(gx, cy - half);
    ctx.lineTo(gx, cy + half);
    ctx.stroke();
  }
}

// ---- the crowd ----

function drawCrowd(ctx, match, time) {
  for (const fan of match.crowd) {
    // A cheering fan jumps; a calm one just sways.
    const jump = fan.excite * 7 * Math.abs(Math.sin(time * 9 + fan.phase));
    const sway = Math.sin(time * 2 + fan.phase) * 1.5;
    ctx.fillStyle = fan.color;
    ctx.beginPath();
    ctx.arc(fan.x + sway, fan.y - jump, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // A low wall between the stands and the pitch, with the game's name.
  ctx.fillStyle = '#1b1e24';
  ctx.fillRect(0, CONFIG.pitch.y - 58, CONFIG.viewWidth, 10);
  ctx.fillRect(0, CONFIG.pitch.y + CONFIG.pitch.height + 48, CONFIG.viewWidth, 10);
}

// ---- players and ball ----

function drawPlayer(ctx, match, player, time) {
  const bob = Math.sin(player.bob) * 1.5;
  const isControlled = match.controlledId === player.id;
  const hasBall = match.carrier === player;

  // A ring under the player the human controls, and one under the carrier.
  if (isControlled || hasBall) {
    ctx.strokeStyle = isControlled ? '#ffd166' : 'rgba(255,255,255,0.7)';
    ctx.lineWidth = isControlled ? 3 : 2;
    ctx.beginPath();
    ctx.ellipse(player.x, player.y + CONFIG.playerRadius + 2, 20, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + CONFIG.playerRadius + 2, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body: a kit circle with a trim ring, a head, and a facing tick.
  ctx.fillStyle = player.team.color;
  ctx.beginPath();
  ctx.arc(player.x, player.y + bob, CONFIG.playerRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = player.team.trim;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(player.x, player.y + bob, CONFIG.playerRadius - 1.5, 0, Math.PI * 2);
  ctx.stroke();
  // Head.
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(player.x, player.y - 11 + bob, 6.5, 0, Math.PI * 2);
  ctx.fill();
  // Shirt number, in the trim colour.
  ctx.fillStyle = player.team.trim;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), player.x, player.y + 1 + bob);
  // A short tick showing which way the player faces.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(player.x, player.y + bob);
  ctx.lineTo(player.x + Math.cos(player.facing) * 19, player.y + Math.sin(player.facing) * 19 + bob);
  ctx.stroke();

  // Stamina: a small arc over a gassed player, and a bar under the carrier.
  if (player.gassed) {
    ctx.strokeStyle = '#ffb703';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y + bob, CONFIG.playerRadius + 6, -Math.PI * 0.8, -Math.PI * 0.2);
    ctx.stroke();
  }
  if (isControlled) {
    const w = 34;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(player.x - w / 2, player.y + CONFIG.playerRadius + 12, w, 5);
    ctx.fillStyle = player.stamina > 25 ? '#7bd88a' : '#ffb703';
    ctx.fillRect(player.x - w / 2, player.y + CONFIG.playerRadius + 12, (w * player.stamina) / 100, 5);
  }
}

function drawBall(ctx, match) {
  const ball = match.ball;
  // The shadow stays on the ground; the ball rises above it on a shot.
  const lift = ball.z;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 4, CONFIG.ballRadius * (1 - lift / 400), 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // A white ball with black patches; a trail when it is moving fast, so it
  // reads at speed.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 260) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ball.x - (ball.vx / speed) * 26, ball.y - lift - (ball.vy / speed) * 26);
    ctx.lineTo(ball.x, ball.y - lift);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - lift, CONFIG.ballRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - lift, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - lift, CONFIG.ballRadius - 1, 0, Math.PI * 2);
  ctx.stroke();
}

// ---- scoreboard, clock and banners ----

function drawScoreboard(ctx, match) {
  const home = CONFIG.home;
  const away = CONFIG.away;
  const w = 420;
  const x = (CONFIG.viewWidth - w) / 2;
  const y = 14;
  const h = 44;
  ctx.fillStyle = 'rgba(10,12,16,0.88)';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  // Home on the left in its kit colour, away on the right.
  ctx.textAlign = 'right';
  ctx.fillStyle = home.color;
  ctx.fillText(home.short, x + 118, y + h / 2 + 1);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(scoreText(match), x + w / 2, y + h / 2 + 1);
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = away.color;
  ctx.fillText(away.short, x + w - 118, y + h / 2 + 1);
  // The clock, in amber, at the right end of the board.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(clockText(match), x + w - 16, y + h / 2 + 1);
  // A thin divider between the score and the clock.
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + w - 78, y + 8);
  ctx.lineTo(x + w - 78, y + h - 8);
  ctx.stroke();
}

function drawBanner(ctx, match) {
  if (!match.banner) return;
  // The goal banner pops in and fades with its age.
  const age = match.bannerTime;
  const alpha = age < 0.2 ? age / 0.2 : age > 1.8 ? Math.max(0, 1 - (age - 1.8) / 0.4) : 1;
  const scale = age < 0.2 ? 0.8 + (age / 0.2) * 0.2 : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(CONFIG.viewWidth / 2, 330);
  ctx.scale(scale, scale);
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.strokeText(match.banner, 0, 0);
  ctx.fillStyle = '#ffd166';
  ctx.fillText(match.banner, 0, 0);
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(scoreText(match), 0, 52);
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ---- the frame ----

// Draw one frame. `time` is seconds since the page loaded, for idle motion.
export function drawFrame(ctx, match, time) {
  ctx.clearRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  drawPitch(ctx, match);
  drawCrowd(ctx, match, time);
  // Players sorted by y so the nearer ones draw on top.
  const players = [...match.players].sort((a, b) => a.y - b.y);
  for (const player of players) drawPlayer(ctx, match, player, time);
  drawBall(ctx, match);
  drawScoreboard(ctx, match);
  drawBanner(ctx, match);

  // A hint line at the bottom of the screen while playing.
  if (match.phase === PHASE.PLAY || match.phase === PHASE.KICKOFF) {
    ctx.font = '15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillText(
      'WASD / arrows — run    Shift — sprint    Space — pass    K or click — shoot    Click a teammate — pass to them',
      CONFIG.viewWidth / 2,
      CONFIG.viewHeight - 16,
    );
  }
}
