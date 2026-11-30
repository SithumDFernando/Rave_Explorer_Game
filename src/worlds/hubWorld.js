// hubWorld.js — Central Hub Atrium with 6 color-coded mini-game portals & Progress Kiosk
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { scene } from '../scene.js';
import {
  boxColliders, cylinderColliders, cameraColliders, interactables,
} from './worldState.js';
import { getAllMinigames, getSelectedGameIds } from '../minigames/registry.js';
import { getGameProgress, getTotalTokens, formatBestResult } from '../minigames/progress.js';

const MEGAKIT_GLTF_BASE = './assets/external/Modular%20SciFi%20MegaKit%5BStandard%5D/glTF/';
const MEGAKIT_TEX_BASE = './assets/external/Modular%20SciFi%20MegaKit%5BStandard%5D/Textures/';
const QUAT_GLTF_BASE = './assets/external/glTF/';

// Spatial plan angles (radians around Y, 0 = +X East, -PI/2 = -Z North)
const PORTAL_LAYOUT = {
  skybound:  { angle: -Math.PI * 0.68, radius: 13.0 }, // North-West
  catapult:  { angle: -Math.PI * 0.32, radius: 13.0 }, // North-East
  vault:     { angle: Math.PI,         radius: 13.5 }, // West
  overdrive: { angle: 0,               radius: 13.5 }, // East
  deadeye:   { angle: Math.PI * 0.72,  radius: 13.0 }, // South-West
  rampage:   { angle: Math.PI * 0.28,  radius: 13.0 }, // South-East
};

