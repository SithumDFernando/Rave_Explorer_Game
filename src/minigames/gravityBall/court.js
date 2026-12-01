// court.js — Neon sports court, shooting zones, backboards, hoops, and ball dispenser

import * as THREE from 'three';
import { boxColliders, throwableCubes } from '../../worlds/worldState.js';
import { trackGeo, trackMat } from '../resources.js';
import {
  BALL_RADIUS,
  BALL_SPAWN,
  COURT_HALF_W,
  COURT_HALF_D,
  HOOP_DEFS,
} from './config.js';

function addStaticBox(world, x, y, z, w, h, d, mat, surface = 'metal') {
  const geo = trackGeo(world, new THREE.BoxGeometry(w, h, d));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  world.group.add(mesh);

  boxColliders.push({
    minX: x - w * 0.5,
    maxX: x + w * 0.5,
    minY: y - h * 0.5,
    maxY: y + h * 0.5,
    minZ: z - d * 0.5,
    maxZ: z + d * 0.5,
    surface,
  });
  return mesh;
}

export function buildGravityBallCourt(world) {
  // Court floor (brightened indoor sports court)
  const floorGeo = trackGeo(world, new THREE.BoxGeometry(COURT_HALF_W * 2, 0.4, COURT_HALF_D * 2));
  const floorMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.48,
    metalness: 0.25,
  }));
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.position.set(0, -0.2, 0);
  floor.receiveShadow = true;
  world.group.add(floor);

  // Overhead stadium fill lights
  const mainCourtLight = new THREE.PointLight(0xffffff, 18, 42);
  mainCourtLight.position.set(0, 10.5, 1.5);
  world.group.add(mainCourtLight);

  const hoopFillLight = new THREE.PointLight(0xbae6fd, 14, 34);
  hoopFillLight.position.set(0, 8.5, -5.0);
  world.group.add(hoopFillLight);

  // Court perimeter walls (solid colliders so balls & player stay in-bounds)
  const wallMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.45,
    metalness: 0.45,
  }));
  addStaticBox(world, 0, 1.4, -COURT_HALF_D - 0.3, COURT_HALF_W * 2 + 1.2, 3.2, 0.6, wallMat);
  addStaticBox(world, 0, 1.4, COURT_HALF_D + 0.3, COURT_HALF_W * 2 + 1.2, 3.2, 0.6, wallMat);
  addStaticBox(world, -COURT_HALF_W - 0.3, 1.4, 0, 0.6, 3.2, COURT_HALF_D * 2 + 1.2, wallMat);
  addStaticBox(world, COURT_HALF_W + 0.3, 1.4, 0, 0.6, 3.2, COURT_HALF_D * 2 + 1.2, wallMat);

  // Neon court center line & key arc (offset +0.012 above y=0 to avoid Z-fighting)
  const lineMat = trackMat(world, new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.55,
  }));
  const midLineGeo = trackGeo(world, new THREE.PlaneGeometry(COURT_HALF_W * 1.85, 0.14));
  const midLine = new THREE.Mesh(midLineGeo, lineMat);
  midLine.rotation.x = -Math.PI * 0.5;
  midLine.position.set(0, 0.012, 3.2);
  world.group.add(midLine);

  // Ball Dispenser Pad
  const padGeo = trackGeo(world, new THREE.CylinderGeometry(0.9, 1.05, 0.08, 24));
  const padMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.4,
    metalness: 0.6,
  }));
  const pad = new THREE.Mesh(padGeo, padMat);
  pad.position.set(BALL_SPAWN[0], 0.04, BALL_SPAWN[2]);
  pad.receiveShadow = true;
  world.group.add(pad);

  const padRingGeo = trackGeo(world, new THREE.RingGeometry(0.65, 0.82, 24));
  const padRingMat = trackMat(world, new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.85,
  }));
  const padRing = new THREE.Mesh(padRingGeo, padRingMat);
  padRing.rotation.x = -Math.PI * 0.5;
  padRing.position.set(BALL_SPAWN[0], 0.088, BALL_SPAWN[2]);
  world.group.add(padRing);

  // Build 3 Hoops (pole + backboard collider + glowing rim)
  const poleMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.4,
    metalness: 0.7,
  }));
  const backboardMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.25,
    metalness: 0.3,
    transparent: true,
    opacity: 0.86,
  }));

  for (const def of HOOP_DEFS) {
    const rimMat = trackMat(world, new THREE.MeshStandardMaterial({
      color: def.colorInt,
      emissive: def.colorInt,
      emissiveIntensity: 1.35,
      roughness: 0.25,
    }));

    // Support pole behind backboard
    const poleZ = def.z - def.apertureRadius - 0.35;
    addStaticBox(world, def.x, (def.y + 0.5) * 0.5, poleZ - 0.25, 0.28, def.y + 0.5, 0.28, poleMat);

    // Backboard with solid boxCollider for bank shots
    addStaticBox(world, def.x, def.y + 0.55, poleZ, 2.2, 1.45, 0.12, backboardMat);

    // Glowing backboard target square (slightly in front of backboard to avoid Z-fighting)
    const sqGeo = trackGeo(world, new THREE.RingGeometry(0.28, 0.36, 4));
    const sqMesh = new THREE.Mesh(sqGeo, rimMat);
    sqMesh.rotation.z = Math.PI * 0.25;
    sqMesh.position.set(def.x, def.y + 0.45, poleZ + 0.072);
    world.group.add(sqMesh);

    // Hoop torus rim
    const rimGeo = trackGeo(world, new THREE.TorusGeometry(def.apertureRadius, 0.07, 12, 28));
    const rimMesh = new THREE.Mesh(rimGeo, rimMat);
    rimMesh.rotation.x = Math.PI * 0.5;
    rimMesh.position.set(def.x, def.y, def.z);
    world.group.add(rimMesh);

    // Floor shadow target ring beneath each hoop
    const floorRingGeo = trackGeo(world, new THREE.RingGeometry(0.55, 0.72, 24));
    const floorRingMat = trackMat(world, new THREE.MeshBasicMaterial({
      color: def.colorInt,
      transparent: true,
      opacity: 0.45,
    }));
    const floorRing = new THREE.Mesh(floorRingGeo, floorRingMat);
    floorRing.rotation.x = -Math.PI * 0.5;
    floorRing.position.set(def.x, 0.014, def.z);
    world.group.add(floorRing);

    world.hoops.push({
      ...def,
      rimMesh,
    });
  }
}

