import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const animStateEl = document.getElementById('anim-state');
const carriedCountEl = document.getElementById('carried-count');
const coreCountEl = document.getElementById('core-count');
const objectiveEl = document.getElementById('objective');
const victoryBannerEl = document.getElementById('victory-banner');
const loadingEl = document.getElementById('loading');
const btnWave = document.getElementById('btn-wave');
const btnReset = document.getElementById('btn-reset');

// --- Scene, Camera, Renderer ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x141a24);
scene.fog = new THREE.Fog(0x141a24, 16, 42);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 3.2, 7.2);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 2.0;
controls.maxDistance = 15.0;
controls.maxPolarAngle = Math.PI * 0.48;
controls.target.set(0, 0.8, 2.5);

// --- Lighting ---
const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x262b36, 1.15);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xfff5e0, 2.2);
dirLight.position.set(7, 12, 7);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(2048, 2048);
dirLight.shadow.camera.near = 0.5;
dirLight.shadow.camera.far = 35;
const d = 14;
dirLight.shadow.camera.left = -d;
dirLight.shadow.camera.right = d;
dirLight.shadow.camera.top = d;
dirLight.shadow.camera.bottom = -d;
dirLight.shadow.bias = -0.0005;
scene.add(dirLight);

// --- Web Audio API Synthesized Chimes ---
let audioCtx = null;
function ensureAudio() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
}

function playTone(freq, startOffset, duration, type = 'sine', gainPeak = 0.12) {
  if (!audioCtx) return;
  const now = audioCtx.currentTime + startOffset;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function playChime(kind) {
  ensureAudio();
  if (!audioCtx) return;
  if (kind === 'pickup') {
    playTone(587.33, 0.0, 0.16, 'triangle', 0.11);  // D5
    playTone(880.0, 0.07, 0.22, 'sine', 0.12);      // A5
  } else if (kind === 'deposit') {
    playTone(523.25, 0.0, 0.22, 'triangle', 0.12);  // C5
    playTone(659.25, 0.06, 0.24, 'triangle', 0.11); // E5
    playTone(783.99, 0.12, 0.30, 'sine', 0.12);     // G5
  } else if (kind === 'victory') {
    playTone(523.25, 0.0, 0.18, 'triangle', 0.13);  // C5
    playTone(659.25, 0.10, 0.18, 'triangle', 0.13); // E5
    playTone(783.99, 0.20, 0.20, 'triangle', 0.13); // G5
    playTone(1046.5, 0.32, 0.55, 'sine', 0.15);     // C6
  }
}

// --- Arena Floor & Perimeter ---
const ARENA_RADIUS = 11.2;
const floorGeo = new THREE.CircleGeometry(18, 64);
const floorMat = new THREE.MeshStandardMaterial({
  color: 0x1d2430,
  roughness: 0.85,
  metalness: 0.15,
});
const floor = new THREE.Mesh(floorGeo, floorMat);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

const grid = new THREE.GridHelper(32, 32, 0x3b485e, 0x262f3f);
grid.position.y = 0.005;
scene.add(grid);

const pillarGeo = new THREE.CylinderGeometry(0.35, 0.45, 2.4, 8);
const pillarMat = new THREE.MeshStandardMaterial({ color: 0x2b3445, roughness: 0.6, metalness: 0.4 });
for (let i = 0; i < 10; i++) {
  const angle = (i / 10) * Math.PI * 2;
  const r = 12.0;
  const pillar = new THREE.Mesh(pillarGeo, pillarMat);
  pillar.position.set(Math.cos(angle) * r, 1.2, Math.sin(angle) * r);
  pillar.castShadow = true;
  pillar.receiveShadow = true;
  scene.add(pillar);
}

// --- Central Deposit Beacon ---
const beaconGroup = new THREE.Group();
scene.add(beaconGroup);

const daisMat = new THREE.MeshStandardMaterial({ color: 0x263142, roughness: 0.5, metalness: 0.6 });
const daisBase = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.75, 0.18, 32), daisMat);
daisBase.position.y = 0.09;
daisBase.receiveShadow = true;
daisBase.castShadow = true;
beaconGroup.add(daisBase);

