// Golden Hour Island Run — deterministic randomness.
// A small seeded generator plus value-noise fBm, so the island, the
// clouds and every placed object are identical on every run and on
// every machine. No Math.random anywhere in the game.
export function mulberry32(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

// Smooth interpolation helper for the noise lattice.
function smoothstep(edge0, edge1, x) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// 2D value noise: a hashed lattice with bilinear interpolation.
export function makeValueNoise(seed) {
  const random = mulberry32(seed);
  const perm = new Uint8Array(512);
  const base = new Uint8Array(256);
  for (let i = 0; i < 256; i += 1) base[i] = i;
  for (let i = 255; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const tmp = base[i];
    base[i] = base[j];
    base[j] = tmp;
  }
  for (let i = 0; i < 512; i += 1) perm[i] = base[i & 255];

  function lattice(ix, iz) {
    return perm[(perm[ix & 255] + iz) & 255] / 255;
  }

  function noise2(x, z) {
    const ix = Math.floor(x);
    const iz = Math.floor(z);
    const fx = x - ix;
    const fz = z - iz;
    const a = lattice(ix, iz);
    const b = lattice(ix + 1, iz);
    const c = lattice(ix, iz + 1);
    const d = lattice(ix + 1, iz + 1);
    const u = smoothstep(0, 1, fx);
    const v = smoothstep(0, 1, fz);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  return noise2;
}

// Fractal Brownian motion: several octaves of value noise.
export function makeFbm(seed, octaves) {
  const noise = makeValueNoise(seed);
  return function fbm(x, z) {
    let sum = 0;
    let amplitude = 0.5;
    let frequency = 1;
    let total = 0;
    for (let octave = 0; octave < octaves; octave += 1) {
      sum += amplitude * noise(x * frequency, z * frequency);
      total += amplitude;
      amplitude *= 0.5;
      frequency *= 2.03;
    }
    return sum / total;
  };
}
