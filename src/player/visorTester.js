import * as THREE from 'three';
import { drawVisorExpression, visorExpressions } from './visorExpressions.js';
import { createGesturePreview, gesturePreviews } from './gesturePreview.js';

const demoSeconds = 2.3;
const animatedMouths = new Set(['speech', 'pant', 'snore', 'sing']);

// Face-local measurements from Rave's rebuilt helmet rings.
function createVisorGeometry() {
  const geometry = new THREE.PlaneGeometry(.34, .18, 24, 18);
  const positions = geometry.attributes.position;
  const profile = [
    [.904, .261, .219], [1, .281, .246],
    [1.103, .286, .256], [1.157, .281, .261],
  ];
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i) + .018;
    const z = 1 + y;
    const k = profile.findIndex(([height]) => height >= z);
    const [lo, loWidth, loDepth] = profile[k - 1];
    const [hi, hiWidth, hiDepth] = profile[k];
    const blend = (z - lo) / (hi - lo);
    const width = THREE.MathUtils.lerp(loWidth, hiWidth, blend);
    const depth = THREE.MathUtils.lerp(loDepth, hiDepth, blend);
    const surface = depth * (1 - (Math.abs(x) / width) ** (2 / .76)) ** (.76 / 2);
    positions.setXYZ(i, x, y, surface - .015 + .006);
  }
  geometry.computeBoundingSphere();
  return geometry;
}

export function mountVisorTester(rave, onInspect) {
  const face = rave?.getObjectByName('Face');
  const nativeFeatures = face?.children.filter(({ name }) => ['EyeL', 'EyeR', 'Eye.L', 'Eye.R', 'Mouth'].includes(name));
  if (nativeFeatures?.length !== 3) return null;

  const panel = document.getElementById('visor-tester');
  const picker = panel.querySelector('select');
  const counter = panel.querySelector('output');
  const cycle = panel.querySelector('[data-cycle]');
  const gestures = createGesturePreview(endGesture, switchGestureFace);
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.scale(2, 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    alphaTest: .15,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const overlay = new THREE.Mesh(createVisorGeometry(), material);
  overlay.name = 'VisorExpression';
  face.add(overlay);

  let current = 0;
  let age = 0;
  let frame = 0;
  let demo = false;
  let inspecting = false;
  let gestureFace = false;
  let gestureView = false;

  function draw() {
    drawVisorExpression(ctx, visorExpressions[current], frame);
    texture.needsUpdate = true;
  }

  function select(index) {
    current = (index + visorExpressions.length) % visorExpressions.length;
    age = frame = 0;
    picker.value = String(current);
    counter.value = `${current + 1} / ${visorExpressions.length}`;
    overlay.visible = current !== 0;
    for (const feature of nativeFeatures) feature.visible = current === 0;
    if (overlay.visible) draw();
  }

  function setDemo(enabled) {
    demo = enabled;
    age = 0;
    cycle.textContent = demo ? 'Stop demo' : 'Play demo';
    cycle.setAttribute('aria-pressed', String(demo));
  }

  function choose(index) {
    gestureFace = false;
    setDemo(false);
    select(index);
  }

  function switchGestureFace(label) {
    if (!gestureFace) return;
    const idx = visorExpressions.findIndex((item) => item.label === label);
    if (idx >= 0) select(idx);
  }

  function endGesture() {
    if (gestureFace) select(0);
    if (gestureView) setInspect(false);
    gestureFace = gestureView = false;
  }

  visorExpressions.forEach(({ label }, index) => picker.add(new Option(label, String(index))));
  picker.addEventListener('change', () => choose(Number(picker.value)));
  panel.querySelector('[data-prev]').addEventListener('click', () => choose(current - 1));
  panel.querySelector('[data-next]').addEventListener('click', () => choose(current + 1));
  function reset() {
    gestures.stop();
    choose(0);
  }
  panel.querySelector('[data-reset]').addEventListener('click', reset);
  const inspectButton = panel.querySelector('[data-inspect]');
  function setInspect(enabled, wide = false) {
    const wasInspecting = inspecting;
    inspecting = enabled;
    document.body.classList.toggle('visor-closeup', enabled);
    inspectButton.textContent = enabled ? 'Exit close-up' : 'View face';
    inspectButton.setAttribute('aria-pressed', String(enabled));
    onInspect(enabled, wide, wasInspecting);
  }
  inspectButton.addEventListener('click', () => {
    gestureView = false;
    setInspect(!inspecting);
  });
  panel.addEventListener('toggle', () => {
    if (panel.open) return;
    gestures.stop();
    if (inspecting) setInspect(false);
  });
  cycle.addEventListener('click', () => {
    gestures.stop();
    setDemo(!demo);
    if (demo) select(current + 1);
  });
  const gestureControls = panel.querySelector('.visor-gesture-controls');
  const gesturePicker = gestureControls.querySelector('select');
  for (const preset of gesturePreviews) {
    if (gestures.has(preset.clip)) gesturePicker.add(new Option(preset.label, preset.clip));
  }
  gestureControls.hidden = gesturePicker.options.length === 0;
  panel.querySelector('[data-gesture-play]').addEventListener('click', () => {
    const preset = gesturePreviews.find(({ clip }) => clip === gesturePicker.value);
    if (!preset) return;
    setDemo(false);
    select(visorExpressions.findIndex(({ label }) => label === preset.face));
    gestureFace = true;
    gestures.play(preset.clip);
    if (!inspecting) {
      gestureView = true;
      setInspect(true, true);
    }
  });
  panel.querySelector('[data-gesture-stop]').addEventListener('click', reset);
  panel.addEventListener('keydown', (event) => {
    if (event.code !== 'Escape') event.stopPropagation();
  });
  panel.addEventListener('click', (event) => {
    if (event.detail && event.target instanceof HTMLButtonElement) event.target.blur();
  });
  select(0);
  panel.hidden = false;

  return {
    restoreGesturePose: gestures.restorePose,
    stopGesture: gestures.stop,
    updateGesture: gestures.update,
    update(dt) {
      const nextAge = age + dt;
      if (demo && nextAge >= demoSeconds) {
        select(current + 1);
        return;
      }
      age = nextAge;
      const expression = visorExpressions[current];
      if (!animatedMouths.has(expression.mouth)) return;
      const nextFrame = Math.floor(age * (expression.mouth === 'speech' ? 9 : 4));
      if (nextFrame !== frame) {
        frame = nextFrame;
        draw();
      }
    },
  };
}