const beaconRingMat = new THREE.MeshStandardMaterial({
  color: 0x22d3ee,
  emissive: 0x06b6d4,
  emissiveIntensity: 1.4,
  roughness: 0.2,
  metalness: 0.8,
});
const beaconRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 12, 48), beaconRingMat);
beaconRing.rotation.x = Math.PI / 2;
beaconRing.position.y = 0.21;
beaconGroup.add(beaconRing);

const beaconBeamMat = new THREE.MeshBasicMaterial({
  color: 0x22d3ee,
  transparent: true,
  opacity: 0.18,
  side: THREE.DoubleSide,
  depthWrite: false,
});
const beaconBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.52, 4.2, 24, 1, true), beaconBeamMat);
beaconBeam.position.y = 2.25;
beaconGroup.add(beaconBeam);

const beaconOrbMat = new THREE.MeshStandardMaterial({
  color: 0x67e8f9,
  emissive: 0x22d3ee,
  emissiveIntensity: 1.6,
  roughness: 0.15,
  metalness: 0.4,
});
const beaconOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 1), beaconOrbMat);
beaconOrb.position.y = 0.85;
beaconGroup.add(beaconOrb);

// --- Sci-Fi Platforms, Ramps & Obstacles ---
const boxColliders = [];
const rampColliders = [];
const floatingPads = [];

const platformMat = new THREE.MeshStandardMaterial({ color: 0x2a3548, roughness: 0.48, metalness: 0.65 });
const crateMat = new THREE.MeshStandardMaterial({ color: 0x3b475c, roughness: 0.55, metalness: 0.45 });
const trimCyanMat = new THREE.MeshStandardMaterial({
  color: 0x38bdf8,
  emissive: 0x0284c7,
  emissiveIntensity: 1.1,
  roughness: 0.3,
});
const trimAmberMat = new THREE.MeshStandardMaterial({
  color: 0xfbbf24,
  emissive: 0xd97706,
  emissiveIntensity: 0.9,
  roughness: 0.3,
});

function addPlatformBox(cx, cy, cz, sx, sy, sz, { isFloating = false, isCrate = false, trimMat = trimCyanMat } = {}) {
  const group = new THREE.Group();
  group.position.set(cx, cy, cz);

  const body = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), isCrate ? crateMat : platformMat);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Glowing top rim strip
  const rim = new THREE.Mesh(new THREE.BoxGeometry(sx + 0.04, 0.06, sz + 0.04), trimMat);
  rim.position.y = sy * 0.5 - 0.04;
  group.add(rim);

  scene.add(group);
  if (isFloating) {
    floatingPads.push({ mesh: group, baseY: cy, phase: cx * 0.7 + cz * 0.5 });
  }

  boxColliders.push({
    minX: cx - sx * 0.5,
    maxX: cx + sx * 0.5,
    minY: cy - sy * 0.5,
    maxY: cy + sy * 0.5,
    minZ: cz - sz * 0.5,
    maxZ: cz + sz * 0.5,
  });
}

// Ramp sloping upward along -Z (from zStart @ yStart to zEnd @ yEnd)
function addRamp(cx, width, zStart, zEnd, yStart, yEnd) {
  const dz = Math.abs(zEnd - zStart);
  const dy = yEnd - yStart;
  const length = Math.hypot(dz, dy);
  const angle = Math.atan2(dy, dz);

  const rampGroup = new THREE.Group();
  rampGroup.position.set(cx, (yStart + yEnd) * 0.5, (zStart + zEnd) * 0.5);

  const plank = new THREE.Mesh(new THREE.BoxGeometry(width, 0.14, length), platformMat);
  plank.rotation.x = angle;
  plank.castShadow = true;
  plank.receiveShadow = true;
  rampGroup.add(plank);

  const railL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, length), trimAmberMat);
  railL.position.set(-width * 0.5 + 0.04, 0.08, 0);
  railL.rotation.x = angle;
  rampGroup.add(railL);

  const railR = railL.clone();
  railR.position.x = width * 0.5 - 0.04;
  rampGroup.add(railR);

  scene.add(rampGroup);

  rampColliders.push({
    minX: cx - width * 0.5,
    maxX: cx + width * 0.5,
    zStart,
    zEnd,
    yStart,
    yEnd,
  });
}

