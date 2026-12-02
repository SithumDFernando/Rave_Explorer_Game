const root = document.getElementById('touch-controls');
const stick = document.getElementById('touch-stick');
const thumb = stick.firstElementChild;
const buttons = document.getElementById('touch-actions');
const coarsePointer = matchMedia('(pointer: coarse)');

const movement = ['run', 'jump', 'dash', 'roll'];
const carrying = ['grab', 'aim', 'lowerArc', 'raiseArc'];
const layouts = {
  hub: [...movement, 'interact'],
  skybound: [...movement],
  catapult: [...movement, ...carrying, 'interact'],
  vault: [...movement, 'grab', 'interact'],
  overdrive: ['left', 'right', 'jump', 'roll'],
  deadeye: ['interact'],
  turret: ['fire'],
  rampage: [...movement, ...carrying, 'attack', 'kick', 'guard'],
  sandbox: [...movement, ...carrying, 'interact', 'attack', 'kick', 'guard'],
};

const labels = {
  run: 'Run', jump: 'Jump', dash: 'Dash', roll: 'Roll', interact: 'Use',
  grab: 'Grab', aim: 'Pull to aim', lowerArc: 'Arc −', raiseArc: 'Arc +',
  attack: 'Strike', kick: 'Kick', guard: 'Guard', left: '◀', right: '▶',
  fire: 'Fire', pause: 'Pause',
};

export const touchMovement = { forward: 0, strafe: 0, sprinting: false };
let touchActive = coarsePointer.matches;
let visibleMode = '';
let stickPointer = null;
const heldPointers = new Map();

function releaseStick() {
  if (stickPointer !== null && stick.hasPointerCapture(stickPointer)) {
    stick.releasePointerCapture(stickPointer);
  }
  stickPointer = null;
  touchMovement.forward = 0;
  touchMovement.strafe = 0;
  thumb.style.transform = '';
}

export function clearTouchControls() {
  releaseStick();
  for (const [pointerId, { button }] of heldPointers) {
    if (button.hasPointerCapture(pointerId)) button.releasePointerCapture(pointerId);
    button.classList.remove('held');
  }
  heldPointers.clear();
  touchMovement.sprinting = false;
}

function setTouchActive(active) {
  touchActive = active;
  document.body.classList.toggle('touch-ui', active);
}

export function updateTouchControls(world, { suppressed, playing, holding, ready }) {
  if (coarsePointer.matches && !touchActive) setTouchActive(true);
  const mode = world?.id === 'deadeye' && world.overrideLocomotion ? 'turret' :
    Object.hasOwn(layouts, world?.id) ? world.id : 'sandbox';
  const nextMode = touchActive && !suppressed && ready ? mode : '';
  root.hidden = !nextMode;
  if (nextMode !== visibleMode) {
    clearTouchControls();
    visibleMode = nextMode;
    document.body.classList.toggle('touch-turret', mode === 'turret' && touchActive);
    stick.hidden = !nextMode || mode === 'overdrive' || mode === 'turret';
    const actions = nextMode ? layouts[mode] : [];
    buttons.replaceChildren(...[...actions, ...(nextMode && playing ? ['pause'] : [])].map((action) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.action = action;
      button.textContent = labels[action];
      if (action === 'left' || action === 'right') button.setAttribute('aria-label', `Move ${action}`);
      return button;
    }));
  }
  root.classList.toggle('carrying', holding);
}

export function bindTouchControls({ onAction, onAimMove, onCancelInput }) {
  setTouchActive(coarsePointer.matches);
  coarsePointer.addEventListener('change', () => setTouchActive(coarsePointer.matches));
  window.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch' || event.pointerType === 'pen') setTouchActive(true);
  }, { capture: true, passive: true });

  function moveStick(event) {
    const bounds = stick.getBoundingClientRect();
    const radius = bounds.width * 0.5;
    const x = (event.clientX - bounds.left) / radius - 1;
    const y = (event.clientY - bounds.top) / radius - 1;
    const distance = Math.hypot(x, y);
    const strength = Math.max(0, (Math.min(1, distance) - 0.14) / 0.86);
    const scale = distance > 0 ? strength / distance : 0;
    touchMovement.strafe = x * scale;
    touchMovement.forward = -y * scale;
    thumb.style.transform = `translate(${x * scale * radius * 0.65}px, ${y * scale * radius * 0.65}px)`;
  }

  stick.addEventListener('pointerdown', (event) => {
    if (stickPointer !== null || event.button !== 0) return;
    stickPointer = event.pointerId;
    stick.setPointerCapture(stickPointer);
    moveStick(event);
  });
  stick.addEventListener('pointermove', (event) => {
    if (event.pointerId === stickPointer) moveStick(event);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    stick.addEventListener(type, (event) => {
      if (event.pointerId === stickPointer) releaseStick();
    });
  }

  const holdActions = new Set(['aim', 'run', 'guard']);
  buttons.addEventListener('click', (event) => {
    const action = event.target.closest('button')?.dataset.action;
    // Pointer actions use pointerup. Keep native keyboard and assistive activation.
    if (event.detail === 0 && action && !holdActions.has(action)) onAction(action);
  });
  buttons.addEventListener('pointerdown', (event) => {
    const button = event.target.closest('button');
    const action = button?.dataset.action;
    if (event.button !== 0 || !action || button.classList.contains('held')) return;
    if (action === 'aim' && !onAction('aimStart')) return;
    if (action === 'run') touchMovement.sprinting = true;
    if (action === 'guard') onAction('guardStart');
    button.classList.add('held');
    button.setPointerCapture(event.pointerId);
    heldPointers.set(event.pointerId, { button, action, x: event.clientX, y: event.clientY });
  });
  buttons.addEventListener('pointermove', (event) => {
    const held = heldPointers.get(event.pointerId);
    if (held?.action === 'aim') onAimMove(event.clientX - held.x, event.clientY - held.y);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    buttons.addEventListener(type, (event) => {
      const held = heldPointers.get(event.pointerId);
      if (!held) return;
      heldPointers.delete(event.pointerId);
      held.button.classList.remove('held');
      if (held.action === 'run') touchMovement.sprinting = false;
      if (held.action === 'guard') onAction('guardEnd');
      if (held.action === 'aim') {
        if (type === 'pointerup') {
          onAimMove(event.clientX - held.x, event.clientY - held.y);
          onAction('aimEnd');
        } else {
          onCancelInput();
        }
      } else if (type === 'pointerup' && !holdActions.has(held.action) &&
          held.button.contains(document.elementFromPoint(event.clientX, event.clientY))) {
        onAction(held.action);
      }
    });
  }
}
