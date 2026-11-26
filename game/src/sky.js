// Golden Hour Island Run — sky, sun and clouds.
// A gradient dome for the golden-hour sky, a low glowing sun, and
// billboard cloud puffs made from a procedural radial texture. No
// image files: every texture is drawn on a canvas at load time.
import * as THREE from 'three';
import { WORLD, SEED } from './config.js';
import { mulberry32 } from './random.js';

function makeSkyTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, 256);
  gradient.addColorStop(0.0, '#241d5e');
  gradient.addColorStop(0.35, '#6a3f8f');
  gradient.addColorStop(0.58, '#e86a5a');
  gradient.addColorStop(0.72, '#ff9a52');
  gradient.addColorStop(0.82, '#ffc27a');
  gradient.addColorStop(1.0, '#ffe0a8');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 4, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function makeCloudTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const random = mulberry32(SEED + 5);
  for (let i = 0; i < 26; i += 1) {
    const x = 20 + random() * 88;
    const y = 40 + random() * 48;
    const r = 12 + random() * 26;
    const puff = ctx.createRadialGradient(x, y, 0, x, y, r);
    puff.addColorStop(0, 'rgba(255, 236, 214, 0.55)');
    puff.addColorStop(0.7, 'rgba(255, 214, 180, 0.22)');
    puff.addColorStop(1, 'rgba(255, 214, 180, 0)');
    ctx.fillStyle = puff;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function buildSky(scene) {
  const skyTexture = makeSkyTexture();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(9000, 24, 16),
    new THREE.MeshBasicMaterial({
      map: skyTexture,
      side: THREE.BackSide,
      fog: false,
    }),
  );
  dome.name = 'goldenHourDome';
  scene.add(dome);

  const sun = new THREE.Mesh(
    new THREE.CircleGeometry(260, 32),
    new THREE.MeshBasicMaterial({ color: 0xffd9a0, fog: false }),
  );
  const azimuth = WORLD.sunAzimuth;
  const elevation = WORLD.sunElevation;
  sun.position.set(
    Math.cos(azimuth) * Math.cos(elevation) * 8200,
    Math.sin(elevation) * 8200,
    Math.sin(azimuth) * Math.cos(elevation) * 8200,
  );
  sun.lookAt(0, 0, 0);
  sun.name = 'lowSun';
  scene.add(sun);

  const sunGlow = new THREE.Mesh(
    new THREE.CircleGeometry(620, 32),
    new THREE.MeshBasicMaterial({
      color: 0xff8a3d,
      transparent: true,
      opacity: 0.28,
      fog: false,
    }),
  );
  sunGlow.position.copy(sun.position).multiplyScalar(0.999);
  sunGlow.lookAt(0, 0, 0);
  sunGlow.name = 'sunGlow';
  scene.add(sunGlow);

  return { dome, sun, sunGlow };
}

export function buildLights(scene) {
  const sunLight = new THREE.DirectionalLight(0xffb36b, 2.1);
  sunLight.position.set(
    Math.cos(WORLD.sunAzimuth) * 1000,
    320,
    Math.sin(WORLD.sunAzimuth) * 1000,
  );
  scene.add(sunLight);
  const ambient = new THREE.AmbientLight(0x8a6aa8, 0.85);
  scene.add(ambient);
  const hemi = new THREE.HemisphereLight(0x9a7ab8, 0x3a2a1e, 0.5);
  scene.add(hemi);
  return { sunLight, ambient, hemi };
}

// Billboard clouds: a few dozen sprites sharing one texture, drifting
// slowly. In shot mode the drift is frozen so the frame is stable.
export function buildClouds(scene) {
  const texture = makeCloudTexture();
  const group = new THREE.Group();
  group.name = 'cloudBank';
  const random = mulberry32(SEED + 99);
  const puffs = [];
  for (let i = 0; i < 70; i += 1) {
    const material = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(material);
    const angle = random() * Math.PI * 2;
    const radius = 500 + random() * 3400;
    sprite.position.set(
      Math.cos(angle) * radius,
      260 + random() * 320,
      Math.sin(angle) * radius,
    );
    const scale = 260 + random() * 420;
    sprite.scale.set(scale, scale * 0.45, 1);
    group.add(sprite);
    puffs.push({ sprite, speed: 1.2 + random() * 2.0 });
  }
  scene.add(group);
  return {
    group,
    update(dt) {
      for (const puff of puffs) {
        puff.sprite.position.x += puff.speed * dt;
        if (puff.sprite.position.x > 4200) puff.sprite.position.x = -4200;
      }
    },
  };
}
