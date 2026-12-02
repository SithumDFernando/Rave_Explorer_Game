import { hud } from './ui/hud.js';
import { minigameDialogs } from './ui/minigameDialogs.js';
import { vaultDialogs } from './ui/vaultDialogs.js';
import { mainMenu } from './ui/mainMenu.js';

export const ui = { ...hud, ...minigameDialogs, ...vaultDialogs, ...mainMenu };
