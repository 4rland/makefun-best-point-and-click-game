// random.js — the one seeded generator the whole game draws from.
// Nothing here touches Math.random: the same seed always paints the same bay, so a
// screenshot is reproducible and the art can be diffed between runs.

/**
 * A 32-bit xorshift generator. Same seed in, same numbers out, every browser, every run.
 * @param {number} seed any integer; 0 is replaced by a fixed odd constant so it cannot stall.
 * @returns {() => number} a function giving the next number in [0, 1).
 */
export function createRandom(seed) {
  let s = (seed >>> 0) || 0x9e3779b9;
  return function next() {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

/**
 * The generator plus the three calls every painter makes on it: a number in a range, an
 * integer in a range, and one element of a list. Keeping them together means a brush is
 * the only thing a paint routine needs to be reproducible.
 * @param {number} seed
 */
export function createBrush(seed) {
  const next = createRandom(seed);
  return {
    next,
    /** A real number at least `a`, less than `b`. */
    between(a, b) {
      return a + (b - a) * next();
    },
    /** An integer at least `a`, at most `b`. */
    int(a, b) {
      return a + Math.floor(next() * (b - a + 1));
    },
    /** One element of `list`, chosen by the generator. */
    pick(list) {
      return list[Math.floor(next() * list.length) % list.length];
    },
    /** True with probability `p`. */
    chance(p) {
      return next() < p;
    },
  };
}
