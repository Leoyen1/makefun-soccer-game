// Backstreet Strikers — a small seeded random number generator.
// Every match that starts from a seed plays the same way, so a screenshot
// staged with ?shot=...&seed=1 is reproducible. Uses mulberry32.

export function makeRng(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A number in [min, max) from a rng.
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

// One of a list, picked by a rng.
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
