import { M } from './helpers.js';
import { mainScreen } from './home.js';
import { nameScreen } from './name.js';
import { meta } from '../../core/save.js';

export function openMenu() {
  M.style.display = 'flex';
  if (!meta.name) nameScreen(mainScreen); // ilk açılış: önce ad sorulur
  else mainScreen();
}
