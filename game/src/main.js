// Backstreet Strikers — the game loop and state machine.
// Wires input, the simulation, the renderer and the sound together, and
// reads ?shot=...&seed=1 to stage a screenshot scene before the first
// frame. The loop runs on requestAnimationFrame with a fixed simulation
// step, so the match plays the same at any frame rate.

import { CONFIG } from './config.js';
import { createMatch, startMatch, stepMatch, PHASE } from './world.js';
import { createInput, clearEdgeInput } from './input.js';
import { drawFrame, fitCanvas } from './render.js';
import { drawTitle, drawResult, drawGoalLine } from './ui.js';
import { unlockAudio, setCrowdLevel, playKick, playPass, playWhistle, playGoalCheer, playClick } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
fitCanvas(canvas);

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? 1) || 1;
const shotName = params.get('shot');
const match = createMatch(seed);
const input = createInput(canvas);

// Clicking the canvas maps to world players, so a click on a teammate
// passes to them (input.js asks this function for the player under the mouse).
input.worldAt = (x, y) => {
  let best = null;
  let bestD = Infinity;
  for (const player of match.players) {
    if (player.team.short !== CONFIG.home.short) continue;
    const d = Math.hypot(player.x - x, player.y - y);
    if (d < 26 && d < bestD) {
      bestD = d;
      best = player.id;
    }
  }
  return best;
};

let staged = null;
if (shotName) {
  staged = stageShot(match, shotName);
  if (staged) {
    document.title = `Backstreet Strikers — ${staged}`;
  }
}

// Sound cues follow the match: a whistle at kickoff and full time, a cheer
// on a goal, a thump on a kick. The previous phase is remembered so each
// cue fires once.
let lastPhase = match.phase;
let lastCarrier = match.carrier;
let lastScore = match.scoreHome + match.scoreAway;

function soundFor(match) {
  if (match.phase !== lastPhase) {
    if (match.phase === PHASE.KICKOFF) playWhistle(false);
    if (match.phase === PHASE.GOAL) playGoalCheer();
    if (match.phase === PHASE.FULLTIME) playWhistle(true);
    lastPhase = match.phase;
  }
  if (match.carrier !== lastCarrier) {
    if (match.carrier && !lastCarrier) playPass();
    else if (match.carrier && lastCarrier) playKick();
    lastCarrier = match.carrier;
  }
  const total = match.scoreHome + match.scoreAway;
  if (total !== lastScore) lastScore = total;
  setCrowdLevel(match.crowdExcite);
}

// The title and result screens wait for Enter or a click; the match itself
// steps on a fixed clock.
let lastTime = performance.now();
let accumulator = 0;
const STEP = 1 / 60;
let running = true;

function frame(now) {
  if (!running) return;
  const elapsed = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  const time = now / 1000;

  if (input.confirmPressed || (input.shootPressed && (match.phase === PHASE.TITLE || match.phase === PHASE.FULLTIME))) {
    unlockAudio();
    playClick();
    startMatch(match);
    lastPhase = match.phase;
    lastCarrier = match.carrier;
  }

  accumulator += elapsed;
  while (accumulator >= STEP) {
    stepMatch(match, input, STEP);
    clearEdgeInput(input);
    accumulator -= STEP;
  }
  soundFor(match);

  drawFrame(ctx, match, time);
  if (match.phase === PHASE.TITLE) drawTitle(ctx, match);
  if (match.phase === PHASE.FULLTIME) drawResult(ctx, match);
  if (match.phase === PHASE.GOAL) drawGoalLine(ctx, match);

  // A staged screenshot scene is already in its moment; keep the page
  // still so the capture is deterministic.
  requestAnimationFrame(frame);
}

canvas.addEventListener('mousedown', () => {
  if (match.phase === PHASE.TITLE || match.phase === PHASE.FULLTIME) {
    unlockAudio();
    playClick();
    startMatch(match);
    lastPhase = match.phase;
    lastCarrier = match.carrier;
  }
});

window.addEventListener('keydown', (event) => {
  if (event.code === 'Enter' && (match.phase === PHASE.TITLE || match.phase === PHASE.FULLTIME)) {
    unlockAudio();
    startMatch(match);
    lastPhase = match.phase;
    lastCarrier = match.carrier;
  }
});

// Expose the match for play-testing from the console and from Playwright.
window.__match = match;
window.__input = input;

requestAnimationFrame(frame);
