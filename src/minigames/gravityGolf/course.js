// course.js — Sci-fi mini-golf fairway, bank walls, dynamic hole obstacles, cup & ball

import * as THREE from 'three';
import { boxColliders, cameraColliders, throwableCubes } from '../../worlds/worldState.js';
import { disposeObjectTree, trackGeo, trackMat } from '../resources.js';
import {
  COURSE_HALF_W,
  COURSE_HALF_D,
  WALL_HEIGHT,
  BALL_RADIUS,
  LIE_RADIUS,
  CUP_CAPTURE_RADIUS,
  GOLF_ACCENT,
  CUP_GREEN,
  LIE_CYAN,
  HOLES,
} from './config.js';

function addStaticCollider(world, minX, maxX, minY, maxY, minZ, maxZ) {
  const c = { minX, maxX, minY, maxY, minZ, maxZ };
  boxColliders.push(c);
  world.activeColliders.push(c);
  return c;
}

function addHoleCollider(world, minX, maxX, minY, maxY, minZ, maxZ) {
  const c = { minX, maxX, minY, maxY, minZ, maxZ };
  boxColliders.push(c);
  world.holeColliders.push(c);
  return c;
}

export function clearHoleLayout(world) {
  for (const c of world.holeColliders) {
    const idx = boxColliders.indexOf(c);
    if (idx !== -1) boxColliders.splice(idx, 1);
  }
  world.holeColliders.length = 0;

  if (world.holeGroup) {
    disposeObjectTree(world.holeGroup);
    world.group?.remove(world.holeGroup);
    world.holeGroup = null;
  }
}

export function buildGolfCourseBase(world) {
  const totalW = COURSE_HALF_W * 2;
  const totalD = COURSE_HALF_D * 2;

  // 1. Fairway floor
  const floorMat = trackMat(
    world,
    new THREE.MeshStandardMaterial({
      color: 0x0f2419,
      roughness: 0.72,
      metalness: 0.2,
    })
  );
  const floorGeo = trackGeo(world, new THREE.PlaneGeometry(totalW, totalD));
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  world.group.add(floor);

  const grid = new THREE.GridHelper(totalD, 26, 0x22c55e, 0x143322);
  grid.position.y = 0.008;
  grid.scale.x = totalW / totalD;
  world.group.add(grid);

  // 2. Perimeter bank walls (solid colliders for ball bounce + player containment)
  const wallMat = trackMat(
    world,
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.45,
      metalness: 0.55,
    })
  );
  const trimMat = trackMat(
    world,
    new THREE.MeshStandardMaterial({
      color: GOLF_ACCENT,
      emissive: GOLF_ACCENT,
      emissiveIntensity: 0.5,
      roughness: 0.35,
    })
  );

  const wallSpecs = [
    { x: 0, z: -COURSE_HALF_D - 0.3, w: totalW + 1.2, d: 0.6 },
    { x: 0, z: COURSE_HALF_D + 0.3, w: totalW + 1.2, d: 0.6 },
    { x: -COURSE_HALF_W - 0.3, z: 0, w: 0.6, d: totalD },
    { x: COURSE_HALF_W + 0.3, z: 0, w: 0.6, d: totalD },
  ];
  for (const ws of wallSpecs) {
    const geo = trackGeo(world, new THREE.BoxGeometry(ws.w, WALL_HEIGHT, ws.d));
    const mesh = new THREE.Mesh(geo, wallMat);
    mesh.position.set(ws.x, WALL_HEIGHT / 2, ws.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    world.group.add(mesh);

    const trimGeo = trackGeo(world, new THREE.BoxGeometry(ws.w + 0.02, 0.08, ws.d + 0.02));
    const trim = new THREE.Mesh(trimGeo, trimMat);
    trim.position.set(ws.x, WALL_HEIGHT - 0.04, ws.z);
    world.group.add(trim);

    addStaticCollider(
      world,
      ws.x - ws.w / 2,
      ws.x + ws.w / 2,
      0,
      WALL_HEIGHT + 2.0,
      ws.z - ws.d / 2,
      ws.z + ws.d / 2
    );
    cameraColliders.push(mesh);
    world.activeCameraColliders.push(mesh);
  }

  // 3. Lie Radius Ring (shows allowed carry zone around current lie)
  const lieGeo = trackGeo(world, new THREE.RingGeometry(LIE_RADIUS - 0.1, LIE_RADIUS, 40));
  const lieMat = trackMat(
    world,
    new THREE.MeshBasicMaterial({
      color: LIE_CYAN,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    })
  );
  world.lieRing = new THREE.Mesh(lieGeo, lieMat);
  world.lieRing.rotation.x = -Math.PI / 2;
  world.lieRing.position.set(0, 0.02, 0);
  world.group.add(world.lieRing);

  // 4. Golf Ball (throwable)
  const ballGeo = trackGeo(world, new THREE.SphereGeometry(BALL_RADIUS, 24, 18));
  const ballMat = trackMat(
    world,
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.35,
      roughness: 0.2,
      metalness: 0.25,
    })
  );
  const ball = new THREE.Mesh(ballGeo, ballMat);
  ball.castShadow = true;
  ball.receiveShadow = true;
  ball.userData = {
    isGolfBall: true,
    isHeavy: false,
    isHeld: false,
    isActiveShot: false,
    flightTime: 0,
    settleTimer: 0,
    vel: new THREE.Vector3(0, 0, 0),
    angVel: 0,
    radius: BALL_RADIUS,
    halfHeight: BALL_RADIUS,
    restitution: 0.62,
    throwCooldown: 0,
    label: 'Gravity Golf Ball',
  };
  world.group.add(ball);
  throwableCubes.push(ball);
  world.ball = ball;
}

