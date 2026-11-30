import * as THREE from 'three';
import { PORTAL_LAYOUT } from './config.js';
import { getGameProgress, formatBestResult } from '../../minigames/progress.js';
import { registerCylinderFromLocal, registerBoxFromLocal } from './resources.js';
import { interactables } from '../worldState.js';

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

export function buildPortal(world, game) {
  const layout = PORTAL_LAYOUT[game.id];
  if (!layout) return;

  const px = Math.cos(layout.angle) * layout.radius;
  const pz = Math.sin(layout.angle) * layout.radius;
  // Face inward toward (0, 0, 0)
  const inwardYaw = Math.atan2(-px, -pz);

  const portalGroup = new THREE.Group();
  portalGroup.position.set(px, 0, pz);
  portalGroup.rotation.y = inwardYaw;
  world.group.add(portalGroup);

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
  world.disposableTextures.push(signTex);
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
    world.animatedNodes.push({ mesh: crystal, type: 'bob', speed: 2.2, baseY: 2.8 });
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
    getLabel: () => {
      const currentEntry = getGameProgress(game.id);
      return `[T] ${game.name} (${formatBestResult(game, currentEntry)})`;
    },
    onInteract: () => {
      world.manager.openPortalPrompt(game.id, { position: returnPos, yaw: inwardYaw });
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
