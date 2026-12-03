import * as THREE from 'three';
import { boxColliders, cameraColliders } from '../worldState.js';
import * as plan from './layout.js';
import { buildChamber, createChamberMaterials } from './chamber.js';

export function buildFacility() {
  const group = new THREE.Group();
  group.name = 'Facility';
  const cube = new THREE.BoxGeometry();
  const steel = color => new THREE.MeshStandardMaterial({ color, roughness: .78 });
  const glow = color => new THREE.MeshBasicMaterial({ color });
  const wall = steel(0x46576a), deck = steel(0x65788a), frame = steel(0x1d2d40);
  const panel = steel(0xb3c6cf), cyan = glow(0x70efff), white = glow(0xe2faff);
  const signal = glow(0xffad38);
  const chamber = createChamberMaterials(steel, glow);
  const glass = new THREE.MeshBasicMaterial({
    color: 0x87eaff, transparent: true, opacity: .065, depthWrite: false,
  });
  const batches = new Map();

  function mesh([x, X, z, Z, y, Y], material) {
    const part = new THREE.Mesh(cube, material);
    part.scale.set(X - x, Y - y, Z - z);
    part.position.set((X+x)/2, (Y+y)/2, (Z+z)/2);
    part.updateMatrixWorld();
    return part;
  }
  function batch(part) {
    if (!batches.has(part.material)) batches.set(part.material, []);
    batches.get(part.material).push(part.matrix);
  }
  function opaque(bounds, material, moving = false) {
    const part = mesh(bounds, material);
    cameraColliders.push(part);
    if (moving) group.add(part);
    else batch(part);
    return part;
  }
  function solid(bounds, material) {
    boxColliders.push(plan.collider(bounds));
    opaque(bounds, material);
  }
  // Flush paint and luminous inlays use their host's collision.
  const mark = (bounds, material) => batch(mesh(bounds, material));
  function chamfer(bounds, material) {
    boxColliders.push(plan.collider(bounds));
    const proxy = mesh(bounds, material);
    cameraColliders.push(proxy);
    // The shared profile faces west. Its axis-aligned proxy encloses the bevels.
    const part = new THREE.Mesh(chamber.chamfer, material);
    part.position.copy(proxy.position);
    part.scale.set(proxy.scale.z, proxy.scale.y, proxy.scale.x);
    part.rotation.y = -Math.PI/2;
    part.receiveShadow = true;
    group.add(part);
  }

  for (const [i, rect] of plan.decks.entries()) {
    const balcony = i === plan.decks.length - 1;
    solid([...rect, balcony ? -.5 : -.25, 0], i === 0 ? chamber.flooring : deck);
    if (!balcony) solid([...rect, 4, 4.25], frame);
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
  boxColliders.push(plan.collider(consoleTop));
  cameraColliders.push(mesh(consoleTop, chamber.dark));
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
  const [a, b, c, d] = plan.overlook;
  for (const x of [a, b-.08]) mark([x, x+.08, c, d, .005, .009], white);
  for (const z of [c, d-.08]) mark([a+.08, b-.08, z, z+.08, .005, .009], white);

  for (const bounds of plan.enclosure) solid(bounds, wall);
  solid(plan.tower, panel);
  solid(plan.bridge, frame);
  mark([-14, 10, -45.995, -45.99, -8.3, -8.1], cyan);
  for (const x of [10.5, 15.25]) mark([x, x+.25, -44.995, -44.99, -19, 19], cyan);
  for (let y = -16; y <= 16; y += 8) {
    solid([9.6, 16.4, -45, -44.5, y-.8, y], frame);
    solid([-14, 34, -68, -64, y-.75, y], frame);
    for (let x = -14; x < 34; x += 12) {
      mark([x+1, x+11, -63.995, -63.99, y-.35, y-.15], white);
    }
  }
  for (let x = -8; x < 34; x += 12) {
    solid([x-1, x+1, -64, -63, -24, 24], panel);
    mark([x-2, x+2, -64, -24, 23.99, 23.995], white);
  }
  for (const rect of plan.screens) {
    boxColliders.push(plan.collider([...rect, 0, 6]));
    const pane = mesh([...rect, 0, 6], glass);
    pane.renderOrder = 1;
    group.add(pane);
    opaque([...rect, 1, 1.1], frame);
    opaque([...rect, 5.9, 6], frame);
    const [x, X, z, Z] = rect;
    const across = X-x > Z-z;
    const count = across ? 3 : 2;
    for (let i = 0; i <= count; i++) {
      const p = (across ? X-x-.1 : Z-z-.1) * i / count;
      const post = across ? [x+p, x+p+.1, z, Z] : [x, X, z+p, z+p+.1];
      opaque([...post, 0, 1], frame);
      opaque([...post, 1.1, 5.9], frame);
    }
  }
  for (const [material, matrices] of batches) {
    const parts = new THREE.InstancedMesh(cube, material, matrices.length);
    matrices.forEach((matrix, i) => parts.setMatrixAt(i, matrix));
    parts.receiveShadow = !material.isMeshBasicMaterial;
    parts.computeBoundingSphere();
    group.add(parts);
  }
  for (const [x, y, z, power, range, color = 0xb5edff] of [
    [0, 3.72, -2.9, 40, 12, 0xffc587], [0, 3.72, 2.4, 31, 10, 0xffd0a0],
    [2.05, 1.9, 1, 2, 3, 0xff9b44], [-2.9, 1.65, -3.8, 3, 3, 0x7ce9ff],
    [0, 3.65, -7.6, 15, 6, 0xffd0a0],
    [2, 3, -12, 25, 9], [10, 3, -17, 32, 10],
    [10, 10, -26, 260, 24], [8, 16, -36, 800, 38],
  ]) {
    const light = new THREE.PointLight(color, power, range);
    light.position.set(x, y, z);
    group.add(light);
  }
  return {
    group, leaves,
    setAccess(active) {
      signal.color.setHex(active ? 0x70efff : 0xffad38);
      indicator.scale.x = active ? .16 : .68;
      indicator.scale.y = active ? .4 : .13;
    },
    dispose() {
      group.removeFromParent();
      for (const child of group.children) if (child.isInstancedMesh) child.dispose();
      cube.dispose();
      chamber.dispose();
      for (const material of [wall, deck, frame, panel, cyan, white, signal, glass]) material.dispose();
    },
  };
}
