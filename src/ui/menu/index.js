import { M } from './helpers.js';
import { mainScreen } from './home.js';

export function openMenu() {
  M.style.display = 'flex';
  mainScreen();
}