// Course A: Ramp -> Deck A1 -> Floating Pad A2 -> High Tower A3
addRamp(3.2, 2.0, 2.2, -1.2, 0.0, 1.0);
addPlatformBox(3.2, 0.5, -2.5, 2.8, 1.0, 2.6, { trimMat: trimCyanMat });
addPlatformBox(0.6, 1.75, -5.0, 2.2, 0.26, 2.2, { isFloating: true, trimMat: trimCyanMat });
addPlatformBox(-2.8, 1.35, -5.2, 2.4, 2.7, 2.4, { trimMat: trimAmberMat });

// Course B: Crate Obstacle B1 -> Elevated Platform B2
addPlatformBox(-4.2, 0.42, 1.0, 1.5, 0.84, 1.5, { isCrate: true, trimMat: trimAmberMat });
addPlatformBox(-5.8, 0.85, -1.6, 2.4, 1.7, 2.4, { trimMat: trimCyanMat });

// Course C: Stepping Pad C1 -> Floating Pad C2
addPlatformBox(5.4, 0.45, 2.0, 2.0, 0.9, 2.0, { trimMat: trimCyanMat });
addPlatformBox(3.2, 1.65, 5.2, 2.2, 0.26, 2.2, { isFloating: true, trimMat: trimAmberMat });

// Ground obstacle barrier
addPlatformBox(0.0, 0.35, 6.2, 2.8, 0.7, 0.6, { isCrate: true, trimMat: trimAmberMat });

// --- Particle Burst System ---
const particles = [];
const particleGeo = new THREE.OctahedronGeometry(0.07, 0);

function spawnBurst(origin, colorHex, count = 18, speed = 3.8) {
  const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 1.0 });
  for (let i = 0; i < count; i++) {
    const p = new THREE.Mesh(particleGeo, mat.clone());
    p.position.copy(origin);
    const theta = Math.random() * Math.PI * 2;
    const up = 0.4 + Math.random() * 0.9;
    const spd = speed * (0.45 + Math.random() * 0.75);
    p.userData.vel = new THREE.Vector3(Math.cos(theta) * spd, up * spd, Math.sin(theta) * spd);
    p.userData.life = 0.55 + Math.random() * 0.35;
    p.userData.maxLife = p.userData.life;
    scene.add(p);
    particles.push(p);
  }
}

// --- Collectible Energy Cores ---
const CORE_POSITIONS = [
  [3.2, 1.65, -2.5],   // Top of Deck A1
  [0.6, 2.48, -5.0],   // Floating Pad A2
  [-2.8, 3.30, -5.2],  // High Tower A3
  [-5.8, 2.30, -1.6],  // Elevated Platform B2
  [3.2, 2.38, 5.2],    // Floating Pad C2
];
const cores = [];
let carriedCount = 0;
let depositedCount = 0;
let victoryTriggered = false;

const coreGeo = new THREE.OctahedronGeometry(0.24, 0);
const coreMat = new THREE.MeshStandardMaterial({
  color: 0xffc400,
  emissive: 0xff9800,
  emissiveIntensity: 1.3,
  roughness: 0.25,
  metalness: 0.6,
});

