// Golden Hour Island Run — the renderer and the frame loop glue.
// Owns the WebGL renderer, the scene, resize handling and the
// per-frame ordering: step the flight model, update the world,
// move the camera, draw the HUD. Nothing here knows the rules of
// any mission; it only asks the mission manager what happened.
import * as THREE from 'three';
import { WORLD, RUNWAY } from './config.js';
import { buildTerrain, buildSea, buildRunway, buildAirfieldProps, buildPalms, terrainHeight, updatePapi } from './terrain.js';
import { buildSky, buildLights, buildClouds } from './sky.js';
import { buildAircraft } from './aircraft.js';
import { buildRings } from './rings.js';
import { createMissionManager } from './missions.js';
import { createCameraRig } from './camera.js';

export function createGame(canvas, hudCanvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(WORLD.fogColor, WORLD.fogNear, WORLD.fogFar);

  const camera = new THREE.PerspectiveCamera(60, 1280 / 720, 0.5, 12000);
  camera.position.set(0, 200, 400);

  buildLights(scene);
  buildSky(scene);
  buildTerrain(scene);
  buildSea(scene);
  const runway = buildRunway(scene);
  buildAirfieldProps(scene);
  buildPalms(scene);
  const clouds = buildClouds(scene);
  const rings = buildRings(scene);
  const aircraft = buildAircraft();
  scene.add(aircraft.group);
  const cameraRig = createCameraRig(camera, aircraft.group);
  const missions = createMissionManager(scene, rings);

  function resize(width, height) {
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  // One rendered frame for a frozen state (title screen background,
  // scripted shots): place the plane, move the camera, draw.
  function renderFrame(state) {
    aircraft.group.position.set(state.x, state.y, state.z);
    aircraft.group.rotation.set(state.pitch, state.yaw, state.roll, 'YXZ');
    cameraRig.update(1 / 60, state, state.speed);
    renderer.render(scene, camera);
  }

  function render(state, dt, frozen) {
    aircraft.group.position.set(state.x, state.y, state.z);
    aircraft.group.rotation.set(state.pitch, state.yaw, state.roll, 'YXZ');
    aircraft.update(dt, state.throttle, state.speed);
    if (!frozen) clouds.update(dt);
    const heightAboveThreshold = state.y - terrainHeight(RUNWAY.centerX, RUNWAY.thresholdZ);
    updatePapi(runway.papiLights, heightAboveThreshold);
    cameraRig.update(dt, state, state.speed);
    renderer.render(scene, camera);
  }

  return {
    renderer,
    scene,
    camera,
    rings,
    aircraft,
    cameraRig,
    missions,
    clouds,
    resize,
    render,
    renderFrame,
    terrainHeight,
  };
}
