// Golden Hour Island Run — the three sorties.
// Ring Run threads eight named gates in order. Island Courier drops
// cargo on three marked beaches, low and slow. Sunset Landing scores
// a gentle touchdown on the beach runway. Each mission owns its own
// state, scoring and end condition; the flight model stays neutral.
import * as THREE from 'three';
import { MISSIONS, DROP_NAMES, RUNWAY } from './config.js';
import { terrainHeight } from './terrain.js';
import { nextRing, resetRings, checkRingPass } from './rings.js';
import { formatHeading } from './flight.js';

const DROP_SPOTS = [
  { x: -1240, z: 620, y: 0 },
  { x: 420, z: -1420, y: 0 },
  { x: 1560, z: 780, y: 0 },
];

function makeDropMarker(scene, name, x, z) {
  const group = new THREE.Group();
  group.position.set(x, terrainHeight(x, z) + 2, z);
  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(16, 16, 2, 24),
    new THREE.MeshBasicMaterial({ color: 0x2aff66, transparent: true, opacity: 0.75 }),
  );
  beacon.position.y = 1;
  group.add(beacon);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 46, 8),
    new THREE.MeshBasicMaterial({ color: 0x2aff66, transparent: true, opacity: 0.5 }),
  );
  pole.position.y = 24;
  group.add(pole);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#b8ffce';
  ctx.fillText(name, 256, 48);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const label = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }),
  );
  label.scale.set(120, 22.5, 1);
  label.position.y = 58;
  group.add(label);
  scene.add(group);
  return { group, beacon, dropped: false, name, x, z };
}

export function createMissionManager(scene, rings) {
  const drops = DROP_SPOTS.map((spot, i) => makeDropMarker(scene, DROP_NAMES[i], spot.x, spot.z));
  let active = null;

  function start(missionId) {
    resetRings(rings);
    for (const drop of drops) {
      drop.dropped = false;
      drop.beacon.material.color.setHex(0x2aff66);
    }
    const def = MISSIONS[missionId];
    active = {
      id: missionId,
      name: def.name,
      tagline: def.tagline,
      timeLeft: def.timeLimit,
      score: 0,
      finished: false,
      message: '',
      messageTimer: 0,
      ringsPassed: 0,
      dropsDone: 0,
      landingScore: 0,
      landingDetail: '',
    };
    return active;
  }

  function objectiveText() {
    if (!active) return '';
    if (active.id === 'rings') {
      const ring = nextRing(rings);
      if (!ring) return 'COURSE COMPLETE';
      return `GATE ${ring.index + 1}/8 — ${ring.name.toUpperCase()}`;
    }
    if (active.id === 'courier') {
      const next = drops.find((drop) => !drop.dropped);
      if (!next) return 'ALL CARGO DELIVERED';
      return `DROP ${active.dropsDone + 1}/3 — ${next.name.toUpperCase()}`;
    }
    return `LAND ON RUNWAY ${formatHeading(RUNWAY.heading)} — GEAR DOWN, GENTLE`;
  }

  function flash(message) {
    if (!active) return;
    active.message = message;
    active.messageTimer = 3;
  }

  // Called every frame with the live flight state. Returns an event
  // string when something worth announcing happened.
  function update(state, dt) {
    if (!active || active.finished) return '';
    active.timeLeft -= dt;
    if (active.messageTimer > 0) active.messageTimer -= dt;
    if (active.timeLeft <= 0) {
      active.timeLeft = 0;
      active.finished = true;
      flash('TIME UP — SORTIE OVER');
      return 'time-up';
    }
    const position = new THREE.Vector3(state.x, state.y, state.z);
    if (active.id === 'rings') {
      const ring = checkRingPass(rings, position);
      if (ring) {
        active.ringsPassed += 1;
        active.score += MISSIONS.rings.ringScore;
        flash(`GATE CLEARED — ${ring.name.toUpperCase()}  +${MISSIONS.rings.ringScore}`);
        if (!nextRing(rings)) {
          const bonus = MISSIONS.rings.finishBonus + Math.round(active.timeLeft) * 5;
          active.score += bonus;
          active.finished = true;
          flash(`COURSE COMPLETE  +${bonus} TIME BONUS`);
          return 'mission-complete';
        }
        return 'ring';
      }
    }
    if (active.id === 'courier') {
      for (const drop of drops) {
        if (drop.dropped) continue;
        const dx = state.x - drop.x;
        const dz = state.z - drop.z;
        const height = state.y - terrainHeight(drop.x, drop.z);
        if (Math.hypot(dx, dz) < 34 && height < 55 && height > 4 && state.speed < 72) {
          drop.dropped = true;
          drop.beacon.material.color.setHex(0xffe9a8);
          active.dropsDone += 1;
          active.score += MISSIONS.courier.dropScore;
          flash(`CARGO DELIVERED — ${drop.name.toUpperCase()}  +${MISSIONS.courier.dropScore}`);
          if (active.dropsDone >= MISSIONS.courier.dropCount) {
            const bonus = MISSIONS.courier.finishBonus + Math.round(active.timeLeft) * 4;
            active.score += bonus;
            active.finished = true;
            flash(`ALL CARGO DELIVERED  +${bonus} TIME BONUS`);
            return 'mission-complete';
          }
          return 'drop';
        }
      }
    }
    return '';
  }

  // Scores a touchdown for the Sunset Landing sortie.
  function scoreLanding(state) {
    if (!active || active.id !== 'landing') return null;
    const lateral = Math.abs(state.x - RUNWAY.centerX);
    const along = (RUNWAY.centerZ + RUNWAY.length / 2) - state.z;
    const onStrip = lateral < RUNWAY.width / 2 + 6 && along > 0 && along < RUNWAY.length;
    const vertical = Math.abs(state.verticalSpeed);
    const aligned = Math.abs(state.roll) < 0.3 && Math.abs(state.pitch) < 0.25;
    let points = 0;
    const parts = [];
    if (onStrip) {
      points += MISSIONS.landing.landingBase;
      parts.push('ON THE STRIP');
    } else {
      parts.push('OFF THE RUNWAY');
    }
    if (vertical < 6) {
      points += 250;
      parts.push('BUTTER SMOOTH');
    } else if (vertical < 12) {
      points += 120;
      parts.push('FIRM');
    } else {
      parts.push('HARD TOUCHDOWN');
    }
    if (aligned) {
      points += 150;
      parts.push('WINGS LEVEL');
    }
    if (state.speed < 62) {
      points += 100;
      parts.push('SLOW AND STEADY');
    }
    active.landingScore = points;
    active.landingDetail = parts.join(' · ');
    active.score += points;
    active.finished = true;
    flash(`TOUCHDOWN — ${points} PTS · ${active.landingDetail}`);
    return { points, detail: active.landingDetail, onStrip };
  }

  return {
    start,
    update,
    scoreLanding,
    objectiveText,
    flash,
    get active() {
      return active;
    },
    get drops() {
      return drops;
    },
  };
}
