// arena.js — Compact 3x3 target socket arena for Bot Bash

import * as THREE from 'three';
import { boxColliders } from '../../worlds/worldState.js';
import { trackGeo, trackMat } from '../resources.js';
import {
  ARENA_HALF_EXTENT,
  SOCKET_COORDS,
  BOT_BASH_ACCENT,
  STANDARD_CYAN,
  HEAVY_GOLD,
} from './config.js';

function addTrackedCollider(world, minX, maxX, minY, maxY, minZ, maxZ) {
  const c = { minX, maxX, minY, maxY, minZ, maxZ };
  boxColliders.push(c);
  world.activeColliders.push(c);
  return c;
}

export function buildBotBashArena(world) {
  const size = ARENA_HALF_EXTENT * 2;

  const floorMat = trackMat(
    world,
    new THREE.MeshStandardMaterial({
      color: 0x1e1b2e,
      roughness: 0.72,
      metalness: 0.25,
    })
  );
  const wallMat = trackMat(
    world,
    new THREE.MeshStandardMaterial({
      color: 0x2e1065,
      roughness: 0.55,
      metalness: 0.45,
    })
  );
  const socketBaseMat = trackMat(
    world,
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.45,
      metalness: 0.75,
    })
  );

  // Main floor
  const floorGeo = trackGeo(world, new THREE.BoxGeometry(size + 1.0, 0.4, size + 1.0));
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.position.set(0, -0.2, 0);
  floor.receiveShadow = true;
  world.group.add(floor);

  // Grid helper (+0.01 above floor to avoid Z-fighting)
  const grid = new THREE.GridHelper(size, 15, BOT_BASH_ACCENT, 0x312e81);
  grid.position.y = 0.01;
  world.group.add(grid);

  // Perimeter walls with solid colliders
  const wallH = 1.6;
  const wallT = 0.5;
  const walls = [
    { x: 0, z: -ARENA_HALF_EXTENT - wallT * 0.5, w: size + wallT * 2, d: wallT },
    { x: 0, z: ARENA_HALF_EXTENT + wallT * 0.5, w: size + wallT * 2, d: wallT },
    { x: -ARENA_HALF_EXTENT - wallT * 0.5, z: 0, w: wallT, d: size },
    { x: ARENA_HALF_EXTENT + wallT * 0.5, z: 0, w: wallT, d: size },
  ];
  for (const w of walls) {
    const geo = trackGeo(world, new THREE.BoxGeometry(w.w, wallH, w.d));
    const mesh = new THREE.Mesh(geo, wallMat);
    mesh.position.set(w.x, wallH * 0.5, w.z);
    mesh.receiveShadow = true;
    world.group.add(mesh);
    addTrackedCollider(world, w.x - w.w * 0.5, w.x + w.w * 0.5, 0, wallH, w.z - w.d * 0.5, w.z + w.d * 0.5);
  }

  // Shared geometries for 3x3 target sockets & pop-up bots
  const padGeo = trackGeo(world, new THREE.CylinderGeometry(0.75, 0.82, 0.08, 24));
  const ringGeo = trackGeo(world, new THREE.RingGeometry(0.84, 1.02, 24));
  ringGeo.rotateX(-Math.PI / 2);

  const botBodyGeo = trackGeo(world, new THREE.CylinderGeometry(0.42, 0.48, 0.78, 18));
  const botHeadGeo = trackGeo(world, new THREE.BoxGeometry(0.62, 0.46, 0.52));
  const visorGeo = trackGeo(world, new THREE.BoxGeometry(0.50, 0.16, 0.06));
  const antennaGeo = trackGeo(world, new THREE.CylinderGeometry(0.03, 0.03, 0.28, 8));

  const visorMat = trackMat(
    world,
    new THREE.MeshBasicMaterial({ color: 0x0f172a })
  );

  for (let i = 0; i < SOCKET_COORDS.length; i++) {
    const [sx, sz] = SOCKET_COORDS[i];

    const pad = new THREE.Mesh(padGeo, socketBaseMat);
    pad.position.set(sx, 0.04, sz);
    pad.receiveShadow = true;
    world.group.add(pad);

    const ringMat = trackMat(
      world,
      new THREE.MeshBasicMaterial({
        color: 0x475569,
        transparent: true,
        opacity: 0.75,
      })
    );
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(sx, 0.018, sz);
    world.group.add(ring);

    // Pop-up bot group
    const botMat = trackMat(
      world,
      new THREE.MeshStandardMaterial({
        color: STANDARD_CYAN,
        emissive: STANDARD_CYAN,
        emissiveIntensity: 0.35,
        roughness: 0.3,
        metalness: 0.65,
      })
    );
    const botGroup = new THREE.Group();
    botGroup.position.set(sx, -1.1, sz);
    botGroup.visible = false;

    const body = new THREE.Mesh(botBodyGeo, botMat);
    body.position.y = 0.42;
    body.castShadow = true;
    botGroup.add(body);

    const head = new THREE.Mesh(botHeadGeo, botMat);
    head.position.y = 1.02;
    head.castShadow = true;
    botGroup.add(head);

    const visor = new THREE.Mesh(visorGeo, visorMat);
    visor.position.set(0, 1.04, 0.26);
    botGroup.add(visor);

    const antenna = new THREE.Mesh(antennaGeo, socketBaseMat);
    antenna.position.y = 1.38;
    botGroup.add(antenna);

    world.group.add(botGroup);

    world.targets.push({
      index: i,
      x: sx,
      z: sz,
      state: 'hidden', // 'hidden' | 'warning' | 'active' | 'hit' | 'retract'
      timer: 0,
      isHeavy: false,
      hp: 1,
      hitThisCycle: false,
      botGroup,
      botMat,
      ringMat,
      headColor: STANDARD_CYAN,
      heavyColor: HEAVY_GOLD,
    });
  }
}