function updateHUD() {
  carriedCountEl.textContent = `${carriedCount}`;
  coreCountEl.textContent = `${depositedCount} / ${CORE_POSITIONS.length}`;
  if (depositedCount === CORE_POSITIONS.length) {
    objectiveEl.textContent = 'Objective Complete! All Cores Deposited!';
    victoryBannerEl.classList.remove('hidden');
  } else if (carriedCount > 0) {
    objectiveEl.textContent = `Return to Central Beacon to deposit (${carriedCount} carried)`;
    victoryBannerEl.classList.add('hidden');
  } else {
    objectiveEl.textContent = 'Collect Energy Cores & deposit at the Beacon';
    victoryBannerEl.classList.add('hidden');
  }

  // Update Beacon visual intensity based on progress
  const progress = depositedCount / CORE_POSITIONS.length;
  beaconBeamMat.opacity = 0.16 + progress * 0.38;
  beaconOrbMat.emissiveIntensity = 1.4 + progress * 1.8;
  if (depositedCount === CORE_POSITIONS.length) {
    beaconRingMat.color.setHex(0xffc400);
    beaconRingMat.emissive.setHex(0xff9800);
    beaconBeamMat.color.setHex(0xffc400);
    beaconOrbMat.color.setHex(0xffd54f);
    beaconOrbMat.emissive.setHex(0xff9800);
  } else {
    beaconRingMat.color.setHex(0x22d3ee);
    beaconRingMat.emissive.setHex(0x06b6d4);
    beaconBeamMat.color.setHex(0x22d3ee);
    beaconOrbMat.color.setHex(0x67e8f9);
    beaconOrbMat.emissive.setHex(0x22d3ee);
  }
}

// --- Load Rave & State ---
let rave = null;
let mixer = null;
const actions = {};
let activeAction = null;
let activeName = 'Idle';

// Locomotion & physics state
let isWaving = false;
let isCelebrating = false;
let isGrounded = true;
let isLanding = false;
let isDashing = false;
let velocityY = 0;
let dashTimer = 0;
let dashCooldown = 0;
const dashDir = new THREE.Vector3(0, 0, 1);
const upVec = new THREE.Vector3(0, 1, 0);

const GRAVITY = -18.0;
const JUMP_VELOCITY = 6.8;
const DASH_SPEED = 8.5;
const DASH_DURATION = 0.36;
const DASH_COOLDOWN = 0.75;
const PLAYER_RADIUS = 0.36;
const PLAYER_HEIGHT = 1.33;

const ONE_SHOT_CLIPS = ['Wave', 'Victory', 'Jump_Start', 'Jump_Land', 'Dash'];

