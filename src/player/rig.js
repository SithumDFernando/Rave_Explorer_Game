import * as THREE from 'three';
import { UPPER_BODY_BONES, UPPER_MASK_CLIPS, filterUpperBodyClip, ONE_SHOT_CLIPS } from './clips.js';
import { scene } from '../scene.js';
import { upVec } from './motionState.js';

export let rave = null;
export let mixer = null;
export let upperMixer = null;
export const actions = {};
export const upperActions = {};
export let energyShield = null;
export const bones = {};
export let handRSocket = null;
export let chestSocket = null;
export let trajectoryLine = null;
export let slingshotLine = null;
export const trajectoryBeads = [];
const ARC_BEAD_COUNT = 16;
export let aimReticle = null;
export let aimReticleRing = null;
export let aimReticleDot = null;
export let visualRoot = null;
export const upperBoneNodes = [];
export const locoQuats = [];
const ARC_POINTS = 64;

export function initializeRig(gltf) {
  visualRoot = gltf.scene;
  rave = new THREE.Group();
  rave.add(visualRoot);

  upperBoneNodes.length = 0;
  locoQuats.length = 0;
  for (const k of Object.keys(bones)) delete bones[k];

  visualRoot.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
    if (child.isBone) {
      const cleanName = child.name.replace(/\./g, '');
      bones[cleanName] = child;
      if (UPPER_BODY_BONES.has(cleanName)) {
        upperBoneNodes.push(child);
        locoQuats.push(new THREE.Quaternion());
      }
    }
  });

  // Phase 3D: Bone sockets for 1-handed (HandR) & 2-handed (Chest) carry
  handRSocket = new THREE.Group();
  handRSocket.position.set(0, 0.10, 0.05);
  if (bones['HandR']) {
    bones['HandR'].add(handRSocket);
  } else {
    visualRoot.add(handRSocket);
  }

  chestSocket = new THREE.Group();
  chestSocket.position.set(0, 0.72, 0.56);
  rave.add(chestSocket);

  // Phase 3D: Throw trajectory preview line (40-point obstacle-aware arc)
  const arcGeo = new THREE.BufferGeometry();
  arcGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ARC_POINTS * 3), 3));
  const arcMat = new THREE.LineDashedMaterial({
    color: 0x38bdf8,
    dashSize: 0.16,
    gapSize: 0.10,
    transparent: true,
    opacity: 0.85,
  });
  trajectoryLine = new THREE.Line(arcGeo, arcMat);
  trajectoryLine.visible = false;
  trajectoryLine.frustumCulled = false;
  scene.add(trajectoryLine);

  // Angry Birds style trajectory beads
  const beadGeo = new THREE.SphereGeometry(0.055, 10, 10);
  for (let i = 0; i < ARC_BEAD_COUNT; i++) {
    const beadMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const bead = new THREE.Mesh(beadGeo, beadMat);
    bead.visible = false;
    scene.add(bead);
    trajectoryBeads.push(bead);
  }

  // 3D Slingshot pullback tension band
  const slingGeo = new THREE.BufferGeometry();
  slingGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(2 * 3), 3));
  const slingMat = new THREE.LineBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.9,
  });
  slingshotLine = new THREE.Line(slingGeo, slingMat);
  slingshotLine.visible = false;
  slingshotLine.frustumCulled = false;
  scene.add(slingshotLine);

  // Phase 3D: 3D Landing marker / reticle at predicted impact point
  aimReticle = new THREE.Group();
  const ringGeo = new THREE.RingGeometry(0.24, 0.34, 24);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  aimReticleRing = new THREE.Mesh(ringGeo, ringMat);
  aimReticle.add(aimReticleRing);

  const dotGeo = new THREE.CircleGeometry(0.08, 16);
  dotGeo.rotateX(-Math.PI / 2);
  const dotMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
  });
  aimReticleDot = new THREE.Mesh(dotGeo, dotMat);
  aimReticle.add(aimReticleDot);
  aimReticle.visible = false;
  scene.add(aimReticle);

  rave.position.set(0, 0, 3.0);
  rave.quaternion.setFromAxisAngle(upVec, Math.PI);
  scene.add(rave);

  // Translucent cyan hexagonal Energy Shield
  const shieldGroup = new THREE.Group();
  shieldGroup.position.set(0, 0.72, 0.62);
  const shieldGeo = new THREE.CircleGeometry(0.56, 6);
  const shieldMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const shieldFace = new THREE.Mesh(shieldGeo, shieldMat);
  shieldGroup.add(shieldFace);
  const shieldWire = new THREE.LineLoop(
    new THREE.EdgesGeometry(shieldGeo),
    new THREE.LineBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.85 })
  );
  shieldGroup.add(shieldWire);
  const innerHex = new THREE.LineLoop(
    new THREE.EdgesGeometry(new THREE.CircleGeometry(0.34, 6)),
    new THREE.LineBasicMaterial({ color: 0xa5f3fc, transparent: true, opacity: 0.7 })
  );
  innerHex.position.z = 0.01;
  shieldGroup.add(innerHex);
  shieldGroup.visible = false;
  rave.add(shieldGroup);
  energyShield = shieldGroup;

  mixer = new THREE.AnimationMixer(rave);
  upperMixer = new THREE.AnimationMixer(rave);
  for (const clip of gltf.animations) {
    const act = mixer.clipAction(clip);
    actions[clip.name] = act;

    if (UPPER_MASK_CLIPS.includes(clip.name)) {
      const upperClip = filterUpperBodyClip(clip);
      const uAct = upperMixer.clipAction(upperClip);
      if (clip.name !== 'Guard') {
        uAct.setLoop(THREE.LoopOnce);
        uAct.clampWhenFinished = true;
      }
      upperActions[clip.name] = uAct;
    }
  }

  for (const name of ONE_SHOT_CLIPS) {
    if (actions[name]) {
      actions[name].setLoop(THREE.LoopOnce);
      actions[name].clampWhenFinished = true;
    }
  }
}
