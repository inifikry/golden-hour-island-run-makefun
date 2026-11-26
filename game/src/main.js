// Golden Hour Island Run — bootstrap and game loop.
// Owns the screens (title, playing, paused, over, scripted shot),
// the fixed-step loop, and the wiring between input, flight model,
// missions, camera, audio and HUD. The rules live in missions.js;
// the flying lives in flight.js; this file only connects them.
import { MISSIONS, GAME_TITLE } from './config.js';
import { createGame } from './render.js';
import { createFlightState, stepFlight, headingDegrees, formatHeading } from './flight.js';
import { createHud } from './hud.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { applyShot, startPoseFor, SHOT_NAMES } from './shots.js';

const canvas = document.getElementById('game');
const hudCanvas = document.getElementById('hud');
const statusLine = document.getElementById('status');
const game = createGame(canvas, hudCanvas);
const hud = createHud(hudCanvas);
const input = createInput(canvas);
const audio = createAudio();

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');

let screen = 'title';
let selectedMission = 'rings';
let flight = null;
let overTitle = '';
let overDetail = '';
let missionList = Object.values(MISSIONS);
let lastTime = performance.now();
let accumulator = 0;
const STEP = 1 / 60;

function announce(text) {
  statusLine.textContent = text;
}

function startMission(missionId) {
  const pose = startPoseFor(missionId);
  flight = createFlightState(pose);
  game.missions.start(missionId);
  game.aircraft.group.visible = true;
  screen = 'playing';
  audio.unlock();
  audio.click();
  announce(`${GAME_TITLE}: ${MISSIONS[missionId].name} started`);
}

function endSortie(title, detail) {
  overTitle = title;
  overDetail = detail;
  screen = 'over';
  audio.update(0, 0, false);
  announce(`${GAME_TITLE}: ${title}. ${detail}`);
}

function resetToTitle() {
  const pose = startPoseFor(selectedMission);
  flight = createFlightState(pose);
  game.missions.start(selectedMission);
  screen = 'title';
  announce(`${GAME_TITLE}: choose your sortie`);
}

// The title screen flies itself: a slow autopilot orbit so the
// backdrop is alive behind the menu.
function autopilotTitle(dt) {
  if (!flight) return;
  flight.yaw += dt * 0.06;
  flight.pitch = Math.sin(performance.now() / 4000) * 0.05;
  flight.roll = -0.25;
  flight.speed = 70;
  flight.throttle = 0.5;
  const forwardX = -Math.sin(flight.yaw) * Math.cos(flight.pitch);
  const forwardZ = -Math.cos(flight.yaw) * Math.cos(flight.pitch);
  flight.x += forwardX * flight.speed * dt;
  flight.z += forwardZ * flight.speed * dt;
  const radius = Math.hypot(flight.x, flight.z);
  if (radius > 1500 || radius < 500) {
    flight.yaw += Math.PI * 0.5;
  }
  flight.y = 240 + Math.sin(performance.now() / 5000) * 20;
}

function hudState() {
  const mission = game.missions.active;
  const rings = game.rings;
  const ringsPassed = rings.filter((ring) => ring.passed).length;
  const dropsDone = mission ? mission.dropsDone : 0;
  return {
    screen,
    cameraMode: game.cameraRig.mode,
    heading: flight ? headingDegrees(flight.yaw) : 0,
    speed: flight ? flight.speed : 0,
    altitude: flight ? Math.max(0, flight.y * 3.28) : 0,
    pitch: flight ? flight.pitch : 0,
    roll: flight ? flight.roll : 0,
    throttle: flight ? flight.throttle : 0,
    fuel: flight ? flight.fuel : 100,
    damage: flight ? flight.damage : 0,
    stalled: flight ? flight.stalled : false,
    verticalSpeed: flight ? flight.verticalSpeed : 0,
    mission,
    missionList,
    selectedMission,
    objective: mission ? game.missions.objectiveText() : '',
    ringsPassed,
    ringsTotal: mission && mission.id === 'rings' ? 8 : 0,
    dropsDone,
    dropsTotal: mission && mission.id === 'courier' ? 3 : 0,
    score: mission ? mission.score : 0,
    timeLeft: mission ? mission.timeLeft : 0,
    message: mission ? mission.message : '',
    messageTimer: mission ? mission.messageTimer : 0,
    overTitle,
    overDetail,
  };
}