function resetGame() {
  for (const c of cores) scene.remove(c);
  cores.length = 0;
  carriedCount = 0;
  depositedCount = 0;
  victoryTriggered = false;

  for (const [x, y, z] of CORE_POSITIONS) {
    const mesh = new THREE.Mesh(coreGeo, coreMat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.userData.baseY = y;
    mesh.userData.collected = false;
    scene.add(mesh);
    cores.push(mesh);
  }

  if (rave) {
    rave.position.set(0, 0, 3.0);
    rave.quaternion.setFromAxisAngle(upVec, Math.PI);
    isGrounded = true;
    velocityY = 0;
    isDashing = false;
    isWaving = false;
    isCelebrating = false;
    isLanding = false;
    fadeTo('Idle', 0.15, 1.0);
  }
  updateHUD();
}
resetGame();

const loader = new GLTFLoader();
loader.load(
  './assets/models/Rave_Rigged.glb?v=7',
  (gltf) => {
    rave = gltf.scene;
    rave.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    rave.position.set(0, 0, 3.0);
    rave.quaternion.setFromAxisAngle(upVec, Math.PI);
    scene.add(rave);

    mixer = new THREE.AnimationMixer(rave);
    for (const clip of gltf.animations) {
      const act = mixer.clipAction(clip);
      actions[clip.name] = act;
    }

    for (const name of ONE_SHOT_CLIPS) {
      if (actions[name]) {
        actions[name].setLoop(THREE.LoopOnce);
        actions[name].clampWhenFinished = true;
      }
    }

    mixer.addEventListener('finished', (e) => {
      if (e.action === actions['Wave']) {
        isWaving = false;
        if (isGrounded && !isDashing) fadeTo('Idle', 0.25);
      } else if (e.action === actions['Victory']) {
        isCelebrating = false;
        if (isGrounded && !isDashing) fadeTo('Idle', 0.25);
      } else if (e.action === actions['Jump_Start']) {
        if (!isGrounded && !isDashing) fadeTo('Jump_Air', 0.12, 1.0);
      } else if (e.action === actions['Jump_Land']) {
        isLanding = false;
      } else if (e.action === actions['Dash']) {
        isDashing = false;
      }
    });

    if (actions['Idle']) {
      activeAction = actions['Idle'];
      activeAction.play();
      animStateEl.textContent = 'Idle';
    }

    loadingEl.style.display = 'none';
  },
  undefined,
  (err) => {
    loadingEl.textContent = 'Error loading Rave_Rigged.glb: ' + err.message;
    console.error(err);
  }
);

function fadeTo(name, duration = 0.2, timeScale = 1.0) {
  if (!actions[name]) return;
  const next = actions[name];
  next.timeScale = timeScale;
  if (activeAction === next) return;

  next.reset();
  next.play();
  if (activeAction) {
    activeAction.crossFadeTo(next, duration, true);
  }
  activeAction = next;
  activeName = name;
  animStateEl.textContent = name;
}

function triggerWave() {
  if (!rave || isWaving || isCelebrating || !isGrounded || isDashing || !actions['Wave']) return;
  isWaving = true;
  isLanding = false;
  fadeTo('Wave', 0.15, 1.0);
}

function triggerVictory() {
  if (!rave || isDashing) return;
  isWaving = false;
  isLanding = false;
  if (actions['Victory']) {
    isCelebrating = true;
    fadeTo('Victory', 0.12, 1.0);
  } else {
    triggerWave();
  }
  playChime('victory');
  spawnBurst(new THREE.Vector3(0, 1.2, 0), 0xffc400, 32, 5.2);
  spawnBurst(new THREE.Vector3(rave.position.x, rave.position.y + 1.0, rave.position.z), 0x22d3ee, 24, 4.4);
}

function triggerJump() {
  if (!rave || !isGrounded || isDashing) return;
  ensureAudio();
  isWaving = false;
  isCelebrating = false;
  isLanding = false;
  isGrounded = false;
  velocityY = JUMP_VELOCITY;
  fadeTo('Jump_Start', 0.08, 1.0);
}

function triggerDash() {
  if (!rave || isDashing || dashCooldown > 0 || !actions['Dash']) return;
  ensureAudio();
  isWaving = false;
  isCelebrating = false;
  isLanding = false;
  isDashing = true;
  dashTimer = DASH_DURATION;
  dashCooldown = DASH_COOLDOWN;

  if (moveVec.lengthSq() > 0.001) {
    dashDir.copy(moveVec).normalize();
  } else {
    dashDir.set(0, 0, 1).applyQuaternion(rave.quaternion).normalize();
  }
  const angle = Math.atan2(dashDir.x, dashDir.z);
  rave.quaternion.setFromAxisAngle(upVec, angle);
  fadeTo('Dash', 0.08, 1.25);
}

btnWave.addEventListener('click', triggerWave);
btnReset.addEventListener('click', resetGame);

// --- Collision Helpers ---
function getSupportHeight(x, z, currentY) {
  let highest = 0.0;
  const footMargin = 0.22;

  for (const box of boxColliders) {
    if (
      x >= box.minX - footMargin &&
      x <= box.maxX + footMargin &&
      z >= box.minZ - footMargin &&
      z <= box.maxZ + footMargin
    ) {
      if (box.maxY <= currentY + 0.36 && box.maxY > highest) {
        highest = box.maxY;
      }
    }
  }

  for (const ramp of rampColliders) {
    if (x >= ramp.minX - footMargin && x <= ramp.maxX + footMargin) {
      const zMin = Math.min(ramp.zStart, ramp.zEnd) - 0.15;
      const zMax = Math.max(ramp.zStart, ramp.zEnd) + 0.15;
      if (z >= zMin && z <= zMax) {
        const t = THREE.MathUtils.clamp((z - ramp.zStart) / (ramp.zEnd - ramp.zStart), 0, 1);
        const ry = THREE.MathUtils.lerp(ramp.yStart, ramp.yEnd, t);
        if (ry <= currentY + 0.42 && ry > highest) {
          highest = ry;
        }
      }
    }
  }

  return highest;
}

function resolveHorizontalCollisions(pos) {
  for (const box of boxColliders) {
    if (pos.y >= box.maxY - 0.16 || pos.y + PLAYER_HEIGHT <= box.minY + 0.05) {
      continue;
    }
    const closestX = THREE.MathUtils.clamp(pos.x, box.minX, box.maxX);
    const closestZ = THREE.MathUtils.clamp(pos.z, box.minZ, box.maxZ);
    const dx = pos.x - closestX;
    const dz = pos.z - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < PLAYER_RADIUS * PLAYER_RADIUS) {
      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const push = PLAYER_RADIUS - dist;
        pos.x += (dx / dist) * push;
        pos.z += (dz / dist) * push;
      } else {
        // Inside AABB: push out along nearest edge
        const penL = pos.x - box.minX;
        const penR = box.maxX - pos.x;
        const penF = pos.z - box.minZ;
        const penB = box.maxZ - pos.z;
        const minPen = Math.min(penL, penR, penF, penB);
        if (minPen === penL) pos.x = box.minX - PLAYER_RADIUS;
        else if (minPen === penR) pos.x = box.maxX + PLAYER_RADIUS;
        else if (minPen === penF) pos.z = box.minZ - PLAYER_RADIUS;
        else pos.z = box.maxZ + PLAYER_RADIUS;
      }
    }
  }
}

