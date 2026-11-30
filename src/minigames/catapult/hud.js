import { TOTAL_LAYOUTS, SHOTS_PER_LAYOUT } from './config.js';
import { LAYOUTS } from './layouts.js';

export function updateHud(world, force = false) {
  if (!world.uiRef) return;
  const remainingTargets = world.activeTargets.filter((t) => !t.hit).length;
  const layoutStr = `${world.layoutIndex + 1}/${TOTAL_LAYOUTS}`;
  const sig = `${world.score}|${world.shotsRemaining}|${remainingTargets}|${layoutStr}|${world.finished}`;
  if (!force && sig === world.lastHudSignature) return;
  world.lastHudSignature = sig;

  const layout = LAYOUTS[world.layoutIndex];
  let objective = `${layout.name} • Targets left: ${remainingTargets}`;
  if (world.finished) {
    objective = `Range Complete! Final Score: ${world.score} pts`;
  } else if (world.stageClearTimer > 0) {
    objective = `Layout Cleared! Advancing to next range...`;
  }

  world.uiRef.setStats({
    carriedLabel: 'Score:',
    carried: `${world.score}`,
    coresLabel: `L${layoutStr} Shots:`,
    cores: `${world.shotsRemaining} / ${SHOTS_PER_LAYOUT}`,
    objective,
    victory: world.finished,
  });
}
