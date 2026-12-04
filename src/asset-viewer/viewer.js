import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FACILITY_ASSETS } from '../worlds/facilityAssets.js';

const viewport = document.querySelector('#viewport');
const assetSelect = document.querySelector('#asset');
const viewSelect = document.querySelector('#view');
const resetButton = document.querySelector('#reset-view');
const collidersInput = document.querySelector('#colliders');
const status = document.querySelector('#status');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true });
} catch {
  status.textContent = 'WebGL could not start in this browser.';
  throw new Error(status.textContent);
}

renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
viewport.append(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x292f38);
const pmrem = new THREE.PMREMGenerator(renderer);
const studio = new RoomEnvironment();
const environment = pmrem.fromScene(studio, 0.05);
scene.environment = environment.texture;
studio.dispose();
pmrem.dispose();

scene.add(new THREE.HemisphereLight(0xf2f5ff, 0x797368, 1.12));
const key = new THREE.DirectionalLight(0xffead3, 2.3);
key.position.set(-3, 6, 5);
scene.add(key);

const grid = new THREE.GridHelper(16, 32, 0x858f9a, 0x535b66);
grid.position.y = -0.01;
scene.add(grid);

const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 250);
const controls = new OrbitControls(camera, renderer.domElement);
const loader = new GLTFLoader();
const directions = {
  angle: new THREE.Vector3(0.83, 0.35, 1),
  front: new THREE.Vector3(0, 0, 1),
  side: new THREE.Vector3(1, 0, 0),
  back: new THREE.Vector3(0, 0, -1),
  top: new THREE.Vector3(0, 1, 0.001),
};
let ticket = 0;
let model;
let guides;
let bounds;

function render() {
  renderer.render(scene, camera);
}

function frame() {
  if (!bounds) return;
  const sphere = bounds.getBoundingSphere(new THREE.Sphere());
  const angle = THREE.MathUtils.degToRad(camera.fov / 2);
  const halfFov = Math.min(angle, Math.atan(Math.tan(angle) * camera.aspect));
  const distance = sphere.radius / Math.sin(halfFov) * 1.13;
  controls.target.copy(sphere.center);
  camera.position.copy(directions[viewSelect.value]).normalize()
    .multiplyScalar(distance).add(sphere.center);
  controls.minDistance = Math.max(0.25, sphere.radius * 0.3);
  controls.maxDistance = Math.max(distance * 3, 10);
  controls.update();
  render();
}

function dispose(root) {
  if (!root) return;
  root.removeFromParent();
  const resources = new Set();
  root.traverse(object => {
    if (object.geometry) resources.add(object.geometry);
    if (!object.material) return;
    for (const material of [object.material].flat()) {
      resources.add(material);
      for (const value of Object.values(material)) {
        if (value?.isTexture) resources.add(value);
      }
    }
  });
  resources.forEach(resource => resource.dispose());
}

function colliderGuides(root) {
  const overlay = new THREE.Group();
  root.updateMatrixWorld(true);
  root.traverse(node => {
    const size = node.userData.collisionSize;
    if (!size) return;
    const box = new THREE.Box3().setFromCenterAndSize(
      new THREE.Vector3(), new THREE.Vector3(...size),
    ).applyMatrix4(node.matrixWorld);
    const helper = new THREE.Box3Helper(box, 0x81ecbd);
    helper.material.depthTest = false;
    helper.renderOrder = 5;
    overlay.add(helper);
  });
  return overlay;
}

async function loadAsset(entry) {
  const request = ++ticket;
  dispose(model);
  dispose(guides);
  model = guides = bounds = undefined;
  viewSelect.disabled = resetButton.disabled = collidersInput.disabled = true;
  status.textContent = 'Loading ' + entry.name + '…';
  render();
  try {
    const result = await loader.loadAsync(entry.url);
    if (request !== ticket) {
      dispose(result.scene);
      return;
    }
    model = result.scene;
    scene.add(model);
    bounds = new THREE.Box3().setFromObject(model);
    guides = colliderGuides(model);
    guides.visible = collidersInput.checked;
    scene.add(guides);
    const size = bounds.getSize(new THREE.Vector3());
    const dimensions = [size.x, size.y, size.z].map(m => m.toFixed(2)).join(' × ');
    let triangles = 0;
    model.traverse(node => {
      if (node.isMesh) triangles += (node.geometry.index?.count ?? node.geometry.attributes.position.count) / 3;
    });
    status.textContent = dimensions + ' m (W × H × D) · ' + triangles.toLocaleString() +
      ' triangles · ' + guides.children.length + ' collision boxes';
    viewSelect.disabled = resetButton.disabled = false;
    collidersInput.disabled = guides.children.length === 0;
    frame();
  } catch (error) {
    if (request !== ticket) return;
    status.textContent = 'Could not load ' + entry.name + '. Try reloading the page.';
    console.error(error);
  }
}

const observer = new ResizeObserver(() => {
  const { clientWidth: width, clientHeight: height } = viewport;
  if (!width || !height) return;
  const aspect = width / height;
  const needsFrame = aspect < camera.aspect && aspect < 1;
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  if (needsFrame) frame();
  render();
});
observer.observe(viewport);
controls.addEventListener('change', render);
viewSelect.addEventListener('change', frame);
resetButton.addEventListener('click', frame);
collidersInput.addEventListener('change', () => {
  if (guides) guides.visible = collidersInput.checked;
  render();
});
for (const entry of FACILITY_ASSETS) {
  assetSelect.add(new Option(entry.id + ' · ' + entry.name, entry.id));
}
assetSelect.addEventListener('change', () => {
  const entry = FACILITY_ASSETS.find(item => item.id === assetSelect.value);
  if (entry) loadAsset(entry);
});
window.addEventListener('pagehide', event => {
  if (event.persisted) return;
  ++ticket;
  observer.disconnect();
  controls.dispose();
  dispose(model);
  dispose(guides);
  dispose(grid);
  environment.dispose();
  renderer.dispose();
});
if (FACILITY_ASSETS.length) {
  assetSelect.disabled = false;
  loadAsset(FACILITY_ASSETS[0]);
} else {
  status.textContent = 'No facility assets are registered yet.';
}
