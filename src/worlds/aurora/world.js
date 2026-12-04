import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { scene, setAtmosphere, resetAtmosphere, camera, controls } from '../../scene.js';
import { boxColliders, interactables, physicsCrates } from '../worldState.js';
import { resetPlayer, getRave } from '../../player.js';
import { updateFollowCamera } from '../../game/cameraFollow.js';
import { playChime, playUiCue } from '../../audio.js';
import { spawnBurst, spawnShockwave } from '../../effects.js';
import { AURORA_GLB_URL, AURORA_LAYERS, AURORA_SCALE, AURORA_STATIONS, bToThree } from './config.js';
import { registerAuroraBaseColliders, registerMeshCollidersFromGLB, createDoorBlocker } from './colliders.js';
import { createAuroraInspector } from './inspector.js';

const loader = new GLTFLoader();
const wallRaycaster = new THREE.Raycaster();
const wallRayDir = new THREE.Vector3();

function disposeGroup(group) {
  if (!group) return;
  group.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
    for (const m of mats) {
      if (m.map) m.map.dispose();
      m.dispose();
    }
  });
  group.removeFromParent();
}

export function createAuroraWorld() {
  const spawnPt = bToThree(6, 36.2, 0);
  const spawnPosition = new THREE.Vector3(spawnPt.x, spawnPt.y, spawnPt.z);
  let mountEpoch = 0;
  let root = null;
  let modelRoot = null;
  let inspector = null;
  let hud = null;
  let mode = 'explore'; // 'explore' | 'orbit'
  let autoCutaway = true;
  let lastFloorZone = '';
  let doors = [];
  let stationItems = [];
  let wallMeshes = [];
  const layerObjects = new Map();
  const layerVisible = {};
  let exploredStations = new Set();

  const worldObj = {
    id: 'aurora',
    name: 'Project Aurora',
    resetButtonLabel: 'Reset',
    spawnPosition,
    spawnYaw: 0,
    baseFloorY: -18,
    floorSurface: 'stone',
    overrideLocomotion: false,
    allowOrbitControls: false,

    mount(ui) {
      mountEpoch += 1;
      const myEpoch = mountEpoch;
      hud = ui;
      mode = 'explore';
      autoCutaway = true;
      lastFloorZone = '';
      worldObj.overrideLocomotion = false;
      worldObj.allowOrbitControls = false;
      doors = [];
      stationItems = [];
      wallMeshes = [];
      exploredStations = new Set();
      layerObjects.clear();
      for (const l of AURORA_LAYERS) {
        layerObjects.set(l.id, []);
        layerVisible[l.id] = true;
      }

      setAtmosphere({
        background: 0x1b2b3a,
        fogColor: 0x243647,
        fogNear: 95,
        fogFar: 245,
        lightPos: [92, 82, 38],
        lightTarget: [45, 5, -30],
        shadowExtent: 72,
        shadowFar: 195,
        hemiSky: 0xdff0ff,
        hemiGround: 0x526173,
        hemiIntensity: 1.95,
      });

      root = new THREE.Group();
      root.name = 'ProjectAuroraWorld';
      scene.add(root);

      // Register floor slabs + open stair ramps immediately before async GLB completes
      registerAuroraBaseColliders();
      addInteriorLights();
      addInteractiveCrates();
      addStationInteractables();

      ui.setStats({
        carriedLabel: 'Doors',
        carried: '0',
        coresLabel: 'Stations',
        cores: `0 / ${AURORA_STATIONS.length}`,
        objective: 'Explore Project Aurora · [T] Open Doors & Inspect · [Tab] Free Orbit Inspector',
      });

      inspector = createAuroraInspector({
        onModeChange: (nextMode) => setViewMode(nextMode),
        onToggleLayer: (layerId, visible) => {
          autoCutaway = false;
          inspector?.setAutoCutaway(false);
          setLayerVisibility(layerId, visible);
        },
        onAutoCutawayChange: (enabled) => {
          autoCutaway = enabled;
          lastFloorZone = '';
          if (enabled && mode === 'explore') syncAutoCutaway(getRave());
        },
        onSetAllDoors: (open) => setAllDoors(open),
        onFocusArea: (area) => focusArea(area),
        onTeleportRave: (area) => teleportRaveToArea(area),
      });

      ui.showToast('Loading Project Aurora 3D Facility...', 1.8);

      loader.load(
        AURORA_GLB_URL,
        (gltf) => {
          if (myEpoch !== mountEpoch || !root) {
            disposeGroup(gltf.scene);
            return;
          }
          modelRoot = gltf.scene;
          modelRoot.scale.setScalar(AURORA_SCALE);
          root.add(modelRoot);
          modelRoot.updateMatrixWorld(true);

          setupLoadedFacility(modelRoot);
          wallMeshes = registerMeshCollidersFromGLB(modelRoot);

          lastFloorZone = '';
          if (autoCutaway && mode === 'explore') syncAutoCutaway(getRave());
          ui.showToast('Project Aurora loaded — Press [T] near doors or [Tab] for Free Orbit', 3.2);
        },
        undefined,
        () => {
          if (myEpoch === mountEpoch) {
            ui.showToast('Could not load Project Aurora GLB model', 4.0);
          }
        }
      );
    },

    reset(ui) {
      mode = 'explore';
      autoCutaway = true;
      lastFloorZone = '';
      worldObj.overrideLocomotion = false;
      worldObj.allowOrbitControls = false;
      controls.enablePan = false;
      exploredStations.clear();
      setAllDoors(false, true);
      inspector?.setMode('explore');
      inspector?.setAutoCutaway(true);
      syncAutoCutaway(getRave());
      ui.setStats({
        carriedLabel: 'Doors',
        carried: '0',
        coresLabel: 'Stations',
        cores: `0 / ${AURORA_STATIONS.length}`,
        objective: 'Explore Project Aurora · [T] Open Doors & Inspect · [Tab] Free Orbit Inspector',
      });
    },

    update(dt, _elapsed, raveObj) {
      for (const d of doors) {
        const target = d.isOpen ? 1 : 0;
        if (Math.abs(d.anim - target) > 0.001) {
          const step = dt * 3.2;
          d.anim = d.anim < target ? Math.min(1, d.anim + step) : Math.max(0, d.anim - step);
          const eased = d.anim * d.anim * (3 - 2 * d.anim);
          if (d.leafL) d.leafL.position.x = d.leafLBaseX - d.slideDist * eased;
          if (d.leafR) d.leafR.position.x = d.leafRBaseX + d.slideDist * eased;

          const blocked = d.anim < 0.55;
          const idx = boxColliders.indexOf(d.blocker);
          if (blocked && idx === -1) boxColliders.push(d.blocker);
          if (!blocked && idx !== -1) boxColliders.splice(idx, 1);
        }
      }

      if (raveObj && autoCutaway && mode === 'explore') {
        syncAutoCutaway(raveObj);
      }

      if (raveObj && raveObj.position.y < -15) {
        resetPlayer(spawnPosition, Math.PI);
      }
    },

    updateCamera(_cam, orbitControls, raveObj, dt) {
      if (mode === 'orbit') {
        orbitControls.enabled = true;
        orbitControls.enablePan = true;
        orbitControls.minDistance = 2.0;
        orbitControls.maxDistance = 190.0;
        orbitControls.maxPolarAngle = Math.PI * 0.94;
        orbitControls.update();
        return true;
      }

      // Explore mode: allow smooth zoom/orbit and keep camera inside Rave's room against visible walls
      orbitControls.enablePan = false;
      orbitControls.minDistance = 1.6;
      orbitControls.maxDistance = 24.0;
      orbitControls.maxPolarAngle = Math.PI * 0.48;
      updateFollowCamera(raveObj, dt, 0.95, false);

      if (raveObj && wallMeshes.length > 0) {
        wallRayDir.subVectors(camera.position, orbitControls.target);
        const camDist = wallRayDir.length();
        if (camDist > 0.3) {
          wallRayDir.normalize();
          wallRaycaster.set(orbitControls.target, wallRayDir);
          wallRaycaster.far = camDist;
          const hits = wallRaycaster.intersectObjects(wallMeshes, false);
          for (const hit of hits) {
            if (isObjectVisible(hit.object) && hit.distance < camDist - 0.35) {
              const clamped = Math.max(1.35, hit.distance - 0.35);
              camera.position.copy(orbitControls.target).addScaledVector(wallRayDir, clamped);
              break;
            }
          }
        }
      }
      return true;
    },

    clearShowcaseCamera(_cam, orbitControls, raveObj) {
      if (raveObj) {
        orbitControls.target.set(raveObj.position.x, raveObj.position.y + 0.9, raveObj.position.z);
      }
    },

    unmount() {
      mountEpoch += 1;
      controls.enablePan = false;
      inspector?.dispose();
      inspector = null;
      disposeGroup(root);
      root = null;
      modelRoot = null;
      doors = [];
      stationItems = [];
      wallMeshes = [];
      layerObjects.clear();
      hud?.setInteractPrompt(null);
      hud = null;
      resetAtmosphere();
    },
  };

  function isObjectVisible(obj) {
    let cur = obj;
    while (cur) {
      if (!cur.visible) return false;
      cur = cur.parent;
    }
    return true;
  }

  function getFloorZone(pos) {
    if (!pos) return 'L01';
    const s = AURORA_SCALE;
    const outsideBuilding = pos.z > 0.6 * s || pos.z < -40.6 * s || pos.x < -0.6 * s || pos.x > 60.6 * s;
    if (outsideBuilding) return 'EXT';
    if (pos.y < -1.2 * s) return 'B01';
    if (pos.y >= 4.2 * s) return 'L02';
    return 'L01';
  }

  function syncAutoCutaway(raveObj) {
    const zone = getFloorZone(raveObj?.position);
    if (zone === lastFloorZone) return;
    lastFloorZone = zone;
    const hideMap = {
      EXT: [],
      L02: ['05_Roof_And_Facade'],
      L01: ['05_Roof_And_Facade', '04_L02_UpperFloor'],
      B01: ['05_Roof_And_Facade', '04_L02_UpperFloor', '03_L01_GroundFloor'],
    };
    const hidden = hideMap[zone] || [];
    for (const l of AURORA_LAYERS) {
      setLayerVisibility(l.id, !hidden.includes(l.id));
    }
    inspector?.syncLayers(layerVisible);
  }

  function setViewMode(nextMode) {
    mode = nextMode;
    const isOrbit = mode === 'orbit';
    worldObj.overrideLocomotion = isOrbit;
    worldObj.allowOrbitControls = isOrbit;
    controls.enablePan = isOrbit;
    if (!isOrbit) {
      lastFloorZone = '';
      if (autoCutaway) syncAutoCutaway(getRave());
      const rave = getRave();
      if (rave) {
        controls.target.set(rave.position.x, rave.position.y + 0.9, rave.position.z);
        camera.position.set(rave.position.x, rave.position.y + 3.6, rave.position.z + 5.6);
      }
    }
  }

  function setLayerVisibility(layerId, visible) {
    layerVisible[layerId] = visible;
    const objs = layerObjects.get(layerId) || [];
    for (const obj of objs) {
      obj.visible = visible;
    }
  }

  function focusArea(area) {
    autoCutaway = false;
    inspector?.setAutoCutaway(false);
    setViewMode('orbit');
    inspector?.setMode('orbit');
    for (const l of AURORA_LAYERS) {
      const shouldHide = area.hideLayers.includes(l.id);
      setLayerVisibility(l.id, !shouldHide);
    }
    inspector?.syncLayers(layerVisible);
    camera.position.set(...area.camPos);
    controls.target.set(...area.camTarget);
    controls.update();
    playUiCue();
  }

  function teleportRaveToArea(area) {
    const sp = area.raveSpawn;
    resetPlayer(new THREE.Vector3(sp.x, sp.y, sp.z), sp.yaw);
    autoCutaway = true;
    inspector?.setAutoCutaway(true);
    lastFloorZone = '';
    setViewMode('explore');
    inspector?.setMode('explore');
    controls.target.set(sp.x, sp.y + 0.9, sp.z);
    camera.position.set(sp.x - Math.sin(sp.yaw) * 5.2, sp.y + 3.5, sp.z - Math.cos(sp.yaw) * 5.2);
    controls.update();
    spawnShockwave(new THREE.Vector3(sp.x, sp.y, sp.z), 0x38bdf8, 2.5);
    playChime('ui');
    hud?.showToast(`Rave moved to ${area.name}`, 2.0);
  }

  function setAllDoors(open, instant = false) {
    let openCount = 0;
    for (const d of doors) {
      d.isOpen = open;
      if (instant) {
        d.anim = open ? 1 : 0;
        if (d.leafL) d.leafL.position.x = d.leafLBaseX - d.slideDist * d.anim;
        if (d.leafR) d.leafR.position.x = d.leafRBaseX + d.slideDist * d.anim;
        const idx = boxColliders.indexOf(d.blocker);
        if (!open && idx === -1) boxColliders.push(d.blocker);
        if (open && idx !== -1) boxColliders.splice(idx, 1);
      }
      if (d.isOpen) openCount += 1;
    }
    hud?.setStats({ carried: String(openCount) });
    if (!instant) playUiCue();
  }

  function addInteriorLights() {
    const lights = [
      [0x38bdf8, 52, 26, bToThree(6, 32, 4.2)],      // Activation Chamber cyan
      [0xf8fafc, 78, 42, bToThree(27, 20, 10.5)],    // Atrium skylight
      [0xffb86c, 50, 28, bToThree(27, 34, 4.2)],     // Maintenance warm
      [0xffc570, 68, 42, bToThree(48, 25, 8.5)],     // Manufacturing overhead
      [0xbef264, 64, 36, bToThree(9, 25, 10.2)],     // Botanical Gardens
      [0x7dd3fc, 46, 26, bToThree(44, 8.5, 9.5)],    // Security Control
      [0xf59e0b, 50, 26, bToThree(30, 6, -1.5)],     // B01 Reactor amber
      [0x22d3ee, 56, 26, bToThree(42, 8, -1.5)],     // B01 Intelligence Core cyan
    ];
    for (const [color, intensity, distance, pos] of lights) {
      const pt = new THREE.PointLight(color, intensity, distance, 1.35);
      pt.position.set(pos.x, pos.y, pos.z);
      root.add(pt);
    }
  }

  function setupLoadedFacility(gltfScene) {
    gltfScene.traverse((obj) => {
      const layer = obj.userData?.aurora_layer;
      if (layer && layerObjects.has(layer)) {
        layerObjects.get(layer).push(obj);
      }

      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;

        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (!m) continue;
          if (m.name === 'Mat_Glass_Skylight' || m.name === 'Mat_Glass_Warm') {
            m.transparent = true;
            m.opacity = 0.28;
            m.depthWrite = false;
            obj.renderOrder = 6;
            obj.castShadow = false;
          }
        }
      }

      // Discover interactive door assemblies exported from Blender (Door_*)
      if (
        obj.name &&
        obj.name.startsWith('Door_') &&
        !obj.name.includes('_Post') &&
        !obj.name.includes('_Lintel') &&
        !obj.name.includes('_Status') &&
        !obj.name.includes('_Leaf')
      ) {
        const leafL = obj.getObjectByName(`${obj.name}_LeafL`);
        const leafR = obj.getObjectByName(`${obj.name}_LeafR`);
        if (!leafL && !leafR) return;

        const worldPos = new THREE.Vector3();
        obj.getWorldPosition(worldPos);
        const rotY = Math.abs(obj.rotation.y);
        const orient = rotY > 0.7 ? 'v' : 'h';
        const baseWidth = Number(obj.userData?.door_width) || 3.0;
        const worldWidth = baseWidth * AURORA_SCALE;
        const slideDist = Math.max(1.1, (baseWidth - 0.44) * 0.45);

        const blocker = createDoorBlocker(worldPos.x, worldPos.y, worldPos.z, orient, worldWidth);
        boxColliders.push(blocker);

        const doorState = {
          id: obj.name,
          root: obj,
          leafL,
          leafR,
          leafLBaseX: leafL ? leafL.position.x : 0,
          leafRBaseX: leafR ? leafR.position.x : 0,
          slideDist,
          isOpen: false,
          anim: 0,
          blocker,
          position: worldPos.clone(),
        };
        doors.push(doorState);

        interactables.push({
          id: `interact_${obj.name}`,
          position: new THREE.Vector3(worldPos.x, worldPos.y + 1.2, worldPos.z),
          radius: 4.2,
          getLabel: () =>
            `[T] ${doorState.isOpen ? 'Close' : 'Open'} ${obj.name.replace('Door_', '').replaceAll('_', ' ')}`,
          onInteract: () => {
            doorState.isOpen = !doorState.isOpen;
            playUiCue();
            spawnBurst(doorState.position, doorState.isOpen ? 0x38bdf8 : 0xf59e0b, 14, 2.4);
            const openCount = doors.filter((d) => d.isOpen).length;
            hud?.setStats({ carried: String(openCount) });
          },
        });
      }
    });
  }

  function addStationInteractables() {
    for (const st of AURORA_STATIONS) {
      const item = {
        id: st.id,
        position: new THREE.Vector3(st.pos.x, st.pos.y, st.pos.z),
        radius: st.radius,
        getLabel: () => `[T] ${st.label}`,
        onInteract: () => {
          exploredStations.add(st.id);
          playChime('collect');
          spawnBurst(item.position, st.color, 20, 3.2);
          spawnShockwave(new THREE.Vector3(st.pos.x, st.pos.y - 0.55, st.pos.z), st.color, 2.8);
          hud?.showToast(st.message, 3.6);
          hud?.setStats({ cores: `${exploredStations.size} / ${AURORA_STATIONS.length}` });
        },
      };
      stationItems.push(item);
      interactables.push(item);
    }
  }

  function addInteractiveCrates() {
    const crateGeo = new THREE.BoxGeometry(0.72, 0.72, 0.72);
    const crateMat = new THREE.MeshStandardMaterial({ color: 0xd99b26, roughness: 0.45, metalness: 0.25 });
    const spawnCoords = [
      bToThree(15.0, 24.0, 0.24),
      bToThree(23.5, 32.0, 0.24),
      bToThree(42.0, 22.0, 0.24),
    ];
    for (const pt of spawnCoords) {
      const crate = new THREE.Mesh(crateGeo, crateMat);
      crate.position.set(pt.x, pt.y, pt.z);
      crate.castShadow = true;
      crate.receiveShadow = true;
      crate.userData = {
        vel: new THREE.Vector3(),
        isHeld: false,
        surface: 'metal',
        spawnPos: new THREE.Vector3(pt.x, pt.y, pt.z),
      };
      root.add(crate);
      physicsCrates.push(crate);
    }
  }

  return worldObj;
}
