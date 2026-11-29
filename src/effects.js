// effects.js — Particle burst system and shockwave rings
import * as THREE from 'three';
import { scene } from './scene.js';

// --- Particle Burst System ---
const particles = [];
const particleGeo = new THREE.OctahedronGeometry(0.07, 0);

export function spawnBurst(origin, colorHex, count = 18, speed = 3.8) {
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

// --- Shockwave Rings ---
const shockwaves = [];

export function spawnShockwave(origin, colorHex = 0x22d3ee, maxRadius = 3.2) {
  const geo = new THREE.RingGeometry(0.18, 0.34, 32);
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(geo, mat);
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

  // Shockwave rings
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const ring = shockwaves[i];
    ring.userData.life -= dt;
    if (ring.userData.life <= 0) {
      scene.remove(ring);
      ring.geometry.dispose();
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
