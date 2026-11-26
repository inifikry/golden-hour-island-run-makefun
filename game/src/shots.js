// Golden Hour Island Run — scripted screenshot setups.
// ?shot=cover|cockpit|action|landing places the plane, the camera,
// the mission and the HUD at a fixed, flattering pose, then freezes
// the simulation so the frame is identical every time it is taken.
// Normal play is untouched: no shot parameter means no scripting.
// shots.json lists the same four shots for the hand-in.
import { RUNWAY } from './config.js';

export const SHOT_NAMES = ['cover', 'cockpit', 'action', 'landing'];

// Start poses per mission, so the title screen never shows an
// empty sky: the plane begins high over the island, heading for
// the first gate of its sortie.
export function startPoseFor(missionId) {
  if (missionId === 'landing') {
    return { x: RUNWAY.centerX - 40, y: 320, z: 1150, yaw: 0, speed: 78, throttle: 0.55 };
  }
  if (missionId === 'courier') {
    return { x: -900, y: 260, z: 900, yaw: 2.4, speed: 72, throttle: 0.5 };
  }
  return { x: 1450, y: 190, z: 250, yaw: 2.65, speed: 80, throttle: 0.6 };
}

// Apply one scripted shot. Returns the mission to start, or null
// when the shot name is unknown.
export function applyShot(name, context) {
  const { state, mission, rings, cameraRig } = context;
  // Scripted shots are about the gates and the runway: hide the
  // courier drop markers and the floating gate-name labels so they
  // never drift into the frame or over the HUD. Shot mode is frozen
  // and single purpose, so normal play is untouched.
  for (const drop of mission.drops) {
    drop.group.visible = false;
  }
  for (const ring of rings) {
    ring.label.visible = false;
  }
  if (name === 'cover') {
    mission.start('rings');
    // 280 m out from Sunset Gate along the course, 40 m below it,
    // nose slightly down: the gate fills the upper third of the
    // frame, clear of the HUD horizon circle, with the plane, the
    // island and the low sun in view. (Projection-checked: the gate
    // lands at screen y ~103..205.)
    const gate = rings[0].position;
    const next = rings[1].position;
    const dx = next.x - gate.x;
    const dz = next.z - gate.z;
    const len = Math.hypot(dx, dz);
    const distance = 280;
    state.x = gate.x - (dx / len) * distance;
    state.y = gate.y - 40;
    state.z = gate.z - (dz / len) * distance;
    state.yaw = Math.atan2(-(gate.x - state.x), -(gate.z - state.z));
    state.pitch = -0.18;
    state.roll = -0.08;
    state.speed = 82;
    state.throttle = 0.62;
    state.fuel = 78;
    mission.active.score = 0;
    mission.active.timeLeft = 280;
    cameraRig.setMode('chase');
    return 'rings';
  }
  if (name === 'cockpit') {
    mission.start('rings');
    // 220 m out from Twin Peaks along the course, 42 m below it,
    // nose slightly down: the gate fills the upper third of the
    // frame, clear of the HUD horizon circle, with the cockpit
    // dashboard and the lit instruments in view.
    const gate = rings[3].position;
    const prev = rings[2].position;
    const dx = gate.x - prev.x;
    const dz = gate.z - prev.z;
    const len = Math.hypot(dx, dz);
    const distance = 220;
    state.x = gate.x - (dx / len) * distance;
    state.y = gate.y - 42;
    state.z = gate.z - (dz / len) * distance;
    state.yaw = Math.atan2(-(gate.x - state.x), -(gate.z - state.z));
    state.pitch = -0.18;
    state.roll = 0.05;
    state.speed = 76;
    state.throttle = 0.58;
    state.fuel = 84;
    for (let i = 0; i < 3; i += 1) {
      rings[i].passed = true;
      rings[i].torus.material.color.setHex(0x7dff9e);
      rings[i].inner.material.color.setHex(0x7dff9e);
    }
    mission.active.score = 750;
    mission.active.timeLeft = 198;
    cameraRig.setMode('cockpit');
    return 'rings';
  }
  if (name === 'action') {
    mission.start('rings');
    const gate = rings[3];
    const after = rings[4];
    // Fly straight through Twin Peaks along the course direction:
    // start just before the gate, heading for the next one.
    const dx = after.position.x - gate.position.x;
    const dz = after.position.z - gate.position.z;
    const len = Math.hypot(dx, dz);
    state.x = gate.position.x - (dx / len) * 44;
    state.y = gate.position.y;
    state.z = gate.position.z - (dz / len) * 44;
    state.yaw = Math.atan2(-dx, -dz);
    state.pitch = -0.04;
    state.roll = 0.24;
    state.speed = 96;
    state.throttle = 0.78;
    state.fuel = 71;
    for (let i = 0; i < 3; i += 1) {
      rings[i].passed = true;
      rings[i].torus.material.color.setHex(0x7dff9e);
      rings[i].inner.material.color.setHex(0x7dff9e);
    }
    mission.active.score = 750;
    mission.active.timeLeft = 171;
    mission.flash('GATE CLEARED — TWIN PEAKS  +250');
    cameraRig.setMode('chase');
    return 'rings';
  }
  if (name === 'landing') {
    mission.start('landing');
    // Final approach from the south, on the centreline, 230 m out
    // and flaring nose-up: the runway strip fills the lower frame
    // below the HUD horizon circle, with the PAPI lights beside the
    // threshold. (Projection-checked: threshold at screen y ~448,
    // far end ~381, PAPI at ~437.)
    state.x = RUNWAY.centerX;
    state.y = 40;
    state.z = RUNWAY.thresholdZ + 230;
    state.yaw = 0;
    state.pitch = 0.1;
    state.roll = 0.02;
    state.speed = 58;
    state.throttle = 0.32;
    state.fuel = 44;
    mission.active.score = 0;
    mission.active.timeLeft = 96;
    cameraRig.setMode('chase');
    return 'landing';
  }
  return null;
}