export function spawnEnergyBall(world) {
  const grp = new THREE.Group();
  grp.position.set(BALL_SPAWN[0], BALL_SPAWN[1], BALL_SPAWN[2]);

  const ballGeo = trackGeo(world, new THREE.SphereGeometry(BALL_RADIUS, 18, 14));
  const ballMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 0.45,
    roughness: 0.35,
    metalness: 0.2,
  }));
  const mesh = new THREE.Mesh(ballGeo, ballMat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  grp.add(mesh);

  const bandGeo = trackGeo(world, new THREE.TorusGeometry(BALL_RADIUS * 1.01, 0.02, 8, 24));
  const bandMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 0.9,
  }));
  const band = new THREE.Mesh(bandGeo, bandMat);
  grp.add(band);

  grp.userData = {
    vel: new THREE.Vector3(),
    angVel: 0,
    radius: BALL_RADIUS,
    halfHeight: BALL_RADIUS,
    isHeavy: false,
    isExplosive: false,
    kind: 'gravity-ball',
    isHeld: false,
    locked: false,
    isActiveShot: false,
    scoredHoop: false,
    flightTime: 0,
    prevY: BALL_SPAWN[1],
  };

  world.group.add(grp);
  throwableCubes.push(grp);
  world.ball = grp;
  return grp;
}
