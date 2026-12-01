import * as THREE from 'three';
import { registerBoxCollider, registerPropBoxFromObject } from './colliders.js';
import { disposeObjectTree, trackMat, trackGeo, trackTex, loadGLTF } from '../resources.js';
import {
  SKY_ACCENT,
  STATIC_PLATFORMS,
  SKY_ACCENT_BRIGHT,
  LAUNCH_PAD_DEFS,
  CHECKPOINT_DEFS,
  SHARD_DEFS,
  FALL_PLANE_Y,
} from './config.js';
import { cylinderColliders } from '../../worlds/worldState.js';
import { ASSET_KITS } from '../../worlds/assetPaths.js';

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

export function buildCourseGeometry(world) {
  // Shared materials (Rule 3)
  const deckMat = trackMat(world, new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.3 }));
  const stoneMat = trackMat(world, new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8, metalness: 0.12 }));
  const bridgeMat = trackMat(world, new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.72, metalness: 0.25 }));
  const checkpointMat = trackMat(world, new THREE.MeshStandardMaterial({ color: 0x26354d, roughness: 0.5, metalness: 0.4 }));
  const shortcutMat = trackMat(world, new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.35 }));
  const summitMat = trackMat(world, new THREE.MeshStandardMaterial({ color: 0x172554, roughness: 0.45, metalness: 0.45 }));

  const skyTrimMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: SKY_ACCENT,
    emissive: 0x0284c7,
    emissiveIntensity: 0.95,
    roughness: 0.3,
  }));
  const goldTrimMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xeab308,
    emissiveIntensity: 0.9,
    roughness: 0.3,
  }));
  const pillarMat = trackMat(world, new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.5 }));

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
    const geo = trackGeo(world, new THREE.BoxGeometry(p.w, p.h, p.d));
    const mesh = new THREE.Mesh(geo, styleMatMap[p.style] || stoneMat);
    mesh.position.set(p.x, p.topY - p.h * 0.5, p.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    world.group.add(mesh);

    const collider = registerBoxCollider(p.x, p.topY, p.z, p.w, p.h, p.d);
    if (p.style === 'stone') collider.surface = 'stone';

    // Sleek glowing perimeter band slightly proud of platform sides (no Z-fighting)
    const bandGeo = trackGeo(world, new THREE.BoxGeometry(p.w + 0.04, 0.08, p.d + 0.04));
    const bandMat = p.style === 'shortcut' || p.style === 'summit' ? goldTrimMat : skyTrimMat;
    const band = new THREE.Mesh(bandGeo, bandMat);
    band.position.set(p.x, p.topY - 0.08, p.z);
    world.group.add(band);
  }

  // 2. Start Gate at (0, 0, 9.0)
  const gateGroup = new THREE.Group();
  gateGroup.position.set(0, 0, 9.0);
  world.group.add(gateGroup);

  const postGeo = trackGeo(world, new THREE.BoxGeometry(0.45, 3.2, 0.45));
  for (const sx of [-1.95, 1.95]) {
    const post = new THREE.Mesh(postGeo, pillarMat);
    post.position.set(sx, 1.6, 0);
    post.castShadow = true;
    gateGroup.add(post);
    cylinderColliders.push({ x: sx, z: 9.0, radius: 0.34, minY: 0, maxY: 3.2 });
  }
  const lintelGeo = trackGeo(world, new THREE.BoxGeometry(4.5, 0.5, 0.55));
  const lintel = new THREE.Mesh(lintelGeo, pillarMat);
  lintel.position.set(0, 3.25, 0);
  lintel.castShadow = true;
  gateGroup.add(lintel);

  world.startGateStripMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: SKY_ACCENT_BRIGHT,
    emissive: SKY_ACCENT,
    emissiveIntensity: 1.5,
  }));
  const threshold = new THREE.Mesh(trackGeo(world, new THREE.BoxGeometry(3.4, 0.03, 0.32)), world.startGateStripMat);
  threshold.position.set(0, 0.015, 0);
  gateGroup.add(threshold);

  const startTex = trackTex(world, createBannerTexture('START GATE', 'Cross to begin course timer', '#38bdf8'));
  const startSign = new THREE.Mesh(
    trackGeo(world, new THREE.PlaneGeometry(3.4, 1.05)),
    trackMat(world, new THREE.MeshBasicMaterial({ map: startTex, side: THREE.DoubleSide }))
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

  const movePlatGeo = trackGeo(world, new THREE.BoxGeometry(3.0, 0.45, 3.0));
  const moveTrimGeo = trackGeo(world, new THREE.BoxGeometry(3.08, 0.09, 3.08));
  const railMat = trackMat(world, new THREE.MeshBasicMaterial({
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
    const marker = new THREE.Mesh(trackGeo(world, new THREE.RingGeometry(0.42, 0.56, 4)), skyTrimMat);
    marker.rotation.x = -Math.PI / 2;
    marker.rotation.z = Math.PI / 4;
    marker.position.y = def.h * 0.5 + 0.015;
    grp.add(marker);

    world.group.add(grp);

    // Guide beam showing travel path below the platform
    const railSpan = def.start.distanceTo(def.end);
    const railGeo = trackGeo(world, new THREE.CylinderGeometry(0.05, 0.05, railSpan, 8));
    railGeo.rotateX(Math.PI / 2);
    const rail = new THREE.Mesh(railGeo, railMat);
    rail.position.copy(def.start).lerp(def.end, 0.5);
    rail.position.y -= def.h + 0.15;
    rail.lookAt(def.end.x, def.end.y - def.h - 0.15, def.end.z);
    world.group.add(rail);

    const collider = registerBoxCollider(def.start.x, def.start.y, def.start.z, def.w, def.h, def.d);
    world.movingPlatforms.push({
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
  const padBaseGeo = trackGeo(world, new THREE.CylinderGeometry(0.95, 1.05, 0.12, 24));
  const padRingGeo = trackGeo(world, new THREE.TorusGeometry(0.75, 0.07, 10, 28));
  padRingGeo.rotateX(Math.PI / 2);
  const padCoreGeo = trackGeo(world, new THREE.CylinderGeometry(0.58, 0.58, 0.04, 24));

  for (const def of LAUNCH_PAD_DEFS) {
    const grp = new THREE.Group();
    grp.position.set(def.x, def.y + 0.06, def.z);

    const base = new THREE.Mesh(padBaseGeo, pillarMat);
    base.receiveShadow = true;
    grp.add(base);

    const coreMat = trackMat(world, new THREE.MeshStandardMaterial({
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

    world.group.add(grp);
    world.launchPadNodes.push({ ...def, ring, ring2 });
  }

  // 5. Sequential Checkpoints (1..5)
  const cpRingGeo = trackGeo(world, new THREE.RingGeometry(0.95, 1.18, 28));
  cpRingGeo.rotateX(-Math.PI / 2);
  const cpGemGeo = trackGeo(world, new THREE.OctahedronGeometry(0.24, 0));

  for (const cp of CHECKPOINT_DEFS) {
    const ringMat = trackMat(world, new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    }));
    const ring = new THREE.Mesh(cpRingGeo, ringMat);
    ring.position.set(cp.x, cp.y + 0.025, cp.z);
    world.group.add(ring);

    const gemMat = trackMat(world, new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 1.1,
      roughness: 0.2,
    }));
    const gem = new THREE.Mesh(cpGemGeo, gemMat);
    gem.position.set(cp.x, cp.y + 1.45, cp.z);
    world.group.add(gem);

    world.checkpointNodes.push({ ...cp, ring, ringMat, gem, gemMat, reached: false });
  }

  // 6. Optional Sky Shards (6 collectibles)
  const shardGeo = trackGeo(world, new THREE.OctahedronGeometry(0.26, 0));
  const shardMat = trackMat(world, new THREE.MeshStandardMaterial({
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
    world.group.add(mesh);
    world.shardNodes.push({ mesh, baseY: s.y, phase: i * 0.9, collected: false });
  }

  // 7. Summit Finish Ring & Beacon at (-5.2, 15.8, 16.4)
  const sx = -5.2;
  const sy = 15.8;
  const sz = 16.4;

  world.summitBeaconMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.8,
    roughness: 0.25,
  }));
  const summitPad = new THREE.Mesh(trackGeo(world, new THREE.RingGeometry(1.5, 1.85, 32)), world.summitBeaconMat);
  summitPad.rotation.x = -Math.PI / 2;
  summitPad.position.set(sx, sy + 0.025, sz);
  world.group.add(summitPad);

  world.summitRingMesh = new THREE.Mesh(trackGeo(world, new THREE.TorusGeometry(1.65, 0.12, 14, 36)), world.summitBeaconMat);
  world.summitRingMesh.position.set(sx, sy + 2.05, sz);
  world.group.add(world.summitRingMesh);

  world.summitCrystal = new THREE.Mesh(
    trackGeo(world, new THREE.OctahedronGeometry(0.42, 0)),
    trackMat(world, new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 1.6,
      roughness: 0.2,
    }))
  );
  world.summitCrystal.position.set(sx, sy + 2.05, sz);
  world.group.add(world.summitCrystal);

  const beamMat = trackMat(world, new THREE.MeshBasicMaterial({
    color: SKY_ACCENT,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  const beam = new THREE.Mesh(trackGeo(world, new THREE.CylinderGeometry(0.35, 1.35, 18, 20, 1, true)), beamMat);
  beam.position.set(sx, sy + 9.0, sz);
  world.group.add(beam);

  const summitTex = trackTex(world, createBannerTexture('SUMMIT GOAL', 'Touch all 5 Checkpoints first', '#facc15'));
  const summitSign = new THREE.Mesh(
    trackGeo(world, new THREE.PlaneGeometry(3.6, 1.1)),
    trackMat(world, new THREE.MeshBasicMaterial({ map: summitTex, side: THREE.DoubleSide }))
  );
  summitSign.position.set(sx, sy + 4.35, sz);
  summitSign.rotation.y = Math.PI;
  world.group.add(summitSign);

  // 8. Visual Abyss / Cloud Mist Plane & Drifting Sky Clouds
  const abyssMat = trackMat(world, new THREE.MeshBasicMaterial({
    color: 0x0f2942,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  }));
  const abyssPlane = new THREE.Mesh(trackGeo(world, new THREE.PlaneGeometry(180, 180)), abyssMat);
  abyssPlane.rotation.x = -Math.PI / 2;
  abyssPlane.position.set(0, FALL_PLANE_Y - 0.5, 0);
  world.group.add(abyssPlane);

  const cloudGeo = trackGeo(world, new THREE.BoxGeometry(1, 1, 1));
  const cloudMat = trackMat(world, new THREE.MeshStandardMaterial({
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
    world.group.add(cloud);
    world.cloudMeshes.push({ mesh: cloud, baseX: cx, baseY: cy, phase: i * 1.4 });
  }
}

export function loadKitDecorations(world, epoch) {
  const placeModel = (base, file, pos, { scale = 1.0, rotY = 0, collider = true } = {}) =>
    loadGLTF(base, file)
      .then((gltf) => {
        if (!world.mounted || epoch !== world.mountEpoch || !world.group) {
          disposeObjectTree(gltf.scene);
          return;
        }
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
        world.group.add(m);
        world.loadedGltfRoots.push(m);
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
