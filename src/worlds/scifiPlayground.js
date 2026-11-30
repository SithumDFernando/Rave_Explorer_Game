// scifiPlayground.js — Asset Exploration Playground using Kenney + Quaternius CC0 packs
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { scene } from '../scene.js';
import { playChime } from '../audio.js';
import { spawnBurst } from '../effects.js';
import {
  boxColliders, physicsCrates, throwableCubes,
  cameraColliders, interactables,
} from './worldState.js';

const KENNEY_BASE = './assets/external/Models/GLB%20format/';
const QUAT_GLTF_BASE = './assets/external/glTF/';
const MEGAKIT_GLTF_BASE = './assets/external/Modular%20SciFi%20MegaKit%5BStandard%5D/glTF/';
const MEGAKIT_TEX_BASE = './assets/external/Modular%20SciFi%20MegaKit%5BStandard%5D/Textures/';

export function createScifiPlaygroundWorld() {
  let worldGroup = null;
  let mounted = false;
  let mountEpoch = 0;
  const mixers = [];

  // Interactive entity state
  let doorOpen = false;
  let doorProgress = 0; // 0 = closed, 1 = open
  let doorLeafL = null;
  let doorLeafR = null;
  let doorStatusMat = null;
  let doorLight = null;
  let doorCollider = null;

  let quadNpc = null;
  let quadActions = {};
  let quadActive = null;
  let quadGreetTimer = 0;

  let eyeDrone = null;
  let droneSpotLight = null;
  let droneWaypointIdx = 0;
  let droneAlertTimer = 0;

  let chestActions = {};
  let chestOpen = false;

  let uiRef = null;
  let toastTimer = 0;

  const DRONE_WAYPOINTS = [
    new THREE.Vector3(0, 1.85, -19.0),
    new THREE.Vector3(0, 1.85, -11.8),
    new THREE.Vector3(3.6, 1.85, -2.5),
    new THREE.Vector3(-3.6, 1.85, 2.2),
    new THREE.Vector3(0, 1.85, -11.8),
  ];

  function showToast(msg, duration = 3.5) {
    if (!uiRef || !uiRef.toastEl) return;
    uiRef.toastEl.textContent = msg;
    uiRef.toastEl.classList.remove('hidden');
    toastTimer = duration;
  }

  function loadModel(basePath, file, resourcePath = null) {
    return new Promise((resolve, reject) => {
      const loader = new GLTFLoader();
      if (resourcePath) loader.setResourcePath(resourcePath);
      loader.load(
        basePath + file,
        (gltf) => resolve(gltf),
        undefined,
        (err) => reject(err)
      );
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
    const box = new THREE.Box3().setFromObject(root);
    if (isFinite(box.min.y)) {
      root.position.y -= box.min.y;
    }
    return new THREE.Box3().setFromObject(root);
  }

  function addBoxCollider(minX, maxX, minY, maxY, minZ, maxZ) {
    const col = { minX, maxX, minY, maxY, minZ, maxZ };
    boxColliders.push(col);
    return col;
  }

  function registerPropCollider(root, pad = 0.0) {
    const box = new THREE.Box3().setFromObject(root);
    if (!isFinite(box.min.x)) return null;
    return addBoxCollider(
      box.min.x - pad, box.max.x + pad,
      box.min.y, box.max.y,
      box.min.z - pad, box.max.z + pad
    );
  }

  function setDoorState(open, silent = false) {
    doorOpen = open;
    if (!silent) playChime(open ? 'mantle' : 'dodge');
    if (doorCollider) {
      if (open) {
        doorCollider.minY = -10;
        doorCollider.maxY = -9;
      } else {
        doorCollider.minY = 0;
        doorCollider.maxY = 4.2;
      }
    }
    if (doorStatusMat) {
      doorStatusMat.color.setHex(open ? 0x22d3ee : 0xf59e0b);
      doorStatusMat.emissive.setHex(open ? 0x06b6d4 : 0xd97706);
    }
    if (doorLight) {
      doorLight.color.setHex(open ? 0x22d3ee : 0xf59e0b);
    }
    if (uiRef && uiRef.doorStatusBadge) {
      uiRef.doorStatusBadge.textContent = open ? 'OPEN' : 'LOCKED / CLOSED';
      uiRef.doorStatusBadge.style.color = open ? '#22d3ee' : '#fbbf24';
    }
  }

  function buildStaticColliders() {
    // Main room perimeter (20x20m, interior ~ [-9.4, 9.4], North doorway at Z = -10, |X| < 1.85)
    addBoxCollider(-10.5, 10.5, 0, 5.2, 9.35, 10.5);   // South wall
    addBoxCollider(-10.5, -9.35, 0, 5.2, -10.5, 10.5); // West wall
    addBoxCollider(9.35, 10.5, 0, 5.2, -10.5, 10.5);   // East wall
    addBoxCollider(-10.5, -1.85, 0, 5.2, -10.5, -9.35);// North-West wall
    addBoxCollider(1.85, 10.5, 0, 5.2, -10.5, -9.35);  // North-East wall

    // Corridor walls (Z = -10 to -22, width X in [-1.85, 1.85])
    addBoxCollider(-2.6, -1.78, 0, 5.2, -23.0, -9.5);  // Corridor West
    addBoxCollider(1.78, 2.6, 0, 5.2, -23.0, -9.5);    // Corridor East
    addBoxCollider(-2.6, 2.6, 0, 5.2, -23.0, -21.9);   // Corridor North end

    // Mechanical Door collider (starts closed)
    doorCollider = addBoxCollider(-1.95, 1.95, 0, 4.2, -10.35, -9.65);
  }

  function buildLighting() {
    const ambient = new THREE.AmbientLight(0x94a3b8, 0.55);
    worldGroup.add(ambient);

    const roomLight1 = new THREE.PointLight(0x38bdf8, 18, 24, 1.5);
    roomLight1.position.set(0, 3.8, 0);
    roomLight1.castShadow = true;
    roomLight1.shadow.bias = -0.001;
    worldGroup.add(roomLight1);

    const roomLight2 = new THREE.PointLight(0xfef3c7, 12, 20, 1.5);
    roomLight2.position.set(-5.0, 3.5, 4.5);
    worldGroup.add(roomLight2);

    const corrLight1 = new THREE.PointLight(0x22d3ee, 10, 14, 1.6);
    corrLight1.position.set(0, 3.4, -14.0);
    worldGroup.add(corrLight1);

    const corrLight2 = new THREE.PointLight(0xf59e0b, 10, 14, 1.6);
    corrLight2.position.set(0, 3.4, -20.5);
    worldGroup.add(corrLight2);
  }

  function spawnRoomPhysicsProps() {
    // Keep 2 heavy crates and 2 throwable cubes in the room so Rave's combat & carry still work
    const crateGeo = new THREE.BoxGeometry(0.72, 0.72, 0.72);
    const crateMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.55 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 1.0 });
    for (const [x, y, z] of [[4.2, 0.36, 4.5], [-4.5, 0.36, 4.8]]) {
      const grp = new THREE.Group();
      grp.position.set(x, y, z);
      const box = new THREE.Mesh(crateGeo, crateMat);
      box.castShadow = true;
      box.receiveShadow = true;
      grp.add(box);
      grp.add(new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.1, 0.75), trimMat));
      grp.userData = { vel: new THREE.Vector3(), angVel: 0, radius: 0.48, isHeavy: true, isHeld: false, halfHeight: 0.36 };
      worldGroup.add(grp);
      physicsCrates.push(grp);
    }

    const cubeGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
    const cubeMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.75 });
    for (const [x, y, z] of [[-2.0, 0.14, 2.2], [2.0, 0.14, 2.2]]) {
      const grp = new THREE.Group();
      grp.position.set(x, y, z);
      const mesh = new THREE.Mesh(cubeGeo, cubeMat);
      mesh.castShadow = true;
      grp.add(mesh);
      grp.userData = { vel: new THREE.Vector3(), angVel: 0, radius: 0.20, isHeavy: false, isHeld: false, halfHeight: 0.14 };
      worldGroup.add(grp);
      throwableCubes.push(grp);
    }
  }

  async function loadExternalAssets(epoch) {
    const tasks = [];

    // 1. Kenney Modular Room & Corridor
    const addKenney = (file, pos, rotY = 0, addCamCol = true) =>
      loadModel(KENNEY_BASE, file).then((gltf) => {
        if (!mounted || epoch !== mountEpoch) return;
        const m = gltf.scene;
        m.position.copy(pos);
        m.rotation.y = rotY;
        m.traverse((c) => {
          if (c.isMesh) {
            c.castShadow = true;
            c.receiveShadow = true;
            if (addCamCol) cameraColliders.push(c);
          }
        });
        worldGroup.add(m);
      });

    tasks.push(addKenney('room-large.glb', new THREE.Vector3(0, 0, 0)));
    tasks.push(addKenney('corridor.glb', new THREE.Vector3(0, 0, -12)));
    tasks.push(addKenney('corridor.glb', new THREE.Vector3(0, 0, -16)));
    tasks.push(addKenney('corridor.glb', new THREE.Vector3(0, 0, -20)));
    tasks.push(addKenney('corridor-end.glb', new THREE.Vector3(0, 0, -24), Math.PI));

    // Cap unused room doorways with MegaKit blocked door frames
    const addBlockedDoor = (pos, rotY) =>
      loadModel(MEGAKIT_GLTF_BASE, 'Platforms/Door_Frame_Square_Blocked.gltf', MEGAKIT_TEX_BASE).then((gltf) => {
        if (!mounted || epoch !== mountEpoch) return;
        const m = gltf.scene;
        m.position.copy(pos);
        m.rotation.y = rotY;
        groundAndShadows(m, 0.85);
        worldGroup.add(m);
      });

    tasks.push(addBlockedDoor(new THREE.Vector3(0, 0, 9.85), 0));
    tasks.push(addBlockedDoor(new THREE.Vector3(-9.85, 0, 0), Math.PI / 2));
    tasks.push(addBlockedDoor(new THREE.Vector3(9.85, 0, 0), -Math.PI / 2));

    // 2. Mechanical Door at (0, 0, -10.0)
    tasks.push(
      Promise.all([
        loadModel(MEGAKIT_GLTF_BASE, 'Platforms/Door_Frame_Square.gltf', MEGAKIT_TEX_BASE),
        loadModel(MEGAKIT_GLTF_BASE, 'Platforms/Door_Metal.gltf', MEGAKIT_TEX_BASE),
        loadModel(MEGAKIT_GLTF_BASE, 'Platforms/Door_Metal.gltf', MEGAKIT_TEX_BASE),
      ]).then(([frameGltf, leafLGltf, leafRGltf]) => {
        if (!mounted || epoch !== mountEpoch) return;
        const frame = frameGltf.scene;
        frame.position.set(0, 0, -10.0);
        groundAndShadows(frame, 0.85);
        worldGroup.add(frame);

        doorLeafL = leafLGltf.scene;
        doorLeafL.position.set(0, 0, -10.0);
        groundAndShadows(doorLeafL, 0.85);
        worldGroup.add(doorLeafL);

        doorLeafR = leafRGltf.scene;
        doorLeafR.position.set(0, 0, -10.0);
        doorLeafR.rotation.y = Math.PI;
        groundAndShadows(doorLeafR, 0.85);
        worldGroup.add(doorLeafR);

        // Status indicator bar & light above door
        doorStatusMat = new THREE.MeshStandardMaterial({
          color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 1.5,
        });
        const bar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.35), doorStatusMat);
        bar.position.set(0, 3.65, -10.0);
        worldGroup.add(bar);

        doorLight = new THREE.PointLight(0xf59e0b, 6, 7);
        doorLight.position.set(0, 3.2, -9.2);
        worldGroup.add(doorLight);
      })
    );

    // 3. Interactive Computer Terminal (MegaKit Prop_Computer)
    tasks.push(
      loadModel(MEGAKIT_GLTF_BASE, 'Props/Prop_Computer.gltf', MEGAKIT_TEX_BASE).then((gltf) => {
        if (!mounted || epoch !== mountEpoch) return;
        const comp = gltf.scene;
        comp.position.set(-5.2, 0, -4.5);
        comp.rotation.y = Math.PI * 0.25;
        groundAndShadows(comp, 0.95);
        worldGroup.add(comp);
        registerPropCollider(comp, 0.05);

        const termLight = new THREE.PointLight(0x22d3ee, 4, 5);
        termLight.position.set(-4.8, 1.5, -4.1);
        worldGroup.add(termLight);
      })
    );

    // 4. Environmental Props (Quaternius Sci-Fi Essentials + MegaKit)
    const addQuatProp = (file, pos, rotY = 0, scale = 1.0, withCollider = true) =>
      loadModel(QUAT_GLTF_BASE, file).then((gltf) => {
        if (!mounted || epoch !== mountEpoch) return gltf;
        const m = gltf.scene;
        m.position.copy(pos);
        m.rotation.y = rotY;
        groundAndShadows(m, scale);
        worldGroup.add(m);
        if (withCollider) registerPropCollider(m, 0.02);
        return gltf;
      });

    tasks.push(addQuatProp('Prop_Desk_Medium.gltf', new THREE.Vector3(-6.2, 0, -2.0), Math.PI * 0.5, 0.95));
    tasks.push(addQuatProp('Prop_Chair.gltf', new THREE.Vector3(-5.0, 0, -2.0), -Math.PI * 0.5, 0.9));
    tasks.push(addQuatProp('Prop_Crate_Large.gltf', new THREE.Vector3(6.8, 0, -6.5), 0.15, 0.85));
    tasks.push(addQuatProp('Prop_Crate.gltf', new THREE.Vector3(7.2, 0, -3.8), -0.3, 0.85));
    tasks.push(addQuatProp('Prop_Barrel1.gltf', new THREE.Vector3(6.4, 0, 6.2), 0, 1.0));
    tasks.push(addQuatProp('Prop_Barrel1.gltf', new THREE.Vector3(7.2, 0, 5.5), 0.7, 1.0));
    tasks.push(addQuatProp('Prop_Locker.gltf', new THREE.Vector3(-7.8, 0, 5.5), Math.PI * 0.5, 0.9));
    tasks.push(addQuatProp('Prop_Shelves_WideShort.gltf', new THREE.Vector3(-7.6, 0, 1.5), Math.PI * 0.5, 0.9));

    // Animated Chest
    tasks.push(
      addQuatProp('Prop_Chest.gltf', new THREE.Vector3(0, 0, -20.8), 0, 0.9, true).then((gltf) => {
        if (!mounted || !gltf) return;
        const mx = new THREE.AnimationMixer(gltf.scene);
        mixers.push(mx);
        for (const clip of gltf.animations) {
          chestActions[clip.name] = mx.clipAction(clip);
        }
        if (chestActions['Idle_Closed']) chestActions['Idle_Closed'].play();
      })
    );

    // MegaKit animated fan & corridor floor lights
    tasks.push(
      loadModel(MEGAKIT_GLTF_BASE, 'Props/Prop_Fan_Small.gltf', MEGAKIT_TEX_BASE).then((gltf) => {
        if (!mounted || epoch !== mountEpoch) return;
        const fan = gltf.scene;
        fan.position.set(0, 3.85, -14.0);
        fan.rotation.x = Math.PI;
        fan.scale.setScalar(0.85);
        worldGroup.add(fan);
        const mx = new THREE.AnimationMixer(fan);
        mixers.push(mx);
        if (gltf.animations[0]) mx.clipAction(gltf.animations[0]).play();
      })
    );

    for (const zPos of [-12.5, -16.5, -20.5]) {
      tasks.push(
        loadModel(MEGAKIT_GLTF_BASE, 'Props/Prop_Light_Floor.gltf', MEGAKIT_TEX_BASE).then((gltf) => {
          if (!mounted || epoch !== mountEpoch) return;
          const l = gltf.scene;
          l.position.set(-1.35, 0, zPos);
          l.rotation.y = Math.PI / 2;
          groundAndShadows(l, 0.65);
          worldGroup.add(l);
        })
      );
    }

    // 5. Friendly Robot NPC (Quaternius Enemy_QuadShell re-themed friendly cyan)
    tasks.push(
      loadModel(QUAT_GLTF_BASE, 'Enemy_QuadShell.gltf').then((gltf) => {
        if (!mounted || epoch !== mountEpoch) return;
        quadNpc = gltf.scene;
        quadNpc.position.set(4.2, 0, -2.5);
        quadNpc.rotation.y = -Math.PI * 0.25;
        groundAndShadows(quadNpc, 0.9);
        quadNpc.traverse((c) => {
          if (c.isMesh && c.material) {
            c.material = c.material.clone();
            c.material.emissive = new THREE.Color(0x0891b2);
            c.material.emissiveIntensity = 0.45;
          }
        });
        worldGroup.add(quadNpc);
        registerPropCollider(quadNpc, 0.05);

        const mx = new THREE.AnimationMixer(quadNpc);
        mixers.push(mx);
        quadActions = {};
        for (const clip of gltf.animations) {
          quadActions[clip.name] = mx.clipAction(clip);
        }
        if (quadActions['Idle']) {
          quadActive = quadActions['Idle'];
          quadActive.play();
        }
      })
    );

    // 6. Animated Patrolling Drone (Quaternius Enemy_EyeDrone)
    tasks.push(
      loadModel(QUAT_GLTF_BASE, 'Enemy_EyeDrone.gltf').then((gltf) => {
        if (!mounted || epoch !== mountEpoch) return;
        eyeDrone = gltf.scene;
        eyeDrone.position.copy(DRONE_WAYPOINTS[0]);
        eyeDrone.scale.setScalar(0.85);
        eyeDrone.traverse((c) => {
          if (c.isMesh) {
            c.castShadow = true;
            c.receiveShadow = true;
          }
        });
        worldGroup.add(eyeDrone);

        droneSpotLight = new THREE.SpotLight(0xef4444, 12, 8, Math.PI * 0.22, 0.5);
        droneSpotLight.position.set(0, 0, 0.2);
        const target = new THREE.Object3D();
        target.position.set(0, -2.0, 1.2);
        eyeDrone.add(target);
        droneSpotLight.target = target;
        eyeDrone.add(droneSpotLight);

        const mx = new THREE.AnimationMixer(eyeDrone);
        mixers.push(mx);
        const idleClip = gltf.animations.find((a) => a.name === 'Idle') || gltf.animations[0];
        if (idleClip) mx.clipAction(idleClip).play();
      })
    );

    await Promise.allSettled(tasks);
  }

  function registerInteractables() {
    interactables.push({
      id: 'door',
      position: new THREE.Vector3(0, 1.0, -9.8),
      radius: 2.6,
      getLabel: () => (doorOpen ? '[T] Close Mechanical Door' : '[T] Open Mechanical Door'),
      onInteract: () => {
        setDoorState(!doorOpen);
        showToast(doorOpen ? 'Mechanical Door: OPENED' : 'Mechanical Door: SEALED');
      },
    });

    interactables.push({
      id: 'terminal',
      position: new THREE.Vector3(-5.2, 1.0, -4.5),
      radius: 2.3,
      getLabel: () => '[T] Access Sector 7 Terminal',
      onInteract: () => {
        if (uiRef && uiRef.openTerminalModal) {
          playChime('pickupObj');
          uiRef.openTerminalModal();
        }
      },
    });

    interactables.push({
      id: 'npc',
      position: new THREE.Vector3(4.2, 0.8, -2.5),
      radius: 2.5,
      getLabel: () => '[T] Talk to Quad-Bot',
      onInteract: () => {
        playChime('pickup');
        quadGreetTimer = 2.0;
        if (quadActions['Look'] && quadActive !== quadActions['Look']) {
          quadActions['Look'].reset().setLoop(THREE.LoopOnce, 1).play();
          if (quadActive) quadActive.crossFadeTo(quadActions['Look'], 0.15, true);
          quadActive = quadActions['Look'];
        }
        spawnBurst(new THREE.Vector3(4.2, 1.4, -2.5), 0x22d3ee, 14, 3.2);
        showToast('QUAD-BOT: "Welcome to Sector 7, Rave! Use the terminal or open the corridor gate."', 4.5);
      },
    });

    interactables.push({
      id: 'chest',
      position: new THREE.Vector3(0, 0.6, -20.8),
      radius: 2.2,
      getLabel: () => (chestOpen ? '[T] Close Supply Chest' : '[T] Open Supply Chest'),
      onInteract: () => {
        chestOpen = !chestOpen;
        playChime(chestOpen ? 'pickup' : 'dodge');
        const clip = chestOpen ? chestActions['Open'] : chestActions['Close'];
        if (clip) {
          for (const a of Object.values(chestActions)) a.stop();
          clip.reset().setLoop(THREE.LoopOnce, 1);
          clip.clampWhenFinished = true;
          clip.play();
        }
        if (chestOpen) {
          spawnBurst(new THREE.Vector3(0, 0.8, -20.8), 0xffc400, 20, 4.0);
          showToast('Supply Chest opened! Sector 7 diagnostics nominal.');
        }
      },
    });
  }

  return {
    id: 'scifi',
    name: 'Sci-Fi Playground',
    spawnPosition: new THREE.Vector3(0, 0, 5.2),
    spawnYaw: Math.PI,
    resetButtonLabel: 'Reset Playground',

    toggleDoorFromTerminal() {
      setDoorState(!doorOpen);
    },

    isDoorOpen() {
      return doorOpen;
    },

    mount(ui) {
      uiRef = ui;
      mounted = true;
      const epoch = ++mountEpoch;
      scene.background = new THREE.Color(0x0b111c);
      scene.fog = new THREE.Fog(0x0b111c, 18, 46);

      worldGroup = new THREE.Group();
      scene.add(worldGroup);

      buildStaticColliders();
      buildLighting();
      spawnRoomPhysicsProps();
      registerInteractables();
      setDoorState(false, true);

      ui.carriedCountEl.textContent = '-';
      ui.coreCountEl.textContent = 'Sector 7';
      ui.objectiveEl.textContent = 'Explore Sector 7: Open the Door, Terminal, NPC & Drone';
      ui.victoryBannerEl.classList.add('hidden');

      loadExternalAssets(epoch);
    },

    unmount() {
      mounted = false;
      mountEpoch++;
      for (const mx of mixers) mx.stopAllAction();
      mixers.length = 0;
      if (worldGroup) {
        scene.remove(worldGroup);
        worldGroup = null;
      }
      doorLeafL = null;
      doorLeafR = null;
      doorStatusMat = null;
      doorLight = null;
      doorCollider = null;
      quadNpc = null;
      eyeDrone = null;
      droneSpotLight = null;
      quadActions = {};
      chestActions = {};
      if (uiRef && uiRef.toastEl) uiRef.toastEl.classList.add('hidden');
      if (uiRef && uiRef.closeTerminalModal) uiRef.closeTerminalModal();
    },

    reset(ui) {
      setDoorState(false, true);
      doorProgress = 0;
      chestOpen = false;
      droneWaypointIdx = 0;
      if (eyeDrone) eyeDrone.position.copy(DRONE_WAYPOINTS[0]);
      if (ui && ui.toastEl) ui.toastEl.classList.add('hidden');
    },

    clampPosition(pos) {
      // Soft safety bounds matching outer walls
      pos.x = THREE.MathUtils.clamp(pos.x, -9.2, 9.2);
      pos.z = THREE.MathUtils.clamp(pos.z, -21.8, 9.2);
    },

    clampDynamicObject(obj) {
      obj.position.x = THREE.MathUtils.clamp(obj.position.x, -9.0, 9.0);
      obj.position.z = THREE.MathUtils.clamp(obj.position.z, -21.5, 9.0);
    },

    update(dt, elapsed, raveObj) {
      for (const mx of mixers) mx.update(dt);

      if (toastTimer > 0) {
        toastTimer -= dt;
        if (toastTimer <= 0 && uiRef && uiRef.toastEl) {
          uiRef.toastEl.classList.add('hidden');
        }
      }

      // Smoothly animate Mechanical Door leaves
      const targetDoor = doorOpen ? 1 : 0;
      doorProgress = THREE.MathUtils.lerp(doorProgress, targetDoor, Math.min(1, dt * 6.5));
      if (doorLeafL && doorLeafR) {
        doorLeafL.position.x = -doorProgress * 1.75;
        doorLeafR.position.x = doorProgress * 1.75;
      }

      // Friendly Quad-Bot NPC: face Rave gently when close
      if (quadNpc && raveObj) {
        const dx = raveObj.position.x - quadNpc.position.x;
        const dz = raveObj.position.z - quadNpc.position.z;
        if (dx * dx + dz * dz < 36) {
          const targetAngle = Math.atan2(dx, dz);
          const targetQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), targetAngle);
          quadNpc.quaternion.slerp(targetQ, Math.min(1, dt * 3.5));
        }
        if (quadGreetTimer > 0) {
          quadGreetTimer -= dt;
          if (quadGreetTimer <= 0 && quadActions['Idle'] && quadActive !== quadActions['Idle']) {
            quadActions['Idle'].reset().play();
            if (quadActive) quadActive.crossFadeTo(quadActions['Idle'], 0.25, true);
            quadActive = quadActions['Idle'];
          }
        }
      }

      // Patrolling EyeDrone
      if (eyeDrone) {
        const wp = DRONE_WAYPOINTS[droneWaypointIdx];
        // If door is closed and drone is in corridor wanting to enter room, bounce back to corridor end
        if (!doorOpen && eyeDrone.position.z < -10.5 && wp.z > -10.5) {
          droneWaypointIdx = 0;
        }
        const target = DRONE_WAYPOINTS[droneWaypointIdx];
        const toTarget = new THREE.Vector3().subVectors(target, eyeDrone.position);
        toTarget.y = 0;
        const dist = toTarget.length();
        if (dist < 0.25) {
          droneWaypointIdx = (droneWaypointIdx + 1) % DRONE_WAYPOINTS.length;
        } else {
          toTarget.normalize();
          const speed = 2.4;
          eyeDrone.position.addScaledVector(toTarget, speed * dt);
          const yaw = Math.atan2(toTarget.x, toTarget.z);
          const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
          eyeDrone.quaternion.slerp(q, Math.min(1, dt * 4.5));
        }
        eyeDrone.position.y = 1.85 + Math.sin(elapsed * 3.2) * 0.14;

        // Scanner alert color if Rave is close
        if (raveObj && droneSpotLight) {
          const dRave = eyeDrone.position.distanceTo(raveObj.position);
          if (dRave < 4.2) {
            droneSpotLight.color.setHex(0xfef08a);
            if (droneAlertTimer <= 0) {
              droneAlertTimer = 3.0;
            }
          } else {
            droneSpotLight.color.setHex(0xef4444);
          }
          if (droneAlertTimer > 0) droneAlertTimer -= dt;
        }
      }
    },
  };
}
