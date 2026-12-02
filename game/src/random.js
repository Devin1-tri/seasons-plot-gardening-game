// A small random source, seeded, so a world, a scene or a scatter of pebbles is the same every run.
export function makeRandom(seed) {
  let s = seed >>> 0;
  return function next() {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

/** A whole number in [min, max]. */
export function randInt(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

/** Pick one element. */
export function pick(random, list) {
  return list[Math.floor(random() * list.length)];
}
