// scene.js — Three.js scene, camera, renderer, orbit controls, and lighting
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// --- Scene ---
export const DEFAULT_BG_COLOR = 0x141a24;
export const scene = new THREE.Scene();
scene.background = new THREE.Color(DEFAULT_BG_COLOR);
scene.fog = new THREE.Fog(DEFAULT_BG_COLOR, 16, 42);

// --- Camera ---
export const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 250);
camera.position.set(0, 3.2, 7.2);

// --- Renderer ---
export const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
document.body.appendChild(renderer.domElement);

// --- Orbit Controls ---
export const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.enablePan = false;
controls.mouseButtons = {
  LEFT: THREE.MOUSE.ROTATE,
  MIDDLE: THREE.MOUSE.DOLLY,
  RIGHT: THREE.MOUSE.PAN,
};
controls.minDistance = 2.0;
controls.maxDistance = 15.0;
controls.maxPolarAngle = Math.PI * 0.48;
controls.target.set(0, 0.8, 2.5);

// --- Lighting ---
export const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x262b36, 1.15);
scene.add(hemiLight);

export const dirLight = new THREE.DirectionalLight(0xfff5e0, 2.2);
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
dirLight.shadow.bias = -0.0004;
dirLight.shadow.normalBias = 0.02;
scene.add(dirLight);
scene.add(dirLight.target);

export function setAtmosphere({
  background = DEFAULT_BG_COLOR,
  fogColor = DEFAULT_BG_COLOR,
  fogNear = 16,
  fogFar = 42,
  lightPos = [7, 12, 7],
  lightTarget = [0, 0, 0],
  shadowExtent = 14,
  shadowFar = 35,
  hemiSky = 0xdbeafe,
  hemiGround = 0x262b36,
  hemiIntensity = 1.15,
} = {}) {
  scene.background = new THREE.Color(background);
  scene.fog = new THREE.Fog(fogColor, fogNear, fogFar);
  hemiLight.color.setHex(hemiSky);
  hemiLight.groundColor.setHex(hemiGround);
  hemiLight.intensity = hemiIntensity;
  dirLight.position.set(lightPos[0], lightPos[1], lightPos[2]);
  dirLight.target.position.set(lightTarget[0], lightTarget[1], lightTarget[2]);
  dirLight.target.updateMatrixWorld();
  dirLight.shadow.camera.left = -shadowExtent;
  dirLight.shadow.camera.right = shadowExtent;
  dirLight.shadow.camera.top = shadowExtent;
  dirLight.shadow.camera.bottom = -shadowExtent;
  dirLight.shadow.camera.far = shadowFar;
  dirLight.shadow.camera.updateProjectionMatrix();
}

export function resetAtmosphere() {
  setAtmosphere();
}

// --- Resize handler ---
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  const pixelRatio = Math.min(window.devicePixelRatio, 2);
  if (renderer.getPixelRatio() !== pixelRatio) renderer.setPixelRatio(pixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
});
