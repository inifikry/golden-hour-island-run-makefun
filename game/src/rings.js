// Golden Hour Island Run — the golden gates.
// Eight named rings on a loop around the island. Each ring is a
// glowing torus with a floating name sprite; passing through the
// next ring in order scores and lights it green.
import * as THREE from 'three';
import { RING_NAMES, MISSIONS } from './config.js';
import { terrainHeight } from './terrain.js';

const RING_RADIUS = 26;

// Hand-placed course: a valley loop that shows off the island.
const RING_SPOTS = [
  { x: 1180, z: -420, y: 150 },
  { x: 620, z: -980, y: 210 },
  { x: -260, z: -1180, y: 260 },
  { x: -1080, z: -640, y: 300 },
  { x: -1380, z: 260, y: 240 },
  { x: -820, z: 1020, y: 190 },
  { x: 120, z: 1180, y: 150 },
  { x: 980, z: 620, y: 130 },
];

function makeNameSprite(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(text, 256, 48);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }),
  );
  sprite.scale.set(120, 22.5, 1);
  return sprite;
}

export function buildRings(scene) {
  const group = new THREE.Group();
  group.name = 'goldenGates';
  const rings = [];
  for (let i = 0; i < MISSIONS.rings.ringCount; i += 1) {
    const spot = RING_SPOTS[i];
    const ground = terrainHeight(spot.x, spot.z);
    const y = Math.max(spot.y, ground + 60);
    const ringGroup = new THREE.Group();
    ringGroup.position.set(spot.x, y, spot.z);
    // Face the ring along the course: look at the next ring.
    const next = RING_SPOTS[(i + 1) % RING_SPOTS.length];
    ringGroup.lookAt(next.x, Math.max(next.y, terrainHeight(next.x, next.z) + 60), next.z);
    const torus = new THREE.Mesh(
      new THREE.TorusGeometry(RING_RADIUS, 2.4, 12, 40),
      new THREE.MeshBasicMaterial({ color: 0xffb02e }),
    );
    ringGroup.add(torus);
    const inner = new THREE.Mesh(
      new THREE.TorusGeometry(RING_RADIUS, 0.9, 8, 40),
      new THREE.MeshBasicMaterial({ color: 0xffe9a8 }),
    );
    ringGroup.add(inner);
    const label = makeNameSprite(`${i + 1} · ${RING_NAMES[i]}`);
    label.position.y = RING_RADIUS + 26;
    ringGroup.add(label);
    // A soft glow disc so the gate reads from far away.
    const glow = new THREE.Mesh(
      new THREE.CircleGeometry(RING_RADIUS, 32),
      new THREE.MeshBasicMaterial({
        color: 0xff9a2a,
        transparent: true,
        opacity: 0.07,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    ringGroup.add(glow);
    group.add(ringGroup);
    rings.push({
      index: i,
      name: RING_NAMES[i],
      position: new THREE.Vector3(spot.x, y, spot.z),
      group: ringGroup,
      torus,
      inner,
      label,
      passed: false,
    });
  }
  scene.add(group);
  return rings;
}

export function resetRings(rings) {
  for (const ring of rings) {
    ring.passed = false;
    ring.torus.material.color.setHex(0xffb02e);
    ring.inner.material.color.setHex(0xffe9a8);
  }
}

// The next unpassed ring, or null when the course is done.
export function nextRing(rings) {
  for (const ring of rings) {
    if (!ring.passed) return ring;
  }
  return null;
}

// True when the aircraft is inside the next ring's disc.
export function checkRingPass(rings, position) {
  const ring = nextRing(rings);
  if (!ring) return null;
  const distance = position.distanceTo(ring.position);
  if (distance < RING_RADIUS - 2) {
    ring.passed = true;
    ring.torus.material.color.setHex(0x7dff9e);
    ring.inner.material.color.setHex(0x7dff9e);
    return ring;
  }
  return null;
}
