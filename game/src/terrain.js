// Golden Hour Island Run — the island itself.
// A seeded fBm heightmap with a radial falloff that sinks the edges
// into the sea, coloured per height and slope: sand, grass, rock and
// snow. Also builds the sea, the beach runway and its PAPI lights.
import * as THREE from 'three';
import { WORLD, RUNWAY, SEED } from './config.js';
import { makeFbm, mulberry32 } from './random.js';

const fbm = makeFbm(SEED, 5);
const fbmRidge = makeFbm(SEED + 77, 4);

function clamp01(value) {
  return Math.min(1, Math.max(0, value));
}

// Distance from the runway centreline, used to flatten the strip.
function runwayDistance(x, z) {
  const dx = x - RUNWAY.centerX;
  const dz = Math.max(0, Math.abs(z - RUNWAY.centerZ) - RUNWAY.length / 2);
  return Math.hypot(dx, dz);
}

// Height of the island at world (x, z). Sea level is 0.
export function terrainHeight(x, z) {
  const r = Math.hypot(x, z);
  const falloff = clamp01(1 - r / WORLD.islandRadius);
  const coast = falloff * falloff * (3 - 2 * falloff);
  const base = fbm(x * 0.0011 + 13.7, z * 0.0011 + 7.3);
  const ridge = fbmRidge(x * 0.0021 + 4.2, z * 0.0021 + 9.1);
  let height = (base * 0.65 + ridge * 0.35) * WORLD.peakHeight * coast;
  // Carve a river valley that the ring course follows.
  const valley = Math.exp(-Math.pow((z + 260 - x * 0.12) / 260, 2));
  height *= 1 - valley * 0.45 * coast;
  // Flatten the beach runway so landings are possible.
  const rd = runwayDistance(x, z);
  const flat = smoothstepBlend(rd, 30, 130);
  height = height * flat + 3 * (1 - flat);
  return height;
}

function smoothstepBlend(value, edge0, edge1) {
  const t = clamp01((value - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function slopeColor(height, slope, out) {
  // Sand near the water, grass on the flats, rock on the steeps,
  // snow on the peak. Warm sunset tints throughout.
  if (height < 6) {
    out.setRGB(0.93, 0.78, 0.52);
  } else if (height < 26 || slope < 0.35) {
    const t = clamp01((height - 6) / 120);
    out.setRGB(0.42 + 0.25 * t, 0.62 - 0.18 * t, 0.28);
  } else if (height < 300) {
    out.setRGB(0.52, 0.42, 0.36);
  } else {
    const t = clamp01((height - 300) / 130);
    out.setRGB(0.85 + 0.15 * t, 0.78 + 0.12 * t, 0.82);
  }
  return out;
}

export function buildTerrain(scene) {
  const size = WORLD.islandRadius * 2.6;
  const segments = WORLD.terrainSegments;
  const geometry = new THREE.PlaneGeometry(size, size, segments, segments);
  geometry.rotateX(-Math.PI / 2);
  const positions = geometry.attributes.position;
  const colors = new Float32Array(positions.count * 3);
  const color = new THREE.Color();
  const tmp = new THREE.Color();
  for (let i = 0; i < positions.count; i += 1) {
    const x = positions.getX(i);
    const z = positions.getZ(i);
    const h = terrainHeight(x, z);
    positions.setY(i, h);
    const hx = terrainHeight(x + 8, z) - terrainHeight(x - 8, z);
    const hz = terrainHeight(x, z + 8) - terrainHeight(x, z - 8);
    const slope = Math.hypot(hx, hz) / 16;
    slopeColor(h, slope, tmp);
    color.copy(tmp);
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'kalawanaIsland';
  scene.add(mesh);
  return mesh;
}

export function buildSea(scene) {
  const geometry = new THREE.PlaneGeometry(14000, 14000);
  geometry.rotateX(-Math.PI / 2);
  const material = new THREE.MeshLambertMaterial({
    color: 0x274b7a,
    transparent: true,
    opacity: 0.94,
  });
  const sea = new THREE.Mesh(geometry, material);
  sea.position.y = WORLD.seaLevel + 0.4;
  sea.name = 'sunsetSea';
  scene.add(sea);
  return sea;
}

// The runway: dark asphalt strip, white centre dashes, threshold bars,
// and four PAPI lights that glow red or white with the glide path.
export function buildRunway(scene) {
  const group = new THREE.Group();
  group.name = 'beachRunway';
  const strip = new THREE.Mesh(
    new THREE.PlaneGeometry(RUNWAY.width, RUNWAY.length),
    new THREE.MeshLambertMaterial({ color: 0x2b2f38 }),
  );
  strip.rotation.x = -Math.PI / 2;
  strip.position.set(RUNWAY.centerX, 3.6, RUNWAY.centerZ);
  group.add(strip);

  const dashMaterial = new THREE.MeshBasicMaterial({ color: 0xfff6d8 });
  for (let i = 0; i < 9; i += 1) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(4, 26), dashMaterial);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(
      RUNWAY.centerX,
      3.8,
      RUNWAY.centerZ - RUNWAY.length / 2 + 60 + i * 62,
    );
    group.add(dash);
  }

  const thresholdMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const side of [-1, 1]) {
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(RUNWAY.width - 12, 8), thresholdMaterial);
    bar.rotation.x = -Math.PI / 2;
    bar.position.set(
      RUNWAY.centerX,
      3.8,
      RUNWAY.centerZ + side * (RUNWAY.length / 2 - 16),
    );
    group.add(bar);
  }

  const papiLights = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 2; i += 1) {
      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(2.2, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0xffffff }),
      );
      lamp.position.set(
        RUNWAY.centerX + side * (RUNWAY.width / 2 + 9),
        5,
        RUNWAY.thresholdZ - 24 + i * 7,
      );
      group.add(lamp);
      papiLights.push(lamp);
    }
  }
  scene.add(group);
  return { group, papiLights };
}