function handleTitleInput() {
  if (input.wasPressed('1')) { selectedMission = 'rings'; audio.unlock(); audio.click(); }
  if (input.wasPressed('2')) { selectedMission = 'courier'; audio.unlock(); audio.click(); }
  if (input.wasPressed('3')) { selectedMission = 'landing'; audio.unlock(); audio.click(); }
  if (input.wasPressed('enter')) startMission(selectedMission);
  const click = input.takeClick();
  if (click) {
    // Mission rows sit around y 352 / 408 / 464 in HUD space.
    const rows = [
      { id: 'rings', top: 326, bottom: 378 },
      { id: 'courier', top: 382, bottom: 434 },
      { id: 'landing', top: 438, bottom: 490 },
    ];
    for (const row of rows) {
      if (click.y >= row.top && click.y <= row.bottom && click.x > 300 && click.x < 980) {
        selectedMission = row.id;
        audio.unlock();
        audio.click();
      }
    }
    if (click.y > 520) startMission(selectedMission);
  }
}

function handlePlayingInput() {
  if (input.wasPressed('p')) {
    screen = 'paused';
    announce('Paused');
  }
  if (input.wasPressed('c')) {
    const mode = game.cameraRig.toggle();
    announce(`Camera: ${mode}`);
  }
  if (input.wasPressed('m')) {
    audio.setMuted(!audio.isMuted());
  }
  if (input.wasPressed('r')) resetToTitle();
}

function handlePausedInput() {
  if (input.wasPressed('p') || input.wasPressed('enter')) screen = 'playing';
  if (input.wasPressed('r')) resetToTitle();
}

function handleOverInput() {
  if (input.wasPressed('r')) resetToTitle();
  if (input.wasPressed('1')) { selectedMission = 'rings'; startMission('rings'); }
  if (input.wasPressed('2')) { selectedMission = 'courier'; startMission('courier'); }
  if (input.wasPressed('3')) { selectedMission = 'landing'; startMission('landing'); }
}

function step(dt) {
  if (screen === 'title') {
    autopilotTitle(dt);
    handleTitleInput();
    return;
  }
  if (screen === 'paused') {
    handlePausedInput();
    return;
  }
  if (screen === 'over') {
    handleOverInput();
    return;
  }
  if (screen !== 'playing') return;

  handlePlayingInput();
  if (screen !== 'playing') return;

  const flightInput = input.readFlight();
  const event = stepFlight(flight, flightInput, dt, game.terrainHeight);
  const missionEvent = game.missions.update(flight, dt);
  if (missionEvent === 'ring' || missionEvent === 'drop') audio.chime();
  if (missionEvent === 'mission-complete') {
    endSortie('SORTIE COMPLETE', `${game.missions.active.name} — well flown, pilot.`);
    return;
  }
  if (missionEvent === 'time-up') {
    endSortie('TIME UP', `${game.missions.active.name} — the sun has set on this sortie.`);
    return;
  }
  if (event === 'crash') {
    audio.thud();
    endSortie('CRASHED', 'The Sunbird is down. The island keeps its secrets.');
    return;
  }
  if (event === 'bounce') {
    audio.thud();
    game.missions.flash('HARD CONTACT — CHECK YOUR DESCENT');
  }
  if (event === 'landed') {
    const result = game.missions.scoreLanding(flight);
    audio.thud();
    if (result) {
      endSortie(
        'TOUCHDOWN',
        `${result.points} PTS · ${result.detail}`,
      );
    } else {
      endSortie('LANDED', 'Wheels down, but no landing to score on this sortie.');
    }
    return;
  }
  if (event === 'fuel-empty') {
    game.missions.flash('FUEL EMPTY — GLIDING');
    audio.warning();
  }
  audio.update(flight.throttle, flight.speed, flight.airborne);
}

function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - lastTime) / 1000;
  lastTime = now;
  if (dt > 0.25) dt = 0.25;
  accumulator += dt;
  let steps = 0;
  while (accumulator >= STEP && steps < 5) {
    step(STEP);
    accumulator -= STEP;
    steps += 1;
  }
  game.render(flight, dt, screen === 'shot');
  hud.draw(hudState());
  input.endFrame();
}

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  game.resize(width, height);
  const scale = Math.min(width / 1280, height / 720);
  hudCanvas.style.width = `${1280 * scale}px`;
  hudCanvas.style.height = `${720 * scale}px`;
  hudCanvas.style.left = `${(width - 1280 * scale) / 2}px`;
  hudCanvas.style.top = `${(height - 720 * scale) / 2}px`;
}

window.addEventListener('resize', resize);
resize();

// Scripted screenshot mode: place everything, freeze, render.
if (shotName && SHOT_NAMES.includes(shotName)) {
  const pose = startPoseFor('rings');
  flight = createFlightState(pose);
  const context = {
    state: flight,
    mission: game.missions,
    rings: game.rings,
    cameraRig: game.cameraRig,
  };
  applyShot(shotName, context);
  screen = 'shot';
  game.render(flight, 0, true);
  hud.draw(hudState());
  announce(`${GAME_TITLE}: screenshot ${shotName} ready`);
} else {
  resetToTitle();
  requestAnimationFrame(frame);
}

export { formatHeading };
