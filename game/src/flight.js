// Golden Hour Island Run — the arcade flight model.
// Throttle sets the target speed, pitch and roll steer, banking turns
// the nose, and slow flight sinks into a stall. Fuel drains with
// throttle; damage comes from hard contact. Nothing here knows about
// rendering: it steps a plain state object at a fixed dt.
import { PLANE } from './config.js';

export function createFlightState(start) {
  return {
    x: start.x,
    y: start.y,
    z: start.z,
    yaw: start.yaw,
    pitch: 0,
    roll: 0,
    speed: start.speed,
    throttle: start.throttle,
    fuel: PLANE.startFuel,
    damage: 0,
    verticalSpeed: 0,
    stalled: false,
    airborne: true,
    groundSpeed: 0,
  };
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

// One fixed step. input: { pitch: -1..1, roll: -1..1, throttleDelta,
// brake: bool }. terrainHeight is a function (x, z) -> height.
// Returns an event string: 'crash', 'landed', 'stall', 'fuel-empty',
// or '' for nothing notable.
export function stepFlight(state, input, dt, terrainHeight) {
  if (!state.airborne) return '';

  // Throttle: Shift raises it, Ctrl lowers it, brake trims speed.
  state.throttle = clamp(state.throttle + input.throttleDelta * dt, 0, 1);
  const targetSpeed = PLANE.minSpeed + state.throttle * (PLANE.maxSpeed - PLANE.minSpeed);
  const brake = input.brake ? 26 : 0;
  state.speed += ((targetSpeed - brake) - state.speed) * Math.min(1, dt * 0.55);

  // Pitch and roll ease toward the pilot's command.
  const pitchTarget = clamp(input.pitch * PLANE.maxPitch, -PLANE.maxPitch, PLANE.maxPitch);
  const rollTarget = clamp(input.roll * PLANE.maxRoll, -PLANE.maxRoll, PLANE.maxRoll);
  state.pitch += (pitchTarget - state.pitch) * Math.min(1, dt * 3.2);
  state.roll += (rollTarget - state.roll) * Math.min(1, dt * 3.6);

  // Banking turns the nose; pitch sets the climb.
  const turnRate = -state.roll * PLANE.turnRate * (0.35 + 0.65 * (state.speed / PLANE.maxSpeed));
  state.yaw += turnRate * dt;

  // Forward motion from yaw and pitch.
  const forwardX = -Math.sin(state.yaw) * Math.cos(state.pitch);
  const forwardY = Math.sin(state.pitch);
  const forwardZ = -Math.cos(state.yaw) * Math.cos(state.pitch);
  const previousY = state.y;
  state.x += forwardX * state.speed * dt;
  state.y += forwardY * state.speed * dt;
  state.z += forwardZ * state.speed * dt;

  // Slow flight sinks: below stall speed the wing stops lifting.
  state.stalled = state.speed < PLANE.stallSpeed;
  if (state.stalled) {
    state.y -= (PLANE.stallSpeed - state.speed) * 0.55 * dt;
  }
  state.verticalSpeed = (state.y - previousY) / dt;

  // Fuel burns with throttle; empty tanks mean a glide, not a fall.
  if (state.throttle > 0 && state.fuel > 0) {
    state.fuel = Math.max(0, state.fuel - PLANE.fuelDrain * (0.4 + state.throttle) * dt);
    if (state.fuel === 0) return 'fuel-empty';
  }

  // Stay inside the world; the sea is the edge.
  const radius = Math.hypot(state.x, state.z);
  if (radius > 4600) {
    state.yaw += Math.PI * dt * 0.4;
    state.x *= 4600 / radius;
    state.z *= 4600 / radius;
  }

  // Terrain contact.
  const ground = terrainHeight(state.x, state.z);
  if (state.y <= ground + 1.5) {
    state.y = ground + 1.5;
    const impact = Math.abs(state.verticalSpeed);
    const gentle = impact < 9 && Math.abs(state.roll) < 0.25 && Math.abs(state.pitch) < 0.2;
    if (gentle && state.speed < 62) {
      state.airborne = false;
      state.groundSpeed = state.speed;
      return 'landed';
    }
    state.damage += 25 + impact * 2.2;
    if (state.damage >= 100) {
      state.damage = 100;
      return 'crash';
    }
    // A hard bounce: throw the plane back up, hurt.
    state.y = ground + 6;
    state.speed *= 0.55;
    state.pitch = 0.25;
    return 'bounce';
  }

  // Ditching in the sea.
  if (state.y < 1.2 && ground < 1) {
    state.damage = 100;
    return 'crash';
  }
  return '';
}

export function headingDegrees(yaw) {
  const degrees = ((-yaw * 180) / Math.PI) % 360;
  return (degrees + 360) % 360;
}

export function formatHeading(yaw) {
  return String(Math.round(headingDegrees(yaw))).padStart(3, '0');
}

export { clamp };
