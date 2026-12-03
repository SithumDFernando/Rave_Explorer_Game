import * as THREE from 'three';
import { boxColliders, cameraColliders } from '../worldState.js';
import * as plan from './layout.js';
import { createSectorGeometry } from './sectorGeometry.js';
import { buildChamber, createChamberMaterials } from './chamber.js';

export function buildActivationSector() {
  const sector = createSectorGeometry('S01 Activation and link');
  const { group, cube, steel, glow, mesh, opaque, solid, mark, register } = sector;
  const wall = steel(0x46576a), deck = steel(0x65788a), frame = steel(0x1d2d40);
  const cyan = glow(0x70efff), white = glow(0xe2faff), signal = glow(0xffad38);
  const chamber = createChamberMaterials(
    color => new THREE.MeshStandardMaterial({ color, roughness: .78 }),
    color => new THREE.MeshBasicMaterial({ color }),
  );
  function chamfer(bounds, material) {
    register(boxColliders, plan.collider(bounds));
    const proxy = mesh(bounds, material);
    register(cameraColliders, proxy);
    // The shared profile faces west. Its axis-aligned proxy encloses the bevels.
    const part = new THREE.Mesh(chamber.chamfer, material);
    part.position.copy(proxy.position);
    part.scale.set(proxy.scale.z, proxy.scale.y, proxy.scale.x);
    part.rotation.y = -Math.PI/2;
    part.receiveShadow = true;
    group.add(part);
  }

  for (const [i, rect] of plan.decks.slice(0, -1).entries()) {
    solid([...rect, -.25, 0], i === 0 ? chamber.flooring : deck);
    solid([...rect, 4, 4.25], frame);
  }
  for (const rect of plan.walls) solid([...rect, 0, 4], wall);
  for (const side of [-1, 1]) {
    for (const [x, X, z, Z] of plan.jambs) {
      solid([side < 0 ? -X : x, side < 0 ? -x : X, z, Z, 0, 4], chamber.dark);
    }
  }
  buildChamber({ solid, mark, chamfer, accessSignal: signal }, chamber);
  const [west,east,north,south] = plan.terminal;
  solid([west,east,north,south,0,1.02], chamber.dark);
  solid([west,east,north,south-.35,1.02,1.6], chamber.dark);
  const consoleFace = new THREE.Mesh(cube, chamber.hardware);
  consoleFace.position.set(-3,1.29,-4.13);
  consoleFace.rotation.x = -.54;
  consoleFace.scale.set(1,.67,.085);
  group.add(consoleFace);
  // Encloses the sloping front and gives the camera a conservative solid boundary.
  const consoleTop = [west,east,-4.4,-3.92,.98,1.6];
  register(boxColliders, plan.collider(consoleTop));
  register(cameraColliders, mesh(consoleTop, chamber.dark));
  const display = new THREE.Mesh(cube, chamber.screen);
  display.position.set(0,.059,.51);
  display.scale.set(.82,.69,.035);
  consoleFace.add(display);
  const indicator = mesh([-3.34, -2.66, -3.91, -3.905, .89, .99], signal);
  group.add(indicator);
  mark([-3.58, -2.42, -3.95, -3.83, .005, .009], signal);
  for (let z = -3.5; z < -1; z += .6) {
    mark([-3.12, -2.88, z, z+.3, .005, .009], signal);
  }
  for (let x = -3; x < -.5; x += .6) {
    mark([x, x+.3, -.72, -.48, .005, .009], signal);
  }

  const leaves = [-1, 1].map(side => {
    const [x, X, ...rest] = plan.opening;
    const leaf = opaque([side < 0 ? x : 0, side < 0 ? 0 : X, ...rest], chamber.dark, true);
    leaf.name = side < 0 ? 'Access left' : 'Access right';
    const seam = new THREE.Mesh(cube, signal);
    seam.scale.set(.055, .74, .025);
    seam.position.set(-side * .46, 0, .54);
    leaf.add(seam);
    for (const height of [-.34,-.18,.18,.34]) {
      const joint = new THREE.Mesh(cube, chamber.hardware);
      joint.scale.set(.92,.005,.014);
      joint.position.set(0,height,.502);
      leaf.add(joint);
    }
    return leaf;
  });
  // Ceiling slots and continuous guide stripes lead around the blind returns.
  for (const x of [-1, 1]) {
    mark([x-.04, x+.04, -12+x+.04, -6, .005, .009], cyan);
    mark([x-.04, 10-x+.04, -12+x-.04, -12+x+.04, .005, .009], cyan);
    mark([10-x-.04, 10-x+.04, -20, -12+x-.04, .005, .009], cyan);
  }
  mark([-1.6, 7.6, -13.995, -13.99, 1.3, 1.42], cyan);
  mark([8.5, 11.5, -19, -15, 3.99, 3.995], white);
  for (const fixture of [
    [0, 3.72, -2.9, 40, 12, 0xffc587], [0, 3.72, 2.4, 31, 10, 0xffd0a0],
    [2.05, 1.9, 1, 2, 3, 0xff9b44], [-2.9, 1.65, -3.8, 3, 3, 0x7ce9ff],
    [0, 3.65, -7.6, 15, 6, 0xffd0a0],
    [2, 3, -12, 25, 9], [10, 3, -17, 32, 10],
  ]) sector.light(...fixture);
  sector.finish();
  return {
    group, leaves,
    setAccess(active) {
      signal.color.setHex(active ? 0x70efff : 0xffad38);
      indicator.scale.x = active ? .16 : .68;
      indicator.scale.y = active ? .4 : .13;
    },
    dispose() {
      sector.dispose();
      chamber.dispose();
    },
  };
}
