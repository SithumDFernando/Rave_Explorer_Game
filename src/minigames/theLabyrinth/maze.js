// maze.js — Teal modular maze geometry, gates, switches, tokens, and landmarks for The Labyrinth

import * as THREE from 'three';
import { boxColliders, cameraColliders, interactables } from '../../worlds/worldState.js';
import { ASSET_KITS } from '../../worlds/assetPaths.js';
import { loadGLTF, trackGeo, trackMat } from '../resources.js';
import {
  CELL_SIZE,
  WALL_HEIGHT,
  GRID_ROWS,
  GRID_COLS,
  MAZE_GRID,
  LABYRINTH_TEAL,
  TOKEN_GOLD,
  cellToWorld,
} from './config.js';

function addTrackedCollider(world, minX, maxX, minY, maxY, minZ, maxZ) {
  const c = { minX, maxX, minY, maxY, minZ, maxZ };
  boxColliders.push(c);
  world.activeColliders.push(c);
  return c;
}

export function setGateColliderActive(world, gate, active) {
  if (!gate) return;
  const idx = boxColliders.indexOf(gate.collider);
  if (active && idx === -1) {
    boxColliders.push(gate.collider);
  } else if (!active && idx !== -1) {
    boxColliders.splice(idx, 1);
  }
  const cIdx = cameraColliders.indexOf(gate.mesh);
  if (active && cIdx === -1) {
    cameraColliders.push(gate.mesh);
  } else if (!active && cIdx !== -1) {
    cameraColliders.splice(cIdx, 1);
  }
}

function addTrackedInteractable(world, entry) {
  interactables.push(entry);
  world.activeInteractables.push(entry);
  return entry;
}

function loadOptionalGLTF(world, epoch, kitPath, file, pos, opts = {}) {
  const { rotY = 0, scale = 1.0 } = opts;
  return loadGLTF(kitPath, file)
    .then((gltf) => {
      if (!world.mounted || epoch !== world.mountEpoch || !world.group) return null;
      const model = gltf.scene;
      model.position.copy(pos);
      model.rotation.y = rotY;
      model.scale.setScalar(scale);
      model.traverse((c) => {
        if (c.isMesh) {
          c.castShadow = true;
          c.receiveShadow = true;
        }
      });
      world.group.add(model);
      return model;
    })
    .catch((err) => {
      console.warn(`[TheLabyrinth] Failed to load ${file}:`, err);
      return null;
    });
}

