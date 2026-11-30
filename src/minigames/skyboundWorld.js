// skyboundWorld.js — Wave 1 Mini-game 01: Skybound (Vertical Parkour)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { scene, camera, controls, setAtmosphere, resetAtmosphere } from '../scene.js';
import { playChime } from '../audio.js';
import { spawnBurst, spawnShockwave } from '../effects.js';
import {
  isPlayerGrounded,
  launchPlayer,
  resetPlayer,
} from '../player.js';
import {
  boxColliders,
  cylinderColliders,
} from '../worlds/worldState.js';
import { ASSET_KITS } from '../worlds/assetPaths.js';

const FALL_PLANE_Y = -4.5;
const SKY_ACCENT = 0x38bdf8;
const SKY_ACCENT_BRIGHT = 0x7dd3fc;

const STATIC_PLATFORMS = [
  // Practice & Start Deck
  { x: 0.0, topY: 0.0, z: 12.5, w: 7.6, h: 0.8, d: 9.0, style: 'deck' },
  { x: -2.3, topY: 0.7, z: 13.0, w: 1.8, h: 0.7, d: 2.0, style: 'stone' }, // Practice hop

  // Section 1: Stepping Ruins -> CP1
  { x: 0.0, topY: 0.8, z: 4.4, w: 3.4, h: 0.6, d: 3.2, style: 'stone' },
  { x: -2.8, topY: 1.8, z: 0.4, w: 3.2, h: 0.6, d: 3.0, style: 'stone' },
  { x: 3.0, topY: 1.7, z: 1.0, w: 2.0, h: 0.6, d: 2.0, style: 'shortcut' }, // Advanced shortcut 1S
  { x: 1.0, topY: 2.6, z: -3.5, w: 3.8, h: 0.6, d: 3.6, style: 'checkpoint' }, // CP1

  // Section 2: Ruined Aqueduct -> CP2 + Launch Bay
  { x: 1.0, topY: 3.2, z: -8.3, w: 2.8, h: 0.5, d: 4.2, style: 'bridge' },
  { x: -2.6, topY: 4.2, z: -12.8, w: 3.2, h: 0.6, d: 3.2, style: 'stone' },
  { x: -2.6, topY: 5.2, z: -17.8, w: 3.8, h: 0.6, d: 3.8, style: 'checkpoint' }, // CP2
  { x: 0.6, topY: 5.2, z: -17.8, w: 2.6, h: 0.6, d: 2.6, style: 'launch' }, // Launch Pad 1 bay

  // Section 3: High Sky Terrace -> Moving Skyway -> CP4
  { x: 5.4, topY: 8.2, z: -17.8, w: 4.2, h: 0.6, d: 4.2, style: 'checkpoint' }, // CP3
  { x: -2.2, topY: 10.6, z: -4.0, w: 3.8, h: 0.6, d: 3.8, style: 'checkpoint' }, // CP4

  // Section 4: Sky-Bridge Gauntlet -> CP5 -> Summit
  { x: -2.2, topY: 11.2, z: 0.8, w: 2.4, h: 0.45, d: 4.2, style: 'bridge' },
  { x: -5.6, topY: 11.5, z: 0.6, w: 2.0, h: 0.5, d: 2.0, style: 'shortcut' }, // Advanced shortcut 4S
  { x: -5.2, topY: 12.0, z: 4.8, w: 2.8, h: 0.5, d: 2.8, style: 'stone' },
  { x: -5.2, topY: 12.8, z: 9.2, w: 3.8, h: 0.6, d: 3.6, style: 'checkpoint' }, // CP5 + Launch 2

  // Summit Sanctuary
  { x: -5.2, topY: 15.8, z: 16.2, w: 6.2, h: 0.8, d: 6.2, style: 'summit' },
];

const CHECKPOINT_DEFS = [
  { index: 1, x: 1.0, y: 2.6, z: -3.5, yaw: Math.PI, triggerRadius: 1.65 },
  { index: 2, x: -2.8, y: 5.2, z: -17.8, yaw: Math.PI * 0.5, triggerRadius: 1.65 },
  { index: 3, x: 5.4, y: 8.2, z: -18.0, yaw: 0, triggerRadius: 1.8 },
  { index: 4, x: -2.2, y: 10.6, z: -4.0, yaw: 0, triggerRadius: 1.65 },
  { index: 5, x: -5.2, y: 12.8, z: 8.6, yaw: 0, triggerRadius: 1.65 },
];

const LAUNCH_PAD_DEFS = [
  { x: 0.8, y: 5.2, z: -17.8, radius: 0.95, vy: 12.6, label: 'Launch Pad 1' },
  { x: -5.2, y: 12.8, z: 10.3, radius: 0.9, vy: 13.2, label: 'Summit Launch Pad' },
];

