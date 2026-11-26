// Golden Hour Island Run — the two cameras.
// Chase: behind and above the plane, eased toward its target so it
// never snaps, with a wider field of view as speed grows. Cockpit:
// at the pilot's seat, looking forward with the nose just visible.
// C toggles between them; the plane is hidden in cockpit view.
import * as THREE from 'three';

const CHASE_DISTANCE = 30;
const CHASE_HEIGHT = 10;

export function createCameraRig(camera, aircraftGroup) {
  let mode = 'chase';
  const desired = new THREE.Vector3();
  const lookTarget = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const smoothed = new THREE.Vector3();
  let initialised = false;

  function update(dt, state, speed) {
    forward.set(-Math.sin(state.yaw) * Math.cos(state.pitch), Math.sin(state.pitch), -Math.cos(state.yaw) * Math.cos(state.pitch));
    if (mode === 'chase') {
      aircraftGroup.visible = true;
      desired.set(
        state.x - forward.x * CHASE_DISTANCE,
        state.y - forward.y * CHASE_DISTANCE + CHASE_HEIGHT,
        state.z - forward.z * CHASE_DISTANCE,
      );
      if (!initialised) {
        smoothed.copy(desired);
        initialised = true;
      }
      const ease = Math.min(1, dt * 4.5);
      smoothed.lerp(desired, ease);
      camera.position.copy(smoothed);
      lookTarget.set(
        state.x + forward.x * 60,
        state.y + forward.y * 60,
        state.z + forward.z * 60,
      );
      camera.lookAt(lookTarget);
      camera.up.copy(up);
      const targetFov = 58 + Math.min(16, (speed / 132) * 16);
      if (Math.abs(camera.fov - targetFov) > 0.1) {
        camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 2);
        camera.updateProjectionMatrix();
      }
    } else {
      aircraftGroup.visible = false;
      camera.position.set(
        state.x + forward.x * 1.2,
        state.y + 1.1,
        state.z + forward.z * 1.2,
      );
      // Same YXZ rotation as the aircraft, so the horizon banks
      // exactly as the plane does.
      camera.rotation.order = 'YXZ';
      camera.rotation.set(state.pitch, state.yaw, state.roll);
      if (Math.abs(camera.fov - 66) > 0.1) {
        camera.fov = 66;
        camera.updateProjectionMatrix();
      }
    }
  }

  function toggle() {
    mode = mode === 'chase' ? 'cockpit' : 'chase';
    initialised = false;
    return mode;
  }

  function setMode(next) {
    mode = next;
    initialised = false;
  }

  return {
    update,
    toggle,
    setMode,
    get mode() {
      return mode;
    },
  };
}