// PAPI: two white when on glide path, red below, white above. The
// caller passes the aircraft height above the threshold.
export function updatePapi(papiLights, heightAboveThreshold) {
  const onGlide = heightAboveThreshold > 26 && heightAboveThreshold < 60;
  const high = heightAboveThreshold >= 60;
  for (let i = 0; i < papiLights.length; i += 1) {
    const material = papiLights[i].material;
    if (onGlide) material.color.setHex(i % 2 === 0 ? 0xffffff : 0xff2a1a);
    else if (high) material.color.setHex(0xffffff);
    else material.color.setHex(0xff2a1a);
  }
}

// A small windsock and a beach hut near the runway, for scale.
export function buildAirfieldProps(scene) {
  const group = new THREE.Group();
  group.name = 'airfieldProps';
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.5, 26, 8),
    new THREE.MeshLambertMaterial({ color: 0xdddddd }),
  );
  pole.position.set(RUNWAY.centerX - RUNWAY.width / 2 - 14, 16, RUNWAY.thresholdZ - 30);
  group.add(pole);
  const sock = new THREE.Mesh(
    new THREE.ConeGeometry(3, 12, 8),
    new THREE.MeshLambertMaterial({ color: 0xff7a1a }),
  );
  sock.rotation.z = Math.PI / 2;
  sock.position.set(RUNWAY.centerX - RUNWAY.width / 2 - 8, 27, RUNWAY.thresholdZ - 30);
  group.add(sock);
  const hut = new THREE.Mesh(
    new THREE.BoxGeometry(18, 10, 14),
    new THREE.MeshLambertMaterial({ color: 0xc98d4b }),
  );
  hut.position.set(RUNWAY.centerX + RUNWAY.width / 2 + 26, 8, RUNWAY.thresholdZ + 90);
  group.add(hut);
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(14, 7, 4),
    new THREE.MeshLambertMaterial({ color: 0x8a4a22 }),
  );
  roof.rotation.y = Math.PI / 4;
  roof.position.set(RUNWAY.centerX + RUNWAY.width / 2 + 26, 16.5, RUNWAY.thresholdZ + 90);
  group.add(roof);
  scene.add(group);
  return group;
}

// Scattered palm trees on the low ground, seeded and deterministic.
export function buildPalms(scene) {
  const random = mulberry32(SEED + 41);
  const group = new THREE.Group();
  group.name = 'palmGrove';
  const trunkMaterial = new THREE.MeshLambertMaterial({ color: 0x7a5230 });
  const leafMaterial = new THREE.MeshLambertMaterial({ color: 0x2f7a3a });
  for (let i = 0; i < 90; i += 1) {
    const angle = random() * Math.PI * 2;
    const radius = 420 + random() * 1350;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const h = terrainHeight(x, z);
    if (h < 4 || h > 60) continue;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.7, 22, 6), trunkMaterial);
    trunk.position.set(x, h + 11, z);
    trunk.rotation.z = (random() - 0.5) * 0.2;
    group.add(trunk);
    const leaves = new THREE.Mesh(new THREE.ConeGeometry(9, 7, 6), leafMaterial);
    leaves.position.set(x, h + 25, z);
    group.add(leaves);
  }
  scene.add(group);
  return group;
}
