// rng.js — deterministic seeded randomness. One seed, one mountain:
// the same seed always builds the same pass, quest, gear and beasts.

export function hashSeed(text) {
  let h = 2166136261;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function makeRng(seed) {
  let a = hashSeed(seed) || 1;
  const next = () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
  };
}

// Compass word from one point to another, for the true clue.
export function compass(dx, dy) {
  const ns = dy < -2 ? 'north' : dy > 2 ? 'south' : '';
  const ew = dx > 2 ? 'east' : dx < -2 ? 'west' : '';
  if (ns && ew) return ns + ew;
  return ns || ew || 'here';
}
