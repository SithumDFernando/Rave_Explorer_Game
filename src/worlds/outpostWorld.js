// outpostWorld.js — World 3: Scrapyard Oasis (Nature + Simulator Kits + Conveyor + SciFi Props)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { scene } from '../scene.js';
import { playChime } from '../audio.js';
import { spawnBurst } from '../effects.js';
import {
  boxColliders, rampColliders, physicsCrates, throwableCubes, interactables,
} from './worldState.js';

const NATURE_BASE = './assets/external/kenney_nature-kit/Models/GLTF%20format/';
const KENNEY_MOD_BASE = './assets/external/Models/GLB%20format/';
const SIM_BASE = './assets/external/Simulator-Kits-Sampler-24-Free-CC0-GLB-FBX/Simulator-Kits-Sampler-CC0/';
const SCIFI_FREE_BASE = './assets/external/SciFi_Props_FreePack/SciFi_Props_FreePack/';

export function createOutpostWorld() {
  let worldGroup = null;
  let mounted = false;
  let mountEpoch = 0;
  let uiRef = null;
  let toastTimer = 0;

  // Interactive / animated state
  let campfireLit = true;
  let campfireLight = null;
  let campfireFlame = null;

  let conveyorActive = true;
  let conveyorBoostTimer = 0;
  let leverHandle = null;
  let leverAngle = -0.55;
  let floorButtonMesh = null;
  let buttonCooldown = 0;

  let robotBase = null;
  let robotArmB = null;
  let robotArmD = null;
  let robotClawA = null;
  let robotClawB = null;

  let pistonArm = null;
  let pistonTop = null;
  const conveyorBoxes = [];

  function showToast(msg, duration = 3.5) {
    if (!uiRef || !uiRef.toastEl) return;
    uiRef.toastEl.textContent = msg;
    uiRef.toastEl.classList.remove('hidden');
    toastTimer = duration;
  }

  function loadGLB(base, path) {
    return new Promise((resolve, reject) => {
      const loader = new GLTFLoader();
      loader.load(base + path, resolve, undefined, reject);
    });
  }

  function groundAndShadows(root, scale = 1.0) {
    root.scale.setScalar(scale);
    root.traverse((c) => {
      if (c.isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    if (isFinite(box.min.y)) {
      root.position.y -= box.min.y;
    }
    root.updateMatrixWorld(true);
    return new THREE.Box3().setFromObject(root);
  }

  function addBoxCollider(minX, maxX, minY, maxY, minZ, maxZ) {
    const col = { minX, maxX, minY, maxY, minZ, maxZ };
    boxColliders.push(col);
    return col;
  }

  function registerPropCollider(root, pad = 0.02, minHeight = 0.5) {
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    if (!isFinite(box.min.x)) return null;
    return addBoxCollider(
      box.min.x - pad,
      box.max.x + pad,
      box.min.y,
      Math.max(box.max.y, box.min.y + minHeight),
      box.min.z - pad,
      box.max.z + pad
    );
  }

  // Spawn an imported GLB centered inside a wrapper group so it works cleanly as a throwable/carryable dynamic object
  function spawnDynamicGLB(base, file, x, z, { scale = 1.0, isHeavy = false, extraY = 0, rotY = 0 } = {}) {
    const epoch = mountEpoch;
    return loadGLB(base, file).then((gltf) => {
      if (!mounted || epoch !== mountEpoch || !worldGroup) return null;
      const model = gltf.scene;
      model.scale.setScalar(scale);
      model.rotation.y = rotY;
      model.traverse((c) => {
        if (c.isMesh) {
          c.castShadow = true;
          c.receiveShadow = true;
        }
      });
      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      // Center geometry around wrapper origin (0,0,0)
      model.position.sub(center);

      const grp = new THREE.Group();
      const halfH = Math.max(0.14, size.y * 0.5);
      const radius = isHeavy ? 0.44 : Math.max(0.18, Math.min(0.36, Math.max(size.x, size.z) * 0.5));
      grp.position.set(x, halfH + extraY, z);
      grp.add(model);
      grp.userData = {
        vel: new THREE.Vector3(),
        angVel: 0,
        radius,
        isHeavy,
        isHeld: false,
        halfHeight: halfH,
        spawnPos: grp.position.clone(),
      };
      worldGroup.add(grp);
      if (isHeavy) physicsCrates.push(grp);
      else throwableCubes.push(grp);
      return grp;
    });
  }

  function buildTerrainAndRiver() {
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 34),
      new THREE.MeshStandardMaterial({ color: 0x2b3a32, roughness: 0.92, metalness: 0.05 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    worldGroup.add(ground);

    const yardPad = new THREE.Mesh(
      new THREE.BoxGeometry(20, 0.04, 12),
      new THREE.MeshStandardMaterial({ color: 0x2a313d, roughness: 0.85, metalness: 0.15 })
    );
    yardPad.position.set(0, 0.01, -9.0);
    yardPad.receiveShadow = true;
    worldGroup.add(yardPad);

    const gasPad = new THREE.Mesh(
      new THREE.BoxGeometry(8.5, 0.04, 7.5),
      new THREE.MeshStandardMaterial({ color: 0x333b48, roughness: 0.85, metalness: 0.12 })
    );
    gasPad.position.set(-6.5, 0.01, 6.8);
    gasPad.receiveShadow = true;
    worldGroup.add(gasPad);

    // Stylized River Strip across Z in [-1.6, 1.6]
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 3.2),
      new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x0369a1,
        emissiveIntensity: 0.45,
        roughness: 0.2,
        metalness: 0.35,
        transparent: true,
        opacity: 0.85,
      })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, 0.02, 0);
    worldGroup.add(water);

    const bankMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 });
    for (const zBank of [-1.75, 1.75]) {
      const bank = new THREE.Mesh(new THREE.BoxGeometry(34, 0.12, 0.3), bankMat);
      bank.position.set(0, 0.04, zBank);
      bank.receiveShadow = true;
      worldGroup.add(bank);
    }

    // Walkable Bridge Colliders (Main Wood Bridge at X=0, Stone Bridge at X=-7.5)
    for (const bx of [0, -7.5]) {
      addBoxCollider(bx - 1.35, bx + 1.35, 0, 0.42, -1.5, 1.5);
      rampColliders.push({ minX: bx - 1.35, maxX: bx + 1.35, zStart: 2.3, zEnd: 1.5, yStart: 0.0, yEnd: 0.42 });
      rampColliders.push({ minX: bx - 1.35, maxX: bx + 1.35, zStart: -2.3, zEnd: -1.5, yStart: 0.0, yEnd: 0.42 });
    }
  }

  function buildLighting() {
    const sun = new THREE.DirectionalLight(0xfff1d6, 1.65);
    sun.position.set(10, 16, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 42;
    const d = 16;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    worldGroup.add(sun);

    const yardLight = new THREE.PointLight(0x38bdf8, 12, 18, 1.5);
    yardLight.position.set(0, 4.2, -8.5);
    worldGroup.add(yardLight);

    campfireLight = new THREE.PointLight(0xf97316, 10, 11, 1.6);
    campfireLight.position.set(5.2, 0.9, 6.2);
    worldGroup.add(campfireLight);

    campfireFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.55, 7),
      new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.9 })
    );
    campfireFlame.position.set(5.2, 0.35, 6.2);
    worldGroup.add(campfireFlame);
  }

  function registerInteractables() {
    interactables.push({
      id: 'campfire',
      position: new THREE.Vector3(5.2, 0.5, 6.2),
      radius: 2.3,
      getLabel: () => (campfireLit ? '[T] Extinguish Campfire' : '[T] Light Campfire'),
      onInteract: () => {
        campfireLit = !campfireLit;
        playChime(campfireLit ? 'pickup' : 'dodge');
        if (campfireFlame) campfireFlame.visible = campfireLit;
        if (campfireLight) campfireLight.intensity = campfireLit ? 10 : 0;
        spawnBurst(new THREE.Vector3(5.2, 0.4, 6.2), campfireLit ? 0xf97316 : 0x94a3b8, 12, 3.0);
        showToast(campfireLit ? 'Campfire lit!' : 'Campfire extinguished.');
      },
    });

    interactables.push({
      id: 'lever',
      position: new THREE.Vector3(0, 0.6, -5.2),
      radius: 2.2,
      getLabel: () => (conveyorActive ? '[T] Pause Conveyor & Machinery' : '[T] Start Conveyor & Machinery'),
      onInteract: () => {
        conveyorActive = !conveyorActive;
        playChime(conveyorActive ? 'mantle' : 'dodge');
        showToast(conveyorActive ? 'Industrial Conveyor: ONLINE' : 'Industrial Conveyor: PAUSED');
      },
    });

    interactables.push({
      id: 'till',
      position: new THREE.Vector3(7.6, 0.8, -5.2),
      radius: 2.2,
      getLabel: () => '[T] Ring Outpost Register',
      onInteract: () => {
        playChime('victory');
        spawnBurst(new THREE.Vector3(7.6, 1.3, -5.2), 0xffc400, 14, 3.4);
        showToast('OUTPOST REGISTER: +1 Scrapyard Supply Token! (Cha-ching!)');
      },
    });

    interactables.push({
      id: 'scifi-terminal',
      position: new THREE.Vector3(-7.6, 0.8, -5.8),
      radius: 2.3,
      getLabel: () => '[T] Pulse Factory Overdrive',
      onInteract: () => {
        conveyorActive = true;
        conveyorBoostTimer = 6.0;
        playChime('deposit');
        spawnBurst(new THREE.Vector3(-7.6, 1.2, -5.8), 0x22d3ee, 18, 4.0);
        showToast('OVERDRIVE ENGAGED: Conveyor & Robot Arm at 2x speed for 6s!');
      },
    });
  }

  async function loadExternalAssets(epoch) {
    const place = (base, file, pos, { rotY = 0, scale = 1.0, collider = true, pad = 0.02, minHeight = 0.5 } = {}) =>
      loadGLB(base, file).then((gltf) => {
        if (!mounted || epoch !== mountEpoch || !worldGroup) return null;
        const m = gltf.scene;
        m.position.copy(pos);
        m.rotation.y = rotY;
        groundAndShadows(m, scale);
        worldGroup.add(m);
        if (collider) registerPropCollider(m, pad, minHeight);
        return m;
      });

    const tasks = [];

    // --- Zone 1: River Bridges (bridges use custom ramp/deck colliders above) ---
    tasks.push(place(NATURE_BASE, 'bridge_wood.glb', new THREE.Vector3(0, 0, -0.75), { scale: 2.4, collider: false }));
    tasks.push(place(NATURE_BASE, 'bridge_wood.glb', new THREE.Vector3(0, 0, 0.75), { scale: 2.4, collider: false }));
    tasks.push(place(NATURE_BASE, 'bridge_stone.glb', new THREE.Vector3(-7.5, 0, -0.75), { scale: 2.4, collider: false }));
    tasks.push(place(NATURE_BASE, 'bridge_stone.glb', new THREE.Vector3(-7.5, 0, 0.75), { scale: 2.4, collider: false }));

    // Cozy Camp (South-East) — all static objects get colliders
    tasks.push(place(NATURE_BASE, 'tent_detailedOpen.glb', new THREE.Vector3(7.5, 0, 8.2), { rotY: -Math.PI * 0.75, scale: 3.0 }));
    tasks.push(place(NATURE_BASE, 'campfire_stones.glb', new THREE.Vector3(5.2, 0, 6.2), { scale: 2.4, minHeight: 0.8 }));
    tasks.push(place(NATURE_BASE, 'sign.glb', new THREE.Vector3(2.4, 0, 4.2), { rotY: -0.35, scale: 2.6 }));
    tasks.push(place(SIM_BASE, 'Modular-Apartment-Interior-Kit/GLB/Living/ap_armchair.glb', new THREE.Vector3(4.2, 0, 8.2), { rotY: Math.PI * 0.7, scale: 1.0 }));
    tasks.push(place(SIM_BASE, 'Modular-Apartment-Interior-Kit/GLB/Living/ap_coffee_table.glb', new THREE.Vector3(5.6, 0, 8.8), { rotY: 0.2, scale: 1.0 }));
    tasks.push(place(SIM_BASE, 'Modular-Apartment-Interior-Kit/GLB/Living/ap_table_lamp.glb', new THREE.Vector3(5.3, 0.42, 8.8), { scale: 1.0 }));
    tasks.push(place(SIM_BASE, 'Modular-Apartment-Interior-Kit/GLB/Living/ap_plant_small.glb', new THREE.Vector3(3.4, 0, 9.2), { scale: 1.2 }));

    // Roadside Gas Corner (South-West)
    tasks.push(place(SIM_BASE, 'Gas-Station-Simulator-Kit/GLB/Forecourt/gs_pump_modern.glb', new THREE.Vector3(-7.2, 0, 7.0), { rotY: Math.PI * 0.5, scale: 1.0 }));
    tasks.push(place(SIM_BASE, 'Gas-Station-Simulator-Kit/GLB/Forecourt/gs_bollard_steel.glb', new THREE.Vector3(-5.8, 0, 5.5), { scale: 1.0 }));
    tasks.push(place(SIM_BASE, 'Gas-Station-Simulator-Kit/GLB/Forecourt/gs_bollard_steel.glb', new THREE.Vector3(-5.8, 0, 8.5), { scale: 1.0 }));
    tasks.push(place(SIM_BASE, 'Factory-Simulator-Kit/GLB/Safety/fk_traffic_barrier_2m.glb', new THREE.Vector3(-3.8, 0, 9.5), { scale: 1.0 }));

    // --- Zone 2: Nature Trees, Cliffs, Parkour & Props (all with colliders) ---
    const treePlacements = [
      ['tree_oak.glb', -12.5, 11.0, 3.4],
      ['tree_pineTallA.glb', -13.0, 4.0, 3.2],
      ['tree_pineTallA.glb', -12.5, -4.0, 3.5],
      ['tree_oak.glb', -11.5, -12.0, 3.3],
      ['tree_oak.glb', 12.2, 10.5, 3.5],
      ['tree_pineTallA.glb', 12.8, 3.8, 3.3],
      ['tree_pineTallA.glb', 12.4, -3.5, 3.4],
      ['tree_oak.glb', 12.0, -11.5, 3.2],
    ];
    for (const [file, x, z, sc] of treePlacements) {
      tasks.push(place(NATURE_BASE, file, new THREE.Vector3(x, 0, z), { rotY: x * 0.5, scale: sc }));
    }

    tasks.push(place(NATURE_BASE, 'platform_stone.glb', new THREE.Vector3(-10.5, 0, 3.5), { scale: 2.2 }));
    tasks.push(place(NATURE_BASE, 'platform_grass.glb', new THREE.Vector3(-10.5, 0.7, 6.2), { scale: 2.2 }));
    tasks.push(place(NATURE_BASE, 'statue_obelisk.glb', new THREE.Vector3(-10.5, 1.3, 6.2), { scale: 2.4 }));
    tasks.push(place(NATURE_BASE, 'rock_largeA.glb', new THREE.Vector3(9.5, 0, 4.0), { rotY: 0.4, scale: 2.8 }));
    tasks.push(place(NATURE_BASE, 'mushroom_redGroup.glb', new THREE.Vector3(9.2, 0, 2.4), { scale: 2.5, minHeight: 0.5 }));
    tasks.push(place(NATURE_BASE, 'flower_yellowA.glb', new THREE.Vector3(3.2, 0, 2.8), { scale: 2.5, collider: false }));
    tasks.push(place(NATURE_BASE, 'flower_purpleA.glb', new THREE.Vector3(-3.0, 0, 2.8), { scale: 2.5, collider: false }));

    // --- Zone 3: Industrial Conveyor Belt (aligned end-to-end along X, top at Y = 0.40) ---
    for (const cx of [-3.0, -1.0, 1.0, 3.0]) {
      tasks.push(place(KENNEY_MOD_BASE, 'conveyor-long-sides.glb', new THREE.Vector3(cx, 0, -8.5), { rotY: 0, scale: 1.0, collider: false }));
    }
    // Single clean continuous AABB for the entire 8m conveyor belt (minY=0, maxY=0.42)
    addBoxCollider(-4.0, 4.0, 0, 0.42, -9.02, -7.98);

    // Moving packages resting cleanly ON the belt (top of belt = 0.40)
    for (let i = 0; i < 4; i++) {
      tasks.push(
        loadGLB(SIM_BASE, 'Factory-Simulator-Kit/GLB/Products/fk_item_box.glb').then((gltf) => {
          if (!mounted || epoch !== mountEpoch || !worldGroup) return;
          const pkg = gltf.scene;
          pkg.scale.setScalar(1.6);
          pkg.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
          pkg.position.set(-3.2 + i * 2.1, 0.40, -8.5);
          worldGroup.add(pkg);
          conveyorBoxes.push(pkg);
        })
      );
    }

    // Animated Robot Arm (animate child joints only, base stays grounded)
    tasks.push(
      place(KENNEY_MOD_BASE, 'robot-arm-a.glb', new THREE.Vector3(-2.2, 0, -10.8), { scale: 1.15 }).then((m) => {
        if (!m) return;
        robotBase = m.getObjectByName('element-a') || m;
        robotArmB = m.getObjectByName('element-b') || null;
        robotArmD = m.getObjectByName('element-d') || null;
        robotClawA = m.getObjectByName('claw-a') || null;
        robotClawB = m.getObjectByName('claw-b') || null;
      })
    );

    // Animated Piston (animate arm & top child nodes vertically while base stays on ground)
    tasks.push(
      place(KENNEY_MOD_BASE, 'piston-round.glb', new THREE.Vector3(2.2, 0, -10.8), { scale: 1.1 }).then((m) => {
        if (!m) return;
        pistonArm = m.getObjectByName('arm') || null;
        pistonTop = m.getObjectByName('top') || null;
      })
    );

    tasks.push(place(KENNEY_MOD_BASE, 'crane.glb', new THREE.Vector3(5.2, 0, -11.4), { rotY: -Math.PI * 0.25, scale: 1.0 }));

    // Conveyor Pause Lever (animate ONLY the 'handle' child node around its pivot!)
    tasks.push(
      place(KENNEY_MOD_BASE, 'lever-single.glb', new THREE.Vector3(0, 0, -5.2), { scale: 0.9, minHeight: 0.55 }).then((m) => {
        if (!m) return;
        leverHandle = m.getObjectByName('handle') || null;
        if (leverHandle) leverHandle.rotation.z = -0.55;
      })
    );

    tasks.push(
      place(KENNEY_MOD_BASE, 'button-floor-square.glb', new THREE.Vector3(-4.5, 0, -5.5), { scale: 0.75, collider: false }).then((m) => {
        floorButtonMesh = m;
      })
    );

    // Static Factory & Store Props (all with colliders)
    tasks.push(place(SIM_BASE, 'Factory-Simulator-Kit/GLB/Storage/fk_pallet_wood.glb', new THREE.Vector3(-5.8, 0, -9.8), { scale: 1.1, minHeight: 0.4 }));
    tasks.push(place(SIM_BASE, 'Store-Simulator-Kit/GLB/Shelving/sk_shelf_wall_120.glb', new THREE.Vector3(8.5, 0, -7.8), { rotY: -Math.PI * 0.5, scale: 1.0 }));
    tasks.push(place(SIM_BASE, 'Factory-Simulator-Kit/GLB/Storage/fk_box_closed.glb', new THREE.Vector3(7.6, 0, -5.2), { scale: 1.4 }));
    tasks.push(place(SIM_BASE, 'Store-Simulator-Kit/GLB/Checkout/sk_pos_till.glb', new THREE.Vector3(7.6, 0.56, -5.2), { rotY: -Math.PI * 0.3, scale: 1.1 }));

    // SciFi Props FreePack (all with colliders)
    tasks.push(place(SCIFI_FREE_BASE, 'terminal%20de%20control.glb', new THREE.Vector3(-7.6, 0, -5.8), { rotY: Math.PI * 0.25, scale: 1.15 }));
    tasks.push(place(SCIFI_FREE_BASE, 'cofre.glb', new THREE.Vector3(5.2, 0, -7.8), { rotY: -0.4, scale: 1.0 }));
    tasks.push(place(SCIFI_FREE_BASE, 'lampara.glb', new THREE.Vector3(0, 0, -12.6), { scale: 1.2 }));

    // --- Throwable & Carryable Imported GLB Objects (G to Grab/Throw, F/V/C to Knockback) ---
    // Light 1-handed throwables (throwableCubes)
    tasks.push(spawnDynamicGLB(SIM_BASE, 'Gas-Station-Simulator-Kit/GLB/Props/gs_cone_traffic.glb', -4.2, 5.2, { scale: 1.2 }));
    tasks.push(spawnDynamicGLB(SIM_BASE, 'Gas-Station-Simulator-Kit/GLB/Props/gs_jerry_can.glb', -8.2, 5.2, { scale: 1.2, rotY: 0.6 }));
    tasks.push(spawnDynamicGLB(SIM_BASE, 'Gas-Station-Simulator-Kit/GLB/Products/gs_prod_oil_5l_a.glb', -6.2, 6.0, { scale: 1.5 }));
    tasks.push(spawnDynamicGLB(SIM_BASE, 'Modular-Apartment-Interior-Kit/GLB/Clutter/ap_mug.glb', 2.0, 5.8, { scale: 1.6 }));
    tasks.push(spawnDynamicGLB(SIM_BASE, 'Modular-Apartment-Interior-Kit/GLB/Clutter/ap_pillow_square.glb', 3.4, 7.2, { scale: 1.1 }));
    tasks.push(spawnDynamicGLB(SIM_BASE, 'Store-Simulator-Kit/GLB/Products/sk_prod_can_soda_a.glb', 6.4, -4.6, { scale: 2.0 }));
    tasks.push(spawnDynamicGLB(SIM_BASE, 'Store-Simulator-Kit/GLB/Products/sk_prod_cereal_l_a.glb', 6.8, -4.2, { scale: 1.5 }));
    tasks.push(spawnDynamicGLB(SIM_BASE, 'Factory-Simulator-Kit/GLB/Products/fk_item_box.glb', -4.8, -8.2, { scale: 1.4 }));
    tasks.push(spawnDynamicGLB(SIM_BASE, 'Factory-Simulator-Kit/GLB/Products/fk_item_box.glb', -1.8, 5.4, { scale: 1.5 }));

    // Heavy 2-handed carryables & combat knockback targets (physicsCrates)
    tasks.push(spawnDynamicGLB(SIM_BASE, 'Factory-Simulator-Kit/GLB/Storage/fk_barrel_steel.glb', -7.2, -9.2, { scale: 0.9, isHeavy: true }));
    tasks.push(spawnDynamicGLB(SCIFI_FREE_BASE, 'barril.glb', 6.4, -8.4, { scale: 0.85, isHeavy: true }));
    tasks.push(spawnDynamicGLB(SIM_BASE, 'Gas-Station-Simulator-Kit/GLB/Props/gs_tire.glb', -8.8, 4.6, { scale: 1.0, isHeavy: true }));
    tasks.push(spawnDynamicGLB(SIM_BASE, 'Factory-Simulator-Kit/GLB/Storage/fk_box_closed.glb', -5.8, -9.8, { scale: 1.15, isHeavy: true, extraY: 0.16 }));
    tasks.push(spawnDynamicGLB(SIM_BASE, 'Factory-Simulator-Kit/GLB/Storage/fk_box_closed.glb', 3.0, 4.2, { scale: 1.25, isHeavy: true }));

    await Promise.allSettled(tasks);
  }

  return {
    id: 'outpost',
    name: 'Scrapyard Oasis',
    spawnPosition: new THREE.Vector3(0, 0, 8.2),
    spawnYaw: Math.PI,
    resetButtonLabel: 'Reset Outpost',

    mount(ui) {
      uiRef = ui;
      mounted = true;
      const epoch = ++mountEpoch;
      scene.background = new THREE.Color(0x162230);
      scene.fog = new THREE.Fog(0x162230, 22, 54);

      worldGroup = new THREE.Group();
      scene.add(worldGroup);

      buildTerrainAndRiver();
      buildLighting();
      registerInteractables();

      ui.carriedCountEl.textContent = '-';
      ui.coreCountEl.textContent = 'Outpost';
      ui.objectiveEl.textContent = 'Explore Scrapyard Oasis — [G] Grab/Throw Props, [T] Interact';
      ui.victoryBannerEl.classList.add('hidden');

      loadExternalAssets(epoch);
    },

    unmount() {
      mounted = false;
      mountEpoch++;
      if (worldGroup) {
        scene.remove(worldGroup);
        worldGroup = null;
      }
      conveyorBoxes.length = 0;
      robotBase = null;
      robotArmB = null;
      robotArmD = null;
      robotClawA = null;
      robotClawB = null;
      pistonArm = null;
      pistonTop = null;
      leverHandle = null;
      floorButtonMesh = null;
      campfireLight = null;
      campfireFlame = null;
      if (uiRef && uiRef.toastEl) uiRef.toastEl.classList.add('hidden');
    },

    reset(ui) {
      campfireLit = true;
      conveyorActive = true;
      conveyorBoostTimer = 0;
      if (campfireFlame) campfireFlame.visible = true;
      if (campfireLight) campfireLight.intensity = 10;
      for (const obj of [...physicsCrates, ...throwableCubes]) {
        if (obj.userData.spawnPos) {
          if (obj.parent !== worldGroup) worldGroup.add(obj);
          obj.position.copy(obj.userData.spawnPos);
          obj.rotation.set(0, 0, 0);
          obj.userData.vel.set(0, 0, 0);
          obj.userData.angVel = 0;
          obj.userData.isHeld = false;
        }
      }
      if (ui && ui.toastEl) ui.toastEl.classList.add('hidden');
    },

    clampPosition(pos) {
      pos.x = THREE.MathUtils.clamp(pos.x, -14.8, 14.8);
      pos.z = THREE.MathUtils.clamp(pos.z, -14.8, 14.8);
    },

    clampDynamicObject(obj) {
      obj.position.x = THREE.MathUtils.clamp(obj.position.x, -14.5, 14.5);
      obj.position.z = THREE.MathUtils.clamp(obj.position.z, -14.5, 14.5);
    },

    update(dt, elapsed, raveObj) {
      if (toastTimer > 0) {
        toastTimer -= dt;
        if (toastTimer <= 0 && uiRef && uiRef.toastEl) {
          uiRef.toastEl.classList.add('hidden');
        }
      }

      // Smoothly animate Lever handle (tilts along Z without tilting the base!)
      const targetLever = conveyorActive ? -0.55 : 0.55;
      leverAngle = THREE.MathUtils.lerp(leverAngle, targetLever, Math.min(1, dt * 10));
      if (leverHandle) {
        leverHandle.rotation.z = leverAngle;
      }

      // Campfire flicker
      if (campfireLit && campfireLight && campfireFlame) {
        campfireLight.intensity = 9.0 + Math.sin(elapsed * 14.0) * 1.8 + Math.cos(elapsed * 23.0) * 1.1;
        const s = 0.9 + Math.sin(elapsed * 16.0) * 0.14;
        campfireFlame.scale.set(s, 0.85 + Math.cos(elapsed * 19.0) * 0.2, s);
      }

      // Floor button step trigger
      if (buttonCooldown > 0) buttonCooldown -= dt;
      if (floorButtonMesh && raveObj && buttonCooldown <= 0) {
        const d = Math.hypot(raveObj.position.x - (-4.5), raveObj.position.z - (-5.5));
        if (d < 0.95 && raveObj.position.y < 0.8) {
          buttonCooldown = 2.0;
          conveyorActive = true;
          conveyorBoostTimer = 5.0;
          playChime('pickup');
          spawnBurst(new THREE.Vector3(-4.5, 0.4, -5.5), 0x22d3ee, 14, 3.2);
          showToast('Floor Button Pressed: Conveyor Overdrive (5s)!');
        }
      }

      // Conveyor & Machinery Animation
      if (conveyorBoostTimer > 0) conveyorBoostTimer = Math.max(0, conveyorBoostTimer - dt);
      if (conveyorActive) {
        const speedMul = conveyorBoostTimer > 0 ? 2.2 : 1.0;
        for (const pkg of conveyorBoxes) {
          pkg.position.x += 1.4 * speedMul * dt;
          if (pkg.position.x > 3.85) pkg.position.x = -3.85;
        }
        if (robotBase) {
          robotBase.rotation.y = Math.sin(elapsed * 1.4 * speedMul) * 0.85;
        }
        if (robotArmB) {
          robotArmB.rotation.z = Math.sin(elapsed * 2.2 * speedMul) * 0.25;
        }
        if (robotArmD) {
          robotArmD.rotation.z = -0.3 + Math.cos(elapsed * 2.2 * speedMul) * 0.25;
        }
        if (robotClawA && robotClawB) {
          const pinch = 0.12 + Math.sin(elapsed * 4.0 * speedMul) * 0.12;
          robotClawA.rotation.z = -pinch;
          robotClawB.rotation.z = pinch;
        }
        const pistonOffset = (Math.sin(elapsed * 3.5 * speedMul) * 0.5 + 0.5) * 0.45;
        if (pistonArm) pistonArm.position.y = pistonOffset;
        if (pistonTop) pistonTop.position.y = pistonOffset;
      }
    },
  };
}
