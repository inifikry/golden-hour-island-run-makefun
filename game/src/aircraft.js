// Golden Hour Island Run — the aircraft.
// A bright red-orange bush plane assembled from Three.js primitives:
// capsule fuselage, swept wings, tail, a spinning propeller and
// glowing navigation lights. Built to read at a glance from the
// chase camera, and to look like something that was put together,
// not drawn flat.
import * as THREE from 'three';
import { PLANE } from './config.js';

export function buildAircraft() {
  const group = new THREE.Group();
  group.name = 'sunbirdPlane';
  const bodyMaterial = new THREE.MeshLambertMaterial({ color: PLANE.colorBody });
  const wingMaterial = new THREE.MeshLambertMaterial({ color: PLANE.colorWing });
  const trimMaterial = new THREE.MeshLambertMaterial({ color: PLANE.colorTrim });
  const glassMaterial = new THREE.MeshLambertMaterial({ color: PLANE.colorGlass });
  const darkMaterial = new THREE.MeshLambertMaterial({ color: 0x2a2a2e });

  // Fuselage: a capsule lying along -Z (nose points -Z).
  const fuselage = new THREE.Mesh(new THREE.CapsuleGeometry(1.5, 6.5, 6, 12), bodyMaterial);
  fuselage.rotation.x = Math.PI / 2;
  fuselage.position.z = 0.4;
  group.add(fuselage);

  // Nose cone and spinner.
  const nose = new THREE.Mesh(new THREE.ConeGeometry(1.5, 2.2, 12), trimMaterial);
  nose.rotation.x = -Math.PI / 2;
  nose.position.z = -4.6;
  group.add(nose);

  // Canopy: a flattened glass dome over the cockpit.
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 8), glassMaterial);
  canopy.scale.set(1, 0.62, 1.9);
  canopy.position.set(0, 1.25, -1.2);
  group.add(canopy);

  // Main wing: one wide, slightly swept box with rounded tips.
  const wing = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.32, 2.6), wingMaterial);
  wing.position.set(0, 0.15, -0.6);
  group.add(wing);
  for (const side of [-1, 1]) {
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 2.2), trimMaterial);
    tip.position.set(side * 7.9, 0.15, -0.6);
    group.add(tip);
    const light = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 8, 6),
      new THREE.MeshBasicMaterial({ color: side < 0 ? 0xff2a1a : 0x2aff66 }),
    );
    light.position.set(side * 7.95, 0.15, -0.6);
    group.add(light);
  }

  // Tailplane and fin.
  const tailplane = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.26, 1.7), wingMaterial);
  tailplane.position.set(0, 0.35, 4.4);
  group.add(tailplane);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.2, 2.4), bodyMaterial);
  fin.position.set(0, 1.7, 4.3);
  group.add(fin);
  const finTip = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.5, 2.4), trimMaterial);
  finTip.position.set(0, 3.3, 4.3);
  group.add(finTip);

  // Fixed landing gear: two struts and wheels.
  for (const side of [-1, 1]) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.2, 6), darkMaterial);
    strut.position.set(side * 1.6, -1.9, -0.8);
    group.add(strut);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.5, 12), darkMaterial);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(side * 1.7, -2.9, -0.8);
    group.add(wheel);
  }

  // Propeller: hub plus two blades, spun by the update step.
  const propeller = new THREE.Group();
  propeller.name = 'propeller';
  const hub = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), darkMaterial);
  propeller.add(hub);
  for (const angle of [0, Math.PI / 2]) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6.4, 0.18), trimMaterial);
    blade.rotation.z = angle;
    propeller.add(blade);
  }
  propeller.position.z = -5.9;
  group.add(propeller);

  // A faint glow disc behind the propeller, for the sunset backlight.
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(3.4, 24),
    new THREE.MeshBasicMaterial({
      color: 0xffc27a,
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  disc.position.z = -5.8;
  group.add(disc);

  return {
    group,
    propeller,
    update(dt, throttle, speed) {
      const spin = 6 + throttle * 34 + speed * 0.12;
      propeller.rotation.z += spin * dt;
    },
  };
}
