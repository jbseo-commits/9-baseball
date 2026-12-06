// Seeded PRNG (mulberry32). The whole battle state carries one uint32 so that the same seed and the
// same committed plans always replay to the same result. Preview code never touches this.

export function nextRandom(state) {
  let t = (state + 0x6d2b79f5) >>> 0;
  const next = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return { value: ((t ^ (t >>> 14)) >>> 0) / 4294967296, state: next };
}

/** A small cursor over the state so engine code can draw several numbers and hand the state back. */
export function createCursor(state) {
  let s = state >>> 0;
  return {
    next() {
      const r = nextRandom(s);
      s = r.state;
      return r.value;
    },
    int(n) {
      return Math.floor(this.next() * n);
    },
    get state() {
      return s;
    },
  };
}

export function seedFrom(value) {
  if (Number.isInteger(value)) return value >>> 0;
  const text = String(value ?? '');
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Pick a key from a {key: weight} map whose weights sum to 1. */
export function pickWeighted(weights, roll) {
  const entries = Object.entries(weights);
  let n = roll;
  for (const [key, w] of entries) {
    n -= w;
    if (n < 0) return key;
  }
  return entries[entries.length - 1][0];
}
