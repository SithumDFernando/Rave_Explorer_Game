import {
  loadGLB,
  groundAndShadows,
  registerPropCollider,
  addBoxCollider,
  spawnDynamicGLB,
} from './resources.js';
import { ASSET_KITS } from '../assetPaths.js';
import * as THREE from 'three';

export async function loadExternalAssets(world, epoch) {
  const place = (base, file, pos, { rotY = 0, scale = 1.0, collider = true, pad = 0.02, minHeight = 0.5 } = {}) =>
    loadGLB(base, file).then((gltf) => {
      if (!world.mounted || epoch !== world.mountEpoch || !world.group) return null;
      const m = gltf.scene;
      m.position.copy(pos);
      m.rotation.y = rotY;
      groundAndShadows(m, scale);
      world.group.add(m);
      if (collider) registerPropCollider(m, pad, minHeight);
      return m;
    });

  const tasks = [];

  // --- Zone 1: River Bridges (bridges use custom ramp/deck colliders above) ---
  tasks.push(place(ASSET_KITS.NATURE_RUINS, 'bridge_wood.glb', new THREE.Vector3(0, 0, -0.75), { scale: 2.4, collider: false }));
  tasks.push(place(ASSET_KITS.NATURE_RUINS, 'bridge_wood.glb', new THREE.Vector3(0, 0, 0.75), { scale: 2.4, collider: false }));
  tasks.push(place(ASSET_KITS.NATURE_RUINS, 'bridge_stone.glb', new THREE.Vector3(-7.5, 0, -0.75), { scale: 2.4, collider: false }));
  tasks.push(place(ASSET_KITS.NATURE_RUINS, 'bridge_stone.glb', new THREE.Vector3(-7.5, 0, 0.75), { scale: 2.4, collider: false }));

  // Cozy Camp (South-East) — all static objects get colliders
  tasks.push(place(ASSET_KITS.NATURE_RUINS, 'tent_detailed_open.glb', new THREE.Vector3(7.5, 0, 8.2), { rotY: -Math.PI * 0.75, scale: 3.0 }));
  tasks.push(place(ASSET_KITS.NATURE_RUINS, 'campfire_stones.glb', new THREE.Vector3(5.2, 0, 6.2), { scale: 2.4, minHeight: 0.8 }));
  tasks.push(place(ASSET_KITS.NATURE_RUINS, 'sign.glb', new THREE.Vector3(2.4, 0, 4.2), { rotY: -0.35, scale: 2.6 }));
  tasks.push(place(ASSET_KITS.CLUTTER, 'armchair.glb', new THREE.Vector3(4.2, 0, 8.2), { rotY: Math.PI * 0.7, scale: 1.0 }));
  tasks.push(place(ASSET_KITS.CLUTTER, 'coffee_table.glb', new THREE.Vector3(5.6, 0, 8.8), { rotY: 0.2, scale: 1.0 }));
  tasks.push(place(ASSET_KITS.CLUTTER, 'table_lamp.glb', new THREE.Vector3(5.3, 0.42, 8.8), { scale: 1.0 }));
  tasks.push(place(ASSET_KITS.CLUTTER, 'plant_small.glb', new THREE.Vector3(3.4, 0, 9.2), { scale: 1.2 }));

  // Roadside Gas Corner (South-West)
  tasks.push(place(ASSET_KITS.INDUSTRIAL, 'gas_pump_modern.glb', new THREE.Vector3(-7.2, 0, 7.0), { rotY: Math.PI * 0.5, scale: 1.0 }));
  tasks.push(place(ASSET_KITS.INDUSTRIAL, 'bollard_steel.glb', new THREE.Vector3(-5.8, 0, 5.5), { scale: 1.0 }));
  tasks.push(place(ASSET_KITS.INDUSTRIAL, 'bollard_steel.glb', new THREE.Vector3(-5.8, 0, 8.5), { scale: 1.0 }));
  tasks.push(place(ASSET_KITS.INDUSTRIAL, 'traffic_barrier_2m.glb', new THREE.Vector3(-3.8, 0, 9.5), { scale: 1.0 }));

  // --- Zone 2: Nature Trees, Cliffs, Parkour & Props (all with colliders) ---
  const treePlacements = [
    ['tree_oak.glb', -12.5, 11.0, 3.4],
    ['tree_pine_tall_a.glb', -13.0, 4.0, 3.2],
    ['tree_pine_tall_a.glb', -12.5, -4.0, 3.5],
    ['tree_oak.glb', -11.5, -12.0, 3.3],
    ['tree_oak.glb', 12.2, 10.5, 3.5],
    ['tree_pine_tall_a.glb', 12.8, 3.8, 3.3],
    ['tree_pine_tall_a.glb', 12.4, -3.5, 3.4],
    ['tree_oak.glb', 12.0, -11.5, 3.2],
  ];
  for (const [file, x, z, sc] of treePlacements) {
    tasks.push(place(ASSET_KITS.NATURE_RUINS, file, new THREE.Vector3(x, 0, z), { rotY: x * 0.5, scale: sc }));
  }

  tasks.push(place(ASSET_KITS.NATURE_RUINS, 'platform_stone.glb', new THREE.Vector3(-10.5, 0, 3.5), { scale: 2.2 }));
  tasks.push(place(ASSET_KITS.NATURE_RUINS, 'platform_grass.glb', new THREE.Vector3(-10.5, 0.7, 6.2), { scale: 2.2 }));
  tasks.push(place(ASSET_KITS.NATURE_RUINS, 'statue_obelisk.glb', new THREE.Vector3(-10.5, 1.3, 6.2), { scale: 2.4 }));
  tasks.push(place(ASSET_KITS.NATURE_RUINS, 'rock_large_a.glb', new THREE.Vector3(9.5, 0, 4.0), { rotY: 0.4, scale: 2.8 }));
  tasks.push(place(ASSET_KITS.NATURE_RUINS, 'mushroom_red_group.glb', new THREE.Vector3(9.2, 0, 2.4), { scale: 2.5, minHeight: 0.5 }));
  tasks.push(place(ASSET_KITS.NATURE_RUINS, 'flower_yellow_a.glb', new THREE.Vector3(3.2, 0, 2.8), { scale: 2.5, collider: false }));
  tasks.push(place(ASSET_KITS.NATURE_RUINS, 'flower_purple_a.glb', new THREE.Vector3(-3.0, 0, 2.8), { scale: 2.5, collider: false }));

  // --- Zone 3: Industrial Conveyor Belt (aligned end-to-end along X, top at Y = 0.40) ---
  for (const cx of [-3.0, -1.0, 1.0, 3.0]) {
    tasks.push(place(ASSET_KITS.INDUSTRIAL, 'conveyor_long_sides.glb', new THREE.Vector3(cx, 0, -8.5), { rotY: 0, scale: 1.0, collider: false }));
  }
  // Single clean continuous AABB for the entire 8m conveyor belt (minY=0, maxY=0.42)
  addBoxCollider(-4.0, 4.0, 0, 0.42, -9.02, -7.98);

  // Moving packages resting cleanly ON the belt (top of belt = 0.40)
  for (let i = 0; i < 4; i++) {
    tasks.push(
      loadGLB(ASSET_KITS.CLUTTER, 'item_box.glb').then((gltf) => {
        if (!world.mounted || epoch !== world.mountEpoch || !world.group) return;
        const pkg = gltf.scene;
        pkg.scale.setScalar(1.6);
        pkg.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
        pkg.position.set(-3.2 + i * 2.1, 0.40, -8.5);
        world.group.add(pkg);
        world.conveyorBoxes.push(pkg);
      })
    );
  }

  // Animated Robot Arm (animate child joints only, base stays grounded)
  tasks.push(
    place(ASSET_KITS.INDUSTRIAL, 'robot_arm_a.glb', new THREE.Vector3(-2.2, 0, -10.8), { scale: 1.15 }).then((m) => {
      if (!m) return;
      world.robotBase = m.getObjectByName('element-a') || m;
      world.robotArmB = m.getObjectByName('element-b') || null;
      world.robotArmD = m.getObjectByName('element-d') || null;
      world.robotClawA = m.getObjectByName('claw-a') || null;
      world.robotClawB = m.getObjectByName('claw-b') || null;
    })
  );

  // Animated Piston (animate arm & top child nodes vertically while base stays on ground)
  tasks.push(
    place(ASSET_KITS.INDUSTRIAL, 'piston_round.glb', new THREE.Vector3(2.2, 0, -10.8), { scale: 1.1 }).then((m) => {
      if (!m) return;
      world.pistonArm = m.getObjectByName('arm') || null;
      world.pistonTop = m.getObjectByName('top') || null;
    })
  );

  tasks.push(place(ASSET_KITS.INDUSTRIAL, 'crane.glb', new THREE.Vector3(5.2, 0, -11.4), { rotY: -Math.PI * 0.25, scale: 1.0 }));

  // Conveyor Pause Lever (animate ONLY the 'handle' child node around its pivot!)
  tasks.push(
    place(ASSET_KITS.INDUSTRIAL, 'lever_single.glb', new THREE.Vector3(0, 0, -5.2), { scale: 0.9, minHeight: 0.55 }).then((m) => {
      if (!m) return;
      world.leverHandle = m.getObjectByName('handle') || null;
      if (world.leverHandle) world.leverHandle.rotation.z = -0.55;
    })
  );

  tasks.push(
    place(ASSET_KITS.INDUSTRIAL, 'button_floor_square.glb', new THREE.Vector3(-4.5, 0, -5.5), { scale: 0.75, collider: false }).then((m) => {
      world.floorButtonMesh = m;
    })
  );

  // Static Factory & Store Props (all with colliders)
  tasks.push(place(ASSET_KITS.CLUTTER, 'pallet_wood.glb', new THREE.Vector3(-5.8, 0, -9.8), { scale: 1.1, minHeight: 0.4 }));
  tasks.push(place(ASSET_KITS.CLUTTER, 'shelf_wall_120.glb', new THREE.Vector3(8.5, 0, -7.8), { rotY: -Math.PI * 0.5, scale: 1.0 }));
  tasks.push(place(ASSET_KITS.CLUTTER, 'crate_closed.glb', new THREE.Vector3(7.6, 0, -5.2), { scale: 1.4 }));
  tasks.push(place(ASSET_KITS.CLUTTER, 'pos_till.glb', new THREE.Vector3(7.6, 0.56, -5.2), { rotY: -Math.PI * 0.3, scale: 1.1 }));

  // Sci-Fi Depot Props (lightweight Quaternius equivalents, all with colliders)
  tasks.push(place(ASSET_KITS.SCIFI_PROPS, 'prop_computer.gltf', new THREE.Vector3(-7.6, 0, -5.8), { rotY: Math.PI * 0.25, scale: 0.95 }));
  tasks.push(place(ASSET_KITS.SCIFI_PROPS, 'prop_chest.gltf', new THREE.Vector3(5.2, 0, -7.8), { rotY: -0.4, scale: 0.9 }));
  tasks.push(place(ASSET_KITS.SCIFI_PROPS, 'prop_light_floor.gltf', new THREE.Vector3(0, 0, -12.6), { scale: 0.9 }));

  // --- Throwable & Carryable Imported GLB Objects (G to Grab/Throw, F/V/C to Knockback) ---
  // Light 1-handed throwables (throwableCubes)
  tasks.push(spawnDynamicGLB(world, ASSET_KITS.CLUTTER, 'cone_traffic.glb', -4.2, 5.2, { scale: 1.2 }));
  tasks.push(spawnDynamicGLB(world, ASSET_KITS.CLUTTER, 'jerry_can.glb', -8.2, 5.2, { scale: 1.2, rotY: 0.6 }));
  tasks.push(spawnDynamicGLB(world, ASSET_KITS.CLUTTER, 'oil_can_5l.glb', -6.2, 6.0, { scale: 1.5 }));
  tasks.push(spawnDynamicGLB(world, ASSET_KITS.CLUTTER, 'mug.glb', 2.0, 5.8, { scale: 1.6 }));
  tasks.push(spawnDynamicGLB(world, ASSET_KITS.CLUTTER, 'pillow_square.glb', 3.4, 7.2, { scale: 1.1 }));
  tasks.push(spawnDynamicGLB(world, ASSET_KITS.CLUTTER, 'soda_can.glb', 6.4, -4.6, { scale: 2.0 }));
  tasks.push(spawnDynamicGLB(world, ASSET_KITS.CLUTTER, 'cereal_box.glb', 6.8, -4.2, { scale: 1.5 }));
  tasks.push(spawnDynamicGLB(world, ASSET_KITS.CLUTTER, 'item_box.glb', -4.8, -8.2, { scale: 1.4 }));
  tasks.push(spawnDynamicGLB(world, ASSET_KITS.CLUTTER, 'item_box.glb', -1.8, 5.4, { scale: 1.5 }));

  // Heavy 2-handed carryables & combat knockback targets (physicsCrates)
  tasks.push(spawnDynamicGLB(world, ASSET_KITS.CLUTTER, 'barrel_steel.glb', -7.2, -9.2, { scale: 0.9, isHeavy: true }));
  tasks.push(spawnDynamicGLB(world, ASSET_KITS.SCIFI_PROPS, 'prop_barrel_closed.gltf', 6.4, -8.4, { scale: 0.85, isHeavy: true }));
  tasks.push(spawnDynamicGLB(world, ASSET_KITS.CLUTTER, 'tire.glb', -8.8, 4.6, { scale: 1.0, isHeavy: true }));
  tasks.push(spawnDynamicGLB(world, ASSET_KITS.CLUTTER, 'crate_closed.glb', -5.8, -9.8, { scale: 1.15, isHeavy: true, extraY: 0.16 }));
  tasks.push(spawnDynamicGLB(world, ASSET_KITS.CLUTTER, 'crate_closed.glb', 3.0, 4.2, { scale: 1.25, isHeavy: true }));

  await Promise.allSettled(tasks);
}
