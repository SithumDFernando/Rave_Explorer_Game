// effects.js — Particle burst system and shockwave rings
import * as THREE from 'three';
import { scene } from './scene.js';

// --- Particle Burst System ---
const MAX_PARTICLES = 512;
const particles = [];
const particlePool = [];
const particleGeo = new THREE.OctahedronGeometry(0.07, 0);
const particleOpacity = new THREE.InstancedBufferAttribute(new Float32Array(MAX_PARTICLES), 1);
particleOpacity.setUsage(THREE.DynamicDrawUsage);
particleGeo.setAttribute('particleOpacity', particleOpacity);
const particleMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false });
particleMat.onBeforeCompile = (shader) => {
  shader.vertexShader = 'attribute float particleOpacity; varying float vParticleOpacity;\n' +
    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvParticleOpacity = particleOpacity;');
  shader.fragmentShader = 'varying float vParticleOpacity;\n' +
    shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vParticleOpacity;');
};
const particleMesh = new THREE.InstancedMesh(particleGeo, particleMat, MAX_PARTICLES);
particleMesh.count = 0;
particleMesh.visible = false;
particleMesh.frustumCulled = false;
particleMesh.renderOrder = 20;
particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
scene.add(particleMesh);

export function spawnBurst(origin, colorHex, count = 18, speed = 3.8) {
  for (let i = 0; i < count && particles.length < MAX_PARTICLES; i++) {
    const p = particlePool.pop() ?? {
      position: new THREE.Vector3(),
      velocity: new THREE.Vector3(),
      color: new THREE.Color(),
      transform: new THREE.Object3D(),
    };
    p.position.copy(origin);
    const theta = Math.random() * Math.PI * 2;
    const up = 0.4 + Math.random() * 0.9;
    const spd = speed * (0.45 + Math.random() * 0.75);
    p.velocity.set(Math.cos(theta) * spd, up * spd, Math.sin(theta) * spd);
    p.life = p.maxLife = 0.55 + Math.random() * 0.35;
    p.color.setHex(colorHex);
    particles.push(p);
  }
}

// --- Shockwave Rings ---
const shockwaves = [];
const shockwaveGeo = new THREE.RingGeometry(0.18, 0.34, 32);

export function spawnShockwave(origin, colorHex = 0x22d3ee, maxRadius = 3.2) {
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(shockwaveGeo, mat);
  ring.renderOrder = 19;
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(origin.x, origin.y + 0.04, origin.z);
  ring.userData.life = 0.42;
  ring.userData.maxLife = 0.42;
  ring.userData.maxRadius = maxRadius;
  scene.add(ring);
  shockwaves.push(ring);
}

// Called each frame from the game loop
export function updateEffects(dt) {
  // Particle bursts
  let alive = 0;
  for (const p of particles) {
    p.life -= dt;
    if (p.life <= 0) {
      particlePool.push(p);
      continue;
    }
    p.velocity.y -= 9.8 * dt;
    p.position.addScaledVector(p.velocity, dt);
    const t = p.life / p.maxLife;
    const turn = (p.maxLife - p.life) * 6;
    p.transform.position.copy(p.position);
    p.transform.rotation.set(turn, turn, 0);
    p.transform.scale.setScalar(0.5 + 0.5 * t);
    p.transform.updateMatrix();
    particleMesh.setMatrixAt(alive, p.transform.matrix);
    particleMesh.setColorAt(alive, p.color);
    particleOpacity.setX(alive, t);
    particles[alive++] = p;
  }
  particles.length = alive;
  particleMesh.count = alive;
  particleMesh.visible = alive > 0;
  if (alive > 0) {
    particleMesh.instanceMatrix.needsUpdate = true;
    particleMesh.instanceColor.needsUpdate = true;
    particleOpacity.needsUpdate = true;
  }

  // Shockwave rings
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const ring = shockwaves[i];
    ring.userData.life -= dt;
    if (ring.userData.life <= 0) {
      scene.remove(ring);
      ring.material.dispose();
      shockwaves.splice(i, 1);
      continue;
    }
    const progress = 1 - ring.userData.life / ring.userData.maxLife;
    const scale = 1 + progress * (ring.userData.maxRadius / 0.34);
    ring.scale.setScalar(scale);
    ring.material.opacity = 0.85 * (1 - progress);
  }
}

export function clearEffects() {
  particlePool.push(...particles);
  particles.length = 0;
  particleMesh.count = 0;
  particleMesh.visible = false;
  for (const ring of shockwaves) {
    scene.remove(ring);
    ring.material.dispose();
  }
  shockwaves.length = 0;
}
