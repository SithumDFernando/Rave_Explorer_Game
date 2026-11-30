export function updateHud(world, force = false) {
  const ui = world.uiRef || world.ui;
  if (!ui) return;
  const pCount = (world.powerCellsPlaced.alpha ? 1 : 0) + (world.powerCellsPlaced.beta ? 1 : 0);
  const timeStr = `${world.elapsedSeconds.toFixed(1)}s`;
  const sig = `${timeStr}|${pCount}|${world.isPlateWeighted}|${world.isVaultUnlocked}|${world.isCompleted}`;
  if (!force && sig === world.lastHudSignature) return;
  world.lastHudSignature = sig;

  let objective = 'Weigh the pressure plate, dock 2 Power Cells, and unlock the vault!';
  if (world.isCompleted) {
    objective = `Vault Escaped in ${world.elapsedSeconds.toFixed(1)}s!`;
  } else if (world.isVaultUnlocked) {
    objective = 'Vault blast doors open! Retrieve the Golden Core Token!';
  } else if (pCount === 2) {
    objective = 'Aux Power online! Inspect the Armory log and enter code at Keypad.';
  } else if (world.isPlateWeighted) {
    objective = `Laser deactivated! Collect Cells (${pCount}/2) and read Armory terminal.`;
  }

  ui.setStats({
    carriedLabel: 'Escape Time:',
    carried: timeStr,
    coresLabel: 'Aux Power:',
    cores: `${pCount} / 2 Cells`,
    objective,
    victory: world.isCompleted,
  });
}
