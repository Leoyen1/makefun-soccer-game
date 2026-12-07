// Backstreet Strikers — game configuration.
// One small-sided street football match: 5-a-side, two-minute half of
// end-to-end football on a fenced yard pitch. All tuning lives here so the
// match can be rebalanced without touching the simulation or the renderer.

export const CONFIG = {
  // Canvas the game draws into (logical pixels; the page scales it to fit).
  viewWidth: 1280,
  viewHeight: 720,

  // Pitch, in world units. The pitch sits inside the stands; goals are on
  // the left and right ends. World coordinates share the canvas scale.
  pitch: {
    x: 90,
    y: 110,
    width: 1100,
    height: 460,
    lineWidth: 3,
    // Goals: a mouth this wide, centred on each end line.
    goalWidth: 150,
    goalDepth: 34,
  },

  // Match: a full game lasts this many real seconds, shown on the clock as
  // a 90-minute match. First to this many goals also ends it early.
  matchSeconds: 120,
  matchMinutes: 90,
  mercyGoals: 5,

  // Players.
  teamSize: 5,
  playerRadius: 15,
  walkSpeed: 170,
  sprintSpeed: 265,
  // Stamina: 0..100. Sprinting drains it; jogging or standing still refills
  // it. Below 25 a player is gassed and can only jog.
  staminaDrain: 26,
  staminaRegen: 13,
  gassedAt: 25,

  // Ball.
  ballRadius: 9,
  ballFriction: 1.2, // exponential decay rate per second while rolling
  ballStopSpeed: 6,
  // A pass leaves the foot at this speed; a shot is faster and lifts.
  passSpeed: 430,
  shootSpeed: 640,
  shotLift: 150, // initial vertical speed of a shot, in height units
  gravity: 420, // pulls a lifted ball back to the ground
  // How close a player must be to trap a rolling ball.
  trapRadius: 26,
  // A tackle only wins the ball when the tackler is this close and the
  // carrier is not shielded by a fresh pass.
  tackleRadius: 24,

  // AI: how often the computer rethinks, and how far its players press.
  aiThinkSeconds: 0.25,
  pressRadius: 240,
  supportDistance: 190,

  // Teams. Original names, original kits.
  home: { name: 'ALLEY CATS', short: 'ALY', color: '#e5484d', trim: '#ffffff', attackRight: true },
  away: { name: 'DOCKSIDE BLUES', short: 'DOC', color: '#3e7bfa', trim: '#ffd166', attackRight: false },

  // Crowd: rows of supporters around the pitch, drawn as dots.
  crowdRows: 3,
  crowdPerRow: 64,
};