export function buildLabyrinthMaze(world, { onToggleGate, onUseHint }) {
  const epoch = world.mountEpoch;
  const totalW = GRID_COLS * CELL_SIZE;
  const totalD = GRID_ROWS * CELL_SIZE;

  const floorMat = trackMat(
    world,
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.78,
      metalness: 0.25,
    })
  );
  const wallMat = trackMat(
    world,
    new THREE.MeshStandardMaterial({
      color: 0x115e59,
      roughness: 0.55,
      metalness: 0.35,
    })
  );
  const wallTrimMat = trackMat(
    world,
    new THREE.MeshStandardMaterial({
      color: LABYRINTH_TEAL,
      emissive: LABYRINTH_TEAL,
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.6,
    })
  );
  const gateMat = trackMat(
    world,
    new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.72,
      roughness: 0.2,
    })
  );

  // Main floor slab
  const floorGeo = trackGeo(world, new THREE.BoxGeometry(totalW + 1.6, 0.4, totalD + 1.6));
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.set(0, -0.2, 0);
  floorMesh.receiveShadow = true;
  world.group.add(floorMesh);

  // Subtle floor grid overlay (+0.01 above floor to avoid Z-fighting)
  const grid = new THREE.GridHelper(totalW, GRID_COLS, 0x14b8a6, 0x1e293b);
  grid.position.y = 0.01;
  world.group.add(grid);

  // Outer perimeter walls
  const perimT = 0.6;
  const halfW = totalW * 0.5;
  const halfD = totalD * 0.5;
  const perimSpecs = [
    { x: 0, z: -halfD - perimT * 0.5, w: totalW + perimT * 2, d: perimT },
    { x: 0, z: halfD + perimT * 0.5, w: totalW + perimT * 2, d: perimT },
    { x: -halfW - perimT * 0.5, z: 0, w: perimT, d: totalD },
    { x: halfW + perimT * 0.5, z: 0, w: perimT, d: totalD },
  ];
  for (const p of perimSpecs) {
    const geo = trackGeo(world, new THREE.BoxGeometry(p.w, WALL_HEIGHT, p.d));
    const mesh = new THREE.Mesh(geo, wallMat);
    mesh.position.set(p.x, WALL_HEIGHT * 0.5, p.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    world.group.add(mesh);
    cameraColliders.push(mesh);
    world.activeCameraColliders.push(mesh);
    addTrackedCollider(world, p.x - p.w * 0.5, p.x + p.w * 0.5, 0, WALL_HEIGHT, p.z - p.d * 0.5, p.z + p.d * 0.5);
  }

  // Shared wall block & trim geometry
  const wallBlockGeo = trackGeo(world, new THREE.BoxGeometry(CELL_SIZE, WALL_HEIGHT, CELL_SIZE));
  const wallCapGeo = trackGeo(world, new THREE.BoxGeometry(CELL_SIZE + 0.04, 0.14, CELL_SIZE + 0.04));
  const gateGeo = trackGeo(world, new THREE.BoxGeometry(CELL_SIZE * 0.92, WALL_HEIGHT * 0.9, 0.36));
  const tokenGeo = trackGeo(world, new THREE.OctahedronGeometry(0.36, 0));
  const tokenMat = trackMat(
    world,
    new THREE.MeshStandardMaterial({
      color: TOKEN_GOLD,
      emissive: TOKEN_GOLD,
      emissiveIntensity: 0.75,
      roughness: 0.2,
      metalness: 0.7,
    })
  );
  const beamGeo = trackGeo(world, new THREE.CylinderGeometry(0.18, 0.18, 7.0, 12));
  const beamMat = trackMat(
    world,
    new THREE.MeshBasicMaterial({
      color: TOKEN_GOLD,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    })
  );

  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const code = MAZE_GRID[r][c];
      const { x, z } = cellToWorld(r, c);

      if (code === '#') {
        const wall = new THREE.Mesh(wallBlockGeo, wallMat);
        wall.position.set(x, WALL_HEIGHT * 0.5, z);
        wall.castShadow = true;
        wall.receiveShadow = true;
        world.group.add(wall);

        const cap = new THREE.Mesh(wallCapGeo, wallTrimMat);
        cap.position.set(x, WALL_HEIGHT + 0.07, z);
        world.group.add(cap);

        cameraColliders.push(wall);
        world.activeCameraColliders.push(wall);
        addTrackedCollider(
          world,
          x - CELL_SIZE * 0.5,
          x + CELL_SIZE * 0.5,
          0,
          WALL_HEIGHT,
          z - CELL_SIZE * 0.5,
          z + CELL_SIZE * 0.5
        );
      } else if (code === 'a' || code === 'b') {
        const gateId = code === 'a' ? 'A' : 'B';
        const mesh = new THREE.Mesh(gateGeo, gateMat);
        mesh.position.set(x, WALL_HEIGHT * 0.45, z);
        world.group.add(mesh);

        const collider = {
          minX: x - CELL_SIZE * 0.46,
          maxX: x + CELL_SIZE * 0.46,
          minY: 0,
          maxY: WALL_HEIGHT,
          minZ: z - 0.22,
          maxZ: z + 0.22,
        };
        const gateObj = { id: gateId, mesh, collider, open: false, x, z };
        world.gates[gateId] = gateObj;
        world.activeColliders.push(collider);
        world.activeCameraColliders.push(mesh);
        setGateColliderActive(world, gateObj, true);
      } else if (code === 'A' || code === 'B') {
        const gateId = code;
        const leverPos = new THREE.Vector3(x, 0, z);
        addTrackedCollider(world, x - 0.45, x + 0.45, 0, 0.8, z - 0.45, z + 0.45);
        addTrackedInteractable(world, {
          id: `labyrinth-switch-${gateId}`,
          position: leverPos.clone(),
          radius: 2.0,
          getLabel: () =>
            world.gates[gateId]?.open
              ? `[T] Close Shortcut Gate ${gateId}`
              : `[T] Open Shortcut Gate ${gateId}`,
          onInteract: () => onToggleGate(gateId),
        });
        loadOptionalGLTF(world, epoch, ASSET_KITS.INDUSTRIAL, 'lever_single.glb', leverPos, { scale: 0.95 }).then((m) => {
          if (!m) return;
          const handle = m.getObjectByName('handle') || null;
          if (handle) handle.rotation.z = -0.55;
          world.leverHandles[gateId] = handle;
        });
      } else if (code === '1' || code === '2') {
        const mesh = new THREE.Mesh(tokenGeo, tokenMat);
        mesh.position.set(x, 1.0, z);
        mesh.castShadow = true;
        world.group.add(mesh);

        const beam = new THREE.Mesh(beamGeo, beamMat);
        beam.position.set(x, 3.6, z);
        beam.visible = false;
        world.group.add(beam);

        // Distinctive quadrant floor ring (+0.015 above floor)
        const ringGeo = trackGeo(world, new THREE.RingGeometry(0.75, 0.95, 24));
        ringGeo.rotateX(-Math.PI / 2);
        const ringMat = trackMat(
          world,
          new THREE.MeshBasicMaterial({
            color: code === '1' ? 0x38bdf8 : 0xf472b6,
            transparent: true,
            opacity: 0.65,
          })
        );
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.set(x, 0.015, z);
        world.group.add(ring);

        world.tokens.push({
          id: code,
          label: code === '1' ? 'Northwest Token' : 'Northeast Token',
          mesh,
          beam,
          collected: false,
          x,
          z,
        });
      } else if (code === 'H') {
        const pos = new THREE.Vector3(x, 0, z);
        addTrackedCollider(world, x - 0.55, x + 0.55, 0, 1.3, z - 0.55, z + 0.55);
        addTrackedInteractable(world, {
          id: 'labyrinth-hint-beacon',
          position: pos.clone(),
          radius: 2.1,
          getLabel: () => '[T] Pulse Token Hint Beacon',
          onInteract: () => onUseHint(),
        });
        loadOptionalGLTF(world, epoch, ASSET_KITS.SCIFI_PROPS, 'prop_computer.gltf', pos, {
          rotY: Math.PI,
          scale: 0.95,
        });
      } else if (code === 'E') {
        // Exit Gate arch & barrier
        const archMat = trackMat(
          world,
          new THREE.MeshStandardMaterial({
            color: 0x22c55e,
            emissive: 0x22c55e,
            emissiveIntensity: 0.45,
            roughness: 0.3,
            metalness: 0.7,
          })
        );
        const pillarGeo = trackGeo(world, new THREE.BoxGeometry(0.35, 2.5, 0.35));
        const leftP = new THREE.Mesh(pillarGeo, archMat);
        leftP.position.set(x - 1.1, 1.25, z);
        world.group.add(leftP);
        const rightP = new THREE.Mesh(pillarGeo, archMat);
        rightP.position.set(x + 1.1, 1.25, z);
        world.group.add(rightP);

        const padGeo = trackGeo(world, new THREE.RingGeometry(0.85, 1.1, 24));
        padGeo.rotateX(-Math.PI / 2);
        const padMat = trackMat(
          world,
          new THREE.MeshBasicMaterial({
            color: 0xef4444,
            transparent: true,
            opacity: 0.75,
          })
        );
        const pad = new THREE.Mesh(padGeo, padMat);
        pad.position.set(x, 0.02, z);
        world.group.add(pad);

        const barrierMesh = new THREE.Mesh(gateGeo, gateMat);
        barrierMesh.position.set(x, WALL_HEIGHT * 0.45, z);
        world.group.add(barrierMesh);

        world.exitGate = {
          x,
          z,
          unlocked: false,
          padMat,
          barrierMesh,
        };
      }
    }
  }
}