function createSignTexture(title, subtitle, badgeText, accentHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');

  // Background
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Border
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

  // Top accent bar
  ctx.fillStyle = accentHex;
  ctx.fillRect(8, 8, canvas.width - 16, 14);

  // Title
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 46px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title.toUpperCase(), canvas.width / 2, 78);

  // Subtitle
  ctx.fillStyle = '#94a3b8';
  ctx.font = '24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(subtitle, canvas.width / 2, 118);

  // Status badge
  ctx.fillStyle = accentHex;
  ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(badgeText, canvas.width / 2, 158);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createHubWorld(manager) {
  let worldGroup = null;
  let mounted = false;
  let mountEpoch = 0;
  let uiRef = null;

  const animatedNodes = [];
  const disposableTextures = [];

  function loadModel(basePath, file, resourcePath = null) {
    return new Promise((resolve, reject) => {
      const loader = new GLTFLoader();
      if (resourcePath) loader.setResourcePath(resourcePath);
      loader.load(basePath + file, resolve, undefined, reject);
    });
  }

  function registerBox(mesh, shrink = 0) {
    mesh.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(mesh);
    if (shrink > 0) b.expandByScalar(-shrink);
    const entry = {
      minX: b.min.x,
      maxX: b.max.x,
      minY: b.min.y,
      maxY: b.max.y,
      minZ: b.min.z,
      maxZ: b.max.z,
    };
    boxColliders.push(entry);
    return entry;
  }

  function registerCylinderFromLocal(parentGroup, localX, localZ, radius, minY, maxY) {
    parentGroup.updateMatrixWorld(true);
    const wp = new THREE.Vector3(localX, 0, localZ).applyMatrix4(parentGroup.matrixWorld);
    const entry = { x: wp.x, z: wp.z, radius, minY, maxY };
    cylinderColliders.push(entry);
    return entry;
  }

  function registerBoxFromLocal(parentGroup, localX, localY, localZ, halfW, halfH, halfD) {
    parentGroup.updateMatrixWorld(true);
    const wp = new THREE.Vector3(localX, localY, localZ).applyMatrix4(parentGroup.matrixWorld);
    // Account for Y rotation by using max horizontal extent
    const ry = parentGroup.rotation.y || 0;
    const c = Math.abs(Math.cos(ry));
    const s = Math.abs(Math.sin(ry));
    const extX = halfW * c + halfD * s;
    const extZ = halfW * s + halfD * c;
    const entry = {
      minX: wp.x - extX,
      maxX: wp.x + extX,
      minY: wp.y - halfH,
      maxY: wp.y + halfH,
      minZ: wp.z - extZ,
      maxZ: wp.z + extZ,
    };
    boxColliders.push(entry);
    return entry;
  }

  function buildAtriumGeometry() {
    // Main octagonal/circular floor
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.72,
      metalness: 0.22,
    });
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(18.5, 19.0, 0.5, 32), floorMat);
    floor.position.y = -0.25;
    floor.receiveShadow = true;
    worldGroup.add(floor);

    // Subtle concentric cyan grid rings on floor
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0284c7,
      emissiveIntensity: 0.65,
      roughness: 0.4,
    });
    for (const r of [3.2, 8.0, 15.2]) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.06, r + 0.06, 64), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.012;
      worldGroup.add(ring);
    }

    // Central raised spawn/kiosk dais
    const daisMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.55,
      metalness: 0.3,
    });
    const dais = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.9, 0.14, 24), daisMat);
    dais.position.set(0, 0.07, 0);
    dais.receiveShadow = true;
    worldGroup.add(dais);
    cylinderColliders.push({ x: 0, z: 0, radius: 2.75, minY: -0.1, maxY: 0.14 });

    // Holographic floating token ring above central kiosk
    const holoMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.4,
      transparent: true,
      opacity: 0.75,
    });
    const holoRing = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.035, 12, 36), holoMat);
    holoRing.position.set(0, 2.15, 0);
    holoRing.rotation.x = Math.PI * 0.35;
    worldGroup.add(holoRing);
    animatedNodes.push({ mesh: holoRing, type: 'spin', speed: 0.9, baseY: 2.15 });

    // Perimeter containment curb (8 segments around radius 17.8)
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.6,
      metalness: 0.4,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.8,
    });

    const segments = 12;
    const wallRadius = 17.6;
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      const wx = Math.cos(a) * wallRadius;
      const wz = Math.sin(a) * wallRadius;
      const seg = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.4, 0.6), wallMat);
      seg.position.set(wx, 0.7, wz);
      seg.rotation.y = -a + Math.PI / 2;
      seg.castShadow = true;
      seg.receiveShadow = true;
      worldGroup.add(seg);
      cameraColliders.push(seg);

      // Decorative tall pillar at every other vertex
      if (i % 2 === 0) {
        const px = Math.cos(a + Math.PI / segments) * (wallRadius - 0.3);
        const pz = Math.sin(a + Math.PI / segments) * (wallRadius - 0.3);
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 5.2, 0.9), wallMat);
        pillar.position.set(px, 2.6, pz);
        pillar.castShadow = true;
        worldGroup.add(pillar);
        cylinderColliders.push({ x: px, z: pz, radius: 0.6, minY: 0, maxY: 5.2 });

        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.16, 0.94), trimMat);
        strip.position.set(px, 4.6, pz);
        worldGroup.add(strip);
      }
    }

    // Perimeter collision ring using evenly spaced cylinder colliders along the curb
    const curbColliders = 48;
    for (let i = 0; i < curbColliders; i++) {
      const a = (i / curbColliders) * Math.PI * 2;
      cylinderColliders.push({
        x: Math.cos(a) * (wallRadius - 0.15),
        z: Math.sin(a) * (wallRadius - 0.15),
        radius: 0.95,
        minY: 0,
        maxY: 1.5,
      });
    }
  }

  function buildPortal(game) {
    const layout = PORTAL_LAYOUT[game.id];
    if (!layout) return;

    const px = Math.cos(layout.angle) * layout.radius;
    const pz = Math.sin(layout.angle) * layout.radius;
    // Face inward toward (0, 0, 0)
    const inwardYaw = Math.atan2(-px, -pz);

    const portalGroup = new THREE.Group();
    portalGroup.position.set(px, 0, pz);
    portalGroup.rotation.y = inwardYaw;
    worldGroup.add(portalGroup);

    const entry = getGameProgress(game.id);
    const accentMat = new THREE.MeshStandardMaterial({
      color: game.colorInt,
      emissive: game.colorInt,
      emissiveIntensity: game.implemented ? 1.25 : 0.55,
      roughness: 0.3,
    });
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.5,
      metalness: 0.55,
    });

    // Portal floor pad
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.15, 0.1, 24), frameMat);
    pad.position.set(0, 0.05, 0);
    pad.receiveShadow = true;
    portalGroup.add(pad);

    const padGlow = new THREE.Mesh(new THREE.RingGeometry(1.45, 1.75, 24), accentMat);
    padGlow.rotation.x = -Math.PI / 2;
    padGlow.position.set(0, 0.105, 0);
    portalGroup.add(padGlow);

    // Left & right arch pillars
    const pillarGeo = new THREE.BoxGeometry(0.45, 3.4, 0.55);
    const leftPillar = new THREE.Mesh(pillarGeo, frameMat);
    leftPillar.position.set(-1.55, 1.7, 0);
    leftPillar.castShadow = true;
    portalGroup.add(leftPillar);

    const rightPillar = new THREE.Mesh(pillarGeo, frameMat);
    rightPillar.position.set(1.55, 1.7, 0);
    rightPillar.castShadow = true;
    portalGroup.add(rightPillar);

    // Top lintel
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.55, 0.65), frameMat);
    lintel.position.set(0, 3.55, 0);
    lintel.castShadow = true;
    portalGroup.add(lintel);

    // Emissive portal energy curtain
    const curtainMat = new THREE.MeshStandardMaterial({
      color: game.colorInt,
      emissive: game.colorInt,
      emissiveIntensity: game.implemented ? 0.9 : 0.35,
      transparent: true,
      opacity: game.implemented ? 0.32 : 0.14,
      side: THREE.DoubleSide,
    });
    const curtain = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.15), curtainMat);
    curtain.position.set(0, 1.65, 0);
    portalGroup.add(curtain);

    // Overhead Sign
    const badge = entry.completed
      ? '★ CLEARED'
      : (game.implemented ? 'READY TO PLAY' : `WAVE ${game.wave} • COMING SOON`);
    const signTex = createSignTexture(game.name, game.subtitle, badge, game.colorHex);
    disposableTextures.push(signTex);
    const signMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(3.3, 1.24),
      new THREE.MeshBasicMaterial({ map: signTex })
    );
    signMesh.position.set(0, 4.55, 0.1);
    portalGroup.add(signMesh);

    // District-specific motif props beside portal
    addPortalMotifProp(portalGroup, game.id, accentMat);

    // Completion token crystal if earned
    if (entry.completed) {
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.28, 0),
        new THREE.MeshStandardMaterial({
          color: 0xfef08a,
          emissive: 0xfacc15,
          emissiveIntensity: 1.5,
        })
      );
      crystal.position.set(0, 2.8, 0.45);
      portalGroup.add(crystal);
      animatedNodes.push({ mesh: crystal, type: 'bob', speed: 2.2, baseY: 2.8 });
    }

    // Register tight colliders for portal pillars & floor pad in world space
    portalGroup.updateMatrixWorld(true);
    registerCylinderFromLocal(portalGroup, -1.55, 0, 0.34, 0, 3.6);
    registerCylinderFromLocal(portalGroup, 1.55, 0, 0.34, 0, 3.6);
    registerCylinderFromLocal(portalGroup, 0, 0, 2.05, -0.1, 0.1);

    // Safe return spawn 2.8m in front of the portal facing into the atrium
    const forward = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), inwardYaw);
    const interactPos = new THREE.Vector3(px, 0.8, pz).addScaledVector(forward, 1.9);
    const returnPos = new THREE.Vector3(px, 0, pz).addScaledVector(forward, 2.8);

    interactables.push({
      id: `portal-${game.id}`,
      position: interactPos,
      radius: 2.4,
      getLabel: () => `[T] ${game.name} (${formatBestResult(game, entry)})`,
      onInteract: () => {
        manager.openPortalPrompt(game.id, { position: returnPos, yaw: inwardYaw });
      },
    });
  }

  function addPortalMotifProp(portalGroup, gameId, accentMat) {
    const propMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6 });
    if (gameId === 'skybound') {
      // Floating mini steps beside arch
      for (let i = 0; i < 3; i++) {
        const sx = 2.4;
        const sy = 0.6 + i * 0.65;
        const sz = -0.3 + i * 0.25;
        const step = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.18, 0.8), accentMat);
        step.position.set(sx, sy, sz);
        step.castShadow = true;
        step.receiveShadow = true;
        portalGroup.add(step);
        registerBoxFromLocal(portalGroup, sx, sy, sz, 0.4, 0.09, 0.4);
      }
    } else if (gameId === 'catapult') {
      // Bullseye target ring on stand
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.0, 10), propMat);
      stand.position.set(2.4, 0.5, 0);
      portalGroup.add(stand);
      const target = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.08, 10, 24), accentMat);
      target.position.set(2.4, 1.5, 0);
      portalGroup.add(target);
      registerCylinderFromLocal(portalGroup, 2.4, 0, 0.35, 0, 2.0);
    } else if (gameId === 'vault') {
      // Power socket pillars
      for (const sx of [-2.2, 2.2]) {
        const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.1, 12), propMat);
        sock.position.set(sx, 0.55, 0.3);
        sock.castShadow = true;
        portalGroup.add(sock);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 12), accentMat);
        cap.position.set(sx, 1.12, 0.3);
        portalGroup.add(cap);
        registerCylinderFromLocal(portalGroup, sx, 0.3, 0.3, 0, 1.2);
      }
    } else if (gameId === 'overdrive') {
      // Directional floor chevron bars (flat decals, no collision needed)
      for (let i = 0; i < 3; i++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.04, 0.22), accentMat);
        bar.position.set(0, 0.11, 1.1 + i * 0.65);
        portalGroup.add(bar);
      }
    } else if (gameId === 'deadeye') {
      // Crosshair rings on stand
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.05, 10), propMat);
      stand.position.set(-2.35, 0.525, 0);
      portalGroup.add(stand);
      const outer = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 8, 24), accentMat);
      outer.position.set(-2.35, 1.6, 0);
      portalGroup.add(outer);
      registerCylinderFromLocal(portalGroup, -2.35, 0, 0.35, 0, 2.1);
    } else if (gameId === 'rampage') {
      // Stacked warning crates
      const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), propMat);
      c1.position.set(2.35, 0.35, 0.2);
      c1.castShadow = true;
      portalGroup.add(c1);
      const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), accentMat);
      c2.position.set(2.35, 0.98, 0.2);
      c2.rotation.y = 0.4;
      c2.castShadow = true;
      portalGroup.add(c2);
      registerBoxFromLocal(portalGroup, 2.35, 0.62, 0.2, 0.38, 0.62, 0.38);
    }
  }

  function loadHubProps(epoch) {
    // Central Progress Kiosk computer
    loadModel(MEGAKIT_GLTF_BASE, 'Props/Prop_Computer.gltf', MEGAKIT_TEX_BASE)
      .then((gltf) => {
        if (!mounted || epoch !== mountEpoch || !worldGroup) return;
        const comp = gltf.scene;
        comp.position.set(0, 0.14, 0);
        comp.scale.setScalar(0.95);
        comp.traverse((c) => {
          if (c.isMesh) {
            c.castShadow = true;
            c.receiveShadow = true;
          }
        });
        worldGroup.add(comp);
        registerBox(comp, 0.04);
      })
      .catch(() => {
        // Fallback procedural kiosk pedestal if asset fails
        if (!mounted || epoch !== mountEpoch || !worldGroup) return;
        const fallback = new THREE.Mesh(
          new THREE.BoxGeometry(0.9, 1.2, 0.7),
          new THREE.MeshStandardMaterial({ color: 0x334155 })
        );
        fallback.position.set(0, 0.74, 0);
        worldGroup.add(fallback);
        registerBox(fallback);
      });

    // Friendly decorative QuadShell bot beside kiosk
    loadModel(QUAT_GLTF_BASE, 'Enemy_QuadShell.gltf')
      .then((gltf) => {
        if (!mounted || epoch !== mountEpoch || !worldGroup) return;
        const bot = gltf.scene;
        bot.position.set(2.0, 0.14, 0.8);
        bot.rotation.y = -Math.PI * 0.35;
        bot.scale.setScalar(0.85);
        bot.traverse((c) => {
          if (c.isMesh) c.castShadow = true;
        });
        worldGroup.add(bot);
        cylinderColliders.push({ x: 2.0, z: 0.8, radius: 0.55, minY: 0.14, maxY: 1.45 });
      })
      .catch(() => {});
  }

  function updateHud(ui) {
    if (!ui) return;
    const total = getTotalTokens(getSelectedGameIds());
    ui.setStats({
      carried: total,
      cores: `${total} / 6`,
      objective: 'Explore portals • [T] Kiosk or Portal to play',
      victory: total === 6,
    });
  }

  return {
    id: 'hub',
    name: 'Central Hub',
    spawnPosition: new THREE.Vector3(0, 0, 4.5),
    spawnYaw: Math.PI,
    resetButtonLabel: 'Center Spawn',

    mount(ui) {
      uiRef = ui;
      mounted = true;
      const epoch = ++mountEpoch;

      worldGroup = new THREE.Group();
      scene.add(worldGroup);

      buildAtriumGeometry();

      for (const game of getAllMinigames()) {
        buildPortal(game);
      }

      // Kiosk interactable at center
      interactables.push({
        id: 'hub-kiosk',
        position: new THREE.Vector3(0, 0.9, 0.6),
        radius: 2.3,
        getLabel: () => '[T] Hub Directory & Progress Kiosk',
        onInteract: () => {
          manager.openKioskModal();
        },
      });

      // Ambient hub lighting
      const hubLight = new THREE.PointLight(0x38bdf8, 6, 22);
      hubLight.position.set(0, 6.0, 0);
      worldGroup.add(hubLight);

      loadHubProps(epoch);
      updateHud(ui);
    },

    unmount() {
      mounted = false;
      mountEpoch++;
      animatedNodes.length = 0;
      for (const tex of disposableTextures) {
        tex.dispose();
      }
      disposableTextures.length = 0;

      if (worldGroup) {
        scene.remove(worldGroup);
        worldGroup = null;
      }
    },

    reset(ui) {
      updateHud(ui || uiRef);
    },

    update(dt, elapsed) {
      for (const node of animatedNodes) {
        if (node.type === 'spin') {
          node.mesh.rotation.z += dt * node.speed;
          node.mesh.position.y = node.baseY + Math.sin(elapsed * 1.8) * 0.08;
        } else if (node.type === 'bob') {
          node.mesh.rotation.y += dt * node.speed;
          node.mesh.position.y = node.baseY + Math.sin(elapsed * 2.4) * 0.1;
        }
      }
    },
  };
}