const SHARD_DEFS = [
  { x: -2.3, y: 1.45, z: 13.0 },   // Practice deck hop
  { x: 3.0, y: 2.45, z: 1.0 },     // Shortcut 1S
  { x: -3.4, y: 4.95, z: -13.4 },  // Terrace 2B corner
  { x: 2.5, y: 9.25, z: -17.8 },   // Launch 1 arc
  { x: -5.6, y: 12.25, z: 0.6 },   // Shortcut 4S
  { x: -5.2, y: 16.4, z: 12.2 },   // Summit Launch 2 arc
];

function createBannerTexture(line1, line2, accentHex = '#38bdf8') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0b1526';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

  ctx.fillStyle = accentHex;
  ctx.font = 'bold 48px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(line1, canvas.width / 2, 74);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(line2, canvas.width / 2, 124);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSkyboundWorld(context) {
  let worldGroup = null;
  let mounted = false;
  let disposed = false;
  let mountEpoch = 0;
  let uiRef = null;

  // Course progression state
  let courseStarted = false;
  let courseElapsed = 0;
  let activeCheckpoint = 0;
  let falls = 0;
  let shardsCollected = 0;
  let finished = false;
  let launchCooldown = 0;
  let earlyWarningCooldown = 0;
  let lastHudSignature = '';

  const startSpawn = new THREE.Vector3(0, 0, 15.2);
  let latestRespawnPos = startSpawn.clone();
  let latestRespawnYaw = Math.PI;

  const movingPlatforms = [];
  const checkpointNodes = [];
  const launchPadNodes = [];
  const shardNodes = [];
  const cloudMeshes = [];

  let startGateStripMat = null;
  let summitRingMesh = null;
  let summitCrystal = null;
  let summitBeaconMat = null;

  // Track created GPU resources for Zero-Leak disposal
  const disposableGeos = [];
  const disposableMats = [];
  const disposableTexs = [];
  const loadedGltfRoots = [];

  function disposeObjectTree(root) {
    root.traverse((child) => {
      if (child.isMesh) {
        if (child.geometry) child.geometry.dispose();
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        for (const m of mats) {
          if (!m) continue;
          for (const key of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) {
            if (m[key]) m[key].dispose();
          }
          m.dispose();
        }
      }
    });
  }

  function trackGeo(geo) {
    disposableGeos.push(geo);
    return geo;
  }

  function trackMat(mat) {
    disposableMats.push(mat);
    return mat;
  }

  function trackTex(tex) {
    disposableTexs.push(tex);
    return tex;
  }

  function loadGLTF(basePath, file) {
    return new Promise((resolve, reject) => {
      const loader = new GLTFLoader();
      loader.load(basePath + file, resolve, undefined, reject);
    });
  }

  function registerBoxCollider(cx, topY, cz, w, h, d) {
    const col = {
      minX: cx - w * 0.5,
      maxX: cx + w * 0.5,
      minY: topY - h,
      maxY: topY,
      minZ: cz - d * 0.5,
      maxZ: cz + d * 0.5,
    };
    boxColliders.push(col);
    return col;
  }

  function registerPropBoxFromObject(root, pad = 0.02) {
    root.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(root);
    if (!isFinite(b.min.x)) return;
    boxColliders.push({
      minX: b.min.x - pad,
      maxX: b.max.x + pad,
      minY: b.min.y,
      maxY: b.max.y,
      minZ: b.min.z - pad,
      maxZ: b.max.z + pad,
    });
  }

  function buildCourseGeometry() {
    // Shared materials (Rule 3)
    const deckMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.3 }));
    const stoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8, metalness: 0.12 }));
    const bridgeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.72, metalness: 0.25 }));
    const checkpointMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x26354d, roughness: 0.5, metalness: 0.4 }));
    const shortcutMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.35 }));
    const summitMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x172554, roughness: 0.45, metalness: 0.45 }));

    const skyTrimMat = trackMat(new THREE.MeshStandardMaterial({
      color: SKY_ACCENT,
      emissive: 0x0284c7,
      emissiveIntensity: 0.95,
      roughness: 0.3,
    }));
    const goldTrimMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xeab308,
      emissiveIntensity: 0.9,
      roughness: 0.3,
    }));
    const pillarMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.5 }));

    const styleMatMap = {
      deck: deckMat,
      stone: stoneMat,
      bridge: bridgeMat,
      checkpoint: checkpointMat,
      shortcut: shortcutMat,
      launch: deckMat,
      summit: summitMat,
    };

    // 1. Static platforms + glowing under-keels & offset top edge trims (zero Z-fighting)
    for (const p of STATIC_PLATFORMS) {
      const geo = trackGeo(new THREE.BoxGeometry(p.w, p.h, p.d));
      const mesh = new THREE.Mesh(geo, styleMatMap[p.style] || stoneMat);
      mesh.position.set(p.x, p.topY - p.h * 0.5, p.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      worldGroup.add(mesh);

      registerBoxCollider(p.x, p.topY, p.z, p.w, p.h, p.d);

      // Sleek glowing perimeter band slightly proud of platform sides (no Z-fighting)
      const bandGeo = trackGeo(new THREE.BoxGeometry(p.w + 0.04, 0.08, p.d + 0.04));
      const bandMat = p.style === 'shortcut' || p.style === 'summit' ? goldTrimMat : skyTrimMat;
      const band = new THREE.Mesh(bandGeo, bandMat);
      band.position.set(p.x, p.topY - 0.08, p.z);
      worldGroup.add(band);
    }

    // 2. Start Gate at (0, 0, 9.0)
    const gateGroup = new THREE.Group();
    gateGroup.position.set(0, 0, 9.0);
    worldGroup.add(gateGroup);

    const postGeo = trackGeo(new THREE.BoxGeometry(0.45, 3.2, 0.45));
    for (const sx of [-1.95, 1.95]) {
      const post = new THREE.Mesh(postGeo, pillarMat);
      post.position.set(sx, 1.6, 0);
      post.castShadow = true;
      gateGroup.add(post);
      cylinderColliders.push({ x: sx, z: 9.0, radius: 0.34, minY: 0, maxY: 3.2 });
    }
    const lintelGeo = trackGeo(new THREE.BoxGeometry(4.5, 0.5, 0.55));
    const lintel = new THREE.Mesh(lintelGeo, pillarMat);
    lintel.position.set(0, 3.25, 0);
    lintel.castShadow = true;
    gateGroup.add(lintel);

    startGateStripMat = trackMat(new THREE.MeshStandardMaterial({
      color: SKY_ACCENT_BRIGHT,
      emissive: SKY_ACCENT,
      emissiveIntensity: 1.5,
    }));
    const threshold = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.03, 0.32)), startGateStripMat);
    threshold.position.set(0, 0.015, 0);
    gateGroup.add(threshold);

    const startTex = trackTex(createBannerTexture('START GATE', 'Cross to begin course timer', '#38bdf8'));
    const startSign = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(3.4, 1.05)),
      trackMat(new THREE.MeshBasicMaterial({ map: startTex, side: THREE.DoubleSide }))
    );
    startSign.position.set(0, 4.1, 0);
    gateGroup.add(startSign);

    // 3. Moving Platforms (with visual guide rails and live boxColliders)
    const movingDefs = [
      {
        start: new THREE.Vector3(5.4, 8.4, -13.6),
        end: new THREE.Vector3(5.4, 8.4, -8.4),
        w: 3.0,
        h: 0.45,
        d: 3.0,
        speed: 1.05,
        phase: 0,
      },
      {
        start: new THREE.Vector3(5.4, 8.6, -4.0),
        end: new THREE.Vector3(2.2, 10.2, -4.0),
        w: 3.0,
        h: 0.45,
        d: 3.0,
        speed: 0.95,
        phase: 1.25,
      },
    ];

    const movePlatGeo = trackGeo(new THREE.BoxGeometry(3.0, 0.45, 3.0));
    const moveTrimGeo = trackGeo(new THREE.BoxGeometry(3.08, 0.09, 3.08));
    const railMat = trackMat(new THREE.MeshBasicMaterial({
      color: SKY_ACCENT_BRIGHT,
      transparent: true,
      opacity: 0.35,
    }));

    for (const def of movingDefs) {
      const grp = new THREE.Group();
      grp.position.set(def.start.x, def.start.y - def.h * 0.5, def.start.z);

      const slab = new THREE.Mesh(movePlatGeo, checkpointMat);
      slab.castShadow = true;
      slab.receiveShadow = true;
      grp.add(slab);

      const trim = new THREE.Mesh(moveTrimGeo, skyTrimMat);
      trim.position.y = def.h * 0.5 - 0.08;
      grp.add(trim);

      // Chevron indicator bar on top (+0.015 above top surface)
      const marker = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.42, 0.56, 4)), skyTrimMat);
      marker.rotation.x = -Math.PI / 2;
      marker.rotation.z = Math.PI / 4;
      marker.position.y = def.h * 0.5 + 0.015;
      grp.add(marker);

      worldGroup.add(grp);

      // Guide beam showing travel path below the platform
      const railSpan = def.start.distanceTo(def.end);
      const railGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.05, railSpan, 8));
      railGeo.rotateX(Math.PI / 2);
      const rail = new THREE.Mesh(railGeo, railMat);
      rail.position.copy(def.start).lerp(def.end, 0.5);
      rail.position.y -= def.h + 0.15;
      rail.lookAt(def.end.x, def.end.y - def.h - 0.15, def.end.z);
      worldGroup.add(rail);

      const collider = registerBoxCollider(def.start.x, def.start.y, def.start.z, def.w, def.h, def.d);
      movingPlatforms.push({
        group: grp,
        collider,
        start: def.start.clone(),
        end: def.end.clone(),
        w: def.w,
        h: def.h,
        d: def.d,
        speed: def.speed,
        phase: def.phase,
        topPos: def.start.clone(),
      });
    }

    // 4. Upward Launch Pads
    const padBaseGeo = trackGeo(new THREE.CylinderGeometry(0.95, 1.05, 0.12, 24));
    const padRingGeo = trackGeo(new THREE.TorusGeometry(0.75, 0.07, 10, 28));
    padRingGeo.rotateX(Math.PI / 2);
    const padCoreGeo = trackGeo(new THREE.CylinderGeometry(0.58, 0.58, 0.04, 24));

    for (const def of LAUNCH_PAD_DEFS) {
      const grp = new THREE.Group();
      grp.position.set(def.x, def.y + 0.06, def.z);

      const base = new THREE.Mesh(padBaseGeo, pillarMat);
      base.receiveShadow = true;
      grp.add(base);

      const coreMat = trackMat(new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x06b6d4,
        emissiveIntensity: 1.6,
      }));
      const core = new THREE.Mesh(padCoreGeo, coreMat);
      core.position.y = 0.06;
      grp.add(core);

      const ring = new THREE.Mesh(padRingGeo, skyTrimMat);
      ring.position.y = 0.22;
      grp.add(ring);

      const ring2 = new THREE.Mesh(padRingGeo, skyTrimMat);
      ring2.position.y = 0.55;
      ring2.scale.setScalar(0.78);
      grp.add(ring2);

      worldGroup.add(grp);
      launchPadNodes.push({ ...def, ring, ring2 });
    }

    // 5. Sequential Checkpoints (1..5)
    const cpRingGeo = trackGeo(new THREE.RingGeometry(0.95, 1.18, 28));
    cpRingGeo.rotateX(-Math.PI / 2);
    const cpGemGeo = trackGeo(new THREE.OctahedronGeometry(0.24, 0));

    for (const cp of CHECKPOINT_DEFS) {
      const ringMat = trackMat(new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      }));
      const ring = new THREE.Mesh(cpRingGeo, ringMat);
      ring.position.set(cp.x, cp.y + 0.025, cp.z);
      worldGroup.add(ring);

      const gemMat = trackMat(new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xd97706,
        emissiveIntensity: 1.1,
        roughness: 0.2,
      }));
      const gem = new THREE.Mesh(cpGemGeo, gemMat);
      gem.position.set(cp.x, cp.y + 1.45, cp.z);
      worldGroup.add(gem);

      checkpointNodes.push({ ...cp, ring, ringMat, gem, gemMat, reached: false });
    }

    // 6. Optional Sky Shards (6 collectibles)
    const shardGeo = trackGeo(new THREE.OctahedronGeometry(0.26, 0));
    const shardMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.4,
      roughness: 0.15,
      metalness: 0.4,
    }));
    for (let i = 0; i < SHARD_DEFS.length; i++) {
      const s = SHARD_DEFS[i];
      const mesh = new THREE.Mesh(shardGeo, shardMat);
      mesh.position.set(s.x, s.y, s.z);
      mesh.castShadow = true;
      worldGroup.add(mesh);
      shardNodes.push({ mesh, baseY: s.y, phase: i * 0.9, collected: false });
    }

    // 7. Summit Finish Ring & Beacon at (-5.2, 15.8, 16.4)
    const sx = -5.2;
    const sy = 15.8;
    const sz = 16.4;

    summitBeaconMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.8,
      roughness: 0.25,
    }));
    const summitPad = new THREE.Mesh(trackGeo(new THREE.RingGeometry(1.5, 1.85, 32)), summitBeaconMat);
    summitPad.rotation.x = -Math.PI / 2;
    summitPad.position.set(sx, sy + 0.025, sz);
    worldGroup.add(summitPad);

    summitRingMesh = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.65, 0.12, 14, 36)), summitBeaconMat);
    summitRingMesh.position.set(sx, sy + 2.05, sz);
    worldGroup.add(summitRingMesh);

    summitCrystal = new THREE.Mesh(
      trackGeo(new THREE.OctahedronGeometry(0.42, 0)),
      trackMat(new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfacc15,
        emissiveIntensity: 1.6,
        roughness: 0.2,
      }))
    );
    summitCrystal.position.set(sx, sy + 2.05, sz);
    worldGroup.add(summitCrystal);

    const beamMat = trackMat(new THREE.MeshBasicMaterial({
      color: SKY_ACCENT,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }));
    const beam = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.35, 1.35, 18, 20, 1, true)), beamMat);
    beam.position.set(sx, sy + 9.0, sz);
    worldGroup.add(beam);

    const summitTex = trackTex(createBannerTexture('SUMMIT GOAL', 'Touch all 5 Checkpoints first', '#facc15'));
    const summitSign = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(3.6, 1.1)),
      trackMat(new THREE.MeshBasicMaterial({ map: summitTex, side: THREE.DoubleSide }))
    );
    summitSign.position.set(sx, sy + 4.35, sz);
    summitSign.rotation.y = Math.PI;
    worldGroup.add(summitSign);

    // 8. Visual Abyss / Cloud Mist Plane & Drifting Sky Clouds
    const abyssMat = trackMat(new THREE.MeshBasicMaterial({
      color: 0x0f2942,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }));
    const abyssPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(180, 180)), abyssMat);
    abyssPlane.rotation.x = -Math.PI / 2;
    abyssPlane.position.set(0, FALL_PLANE_Y - 0.5, 0);
    worldGroup.add(abyssPlane);

    const cloudGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
    const cloudMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.18,
      transparent: true,
      opacity: 0.35,
      roughness: 1.0,
      depthWrite: false,
    }));
    const cloudCoords = [
      [-16, 2.5, 4, 5.5, 0.9, 3.2],
      [15, 5.5, -8, 6.4, 1.0, 3.8],
      [-14, 9.0, -14, 5.0, 0.85, 3.0],
      [12, 12.5, 6, 5.8, 0.95, 3.5],
      [-18, 14.5, 14, 6.0, 1.0, 4.0],
    ];
    for (let i = 0; i < cloudCoords.length; i++) {
      const [cx, cy, cz, sx2, sy2, sz2] = cloudCoords[i];
      const cloud = new THREE.Mesh(cloudGeo, cloudMat);
      cloud.position.set(cx, cy, cz);
      cloud.scale.set(sx2, sy2, sz2);
      worldGroup.add(cloud);
      cloudMeshes.push({ mesh: cloud, baseX: cx, baseY: cy, phase: i * 1.4 });
    }
  }

  function loadKitDecorations(epoch) {
    const placeModel = (base, file, pos, { scale = 1.0, rotY = 0, collider = true } = {}) =>
      loadGLTF(base, file)
        .then((gltf) => {
          if (!mounted || epoch !== mountEpoch || !worldGroup) return;
          const m = gltf.scene;
          m.scale.setScalar(scale);
          m.rotation.y = rotY;
          m.traverse((c) => {
            if (c.isMesh) {
              c.castShadow = true;
              c.receiveShadow = true;
            }
          });
          m.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(m);
          m.position.set(pos.x, pos.y - (isFinite(box.min.y) ? box.min.y : 0), pos.z);
          worldGroup.add(m);
          loadedGltfRoots.push(m);
          if (collider) registerPropBoxFromObject(m, 0.02);
        })
        .catch(() => {});

    // Decorative & structural ruins with full colliders (Rule 1 & Rule 3)
    placeModel(ASSET_KITS.NATURE_RUINS, 'statue_obelisk.glb', new THREE.Vector3(-3.1, 0, 15.8), { scale: 2.2 });
    placeModel(ASSET_KITS.NATURE_RUINS, 'statue_obelisk.glb', new THREE.Vector3(3.1, 0, 15.8), { scale: 2.2 });
    placeModel(ASSET_KITS.NATURE_RUINS, 'sign.glb', new THREE.Vector3(2.8, 0, 10.6), { scale: 2.4, rotY: -0.4 });
    placeModel(ASSET_KITS.NATURE_RUINS, 'statue_column_damaged.glb', new THREE.Vector3(-4.0, 1.8, -0.7), { scale: 2.2 });
    placeModel(ASSET_KITS.NATURE_RUINS, 'statue_column.glb', new THREE.Vector3(2.3, 2.6, -4.8), { scale: 2.0 });
    placeModel(ASSET_KITS.NATURE_RUINS, 'statue_column_damaged.glb', new THREE.Vector3(-3.8, 4.2, -11.6), { scale: 2.1 });
    placeModel(ASSET_KITS.NATURE_RUINS, 'tree_pine_tall_a.glb', new THREE.Vector3(6.9, 8.2, -19.2), { scale: 2.6 });
    placeModel(ASSET_KITS.NATURE_RUINS, 'statue_ring.glb', new THREE.Vector3(-3.5, 10.6, -5.4), { scale: 2.2, rotY: Math.PI * 0.25 });
    placeModel(ASSET_KITS.NATURE_RUINS, 'statue_obelisk.glb', new THREE.Vector3(-7.6, 15.8, 18.4), { scale: 2.5 });
    placeModel(ASSET_KITS.NATURE_RUINS, 'statue_obelisk.glb', new THREE.Vector3(-2.8, 15.8, 18.4), { scale: 2.5 });
  }

  function updateHud(force = false) {
    if (!uiRef) return;
    const timeStr = courseStarted ? `${courseElapsed.toFixed(1)}s` : 'READY';
    const cpStr = `${activeCheckpoint} / ${CHECKPOINT_DEFS.length}`;
    const sig = `${timeStr}|${cpStr}|${falls}|${shardsCollected}|${finished}`;
    if (!force && sig === lastHudSignature) return;
    lastHudSignature = sig;

    let objective = 'Cross the START GATE to start timer (Practice Jump & Dash!)';
    if (finished) {
      objective = `Summit Reached in ${courseElapsed.toFixed(2)}s!`;
    } else if (courseStarted) {
      const nextTarget = activeCheckpoint < CHECKPOINT_DEFS.length
        ? `Checkpoint ${activeCheckpoint + 1}`
        : 'Summit Finish Ring';
      objective = `Reach ${nextTarget} • Falls: ${falls} • Shards: ${shardsCollected}/${SHARD_DEFS.length}`;
    }

    uiRef.setStats({
      carriedLabel: 'Timer:',
      carried: timeStr,
      coresLabel: 'Checkpoints:',
      cores: cpStr,
      objective,
      victory: finished,
    });
  }

  function updateMovingPlatforms(dt, elapsed, raveObj) {
    const grounded = isPlayerGrounded();
    for (const mp of movingPlatforms) {
      const prevMinX = mp.collider.minX;
      const prevMaxX = mp.collider.maxX;
      const prevMinZ = mp.collider.minZ;
      const prevMaxZ = mp.collider.maxZ;
      const prevTopY = mp.collider.maxY;
      const prevX = mp.topPos.x;
      const prevY = mp.topPos.y;
      const prevZ = mp.topPos.z;

      // Smooth cosine ease so platform pauses briefly at endpoints
      const alpha = 0.5 - 0.5 * Math.cos(elapsed * mp.speed + mp.phase);
      mp.topPos.lerpVectors(mp.start, mp.end, alpha);

      const dx = mp.topPos.x - prevX;
      const dy = mp.topPos.y - prevY;
      const dz = mp.topPos.z - prevZ;

      mp.group.position.set(mp.topPos.x, mp.topPos.y - mp.h * 0.5, mp.topPos.z);
      mp.collider.minX = mp.topPos.x - mp.w * 0.5;
      mp.collider.maxX = mp.topPos.x + mp.w * 0.5;
      mp.collider.minY = mp.topPos.y - mp.h;
      mp.collider.maxY = mp.topPos.y;
      mp.collider.minZ = mp.topPos.z - mp.d * 0.5;
      mp.collider.maxZ = mp.topPos.z + mp.d * 0.5;

      // Carry grounded Rave smoothly with platform displacement
      if (
        raveObj &&
        grounded &&
        raveObj.position.x >= prevMinX - 0.24 &&
        raveObj.position.x <= prevMaxX + 0.24 &&
        raveObj.position.z >= prevMinZ - 0.24 &&
        raveObj.position.z <= prevMaxZ + 0.24 &&
        Math.abs(raveObj.position.y - prevTopY) <= 0.14
      ) {
        raveObj.position.x += dx;
        raveObj.position.y += dy;
        raveObj.position.z += dz;
      }
    }
  }

  function respawnAtCheckpoint(raveObj) {
    falls += 1;
    resetPlayer(latestRespawnPos, latestRespawnYaw);
    if (raveObj) {
      const fwdX = Math.sin(latestRespawnYaw);
      const fwdZ = Math.cos(latestRespawnYaw);
      controls.target.set(latestRespawnPos.x, latestRespawnPos.y + 0.8, latestRespawnPos.z);
      camera.position.set(
        latestRespawnPos.x - fwdX * 4.4,
        latestRespawnPos.y + 3.0,
        latestRespawnPos.z - fwdZ * 4.4
      );
    }
    playChime('fall');
    spawnBurst(latestRespawnPos.clone().add(new THREE.Vector3(0, 0.7, 0)), SKY_ACCENT, 18, 3.6);
    const label = activeCheckpoint === 0 ? 'Start Deck' : `Checkpoint ${activeCheckpoint}`;
    uiRef?.showToast?.(`Fell! Respawned at ${label}`, 2.2);
    updateHud(true);
  }

  return {
    id: 'skybound',
    name: 'Skybound',
    subtitle: 'Vertical Parkour',
    baseFloorY: -999,
    spawnPosition: startSpawn.clone(),
    spawnYaw: Math.PI,
    resetButtonLabel: 'Retry Course',

    mount(ui) {
      uiRef = ui;
      mounted = true;
      disposed = false;
      const epoch = ++mountEpoch;

      setAtmosphere({
        background: 0x163252,
        fogColor: 0x163252,
        fogNear: 45,
        fogFar: 145,
        lightPos: [16, 32, 16],
        lightTarget: [-1, 6, -2],
        shadowExtent: 28,
        shadowFar: 85,
        hemiSky: 0xe0f2fe,
        hemiGround: 0x1e293b,
        hemiIntensity: 1.3,
      });
      controls.maxPolarAngle = Math.PI * 0.62;

      worldGroup = new THREE.Group();
      scene.add(worldGroup);

      buildCourseGeometry();
      loadKitDecorations(epoch);
      updateHud(true);
    },

    start() {
      courseStarted = false;
      courseElapsed = 0;
      activeCheckpoint = 0;
      falls = 0;
      shardsCollected = 0;
      finished = false;
      launchCooldown = 0;
      earlyWarningCooldown = 0;
      latestRespawnPos = startSpawn.clone();
      latestRespawnYaw = Math.PI;
      lastHudSignature = '';

      for (const cp of checkpointNodes) {
        cp.reached = false;
        cp.ringMat.color.setHex(0xf59e0b);
        cp.gemMat.color.setHex(0xfbbf24);
        cp.gemMat.emissive.setHex(0xd97706);
      }
      for (const sh of shardNodes) {
        sh.collected = false;
        sh.mesh.visible = true;
      }
      if (startGateStripMat) startGateStripMat.color.setHex(SKY_ACCENT_BRIGHT);
      if (summitBeaconMat) {
        summitBeaconMat.color.setHex(0x94a3b8);
        summitBeaconMat.emissive.setHex(SKY_ACCENT);
      }

      updateHud(true);
      uiRef?.showToast?.('Cross the START GATE to begin the timed climb!', 3.2);
    },

    reset(ui) {
      uiRef = ui || uiRef;
      this.start();
    },

    update(dt, elapsed, raveObj, ui, onVictory) {
      if (!mounted || disposed) return;
      uiRef = ui || uiRef;

      if (launchCooldown > 0) launchCooldown = Math.max(0, launchCooldown - dt);
      if (earlyWarningCooldown > 0) earlyWarningCooldown = Math.max(0, earlyWarningCooldown - dt);

      if (courseStarted && !finished) {
        courseElapsed += dt;
      }

      // 1. Update moving platforms & player carry
      updateMovingPlatforms(dt, elapsed, raveObj);

      // 2. Animate world props
      for (const pad of launchPadNodes) {
        pad.ring.position.y = 0.22 + ((elapsed * 1.6) % 0.45);
        pad.ring2.position.y = 0.22 + (((elapsed * 1.6) + 0.22) % 0.45);
      }
      for (const cp of checkpointNodes) {
        cp.gem.rotation.y += dt * (cp.reached ? 2.6 : 1.2);
        cp.gem.position.y = cp.y + 1.45 + Math.sin(elapsed * 2.4 + cp.index) * 0.1;
      }
      for (const sh of shardNodes) {
        if (!sh.collected) {
          sh.mesh.rotation.y += dt * 2.2;
          sh.mesh.position.y = sh.baseY + Math.sin(elapsed * 2.8 + sh.phase) * 0.12;
        }
      }
      for (const cl of cloudMeshes) {
        cl.mesh.position.x = cl.baseX + Math.sin(elapsed * 0.18 + cl.phase) * 1.6;
        cl.mesh.position.y = cl.baseY + Math.cos(elapsed * 0.25 + cl.phase) * 0.25;
      }
      if (summitRingMesh && summitCrystal) {
        summitRingMesh.rotation.y += dt * 1.1;
        summitCrystal.rotation.y -= dt * 2.0;
        summitCrystal.position.y = 17.85 + Math.sin(elapsed * 2.5) * 0.14;
      }

      if (!raveObj || finished) {
        updateHud();
        return;
      }

      const px = raveObj.position.x;
      const py = raveObj.position.y;
      const pz = raveObj.position.z;

      // 3. Start Gate trigger
      if (!courseStarted && pz <= 9.0 && Math.abs(px) <= 2.3 && py >= -0.3 && py <= 3.2) {
        courseStarted = true;
        courseElapsed = 0;
        playChime('checkpoint');
        spawnBurst(new THREE.Vector3(px, py + 0.8, 9.0), SKY_ACCENT_BRIGHT, 22, 4.0);
        if (startGateStripMat) startGateStripMat.color.setHex(0x22d3ee);
        uiRef?.showToast?.('GO! Ascend to Checkpoint 1!', 2.2);
      }

      // 4. Sequential Checkpoints
      for (const cp of checkpointNodes) {
        const dist = Math.hypot(px - cp.x, pz - cp.z);
        if (dist <= cp.triggerRadius && Math.abs(py - cp.y) <= 1.8) {
          if (!cp.reached && cp.index === activeCheckpoint + 1) {
            cp.reached = true;
            activeCheckpoint = cp.index;
            latestRespawnPos.set(cp.x, cp.y, cp.z);
            latestRespawnYaw = cp.yaw;
            if (!courseStarted) courseStarted = true;
            cp.ringMat.color.setHex(0x22d3ee);
            cp.gemMat.color.setHex(0x38bdf8);
            cp.gemMat.emissive.setHex(0x0284c7);
            playChime('checkpoint');
            spawnShockwave(new THREE.Vector3(cp.x, cp.y + 0.05, cp.z), SKY_ACCENT, 2.2);
            spawnBurst(new THREE.Vector3(cp.x, cp.y + 1.0, cp.z), SKY_ACCENT_BRIGHT, 20, 4.0);
            const nextMsg = cp.index < CHECKPOINT_DEFS.length
              ? `Checkpoint ${cp.index}/${CHECKPOINT_DEFS.length} activated!`
              : 'Final Checkpoint! Launch to the Summit!';
            uiRef?.showToast?.(nextMsg, 2.4);
          } else if (!cp.reached && cp.index > activeCheckpoint + 1 && earlyWarningCooldown <= 0) {
            earlyWarningCooldown = 2.5;
            uiRef?.showToast?.(`Activate Checkpoint ${activeCheckpoint + 1} first!`, 2.2);
          }
        }
      }

      // 5. Upward Launch Pads
      if (launchCooldown <= 0) {
        for (const pad of launchPadNodes) {
          const dist = Math.hypot(px - pad.x, pz - pad.z);
          if (dist <= pad.radius && Math.abs(py - pad.y) <= 0.85) {
            launchCooldown = 0.45;
            launchPlayer(pad.vy, { resetDoubleJump: true, sound: 'launch' });
            spawnShockwave(new THREE.Vector3(pad.x, pad.y + 0.14, pad.z), SKY_ACCENT_BRIGHT, 2.6);
            spawnBurst(new THREE.Vector3(pad.x, pad.y + 0.4, pad.z), 0x67e8f9, 24, 4.8);
            break;
          }
        }
      }

      // 6. Optional Sky Shards
      for (const sh of shardNodes) {
        if (sh.collected) continue;
        const dx = px - sh.mesh.position.x;
        const dy = (py + 0.65) - sh.mesh.position.y;
        const dz = pz - sh.mesh.position.z;
        if (dx * dx + dy * dy + dz * dz <= 1.05 * 1.05) {
          sh.collected = true;
          sh.mesh.visible = false;
          shardsCollected += 1;
          playChime('pickup');
          spawnBurst(sh.mesh.position, 0x67e8f9, 16, 3.6);
        }
      }

      // 7. Summit Finish Ring
      const summitDist = Math.hypot(px - (-5.2), pz - 16.4);
      if (summitDist <= 2.15 && Math.abs(py - 15.8) <= 2.4) {
        if (activeCheckpoint >= CHECKPOINT_DEFS.length) {
          finished = true;
          if (summitBeaconMat) {
            summitBeaconMat.color.setHex(0xfacc15);
            summitBeaconMat.emissive.setHex(0xf59e0b);
          }
          spawnShockwave(new THREE.Vector3(-5.2, 15.85, 16.4), 0xfacc15, 3.8);
          spawnBurst(new THREE.Vector3(-5.2, 17.2, 16.4), 0xfacc15, 36, 5.4);
          onVictory?.();
          updateHud(true);
          context?.finish({
            outcome: 'win',
            elapsedSeconds: Number(courseElapsed.toFixed(2)),
            summary: `Checkpoints: ${activeCheckpoint}/${CHECKPOINT_DEFS.length} • Falls: ${falls} • Shards: ${shardsCollected}/${SHARD_DEFS.length}`,
          });
          return;
        } else if (earlyWarningCooldown <= 0) {
          earlyWarningCooldown = 2.5;
          uiRef?.showToast?.(`Touch all ${CHECKPOINT_DEFS.length} Checkpoints first (${activeCheckpoint}/${CHECKPOINT_DEFS.length})!`, 2.5);
        }
      }

      // 8. Fall-out reset plane
      if (py < FALL_PLANE_Y) {
        respawnAtCheckpoint(raveObj);
        return;
      }

      updateHud();
    },

    unmount() {
      this.dispose();
    },

    dispose() {
      if (disposed) return;
      disposed = true;
      mounted = false;
      mountEpoch += 1;

      movingPlatforms.length = 0;
      checkpointNodes.length = 0;
      launchPadNodes.length = 0;
      shardNodes.length = 0;
      cloudMeshes.length = 0;

      for (const root of loadedGltfRoots) disposeObjectTree(root);
      loadedGltfRoots.length = 0;

      for (const geo of disposableGeos) geo.dispose();
      disposableGeos.length = 0;
      for (const mat of disposableMats) mat.dispose();
      disposableMats.length = 0;
      for (const tex of disposableTexs) tex.dispose();
      disposableTexs.length = 0;

      if (worldGroup) {
        scene.remove(worldGroup);
        worldGroup = null;
      }

      controls.maxPolarAngle = Math.PI * 0.48;
      resetAtmosphere();
      uiRef?.setStats({ carriedLabel: 'Carried:', coresLabel: 'Deposited:' });
    },
  };
}
