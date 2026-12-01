import * as THREE from 'three';
import { registerBox } from './colliders.js';
import { disposeObjectTree, trackMat, trackGeo, trackTex, loadGLTF } from '../resources.js';
import { DISPENSER_SLOTS } from './config.js';
import { interactables } from '../../worlds/worldState.js';
import { replenishBayAmmo } from './projectiles.js';
import { playChime } from '../../audio.js';
import { ASSET_KITS } from '../../worlds/assetPaths.js';

function createRangeSignTexture(title, subtitle, accentHex = '#f97316') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#18141c';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
  ctx.fillStyle = accentHex;
  ctx.font = 'bold 42px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, canvas.width / 2, 72);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(subtitle, canvas.width / 2, 122);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildYardEnvironment(world, epoch) {
  const floorMat = trackMat(world, new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.85, metalness: 0.15 }));
  const floor = new THREE.Mesh(trackGeo(world, new THREE.BoxGeometry(28, 0.6, 36)), floorMat);
  floor.position.set(0, -0.3, -2);
  floor.receiveShadow = true;
  world.group.add(floor);

  // Launch zone pad & orange firing line
  const bayMat = trackMat(world, new THREE.MeshStandardMaterial({ color: 0x293242, roughness: 0.7, metalness: 0.25 }));
  const bayPad = new THREE.Mesh(trackGeo(world, new THREE.BoxGeometry(15.2, 0.04, 7.6)), bayMat);
  bayPad.position.set(0, 0.01, 8.2);
  bayPad.receiveShadow = true;
  world.group.add(bayPad);

  const orangeGlowMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 1.15,
    roughness: 0.3,
  }));

  const launchLine = new THREE.Mesh(trackGeo(world, new THREE.BoxGeometry(10.0, 0.03, 0.26)), orangeGlowMat);
  launchLine.position.set(0, 0.02, 5.2);
  world.group.add(launchLine);

  // Low safety curb separating launch zone and downrange (projectiles fly right over it)
  const curbMat = trackMat(world, new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6, metalness: 0.45 }));
  const curb = new THREE.Mesh(trackGeo(world, new THREE.BoxGeometry(15.6, 0.36, 0.4)), curbMat);
  curb.position.set(0, 0.18, 4.0);
  curb.castShadow = true;
  curb.receiveShadow = true;
  world.group.add(curb);
  registerBox(-7.8, 7.8, 0, 0.36, 3.8, 4.2);

  // Range distance stripe decals (offset +0.015 above floor)
  const stripeMat = trackMat(world, new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.35 }));
  const stripeGeo = trackGeo(world, new THREE.BoxGeometry(14.0, 0.02, 0.14));
  for (const zMark of [0, -4, -8, -12]) {
    const st = new THREE.Mesh(stripeGeo, stripeMat);
    st.position.set(0, 0.015, zMark);
    world.group.add(st);
  }

  // Dispenser pads
  const padGeo = trackGeo(world, new THREE.CylinderGeometry(0.65, 0.72, 0.06, 20));
  const ringGeo = trackGeo(world, new THREE.RingGeometry(0.52, 0.64, 24));
  ringGeo.rotateX(-Math.PI / 2);

  for (const slot of DISPENSER_SLOTS) {
    const pad = new THREE.Mesh(padGeo, curbMat);
    pad.position.set(slot.x, 0.03, slot.z);
    pad.receiveShadow = true;
    world.group.add(pad);

    const ringMat = trackMat(world, new THREE.MeshBasicMaterial({ color: slot.color, side: THREE.DoubleSide }));
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(slot.x, 0.065, slot.z);
    world.group.add(ring);
  }

  // Perimeter side walls & backstop
  const wallMat = trackMat(world, new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7, metalness: 0.35 }));
  const backWall = new THREE.Mesh(trackGeo(world, new THREE.BoxGeometry(28, 4.2, 0.8)), wallMat);
  backWall.position.set(0, 2.1, -18.0);
  backWall.receiveShadow = true;
  world.group.add(backWall);
  registerBox(-14.0, 14.0, 0, 4.2, -18.4, -17.6);

  for (const sx of [-13.6, 13.6]) {
    const sideWall = new THREE.Mesh(trackGeo(world, new THREE.BoxGeometry(0.8, 2.6, 34)), wallMat);
    sideWall.position.set(sx, 1.3, -2);
    sideWall.receiveShadow = true;
    world.group.add(sideWall);
    registerBox(sx - 0.4, sx + 0.4, 0, 2.6, -19.0, 15.0);
  }

  // Overhead yard banner
  const bannerTex = trackTex(world, createRangeSignTexture('CATAPULT RANGE', 'Hit targets in 3 layouts • 5 shots each', '#f97316'));
  const banner = new THREE.Mesh(
    trackGeo(world, new THREE.PlaneGeometry(6.4, 2.0)),
    trackMat(world, new THREE.MeshBasicMaterial({ map: bannerTex, side: THREE.DoubleSide }))
  );
  banner.position.set(0, 5.4, -17.4);
  world.group.add(banner);

  // Ammo Dispenser Console at (-4.6, 0, 8.4)
  const consoleMesh = new THREE.Mesh(trackGeo(world, new THREE.BoxGeometry(0.9, 1.1, 0.7)), curbMat);
  consoleMesh.position.set(-4.6, 0.55, 8.4);
  consoleMesh.castShadow = true;
  world.group.add(consoleMesh);
  registerBox(-5.05, -4.15, 0, 1.1, 8.05, 8.75);

  const consoleCap = new THREE.Mesh(trackGeo(world, new THREE.BoxGeometry(0.75, 0.12, 0.55)), orangeGlowMat);
  consoleCap.position.set(-4.6, 1.12, 8.4);
  world.group.add(consoleCap);

  interactables.push({
    id: 'catapult-dispenser',
    position: new THREE.Vector3(-4.6, 0.7, 8.4),
    radius: 2.3,
    getLabel: () => (world.shotsRemaining > 0 ? `[T] Replenish Bay Ammo (${world.shotsRemaining} shots left)` : 'No shots remaining'),
    onInteract: () => {
      if (world.finished || world.stageClearTimer > 0) return;
      if (world.shotsRemaining <= 0) {
        world.uiRef?.showToast?.('No shots left in this layout!', 2.0);
        return;
      }
      replenishBayAmmo(world, true);
      playChime('pickupObj');
      world.uiRef?.showToast?.('Launch bay ammo replenished!', 1.8);
    },
  });

  // Curated Industrial Kit Props (Rule 3) with tight colliders (Rule 1)
  const placeKit = (base, file, pos, { scale = 1.0, rotY = 0, collider = true } = {}) =>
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
        const b = new THREE.Box3().setFromObject(m);
        m.position.set(pos.x, pos.y - (isFinite(b.min.y) ? b.min.y : 0), pos.z);
        world.group.add(m);
        world.loadedGltfRoots.push(m);
        if (collider) {
          m.updateMatrixWorld(true);
          const wb = new THREE.Box3().setFromObject(m);
          if (isFinite(wb.min.x)) {
            registerBox(wb.min.x, wb.max.x, wb.min.y, wb.max.y, wb.min.z, wb.max.z);
          }
        }
      })
      .catch(() => {});

  placeKit(ASSET_KITS.INDUSTRIAL, 'crane.glb', new THREE.Vector3(-10.5, 0, -12.5), { scale: 1.4, rotY: 0.45 });
  placeKit(ASSET_KITS.INDUSTRIAL, 'traffic_barrier_2m.glb', new THREE.Vector3(-6.2, 0, 4.0), { scale: 1.0 });
  placeKit(ASSET_KITS.INDUSTRIAL, 'traffic_barrier_2m.glb', new THREE.Vector3(6.2, 0, 4.0), { scale: 1.0 });
  placeKit(ASSET_KITS.INDUSTRIAL, 'industrial_cone.glb', new THREE.Vector3(-4.8, 0, 5.2), { scale: 1.0 });
  placeKit(ASSET_KITS.INDUSTRIAL, 'industrial_cone.glb', new THREE.Vector3(4.8, 0, 5.2), { scale: 1.0 });
}