// --- Input ---
const keys = new Set();
window.addEventListener('keydown', (e) => {
  keys.add(e.code);
  if (e.code === 'KeyE') {
    e.preventDefault();
    triggerWave();
  } else if (e.code === 'Space') {
    e.preventDefault();
    triggerJump();
  } else if (e.code === 'KeyQ') {
    e.preventDefault();
    triggerDash();
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.code));

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// --- Main Loop ---
const clock = new THREE.Clock();
const moveVec = new THREE.Vector3();
const camForward = new THREE.Vector3();
const camRight = new THREE.Vector3();
const targetQuat = new THREE.Quaternion();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  if (mixer) mixer.update(dt);

  // Animate floating pad visuals & beacon orb
  for (const pad of floatingPads) {
    pad.mesh.position.y = pad.baseY + Math.sin(elapsed * 2.0 + pad.phase) * 0.04;
  }
  beaconOrb.rotation.y += dt * 1.6;
  beaconOrb.position.y = 0.85 + Math.sin(elapsed * 2.6) * 0.08;

  // Spin & bob energy cores
  for (const c of cores) {
    if (!c.userData.collected) {
      c.rotation.y += dt * 1.8;
      c.position.y = c.userData.baseY + Math.sin(elapsed * 2.5 + c.position.x) * 0.08;
    }
  }

  // Update particle bursts
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.userData.life -= dt;
    if (p.userData.life <= 0) {
      scene.remove(p);
      p.material.dispose();
      particles.splice(i, 1);
      continue;
    }
    p.userData.vel.y += -9.8 * dt;
    p.position.addScaledVector(p.userData.vel, dt);
    p.rotation.x += dt * 6;
    p.rotation.y += dt * 6;
    const t = p.userData.life / p.userData.maxLife;
    p.material.opacity = t;
    p.scale.setScalar(0.5 + 0.5 * t);
  }

  // Movement & Physics
  if (rave) {
    if (dashCooldown > 0) dashCooldown = Math.max(0, dashCooldown - dt);

    let forward = 0;
    let strafe = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp')) forward += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) forward -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) strafe += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) strafe -= 1;

    const moving = forward !== 0 || strafe !== 0;
    const sprinting = keys.has('ShiftLeft') || keys.has('ShiftRight');

    if (moving) {
      camera.getWorldDirection(camForward);
      camForward.y = 0;
      camForward.normalize();
      camRight.crossVectors(camForward, upVec).normalize();

      moveVec.set(0, 0, 0)
        .addScaledVector(camForward, forward)
        .addScaledVector(camRight, strafe)
        .normalize();
    } else {
      moveVec.set(0, 0, 0);
    }

    if (isDashing) {
      dashTimer -= dt;
      rave.position.addScaledVector(dashDir, DASH_SPEED * dt);
      if (dashTimer <= 0) {
        isDashing = false;
      }
    } else if (moving) {
      if (isWaving) isWaving = false;
      if (isCelebrating) isCelebrating = false;
      if (isLanding) isLanding = false;

      const baseSpeed = sprinting ? 4.6 : 2.5;
      const speed = isGrounded ? baseSpeed : baseSpeed * 0.85;
      rave.position.addScaledVector(moveVec, speed * dt);

      const angle = Math.atan2(moveVec.x, moveVec.z);
      targetQuat.setFromAxisAngle(upVec, angle);
      rave.quaternion.slerp(targetQuat, Math.min(1, dt * 10));
    }

    resolveHorizontalCollisions(rave.position);

    // Vertical & platform support physics
    const supportY = getSupportHeight(rave.position.x, rave.position.z, rave.position.y);

    if (isGrounded) {
      if (supportY >= rave.position.y - 0.24) {
        rave.position.y = supportY;
      } else {
        isGrounded = false;
        velocityY = 0;
      }
    } else {
      velocityY += GRAVITY * dt;
      rave.position.y += velocityY * dt;

      // Ceiling bonk check
      if (velocityY > 0) {
        for (const box of boxColliders) {
          if (
            rave.position.x >= box.minX - 0.2 &&
            rave.position.x <= box.maxX + 0.2 &&
            rave.position.z >= box.minZ - 0.2 &&
            rave.position.z <= box.maxZ + 0.2 &&
            rave.position.y + PLAYER_HEIGHT > box.minY &&
            rave.position.y < box.minY
          ) {
            rave.position.y = box.minY - PLAYER_HEIGHT;
            velocityY = 0;
          }
        }
      }

      if (velocityY <= 0 && rave.position.y <= supportY) {
        rave.position.y = supportY;
        velocityY = 0;
        isGrounded = true;
        if (!isDashing && !moving) {
          isLanding = true;
          fadeTo('Jump_Land', 0.08, 1.0);
        }
      }
    }

    // Keep inside arena
    const distFromCenter = Math.hypot(rave.position.x, rave.position.z);
    if (distFromCenter > ARENA_RADIUS) {
      rave.position.x *= ARENA_RADIUS / distFromCenter;
      rave.position.z *= ARENA_RADIUS / distFromCenter;
    }

    // Animation state selection
    if (!isDashing) {
      if (!isGrounded) {
        if (activeName !== 'Jump_Start') {
          fadeTo('Jump_Air', 0.14, 1.0);
        }
      } else if (moving) {
        fadeTo(sprinting ? 'Run' : 'Walk', 0.15, 1.0);
      } else if (!isWaving && !isCelebrating && !isLanding) {
        fadeTo('Idle', 0.22, 1.0);
      }
    }

    // Collect Energy Cores
    for (const c of cores) {
      if (!c.userData.collected) {
        const dx = rave.position.x - c.position.x;
        const dy = (rave.position.y + 0.65) - c.position.y;
        const dz = rave.position.z - c.position.z;
        if (dx * dx + dy * dy + dz * dz < 0.95 * 0.95) {
          c.userData.collected = true;
          c.visible = false;
          carriedCount++;
          playChime('pickup');
          spawnBurst(c.position, 0xffc400, 18, 3.8);
          updateHUD();
        }
      }
    }

    // Deposit at Central Beacon
    if (carriedCount > 0 && rave.position.y < 0.6) {
      const distBeacon = Math.hypot(rave.position.x, rave.position.z);
      if (distBeacon < 1.85) {
        depositedCount += carriedCount;
        carriedCount = 0;
        spawnBurst(new THREE.Vector3(0, 0.9, 0), 0x22d3ee, 22, 4.2);
        updateHUD();

        if (depositedCount === CORE_POSITIONS.length && !victoryTriggered) {
          victoryTriggered = true;
          triggerVictory();
        } else {
          playChime('deposit');
        }
      }
    }

    // Smooth camera follow
    const desiredTarget = new THREE.Vector3(rave.position.x, rave.position.y + 0.8, rave.position.z);
    const deltaTarget = desiredTarget.clone().sub(controls.target);
    controls.target.addScaledVector(deltaTarget, Math.min(1, dt * 6));
    camera.position.addScaledVector(deltaTarget, Math.min(1, dt * 6));
  }

  controls.update();
  renderer.render(scene, camera);
}

animate();