export function loadHoleLayout(world, holeIndex) {
  clearHoleLayout(world);
  const hole = HOLES[holeIndex];
  if (!hole || !world.group) return;

  const hGroup = new THREE.Group();
  world.group.add(hGroup);
  world.holeGroup = hGroup;

  const obsMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.45,
    metalness: 0.55,
  });
  const platMat = new THREE.MeshStandardMaterial({
    color: 0x14532d,
    roughness: 0.65,
    metalness: 0.25,
  });
  const accentMat = new THREE.MeshBasicMaterial({ color: GOLF_ACCENT });

  // Obstacles
  for (const o of hole.obstacles) {
    const geo = new THREE.BoxGeometry(o.w, o.h, o.d);
    const mesh = new THREE.Mesh(geo, obsMat);
    mesh.position.set(o.x, o.y + o.h / 2, o.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    hGroup.add(mesh);

    const rim = new THREE.Mesh(new THREE.BoxGeometry(o.w + 0.04, 0.06, o.d + 0.04), accentMat);
    rim.position.set(o.x, o.y + o.h - 0.03, o.z);
    hGroup.add(rim);

    addHoleCollider(
      world,
      o.x - o.w / 2,
      o.x + o.w / 2,
      o.y,
      o.y + o.h,
      o.z - o.d / 2,
      o.z + o.d / 2
    );
  }

  // Elevated platforms / steps
  for (const p of hole.platforms) {
    const geo = new THREE.BoxGeometry(p.w, p.h, p.d);
    const mesh = new THREE.Mesh(geo, platMat);
    mesh.position.set(p.x, p.y + p.h / 2, p.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    hGroup.add(mesh);

    addHoleCollider(
      world,
      p.x - p.w / 2,
      p.x + p.w / 2,
      p.y,
      p.y + p.h,
      p.z - p.d / 2,
      p.z + p.d / 2
    );
  }

  // Tee pad marker
  const teeGeo = new THREE.CylinderGeometry(0.55, 0.6, 0.04, 24);
  const teeMat = new THREE.MeshStandardMaterial({
    color: LIE_CYAN,
    emissive: LIE_CYAN,
    emissiveIntensity: 0.45,
  });
  const teeMesh = new THREE.Mesh(teeGeo, teeMat);
  teeMesh.position.set(hole.tee.x, hole.tee.y + 0.02, hole.tee.z);
  hGroup.add(teeMesh);

  // Glowing Destination Cup + Flag Pole
  const cupGeo = new THREE.CylinderGeometry(CUP_CAPTURE_RADIUS, CUP_CAPTURE_RADIUS, 0.06, 28);
  const cupMat = new THREE.MeshStandardMaterial({
    color: 0x052e16,
    emissive: CUP_GREEN,
    emissiveIntensity: 0.75,
  });
  const cupMesh = new THREE.Mesh(cupGeo, cupMat);
  cupMesh.position.set(hole.cup.x, hole.cup.y + 0.03, hole.cup.z);
  hGroup.add(cupMesh);

  const cupRing = new THREE.Mesh(
    new THREE.RingGeometry(CUP_CAPTURE_RADIUS - 0.08, CUP_CAPTURE_RADIUS + 0.08, 32),
    new THREE.MeshBasicMaterial({ color: CUP_GREEN, side: THREE.DoubleSide })
  );
  cupRing.rotation.x = -Math.PI / 2;
  cupRing.position.set(hole.cup.x, hole.cup.y + 0.045, hole.cup.z);
  hGroup.add(cupRing);

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 2.2, 8),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8, roughness: 0.2 })
  );
  pole.position.set(hole.cup.x, hole.cup.y + 1.1, hole.cup.z);
  hGroup.add(pole);

  const flag = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.34, 0.04),
    new THREE.MeshBasicMaterial({ color: CUP_GREEN })
  );
  flag.position.set(hole.cup.x + 0.28, hole.cup.y + 1.98, hole.cup.z);
  hGroup.add(flag);
}
